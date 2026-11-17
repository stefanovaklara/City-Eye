/** Anonymous per-browser identity for "Me too", so one device counts once. Never linked to a person. */
const ID_KEY = "cityeye:supporter";
const DONE_KEY = "cityeye:supported";

export function supporterId() {
  try {
    let id = window.localStorage.getItem(ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(ID_KEY, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

export function hasSupported(reportId: string) {
  try {
    return (JSON.parse(window.localStorage.getItem(DONE_KEY) ?? "[]") as string[]).includes(reportId);
  } catch {
    return false;
  }
}

export function markSupported(reportId: string) {
  try {
    const list = JSON.parse(window.localStorage.getItem(DONE_KEY) ?? "[]") as string[];
    if (!list.includes(reportId)) window.localStorage.setItem(DONE_KEY, JSON.stringify([reportId, ...list].slice(0, 500)));
  } catch {
    // Storage unavailable: the database still prevents double counting.
  }
}
