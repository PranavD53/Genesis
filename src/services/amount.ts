import { parseMoney } from './whatIf';

/**
 * Bar lengths (0-100, longest = 100) for AI-written amounts, so the bars are true to the numbers:
 * "₹420 Cr" against "₹4,200 Cr" is a tenth, whatever percentages the AI drew them at. Falls back to
 * the AI's own `fallback` percentages when any amount has no number to read.
 */
export function barLengths(texts: Array<string | undefined>, fallback: number[]): number[] {
  const values = texts.map(parseMoney);
  if (values.length === 0 || values.some(v => v <= 0)) {
    return texts.map((_, i) => Math.max(0, Math.min(100, fallback[i] || 0)));
  }
  const max = Math.max(...values);
  return values.map(v => (v / max) * 100);
}

/** The amount an AI-written figure starts with: "₹15 Lakhs Seed Capital" -> "₹15 Lakhs". */
export function leadingAmount(text: string | undefined): string {
  const s = String(text ?? '').trim();
  return s.match(/^[^\dA-Za-z]*\d[\d,.]*(?:\s*(?:lakhs?|lacs?|crores?|cr|k|m|mn|million|bn|billion|b|l)\b)?/i)?.[0] ?? s;
}
