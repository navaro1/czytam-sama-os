// ---------------------------------------------------------------------------
// Profile management — server-backed via /api/profiles
// Active profile ID stays in localStorage (client-side concern)
// ---------------------------------------------------------------------------

import type { UserProfile } from '@/types';

const ACTIVE_PROFILE_KEY = 'sama-czytam-active-profile';

function getStorage(): Storage | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }
  return localStorage;
}

export async function getAllProfiles(): Promise<readonly UserProfile[]> {
  const res = await fetch('/api/profiles', { method: 'POST' });
  if (!res.ok) return [];
  const json = await res.json() as { result: UserProfile[] };
  return json.result;
}

export function getActiveProfileId(): string | null {
  const storage = getStorage();
  if (!storage) return null;
  return storage.getItem(ACTIVE_PROFILE_KEY);
}

export function setActiveProfileId(id: string): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(ACTIVE_PROFILE_KEY, id);
}

export function clearActiveProfileId(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(ACTIVE_PROFILE_KEY);
}

export async function createProfile(name: string): Promise<UserProfile> {
  const res = await fetch('/api/profiles/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error('Failed to create profile');
  const json = await res.json() as { result: UserProfile };
  return json.result;
}

export async function deleteProfile(id: string): Promise<void> {
  const res = await fetch('/api/profiles/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) throw new Error('Failed to delete profile');
}
