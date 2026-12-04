/**
 * The money desk: the accounts a venture's money sits in, the sales and expenses the founder logs against
 * them, and the figures worked out from those. Amounts are rupees; days are the founder's local days.
 */
import type { MoneyAccount, MoneyDesk, MoneyEntry, MoneyRepeat } from '../types/venture';
import { addDays, dayKey } from './checkIn';

export const EMPTY_DESK: MoneyDesk = { accounts: [], entries: [] };

// shortcut: entries live in the venture snapshot, whose cloud save is capped at 1 MB (about 8,000 entries);
// move them to their own server table before founders need more than this.
export const MAX_ENTRIES = 5000;
export const MAX_ACCOUNTS = 20;
/** ₹100 crore: anything bigger in one entry is a typo. */
export const MAX_AMOUNT = 1e9;

export const ACCOUNT_KINDS: Record<MoneyAccount['kind'], string> = {
  bank: 'Bank account',
  upi: 'UPI',
  cash: 'Cash',
  card: 'Card',
  gateway: 'Payment gateway'
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** ₹1,20,000.50: exact, with Indian digit grouping. */
export const rupees = (n: number) =>
  `${n < 0 ? '-' : ''}₹${Math.abs(n).toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const addEntry = (desk: MoneyDesk, entry: Omit<MoneyEntry, 'id'>): MoneyDesk => ({
  ...desk,
  entries: [...desk.entries, { ...entry, id: newId('m') }]
});

export const addAccount = (desk: MoneyDesk, account: Omit<MoneyAccount, 'id'>): MoneyDesk => ({
  ...desk,
  accounts: [...desk.accounts, { ...account, id: newId('acct') }]
});

/** What the account holds now: the opening balance, plus sales (less gateway fees) and less expenses from its opening day on. */
export function balanceOf(desk: MoneyDesk, account: MoneyAccount): number {
  return round2(
    desk.entries.reduce(
      (sum, e) =>
        e.accountId === account.id && e.date >= account.openedOn
          ? sum + (e.kind === 'sale' ? e.amount - (e.fee ?? 0) : -e.amount)
          : sum,
      account.openingBalance
    )
  );
}

const sumOf = (entries: MoneyEntry[], kind: MoneyEntry['kind'], from: string, to: string) =>
  round2(entries.reduce((sum, e) => (e.kind === kind && e.date >= from && e.date <= to ? sum + e.amount : sum), 0));
/** Expenses, and the fees gateways kept from sales. */
const spentOf = (entries: MoneyEntry[], from: string, to: string) =>
  round2(entries.reduce((sum, e) => (e.date >= from && e.date <= to ? sum + (e.kind === 'expense' ? e.amount : e.fee ?? 0) : sum), 0));

const dayNumber = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86_400_000;

export interface MoneyStats {
  todaySales: number;
  /** Sales logged today. */
  todayCount: number;
  yesterdaySales: number;
  /** This calendar month so far. */
  monthSales: number;
  monthSpent: number;
  /** Across all accounts. */
  cash: number;
  /** Months the cash lasts at the current rate; 'profitable' when sales cover spending; null until there's a week of entries. */
  runway: number | 'profitable' | null;
}

export function moneyStats(desk: MoneyDesk, now: Date): MoneyStats {
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const monthStart = `${today.slice(0, 8)}01`;
  const cash = round2(desk.accounts.reduce((sum, a) => sum + balanceOf(desk, a), 0));
  // The rate needs a week of history: up to the last 30 days of it, scaled to a 30-day month.
  const first = [...desk.accounts.map(a => a.openedOn), ...desk.entries.map(e => e.date)].sort()[0] ?? today;
  const days = Math.min(30, dayNumber(today) - dayNumber(first) + 1);
  const from = dayKey(addDays(now, 1 - days));
  const sold = sumOf(desk.entries, 'sale', from, today);
  const spent = spentOf(desk.entries, from, today);
  const burn = ((spent - sold) * 30) / days;
  return {
    todaySales: sumOf(desk.entries, 'sale', today, today),
    todayCount: desk.entries.filter(e => e.kind === 'sale' && e.date === today).length,
    yesterdaySales: sumOf(desk.entries, 'sale', yesterday, yesterday),
    monthSales: sumOf(desk.entries, 'sale', monthStart, today),
    monthSpent: spentOf(desk.entries, monthStart, today),
    cash,
    runway: days < 7 || sold + spent === 0 ? null : burn <= 0 ? 'profitable' : Math.max(0, Math.floor((cash / burn) * 10) / 10)
  };
}

/** The runway in a sentence, for the money desk and Nova. */
export function runwayText(runway: MoneyStats['runway']): string {
  if (runway === null) return 'Log a week of sales and spending to see how long your cash lasts.';
  if (runway === 'profitable') return 'Sales cover spending, so your cash is not running down.';
  return runway === 0 ? 'At this rate your cash has run out.' : `At this rate your cash lasts about ${runway} months.`;
}

const KIND_WORDS: Array<[MoneyAccount['kind'], RegExp]> = [
  ['cash', /\bcash\b/],
  ['upi', /\b(?:upi|gpay|google pay|phonepe|phone pe|paytm|bhim)\b/],
  ['card', /\bcard\b/],
  ['gateway', /\b(?:razorpay|gateway|online)\b/],
  ['bank', /\b(?:bank|neft|imps|rtgs|cheque)\b/]
];
// Words in many account names, so they can't pick one account over another.
const GENERIC = new Set(['account', 'bank', 'current', 'savings', 'saving', 'the', 'my', 'our', 'and', 'box', 'main', 'business']);
const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{N}]+/u);

/** The account the founder names ("in cash", "on PhonePe", "to SBI"), else their first account. */
export function pickAccount(desk: MoneyDesk, said: string): MoneyAccount | null {
  const t = said.toLowerCase();
  const saidWords = new Set(words(t));
  return (
    desk.accounts.find(a => words(a.name).some(w => w.length > 2 && !GENERIC.has(w) && saidWords.has(w))) ??
    desk.accounts.find(a => KIND_WORDS.some(([kind, re]) => kind === a.kind && re.test(t))) ??
    desk.accounts[0] ??
    null
  );
}

/** Why an account name can't be used, or null. A long run of digits looks like a full account or card number. */
export function accountNameProblem(name: string): string | null {
  const n = name.trim();
  if (n.length < 2 || n.length > 60) return 'Give the account a name of 2 to 60 characters.';
  if (/\d{5,}/.test(n.replace(/[\s-]/g, ''))) return 'Use only the last 4 digits of an account or card number.';
  return null;
}

/** Text read from a statement, bill or gateway, safe to keep: long digit runs (account, card or reference numbers) cut to their last 4. */
export const cleanNote = (text: string) =>
  text
    .replace(/\d{5,}/g, digits => `…${digits.slice(-4)}`)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);

export const MAX_REPEATS = 50;

const monthAfter = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};

/** Makes `entry` come back on the same day every month. It is the first one, so Genesis logs from next month. */
export const addRepeat = (desk: MoneyDesk, entry: Omit<MoneyEntry, 'id'>): MoneyDesk => ({
  ...desk,
  repeats: [
    ...(desk.repeats ?? []),
    {
      id: newId('r'),
      kind: entry.kind,
      amount: entry.amount,
      accountId: entry.accountId,
      ...(entry.note ? { note: entry.note } : {}),
      day: Number(entry.date.slice(8, 10)),
      through: entry.date.slice(0, 7)
    }
  ]
});

/** Logs each repeating sale or expense whose day has come, up to `now`. Returns the same desk when none has. */
export function applyRepeats(desk: MoneyDesk, now: Date): MoneyDesk {
  if (!desk.repeats?.length) return desk;
  const today = dayKey(now);
  const entries = [...desk.entries];
  let changed = false;
  const repeats = desk.repeats.map((r): MoneyRepeat => {
    let through = r.through;
    for (let month = monthAfter(through); month <= today.slice(0, 7); month = monthAfter(month)) {
      const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
      const date = `${month}-${String(Math.min(r.day, lastDay)).padStart(2, '0')}`;
      if (date > today || entries.length >= MAX_ENTRIES) break;
      // A removed account's repeat moves on without logging.
      if (desk.accounts.some(a => a.id === r.accountId)) {
        entries.push({ id: `${r.id}-${month}`, date, kind: r.kind, amount: r.amount, accountId: r.accountId, ...(r.note ? { note: r.note } : {}) });
      }
      through = month;
    }
    if (through === r.through) return r;
    changed = true;
    return { ...r, through };
  });
  return changed ? { ...desk, entries, repeats } : desk;
}

/** A Razorpay payment (a sale) or refund (money out), waiting on the server for this desk. */
export interface MoneyEvent {
  id: string;
  kind: MoneyEntry['kind'];
  amount: number;
  fee: number;
  /** When it happened (epoch ms). */
  at: number;
  /** When the server got it (epoch ms). */
  receivedAt: number;
  note: string;
}

/** Logs this desk's Razorpay payments that aren't on it yet. Returns the same desk when nothing changed. */
export function mergeRazorpay(desk: MoneyDesk, hookId: string, events: MoneyEvent[]): MoneyDesk {
  const link = desk.razorpay;
  // The founder may have switched venture, or reconnected, while the events were on their way.
  if (!link || link.hookId !== hookId) return desk;
  const entries = [...desk.entries];
  const have = new Set(entries.map(e => e.id));
  let cursor = link.cursor;
  for (const e of [...events].sort((a, b) => a.receivedAt - b.receivedAt)) {
    const id = `rzp-${e.id}`;
    if (!have.has(id)) {
      if (entries.length >= MAX_ENTRIES) break; // the rest come in once there's room
      entries.push({
        id,
        date: dayKey(new Date(e.at)),
        kind: e.kind,
        amount: e.amount,
        accountId: link.accountId,
        ...(e.fee > 0 ? { fee: e.fee } : {}),
        ...(e.note ? { note: cleanNote(e.note) } : {})
      });
      have.add(id);
    }
    cursor = Math.max(cursor, e.receivedAt);
  }
  return cursor === link.cursor && entries.length === desk.entries.length
    ? desk
    : { ...desk, entries, razorpay: { ...link, cursor } };
}
