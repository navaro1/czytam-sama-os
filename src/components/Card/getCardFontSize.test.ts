import { describe, it, expect } from 'vitest';
import { CardType } from '@/types';
import { getCardFontSize } from './getCardFontSize';

describe('getCardFontSize', () => {
  it('returns 120px bold for vowel', () => {
    expect(getCardFontSize(CardType.Vowel)).toEqual({ fontSize: 120, fontWeight: 700 });
  });

  it('returns 96px bold for open_syllable', () => {
    expect(getCardFontSize(CardType.OpenSyllable)).toEqual({ fontSize: 96, fontWeight: 700 });
  });

  it('returns 96px bold for closed_syllable', () => {
    expect(getCardFontSize(CardType.ClosedSyllable)).toEqual({ fontSize: 96, fontWeight: 700 });
  });

  it('returns 96px bold for digraph_syllable', () => {
    expect(getCardFontSize(CardType.DigraphSyllable)).toEqual({ fontSize: 96, fontWeight: 700 });
  });

  it('returns 96px bold for soft_consonant', () => {
    expect(getCardFontSize(CardType.SoftConsonant)).toEqual({ fontSize: 96, fontWeight: 700 });
  });

  it('returns 96px bold for nasal_vowel', () => {
    expect(getCardFontSize(CardType.NasalVowel)).toEqual({ fontSize: 96, fontWeight: 700 });
  });

  it('returns 64px bold for word', () => {
    expect(getCardFontSize(CardType.Word)).toEqual({ fontSize: 64, fontWeight: 700 });
  });

  it('returns 64px bold for global_word', () => {
    expect(getCardFontSize(CardType.GlobalWord)).toEqual({ fontSize: 64, fontWeight: 700 });
  });

  it('returns 64px bold for onomatopoeia', () => {
    expect(getCardFontSize(CardType.Onomatopoeia)).toEqual({ fontSize: 64, fontWeight: 700 });
  });

  it('returns 64px bold for vowel_combo', () => {
    expect(getCardFontSize(CardType.VowelCombo)).toEqual({ fontSize: 64, fontWeight: 700 });
  });

  it('returns 44px semi-bold for sentence', () => {
    expect(getCardFontSize(CardType.Sentence)).toEqual({ fontSize: 44, fontWeight: 600 });
  });

  it('covers all 11 card types', () => {
    const allTypes = Object.values(CardType);
    expect(allTypes).toHaveLength(11);
    for (const type of allTypes) {
      const result = getCardFontSize(type);
      expect(result.fontSize).toBeGreaterThan(0);
      expect(result.fontWeight).toBeGreaterThan(0);
    }
  });
});
