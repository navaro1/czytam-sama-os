// ---------------------------------------------------------------------------
// Curriculum Progression and Gating (F-008)
// Pure logic + async orchestration for zeszyt readiness
// ---------------------------------------------------------------------------

import { State } from 'ts-fsrs';
import type { CurriculumCard } from '@/types';
import type { CardStateRow } from '@/db/schema';
import { getCardStatesForCardIds, getUnlockedZeszyty, updateZeszytProgress } from '@/db';
import { getCardsByZeszyt } from '@/data/curriculum';
import { PROGRESSION } from '@/data/messages';

// ---- Constants ----

export const GRADUATED_THRESHOLD = 80;
export const STABILITY_THRESHOLD = 5.0;

// ---- Types ----

export interface ZeszytReadiness {
  readonly zeszytNumber: number;
  readonly totalCards: number;
  readonly graduatedCount: number;
  readonly graduatedPercent: number;
  readonly avgStability: number;
  readonly isReady: boolean;
}

export interface ProgressionSuggestion {
  readonly nextZeszytNumber: number;
  readonly message: string;
}

// ---- Pure functions ----

export function computeZeszytReadiness(
  curriculumCards: readonly CurriculumCard[],
  cardStateRows: readonly CardStateRow[],
  zeszytNumber: number,
): ZeszytReadiness {
  const totalCards = curriculumCards.length;

  if (totalCards === 0) {
    return {
      zeszytNumber,
      totalCards: 0,
      graduatedCount: 0,
      graduatedPercent: 0,
      avgStability: 0,
      isReady: false,
    };
  }

  const statesByCardId = new Map<string, CardStateRow>();
  for (const row of cardStateRows) {
    statesByCardId.set(row.card_id, row);
  }

  let graduatedCount = 0;
  let stabilitySum = 0;

  for (const card of curriculumCards) {
    const state = statesByCardId.get(card.id);
    if (state && state.state === State.Review) {
      graduatedCount++;
      stabilitySum += state.stability;
    }
  }

  const graduatedPercent = (graduatedCount / totalCards) * 100;
  const avgStability = graduatedCount > 0 ? stabilitySum / graduatedCount : 0;
  const isReady = graduatedPercent >= GRADUATED_THRESHOLD && avgStability >= STABILITY_THRESHOLD;

  return {
    zeszytNumber,
    totalCards,
    graduatedCount,
    graduatedPercent,
    avgStability,
    isReady,
  };
}

export function shouldSuggestUnlock(
  readiness: ZeszytReadiness,
  highestUnlockedZeszyt: number,
): { nextZeszytNumber: number } | null {
  if (readiness.zeszytNumber !== highestUnlockedZeszyt) return null;
  if (!readiness.isReady) return null;
  const next = highestUnlockedZeszyt + 1;
  if (next > 18) return null;
  return { nextZeszytNumber: next };
}

// ---- Async orchestration ----

export async function checkZeszytReadiness(zeszytNumber: number): Promise<ZeszytReadiness> {
  const curriculumCards = getCardsByZeszyt(zeszytNumber);
  const cardIds = curriculumCards.map((c) => c.id);
  const cardStateRows = await getCardStatesForCardIds(cardIds);
  const readiness = computeZeszytReadiness(curriculumCards, cardStateRows, zeszytNumber);
  await updateZeszytProgress(zeszytNumber, readiness.graduatedPercent, readiness.avgStability);
  return readiness;
}

export async function checkProgressionSuggestion(
  childName: string,
): Promise<ProgressionSuggestion | null> {
  const unlocked = await getUnlockedZeszyty();
  if (unlocked.length === 0) return null;

  let highest = 0;
  for (const row of unlocked) {
    if (row.zeszyt_number > highest) {
      highest = row.zeszyt_number;
    }
  }

  const readiness = await checkZeszytReadiness(highest);
  const suggestion = shouldSuggestUnlock(readiness, highest);

  if (!suggestion) return null;

  return {
    nextZeszytNumber: suggestion.nextZeszytNumber,
    message: PROGRESSION.readinessMessage(childName, suggestion.nextZeszytNumber),
  };
}
