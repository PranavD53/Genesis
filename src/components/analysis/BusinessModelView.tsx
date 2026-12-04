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
    { step: '01', title: 'Customer', desc: venture.targetCustomers?.primarySegment || 'Target Customers' },
    {
      step: '02',
      title: 'Problem',
      desc: venture.problem?.statement
        ? venture.problem.statement.length > 52
          ? venture.problem.statement.slice(0, 52) + '...'
          : venture.problem.statement
        : 'Core Pain Point'
    },
    {
      step: '03',
      title: 'Service model',
      desc:
        bm.serviceModel ||
        (venture.solution?.proposedSolution
          ? venture.solution.proposedSolution.length > 52
            ? venture.solution.proposedSolution.slice(0, 52) + '...'
            : venture.solution.proposedSolution
          : 'Solution Architecture')
    },
    { step: '04', title: 'Value', desc: venture.solution?.valueProposition || 'Quantifiable Value Proposition' },
    { step: '05', title: 'Revenue', desc: venture.businessDNA?.coreAttributes?.primaryRevenueModel || 'Recurring Monetization' }
  ];

  const revenueStreams = bm.revenueStreams || [];
  const marketing = bm.marketingStrategy;
  const resources = bm.helpfulResources || [];
  const sustainability = bm.sustainableGrowth;

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs bg-surface border border-ink/10 text-muted">
              {venture.startupDetails.industry || 'Operating engine'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            How does value become sustainable revenue?
          </h1>
        </div>

        {/* GENESIS MONETIZATION THESIS */}
        <GlassPanel padding="medium" className="border-brand/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-brand">
              Service model & monetization thesis
            </span>
            <span className="text-xs text-muted">
              {bm.serviceModel || 'Integrated Operating Model'}
            </span>
          </div>
          <p className="text-sm font-medium text-ink leading-relaxed">
            “{derived.monetizationFlow || bm.summary}”
          </p>
        </GlassPanel>

        {/* CONTINUOUS VALUE CREATION STREAM */}
        <div className="space-y-4">
          <span className="text-xs text-muted block">
            Value creation pipeline
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {modelStream.map((item, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl border flex flex-col justify-between space-y-3 transition-all ${
                  idx === 4
                    ? 'bg-brand text-on-brand border-transparent shadow-xl'
                    : 'bg-surface/80 border-ink/10 text-ink'
                }`}
              >
                <div className="flex items-center justify-between text-xs opacity-80">
                  <span>Step {item.step}</span>
                  {idx < 4 && <span>→</span>}
                </div>
                <div>
                  <span className="text-xs font-bold block">{item.title}</span>
                  <span className="text-sm font-medium block leading-snug mt-0.5">{item.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* REVENUE STREAMS BREAKDOWN */}
        {revenueStreams.length > 0 && (
          <div className="space-y-4">
            <span className="text-xs text-brand flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5" />
              Revenue streams & how money is generated
            </span>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {revenueStreams.map((rev: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1.5"
                >
                  <span className="text-xs text-muted block">Stream 0{idx + 1}</span>
                  <h4 className="text-sm font-bold text-ink">
                    {rev.stream}
                  </h4>
                  <div className="text-sm font-semibold text-brand">
                    {rev.pricing}
                  </div>
                  <span className="inline-block text-xs px-2 py-0.5 rounded bg-positive/15 text-positive">
                    {rev.marginType}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MARKETING & ADVERTISEMENT ENGINE */}
        {marketing && (
          <GlassPanel padding="large" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-ink/10 pb-3">
              <h3 className="text-sm text-brand flex items-center gap-2 font-bold">
                <Megaphone className="w-4 h-4" />
                Marketing & advertisement execution plan
              </h3>
              <span className="text-xs text-muted">Hook: “{marketing.primaryHook}”</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {(marketing.channels || []).map((ch: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-canvas border border-ink/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-ink">
                      {ch.channel}
                    </span>
                    <span className="px-2 py-0.5 rounded text-xs font-bold bg-brand/20 text-brand">
                      {ch.budgetShare}
                    </span>
                  </div>
                  <div className="text-xs text-muted">
                    Format: {ch.format} • Est. CAC: <strong className="text-positive">{ch.estimatedCac}</strong>
                  </div>
                  <p className="text-sm text-body leading-relaxed">
                    {ch.tactic}
                  </p>
                </div>
              ))}
            </div>
          </GlassPanel>
        )}

        {/* HELPFUL RESOURCES & SUSTAINABLE DEVELOPMENT / ACQUISITION */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-sm">
          {/* Helpful Business Resources */}
          {resources.length > 0 && (
            <GlassPanel padding="large" className="space-y-4">
              <h3 className="text-sm text-brand flex items-center gap-2 font-bold">
                <Wrench className="w-4 h-4" />
                Helpful resources, stack & registrations
              </h3>

              <div className="space-y-2.5">
                {resources.map((res: any, idx: number) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-canvas border border-ink/10 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-ink">
                          {res.name}
                        </span>
                        <span className="text-xs px-1.5 py-0.5 rounded bg-ink/10 text-muted">
                          {res.category}
                        </span>
                      </div>
                      <p className="text-sm text-muted">
                        {res.purpose}
                      </p>
                    </div>
                    {res.url && res.url.startsWith('http') && (
                      <a href={res.url} target="_blank" rel="noreferrer" className="text-brand shrink-0 mt-0.5">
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
              <h3 className="text-sm text-positive flex items-center gap-2 font-bold">
                <Leaf className="w-4 h-4" />
                Sustainable development & acquisition
              </h3>

              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-canvas border border-ink/10">
                  <span className="text-xs text-positive font-bold block mb-0.5">
                    Sustainable operations & ESG impact
                  </span>
                  <p className="text-sm text-body leading-relaxed">
                    {sustainability.sustainabilityPractice}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-canvas border border-ink/10">
                  <span className="text-xs text-brand font-bold block mb-0.5">
                    Customer retention & moat
                  </span>
                  <p className="text-sm text-body leading-relaxed">
                    {sustainability.retentionEngine}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-canvas border border-ink/10">
                  <span className="text-xs text-brand font-bold block mb-0.5">
                    Long-term acquisition & scale path
                  </span>
                  <p className="text-sm text-body leading-relaxed">
                    {sustainability.acquisitionStrategy}
                  </p>
                </div>
              </div>
            </GlassPanel>
          )}
        </div>

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end items-stretch sm:items-center pt-8 border-t border-ink/10">

          <button
            onClick={() => setStage('financial')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to budget, loans & profit
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
