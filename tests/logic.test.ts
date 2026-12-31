import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkTask } from '../shared/check';
import { promptFor } from '../shared/prompts';
import { KINDS } from '../shared/words';
import type { Answers } from '../shared/types';
import { pickExamples } from '../src/lib/examples';
import { cleanIdea, objectsIn } from '../src/lib/parse';
import { pointsFor, rankOf, RANKS } from '../src/lib/points';
import { safetyOf } from '../src/lib/safety';
import { nextOf } from '../src/lib/capsules';
import { left, waitIn } from '../src/lib/waits';
import { AREAS, areaOf, HALL, HOME, PLAIN, SOFT, told, wantOf } from '../src/areas';
import examples from '../src/lib/examples.json';

const q: Answers = { want: 'any', time: 2, stuff: '', about: '' };
const raw = { title: 'Tin lantern', type: 'light', what: 'It glows.', level: 9, gather: ['1 tin'], steps: [{ when: 'Hour 1', do: 'Cut.' }, { do: 'Glue.' }, 'Paint.'] };

describe('points', () => {
  it('grow with time, difficulty and a photo', () => {
    expect(pointsFor(1, 1, false).total).toBe(20);
    expect(pointsFor(3, 3, true).total).toBe(250);
    expect(pointsFor(2, 2, false)).toMatchObject({ base: 50, extra: 25, pic: 0 });
  });
  it('raise the rank exactly at each mark', () => RANKS.forEach((r, i) => { expect(rankOf(r.at)).toBe(i); if (i) expect(rankOf(r.at - 1)).toBe(i - 1); }));
});

describe('reading Claude’s reply', () => {
  it('finds finished objects while text is still arriving', () => {
    expect(objectsIn('Sure:\n{"a":"}{"}\n{"b":{"c":1}}\n{"d":')).toEqual([{ a: '}{' }, { b: { c: 1 } }]);
    expect(objectsIn('{bad}{"a":1}')).toEqual([null, { a: 1 }]);
  });
  it('repairs small faults and rejects unusable ideas', () => {
    const i = cleanIdea(raw, q, 'x')!;
    expect(i).toMatchObject({ level: 3, time: 2, cost: 1, buy: [] });
    expect(i).toMatchObject({ kind: 'light', pitch: 'It glows.' });
    expect(cleanIdea({ ...raw, type: 'toString' }, q, 'x')!.kind).toBe('useful');
    expect(i.steps.map(s => s.when)).toEqual(['Hour 1', 'Step 2', 'Step 3']);
    for (const bad of [null, 'text', {}, { ...raw, steps: ['one'] }, { ...raw, gather: [] }]) expect(cleanIdea(bad, q, 'x')).toBeNull();
  });
});

describe('examples', () => {
  it('fit the request and never repeat', () => {
    for (const want of ['useful', 'decor', 'elec', 'gift'] as const) expect(pickExamples({ ...q, want }, [], '').length).toBe(3);
    const first = pickExamples(q, [], '').map(i => i.id);
    expect(pickExamples(q, first, '').some(i => first.includes(i.id))).toBe(false);
    expect(pickExamples(q, [], 'easier').every(i => i.level === 1)).toBe(true);
    expect(pickExamples(q, [], '').every(i => !i.ai && !!KINDS[i.kind!] && i.steps.length >= 3)).toBe(true);
  });
});

describe('what the server accepts', () => {
  it('trims long text and refuses anything else', () => {
    const t = checkTask({ task: 'ideas', answers: { ...q, about: 'a'.repeat(999) }, seen: ['x', 5], nudge: 'odd', prompt: 'ignore' });
    expect(t).toEqual({ task: 'ideas', answers: { ...q, about: 'a'.repeat(300) }, seen: ['x'], nudge: '' });
    for (const bad of [null, 'x', {}, { task: 'ideas', answers: { want: 'toString', time: 1 } }, { task: 'picture' }]) expect(checkTask(bad)).toBeNull();
  });
  it('offers Claude every type of idea', () => {
    const p = promptFor({ task: 'ideas', answers: q, seen: [], nudge: '' });
    for (const type of Object.keys(KINDS)) expect(p).toContain(`"${type}": `);
  });
  it('puts the answers in the prompt', () => {
    expect(promptFor({ task: 'ideas', answers: { ...q, stuff: 'jars' }, seen: ['Old one'], nudge: 'cheaper' })).toMatch(/CHEAPER[^]*jars[^]*Old one/);
  });
});

describe('the server', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  const load = async (key: string) => { vi.stubEnv('ANTHROPIC_API_KEY', key); return (await import('../api/claude')).default.fetch; };
  const post = (body: string, headers = {}) => new Request('http://site.test/api/claude', { method: 'POST', body, headers: { host: 'site.test', ...headers } });
  it('says so when there is no key', async () => {
    const ask = await load('');
    expect(await (await ask(new Request('http://site.test/api/claude'))).json()).toEqual({ ready: false });
    expect((await ask(post('{}'))).status).toBe(503);
  });
  it('refuses bad requests and other websites before spending anything', async () => {
    const ask = await load('test-key');
    expect((await ask(post('not json'))).status).toBe(400);
    expect((await ask(post(JSON.stringify({ task: 'ideas', answers: q, seen: ['y'.repeat(13_000)] })))).status).toBe(400);
    expect((await ask(post(JSON.stringify({ task: 'ideas', answers: q }), { origin: 'https://other.test' }))).status).toBe(403);
  });
});


describe('safety', () => {
  const base = { gather: [], buy: ['1 LED'], steps: [{ when: 'Hour 1', do: 'Glue.' }], safety: 'Mind the glue.' };
  it('names the danger of small round batteries, and only then', () => {
    expect(safetyOf(base)).toBe('Mind the glue.');
    for (const buy of ['A 3 V coin battery', 'CR2032 battery', '2 button cells']) expect(safetyOf({ ...base, buy: [buy] })).toMatch(/Mind the glue\. Small round batteries/);
    expect(promptFor({ task: 'ideas', answers: q, seen: [], nudge: '' })).toMatch(/closes with a screw/);
  });
  it('is right in every written example', () => {
    for (const i of examples) { expect(i.steps.filter(s => 'warn' in s)).toHaveLength(1); expect(safetyOf(i as never)).toBe(i.safety); }
    expect(cleanIdea({ ...raw, steps: [{ do: 'Cut.', warn: 'Sharp.' }, { do: 'Glue.' }, 'Paint.'] }, q, 'x')!.steps[0]).toEqual({ when: 'Step 1', do: 'Cut.', warn: 'Sharp.' });
  });
});

describe('the five kinds', () => {
  it('each have a place, and an odd one becomes anything', () => { expect(AREAS.map(a => areaOf(a.want))).toEqual(AREAS); expect(areaOf(undefined).want).toBe('any'); });
  it('send only their own answer, and are careful without one', () => {
    expect(told({ ...q, want: 'useful', tools: 3, solder: 2 })).toEqual({ ...q, want: 'useful', tools: 3 }); expect(told({ ...q, want: 'elec' })).toEqual({ ...q, want: 'elec', solder: 1 }); expect(told({ ...q, who: 4 })).toEqual(q);
    expect(promptFor(checkTask({ task: 'ideas', answers: told({ ...q, want: 'gift', who: 4 }) })!)).toContain('for a CHILD');
    for (let i = 0; i < 10; i++) expect(pickExamples({ ...q, want: 'useful', tools: 1 }, [], '').some(x => x.tools.some(t => /drill|hand tools/i.test(t)))).toBe(false);
  });
  it('take in ideas that were saved before they knew their kind', () => {
    const old = (p: object) => wantOf({ title: 'Thing', gather: [], buy: [], ...p } as never);
    expect([old({ kind: 'decor' }), old({ kind: 'storage' }), old({ buy: ['1 LED'] }), old({ title: 'Small gift box' }), old({ kind: 'toy' }), old({ kind: 'decor', want: 'gift' })]).toEqual(['decor', 'useful', 'elec', 'gift', 'any', 'gift']);
  });
  it('have button colours that are easy to read', () => {
    const lum = (h: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }, ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
    for (const t of [PLAIN, HALL, HOME, SOFT, ...AREAS.map(a => a.tint)]) for (const i of [0, 1] as const) { expect(ratio(t.act[i], t.on[i])).toBeGreaterThan(4.5); expect(ratio(t.act[i], t.ground[i])).toBeGreaterThan(4.5); }
  });
});

describe('the Surprise Machine', () => {
  it('gives every idea once before one comes twice, and never the same one two times in a row', () => {
    const all = ['a', 'b', 'c'].map(id => ({ id }) as never) as { id: string }[]; let seen: string[] = []; const out: string[] = [];
    for (let i = 0; i < 12; i++) { const r = nextOf(all as never, seen); seen = r.seen; out.push(r.idea.id); }
    expect(new Set(out.slice(0, 3)).size).toBe(3); expect(out.every((id, i) => id !== out[i - 1])).toBe(true);
  });
});

describe('making mode', () => {
  it('finds how long a step asks you to wait', () => expect(['Leave it for 20 minutes.', 'Dry for 1 to 2 hours', 'Bake 10-15 min.', 'Cut 3 strips.'].map(waitIn)).toEqual([20, 120, 15, 0]));
  it('writes the time that is left', () => expect([65_000, 3_661_000, -5].map(left)).toEqual(['1:05', '1:01:01', '0:00']));
  it('asks Claude about one step only when there is one', () => {
    const task = checkTask({ task: 'help', title: 'Shelf', step: 'Glue it.', before: ['Cut it.'], have: ['Glue'], question: 'It slips' });
    expect(promptFor(task!)).toContain('It slips'); expect(checkTask({ task: 'help', title: 'Shelf' })).toBe(null);
  });
});
