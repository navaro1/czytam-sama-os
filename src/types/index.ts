import type { Card } from 'ts-fsrs';

export const CardType = {
  Vowel: 'vowel',
  Onomatopoeia: 'onomatopoeia',
  GlobalWord: 'global_word',
  OpenSyllable: 'open_syllable',
  VowelCombo: 'vowel_combo',
  Word: 'word',
  ClosedSyllable: 'closed_syllable',
  DigraphSyllable: 'digraph_syllable',
  SoftConsonant: 'soft_consonant',
  NasalVowel: 'nasal_vowel',
  Sentence: 'sentence',
} as const;

export type CardType = (typeof CardType)[keyof typeof CardType];

export interface CurriculumCard {
  readonly id: string;
  readonly zeszyt: number;
  readonly stage: number;
  readonly type: CardType;
  readonly frontText: string;
  readonly position: number;
  readonly consonant?: string;
  readonly isOpen?: boolean;
  readonly gestDescription?: string;
  readonly audioUrl?: string;
}

export interface Zeszyt {
  readonly number: number;
  readonly stage: number;
  readonly title: string;
  readonly consonants?: readonly string[];
  readonly cards: readonly CurriculumCard[];
}

export type TeachingPhase = 'powtarzanie' | 'rozumienie' | 'nazywanie';

export type AppRating = 'nie' | 'tak' | 'łatwe';

export interface ScheduledCard {
  readonly curriculumCardId: string;
  readonly fsrsCard: Card;
}

export const SessionCardSource = {
  Review: 'review',
  New: 'new',
  Echo: 'echo',
} as const;
export type SessionCardSource = (typeof SessionCardSource)[keyof typeof SessionCardSource];

export interface SessionCard {
  readonly curriculumCardId: string;
  readonly source: SessionCardSource;
}

export interface RozumienieChoice {
  readonly cardId: string;
  readonly text: string;
  readonly isCorrect: boolean;
}

export interface UserProfile {
  readonly id: string;
  readonly name: string;
  readonly createdAt: string;
}

export type { Card };
