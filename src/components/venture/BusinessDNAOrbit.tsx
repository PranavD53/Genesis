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
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-16 px-4 sm:px-6 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-10">
        
        {/* Stage Header */}
        <div className="space-y-3 text-left">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              BLUEPRINT & VALIDATION SPRINT • IDEA TO OPERATING BUSINESS IN 90 DAYS
            </span>
            <span className="px-2 py-0.5 rounded text-xs font-mono uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
              {venture.startupDetails.stage || 'Concept Stage'}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
            WHO WE SERVE FIRST & VALIDATION BLUEPRINT
          </h1>
        </div>

        {/* GENESIS SYNTHESIS INTERPRETATION PANEL */}
        {interpretation && (
          <GlassPanel padding="medium" className="border-[#B8A7FF]/30 dark:border-[#B8A7FF]/30 light:border-[#D6AA35]/30">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
                GENESIS INTERPRETATION
              </span>
              <span className="text-xs font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
                SYNTHESIZED FROM USER INPUT
              </span>
            </div>
            <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
              “{interpretation}”
            </p>
          </GlassPanel>
        )}

        {/* MAIN DNA ORBIT & DETAIL GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Orbital Graph */}
          <div className="lg:col-span-7 relative overflow-hidden flex items-center justify-center min-h-[380px] bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 rounded-2xl border border-white/10 dark:border-white/10 light:border-[#E6D9C4] p-6 overflow-hidden">
            <div className="absolute w-[320px] h-[320px] rounded-full border border-white/10 dark:border-white/10 light:border-[#304B32]/10 animate-spin-slow" />
            <div className="absolute w-[220px] h-[220px] rounded-full border border-[#B8A7FF]/20 dark:border-[#B8A7FF]/20 light:border-[#D6AA35]/30" />

            {/* Central Venture Node */}
            <div className="relative z-10 w-28 h-28 rounded-full bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border-2 border-[#B8A7FF] dark:border-[#B8A7FF] light:border-[#D6AA35] shadow-2xl shadow-[#B8A7FF]/30 flex flex-col items-center justify-center text-center p-2">
              <span title={name} className="text-xs font-mono font-medium leading-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] line-clamp-2 break-words max-w-[92px]">
                {name}
              </span>
              <span className="text-xs font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] uppercase">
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
                    absolute z-20 flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-mono font-medium transition-all duration-300
                    ${
                      isSelected
                        ? 'bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-lg scale-105'
                        : 'bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] border border-white/10 dark:border-white/10 light:border-[#E6D9C4]'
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
              <div className="flex items-center justify-between mb-3 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-3">
                <span className="text-sm font-mono uppercase tracking-wider text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
                  {selectedAttribute.replace(/([A-Z])/g, ' $1')}
                </span>
                <button
                  onClick={() => {
                    setEditingField(selectedAttribute);
                    const currentVal = dnaNodes.find(n => n.key === selectedAttribute)?.val || '';
                    setEditValue(currentVal);
                  }}
                  className="inline-flex items-center gap-1 text-sm font-mono text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]"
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
                    className="w-full p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-[#B8A7FF] text-sm font-mono text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none"
                  />
                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setEditingField(null)}
                      className="px-3 py-1 rounded text-sm font-mono text-[#A7A7AD]"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveEdit}
                      className="px-3 py-1 rounded text-sm font-mono bg-[#B8A7FF] text-[#050505]"
                    >
                      Save & Recalibrate
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] leading-relaxed">
                  {dnaNodes.find(n => n.key === selectedAttribute)?.val || 'Select a node from the Business DNA orbit.'}
                </p>
              )}
            </GlassPanel>

            {/* Complete Venture Context Meta Grid */}
            <div className="grid grid-cols-2 gap-3 text-sm font-mono">
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4] col-span-2">
                <span className="text-xs text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block uppercase">CORE IDEA</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block leading-snug mt-0.5">
                  {venture.startupDetails.idea || venture.solution.proposedSolution || 'Defined Venture Concept'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4] col-span-2">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block uppercase">BUSINESS SCOPE</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block leading-snug mt-0.5">
                  {venture.startupDetails.scope || 'Regional Launch & Scalable Expansion'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block uppercase">VENTURE DURATION</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate mt-0.5">
                  {venture.startupDetails.duration || venture.financialProfile?.durationHorizon || '18 Months'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block uppercase">EST. BUDGET / CAPITAL</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate mt-0.5">
                  {venture.startupDetails.initialBudget || venture.financialProfile?.capitalRequired || 'Calculated in Stage 5'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">CURRENT WORKAROUNDS</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate mt-0.5">
                  {venture.problem.currentWorkarounds || 'Manual Spreadsheets'}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0B0D]/60 dark:bg-[#0B0B0D]/60 light:bg-[#FFF9EE]/60 border border-white/5 dark:border-white/5 light:border-[#E6D9C4]">
                <span className="text-xs text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">PRIMARY BUYER PERSONA</span>
                <span className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium block truncate mt-0.5">
                  {venture.targetCustomers.buyerPersona || 'Decision Maker'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* VALIDATION SPRINT TOOLKIT */}
        {valSprint && (
          <div className="space-y-4 font-mono text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold">
                VALIDATION SPRINT TOOLKIT (VALIDATE DEMAND BEFORE HEAVY SPENDING)
              </span>
              <span className="text-xs text-[#A7A7AD]">20–50 User Discovery Interviews</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
              <GlassPanel padding="large" className="space-y-3">
                <h3 className="text-sm font-bold uppercase text-[#B8A7FF] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  CUSTOMER INTERVIEW SCRIPT
                </h3>
                <ol className="list-decimal pl-4 space-y-2 text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">
                  {(valSprint.interviewQuestions || []).map((q, i) => (
                    <li key={i} className="leading-relaxed">{q}</li>
                  ))}
                </ol>
              </GlassPanel>

              <GlassPanel padding="large" className="space-y-3">
                <h3 className="text-sm font-bold uppercase text-[#B8A7FF] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  SMOKE TEST COPY & VALIDATION SCORECARD
                </h3>
                <div className="p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 space-y-1">
                  <div className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {valSprint.landingPageHeadline}
                  </div>
                  <div className="text-sm text-[#A7A7AD]">{valSprint.landingPageSubheadline}</div>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded bg-[#B8A7FF]/20 text-[#B8A7FF] text-xs font-bold">
                    Test CTA: {valSprint.ctaOffer}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {(valSprint.validationScorecard || []).map((sc, i) => (
                    <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-white/5 text-sm">
                      <span className="text-[#D1D1D6] dark:text-[#D1D1D6] light:text-[#304B32]">{sc.metric}</span>
                      <span className="font-bold text-emerald-400">{sc.targetThreshold}</span>
                    </div>
                  ))}
                </div>
              </GlassPanel>
            </div>
          </div>
        )}

        {/* BOTTOM STAGE NAVIGATION */}
        <div className="flex flex-col-reverse sm:flex-row gap-3 justify-between items-stretch sm:items-center pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4]">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Blueprint & Validation Sprint Ready
          </span>

          <button
            onClick={() => setStage('market')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
          >
            CONTINUE TO MARKET & LAUNCH LOCATIONS
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
