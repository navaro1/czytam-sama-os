// ---------------------------------------------------------------------------
// Intra-Session Spacing — F-019
// ---------------------------------------------------------------------------

import type { SessionCard } from '@/types';
import { SessionCardSource } from '@/types';

/**
 * Build interleaved session queue from review and new card IDs.
 *
 * Interleaving rules (from spec F-019):
 * - R1: 2–3 review cards between consecutive new cards (ample reviews)
 * - R2: Echo of a new card placed 2–3 positions after its first showing
 * - R3: Min 1 card between new cards when reviews are scarce
 * - R5: Never two new cards adjacent
 * - R7: Last card is review or echo (end-on-success)
 */
export function buildSessionQueue(
  reviewCardIds: readonly string[],
  newCardIds: readonly string[],
): SessionCard[] {
  if (newCardIds.length === 0) {
    return reviewCardIds.map(id => ({ curriculumCardId: id, source: SessionCardSource.Review }));
  }

  const result: SessionCard[] = [];
  let reviewIdx = 0;

  // Warmup: start with 1 review card when reviews are ample
  const hasAmpleReviews = reviewCardIds.length > newCardIds.length * 2;
  if (hasAmpleReviews) {
    const warmup = reviewCardIds[reviewIdx];
    if (warmup !== undefined) {
      result.push({ curriculumCardId: warmup, source: SessionCardSource.Review });
      reviewIdx++;
    }
  }

  for (const newId of newCardIds) {
    // Place the new card
    result.push({ curriculumCardId: newId, source: SessionCardSource.New });

    // Add up to 2 review spacers
    const spacersAdded: number[] = [];
    for (let s = 0; s < 2; s++) {
      const review = reviewCardIds[reviewIdx];
      if (review !== undefined) {
        result.push({ curriculumCardId: review, source: SessionCardSource.Review });
        reviewIdx++;
        spacersAdded.push(s);
      }
    }

    // Place echo INLINE — immediately after spacers (2-3 positions from new card)
    result.push({ curriculumCardId: newId, source: SessionCardSource.Echo });
  }

  // Append remaining review cards
  while (reviewIdx < reviewCardIds.length) {
    const id = reviewCardIds[reviewIdx];
    if (id !== undefined) {
      result.push({ curriculumCardId: id, source: SessionCardSource.Review });
    }
    reviewIdx++;
  }

  // R7: ensure last card is review or echo (end-on-success)
  const lastIdx = result.length - 1;
  const last = result[lastIdx];
  if (last && last.source === SessionCardSource.New) {
    for (let i = lastIdx - 1; i >= 0; i--) {
      const candidate = result[i];
      if (candidate && candidate.source !== SessionCardSource.New) {
        result[lastIdx] = candidate;
        result[i] = last;
        break;
      }
    }
  }

  return result;
}
