import { describe, expect, it } from 'vitest';
import { checkTask } from '../shared/check';
import { KINDS } from '../shared/words';
import { loadAll, pictureOf } from '../src/lib/examples';
import { cleanItems } from '../src/lib/parse';
import { safetyOf } from '../src/lib/safety';
import { fixFor, inStep, swapFor } from '../src/lib/tips';
import { left, spell, waitIn } from '../src/lib/waits';

Object.assign(globalThis, { localStorage: { getItem: () => null, setItem() {} }, addEventListener() {} });
const { cleanProject } = await import('../src/lib/backup');

describe('all ready-made ideas', async () => {
  const all = await loadAll(), words = (i: (typeof all)[number]) => [...i.gather, ...i.buy, ...i.tools].join(' ');
  it('are many, and no two are the same', () => {
    expect(all.length).toBeGreaterThanOrEqual(150);
    for (const k of ['id', 'title', 'pic'] as const) expect(new Set(all.map(i => i[k])).size, k).toBe(all.length);
    for (const want of ['elec', 'useful', 'decor'] as const) expect(all.filter(i => i.want === want).length, want).toBeGreaterThanOrEqual(25);
    expect(all.filter(i => i.gift).length).toBeGreaterThanOrEqual(35);
  });
  it('are whole, and come back the same from a saved copy', () => {
    for (const i of all) {
      expect(i.steps.length, i.id).toBeGreaterThanOrEqual(4); expect(Object.hasOwn(KINDS, i.kind!), i.id).toBe(true); expect(i.stuck && i.safety && i.pitch, i.id).toBeTruthy();
      expect(i.cost === 0 ? i.buy.length : 0, `${i.id} is free but has things to buy`).toBe(0);
      const back = cleanProject({ ...i, pic: undefined, ticks: [], at: 1 })!; expect([back.steps, back.gather, back.buy, back.tools], i.id).toEqual([i.steps, i.gather, i.buy, i.tools]);
    }
  });
  it('have a picture of plain shapes', () => { for (const i of all) { const pic = pictureOf(i.id)!; expect(pic.length, i.id).toBeLessThan(14000); expect(pic, i.id).toMatch(/^(<(path|rect|circle|ellipse|g|line|polygon)( [\w-]+="[^"<>]*")*\/?>|<\/g>){5,}$/); expect(pic, i.id).not.toMatch(/NaN|undefined|None/); } });
  it('say what can hurt, in the step where it happens', () => {
    for (const i of all) {
      const warn = i.steps.map(s => s.warn ?? '').join(' '); expect(warn.trim(), i.id).not.toBe(''); expect(safetyOf(i as never).startsWith(i.safety), i.id).toBe(true);
      if (/glue gun/i.test(words(i))) expect(warn, i.id).toMatch(/hot/i);
      expect(words(i), i.id).not.toMatch(/coin (cell|battery)|CR20\d\d|button cell/i);
    }
  });
  it('list the tools that their steps use', () => {
    const NEEDS: [RegExp, RegExp][] = [[/\bsaw (it|the|off|both|all|out)\b/i, /saw|knife/i], [/\bdrill\b/i, /drill/i], [/\b(sew|stitch)\b/i, /needle|sewing|thread/i], [/\biron (it|the)\b/i, /\biron\b/i], [/\bhammer\b/i, /hammer|stone/i], [/\bglue gun\b/i, /glue gun/i], [/\bsandpaper\b/i, /sandpaper|sanding/i], [/\btape (it|the|them)\b/i, /tape/i], [/\bcut (it|the|out|them)\b/i, /scissors|knife|saw|cutter|pliers|shears|snips/i]];
    for (const i of all) for (const [does, has] of NEEDS) if (i.steps.some(s => does.test(s.do))) expect(words(i), `${i.id}: ${does}`).toMatch(has);
  });
});

describe('making mode', () => {
  it('finds how long a step asks you to wait', () => {
    expect(['Wait 20 minutes.', 'Dry it for 2 to 3 hours.', 'Leave it overnight.', 'Half an hour.', 'Let it dry for an hour.', 'Cut 20 strips.'].map(waitIn)).toEqual([20, 180, 600, 30, 60, 0]);
    expect([left(65_000), left(3_725_000), left(-5), spell(90), spell(20)]).toEqual(['1:05', '1:02:05', '0:00', '1 h 30', '20 min']);
  });
  it('helps without Claude', () => {
    expect(swapFor('1 battery holder for 2 AA')).toMatch(/no safe swap/); expect(swapFor('Glue gun or strong glue')).toMatch(/craft glue/); expect(swapFor('A unicorn')).toBe('');
    expect(fixFor('Glue the lid on.')).toMatch(/clean and dry/); expect(inStep(['Scissors', 'White glue'], 'Glue the lid on.')[0]).toBe('White glue');
  });
  it('lets only small, clean questions and photos through', () => {
    expect(checkTask({ task: 'photo', image: '/9j/AAAA' })).toBeTruthy();
    for (const image of ['', 'data:image/jpeg;base64,/9j/AAAA', 'iVBORw0KGgo=', '/9j/' + 'A'.repeat(1_300_000), 5]) expect(checkTask({ task: 'photo', image })).toBeNull();
    expect(cleanItems({ items: ['Jar', 'jar', ' wool <b>', 'x', 7, 'a'.repeat(50)] })).toEqual(['Jar', 'wool b']); expect(cleanItems(null)).toEqual([]);
  });
});
