// A single entry per tab; never enumerate or read persistent storage.
const slot = 'portrait.gemini.tab.v1';
const ttlMs = 8 * 60 * 60 * 1000;

type TabCredential = { uid: string; key: string; expiresAt: number };

export function readTabCredential(): TabCredential | null {
  try {
    const raw = window.sessionStorage.getItem(slot);
    if (!raw) return null;
    const record = JSON.parse(raw) as Partial<TabCredential> | null;
    if (
      !record ||
      typeof record.uid !== 'string' ||
      !record.uid ||
      typeof record.key !== 'string' ||
      !record.key ||
      typeof record.expiresAt !== 'number' ||
      !Number.isFinite(record.expiresAt) ||
      record.expiresAt <= Date.now()
    ) return null;
    return { uid: record.uid, key: record.key, expiresAt: record.expiresAt };
  } catch {
    return null;
  }
}

export function writeTabCredential(uid: string, key: string): number | null {
  try {
    const expiresAt = Date.now() + ttlMs;
    window.sessionStorage.setItem(slot, JSON.stringify({ uid, key, expiresAt }));
    return expiresAt;
  } catch {
    return null;
  }
}

export function removeTabCredential(): void {
  try {
    window.sessionStorage.removeItem(slot);
  } catch {
    // Storage may be disabled; the caller still clears in-memory state.
  }
}
