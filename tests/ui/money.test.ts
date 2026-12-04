import { describe, expect, it } from 'vitest';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import type { MoneyDesk, VentureState } from '../../src/types/venture';
import { addDays, dayKey } from '../../src/services/checkIn';
import { accountNameProblem, balanceOf, moneyStats, pickAccount, runwayText } from '../../src/services/money';
import { answerLocally, doneText, resolveAction, type NovaWriteAction } from '../../src/services/nova';

/** A chai stall's desk, opened 20 days before `now`. */
function deskAt(now: Date): MoneyDesk {
  const day = (daysAgo: number) => dayKey(addDays(now, -daysAgo));
  return {
    accounts: [
      { id: 'acct-bank', name: 'SBI current account', kind: 'bank', last4: '4321', openingBalance: 50000, openedOn: day(20) },
      { id: 'acct-cash', name: 'Cash box', kind: 'cash', openingBalance: 2000, openedOn: day(20) },
      { id: 'acct-upi', name: 'PhonePe', kind: 'upi', openingBalance: 0, openedOn: day(20) }
    ],
    entries: [
      { id: 'm1', date: day(0), kind: 'sale', amount: 1200, accountId: 'acct-cash', note: 'Chai and snacks' },
      { id: 'm2', date: day(0), kind: 'sale', amount: 800.5, accountId: 'acct-upi' },
      { id: 'm3', date: day(1), kind: 'sale', amount: 3000, accountId: 'acct-bank' },
      { id: 'm4', date: day(2), kind: 'expense', amount: 15000, accountId: 'acct-bank', note: 'Rent' }
    ]
  };
}

describe('money desk figures', () => {
  // Tuesday 15 December 2026, local time.
  const now = new Date(2026, 11, 15, 18, 0);
  const desk = deskAt(now);

  it('keeps each balance from its opening day on', () => {
    expect(desk.accounts.map(a => balanceOf(desk, a))).toEqual([38000, 3200, 800.5]);
    // A sale from before the account was added is already in its opening balance.
    const older = { ...desk, entries: [...desk.entries, { id: 'm0', date: '2026-11-01', kind: 'sale' as const, amount: 9999, accountId: 'acct-bank' }] };
    expect(balanceOf(older, older.accounts[0])).toBe(38000);
  });

  it("adds up today, yesterday, the month and the cash", () => {
    expect(moneyStats(desk, now)).toMatchObject({
      todaySales: 2000.5,
      todayCount: 2,
      yesterdaySales: 3000,
      monthSales: 5000.5,
      monthSpent: 15000,
      cash: 42000.5
    });
  });

  it('works out the runway from the rate so far, scaled to a month', () => {
    // 21 days: ₹9,999.50 more spent than sold, so ₹14,285 a month against ₹42,000.50.
    expect(moneyStats(desk, now).runway).toBe(2.9);
    expect(runwayText(2.9)).toBe('At this rate your cash lasts about 2.9 months.');
  });

  it('waits for a week of entries before guessing a runway', () => {
    const fresh = deskAt(now);
    fresh.accounts = fresh.accounts.map(a => ({ ...a, openedOn: dayKey(addDays(now, -3)) }));
    expect(moneyStats(fresh, now).runway).toBeNull();
  });

  it('says the cash is not running down when sales cover spending', () => {
    const earning = { ...desk, entries: desk.entries.filter(e => e.kind === 'sale') };
    expect(moneyStats(earning, now).runway).toBe('profitable');
  });
});

describe('accounts', () => {
  const desk = deskAt(new Date());

  it.each([
    ['in cash', 'Cash box'],
    ['the cash box', 'Cash box'],
    ['on PhonePe', 'PhonePe'],
    ['paid by UPI', 'PhonePe'],
    ['into SBI', 'SBI current account'],
    ['', 'SBI current account']
  ])('"%s" picks %s', (said, name) => {
    expect(pickAccount(desk, said)?.name).toBe(name);
  });

  it('refuses names that hold a full account or card number', () => {
    expect(accountNameProblem('SBI current')).toBeNull();
    expect(accountNameProblem('HDFC 5010 0123 4567')).toContain('last 4 digits');
    expect(accountNameProblem('A')).toContain('2 to 60');
  });
});

describe('Nova and the money desk', () => {
  const now = new Date();
  const today = dayKey(now);
  const yesterday = dayKey(addDays(now, -1));
  const venture = (money: MoneyDesk = deskAt(now)): VentureState => ({ ...initialMockVentureState, money });
  const ask = (text: string, v = venture()) => answerLocally(text, v, [], now)!;

  it.each([
    ['Log a sale of ₹1,200 in cash', { type: 'log_sale', amount: 1200, account: 'Cash box', date: today }],
    ['I sold 3 boxes for 1,200', { type: 'log_sale', amount: 1200, account: 'SBI current account', note: '3 boxes' }],
    ['Spent 300 on packaging from PhonePe', { type: 'log_expense', amount: 300, account: 'PhonePe', note: 'packaging' }],
    ["Today's sales were 4,500", { type: 'log_sale', amount: 4500, note: "Day's sales", date: today }],
    ["Log yesterday's sales of 1.5 lakh", { type: 'log_sale', amount: 150000, date: yesterday }]
  ])('proposes, never makes, an entry: %s', (text, expected) => {
    const { reply, action } = ask(text);
    expect(action).toMatchObject(expected);
    expect(reply).toMatch(/^Log an? (sale|expense) of ₹[\d,.]+.*\? Say "yes" to confirm or "no" to cancel\.$/);
  });

  it('words the proposal itself', () => {
    expect(ask('Log a sale of ₹1,200 in cash').reply).toBe('Log a sale of ₹1,200 to Cash box? Say "yes" to confirm or "no" to cancel.');
    expect(ask('Spent 300 on packaging from PhonePe').reply).toContain('an expense of ₹300 (packaging) from PhonePe');
    expect(ask("Log yesterday's sales of 2000").reply).toContain('for yesterday');
  });

  it('asks for what it needs instead of guessing', () => {
    expect(ask('Log a sale').reply).toContain('How much was it?');
    expect(ask('Log a sale of 500', initialMockVentureState).reply).toContain('First add the accounts');
    expect(ask('Log a sale of 200 crore').reply).toContain('more than ₹100 crore');
  });

  it('still adds goals that mention sales', () => {
    expect(ask('Add sales call with Ravi to goals').action).toEqual({ type: 'add_goal', title: 'Sales call with Ravi' });
  });

  it('checks every entry again before it is made', () => {
    const v = venture();
    const proposed = ask('Log a sale of ₹1,200 in cash').action as NovaWriteAction;
    expect(resolveAction(proposed, v, [], now)).toEqual(proposed);
    const noCash = venture({ ...v.money!, accounts: v.money!.accounts.filter(a => a.id !== 'acct-cash') });
    expect(resolveAction(proposed, noCash, [], now)).toBeNull();
    expect(resolveAction({ ...proposed, amount: -5 }, v, [], now)).toBeNull();
    expect(resolveAction({ ...proposed, amount: 2e9 }, v, [], now)).toBeNull();
    expect(doneText(proposed)).toBe('Logged: a ₹1,200 sale to Cash box.');
  });

  it("takes the AI's entries only in the allowed shape", () => {
    const raw = { type: 'log_expense', amount: '₹2,300', account: 'cash', note: 'Electricity bill.', day: 'yesterday' };
    expect(resolveAction(raw, venture(), [], now)).toMatchObject({
      type: 'log_expense',
      amount: 2300,
      accountId: 'acct-cash',
      note: 'Electricity bill',
      date: yesterday
    });
    // An AI can't name an account by id it was never shown, nor log into the past.
    expect(resolveAction({ ...raw, accountId: 'acct-elsewhere' }, venture(), [], now)).toBeNull();
    expect(resolveAction({ ...raw, day: undefined, date: '2020-01-01' }, venture(), [], now)).toMatchObject({ date: today });
  });

  it('answers sales and cash from the desk', () => {
    const sales = ask('How are the sales for today?').reply;
    expect(sales).toContain("**Today's sales: ₹2,000.50** from 2 sales.");
    expect(sales).toContain('Yesterday: ₹3,000.');
    const cash = ask('How much cash do I have?').reply;
    expect(cash).toContain('**Cash across your accounts: ₹42,000.50**');
    expect(cash).toContain('- Cash box: ₹3,200');
    expect(cash).toContain('about 2.9 months');
    expect(ask("What's my runway?").reply).toContain('Cash across your accounts');
  });

  it('leaves advice and other pages alone', () => {
    expect(answerLocally('How do I reduce my expenses?', venture(), [], now)).toBeNull();
    expect(answerLocally("What's the cash forecast for next year?", venture(), [], now)).toBeNull();
    expect(ask('Open the money desk').action).toEqual({ type: 'navigate', page: 'money' });
    expect(ask('Take me to the cash forecast').action).toEqual({ type: 'navigate', page: 'financial' });
  });
});
