import React, { useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { GlassPanel } from '../ui/GlassPanel';
import { useVenture } from '../../context/VentureContext';
import { toast } from '../../services/toast';
import { dayKey } from '../../services/checkIn';
import {
  ACCOUNT_KINDS,
  EMPTY_DESK,
  MAX_ACCOUNTS,
  MAX_AMOUNT,
  MAX_ENTRIES,
  MAX_REPEATS,
  accountNameProblem,
  addAccount,
  addEntry,
  addRepeat,
  balanceOf,
  rupees
} from '../../services/money';
import { readBill, readProblem } from '../../services/moneyImport';
import type { MoneyAccount, MoneyDesk, MoneyEntry } from '../../types/venture';
import { MoneyTiles } from './MoneyTiles';
import { RazorpayPanel, StatementImport } from './AutoEntries';
import { inputClass, labelClass, primaryButton, quietButton, shortDate } from './shared';

const RECENT = 50;
const toRupees = (n: number) => Math.round(n * 100) / 100;

/** The money desk: where the venture's money sits, and every sale and expense, logged here or through Nova. */
export const MoneyDeskView: React.FC = () => {
  const { venture, updateMoney } = useVenture();
  const desk = venture.money ?? EMPTY_DESK;
  const today = dayKey(new Date());
  const hasAccounts = desk.accounts.length > 0;

  const deleteEntry = (entry: MoneyEntry) => {
    updateMoney(d => ({ ...d, entries: d.entries.filter(e => e.id !== entry.id) }));
    toast.info(`Deleted the ${entry.kind} of ${rupees(entry.amount)}.`, {
      action: {
        label: 'Undo',
        // Only back into the desk it came from: another venture's desk won't have its account.
        onClick: () =>
          updateMoney(d =>
            d.accounts.some(a => a.id === entry.accountId) && !d.entries.some(e => e.id === entry.id)
              ? { ...d, entries: [...d.entries, entry] }
              : d
          )
      }
    });
  };

  return (
    <div className="w-full min-h-screen pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-8 text-left">
        <header className="space-y-2 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">Money desk</h1>
          <p className="text-body leading-relaxed">
            Sales and spending come in from your bank statements, Razorpay and bill photos, and rent or salaries repeat
            by themselves. Genesis keeps each account's balance and works out how long your cash lasts. You can still log
            an entry here, or tell Nova, "Log a sale of ₹500".
          </p>
        </header>

        {hasAccounts && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <MoneyTiles desk={desk} />
          </div>
        )}

        <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-6 items-start">
          {hasAccounts ? (
            <div className="space-y-6 min-w-0">
              <StatementImport desk={desk} updateMoney={updateMoney} />
              <LogEntryForm
                desk={desk}
                today={today}
                ventureName={venture.startupDetails.name}
                onLog={(entry, repeat) => {
                  updateMoney(d => (repeat ? addRepeat(addEntry(d, entry), entry) : addEntry(d, entry)));
                  const repeats = repeat ? ` It repeats on day ${Number(entry.date.slice(8))} of every month.` : '';
                  toast.success(`${entry.kind === 'sale' ? 'Sale' : 'Expense'} of ${rupees(entry.amount)} logged.${repeats}`);
                }}
              />
              {(desk.repeats?.length ?? 0) > 0 && (
                <RepeatList
                  desk={desk}
                  onStop={id => {
                    updateMoney(d => ({ ...d, repeats: (d.repeats ?? []).filter(r => r.id !== id) }));
                    toast.info('Stopped. Entries already logged stay.');
                  }}
                />
              )}
              <EntryList desk={desk} onDelete={deleteEntry} />
            </div>
          ) : (
            <GlassPanel padding="large" className="space-y-2">
              <h2 className="text-sm font-bold text-brand">Start with your accounts</h2>
              <p className="text-sm text-body leading-relaxed">
                Add each place your money sits: your bank account, UPI and the cash box. Then log sales and spending
                against them, here or by telling Nova.
              </p>
            </GlassPanel>
          )}
          <div className="space-y-6 min-w-0">
            {hasAccounts && <RazorpayPanel desk={desk} updateMoney={updateMoney} />}
            <AccountsPanel desk={desk} today={today} updateMoney={updateMoney} />
          </div>
        </div>
      </div>
    </div>
  );
};

const LogEntryForm: React.FC<{
  desk: MoneyDesk;
  today: string;
  ventureName: string;
  onLog: (entry: Omit<MoneyEntry, 'id'>, repeat: boolean) => void;
}> = ({ desk, today, ventureName, onLog }) => {
  const [kind, setKind] = useState<MoneyEntry['kind']>('sale');
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState(desk.accounts[0].id);
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [repeat, setRepeat] = useState(false);
  const [reading, setReading] = useState(false);
  const [problem, setProblem] = useState('');
  // The chosen account may have been removed since.
  const account = desk.accounts.find(a => a.id === accountId) ?? desk.accounts[0];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0) || value > MAX_AMOUNT) return setProblem('Enter an amount above ₹0 and up to ₹100 crore.');
    if (!date || date > today) return setProblem('Pick a date up to today.');
    if (desk.entries.length >= MAX_ENTRIES) return setProblem('The money desk is full. Delete old entries to log new ones.');
    if (repeat && (desk.repeats?.length ?? 0) >= MAX_REPEATS) {
      return setProblem(`You can have up to ${MAX_REPEATS} monthly entries. Stop one to add another.`);
    }
    const text = note.trim().slice(0, 80);
    onLog({ date, kind, amount: toRupees(value), accountId: account.id, ...(text ? { note: text } : {}) }, repeat);
    setAmount('');
    setNote('');
    setRepeat(false);
    setProblem('');
  };

  // A photo or PDF of a bill fills the form; the founder checks it and logs it.
  const readFile = async (file: File) => {
    setReading(true);
    setProblem('');
    try {
      const bill = await readBill(file, ventureName);
      if (!bill) return setProblem("Couldn't find a total on that. Try a clearer photo of the whole bill.");
      setKind(bill.kind);
      setAmount(String(bill.amount));
      setDate(bill.date && bill.date <= today ? bill.date : today);
      setNote(bill.vendor);
      toast.info('Bill read. Check the details, then log it.');
    } catch (err) {
      setProblem(readProblem(err));
    } finally {
      setReading(false);
    }
  };

  return (
    <GlassPanel padding="large" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-bold text-brand">Log a sale or expense</h2>
        <label
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-ink/15 text-sm font-semibold text-ink hover:border-brand/50 cursor-pointer focus-within:ring-2 focus-within:ring-brand/40 transition-colors ${
            reading ? 'opacity-50 pointer-events-none' : ''
          }`}
        >
          <Camera className="w-4 h-4" aria-hidden="true" />
          {reading ? 'Reading the bill…' : 'Read a bill'}
          <input
            type="file"
            accept="image/*,application/pdf"
            className="sr-only"
            disabled={reading}
            onChange={e => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void readFile(file);
            }}
          />
        </label>
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div role="group" aria-label="Entry type" className="inline-flex gap-1 p-1 rounded-xl border border-ink/15">
          {(['sale', 'expense'] as const).map(k => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                kind === k ? 'bg-brand text-on-brand' : 'text-body hover:text-ink'
              }`}
            >
              {k === 'sale' ? 'Sale' : 'Expense'}
            </button>
          ))}
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className={labelClass}>Amount (₹)</span>
            <input
              type="number"
              inputMode="decimal"
              min="0.01"
              max={MAX_AMOUNT}
              step="0.01"
              required
              value={amount}
              onChange={e => setAmount(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className={labelClass}>{kind === 'sale' ? 'Paid into' : 'Paid from'}</span>
            <select value={account.id} onChange={e => setAccountId(e.target.value)} className={inputClass}>
              {desk.accounts.map(a => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Date</span>
            <input type="date" required max={today} value={date} onChange={e => setDate(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className={labelClass}>Note (optional)</span>
            <input
              type="text"
              maxLength={80}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder={kind === 'sale' ? 'What was sold' : 'What it was for'}
              className={inputClass}
            />
          </label>
        </div>
        <label className="flex items-center gap-2.5 text-sm text-body cursor-pointer">
          <input type="checkbox" checked={repeat} onChange={e => setRepeat(e.target.checked)} className="w-4 h-4 accent-brand" />
          Repeats every month, like rent or a salary
        </label>
        {problem && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        <button type="submit" className={primaryButton}>
          {kind === 'sale' ? 'Log sale' : 'Log expense'}
        </button>
      </form>
    </GlassPanel>
  );
};

const RepeatList: React.FC<{ desk: MoneyDesk; onStop: (id: string) => void }> = ({ desk, onStop }) => {
  const names = new Map(desk.accounts.map(a => [a.id, a.name]));
  return (
    <GlassPanel padding="large" className="space-y-3">
      <h2 className="text-sm font-bold text-brand">Every month</h2>
      <ul className="divide-y divide-ink/10">
        {(desk.repeats ?? []).map(r => {
          const what = r.note || (r.kind === 'sale' ? 'Sale' : 'Expense');
          return (
            <li key={r.id} className="py-2.5 flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-ink break-words">{what}</span>
                <span className="block text-xs text-muted">
                  Day {r.day} of each month, {r.kind === 'sale' ? 'into' : 'from'} {names.get(r.accountId) ?? 'a removed account'}
                </span>
              </span>
              <span className={`font-semibold tabular-nums ${r.kind === 'sale' ? 'text-positive' : 'text-ink'}`}>
                {r.kind === 'sale' ? '+' : '-'}
                {rupees(r.amount)}
              </span>
              <button type="button" onClick={() => onStop(r.id)} aria-label={`Stop repeating ${what}`} className={quietButton}>
                Stop
              </button>
            </li>
          );
        })}
      </ul>
    </GlassPanel>
  );
};

const EntryList: React.FC<{ desk: MoneyDesk; onDelete: (entry: MoneyEntry) => void }> = ({ desk, onDelete }) => {
  const names = new Map(desk.accounts.map(a => [a.id, a.name]));
  // Newest day first; within a day, the latest logged first.
  const recent = desk.entries
    .map((entry, i) => ({ entry, i }))
    .sort((a, b) => b.entry.date.localeCompare(a.entry.date) || b.i - a.i)
    .slice(0, RECENT)
    .map(x => x.entry);

  return (
    <GlassPanel padding="large" className="space-y-3">
      <h2 className="text-sm font-bold text-brand">Recent entries</h2>
      {recent.length === 0 ? (
        <p className="text-sm text-muted">Nothing logged yet. Log your first sale above, or tell Nova.</p>
      ) : (
        <ul className="divide-y divide-ink/10">
          {recent.map(e => (
            <li key={e.id} className="py-2.5 flex items-center gap-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="block text-ink break-words">{e.note || (e.kind === 'sale' ? 'Sale' : 'Expense')}</span>
                <span className="flex flex-wrap gap-x-2 text-xs text-muted">
                  <span>{shortDate(e.date)}</span>
                  <span>
                    {e.kind === 'sale' ? 'Sale into' : 'Paid from'} {names.get(e.accountId) ?? 'a removed account'}
                  </span>
                  {e.fee ? <span>Fee {rupees(e.fee)}</span> : null}
                </span>
              </span>
              <span className={`font-semibold tabular-nums ${e.kind === 'sale' ? 'text-positive' : 'text-ink'}`}>
                {e.kind === 'sale' ? '+' : '-'}
                {rupees(e.amount)}
              </span>
              <button
                type="button"
                onClick={() => onDelete(e)}
                aria-label={`Delete the ${e.kind} of ${rupees(e.amount)} on ${shortDate(e.date)}`}
                className="p-1.5 rounded-lg text-muted hover:text-negative transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {desk.entries.length > RECENT && (
        <p className="text-xs text-muted">
          Showing the latest {RECENT} of {desk.entries.length} entries.
        </p>
      )}
    </GlassPanel>
  );
};

const AccountsPanel: React.FC<{
  desk: MoneyDesk;
  today: string;
  updateMoney: (update: (desk: MoneyDesk) => MoneyDesk) => void;
}> = ({ desk, today, updateMoney }) => {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<MoneyAccount['kind']>('bank');
  const [last4, setLast4] = useState('');
  const [opening, setOpening] = useState('');
  const [problem, setProblem] = useState('');

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    const balance = opening === '' ? 0 : Number(opening);
    const issue =
      accountNameProblem(clean) ??
      (last4 && !/^\d{4}$/.test(last4) ? 'The last 4 digits must be exactly 4 digits.' : null) ??
      (!Number.isFinite(balance) || Math.abs(balance) > MAX_AMOUNT ? 'Enter an opening balance up to ₹100 crore.' : null) ??
      (desk.accounts.length >= MAX_ACCOUNTS ? `You can add up to ${MAX_ACCOUNTS} accounts.` : null) ??
      (desk.accounts.some(a => a.name.toLowerCase() === clean.toLowerCase()) ? 'You already have an account with that name.' : null);
    if (issue) return setProblem(issue);
    updateMoney(d =>
      addAccount(d, { name: clean, kind, ...(last4 ? { last4 } : {}), openingBalance: toRupees(balance), openedOn: today })
    );
    toast.success(`${clean} added.`);
    setName('');
    setLast4('');
    setOpening('');
    setProblem('');
  };

  const setOpeningOf = (id: string, value: string) => {
    const n = Number(value) || 0;
    if (Math.abs(n) > MAX_AMOUNT) return;
    updateMoney(d => ({ ...d, accounts: d.accounts.map(a => (a.id === id ? { ...a, openingBalance: toRupees(n) } : a)) }));
  };

  const remove = (account: MoneyAccount) => {
    const used = desk.entries.filter(e => e.accountId === account.id).length;
    if (used > 0) {
      toast.error(
        `${account.name} has ${used} ${used === 1 ? 'entry. Delete it' : 'entries. Delete them'} first, or keep the account.`
      );
      return;
    }
    if (desk.razorpay?.accountId === account.id) {
      toast.error(`Razorpay payments go into ${account.name}. Disconnect Razorpay first, or keep the account.`);
      return;
    }
    updateMoney(d => ({
      ...d,
      accounts: d.accounts.filter(a => a.id !== account.id),
      ...(d.repeats ? { repeats: d.repeats.filter(r => r.accountId !== account.id) } : {})
    }));
    toast.info(`Removed ${account.name}.`);
  };

  return (
    <GlassPanel padding="large" className="space-y-5">
      <div>
        <h2 className="text-sm font-bold text-brand">Accounts</h2>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          Genesis never asks for bank passwords, PINs, OTPs or full account numbers. Don't share them with anyone, Nova
          included.
        </p>
      </div>

      {desk.accounts.length > 0 && (
        <ul className="space-y-3">
          {desk.accounts.map(a => {
            const balance = balanceOf(desk, a);
            return (
              <li key={a.id} className="p-3 rounded-xl bg-canvas border border-ink/10 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink truncate">{a.name}</p>
                    <p className="text-xs text-muted">
                      {ACCOUNT_KINDS[a.kind]}
                      {a.last4 ? `, ending ${a.last4}` : ''}
                    </p>
                  </div>
                  <p className={`text-sm font-bold tabular-nums ${balance < 0 ? 'text-negative' : 'text-ink'}`}>{rupees(balance)}</p>
                </div>
                <div className="flex items-end gap-2">
                  <label className="flex-1 min-w-0">
                    <span className="block text-xs text-muted mb-1">Opening balance on {shortDate(a.openedOn)}</span>
                    <input
                      type="number"
                      step="0.01"
                      value={a.openingBalance}
                      onChange={e => setOpeningOf(a.id, e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg bg-surface border border-ink/15 text-sm text-ink focus:outline-none focus:border-brand"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => remove(a)}
                    aria-label={`Remove ${a.name}`}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-muted hover:text-negative transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={add} className="space-y-3 pt-1">
        <h3 className="text-sm font-semibold text-ink">Add an account</h3>
        <label className="block">
          <span className={labelClass}>Name</span>
          <input
            type="text"
            required
            maxLength={60}
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="SBI current account"
            className={inputClass}
          />
        </label>
        <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <label className="block">
            <span className={labelClass}>Type</span>
            <select value={kind} onChange={e => setKind(e.target.value as MoneyAccount['kind'])} className={inputClass}>
              {(Object.keys(ACCOUNT_KINDS) as Array<MoneyAccount['kind']>).map(k => (
                <option key={k} value={k}>
                  {ACCOUNT_KINDS[k]}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={labelClass}>Last 4 digits</span>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={last4}
              onChange={e => setLast4(e.target.value.replace(/\D/g, ''))}
              placeholder="Optional"
              className={inputClass}
            />
          </label>
        </div>
        <label className="block">
          <span className={labelClass}>Balance at the start of today (₹)</span>
          <input
            type="number"
            step="0.01"
            value={opening}
            onChange={e => setOpening(e.target.value)}
            placeholder="0"
            className={inputClass}
          />
        </label>
        {problem && (
          <p role="alert" className="text-sm text-negative">
            {problem}
          </p>
        )}
        <button type="submit" className={primaryButton}>
          Add account
        </button>
      </form>
    </GlassPanel>
  );
};
