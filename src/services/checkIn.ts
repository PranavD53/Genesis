/**
 * Daily check-ins. The founder picks a time, the days and an end date; at that time Nova reviews the venture
 * with them and asks how it's going. Days are the founder's local calendar days, 'YYYY-MM-DD'.
 */
import type { CheckInPlan, CheckInRecord, CheckInStatus, VentureState } from '../types/venture';
import { openGoals, openSteps, type NovaAlert } from './nova';
import { apiFetch } from './http';
import { ventureDisplayName } from './ventureName';

/** Fired by "Check in now"; Nova listens for it. */
export const CHECK_IN_EVENT = 'genesis:check-in';
export const requestCheckIn = () => window.dispatchEvent(new Event(CHECK_IN_EVENT));

export const STATUS_LABEL: Record<CheckInStatus, string> = {
  on_track: 'On track',
  behind: 'Falling behind',
  stuck: "I'm stuck"
};

const pad = (n: number) => String(n).padStart(2, '0');

/** The local calendar day of `at`, as 'YYYY-MM-DD'. */
export const dayKey = (at: Date) => `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;

export const addDays = (at: Date, days: number) => new Date(at.getFullYear(), at.getMonth(), at.getDate() + days);

function slotOn(plan: CheckInPlan, day: Date): Date {
  const [h, m] = plan.time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
}

/** Whether the plan has a check-in on this calendar day. */
export function isCheckInDay(plan: CheckInPlan, day: Date): boolean {
  return plan.days.includes(day.getDay()) && (!plan.endDate || dayKey(day) <= plan.endDate);
}

export const checkedInToday = (checkIns: CheckInRecord[] | undefined, now: Date) =>
  (checkIns ?? []).some(c => c.date === dayKey(now));

/** Today's check-in is due: its time has passed, it came after check-ins were turned on, and it isn't done. */
export function checkInDue(plan: CheckInPlan | undefined, checkIns: CheckInRecord[] | undefined, now: Date): boolean {
  if (!plan?.enabled || !isCheckInDay(plan, now)) return false;
  const slot = slotOn(plan, now);
  return slot <= now && slot.getTime() >= Date.parse(plan.since) && !checkedInToday(checkIns, now);
}

/** The next check-in still to come, or null when the plan ends first. */
export function nextCheckIn(plan: CheckInPlan, now: Date, doneToday: boolean): Date | null {
  if (!plan.enabled) return null;
  for (let i = 0; i <= 7; i++) {
    const day = addDays(now, i);
    if (!isCheckInDay(plan, day)) continue;
    const slot = slotOn(plan, day);
    if (i === 0 && (slot <= now || doneToday)) continue;
    return slot;
  }
  return null;
}

/** "today at 9:00 am", "tomorrow at 9:00 am" or "on Monday at 9:00 am" (always within a week). */
export function describeWhen(at: Date, now: Date): string {
  const time = at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const days = Math.round((addDays(at, 0).getTime() - addDays(now, 0).getTime()) / 86_400_000);
  if (days === 0) return `today at ${time}`;
  if (days === 1) return `tomorrow at ${time}`;
  return `on ${at.toLocaleDateString('en-IN', { weekday: 'long' })} at ${time}`;
}

/** Nova's daily review: what got done since the last check-in, today's focus and what needs attention. */
export function checkInReview(venture: VentureState, alerts: NovaAlert[], now: Date): string {
  const today = dayKey(now);
  const last = (venture.checkIns ?? []).filter(c => c.date < today).pop();
  const parts = [`**Daily check-in, ${now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}**`];

  if (last) {
    const finished = [
      ...(venture.operatingMetrics?.weeklyGoals ?? []).filter(g => g.completed).map(g => ({ id: g.id, title: g.title })),
      ...(venture.weeklyRoadmap ?? []).filter(s => s.completed).map(s => ({ id: s.id, title: s.action }))
    ].filter(item => last.openIds.includes(item.id));
    parts.push(
      finished.length > 0
        ? `Since your last check-in you finished ${finished.map(f => `"${f.title}"`).join(', ')}.`
        : 'Nothing was ticked off since your last check-in.'
    );
  }

  const goals = openGoals(venture).slice(0, 3);
  parts.push(
    goals.length > 0
      ? `**Today's focus**\n${goals.map((g, i) => `${i + 1}. ${g.title}`).join('\n')}`
      : 'No open goals this week. Say "Add a goal" and what it is.'
  );
  const next = (venture.weeklyRoadmap ?? []).find(s => !s.completed);
  if (next) parts.push(`**Next on your 90-day plan** (${next.week}): ${next.action}`);
  const unread = alerts.filter(a => !a.isRead);
  if (unread.length > 0) {
    parts.push(`**${unread.length} unread ${unread.length === 1 ? 'alert' : 'alerts'}.** The first: ${unread[0].headline}`);
  }
  parts.push('How is it going?');
  return parts.join('\n\n');
}

// Short answers only, so "I'm not on track" is not read as on track.
const ANSWERS: Array<[CheckInStatus, RegExp]> = [
  ['on_track', /^(?:(?:i'm|i am|we're|we are|it's|it is|all|things are|going)\s+)*(?:on track|going well|good|great|fine|well|ok|okay|ahead)$/],
  ['behind', /^(?:(?:i'm|i am|we're|we are|a bit|a little|running|falling)\s+)*behind(?:\s+schedule)?$/],
  ['stuck', /^(?:(?:i'm|i am|we're|we are|feeling|a bit)\s+)*(?:stuck|blocked)$|^(?:i\s+)?need (?:some\s+)?help$/]
];

/** How the founder says it's going, from a button, a typed reply or speech. Null when it isn't an answer. */
export function checkInAnswer(text: string): CheckInStatus | null {
  const t = text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^nova\s+/, '');
  return ANSWERS.find(([, re]) => re.test(t))?.[0] ?? null;
}

/** Today's check-in, noting what's still open so the next check-in can say what got done. */
export function newCheckIn(status: CheckInStatus, venture: VentureState, now: Date, note?: string): CheckInRecord {
  return {
    date: dayKey(now),
    status,
    ...(note ? { note: note.trim().slice(0, 500) } : {}),
    openIds: [...openGoals(venture), ...openSteps(venture)].map(item => item.id)
  };
}

/** When Nova checks in next, said after today's check-in. */
export function followUp(venture: VentureState, now: Date): string {
  const plan = venture.checkInPlan;
  if (!plan?.enabled) return 'Want me to check in every day? Set a time under Daily check-ins in Operating OS & experts.';
  const next = nextCheckIn(plan, now, true);
  return next
    ? `I'll check in again ${describeWhen(next, now)}.`
    : 'That was the last check-in in your plan. Set new dates under Daily check-ins in Operating OS & experts.';
}

/** Said when the founder is stuck and the AI can't be reached. */
export const STUCK_OFFLINE_ADVICE =
  "I can't reach the AI right now, but two things usually help. Book an expert session: say \"Go to my goals\" and pick one under Operating OS & experts. Or work through the templates and guides: say \"Open resources\".";

/** Nova's answer once the founder says how it's going. */
export function checkInReply(status: CheckInStatus, venture: VentureState, now: Date): string {
  if (status === 'stuck') return "What's blocking you? Tell me in a sentence and I'll suggest a way through.";
  const first = openGoals(venture)[0]?.title;
  const focus = first ? `"${first}"` : 'the next step on your 90-day plan';
  const text =
    status === 'on_track'
      ? `Good. Keep going: start with ${focus}.`
      : `Then keep today small: finish ${focus} and tell me when it's done.`;
  return `${text} ${followUp(venture, now)}`;
}

/**
 * Keeps the server's email reminder in step with the plan. The server gets only what the email needs,
 * never the venture itself. `doneToday` stops today's email once the founder has checked in.
 */
export function syncCheckInReminder(venture: VentureState, plan: CheckInPlan | undefined, doneToday: boolean): Promise<unknown> {
  const ventureId = String((venture as any).id || venture.startupDetails.name || 'default');
  if (!plan?.enabled || !plan.email) return apiFetch('/api/checkins', { method: 'PUT', body: { ventureId, off: true } });
  return apiFetch('/api/checkins', {
    method: 'PUT',
    body: {
      ventureId,
      ventureName: ventureDisplayName(venture.startupDetails, 'your venture'),
      time: plan.time,
      days: plan.days,
      endDate: plan.endDate,
      timeZone: plan.timeZone,
      doneOn: doneToday ? dayKey(new Date()) : undefined
    }
  });
}
