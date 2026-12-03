import React from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import {
  ArrowRight,
  Megaphone,
  Wrench,
  Leaf,
  DollarSign,
  ExternalLink
} from 'lucide-react';

export const BusinessModelView: React.FC = () => {
  const { venture, setStage } = useVenture();
  const bm = venture.businessModel || ({} as any);
  const derived = venture.derivedInsights || ({} as any);

  const modelStream = [
    { step: '01', title: 'CUSTOMER', desc: venture.targetCustomers?.primarySegment || 'Target Customers' },
    {
      step: '02',
      title: 'PROBLEM',
      desc: venture.problem?.statement
        ? venture.problem.statement.length > 52
          ? venture.problem.statement.slice(0, 52) + '...'
          : venture.problem.statement
        : 'Core Pain Point'
    },
    {
      step: '03',
      title: 'SERVICE MODEL',
      desc:
        bm.serviceModel ||
        (venture.solution?.proposedSolution
          ? venture.solution.proposedSolution.length > 52
            ? venture.solution.proposedSolution.slice(0, 52) + '...'
            : venture.solution.proposedSolution
          : 'Solution Architecture')
    },
    { step: '04', title: 'VALUE', desc: venture.solution?.valueProposition || 'Quantifiable Value Proposition' },
    { step: '05', title: 'REVENUE', desc: venture.businessDNA?.coreAttributes?.primaryRevenueModel || 'Recurring Monetization' }
  ];

  const revenueStreams = bm.revenueStreams || [];
  const marketing = bm.marketingStrategy;
  const resources = bm.helpfulResources || [];
  const sustainability = bm.sustainableGrowth;

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              STAGE 04 / BUSINESS MODEL, MARKETING, RESOURCES & SUSTAINABILITY
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              {venture.startupDetails.industry || 'OPERATING ENGINE'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            HOW DOES VALUE BECOME SUSTAINABLE REVENUE?
          </h1>
        </div>

        {/* GENESIS MONETIZATION THESIS */}
        <GlassPanel padding="medium" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              SERVICE MODEL & MONETIZATION THESIS
            </span>
            <span className="text-xs font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              {bm.serviceModel || 'Integrated Operating Model'}
            </span>
          </div>
          <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
            “{derived.monetizationFlow || bm.summary}”
          </p>
        </GlassPanel>

        {/* CONTINUOUS VALUE CREATION STREAM */}
        <div className="space-y-4">
          <span className="text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
            VALUE CREATION PIPELINE
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {modelStream.map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all ${
                  idx === 4
                    ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] font-mono border-transparent shadow-xl'
                    : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono opacity-80">
                  <span>STEP {item.step}</span>
                  {idx < 4 && <span>→</span>}
                </div>
                <div>
                  <span className="text-xs font-mono font-bold tracking-widest block">{item.title}</span>
                  <span className="text-sm font-mono font-medium block leading-snug mt-0.5">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* REVENUE STREAMS BREAKDOWN */}
        {revenueStreams.length > 0 && (
          <div className="space-y-4 font-mono">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" />
              REVENUE STREAMS & HOW MONEY IS GENERATED
            </span>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {revenueStreams.map((rev: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5"
                >
                  <span className="text-xs uppercase text-[#A7A7AD] block">STREAM 0{idx + 1}</span>
                  <h4 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {rev.stream}
                  </h4>
                  <div className="text-sm font-semibold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                    {rev.pricing}
                  </div>
                  <span className="inline-block text-xs px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400">
                    {rev.marginType}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MARKETING & ADVERTISEMENT ENGINE */}
        {marketing && (
          <GlassPanel padding="large" className="space-y-5 font-mono">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-3">
              <h3 className="text-sm uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-2 font-bold">
                <Megaphone className="w-4 h-4" />
                MARKETING & ADVERTISEMENT EXECUTION PLAN
              </h3>
              <span className="text-xs text-[#A7A7AD]">Hook: “{marketing.primaryHook}”</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {(marketing.channels || []).map((ch: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                      {ch.channel}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                      {ch.budgetShare}
                    </span>
                  </div>
                  <div className="text-xs text-[#A7A7AD]">
                    Format: {ch.format} • Est. CAC: <strong className="text-emerald-400">{ch.estimatedCac}</strong>
                  </div>
                  <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#58724A] leading-relaxed">
                    {ch.tactic}
                  </p>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}

        {/* HELPFUL RESOURCES & SUSTAINABLE DEVELOPMENT / ACQUISITION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 font-mono text-sm">
          {/* Helpful Business Resources */}
          {resources.length > 0 && (
            <GlassPanel padding="large" className="space-y-4">
              <h3 className="text-sm uppercase tracking-wider text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-2 font-bold">
                <Wrench className="w-4 h-4" />
                HELPFUL RESOURCES, STACK & REGISTRATIONS
              </h3>

              <div className="space-y-2.5">
                {resources.map((res: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                          {res.name}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-white/10 text-[#A7A7AD]">
                          {res.category}
                        </span>
                      </div>
                      <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
                        {res.purpose}
                      </p>
                    </div>
                    {res.url && res.url.startsWith('http') && (
                      <a href={res.url} target="_blank" rel="noreferrer" className="text-[#B8A7FF] shrink-0 mt-0.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </GlassPanel>
          )}

          {/* Sustainable Development & Acquisition */}
          {sustainability && (
            <GlassPanel padding="large" className="space-y-4">
              <h3 className="text-sm uppercase tracking-wider text-emerald-400 flex items-center gap-2 font-bold">
                <Leaf className="w-4 h-4" />
                SUSTAINABLE DEVELOPMENT & ACQUISITION
              </h3>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                  <span className="text-xs uppercase text-emerald-400 font-bold block mb-0.5">
                    SUSTAINABLE OPERATIONS & ESG IMPACT
                  </span>
                  <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
                    {sustainability.sustainabilityPractice}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                  <span className="text-xs uppercase text-[#B8A7FF] font-bold block mb-0.5">
                    CUSTOMER RETENTION & MOAT
                  </span>
                  <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
                    {sustainability.retentionEngine}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                  <span className="text-xs uppercase text-[#B8A7FF] font-bold block mb-0.5">
                    LONG-TERM ACQUISITION & SCALE PATH
                  </span>
                  <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
                    {sustainability.acquisitionStrategy}
                  </p>
                </div>
              </div>
            </GlassPanel>
          )}
        </div>

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Stage 4 of 7 Complete
          </span>

          <button
            onClick={() => setStage('financial')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO BUDGET, LOANS & PROFIT
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
