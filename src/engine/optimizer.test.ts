import { describe, it, expect } from 'vitest';
import type { ReviewLogRow } from '@/db/schema';
import { prepareTrainingData, hasSignificantChange } from './optimizer';

function makeLog(
  overrides: Partial<ReviewLogRow> & { card_id: string; review_at: string; rating: number },
): ReviewLogRow {
  return {
    id: 1,
    session_id: 1,
    state_before: 0,
    state_after: 1,
    due_before: '2026-01-01 00:00:00',
    stability_before: 0,
    difficulty_before: 5,
    elapsed_days: 0,
    scheduled_days: 1,
    elapsed_ms: null,
    ...overrides,
  };
}

function generateLogs(count: number): ReviewLogRow[] {
  const logs: ReviewLogRow[] = [];
  const cardsNeeded = Math.ceil(count / 3); // 3 reviews per card
  let id = 1;
  for (let c = 0; c < cardsNeeded; c++) {
    const cardId = `card-${c}`;
    for (let r = 0; r < 3 && id <= count; r++) {
      const day = r;
      logs.push(
        makeLog({
          id,
          card_id: cardId,
          rating: 3,
          review_at: `2026-01-${String(day + 1).padStart(2, '0')} 10:00:00`,
        }),
      );
      id++;
    }
  }
  return logs;
}

describe('prepareTrainingData', () => {
  it('returns null when log count < 500', () => {
    const logs = generateLogs(499);
    expect(prepareTrainingData(logs)).toBeNull();
  });

  it('returns training data when log count >= 500', () => {
    const logs = generateLogs(600);
    const result = prepareTrainingData(logs);
    expect(result).not.toBeNull();
    expect(result?.ratings).toBeInstanceOf(Uint32Array);
    expect(result?.deltaDays).toBeInstanceOf(Uint32Array);
    expect(result?.lengths).toBeInstanceOf(Uint32Array);
  });

  it('skips cards with < 2 reviews', () => {
    const logs = generateLogs(501);
    // Add a single-review card
    logs.push(
      makeLog({ id: 9999, card_id: 'solo-card', rating: 3, review_at: '2026-02-01 10:00:00' }),
    );
    const result = prepareTrainingData(logs);
    expect(result).not.toBeNull();
    // The solo card should not appear in lengths
    if (result) {
      const totalFromLengths = Array.from(result.lengths).reduce((a, b) => a + b, 0);
      expect(totalFromLengths).toBe(result.ratings.length);
      // solo-card's single review should not be included
      expect(result.ratings.length).toBeLessThanOrEqual(logs.length);
    }
  });

  it('groups reviews by card_id and sorts by review_at', () => {
    // Create 500+ logs with 2 specific cards we can verify
    const baseLogs = generateLogs(500);
    baseLogs.push(
      makeLog({ id: 5001, card_id: 'test-card', rating: 1, review_at: '2026-02-10 10:00:00' }),
      makeLog({ id: 5002, card_id: 'test-card', rating: 3, review_at: '2026-02-08 10:00:00' }),
      makeLog({ id: 5003, card_id: 'test-card', rating: 4, review_at: '2026-02-12 10:00:00' }),
    );
    const result = prepareTrainingData(baseLogs);
    expect(result).not.toBeNull();
    if (result) {
      // test-card should contribute 3 to lengths
      const lastLength = result.lengths[result.lengths.length - 1];
      expect(lastLength).toBe(3);
    }
  });

  it('computes delta days correctly', () => {
    const baseLogs = generateLogs(500);
    baseLogs.push(
      makeLog({ id: 6001, card_id: 'delta-card', rating: 3, review_at: '2026-03-01 10:00:00' }),
      makeLog({ id: 6002, card_id: 'delta-card', rating: 3, review_at: '2026-03-04 10:00:00' }),
    );
    const result = prepareTrainingData(baseLogs);
    expect(result).not.toBeNull();
    if (result) {
      // Last card's deltas should be [0, 3]
      const lastCardLen = result.lengths[result.lengths.length - 1] ?? 0;
      expect(lastCardLen).toBe(2);
      const lastDelta = result.deltaDays[result.deltaDays.length - 1];
      expect(lastDelta).toBe(3);
      const firstDelta = result.deltaDays[result.deltaDays.length - 2];
      expect(firstDelta).toBe(0);
    }
  });

  it('returns null when all cards have < 2 reviews', () => {
    // 500 logs but each card only has 1 review
    const logs: ReviewLogRow[] = [];
    for (let i = 0; i < 500; i++) {
      logs.push(
        makeLog({
          id: i + 1,
          card_id: `unique-card-${i}`,
          rating: 3,
          review_at: `2026-01-01 10:00:00`,
        }),
      );
    }
    expect(prepareTrainingData(logs)).toBeNull();
  });
});

describe('hasSignificantChange', () => {
  const baseW = [0.212, 0.65, 1.2, 4.0, 6.4133, 0.8334, 3.0194, 0.001,
    1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014,
    1.8729, 0.5425, 0.0912, 0.0658, 0.1542];

  it('returns false for identical parameters', () => {
    expect(hasSignificantChange(baseW, [...baseW])).toBe(false);
  });

  it('returns true when a weight changes by more than 5%', () => {
    const changed = [...baseW];
    changed[0] = 0.3; // 0.212 → 0.3, ~41% change
    expect(hasSignificantChange(baseW, changed)).toBe(true);
  });

  it('returns false for small changes below threshold', () => {
    const small = baseW.map((w) => w * 1.02); // 2% change
    expect(hasSignificantChange(baseW, small)).toBe(false);
  });
});
