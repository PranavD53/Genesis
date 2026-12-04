import { describe, expect, it } from 'vitest';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import type { MoneyDesk, VentureSignal, VentureState } from '../../src/types/venture';
import { addDays, dayKey } from '../../src/services/checkIn';
import { addCashAlert, MAX_SIGNALS, mergeFindings, mergeSignals, type Finding } from '../../src/services/monitor';

const venture = (extra: Partial<VentureState> = {}): VentureState => ({ ...initialMockVentureState, signals: [], ...extra });
const finding = (id: string, foundAt: number, extra: Partial<Finding> = {}): Finding => ({
  id,
  kind: 'funding',
  severity: 'opportunity',
  headline: `Headline ${id}`,
  impact: 'Impact',
  action: 'Action',
  url: `https://x.example/${id}`,
  foundAt,
  ...extra
});

describe("the daily check's findings", () => {
  it('join the alerts newest first, once each, and move the cursor on', () => {
    const v = mergeFindings(venture(), [finding('mon-a', 1000), finding('mon-b', 2000, { kind: 'scheme', severity: 'watch' })]);
    expect(v.signals.map(s => s.id)).toEqual(['mon-b', 'mon-a']);
    expect(v.signals[0]).toMatchObject({
      category: 'Government scheme',
      severity: 'watch',
      headline: 'Headline mon-b',
      relevanceImpact: 'Impact',
      suggestedAction: 'Action',
      sourceUrl: 'https://x.example/mon-b'
    });
    expect(v.monitor).toEqual({ cursor: 2000 });
    // The newest pickup comes back with the next one: nothing changes.
    expect(mergeFindings(v, [finding('mon-b', 2000)])).toBe(v);
    // A founder who turned the check off keeps that choice.
    expect(mergeFindings({ ...v, monitor: { off: true, cursor: 2000 } }, [finding('mon-c', 3000)]).monitor).toEqual({ off: true, cursor: 3000 });
  });

  it('keep only the newest alerts, and none twice', () => {
    const old: VentureSignal[] = Array.from({ length: MAX_SIGNALS }, (_, i) => ({
      id: `s${i}`,
      timestamp: '',
      category: 'News',
      headline: `Old ${i}`,
      relevanceImpact: '',
      suggestedAction: ''
    }));
    const merged = mergeSignals(old, [{ ...old[0], id: 'new', headline: 'New' }]);
    expect(merged).toHaveLength(MAX_SIGNALS);
    expect(merged[0].id).toBe('new');
    expect(merged[MAX_SIGNALS - 1].id).toBe(`s${MAX_SIGNALS - 2}`);
    expect(mergeSignals(old, [{ ...old[5], id: 'other' }, { ...old[6], headline: 'Reworded' }]).map(s => s.id)).toEqual(old.map(s => s.id));
  });
});

describe('the cash alert', () => {
  const now = new Date(2026, 11, 15, 18, 0);
  const day = (daysAgo: number) => dayKey(addDays(now, -daysAgo));
  // ₹1,00,000 from 30 days ago, ₹40,000 spent and nothing sold: ₹60,000 left lasts about 1.5 months.
  const desk: MoneyDesk = {
    accounts: [{ id: 'acct-bank', name: 'SBI current', kind: 'bank', openingBalance: 100000, openedOn: day(30) }],
    entries: [{ id: 'm1', date: day(5), kind: 'expense', amount: 40000, accountId: 'acct-bank', note: 'Rent' }]
  };

  it('warns once a month while the cash runs out within 3 months', () => {
    const v = addCashAlert(venture({ money: desk }), now);
    expect(v.signals[0]).toMatchObject({
      id: 'cash-2026-12',
      category: 'Your money',
      severity: 'critical',
      headline: 'At this rate your cash lasts about 1.5 months',
      relevanceImpact: 'Cash across your accounts: ₹60,000. You are spending more than you sell.'
    });
    expect(addCashAlert(v, now)).toBe(v);
    expect(addCashAlert(v, new Date(2027, 0, 2)).signals.map(s => s.id)).toEqual(['cash-2027-01', 'cash-2026-12']);
  });

  it('stays quiet when sales cover spending, or there is no desk', () => {
    const earning = venture({
      money: { ...desk, entries: [...desk.entries, { id: 'm2', date: day(2), kind: 'sale', amount: 50000, accountId: 'acct-bank' }] }
    });
    expect(addCashAlert(earning, now)).toBe(earning);
    const none = venture();
    expect(addCashAlert(none, now)).toBe(none);
  });
});
