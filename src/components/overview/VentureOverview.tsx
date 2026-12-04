import React from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useVenture } from '../../context/VentureContext';
import { ventureDisplayName } from '../../services/ventureName';
import { barLengths, leadingAmount } from '../../services/amount';
import type { DerivedVentureInsights, RiskDimensionItem } from '../../types/venture';

const VERDICTS: Record<DerivedVentureInsights['verdict'], { label: string; Icon: typeof CheckCircle2; tone: string }> = {
  PROMISING: { label: 'Promising', Icon: CheckCircle2, tone: 'text-positive' },
  'REQUIRES REFINEMENT': { label: 'Requires refinement', Icon: AlertTriangle, tone: 'text-caution' },
  'HIGH RISK': { label: 'High risk', Icon: AlertOctagon, tone: 'text-negative' }
};

// Most severe first; one red stepped light to dark (an ordinal ramp, checked for contrast).
const SEVERITIES: Array<{ key: RiskDimensionItem['severity']; swatch: string }> = [
  { key: 'Critical', swatch: 'bg-severity-critical' },
  { key: 'High', swatch: 'bg-severity-high' },
  { key: 'Medium', swatch: 'bg-severity-medium' }
];

const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
};

/** The venture's front page, written like an investor memo: verdict, figures, next step, evidence. */
export const VentureOverview: React.FC = () => {
  const { venture, setStage } = useVenture();
  const details = venture.startupDetails;
  const insights: Partial<DerivedVentureInsights> = venture.derivedInsights || {};
  const market = venture.marketAnalysis;
  const fin = venture.financialProfile;
  const profit = fin?.profitProjection;
  const baseCase = fin?.scenarios?.[1] || fin?.scenarios?.[0];
  const risks = venture.riskOpportunity?.fullRiskMatrix || [];
  const trajectory = market?.trajectory || [];
  const verdict = VERDICTS[insights.verdict as DerivedVentureInsights['verdict']] || VERDICTS.PROMISING;

  const standfirst =
    [insights.problemInsight, insights.monetizationFlow].filter(Boolean).join(' ') || details.description || details.idea;

  const memoFields: Array<[string, string | undefined]> = [
    ['Stage', details.stage],
    ['Sector', details.industry || venture.businessDNA?.coreAttributes?.industrySector],
    ['Location', details.location],
    ['Horizon', details.duration || fin?.durationHorizon],
    ['Updated', formatDate(venture.businessDNA?.lastUpdated)]
  ];

  const figures = [
    {
      label: 'Market size',
      value: market?.tam,
      note: market?.sam ? `${market.sam} reachable${market.som ? `, ${market.som} to win first` : ''}` : ''
    },
    { label: 'Capital required', value: leadingAmount(fin?.capitalRequired), note: fin?.baseRunway },
    {
      label: 'Net profit a month, at scale',
      value: leadingAmount(profit?.monthlyNetProfit),
      note: profit?.grossMarginPercent ? `${profit.grossMarginPercent} gross margin` : ''
    },
    {
      label: 'Break-even',
      value: baseCase?.breakEvenMonths ? `Month ${baseCase.breakEvenMonths}` : '',
      note: baseCase?.name ? `${baseCase.name} scenario` : ''
    }
  ].filter(f => f.value);

  const trajectoryLengths = barLengths(
    trajectory.map(t => t.marketValue),
    trajectory.map(t => t.heightPercent)
  );
  const [revenueLength, costLength] = barLengths(
    [profit?.monthlyRevenue, profit?.monthlyOpEx],
    [profit?.revenueFillPercent ?? 0, profit?.opexFillPercent ?? 0]
  );
  const counts = Object.fromEntries(SEVERITIES.map(s => [s.key, risks.filter(r => r.severity === s.key).length])) as Record<
    RiskDimensionItem['severity'],
    number
  >;
  const critical = risks.filter(r => r.severity === 'Critical');
  const nextActions = (insights.nextActions || []).filter(Boolean);

  const card = 'rounded-xl bg-surface border border-ink/10 p-6 sm:p-7';
  const sectionTitle = 'font-display text-xl font-medium text-ink';

  return (
    <div className="w-full pt-10 pb-24 px-4 sm:px-6 lg:px-10">
      <article className="max-w-5xl mx-auto space-y-12">
        {/* Masthead */}
        <header className="grid lg:grid-cols-[minmax(0,1fr)_16rem] gap-8 lg:gap-12 items-end">
          <div>
            <h1 className="font-display text-4xl sm:text-5xl font-medium tracking-tight text-ink leading-[1.1]">
              {ventureDisplayName(details, 'Untitled venture')}
            </h1>
            {standfirst && (
              <p className="mt-5 font-display text-lg sm:text-xl text-body leading-relaxed max-w-[62ch]">{standfirst}</p>
            )}
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 text-sm border-t border-ink/10 pt-4 lg:border-t-0 lg:pt-0 lg:border-l lg:pl-6">
            {memoFields
              .filter(([, v]) => v)
              .map(([label, value]) => (
                <React.Fragment key={label}>
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-ink">{value}</dd>
                </React.Fragment>
              ))}
          </dl>
        </header>

        {/* Bottom line */}
        <section aria-label="Bottom line" className="grid md:grid-cols-3 gap-6 md:gap-0 border-y border-ink/10 py-7 md:divide-x md:divide-ink/10">
          <div className="md:pr-7">
            <h2 className="text-sm text-muted">Verdict</h2>
            <p className={`mt-1.5 flex items-center gap-2 font-display text-2xl font-medium ${verdict.tone}`}>
              <verdict.Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
              {verdict.label}
            </p>
            {insights.verdictRationale && <p className="mt-2 text-sm text-body leading-relaxed">{insights.verdictRationale}</p>}
          </div>
          {insights.keyStrength && (
            <div className="md:px-7">
              <h2 className="text-sm text-muted">Key strength</h2>
              <p className="mt-1.5 text-body leading-relaxed">{insights.keyStrength}</p>
            </div>
          )}
          {insights.keyConstraint && (
            <div className="md:pl-7">
              <h2 className="text-sm text-muted">Key constraint</h2>
              <p className="mt-1.5 text-body leading-relaxed">{insights.keyConstraint}</p>
            </div>
          )}
        </section>

        {/* Key figures */}
        {figures.length > 0 && (
          <section aria-label="Key figures" className={`${card} grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-ink/10`}>
            {figures.map((f, i) => (
              <div key={f.label} className={i === 0 ? 'lg:pr-6' : i === figures.length - 1 ? 'lg:pl-6' : 'lg:px-6'}>
                <p className="text-sm text-muted">{f.label}</p>
                <p className="mt-1.5 text-3xl font-semibold tracking-tight text-ink">{f.value}</p>
                {f.note && <p className="mt-1 text-sm text-muted">{f.note}</p>}
              </div>
            ))}
          </section>
        )}

        {/* Next step */}
        {insights.nextHighestImpactAction && (
          <section>
            <h2 className="font-display text-2xl font-medium text-ink">Next step</h2>
            <p className="mt-4 border-l-2 border-brand pl-5 font-display text-xl sm:text-2xl leading-snug text-ink max-w-[58ch]">
              {insights.nextHighestImpactAction}
            </p>
            {nextActions.length > 0 && (
              <>
                <h3 className="mt-7 text-sm text-muted">After that</h3>
                <ol className="mt-2 space-y-1.5 list-decimal pl-5 text-body marker:text-faint max-w-[68ch]">
                  {nextActions.map(action => (
                    <li key={action} className="pl-1">
                      {action}
                    </li>
                  ))}
                </ol>
              </>
            )}
            <div className="mt-7 flex flex-wrap gap-3 print:hidden">
              <button
                type="button"
                onClick={() => setStage('operate')}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold bg-brand text-on-brand hover:bg-brand-hover transition-colors"
              >
                Open the operating OS
              </button>
              <button
                type="button"
                onClick={() => setStage('roadmap')}
                className="px-4 py-2.5 rounded-lg text-sm font-semibold text-ink border border-ink/15 hover:bg-ink/5 transition-colors"
              >
                Read the 90-day brief
              </button>
            </div>
          </section>
        )}

        {/* Evidence */}
        {(trajectory.length > 0 || profit?.monthlyRevenue) && (
          <div className="grid lg:grid-cols-2 gap-6">
            {trajectory.length > 0 && (
              <figure className={card}>
                <figcaption>
                  <h2 className={sectionTitle}>Market trajectory</h2>
                  <p className="mt-1 text-sm text-muted">
                    Reachable market value{market?.cagr ? `, growing ${market.cagr} a year` : ''}
                  </p>
                </figcaption>
                <div aria-hidden="true" className="mt-10 flex">
                  {trajectory.map((point, i) => (
                    <div key={point.year + i} className="flex-1 min-w-0 flex flex-col items-center">
                      <div className="w-full h-40 flex items-end justify-center border-b border-ink/15">
                        <div className="relative w-6 rounded-t bg-brand" style={{ height: `${Math.max(trajectoryLengths[i], 1.5)}%` }}>
                          <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 text-sm font-medium text-ink whitespace-nowrap">
                            {point.marketValue}
                          </span>
                        </div>
                      </div>
                      <span className="mt-2 max-w-full truncate text-xs text-muted">{point.year}</span>
                    </div>
                  ))}
                </div>
                <table className="sr-only">
                  <caption>Market trajectory</caption>
                  <thead>
                    <tr>
                      <th scope="col">Period</th>
                      <th scope="col">Market value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trajectory.map((point, i) => (
                      <tr key={point.year + i}>
                        <td>{point.year}</td>
                        <td>{point.marketValue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </figure>
            )}

            {profit?.monthlyRevenue && (
              <figure className={card}>
                <figcaption>
                  <h2 className={sectionTitle}>Monthly revenue against cost</h2>
                  <p className="mt-1 text-sm text-muted">At scale, once the venture reaches its target</p>
                </figcaption>
                <ul className="mt-8 space-y-6">
                  {[
                    { label: 'Revenue', value: profit.monthlyRevenue, length: revenueLength, fill: 'bg-brand', track: 'bg-brand/10' },
                    { label: 'Operating cost', value: profit.monthlyOpEx, length: costLength, fill: 'bg-ink/40', track: 'bg-ink/5' }
                  ]
                    .filter(row => row.value)
                    .map(row => (
                      <li key={row.label}>
                        <div className="flex items-baseline justify-between gap-4 text-sm">
                          <span className="text-body">{row.label}</span>
                          <span className="font-semibold text-ink">{leadingAmount(row.value)}</span>
                        </div>
                        <div className={`mt-2 h-2.5 rounded-full ${row.track}`} aria-hidden="true">
                          <div className={`h-full rounded-full ${row.fill}`} style={{ width: `${row.length}%` }} />
                        </div>
                      </li>
                    ))}
                </ul>
                {profit.burnRate && (
                  <p className="mt-8 pt-4 border-t border-ink/10 text-sm text-muted">
                    Burn before break-even: <span className="font-semibold text-ink">{leadingAmount(profit.burnRate)}</span> a month
                  </p>
                )}
              </figure>
            )}
          </div>
        )}

        {/* Risk survey */}
        {risks.length > 0 && (
          <section className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 className={sectionTitle}>Risk survey</h2>
              <button
                type="button"
                onClick={() => setStage('decisions')}
                className="text-sm font-semibold text-brand hover:underline underline-offset-4 print:hidden"
              >
                Open the risk survey
              </button>
            </div>
            <p className="mt-1 text-sm text-muted">{risks.length} areas surveyed, by severity</p>
            <div
              className="mt-5 flex gap-0.5 h-2 rounded-full overflow-hidden"
              role="img"
              aria-label={SEVERITIES.map(s => `${counts[s.key]} ${s.key.toLowerCase()}`).join(', ')}
            >
              {SEVERITIES.filter(s => counts[s.key] > 0).map(s => (
                <div key={s.key} className={s.swatch} style={{ flex: `${counts[s.key]} 1 0%` }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm" aria-hidden="true">
              {SEVERITIES.map(s => (
                <li key={s.key} className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-sm ${s.swatch}`} />
                  <span className="text-body">{s.key}</span>
                  <span className="font-semibold text-ink">{counts[s.key]}</span>
                </li>
              ))}
            </ul>
            {critical.length > 0 && (
              <div className="mt-7 pt-5 border-t border-ink/10">
                <h3 className="text-sm font-semibold text-ink">Critical areas, and what to do</h3>
                <ul className="mt-3 space-y-3 max-w-[72ch]">
                  {critical.slice(0, 3).map(r => (
                    <li key={r.area} className="text-sm leading-relaxed">
                      <span className="font-semibold text-ink">{r.area}.</span> <span className="text-body">{r.whatToDo}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}
      </article>
    </div>
  );
};
