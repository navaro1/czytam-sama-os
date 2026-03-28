// ---------------------------------------------------------------------------
// Session Engine — pure-function state machine + async DB operations
// ---------------------------------------------------------------------------

import type { AppRating, SessionCard } from '@/types';
import { SessionCardSource } from '@/types';
import { buildSessionQueue } from './spacing';
import { getNextNewCard, getCardById } from '@/data/curriculum';
import { initializeCard, rateCard } from './fsrs';
import {
  getDueCardStates,
  getUnlockedZeszyty,
  getAllSeenCardIds,
  upsertCardState,
  endOrphanedSessions,
  createSession,
  updateSession,
  getCardState,
  recordReview,
  getSetting,
} from '@/db';

// Re-export for API stability
export { SessionCardSource, buildSessionQueue };
export type { SessionCard };

// ---- Types ----

export interface SessionConfig {
  readonly newCardsPerSession: number;
  readonly maxCardsPerSession: number;
  readonly hardTimeLimitMinutes: number;
}

export interface CompletedCard {
  readonly curriculumCardId: string;
  readonly source: SessionCardSource;
  readonly rating: AppRating;
}

export interface SessionState {
  readonly sessionId: number;
  readonly startedAt: Date;
  readonly config: SessionConfig;
  readonly queue: readonly SessionCard[];
  readonly currentIndex: number;
  readonly completedCards: readonly CompletedCard[];
  readonly newCardsIntroduced: number;
  readonly reviewCardsShown: number;
  readonly correctCount: number;
}

export type SessionEndReason = 'completed' | 'time_limit' | 'manual_end';

export interface SessionSummary {
  readonly sessionId: number;
  readonly totalCards: number;
  readonly newCardsCount: number;
  readonly reviewCardsCount: number;
  readonly correctCount: number;
  readonly durationMs: number;
  readonly status: SessionEndReason;
}

// ---- Pure Functions ----

export function getCurrentCard(state: SessionState): SessionCard | null {
  return state.queue[state.currentIndex] ?? null;
}

export function advanceSession(state: SessionState, rating: AppRating): SessionState {
  const current = getCurrentCard(state);
  if (!current) return state;

  const isCorrect = rating === 'tak' || rating === 'łatwe';
  const isNewCard = current.source === SessionCardSource.New;
  const isReviewCard = current.source === SessionCardSource.Review;

  return {
    ...state,
    currentIndex: state.currentIndex + 1,
    completedCards: [
      ...state.completedCards,
      {
        curriculumCardId: current.curriculumCardId,
        source: current.source,
        rating,
      },
    ],
    newCardsIntroduced: state.newCardsIntroduced + (isNewCard ? 1 : 0),
    reviewCardsShown: state.reviewCardsShown + (isReviewCard ? 1 : 0),
    correctCount: state.correctCount + (isCorrect ? 1 : 0),
  };
}

export function isTimeLimitReached(state: SessionState, now: Date): boolean {
  const elapsedMs = now.getTime() - state.startedAt.getTime();
  return elapsedMs >= state.config.hardTimeLimitMinutes * 60 * 1000;
}

// ---- Async DB Functions ----

const DEFAULT_NEW_CARDS = 2;
const DEFAULT_MAX_CARDS = 12;
const HARD_TIME_LIMIT_MINUTES = 12;

export async function loadSessionConfig(): Promise<SessionConfig> {
  const newCardsRaw = await getSetting('new_cards_per_session');
  const maxCardsRaw = await getSetting('max_cards_per_session');
  const timeLimitRaw = await getSetting('session_time_minutes');

  return {
    newCardsPerSession: newCardsRaw ? parseInt(newCardsRaw, 10) : DEFAULT_NEW_CARDS,
    maxCardsPerSession: maxCardsRaw ? parseInt(maxCardsRaw, 10) : DEFAULT_MAX_CARDS,
    hardTimeLimitMinutes: timeLimitRaw ? parseInt(timeLimitRaw, 10) : HARD_TIME_LIMIT_MINUTES,
  };
}

export async function startSession(config: SessionConfig, now: Date): Promise<SessionState> {
  // 0. Clean up any orphaned in_progress sessions from prior runs/HMR
  await endOrphanedSessions();

  // 1. Get due review cards, sorted by due ASC
  //    Filter out orphaned cards whose curriculum entry was removed
  const allDueCards = await getDueCardStates(now);
  const dueCards = allDueCards.filter(c => getCardById(c.curriculumCardId));
  dueCards.sort((a, b) => a.fsrsCard.due.getTime() - b.fsrsCard.due.getTime());

  // 2. Get unlocked zeszyty
  const unlockedRows = await getUnlockedZeszyty();
  const unlockedNums = unlockedRows.map(r => r.zeszyt_number);

  // 3. Get already-seen card IDs
  const seenIds = await getAllSeenCardIds();

  // 4. Pick new cards up to config limit
  const newCardIds: string[] = [];
  const mutableSeenIds = new Set(seenIds);
  for (let i = 0; i < config.newCardsPerSession; i++) {
    const next = getNextNewCard(unlockedNums, mutableSeenIds);
    if (!next) break;
    newCardIds.push(next.id);
    mutableSeenIds.add(next.id);
  }

  // 5. Clamp review count so total unique cards <= maxCardsPerSession
  const maxReview = Math.max(0, config.maxCardsPerSession - newCardIds.length);
  const reviewCards = dueCards.slice(0, maxReview);
  const reviewCardIds = reviewCards.map(sc => sc.curriculumCardId);

  // 6. Initialize FSRS state for new cards
  for (const cardId of newCardIds) {
    const newCard = initializeCard(now);
    await upsertCardState(cardId, newCard);
  }

  // 7. Build the session queue
  const queue = buildSessionQueue(reviewCardIds, newCardIds);

  // 8. Create session record in DB
  const sessionId = await createSession(now);

  // 9. Return initial SessionState
  return {
    sessionId,
    startedAt: now,
    config,
    queue,
    currentIndex: 0,
    completedCards: [],
    newCardsIntroduced: 0,
    reviewCardsShown: 0,
    correctCount: 0,
  };
}

export async function persistCardReview(
  sessionId: number,
  cardId: string,
  rating: AppRating,
  now: Date,
): Promise<void> {
  // Get current FSRS card state (or initialize if missing)
  const existing = await getCardState(cardId);
  const fsrsCard = existing ?? initializeCard(now);

  // Rate through FSRS
  const result = rateCard(fsrsCard, rating, now);

  // Persist atomically
  await recordReview({
    cardId,
    updatedCard: result.card,
    sessionId,
    rating: result.log.rating,
    stateBefore: fsrsCard.state,
    stateAfter: result.card.state,
    dueBefore: fsrsCard.due,
    stabilityBefore: fsrsCard.stability,
    difficultyBefore: fsrsCard.difficulty,
    elapsedDays: result.log.elapsed_days,
    scheduledDays: result.log.scheduled_days,
    reviewAt: now,
  });
}

export async function endSession(
  state: SessionState,
  now: Date,
  reason: SessionEndReason,
): Promise<SessionSummary> {
  const durationMs = now.getTime() - state.startedAt.getTime();

  await updateSession(state.sessionId, {
    endedAt: now,
    newCardsCount: state.newCardsIntroduced,
    reviewCardsCount: state.reviewCardsShown,
    totalCards: state.completedCards.length,
    correctCount: state.correctCount,
    status: reason,
    stickerEarned: 1, // Always award sticker (growth mindset)
  });

  return {
    sessionId: state.sessionId,
    totalCards: state.completedCards.length,
    newCardsCount: state.newCardsIntroduced,
    reviewCardsCount: state.reviewCardsShown,
    correctCount: state.correctCount,
    durationMs,
    status: reason,
  };
}
