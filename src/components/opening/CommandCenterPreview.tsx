import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { initialMockVentureState as sample } from '../../data/mockVentureData';
import { MODULE_GROUPS } from '../../data/ventureModules';
import { leadingAmount } from '../../services/amount';
import { GenesisMark } from '../common/GenesisMark';
import { ICONS } from '../common/VentureModuleNav';

/**
 * A still of the workspace, filled from the app's built-in sample venture, so the landing page shows
 * the real layout and the real figures rather than a mock-up. Decorative for screen readers: the
 * caption says what it is. The frame is less see-through than the app's own glass, so its small grey
 * labels stay legible over the landing page's city.
 */
export const CommandCenterPreview: React.FC<{ className?: string }> = ({ className = '' }) => {
  const details = sample.startupDetails;
  const insights = sample.derivedInsights;
  const fin = sample.financialProfile;
  const baseCase = fin?.scenarios?.[1] || fin?.scenarios?.[0];
  const verdict = insights?.verdict ? insights.verdict.charAt(0) + insights.verdict.slice(1).toLowerCase() : '';
  // The Overview page's four figures, worked out the same way.
  const figures = [
    { label: 'Market size', value: sample.marketAnalysis?.tam },
    { label: 'Capital required', value: leadingAmount(fin?.capitalRequired) },
    { label: 'Net profit a month, at scale', value: leadingAmount(fin?.profitProjection?.monthlyNetProfit) },
    { label: 'Break-even', value: baseCase?.breakEvenMonths ? `Month ${baseCase.breakEvenMonths}` : '' }
  ].filter(f => f.value);

  return (
    <figure className={className}>
      <div
        aria-hidden="true"
        className="overflow-hidden rounded-2xl border border-ink/10 bg-canvas [--canvas-glass:0.85] shadow-2xl shadow-ink/15 md:grid md:grid-cols-[14rem_minmax(0,1fr)]"
      >
        <div className="hidden md:block border-r border-ink/10 bg-sand/25 p-4">
          <div className="flex items-center gap-2 border-b border-ink/10 px-2 pb-4">
            <GenesisMark className="h-5 w-5 shrink-0" />
            <span className="truncate font-display text-lg text-ink">{details.name}</span>
          </div>
          <div className="mt-3 space-y-4">
            {MODULE_GROUPS.map(group => (
              <div key={group.title ?? 'home'}>
                {group.title && <p className="px-2 text-xs text-muted">{group.title}</p>}
                <ul className="mt-1 space-y-0.5">
                  {group.items.map(item => {
                    const Icon = ICONS[item.stage];
                    const current = item.stage === 'overview';
                    return (
                      <li
                        key={item.stage}
                        className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[0.8rem] ${
                          current ? 'bg-surface text-ink shadow-sm' : 'text-body'
                        }`}
                      >
                        <Icon className={`h-3.5 w-3.5 shrink-0 ${current ? 'text-accent' : 'text-faint'}`} />
                        <span className="truncate">{item.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8 lg:p-10">
          <p className="text-sm text-muted">{[details.stage, details.industry, details.location].filter(Boolean).join(', ')}</p>
          <p className="mt-2 font-display text-3xl text-ink sm:text-4xl">{details.name}</p>
          {verdict && (
            <div className="mt-7 border-y border-ink/10 py-5">
              <p className="text-sm text-muted">Verdict</p>
              <p className="mt-1 flex items-center gap-2 font-display text-2xl text-positive">
                <CheckCircle2 className="h-5 w-5" />
                {verdict}
              </p>
              {insights?.verdictRationale && (
                <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-body">{insights.verdictRationale}</p>
              )}
            </div>
          )}
          <dl className="mt-6 grid grid-cols-2 gap-6 xl:grid-cols-4">
            {figures.map(f => (
              <div key={f.label}>
                <dt className="text-sm text-muted">{f.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-ink">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption className="mt-4 text-sm text-body">
        A sample venture, {details.name}, as its overview appears in the workspace.
      </figcaption>
    </figure>
  );
};
