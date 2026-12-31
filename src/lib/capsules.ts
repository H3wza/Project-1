// What is inside the capsules of the Surprise Machine: the written examples, in a random order. None comes twice until all of them have been out.
import type { Idea } from '../../shared/types';
import { createStore, disk } from './store';

/** The idea that lies on the page now. */
export const surprise = createStore<Idea | null>(null);
/** The last ideas that came out, so that their plans can be opened again. */
const out = createStore<Idea[]>(disk.get<Idea[]>('capsules', []));
export const capsuled = (id: string) => out.get().find(i => i.id === id);
/** Picks the next one. Exported for the tests. */
export function nextOf(all: Idea[], seen: string[], roll = Math.random()) {
  const left = all.filter(i => !seen.includes(i.id)), last = seen[seen.length - 1], from = left.length ? left : all.filter(i => i.id !== last), idea = from[Math.floor(roll * from.length)];
  return { idea, seen: left.length ? [...seen, idea.id] : [idea.id] };
}
export async function openCapsule(): Promise<Idea> {
  const { ALL } = await import('./examples'), { idea, seen } = nextOf(ALL, disk.get<string[]>('drawn', []));
  disk.set('drawn', seen); out.set([idea, ...out.get().filter(i => i.id !== idea.id)].slice(0, 6)); disk.set('capsules', out.get()); return idea;
}
