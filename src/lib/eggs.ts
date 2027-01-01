// Easter eggs: small silly things that only show when someone pokes around. They never stand in the way of a button, and nobody is told about them.
// The cat in The Art Studio is the one that matters, because it has the key of the red door. What they look like is in components/Eggs.tsx.
import { gotKey, records, sfx } from './arcade';
import { createStore, disk } from './store';

/** What moves across the screen with it, if anything does. */
export type Visitor = 'whale' | 'duck' | 'teddies' | 'ghost' | 'bat' | 'letter' | 'party';
interface Egg { say: string; visitor?: Visitor; sound: keyof typeof sfx }
const EGGS = {
  knock: { say: 'A small voice says: “Go away. The cat who paints has the key.”', sound: 'creak' },
  key: { say: 'The cat was sitting on an old key. Now it is yours. Which door is it for?', sound: 'unlock' },
  nokey: { say: 'The cat checked. It has no more keys.', sound: 'meow' },
  post: { say: 'Dear finder, this letter is 40 years late. Sorry. The post office.', visitor: 'letter', sound: 'flip' },
  bench: { say: 'The cat has written your name in its little book.', sound: 'meow' },
  snow: { say: 'Please stop. I am made of weather.', sound: 'sneeze' },
  fire: { say: 'The fire burped. Excuse the fire.', sound: 'burp' },
  robot: { say: '01001000 01001001. That means “hi”. It also means “stop poking me”.', sound: 'robot' },
  dog: { say: 'He was dreaming about a sandwich. You were in it.', sound: 'grumble' },
  bear: { say: 'You pressed one teddy. They all felt it.', visitor: 'teddies', sound: 'squeak' },
  museum: { say: 'The night guard is here early.', visitor: 'ghost', sound: 'ghost' },
  sky: { say: 'Sky whale. Perfectly normal.', visitor: 'whale', sound: 'whale' },
  lamp: { say: 'Make up your mind. The bats can’t sleep.', visitor: 'bat', sound: 'squeak' },
  duck: { say: 'Duck added to your materials. She says no.', visitor: 'duck', sound: 'quack' },
  party: { say: 'You know the old code. Party time.', visitor: 'party', sound: 'party' },
} satisfies Record<string, Egg>;
export type EggId = keyof typeof EGGS;

/** The one on the screen now. `nth` is how many you have found, and is 0 for one that you already knew. */
export const egg = createStore<(Egg & { id: EggId; n: number; nth: number }) | null>(null);
const known = new Set<string>(disk.get<string[]>('eggs', []));
let n = 0;
export function hatch(id: EggId) {
  const fresh = id !== 'nokey' && !known.has(id); if (fresh) { known.add(id); disk.set('eggs', [...known]); } if (id === 'key') gotKey();
  const one: Egg = EGGS[id]; egg.set({ ...one, id, n: ++n, nth: fresh ? known.size : 0 }); (sfx[one.sound] as () => void)();
}
const pokes = new Map<string, { n: number; at: number }>();
/** Something was poked. It hatches after this many times in a row, with no long wait in between. */
export function nudge(id: EggId, need: number, wait = 2500) {
  const now = performance.now(), was = pokes.get(id), count = was && now - was.at < wait ? was.n + 1 : 1; pokes.set(id, { n: count >= need ? 0 : count, at: now }); if (count >= need) hatch(id);
}
/** What to poke in each room, and how often. */
const cat = () => nudge(records.get().key ? 'nokey' : 'key', 5);
const ROOM: Record<string, () => void> = {
  'lodge-fire': () => nudge('fire', 5), 'spark-big': () => nudge('robot', 7), 'spark-tiny': () => nudge('robot', 7), 'wood-dog': () => nudge('dog', 5), 'ribbon-bear': () => nudge('bear', 5),
  'art-cat': cat, 'art-easel': cat, // on a phone the cat is almost out of sight, but its painting is not
};
export const poked = (room: string, thing: string) => ROOM[`${room}-${thing}`]?.();
/** Without 3D there is nothing to poke, so the drawn room itself counts as its thing. */
export const MAIN: Record<string, string> = { lodge: 'fire', spark: 'big', wood: 'dog', ribbon: 'bear', art: 'cat' };
