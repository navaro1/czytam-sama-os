// ---------------------------------------------------------------------------
// Server-side profile management — JSON file in data/ directory
// ---------------------------------------------------------------------------

import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import type { UserProfile } from '../src/types';
import { DATA_DIR } from './db';

const PROFILES_FILE = path.join(DATA_DIR, 'profiles.json');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readProfiles(): UserProfile[] {
  ensureDataDir();
  if (!fs.existsSync(PROFILES_FILE)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(PROFILES_FILE, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as UserProfile[];
  } catch {
    return [];
  }
}

function writeProfiles(profiles: readonly UserProfile[]): void {
  ensureDataDir();
  fs.writeFileSync(PROFILES_FILE, JSON.stringify(profiles, null, 2), 'utf-8');
}

export function getAllProfiles(): UserProfile[] {
  return readProfiles();
}

export function createProfile(name: string): UserProfile {
  const profile: UserProfile = {
    id: crypto.randomUUID(),
    name,
    createdAt: new Date().toISOString(),
  };

  const existing = readProfiles();
  writeProfiles([...existing, profile]);
  return profile;
}

export function deleteProfile(id: string): void {
  const existing = readProfiles();
  const filtered = existing.filter((p) => p.id !== id);
  writeProfiles(filtered);
}
