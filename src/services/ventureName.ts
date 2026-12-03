/**
 * The name shown for a venture. Founders often describe an idea without naming it, and the server
 * stores such ventures as "Untitled Venture", so every unnamed venture used to look the same.
 */
import type { StartupDetails } from '../types/venture';

// Names that mean "no name yet".
const PLACEHOLDER_NAMES = new Set(['', 'untitled venture', 'new venture', 'your venture', 'this venture', 'venture']);
// Words that start a trailing detail ("… in Hyderabad", "… that helps …"): the title stops there.
const CLAUSE_WORDS = new Set(['in', 'at', 'across', 'near', 'from', 'within', 'using', 'via', 'with', 'by', 'so', 'because', 'that', 'which', 'who', 'where', 'through', 'to']);
// Words a title must not end on.
const DANGLING_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'in', 'on', 'at', 'with', 'by', 'from', 'our', 'their', 'your', 'my']);
const MAX_WORDS = 6;

/** A short working title cut from a one-line idea, or '' when there is no idea. */
export function workingTitle(idea: string | undefined): string {
  const clause = String(idea || '')
    .split(/[.!?;:\n(]|,\s|\s[-–—]\s/)[0]
    // "We want to open a …", "I'm building an …"
    .replace(
      /^\s*(?:i|we)(?:[’'](?:m|re))?(?:\s+(?:am|are|will|want|plan|planning|hope|would|like|going|to))*\s+(?:start(?:ing)?|build(?:ing)?|launch(?:ing)?|open(?:ing)?|creat(?:e|ing)|run(?:ning)?|mak(?:e|ing))\s+/i,
      ''
    )
    .replace(/^\s*(?:an?|the|my|our)\s+/i, '')
    .trim();

  const words: string[] = [];
  for (const word of clause.split(/\s+/).filter(Boolean)) {
    if (words.length >= 2 && CLAUSE_WORDS.has(word.toLowerCase())) break;
    words.push(word);
    if (words.length === MAX_WORDS) break;
  }
  while (words.length > 1 && DANGLING_WORDS.has(words[words.length - 1].toLowerCase())) words.pop();

  const title = words.join(' ');
  return title.charAt(0).toUpperCase() + title.slice(1);
}

/** The venture's own name, else a working title from its idea, else `fallback`. */
export function ventureDisplayName(
  details: Partial<StartupDetails> | null | undefined,
  fallback = 'Untitled Venture'
): string {
  const name = String(details?.name || '').trim();
  if (!PLACEHOLDER_NAMES.has(name.toLowerCase())) return name;
  return workingTitle(details?.idea) || workingTitle(details?.description) || fallback;
}
