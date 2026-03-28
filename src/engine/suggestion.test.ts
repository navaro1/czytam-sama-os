import { describe, it, expect, vi } from 'vitest';
import { generateOfflineSuggestion } from './suggestion';
import type { CompletedCard } from './session';

function makeCompleted(ids: readonly string[]): readonly CompletedCard[] {
  return ids.map((id) => ({
    curriculumCardId: id,
    source: 'new' as const,
    rating: 'tak' as const,
  }));
}

describe('generateOfflineSuggestion', () => {
  it('returns fallback for empty cards', () => {
    const result = generateOfflineSuggestion([]);
    expect(result).toBe('Poszukajcie razem liter na opakowaniach w kuchni!');
  });

  it('generates a suggestion with syllable cards', () => {
    // z1-v-a is a vowel card with frontText "A"
    const cards = makeCompleted(['z1-v-a', 'z1-v-u']);
    const result = generateOfflineSuggestion(cards);
    expect(result).toBeTruthy();
    expect(result.length).toBeGreaterThan(10);
  });

  it('picks at most 3 unique syllables', () => {
    // All vowels from zeszyt 1
    const cards = makeCompleted([
      'z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-o', 'z1-v-e', 'z1-v-y',
    ]);

    // Mock Math.random to pick first template
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const result = generateOfflineSuggestion(cards);
    vi.restoreAllMocks();

    // Should contain at most 3 comma-separated values
    // The frontText values are single letters, so count commas
    const commaCount = (result.match(/,/g) ?? []).length;
    expect(commaCount).toBeLessThanOrEqual(2); // at most 2 commas = 3 items
  });

  it('prefers syllable types over other types', () => {
    // z2 cards include onomatopoeia (MU, BE) — not syllable types
    // z1 cards are vowels — syllable types
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const cards = makeCompleted(['z2-on-mu', 'z1-v-a']);
    const result = generateOfflineSuggestion(cards);
    vi.restoreAllMocks();

    // Should contain vowel "A" from syllable type, not "MU" from onomatopoeia
    expect(result).toContain('A');
  });

  it('uses non-syllable types when no syllable types present', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const cards = makeCompleted(['z2-on-mu', 'z2-on-be']);
    const result = generateOfflineSuggestion(cards);
    vi.restoreAllMocks();

    expect(result).toBeTruthy();
    expect(result.length).toBeGreaterThan(10);
  });
});
