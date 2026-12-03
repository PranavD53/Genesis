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
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              STAGE 02 / MARKET & LAUNCH LOCATIONS
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              {venture.startupDetails.industry || 'Technology'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            IS THERE ENOUGH OPPORTUNITY & WHERE TO LAUNCH?
          </h1>
        </div>

        {/* GENESIS SIGNAL & MARKET INSIGHT */}
        <GlassPanel padding="medium" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              GENESIS MARKET SIGNAL
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              [Live AI Analysis]
            </span>
          </div>
          <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
            “{derived.marketThesis || 'Market demand accelerating as buyers shift toward specialized solutions.'}”
          </p>
        </GlassPanel>

        {/* COMPOSED MARKET SIZING ROW */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
                TAM (TOTAL ADDRESSABLE)
              </span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-white/5 text-[#A7A7AD]">[Estimated]</span>
            </div>
            <div className="text-2xl font-mono font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {mkt.tam || 'Calculating...'}
            </div>
            <p className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
              Global & Regional {venture.startupDetails.industry || 'Market'} Opportunity
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                SAM (SERVICEABLE ADDRESSABLE)
              </span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                [Target Region]
              </span>
            </div>
            <div className="text-2xl font-mono font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {mkt.sam || 'Calculating...'}
            </div>
            <p className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
              {venture.targetCustomers.primarySegment || 'Initial Reachable Customer Segment'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
                SOM (OBTAINABLE MARKET)
              </span>
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-white/5 text-[#A7A7AD]">[Projected]</span>
            </div>
            <div className="text-2xl font-mono font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {mkt.som || 'Calculating...'}
            </div>
            <p className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
              Beachhead Target ({venture.financialProfile.baseVenueTarget || 100} paying accounts)
            </p>
          </div>
        </div>

        {/* LIVE MACRO (FRED), SECTOR BENCHMARK (ALPHA VANTAGE) & NEWSAPI GROUNDING */}
        {mkt.liveBenchmarks &&
          (mkt.liveBenchmarks.fedFundsRate ||
            mkt.liveBenchmarks.sectorPrice ||
            (mkt.liveBenchmarks.newsHeadlines && mkt.liveBenchmarks.newsHeadlines.length > 0)) && (
            <GlassPanel padding="medium" className="space-y-3 font-mono border-emerald-500/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-widest text-emerald-400 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  LIVE MACRO & FINANCIAL DATA PROVIDERS
                </span>
                <div className="flex flex-wrap gap-2 text-xs">
                  {mkt.liveBenchmarks.fedFundsRate && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                      FRED Fed Rate: <strong>{mkt.liveBenchmarks.fedFundsRate}</strong>
                    </span>
                  )}
                  {mkt.liveBenchmarks.sectorPrice && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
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
                      className="p-2.5 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 flex items-center justify-between gap-2 text-sm hover:border-[#B8A7FF]/40"
                    >
                      <span className="truncate text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                        <strong className="text-[#B8A7FF] mr-1">[{n.source}]</strong>
                        {n.title}
                      </span>
                      <ExternalLink className="w-3 h-3 text-[#B8A7FF] shrink-0" />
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
              <h3 className="text-sm font-mono uppercase tracking-wider text-[#A7A7AD] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
                Market Trajectory & Demand Signal
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-[#A7A7AD]">
                [Projected CAGR {mkt.cagr || '16%+'}]
              </span>
            </div>

            <div className="space-y-4">
              <div className="flex items-end justify-around h-40 pt-4 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-2 gap-3">
                {trajectory.map((point: any, idx: number) => {
                  const isLast = idx === trajectory.length - 1;
                  return (
                    <div
                      key={idx}
                      style={{ height: `${Math.max(28, Math.min(95, point.heightPercent || 50))}%` }}
                      className={`flex-1 max-w-[110px] rounded-t-xl text-center text-xs font-mono p-2 flex flex-col justify-between transition-all ${
                        isLast
                          ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] font-bold shadow-lg'
                          : idx === 1
                          ? 'bg-white/20 dark:bg-white/20 light:bg-[#304B32]/20 text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'
                          : 'bg-white/10 dark:bg-white/10 light:bg-[#304B32]/10 text-[#A7A7AD]'
                      }`}
                    >
                      <span>{point.year}</span>
                      <span className="truncate font-semibold">{point.marketValue}</span>
                    </div>
                  );
                })}
              </div>
              <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A]">
                Primary demand driver: {mkt.demandDriver || mkt.attractivenessAssessment}
              </p>
            </div>
          </GlassPanel>

          <GlassPanel padding="large">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-mono uppercase tracking-wider text-[#A7A7AD] flex items-center gap-2">
                <Target className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
                Market Entry & Incumbent Gaps
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/10 text-[#A7A7AD]">
                [Timing: {mkt.attractivenessAssessment ? 'Strong' : 'Active'}]
              </span>
            </div>

            <div className="space-y-3 text-sm font-mono">
              <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
                  DIRECT WORKAROUNDS & ALTERNATIVES
                </span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate">
                  {venture.competitorAnalysis.competitorNodes?.[0]?.name || venture.problem.currentWorkarounds || 'Alternative Tools'}
                </span>
                <span className="text-xs text-[#A7A7AD] block mt-0.5">
                  Limitation: {venture.competitorAnalysis.competitorNodes?.[0]?.label || 'Reactive or fragmented manual processes.'}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
                  INDIRECT & LEGACY INCUMBENTS
                </span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate">
                  {venture.competitorAnalysis.competitorNodes?.[2]?.name || 'Legacy Enterprise Systems'}
                </span>
                <span className="text-xs text-[#A7A7AD] block mt-0.5">
                  Limitation: {venture.competitorAnalysis.competitorNodes?.[2]?.label || 'High overhead and complex interfaces.'}
                </span>
              </div>
            </div>
          </GlassPanel>
        </div>

        {/* AVAILABLE LOCATIONS / PLACES TO START THIS BUSINESS */}
        {locations.length > 0 && (
          <div className="space-y-4 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                RECOMMENDED LAUNCH LOCATIONS & PLACES TO START
              </span>
              <span className="text-xs text-[#A7A7AD]">
                Region: {venture.startupDetails.location || 'Target Hubs'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {locations.map((loc: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                      {loc.place}
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                      {loc.demandLevel}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-white/10 text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                      {loc.costTier}
                    </span>
                  </div>
                  <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
                    {loc.rationale}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Stage 2 of 7 Complete
          </span>

          <button
            onClick={() => setStage('competitor')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO COMPETITOR & PEER NETWORK
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
