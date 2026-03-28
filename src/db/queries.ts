// ---------------------------------------------------------------------------
// RPC proxy — thin client that calls server-side query functions via fetch
// ---------------------------------------------------------------------------

import { State, type Card } from 'ts-fsrs';
import type { ScheduledCard } from '@/types';
import type {
  CardStateRow,
  ReviewLogRow,
  SessionRow,
  CurriculumProgressRow,
  SettingRow,
  StickerRow,
} from './schema';

// ---- Helpers ----

function getProfileId(): string {
  if (typeof window === 'undefined') return 'default';
  return localStorage.getItem('sama-czytam-active-profile') ?? 'default';
}

async function rpc<T>(fn: string, args: unknown[]): Promise<T> {
  const res = await fetch('/api/rpc', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId: getProfileId(), fn, args }),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({})) as { error?: string };
    throw new Error(`RPC error: ${body.error ?? res.statusText}`);
  }
  const json = await res.json() as { result: T };
  return json.result;
}

function dateToIso(d: Date): string {
  return d.toISOString().replace('T', ' ').replace('Z', '');
}

function isoToDate(s: string): Date {
  const normalized = s.includes('T') ? s : s.replace(' ', 'T') + 'Z';
  return new Date(normalized);
}

function rowToCard(row: CardStateRow): Card {
  return {
    due: isoToDate(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state as State,
    last_review: row.last_review ? isoToDate(row.last_review) : undefined,
  };
}

function rowToScheduledCard(row: CardStateRow): ScheduledCard {
  return {
    curriculumCardId: row.card_id,
    fsrsCard: rowToCard(row),
  };
}

// ---- cardStates ----

export async function upsertCardState(cardId: string, card: Card): Promise<void> {
  await rpc<void>('upsertCardState', [
    cardId,
    dateToIso(card.due),
    card.stability,
    card.difficulty,
    card.elapsed_days,
    card.scheduled_days,
    card.learning_steps,
    card.reps,
    card.lapses,
    card.state,
    card.last_review ? dateToIso(card.last_review) : null,
  ]);
}

export async function getCardState(cardId: string): Promise<Card | null> {
  const row = await rpc<CardStateRow | null>('getCardState', [cardId]);
  return row ? rowToCard(row) : null;
}

export async function getDueCardStates(now: Date): Promise<ScheduledCard[]> {
  const rows = await rpc<CardStateRow[]>('getDueCardStates', [dateToIso(now)]);
  return rows.map(rowToScheduledCard);
}

export async function getCardStatesByState(state: State): Promise<ScheduledCard[]> {
  const rows = await rpc<CardStateRow[]>('getCardStatesByState', [state]);
  return rows.map(rowToScheduledCard);
}

export async function countCardsByState(state: State): Promise<number> {
  return rpc<number>('countCardsByState', [state]);
}

export async function getAllSeenCardIds(): Promise<Set<string>> {
  const ids = await rpc<string[]>('getAllSeenCardIds', []);
  return new Set(ids);
}

export async function getCardStatesForCardIds(cardIds: readonly string[]): Promise<CardStateRow[]> {
  if (cardIds.length === 0) return [];
  return rpc<CardStateRow[]>('getCardStatesForCardIds', [[...cardIds]]);
}

// ---- reviewLogs ----

export interface InsertReviewLogParams {
  readonly cardId: string;
  readonly sessionId: number;
  readonly rating: number;
  readonly stateBefore: number;
  readonly stateAfter: number;
  readonly dueBefore: Date;
  readonly stabilityBefore: number;
  readonly difficultyBefore: number;
  readonly elapsedDays: number;
  readonly scheduledDays: number;
  readonly elapsedMs?: number;
  readonly reviewAt: Date;
}

export async function insertReviewLog(params: InsertReviewLogParams): Promise<number> {
  return rpc<number>('insertReviewLog', [
    params.cardId,
    params.sessionId,
    params.rating,
    params.stateBefore,
    params.stateAfter,
    dateToIso(params.dueBefore),
    params.stabilityBefore,
    params.difficultyBefore,
    params.elapsedDays,
    params.scheduledDays,
    params.elapsedMs ?? null,
    dateToIso(params.reviewAt),
  ]);
}

export async function getReviewLogCount(): Promise<number> {
  return rpc<number>('getReviewLogCount', []);
}

export async function getReviewLogsForCard(cardId: string): Promise<ReviewLogRow[]> {
  return rpc<ReviewLogRow[]>('getReviewLogsForCard', [cardId]);
}

export async function getAllReviewLogs(): Promise<ReviewLogRow[]> {
  return rpc<ReviewLogRow[]>('getAllReviewLogs', []);
}

// ---- sessions ----

export interface SessionUpdates {
  readonly endedAt?: Date;
  readonly newCardsCount?: number;
  readonly reviewCardsCount?: number;
  readonly totalCards?: number;
  readonly correctCount?: number;
  readonly status?: string;
  readonly stickerEarned?: number;
}

export async function endOrphanedSessions(): Promise<number> {
  return rpc<number>('endOrphanedSessions', [dateToIso(new Date())]);
}

export async function createSession(startedAt: Date): Promise<number> {
  return rpc<number>('createSession', [dateToIso(startedAt)]);
}

export async function updateSession(id: number, updates: SessionUpdates): Promise<void> {
  const serverUpdates: Record<string, unknown> = {};
  if (updates.endedAt !== undefined) serverUpdates['endedAt'] = dateToIso(updates.endedAt);
  if (updates.newCardsCount !== undefined) serverUpdates['newCardsCount'] = updates.newCardsCount;
  if (updates.reviewCardsCount !== undefined) serverUpdates['reviewCardsCount'] = updates.reviewCardsCount;
  if (updates.totalCards !== undefined) serverUpdates['totalCards'] = updates.totalCards;
  if (updates.correctCount !== undefined) serverUpdates['correctCount'] = updates.correctCount;
  if (updates.status !== undefined) serverUpdates['status'] = updates.status;
  if (updates.stickerEarned !== undefined) serverUpdates['stickerEarned'] = updates.stickerEarned;
  await rpc<void>('updateSession', [id, serverUpdates]);
}

export async function getSession(id: number): Promise<SessionRow | null> {
  return rpc<SessionRow | null>('getSession', [id]);
}

export async function getRecentSessions(limit: number): Promise<SessionRow[]> {
  return rpc<SessionRow[]>('getRecentSessions', [limit]);
}

// ---- settings ----

export async function getSetting(key: string): Promise<string | null> {
  return rpc<string | null>('getSetting', [key]);
}

export async function setSetting(key: string, value: string): Promise<void> {
  await rpc<void>('setSetting', [key, value]);
}

export async function getAllSettings(): Promise<Record<string, string>> {
  return rpc<Record<string, string>>('getAllSettings', []);
}

// ---- curriculumProgress ----

export async function unlockZeszyt(zeszytNumber: number, unlockedAt: Date): Promise<void> {
  await rpc<void>('unlockZeszyt', [zeszytNumber, dateToIso(unlockedAt)]);
}

export async function updateZeszytProgress(
  zeszytNumber: number,
  graduatedPercent: number,
  avgStability: number,
): Promise<void> {
  await rpc<void>('updateZeszytProgress', [zeszytNumber, graduatedPercent, avgStability]);
}

export async function getUnlockedZeszyty(): Promise<CurriculumProgressRow[]> {
  return rpc<CurriculumProgressRow[]>('getUnlockedZeszyty', []);
}

export async function getZeszytProgress(
  zeszytNumber: number,
): Promise<CurriculumProgressRow | null> {
  return rpc<CurriculumProgressRow | null>('getZeszytProgress', [zeszytNumber]);
}

// ---- stickerCollection ----

export async function addSticker(sessionId: number, stickerType: string): Promise<number> {
  return rpc<number>('addSticker', [sessionId, stickerType]);
}

export async function getAllStickers(): Promise<StickerRow[]> {
  return rpc<StickerRow[]>('getAllStickers', []);
}

export async function getStickerCount(): Promise<number> {
  return rpc<number>('getStickerCount', []);
}

// ---- Dashboard queries ----

export async function getCompletedSessions(): Promise<SessionRow[]> {
  return rpc<SessionRow[]>('getCompletedSessions', []);
}

export async function getDifficultCardStates(stabilityThreshold: number): Promise<CardStateRow[]> {
  return rpc<CardStateRow[]>('getDifficultCardStates', [stabilityThreshold]);
}

export async function getAllZeszytProgress(): Promise<CurriculumProgressRow[]> {
  return rpc<CurriculumProgressRow[]>('getAllZeszytProgress', []);
}

export async function clearAllStickers(): Promise<void> {
  await rpc<void>('clearAllStickers', []);
}

// ---- Stuck card queries (F-023) ----

export async function getStuckCardStates(): Promise<CardStateRow[]> {
  return rpc<CardStateRow[]>('getStuckCardStates', []);
}

export async function suspendCard(cardId: string): Promise<void> {
  await rpc<void>('suspendCard', [cardId]);
}

export async function unsuspendCard(cardId: string): Promise<void> {
  await rpc<void>('unsuspendCard', [cardId]);
}

// ---- Composite: recordReview ----

export interface RecordReviewParams {
  readonly cardId: string;
  readonly updatedCard: Card;
  readonly sessionId: number;
  readonly rating: number;
  readonly stateBefore: number;
  readonly stateAfter: number;
  readonly dueBefore: Date;
  readonly stabilityBefore: number;
  readonly difficultyBefore: number;
  readonly elapsedDays: number;
  readonly scheduledDays: number;
  readonly elapsedMs?: number;
  readonly reviewAt: Date;
}

export async function recordReview(params: RecordReviewParams): Promise<void> {
  await rpc<void>('recordReview', [
    params.cardId,
    // Updated card fields
    dateToIso(params.updatedCard.due),
    params.updatedCard.stability,
    params.updatedCard.difficulty,
    params.updatedCard.elapsed_days,
    params.updatedCard.scheduled_days,
    params.updatedCard.learning_steps,
    params.updatedCard.reps,
    params.updatedCard.lapses,
    params.updatedCard.state,
    params.updatedCard.last_review ? dateToIso(params.updatedCard.last_review) : null,
    // Review log fields
    params.sessionId,
    params.rating,
    params.stateBefore,
    params.stateAfter,
    dateToIso(params.dueBefore),
    params.stabilityBefore,
    params.difficultyBefore,
    params.elapsedDays,
    params.scheduledDays,
    params.elapsedMs ?? null,
    dateToIso(params.reviewAt),
  ]);
}
