import { describe, it, expect } from 'vitest';
import type { SessionRow, CardStateRow, ReviewLogRow } from '@/db/schema';
import type { CurriculumCard } from '@/types';
import {
  formatPolishDate,
  computeSessionStats,
  computeProgressTrend,
  findDifficultCards,
  findStuckCards,
  computeStreakForDashboard,
} from './dashboard';

// ---- Factories ----

function makeSession(overrides: Partial<SessionRow> = {}): SessionRow {
  return {
    id: 1,
    started_at: '2025-01-15 10:00:00',
    ended_at: '2025-01-15 10:05:00',
    new_cards_count: 2,
    review_cards_count: 5,
    total_cards: 7,
    correct_count: 5,
    status: 'completed',
    sticker_earned: 1,
    created_at: '2025-01-15 10:00:00',
    ...overrides,
  };
}

function makeReviewLog(overrides: Partial<ReviewLogRow> = {}): ReviewLogRow {
  return {
    id: 1,
    card_id: 'z1-vowel-A',
    session_id: 1,
    rating: 3,
    state_before: 0,
    state_after: 2,
    due_before: '2025-01-15 10:00:00',
    stability_before: 0,
    difficulty_before: 5,
    elapsed_days: 0,
    scheduled_days: 1,
    elapsed_ms: null,
    review_at: '2025-01-15 10:01:00',
    ...overrides,
  };
}

function makeCardState(overrides: Partial<CardStateRow> = {}): CardStateRow {
  return {
    id: 1,
    card_id: 'z1-vowel-A',
    due: '2025-01-16 10:00:00',
    stability: 0.5,
    difficulty: 7,
    elapsed_days: 0,
    scheduled_days: 1,
    learning_steps: 0,
    reps: 3,
    lapses: 2,
    state: 1,
    last_review: '2025-01-15 10:00:00',
    created_at: '2025-01-15 10:00:00',
    suspended: 0,
    ...overrides,
  };
}

function makeCurriculumCard(overrides: Partial<CurriculumCard> = {}): CurriculumCard {
  return {
    id: 'z1-vowel-A',
    zeszyt: 1,
    stage: 1,
    type: 'vowel',
    frontText: 'A',
    position: 1,
    ...overrides,
  };
}

// ---- Tests ----

describe('formatPolishDate', () => {
  it('formats ISO date correctly', () => {
    expect(formatPolishDate('2025-01-15 10:00:00')).toBe('15 sty');
  });

  it('formats T-separated ISO date', () => {
    expect(formatPolishDate('2025-06-03T14:30:00Z')).toBe('3 cze');
  });

  it('returns original string for invalid date', () => {
    expect(formatPolishDate('not-a-date')).toBe('not-a-date');
  });
});

describe('computeSessionStats', () => {
  it('computes correct values', () => {
    const sessions = [makeSession()];
    const stats = computeSessionStats(sessions);
    expect(stats).toHaveLength(1);
    const first = stats[0];
    expect(first).toBeDefined();
    expect(first?.durationMinutes).toBe(5);
    expect(first?.totalCards).toBe(7);
    expect(first?.correctPercent).toBe(71);
    expect(first?.date).toBe('15 sty');
  });

  it('returns empty array for empty input', () => {
    expect(computeSessionStats([])).toEqual([]);
  });

  it('handles zero total cards without division by zero', () => {
    const sessions = [makeSession({ total_cards: 0, correct_count: 0 })];
    const stats = computeSessionStats(sessions);
    expect(stats[0]?.correctPercent).toBe(0);
  });

  it('handles null ended_at', () => {
    const sessions = [makeSession({ ended_at: null })];
    const stats = computeSessionStats(sessions);
    expect(stats[0]?.durationMinutes).toBe(0);
  });
});

describe('computeProgressTrend', () => {
  it('computes cumulative unique card count', () => {
    const logs = [
      makeReviewLog({ card_id: 'c1', review_at: '2025-01-15 10:00:00', state_after: 2 }),
      makeReviewLog({ card_id: 'c2', review_at: '2025-01-15 11:00:00', state_after: 2 }),
      makeReviewLog({ card_id: 'c3', review_at: '2025-01-16 10:00:00', state_after: 2 }),
    ];
    const points = computeProgressTrend(logs);
    expect(points).toHaveLength(2);
    expect(points[0]?.cumulativeCards).toBe(2);
    expect(points[1]?.cumulativeCards).toBe(3);
  });

  it('returns empty for empty input', () => {
    expect(computeProgressTrend([])).toEqual([]);
  });

  it('deduplicates same card across days', () => {
    const logs = [
      makeReviewLog({ card_id: 'c1', review_at: '2025-01-15 10:00:00', state_after: 2 }),
      makeReviewLog({ card_id: 'c1', review_at: '2025-01-16 10:00:00', state_after: 2 }),
    ];
    const points = computeProgressTrend(logs);
    expect(points).toHaveLength(2);
    expect(points[0]?.cumulativeCards).toBe(1);
    expect(points[1]?.cumulativeCards).toBe(1);
  });

  it('ignores logs that did not reach Review state', () => {
    const logs = [
      makeReviewLog({ card_id: 'c1', review_at: '2025-01-15 10:00:00', state_after: 1 }),
    ];
    expect(computeProgressTrend(logs)).toEqual([]);
  });
});

describe('findDifficultCards', () => {
  it('returns cards sorted by stability with curriculum data', () => {
    const cardStates = [
      makeCardState({ card_id: 'z1-vowel-A', stability: 0.3, lapses: 4 }),
      makeCardState({ card_id: 'z1-vowel-E', stability: 0.8, lapses: 2 }),
    ];
    const currMap = new Map<string, CurriculumCard>();
    currMap.set('z1-vowel-A', makeCurriculumCard({ id: 'z1-vowel-A', frontText: 'A' }));
    currMap.set('z1-vowel-E', makeCurriculumCard({ id: 'z1-vowel-E', frontText: 'E' }));

    const result = findDifficultCards(cardStates, currMap);
    expect(result).toHaveLength(2);
    expect(result[0]?.frontText).toBe('A');
    expect(result[0]?.stability).toBe(0.3);
    expect(result[1]?.frontText).toBe('E');
  });

  it('returns empty array for empty input', () => {
    expect(findDifficultCards([], new Map())).toEqual([]);
  });

  it('falls back to card_id when curriculum card not found', () => {
    const cardStates = [makeCardState({ card_id: 'unknown-card', stability: 0.5 })];
    const result = findDifficultCards(cardStates, new Map());
    expect(result[0]?.frontText).toBe('unknown-card');
  });
});

// ---- findStuckCards ----

describe('findStuckCards', () => {
  it('identifies stuck cards (lapses >= 4, stability < 1.0)', () => {
    const cardStates = [
      makeCardState({ card_id: 'stuck-1', stability: 0.5, lapses: 5 }),
      makeCardState({ card_id: 'not-stuck', stability: 2.0, lapses: 1 }),
    ];
    const currMap = new Map<string, CurriculumCard>();
    currMap.set('stuck-1', makeCurriculumCard({ id: 'stuck-1', frontText: 'PA' }));
    currMap.set('not-stuck', makeCurriculumCard({ id: 'not-stuck', frontText: 'MA' }));

    const result = findStuckCards(cardStates, currMap);
    expect(result).toHaveLength(1);
    expect(result[0]?.cardId).toBe('stuck-1');
    expect(result[0]?.frontText).toBe('PA');
  });

  it('returns empty for no stuck cards', () => {
    const cardStates = [
      makeCardState({ stability: 2.0, lapses: 1 }),
    ];
    expect(findStuckCards(cardStates, new Map())).toEqual([]);
  });

  it('requires both conditions: lapses >= 4 AND stability < 1.0', () => {
    const cardStates = [
      makeCardState({ card_id: 'high-lapses-high-stability', stability: 2.0, lapses: 5 }),
      makeCardState({ card_id: 'low-lapses-low-stability', stability: 0.3, lapses: 2 }),
    ];
    expect(findStuckCards(cardStates, new Map())).toEqual([]);
  });

  it('maps to curriculum frontText', () => {
    const cardStates = [makeCardState({ card_id: 'z1-vowel-A', stability: 0.8, lapses: 4 })];
    const currMap = new Map<string, CurriculumCard>();
    currMap.set('z1-vowel-A', makeCurriculumCard({ id: 'z1-vowel-A', frontText: 'A' }));
    const result = findStuckCards(cardStates, currMap);
    expect(result[0]?.frontText).toBe('A');
  });

  it('falls back to card_id if curriculum missing', () => {
    const cardStates = [makeCardState({ card_id: 'unknown', stability: 0.5, lapses: 6 })];
    const result = findStuckCards(cardStates, new Map());
    expect(result[0]?.frontText).toBe('unknown');
  });
});

// ---- computeStreakForDashboard ----

describe('computeStreakForDashboard', () => {
  it('computes current and longest streak', () => {
    const sessions = [
      makeSession({ id: 1, started_at: '2025-01-13 10:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-14 10:00:00' }),
      makeSession({ id: 3, started_at: '2025-01-15 10:00:00' }),
    ];
    const result = computeStreakForDashboard(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.current).toBe(3);
    expect(result.longest).toBe(3);
  });

  it('returns 0 for empty sessions', () => {
    const result = computeStreakForDashboard([], new Date('2025-01-15'));
    expect(result.current).toBe(0);
    expect(result.longest).toBe(0);
  });

  it('tracks longest across gaps', () => {
    const sessions = [
      makeSession({ id: 1, started_at: '2025-01-01 10:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-02 10:00:00' }),
      makeSession({ id: 3, started_at: '2025-01-03 10:00:00' }),
      // gap
      makeSession({ id: 4, started_at: '2025-01-15 10:00:00' }),
    ];
    const result = computeStreakForDashboard(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.current).toBe(1);
    expect(result.longest).toBe(3);
  });
});
