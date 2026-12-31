// Written ideas, shown only where live AI is not switched on.
import type { Answers, Idea, Nudge } from '../../shared/types';
import list from './examples.json';

type Example = Idea & { want: string; gift: boolean };
const ALL = (list as unknown as Example[]).map(i => ({ ...i, ai: false }));

/** The picture of an example, for one that was saved before examples had pictures. */
export const pictureOf = (id: string) => ALL.find(i => i.id === id)?.pic;

export function pickExamples(q: Answers, seen: string[], nudge: Nudge): Idea[] {
  const words = (q.stuff.toLowerCase().match(/[a-z]{4,}/g) ?? []).map(w => w.replace(/s$/, ''));
  const score = (i: Example) => {
    const text = [...i.gather, i.title].join(' ').toLowerCase();
    return 3 * words.filter(w => text.includes(w)).length - 5 * Math.max(0, i.time - q.time) - (nudge ? 0 : i.level) + 2 * Math.random();
  };
  return ALL.filter(i => !seen.includes(i.id))
    .filter(i => q.want === 'any' || (q.want === 'gift' ? i.gift : i.want === q.want))
    .filter(i => q.want !== 'elec' || (q.solder ?? 1) > 1 || !i.tools.some(t => /solder/i.test(t)))
    .filter(i => q.want !== 'useful' || q.tools !== 1 || !i.tools.some(t => /\b(saw|drill|hammer|screwdriver|chisel|plane|sander|hand tools)\b/i.test(t)))
    .filter(i => (nudge === 'easier' ? i.level === 1 : nudge === 'cheaper' ? i.cost === 0 : true))
    .map(i => [score(i), i] as const).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
}
