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
    if (sev === 'Critical') return 'bg-negative/15 text-negative border-negative/30';
    if (sev === 'High') return 'bg-caution/15 text-caution border-caution/30';
    return 'bg-brand/15 text-brand border-brand/30';
  };

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10 text-left">
        {/* Stage Header */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-brand">
              11-dimension venture risk & survival survey
            </span>
            <span className="px-2.5 py-0.5 rounded text-xs bg-brand/20 text-brand border border-brand/30">
              Verdict: <span className="lowercase">{derived.verdict || 'PROMISING'}</span>
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Survival determinants across all 11 risk areas
          </h1>
          <p className="text-sm sm:text-sm text-muted max-w-3xl">
            The biggest determinant of startup survival is validating real demand, controlling cash burn, and adapting before resources run out.
          </p>
        </div>

        {/* DECISION RATIONALE & EARLY RULE */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <GlassPanel padding="medium" className="lg:col-span-2 border-brand/30">
            <span className="text-xs text-brand block mb-1">
              Decision rationale
            </span>
            <p className="text-sm sm:text-sm font-medium text-ink leading-relaxed">
              “{derived.verdictRationale}”
            </p>
          </GlassPanel>

          <div className="p-4 rounded-2xl bg-caution/10 border border-caution/30 space-y-1.5">
            <span className="text-xs font-bold text-caution flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Lean validation rule
            </span>
            <p className="text-sm text-body leading-relaxed">
              Do not spend heavily on offices, branding, or advanced features before customers prove willingness to pay for the core solution.
            </p>
          </div>
        </div>

        {/* CORE STRENGTHS & CONSTRAINTS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="p-5 rounded-2xl bg-surface/80 border border-brand/30 space-y-2">
            <div className="flex items-center gap-2 text-brand">
              <Award className="w-4 h-4" />
              <span className="text-xs font-bold">Primary defensible edge</span>
            </div>
            <p className="text-sm font-medium text-ink leading-snug">
              {derived.keyStrength}
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-surface/80 border border-ink/10 space-y-2">
            <div className="flex items-center gap-2 text-muted">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-xs font-bold">Existential bottleneck</span>
            </div>
            <p className="text-sm font-medium text-ink leading-snug">
              {derived.keyConstraint}
            </p>
          </div>
        </div>

        {/* COMPLETE 11-AREA RISK & ACTION MATRIX */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-brand font-bold">
              Complete risk matrix ({filteredMatrix.length} / {matrix.length} areas surveyed)
            </span>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['All', 'Critical', 'High', 'Medium'] as const).map(sev => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setFilterSeverity(sev)}
                  className={`px-3 py-1 rounded-full border transition-colors ${
                    filterSeverity === sev
                      ? 'bg-brand text-on-brand font-bold border-transparent'
                      : 'bg-ink/5 border-ink/10 text-muted'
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
                className="p-4 sm:p-5 rounded-2xl bg-surface/90 border border-ink/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start text-sm"
              >
                <div className="lg:col-span-3 space-y-1.5">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold border ${severityStyle(risk.severity)}`}>
                    {risk.severity} Risk
                  </span>
                  <h3 className="text-sm font-bold text-ink">
                    {risk.area}
                  </h3>
                </div>

                <div className="lg:col-span-4 space-y-1">
                  <span className="text-xs text-muted block">Risks & challenges</span>
                  <p className="text-body leading-relaxed">
                    {risk.risksChallenges}
                  </p>
                </div>

                <div className="lg:col-span-5 p-3 rounded-xl bg-canvas border border-ink/10 space-y-1">
                  <span className="text-xs font-bold text-brand block">
                    What to do
                  </span>
                  <p className="text-ink leading-relaxed">
                    {risk.whatToDo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* BOTTOM NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-ink/10">
          <span className="text-sm text-muted">11-dimension risk audit complete</span>

          <button
            onClick={() => setStage('resources')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to resources, accounts & launch kit
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
