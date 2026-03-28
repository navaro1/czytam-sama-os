import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { State } from 'ts-fsrs';
import type { CurriculumCard } from '@/types';
import { CardType } from '@/types';
import type { CardStateRow } from '@/db/schema';

// Mock @/db to use server-side queries (no fetch)
vi.mock('@/db', async () => {
  return await import('@/db/test-server-bridge');
});

import { __setTestProfile, __teardown } from '@/db/test-server-bridge';
import { upsertCardState, unlockZeszyt, setSetting } from '@/db';
import { initializeCard } from '@/engine/fsrs';
import {
  computeZeszytReadiness,
  shouldSuggestUnlock,
  GRADUATED_THRESHOLD,
  STABILITY_THRESHOLD,
  checkProgressionSuggestion,
} from './progression';

// ---- Test helpers ----

function makeCurriculumCard(id: string): CurriculumCard {
  return {
    id,
    zeszyt: 1,
    stage: 1,
    type: CardType.Vowel,
    frontText: 'A',
    position: 1,
  };
}

function makeCardStateRow(
  cardId: string,
  state: State,
  stability: number,
): CardStateRow {
  return {
    id: 1,
    card_id: cardId,
    due: '2025-01-01 00:00:00',
    stability,
    difficulty: 5.0,
    elapsed_days: 0,
    scheduled_days: 0,
    learning_steps: 0,
    reps: 1,
    lapses: 0,
    state,
    last_review: '2025-01-01 00:00:00',
    created_at: '2025-01-01 00:00:00',
    suspended: 0,
  };
}

// ---- Pure function tests ----

describe('computeZeszytReadiness', () => {
  it('returns 0% when no card states exist', () => {
    const cards = [makeCurriculumCard('c1'), makeCurriculumCard('c2')];
    const result = computeZeszytReadiness(cards, [], 1);

    expect(result.graduatedPercent).toBe(0);
    expect(result.graduatedCount).toBe(0);
    expect(result.avgStability).toBe(0);
    expect(result.isReady).toBe(false);
  });

  it('counts only State.Review as graduated', () => {
    const cards = [
      makeCurriculumCard('c1'),
      makeCurriculumCard('c2'),
      makeCurriculumCard('c3'),
      makeCurriculumCard('c4'),
      makeCurriculumCard('c5'),
    ];
    const states: CardStateRow[] = [
      makeCardStateRow('c1', State.Review, 6.0),
      makeCardStateRow('c2', State.Learning, 3.0),
      makeCardStateRow('c3', State.Review, 8.0),
      makeCardStateRow('c4', State.New, 0),
      makeCardStateRow('c5', State.Relearning, 2.0),
    ];

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.graduatedCount).toBe(2);
    expect(result.graduatedPercent).toBe(40);
    expect(result.avgStability).toBe(7.0);
    expect(result.isReady).toBe(false);
  });

  it('returns isReady=false when <80% graduated (spec: 60%)', () => {
    const cards = Array.from({ length: 10 }, (_, i) => makeCurriculumCard(`c${i}`));
    // 6 out of 10 = 60%
    const states = Array.from({ length: 6 }, (_, i) =>
      makeCardStateRow(`c${i}`, State.Review, 6.0),
    );

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.graduatedPercent).toBe(60);
    expect(result.isReady).toBe(false);
  });

  it('returns isReady=false when stability <5.0', () => {
    const cards = Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`));
    // 5 out of 5 = 100% but stability too low
    const states = Array.from({ length: 5 }, (_, i) =>
      makeCardStateRow(`c${i}`, State.Review, 3.0),
    );

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.graduatedPercent).toBe(100);
    expect(result.avgStability).toBe(3.0);
    expect(result.isReady).toBe(false);
  });

  it('computes avgStability only from graduated cards', () => {
    const cards = [
      makeCurriculumCard('c1'),
      makeCurriculumCard('c2'),
      makeCurriculumCard('c3'),
    ];
    const states: CardStateRow[] = [
      makeCardStateRow('c1', State.Review, 10.0),
      makeCardStateRow('c2', State.Learning, 1.0),
      makeCardStateRow('c3', State.Review, 6.0),
    ];

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.avgStability).toBe(8.0);
  });

  it('handles empty curriculum', () => {
    const result = computeZeszytReadiness([], [], 1);

    expect(result.totalCards).toBe(0);
    expect(result.graduatedPercent).toBe(0);
    expect(result.isReady).toBe(false);
  });

  it('returns isReady=true at exact boundary (80% + stability 5.0)', () => {
    const cards = Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`));
    // 4 out of 5 = 80%
    const states = Array.from({ length: 4 }, (_, i) =>
      makeCardStateRow(`c${i}`, State.Review, STABILITY_THRESHOLD),
    );

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.graduatedPercent).toBe(GRADUATED_THRESHOLD);
    expect(result.avgStability).toBe(STABILITY_THRESHOLD);
    expect(result.isReady).toBe(true);
  });

  it('returns isReady=true when above thresholds', () => {
    const cards = Array.from({ length: 10 }, (_, i) => makeCurriculumCard(`c${i}`));
    // 9 out of 10 = 90%
    const states = Array.from({ length: 9 }, (_, i) =>
      makeCardStateRow(`c${i}`, State.Review, 7.5),
    );

    const result = computeZeszytReadiness(cards, states, 1);

    expect(result.graduatedPercent).toBe(90);
    expect(result.avgStability).toBe(7.5);
    expect(result.isReady).toBe(true);
  });
});

describe('shouldSuggestUnlock', () => {
  it('returns suggestion when ready', () => {
    const readiness = computeZeszytReadiness(
      Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`)),
      Array.from({ length: 5 }, (_, i) => makeCardStateRow(`c${i}`, State.Review, 7.0)),
      1,
    );

    const result = shouldSuggestUnlock(readiness, 1);
    expect(result).toEqual({ nextZeszytNumber: 2 });
  });

  it('returns null when not ready', () => {
    const readiness = computeZeszytReadiness(
      Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`)),
      [makeCardStateRow('c0', State.Review, 7.0)],
      1,
    );

    const result = shouldSuggestUnlock(readiness, 1);
    expect(result).toBeNull();
  });

  it('returns null when readiness is for wrong zeszyt', () => {
    const readiness = computeZeszytReadiness(
      Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`)),
      Array.from({ length: 5 }, (_, i) => makeCardStateRow(`c${i}`, State.Review, 7.0)),
      2,
    );

    const result = shouldSuggestUnlock(readiness, 3);
    expect(result).toBeNull();
  });

  it('returns null for zeszyt 18 (no next zeszyt)', () => {
    const readiness = computeZeszytReadiness(
      Array.from({ length: 5 }, (_, i) => makeCurriculumCard(`c${i}`)),
      Array.from({ length: 5 }, (_, i) => makeCardStateRow(`c${i}`, State.Review, 7.0)),
      18,
    );

    const result = shouldSuggestUnlock(readiness, 18);
    expect(result).toBeNull();
  });
});

// ---- Integration tests (with DB via server bridge) ----

describe('checkProgressionSuggestion (integration)', () => {
  beforeEach(() => {
    __setTestProfile(`test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(() => {
    __teardown();
  });

  it('returns null with fresh DB (no reviews)', async () => {
    await setSetting('child_name', 'Apolonia');
    const result = await checkProgressionSuggestion('Apolonia');
    expect(result).toBeNull();
  });

  it('returns suggestion when z1 cards are graduated with sufficient stability', async () => {
    await setSetting('child_name', 'Apolonia');
    const z1CardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-o', 'z1-v-e', 'z1-v-y'];

    // Graduate all 7 cards (100%)
    for (const id of z1CardIds) {
      const card = initializeCard(new Date('2025-01-01'));
      // Manually set to Review state with high stability
      const reviewCard = {
        ...card,
        state: State.Review,
        stability: 8.0,
        reps: 5,
      };
      await upsertCardState(id, reviewCard);
    }

    const result = await checkProgressionSuggestion('Apolonia');
    expect(result).not.toBeNull();
    expect(result?.nextZeszytNumber).toBe(2);
    expect(result?.message).toContain('Apolonia');
    expect(result?.message).toContain('Zeszyt 2');
  });

  it('returns null at 60% graduated', async () => {
    await setSetting('child_name', 'Ania');
    const z1CardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-o', 'z1-v-e', 'z1-v-y'];

    // Graduate only 4 out of 7 = ~57%
    for (let i = 0; i < 4; i++) {
      const id = z1CardIds[i];
      if (!id) continue;
      const card = initializeCard(new Date('2025-01-01'));
      const reviewCard = { ...card, state: State.Review, stability: 8.0, reps: 5 };
      await upsertCardState(id, reviewCard);
    }

    const result = await checkProgressionSuggestion('Ania');
    expect(result).toBeNull();
  });

  it('suggestion disappears after unlock', async () => {
    await setSetting('child_name', 'Apolonia');
    const z1CardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-o', 'z1-v-e', 'z1-v-y'];

    for (const id of z1CardIds) {
      const card = initializeCard(new Date('2025-01-01'));
      const reviewCard = { ...card, state: State.Review, stability: 8.0, reps: 5 };
      await upsertCardState(id, reviewCard);
    }

    // Before unlock: suggestion present
    const before = await checkProgressionSuggestion('Apolonia');
    expect(before).not.toBeNull();

    // Unlock z2 — now highest unlocked is 2, so z2 readiness is checked (fresh = not ready)
    await unlockZeszyt(2, new Date('2025-02-01'));

    const after = await checkProgressionSuggestion('Apolonia');
    expect(after).toBeNull();
  });

  it('message includes child name', async () => {
    const z1CardIds = ['z1-v-a', 'z1-v-u', 'z1-v-ó', 'z1-v-i', 'z1-v-o', 'z1-v-e', 'z1-v-y'];

    for (const id of z1CardIds) {
      const card = initializeCard(new Date('2025-01-01'));
      const reviewCard = { ...card, state: State.Review, stability: 8.0, reps: 5 };
      await upsertCardState(id, reviewCard);
    }

    const result = await checkProgressionSuggestion('Zuzia');
    expect(result).not.toBeNull();
    expect(result?.message).toContain('Zuzia');
  });
});
