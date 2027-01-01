// Written ideas, shown where live AI cannot be reached, when it fails, and for a surprise on the street.
import type { Answers, Idea, Nudge, Want } from '../../shared/types';

/** `want` is the kind of idea. A repair has "mend", and shows only when someone asks to mend something. */
type Example = Omit<Idea, 'want'> & { want: Want | 'craft' | 'mend'; gift: boolean };
type Room = 'lodge' | 'spark' | 'wood' | 'art' | 'ribbon';
const ROOMS: Room[] = ['lodge', 'spark', 'wood', 'art', 'ribbon'], HOME: Record<Want, Room> = { any: 'lodge', elec: 'spark', useful: 'wood', decor: 'art', gift: 'ribbon' };
/** Every file in `ready/<room>/` belongs to that room. They are fetched one room at a time, so that the app stays fast. A new file there is found by itself. */
const FILES = import.meta.glob<unknown>('./ready/*/*.json', { import: 'default' });
let ALL: readonly Example[] = [];
const coming = new Map<Room, Promise<readonly Example[]>>();
/** The ideas of one room. Empty when they could not be fetched, and then the next call tries again. */
function load(room: Room) {
  const had = coming.get(room); if (had) return had;
  const now = Promise.all(Object.keys(FILES).filter(f => f.startsWith(`./ready/${room}/`)).map(f => FILES[f]())).then(files => {
    const got = files.flatMap(l => (l as Example[]).map(i => ({ ...i, ai: false }))); ALL = [...ALL, ...got]; return got;
  }).catch(() => { coming.delete(room); return []; });
  coming.set(room, now); return now;
}
/** Every room. Only for what needs them all. */
export const loadAll = async () => { await Promise.all(ROOMS.map(load)); return ALL; };

/** The picture of an example, for one that was saved before examples had pictures. */
export const pictureOf = (id: string) => ALL.find(i => i.id === id)?.pic;

/** What counts as each of the materials that the form offers. Words alone are not enough: a clothes peg is not old clothes. */
const MEANS: [asked: RegExp, has: RegExp][] = [
  [/\bcardboard\b/g, /\b(cardboard|cereal box(es)?|shoebox|tissue box|thin card|thick card)\b/],
  [/\bglass jars?\b/g, /\bjars?\b/],
  [/\b(old )?clothes\b(?![- ]pegs?)/g, /\b(t-shirts?|shirts?|trousers|jeans|jumpers?|socks?|old cloth(es|ing))\b/],
  [/\bwood scraps?\b|\bscrap wood\b/g, /\b(scrap wood|scrap of wood|wood scraps?|wood strips?|planks?|pallet)\b/],
  [/\bplastic bottles?\b/g, /\bplastic bottles?\b/],
];
const SMALL = new Set('and the for with some any have has lot lots old new few from that this them not all can want very'.split(' '));
/** How many of the things they named does this idea use? */
function matches(asked: string, i: Example): number {
  const text = [...i.gather, i.title].join(' ').toLowerCase(); let rest = asked.toLowerCase(), n = 0;
  for (const [said, has] of MEANS) { const without = rest.replace(said, ' '); if (without !== rest && has.test(text)) n++; rest = without; }
  const words = new Set((rest.match(/\p{L}{3,}/gu) ?? []).filter(w => !SMALL.has(w)).map(w => w.replace(/s$/, '')));
  return n + [...words].filter(w => new RegExp(`(^|[^\\p{L}])${w}(s|es)?(?![\\p{L}])`, 'u').test(text)).length;
}
const WORKSHOP = /\b(saw|drill|hammer|screwdriver|chisel|plane|sander|hand tools)\b/i, POWER = /\b(drill|sander|jigsaw|power|electric)\b/i, SOLDER = /solder/i;
/** Does the person have the tools for it? In electronics and useful things they were asked. Anywhere else only someone who names such a tool gets an idea that needs it. */
function canMake(i: Example, q: Answers): boolean {
  const needs = (t: RegExp) => i.tools.some(x => t.test(x)), named = (t: RegExp) => t.test(`${q.stuff} ${q.about}`);
  if (q.want === 'elec') return (q.solder ?? 1) > 1 || !needs(SOLDER);
  if (q.want === 'useful') return q.tools === 1 ? !needs(WORKSHOP) : q.tools === 2 ? !needs(POWER) : true;
  return (!needs(SOLDER) || named(SOLDER)) && (!needs(POWER) || named(POWER));
}
const fits = (i: Example, q: Answers) => (q.want === 'any' && q.mend === 2 ? i.want === 'mend' : i.want !== 'mend' && (q.want === 'any' || (q.want === 'gift' ? i.gift : i.want === q.want)));

export function pickExamples(q: Answers, seen: string[], nudge: Nudge, from = ALL): Idea[] {
  const mending = q.want === 'any' && q.mend === 2;
  // What they have comes first: their things, then their time. Something that takes longer than they have is worse than something that is done early.
  const fit = (i: Example) => 4 * matches(mending ? `${q.stuff} ${q.about}` : q.stuff, i) - 6 * Math.max(0, i.time - q.time), early = (i: Example) => 2 * Math.max(0, q.time - i.time);
  const left = from.filter(i => !seen.includes(i.id) && fits(i, q) && canMake(i, q))
    .filter(i => (nudge === 'easier' ? i.level === 1 : nudge === 'cheaper' ? i.cost === 0 : true))
    .map(i => ({ i, fit: fit(i), score: fit(i) - early(i), luck: Math.random() }));
  // Of those that fit equally well: an easy one, then harder ones.
  const three: typeof left = [], had = (level: number) => three.filter(x => x.i.level === level).length;
  while (three.length < 3 && left.length) {
    left.sort((a, b) => b.score - a.score || had(a.i.level) - had(b.i.level) || a.i.level - b.i.level || b.luck - a.luck);
    three.push(left.shift()!);
  }
  // Always an easy one, if it suits their things and is done in time.
  const easy = left.find(x => x.i.level === 1 && x.fit >= (three[2]?.fit ?? 0));
  if (easy && !had(1)) three[2] = easy;
  return three.map(x => ({ ...x.i, want: q.want }));
}

/** Three ideas from the room they are in. The lodge and the gift room can also show ideas from the others. Those follow quietly, and only when the room's own do not fit are they waited for. Null when nothing could be fetched. */
export async function readyFor(q: Answers, seen: string[], nudge: Nudge): Promise<Idea[] | null> {
  const own = await load(HOME[q.want]), wide = (q.want === 'any' && q.mend !== 2) || q.want === 'gift';
  if (wide) {
    const rest = loadAll(), first = pickExamples(q, seen, nudge);
    if (first.length === 3 && first.every(i => i.time === q.time && (!q.stuff || matches(q.stuff, i as Example)))) return first;
    await rest;
  }
  return own.length || (wide && ALL.length) ? pickExamples(q, seen, nudge) : null;
}

/** One idea of any kind, for someone who wants a surprise. It belongs to the room where such things are made. Null when all of them were seen. */
export function surprise(seen: string[], from = ALL): Idea | null {
  const any: Answers = { want: 'any', time: 3, stuff: '', about: '' }, left = from.filter(i => !seen.includes(i.id) && fits(i, any) && canMake(i, any));
  const i = left[Math.floor(Math.random() * left.length)]; if (!i) return null;
  return { ...i, want: i.want === 'craft' || i.want === 'mend' ? (i.gift ? 'gift' : 'any') : i.want };
}
/** A surprise from one room, so that only that room is fetched. The others are only needed when it has nothing new. */
export async function surpriseFrom(had: string[], showing: string[]): Promise<Idea | null> {
  const room = await load(ROOMS[Math.floor(Math.random() * ROOMS.length)]);
  return surprise(had, room) ?? surprise(had, await loadAll()) ?? surprise(showing) ?? surprise([]);
}
