import type { VentureState } from '../types/venture';
import { MODULE_LABELS, isModuleStage, type ModuleStage } from '../data/ventureModules';
import { parseMoney } from './whatIf';
import { addDays, dayKey } from './checkIn';
import { EMPTY_DESK, MAX_AMOUNT, MAX_ENTRIES, balanceOf, moneyStats, pickAccount, rupees, runwayText } from './money';

/** Changes Nova can make to the venture. Each one waits for the founder to confirm it. */
export type NovaWriteAction =
  | { type: 'add_goal'; title: string }
  | { type: 'complete_goal'; id: string; title: string }
  | { type: 'complete_step'; id: string; title: string }
  | { type: 'mark_alerts_read' }
  | { type: 'scan_alerts' }
  | { type: 'log_sale' | 'log_expense'; amount: number; accountId: string; account: string; note?: string; date: string };

/** Everything Nova can do besides answering. Opening a page happens at once; every change needs a "yes". */
export type NovaAction = { type: 'navigate'; page: ModuleStage } | NovaWriteAction;

export interface NovaReply {
  reply: string;
  action?: NovaAction;
}

/** What Nova needs to know about an alert in the founder's feed. */
export interface NovaAlert {
  headline: string;
  severity?: string;
  isRead: boolean;
}

export const NOVA_OFFLINE_REPLY =
  "I can't reach the AI service right now. I can still open any page, list and update this week's goals, read your unread alerts and check sales. Try \"Take me to my plan\".";

// Words founders use for each page. Longer phrases are tried first, so "cash forecast" wins over "cash".
const PAGE_WORDS: Record<ModuleStage, string[]> = {
  overview: ['overview', 'home', 'dashboard'],
  dna: ['blueprint', 'validation', 'business dna'],
  market: ['market', 'markets', 'locations', 'location'],
  competitor: ['competition', 'competitors', 'competitor', 'peers', 'rivals'],
  business: ['business model', 'marketing', 'pricing'],
  financial: ['cash forecast', 'cash', 'forecast', 'finance', 'finances', 'loans', 'loan', 'funding', 'runway'],
  money: ['money desk', 'money', 'sales', 'expenses', 'spending', 'transactions', 'accounts', 'ledger'],
  documents: ['document vault', 'documents', 'document', 'vault', 'licences', 'licence', 'licenses', 'license', 'certificates', 'papers'],
  activity: ['activity log', 'audit log', 'activity'],
  decisions: ['risk survey', 'risks', 'risk'],
  resources: ['resources', 'launch kit', 'templates'],
  roadmap: ['90-day brief', '90 day brief', '90-day plan', '90 day plan', 'roadmap', 'brief', 'plan'],
  operate: ['operating os', 'experts', 'expert', 'goals', 'goal', 'tasks'],
  strategy: ['live alerts', 'alerts', 'notifications', 'news', 'signals']
};

const PAGE_PATTERNS = (Object.entries(PAGE_WORDS) as Array<[ModuleStage, string[]]>)
  .flatMap(([page, words]) => words.map(word => ({ page, word })))
  .sort((a, b) => b.word.length - a.word.length)
  .map(({ page, word }) => ({ page, re: new RegExp(`\\b${word}\\b`) }));

// "Hey Nova," / "OK Nova" in front of a request.
const WAKE_PREFIX = /^(?:(?:hey|ok|okay)\s+)?(?:nova[,!.]?\s+)?/i;
const POLITE_PREFIX = /^(?:please\s+|can you\s+|could you\s+)?/i;
// A request that starts by asking to go somewhere: "take me to…", "open…", "show me…".
const NAV_REQUEST = /^(?:please\s+|can you\s+|could you\s+)?(take me|go|bring me|jump|switch|navigate|open|show me|show)\b/;

function findPage(text: string): ModuleStage | null {
  return PAGE_PATTERNS.find(p => p.re.test(text))?.page ?? null;
}

const navigate = (page: ModuleStage): NovaReply => ({
  reply: `Opening ${MODULE_LABELS[page]}.`,
  action: { type: 'navigate', page }
});

type GoalAction = Extract<NovaWriteAction, { type: 'complete_goal' }>;
type StepAction = Extract<NovaWriteAction, { type: 'complete_step' }>;

/** This week's open goals, in the order Nova reads them out ("goal 2" is the second). */
export function openGoals(venture: VentureState): GoalAction[] {
  return (venture.operatingMetrics?.weeklyGoals ?? [])
    .filter(g => !g.completed)
    .map(g => ({ type: 'complete_goal', id: g.id, title: g.title }));
}

/** The 90-day plan's steps that aren't done yet. */
export function openSteps(venture: VentureState): StepAction[] {
  return (venture.weeklyRoadmap ?? [])
    .filter(s => !s.completed)
    .map(s => ({ type: 'complete_step', id: s.id, title: `${s.week}: ${s.action}` }));
}

function cleanTitle(raw: string): string | null {
  const title = raw
    .trim()
    .replace(/^["'“‘]+|["'”’.!?]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (title.length < 3 || title.length > 140) return null;
  return title.charAt(0).toUpperCase() + title.slice(1);
}

const IGNORED_WORDS = new Set(['the', 'a', 'an', 'my', 'our', 'goal', 'goals', 'step', 'steps', 'task', 'to', 'of', 'for', 'and', 'as', 'this', 'week', 'weeks', 'plan', '90', 'day', 'item']);
const contentWords = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(w => w && !IGNORED_WORDS.has(w));

/** Open goals and 90-day steps the founder's words point at. */
function findOpenItems(query: string, venture: VentureState): Array<GoalAction | StepAction> {
  const q = query.toLowerCase().replace(/^the\s+/, '').trim();
  const numbered = q.match(/^(?:goal\s*)?(?:number\s*)?#?(\d{1,2})$/);
  if (numbered) {
    const goal = openGoals(venture)[Number(numbered[1]) - 1];
    return goal ? [goal] : [];
  }
  const pool = /\bgoals?\b/.test(q)
    ? openGoals(venture)
    : /\b(steps?|plan|weeks?)\b/.test(q)
      ? openSteps(venture)
      : [...openGoals(venture), ...openSteps(venture)];
  const wanted = contentWords(q);
  if (wanted.length === 0) return [];
  const scored = pool
    .map(item => {
      const have = new Set(contentWords(item.title));
      return { item, score: wanted.filter(w => have.has(w)).length / wanted.length };
    })
    .filter(x => x.score >= 0.6);
  // A full match beats a partial one; only a tie needs the founder to say more.
  const best = Math.max(0, ...scored.map(x => x.score));
  return scored.filter(x => x.score === best).map(x => x.item);
}

export function describeAction(action: NovaAction): string {
  switch (action.type) {
    case 'navigate':
      return `Open ${MODULE_LABELS[action.page]}`;
    case 'add_goal':
      return `Add "${action.title}" to this week's goals`;
    case 'complete_goal':
      return `Mark the goal "${action.title}" as done`;
    case 'complete_step':
      return `Mark the 90-day step "${action.title}" as done`;
    case 'mark_alerts_read':
      return 'Mark all alerts as read';
    case 'scan_alerts':
      return 'Scan the news for new alerts now';
    case 'log_sale':
    case 'log_expense': {
      const sale = action.type === 'log_sale';
      const note = action.note ? ` (${action.note})` : '';
      // resolveAction allows only today or yesterday.
      const day = action.date === dayKey(new Date()) ? '' : ' for yesterday';
      return `Log ${sale ? 'a sale' : 'an expense'} of ${rupees(action.amount)}${note} ${sale ? 'to' : 'from'} ${action.account}${day}`;
    }
  }
}

/** What Nova says once a confirmed change has been made. */
export function doneText(action: NovaWriteAction): string {
  switch (action.type) {
    case 'add_goal':
      return `Done. "${action.title}" is on this week's goals.`;
    case 'complete_goal':
      return `Done. "${action.title}" is marked as done.`;
    case 'complete_step':
      return 'Done. That 90-day step is marked as done.';
    case 'mark_alerts_read':
      return 'Done. All alerts are marked as read.';
    case 'scan_alerts':
      return 'Scan finished. Say "What needs my attention?" to hear anything new.';
    case 'log_sale':
      return `Logged: a ${rupees(action.amount)} sale to ${action.account}.`;
    case 'log_expense':
      return `Logged: ${rupees(action.amount)} spent from ${action.account}.`;
  }
}

function cleanNote(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const note = raw
    .replace(/^["'“‘]+|["'”’.!?,]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
  return note.length >= 2 ? note : undefined;
}

// Nova words every proposal itself, so the AI can never claim a change was made.
const propose = (action: NovaWriteAction): NovaReply => ({
  reply: `${describeAction(action)}? Say "yes" to confirm or "no" to cancel.`,
  action
});

/**
 * Checks a proposed change against the venture as it is now. Returns null when the change isn't one Nova
 * may make, or no longer applies (the goal is already done, there are no unread alerts…).
 */
export function resolveAction(
  raw: unknown,
  venture: VentureState,
  alerts: NovaAlert[],
  now = new Date()
): NovaWriteAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  switch (a.type) {
    case 'log_sale':
    case 'log_expense': {
      const desk = venture.money ?? EMPTY_DESK;
      const amount = typeof a.amount === 'number' ? a.amount : parseMoney(a.amount);
      if (desk.entries.length >= MAX_ENTRIES || !(amount > 0) || amount > MAX_AMOUNT) return null;
      // A change Nova proposed names its account by id, and that account must still be there.
      const account =
        typeof a.accountId === 'string'
          ? desk.accounts.find(x => x.id === a.accountId)
          : pickAccount(desk, typeof a.account === 'string' ? a.account : '');
      if (!account) return null;
      const today = dayKey(now);
      const yesterday = dayKey(addDays(now, -1));
      const note = cleanNote(a.note);
      return {
        type: a.type === 'log_sale' ? 'log_sale' : 'log_expense',
        amount: Math.round(amount * 100) / 100,
        accountId: account.id,
        account: account.name,
        ...(note ? { note } : {}),
        date: a.date === today || a.date === yesterday ? a.date : a.day === 'yesterday' ? yesterday : today
      };
    }
    case 'add_goal': {
      const title = typeof a.title === 'string' ? cleanTitle(a.title) : null;
      return title ? { type: 'add_goal', title } : null;
    }
    case 'complete_goal':
      return openGoals(venture).find(g => g.id === a.id) ?? null;
    case 'complete_step':
      return openSteps(venture).find(s => s.id === a.id) ?? null;
    case 'mark_alerts_read':
      return alerts.some(x => !x.isRead) ? { type: 'mark_alerts_read' } : null;
    case 'scan_alerts':
      return { type: 'scan_alerts' };
    default:
      return null;
  }
}

// Whole words only, so laughing ("haha") is not a yes.
const YES = /^(?:(?:yes|yeah|yep|yup|sure|ok|okay|confirm|confirmed|do it|go ahead|please|please do|haan|ha|ji)(?:\s+|$))+$/;
const NO = /^(?:(?:no|nope|cancel|stop|don't|do not|not now|leave it|nahin|nahi|mat karo)(?:\s+|$))+$/;

/** A plain yes or no to a pending change. Anything else is neither, so the change is not made. */
export function confirmationAnswer(text: string): 'yes' | 'no' | null {
  const t = text
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^nova\s+/, '');
  if (YES.test(t)) return 'yes';
  if (NO.test(t)) return 'no';
  return null;
}

const NO_ACCOUNTS =
  'First add the accounts your money goes into (bank, UPI or the cash box) on the Money desk. Say "Open money desk".';
const LOG = /^(?:log|record|add|note|enter|write)\s+(?:down\s+)?(?:a\s+|an\s+|the\s+|my\s+|our\s+)?(?:new\s+)?(?:(?:today's|yesterday's)\s+)?(sales?|income|expenses?|spending|purchase)\b(.*)$/i;
const SOLD = /^(?:i\s+|we\s+)?sold\s+(.+?)\s+(?:for|worth|at)\s+(.+)$/i;
const SPENT = /^(?:i\s+|we\s+)?(?:spent|paid)\s+(.+)$/i;
const DAY_TOTAL = /^(?:today's|todays|yesterday's)\s+sales\s+(?:were|was|are|is|came to)\s+(.+)$/i;
// "for 3 boxes in cash": the note stops where the account starts.
const noteFrom = (s: string) => s.match(/\b(?:for|on)\s+(.+)$/i)?.[1].split(/\s+(?:in|from|by|via|using|through)\s+/i)[0];

/** "Log a sale of ₹500 in cash", "I sold 3 boxes for 1,200", "Spent 300 on packaging", "Today's sales were 4,500". */
function logRequest(said: string, venture: VentureState, now: Date): NovaReply | null {
  const s = said.replace(/[’`]/g, "'");
  let m: RegExpMatchArray | null;
  let found: { sale: boolean; amount: string; note?: string } | null = null;
  if ((m = s.match(DAY_TOTAL))) found = { sale: true, amount: m[1], note: "Day's sales" };
  else if ((m = s.match(SOLD))) found = { sale: true, amount: m[2], note: m[1] };
  else if ((m = s.match(SPENT))) found = { sale: false, amount: m[1], note: noteFrom(m[1]) };
  else if ((m = s.match(LOG))) found = { sale: /^(?:sales?|income)$/i.test(m[1]), amount: m[2], note: noteFrom(m[2]) };
  if (!found) return null;

  const desk = venture.money ?? EMPTY_DESK;
  if (desk.accounts.length === 0) return { reply: NO_ACCOUNTS };
  if (desk.entries.length >= MAX_ENTRIES) return { reply: 'The money desk is full. Delete old entries there to log new ones.' };
  const amount = parseMoney(found.amount);
  if (!amount) {
    return { reply: `How much was it? Say the amount too, like "${found.sale ? 'Log a sale of ₹500' : 'Spent ₹300 on packaging'}".` };
  }
  if (amount > MAX_AMOUNT) return { reply: "That's more than ₹100 crore in one entry. Check the amount and say it again." };
  const action = resolveAction(
    {
      type: found.sale ? 'log_sale' : 'log_expense',
      amount,
      account: s,
      note: found.note,
      day: /\byesterday(?:'s)?\b/i.test(s) ? 'yesterday' : 'today'
    },
    venture,
    [],
    now
  );
  return action ? propose(action) : { reply: NO_ACCOUNTS };
}

/** Requests to change something: add a goal, tick one off, log a sale or expense, clear alerts, scan the news. */
function answerChange(said: string, venture: VentureState, alerts: NovaAlert[], now: Date): NovaReply | null {
  const s = said.replace(POLITE_PREFIX, '').replace(/[.!]+$/, '').trim();

  if (
    /^(?:mark|set)\s+(?:all\s+)?(?:my\s+|the\s+)?(?:alerts|notifications)\s+(?:as\s+)?read$/i.test(s) ||
    /^(?:clear|dismiss)\s+(?:all\s+)?(?:my\s+|the\s+)?(?:alerts|notifications)$/i.test(s)
  ) {
    return alerts.some(a => !a.isRead) ? propose({ type: 'mark_alerts_read' }) : { reply: 'No unread alerts.' };
  }

  if (/^(?:scan|check|refresh)\s+(?:for\s+)?(?:the\s+)?(?:new\s+|latest\s+|today's\s+)?(?:news|alerts|signals)(?:\s+now)?$/i.test(s)) {
    return propose({ type: 'scan_alerts' });
  }

  const add =
    s.match(/^(?:add|create|set)\s+(?:a\s+)?(?:new\s+)?goal(?:\s+(?:to|called|named|for))?\s*[:\-–]?\s*(.+)$/i) ??
    s.match(/^new\s+goal\s*[:\-–]?\s*(.+)$/i) ??
    s.match(/^add\s+(.+?)\s+to\s+(?:my\s+|our\s+|this week's\s+|the\s+)?(?:weekly\s+)?goals?$/i);
  if (add) {
    const title = cleanTitle(add[1]);
    return title ? propose({ type: 'add_goal', title }) : { reply: 'A goal needs 3 to 140 characters. What should it say?' };
  }

  const money = logRequest(s, venture, now);
  if (money) return money;

  const done = s.match(/^(?:mark|tick off|check off|tick|complete|finish)\s+(.+?)(?:\s+(?:as\s+)?(?:done|complete|completed|finished))?$/i);
  if (done) {
    const matches = findOpenItems(done[1], venture);
    if (matches.length === 1) return propose(matches[0]);
    if (matches.length === 0) {
      return { reply: `I couldn't find an open goal or 90-day step matching "${done[1]}". Say "List today's goals" to see them.` };
    }
    return {
      reply: `More than one item matches:\n${matches
        .slice(0, 4)
        .map(m => `- ${m.title}`)
        .join('\n')}\n\nSay a few more words from the one you mean.`
    };
  }
  return null;
}

function goalsReply(venture: VentureState): NovaReply {
  const open = openGoals(venture);
  const next = (venture.weeklyRoadmap ?? []).find(item => !item.completed);
  if (open.length === 0 && !next) {
    return { reply: 'No open goals right now. Say "Add a goal" and what it is, and I\'ll add it.' };
  }
  const parts: string[] = [];
  if (open.length > 0) {
    parts.push(`**Open goals this week**\n${open.map((g, i) => `${i + 1}. ${g.title}`).join('\n')}`);
  } else {
    parts.push('No open goals this week.');
  }
  if (next) parts.push(`**Next on your 90-day plan** (${next.week}): ${next.action}`);
  if (open.length > 0) parts.push('Say "Mark goal 1 as done" to tick one off.');
  return { reply: parts.join('\n\n') };
}

function salesReply(venture: VentureState, now: Date): NovaReply {
  const desk = venture.money;
  if (!desk?.accounts.length) {
    return {
      reply:
        'No sales are logged yet. Add the accounts your money goes into on the Money desk, then tell me each sale, like "Log a sale of ₹500".'
    };
  }
  const s = moneyStats(desk, now);
  const today =
    s.todayCount === 0
      ? '**Nothing logged today yet.**'
      : `**Today's sales: ${rupees(s.todaySales)}** from ${s.todayCount} ${s.todayCount === 1 ? 'sale' : 'sales'}.`;
  return { reply: `${today}\nYesterday: ${rupees(s.yesterdaySales)}. This month so far: ${rupees(s.monthSales)}.` };
}

function cashReply(venture: VentureState, now: Date): NovaReply {
  const desk = venture.money;
  if (!desk?.accounts.length) {
    return { reply: 'Add your bank, UPI and cash accounts on the Money desk, and I can tell you your cash, spending and runway.' };
  }
  const s = moneyStats(desk, now);
  const accounts = desk.accounts.map(a => `- ${a.name}: ${rupees(balanceOf(desk, a))}`).join('\n');
  return {
    reply: `**Cash across your accounts: ${rupees(s.cash)}**\n${accounts}\n\nSpent this month: ${rupees(s.monthSpent)}. ${runwayText(s.runway)}`
  };
}

// Questions about the money itself; "How do I cut my expenses?" is advice, so it goes to the AI.
const CASH_QUESTION =
  /\b(?:how much (?:cash|money|did i spend|did we spend|have i spent|have we spent|is left|do i have|do we have)|how long (?:will|can|does) (?:my |our |the )?(?:cash|money)|what(?:'s| is| are) (?:my |our |the )?(?:cash|bank balance|balance|runway|burn|spending|expenses)|(?:cash|bank) balance|(?:cash|money) left)\b/;

const SEVERITY_LABEL: Record<string, string> = { critical: 'Critical', opportunity: 'Opportunity', watch: 'Watch' };

function alertsReply(alerts: NovaAlert[]): NovaReply {
  const unread = alerts.filter(a => !a.isRead);
  if (unread.length === 0) return { reply: 'No unread alerts. Say "Open alerts" to see the full feed.' };
  const top = unread
    .slice(0, 3)
    .map(a => `- **${SEVERITY_LABEL[a.severity ?? ''] ?? 'Watch'}:** ${a.headline}`)
    .join('\n');
  const more = unread.length > 3 ? `\n\n${unread.length - 3} more in Live alerts.` : '';
  return { reply: `**${unread.length} unread ${unread.length === 1 ? 'alert' : 'alerts'}**\n${top}${more}` };
}

/**
 * Answers the requests Nova can settle from the founder's own data, instantly and without the AI:
 * changes (proposed, never made here), going to a page, this week's goals, sales, and unread alerts.
 * Returns null for anything else.
 */
export function answerLocally(text: string, venture: VentureState, alerts: NovaAlert[], now = new Date()): NovaReply | null {
  const said = text.trim().replace(WAKE_PREFIX, '');
  const change = answerChange(said, venture, alerts, now);
  if (change) return change;

  const t = said.toLowerCase().replace(/[’`]/g, "'");
  const verb = t.match(NAV_REQUEST)?.[1];
  const page = findPage(t);

  // "Take me to / open / go to …" is always navigation; "show me …" lets a data question win first.
  if (verb && page && !verb.startsWith('show')) return navigate(page);

  if (/\b(goals?|to-?dos?|tasks?)\b/.test(t) && /\b(today|today's|this week|my|our|list|pending|due|open)\b/.test(t)) {
    return goalsReply(venture);
  }
  if (/\b(sales?|sold|sell|revenue)\b/.test(t) && /\b(today|today's|this week|this month|how (are|is|were|was|much|many))\b/.test(t)) {
    return salesReply(venture, now);
  }
  if (CASH_QUESTION.test(t) && !/\bforecast\b/.test(t)) return cashReply(venture, now);
  if (/\b(alerts?|notifications?)\b/.test(t) || /\bneeds? (my )?attention\b/.test(t) || /\b(today's|latest|any) news\b/.test(t)) {
    return alertsReply(alerts);
  }

  if (page && (verb || /^where\b/.test(t))) return navigate(page);
  return null;
}

/**
 * Turns the AI's JSON into a reply Nova may act on. A page outside the workspace list, or a change that
 * isn't allowed or doesn't match the venture, is dropped.
 */
export function parseNovaReply(raw: unknown, venture: VentureState, alerts: NovaAlert[]): NovaReply {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const change = resolveAction(obj.action, venture, alerts);
  if (change) return propose(change);
  // The AI asked for a change Nova won't make, so its words about that change can't go out either.
  const asked = obj.action && typeof obj.action === 'object' ? (obj.action as Record<string, unknown>).type : undefined;
  if (asked && asked !== 'navigate') {
    return {
      reply:
        "I can't make that change, so nothing was changed. I can add goals, tick off goals and 90-day steps, log sales and expenses on the Money desk, mark alerts as read and scan the news."
    };
  }
  const reply = typeof obj.reply === 'string' ? obj.reply.trim().slice(0, 2000) : '';
  const page = typeof obj.page === 'string' && isModuleStage(obj.page as ModuleStage) ? (obj.page as ModuleStage) : null;
  if (page) return { reply: reply || navigate(page).reply, action: { type: 'navigate', page } };
  return { reply: reply || NOVA_OFFLINE_REPLY };
}
