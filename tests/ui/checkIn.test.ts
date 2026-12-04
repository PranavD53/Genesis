import { describe, expect, it } from 'vitest';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import type { CheckInPlan, VentureState } from '../../src/types/venture';
import {
  checkInAnswer,
  checkInDue,
  checkInReply,
  checkInReview,
  describeWhen,
  followUp,
  newCheckIn,
  nextCheckIn
} from '../../src/services/checkIn';

// Friday 4 December 2026, local time.
const friday = (h: number, m = 0) => new Date(2026, 11, 4, h, m);
const daily: CheckInPlan = {
  enabled: true,
  time: '09:00',
  days: [0, 1, 2, 3, 4, 5, 6],
  endDate: null,
  email: false,
  timeZone: 'Asia/Kolkata',
  since: new Date(2026, 11, 1, 8, 0).toISOString()
};
const withPlan = (plan: CheckInPlan, extra: Partial<VentureState> = {}): VentureState => ({
  ...initialMockVentureState,
  checkInPlan: plan,
  ...extra
});

describe('check-in timing', () => {
  it('is due once the time comes, until the founder checks in', () => {
    expect(checkInDue(daily, [], friday(8, 59))).toBe(false);
    expect(checkInDue(daily, [], friday(9))).toBe(true);
    expect(checkInDue(daily, [{ date: '2026-12-04', status: 'on_track', openIds: [] }], friday(10))).toBe(false);
  });

  it('skips days off, ended or turned-off plans, and times before check-ins began', () => {
    expect(checkInDue({ ...daily, days: [1, 2, 3, 4] }, [], friday(10))).toBe(false);
    expect(checkInDue({ ...daily, endDate: '2026-12-03' }, [], friday(10))).toBe(false);
    expect(checkInDue({ ...daily, enabled: false }, [], friday(10))).toBe(false);
    // Turned on at 3 pm: today's 9 am check-in has passed, so the first one is tomorrow.
    expect(checkInDue({ ...daily, since: friday(15).toISOString() }, [], friday(16))).toBe(false);
  });

  it('finds the next check-in', () => {
    const next = nextCheckIn({ ...daily, days: [1, 2, 3, 4, 5] }, friday(10), true)!;
    expect(next).toEqual(new Date(2026, 11, 7, 9, 0));
    expect(describeWhen(next, friday(10))).toMatch(/^on Monday at 9:00\W*am$/i);
    expect(describeWhen(nextCheckIn(daily, friday(10), true)!, friday(10))).toMatch(/^tomorrow at 9:00/);
    expect(describeWhen(nextCheckIn(daily, friday(8), false)!, friday(8))).toMatch(/^today at 9:00/);
    expect(nextCheckIn({ ...daily, endDate: '2026-12-04' }, friday(10), true)).toBeNull();
  });
});

describe('the daily review', () => {
  const alerts = [{ headline: 'Milk prices up 6%', severity: 'critical', isRead: false }];

  it('says what got done, what is next and what needs attention', () => {
    const ops = initialMockVentureState.operatingMetrics!;
    const venture = withPlan(daily, {
      checkIns: [{ date: '2026-12-03', status: 'behind', openIds: ['wg-1', 'wg-2', 'w-1-2'] }],
      operatingMetrics: { ...ops, weeklyGoals: ops.weeklyGoals.map(g => (g.id === 'wg-1' ? { ...g, completed: true } : g)) }
    });
    const review = checkInReview(venture, alerts, friday(9));
    expect(review).toContain('Daily check-in, Friday');
    expect(review).toContain('you finished "Complete 10 customer validation interviews"');
    expect(review).toContain("**Today's focus**\n1. Separate personal & business bank transactions");
    expect(review).toContain('**Next on your 90-day plan** (Weeks 1–2)');
    expect(review).toContain('**1 unread alert.** The first: Milk prices up 6%');
    expect(review.endsWith('How is it going?')).toBe(true);
  });

  it('says nothing about progress at the first check-in', () => {
    expect(checkInReview(withPlan(daily), [], friday(9))).not.toMatch(/since your last check-in/i);
  });
});

describe('answering the check-in', () => {
  it.each([
    ['On track', 'on_track'],
    ["It's going well.", 'on_track'],
    ['Falling behind', 'behind'],
    ['We are a bit behind schedule', 'behind'],
    ["I'm stuck", 'stuck'],
    ['I need help', 'stuck']
  ])('%s -> %s', (text, status) => {
    expect(checkInAnswer(text)).toBe(status);
  });

  it.each(["I'm not on track", 'What needs my attention?', 'Take me to my plan'])('is not an answer: %s', text => {
    expect(checkInAnswer(text)).toBeNull();
  });

  it('points to the first goal and the next check-in', () => {
    const reply = checkInReply('on_track', withPlan(daily), friday(10));
    expect(reply).toContain('start with "Complete 10 customer validation interviews"');
    expect(reply).toMatch(/I'll check in again tomorrow at 9:00/);
  });

  it('asks a stuck founder what is in the way', () => {
    expect(checkInReply('stuck', withPlan(daily), friday(10))).toContain("What's blocking you?");
  });

  it('offers a schedule when there is none, and says when the plan has ended', () => {
    expect(followUp(initialMockVentureState, friday(10))).toContain('Set a time under Daily check-ins');
    expect(followUp(withPlan({ ...daily, endDate: '2026-12-04' }), friday(10))).toContain('That was the last check-in');
  });

  it('records what is still open, and the blocker', () => {
    const record = newCheckIn('stuck', withPlan(daily), friday(10), '  Bank wants 3 months of statements  ');
    expect(record).toMatchObject({ date: '2026-12-04', status: 'stuck', note: 'Bank wants 3 months of statements' });
    expect(record.openIds).toEqual(expect.arrayContaining(['wg-1', 'wg-2', 'wg-3', 'w-1-2']));
    expect(newCheckIn('stuck', withPlan(daily), friday(10), 'x'.repeat(600)).note).toHaveLength(500);
  });
});
