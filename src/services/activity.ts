/** The founder's activity log: what they, Nova and Genesis did in the account, as the server keeps it. */
import { MODULE_LABELS, isModuleStage } from '../data/ventureModules';
import type { VentureEvolutionStage } from '../types/venture';
import { apiFetch } from './http';

export interface ActivityEntry {
  id: number;
  action: string;
  /** Epoch ms. */
  at: number;
  /** What happened, in words (kept encrypted on the server); '' for lines without it. */
  text: string;
  details: Record<string, unknown>;
}

/** The newest 50 lines, or the 50 before line `before`. */
export const fetchActivity = (before?: number) =>
  apiFetch<{ entries: ActivityEntry[]; more: boolean }>(`/api/activity${before ? `?before=${before}` : ''}`);

type Who = 'You' | 'Nova' | 'Genesis';

const LINES: Record<string, { who: Who; text?: string }> = {
  nova_action: { who: 'Nova' },
  nova_navigate: { who: 'Nova' },
  document_filed: { who: 'Nova' },
  renewal_reminder_sent: { who: 'Nova' },
  checkin_reminder_sent: { who: 'Nova' },
  daily_check: { who: 'Nova' },
  document_updated: { who: 'You' },
  document_removed: { who: 'You' },
  register_otp_verified: { who: 'You', text: 'Created your account' },
  signin_otp_verified: { who: 'You', text: 'Signed in' },
  password_reset: { who: 'You', text: 'Reset your password' },
  user_signed_out: { who: 'You', text: 'Signed out' },
  encrypted_profile_updated: { who: 'You', text: 'Updated your profile' }
};

// For Nova's changes logged before their text was kept.
const CHANGES: Record<string, string> = {
  add_goal: "Add a goal to this week's goals",
  complete_goal: 'Mark a goal as done',
  complete_step: 'Mark a 90-day step as done',
  mark_alerts_read: 'Mark all alerts as read',
  scan_alerts: 'Scan the news for new alerts',
  log_sale: 'Log a sale',
  log_expense: 'Log an expense'
};

const OUTCOMES: Record<string, string> = {
  done: 'Done',
  declined: 'You said no',
  dropped: 'Not confirmed',
  not_possible: "Couldn't be done",
  already_done: 'Already done',
  failed: 'Failed'
};

/** Who did it and what, in words the founder reads. `outcome` is how a change Nova proposed ended. */
export function describeActivity(e: ActivityEntry): { who: Who; text: string; outcome?: string } {
  const line = LINES[e.action] ?? { who: 'Genesis' as const };
  const d = e.details;
  if (e.action === 'nova_action') {
    return { who: 'Nova', text: e.text || CHANGES[String(d.type)] || 'A change', outcome: OUTCOMES[String(d.outcome)] };
  }
  if (e.action === 'nova_navigate') {
    const page = String(d.page) as VentureEvolutionStage;
    return { who: 'Nova', text: `Opened ${isModuleStage(page) ? MODULE_LABELS[page] : 'a page'}` };
  }
  return { who: line.who, text: e.text || line.text || e.action.replace(/_/g, ' ') };
}
