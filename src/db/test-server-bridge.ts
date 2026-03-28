// ---------------------------------------------------------------------------
// Server-backed mock for @/db — used by integration tests
// Provides the same API as src/db/index.ts but routes to server/queries.ts
// directly (no fetch needed). Used with vi.mock('@/db') in test files.
// ---------------------------------------------------------------------------

import * as serverQueries from '../../server/queries';
import {
  getServerDb,
  closeAllDbs,
  deleteServerDb,
  exportServerDb,
  importServerDb,
} from '../../server/db';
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

// Re-export schema types and constants
export type {
  CardStateRow,
  ReviewLogRow,
  SessionRow,
  CurriculumProgressRow,
  SettingRow,
  StickerRow,
};
export { SCHEMA_SQL, DEFAULT_SETTINGS, INITIAL_CURRICULUM_PROGRESS_SQL } from './schema';

// ---- Test profile lifecycle ----

let _profileId = '';

export function __setTestProfile(id: string): void {
  _profileId = id;
  getServerDb(id);
}

export function __getTestProfileId(): string {
  return _profileId;
}

export function __teardown(): void {
  const id = _profileId;
  closeAllDbs();
  if (id) deleteServerDb(id);
  _profileId = '';
}

// ---- Legacy compat (tests that imported getDb/closeDb) ----

export function getDb(): ReturnType<typeof getServerDb> {
  return getServerDb(_profileId);
}

export function closeDb(): void {
  // no-op — handled by __teardown
}

// ---- Init stubs ----

export function setActiveProfile(): void {}
export function getActiveProfile(): string | null {
  return _profileId || null;
}
export function switchProfile(): Promise<void> {
  return Promise.resolve();
}
export async function deleteProfileDb(): Promise<void> {}
export function downloadBlob(): void {}

export async function exportDb(): Promise<Buffer> {
  return exportServerDb(_profileId);
}

export async function importDb(data: Buffer): Promise<void> {
  importServerDb(_profileId, data);
}

// ---- Helpers ----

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
  serverQueries.upsertCardState(
    _profileId, cardId,
    dateToIso(card.due), card.stability, card.difficulty,
    card.elapsed_days, card.scheduled_days, card.learning_steps,
    card.reps, card.lapses, card.state,
    card.last_review ? dateToIso(card.last_review) : null,
  );
}

export async function getCardState(cardId: string): Promise<Card | null> {
  const row = serverQueries.getCardState(_profileId, cardId);
  return row ? rowToCard(row) : null;
}

export async function getDueCardStates(now: Date): Promise<ScheduledCard[]> {
  const rows = serverQueries.getDueCardStates(_profileId, dateToIso(now));
  return rows.map(rowToScheduledCard);
}

export async function getCardStatesByState(state: State): Promise<ScheduledCard[]> {
  const rows = serverQueries.getCardStatesByState(_profileId, state);
  return rows.map(rowToScheduledCard);
}

export async function countCardsByState(state: State): Promise<number> {
  return serverQueries.countCardsByState(_profileId, state);
}

export async function getAllSeenCardIds(): Promise<Set<string>> {
  const ids = serverQueries.getAllSeenCardIds(_profileId);
  return new Set(ids);
}

export async function getCardStatesForCardIds(
  cardIds: readonly string[],
): Promise<CardStateRow[]> {
  if (cardIds.length === 0) return [];
  return serverQueries.getCardStatesForCardIds(_profileId, [...cardIds]);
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
  return serverQueries.insertReviewLog(
    _profileId,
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
  );
}

export async function getReviewLogCount(): Promise<number> {
  return serverQueries.getReviewLogCount(_profileId);
}

export async function getReviewLogsForCard(cardId: string): Promise<ReviewLogRow[]> {
  return serverQueries.getReviewLogsForCard(_profileId, cardId);
}

export async function getAllReviewLogs(): Promise<ReviewLogRow[]> {
  return serverQueries.getAllReviewLogs(_profileId);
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
  return serverQueries.endOrphanedSessions(_profileId, dateToIso(new Date()));
}

export async function createSession(startedAt: Date): Promise<number> {
  return serverQueries.createSession(_profileId, dateToIso(startedAt));
}

export async function updateSession(id: number, updates: SessionUpdates): Promise<void> {
  const serverUpdates: {
    endedAt?: string;
    newCardsCount?: number;
    reviewCardsCount?: number;
    totalCards?: number;
    correctCount?: number;
    status?: string;
    stickerEarned?: number;
  } = {};
  if (updates.endedAt !== undefined) serverUpdates.endedAt = dateToIso(updates.endedAt);
  if (updates.newCardsCount !== undefined) serverUpdates.newCardsCount = updates.newCardsCount;
  if (updates.reviewCardsCount !== undefined)
    serverUpdates.reviewCardsCount = updates.reviewCardsCount;
  if (updates.totalCards !== undefined) serverUpdates.totalCards = updates.totalCards;
  if (updates.correctCount !== undefined) serverUpdates.correctCount = updates.correctCount;
  if (updates.status !== undefined) serverUpdates.status = updates.status;
  if (updates.stickerEarned !== undefined) serverUpdates.stickerEarned = updates.stickerEarned;
  serverQueries.updateSession(_profileId, id, serverUpdates);
}

export async function getSession(id: number): Promise<SessionRow | null> {
  return serverQueries.getSession(_profileId, id);
}

export async function getRecentSessions(limit: number): Promise<SessionRow[]> {
  return serverQueries.getRecentSessions(_profileId, limit);
}

// ---- settings ----

export async function getSetting(key: string): Promise<string | null> {
  return serverQueries.getSetting(_profileId, key);
}

export async function setSetting(key: string, value: string): Promise<void> {
  serverQueries.setSetting(_profileId, key, value);
}

export async function getAllSettings(): Promise<Record<string, string>> {
  return serverQueries.getAllSettings(_profileId);
}

// ---- curriculumProgress ----

export async function unlockZeszyt(zeszytNumber: number, unlockedAt: Date): Promise<void> {
  serverQueries.unlockZeszyt(_profileId, zeszytNumber, dateToIso(unlockedAt));
}

export async function updateZeszytProgress(
  zeszytNumber: number,
  graduatedPercent: number,
  avgStability: number,
): Promise<void> {
  serverQueries.updateZeszytProgress(_profileId, zeszytNumber, graduatedPercent, avgStability);
}

export async function getUnlockedZeszyty(): Promise<CurriculumProgressRow[]> {
  return serverQueries.getUnlockedZeszyty(_profileId);
}

export async function getZeszytProgress(
  zeszytNumber: number,
): Promise<CurriculumProgressRow | null> {
  return serverQueries.getZeszytProgress(_profileId, zeszytNumber);
}

// ---- stickerCollection ----

export async function addSticker(sessionId: number, stickerType: string): Promise<number> {
  return serverQueries.addSticker(_profileId, sessionId, stickerType);
}

export async function getAllStickers(): Promise<StickerRow[]> {
  return serverQueries.getAllStickers(_profileId);
}

export async function getStickerCount(): Promise<number> {
  return serverQueries.getStickerCount(_profileId);
}

// ---- Dashboard queries ----

export async function getCompletedSessions(): Promise<SessionRow[]> {
  return serverQueries.getCompletedSessions(_profileId);
}

export async function getDifficultCardStates(
  stabilityThreshold: number,
): Promise<CardStateRow[]> {
  return serverQueries.getDifficultCardStates(_profileId, stabilityThreshold);
}

export async function getAllZeszytProgress(): Promise<CurriculumProgressRow[]> {
  return serverQueries.getAllZeszytProgress(_profileId);
}

export async function clearAllStickers(): Promise<void> {
  serverQueries.clearAllStickers(_profileId);
}

// ---- Stuck card queries ----

export async function getStuckCardStates(): Promise<CardStateRow[]> {
  return serverQueries.getStuckCardStates(_profileId);
}

export async function suspendCard(cardId: string): Promise<void> {
  serverQueries.suspendCard(_profileId, cardId);
}

export async function unsuspendCard(cardId: string): Promise<void> {
  serverQueries.unsuspendCard(_profileId, cardId);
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
  serverQueries.recordReview(
    _profileId,
    params.cardId,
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
  );
}
