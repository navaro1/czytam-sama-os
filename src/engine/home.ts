// ---------------------------------------------------------------------------
// Home screen status — pure logic, no React
// ---------------------------------------------------------------------------

import type { SessionRow } from '@/db/schema';

// ---- Daily progress ----

export interface DailyProgress {
  readonly sessionsToday: number;
  readonly cardsToday: number;
}

function formatDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function computeDailyProgress(
  sessions: readonly SessionRow[],
  today: Date,
): DailyProgress {
  const todayStr = formatDateKey(today);

  let sessionsToday = 0;
  let cardsToday = 0;

  for (const s of sessions) {
    const normalized = s.started_at.includes('T')
      ? s.started_at
      : s.started_at.replace(' ', 'T') + 'Z';
    const d = new Date(normalized);
    if (isNaN(d.getTime())) continue;

    if (formatDateKey(d) === todayStr) {
      sessionsToday++;
      cardsToday += s.total_cards;
    }
  }

  return { sessionsToday, cardsToday };
}

// ---- Home screen status ----

export interface HomeScreenData {
  readonly dueCardCount: number;
  readonly hasNewCards: boolean;
}

export interface HomeScreenStatus {
  readonly statusText: string;
  readonly canStartSession: boolean;
}

/**
 * Polish pluralization for "karta":
 *   1         → "1 karta czeka"
 *   2, 3, 4   → "X karty czekają"
 *   5–21      → "X kart czeka"
 *   22–24     → "X karty czekają"  (teens are exception: 12-14 → "kart czeka")
 */
export function formatDueCardText(count: number): string {
  if (count === 1) return '1 karta czeka';

  const lastTwo = count % 100;
  const lastOne = count % 10;

  // teens (11-19) always use "kart czeka"
  if (lastTwo >= 10 && lastTwo <= 19) {
    return `${count} kart czeka`;
  }

  // 2-4 ending (but not 12-14) use "karty czekają"
  if (lastOne >= 2 && lastOne <= 4) {
    return `${count} karty czekają`;
  }

  // everything else: "kart czeka"
  return `${count} kart czeka`;
}

export function getHomeScreenStatus(data: HomeScreenData): HomeScreenStatus {
  if (data.dueCardCount > 0) {
    return {
      statusText: formatDueCardText(data.dueCardCount),
      canStartSession: true,
    };
  }

  if (data.hasNewCards) {
    return {
      statusText: 'Nowe sylaby do nauki!',
      canStartSession: true,
    };
  }

  return {
    statusText: 'Wszystko powtórzone!',
    canStartSession: false,
  };
}
