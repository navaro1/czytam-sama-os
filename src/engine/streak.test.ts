import { describe, it, expect } from 'vitest';
import type { SessionRow, StickerRow } from '@/db/schema';
import { computeStreak, checkMilestone } from './streak';

// ---- Factory ----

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

function makeSticker(overrides: Partial<StickerRow> = {}): StickerRow {
  return {
    id: 1,
    session_id: 1,
    sticker_type: 'session',
    earned_at: '2025-01-15 10:00:00',
    ...overrides,
  };
}

// ---- computeStreak ----

describe('computeStreak', () => {
  it('returns 0 for empty sessions', () => {
    const result = computeStreak([], new Date('2025-01-15'));
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
  });

  it('returns streak 1 for single session today', () => {
    const sessions = [makeSession({ started_at: '2025-01-15 10:00:00' })];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });

  it('returns streak 3 for 3 consecutive days', () => {
    const sessions = [
      makeSession({ id: 1, started_at: '2025-01-13 10:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-14 10:00:00' }),
      makeSession({ id: 3, started_at: '2025-01-15 10:00:00' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it('gap resets current streak', () => {
    const sessions = [
      makeSession({ id: 1, started_at: '2025-01-12 10:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-13 10:00:00' }),
      // gap on Jan 14
      makeSession({ id: 3, started_at: '2025-01-15 10:00:00' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(2);
  });

  it('multiple sessions same day count as 1', () => {
    const sessions = [
      makeSession({ id: 1, started_at: '2025-01-15 09:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-15 14:00:00' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T15:00:00Z'));
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });

  it('returns 0 when today has no session (even if yesterday had one)', () => {
    const sessions = [
      makeSession({ started_at: '2025-01-14 10:00:00' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(1);
  });

  it('ignores non-completed sessions', () => {
    const sessions = [
      makeSession({ started_at: '2025-01-15 10:00:00', status: 'interrupted' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(0);
  });

  it('tracks longest streak across gaps', () => {
    const sessions = [
      // 5-day streak
      makeSession({ id: 1, started_at: '2025-01-01 10:00:00' }),
      makeSession({ id: 2, started_at: '2025-01-02 10:00:00' }),
      makeSession({ id: 3, started_at: '2025-01-03 10:00:00' }),
      makeSession({ id: 4, started_at: '2025-01-04 10:00:00' }),
      makeSession({ id: 5, started_at: '2025-01-05 10:00:00' }),
      // gap
      // 2-day current streak
      makeSession({ id: 6, started_at: '2025-01-14 10:00:00' }),
      makeSession({ id: 7, started_at: '2025-01-15 10:00:00' }),
    ];
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(5);
  });

  it('returns no negative values', () => {
    const result = computeStreak([], new Date('2025-01-15'));
    expect(result.currentStreak).toBeGreaterThanOrEqual(0);
    expect(result.longestStreak).toBeGreaterThanOrEqual(0);
  });

  it('handles 7-day streak correctly', () => {
    const sessions = Array.from({ length: 7 }, (_, i) =>
      makeSession({ id: i + 1, started_at: `2025-01-${String(9 + i).padStart(2, '0')} 10:00:00` }),
    );
    const result = computeStreak(sessions, new Date('2025-01-15T12:00:00Z'));
    expect(result.currentStreak).toBe(7);
    expect(result.longestStreak).toBe(7);
  });
});

// ---- checkMilestone ----

describe('checkMilestone', () => {
  it('returns 7 for 7-day streak with no prior milestone', () => {
    const result = checkMilestone(7, []);
    expect(result).toBe(7);
  });

  it('returns 14 for 14-day streak when 7 already awarded', () => {
    const stickers = [makeSticker({ sticker_type: 'streak_7' })];
    const result = checkMilestone(14, stickers);
    expect(result).toBe(14);
  });

  it('returns 30 for 30-day streak when 7 and 14 already awarded', () => {
    const stickers = [
      makeSticker({ sticker_type: 'streak_7' }),
      makeSticker({ sticker_type: 'streak_14' }),
    ];
    const result = checkMilestone(30, stickers);
    expect(result).toBe(30);
  });

  it('returns null when current milestone already awarded', () => {
    const stickers = [makeSticker({ sticker_type: 'streak_7' })];
    const result = checkMilestone(7, stickers);
    expect(result).toBeNull();
  });

  it('returns null for streak below any milestone', () => {
    const result = checkMilestone(5, []);
    expect(result).toBeNull();
  });

  it('returns earliest unawarded milestone', () => {
    // streak=30, but only streak_30 awarded, streak_7 and streak_14 not yet
    const stickers = [makeSticker({ sticker_type: 'streak_30' })];
    const result = checkMilestone(30, stickers);
    expect(result).toBe(7);
  });

  it('ignores non-streak stickers', () => {
    const stickers = [makeSticker({ sticker_type: 'session' })];
    const result = checkMilestone(7, stickers);
    expect(result).toBe(7);
  });
});
