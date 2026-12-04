import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { ventureDisplayName } from '../../services/ventureName';
import { ArrowRight, Edit3, Compass, CheckCircle2, AlertCircle } from 'lucide-react';

export const BusinessDNAOrbit: React.FC = () => {
  const { venture, setStage, refineContext } = useVenture();
  const derived = venture.derivedInsights || {} as any;
  const [selectedAttribute, setSelectedAttribute] = useState<string>('problemSummary');
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  const dnaNodes = [
    { key: 'problemSummary', label: 'Problem', val: venture.businessDNA?.coreAttributes?.problemSummary || 'Analyzing problem statement...' },
    { key: 'solutionSummary', label: 'Solution', val: venture.businessDNA?.coreAttributes?.solutionSummary || 'Formulating core solution...' },
    { key: 'targetCustomerSummary', label: 'Customer', val: venture.businessDNA?.coreAttributes?.targetCustomerSummary || 'Identifying initial customer...' },
    { key: 'valuePropSummary', label: 'Value Prop', val: venture.businessDNA?.coreAttributes?.valuePropSummary || 'Structuring value proposition...' },
    { key: 'industrySector', label: 'Industry', val: venture.businessDNA?.coreAttributes?.industrySector || 'Mapping sector dynamics...' }
  ];

  const handleSaveEdit = async () => {
    if (editingField && editValue) {
      await refineContext(editingField, editValue);
      setEditingField(null);
    }
  };

  const valSprint = venture.validationSprint;
  // Two AI sentences that don't always end in a full stop.
  const interpretation = [derived.problemInsight, derived.customerInsight]
    .map(s => String(s || '').trim())
    .filter(Boolean)
    .map(s => (/[.!?]$/.test(s) ? s : `${s}.`))
    .join(' ');
  const name = ventureDisplayName(venture.startupDetails, 'Venture');

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-canvas text-ink">
      <div className="w-full max-w-6xl mx-auto space-y-10">
        
        {/* Stage Header */}
        <div className="space-y-3 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-brand">
              Blueprint & validation sprint • idea to operating business in 90 days
            </span>
            <span className="px-2 py-0.5 rounded text-xs bg-surface border border-ink/10 text-muted">
              {venture.startupDetails.stage || 'Concept Stage'}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-medium tracking-tight text-ink">
            Who we serve first & validation blueprint
          </h1>
        </div>

        {/* GENESIS SYNTHESIS INTERPRETATION PANEL */}
        {interpretation && (
          <GlassPanel padding="medium" className="border-brand/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-brand">
                Genesis interpretation
              </span>
              <span className="text-xs text-muted">
                Synthesized from user input
              </span>
            </div>
            <p className="text-sm font-medium text-ink leading-relaxed">
              “{interpretation}”
            </p>
          </GlassPanel>
        )}

        {/* MAIN DNA ORBIT & DETAIL GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Orbital Graph */}
          <div className="lg:col-span-7 relative overflow-hidden flex items-center justify-center min-h-[380px] bg-surface/80 rounded-2xl border border-ink/10 p-6 overflow-hidden">
            <div className="absolute w-[320px] h-[320px] rounded-full border border-ink/10 animate-spin-slow" />
            <div className="absolute w-[220px] h-[220px] rounded-full border border-brand/20" />

            {/* Central Venture Node */}
            <div className="relative z-10 w-28 h-28 rounded-full bg-canvas border-2 border-brand shadow-2xl shadow-brand/30 flex flex-col items-center justify-center text-center p-2">
              <span title={name} className="text-xs font-medium leading-tight text-ink line-clamp-2 break-words max-w-[92px]">
                {name}
              </span>
              <span className="text-xs text-muted">
                {venture.startupDetails.location || 'Global'}
              </span>
            </div>

            {/* Orbiting Attribute Nodes */}
            {dnaNodes.map((node, index) => {
              const angles = [0, 72, 144, 216, 288];
              const angle = (angles[index] * Math.PI) / 180;
              const radius = 120;
              const x = Math.cos(angle) * radius;
              const y = Math.sin(angle) * radius;
              const isSelected = selectedAttribute === node.key;

              return (
                <button
                  key={node.key}
                  onClick={() => setSelectedAttribute(node.key)}
                  style={{ transform: `translate(${x}px, ${y}px)` }}
                  className={`
                    absolute z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-medium transition-all duration-300
                    ${
                      isSelected
                        ? 'bg-brand text-on-brand shadow-lg scale-105'
                        : 'bg-canvas text-muted border border-ink/10'
                    }
                  `}
                >
                  <span>{node.label}</span>
                </button>
              );
            })}
          </div>

          {/* Detailed Context Panel */}
          <div className="lg:col-span-5 space-y-4 text-left">
            <GlassPanel padding="large">
              <div className="flex items-center justify-between mb-3 border-b border-ink/10 pb-3">
                <span className="text-sm text-muted">
                  {dnaNodes.find(n => n.key === selectedAttribute)?.label} summary
                </span>
                <button
                  onClick={() => {
                    setEditingField(selectedAttribute);
                    const currentVal = dnaNodes.find(n => n.key === selectedAttribute)?.val || '';
                    setEditValue(currentVal);
                  }}
                  className="inline-flex items-center gap-1 text-sm text-brand"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Refine
                </button>
              </div>

              {editingField === selectedAttribute ? (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={editValue}
                    onChange={e => setEditValue(e.target.value)}
                    className="w-full p-3 rounded-xl bg-canvas border border-brand text-sm text-ink focus:outline-none"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setEditingField(null)}
                      className="px-3 py-1 rounded text-sm text-muted"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      className="px-3 py-1 rounded text-sm bg-brand text-on-brand"
                    >
                      Save & Recalibrate
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium text-ink leading-relaxed">
                  {dnaNodes.find(n => n.key === selectedAttribute)?.val || 'Select a node from the Business DNA orbit.'}
                </p>
              )}
            </GlassPanel>

            {/* Complete Venture Context Meta Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5 col-span-2">
                <span className="text-xs text-brand block">Core idea</span>
                <span className="text-ink font-medium block leading-snug mt-0.5">
                  {venture.startupDetails.idea || venture.solution.proposedSolution || 'Defined Venture Concept'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5 col-span-2">
                <span className="text-xs text-muted block">Business scope</span>
                <span className="text-ink font-medium block leading-snug mt-0.5">
                  {venture.startupDetails.scope || 'Regional Launch & Scalable Expansion'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5">
                <span className="text-xs text-muted block">Venture duration</span>
                <span className="text-ink font-medium block truncate mt-0.5">
                  {venture.startupDetails.duration || venture.financialProfile?.durationHorizon || '18 Months'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5">
                <span className="text-xs text-muted block">Est. budget / capital</span>
                <span className="text-ink font-medium block truncate mt-0.5">
                  {venture.startupDetails.initialBudget || venture.financialProfile?.capitalRequired || 'Calculated in Stage 5'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5">
                <span className="text-xs text-muted block">Current workarounds</span>
                <span className="text-ink font-medium block truncate mt-0.5">
                  {venture.problem.currentWorkarounds || 'Manual Spreadsheets'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-surface/60 border border-ink/5">
                <span className="text-xs text-muted block">Primary buyer persona</span>
                <span className="text-ink font-medium block truncate mt-0.5">
                  {venture.targetCustomers.buyerPersona || 'Decision Maker'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* VALIDATION SPRINT TOOLKIT */}
        {valSprint && (
          <div className="space-y-4 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs text-brand font-bold">
                Validation sprint toolkit (validate demand before heavy spending)
              </span>
              <span className="text-xs text-muted">20–50 user discovery interviews</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
              <GlassPanel padding="large" className="space-y-3">
                <h3 className="text-sm font-bold text-brand flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  Customer interview script
                </h3>
                <ol className="list-decimal pl-4 space-y-2 text-body">
                  {(valSprint.interviewQuestions || []).map((q, i) => (
                    <li key={i} className="leading-relaxed">{q}</li>
                  ))}
                </ol>
              </GlassPanel>

              <GlassPanel padding="large" className="space-y-3">
                <h3 className="text-sm font-bold text-brand flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Smoke test copy & validation scorecard
                </h3>
                <div className="p-3 rounded-xl bg-canvas border border-ink/10 space-y-1">
                  <div className="font-bold text-ink">
                    {valSprint.landingPageHeadline}
                  </div>
                  <div className="text-sm text-muted">{valSprint.landingPageSubheadline}</div>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-brand/20 text-brand text-xs font-bold">
                    Test CTA: {valSprint.ctaOffer}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {(valSprint.validationScorecard || []).map((sc, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-ink/5 text-sm">
                      <span className="text-body">{sc.metric}</span>
                      <span className="font-bold text-positive">{sc.targetThreshold}</span>
                    </div>
                  ))}
                </div>
              </GlassPanel>
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-ink/10">
          <span className="text-sm text-muted">
            Blueprint & validation sprint ready
          </span>

          <button
            onClick={() => setStage('market')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-medium bg-brand text-on-brand shadow-xl transition-all hover:scale-105"
          >
            Continue to market & launch locations
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
