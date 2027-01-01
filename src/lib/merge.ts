// How the projects of two devices become one list. Each device remembers what it last agreed on with the account (`Last`), so it can see who changed what.
// The rule above all: nothing that someone made or ticked may get lost. When in doubt, keep it.
import type { Project } from './shelf';

/** What a project looked like when this device and the account last agreed. Only the parts that can change. */
export type Last = Pick<Project, 'ticks' | 'made'> & Record<string, unknown>;
/** A project in the account, or a note that it was removed. */
export type Kept = Project | { id: string; gone: number };
const isGone = (k: Kept): k is { id: string; gone: number } => 'gone' in k;

/** These come with the idea and never change, so they need no remembering. */
const FIXED = new Set(['id', 'ai', 'title', 'why', 'pitch', 'kind', 'want', 'level', 'time', 'cost', 'gather', 'buy', 'tools', 'steps', 'stuck', 'safety', 'pic', 'at']);
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, sorted(x)])) : v);
export const same = (a: unknown, b: unknown) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
const inOrder = (p: Project): Project => ({ ...p, ticks: [...p.ticks].sort((a, b) => a - b) });
export const lastOf = (p: Project): Last => ({ ...Object.fromEntries(Object.entries(inOrder(p)).filter(([k, v]) => !FIXED.has(k) && v !== undefined)) } as Last);

/** One project from two devices. Without `last` nobody knows who changed what, so everything that either of them has is kept. */
export function mergeOne(here: Project, there: Project, last?: Last): Project {
  const out = { ...there, ...here } as Project & Record<string, unknown>, a = here as typeof out, b = there as typeof out;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (k === 'ticks' || k === 'made') continue;
    if (FIXED.has(k)) out[k] = (a[k] || a[k] === false || a[k] === 0 ? a[k] : b[k]) as never;
    else out[k] = (last && same(a[k], last[k]) && (k in b || k === 'due') ? b[k] : last && k === 'due' ? a[k] : a[k] ?? b[k]) as never; // a planned day can also be taken away
    if (out[k] === undefined) delete out[k];
  }
  out.at = Math.min(here.at, there.at);
  // A tick stays if both have it, or if one of them is new since last time.
  const mine = new Set(here.ticks), theirs = new Set(there.ticks), old = new Set(last?.ticks ?? []);
  out.ticks = [...new Set([...mine, ...theirs])].filter(n => (mine.has(n) && theirs.has(n)) || !old.has(n)).sort((x, y) => x - y);
  // Whoever changed the finished project wins. If both did, a finished one beats one that was taken back, and one with a photo beats one without.
  const made = last && same(here.made, last.made) ? there.made : last && same(there.made, last.made) ? here.made : here.made && there.made ? (there.made.photo && !here.made.photo ? there.made : here.made) : here.made ?? there.made;
  if (made) { out.made = made; delete out.due; } else delete out.made;
  return out;
}

export interface Plan {
  /** The whole shelf as it should be here, or null when nothing changes. */
  shelf: Project[] | null;
  /** What to write to the account. */
  push: Kept[];
  /** What both will have agreed on, once `push` has arrived. */
  last: Record<string, Last>;
  /** Removals that have been dealt with. */
  settled: string[];
}
/** Works out what has to change here and in the account. `removed` are the ids that were removed on this device since last time. */
export function reconcile(here: Project[], there: Map<string, Kept>, last: Record<string, Last>, removed: string[], now: number): Plan {
  const shelf: Project[] = [], push: Kept[] = [], next: Record<string, Last> = {}, settled: string[] = [], mine = new Set(here.map(p => p.id));
  for (const p of here) {
    const k = there.get(p.id), was = last[p.id];
    if (k && isGone(k)) {
      if (was && !p.made && same(lastOf(p), was)) continue; // removed on another device, and nothing was done to it here since
      shelf.push(p); push.push(inOrder(p)); next[p.id] = lastOf(p); continue;
    }
    const one = k ? mergeOne(p, k, was) : p; shelf.push(same(inOrder(p), one) ? p : one); next[p.id] = lastOf(one);
    if (!k || !same(one, inOrder(k))) push.push(inOrder(one));
  }
  for (const [id, k] of there) {
    if (mine.has(id) || isGone(k)) { if (!mine.has(id) && removed.includes(id)) settled.push(id); continue; }
    if (removed.includes(id)) { settled.push(id); if (!k.made && last[id] && same(lastOf(k), last[id])) { push.push({ id, gone: now }); continue; } } // it went on somewhere else, so it comes back
    shelf.push(k); next[id] = lastOf(k);
  }
  for (const id of removed) if (!settled.includes(id) && (mine.has(id) || !there.has(id))) settled.push(id);
  const changed = shelf.length !== here.length || shelf.some((p, i) => p !== here[i]);
  return { shelf: changed ? shelf : null, push, last: next, settled };
}
