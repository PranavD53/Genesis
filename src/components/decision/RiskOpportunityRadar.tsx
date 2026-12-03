import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { buildBaselineRiskMatrix } from '../../data/ventureOsCatalog';
import { ArrowRight, AlertTriangle, Award, ShieldCheck } from 'lucide-react';

export const RiskOpportunityRadar: React.FC = () => {
  const { venture, setStage } = useVenture();
  const derived = venture.derivedInsights || ({} as any);
  const [filterSeverity, setFilterSeverity] = useState<'All' | 'Critical' | 'High' | 'Medium'>('All');

  const matrix =
    venture.riskOpportunity?.fullRiskMatrix && venture.riskOpportunity.fullRiskMatrix.length > 0
      ? venture.riskOpportunity.fullRiskMatrix
      : buildBaselineRiskMatrix(venture.startupDetails.industry, venture.startupDetails.location);

  const filteredMatrix =
    filterSeverity === 'All' ? matrix : matrix.filter(r => r.severity === filterSeverity);

  const severityStyle = (sev: string) => {
    if (sev === 'Critical') return 'bg-red-500/15 text-red-400 border-red-500/30';
    if (sev === 'High') return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    return 'bg-[#B8A7FF]/15 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] border-[#B8A7FF]/30';
  };

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              11-DIMENSION VENTURE RISK & SURVIVAL SURVEY
            </span>
            <span className="px-2.5 py-0.5 rounded text-xs font-mono uppercase bg-[#B8A7FF]/20 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] border border-[#B8A7FF]/30">
              VERDICT: {derived.verdict || 'PROMISING'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            SURVIVAL DETERMINANTS ACROSS ALL 11 RISK AREAS
          </h1>
          <p className="text-sm sm:text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] max-w-3xl">
            The biggest determinant of startup survival is validating real demand, controlling cash burn, and adapting before resources run out.
          </p>
        </div>

        {/* DECISION RATIONALE & EARLY RULE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 font-mono">
          <GlassPanel padding="medium" className="lg:col-span-2 border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block mb-1">
              DECISION RATIONALE
            </span>
            <p className="text-sm sm:text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
              “{derived.verdictRationale}”
            </p>
          </GlassPanel>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              LEAN VALIDATION RULE
            </span>
            <p className="text-sm text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
              Do not spend heavily on offices, branding, or advanced features before customers prove willingness to pay for the core solution.
            </p>
          </div>
        </div>

        {/* CORE STRENGTHS & CONSTRAINTS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-sm">
          <div className="p-5 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30 space-y-2">
            <div className="flex items-center gap-2 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              <Award className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">PRIMARY DEFENSIBLE EDGE</span>
            </div>
            <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-snug">
              {derived.keyStrength}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-2">
            <div className="flex items-center gap-2 text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-bold uppercase tracking-widest">EXISTENTIAL BOTTLENECK</span>
            </div>
            <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-snug">
              {derived.keyConstraint}
            </p>
          </div>
        </div>

        {/* COMPLETE 11-AREA RISK & ACTION MATRIX */}
        <div className="space-y-4 font-mono">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold">
              COMPLETE RISK MATRIX ({filteredMatrix.length} / {matrix.length} AREAS SURVEYED)
            </span>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['All', 'Critical', 'High', 'Medium'] as const).map(sev => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setFilterSeverity(sev)}
                  className={`px-3 py-1 rounded-full border transition-colors ${
                    filterSeverity === sev
                      ? 'bg-[#B8A7FF] text-[#050505] font-bold border-transparent'
                      : 'bg-white/5 border-white/10 text-[#A7A7AD]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredMatrix.map((risk, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-2xl bg-[#0B0B0D]/90 dark:bg-[#0B0B0D]/90 light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-sm"
              >
                <div className="lg:col-span-3 space-y-1.5">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold uppercase border ${severityStyle(risk.severity)}`}>
                    {risk.severity} Risk
                  </span>
                  <h3 className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {risk.area}
                  </h3>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <span className="text-xs uppercase text-[#A7A7AD] block">RISKS & CHALLENGES</span>
                  <p className="text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32] leading-relaxed">
                    {risk.risksChallenges}
                  </p>
                </div>

                <div className="lg:col-span-5 p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1">
                  <span className="text-xs uppercase font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15] block">
                    WHAT TO DO
                  </span>
                  <p className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
                    {risk.whatToDo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BOTTOM NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD]">11-Dimension Risk Audit Complete</span>

          <button
            onClick={() => setStage('resources')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO RESOURCES, ACCOUNTS & LAUNCH KIT
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
