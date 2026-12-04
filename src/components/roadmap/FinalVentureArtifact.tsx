import React, { useState } from 'react';
import { useVenture } from '../../context/VentureContext';
import { Printer, SlidersHorizontal, ArrowRight, FileDown, Link2 } from 'lucide-react';
import { ventureToMarkdown, downloadTextFile, ventureFileName } from '../../services/exportVenture';
import { isUuid } from '../../services/dataService';
import { useAuth } from '../../context/AuthContext';
import { useDialog } from '../../hooks/useDialog';
import { track } from '../../services/metrics';
import { toast } from '../../services/toast';
import { ShareVentureDialog } from './ShareVentureDialog';
import { ventureDisplayName } from '../../services/ventureName';

const sectionTitle = 'font-display text-2xl font-medium text-ink';
const secondaryButton =
  'min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold text-ink border border-ink/15 hover:bg-ink/5 transition-colors';

/** The 90-day brief: set like an investor memo on screen and on paper. */
export const FinalVentureArtifact: React.FC = () => {
  const { venture, refineContext, setStage, toggleWeeklyMilestone } = useVenture();
  const derived = venture.derivedInsights || ({} as any);
  const [showRefinementModal, setShowRefinementModal] = useState(false);
  const [refineField, setRefineField] = useState('Target Customers');
  const [refineVal, setRefineVal] = useState('');
  const [showShare, setShowShare] = useState(false);
  const { user } = useAuth();
  const cloudId = user && isUuid((venture as any).id) ? ((venture as any).id as string) : null;
  const refineRef = useDialog<HTMLDivElement>(showRefinementModal, () => setShowRefinementModal(false));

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
  const details = venture.startupDetails;
  const finance = venture.financialProfile;

  const roadmapSteps = [
    {
      title: 'Validate',
      action: isDefaultDemo
        ? 'WhatsApp daily prep alert pilot with 10 venues'
        : `Pilot core value proposition with initial ${venture.targetCustomers?.primarySegment || 'target customers'}`,
      timeline: 'Month 1-3'
    },
    {
      title: 'Pilot',
      action: isDefaultDemo
        ? 'Prove ₹25,000 monthly food savings per venue'
        : `Demonstrate quantifiable ROI: ${venture.solution.valueProposition || 'measured efficiency gains'}`,
      timeline: 'Month 4-6'
    },
    {
      title: 'Integrate',
      action: isDefaultDemo
        ? 'Petpooja & UrbanPiper POS webhook connectors'
        : `Automate core workflow connectors: ${venture.problem.currentWorkarounds ? `replace ${venture.problem.currentWorkarounds}` : 'seamless integration'}`,
      timeline: 'Month 7-9'
    },
    {
      title: 'Expand',
      action: isDefaultDemo
        ? 'Scale to 100 paying venues across Tier-1 hubs'
        : `Scale to ${finance.baseVenueTarget || 100} paying customers across primary market`,
      timeline: 'Month 10-14'
    }
  ];

  // Only what the venture actually says: no invented placeholders in a document people forward.
  const masthead: Array<[string, string | undefined]> = [
    ['Sector', details.industry],
    ['Stage', details.stage],
    ['Location', details.location],
    ['Horizon', details.duration || finance?.durationHorizon],
    ['Dated', new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })]
  ];

  const glance: Array<[string, string | undefined]> = [
    ['The idea', details.idea || venture.solution.proposedSolution],
    ['Scope', details.scope],
    ['Capital required', finance?.capitalRequired || details.initialBudget],
    ['Monthly net profit at scale', finance?.profitProjection?.monthlyNetProfit],
    ['Funding route', finance?.fundingOptions?.[0]?.providers],
    ['Where to launch', venture.marketAnalysis?.recommendedLocations?.[0]?.place || details.location],
    ['Marketing hook', venture.businessModel?.marketingStrategy?.primaryHook || venture.solution.valueProposition]
  ];

  const weeks = venture.weeklyRoadmap ?? [];
  const weeksDone = weeks.filter(w => w.completed).length;
  const nextActions: string[] = derived.nextActions ?? [];

  const handleRefineSubmit = async () => {
    if (refineVal) {
      await refineContext(refineField, refineVal);
      setShowRefinementModal(false);
      setRefineVal('');
    }
  };

  return (
    <div className="w-full pt-10 pb-24 px-4 sm:px-6 lg:px-10 print:p-0 text-ink">
      <article className="max-w-5xl mx-auto space-y-14 print:space-y-8">
        {/* Masthead: a div, because print CSS hides every <header> (app chrome). */}
        <div className="space-y-6">
          <div className="flex flex-col-reverse sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-brand">90-day brief</p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-medium tracking-tight leading-[1.1] print:text-3xl">
                {ventureDisplayName(details, 'Venture brief')}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <button type="button" onClick={() => setShowRefinementModal(true)} className={secondaryButton}>
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                Refine context
              </button>
              <button type="button" onClick={exportMarkdown} className={secondaryButton}>
                <FileDown className="w-4 h-4" aria-hidden="true" />
                Markdown
              </button>
              <button type="button" onClick={() => setShowShare(true)} className={secondaryButton}>
                <Link2 className="w-4 h-4" aria-hidden="true" />
                Share link
              </button>
              <button
                type="button"
                onClick={exportPdf}
                className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors"
              >
                <Printer className="w-4 h-4" aria-hidden="true" />
                Print / save PDF
              </button>
            </div>
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-3 border-y border-ink/10 py-4 text-sm">
            {masthead
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-ink font-medium">{value}</dd>
                </div>
              ))}
          </dl>
        </div>

        {/* At a glance */}
        <section aria-labelledby="brief-glance" className="break-inside-avoid">
          <h2 id="brief-glance" className={sectionTitle}>At a glance</h2>
          <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
            {glance
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="grid sm:grid-cols-[14rem_minmax(0,1fr)] gap-1 sm:gap-6 py-3">
                  <dt className="text-sm text-muted">{label}</dt>
                  <dd className="text-body leading-relaxed max-w-[68ch]">{value}</dd>
                </div>
              ))}
          </dl>
        </section>

        {/* The path: a true sequence, so it is numbered. */}
        <section aria-labelledby="brief-path" className="break-inside-avoid">
          <h2 id="brief-path" className={sectionTitle}>The path to scale</h2>
          <ol className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
            {roadmapSteps.map((step, idx) => (
              <li key={step.title} className="border-t-2 border-brand pt-4">
                <p className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-display text-xl font-medium text-ink">
                    {idx + 1}. {step.title}
                  </span>
                  <span className="text-muted whitespace-nowrap">{step.timeline}</span>
                </p>
                <p className="mt-2 text-sm text-body leading-relaxed">{step.action}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Week by week */}
        {weeks.length > 0 && (
          <section aria-labelledby="brief-weeks">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="brief-weeks" className={sectionTitle}>Week by week</h2>
              <div className="w-full sm:w-64">
                <p className="flex justify-between text-sm">
                  <span className="text-muted">Done</span>
                  <span className="font-medium text-ink">
                    {weeksDone} of {weeks.length}
                  </span>
                </p>
                <div
                  role="meter"
                  aria-label="Weekly milestones done"
                  aria-valuemin={0}
                  aria-valuemax={weeks.length}
                  aria-valuenow={weeksDone}
                  className="mt-1.5 h-1.5 rounded-full bg-ink/10 overflow-hidden"
                >
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(weeksDone / weeks.length) * 100}%` }} />
                </div>
              </div>
            </div>
            <ul className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
              {weeks.map(item => (
                <li key={item.id} className="break-inside-avoid">
                  <label className="grid grid-cols-[auto_minmax(0,1fr)] sm:grid-cols-[auto_9rem_minmax(0,1fr)_14rem] gap-x-4 gap-y-1 py-3.5 cursor-pointer print:cursor-auto">
                    <input
                      type="checkbox"
                      checked={!!item.completed}
                      onChange={() => toggleWeeklyMilestone(item.id)}
                      className="mt-1 w-4 h-4 accent-[rgb(var(--brand))] print:invisible"
                    />
                    <span className="text-sm text-muted sm:pt-0.5">
                      <span className="font-medium text-ink">{item.week}</span>
                      <span className="block">{item.phase}</span>
                    </span>
                    <span
                      className={`col-start-2 sm:col-start-auto leading-relaxed ${item.completed ? 'line-through text-muted' : 'text-body'}`}
                    >
                      {item.action}
                    </span>
                    <span className="col-start-2 sm:col-start-auto text-sm text-muted sm:pt-0.5">{item.outcome}</span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Long-term sequence */}
        {venture.longTermSequence && venture.longTermSequence.length > 0 && (
          <section aria-labelledby="brief-sequence" className="break-inside-avoid">
            <h2 id="brief-sequence" className={sectionTitle}>Beyond 90 days</h2>
            <ol className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
              {venture.longTermSequence.map(seq => (
                <li key={seq.stepNumber} className="grid sm:grid-cols-[9rem_minmax(0,1fr)_minmax(0,16rem)] gap-x-6 gap-y-1 py-3.5">
                  <span className="text-sm text-muted">
                    <span className="font-medium text-ink">
                      {seq.stepNumber}. {seq.phase}
                    </span>
                    <span className="block">{seq.timeline}</span>
                  </span>
                  <span className="text-body leading-relaxed">{seq.objective}</span>
                  <span className="text-sm text-muted">Output: {seq.keyDeliverable}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Do this week */}
        {nextActions.length > 0 && (
          <section aria-labelledby="brief-actions" className="break-inside-avoid">
            <h2 id="brief-actions" className={sectionTitle}>Do this week</h2>
            <ol className="mt-5 space-y-3 list-decimal pl-6 marker:text-faint font-display text-lg text-ink max-w-[68ch]">
              {nextActions.map(act => (
                <li key={act} className="pl-1 leading-snug">
                  {act}
                </li>
              ))}
            </ol>
          </section>
        )}

        <footer className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pt-8 border-t border-ink/10 print:hidden">
          <p className="text-sm text-muted">Signals keep this brief current as the market moves.</p>
          <button
            type="button"
            onClick={() => setStage('strategy')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors"
          >
            Open live alerts
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
        <p className="hidden print:block text-xs text-muted">Prepared with Genesis. Confidential founder brief.</p>
      </article>

      {showRefinementModal && (
        <div className="fixed inset-0 z-50 bg-canvas/90 backdrop-blur-sm flex items-center justify-center p-4 print:hidden">
          <div
            ref={refineRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="refine-title"
            tabIndex={-1}
            className="w-full max-w-md bg-surface rounded-2xl p-6 border border-ink/10 shadow-lg shadow-ink/10 space-y-4"
          >
            <h2 id="refine-title" className="font-display text-xl font-medium text-ink">
              Refine venture context
            </h2>
            <p className="text-sm text-muted">Change one detail. Genesis recalculates everything that depends on it.</p>

            <div>
              <label htmlFor="refine-field" className="block text-sm text-muted mb-1">
                Detail to change
              </label>
              <select
                id="refine-field"
                value={refineField}
                onChange={e => setRefineField(e.target.value)}
                className="w-full p-3 rounded-lg bg-canvas border border-ink/15 text-sm text-ink"
              >
                <option value="Target Customers">Target customer segment</option>
                <option value="Problem Statement">Problem statement</option>
                <option value="Value Proposition">Value proposition</option>
              </select>
            </div>

            <div>
              <label htmlFor="refine-value" className="block text-sm text-muted mb-1">
                New value
              </label>
              <textarea
                id="refine-value"
                rows={3}
                value={refineVal}
                onChange={e => setRefineVal(e.target.value)}
                placeholder="Enter the updated detail"
                className="w-full p-3 rounded-lg bg-canvas border border-ink/15 text-sm text-ink"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowRefinementModal(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold text-muted hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRefineSubmit}
                disabled={!refineVal}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover disabled:opacity-50"
              >
                Update and recalculate
              </button>
            </div>
          </div>
        </div>
      )}
      {showShare && (
        <ShareVentureDialog
          ventureId={cloudId}
          ventureName={ventureDisplayName(details)}
          onClose={() => setShowShare(false)}
        />
      )}
    </div>
  );
};
