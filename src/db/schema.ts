// ---------------------------------------------------------------------------
// Database schema — DDL, row types, and default data
// ---------------------------------------------------------------------------

// ---- Row types (match SQLite columns) ----

export interface CardStateRow {
  readonly id: number;
  readonly card_id: string;
  readonly due: string;
  readonly stability: number;
  readonly difficulty: number;
  readonly elapsed_days: number;
  readonly scheduled_days: number;
  readonly learning_steps: number;
  readonly reps: number;
  readonly lapses: number;
  readonly state: number;
  readonly last_review: string | null;
  readonly created_at: string;
  readonly suspended: number;
}

export interface ReviewLogRow {
  readonly id: number;
  readonly card_id: string;
  readonly session_id: number;
  readonly rating: number;
  readonly state_before: number;
  readonly state_after: number;
  readonly due_before: string;
  readonly stability_before: number;
  readonly difficulty_before: number;
  readonly elapsed_days: number;
  readonly scheduled_days: number;
  readonly elapsed_ms: number | null;
  readonly review_at: string;
}

export interface SessionRow {
  readonly id: number;
  readonly started_at: string;
  readonly ended_at: string | null;
  readonly new_cards_count: number;
  readonly review_cards_count: number;
  readonly total_cards: number;
  readonly correct_count: number;
  readonly status: string;
  readonly sticker_earned: number;
  readonly created_at: string;
}

export interface CurriculumProgressRow {
  readonly id: number;
  readonly zeszyt_number: number;
  readonly unlocked: number;
  readonly unlocked_at: string | null;
  readonly graduated_percent: number;
  readonly avg_stability: number;
}

export interface SettingRow {
  readonly key: string;
  readonly value: string;
}

export interface StickerRow {
  readonly id: number;
  readonly session_id: number;
  readonly sticker_type: string;
  readonly earned_at: string;
}

// ---- Schema DDL ----

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS cardStates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id TEXT NOT NULL UNIQUE,
  due TEXT NOT NULL,
  stability REAL NOT NULL DEFAULT 0,
  difficulty REAL NOT NULL DEFAULT 0,
  elapsed_days INTEGER NOT NULL DEFAULT 0,
  scheduled_days INTEGER NOT NULL DEFAULT 0,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL DEFAULT 0,
  lapses INTEGER NOT NULL DEFAULT 0,
  state INTEGER NOT NULL DEFAULT 0,
  last_review TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  suspended INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS reviewLogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  card_id TEXT NOT NULL,
  session_id INTEGER NOT NULL,
  rating INTEGER NOT NULL,
  state_before INTEGER NOT NULL,
  state_after INTEGER NOT NULL,
  due_before TEXT NOT NULL,
  stability_before REAL NOT NULL,
  difficulty_before REAL NOT NULL,
  elapsed_days INTEGER NOT NULL,
  scheduled_days INTEGER NOT NULL,
  elapsed_ms INTEGER,
  review_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE TABLE IF NOT EXISTS sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  new_cards_count INTEGER NOT NULL DEFAULT 0,
  review_cards_count INTEGER NOT NULL DEFAULT 0,
  total_cards INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'in_progress',
  sticker_earned INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS curriculumProgress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  zeszyt_number INTEGER NOT NULL UNIQUE,
  unlocked INTEGER NOT NULL DEFAULT 0,
  unlocked_at TEXT,
  graduated_percent REAL NOT NULL DEFAULT 0,
  avg_stability REAL NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stickerCollection (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id INTEGER NOT NULL,
  sticker_type TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (session_id) REFERENCES sessions(id)
);

CREATE INDEX IF NOT EXISTS idx_cardStates_due ON cardStates(due);
CREATE INDEX IF NOT EXISTS idx_cardStates_state ON cardStates(state);
CREATE INDEX IF NOT EXISTS idx_reviewLogs_card ON reviewLogs(card_id);
CREATE INDEX IF NOT EXISTS idx_reviewLogs_session ON reviewLogs(session_id);
CREATE INDEX IF NOT EXISTS idx_reviewLogs_review_at ON reviewLogs(review_at);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at);
`;

// ---- Default data ----

export const DEFAULT_SETTINGS: readonly SettingRow[] = [
  { key: 'child_name', value: '' },
  { key: 'new_cards_per_session', value: '2' },
  { key: 'max_cards_per_session', value: '12' },
  { key: 'session_time_minutes', value: '10' },
  { key: 'sound_effects_enabled', value: 'true' },
  { key: 'onboarding_completed', value: 'false' },
  { key: 'current_zeszyt', value: '1' },
  { key: 'garden_theme', value: 'unicorn' },
] as const;

export const INITIAL_CURRICULUM_PROGRESS_SQL = `
INSERT OR IGNORE INTO curriculumProgress (zeszyt_number, unlocked, unlocked_at)
VALUES (1, 1, datetime('now'));
`;
