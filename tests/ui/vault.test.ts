import { describe, expect, it } from 'vitest';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import type { VentureState } from '../../src/types/venture';
import { addExpiryAlerts, type VaultDocument } from '../../src/services/vault';

const venture = (extra: Partial<VentureState> = {}): VentureState => ({ ...initialMockVentureState, signals: [], ...extra });
const doc = (id: string, expiresOn: string | null, extra: Partial<VaultDocument> = {}): VaultDocument => ({
  id,
  ventureId: 'v1',
  ventureName: 'Chai Point',
  fileName: `${id}.pdf`,
  mimeType: 'application/pdf',
  size: 1000,
  category: 'registration',
  title: 'FSSAI licence',
  summary: '',
  issuedOn: null,
  expiresOn,
  remindOn: null,
  uploadedAt: 0,
  ...extra
});

describe('expiry alerts', () => {
  const now = new Date(2026, 11, 15, 10, 0); // 26 days before 10 Jan 2027

  it('warn a month before a document expires, again in its last week, and once it has expired', () => {
    const docs = [doc('a', '2027-01-10')];
    const month = addExpiryAlerts(venture(), docs, now);
    expect(month.signals[0]).toMatchObject({
      id: 'expiry-a-2027-01-10-month',
      category: 'Documents',
      severity: 'watch',
      headline: 'FSSAI licence expires on 10 Jan 2027'
    });
    expect(addExpiryAlerts(month, docs, now)).toBe(month);

    const week = addExpiryAlerts(month, docs, new Date(2027, 0, 5));
    expect(week.signals[0]).toMatchObject({
      id: 'expiry-a-2027-01-10-week',
      severity: 'critical',
      headline: 'Renew FSSAI licence this week: it expires on 10 Jan 2027'
    });
    const expired = addExpiryAlerts(week, docs, new Date(2027, 0, 11));
    expect(expired.signals[0]).toMatchObject({ severity: 'critical', headline: 'FSSAI licence expired on 10 Jan 2027' });
    expect(expired.signals).toHaveLength(3);
  });

  it('stay quiet without a date, far from expiry or long after it, and once for two copies', () => {
    const v = venture();
    expect(addExpiryAlerts(v, [doc('a', null), doc('b', '2027-03-01'), doc('c', '2026-10-01')], now)).toBe(v);
    const once = addExpiryAlerts(v, [doc('a', '2027-01-10'), doc('copy', '2027-01-10')], now);
    expect(once.signals.map(s => s.id)).toEqual(['expiry-a-2027-01-10-month']);
  });
});
