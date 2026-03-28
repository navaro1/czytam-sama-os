import { CardType } from '@/types';

export interface CardFontStyle {
  readonly fontSize: number;
  readonly fontWeight: number;
}

const cardFontSizeMap: Record<CardType, CardFontStyle> = {
  [CardType.Vowel]: { fontSize: 120, fontWeight: 700 },
  [CardType.OpenSyllable]: { fontSize: 96, fontWeight: 700 },
  [CardType.ClosedSyllable]: { fontSize: 96, fontWeight: 700 },
  [CardType.DigraphSyllable]: { fontSize: 96, fontWeight: 700 },
  [CardType.SoftConsonant]: { fontSize: 96, fontWeight: 700 },
  [CardType.NasalVowel]: { fontSize: 96, fontWeight: 700 },
  [CardType.Word]: { fontSize: 64, fontWeight: 700 },
  [CardType.GlobalWord]: { fontSize: 64, fontWeight: 700 },
  [CardType.Onomatopoeia]: { fontSize: 64, fontWeight: 700 },
  [CardType.VowelCombo]: { fontSize: 64, fontWeight: 700 },
  [CardType.Sentence]: { fontSize: 44, fontWeight: 600 },
};

export function getCardFontSize(type: CardType): CardFontStyle {
  return cardFontSizeMap[type];
}
