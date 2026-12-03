import React from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { WhatIfCalculator } from './WhatIfCalculator';
import { ArrowRight, TrendingUp, Landmark, PieChart } from 'lucide-react';

export const FinancialScenariosView: React.FC = () => {
  const { venture, setStage } = useVenture();
  const fin = venture.financialProfile || ({} as any);
  const derived = venture.derivedInsights || ({} as any);
  const profit = fin.profitProjection || ({} as any);
  const budgetItems = fin.budgetBreakdown || [];
  const fundingOptions = fin.fundingOptions || [];
  const milestones = profit.milestones || [
    'M1: Setup & Launch',
    'M4: Early Traction',
    `M${fin.scenarios?.[1]?.breakEvenMonths || 12}: Break-Even`,
    venture.startupDetails.duration || fin.durationHorizon || 'Profitable Scale'
  ];

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              STAGE 05 / BUDGET, FINANCING (LOANS & VCs) & PROFIT GENERATION
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              HORIZON: {fin.durationHorizon || venture.startupDetails.duration || '18 MONTHS'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            BUDGET, CAPITAL SOURCES & PROFIT GENERATION
          </h1>
        </div>

        {/* GENESIS ECONOMIC OUTLOOK */}
        <GlassPanel padding="medium" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              GENESIS ECONOMIC & PROFIT OUTLOOK
            </span>
            <span className="text-xs font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              [Live AI Economics]
            </span>
          </div>
          <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
            “{derived.economicOutlook} {derived.baseRunway}”
          </p>
        </GlassPanel>

        {/* KEY FINANCIAL KPI BAR */}
        <div className="flex flex-wrap items-center justify-between gap-6 p-6 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] font-mono">
          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
              EST. TOTAL BUDGET
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {fin.capitalRequired || venture.startupDetails.initialBudget || 'Custom Seed'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-white/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">
              NET MONTHLY PROFIT (AT SCALE)
            </span>
            <span className="text-xl sm:text-2xl font-bold text-emerald-400">
              {profit.monthlyNetProfit || '+Projected Margin'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-white/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
              GROSS MARGIN / ROI
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {profit.grossMarginPercent || '70%'} • {profit.roiEstimate || '2.8x ROI'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-white/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
              BREAK-EVEN / PAYBACK
            </span>
            <span className="text-xl sm:text-2xl font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              {fin.scenarios?.[1]?.breakEvenMonths ? `Month ${fin.scenarios[1].breakEvenMonths}` : 'Month 12'}
            </span>
          </div>
        </div>

        {/* ITEMIZED BUDGET ESTIMATION */}
        {budgetItems.length > 0 && (
          <GlassPanel padding="large" className="space-y-4 font-mono">
            <div className="flex items-center justify-between">
              <h3 className="text-sm uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-2 font-bold">
                <PieChart className="w-4 h-4" />
                ITEMIZED BUDGET ESTIMATION ({fin.capitalRequired || 'INITIAL ALLOCATION'})
              </h3>
              <span className="text-xs text-[#A7A7AD]">
                Duration: {fin.durationHorizon || venture.startupDetails.duration || '18 Months'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgetItems.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                      {item.category}
                    </span>
                    <span className="font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                      {item.amount} ({item.sharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35]"
                      style={{ width: `${Math.min(100, Math.max(8, item.sharePercent || 25))}%` }}
                    />
                  </div>
                  <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
                    {item.note}
                  </p>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}

        {/* DYNAMIC PROFIT GENERATION TRAJECTORY & SCENARIOS */}
        <GlassPanel padding="large">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-mono uppercase tracking-wider text-[#A7A7AD] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
              Profit Generation: Revenue vs Operating Cost Trajectory
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-[#A7A7AD]">
              [Payback: {profit.paybackPeriod || '2-3 Months'}]
            </span>
          </div>

          <div className="relative min-h-[190px] bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] rounded-2xl border border-white/10 dark:border-white/10 light:border-[#E6D9C4] p-6 flex flex-col justify-between gap-4 font-mono">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[#A7A7AD] border-b border-white/10 pb-2">
              {milestones.map((m: string, i: number) => (
                <span
                  key={i}
                  className={i === 2 ? 'text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold' : ''}
                >
                  {m}
                </span>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[#A7A7AD]">Projected Monthly Revenue (At Base Target)</span>
                <span className="font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                  {profit.monthlyRevenue || 'Calculated by Target Scale'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] transition-all"
                  style={{ width: `${Math.min(100, Math.max(20, profit.revenueFillPercent || 70))}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-[#A7A7AD]">Monthly Operating Cost (OpEx)</span>
                <span className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                  {profit.monthlyOpEx || 'Estimated Lean OpEx'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-white/40 dark:bg-white/40 light:bg-[#304B32]/40 transition-all"
                  style={{ width: `${Math.min(100, Math.max(15, profit.opexFillPercent || 48))}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-sm text-[#A7A7AD] pt-1">
              <span>Early Burn Rate: {profit.burnRate || 'Managed Lean Burn'}</span>
              <span className="font-medium text-emerald-400">
                Net Profit Potential: {profit.monthlyNetProfit || 'Positive Post-Break-Even'}
              </span>
            </div>
          </div>

          {/* 12-24 MONTH CASH FORECAST TABLE */}
          {fin.cashForecast12to24Months && fin.cashForecast12to24Months.length > 0 && (
            <div className="space-y-3 pt-6 font-mono text-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-[#B8A7FF] block">
                12–24 MONTH CASH FLOW & BURN FORECAST
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {fin.cashForecast12to24Months.map((cf: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5"
                  >
                    <span className="text-xs font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] block">
                      {cf.period}
                    </span>
                    <div className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                      Rev: {cf.revenue}
                    </div>
                    <div className="text-sm font-semibold text-emerald-400">
                      Net: {cf.burnOrProfit}
                    </div>
                    <p className="text-xs text-[#A7A7AD] leading-snug">{cf.milestone}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* THREE FINANCIAL SCENARIOS BREAKDOWN */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 font-mono text-sm">
            {(fin.scenarios || []).map((scen: any) => (
              <div
                key={scen.name}
                className="p-4 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1"
              >
                <span className="text-xs font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] uppercase block">
                  {scen.name} Scenario
                </span>
                <div className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                  {scen.growth}
                </div>
                <div className="text-xs text-[#A7A7AD]">Break-Even: Month {scen.breakEvenMonths}</div>
              </div>
            ))}
          </div>
        </GlassPanel>

        {/* WHAT-IF CALCULATOR */}
        <WhatIfCalculator key={(venture as any).id || venture.startupDetails.name} venture={venture} />

        {/* FINANCE PATHWAYS: LOANS, VCs & GRANTS */}
        {fundingOptions.length > 0 && (
          <div className="space-y-4 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" />
                RECOMMENDED FINANCE OPTIONS (LOANS, VCs & GRANTS)
              </span>
              <span className="text-xs text-[#A7A7AD]">
                Tailored to {venture.startupDetails.stage || 'Concept'} in {venture.startupDetails.location || 'Target Region'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {fundingOptions.map((opt: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2"
                >
                  <span className="inline-block px-2 py-0.5 rounded text-xs font-bold uppercase bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                    {opt.type}
                  </span>
                  <h4 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {opt.providers}
                  </h4>
                  <div className="text-sm font-semibold text-emerald-400">Typical Ticket: {opt.amountRange}</div>
                  <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
                    {opt.fitReason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Stage 5 of 7 Complete
          </span>

          <button
            onClick={() => setStage('decisions')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO 11-DIMENSION RISK SURVEY
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
