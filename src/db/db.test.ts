import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { State, Rating } from 'ts-fsrs';
import { initializeCard, rateCard } from '@/engine/fsrs';
import { exportServerDb, importServerDb } from '../../server/db';
import {
  __setTestProfile,
  __getTestProfileId,
  __teardown,
  getDb,
  upsertCardState,
  getCardState,
  getCardStatesForCardIds,
  getDueCardStates,
  getCardStatesByState,
  countCardsByState,
  insertReviewLog,
  getReviewLogCount,
  getReviewLogsForCard,
  getAllReviewLogs,
  createSession,
  updateSession,
  getSession,
  getRecentSessions,
  getSetting,
  setSetting,
  getAllSettings,
  unlockZeszyt,
  updateZeszytProgress,
  getUnlockedZeszyty,
  getZeszytProgress,
  addSticker,
  getAllStickers,
  getStickerCount,
  recordReview,
  getStuckCardStates,
  suspendCard,
  unsuspendCard,
  DEFAULT_SETTINGS,
} from './test-server-bridge';

/** Assert value is not null/undefined, return narrowed type */
function assertDefined<T>(val: T | null | undefined, msg = 'Expected value to be defined'): T {
  expect(val, msg).not.toBeNull();
  expect(val, msg).toBeDefined();
  return val as T;
}

beforeEach(() => {
  __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
});

afterEach(() => {
  __teardown();
});

// ---- AC1: First open — tables, defaults, zeszyt 1 ----

describe('AC1: first-run initialization', () => {
  it('creates all 6 required tables', () => {
    const db = getDb();
    const rows = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      )
      .all() as Array<{ name: string }>;
    const tables = rows.map((r) => r.name);
    expect(tables).toContain('cardStates');
    expect(tables).toContain('reviewLogs');
    expect(tables).toContain('sessions');
    expect(tables).toContain('curriculumProgress');
    expect(tables).toContain('settings');
    expect(tables).toContain('stickerCollection');
    expect(tables).toHaveLength(6);
  });

  it('inserts 8 default settings', async () => {
    const settings = await getAllSettings();
    expect(Object.keys(settings)).toHaveLength(DEFAULT_SETTINGS.length);
    expect(settings['child_name']).toBe('');
    expect(settings['new_cards_per_session']).toBe('2');
    expect(settings['max_cards_per_session']).toBe('12');
    expect(settings['session_time_minutes']).toBe('10');
    expect(settings['sound_effects_enabled']).toBe('true');
    expect(settings['onboarding_completed']).toBe('false');
    expect(settings['current_zeszyt']).toBe('1');
    expect(settings['garden_theme']).toBe('unicorn');
  });

  it('unlocks zeszyt 1 by default', async () => {
    const unlocked = await getUnlockedZeszyty();
    expect(unlocked).toHaveLength(1);
    const z1 = assertDefined(unlocked[0]);
    expect(z1.zeszyt_number).toBe(1);
    expect(z1.unlocked).toBe(1);
  });
});

// ---- AC2: Data preserved + interrupted sessions ----

describe('AC2: persistence and interrupted session recovery', () => {
  it('preserves data across export/import and marks in-progress sessions as interrupted', async () => {
    const card = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card);
    await setSetting('child_name', 'Apolonia');

    const sessionId = await createSession(new Date('2025-01-01T10:00:00Z'));
    const sessionBefore = assertDefined(await getSession(sessionId));
    expect(sessionBefore.status).toBe('in_progress');

    const profileId = __getTestProfileId();
    const bytes = exportServerDb(profileId);
    importServerDb(profileId, bytes);

    const restoredCard = assertDefined(await getCardState('z1-v-a'));
    expect(restoredCard.state).toBe(State.New);

    const name = await getSetting('child_name');
    expect(name).toBe('Apolonia');

    const sessionAfter = assertDefined(await getSession(sessionId));
    expect(sessionAfter.status).toBe('interrupted');
    expect(sessionAfter.ended_at).not.toBeNull();
  });
});

// ---- AC3: Size constraint ----

describe('AC3: database size under 5MB', () => {
  it('stays under 5MB with 50 sessions and 600 review logs', async () => {
    const now = new Date('2025-01-01');

    for (let s = 0; s < 50; s++) {
      const sessionStart = new Date(now.getTime() + s * 86400000);
      const sessionId = await createSession(sessionStart);

      for (let r = 0; r < 12; r++) {
        const cardId = `card-${s}-${r}`;
        const card = initializeCard(sessionStart);
        await upsertCardState(cardId, card);

        await insertReviewLog({
          cardId,
          sessionId,
          rating: Rating.Good,
          stateBefore: State.New,
          stateAfter: State.Learning,
          dueBefore: sessionStart,
          stabilityBefore: 0,
          difficultyBefore: 0,
          elapsedDays: 0,
          scheduledDays: 0,
          reviewAt: sessionStart,
        });
      }

      await updateSession(sessionId, {
        status: 'completed',
        endedAt: new Date(sessionStart.getTime() + 600000),
        totalCards: 12,
        correctCount: 10,
      });
    }

    const profileId = __getTestProfileId();
    const bytes = exportServerDb(profileId);
    expect(bytes.byteLength).toBeLessThan(5_000_000);
  });
});

// ---- AC4: Transaction atomicity ----

describe('AC4: transaction atomicity', () => {
  it('rolls back on error — no partial writes', async () => {
    const card = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card);

    const db = getDb();

    expect(() => {
      const txn = db.transaction(() => {
        db.prepare(
          `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
             scheduled_days, learning_steps, reps, lapses, state, last_review)
           VALUES ('test-atomicity', '2025-01-01', 0, 0, 0, 0, 0, 0, 0, 0, NULL)`,
        ).run();
        // Duplicate card_id violates UNIQUE constraint
        db.prepare(
          `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
             scheduled_days, learning_steps, reps, lapses, state, last_review)
           VALUES ('test-atomicity', '2025-01-02', 1, 1, 1, 1, 1, 1, 1, 1, NULL)`,
        ).run();
      });
      txn();
    }).toThrow();

    const check = await getCardState('test-atomicity');
    expect(check).toBeNull();
  });
});

// ---- cardStates round-trip ----

describe('cardStates', () => {
  it('upsert -> get round-trip preserves all Card fields', async () => {
    const now = new Date('2025-06-15T10:30:00Z');
    const card = initializeCard(now);
    await upsertCardState('z1-v-a', card);

    const restored = assertDefined(await getCardState('z1-v-a'));
    expect(restored.due.getTime()).toBe(card.due.getTime());
    expect(restored.stability).toBe(card.stability);
    expect(restored.difficulty).toBe(card.difficulty);
    expect(restored.elapsed_days).toBe(card.elapsed_days);
    expect(restored.scheduled_days).toBe(card.scheduled_days);
    expect(restored.learning_steps).toBe(card.learning_steps);
    expect(restored.reps).toBe(card.reps);
    expect(restored.lapses).toBe(card.lapses);
    expect(restored.state).toBe(card.state);
  });

  it('upsert updates existing card without duplicating', async () => {
    const card1 = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card1);

    const result = rateCard(card1, 'tak', new Date('2025-01-01'));
    await upsertCardState('z1-v-a', result.card);

    const restored = assertDefined(await getCardState('z1-v-a'));
    expect(restored.state).toBe(result.card.state);
    expect(restored.reps).toBe(result.card.reps);

    const db = getDb();
    const row = db
      .prepare("SELECT COUNT(*) as cnt FROM cardStates WHERE card_id = 'z1-v-a'")
      .get() as { cnt: number };
    expect(row.cnt).toBe(1);
  });

  it('getDueCardStates filters by due date', async () => {
    const past = new Date('2025-01-01');
    const future = new Date('2030-01-01');
    const now = new Date('2025-06-01');

    const cardPast = initializeCard(past);
    const cardFuture = initializeCard(future);
    await upsertCardState('past-card', cardPast);
    await upsertCardState('future-card', cardFuture);

    const due = await getDueCardStates(now);
    const dueIds = due.map((sc) => sc.curriculumCardId);
    expect(dueIds).toContain('past-card');
    expect(dueIds).not.toContain('future-card');
  });

  it('getCardStatesByState and countCardsByState work', async () => {
    const card = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card);
    await upsertCardState('z1-v-u', card);

    const newCards = await getCardStatesByState(State.New);
    expect(newCards).toHaveLength(2);

    const count = await countCardsByState(State.New);
    expect(count).toBe(2);

    const reviewCards = await getCardStatesByState(State.Review);
    expect(reviewCards).toHaveLength(0);
  });

  it('returns null for non-existent card', async () => {
    const result = await getCardState('nonexistent');
    expect(result).toBeNull();
  });
});

// ---- getCardStatesForCardIds ----

describe('getCardStatesForCardIds', () => {
  it('returns matching card states for batch of IDs', async () => {
    const now = new Date('2025-01-01');
    await upsertCardState('c1', initializeCard(now));
    await upsertCardState('c2', initializeCard(now));
    await upsertCardState('c3', initializeCard(now));

    const rows = await getCardStatesForCardIds(['c1', 'c2', 'c3']);
    expect(rows).toHaveLength(3);
    const ids = rows.map((r) => r.card_id).sort();
    expect(ids).toEqual(['c1', 'c2', 'c3']);
  });

  it('returns empty array for empty input', async () => {
    const rows = await getCardStatesForCardIds([]);
    expect(rows).toHaveLength(0);
  });

  it('returns only matching cards (partial match)', async () => {
    const now = new Date('2025-01-01');
    await upsertCardState('c1', initializeCard(now));
    await upsertCardState('c2', initializeCard(now));

    const rows = await getCardStatesForCardIds(['c1', 'c2', 'c99']);
    expect(rows).toHaveLength(2);
  });

  it('returns empty array when no cards match', async () => {
    const rows = await getCardStatesForCardIds(['nonexistent1', 'nonexistent2']);
    expect(rows).toHaveLength(0);
  });
});

// ---- reviewLogs ----

describe('reviewLogs', () => {
  it('insert -> getByCard round-trip', async () => {
    const sessionId = await createSession(new Date('2025-01-01'));
    const reviewAt = new Date('2025-01-01T10:05:00Z');

    const id = await insertReviewLog({
      cardId: 'z1-v-a',
      sessionId,
      rating: Rating.Good,
      stateBefore: State.New,
      stateAfter: State.Learning,
      dueBefore: new Date('2025-01-01'),
      stabilityBefore: 0,
      difficultyBefore: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      elapsedMs: 2500,
      reviewAt,
    });

    expect(id).toBeGreaterThan(0);

    const logs = await getReviewLogsForCard('z1-v-a');
    expect(logs).toHaveLength(1);
    const log = assertDefined(logs[0]);
    expect(log.rating).toBe(Rating.Good);
    expect(log.state_before).toBe(State.New);
    expect(log.state_after).toBe(State.Learning);
    expect(log.elapsed_ms).toBe(2500);
  });

  it('count returns correct number', async () => {
    const sessionId = await createSession(new Date('2025-01-01'));
    const baseParams = {
      sessionId,
      rating: Rating.Good,
      stateBefore: State.New,
      stateAfter: State.Learning,
      dueBefore: new Date('2025-01-01'),
      stabilityBefore: 0,
      difficultyBefore: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reviewAt: new Date('2025-01-01'),
    };

    await insertReviewLog({ ...baseParams, cardId: 'c1' });
    await insertReviewLog({ ...baseParams, cardId: 'c2' });
    await insertReviewLog({ ...baseParams, cardId: 'c3' });

    const count = await getReviewLogCount();
    expect(count).toBe(3);
  });

  it('getAllReviewLogs returns all', async () => {
    expect(await getAllReviewLogs()).toHaveLength(0);

    const sessionId = await createSession(new Date('2025-01-01'));
    await insertReviewLog({
      cardId: 'c1',
      sessionId,
      rating: Rating.Again,
      stateBefore: State.New,
      stateAfter: State.Learning,
      dueBefore: new Date('2025-01-01'),
      stabilityBefore: 0,
      difficultyBefore: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      reviewAt: new Date('2025-01-01'),
    });

    const all = await getAllReviewLogs();
    expect(all).toHaveLength(1);
  });
});

// ---- sessions ----

describe('sessions', () => {
  it('create -> get round-trip', async () => {
    const start = new Date('2025-03-15T09:00:00Z');
    const id = await createSession(start);
    expect(id).toBeGreaterThan(0);

    const session = assertDefined(await getSession(id));
    expect(session.status).toBe('in_progress');
    expect(session.new_cards_count).toBe(0);
  });

  it('update modifies fields', async () => {
    const id = await createSession(new Date('2025-01-01'));
    const endTime = new Date('2025-01-01T00:10:00Z');

    await updateSession(id, {
      status: 'completed',
      endedAt: endTime,
      totalCards: 10,
      newCardsCount: 3,
      reviewCardsCount: 7,
      correctCount: 8,
      stickerEarned: 1,
    });

    const session = assertDefined(await getSession(id));
    expect(session.status).toBe('completed');
    expect(session.total_cards).toBe(10);
    expect(session.new_cards_count).toBe(3);
    expect(session.review_cards_count).toBe(7);
    expect(session.correct_count).toBe(8);
    expect(session.sticker_earned).toBe(1);
    expect(session.ended_at).not.toBeNull();
  });

  it('getRecentSessions returns ordered by started_at DESC', async () => {
    await createSession(new Date('2025-01-01'));
    await createSession(new Date('2025-01-03'));
    await createSession(new Date('2025-01-02'));

    const recent = await getRecentSessions(3);
    expect(recent).toHaveLength(3);
    const r0 = assertDefined(recent[0]);
    const r1 = assertDefined(recent[1]);
    const r2 = assertDefined(recent[2]);
    expect(r0.started_at > r1.started_at).toBe(true);
    expect(r1.started_at > r2.started_at).toBe(true);
  });

  it('returns null for non-existent session', async () => {
    const result = await getSession(999);
    expect(result).toBeNull();
  });
});

// ---- settings ----

describe('settings', () => {
  it('defaults are present after init', async () => {
    const val = await getSetting('new_cards_per_session');
    expect(val).toBe('2');
  });

  it('set + get round-trip', async () => {
    await setSetting('child_name', 'Apolonia');
    const val = await getSetting('child_name');
    expect(val).toBe('Apolonia');
  });

  it('set overwrites existing value', async () => {
    await setSetting('new_cards_per_session', '5');
    const val = await getSetting('new_cards_per_session');
    expect(val).toBe('5');
  });

  it('getSetting returns null for unknown key', async () => {
    const val = await getSetting('nonexistent_key');
    expect(val).toBeNull();
  });

  it('getAllSettings returns all settings as record', async () => {
    const all = await getAllSettings();
    expect(Object.keys(all).length).toBeGreaterThanOrEqual(8);
    expect(all['garden_theme']).toBe('unicorn');
  });
});

// ---- curriculumProgress ----

describe('curriculumProgress', () => {
  it('zeszyt 1 is unlocked by default', async () => {
    const progress = assertDefined(await getZeszytProgress(1));
    expect(progress.unlocked).toBe(1);
  });

  it('unlock another zeszyt', async () => {
    await unlockZeszyt(2, new Date('2025-02-01'));
    const progress = assertDefined(await getZeszytProgress(2));
    expect(progress.unlocked).toBe(1);
    expect(progress.unlocked_at).not.toBeNull();
  });

  it('getUnlockedZeszyty returns all unlocked', async () => {
    await unlockZeszyt(2, new Date('2025-02-01'));
    await unlockZeszyt(3, new Date('2025-03-01'));

    const unlocked = await getUnlockedZeszyty();
    expect(unlocked).toHaveLength(3);
    expect(unlocked.map((z) => z.zeszyt_number)).toEqual([1, 2, 3]);
  });

  it('updateZeszytProgress updates metrics', async () => {
    await updateZeszytProgress(1, 75.5, 6.2);
    const progress = assertDefined(await getZeszytProgress(1));
    expect(progress.graduated_percent).toBeCloseTo(75.5);
    expect(progress.avg_stability).toBeCloseTo(6.2);
  });

  it('returns null for non-existent zeszyt', async () => {
    const result = await getZeszytProgress(99);
    expect(result).toBeNull();
  });
});

// ---- stickerCollection ----

describe('stickerCollection', () => {
  it('add -> getAll -> count', async () => {
    const sessionId = await createSession(new Date('2025-01-01'));

    const id1 = await addSticker(sessionId, 'session');
    const id2 = await addSticker(sessionId, 'streak_7');

    expect(id1).toBeGreaterThan(0);
    expect(id2).toBeGreaterThan(id1);

    const all = await getAllStickers();
    expect(all).toHaveLength(2);
    const s0 = assertDefined(all[0]);
    const s1 = assertDefined(all[1]);
    expect(s0.sticker_type).toBe('session');
    expect(s1.sticker_type).toBe('streak_7');

    const count = await getStickerCount();
    expect(count).toBe(2);
  });
});

// ---- Composite: recordReview ----

describe('recordReview', () => {
  it('atomically writes cardState and reviewLog', async () => {
    const now = new Date('2025-01-01T10:00:00Z');
    const card = initializeCard(now);
    const sessionId = await createSession(now);

    const result = rateCard(card, 'tak', now);

    await recordReview({
      cardId: 'z1-v-a',
      updatedCard: result.card,
      sessionId,
      rating: Rating.Good,
      stateBefore: State.New,
      stateAfter: result.card.state,
      dueBefore: card.due,
      stabilityBefore: card.stability,
      difficultyBefore: card.difficulty,
      elapsedDays: card.elapsed_days,
      scheduledDays: card.scheduled_days,
      elapsedMs: 1500,
      reviewAt: now,
    });

    const restoredCard = assertDefined(await getCardState('z1-v-a'));
    expect(restoredCard.reps).toBe(result.card.reps);

    const logs = await getReviewLogsForCard('z1-v-a');
    expect(logs).toHaveLength(1);
    const log = assertDefined(logs[0]);
    expect(log.rating).toBe(Rating.Good);
    expect(log.elapsed_ms).toBe(1500);
  });
});

// ---- Card -> row -> Card conversion ----

describe('Card conversion round-trip', () => {
  it('preserves all fields including Date types through DB round-trip', async () => {
    const now = new Date('2025-06-15T14:30:00Z');
    const card = initializeCard(now);

    const rated = rateCard(card, 'tak', now);
    await upsertCardState('z1-v-a', rated.card);

    const restored = assertDefined(await getCardState('z1-v-a'));

    expect(restored.due).toBeInstanceOf(Date);
    expect(restored.due.getTime()).toBe(rated.card.due.getTime());
    expect(restored.stability).toBe(rated.card.stability);
    expect(restored.difficulty).toBe(rated.card.difficulty);
    expect(restored.elapsed_days).toBe(rated.card.elapsed_days);
    expect(restored.scheduled_days).toBe(rated.card.scheduled_days);
    expect(restored.learning_steps).toBe(rated.card.learning_steps);
    expect(restored.reps).toBe(rated.card.reps);
    expect(restored.lapses).toBe(rated.card.lapses);
    expect(restored.state).toBe(rated.card.state);

    if (rated.card.last_review) {
      expect(restored.last_review).toBeInstanceOf(Date);
      const lastReview = assertDefined(restored.last_review);
      expect(lastReview.getTime()).toBe(rated.card.last_review.getTime());
    }
  });
});

// ---- Stuck card queries (F-023) ----

describe('suspendCard / unsuspendCard', () => {
  it('suspendCard sets the suspended flag', async () => {
    const card = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card);

    await suspendCard('z1-v-a');

    const db = getDb();
    const row = db
      .prepare("SELECT suspended FROM cardStates WHERE card_id = 'z1-v-a'")
      .get() as { suspended: number };
    expect(row.suspended).toBe(1);
  });

  it('unsuspendCard clears the suspended flag', async () => {
    const card = initializeCard(new Date('2025-01-01'));
    await upsertCardState('z1-v-a', card);
    await suspendCard('z1-v-a');
    await unsuspendCard('z1-v-a');

    const db = getDb();
    const row = db
      .prepare("SELECT suspended FROM cardStates WHERE card_id = 'z1-v-a'")
      .get() as { suspended: number };
    expect(row.suspended).toBe(0);
  });

  it('getDueCardStates excludes suspended cards', async () => {
    const now = new Date('2025-01-01');
    const card = initializeCard(now);
    await upsertCardState('active-card', card);
    await upsertCardState('suspended-card', card);
    await suspendCard('suspended-card');

    const due = await getDueCardStates(now);
    const dueIds = due.map((sc) => sc.curriculumCardId);
    expect(dueIds).toContain('active-card');
    expect(dueIds).not.toContain('suspended-card');
  });
});

describe('getStuckCardStates', () => {
  it('returns cards with lapses >= 4 and stability < 1.0', () => {
    const db = getDb();
    // Insert a stuck card directly via SQL for precise control
    db.prepare(
      `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
         scheduled_days, learning_steps, reps, lapses, state)
       VALUES ('stuck-card', '2025-01-01 00:00:00', 0.5, 7, 0, 1, 0, 10, 5, 1)`,
    ).run();
    // Insert a non-stuck card
    db.prepare(
      `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
         scheduled_days, learning_steps, reps, lapses, state)
       VALUES ('normal-card', '2025-01-01 00:00:00', 3.0, 5, 0, 1, 0, 5, 1, 2)`,
    ).run();

    // getStuckCardStates is async in the bridge but synchronous underneath
    return getStuckCardStates().then((stuck) => {
      expect(stuck).toHaveLength(1);
      const first = assertDefined(stuck[0]);
      expect(first.card_id).toBe('stuck-card');
      expect(first.lapses).toBe(5);
      expect(first.stability).toBe(0.5);
    });
  });
});
