// Excerpt from fixin Web's private source, shown for illustration. Trimmed in places.
// © 2026 AM Solutions, LLC. All rights reserved; see LICENSE in the repository root.

// Per-tab, per-user dismissal memory for announcement popups.
//
// sessionStorage survives refresh and in-app navigation, but browsers copy it
// into tabs opened from this one (window.open / target=_blank with opener) and
// into duplicated tabs. To make every new tab start fresh, the stored record is
// stamped with a tab id that also lives in window.name. window.name survives
// reloads of this tab but is not shared with a freshly opened tab, so a
// mismatch means the storage was inherited and is discarded.
//
// Every storage access is wrapped: when storage throws (privacy mode, quota),
// dismissals fall back to an in-memory set for the rest of this runtime, so a
// closed announcement never pops back up in a loop.

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEY = "fixin.announcements.dismissed.v1";
const NAME_PREFIX = "fixin-tab:";

interface Record_ {
  tab: string;
  keys: string[];
}

export function dismissalKey(userId: number, id: number, updatedAt: string | null | undefined): string {
  return `${userId}:${id}:${updatedAt ?? ""}`;
}

export function readTabId(windowName: string): string | null {
  if (!windowName.startsWith(NAME_PREFIX)) return null;
  const id = windowName.slice(NAME_PREFIX.length);
  return id || null;
}

export function writeTabId(windowName: string, tabId: string): string {
  // Only overwrite names we own or empty names; leave foreign names alone
  // (if a name is foreign, our id simply won't match and we start fresh).
  if (windowName && !windowName.startsWith(NAME_PREFIX)) return windowName;
  return NAME_PREFIX + tabId;
}

export function parseRecord(raw: string | null): Record_ | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw);
    if (v && typeof v.tab === "string" && Array.isArray(v.keys)) {
      return { tab: v.tab, keys: v.keys.filter((k: unknown) => typeof k === "string") };
    }
  } catch {
    /* corrupt */
  }
  return null;
}

/** Keys the current tab may trust: only those stamped with its own tab id. */
export function trustedKeys(record: Record_ | null, tabId: string | null): string[] {
  if (!record || !tabId || record.tab !== tabId) return [];
  return record.keys;
}

function randomId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
  }
}
