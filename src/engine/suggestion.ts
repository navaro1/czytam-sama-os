// ---------------------------------------------------------------------------
// Offline activity suggestion generator — pure logic, no React
// ---------------------------------------------------------------------------

import type { CompletedCard } from './session';
import type { CurriculumCard } from '@/types';
import { CardType } from '@/types';
import { getCardById } from '@/data/curriculum';
import { OFFLINE_SUGGESTIONS } from '@/data/messages';

const SYLLABLE_TYPES: ReadonlySet<string> = new Set([
  CardType.Vowel,
  CardType.OpenSyllable,
  CardType.ClosedSyllable,
  CardType.DigraphSyllable,
  CardType.VowelCombo,
]);

export function generateOfflineSuggestion(
  completedCards: readonly CompletedCard[],
): string {
  if (completedCards.length === 0) {
    return OFFLINE_SUGGESTIONS.fallback;
  }

  // Map card IDs to curriculum cards, filter to syllable-like types
  const curriculumCards: CurriculumCard[] = [];
  for (const cc of completedCards) {
    const card = getCardById(cc.curriculumCardId);
    if (card) curriculumCards.push(card);
  }

  // Prefer syllable/vowel types for suggestions
  const syllableCards = curriculumCards.filter((c) => SYLLABLE_TYPES.has(c.type));
  const pool = syllableCards.length > 0 ? syllableCards : curriculumCards;

  // Pick up to 3 unique frontText values
  const seen = new Set<string>();
  const picked: string[] = [];
  for (const card of pool) {
    if (!seen.has(card.frontText) && picked.length < 3) {
      seen.add(card.frontText);
      picked.push(card.frontText);
    }
  }

  if (picked.length === 0) {
    return OFFLINE_SUGGESTIONS.fallback;
  }

  const syllablesStr = picked.join(', ');
  const templates = OFFLINE_SUGGESTIONS.templates;
  const idx = Math.floor(Math.random() * templates.length);
  const template = templates[idx];
  return template ? template(syllablesStr) : OFFLINE_SUGGESTIONS.fallback;
}
