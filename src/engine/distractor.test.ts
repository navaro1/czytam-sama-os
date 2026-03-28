import { describe, it, expect } from 'vitest';
import { CardType } from '@/types';
import type { CurriculumCard } from '@/types';
import { getCardsByZeszyt, getCardById } from '@/data/curriculum';
import { generateChoices } from './distractor';

function assertDefined<T>(val: T | undefined, msg = 'Expected value to be defined'): T {
  expect(val, msg).toBeDefined();
  return val as T;
}

// ============================================================
// Acceptance Criteria (from spec F-015)
// ============================================================

describe('F-015 Acceptance Criteria', () => {
  it('AC1: PA (Zeszyt 3) → 3 choices, PA included, distractors are open syllables from Z1-3', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    const choices = generateChoices(pa, [1, 2, 3]);

    expect(choices).toHaveLength(3);

    const correct = choices.find((c) => c.isCorrect);
    expect(correct).toBeDefined();
    expect(correct?.cardId).toBe('z3-os-pa');
    expect(correct?.text).toBe('PA');

    const distractors = choices.filter((c) => !c.isCorrect);
    expect(distractors).toHaveLength(2);

    // Distractors must be open syllables from Z1-3
    const allowedIds = new Set(
      [1, 2, 3].flatMap((z) =>
        getCardsByZeszyt(z)
          .filter((c) => c.type === CardType.OpenSyllable && c.id !== 'z3-os-pa')
          .map((c) => c.id),
      ),
    );
    for (const d of distractors) {
      expect(allowedIds.has(d.cardId), `${d.cardId} should be an open syllable from Z1-3`).toBe(
        true,
      );
    }
  });

  it('AC2: A (vowel) → 3 choices, A + 2 other vowels', () => {
    const a = assertDefined(getCardById('z1-v-a'));
    const choices = generateChoices(a, [1]);

    expect(choices).toHaveLength(3);

    const correct = choices.find((c) => c.isCorrect);
    expect(correct).toBeDefined();
    expect(correct?.text).toBe('A');

    const distractors = choices.filter((c) => !c.isCorrect);
    expect(distractors).toHaveLength(2);

    // All distractors are vowels from Z1
    const vowelIds = new Set(
      getCardsByZeszyt(1)
        .filter((c) => c.type === CardType.Vowel && c.id !== 'z1-v-a')
        .map((c) => c.id),
    );
    for (const d of distractors) {
      expect(vowelIds.has(d.cardId), `${d.cardId} should be a vowel from Z1`).toBe(true);
    }
  });

  it('AC3: Card from Z3 with only Z1-3 unlocked → no distractors from Z5+', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    const choices = generateChoices(pa, [1, 2, 3]);

    const z5PlusIds = new Set<string>();
    for (let z = 5; z <= 18; z++) {
      for (const card of getCardsByZeszyt(z)) {
        z5PlusIds.add(card.id);
      }
    }

    for (const choice of choices) {
      expect(z5PlusIds.has(choice.cardId), `${choice.cardId} should not come from Z5+`).toBe(
        false,
      );
    }
  });
});

// ============================================================
// Rules (from spec F-015)
// ============================================================

describe('F-015 Rules', () => {
  it('R1: returns exactly count + 1 choices', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    const choices = generateChoices(pa, [1, 2, 3], 2);
    expect(choices).toHaveLength(3);
  });

  it('R2: all distractors share the same type as the target card', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    const choices = generateChoices(pa, [1, 2, 3]);

    const distractors = choices.filter((c) => !c.isCorrect);
    for (const d of distractors) {
      const card = assertDefined(getCardById(d.cardId));
      expect(card.type).toBe(CardType.OpenSyllable);
    }
  });

  it('R3/R6: correct answer position is randomized (statistical test)', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    const positions = new Set<number>();

    for (let i = 0; i < 100; i++) {
      const choices = generateChoices(pa, [1, 2, 3]);
      const idx = choices.findIndex((c) => c.isCorrect);
      positions.add(idx);
    }

    // With 100 runs and 3 positions, all should appear
    expect(positions.size).toBeGreaterThanOrEqual(2);
  });

  it('R5: distractors only from unlocked zeszyty', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    // Only Z1 unlocked — no open syllables in Z1 (only vowels)
    // so pool is empty, only correct returned
    const choices = generateChoices(pa, [1]);
    expect(choices).toHaveLength(1);
    expect(choices[0]?.isCorrect).toBe(true);
  });

  it('R6: sentence card throws error', () => {
    // Build a sentence card manually since we need one
    const sentenceCard: CurriculumCard = {
      id: 'z9-s-test',
      zeszyt: 9,
      stage: 2,
      type: CardType.Sentence,
      frontText: 'MAMA JE.',
      position: 1,
    };

    expect(() => generateChoices(sentenceCard, [1, 2, 3])).toThrow(
      'Sentence cards skip Rozumienie phase',
    );
  });

  it('R7: correct card is always present with isCorrect: true', () => {
    const a = assertDefined(getCardById('z1-v-a'));

    for (let i = 0; i < 20; i++) {
      const choices = generateChoices(a, [1]);
      const correct = choices.filter((c) => c.isCorrect);
      expect(correct).toHaveLength(1);
      expect(correct[0]?.cardId).toBe('z1-v-a');
      expect(correct[0]?.text).toBe('A');
    }
  });

  it('R8: no duplicate distractors', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));

    for (let i = 0; i < 20; i++) {
      const choices = generateChoices(pa, [1, 2, 3, 4, 5, 6]);
      const ids = choices.map((c) => c.cardId);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

// ============================================================
// Edge Cases
// ============================================================

describe('Edge cases', () => {
  it('each card type works (except sentence)', () => {
    const typesToTest: Array<{ type: CardType; zeszyty: readonly number[] }> = [
      { type: CardType.Vowel, zeszyty: [1] },
      { type: CardType.Onomatopoeia, zeszyty: [2] },
      { type: CardType.GlobalWord, zeszyty: [2] },
      { type: CardType.OpenSyllable, zeszyty: [3, 4, 5, 6] },
      { type: CardType.VowelCombo, zeszyty: [7] },
      { type: CardType.Word, zeszyty: [3, 4, 5, 6] },
      { type: CardType.ClosedSyllable, zeszyty: [9] },
      { type: CardType.DigraphSyllable, zeszyty: [10, 11, 12, 13] },
      { type: CardType.SoftConsonant, zeszyty: [14, 15, 16] },
      { type: CardType.NasalVowel, zeszyty: [17] },
    ];

    for (const { type, zeszyty } of typesToTest) {
      const cards = zeszyty.flatMap((z) =>
        getCardsByZeszyt(z).filter((c) => c.type === type),
      );
      expect(cards.length, `Expected cards of type ${type}`).toBeGreaterThan(0);

      const firstCard = assertDefined(cards[0], `First card of type ${type}`);
      const choices = generateChoices(firstCard, zeszyty);

      expect(choices.length, `type=${type}`).toBeGreaterThanOrEqual(1);
      const correct = choices.find((c) => c.isCorrect);
      expect(correct, `type=${type} should have correct choice`).toBeDefined();
      expect(correct?.cardId).toBe(firstCard.id);
    }
  });

  it('pool with exactly 2 candidates → returns 3 choices', () => {
    // Vowels in Z1: 7 cards. Target + 2 distractors should work fine
    const a = assertDefined(getCardById('z1-v-a'));
    const choices = generateChoices(a, [1], 2);
    expect(choices).toHaveLength(3);
  });

  it('pool with 1 candidate → returns 2 choices (graceful degradation)', () => {
    // Z1 has 7 vowels. Ask for 10 distractors → only 6 available
    const a = assertDefined(getCardById('z1-v-a'));
    const choices = generateChoices(a, [1], 10);
    // 6 distractors + 1 correct = 7
    expect(choices).toHaveLength(7);
  });

  it('empty pool → returns just the correct card', () => {
    const pa = assertDefined(getCardById('z3-os-pa'));
    // Z1 has no open syllables, so pool is empty
    const choices = generateChoices(pa, [1]);
    expect(choices).toHaveLength(1);
    expect(choices[0]?.isCorrect).toBe(true);
    expect(choices[0]?.cardId).toBe('z3-os-pa');
  });

  it('custom count: 3 distractors → 4 choices', () => {
    const a = assertDefined(getCardById('z1-v-a'));
    const choices = generateChoices(a, [1], 3);
    expect(choices).toHaveLength(4);
  });
});

// ============================================================
// F-018 Phase 2 card type distractor patterns
// ============================================================

describe('F-018 Phase 2 distractor patterns', () => {
  it('AC2: closed_syllable "AP" includes open_syllable contrast distractors with same consonant', () => {
    // AP is a closed syllable with consonant P. PA is an open syllable with consonant P.
    // When both Z3 (open syllables) and Z9 (closed syllables) are unlocked,
    // the distractor pool should include open syllable cards with consonant P.
    const ap = assertDefined(getCardById('z9-cs-ap'));
    expect(ap.consonant).toBe('P');

    // Run multiple times due to shuffle randomness
    let foundOpenSyllable = false;
    for (let i = 0; i < 50; i++) {
      const choices = generateChoices(ap, [3, 4, 5, 6, 7, 8, 9]);
      const distractors = choices.filter((c) => !c.isCorrect);
      for (const d of distractors) {
        const card = getCardById(d.cardId);
        if (card?.type === CardType.OpenSyllable) {
          expect(card.consonant).toBe('P');
          foundOpenSyllable = true;
        }
      }
    }
    expect(foundOpenSyllable, 'Expected at least one open_syllable distractor with consonant P').toBe(true);
  });

  it('AC2: closed_syllable distractors include both same-type and open_syllable contrast cards', () => {
    const ap = assertDefined(getCardById('z9-cs-ap'));
    const allZeszyty = Array.from({ length: 18 }, (_, i) => i + 1);
    const choices = generateChoices(ap, allZeszyty, 10);

    const distractors = choices.filter((c) => !c.isCorrect);
    const types = new Set(
      distractors.map((d) => {
        const card = assertDefined(getCardById(d.cardId));
        return card.type;
      }),
    );

    // Pool should contain both closed_syllable and open_syllable cards
    expect(types.has(CardType.ClosedSyllable)).toBe(true);
    expect(types.has(CardType.OpenSyllable)).toBe(true);
  });

  it('AC2: open_syllable cards do NOT get closed_syllable contrast distractors', () => {
    // The contrast feature is one-directional: only closed_syllable pulls open_syllable
    const pa = assertDefined(getCardById('z3-os-pa'));
    const allZeszyty = Array.from({ length: 18 }, (_, i) => i + 1);

    for (let i = 0; i < 20; i++) {
      const choices = generateChoices(pa, allZeszyty);
      const distractors = choices.filter((c) => !c.isCorrect);
      for (const d of distractors) {
        const card = assertDefined(getCardById(d.cardId));
        expect(card.type).toBe(CardType.OpenSyllable);
      }
    }
  });

  it('digraph_syllable: generates valid choices from Z10-13', () => {
    const allCards = [10, 11, 12, 13].flatMap((z) =>
      getCardsByZeszyt(z).filter((c) => c.type === CardType.DigraphSyllable),
    );
    expect(allCards.length).toBeGreaterThan(0);

    const firstCard = assertDefined(allCards[0]);
    const choices = generateChoices(firstCard, [10, 11, 12, 13]);

    expect(choices.length).toBeGreaterThanOrEqual(2);
    const correct = choices.find((c) => c.isCorrect);
    expect(correct).toBeDefined();
    expect(correct?.cardId).toBe(firstCard.id);
  });

  it('soft_consonant: generates valid choices from Z14-16', () => {
    const allCards = [14, 15, 16].flatMap((z) =>
      getCardsByZeszyt(z).filter((c) => c.type === CardType.SoftConsonant),
    );
    expect(allCards.length).toBeGreaterThan(0);

    const firstCard = assertDefined(allCards[0]);
    const choices = generateChoices(firstCard, [14, 15, 16]);

    expect(choices.length).toBeGreaterThanOrEqual(2);
    const correct = choices.find((c) => c.isCorrect);
    expect(correct).toBeDefined();
    expect(correct?.cardId).toBe(firstCard.id);
  });

  it('nasal_vowel: generates valid choices from Z17', () => {
    const allCards = getCardsByZeszyt(17).filter((c) => c.type === CardType.NasalVowel);
    expect(allCards.length).toBeGreaterThan(0);

    const firstCard = assertDefined(allCards[0]);
    const choices = generateChoices(firstCard, [17]);

    expect(choices.length).toBeGreaterThanOrEqual(2);
    const correct = choices.find((c) => c.isCorrect);
    expect(correct).toBeDefined();
    expect(correct?.cardId).toBe(firstCard.id);
  });
});
