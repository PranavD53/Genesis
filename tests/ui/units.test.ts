import { describe, expect, it } from 'vitest';
import { formatMoney, parseMoney, projectCash } from '../../src/services/whatIf';
import { ventureToMarkdown, ventureFileName } from '../../src/services/exportVenture';
import { chargeAmountInr, VENTURE_OS_PLANS } from '../../src/data/ventureOsCatalog';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import { ventureDisplayName, workingTitle } from '../../src/services/ventureName';
import { barLengths, leadingAmount } from '../../src/services/amount';
import { buildStep, ringsFor } from '../../src/components/three/story';

describe('parseMoney', () => {
  it.each([
    ['₹4,50,000 / mo', 450000],
    ['₹1.25L / mo (Pre-Break-Even)', 125000],
    ['₹15 Lakhs Seed Capital', 1500000],
    ['₹2 Cr', 20000000],
    ['$40k', 40000],
    ['1.5M users', 1500000],
    ['', 0],
    ['Custom Seed', 0]
  ])('%s -> %d', (text, expected) => {
    expect(parseMoney(text)).toBe(expected);
  });
});

describe('projectCash', () => {
  it('finds runway when costs exceed revenue', () => {
    const r = projectCash({ startingCash: 100, monthlyRevenue: 0, monthlyCosts: 30, revenueGrowthPct: 0, costGrowthPct: 0, months: 12 });
    expect(r.runwayMonths).toBe(3); // 70, 40, 10, then -20 in month 4
    expect(r.breakEvenMonth).toBeNull();
    expect(r.endingCash).toBe(100 - 30 * 12);
  });

  it('finds the break-even month as revenue grows', () => {
    const r = projectCash({ startingCash: 1000, monthlyRevenue: 50, monthlyCosts: 100, revenueGrowthPct: 25, costGrowthPct: 0, months: 12 });
    // 50, 62.5, 78.1, 97.7, 122 -> first profitable month is 5
    expect(r.breakEvenMonth).toBe(5);
    expect(r.runwayMonths).toBeNull();
    expect(r.timeline).toHaveLength(12);
  });

  it('clamps the horizon', () => {
    expect(projectCash({ startingCash: 0, monthlyRevenue: 1, monthlyCosts: 0, revenueGrowthPct: 0, costGrowthPct: 0, months: 500 }).timeline).toHaveLength(60);
  });
});

describe('formatMoney', () => {
  it('uses lakh/crore for rupees', () => {
    expect(formatMoney(4500)).toBe('₹4,500');
    expect(formatMoney(125000)).toBe('₹1.25 L');
    expect(formatMoney(-25000000)).toBe('-₹2.50 Cr');
    expect(formatMoney(1234, '$')).toBe('$1,234');
  });
});

describe('chargeAmountInr', () => {
  it('charges the first price in a range, matching the server', () => {
    expect(chargeAmountInr('₹999 – ₹1,999 / mo')).toBe(999);
    expect(chargeAmountInr('Custom annual license')).toBe(0);
    expect(VENTURE_OS_PLANS.find(p => p.name === 'Growth') && chargeAmountInr(VENTURE_OS_PLANS.find(p => p.name === 'Growth')!.price)).toBe(2999);
  });
});

describe('ventureToMarkdown', () => {
  it('exports the main sections of a venture', () => {
    const md = ventureToMarkdown(initialMockVentureState);
    expect(md.startsWith(`# ${initialMockVentureState.startupDetails.name}`)).toBe(true);
    for (const heading of ['## Summary', '## Market', '## Financials', '## Risks', '## 90-day roadmap']) {
      expect(md).toContain(heading);
    }
    expect(md).toContain('| TAM | SAM | SOM | CAGR |');
  });

  it('escapes pipes so tables stay intact, and tolerates empty ventures', () => {
    const v = structuredClone(initialMockVentureState);
    v.riskOpportunity.fullRiskMatrix = [
      { area: 'Market', severity: 'High', risksChallenges: 'A | B', whatToDo: 'line1\nline2' }
    ];
    const md = ventureToMarkdown(v);
    expect(md).toContain('| Market | High | A \\| B | line1 line2 |');
    expect(md).toContain('line1 line2');
    expect(() => ventureToMarkdown({ startupDetails: {} } as any)).not.toThrow();
  });

  it('makes a safe file name', () => {
    expect(ventureFileName({ startupDetails: { name: 'Café / Kitchen OS!' } } as any, 'md')).toBe('caf-kitchen-os-brief.md');
  });
});

describe('workingTitle', () => {
  it.each([
    ['A cloud kitchen delivering healthy office lunches in Hyderabad', 'Cloud kitchen delivering healthy office lunches'],
    ['Marketplace for handmade jewellery from rural artisans', 'Marketplace for handmade jewellery'],
    ['We want to open a chain of tea stalls across Pune', 'Chain of tea stalls'],
    ["I'm building an AI-powered inventory tool to reduce food waste", 'AI-powered inventory tool'],
    ['Subscription box of organic snacks for kids', 'Subscription box of organic snacks'],
    ['Food waste platform, using AI for restaurants', 'Food waste platform'],
    ['', '']
  ])('%s -> %s', (idea, expected) => {
    expect(workingTitle(idea)).toBe(expected);
  });
});

describe('ventureDisplayName', () => {
  it('keeps a real name', () => {
    expect(ventureDisplayName({ name: 'FreshPlate', idea: 'A cloud kitchen' })).toBe('FreshPlate');
  });

  it('replaces empty and placeholder names with a title from the idea', () => {
    expect(ventureDisplayName({ name: 'Untitled Venture', idea: 'A cloud kitchen in Pune' })).toBe('Cloud kitchen');
    expect(ventureDisplayName({ name: '', idea: '', description: 'Tutoring app for Class 10 students' })).toBe('Tutoring app for Class 10 students');
  });

  it('falls back when nothing describes the venture', () => {
    expect(ventureDisplayName({ name: '' })).toBe('Untitled Venture');
    expect(ventureDisplayName(undefined, '')).toBe('');
  });
});

describe('barLengths', () => {
  it('scales amounts to the largest, across units', () => {
    expect(barLengths(['₹420 Cr', '₹1,200 Cr', '₹4,200 Cr'], [35, 60, 88]).map(Math.round)).toEqual([10, 29, 100]);
    expect(barLengths(['₹50 Lakhs', '₹1 Cr'], [0, 0])).toEqual([50, 100]);
  });

  it("falls back to the AI's percentages when an amount has no number", () => {
    expect(barLengths(['₹4,50,000 / mo', 'TBD'], [72, 150])).toEqual([72, 100]);
    expect(barLengths([], [])).toEqual([]);
  });
});

describe('leadingAmount', () => {
  it.each([
    ['₹15 Lakhs Seed Capital', '₹15 Lakhs'],
    ['+₹1,40,000 / mo', '+₹1,40,000'],
    ['₹1.25L / mo (Pre-Break-Even)', '₹1.25L'],
    ['₹28,500 Cr', '₹28,500 Cr'],
    ['$2.5B', '$2.5B'],
    ['Custom Seed', 'Custom Seed'],
    ['', '']
  ])('%s -> %s', (text, expected) => {
    expect(leadingAmount(text)).toBe(expected);
  });
});

describe('Genesis Core orbits', () => {
  it("shows the mark's two rings, adds one per part of the plan, and clears them for the bloom", () => {
    expect(ringsFor('top', 5)).toBe(2);
    expect([0, 0.2, 0.4, 0.6, 0.8, 1].map(p => ringsFor('how', buildStep(p)))).toEqual([2, 2, 3, 4, 5, 6]);
    expect(ringsFor('nova', 0)).toBe(6);
    expect(ringsFor('begin', 3)).toBe(0);
  });
});
