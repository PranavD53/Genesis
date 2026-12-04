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
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs bg-surface border border-ink/10 text-muted">
              Horizon: {fin.durationHorizon || venture.startupDetails.duration || '18 months'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Budget, capital sources & profit generation
          </h1>
        </div>

        {/* GENESIS ECONOMIC OUTLOOK */}
        <GlassPanel padding="medium" className="border-brand/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-brand">
              Genesis economic & profit outlook
            </span>
            <span className="text-xs text-muted">
              AI estimate
            </span>
          </div>
          <p className="text-sm font-medium text-ink leading-relaxed">
            “{derived.economicOutlook} {derived.baseRunway}”
          </p>
        </GlassPanel>

        {/* KEY FINANCIAL KPI BAR */}
        <div className="flex flex-wrap items-center justify-between gap-6 p-6 rounded-2xl bg-surface/80 border border-ink/10">
          <div className="space-y-1">
            <span className="text-xs text-muted block">
              Est. total budget
            </span>
            <span className="text-xl sm:text-2xl font-bold text-ink">
              {fin.capitalRequired || venture.startupDetails.initialBudget || 'Custom Seed'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-ink/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs text-brand block">
              Net monthly profit (at scale)
            </span>
            <span className="text-xl sm:text-2xl font-bold text-positive">
              {profit.monthlyNetProfit || '+Projected Margin'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-ink/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs text-muted block">
              Gross margin / ROI
            </span>
            <span className="text-xl sm:text-2xl font-bold text-ink">
              {profit.grossMarginPercent || '70%'} • {profit.roiEstimate || '2.8x ROI'}
            </span>
          </div>

          <div className="h-10 w-[1px] bg-ink/10 hidden sm:block" />

          <div className="space-y-1">
            <span className="text-xs text-muted block">
              Break-even / payback
            </span>
            <span className="text-xl sm:text-2xl font-bold text-brand">
              {fin.scenarios?.[1]?.breakEvenMonths ? `Month ${fin.scenarios[1].breakEvenMonths}` : 'Month 12'}
            </span>
          </div>
        </div>

        {/* ITEMIZED BUDGET ESTIMATION */}
        {budgetItems.length > 0 && (
          <GlassPanel padding="large" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm text-brand flex items-center gap-2 font-bold">
                <PieChart className="w-4 h-4" />
                Itemized budget estimation ({fin.capitalRequired || 'initial allocation'})
              </h3>
              <span className="text-xs text-muted">
                Duration: {fin.durationHorizon || venture.startupDetails.duration || '18 Months'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgetItems.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-canvas border border-ink/10 space-y-2"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-bold text-ink">
                      {item.category}
                    </span>
                    <span className="font-bold text-brand">
                      {item.amount} ({item.sharePercent}%)
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-ink/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-brand"
                      style={{ width: `${Math.min(100, Math.max(8, item.sharePercent || 25))}%` }}
                    />
                  </div>
                  <p className="text-sm text-muted">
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
            <h3 className="text-sm text-muted flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-brand" />
              Profit generation: revenue vs operating cost trajectory
            </h3>
            <span className="text-xs px-2 py-0.5 rounded bg-ink/10 text-muted">
              Payback: {profit.paybackPeriod || '2-3 Months'}
            </span>
          </div>

          <div className="relative min-h-[190px] bg-canvas rounded-2xl border border-ink/10 p-6 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-muted border-b border-ink/10 pb-2">
              {milestones.map((m: string, i: number) => (
                <span
                  key={i}
                  className={i === 2 ? 'text-brand font-bold' : ''}
                >
                  {m}
                </span>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Projected monthly revenue (at base target)</span>
                <span className="font-bold text-brand">
                  {profit.monthlyRevenue || 'Calculated by Target Scale'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-ink/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-brand transition-all"
                  style={{ width: `${Math.min(100, Math.max(20, profit.revenueFillPercent || 70))}%` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted">Monthly operating cost (OpEx)</span>
                <span className="font-bold text-ink">
                  {profit.monthlyOpEx || 'Estimated Lean OpEx'}
                </span>
              </div>
              <div className="w-full h-2.5 bg-ink/10 rounded-full overflow-hidden">
                <div
                  className="h-full bg-ink/40 transition-all"
                  style={{ width: `${Math.min(100, Math.max(15, profit.opexFillPercent || 48))}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap justify-between gap-2 text-sm text-muted pt-1">
              <span>Early burn rate: {profit.burnRate || 'Managed Lean Burn'}</span>
              <span className="font-medium text-positive">
                Net profit potential: {profit.monthlyNetProfit || 'Positive Post-Break-Even'}
              </span>
            </div>
          </div>

          {/* 12-24 MONTH CASH FORECAST TABLE */}
          {fin.cashForecast12to24Months && fin.cashForecast12to24Months.length > 0 && (
            <div className="space-y-3 pt-6 text-sm">
              <span className="text-xs font-bold text-brand block">
                12–24 month cash flow & burn forecast
              </span>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                {fin.cashForecast12to24Months.map((cf: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-canvas border border-ink/10 space-y-1.5"
                  >
                    <span className="text-xs font-bold text-brand block">
                      {cf.period}
                    </span>
                    <div className="text-sm font-bold text-ink">
                      Rev: {cf.revenue}
                    </div>
                    <div className="text-sm font-semibold text-positive">
                      Net: {cf.burnOrProfit}
                    </div>
                    <p className="text-xs text-muted leading-snug">{cf.milestone}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* THREE FINANCIAL SCENARIOS BREAKDOWN */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-6 text-sm">
            {(fin.scenarios || []).map((scen: any) => (
              <div
                key={scen.name}
                className="p-4 rounded-xl bg-canvas border border-ink/10 space-y-1"
              >
                <span className="text-xs font-bold text-brand block">
                  {scen.name} Scenario
                </span>
                <div className="text-sm font-medium text-ink">
                  {scen.growth}
                </div>
                <div className="text-xs text-muted">Break-Even: Month {scen.breakEvenMonths}</div>
              </div>
            ))}
          </div>
        </GlassPanel>

        {/* WHAT-IF CALCULATOR */}
        <WhatIfCalculator key={(venture as any).id || venture.startupDetails.name} venture={venture} />

        {/* FINANCE PATHWAYS: LOANS, VCs & GRANTS */}
        {fundingOptions.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5" />
                Recommended finance options (loans, VCs & grants)
              </span>
              <span className="text-xs text-muted">
                Tailored to {venture.startupDetails.stage || 'Concept'} in {venture.startupDetails.location || 'Target Region'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {fundingOptions.map((opt: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-2"
                >
                  <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-brand/20 text-brand">
                    {opt.type}
                  </span>
                  <h4 className="text-sm font-bold text-ink">
                    {opt.providers}
                  </h4>
                  <div className="text-sm font-semibold text-positive">Typical Ticket: {opt.amountRange}</div>
                  <p className="text-sm text-muted leading-relaxed">
                    {opt.fitReason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end items-stretch sm:items-center pt-8 border-t border-ink/10">

          <button
            onClick={() => setStage('decisions')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to 11-dimension risk survey
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
