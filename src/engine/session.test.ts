import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { State } from 'ts-fsrs';

// Mock @/db to use server-side queries (no fetch)
vi.mock('@/db', async () => {
  return await import('@/db/test-server-bridge');
});

import { __setTestProfile, __teardown } from '@/db/test-server-bridge';
import {
  upsertCardState,
  setSetting,
  getSession,
  getCardState,
  getReviewLogsForCard,
  createSession,
  getRecentSessions,
  getAllSeenCardIds,
} from '@/db';
import { initializeCard, rateCard } from './fsrs';
import {
  getCurrentCard,
  advanceSession,
  isTimeLimitReached,
  loadSessionConfig,
  startSession,
  persistCardReview,
  endSession,
  SessionCardSource,
  type SessionState,
  type SessionConfig,
  type SessionCard,
} from './session';

function assertDefined<T>(val: T | null | undefined, msg = 'Expected value to be defined'): T {
  expect(val, msg).not.toBeNull();
  expect(val, msg).toBeDefined();
  return val as T;
}

const NOW = new Date('2026-02-16T10:00:00Z');

function makeConfig(overrides?: Partial<SessionConfig>): SessionConfig {
  return {
    newCardsPerSession: 2,
    maxCardsPerSession: 12,
    hardTimeLimitMinutes: 12,
    ...overrides,
  };
}

function makeState(overrides?: Partial<SessionState>): SessionState {
  return {
    sessionId: 1,
    startedAt: NOW,
    config: makeConfig(),
    queue: [],
    currentIndex: 0,
    completedCards: [],
    newCardsIntroduced: 0,
    reviewCardsShown: 0,
    correctCount: 0,
    ...overrides,
  };
}

// ============================================================
// Pure Function Tests (no DB)
// ============================================================

describe('getCurrentCard', () => {
  it('returns card at currentIndex', () => {
    const queue: SessionCard[] = [
      { curriculumCardId: 'a', source: SessionCardSource.Review },
      { curriculumCardId: 'b', source: SessionCardSource.New },
    ];
    const state = makeState({ queue, currentIndex: 1 });
    const card = getCurrentCard(state);
    expect(card).toEqual({ curriculumCardId: 'b', source: SessionCardSource.New });
  });

  it('returns null when past end', () => {
    const queue: SessionCard[] = [
      { curriculumCardId: 'a', source: SessionCardSource.Review },
    ];
    const state = makeState({ queue, currentIndex: 1 });
    expect(getCurrentCard(state)).toBeNull();
  });

  it('returns null for empty queue', () => {
    const state = makeState({ queue: [], currentIndex: 0 });
    expect(getCurrentCard(state)).toBeNull();
  });
});

describe('advanceSession', () => {
  const queue: SessionCard[] = [
    { curriculumCardId: 'r1', source: SessionCardSource.Review },
    { curriculumCardId: 'n1', source: SessionCardSource.New },
    { curriculumCardId: 'e1', source: SessionCardSource.Echo },
  ];

  it('increments currentIndex', () => {
    const state = makeState({ queue, currentIndex: 0 });
    const next = advanceSession(state, 'tak');
    expect(next.currentIndex).toBe(1);
  });

  it('tracks newCardsIntroduced only for source:new, not echo', () => {
    let state = makeState({ queue, currentIndex: 1 }); // on 'n1' (new)
    state = advanceSession(state, 'tak');
    expect(state.newCardsIntroduced).toBe(1);

    // Now at index 2, which is echo — should NOT increment newCardsIntroduced
    state = advanceSession(state, 'tak');
    expect(state.newCardsIntroduced).toBe(1);
  });

  it('tracks reviewCardsShown only for source:review', () => {
    const state = makeState({ queue, currentIndex: 0 }); // on 'r1' (review)
    const next = advanceSession(state, 'tak');
    expect(next.reviewCardsShown).toBe(1);

    // Next is new — should not increment reviewCardsShown
    const next2 = advanceSession(next, 'tak');
    expect(next2.reviewCardsShown).toBe(1);
  });

  it('counts correct for tak and latwe, not for nie', () => {
    let state = makeState({ queue, currentIndex: 0 });
    state = advanceSession(state, 'tak');
    expect(state.correctCount).toBe(1);

    state = advanceSession(state, 'nie');
    expect(state.correctCount).toBe(1); // unchanged

    state = advanceSession(state, 'łatwe');
    expect(state.correctCount).toBe(2);
  });

  it('no-op when no current card', () => {
    const state = makeState({ queue, currentIndex: 3 }); // past end
    const next = advanceSession(state, 'tak');
    expect(next).toBe(state); // same reference
  });
});

describe('isTimeLimitReached', () => {
  it('returns false at 11:59', () => {
    const state = makeState();
    const at1159 = new Date(NOW.getTime() + 11 * 60 * 1000 + 59 * 1000);
    expect(isTimeLimitReached(state, at1159)).toBe(false);
  });

  it('returns true at 12:00', () => {
    const state = makeState();
    const at1200 = new Date(NOW.getTime() + 12 * 60 * 1000);
    expect(isTimeLimitReached(state, at1200)).toBe(true);
  });

  it('returns true at 13:00', () => {
    const state = makeState();
    const at1300 = new Date(NOW.getTime() + 13 * 60 * 1000);
    expect(isTimeLimitReached(state, at1300)).toBe(true);
  });
});

// ============================================================
// Integration Tests (with DB via server bridge)
// ============================================================

describe('integration: loadSessionConfig', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('reads defaults (2, 12, 10)', async () => {
    const config = await loadSessionConfig();
    expect(config.newCardsPerSession).toBe(2);
    expect(config.maxCardsPerSession).toBe(12);
    expect(config.hardTimeLimitMinutes).toBe(10); // default from DB settings
  });

  it('reads custom values after setSetting', async () => {
    await setSetting('new_cards_per_session', '5');
    await setSetting('max_cards_per_session', '20');
    await setSetting('session_time_minutes', '7');
    const config = await loadSessionConfig();
    expect(config.newCardsPerSession).toBe(5);
    expect(config.maxCardsPerSession).toBe(20);
    expect(config.hardTimeLimitMinutes).toBe(7);
  });
});

describe('integration: startSession', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('AC1: first day — 2 new cards from zeszyt 1, session record created', async () => {
    // Zeszyt 1 is unlocked by default (INITIAL_CURRICULUM_PROGRESS_SQL)
    const config = makeConfig();
    const state = await startSession(config, NOW);

    expect(state.sessionId).toBeGreaterThan(0);
    expect(state.queue.length).toBeGreaterThanOrEqual(2);

    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    expect(newCards).toHaveLength(2);

    // First two new cards should be from zeszyt 1: z1-v-a, z1-v-u
    expect(newCards[0]?.curriculumCardId).toBe('z1-v-a');
    expect(newCards[1]?.curriculumCardId).toBe('z1-v-u');
  });

  it('AC2: 4 due cards -> 4 review + 2 new in queue', async () => {
    // Insert 4 due card states
    const dueCardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i'];
    const pastDue = new Date(NOW.getTime() - 60 * 60 * 1000);
    for (const id of dueCardIds) {
      const card = initializeCard(pastDue);
      // Rate once so they have a due date in the past
      const rated = rateCard(card, 'tak', pastDue);
      const adjusted = { ...rated.card, due: pastDue };
      await upsertCardState(id, adjusted);
    }

    const config = makeConfig();
    const state = await startSession(config, NOW);

    const reviewCards = state.queue.filter((c) => c.source === SessionCardSource.Review);
    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    expect(reviewCards).toHaveLength(4);
    expect(newCards).toHaveLength(2);
    expect(state.queue.length).toBeGreaterThanOrEqual(6);
  });

  it('R2: respects newCardsPerSession config', async () => {
    const config = makeConfig({ newCardsPerSession: 3 });
    const state = await startSession(config, NOW);

    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    expect(newCards).toHaveLength(3);
  });

  it('R3: total unique cards <= maxCardsPerSession', async () => {
    // Insert many due cards
    const pastDue = new Date(NOW.getTime() - 60 * 60 * 1000);
    for (let i = 0; i < 20; i++) {
      const card = initializeCard(pastDue);
      const rated = rateCard(card, 'tak', pastDue);
      await upsertCardState(`test-card-${i}`, { ...rated.card, due: pastDue });
    }

    const config = makeConfig({ maxCardsPerSession: 8, newCardsPerSession: 2 });
    const state = await startSession(config, NOW);

    // Count unique card IDs (new + review, not echoes)
    const uniqueIds = new Set(
      state.queue
        .filter((c) => c.source !== SessionCardSource.Echo)
        .map((c) => c.curriculumCardId),
    );
    expect(uniqueIds.size).toBeLessThanOrEqual(config.maxCardsPerSession);
  });

  it('R5: new cards follow curriculum order', async () => {
    const config = makeConfig({ newCardsPerSession: 3 });
    const state = await startSession(config, NOW);

    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    // Zeszyt 1 order: z1-v-a, z1-v-u, z1-v-ó
    expect(newCards[0]?.curriculumCardId).toBe('z1-v-a');
    expect(newCards[1]?.curriculumCardId).toBe('z1-v-u');
    expect(newCards[2]?.curriculumCardId).toBe('z1-v-ó');
  });

  it('R8: no review cards -> still >= 2 new cards in queue', async () => {
    const config = makeConfig();
    const state = await startSession(config, NOW);

    // No due cards exist, so 0 review cards
    const reviewCards = state.queue.filter((c) => c.source === SessionCardSource.Review);
    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    expect(reviewCards).toHaveLength(0);
    expect(newCards.length).toBeGreaterThanOrEqual(2);
  });

  it('initializes FSRS state for new cards in DB', async () => {
    const config = makeConfig();
    await startSession(config, NOW);

    const cardState = await getCardState('z1-v-a');
    expect(cardState).not.toBeNull();
    if (cardState) {
      expect(cardState.state).toBe(State.New);
    }
  });
});

describe('integration: persistCardReview', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('updates FSRS state and creates reviewLog', async () => {
    // Initialize a card
    const card = initializeCard(NOW);
    await upsertCardState('z1-v-a', card);

    // Create a session
    const sessionId = await createSession(NOW);

    // Persist a review
    await persistCardReview(sessionId, 'z1-v-a', 'tak', NOW);

    // Verify card state updated
    const updated = assertDefined(await getCardState('z1-v-a'));
    expect(updated.state).not.toBe(State.New);
    expect(updated.reps).toBeGreaterThanOrEqual(1);

    // Verify review log created
    const logs = await getReviewLogsForCard('z1-v-a');
    expect(logs).toHaveLength(1);
    expect(logs[0]?.session_id).toBe(sessionId);
  });

  it('maps rating correctly through FSRS', async () => {
    const card = initializeCard(NOW);
    await upsertCardState('z1-v-a', card);

    const sessionId = await createSession(NOW);

    await persistCardReview(sessionId, 'z1-v-a', 'nie', NOW);

    const logs = await getReviewLogsForCard('z1-v-a');
    expect(logs[0]?.rating).toBe(1); // Rating.Again = 1
  });
});

describe('integration: endSession', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('writes session summary to DB', async () => {
    const config = makeConfig();
    const state = await startSession(config, NOW);

    const endTime = new Date(NOW.getTime() + 5 * 60 * 1000);
    const summary = await endSession(state, endTime, 'completed');

    expect(summary.sessionId).toBe(state.sessionId);
    expect(summary.durationMs).toBe(5 * 60 * 1000);
    expect(summary.status).toBe('completed');

    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.status).toBe('completed');
    expect(dbSession.sticker_earned).toBe(1);
  });

  it('always sets stickerEarned=1 (growth mindset)', async () => {
    const config = makeConfig();
    const state = await startSession(config, NOW);

    const endTime = new Date(NOW.getTime() + 1 * 60 * 1000);
    await endSession(state, endTime, 'manual_end');

    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.sticker_earned).toBe(1);
  });

  it('writes correct counts to DB record', async () => {
    const config = makeConfig();
    let state = await startSession(config, NOW);

    // Simulate advancing through some cards
    const card1 = getCurrentCard(state);
    if (card1) {
      state = advanceSession(state, 'tak');
    }
    const card2 = getCurrentCard(state);
    if (card2) {
      state = advanceSession(state, 'nie');
    }

    const endTime = new Date(NOW.getTime() + 3 * 60 * 1000);
    await endSession(state, endTime, 'completed');

    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.total_cards).toBe(2);
    expect(dbSession.correct_count).toBe(1);
  });
});

describe('integration: full session lifecycle', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('start -> rate all cards -> end -> verify DB state', async () => {
    const config = makeConfig({ newCardsPerSession: 2 });
    let state = await startSession(config, NOW);

    expect(state.queue.length).toBeGreaterThanOrEqual(2);

    // Rate every card in the queue
    let reviewTime = new Date(NOW.getTime() + 1000);
    while (getCurrentCard(state) !== null) {
      const card = assertDefined(getCurrentCard(state));
      await persistCardReview(state.sessionId, card.curriculumCardId, 'tak', reviewTime);
      state = advanceSession(state, 'tak');
      reviewTime = new Date(reviewTime.getTime() + 5000);
    }

    // End session
    const summary = await endSession(state, reviewTime, 'completed');

    expect(summary.totalCards).toBe(state.queue.length);
    expect(summary.status).toBe('completed');

    // Verify all review logs exist
    const allNewIds = state.queue
      .filter((c) => c.source === SessionCardSource.New)
      .map((c) => c.curriculumCardId);
    for (const id of allNewIds) {
      const logs = await getReviewLogsForCard(id);
      expect(logs.length).toBeGreaterThanOrEqual(1);
    }

    // Verify card states are updated
    for (const id of allNewIds) {
      const cardState = assertDefined(await getCardState(id));
      expect(cardState.reps).toBeGreaterThanOrEqual(1);
    }

    // Verify session record
    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.status).toBe('completed');
    expect(dbSession.sticker_earned).toBe(1);
    expect(dbSession.total_cards).toBe(state.queue.length);
  });
});

describe('integration: orphaned session cleanup', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  it('startSession marks prior in_progress sessions as interrupted', async () => {
    // Create two orphaned sessions directly
    const orphan1 = await createSession(NOW);
    const orphan2 = await createSession(NOW);

    // Verify they exist as in_progress
    const s1 = assertDefined(await getSession(orphan1));
    const s2 = assertDefined(await getSession(orphan2));
    expect(s1.status).toBe('in_progress');
    expect(s2.status).toBe('in_progress');

    // Start a real session — should clean up orphans first
    const config = makeConfig();
    const state = await startSession(config, NOW);

    // Orphans should now be interrupted
    const s1After = assertDefined(await getSession(orphan1));
    const s2After = assertDefined(await getSession(orphan2));
    expect(s1After.status).toBe('interrupted');
    expect(s1After.ended_at).not.toBeNull();
    expect(s2After.status).toBe('interrupted');
    expect(s2After.ended_at).not.toBeNull();

    // The new session should be in_progress
    const current = assertDefined(await getSession(state.sessionId));
    expect(current.status).toBe('in_progress');
  });

  it('consecutive startSession calls leave only 1 in_progress session', async () => {
    const config = makeConfig();

    // First startSession
    const state1 = await startSession(config, NOW);
    expect((await getSession(state1.sessionId))?.status).toBe('in_progress');

    // Second startSession (simulates HMR double-fire)
    const state2 = await startSession(config, NOW);

    // First session should be interrupted
    const s1 = assertDefined(await getSession(state1.sessionId));
    expect(s1.status).toBe('interrupted');

    // Second session should be the only in_progress
    const s2 = assertDefined(await getSession(state2.sessionId));
    expect(s2.status).toBe('in_progress');

    // Count in_progress sessions
    const recent = await getRecentSessions(20);
    const inProgress = recent.filter((s) => s.status === 'in_progress');
    expect(inProgress).toHaveLength(1);
    expect(inProgress[0]?.id).toBe(state2.sessionId);
  });
});

// ============================================================
// Review-Only Session Tests (newCardsPerSession: 0)
// ============================================================

describe('integration: review-only session (newCardsPerSession: 0)', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });
  afterEach(() => {
    __teardown();
  });

  function makeReviewOnlyConfig(overrides?: Partial<SessionConfig>): SessionConfig {
    return makeConfig({ newCardsPerSession: 0, ...overrides });
  }

  async function insertDueCards(count: number): Promise<string[]> {
    const ids: string[] = [];
    const pastDue = new Date(NOW.getTime() - 60 * 60 * 1000);
    for (let i = 0; i < count; i++) {
      const id = `z1-v-${'auóie'[i % 5]}${i >= 5 ? `-${i}` : ''}`;
      // Use real curriculum IDs for the first 5, then synthetic
      const cardId = i < 5
        ? ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-e'][i]!
        : `test-review-${i}`;
      const card = initializeCard(pastDue);
      const rated = rateCard(card, 'tak', pastDue);
      await upsertCardState(cardId, { ...rated.card, due: pastDue });
      ids.push(cardId);
    }
    return ids;
  }

  it('queue contains no new or echo cards', async () => {
    await insertDueCards(4);
    const config = makeReviewOnlyConfig();
    const state = await startSession(config, NOW);

    const newCards = state.queue.filter((c) => c.source === SessionCardSource.New);
    const echoCards = state.queue.filter((c) => c.source === SessionCardSource.Echo);
    expect(newCards).toHaveLength(0);
    expect(echoCards).toHaveLength(0);
  });

  it('queue contains only review cards', async () => {
    await insertDueCards(4);
    const config = makeReviewOnlyConfig();
    const state = await startSession(config, NOW);

    expect(state.queue.length).toBeGreaterThan(0);
    for (const card of state.queue) {
      expect(card.source).toBe(SessionCardSource.Review);
    }
  });

  it('respects maxCardsPerSession limit', async () => {
    await insertDueCards(20);
    const config = makeReviewOnlyConfig({ maxCardsPerSession: 8 });
    const state = await startSession(config, NOW);

    expect(state.queue.length).toBeLessThanOrEqual(8);
  });

  it('does not initialize FSRS state for any new curriculum cards', async () => {
    const dueIds = await insertDueCards(4);
    const seenBefore = await getAllSeenCardIds();

    const config = makeReviewOnlyConfig();
    await startSession(config, NOW);

    const seenAfter = await getAllSeenCardIds();
    // No new card IDs should have been added beyond the due cards
    const newlyAdded = [...seenAfter].filter((id) => !seenBefore.has(id));
    expect(newlyAdded).toHaveLength(0);
  });

  it('produces empty queue when no due cards exist', async () => {
    const config = makeReviewOnlyConfig();
    const state = await startSession(config, NOW);

    expect(state.queue).toHaveLength(0);
  });

  it('full review-only lifecycle: start, rate all, end', async () => {
    await insertDueCards(4);
    const config = makeReviewOnlyConfig();
    let state = await startSession(config, NOW);

    expect(state.queue.length).toBe(4);

    // Rate every card
    let reviewTime = new Date(NOW.getTime() + 1000);
    while (getCurrentCard(state) !== null) {
      const card = assertDefined(getCurrentCard(state));
      await persistCardReview(state.sessionId, card.curriculumCardId, 'tak', reviewTime);
      state = advanceSession(state, 'tak');
      reviewTime = new Date(reviewTime.getTime() + 5000);
    }

    // End session
    const summary = await endSession(state, reviewTime, 'completed');

    expect(summary.newCardsCount).toBe(0);
    expect(summary.reviewCardsCount).toBe(4);
    expect(summary.status).toBe('completed');

    // Verify sticker earned (growth mindset)
    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.sticker_earned).toBe(1);

    // Verify review logs exist for all cards
    for (const queueCard of state.queue) {
      const logs = await getReviewLogsForCard(queueCard.curriculumCardId);
      expect(logs.length).toBeGreaterThanOrEqual(1);
    }

    // Verify card states updated
    for (const queueCard of state.queue) {
      const cardState = assertDefined(await getCardState(queueCard.curriculumCardId));
      expect(cardState.reps).toBeGreaterThanOrEqual(2); // rated once before + once in session
    }
  });

  it('session record shows 0 new cards in DB', async () => {
    await insertDueCards(3);
    const config = makeReviewOnlyConfig();
    let state = await startSession(config, NOW);

    // Advance through all cards
    while (getCurrentCard(state) !== null) {
      const card = assertDefined(getCurrentCard(state));
      await persistCardReview(state.sessionId, card.curriculumCardId, 'tak', NOW);
      state = advanceSession(state, 'tak');
    }

    await endSession(state, NOW, 'completed');

    const dbSession = assertDefined(await getSession(state.sessionId));
    expect(dbSession.new_cards_count).toBe(0);
    expect(dbSession.review_cards_count).toBe(3);
  });
});
