import React from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { ArrowRight, Target, ShieldAlert, Award, Globe, ExternalLink, Network } from 'lucide-react';
import { isLiveSearchConfigured, getActiveSearchProvider } from '../../services/api';

export const CompetitorMatrixView: React.FC = () => {
  const { venture, setStage } = useVenture();
  const comp = venture.competitorAnalysis || { directCompetitors: [], indirectCompetitors: [] } as any;
  const derived = venture.derivedInsights || {} as any;
  const hasLiveSearch = isLiveSearchConfigured();
  const searchProvider = getActiveSearchProvider();

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-12 text-left">
        
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              STAGE 03 / COMPETITIVE LANDSCAPE
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              SPATIAL POSITIONING
            </span>
            {hasLiveSearch && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono uppercase bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
                <Globe className="w-3 h-3" />
                Live Web Grounded ({searchProvider})
              </span>
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            WHERE DOES YOUR VENTURE DIFFERENTIATE?
          </h1>
        </div>

        {/* GENESIS POSITIONING THESIS */}
        <GlassPanel padding="medium" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              GENESIS POSITIONING THESIS
            </span>
            <span className="text-xs font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              {hasLiveSearch ? `[Live Web Verified (${searchProvider})]` : '[AI-derived]'}
            </span>
          </div>
          <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
            “{derived.positioningGap}”
          </p>
        </GlassPanel>

        {/* SPATIAL POSITIONING QUADRANT */}
        <GlassPanel padding="large" className="space-y-6">
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            <span>CATEGORY SPECIALIZATION</span>
            <span>DIFFERENTIATED EXECUTION</span>
          </div>

          <div className="relative min-h-[260px] bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 rounded-2xl border border-white/10 dark:border-white/10 light:border-[#E6D9C4] p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Axis Line */}
            <div className="hidden md:block absolute top-1/2 left-8 right-8 h-0.5 bg-white/10 dark:bg-white/10 light:bg-[#304B32]/10 -translate-y-1/2" />

            {/* Dynamic Competitor Nodes */}
            {comp.competitorNodes.map((node, idx) => {
              if (node.type === 'genesis') {
                return (
                  <div
                    key={idx}
                    className="relative z-10 p-5 rounded-xl bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-2xl text-center w-full md:w-56 md:transform md:-translate-y-4 space-y-1 transition-transform hover:scale-105"
                  >
                    <span className="text-xs font-mono uppercase font-bold tracking-widest block opacity-80">GENESIS POSITION</span>
                    <span className="text-sm font-mono font-bold block truncate">{node.name}</span>
                    <span className="text-xs font-mono block opacity-90 leading-tight">{node.label}</span>
                  </div>
                );
              }

              return (
                <div
                  key={idx}
                  className="relative z-10 p-4 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-center w-full md:w-48 space-y-1 transition-transform hover:scale-105"
                >
                  <span className="text-xs font-mono uppercase text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
                    {node.type === 'basic' ? 'Basic Alternatives' : 'Legacy Incumbents'}
                  </span>
                  <span className="text-sm font-mono font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] block truncate">
                    {node.name}
                  </span>
                  <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] block leading-tight">
                    {node.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            <span>GENERIC WORKAROUNDS</span>
            <span>HIGH COMPLEXITY / COST</span>
          </div>
        </GlassPanel>

        {/* EXISTING SIMILAR BUSINESS NETWORK (DEMAND & ROI BENCHMARK) */}
        {comp.peerNetwork && comp.peerNetwork.length > 0 && (
          <div className="space-y-4 font-mono">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5" />
                EXISTING SIMILAR BUSINESS NETWORK (DEMAND & ROI BENCHMARKS)
              </span>
              <span className="text-xs text-[#A7A7AD]">Real-World Market Peers</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {comp.peerNetwork.map((peer: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                        {peer.name}
                      </h4>
                      {peer.url && peer.url.startsWith('http') && (
                        <a
                          href={peer.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#B8A7FF] hover:underline shrink-0"
                          title="Inspect Business"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
                        Demand: {peer.demandLevel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#B8A7FF]/15 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] border border-[#B8A7FF]/25">
                        ROI: {peer.estimatedRoi}
                      </span>
                    </div>

                    <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                      Model: <span className="opacity-85">{peer.businessModel}</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
                    <span className="text-xs font-bold uppercase text-[#B8A7FF] block">Key Lesson</span>
                    {peer.takeaway}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMPETITIVE ADVANTAGE & DIFFERENTIATION BREAKDOWN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm font-mono">
          <div className="p-4 rounded-2xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4] space-y-1 text-left">
            <span className="text-xs font-mono uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">CORE UNFAIR ADVANTAGE</span>
            <h4 className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              {derived.keyStrength || 'Proprietary Solution Workflow'}
            </h4>
            <p className="text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
              {venture.solution.valueProposition || 'Solves critical customer friction directly without friction.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4] space-y-1 text-left">
            <span className="text-xs font-mono uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">OPERATIONAL SIMPLICITY</span>
            <h4 className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              Frictionless Customer Workflow
            </h4>
            <p className="text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
              Designed around operational constraint: {venture.targetCustomers.operationalConstraints || 'Minimal overhead adoption.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4] space-y-1 text-left">
            <span className="text-xs font-mono uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block">RAPID VALUE PROOF</span>
            <h4 className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
              Direct Economic Recovery
            </h4>
            <p className="text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed">
              Measurable ROI demonstrated quickly against alternatives: {venture.problem.currentWorkarounds || 'Manual spreadsheets'}.
            </p>
          </div>
        </div>

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Stage 3 of 7 Complete
          </span>

          <button
            onClick={() => setStage('business')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO BUSINESS MODEL STREAM
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
