// The ways round things that Claude's own window can block: a pasted answer, a backup as text, and the day someone plans to make something.
import { describe, expect, it } from 'vitest';
import { promptByHand } from '../shared/prompts';
import { pastedIdeas } from '../src/lib/parse';
import { niceWhen } from '../src/lib/days';
import type { Answers } from '../shared/types';

const store = new Map<string, string>(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) }, addEventListener() {} });
const { toCopyText, fromCopyText } = await import('../src/lib/backup'), { daysFrom, dueIn } = await import('../src/lib/plans');
const q: Answers = { want: 'gift', time: 1, stuff: 'card', about: '' }, idea = (title: string) => ({ title, what: 'A box.', type: 'paper', gather: ['Card'], buy: [], tools: ['Scissors'], steps: [{ when: 'Hour 1', do: 'Cut.' }, { when: 'Hour 1', do: 'Fold.' }, { when: 'Hour 2', do: 'Glue.' }] });

describe('an answer that was pasted', () => {
  it('asks for one code block', () => expect(promptByHand({ task: 'ideas', answers: q, seen: ['Old one'], nudge: '' })).toMatch(/Old one[\s\S]*one code block/));
  it('finds the ideas between other words', () => { const got = pastedIdeas('Lamp, box.\n```json\n' + JSON.stringify(idea('Box')) + '\n' + JSON.stringify(idea('Card')) + '\n```\nHave fun!', q, 'x'); expect(got.map(i => [i.id, i.title, i.want])).toEqual([['x-0', 'Box', 'gift'], ['x-1', 'Card', 'gift']]); });
  it('also finds them in a list, or with curly quotes', () => { expect(pastedIdeas(JSON.stringify({ projects: [idea('A'), idea('B')] }), q, 'x').length).toBe(2); expect(pastedIdeas(JSON.stringify(idea('A')).replaceAll('"', '\u201d'), q, 'x').length).toBe(1); });
  it('says no to anything else', () => { for (const t of ['', 'hello', '{"title":"Only a name"}', '[1,2]']) expect(pastedIdeas(t, q, 'x')).toEqual([]); });
});
describe('a backup as text', () => {
  const p = { id: 'a', title: 'Böx “1”', steps: [], made: { photo: 'p1', points: 5 } } as never;
  it('comes back whole, even with line breaks in it, and without photos', async () => { const t = await toCopyText([p]), back = await fromCopyText('My notes:\n' + t.replace(/(.{40})/g, '$1\n ')) as { projects: { title: string; made: object }[] }; expect(back.projects[0].title).toBe('Böx “1”'); expect(back.projects[0].made).toEqual({ points: 5 }); });
  it('is refused when a part is missing', async () => { const t = await toCopyText([p]); expect(await fromCopyText(t.slice(0, -30))).toBeNull(); expect(await fromCopyText('hello')).toBeNull(); });
});
describe('when will you make it', () => {
  const at = (d: number) => new Date(2027, 0, d); // 1 January 2027 is a Friday
  it('offers three different days', () => { for (let d = 1; d <= 7; d++) expect(new Set(daysFrom(at(d)).map(x => x.day)).size).toBe(3); expect(daysFrom(at(4))[2]).toEqual({ name: 'Saturday', day: '2027-01-09' }); expect(daysFrom(at(2))[2]).toEqual({ name: 'Next week', day: '2027-01-09' }); });
  it('reminds on the day and after it, but not before it, long after it, or when it is made', () => { const all = [{ id: 'a', due: '2027-01-09' }] as never; expect(dueIn(all, at(8))).toBeUndefined(); expect(dueIn(all, at(9))?.id).toBe('a'); expect(dueIn(all, at(12))?.id).toBe('a'); expect(dueIn(all, at(31))).toBeUndefined(); expect(dueIn([{ id: 'a', due: '2027-01-09', made: {} }] as never, at(9))).toBeUndefined(); });
  it('names the day', () => expect(['2027-01-04', '2027-01-05', '2027-01-03', '2027-01-09', '2027-01-02'].map(d => niceWhen(d, at(4)))).toEqual(['today', 'tomorrow', 'yesterday', 'on Saturday', 'on Saturday']));
});
