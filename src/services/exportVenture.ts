/**
 * Turns a venture into a portable Markdown brief (for Notion, Google Docs, GitHub, email…).
 * PDF export uses the browser's print dialog on the 90-Day Brief screen.
 */
import { VentureState } from '../types/venture';

const clean = (v: unknown): string => String(v ?? '').replace(/\r?\n+/g, ' ').trim();
/** Escapes table-breaking pipes inside a Markdown table cell. */
const cell = (v: unknown): string => clean(v).replace(/\|/g, '\\|') || '—';

function table(headers: string[], rows: unknown[][]): string {
  if (rows.length === 0) return '';
  return [
    `| ${headers.join(' | ')} |`,
    `| ${headers.map(() => '---').join(' | ')} |`,
    ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)
  ].join('\n');
}

const list = (items: unknown[] | undefined, ordered = false): string =>
  (items || [])
    .map(clean)
    .filter(Boolean)
    .map((t, i) => `${ordered ? `${i + 1}.` : '-'} ${t}`)
    .join('\n');

function section(title: string, ...parts: Array<string | false | undefined>): string {
  const body = parts.filter(p => p && p.trim()).join('\n\n');
  return body ? `## ${title}\n\n${body}` : '';
}

const kv = (label: string, value: unknown): string => (clean(value) ? `**${label}:** ${clean(value)}` : '');

export function ventureToMarkdown(v: VentureState): string {
  const s = v.startupDetails || ({} as VentureState['startupDetails']);
  const d = v.derivedInsights || ({} as VentureState['derivedInsights']);
  const m = v.marketAnalysis || ({} as VentureState['marketAnalysis']);
  const f = v.financialProfile || ({} as VentureState['financialProfile']);
  const bm = v.businessModel || ({} as VentureState['businessModel']);
  const p = f.profitProjection;

  const parts = [
    `# ${clean(s.name) || 'Untitled Venture'}`,
    [kv('Industry', s.industry), kv('Stage', s.stage), kv('Location', s.location), kv('Verdict', d.verdict)]
      .filter(Boolean)
      .join('  \n'),
    clean(s.description || s.idea),

    section(
      'Summary',
      kv('Why', d.verdictRationale),
      kv('Key strength', d.keyStrength),
      kv('Key constraint', d.keyConstraint),
      kv('Next highest-impact action', d.nextHighestImpactAction)
    ),
    section(
      'Problem & customer',
      kv('Problem', v.problem?.statement),
      kv('Who has it', v.problem?.affectedAudience),
      kv('Current workarounds', v.problem?.currentWorkarounds),
      kv('Primary segment', v.targetCustomers?.primarySegment),
      kv('Buyer persona', v.targetCustomers?.buyerPersona)
    ),
    section(
      'Solution',
      kv('Proposed solution', v.solution?.proposedSolution),
      kv('Value proposition', v.solution?.valueProposition),
      list(v.solution?.coreFeatures)
    ),
    section(
      'Market',
      table(['TAM', 'SAM', 'SOM', 'CAGR'], [[m.tam, m.sam, m.som, m.cagr]]),
      kv('Assessment', m.attractivenessAssessment),
      kv('Demand driver', m.demandDriver),
      table(
        ['Launch location', 'Cost', 'Demand', 'Why'],
        (m.recommendedLocations || []).map(l => [l.place, l.costTier, l.demandLevel, l.rationale])
      )
    ),
    section(
      'Competition',
      clean(v.competitorAnalysis?.positioningSummary),
      table(
        ['Peer', 'Model', 'Est. ROI', 'Takeaway'],
        (v.competitorAnalysis?.peerNetwork || []).map(x => [x.name, x.businessModel, x.estimatedRoi, x.takeaway])
      )
    ),
    section(
      'Business model',
      clean(bm.summary),
      list(bm.flowSteps, true),
      table(['Revenue stream', 'Pricing', 'Margin'], (bm.revenueStreams || []).map(r => [r.stream, r.pricing, r.marginType])),
      bm.marketingStrategy &&
        [
          kv('Marketing hook', bm.marketingStrategy.primaryHook),
          table(
            ['Channel', 'Format', 'Budget share', 'Est. CAC'],
            (bm.marketingStrategy.channels || []).map(c => [c.channel, c.format, c.budgetShare, c.estimatedCac])
          )
        ]
          .filter(Boolean)
          .join('\n\n')
    ),
    section(
      'Financials',
      [kv('Capital required', f.capitalRequired), kv('Runway', f.baseRunway), kv('Horizon', f.durationHorizon)]
        .filter(Boolean)
        .join('  \n'),
      p &&
        table(
          ['Monthly revenue', 'Monthly OpEx', 'Net profit', 'Gross margin', 'Burn', 'Payback'],
          [[p.monthlyRevenue, p.monthlyOpEx, p.monthlyNetProfit, p.grossMarginPercent, p.burnRate, p.paybackPeriod]]
        ),
      table(['Budget line', 'Amount', 'Share', 'Note'], (f.budgetBreakdown || []).map(b => [b.category, b.amount, `${b.sharePercent}%`, b.note])),
      table(
        ['Period', 'Revenue', 'Burn / profit', 'Milestone'],
        (f.cashForecast12to24Months || []).map(c => [c.period, c.revenue, c.burnOrProfit, c.milestone])
      ),
      table(['Scenario', 'Growth', 'Break-even (months)'], (f.scenarios || []).map(x => [x.name, x.growth, x.breakEvenMonths])),
      table(['Funding', 'Providers', 'Amount', 'Fit'], (f.fundingOptions || []).map(x => [x.type, x.providers, x.amountRange, x.fitReason]))
    ),
    section(
      'Risks',
      table(
        ['Area', 'Severity', 'Risk', 'What to do'],
        (v.riskOpportunity?.fullRiskMatrix || []).map(r => [r.area, r.severity, r.risksChallenges, r.whatToDo])
      ) || table(['Risk', 'Mitigation'], (v.riskOpportunity?.topRisks || []).map(r => [r.title, r.mitigation]))
    ),
    section(
      'Launch sequence',
      table(
        ['#', 'Phase', 'Objective', 'Deliverable', 'Timeline'],
        (v.longTermSequence || []).map(x => [x.stepNumber, x.phase, x.objective, x.keyDeliverable, x.timeline])
      )
    ),
    section(
      '90-day roadmap',
      (v.weeklyRoadmap || [])
        .map(w => `- [${w.completed ? 'x' : ' '}] **${clean(w.week)}** — ${clean(w.action)} _(${clean(w.outcome)})_`)
        .join('\n')
    ),
    section(
      'Launch kit',
      v.launchKit && kv('Recommended entity', v.launchKit.recommendedEntity),
      v.launchKit && list(v.launchKit.registrationSteps, true),
      v.launchKit && kv('Pitch one-liner', v.launchKit.salesPitchOneLiner)
    ),
    `---\n_Exported from Genesis Venture OS on ${new Date().toLocaleDateString()}. AI-generated analysis: verify figures before relying on them._`
  ];

  return parts.filter(x => x && x.trim()).join('\n\n') + '\n';
}

/** Saves text as a file through the browser. */
export function downloadTextFile(filename: string, text: string, mime = 'text/markdown;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ventureFileName(v: VentureState, ext: string): string {
  const base = clean(v.startupDetails?.name || 'venture')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'venture'}-brief.${ext}`;
}
