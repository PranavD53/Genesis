import React, { useState } from 'react';
import { Copy, FileUp } from 'lucide-react';
import { GlassPanel } from '../ui/GlassPanel';
import { toast } from '../../services/toast';
import { apiFetch } from '../../services/http';
import { rupees } from '../../services/money';
import {
  addImported,
  linesFromRows,
  prepareImport,
  readPdfStatement,
  readProblem,
  statementRows,
  type ImportRow
} from '../../services/moneyImport';
import type { MoneyDesk } from '../../types/venture';
import { inputClass, labelClass, primaryButton, quietButton, shortDate } from './shared';

type UpdateMoney = (update: (desk: MoneyDesk) => MoneyDesk) => void;

/** Statements and Razorpay payouts usually belong to the business bank account. */
const firstBank = (desk: MoneyDesk) => (desk.accounts.find(a => a.kind === 'bank') ?? desk.accounts[0]).id;

const AccountSelect: React.FC<{ desk: MoneyDesk; label: string; value: string; onChange: (id: string) => void }> = ({
  desk,
  label,
  value,
  onChange
}) => (
  <label className="block">
    <span className={labelClass}>{label}</span>
    <select value={value} onChange={e => onChange(e.target.value)} className={inputClass}>
      {desk.accounts.map(a => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </select>
  </label>
);

const WHY_UNTICKED: Record<NonNullable<ImportRow['duplicate']>, string> = {
  added: 'Already added',
  payout: 'Razorpay payout, already counted from Razorpay',
  similar: 'Matches an entry already on the desk'
};

/** A statement from net banking becomes entries: read, shown for a check, then added in one go. */
export const StatementImport: React.FC<{ desk: MoneyDesk; updateMoney: UpdateMoney }> = ({ desk, updateMoney }) => {
  const [accountId, setAccountId] = useState(() => firstBank(desk));
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const account = desk.accounts.find(a => a.id === accountId) ?? desk.accounts[0];

  const read = async (file: File) => {
    setProblem('');
    setBusy(true);
    try {
      const pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      const lines = pdf ? await readPdfStatement(file) : linesFromRows(await statementRows(file));
      if (lines.length === 0) {
        setProblem("No transactions found in that file. Try your bank's CSV, Excel or PDF statement.");
        return;
      }
      const prepared = prepareImport(desk, account.id, lines);
      setRows(prepared);
      setSkipped(new Set(prepared.filter(r => r.duplicate).map(r => r.id)));
    } catch (err) {
      setProblem(readProblem(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = (id: string) =>
    setSkipped(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const chosen = (rows ?? []).filter(r => !skipped.has(r.id));
  const add = () => {
    let added = 0;
    updateMoney(d => {
      const next = addImported(d, account.id, chosen);
      added = next.entries.length - d.entries.length;
      return next;
    });
    const entries = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;
    if (added === chosen.length) toast.success(`Added ${entries(added)} to ${account.name}.`);
    else toast.info(`Added ${entries(added)} of ${chosen.length}. The money desk is full: delete old entries to add the rest.`);
    setRows(null);
  };

  const moneyIn = chosen.reduce((sum, r) => (r.kind === 'sale' ? sum + r.amount : sum), 0);
  const moneyOut = chosen.reduce((sum, r) => (r.kind === 'expense' ? sum + r.amount : sum), 0);

  return (
    <GlassPanel padding="large" className="space-y-4">
      <div>
        <h2 className="text-sm font-bold text-brand">Import a bank statement</h2>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          Download it from net banking and every transaction becomes an entry. CSV and Excel files are read on this
          device. PDFs are read by Google Gemini, and Genesis keeps only the dates, amounts and descriptions.
        </p>
      </div>

      {!rows && (
        <div className="grid sm:grid-cols-2 gap-4 items-end">
          <AccountSelect desk={desk} label="Statement of" value={account.id} onChange={setAccountId} />
          <label
            className={`${primaryButton} inline-flex items-center justify-center gap-2 cursor-pointer focus-within:ring-2 focus-within:ring-brand/40 ${
              busy ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            {busy ? 'Reading the statement…' : 'Choose a statement file'}
            <input
              type="file"
              accept=".csv,.tsv,.txt,.xls,.xlsx,.pdf,text/csv,application/pdf"
              className="sr-only"
              disabled={busy}
              onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void read(file);
              }}
            />
          </label>
        </div>
      )}

      {problem && (
        <p role="alert" className="text-sm text-negative">
          {problem}
        </p>
      )}

      {rows && (
        <div className="space-y-3">
          <p className="text-sm text-body leading-relaxed">
            {rows.length} {rows.length === 1 ? 'transaction' : 'transactions'} for {account.name}, from{' '}
            {shortDate(rows.reduce((min, r) => (r.date < min ? r.date : min), rows[0].date))} to{' '}
            {shortDate(rows.reduce((max, r) => (r.date > max ? r.date : max), rows[0].date))}. Untick any that aren't
            sales or business spending, such as money moved between your own accounts.
          </p>
          <ul className="max-h-80 overflow-y-auto divide-y divide-ink/10 rounded-xl border border-ink/10">
            {rows.map(r => (
              <li key={r.id}>
                <label className="flex items-center gap-3 px-3 py-2 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!skipped.has(r.id)}
                    disabled={r.duplicate === 'added'}
                    onChange={() => toggle(r.id)}
                    className="w-4 h-4 accent-brand shrink-0"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-ink break-words">{r.note || (r.kind === 'sale' ? 'Money in' : 'Money out')}</span>
                    <span className="flex flex-wrap gap-x-2 text-xs text-muted">
                      <span>{shortDate(r.date)}</span>
                      {r.duplicate && <span>{WHY_UNTICKED[r.duplicate]}</span>}
                    </span>
                  </span>
                  <span className={`font-semibold tabular-nums ${r.kind === 'sale' ? 'text-positive' : 'text-ink'}`}>
                    {r.kind === 'sale' ? '+' : '-'}
                    {rupees(r.amount)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="text-sm text-body">
            Ticked: {rupees(Math.round(moneyIn * 100) / 100)} in as sales, {rupees(Math.round(moneyOut * 100) / 100)} out as spending.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={add} disabled={chosen.length === 0} className={primaryButton}>
              Add {chosen.length} {chosen.length === 1 ? 'entry' : 'entries'}
            </button>
            <button type="button" onClick={() => setRows(null)} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-body hover:text-ink">
              Cancel
            </button>
          </div>
        </div>
      )}
    </GlassPanel>
  );
};

const CopyField: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="mt-1.5 flex gap-2">
    <input
      readOnly
      value={value}
      aria-label={label}
      onFocus={e => e.target.select()}
      className={`${inputClass} font-mono text-xs`}
    />
    <button
      type="button"
      onClick={() =>
        navigator.clipboard.writeText(value).then(
          () => toast.success(`${label} copied.`),
          () => toast.error(`Couldn't copy. Select the ${label.toLowerCase()} and copy it.`)
        )
      }
      aria-label={`Copy the ${label.toLowerCase()}`}
      className="px-3 rounded-xl border border-ink/15 text-muted hover:text-ink transition-colors"
    >
      <Copy className="w-4 h-4" aria-hidden="true" />
    </button>
  </div>
);

/** The founder's Razorpay account, connected once by a webhook: each payment then logs itself as a sale. */
export const RazorpayPanel: React.FC<{ desk: MoneyDesk; updateMoney: UpdateMoney }> = ({ desk, updateMoney }) => {
  const link = desk.razorpay;
  const [accountId, setAccountId] = useState(() => firstBank(desk));
  const [setup, setSetup] = useState<{ url: string; secret: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const target = desk.accounts.find(a => a.id === (link?.accountId ?? accountId)) ?? desk.accounts[0];

  const loadSetup = async (hookId: string) => {
    setBusy(true);
    try {
      setSetup(await apiFetch<{ url: string; secret: string }>('/api/money/razorpay/link', { body: { hookId } }));
      return true;
    } catch {
      toast.error("Couldn't reach Genesis to set up Razorpay. Check you're online and signed in, then try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const connect = async () => {
    const hookId = crypto.randomUUID().replace(/-/g, '');
    if (await loadSetup(hookId)) updateMoney(d => ({ ...d, razorpay: { hookId, accountId: target.id, cursor: 0 } }));
  };

  const disconnect = () => {
    updateMoney(d => {
      const next = { ...d };
      delete next.razorpay;
      return next;
    });
    setSetup(null);
    toast.info('Razorpay disconnected. Delete the webhook in your Razorpay Dashboard too. Payments already logged stay.');
  };

  const offline = setup !== null && /^http:\/\/(localhost|127\.|\[::1\])/.test(setup.url);

  return (
    <GlassPanel padding="large" className="space-y-4">
      <div>
        <h2 className="text-sm font-bold text-brand">Razorpay</h2>
        <p className="text-xs text-muted mt-1 leading-relaxed">
          {link
            ? `Connected. Each Razorpay payment is logged as a sale into ${target.name}, with Razorpay's fee as spending. Refunds are logged as money out.`
            : 'Take payments through Razorpay? Connect it once, and every card, UPI and QR payment logs itself as a sale.'}
        </p>
      </div>

      {!link && (
        <>
          <AccountSelect desk={desk} label="Razorpay pays out to" value={target.id} onChange={setAccountId} />
          <button type="button" onClick={connect} disabled={busy} className={primaryButton}>
            {busy ? 'Connecting…' : 'Connect Razorpay'}
          </button>
        </>
      )}

      {link && setup && (
        <ol className="list-decimal pl-5 space-y-3 text-sm text-body leading-relaxed">
          <li>In your Razorpay Dashboard, in Live mode, open Account &amp; Settings, then Webhooks, and add a new webhook.</li>
          <li>
            Paste this as the webhook URL:
            <CopyField label="Webhook URL" value={setup.url} />
          </li>
          <li>
            Paste this as the secret:
            <CopyField label="Secret" value={setup.secret} />
          </li>
          <li>
            Under active events, tick <strong className="text-ink">payment.captured</strong> and{' '}
            <strong className="text-ink">refund.processed</strong>, then save.
          </li>
        </ol>
      )}

      {offline && (
        <p className="text-xs text-caution leading-relaxed">
          This copy of Genesis isn't online at a public address yet, so Razorpay can't reach it. Payments start coming in
          once it is.
        </p>
      )}

      {link && (
        <div className="flex flex-wrap gap-2">
          {!setup && (
            <button type="button" onClick={() => void loadSetup(link.hookId)} disabled={busy} className={primaryButton}>
              Show setup steps
            </button>
          )}
          <button type="button" onClick={disconnect} className={quietButton}>
            Disconnect
          </button>
        </div>
      )}
    </GlassPanel>
  );
};
