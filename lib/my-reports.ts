/** Reports sent from this browser, kept in localStorage so people can follow them without an account. */
const KEY = "cityeye:my-reports";
const EVENT = "cityeye:my-reports-change";
const MAX = 50;

export type SavedReport = { id: string; savedAt: string };

function read(): SavedReport[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter((item): item is SavedReport => typeof item?.id === "string") : [];
  } catch {
    return [];
  }
}

function write(list: SavedReport[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the list is a convenience only.
  }
}

export function saveMyReport(id: string) {
  const list = read().filter((item) => item.id !== id);
  write([{ id, savedAt: new Date().toISOString() }, ...list]);
}

export function removeMyReport(id: string) {
  write(read().filter((item) => item.id !== id));
}

/** Snapshot as a string so useSyncExternalStore can compare it cheaply. */
export function myReportsSnapshot() {
  try {
    return window.localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

export function subscribeMyReports(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(EVENT, callback);
  };
}

export function parseMyReports(snapshot: string): SavedReport[] {
  try {
    const parsed: unknown = JSON.parse(snapshot);
    return Array.isArray(parsed) ? parsed.filter((item): item is SavedReport => typeof item?.id === "string") : [];
  } catch {
    return [];
  }
}
