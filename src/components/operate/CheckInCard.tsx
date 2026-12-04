import React, { useEffect, useState } from 'react';
import { GlassPanel } from '../ui/GlassPanel';
import { useVenture } from '../../context/VentureContext';
import { useAuth } from '../../context/AuthContext';
import { getServerStatus, serverStatusReady } from '../../services/serverStatus';
import { toast } from '../../services/toast';
import {
  STATUS_LABEL,
  addDays,
  checkInDue,
  checkedInToday,
  dayKey,
  describeWhen,
  nextCheckIn,
  requestCheckIn,
  syncCheckInReminder
} from '../../services/checkIn';
import type { CheckInPlan, CheckInStatus } from '../../types/venture';

// Monday first, the way the week is read in India.
const WEEK = [
  { day: 1, short: 'Mon', name: 'Monday' },
  { day: 2, short: 'Tue', name: 'Tuesday' },
  { day: 3, short: 'Wed', name: 'Wednesday' },
  { day: 4, short: 'Thu', name: 'Thursday' },
  { day: 5, short: 'Fri', name: 'Friday' },
  { day: 6, short: 'Sat', name: 'Saturday' },
  { day: 0, short: 'Sun', name: 'Sunday' }
];

const STATUS_COLOR: Record<CheckInStatus, string> = {
  on_track: 'text-positive',
  behind: 'text-caution',
  stuck: 'text-negative'
};

const inputClass =
  'w-full px-3.5 py-2.5 rounded-xl bg-canvas border border-ink/15 text-sm text-ink focus:outline-none focus:border-brand';
const secondaryButton =
  'px-4 py-2.5 rounded-xl border border-ink/15 text-sm font-semibold text-body hover:text-ink hover:border-brand/50 disabled:opacity-50 transition-colors';

/** Daily check-ins: when Nova checks in with the founder, and how the last ones went. */
export const CheckInCard: React.FC = () => {
  const { venture, setCheckInPlan } = useVenture();
  const { user } = useAuth();
  const plan = venture.checkInPlan;
  const now = new Date();
  const today = dayKey(now);
  const [time, setTime] = useState(plan?.time ?? '09:00');
  const [days, setDays] = useState<number[]>(plan?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  // A new plan runs alongside the 90-day plan; empty means until turned off.
  const [endDate, setEndDate] = useState(plan ? plan.endDate ?? '' : dayKey(addDays(now, 90)));
  const [email, setEmail] = useState(plan?.email ?? true);
  const [emailService, setEmailService] = useState(() => Boolean(getServerStatus()?.email));
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    serverStatusReady.then(status => {
      if (active) setEmailService(Boolean(status?.email));
    });
    return () => {
      active = false;
    };
  }, []);

  const canEmail = Boolean(user) && emailService;
  const doneToday = checkedInToday(venture.checkIns, now);
  const next = plan?.enabled ? nextCheckIn(plan, now, doneToday) : null;
  const summary = !plan?.enabled
    ? 'Pick when Nova should check in. It reviews your goals and alerts with you and asks how it’s going.'
    : checkInDue(plan, venture.checkIns, now)
      ? 'Today’s check-in is ready.'
      : next
        ? `Next check-in ${describeWhen(next, now)}.`
        : 'Your check-ins have ended. Pick a new end date to keep going.';

  const save = async (enabled: boolean) => {
    if (enabled && days.length === 0) return setProblem('Pick at least one day.');
    if (enabled && endDate && endDate < today) return setProblem('Pick an end date from today on, or leave it empty.');
    setProblem('');
    const nextPlan: CheckInPlan = {
      enabled,
      time,
      days: [...days].sort(),
      endDate: endDate || null,
      email: canEmail && email,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      since: plan?.enabled && enabled ? plan.since : new Date().toISOString()
    };
    setCheckInPlan(nextPlan);
    const savedText = enabled ? 'Check-ins saved.' : 'Check-ins turned off.';
    // The server only needs to hear about plans that email, or used to.
    if (!user || !(nextPlan.email || plan?.email)) {
      toast.success(savedText);
      return;
    }
    setSaving(true);
    try {
      await syncCheckInReminder(venture, nextPlan, doneToday);
      toast.success(nextPlan.enabled && nextPlan.email ? 'Check-ins saved. You’ll get an email reminder too.' : savedText);
    } catch {
      toast.error('Check-ins are saved, but the email reminder couldn’t be updated. Try saving again.');
    } finally {
      setSaving(false);
    }
  };

  const recent = [...(venture.checkIns ?? [])].reverse().slice(0, 7);

  return (
    <GlassPanel padding="large" className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-brand">Daily check-ins</h3>
          <p className="text-sm text-muted mt-1">{summary}</p>
        </div>
        <button type="button" onClick={requestCheckIn} className={secondaryButton}>
          Check in now
        </button>
      </div>

      <form
        onSubmit={e => {
          e.preventDefault();
          void save(true);
        }}
        className="space-y-4"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs font-semibold text-muted mb-1.5">Time</span>
            <input type="time" required value={time} onChange={e => setTime(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="block text-xs font-semibold text-muted mb-1.5">Until</span>
            <input
              type="date"
              value={endDate}
              min={today}
              onChange={e => setEndDate(e.target.value)}
              aria-describedby="checkin-until-hint"
              className={inputClass}
            />
            <span id="checkin-until-hint" className="block text-xs text-muted mt-1">
              Leave empty to keep going until you turn check-ins off.
            </span>
          </label>
        </div>

        <fieldset>
          <legend className="text-xs font-semibold text-muted mb-1.5">Days</legend>
          <div className="flex flex-wrap gap-1.5">
            {WEEK.map(({ day, short, name }) => {
              const on = days.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={on}
                  aria-label={name}
                  onClick={() => setDays(prev => (on ? prev.filter(d => d !== day) : [...prev, day]))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    on ? 'bg-brand text-on-brand border-brand' : 'border-ink/15 text-body hover:border-brand/50'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        </fieldset>

        {canEmail && (
          <label className="flex items-center gap-2 text-sm text-body">
            <input type="checkbox" checked={email} onChange={e => setEmail(e.target.checked)} className="w-4 h-4 accent-brand" />
            Email me a reminder at this time
          </label>
        )}

        {problem && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2.5 rounded-xl bg-brand text-on-brand text-sm font-bold hover:bg-brand-hover disabled:opacity-50 transition-colors"
          >
            {plan?.enabled ? 'Save changes' : 'Start check-ins'}
          </button>
          {plan?.enabled && (
            <button type="button" onClick={() => void save(false)} disabled={saving} className={secondaryButton}>
              Turn off
            </button>
          )}
        </div>
      </form>

      {recent.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted mb-2">Recent check-ins</h4>
          <ul className="divide-y divide-ink/10 text-sm">
            {recent.map(c => (
              <li key={c.date} className="py-2 flex flex-wrap gap-x-3 gap-y-0.5">
                <span className="text-muted w-28 shrink-0">
                  {new Date(`${c.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                </span>
                <span className={`font-semibold ${STATUS_COLOR[c.status]}`}>{STATUS_LABEL[c.status]}</span>
                {c.note && <span className="text-body basis-full sm:basis-auto min-w-0">{c.note}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </GlassPanel>
  );
};
