import type { CurriculumCard, RozumienieChoice } from '@/types';
import { CardType } from '@/types';
import { getCardsByZeszyt, getPairedConsonant } from '@/data/curriculum';

function isContrastCard(card: CurriculumCard, candidate: CurriculumCard): boolean {
  return (
    card.type === CardType.ClosedSyllable &&
    candidate.type === CardType.OpenSyllable &&
    card.consonant !== undefined &&
    candidate.consonant === card.consonant
  );
}

function isPairedConsonantCard(
  card: CurriculumCard,
  candidate: CurriculumCard,
  pairedConsonant: string,
): boolean {
  return (
    candidate.consonant === pairedConsonant &&
    candidate.type === card.type
  );
}

function getDistractorPool(
  card: CurriculumCard,
  unlockedZeszyty: readonly number[],
): { sameType: CurriculumCard[]; contrast: CurriculumCard[]; paired: CurriculumCard[] } {
  const sameType: CurriculumCard[] = [];
  const contrast: CurriculumCard[] = [];
  const paired: CurriculumCard[] = [];

  const pairedConsonant = card.consonant
    ? getPairedConsonant(card.consonant)
    : undefined;

  for (const zeszytNum of unlockedZeszyty) {
    for (const candidate of getCardsByZeszyt(zeszytNum)) {
      if (candidate.id === card.id) continue;

      if (pairedConsonant && isPairedConsonantCard(card, candidate, pairedConsonant)) {
        paired.push(candidate);
      } else if (candidate.type === card.type) {
        sameType.push(candidate);
      } else if (isContrastCard(card, candidate)) {
        contrast.push(candidate);
      }
    }
  }
  return { sameType, contrast, paired };
}

function shuffleArray<T>(arr: readonly T[]): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a !== undefined && b !== undefined) {
      result[i] = b;
      result[j] = a;
    }
  }
  return result;
}

/** Pick the best paired-consonant distractor: prefer same vowel, then any. */
function pickBestPairedCard(
  card: CurriculumCard,
  pairedCards: CurriculumCard[],
): CurriculumCard | undefined {
  if (pairedCards.length === 0) return undefined;

  // Try to find a card with the same vowel (e.g., PA → MA)
  if (card.consonant && card.frontText) {
    const vowelPart = card.isOpen
      ? card.frontText.slice(card.consonant.length)
      : card.frontText.slice(0, card.frontText.length - card.consonant.length);

    const sameVowel = pairedCards.find((c) => {
      if (!c.consonant) return false;
      const candidateVowel = c.isOpen
        ? c.frontText.slice(c.consonant.length)
        : c.frontText.slice(0, c.frontText.length - c.consonant.length);
      return candidateVowel === vowelPart;
    });

    if (sameVowel) return sameVowel;
  }

  // Fall back to random paired card
  return pairedCards[Math.floor(Math.random() * pairedCards.length)];
}

export function generateChoices(
  card: CurriculumCard,
  unlockedZeszyty: readonly number[],
  count: number = 2,
): RozumienieChoice[] {
  if (card.type === CardType.Sentence) {
    throw new Error('Sentence cards skip Rozumienie phase');
  }

  const { sameType, contrast, paired } = getDistractorPool(card, unlockedZeszyty);

  const distractors: CurriculumCard[] = [];

  // 1. Guarantee a paired consonant distractor when available (highest priority)
  const pairedCard = pickBestPairedCard(card, paired);
  if (pairedCard) {
    distractors.push(pairedCard);
  }

  // 2. Guarantee a contrast card when available (open/closed contrast)
  if (distractors.length < count && contrast.length > 0) {
    const shuffledContrast = shuffleArray(contrast);
    distractors.push(shuffledContrast[0] as CurriculumCard);
  }

  // 3. Fill remaining from the combined pool (excluding already-picked cards)
  if (distractors.length < count) {
    const usedIds = new Set(distractors.map((d) => d.id));
    const remaining = [...sameType, ...paired, ...contrast].filter(
      (c) => !usedIds.has(c.id),
    );
    const shuffledRemaining = shuffleArray(remaining);
    distractors.push(...shuffledRemaining.slice(0, count - distractors.length));
  }

  const choices: RozumienieChoice[] = [
    { cardId: card.id, text: card.frontText, isCorrect: true },
    ...distractors.map((d) => ({
      cardId: d.id,
      text: d.frontText,
      isCorrect: false,
    })),
  ];

  return shuffleArray(choices);
}
