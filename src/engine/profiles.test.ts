import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as serverProfiles from '../../server/profiles';
import { DATA_DIR } from '../../server/db';
import fs from 'node:fs';
import path from 'node:path';
import {
  getActiveProfileId,
  setActiveProfileId,
  clearActiveProfileId,
} from './profiles';

// Mock localStorage for Node environment
let store: Record<string, string> = {};
const mockStorage = {
  getItem: vi.fn((key: string) => store[key] ?? null),
  setItem: vi.fn((key: string, value: string) => {
    store[key] = value;
  }),
  removeItem: vi.fn((key: string) => {
    const next: Record<string, string> = {};
    for (const k of Object.keys(store)) {
      if (k !== key) {
        const v = store[k];
        if (v !== undefined) next[k] = v;
      }
    }
    store = next;
  }),
} as unknown as Storage;

const profilesFile = path.join(DATA_DIR, 'profiles.json');
let originalContents: string | null = null;

beforeEach(() => {
  // Clear localStorage store
  store = {};
  vi.stubGlobal('window', {});
  vi.stubGlobal('localStorage', mockStorage);
  vi.clearAllMocks();

  // Save original profiles.json if it exists
  try {
    originalContents = fs.readFileSync(profilesFile, 'utf-8');
  } catch {
    originalContents = null;
  }

  // Write empty profiles for tests
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(profilesFile, '[]', 'utf-8');
});

afterEach(() => {
  // Restore original profiles.json
  if (originalContents !== null) {
    fs.writeFileSync(profilesFile, originalContents, 'utf-8');
  } else {
    // Remove the test file if there was no original
    try {
      fs.unlinkSync(profilesFile);
    } catch {
      // ignore
    }
  }
});

describe('getAllProfiles (server)', () => {
  it('returns empty array when no profiles exist', () => {
    expect(serverProfiles.getAllProfiles()).toEqual([]);
  });

  it('returns profiles after creation', () => {
    const profile = serverProfiles.createProfile('Ola');
    const profiles = serverProfiles.getAllProfiles();
    expect(profiles).toHaveLength(1);
    expect(profiles[0]?.name).toBe('Ola');
    expect(profiles[0]?.id).toBe(profile.id);
  });
});

describe('createProfile (server)', () => {
  it('creates a profile with unique ID', () => {
    const p1 = serverProfiles.createProfile('Ola');
    const p2 = serverProfiles.createProfile('Marek');
    expect(p1.id).not.toBe(p2.id);
  });

  it('stores name correctly', () => {
    const profile = serverProfiles.createProfile('Kasia');
    expect(profile.name).toBe('Kasia');
  });

  it('includes createdAt timestamp', () => {
    const profile = serverProfiles.createProfile('Tomek');
    expect(profile.createdAt).toBeTruthy();
    const date = new Date(profile.createdAt);
    expect(date.getTime()).not.toBeNaN();
  });

  it('accumulates multiple profiles', () => {
    serverProfiles.createProfile('A');
    serverProfiles.createProfile('B');
    serverProfiles.createProfile('C');
    expect(serverProfiles.getAllProfiles()).toHaveLength(3);
  });
});

describe('deleteProfile (server)', () => {
  it('removes a profile by ID', () => {
    const p1 = serverProfiles.createProfile('Ola');
    serverProfiles.createProfile('Marek');
    serverProfiles.deleteProfile(p1.id);
    const profiles = serverProfiles.getAllProfiles();
    expect(profiles).toHaveLength(1);
    expect(profiles[0]?.name).toBe('Marek');
  });

  it('no-op for non-existent ID', () => {
    serverProfiles.createProfile('Ola');
    serverProfiles.deleteProfile('non-existent');
    expect(serverProfiles.getAllProfiles()).toHaveLength(1);
  });
});

describe('activeProfileId (localStorage)', () => {
  it('returns null when no active profile set', () => {
    expect(getActiveProfileId()).toBeNull();
  });

  it('get/set round-trips', () => {
    setActiveProfileId('test-id');
    expect(getActiveProfileId()).toBe('test-id');
  });

  it('clearActiveProfileId removes active', () => {
    setActiveProfileId('test-id');
    clearActiveProfileId();
    expect(getActiveProfileId()).toBeNull();
  });
});
