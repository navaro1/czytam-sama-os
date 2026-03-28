// ---------------------------------------------------------------------------
// Streak engine — pure functions for streak tracking (F-021)
// ---------------------------------------------------------------------------

import type { SessionRow, StickerRow } from '@/db/schema';

// ---- Types ----

export interface StreakData {
  readonly currentStreak: number;
  readonly longestStreak: number;
  readonly milestoneReached: number | null;
}

export const MILESTONES = [7, 14, 30, 60, 90] as const;

// ---- Helpers ----

function toDateKey(iso: string): string {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T') + 'Z';
  const d = new Date(normalized);
  if (isNaN(d.getTime())) return iso;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function todayKey(today: Date): string {
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function prevDay(dateKey: string): string {
  const d = new Date(dateKey + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - 1);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}

// ---- Core functions ----

export function computeStreak(
  sessions: readonly SessionRow[],
  today: Date,
): StreakData {
  // Extract unique dates from completed sessions
  const completedDates = new Set<string>();
  for (const s of sessions) {
    if (s.status === 'completed') {
      completedDates.add(toDateKey(s.started_at));
    }
  }

  if (completedDates.size === 0) {
    return { currentStreak: 0, longestStreak: 0, milestoneReached: null };
  }

  // Sort dates ascending
  const sorted = [...completedDates].sort();

  // Compute longest streak across all dates
  let longestStreak = 1;
  let runLength = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (prev !== undefined && curr !== undefined && prevDay(curr) === prev) {
      runLength++;
      if (runLength > longestStreak) longestStreak = runLength;
    } else {
      runLength = 1;
    }
  }

  // Compute current streak: walk backwards from today
  const tk = todayKey(today);
  if (!completedDates.has(tk)) {
    // No session today — streak is 0
    return { currentStreak: 0, longestStreak, milestoneReached: null };
  }

  let currentStreak = 1;
  let checkDay = prevDay(tk);
  while (completedDates.has(checkDay)) {
    currentStreak++;
    checkDay = prevDay(checkDay);
  }

  // Update longest if current is longer
  if (currentStreak > longestStreak) {
    longestStreak = currentStreak;
  }

  return { currentStreak, longestStreak, milestoneReached: null };
}

export function checkMilestone(
  currentStreak: number,
  existingStickers: readonly StickerRow[],
): number | null {
  const awardedMilestones = new Set<string>();
  for (const s of existingStickers) {
    if (s.sticker_type.startsWith('streak_')) {
      awardedMilestones.add(s.sticker_type);
    }
  }

  for (const m of MILESTONES) {
    if (currentStreak >= m && !awardedMilestones.has(`streak_${m}`)) {
      return m;
    }
  }

  return null;
}
