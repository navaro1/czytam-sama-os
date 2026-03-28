import { describe, it, expect } from 'vitest';
import { formatDueCardText, getHomeScreenStatus, computeDailyProgress } from './home';
import type { SessionRow } from '@/db/schema';

describe('formatDueCardText', () => {
  it('returns singular for 1', () => {
    expect(formatDueCardText(1)).toBe('1 karta czeka');
  });

  it('returns "karty czekają" for 2-4', () => {
    expect(formatDueCardText(3)).toBe('3 karty czekają');
  });

  it('returns "kart czeka" for 5+', () => {
    expect(formatDueCardText(5)).toBe('5 kart czeka');
  });

  it('returns "kart czeka" for teens (12)', () => {
    expect(formatDueCardText(12)).toBe('12 kart czeka');
  });

  it('returns "karty czekają" for 22 (not a teen)', () => {
    expect(formatDueCardText(22)).toBe('22 karty czekają');
  });

  it('returns "kart czeka" for 0', () => {
    expect(formatDueCardText(0)).toBe('0 kart czeka');
  });

  it('returns "kart czeka" for 11', () => {
    expect(formatDueCardText(11)).toBe('11 kart czeka');
  });

  it('returns "kart czeka" for 100', () => {
    expect(formatDueCardText(100)).toBe('100 kart czeka');
  });
});

describe('getHomeScreenStatus', () => {
  it('returns due card text when due cards exist', () => {
    const result = getHomeScreenStatus({ dueCardCount: 5, hasNewCards: false });
    expect(result.statusText).toBe('5 kart czeka');
    expect(result.canStartSession).toBe(true);
  });

  it('prefers due cards over new cards', () => {
    const result = getHomeScreenStatus({ dueCardCount: 3, hasNewCards: true });
    expect(result.statusText).toBe('3 karty czekają');
    expect(result.canStartSession).toBe(true);
  });

  it('returns new cards message when no due but new available', () => {
    const result = getHomeScreenStatus({ dueCardCount: 0, hasNewCards: true });
    expect(result.statusText).toBe('Nowe sylaby do nauki!');
    expect(result.canStartSession).toBe(true);
  });

  it('returns all-done message when nothing to do', () => {
    const result = getHomeScreenStatus({ dueCardCount: 0, hasNewCards: false });
    expect(result.statusText).toBe('Wszystko powtórzone!');
    expect(result.canStartSession).toBe(false);
  });
});

// ---- computeDailyProgress ----

function makeSession(started_at: string, total_cards: number): SessionRow {
  return {
    id: 1,
    started_at,
    ended_at: null,
    new_cards_count: 0,
    review_cards_count: 0,
    total_cards,
    correct_count: 0,
    status: 'completed',
    sticker_earned: 0,
    created_at: started_at,
  };
}

describe('computeDailyProgress', () => {
  const today = new Date(2025, 5, 15, 14, 0, 0); // June 15, 2025 14:00

  it('returns zeros when no sessions', () => {
    const result = computeDailyProgress([], today);
    expect(result).toEqual({ sessionsToday: 0, cardsToday: 0 });
  });

  it('returns zeros when sessions are from other days', () => {
    const sessions = [
      makeSession('2025-06-14 10:00:00', 8),
      makeSession('2025-06-13 09:00:00', 5),
    ];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 0, cardsToday: 0 });
  });

  it('counts a single session today', () => {
    const sessions = [makeSession('2025-06-15 10:00:00', 12)];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 1, cardsToday: 12 });
  });

  it('sums multiple sessions today', () => {
    const sessions = [
      makeSession('2025-06-15 08:00:00', 10),
      makeSession('2025-06-15 14:00:00', 8),
    ];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 2, cardsToday: 18 });
  });

  it('only counts today among a mix of dates', () => {
    const sessions = [
      makeSession('2025-06-14 10:00:00', 5),
      makeSession('2025-06-15 09:00:00', 7),
      makeSession('2025-06-15 15:00:00', 3),
      makeSession('2025-06-16 08:00:00', 12),
    ];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 2, cardsToday: 10 });
  });

  it('handles ISO format with T separator', () => {
    const sessions = [makeSession('2025-06-15T10:00:00Z', 6)];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 1, cardsToday: 6 });
  });

  it('skips sessions with invalid started_at', () => {
    const sessions = [
      makeSession('not-a-date', 10),
      makeSession('2025-06-15 12:00:00', 4),
    ];
    const result = computeDailyProgress(sessions, today);
    expect(result).toEqual({ sessionsToday: 1, cardsToday: 4 });
  });
});
