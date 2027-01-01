// Everything a person keeps: saved ideas, ticked steps, finished projects and points. It lives in this browser.
import type { Idea, Size, Time } from '../../shared/types';
import { createStore, disk } from './store';
import { deletePhoto } from './photos';
import { wholeList, wholeProject } from './whole';

export interface Made { on: string; at: number; time: Time; hard: Size; points: number; photo?: string }
export interface Project extends Idea { ticks: number[]; at: number; made?: Made; /** The day they plan to make it, as 2026-12-29. */ due?: string }

const read = () => wholeList<Project>(disk.get('projects', []), wholeProject);
const store = createStore<{ items: Project[]; kept: boolean }>({ items: read(), kept: true });
const write = (items: Project[]) => { const kept = disk.set('projects', items); store.set({ items, kept }); return kept; };

/** Asks the browser once per visit not to clear this app's data by itself. It may say no, which is why there is also a copy to save. */
let asked = false;
const hold = () => { if (asked) return; asked = true; try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered here */ } };

// Another tab changed something, so follow it.
addEventListener('storage', e => { if (e.key === 'hearthmade.projects') store.patch({ items: read() }); });

const dropped = new Map<string, Project>(); // so pressing Saved by mistake, then Save, brings the ticked steps back

/** Ids that were removed on this device and that the account does not know about yet. See lib/sync.ts. */
export const removals = { all: () => Object.keys(disk.get<Record<string, 1>>('removed', {})), add(id: string) { disk.set('removed', { ...disk.get<Record<string, 1>>('removed', {}), [id]: 1 }); }, done(ids: string[]) { if (ids.length) disk.set('removed', Object.fromEntries(removals.all().filter(x => !ids.includes(x)).map(x => [x, 1]))); } };

/** The saved idea that was just taken away, while it can still be brought back. */
export const gone = createStore<Project | null>(null);

export const shelf = {
  use: store.use,
  all: () => store.get().items,
  follow: store.follow,
  /** Puts the whole list in its place, after it was joined with the one from the account. */
  replace: (items: Project[]) => write(items),
  /** Adds projects from a saved copy. One with the same id is replaced. Returns false, and changes nothing, if the browser cannot keep them. */
  add(more: Project[]): boolean {
    const now = store.get().items, ids = new Set(more.map(p => p.id)), items = [...more, ...now.filter(p => !ids.has(p.id))];
    hold(); if (!disk.set('projects', items)) { disk.set('projects', now); return false; }
    store.set({ items, kept: true }); return true;
  },
  get: (id: string) => store.get().items.find(p => p.id === id),
  save(idea: Idea, change: Partial<Project> = {}): Project {
    const { items } = store.get(), old = items.find(p => p.id === idea.id);
    const next: Project = { ticks: [], at: Date.now(), ...idea, ...(old ?? dropped.get(idea.id)), ...change };
    if (gone.get()?.id === idea.id) gone.set(null); removals.done([idea.id]);
    write(old ? items.map(p => (p.id === idea.id ? next : p)) : [next, ...items]); if (!old || change.made) hold();
    return next;
  },
  /** Offers an Undo when `undo` is set, or when ticked steps would go with it. */
  remove(id: string, undo = false) {
    const was = shelf.get(id), photo = was?.made?.photo;
    if (was && !was.made) { dropped.set(id, was); if (undo || was.ticks.length) gone.set(was); }
    write(store.get().items.filter(p => p.id !== id)); if (was) removals.add(id);
    if (photo) void deletePhoto(photo);
  },
  /** Takes many away at once, for good: there is no Undo. Only after someone said yes to it. */
  async clear(which: (p: Project) => boolean) {
    const all = store.get().items, out = all.filter(which); if (!out.length) return;
    gone.set(null); dropped.clear(); write(all.filter(p => !which(p)));
    disk.set('removed', { ...disk.get<Record<string, 1>>('removed', {}), ...Object.fromEntries(out.map(p => [p.id, 1])) });
    await Promise.all(out.map(p => p.made?.photo && deletePhoto(p.made.photo)));
  },
};

export const madeOf = (items: Project[]) => items.filter(p => p.made).sort((a, b) => b.made!.at - a.made!.at);
export const waitingOf = (items: Project[]) => items.filter(p => !p.made).sort((a, b) => b.at - a.at);
export const totalOf = (items: Project[]) => items.reduce((n, p) => n + (p.made?.points ?? 0), 0);
