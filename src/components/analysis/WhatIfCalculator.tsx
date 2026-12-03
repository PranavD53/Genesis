import React, { useMemo, useState } from 'react';
import { Calculator, RotateCcw } from 'lucide-react';
import { VentureState } from '../../types/venture';
import { formatMoney, parseMoney, projectCash, WhatIfInputs } from '../../services/whatIf';

function initialInputs(v: VentureState): WhatIfInputs {
  const fin = v.financialProfile || ({} as VentureState['financialProfile']);
  const p = fin.profitProjection;
  const ops = v.operatingMetrics;
  const revenue = ops?.monthlyRevenueValue || parseMoney(p?.monthlyRevenue);
  const costs = ops?.monthlyExpenseValue || parseMoney(p?.monthlyOpEx) || parseMoney(p?.burnRate);
  const cash = ops?.cashBalanceValue || parseMoney(fin.capitalRequired) || parseMoney(v.startupDetails?.initialBudget);
  return {
    startingCash: cash,
    // A brand-new venture rarely starts at its projected run-rate: begin at a fifth of it and grow.
    monthlyRevenue: ops?.monthlyRevenueValue ? revenue : Math.round(revenue * 0.2),
    monthlyCosts: costs,
    revenueGrowthPct: 15,
    costGrowthPct: 3,
    months: 24
  };
}

const FIELDS: Array<{ key: keyof WhatIfInputs; label: string; suffix?: string; step: number; max?: number }> = [
  { key: 'startingCash', label: 'Cash on hand', step: 10000 },
  { key: 'monthlyRevenue', label: 'Revenue this month', step: 5000 },
  { key: 'monthlyCosts', label: 'Costs per month', step: 5000 },
  { key: 'revenueGrowthPct', label: 'Revenue growth / month', suffix: '%', step: 1, max: 200 },
  { key: 'costGrowthPct', label: 'Cost growth / month', suffix: '%', step: 1, max: 100 },
  { key: 'months', label: 'Months to model', step: 6, max: 60 }
];

/**
 * Edit the key numbers and see runway, break-even and the cash curve update instantly.
 * Starts from the AI's figures (or the founder's real operating numbers); doesn't change the saved plan.
 */
export const WhatIfCalculator: React.FC<{ venture: VentureState }> = ({ venture }) => {
  const currency = venture.operatingMetrics?.currencySymbol || '₹';
  const start = useMemo(() => initialInputs(venture), [venture]);
  const [inputs, setInputs] = useState<WhatIfInputs>(start);
  const result = useMemo(() => projectCash(inputs), [inputs]);

  const maxAbs = Math.max(1, ...result.timeline.map(m => Math.abs(m.cash)));
  const set = (key: keyof WhatIfInputs, raw: string) => {
    const n = Number(raw);
    setInputs(prev => ({ ...prev, [key]: Number.isFinite(n) ? n : 0 }));
  };

  return (
    <section aria-labelledby="whatif-title" className="p-5 sm:p-6 rounded-2xl bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-[#B8A7FF]/30 light:border-[#D6AA35]/40 font-mono space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="whatif-title" className="text-sm font-bold uppercase tracking-wider text-[#B8A7FF] light:text-[#8C6D15] flex items-center gap-2">
            <Calculator className="w-4 h-4" aria-hidden="true" />
            What if? Cash & runway calculator
          </h2>
          <p className="text-xs text-[#A7A7AD] light:text-[#58724A] mt-1">
            Change any number and the results update. This is a scratchpad: it doesn't change your saved plan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setInputs(start)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold border border-white/15 light:border-[#E6D9C4] hover:bg-white/5"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset to plan
        </button>
      </div>

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3 gap-3">
        {FIELDS.map(f => (
          <label key={f.key} className="space-y-1 block">
            <span className="text-xs uppercase tracking-wider text-[#A7A7AD] light:text-[#7D9270] block">{f.label}</span>
            <div className="relative">
              {!f.suffix && f.key !== 'months' && (
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#74747B]" aria-hidden="true">
                  {currency}
                </span>
              )}
              <input
                type="number"
                inputMode="decimal"
                min={f.key === 'startingCash' ? undefined : 0}
                max={f.max}
                step={f.step}
                value={inputs[f.key]}
                onChange={e => set(f.key, e.target.value)}
                className={`w-full ${!f.suffix && f.key !== 'months' ? 'pl-7' : 'pl-3'} pr-8 py-2.5 rounded-xl bg-[#050505] light:bg-white border border-white/15 light:border-[#E6D9C4] text-base sm:text-sm text-[#F5F5F5] light:text-[#304B32] focus:outline-none focus:border-[#B8A7FF]`}
              />
              {f.suffix && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-[#74747B]" aria-hidden="true">
                  {f.suffix}
                </span>
              )}
            </div>
          </label>
        ))}
      </div>

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
        {[
          {
            label: 'Runway',
            value: result.runwayMonths === null ? `${inputs.months}+ months` : `${result.runwayMonths} months`,
            bad: result.runwayMonths !== null && result.runwayMonths < 12
          },
          {
            label: 'Break-even',
            value: result.breakEvenMonth === null ? `Not within ${inputs.months} mo` : `Month ${result.breakEvenMonth}`,
            bad: result.breakEvenMonth === null
          },
          { label: 'Lowest cash', value: formatMoney(result.lowestCash, currency), bad: result.lowestCash < 0 },
          { label: `Cash at month ${inputs.months}`, value: formatMoney(result.endingCash, currency), bad: result.endingCash < 0 }
        ].map(k => (
          <div key={k.label} className="p-3 rounded-xl bg-white/5 light:bg-[#F7F1E5] border border-white/10 light:border-[#E6D9C4]">
            <dt className="text-xs uppercase text-[#A7A7AD]">{k.label}</dt>
            <dd className={`text-base sm:text-lg font-bold ${k.bad ? 'text-red-400 light:text-red-700' : 'text-emerald-300 light:text-emerald-700'}`}>
              {k.value}
            </dd>
          </div>
        ))}
      </dl>

      <figure>
        <figcaption className="text-xs text-[#A7A7AD] mb-2">Cash balance by month (red = below zero)</figcaption>
        <div className="flex items-end gap-[2px] h-28" role="img" aria-label={`Cash balance over ${inputs.months} months, ending at ${formatMoney(result.endingCash, currency)}`}>
          {result.timeline.map(m => (
            <div key={m.month} className="flex-1 h-full flex flex-col justify-end" title={`Month ${m.month}: ${formatMoney(m.cash, currency)}`}>
              <div
                className={`w-full rounded-t-sm ${m.cash < 0 ? 'bg-red-500/70' : 'bg-[#B8A7FF]/70 light:bg-[#D6AA35]/80'}`}
                style={{ height: `${Math.max(2, (Math.abs(m.cash) / maxAbs) * 100)}%` }}
              />
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs text-[#74747B] mt-1" aria-hidden="true">
          <span>M1</span>
          <span>M{inputs.months}</span>
        </div>
      </figure>
    </section>
  );
};
