// What the secret arcade remembers, and its sounds.
import type { Wall } from '../games/list';
import { makeSounds } from '../games/sounds';
import { voice } from './sound';
import { createStore, disk } from './store';

/** The wall you are looking at. */
export const wall = createStore<Wall>('classic');
const saved = disk.get<{ best?: Record<string, number> }>('arcade', {});
/** Do you have the key of the red door, have you ever been inside, and the best score of every game. Kept in this browser. */
export const records = createStore<{ key: boolean; found: boolean; best: Record<string, number> }>({ key: false, found: false, ...disk.get('arcade', {}), best: saved.best && typeof saved.best === 'object' ? saved.best : {} });
const keep = (part: Partial<ReturnType<typeof records.get>>) => { records.patch(part); disk.set('arcade', records.get()); };
export const gotKey = () => { if (!records.get().key) keep({ key: true }); };
export const found = () => { if (!records.get().found) keep({ found: true }); };
/** Remembers this score if it is the best one so far, and says whether it was. */
export const record = (id: string, score: number) => { const { best } = records.get(), old = best[id] ?? 0; if (score <= old) return false; keep({ best: { ...best, [id]: score } }); return true; };
export const sfx = makeSounds(voice);
