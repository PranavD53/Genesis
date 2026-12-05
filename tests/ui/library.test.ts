import { describe, it, expect } from 'vitest';
import { bookFact } from '../../src/components/library/VentureLibrary';
import { initialMockVentureState } from '../../src/data/mockVentureData';
import type { VentureState } from '../../src/types/venture';

describe('library book covers', () => {
  const venture = initialMockVentureState as VentureState;

  it("prints the founder's own figures on each cover", () => {
    expect(bookFact('market', venture, 0)).toBe(`Market size ${venture.marketAnalysis.tam}`);
    expect(bookFact('decisions', venture, 0)).toMatch(/^\d+ risk areas? scored$/);
    expect(bookFact('strategy', venture, 1)).toBe('1 unread alert');
    expect(bookFact('strategy', venture, 3)).toBe('3 unread alerts');
    expect(bookFact('overview', { ...venture, derivedInsights: { ...venture.derivedInsights, verdict: 'REQUIRES REFINEMENT' } }, 0)).toBe(
      'Verdict: Requires refinement'
    );
  });

  it('leaves a cover blank when the page has nothing yet', () => {
    const empty = { ...venture, marketAnalysis: { ...venture.marketAnalysis, tam: '' } } as VentureState;
    expect(bookFact('market', empty, 0)).toBe('');
    expect(bookFact('strategy', venture, 0)).toBe('');
    expect(bookFact('documents', venture, 0)).toBe('');
  });
});
