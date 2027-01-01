import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkTask } from '../shared/check';
import { promptFor } from '../shared/prompts';
import { KINDS } from '../shared/words';
import type { Answers } from '../shared/types';
import { loadAll, pickExamples, readyFor, surprise, surpriseFrom } from '../src/lib/examples';
import { wholeIdea, wholeList, wholeProject } from '../src/lib/whole';
import { cleanIdea, objectsIn } from '../src/lib/parse';
import { hardest, onShow, ROOM, started, WALK } from '../src/lib/museum';
import { pointsFor, rankOf, RANKS } from '../src/lib/points';
import { safetyOf } from '../src/lib/safety';
import { electronic, robotLine } from '../src/lib/robot';
import { denOf, partsIn, roomFor, ROOMS, told } from '../src/rooms';

const examples = await loadAll();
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

describe('ready-made ideas that fit', () => {
  const ids = (a: object, times = 20) => new Set(Array.from({ length: times }, () => pickExamples({ ...q, ...a }, [], '').map(i => i.id)).flat());
  it('suit the time', () => {
    for (let i = 0; i < 20; i++) { expect(pickExamples(q, [], '').every(x => x.time > 0)).toBe(true); expect(pickExamples({ ...q, time: 0 }, [], '').every(x => x.time === 0)).toBe(true); }
  });
  it('know what the material buttons mean', () => {
    const old = ids({ stuff: 'Old clothes' }); expect(old.has('m-alarm')).toBe(false); for (const id of old) expect(examples.find(e => e.id === id)!.gather.join(), id).toMatch(/shirt|jeans|trousers|jumper|sock|clothes/i);
    expect(ids({ stuff: 'a clothes peg', time: 1 }).has('m-alarm')).toBe(true); for (const id of ids({ stuff: 'Glass jars', time: 1 })) expect(examples.find(e => e.id === id)!.gather.join(), id).toMatch(/\bjar/i);
  });
  it('need only tools that the person has', () => {
    const tools = (a: object) => [...ids(a, 60)].flatMap(id => examples.find(e => e.id === id)!.tools).join();
    expect(tools({ want: 'useful', tools: 2 })).not.toContain('Drill'); expect(tools({ want: 'useful', tools: 3, time: 3 })).toContain('Drill');
    expect(tools({})).not.toMatch(/Solder|Drill/); expect(tools({ want: 'gift' })).not.toContain('Drill'); expect(tools({ stuff: 'nails, soldering iron' })).toContain('Solder');
  });
  it('are a mix of easy and harder ones', () => {
    for (const want of ['elec', 'useful', 'decor', 'gift', 'any'] as const) for (const time of [0, 1, 2, 3] as const) for (let n = 0; n < 10; n++) expect(pickExamples({ ...q, want, time, tools: 3, solder: 2 }, [], '').map(i => i.level), `${want} ${time}`).toContain(1);
    for (const want of ['elec', 'useful'] as const) expect(new Set(pickExamples({ ...q, want, time: 1, tools: 3, solder: 2 }, [], '').map(i => i.level)).size, want).toBe(3);
  });
  it('mend something only when asked', () => {
    expect([...ids({ mend: 2 })].every(id => id.startsWith('m-mend'))).toBe(true); expect([...ids({}), ...ids({ want: 'useful', mend: 2 })].some(id => id.startsWith('m-mend'))).toBe(false);
    for (let i = 0; i < 10; i++) expect(pickExamples({ ...q, mend: 2, about: 'a hole in my sock' }, [], '')[0].id).toBe('m-mend-sock');
    expect(told({ ...q, mend: 2 }).mend).toBe(2); expect(told({ ...q, want: 'gift', mend: 2 }).mend).toBeUndefined();
    const ask = (a: object) => promptFor(checkTask({ task: 'ideas', answers: { ...q, ...a } })!);
    expect(ask({ mend: 2 })).toContain('wants_to_make":"to mend'); expect(ask({ mend: 2 })).not.toContain('Never an app'); expect(ask({ mend: 1 })).toContain('Never an app'); expect(ask({ want: 'gift', mend: 2 })).not.toContain('to MEND');
  });
  it('surprise with one that was not seen', () => {
    const seen: string[] = []; for (let i; (i = surprise(seen)); ) { expect(seen).not.toContain(i.id); expect(['any', 'useful', 'decor', 'elec', 'gift']).toContain(i.want); seen.push(i.id); } expect(seen.length).toBeGreaterThan(20);
  });
  it('come from the room that was asked, and say so when there are none', async () => {
    for (const want of ['useful', 'decor', 'elec'] as const) { const got = (await readyFor({ ...q, want }, [], ''))!; expect(got.length).toBe(3); for (const i of got) expect(examples.find(e => e.id === i.id)!.want).toBe(want); }
    expect((await readyFor(q, [], ''))!.length).toBe(3); expect((await readyFor({ ...q, want: 'gift', stuff: 'Glass jars', time: 0 }, [], ''))!.length).toBe(3);
    expect(await readyFor({ ...q, want: 'elec' }, examples.map(i => i.id), '')).toEqual([]);
    const all = examples.map(i => i.id); expect((await surpriseFrom(all.slice(1), []))!.id).toBe(all[0]); expect(await surpriseFrom(all, all)).not.toBeNull();
  });
  it('warn where a glue gun is hot', () => { for (const i of examples) if (i.tools.some(t => /glue gun/i.test(t))) expect(i.steps.some(s => 'warn' in s && /hot/.test(s.warn!)), i.id).toBe(true); });
});

describe('damaged saved data', () => {
  const good = { ...examples.find(i => i.want === 'elec')!, ai: false, ticks: [0, 2], at: 5, made: { on: '2026-12-30', at: 9, time: 1, hard: 2, points: 30, photo: 'x' } };
  it('leaves good projects exactly as they are', () => expect(wholeProject(good as never)).toEqual(good));
  it('fills small gaps and skips what is lost', () => {
    expect(wholeIdea({ id: 'a', title: 'A', steps: [{ do: 'Cut.' }, null] } as never)).toMatchObject({ gather: [], level: 1, steps: [{ when: '', do: 'Cut.' }] });
    expect(wholeProject({ ...good, made: 'x', ticks: 7 } as never)).toMatchObject({ ticks: [] }); expect(wholeProject({ ...good, made: 'x' } as never)).not.toHaveProperty('made');
    expect(wholeList([null, 3, {}, { id: 'a', title: 'A', steps: [] }, good], wholeProject as never)).toHaveLength(1); expect(wholeList({ a: 1 }, wholeProject as never)).toEqual([]);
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
  it('shows the standard of the room you are in, and lets Claude list options before its ideas', () => {
    const ask = (want: string) => promptFor({ task: 'ideas', answers: { ...q, want } as Answers, seen: [], nudge: '' });
    expect(ask('gift')).toContain('a hand-sewn notebook, a photo box'); expect(ask('elec')).toContain('steady-hand buzz game'); expect(ask('any')).toContain('a pocket torch'); expect(ask('any')).not.toContain('undefined');
    expect(objectsIn('Options: tote bag, "cushion", box. Best: tote bag.\n{"title":"Tote bag"}\n{"title":"Box"}')).toEqual([{ title: 'Tote bag' }, { title: 'Box' }]);
  });
  it('knows the month, and asks for no power tools unless they have them', () => {
    const ask = (a: object) => promptFor(checkTask({ task: 'ideas', answers: { ...q, ...a } })!);
    expect(ask({})).toContain(`It is ${new Date().toLocaleString('en', { month: 'long' })} now`); expect(ask({})).toContain('No idea may need a soldering iron, or a power tool'); expect(ask({ want: 'useful', tools: 3 })).not.toContain('No idea may need a soldering iron, or'); expect(ask({ want: 'elec', solder: 3 })).not.toContain('No idea may need a soldering iron, or');
  });
  it('puts the answers in the prompt', () => {
    expect(promptFor({ task: 'ideas', answers: { ...q, stuff: 'jars' }, seen: ['Old one'], nudge: 'cheaper' })).toMatch(/CHEAPER[^]*jars[^]*Old one/);
  });
});

describe('the server', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });
  const load = async (key: string) => { vi.stubEnv('ANTHROPIC_API_KEY', key); return (await import('../api/claude')).default.fetch; };
  const post = (body: string, headers = {}) => new Request('http://site.test/api/claude', { method: 'POST', body, headers: { host: 'site.test', origin: 'http://site.test', ...headers } });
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

it('the season follows the date', async () => {
  const { seasonOf } = await import('../src/lib/season');
  const at = (m: number, d = 15) => seasonOf(new Date(2026, m - 1, d));
  expect([12, 1, 2].map(m => at(m))).toEqual(['winter', 'winter', 'winter']);
  expect([3, 4, 5].map(m => at(m))).toEqual(['spring', 'spring', 'spring']);
  expect([6, 7, 8].map(m => at(m))).toEqual(['summer', 'summer', 'summer']);
  expect([9, 10, 11].map(m => at(m))).toEqual(['autumn', 'autumn', 'autumn']);
  expect([at(11, 30), at(12, 1), at(2, 28), at(3, 1)]).toEqual(['autumn', 'winter', 'winter', 'spring']);
});

describe('safety', () => {
  const base = { gather: [], buy: ['1 LED'], steps: [{ when: 'Hour 1', do: 'Glue.' }], safety: 'Mind the glue.' };
  it('names the danger of small round batteries, and only then', () => {
    expect(safetyOf(base)).toBe('Mind the glue.');
    for (const buy of ['A 3 V coin battery', 'CR2032 battery', '2 button cells']) expect(safetyOf({ ...base, buy: [buy] })).toMatch(/Mind the glue\. Small round batteries/);
    expect(promptFor({ task: 'ideas', answers: q, seen: [], nudge: '' })).toMatch(/closes with a screw/);
  });
  it('does not take a sensor for a battery', () => { expect(safetyOf({ gather: ['HC-SR501 sensor'], buy: [], steps: [], safety: 'Ok.' })).toBe('Ok.'); expect(safetyOf({ gather: ['SR626 battery'], buy: [], steps: [], safety: 'Ok.' })).toMatch(/throat/); });
  it('is right in every written example', () => {
    for (const i of examples) { expect(i.steps.filter(s => 'warn' in s).length, i.id).toBeGreaterThan(0); expect(safetyOf(i as never).startsWith(i.safety), i.id).toBe(true); }
    expect(cleanIdea({ ...raw, steps: [{ do: 'Cut.', warn: 'Sharp.' }, { do: 'Glue.' }, 'Paint.'] }, q, 'x')!.steps[0]).toEqual({ when: 'Step 1', do: 'Cut.', warn: 'Sharp.' });
  });
});

describe('the museum', () => {
  const made = (id: number, hard = 1, points = 20) => ({ id: String(id), ticks: [], made: { at: id, hard, points } }) as never;
  it('shows the newest projects and keeps each one in its place', () => {
    const all = Array.from({ length: 12 }, (_, i) => made(12 - i)); // newest first
    expect(onShow(all).map(p => p.id)).toEqual(['4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(onShow(all.slice(-2)).map(p => p.id)).toEqual(['1', '2']);
    expect(WALK.filter(x => x !== 'work').sort()).toEqual(Array.from({ length: ROOM }, (_, i) => i));
  });
  it('gives the gold stand to the hardest, once there are two', () => {
    expect(hardest([made(1, 3)])).toBe('');
    expect(hardest([made(3, 2, 75), made(2, 3, 40), made(1, 3, 240)])).toBe('1');
  });
  it('puts only started projects on the workbench', () => { expect(started([{ id: 'a', ticks: [] }, { id: 'b', ticks: [0] }] as never).map(p => p.id)).toEqual(['b']); });
});

describe('The Spark Shop', () => {
  const thing = { title: 'Shelf', pitch: 'It holds jars.', gather: ['1 plank'], buy: [] as string[], tools: ['Saw'] };
  it('knows which finished projects are electronics', () => {
    for (const e of examples as unknown as (typeof thing & { id: string; want: string })[]) if (e.want === 'elec') expect(electronic(e), e.id).toBe(true);
    expect(electronic(thing)).toBe(false);
    expect(electronic({ ...thing, pitch: 'A path that led you home.' })).toBe(false);
    expect(electronic({ ...thing, buy: ['2 LEDs'] })).toBe(true);
    expect(partsIn('spark', Array(9).fill({ ...thing, buy: ['1 small motor'] }))).toBe(5);
    expect(robotLine(5)).toContain('awake');
  });
  it('never suggests soldering to someone who has not done it', () => {
    const elec = { ...q, want: 'elec' } as Answers;
    for (let i = 0; i < 20; i++) expect(pickExamples({ ...elec, solder: 1 }, [], '').some(x => x.tools.some(t => /solder/i.test(t)))).toBe(false);
    const ask = (solder?: number) => promptFor(checkTask({ task: 'ideas', answers: { ...elec, solder } })!);
    expect(ask()).toContain('NEVER used a soldering iron'); expect(ask(9)).toContain('NEVER'); expect(ask(3)).not.toContain('NEVER used'); expect(ask(3)).toContain('eye protection');
    expect(promptFor(checkTask({ task: 'ideas', answers: { ...q, solder: 1 } })!)).not.toContain('NEVER used');
  });
});

describe('the rooms', () => {
  const thing = { title: 'Shelf', pitch: 'It holds jars.', why: '', gather: ['1 plank'], buy: [], tools: ['Saw'], kind: 'storage' } as never;
  it('send every kind of idea to its own room', () => expect(['any', 'elec', 'useful', 'decor', 'gift'].map(w => denOf(w as never))).toEqual(['lodge', 'spark', 'wood', 'art', 'ribbon'].map(id => (id === 'lodge' || ROOMS[id as 'spark'].open ? id : 'lodge'))));
  it('know their own kind of idea', () => expect(['elec', 'useful', 'decor', 'gift'].map(w => roomFor(w as never))).toEqual(['spark', 'wood', 'art', 'ribbon']));
  it('count what you asked for, and go by its type when you did not say', () => {
    const p = (more: object) => ({ ...(thing as object), ...more }) as never;
    expect(partsIn('wood', [thing])).toBe(1); expect(partsIn('art', [thing])).toBe(0); expect(partsIn('art', [p({ want: 'decor' })])).toBe(1); expect(partsIn('wood', [p({ want: 'decor' })])).toBe(0);
    expect(partsIn('ribbon', [p({ want: 'gift' }), p({ want: 'any' })])).toBe(1); expect(partsIn('ribbon', [p({ title: 'Small gift box' })])).toBe(1);
  });
  it('pass on only their own answer, and are careful without one', () => {
    const ask = (a: object) => promptFor(checkTask({ task: 'ideas', answers: { ...q, ...a } })!);
    expect(ask({ want: 'useful', tools: 1 })).toContain('ONLY everyday things'); expect(ask({ want: 'useful' })).not.toContain('ONLY everyday things'); expect(ask({ want: 'useful', tools: 3 })).toContain('power tools'); expect(ask({ want: 'gift', who: 4 })).toContain('for a CHILD'); expect(ask({ want: 'gift', solder: 1 })).not.toContain('NEVER used'); expect(ask({ want: 'decor', colour: 2 })).toContain('cool colours'); expect(ask({ want: 'decor', colour: 'x' })).not.toContain('They like');
    for (let i = 0; i < 10; i++) expect(pickExamples({ ...q, want: 'useful', tools: 1 }, [], '').some(x => x.tools.some(t => /drill|hand tools/i.test(t)))).toBe(false);
  });
});
