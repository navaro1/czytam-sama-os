import { describe, it, expect, vi } from 'vitest';
import { Rating, State } from 'ts-fsrs';
import type { AppRating, ScheduledCard } from '@/types';
import {
  CHILD_FSRS_PARAMS,
  createScheduler,
  rateCard,
  initializeCard,
  getDueCards,
  loadActiveParams,
} from './fsrs';

const NOW = new Date('2026-02-16T10:00:00Z');

// --- Acceptance Criteria (from spec F-002) ---

describe('F-002 acceptance criteria', () => {
  it('AC1: New card + "tak" → Learning or Review; log has rating=Good', () => {
    const card = initializeCard(NOW);
    expect(card.state).toBe(State.New);

    const result = rateCard(card, 'tak', NOW);

    expect([State.Learning, State.Review]).toContain(result.card.state);
    expect(result.log.rating).toBe(Rating.Good);
  });

  it('AC2: Review card + "nie" → Relearning; stability decreases', () => {
    // Build a card in Review state by rating a new card through Learning
    let card = initializeCard(NOW);
    const scheduler = createScheduler();

    // Rate until Review state
    let step = new Date(NOW);
    while (card.state !== State.Review) {
      const result = scheduler.next(card, step, Rating.Easy);
      card = result.card;
      step = new Date(card.due);
    }

    const stabilityBefore = card.stability;
    const result = rateCard(card, 'nie', step);

    expect(result.card.state).toBe(State.Relearning);
    expect(result.card.stability).toBeLessThan(stabilityBefore);
  });

  it('AC3: Learning card + "łatwe" → Review with extended interval vs Good', () => {
    const card = initializeCard(NOW);

    // Rate "tak" to get into Learning
    const learningResult = rateCard(card, 'tak', NOW);
    const learningCard = learningResult.card;
    expect(learningCard.state).toBe(State.Learning);

    const stepTime = new Date(learningCard.due);

    // Compare Easy vs Good from the same Learning card
    const easyResult = rateCard(learningCard, 'łatwe', stepTime);
    const goodResult = rateCard(learningCard, 'tak', stepTime);

    expect(easyResult.card.state).toBe(State.Review);
    expect(easyResult.card.scheduled_days).toBeGreaterThanOrEqual(
      goodResult.card.scheduled_days,
    );
  });

  it('AC4: 10 ratings produce 10 log entries (each with timestamp & rating)', () => {
    const scheduler = createScheduler();
    const ratings: AppRating[] = [
      'tak', 'tak', 'łatwe', 'tak', 'nie',
      'tak', 'tak', 'łatwe', 'tak', 'tak',
    ];
    const logs = [];
    let card = initializeCard(NOW);
    let step = new Date(NOW);

    for (const rating of ratings) {
      const result = rateCard(card, rating, step, scheduler);
      logs.push(result.log);
      card = result.card;
      step = new Date(card.due);
    }

    expect(logs).toHaveLength(10);
    for (const log of logs) {
      expect(log.review).toBeInstanceOf(Date);
      expect([Rating.Again, Rating.Good, Rating.Easy]).toContain(log.rating);
    }
  });
});

// --- Rules ---

describe('F-002 rules', () => {
  it('R1: nie→Again(1), tak→Good(3), łatwe→Easy(4)', () => {
    const card = initializeCard(NOW);

    const nieResult = rateCard(card, 'nie', NOW);
    expect(nieResult.log.rating).toBe(Rating.Again);

    const takResult = rateCard(card, 'tak', NOW);
    expect(takResult.log.rating).toBe(Rating.Good);

    const latweResult = rateCard(card, 'łatwe', NOW);
    expect(latweResult.log.rating).toBe(Rating.Easy);
  });

  it('R2: Hard(2) is never produced for any AppRating value', () => {
    const card = initializeCard(NOW);
    const allRatings: AppRating[] = ['nie', 'tak', 'łatwe'];

    for (const rating of allRatings) {
      const result = rateCard(card, rating, NOW);
      expect(result.log.rating).not.toBe(Rating.Hard);
    }
  });

  it('R2b: CHILD_FSRS_PARAMS matches spec values', () => {
    expect(CHILD_FSRS_PARAMS.request_retention).toBe(0.93);
    expect(CHILD_FSRS_PARAMS.maximum_interval).toBe(60);
    expect(CHILD_FSRS_PARAMS.enable_fuzz).toBe(true);
    expect(CHILD_FSRS_PARAMS.enable_short_term).toBe(true);
    expect(CHILD_FSRS_PARAMS.w).toHaveLength(21);
    // Verify first 4 child-adapted weights
    expect(CHILD_FSRS_PARAMS.w[0]).toBe(0.212);
    expect(CHILD_FSRS_PARAMS.w[1]).toBe(0.65);
    expect(CHILD_FSRS_PARAMS.w[2]).toBe(1.2);
    expect(CHILD_FSRS_PARAMS.w[3]).toBe(4.0);
  });
});

// --- Per-function tests ---

describe('initializeCard', () => {
  it('returns a New card with stability=0', () => {
    const card = initializeCard(NOW);
    expect(card.state).toBe(State.New);
    expect(card.stability).toBe(0);
    expect(card.reps).toBe(0);
    expect(card.lapses).toBe(0);
  });

  it('due is at or before now', () => {
    const card = initializeCard(NOW);
    expect(card.due.getTime()).toBeLessThanOrEqual(NOW.getTime());
  });

  it('uses current time when no argument given', () => {
    const before = new Date();
    const card = initializeCard();
    const after = new Date();
    expect(card.due.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(card.due.getTime()).toBeLessThanOrEqual(after.getTime());
  });
});

describe('getDueCards', () => {
  const pastDue: ScheduledCard = {
    curriculumCardId: 'card-1',
    fsrsCard: { ...initializeCard(NOW), due: new Date('2026-02-15T00:00:00Z') },
  };
  const dueNow: ScheduledCard = {
    curriculumCardId: 'card-2',
    fsrsCard: { ...initializeCard(NOW), due: NOW },
  };
  const futureCard: ScheduledCard = {
    curriculumCardId: 'card-3',
    fsrsCard: { ...initializeCard(NOW), due: new Date('2026-02-17T00:00:00Z') },
  };

  it('returns cards with due <= now', () => {
    const due = getDueCards([pastDue, dueNow, futureCard], NOW);
    expect(due).toHaveLength(2);
    expect(due.map((c) => c.curriculumCardId)).toContain('card-1');
    expect(due.map((c) => c.curriculumCardId)).toContain('card-2');
  });

  it('excludes cards with due > now', () => {
    const due = getDueCards([futureCard], NOW);
    expect(due).toHaveLength(0);
  });

  it('returns empty array when no cards are due', () => {
    const due = getDueCards([], NOW);
    expect(due).toHaveLength(0);
  });
});

describe('createScheduler', () => {
  it('works with default child params', () => {
    const scheduler = createScheduler();
    const card = initializeCard(NOW);
    const result = scheduler.next(card, NOW, Rating.Good);
    expect(result.card.state).not.toBe(State.New);
  });

  it('accepts custom params', () => {
    const customParams = { ...CHILD_FSRS_PARAMS, maximum_interval: 30 };
    const scheduler = createScheduler(customParams);
    const card = initializeCard(NOW);
    const result = scheduler.next(card, NOW, Rating.Good);
    expect(result.card).toBeDefined();
  });
});

describe('loadActiveParams', () => {
  it('returns defaults when no custom params stored', async () => {
    vi.doMock('@/db/queries', () => ({
      getSetting: vi.fn().mockResolvedValue(null),
    }));
    const params = await loadActiveParams();
    expect(params.w).toEqual(CHILD_FSRS_PARAMS.w);
    vi.doUnmock('@/db/queries');
  });

  it('loads valid custom params from DB', async () => {
    const customW = [0.5, 0.7, 1.5, 5.0, 7.0, 0.9, 3.5, 0.01,
      2.0, 0.2, 0.9, 1.5, 0.1, 0.3, 1.7, 0.7,
      2.0, 0.6, 0.1, 0.07, 0.2];
    vi.doMock('@/db/queries', () => ({
      getSetting: vi.fn().mockResolvedValue(JSON.stringify(customW)),
    }));
    const params = await loadActiveParams();
    expect(params.w).toEqual(customW);
    vi.doUnmock('@/db/queries');
  });

  it('falls back on invalid JSON', async () => {
    vi.doMock('@/db/queries', () => ({
      getSetting: vi.fn().mockResolvedValue('not-json'),
    }));
    const params = await loadActiveParams();
    expect(params.w).toEqual(CHILD_FSRS_PARAMS.w);
    vi.doUnmock('@/db/queries');
  });
});
