import {
  fsrs,
  generatorParameters,
  createEmptyCard,
  Rating,
  type Card,
  type DateInput,
  type FSRSParameters,
  type FSRS,
  type Grade,
  type RecordLogItem,
} from 'ts-fsrs';
import type { AppRating, ScheduledCard } from '@/types';

const APP_RATING_TO_FSRS: Record<AppRating, Grade> = {
  nie: Rating.Again,
  tak: Rating.Good,
  'łatwe': Rating.Easy,
};

const EXPECTED_W_LENGTH = 21;

export const CHILD_FSRS_PARAMS: FSRSParameters = generatorParameters({
  request_retention: 0.93,
  maximum_interval: 60,
  enable_fuzz: true,
  enable_short_term: true,
  w: [
    0.212, 0.65, 1.2, 4.0,
    6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666,
    0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014,
    1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
  ],
});

export function createScheduler(params?: FSRSParameters): FSRS {
  return fsrs(params ?? CHILD_FSRS_PARAMS);
}

const defaultScheduler = createScheduler();
let activeScheduler: FSRS = defaultScheduler;

/**
 * Load custom FSRS parameters from DB settings.
 * Returns custom params if valid, otherwise falls back to CHILD_FSRS_PARAMS.
 */
export async function loadActiveParams(): Promise<FSRSParameters> {
  try {
    // Dynamic import to avoid circular dependency with db
    const { getSetting } = await import('@/db/queries');
    const raw = await getSetting('fsrs_custom_w');
    if (!raw) return CHILD_FSRS_PARAMS;

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== EXPECTED_W_LENGTH) {
      return CHILD_FSRS_PARAMS;
    }

    const w = parsed as number[];
    if (!w.every((v) => typeof v === 'number' && isFinite(v))) {
      return CHILD_FSRS_PARAMS;
    }

    return generatorParameters({
      ...CHILD_FSRS_PARAMS,
      w,
    });
  } catch {
    return CHILD_FSRS_PARAMS;
  }
}

/**
 * Initialize the active scheduler from DB settings.
 * Call at session start to pick up any optimized parameters.
 */
export async function initializeActiveScheduler(): Promise<void> {
  const params = await loadActiveParams();
  activeScheduler = fsrs(params);
}

export function getActiveScheduler(): FSRS {
  return activeScheduler;
}

export function rateCard(
  fsrsCard: Card,
  appRating: AppRating,
  now: DateInput,
  scheduler: FSRS = activeScheduler,
): RecordLogItem {
  const grade = APP_RATING_TO_FSRS[appRating];
  const result = scheduler.next(fsrsCard, now, grade);

  // Normalize due date to midnight (local time) for day-level intervals.
  // Cards become available at the start of the due day, not at the exact
  // time they were last reviewed.
  if (result.card.scheduled_days >= 1) {
    const due = new Date(result.card.due);
    due.setHours(0, 0, 0, 0);
    return { card: { ...result.card, due }, log: result.log };
  }

  return result;
}

export function initializeCard(now?: DateInput): Card {
  return createEmptyCard(now);
}

export function getDueCards(
  cards: readonly ScheduledCard[],
  now: Date,
): ScheduledCard[] {
  return cards.filter((sc) => sc.fsrsCard.due <= now);
}
