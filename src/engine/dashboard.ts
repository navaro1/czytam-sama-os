// ---------------------------------------------------------------------------
// Dashboard engine — pure functions for parent dashboard data (F-014)
// ---------------------------------------------------------------------------

import type { SessionRow, CardStateRow, ReviewLogRow } from '@/db/schema';
import type { CurriculumCard } from '@/types';

// ---- Types ----

export interface SessionStat {
  readonly id: number;
  readonly date: string;
  readonly durationMinutes: number;
  readonly totalCards: number;
  readonly correctPercent: number;
}

export interface ProgressPoint {
  readonly date: string;
  readonly cumulativeCards: number;
}

export interface DifficultCard {
  readonly cardId: string;
  readonly frontText: string;
  readonly stability: number;
  readonly lapses: number;
}

// ---- Polish date formatting ----

const POLISH_MONTHS = [
  'sty', 'lut', 'mar', 'kwi', 'maj', 'cze',
  'lip', 'sie', 'wrz', 'paź', 'lis', 'gru',
] as const;

export function formatPolishDate(iso: string): string {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const month = POLISH_MONTHS[d.getMonth()] ?? '';
  return `${day} ${month}`;
}

// ---- Session stats ----

export function computeSessionStats(sessions: readonly SessionRow[]): SessionStat[] {
  return sessions.map((s) => {
    let durationMinutes = 0;
    if (s.ended_at) {
      const start = new Date(s.started_at.includes('T') ? s.started_at : s.started_at.replace(' ', 'T') + 'Z');
      const end = new Date(s.ended_at.includes('T') ? s.ended_at : s.ended_at.replace(' ', 'T') + 'Z');
      durationMinutes = Math.max(0, Math.round((end.getTime() - start.getTime()) / 60_000));
    }

    const correctPercent = s.total_cards > 0
      ? Math.round((s.correct_count / s.total_cards) * 100)
      : 0;

    return {
      id: s.id,
      date: formatPolishDate(s.started_at),
      durationMinutes,
      totalCards: s.total_cards,
      correctPercent,
    };
  });
}

// ---- Progress trend ----

function toDateKey(iso: string): string {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const STATE_REVIEW = 2;

export function computeProgressTrend(reviewLogs: readonly ReviewLogRow[]): ProgressPoint[] {
  if (reviewLogs.length === 0) return [];

  // Track unique cards that reached Review state, grouped by day
  const reachedReviewByDay = new Map<string, Set<string>>();
  const allReviewedCards = new Set<string>();

  for (const log of reviewLogs) {
    if (log.state_after === STATE_REVIEW) {
      const dayKey = toDateKey(log.review_at);
      allReviewedCards.add(log.card_id);

      const existing = reachedReviewByDay.get(dayKey);
      if (existing) {
        existing.add(log.card_id);
      } else {
        reachedReviewByDay.set(dayKey, new Set([log.card_id]));
      }
    }
  }

  if (reachedReviewByDay.size === 0) return [];

  // Sort days chronologically
  const sortedDays = [...reachedReviewByDay.keys()].sort();

  // Build cumulative unique count
  const seen = new Set<string>();
  const points: ProgressPoint[] = [];

  for (const day of sortedDays) {
    const dayCards = reachedReviewByDay.get(day);
    if (dayCards) {
      for (const cardId of dayCards) {
        seen.add(cardId);
      }
    }
    points.push({
      date: formatPolishDate(day),
      cumulativeCards: seen.size,
    });
  }

  return points;
}

// ---- Stuck cards (F-023) ----

export interface StuckCard {
  readonly cardId: string;
  readonly frontText: string;
  readonly stability: number;
  readonly lapses: number;
}

export function findStuckCards(
  cardStates: readonly CardStateRow[],
  curriculumById: ReadonlyMap<string, CurriculumCard>,
): StuckCard[] {
  return cardStates
    .filter((cs) => cs.lapses >= 4 && cs.stability < 1.0)
    .map((cs) => {
      const curriculum = curriculumById.get(cs.card_id);
      return {
        cardId: cs.card_id,
        frontText: curriculum?.frontText ?? cs.card_id,
        stability: Math.round(cs.stability * 100) / 100,
        lapses: cs.lapses,
      };
    });
}

// ---- Streak for dashboard (F-021) ----

export function computeStreakForDashboard(
  sessions: readonly SessionRow[],
  today: Date,
): { readonly current: number; readonly longest: number } {
  // Inline streak computation to avoid circular dependency
  const completedDates = new Set<string>();
  for (const s of sessions) {
    if (s.status === 'completed') {
      const iso = s.started_at;
      const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
      const d = new Date(normalized);
      if (!isNaN(d.getTime())) {
        completedDates.add(
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
        );
      }
    }
  }

  if (completedDates.size === 0) return { current: 0, longest: 0 };

  const sorted = [...completedDates].sort();

  // Compute longest streak
  let longestStreak = 1;
  let runLength = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (prev !== undefined && curr !== undefined) {
      const pd = new Date(curr + 'T12:00:00Z');
      pd.setUTCDate(pd.getUTCDate() - 1);
      const prevExpected = `${pd.getUTCFullYear()}-${String(pd.getUTCMonth() + 1).padStart(2, '0')}-${String(pd.getUTCDate()).padStart(2, '0')}`;
      if (prevExpected === prev) {
        runLength++;
        if (runLength > longestStreak) longestStreak = runLength;
      } else {
        runLength = 1;
      }
    }
  }

  // Current streak
  const tk = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  if (!completedDates.has(tk)) return { current: 0, longest: longestStreak };

  let current = 1;
  let checkDay = tk;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const d = new Date(checkDay + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() - 1);
    checkDay = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    if (completedDates.has(checkDay)) {
      current++;
    } else {
      break;
    }
  }

  if (current > longestStreak) longestStreak = current;

  return { current, longest: longestStreak };
}

// ---- Difficult cards ----

export function findDifficultCards(
  cardStates: readonly CardStateRow[],
  curriculumById: ReadonlyMap<string, CurriculumCard>,
): DifficultCard[] {
  return cardStates.map((cs) => {
    const curriculum = curriculumById.get(cs.card_id);
    return {
      cardId: cs.card_id,
      frontText: curriculum?.frontText ?? cs.card_id,
      stability: Math.round(cs.stability * 100) / 100,
      lapses: cs.lapses,
    };
  });
}
