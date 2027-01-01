import { useSyncExternalStore } from 'react';

/** A tiny shared value that React components can follow. */
export function createStore<T>(first: T) {
  let value = first;
  const followers = new Set<() => void>();
  const follow = (f: () => void) => { followers.add(f); return () => { followers.delete(f); }; };
  const get = () => value;
  return {
    get, follow,
    set(next: T) { value = next; followers.forEach(f => f()); },
    patch(part: Partial<T>) { this.set({ ...value, ...part }); },
    use: () => useSyncExternalStore(follow, get),
  };
}

/** This browser's own storage. It can be full or blocked, so every call may fail quietly.
 * Keys keep the app's first name, hearthmade, so that projects saved before the rename are still found. */
export const disk = {
  get<T>(key: string, fallback: T): T {
    try { const v = JSON.parse(localStorage.getItem('hearthmade.' + key)!) as T; return v !== null && typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback) ? v : fallback; } catch { return fallback; } // damaged data counts as none
  },
  set(key: string, value: unknown): boolean {
    try { localStorage.setItem('hearthmade.' + key, JSON.stringify(value)); return true; } catch { return false; }
  },
  drop(key: string) { try { localStorage.removeItem('hearthmade.' + key); } catch { /* blocked here */ } },
  /** Everything that this browser keeps whose full name passes the test is thrown away. */
  clear(which: (full: string) => boolean) { try { for (const k of Object.keys(localStorage)) if (which(k)) localStorage.removeItem(k); } catch { /* blocked here */ } },
};
