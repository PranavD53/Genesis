import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { GlassPanel } from '../ui/GlassPanel';
import { Printer, SlidersHorizontal, ArrowRight, CheckCircle2, Circle, FileDown, Link2 } from 'lucide-react';
import { ventureToMarkdown, downloadTextFile, ventureFileName } from '../../services/exportVenture';
import { isUuid } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import { track } from '../../services/metrics';
import { toast } from '../../services/toast';
import { ShareVentureDialog } from './ShareVentureDialog';
import { ventureDisplayName } from '../../services/ventureName';

export const FinalVentureArtifact: React.FC = () => {
  const { venture, refineContext, setStage, toggleWeeklyMilestone } = useVenture();
  const derived = venture.derivedInsights || {} as any;
  const [showRefinementModal, setShowRefinementModal] = useState(false);
  const [refineField, setRefineField] = useState('Target Customers');
  const [refineVal, setRefineVal] = useState('');
  const [showShare, setShowShare] = useState(false);
  const { user } = useAuth();
  const cloudId = user && isUuid((venture as any).id) ? ((venture as any).id as string) : null;

  const exportMarkdown = () => {
    downloadTextFile(ventureFileName(venture, 'md'), ventureToMarkdown(venture));
    track('export_markdown');
    toast.success('Markdown brief downloaded.');
  };

  const exportPdf = () => {
    track('export_pdf');
    // The browser's print dialog has "Save as PDF"; print styles hide the app chrome.
    window.print();
  };

  const isDefaultDemo = venture.isDemoMode;

  const roadmapSteps = [
    {
      num: '01',
      title: 'VALIDATE',
      action: isDefaultDemo
        ? 'WhatsApp daily prep alert pilot with 10 venues'
        : `Pilot core value proposition with initial ${venture.targetCustomers?.primarySegment || 'target customers'}`,
      timeline: 'Month 1-3'
    },
    {
      num: '02',
      title: 'PILOT',
      action: isDefaultDemo
        ? 'Prove ₹25,000 monthly food savings per venue'
        : `Demonstrate quantifiable ROI: ${venture.solution.valueProposition || 'measured efficiency gains'}`,
      timeline: 'Month 4-6'
    },
    {
      num: '03',
      title: 'INTEGRATE',
      action: isDefaultDemo
        ? 'Petpooja & UrbanPiper POS webhook connectors'
        : `Automate core workflow connectors: ${venture.problem.currentWorkarounds ? `replace ${venture.problem.currentWorkarounds}` : 'seamless integration'}`,
      timeline: 'Month 7-9'
    },
    {
      num: '04',
      title: 'EXPAND',
      action: isDefaultDemo
        ? 'Scale to 100 paying venues across Tier-1 hubs'
        : `Scale to ${venture.financialProfile.baseVenueTarget || 100} paying customers across primary market`,
      timeline: 'Month 10-14'
    }
  ];

  const handleRefineSubmit = async () => {
    if (refineVal) {
      await refineContext(refineField, refineVal);
      setShowRefinementModal(false);
      setRefineVal('');
    }
  };

  return (
    <div className="w-full min-h-screen flex flex-col justify-between pt-8 pb-20 px-4 sm:px-6 print:pt-4 print:pb-4 print:min-h-0 print:px-0 bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
      <div className="w-full max-w-6xl mx-auto space-y-12 print:space-y-6 text-left">
        
        {/* PRINT ONLY: Executive Document Header */}
        <div className="hidden print:block border-b-2 border-gray-900 pb-4 mb-4">
          <div className="flex justify-between items-end">
            <div>
              <div className="text-sm uppercase tracking-widest text-indigo-700 font-bold">
                GENESIS VENTURE INTELLIGENCE BRIEF
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mt-1">
                {ventureDisplayName(venture.startupDetails, 'Executive Venture Strategy')}
              </h1>
              <div className="text-sm text-gray-600 mt-0.5">
                Sector: {venture.startupDetails.industry || 'B2B SaaS / Technology'} • Stage: {venture.startupDetails.stage || 'Concept'}
              </div>
            </div>
            <div className="text-right text-sm text-gray-500">
              <span>Date: {new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span>
              <div className="text-xs text-gray-400">Confidential Founder Brief</div>
            </div>
          </div>
        </div>

        {/* Stage Header & Actions */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/10 dark:border-white/10 light:border-[#E6D9C4] pb-6 print:pb-3">
          <div className="space-y-1">
            <span className="text-xs font-mono uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] print:text-indigo-700">
              STAGE 07 / EXECUTION ROADMAP ARTIFACT
            </span>
            <h1 className="text-3xl font-medium tracking-tight text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] print:text-gray-900 print:text-2xl">
              WHAT TO DO NEXT.
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 print:hidden">
            <button
              onClick={() => setShowRefinementModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-mono font-medium bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] hover:text-[#F5F5F5]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]" />
              Refine Context
            </button>

            <button
              type="button"
              onClick={exportMarkdown}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-mono font-medium bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] light:text-[#58724A] hover:text-[#F5F5F5]"
            >
              <FileDown className="w-3.5 h-3.5 text-[#B8A7FF] light:text-[#D6AA35]" aria-hidden="true" />
              Markdown
            </button>

            <button
              type="button"
              onClick={() => setShowShare(true)}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-mono font-medium bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 light:border-[#E6D9C4] text-[#A7A7AD] light:text-[#58724A] hover:text-[#F5F5F5]"
            >
              <Link2 className="w-3.5 h-3.5 text-[#B8A7FF] light:text-[#D6AA35]" aria-hidden="true" />
              Share link
            </button>

            <button
              type="button"
              onClick={exportPdf}
              className="min-h-[40px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-sm font-mono font-medium uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              Print / Save PDF
            </button>
          </div>
        </div>

        {/* EXECUTIVE VENTURE DOSSIER SNAPSHOT (Included in Print & Screen) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-sm break-inside-avoid">
          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5">
            <span className="text-xs uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block font-bold">
              CORE IDEA & SCOPE
            </span>
            <p className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium leading-snug">
              {venture.startupDetails.idea || venture.solution.proposedSolution}
            </p>
            <p className="text-sm text-[#A7A7AD]">
              Scope: {venture.startupDetails.scope || 'Regional Pilot to Scale'} • Horizon: {venture.startupDetails.duration || venture.financialProfile?.durationHorizon || '18 Months'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5">
            <span className="text-xs uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block font-bold">
              BUDGET, FINANCE & PROFIT
            </span>
            <p className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium leading-snug">
              Budget: {venture.financialProfile?.capitalRequired || venture.startupDetails.initialBudget || 'Calculated'} • Net Profit: {venture.financialProfile?.profitProjection?.monthlyNetProfit || 'Positive at Scale'}
            </p>
            <p className="text-sm text-[#A7A7AD]">
              Primary Finance: {venture.financialProfile?.fundingOptions?.[0]?.providers || 'Loans / Grants / Seed Equity'}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5">
            <span className="text-xs uppercase text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] block font-bold">
              TOP LAUNCH LOCATION & ACQUISITION
            </span>
            <p className="text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] font-medium leading-snug">
              {venture.marketAnalysis?.recommendedLocations?.[0]?.place || venture.startupDetails.location || 'Target Hub'}
            </p>
            <p className="text-sm text-[#A7A7AD]">
              Ad Hook: {venture.businessModel?.marketingStrategy?.primaryHook || venture.solution.valueProposition}
            </p>
          </div>
        </div>

        {/* CONTINUOUS ROADMAP (01 VALIDATE -> 02 PILOT -> 03 INTEGRATE -> 04 EXPAND) */}
        <div className="space-y-4">
          <span className="text-xs font-mono uppercase tracking-widest text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270] block">
            4-PHASE STRATEGIC EXECUTION PATHWAY
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 font-mono">
            {roadmapSteps.map((step, idx) => (
              <div key={idx} className="p-5 rounded-2xl bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE]/80 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] mb-1">
                    <span>PHASE {step.num}</span>
                    <span>{step.timeline}</span>
                  </div>
                  <span className="text-sm font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] uppercase block">{step.title}</span>
                  <p className="text-sm text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#58724A] leading-relaxed mt-2">{step.action}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 90-DAY WEEKLY ACTION PLAN & 8-STAGE PRACTICAL SEQUENCE */}
        {venture.weeklyRoadmap && venture.weeklyRoadmap.length > 0 && (
          <div className="space-y-4 font-mono">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] font-bold block">
              90-DAY OPERATING LAUNCH ROADMAP (WEEK-BY-WEEK EXECUTION)
            </span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {venture.weeklyRoadmap.map(item => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleWeeklyMilestone(item.id)}
                  className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all break-inside-avoid ${
                    item.completed
                      ? 'bg-emerald-500/10 border-emerald-500/30 opacity-80'
                      : 'bg-[#0B0B0D]/80 dark:bg-[#0B0B0D]/80 light:bg-[#FFF9EE] border-white/10 dark:border-white/10 light:border-[#E6D9C4]'
                  }`}
                >
                  {item.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5 print:hidden" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#A7A7AD] shrink-0 mt-0.5 print:hidden" />
                  )}
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#8C6D15]">
                        {item.week} • {item.phase}
                      </span>
                      <span className="text-[#A7A7AD]">Target: {item.outcome}</span>
                    </div>
                    <p className={`leading-relaxed ${item.completed ? 'line-through text-[#A7A7AD]' : 'text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]'}`}>
                      {item.action}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {venture.longTermSequence && venture.longTermSequence.length > 0 && (
          <div className="space-y-4 font-mono">
            <span className="text-xs uppercase tracking-widest text-[#A7A7AD] block">
              8-STAGE PRACTICAL LONG-TERM SEQUENCE (VALIDATE → SCALE CAREFULLY)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              {venture.longTermSequence.map(seq => (
                <div
                  key={seq.stepNumber}
                  className="p-4 rounded-2xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] space-y-1.5 break-inside-avoid"
                >
                  <div className="flex items-center justify-between text-xs text-[#B8A7FF]">
                    <span>0{seq.stepNumber}. {seq.phase.toUpperCase()}</span>
                    <span>{seq.timeline}</span>
                  </div>
                  <div className="font-bold text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                    {seq.objective}
                  </div>
                  <div className="text-xs text-[#A7A7AD]">Output: {seq.keyDeliverable}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* IMMEDIATE FOUNDER ACTION ITEMS (Clean Vertical List) */}
        <div className="space-y-4 font-mono">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-widest text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35]">
              IMMEDIATE FOUNDER ACTION ITEMS
            </span>
            <span className="text-xs text-[#A7A7AD]">PRIORITY FOCUS</span>
          </div>

          <div className="space-y-3">
            {derived.nextActions.map((act, idx) => (
              <div key={idx} className="flex items-center gap-3 p-4 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-sm font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">
                <ArrowRight className="w-4 h-4 text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] shrink-0" />
                <span>{act}</span>
              </div>
            ))}
          </div>
        </div>

        {/* BOTTOM NAVIGATION / START AGAIN */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 pt-8 border-t border-white/10 dark:border-white/10 light:border-[#E6D9C4] print:hidden">
          <span className="text-sm font-mono text-[#A7A7AD] dark:text-[#A7A7AD] light:text-[#7D9270]">
            Complete Venture Intelligence Workflow Finished
          </span>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setStage('strategy')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] border border-white/10 dark:border-white/10 light:border-[#E6D9C4] text-[#B8A7FF] dark:text-[#B8A7FF] light:text-[#D6AA35] hover:scale-105 transition-all shadow-md"
            >
              CONTINUOUS SIGNALS
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={() => setStage('opening')}
              className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-full text-sm font-mono font-medium tracking-wider uppercase bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32] shadow-xl transition-all hover:scale-105"
            >
              RETURN TO LANDING PAGE
            </button>
          </div>
        </div>

        {/* Refinement Modal */}
        {showRefinementModal && (
          <div className="fixed inset-0 z-50 bg-[#050505]/90 dark:bg-[#050505]/90 light:bg-[#F7F1E5]/90 backdrop-blur-md flex items-center justify-center p-4 print:hidden">
            <div className="w-full max-w-md bg-[#0B0B0D] dark:bg-[#0B0B0D] light:bg-[#FFF9EE] rounded-2xl p-6 border border-white/10 dark:border-white/10 light:border-[#E6D9C4] shadow-2xl space-y-4">
              <h3 className="text-base font-medium text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]">Refine Venture Context</h3>
              <p className="text-sm text-[#A7A7AD]">
                Modify any attribute. Genesis will recalibrate downstream derived insights automatically.
              </p>

              <div>
                <label className="block text-sm font-mono text-[#A7A7AD] mb-1">Dimension to Refine</label>
                <select
                  value={refineField}
                  onChange={e => setRefineField(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 text-sm font-mono text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32]"
                >
                  <option value="Target Customers">Target Customer Segment</option>
                  <option value="Problem Statement">Problem Statement</option>
                  <option value="Value Proposition">Value Proposition</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-mono text-[#A7A7AD] mb-1">New Context Update</label>
                <textarea
                  rows={3}
                  value={refineVal}
                  onChange={e => setRefineVal(e.target.value)}
                  placeholder="Enter updated detail..."
                  className="w-full p-3 rounded-xl bg-[#050505] dark:bg-[#050505] light:bg-[#F7F1E5] border border-white/10 text-sm font-mono text-[#F5F5F5] dark:text-[#F5F5F5] light:text-[#304B32] focus:outline-none"
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  onClick={() => setShowRefinementModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-mono text-[#A7A7AD]"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRefineSubmit}
                  className="px-4 py-2 rounded-xl text-sm font-mono font-medium bg-[#B8A7FF] dark:bg-[#B8A7FF] light:bg-[#D6AA35] text-[#050505] dark:text-[#050505] light:text-[#304B32]"
                >
                  Trigger Recalibration
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
      {showShare && (
        <ShareVentureDialog
          ventureId={cloudId}
          ventureName={ventureDisplayName(venture.startupDetails)}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
};
