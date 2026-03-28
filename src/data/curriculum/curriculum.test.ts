import { describe, it, expect } from 'vitest';
import { CardType } from '@/types';
import {
  getAllCards,
  getAllZeszyty,
  getCardById,
  getCardsByZeszyt,
  getNextNewCard,
  getZeszyt,
} from './helpers';

const allCards = getAllCards();
const allZeszyty = getAllZeszyty();

// ============================================================
// Acceptance Criteria (from spec F-001)
// ============================================================

describe('F-001 Acceptance Criteria', () => {
  it('AC1: Z1 returns exactly 7 vowels in order A, U, Ó, I, O, E, Y', () => {
    const z1Cards = getCardsByZeszyt(1);
    expect(z1Cards).toHaveLength(7);
    const texts = z1Cards.map(c => c.frontText);
    expect(texts).toEqual(['A', 'U', 'Ó', 'I', 'O', 'E', 'Y']);
    for (const card of z1Cards) {
      expect(card.type).toBe(CardType.Vowel);
    }
  });

  it('AC2: Z3 has 14 syllable cards (7 P + 7 M) plus word cards', () => {
    const z3Cards = getCardsByZeszyt(3);
    const syllableCards = z3Cards.filter(c => c.type === CardType.OpenSyllable);
    const wordCards = z3Cards.filter(c => c.type === CardType.Word);
    expect(syllableCards).toHaveLength(14);
    expect(wordCards.length).toBeGreaterThan(0);
    expect(z3Cards.length).toBe(syllableCards.length + wordCards.length);
  });

  it('AC3: P open syllables are exactly PA, PE, PI, PO, PU, PÓ, PY', () => {
    const z3Cards = getCardsByZeszyt(3);
    const pSyllables = z3Cards
      .filter(c => c.type === CardType.OpenSyllable && c.consonant === 'P')
      .map(c => c.frontText);
    expect(pSyllables).toEqual(['PA', 'PE', 'PI', 'PO', 'PU', 'PÓ', 'PY']);
  });

  it('AC4: total card count >= 500', () => {
    expect(allCards.length).toBeGreaterThanOrEqual(500);
  });
});

// ============================================================
// Rules (R1-R6)
// ============================================================

describe('F-001 Rules', () => {
  it('R1: all IDs are unique and all required fields are populated', () => {
    const ids = new Set<string>();
    for (const card of allCards) {
      expect(ids.has(card.id), `Duplicate ID: ${card.id}`).toBe(false);
      ids.add(card.id);
      expect(card.id).toBeTruthy();
      expect(card.zeszyt).toBeGreaterThanOrEqual(1);
      expect(card.stage).toBeGreaterThanOrEqual(1);
      expect(card.type).toBeTruthy();
      expect(card.frontText).toBeTruthy();
      expect(card.position).toBeGreaterThanOrEqual(1);
    }
  });

  it('R2: open syllables per consonant follow A, E, I, O, U, Ó, Y order', () => {
    const expectedVowelOrder = ['A', 'E', 'I', 'O', 'U', 'Ó', 'Y'];
    const openSyllables = allCards.filter(
      c => c.type === CardType.OpenSyllable && c.consonant,
    );

    const byConsonant = new Map<string, string[]>();
    for (const card of openSyllables) {
      if (!card.consonant) continue;
      const existing = byConsonant.get(card.consonant) ?? [];
      existing.push(card.frontText);
      byConsonant.set(card.consonant, existing);
    }

    for (const [consonant, texts] of byConsonant) {
      const vowels = texts.map(t => t.slice(consonant.length));
      expect(vowels, `Vowel order for consonant ${consonant}`).toEqual(expectedVowelOrder);
    }
  });

  it('R3: no card frontText is a single consonant letter', () => {
    const consonants = new Set([
      'B', 'C', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N',
      'P', 'R', 'S', 'T', 'W', 'Z', 'Ł', 'Ź', 'Ś', 'Ć', 'Ń',
      'Ż',
    ]);
    for (const card of allCards) {
      expect(
        consonants.has(card.frontText),
        `Card ${card.id} has isolated consonant: ${card.frontText}`,
      ).toBe(false);
    }
  });

  it('R4: positions within each zeszyt are sequential (no gaps in stage groups)', () => {
    for (const zeszyt of allZeszyty) {
      const positions = zeszyt.cards.map(c => c.position).sort((a, b) => a - b);
      for (let i = 0; i < positions.length; i++) {
        const pos = positions[i];
        expect(pos, `Zeszyt ${zeszyt.number} position gap at index ${i}`).toBe(i + 1);
      }
    }
  });

  it('R5: data is readonly (structural test - Zeszyt.cards is typed readonly)', () => {
    const z1 = getZeszyt(1);
    expect(z1).toBeDefined();
    if (!z1) return;
    expect(Array.isArray(z1.cards)).toBe(true);
  });

  it('R6: Z2 has both onomatopoeia and global_word types', () => {
    const z2Cards = getCardsByZeszyt(2);
    const types = new Set(z2Cards.map(c => c.type));
    expect(types.has(CardType.Onomatopoeia)).toBe(true);
    expect(types.has(CardType.GlobalWord)).toBe(true);
  });
});

// ============================================================
// Helper function tests
// ============================================================

describe('getCardsByZeszyt', () => {
  it('returns cards for valid zeszyt', () => {
    const cards = getCardsByZeszyt(1);
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      expect(card.zeszyt).toBe(1);
    }
  });

  it('returns empty array for invalid zeszyt', () => {
    expect(getCardsByZeszyt(0)).toEqual([]);
    expect(getCardsByZeszyt(99)).toEqual([]);
  });
});

describe('getNextNewCard', () => {
  it('returns first card when nothing seen', () => {
    const card = getNextNewCard([1], new Set());
    expect(card).toBeDefined();
    if (!card) return;
    expect(card.id).toBe('z1-v-a');
  });

  it('skips seen cards', () => {
    const card = getNextNewCard([1], new Set(['z1-v-a']));
    expect(card).toBeDefined();
    if (!card) return;
    expect(card.id).toBe('z1-v-u');
  });

  it('crosses zeszyt boundary when all cards in first zeszyt are seen', () => {
    const z1Ids = new Set(getCardsByZeszyt(1).map(c => c.id));
    const card = getNextNewCard([1, 2], z1Ids);
    expect(card).toBeDefined();
    if (!card) return;
    expect(card.zeszyt).toBe(2);
  });

  it('returns undefined when all cards are seen', () => {
    const allIds = new Set(allCards.map(c => c.id));
    const allZeszytNumbers = allZeszyty.map(z => z.number);
    const card = getNextNewCard(allZeszytNumbers, allIds);
    expect(card).toBeUndefined();
  });

  it('only considers unlocked zeszyty', () => {
    const card = getNextNewCard([3], new Set());
    expect(card).toBeDefined();
    if (!card) return;
    expect(card.zeszyt).toBe(3);
  });
});

describe('getCardById', () => {
  it('finds existing card', () => {
    const card = getCardById('z1-v-a');
    expect(card).toBeDefined();
    if (!card) return;
    expect(card.frontText).toBe('A');
  });

  it('returns undefined for missing card', () => {
    expect(getCardById('nonexistent')).toBeUndefined();
  });
});

describe('getZeszyt', () => {
  it('returns zeszyt by number', () => {
    const z = getZeszyt(1);
    expect(z).toBeDefined();
    if (!z) return;
    expect(z.number).toBe(1);
    expect(z.title).toBe('Samogłoski');
  });

  it('returns undefined for invalid number', () => {
    expect(getZeszyt(99)).toBeUndefined();
  });
});

describe('getAllZeszyty', () => {
  it('returns all 18 zeszyty', () => {
    expect(allZeszyty).toHaveLength(18);
  });

  it('zeszyty are numbered 1-18', () => {
    const numbers = allZeszyty.map(z => z.number);
    expect(numbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
  });
});

// ============================================================
// Card type counts
// ============================================================

describe('Card type counts', () => {
  it('vowel: exactly 7', () => {
    const count = allCards.filter(c => c.type === CardType.Vowel).length;
    expect(count).toBe(7);
  });

  it('onomatopoeia: >= 10', () => {
    const count = allCards.filter(c => c.type === CardType.Onomatopoeia).length;
    expect(count).toBeGreaterThanOrEqual(10);
  });

  it('open_syllable: >= 98', () => {
    const count = allCards.filter(c => c.type === CardType.OpenSyllable).length;
    expect(count).toBeGreaterThanOrEqual(98);
  });

  it('closed_syllable: >= 98', () => {
    const count = allCards.filter(c => c.type === CardType.ClosedSyllable).length;
    expect(count).toBeGreaterThanOrEqual(98);
  });

  it('digraph_syllable: >= 40', () => {
    const count = allCards.filter(c => c.type === CardType.DigraphSyllable).length;
    expect(count).toBeGreaterThanOrEqual(40);
  });

  it('soft_consonant: >= 30', () => {
    const count = allCards.filter(c => c.type === CardType.SoftConsonant).length;
    expect(count).toBeGreaterThanOrEqual(30);
  });

  it('nasal_vowel: >= 20', () => {
    const count = allCards.filter(c => c.type === CardType.NasalVowel).length;
    expect(count).toBeGreaterThanOrEqual(20);
  });

  it('sentence: >= 20', () => {
    const count = allCards.filter(c => c.type === CardType.Sentence).length;
    expect(count).toBeGreaterThanOrEqual(20);
  });

  it('word: >= 50', () => {
    const count = allCards.filter(c => c.type === CardType.Word).length;
    expect(count).toBeGreaterThanOrEqual(50);
  });

  it('vowel_combo: >= 7', () => {
    const count = allCards.filter(c => c.type === CardType.VowelCombo).length;
    expect(count).toBeGreaterThanOrEqual(7);
  });
});

// ============================================================
// Stage assignments
// ============================================================

describe('Stage assignments', () => {
  it('Z1-6 are stage 1', () => {
    for (let z = 1; z <= 6; z++) {
      const zeszyt = getZeszyt(z);
      expect(zeszyt, `Zeszyt ${z} missing`).toBeDefined();
      if (!zeszyt) continue;
      expect(zeszyt.stage).toBe(1);
      for (const card of zeszyt.cards) {
        if (card.stage !== 3) {
          expect(card.stage, `Card ${card.id} should be stage 1`).toBe(1);
        }
      }
    }
  });

  it('Z7-9 base content is stage 2', () => {
    for (let z = 7; z <= 9; z++) {
      const zeszyt = getZeszyt(z);
      expect(zeszyt, `Zeszyt ${z} missing`).toBeDefined();
      if (!zeszyt) continue;
      expect(zeszyt.stage).toBe(2);
      const stage2Cards = zeszyt.cards.filter(c => c.stage === 2);
      expect(stage2Cards.length).toBeGreaterThan(0);
    }
  });

  it('closed syllables in Z9 are stage 3', () => {
    const z9Cards = getCardsByZeszyt(9);
    const closedSyllables = z9Cards.filter(c => c.type === CardType.ClosedSyllable);
    expect(closedSyllables.length).toBe(98);
    for (const card of closedSyllables) {
      expect(card.stage).toBe(3);
    }
  });

  it('Z10-13 are stage 4', () => {
    for (let z = 10; z <= 13; z++) {
      const zeszyt = getZeszyt(z);
      expect(zeszyt, `Zeszyt ${z} missing`).toBeDefined();
      if (!zeszyt) continue;
      expect(zeszyt.stage).toBe(4);
      for (const card of zeszyt.cards) {
        expect(card.stage, `Card ${card.id} should be stage 4`).toBe(4);
      }
    }
  });

  it('Z14-18 are stage 5', () => {
    for (let z = 14; z <= 18; z++) {
      const zeszyt = getZeszyt(z);
      expect(zeszyt, `Zeszyt ${z} missing`).toBeDefined();
      if (!zeszyt) continue;
      expect(zeszyt.stage).toBe(5);
      for (const card of zeszyt.cards) {
        expect(card.stage, `Card ${card.id} should be stage 5`).toBe(5);
      }
    }
  });
});

// ============================================================
// Specific zeszyt content
// ============================================================

describe('Zeszyt content details', () => {
  it('Z1 vowels have gestDescription', () => {
    const z1Cards = getCardsByZeszyt(1);
    for (const card of z1Cards) {
      expect(card.gestDescription, `Card ${card.id} missing gestDescription`).toBeTruthy();
    }
  });

  it('Z2 has exactly 10 onomatopoeia and 10 global words', () => {
    const z2Cards = getCardsByZeszyt(2);
    const onomatopoeia = z2Cards.filter(c => c.type === CardType.Onomatopoeia);
    const globalWords = z2Cards.filter(c => c.type === CardType.GlobalWord);
    expect(onomatopoeia).toHaveLength(10);
    expect(globalWords).toHaveLength(10);
  });

  it('Z17 has nasal vowel cards', () => {
    const z17Cards = getCardsByZeszyt(17);
    const nasalCards = z17Cards.filter(c => c.type === CardType.NasalVowel);
    expect(nasalCards.length).toBe(20);
  });

  it('Z18 has sentence cards for independent reading', () => {
    const z18Cards = getCardsByZeszyt(18);
    for (const card of z18Cards) {
      expect(card.type).toBe(CardType.Sentence);
    }
    expect(z18Cards.length).toBeGreaterThanOrEqual(15);
  });
});
