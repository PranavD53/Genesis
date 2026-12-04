import React from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { ArrowRight, TrendingUp, Target, MapPin, Globe, ExternalLink } from 'lucide-react';

export const MarketAnalysisView: React.FC = () => {
  const { venture, setStage } = useVenture();
  const mkt = venture.marketAnalysis || ({} as any);
  const derived = venture.derivedInsights || ({} as any);

  const trajectory =
    mkt.trajectory && mkt.trajectory.length > 0
      ? mkt.trajectory
      : [
          { year: 'Year 1', marketValue: mkt.som || 'Pilot Launch', heightPercent: 35 },
          { year: 'Year 2', marketValue: mkt.sam || 'Regional Scale', heightPercent: 62 },
          { year: 'Year 3', marketValue: mkt.tam || 'Full Capture', heightPercent: 90 }
        ];

  const locations = mkt.recommendedLocations || [];

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs bg-surface border border-ink/10 text-muted">
              {venture.startupDetails.industry || 'Technology'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Is there enough opportunity & where to launch?
          </h1>
        </div>

        {/* GENESIS SIGNAL & MARKET INSIGHT */}
        <GlassPanel padding="medium" className="border-brand/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-brand">
              Genesis market signal
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-ink/10 text-muted">
              AI analysis
            </span>
          </div>
          <p className="text-sm font-medium text-ink leading-relaxed">
            “{derived.marketThesis || 'Market demand accelerating as buyers shift toward specialized solutions.'}”
          </p>
        </GlassPanel>

        {/* COMPOSED MARKET SIZING ROW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">
                TAM (total addressable)
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-ink/5 text-muted">Estimate</span>
            </div>
            <div className="text-2xl font-medium text-ink">
              {mkt.tam || 'Calculating...'}
            </div>
            <p className="text-xs text-muted">
              Global & Regional {venture.startupDetails.industry || 'Market'} Opportunity
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand">
                SAM (serviceable addressable)
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-brand/20 text-brand">
                [Target Region]
              </span>
            </div>
            <div className="text-2xl font-medium text-ink">
              {mkt.sam || 'Calculating...'}
            </div>
            <p className="text-xs text-muted">
              {venture.targetCustomers.primarySegment || 'Initial Reachable Customer Segment'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">
                SOM (obtainable market)
              </span>
              <span className="text-xs px-1.5 py-0.5 rounded bg-ink/5 text-muted">[Projected]</span>
            </div>
            <div className="text-2xl font-medium text-ink">
              {mkt.som || 'Calculating...'}
            </div>
            <p className="text-xs text-muted">
              Beachhead Target ({venture.financialProfile.baseVenueTarget || 100} paying accounts)
            </p>
          </div>
        </div>

        {/* LIVE MACRO (FRED), SECTOR BENCHMARK (ALPHA VANTAGE) & NEWSAPI GROUNDING */}
        {mkt.liveBenchmarks &&
          (mkt.liveBenchmarks.fedFundsRate ||
            mkt.liveBenchmarks.sectorPrice ||
            (mkt.liveBenchmarks.newsHeadlines && mkt.liveBenchmarks.newsHeadlines.length > 0)) && (
            <GlassPanel padding="medium" className="space-y-3 border-positive/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-positive flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  Live macro & financial data providers
                </span>
                <div className="flex flex-wrap gap-2 text-xs">
                  {mkt.liveBenchmarks.fedFundsRate && (
                    <span className="px-2.5 py-0.5 rounded-full bg-ink/10 text-ink">
                      FRED Fed rate: <strong>{mkt.liveBenchmarks.fedFundsRate}</strong>
                    </span>
                  )}
                  {mkt.liveBenchmarks.sectorPrice && (
                    <span className="px-2.5 py-0.5 rounded-full bg-brand/20 text-brand">
                      AlphaVantage {mkt.liveBenchmarks.sectorSymbol}: <strong>{mkt.liveBenchmarks.sectorPrice}</strong> ({mkt.liveBenchmarks.sectorChange})
                    </span>
                  )}
                </div>
              </div>

              {mkt.liveBenchmarks.newsHeadlines && mkt.liveBenchmarks.newsHeadlines.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                  {mkt.liveBenchmarks.newsHeadlines.filter((n: any) => /^https?:\/\//i.test(n?.url || '')).slice(0, 2).map((n: any, idx: number) => (
                    <a
                      key={idx}
                      href={n.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2.5 rounded-xl bg-canvas border border-ink/10 flex items-center justify-between gap-2 text-sm hover:border-brand/40"
                    >
                      <span className="truncate text-body">
                        <strong className="text-brand mr-1">[{n.source}]</strong>
                        {n.title}
                      </span>
                      <ExternalLink className="w-3 h-3 text-brand shrink-0" />
                    </a>
                  ))}
                </div>
              )}
            </GlassPanel>
          )}

        {/* VISUAL ANALYTICS: DYNAMIC MARKET GROWTH & ENTRY */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <GlassPanel padding="large">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-muted flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand" />
                Market trajectory & demand signal
              </h3>
              <span className="text-xs px-2 py-0.5 rounded bg-ink/10 text-muted">
                [Projected CAGR {mkt.cagr || '16%+'}]
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex items-end justify-around h-40 pt-4 border-b border-ink/10 pb-2 gap-3">
                {trajectory.map((point: any, idx: number) => {
                  const isLast = idx === trajectory.length - 1;
                  return (
                    <div
                      key={idx}
                      style={{ height: `${Math.max(28, Math.min(95, point.heightPercent || 50))}%` }}
                      className={`flex-1 max-w-[110px] rounded-t-xl text-center text-xs p-2 flex flex-col justify-between transition-all ${
                        isLast
                          ? 'bg-brand text-on-brand font-bold shadow-lg'
                          : idx === 1
                          ? 'bg-ink/20 text-ink'
                          : 'bg-ink/10 text-muted'
                      }`}
                    >
                      <span>{point.year}</span>
                      <span className="truncate font-semibold">{point.marketValue}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-sm text-muted">
                Primary demand driver: {mkt.demandDriver || mkt.attractivenessAssessment}
              </p>
            </div>
          </GlassPanel>

          <GlassPanel padding="large">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-muted flex items-center gap-2">
                <Target className="w-4 h-4 text-brand" />
                Market entry & incumbent gaps
              </h3>
              <span className="text-xs px-2 py-0.5 rounded bg-ink/10 text-muted">
                [Timing: {mkt.attractivenessAssessment ? 'Strong' : 'Active'}]
              </span>
            </div>

            <div className="space-y-3 text-sm">
              <div className="p-3 rounded-xl bg-canvas border border-ink/10">
                <span className="text-xs text-muted block">
                  Direct workarounds & alternatives
                </span>
                <span className="text-ink font-medium block truncate">
                  {venture.competitorAnalysis.competitorNodes?.[0]?.name || venture.problem.currentWorkarounds || 'Alternative Tools'}
                </span>
                <span className="text-xs text-muted block mt-0.5">
                  Limitation: {venture.competitorAnalysis.competitorNodes?.[0]?.label || 'Reactive or fragmented manual processes.'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-canvas border border-ink/10">
                <span className="text-xs text-muted block">
                  Indirect & legacy incumbents
                </span>
                <span className="text-ink font-medium block truncate">
                  {venture.competitorAnalysis.competitorNodes?.[2]?.name || 'Legacy Enterprise Systems'}
                </span>
                <span className="text-xs text-muted block mt-0.5">
                  Limitation: {venture.competitorAnalysis.competitorNodes?.[2]?.label || 'High overhead and complex interfaces.'}
                </span>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* AVAILABLE LOCATIONS / PLACES TO START THIS BUSINESS */}
        {locations.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                Recommended launch locations & places to start
              </span>
              <span className="text-xs text-muted">
                Region: {venture.startupDetails.location || 'Target Hubs'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {locations.map((loc: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-ink">
                      {loc.place}
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2 py-0.5 rounded bg-positive/15 text-positive border border-positive/25">
                      {loc.demandLevel}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-ink/10 text-body">
                      {loc.costTier}
                    </span>
                  </div>
                  <p className="text-sm text-muted leading-relaxed">
                    {loc.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end items-stretch sm:items-center pt-8 border-t border-ink/10">

          <button
            onClick={() => setStage('competitor')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to competitor & peer network
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
