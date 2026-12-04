import React from 'react';
import type { MoneyDesk } from '../../types/venture';
import { moneyStats, rupees } from '../../services/money';

/** The money desk's headline figures, as four tiles for a grid: on the Money desk and the Operating OS dashboard. */
export const MoneyTiles: React.FC<{ desk: MoneyDesk }> = ({ desk }) => {
  const s = moneyStats(desk, new Date());
  const runway =
    s.runway === null
      ? { value: 'Not yet', note: 'Shows after a week of entries', warn: false }
      : s.runway === 'profitable'
        ? { value: 'Not running down', note: 'Sales cover spending', warn: false }
        : { value: `${s.runway} months`, note: 'At the current rate', warn: s.runway < 3 };
  const count = desk.accounts.length;
  const tiles = [
    { label: 'Sales today', value: rupees(s.todaySales), note: `Yesterday ${rupees(s.yesterdaySales)}`, warn: false },
    { label: 'Sales this month', value: rupees(s.monthSales), note: `Spent ${rupees(s.monthSpent)}`, warn: false },
    { label: 'Cash across accounts', value: rupees(s.cash), note: `${count} ${count === 1 ? 'account' : 'accounts'}`, warn: s.cash < 0 },
    { label: 'Cash runway', ...runway }
  ];
  return (
    <>
      {tiles.map(t => (
        <div key={t.label} className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1">
          <p className="text-xs text-muted">{t.label}</p>
          <p className={`text-lg font-bold tabular-nums ${t.warn ? 'text-negative' : 'text-ink'}`}>{t.value}</p>
          <p className="text-xs text-muted">{t.note}</p>
        </div>
      ))}
    </>
  );
};
