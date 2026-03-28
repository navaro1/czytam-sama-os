// ---------------------------------------------------------------------------
// Server-side SQLite wrapper — better-sqlite3, one .sqlite file per profile
// ---------------------------------------------------------------------------

import path from 'node:path';
import fs from 'node:fs';
import Database from 'better-sqlite3';
import type BetterSqlite3 from 'better-sqlite3';
import { SCHEMA_SQL, DEFAULT_SETTINGS, INITIAL_CURRICULUM_PROGRESS_SQL } from '../src/db/schema';

export const DATA_DIR = path.join(process.cwd(), 'data');

let currentProfileId: string | null = null;
let currentDb: BetterSqlite3.Database | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function dbPath(profileId: string): string {
  return path.join(DATA_DIR, `${profileId}.sqlite`);
}

function applySchema(db: BetterSqlite3.Database): void {
  db.exec(SCHEMA_SQL);

  const insertSetting = db.prepare(
    'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
  );
  for (const s of DEFAULT_SETTINGS) {
    insertSetting.run(s.key, s.value);
  }

  db.exec(INITIAL_CURRICULUM_PROGRESS_SQL);
}

function migrateSchema(db: BetterSqlite3.Database): void {
  const columns = db.pragma('table_info(cardStates)') as Array<{ name: string }>;
  const colNames = columns.map((c) => c.name);
  if (!colNames.includes('suspended')) {
    db.exec('ALTER TABLE cardStates ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0');
  }

  migrateDueToMidnight(db);
}

function migrateDueToMidnight(db: BetterSqlite3.Database): void {
  const marker = db.prepare("SELECT value FROM settings WHERE key = 'due_midnight_migrated'").get() as { value: string } | undefined;
  if (marker?.value === '1') return;

  const rows = db.prepare('SELECT card_id, due FROM cardStates WHERE scheduled_days >= 1').all() as Array<{ card_id: string; due: string }>;
  const update = db.prepare('UPDATE cardStates SET due = ? WHERE card_id = ?');
  for (const row of rows) {
    const normalized = row.due.includes('T') ? row.due : row.due.replace(' ', 'T') + 'Z';
    const date = new Date(normalized);
    if (isNaN(date.getTime())) continue;
    date.setHours(0, 0, 0, 0);
    const newDue = date.toISOString().replace('T', ' ').replace('Z', '');
    update.run(newDue, row.card_id);
  }

  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES ('due_midnight_migrated', '1')").run();
}

function recoverInterruptedSessions(db: BetterSqlite3.Database): void {
  db.exec(
    `UPDATE sessions SET status='interrupted', ended_at=datetime('now')
     WHERE status='in_progress'`,
  );
}

export function getServerDb(profileId: string): BetterSqlite3.Database {
  if (currentDb && currentProfileId === profileId) {
    return currentDb;
  }

  // Close previous DB if switching profiles
  if (currentDb) {
    currentDb.close();
    currentDb = null;
    currentProfileId = null;
  }

  ensureDataDir();
  const filePath = dbPath(profileId);
  const isNew = !fs.existsSync(filePath);

  const db = new Database(filePath);
  db.pragma('journal_mode = WAL');

  if (isNew) {
    applySchema(db);
  } else {
    migrateSchema(db);
    recoverInterruptedSessions(db);
  }

  currentDb = db;
  currentProfileId = profileId;
  return db;
}

export function deleteServerDb(profileId: string): void {
  if (currentProfileId === profileId && currentDb) {
    currentDb.close();
    currentDb = null;
    currentProfileId = null;
  }

  const filePath = dbPath(profileId);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
  // WAL and SHM files
  for (const suffix of ['-wal', '-shm']) {
    const walPath = filePath + suffix;
    if (fs.existsSync(walPath)) {
      fs.unlinkSync(walPath);
    }
  }
}

export function exportServerDb(profileId: string): Buffer {
  const db = getServerDb(profileId);
  // Checkpoint WAL so the main file is complete
  db.pragma('wal_checkpoint(TRUNCATE)');
  return fs.readFileSync(dbPath(profileId));
}

export function importServerDb(profileId: string, data: Buffer): void {
  // Close DB if open for this profile
  if (currentProfileId === profileId && currentDb) {
    currentDb.close();
    currentDb = null;
    currentProfileId = null;
  }

  ensureDataDir();
  fs.writeFileSync(dbPath(profileId), data);

  // Reopen to apply migrations and recover sessions
  const db = getServerDb(profileId);
  recoverInterruptedSessions(db);
}

export function closeAllDbs(): void {
  if (currentDb) {
    currentDb.close();
    currentDb = null;
    currentProfileId = null;
  }
}
