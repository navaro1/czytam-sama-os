// ---------------------------------------------------------------------------
// Client-side profile state — localStorage only (no client-side DB)
// Server handles all persistence via /api/rpc
// ---------------------------------------------------------------------------

const ACTIVE_PROFILE_KEY = 'sama-czytam-active-profile';

export function setActiveProfile(profileId: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(ACTIVE_PROFILE_KEY, profileId);
  }
}

export function getActiveProfile(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(ACTIVE_PROFILE_KEY);
}

export async function switchProfile(profileId: string): Promise<void> {
  setActiveProfile(profileId);
}

export async function deleteProfileDb(profileId: string): Promise<void> {
  const res = await fetch('/api/profiles/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id: profileId }),
  });
  if (!res.ok) {
    throw new Error('Failed to delete profile DB');
  }
}

export async function exportDb(): Promise<Blob> {
  const profileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
  if (!profileId) throw new Error('No active profile');
  const res = await fetch('/api/profiles/export', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId }),
  });
  if (!res.ok) throw new Error('Failed to export DB');
  return res.blob();
}

export async function importDb(file: File): Promise<void> {
  const profileId = localStorage.getItem(ACTIVE_PROFILE_KEY);
  if (!profileId) throw new Error('No active profile');
  const buffer = await file.arrayBuffer();
  const base64 = btoa(
    new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), ''),
  );
  const res = await fetch('/api/profiles/import', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profileId, data: base64 }),
  });
  if (!res.ok) throw new Error('Failed to import DB');
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    document.body.removeChild(a);
  }, 100);
}
