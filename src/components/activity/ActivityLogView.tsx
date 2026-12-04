import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { GlassPanel } from '../ui/GlassPanel';
import { useAuth } from '../../context/AuthContext';
import { addDays, dayKey } from '../../services/checkIn';
import { describeActivity, fetchActivity, type ActivityEntry } from '../../services/activity';
import { primaryButton } from '../money/shared';

const WHO_TONE = { Nova: 'text-brand bg-brand/10', You: 'text-ink bg-ink/5', Genesis: 'text-muted bg-ink/5' };
const OUTCOME_TONE: Record<string, string> = {
  Done: 'text-positive bg-positive/10',
  "Couldn't be done": 'text-negative bg-negative/10',
  Failed: 'text-negative bg-negative/10'
};

function dayHeading(day: string, now: Date): string {
  if (day === dayKey(now)) return 'Today';
  if (day === dayKey(addDays(now, -1))) return 'Yesterday';
  return new Date(`${day}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
}

/** Everything the founder, Nova and Genesis did in the account, newest first. */
export const ActivityLogView: React.FC = () => {
  const { user, openAuthModal } = useAuth();
  const [entries, setEntries] = useState<ActivityEntry[] | null>(null);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState('');

  const load = async (before?: number) => {
    setLoading(true);
    setProblem('');
    try {
      const page = await fetchActivity(before);
      setEntries(prev => (before ? [...(prev ?? []), ...page.entries] : page.entries));
      setMore(page.more);
    } catch {
      setProblem("Your activity couldn't be loaded. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setEntries(null);
    if (user) void load();
  }, [user?.id]);

  const now = new Date();
  const days: Array<{ day: string; lines: ActivityEntry[] }> = [];
  for (const e of entries ?? []) {
    const day = dayKey(new Date(e.at));
    const last = days[days.length - 1];
    if (last?.day === day) last.lines.push(e);
    else days.push({ day, lines: [e] });
  }

  return (
    <div className="w-full min-h-screen pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-3xl mx-auto space-y-8 text-left">
        <header className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">Activity log</h1>
          <p className="text-body leading-relaxed">
            Everything you and Nova did in your account, newest first: changes Nova made after you said yes, documents it
            filed, reminders it sent and your sign-ins. Only you can see it.
          </p>
        </header>

        {!user ? (
          <GlassPanel padding="large" className="space-y-4">
            <p className="text-sm text-body">Sign in to see your activity log.</p>
            <button type="button" onClick={() => openAuthModal('signin')} className={primaryButton}>
              Sign in
            </button>
          </GlassPanel>
        ) : entries === null && loading ? (
          <p className="flex items-center gap-2 text-sm text-muted">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            Loading your activity…
          </p>
        ) : entries?.length === 0 ? (
          <GlassPanel padding="large">
            <p className="text-sm text-body leading-relaxed">
              Nothing here yet. When Nova makes a change you said yes to, files a document or sends you a reminder, it
              shows up here.
            </p>
          </GlassPanel>
        ) : (
          days.map(({ day, lines }) => (
            <section key={day} aria-labelledby={`day-${day}`} className="space-y-2">
              <h2 id={`day-${day}`} className="text-sm font-bold text-ink">
                {dayHeading(day, now)}
              </h2>
              <GlassPanel padding="none">
                <ul className="divide-y divide-ink/10">
                  {lines.map(e => {
                    const { who, text, outcome } = describeActivity(e);
                    return (
                      <li key={e.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 px-4 py-3 sm:px-5">
                        <time dateTime={new Date(e.at).toISOString()} className="text-xs text-muted pt-0.5 tabular-nums">
                          {new Date(e.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                        </time>
                        <p className="text-sm text-ink leading-relaxed break-words">
                          <span className={`mr-2 px-2 py-0.5 rounded-full text-xs font-semibold ${WHO_TONE[who]}`}>{who}</span>
                          {text}
                          {outcome && (
                            <span
                              className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap ${
                                OUTCOME_TONE[outcome] ?? 'text-muted bg-ink/5'
                              }`}
                            >
                              {outcome}
                            </span>
                          )}
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </GlassPanel>
            </section>
          ))
        )}

        {problem && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        {user && (more || (problem && entries === null)) && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(entries?.length ? entries[entries.length - 1].id : undefined)}
            className="min-h-[44px] px-4 rounded-xl border border-ink/15 text-sm font-semibold text-ink hover:border-brand/40 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Loading…' : more ? 'Show older activity' : 'Try again'}
          </button>
        )}
      </div>
    </div>
  );
};
