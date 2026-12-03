/**
 * First-party usage metrics, sent to this app's own server (POST /api/metrics), never a third party.
 * Records Core Web Vitals and a handful of funnel steps. Never sends names, emails or venture content:
 * only an event name, the screen, a number and a few short tags. Honors "Do Not Track" / GPC.
 */
import { apiFetch } from './http';

type Props = Record<string, string | number | boolean>;
interface QueuedEvent {
  name: string;
  stage?: string;
  value?: number;
  props?: Props;
}

const ANON_KEY = 'genesis_anon_id';
const queue: QueuedEvent[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let currentStage = 'opening';

function trackingAllowed(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return !(nav.doNotTrack === '1' || nav.globalPrivacyControl === true) && !import.meta.env.DEV;
}

function anonId(): string {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = crypto.randomUUID().replace(/-/g, '');
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return 'no-storage';
  }
}

function flush(): void {
  if (flushTimer) {
    clearTimeout(flushTimer);
    flushTimer = null;
  }
  if (queue.length === 0) return;
  const events = queue.splice(0, 25);
  // keepalive lets the last batch survive the tab closing.
  apiFetch('/api/metrics', { body: { anonId: anonId(), events }, timeoutMs: 5000, keepalive: true }).catch(() => undefined);
  if (queue.length > 0) flush();
}

export function track(name: string, data: { value?: number; props?: Props; stage?: string } = {}): void {
  if (!trackingAllowed()) return;
  queue.push({ name, stage: data.stage ?? currentStage, value: data.value, props: data.props });
  if (queue.length >= 20) flush();
  else if (!flushTimer) flushTimer = setTimeout(flush, 5000);
}

/** Called on every screen change; also tags later events with the screen they happened on. */
export function trackStageView(stage: string): void {
  currentStage = stage;
  track('stage_view', { stage });
}

let started = false;
/** Starts Web Vitals collection and flushes queued events when the page is hidden. */
export function initMetrics(): void {
  if (started || !trackingAllowed()) return;
  started = true;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flush();
  });
  import('web-vitals')
    .then(({ onCLS, onINP, onLCP, onFCP, onTTFB }) => {
      const report = (m: { name: string; value: number; rating: string }) =>
        track(m.name, { value: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), props: { rating: m.rating } });
      onCLS(report);
      onINP(report);
      onLCP(report);
      onFCP(report);
      onTTFB(report);
    })
    .catch(() => undefined);
}
