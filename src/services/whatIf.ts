/**
 * Small, deterministic cash model behind the "What if?" calculator on the financials screen.
 * Pure functions so they can be unit-tested and reused.
 */

/**
 * Reads an amount written the way the AI writes them: "₹4,50,000 / mo", "₹1.25L", "₹15 Lakhs",
 * "₹2 Cr", "$40k", "1.5M". Returns 0 when there's no number.
 */
export function parseMoney(text: unknown): number {
  const s = String(text ?? '').replace(/,/g, '');
  const m = s.match(/(\d+(?:\.\d+)?)\s*(lakhs?|lacs?|l\b|crores?|cr\b|thousand|k\b|m\b|mn\b|million|bn\b|billion)?/i);
  if (!m) return 0;
  const n = Number(m[1]);
  const unit = (m[2] || '').toLowerCase();
  const mult = /^(lakh|lac|l$)/.test(unit)
    ? 1e5
    : /^(crore|cr)/.test(unit)
    ? 1e7
    : unit === 'k' || unit === 'thousand'
    ? 1e3
    : /^(m$|mn|million)/.test(unit)
    ? 1e6
    : /^(bn|billion)/.test(unit)
    ? 1e9
    : 1;
  return Math.round(n * mult);
}

export interface WhatIfInputs {
  startingCash: number;
  monthlyRevenue: number;
  monthlyCosts: number;
  /** Month-on-month revenue growth, in percent. */
  revenueGrowthPct: number;
  /** Month-on-month cost growth, in percent. */
  costGrowthPct: number;
  months: number;
}

export interface WhatIfMonth {
  month: number;
  revenue: number;
  costs: number;
  net: number;
  cash: number;
}

export interface WhatIfResult {
  timeline: WhatIfMonth[];
  /** First month that makes a profit, or null within the horizon. */
  breakEvenMonth: number | null;
  /** Last month with cash at or above zero before running out, or null if cash never runs out. */
  runwayMonths: number | null;
  lowestCash: number;
  endingCash: number;
}

export function projectCash(input: WhatIfInputs): WhatIfResult {
  const months = Math.max(1, Math.min(60, Math.round(input.months)));
  const rg = 1 + (Number(input.revenueGrowthPct) || 0) / 100;
  const cg = 1 + (Number(input.costGrowthPct) || 0) / 100;
  let revenue = Math.max(0, input.monthlyRevenue || 0);
  let costs = Math.max(0, input.monthlyCosts || 0);
  let cash = input.startingCash || 0;
  let breakEvenMonth: number | null = null;
  let runwayMonths: number | null = null;
  let lowestCash = cash;
  const timeline: WhatIfMonth[] = [];

  for (let month = 1; month <= months; month++) {
    if (month > 1) {
      revenue *= rg;
      costs *= cg;
    }
    const net = revenue - costs;
    cash += net;
    if (breakEvenMonth === null && net >= 0) breakEvenMonth = month;
    if (runwayMonths === null && cash < 0) runwayMonths = month - 1;
    lowestCash = Math.min(lowestCash, cash);
    timeline.push({ month, revenue: Math.round(revenue), costs: Math.round(costs), net: Math.round(net), cash: Math.round(cash) });
  }

  return { timeline, breakEvenMonth, runwayMonths, lowestCash: Math.round(lowestCash), endingCash: Math.round(cash) };
}

/** "₹1,23,456" (Indian grouping) or "$123,456", with a compact L/Cr form for big rupee values. */
export function formatMoney(n: number, currency = '₹'): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(Math.round(n));
  if (currency === '₹') {
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(abs >= 1e8 ? 0 : 2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(abs >= 1e6 ? 1 : 2)} L`;
    return `${sign}₹${abs.toLocaleString('en-IN')}`;
  }
  return `${sign}${currency}${abs.toLocaleString('en-US')}`;
}
