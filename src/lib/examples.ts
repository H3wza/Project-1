// Written ideas, shown where live AI cannot be reached, when it fails, and for a surprise on the street.
import type { Answers, Idea, Nudge, Want } from '../../shared/types';
import list from './examples.json';

/** `want` is the kind of idea. A repair has "mend", and shows only when someone asks to mend something. */
type Example = Omit<Idea, 'want'> & { want: Want | 'craft' | 'mend'; gift: boolean };
const open = (l: unknown) => (l as Example[]).map(i => ({ ...i, ai: false }));
let ALL = open(list);
/** Most of them come in a file of their own, so that the app opens faster. Until it is here, the first ones do. */
export const allHere = import('./examples-more.json').then(m => { ALL = [...ALL, ...open(m.default)]; return ALL as readonly Example[]; }).catch(() => ALL as readonly Example[]);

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

export function pickExamples(q: Answers, seen: string[], nudge: Nudge): Idea[] {
  const mending = q.want === 'any' && q.mend === 2;
  // Something that takes longer than they have is worse than something that is done early.
  const score = (i: Example) => 4 * matches(mending ? `${q.stuff} ${q.about}` : q.stuff, i) - 6 * Math.max(0, i.time - q.time) - 2 * Math.max(0, q.time - i.time) - (nudge ? 0 : i.level) + 2 * Math.random();
  return ALL.filter(i => !seen.includes(i.id) && fits(i, q) && canMake(i, q))
    .filter(i => (nudge === 'easier' ? i.level === 1 : nudge === 'cheaper' ? i.cost === 0 : true))
    .map(i => [score(i), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => ({ ...x[1], want: q.want }));
}

/** One idea of any kind, for someone who wants a surprise. It belongs to the room where such things are made. Null when all of them were seen. */
export function surprise(seen: string[]): Idea | null {
  const any: Answers = { want: 'any', time: 3, stuff: '', about: '' }, left = ALL.filter(i => !seen.includes(i.id) && fits(i, any) && canMake(i, any));
  const i = left[Math.floor(Math.random() * left.length)]; if (!i) return null;
  return { ...i, want: i.want === 'craft' || i.want === 'mend' ? (i.gift ? 'gift' : 'any') : i.want };
}
