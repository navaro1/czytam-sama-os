// ---------------------------------------------------------------------------
// FSRS parameter optimization — pure data transformation
// ---------------------------------------------------------------------------

import type { ReviewLogRow } from '@/db/schema';

const MIN_REVIEWS_FOR_OPTIMIZATION = 500;
const SIGNIFICANT_CHANGE_THRESHOLD = 0.05;
const MS_PER_DAY = 86_400_000;

export interface TrainingData {
  readonly ratings: Uint32Array;
  readonly deltaDays: Uint32Array;
  readonly lengths: Uint32Array;
}

/**
 * Transform review logs into the format expected by fsrs-browser's computeParameters.
 *
 * Groups reviews by card_id, sorts by review_at, computes inter-review day deltas.
 * Cards with fewer than 2 reviews are skipped.
 * Returns null if total log count is below the minimum threshold.
 */
export function prepareTrainingData(logs: readonly ReviewLogRow[]): TrainingData | null {
  if (logs.length < MIN_REVIEWS_FOR_OPTIMIZATION) return null;

  // Group by card_id
  const byCard = new Map<string, ReviewLogRow[]>();
  for (const log of logs) {
    const existing = byCard.get(log.card_id);
    if (existing) {
      existing.push(log);
    } else {
      byCard.set(log.card_id, [log]);
    }
  }

  // Build flat arrays: ratings, delta_ts (days between reviews), lengths (reviews per card)
  const allRatings: number[] = [];
  const allDeltas: number[] = [];
  const cardLengths: number[] = [];

  for (const [, cardLogs] of byCard) {
    if (cardLogs.length < 2) continue;

    // Sort by review_at ascending
    cardLogs.sort((a, b) => a.review_at.localeCompare(b.review_at));

    const ratings: number[] = [];
    const deltas: number[] = [];

    for (let i = 0; i < cardLogs.length; i++) {
      const log = cardLogs[i];
      if (!log) continue;

      ratings.push(log.rating);

      if (i === 0) {
        deltas.push(0);
      } else {
        const prev = cardLogs[i - 1];
        if (!prev) {
          deltas.push(0);
          continue;
        }
        const prevDate = parseReviewDate(prev.review_at);
        const currDate = parseReviewDate(log.review_at);
        const daysDelta = Math.max(0, Math.round((currDate.getTime() - prevDate.getTime()) / MS_PER_DAY));
        deltas.push(daysDelta);
      }
    }

    allRatings.push(...ratings);
    allDeltas.push(...deltas);
    cardLengths.push(ratings.length);
  }

  if (cardLengths.length === 0) return null;

  return {
    ratings: new Uint32Array(allRatings),
    deltaDays: new Uint32Array(allDeltas),
    lengths: new Uint32Array(cardLengths),
  };
}

/**
 * Check whether new parameters differ significantly from old ones.
 * Returns true if any weight differs by more than 5% (relative).
 */
export function hasSignificantChange(oldW: readonly number[], newW: readonly number[]): boolean {
  const len = Math.min(oldW.length, newW.length);
  for (let i = 0; i < len; i++) {
    const o = oldW[i] ?? 0;
    const n = newW[i] ?? 0;
    const denom = Math.abs(o) > 0.001 ? Math.abs(o) : 1;
    if (Math.abs(n - o) / denom > SIGNIFICANT_CHANGE_THRESHOLD) {
      return true;
    }
  }
  return false;
}

function parseReviewDate(s: string): Date {
  const normalized = s.includes('T') ? s : s.replace(' ', 'T') + 'Z';
  return new Date(normalized);
}
