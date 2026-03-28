import { CardType } from '@/types';
import type { CurriculumCard } from '@/types';

export const VOWEL_PARADIGM = ['A', 'E', 'I', 'O', 'U', 'Ó', 'Y'] as const;
export const DIGRAPH_VOWEL_PARADIGM = ['A', 'E', 'I', 'O', 'U', 'Y'] as const;

const TYPE_PREFIX: Record<string, string> = {
  [CardType.Vowel]: 'v',
  [CardType.Onomatopoeia]: 'on',
  [CardType.GlobalWord]: 'gw',
  [CardType.OpenSyllable]: 'os',
  [CardType.VowelCombo]: 'vc',
  [CardType.Word]: 'w',
  [CardType.ClosedSyllable]: 'cs',
  [CardType.DigraphSyllable]: 'ds',
  [CardType.SoftConsonant]: 'sc',
  [CardType.NasalVowel]: 'nv',
  [CardType.Sentence]: 's',
};

export function normalizeForId(text: string): string {
  return text
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/\./g, '');
}

export function cardId(zeszyt: number, type: string, text: string): string {
  const prefix = TYPE_PREFIX[type] ?? type;
  return `z${zeszyt}-${prefix}-${normalizeForId(text)}`;
}

interface OpenSyllableParams {
  readonly consonant: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly vowels?: readonly string[];
}

export function makeOpenSyllables({
  consonant,
  zeszyt,
  stage,
  startPosition,
  vowels = VOWEL_PARADIGM,
}: OpenSyllableParams): readonly CurriculumCard[] {
  return vowels.map((vowel, i): CurriculumCard => {
    const frontText = `${consonant}${vowel}`;
    return {
      id: cardId(zeszyt, CardType.OpenSyllable, frontText),
      zeszyt,
      stage,
      type: CardType.OpenSyllable,
      frontText,
      position: startPosition + i,
      consonant,
      isOpen: true,
    };
  });
}

interface ClosedSyllableParams {
  readonly consonant: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly vowels?: readonly string[];
}

export function makeClosedSyllables({
  consonant,
  zeszyt,
  stage,
  startPosition,
  vowels = VOWEL_PARADIGM,
}: ClosedSyllableParams): readonly CurriculumCard[] {
  return vowels.map((vowel, i): CurriculumCard => {
    const frontText = `${vowel}${consonant}`;
    return {
      id: cardId(zeszyt, CardType.ClosedSyllable, frontText),
      zeszyt,
      stage,
      type: CardType.ClosedSyllable,
      frontText,
      position: startPosition + i,
      consonant,
      isOpen: false,
    };
  });
}

interface DigraphOpenParams {
  readonly consonant: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly vowels?: readonly string[];
}

export function makeDigraphOpenSyllables({
  consonant,
  zeszyt,
  stage,
  startPosition,
  vowels = DIGRAPH_VOWEL_PARADIGM,
}: DigraphOpenParams): readonly CurriculumCard[] {
  return vowels.map((vowel, i): CurriculumCard => {
    const frontText = `${consonant}${vowel}`;
    return {
      id: cardId(zeszyt, CardType.DigraphSyllable, frontText),
      zeszyt,
      stage,
      type: CardType.DigraphSyllable,
      frontText,
      position: startPosition + i,
      consonant,
      isOpen: true,
    };
  });
}

interface DigraphClosedParams {
  readonly consonant: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly vowels?: readonly string[];
}

export function makeDigraphClosedSyllables({
  consonant,
  zeszyt,
  stage,
  startPosition,
  vowels = DIGRAPH_VOWEL_PARADIGM,
}: DigraphClosedParams): readonly CurriculumCard[] {
  return vowels.map((vowel, i): CurriculumCard => {
    const frontText = `${vowel}${consonant}`;
    return {
      id: cardId(zeszyt, CardType.DigraphSyllable, frontText),
      zeszyt,
      stage,
      type: CardType.DigraphSyllable,
      frontText,
      position: startPosition + i,
      consonant,
      isOpen: false,
    };
  });
}

interface SoftConsonantParams {
  readonly consonant: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly syllables: readonly string[];
  readonly isOpen: boolean;
}

export function makeSoftConsonantCards({
  consonant,
  zeszyt,
  stage,
  startPosition,
  syllables,
  isOpen,
}: SoftConsonantParams): readonly CurriculumCard[] {
  return syllables.map((frontText, i): CurriculumCard => ({
    id: cardId(zeszyt, CardType.SoftConsonant, frontText),
    zeszyt,
    stage,
    type: CardType.SoftConsonant,
    frontText,
    position: startPosition + i,
    consonant,
    isOpen,
  }));
}

interface NasalVowelParams {
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
  readonly syllables: readonly string[];
}

export function makeNasalVowelCards({
  zeszyt,
  stage,
  startPosition,
  syllables,
}: NasalVowelParams): readonly CurriculumCard[] {
  return syllables.map((frontText, i): CurriculumCard => ({
    id: cardId(zeszyt, CardType.NasalVowel, frontText),
    zeszyt,
    stage,
    type: CardType.NasalVowel,
    frontText,
    position: startPosition + i,
  }));
}

interface WordCardParams {
  readonly words: readonly string[];
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
}

export function makeWordCards({
  words,
  zeszyt,
  stage,
  startPosition,
}: WordCardParams): readonly CurriculumCard[] {
  return words.map((frontText, i): CurriculumCard => ({
    id: cardId(zeszyt, CardType.Word, frontText),
    zeszyt,
    stage,
    type: CardType.Word,
    frontText,
    position: startPosition + i,
  }));
}

interface SentenceCardParams {
  readonly sentences: readonly string[];
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
}

export function makeSentenceCards({
  sentences,
  zeszyt,
  stage,
  startPosition,
}: SentenceCardParams): readonly CurriculumCard[] {
  return sentences.map((frontText, i): CurriculumCard => ({
    id: cardId(zeszyt, CardType.Sentence, frontText),
    zeszyt,
    stage,
    type: CardType.Sentence,
    frontText,
    position: startPosition + i,
  }));
}

interface VowelComboParams {
  readonly combos: readonly string[];
  readonly zeszyt: number;
  readonly stage: number;
  readonly startPosition: number;
}

export function makeVowelComboCards({
  combos,
  zeszyt,
  stage,
  startPosition,
}: VowelComboParams): readonly CurriculumCard[] {
  return combos.map((frontText, i): CurriculumCard => ({
    id: cardId(zeszyt, CardType.VowelCombo, frontText),
    zeszyt,
    stage,
    type: CardType.VowelCombo,
    frontText,
    position: startPosition + i,
  }));
}
