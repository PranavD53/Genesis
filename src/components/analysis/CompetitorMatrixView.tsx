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
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-12 text-left">
        
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-xs bg-surface border border-ink/10 text-muted">
              Spatial positioning
            </span>
            {hasLiveSearch && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs bg-positive/15 border border-positive/30 text-positive">
                <Globe className="w-3 h-3" />
                Live web grounded ({searchProvider})
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Where does your venture differentiate?
          </h1>
        </div>

        {/* GENESIS POSITIONING THESIS */}
        <GlassPanel padding="medium" className="border-brand/30">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-brand">
              Genesis positioning thesis
            </span>
            <span className="text-xs text-muted">
              {hasLiveSearch ? `Verified on the web (${searchProvider})` : 'AI-derived'}
            </span>
          </div>
          <p className="text-sm font-medium text-ink leading-relaxed">
            “{derived.positioningGap}”
          </p>
        </GlassPanel>

        {/* SPATIAL POSITIONING QUADRANT */}
        <GlassPanel padding="large" className="space-y-6">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>Category specialization</span>
            <span>Differentiated execution</span>
          </div>

          <div className="relative min-h-[260px] bg-surface/80 rounded-2xl border border-ink/10 p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            {/* Axis Line */}
            <div className="hidden md:block absolute top-1/2 left-8 right-8 h-0.5 bg-ink/10 -translate-y-1/2" />

            {/* Dynamic Competitor Nodes */}
            {comp.competitorNodes.map((node, idx) => {
              if (node.type === 'genesis') {
                return (
                  <div
                    key={idx}
                    className="relative z-10 p-5 rounded-xl bg-brand text-on-brand shadow-2xl text-center w-full md:w-56 md:transform md:-translate-y-4 space-y-1 transition-transform hover:scale-105"
                  >
                    <span className="text-xs font-bold block opacity-80">Genesis position</span>
                    <span className="text-sm font-bold block truncate">{node.name}</span>
                    <span className="text-xs block opacity-90 leading-tight">{node.label}</span>
                  </div>
                );
              }

              return (
                <div
                  key={idx}
                  className="relative z-10 p-4 rounded-xl bg-canvas border border-ink/10 text-center w-full md:w-48 space-y-1 transition-transform hover:scale-105"
                >
                  <span className="text-xs text-muted block">
                    {node.type === 'basic' ? 'Basic Alternatives' : 'Legacy Incumbents'}
                  </span>
                  <span className="text-sm font-medium text-ink block truncate">
                    {node.name}
                  </span>
                  <span className="text-xs text-muted block leading-tight">
                    {node.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-muted">
            <span>Generic workarounds</span>
            <span>High complexity / cost</span>
          </div>
        </GlassPanel>

        {/* EXISTING SIMILAR BUSINESS NETWORK (DEMAND & ROI BENCHMARK) */}
        {comp.peerNetwork && comp.peerNetwork.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand flex items-center gap-1.5">
                <Network className="w-3.5 h-3.5" />
                Existing similar business network (demand & ROI benchmarks)
              </span>
              <span className="text-xs text-muted">Real-world market peers</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {comp.peerNetwork.map((peer: any, idx: number) => (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-surface/80 border border-ink/10 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="text-sm font-bold text-ink">
                        {peer.name}
                      </h4>
                      {peer.url && peer.url.startsWith('http') && (
                        <a
                          href={peer.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand hover:underline shrink-0"
                          title="Inspect Business"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded bg-positive/15 text-positive border border-positive/25">
                        Demand: {peer.demandLevel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-brand/15 text-brand border border-brand/25">
                        ROI: {peer.estimatedRoi}
                      </span>
                    </div>

                    <p className="text-sm text-body">
                      Model: <span className="opacity-85">{peer.businessModel}</span>
                    </p>
                  </div>

                  <div className="pt-2 border-t border-ink/10 text-sm text-muted leading-relaxed">
                    <span className="text-xs font-bold text-brand block">Key Lesson</span>
                    {peer.takeaway}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* COMPETITIVE ADVANTAGE & DIFFERENTIATION BREAKDOWN */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div className="p-4 rounded-2xl bg-surface/60 border border-ink/5 space-y-1 text-left">
            <span className="text-xs text-brand block">Core unfair advantage</span>
            <h4 className="text-sm font-medium text-ink">
              {derived.keyStrength || 'Proprietary Solution Workflow'}
            </h4>
            <p className="text-muted leading-relaxed">
              {venture.solution.valueProposition || 'Solves critical customer friction directly without friction.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/60 border border-ink/5 space-y-1 text-left">
            <span className="text-xs text-brand block">Operational simplicity</span>
            <h4 className="text-sm font-medium text-ink">
              Frictionless customer workflow
            </h4>
            <p className="text-muted leading-relaxed">
              Designed around operational constraint: {venture.targetCustomers.operationalConstraints || 'Minimal overhead adoption.'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface/60 border border-ink/5 space-y-1 text-left">
            <span className="text-xs text-brand block">Rapid value proof</span>
            <h4 className="text-sm font-medium text-ink">
              Direct economic recovery
            </h4>
            <p className="text-muted leading-relaxed">
              Measurable ROI demonstrated quickly against alternatives: {venture.problem.currentWorkarounds || 'Manual spreadsheets'}.
            </p>
          </div>
        </div>

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-end items-stretch sm:items-center pt-8 border-t border-ink/10">

          <button
            onClick={() => setStage('business')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to business model stream
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
