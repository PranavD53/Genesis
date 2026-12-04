/**
 * Always-on monitoring: the server checks each venture once a day for funding openings, government schemes and
 * news, and keeps what it finds until the venture's browser adds it to the alerts. The money desk adds its own
 * alert while cash is running low.
 */
import type { VentureSignal, VentureState } from '../types/venture';
import { dayKey } from './checkIn';
import { apiFetch } from './http';
import { moneyStats, rupees } from './money';

/** What a daily check found, as the server sends it. */
export interface Finding {
  id: string;
  kind: 'funding' | 'scheme' | 'news';
  severity: 'critical' | 'opportunity' | 'watch';
  headline: string;
  impact: string;
  action: string;
  url: string;
  /** When the check found it (server epoch ms). */
  foundAt: number;
}

export interface MonitorStatus {
  /** The server checks this venture every day. */
  watching: boolean;
  /** When the last check ran (epoch ms); null before the first. */
  checkedAt: number | null;
  /** The server has what the checks need: a search key and an AI key. */
  ready: boolean;
}

export const KIND_LABELS: Record<Finding['kind'], string> = {
  funding: 'Funding opening',
  scheme: 'Government scheme',
  news: 'News'
};

/** Alerts kept per venture. */
export const MAX_SIGNALS = 100;

const shortDate = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** Puts new alerts first, skipping any the venture already has (same id or headline), and keeps the newest MAX_SIGNALS. */
export function mergeSignals(existing: VentureSignal[] = [], fresh: VentureSignal[] = []): VentureSignal[] {
  const ids = new Set(existing.map(s => s.id));
  const headlines = new Set(existing.map(s => (s.headline || '').toLowerCase()));
  return [...fresh.filter(s => !ids.has(s.id) && !headlines.has((s.headline || '').toLowerCase())), ...existing].slice(
    0,
    MAX_SIGNALS
  );
}

/** Adds the findings the venture doesn't have yet to its alerts and moves its cursor on. Returns the same venture when nothing changed. */
export function mergeFindings(venture: VentureState, findings: Finding[]): VentureState {
  const have = new Set((venture.signals ?? []).map(s => s.id));
  const fresh = findings.filter(f => !have.has(f.id)).sort((a, b) => b.foundAt - a.foundAt);
  const before = venture.monitor?.cursor ?? 0;
  const cursor = Math.max(before, ...findings.map(f => f.foundAt));
  if (fresh.length === 0 && cursor === before) return venture;
  return {
    ...venture,
    signals: mergeSignals(
      venture.signals,
      fresh.map(f => ({
        id: f.id,
        timestamp: shortDate(new Date(f.foundAt)),
        category: KIND_LABELS[f.kind] ?? 'News',
        severity: f.severity,
        headline: f.headline,
        relevanceImpact: f.impact,
        suggestedAction: f.action,
        sourceUrl: f.url
      }))
    ),
    monitor: { ...venture.monitor, cursor }
  };
}

/** While the money desk says the cash runs out within 3 months: a critical alert, once a month. Returns the same venture otherwise. */
export function addCashAlert(venture: VentureState, now: Date): VentureState {
  const desk = venture.money;
  const id = `cash-${dayKey(now).slice(0, 7)}`;
  if (!desk?.accounts.length || (venture.signals ?? []).some(s => s.id === id)) return venture;
  const { runway, cash } = moneyStats(desk, now);
  if (typeof runway !== 'number' || runway >= 3) return venture;
  const alert: VentureSignal = {
    id,
    timestamp: shortDate(now),
    category: 'Your money',
    severity: 'critical',
    headline: runway === 0 ? 'At this rate your cash has run out' : `At this rate your cash lasts about ${runway} months`,
    relevanceImpact: `Cash across your accounts: ${rupees(cash)}. You are spending more than you sell.`,
    suggestedAction: 'Open the money desk: cut a cost, collect what customers owe, or line up funding now.'
  };
  // Not merged by headline: last month's alert may read the same.
  return { ...venture, signals: [alert, ...(venture.signals ?? [])].slice(0, MAX_SIGNALS) };
}

/** Starts or updates the venture's daily check on the server, or ends it when `off`. */
export function setWatch(ventureId: string, venture: VentureState, off: boolean): Promise<MonitorStatus> {
  const d = venture.startupDetails;
  return apiFetch<MonitorStatus>('/api/monitor', {
    method: 'PUT',
    body: off
      ? { ventureId, off: true }
      : {
          ventureId,
          ventureName: d.name,
          industry: d.industry,
          location: d.location,
          focus: (d.idea || d.description || '').slice(0, 200)
        }
  });
}

/** The check's status, and what it found at or after `since`. */
export const fetchFindings = (ventureId: string, since: number) =>
  apiFetch<MonitorStatus & { findings: Finding[] }>(`/api/monitor?ventureId=${encodeURIComponent(ventureId)}&since=${since}`);
