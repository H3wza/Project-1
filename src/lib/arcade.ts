// What the secret arcade remembers, and its sounds.
import type { Wall } from '../games/list';
import { makeSounds } from '../games/sounds';
import { voice } from './sound';
import { createStore, disk } from './store';

/** The wall you are looking at. */
export const wall = createStore<Wall>('classic');
/** Has the red door ever been opened, and the best score of every game. Kept in this browser. */
export const records = createStore<{ found: boolean; best: Record<string, number> }>({ found: false, best: {}, ...disk.get('arcade', {}) });
const keep = (part: Partial<ReturnType<typeof records.get>>) => { records.patch(part); disk.set('arcade', records.get()); };
export const found = () => { if (!records.get().found) keep({ found: true }); };
/** Remembers this score if it is the best one so far, and says whether it was. */
export const record = (id: string, score: number) => { const { best } = records.get(), old = best[id] ?? 0; if (score <= old) return false; keep({ best: { ...best, [id]: score } }); return true; };
export const sfx = makeSounds(voice);
