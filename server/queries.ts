// ---------------------------------------------------------------------------
// Server-side query functions — better-sqlite3 (synchronous, native)
// ---------------------------------------------------------------------------

import { getServerDb } from './db';
import type {
  CardStateRow,
  ReviewLogRow,
  SessionRow,
  CurriculumProgressRow,
  SettingRow,
  StickerRow,
} from '../src/db/schema';

// ---- Helpers ----

function dateToIso(d: Date | string): string {
  if (typeof d === 'string') {
    // Already ISO-ish — pass through
    return d;
  }
  return d.toISOString().replace('T', ' ').replace('Z', '');
}

// ---- cardStates ----

export function upsertCardState(
  profileId: string,
  cardId: string,
  due: string,
  stability: number,
  difficulty: number,
  elapsed_days: number,
  scheduled_days: number,
  learning_steps: number,
  reps: number,
  lapses: number,
  state: number,
  last_review: string | null,
): void {
  const db = getServerDb(profileId);
  db.prepare(
    `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
       scheduled_days, learning_steps, reps, lapses, state, last_review)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(card_id) DO UPDATE SET
       due=excluded.due, stability=excluded.stability, difficulty=excluded.difficulty,
       elapsed_days=excluded.elapsed_days, scheduled_days=excluded.scheduled_days,
       learning_steps=excluded.learning_steps, reps=excluded.reps, lapses=excluded.lapses,
       state=excluded.state, last_review=excluded.last_review`,
  ).run(
    cardId, due, stability, difficulty, elapsed_days,
    scheduled_days, learning_steps, reps, lapses, state, last_review,
  );
}

export function getCardState(profileId: string, cardId: string): CardStateRow | null {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT * FROM cardStates WHERE card_id = ?').get(cardId) as CardStateRow | undefined;
  return row ?? null;
}

export function getDueCardStates(profileId: string, now: string): CardStateRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM cardStates WHERE due <= ? AND suspended = 0').all(now) as CardStateRow[];
}

export function getCardStatesByState(profileId: string, state: number): CardStateRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM cardStates WHERE state = ?').all(state) as CardStateRow[];
}

export function countCardsByState(profileId: string, state: number): number {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT COUNT(*) as cnt FROM cardStates WHERE state = ?').get(state) as { cnt: number };
  return row.cnt;
}

export function getAllSeenCardIds(profileId: string): string[] {
  const db = getServerDb(profileId);
  const rows = db.prepare('SELECT card_id FROM cardStates').all() as Array<{ card_id: string }>;
  return rows.map((r) => r.card_id);
}

export function getCardStatesForCardIds(profileId: string, cardIds: string[]): CardStateRow[] {
  if (cardIds.length === 0) return [];
  const db = getServerDb(profileId);
  const placeholders = cardIds.map(() => '?').join(', ');
  return db.prepare(
    `SELECT * FROM cardStates WHERE card_id IN (${placeholders})`,
  ).all(...cardIds) as CardStateRow[];
}

// ---- reviewLogs ----

export function insertReviewLog(
  profileId: string,
  cardId: string,
  sessionId: number,
  rating: number,
  stateBefore: number,
  stateAfter: number,
  dueBefore: string,
  stabilityBefore: number,
  difficultyBefore: number,
  elapsedDays: number,
  scheduledDays: number,
  elapsedMs: number | null,
  reviewAt: string,
): number {
  const db = getServerDb(profileId);
  const result = db.prepare(
    `INSERT INTO reviewLogs (card_id, session_id, rating, state_before, state_after,
       due_before, stability_before, difficulty_before, elapsed_days, scheduled_days,
       elapsed_ms, review_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    cardId, sessionId, rating, stateBefore, stateAfter,
    dueBefore, stabilityBefore, difficultyBefore, elapsedDays, scheduledDays,
    elapsedMs, reviewAt,
  );
  return Number(result.lastInsertRowid);
}

export function getReviewLogCount(profileId: string): number {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT COUNT(*) as cnt FROM reviewLogs').get() as { cnt: number };
  return row.cnt;
}

export function getReviewLogsForCard(profileId: string, cardId: string): ReviewLogRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM reviewLogs WHERE card_id = ? ORDER BY review_at').all(cardId) as ReviewLogRow[];
}

export function getAllReviewLogs(profileId: string): ReviewLogRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM reviewLogs ORDER BY review_at').all() as ReviewLogRow[];
}

// ---- sessions ----

export function endOrphanedSessions(profileId: string, now: string): number {
  const db = getServerDb(profileId);
  const result = db.prepare(
    `UPDATE sessions SET status = 'interrupted', ended_at = ?
     WHERE status = 'in_progress'`,
  ).run(now);
  return result.changes;
}

export function createSession(profileId: string, startedAt: string): number {
  const db = getServerDb(profileId);
  const result = db.prepare('INSERT INTO sessions (started_at) VALUES (?)').run(startedAt);
  return Number(result.lastInsertRowid);
}

export function updateSession(
  profileId: string,
  id: number,
  updates: {
    endedAt?: string;
    newCardsCount?: number;
    reviewCardsCount?: number;
    totalCards?: number;
    correctCount?: number;
    status?: string;
    stickerEarned?: number;
  },
): void {
  const sets: string[] = [];
  const vals: (string | number | null)[] = [];

  if (updates.endedAt !== undefined) {
    sets.push('ended_at = ?');
    vals.push(updates.endedAt);
  }
  if (updates.newCardsCount !== undefined) {
    sets.push('new_cards_count = ?');
    vals.push(updates.newCardsCount);
  }
  if (updates.reviewCardsCount !== undefined) {
    sets.push('review_cards_count = ?');
    vals.push(updates.reviewCardsCount);
  }
  if (updates.totalCards !== undefined) {
    sets.push('total_cards = ?');
    vals.push(updates.totalCards);
  }
  if (updates.correctCount !== undefined) {
    sets.push('correct_count = ?');
    vals.push(updates.correctCount);
  }
  if (updates.status !== undefined) {
    sets.push('status = ?');
    vals.push(updates.status);
  }
  if (updates.stickerEarned !== undefined) {
    sets.push('sticker_earned = ?');
    vals.push(updates.stickerEarned);
  }

  if (sets.length === 0) return;

  vals.push(id);
  const db = getServerDb(profileId);
  db.prepare(`UPDATE sessions SET ${sets.join(', ')} WHERE id = ?`).run(...vals);
}

export function getSession(profileId: string, id: number): SessionRow | null {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as SessionRow | undefined;
  return row ?? null;
}

export function getRecentSessions(profileId: string, limit: number): SessionRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM sessions ORDER BY started_at DESC LIMIT ?').all(limit) as SessionRow[];
}

// ---- settings ----

export function getSetting(profileId: string, key: string): string | null {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
  return row?.value ?? null;
}

export function setSetting(profileId: string, key: string, value: string): void {
  const db = getServerDb(profileId);
  db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
  ).run(key, value);
}

export function getAllSettings(profileId: string): Record<string, string> {
  const db = getServerDb(profileId);
  const rows = db.prepare('SELECT key, value FROM settings').all() as SettingRow[];
  const record: Record<string, string> = {};
  for (const row of rows) {
    record[row.key] = row.value;
  }
  return record;
}

// ---- curriculumProgress ----

export function unlockZeszyt(profileId: string, zeszytNumber: number, unlockedAt: string): void {
  const db = getServerDb(profileId);
  db.prepare(
    `INSERT INTO curriculumProgress (zeszyt_number, unlocked, unlocked_at)
     VALUES (?, 1, ?)
     ON CONFLICT(zeszyt_number) DO UPDATE SET unlocked=1, unlocked_at=excluded.unlocked_at`,
  ).run(zeszytNumber, unlockedAt);
}

export function updateZeszytProgress(
  profileId: string,
  zeszytNumber: number,
  graduatedPercent: number,
  avgStability: number,
): void {
  const db = getServerDb(profileId);
  db.prepare(
    'UPDATE curriculumProgress SET graduated_percent = ?, avg_stability = ? WHERE zeszyt_number = ?',
  ).run(graduatedPercent, avgStability, zeszytNumber);
}

export function getUnlockedZeszyty(profileId: string): CurriculumProgressRow[] {
  const db = getServerDb(profileId);
  return db.prepare(
    'SELECT * FROM curriculumProgress WHERE unlocked = 1 ORDER BY zeszyt_number',
  ).all() as CurriculumProgressRow[];
}

export function getZeszytProgress(profileId: string, zeszytNumber: number): CurriculumProgressRow | null {
  const db = getServerDb(profileId);
  const row = db.prepare(
    'SELECT * FROM curriculumProgress WHERE zeszyt_number = ?',
  ).get(zeszytNumber) as CurriculumProgressRow | undefined;
  return row ?? null;
}

// ---- stickerCollection ----

export function addSticker(profileId: string, sessionId: number, stickerType: string): number {
  const db = getServerDb(profileId);
  const result = db.prepare(
    'INSERT INTO stickerCollection (session_id, sticker_type) VALUES (?, ?)',
  ).run(sessionId, stickerType);
  return Number(result.lastInsertRowid);
}

export function getAllStickers(profileId: string): StickerRow[] {
  const db = getServerDb(profileId);
  return db.prepare('SELECT * FROM stickerCollection ORDER BY earned_at').all() as StickerRow[];
}

export function getStickerCount(profileId: string): number {
  const db = getServerDb(profileId);
  const row = db.prepare('SELECT COUNT(*) as cnt FROM stickerCollection').get() as { cnt: number };
  return row.cnt;
}

// ---- Dashboard queries ----

export function getCompletedSessions(profileId: string): SessionRow[] {
  const db = getServerDb(profileId);
  return db.prepare(
    "SELECT * FROM sessions WHERE status IN ('completed', 'time_limit', 'manual_end') ORDER BY started_at DESC",
  ).all() as SessionRow[];
}

export function getDifficultCardStates(profileId: string, stabilityThreshold: number): CardStateRow[] {
  const db = getServerDb(profileId);
  return db.prepare(
    'SELECT * FROM cardStates WHERE stability > 0 AND stability < ? AND state IN (1, 2, 3) ORDER BY stability ASC',
  ).all(stabilityThreshold) as CardStateRow[];
}

export function getAllZeszytProgress(profileId: string): CurriculumProgressRow[] {
  const db = getServerDb(profileId);
  return db.prepare(
    'SELECT * FROM curriculumProgress ORDER BY zeszyt_number',
  ).all() as CurriculumProgressRow[];
}

export function clearAllStickers(profileId: string): void {
  const db = getServerDb(profileId);
  db.prepare('DELETE FROM stickerCollection').run();
}

// ---- Stuck card queries (F-023) ----

export function getStuckCardStates(profileId: string): CardStateRow[] {
  const db = getServerDb(profileId);
  return db.prepare(
    'SELECT * FROM cardStates WHERE lapses >= 4 AND stability < 1.0 AND suspended = 0 ORDER BY stability ASC',
  ).all() as CardStateRow[];
}

export function suspendCard(profileId: string, cardId: string): void {
  const db = getServerDb(profileId);
  db.prepare('UPDATE cardStates SET suspended = 1 WHERE card_id = ?').run(cardId);
}

export function unsuspendCard(profileId: string, cardId: string): void {
  const db = getServerDb(profileId);
  db.prepare('UPDATE cardStates SET suspended = 0 WHERE card_id = ?').run(cardId);
}

// ---- Composite: recordReview ----

export function recordReview(
  profileId: string,
  cardId: string,
  // Updated card fields
  due: string,
  stability: number,
  difficulty: number,
  elapsed_days: number,
  scheduled_days: number,
  learning_steps: number,
  reps: number,
  lapses: number,
  state: number,
  last_review: string | null,
  // Review log fields
  sessionId: number,
  rating: number,
  stateBefore: number,
  stateAfter: number,
  dueBefore: string,
  stabilityBefore: number,
  difficultyBefore: number,
  reviewElapsedDays: number,
  reviewScheduledDays: number,
  elapsedMs: number | null,
  reviewAt: string,
): void {
  const db = getServerDb(profileId);
  const doRecordReview = db.transaction(() => {
    db.prepare(
      `INSERT INTO cardStates (card_id, due, stability, difficulty, elapsed_days,
         scheduled_days, learning_steps, reps, lapses, state, last_review)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(card_id) DO UPDATE SET
         due=excluded.due, stability=excluded.stability, difficulty=excluded.difficulty,
         elapsed_days=excluded.elapsed_days, scheduled_days=excluded.scheduled_days,
         learning_steps=excluded.learning_steps, reps=excluded.reps, lapses=excluded.lapses,
         state=excluded.state, last_review=excluded.last_review`,
    ).run(
      cardId, due, stability, difficulty, elapsed_days,
      scheduled_days, learning_steps, reps, lapses, state, last_review,
    );

    db.prepare(
      `INSERT INTO reviewLogs (card_id, session_id, rating, state_before, state_after,
         due_before, stability_before, difficulty_before, elapsed_days, scheduled_days,
         elapsed_ms, review_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      cardId, sessionId, rating, stateBefore, stateAfter,
      dueBefore, stabilityBefore, difficultyBefore, reviewElapsedDays, reviewScheduledDays,
      elapsedMs, reviewAt,
    );
  });
  doRecordReview();
}
