// What has to hold before the app is shown to the world: safety of ideas, the legal pages, and the settings of the website.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { Answers, Idea } from '../shared/types';
import { SITE } from '../shared/brand';
import api from '../api/claude';
import { PAGES } from '../src/lib/info';
import { cleanIdea } from '../src/lib/parse';
import { safetyOf, tooDangerous } from '../src/lib/safety';
import { DRAFT, PAPERS } from '../src/components/Papers';

const root = new URL('../', import.meta.url), read = (f: string) => readFileSync(new URL(f, root), 'utf8');
const ready = readdirSync(new URL('src/lib/ready/', root)).flatMap(room => readdirSync(new URL(`src/lib/ready/${room}/`, root)).flatMap(f => JSON.parse(read(`src/lib/ready/${room}/${f}`)) as Idea[]));
const plain = { title: 'Lamp', pitch: 'It glows.', gather: ['1 jar'], buy: [] as string[], tools: ['Scissors'], safety: '', steps: ['Cut.', 'Glue.', 'Dry.'].map(d => ({ when: 'Now', do: d })) };
const does = (text: string) => ({ ...plain, steps: [{ when: 'Now', do: text }] });

describe('ideas that could badly hurt someone', () => {
  it('are dropped, whoever wrote them', () => {
    for (const t of ['Cut the extension cord and join it to the bulb.', 'Wire it to the mains plug.', 'Open the laptop battery and take out the cells.', 'Use the microwave transformer.', 'Connect 230 V to the lamp.', 'Pour in the sulfuric acid.', 'Soak the rag in petrol.', 'Mix bleach with vinegar.', 'Put dry ice in the bottle.', 'Cut the spray can in half.', 'Build a potato cannon.', 'Use two 18650 cells.']) expect(tooDangerous(does(t)), t).toBe(true);
    const q = { want: 'any', time: 1 } as Answers, raw = { title: 'Lamp', what: 'It glows.', type: 'light', gather: ['1 jar'], steps: ['Clean the jar.', 'Cut the power cord of an old lamp.', 'Close it.'] };
    expect(cleanIdea(raw, q, 'x')).toBeNull(); expect(cleanIdea({ ...raw, steps: ['Clean the jar.', 'Put the lights in.', 'Close it.'] }, q, 'x')).not.toBeNull();
  });
  it('are not taken for good ones that warn', () => {
    for (const t of ['Never connect it to the mains plug.', 'Use a glue gun on the card.', 'Plug it into a USB charger.', 'Put the battery pack in the box.', 'Wipe it with vinegar.', 'Do not open the battery pack.']) expect(tooDangerous(does(t)), t).toBe(false);
    expect(ready.length).toBeGreaterThan(800); expect(ready.filter(tooDangerous).map(i => i.id)).toEqual([]);
  });
  it('get a warning that they forgot', () => {
    expect(safetyOf({ ...does('Drill a hole.'), safety: 'Mind the saw.' })).toMatch(/^Mind the saw\. Wear eye protection/);
    expect(safetyOf({ ...does('Drill a hole.'), safety: 'Wear safety glasses.' })).toBe('Wear safety glasses.');
    expect(safetyOf(plain)).toMatch(/Read every step/);
    for (const i of ready) if (/\b(drill|solder(?!less))/i.test([...i.tools, ...i.steps.map(s => s.do)].join(' '))) expect([safetyOf(i), ...i.steps.map(s => s.warn)].join(' '), i.id).toMatch(/eye|glasses|goggles|hot|burn/i);
  });
});

describe('the legal pages', () => {
  const text = Object.entries(PAPERS).map(([id, P]) => [id, renderToStaticMarkup(createElement(P))] as const);
  it('are all there, and say so while they are a draft', () => {
    expect([...Object.keys(PAPERS), 'data'].sort()).toEqual(Object.keys(PAGES).sort());
    expect(text.some(([, t]) => t.includes('still to be filled in'))).toBe(DRAFT);
  });
  it('keep the secret', () => { for (const [id, t] of text) expect(t, id).not.toMatch(/arcade|red door|secret/i); expect(read('public/sitemap.xml') + read('public/robots.txt') + read('index.html')).not.toMatch(/arcade/i); });
});

describe('the website', () => {
  const rules = (JSON.parse(read('vercel.json')) as { headers: { headers: { key: string; value: string }[] }[] }).headers[0].headers, csp = rules.find(h => h.key === 'Content-Security-Policy')!.value;
  it('lets the small script in index.html run, and no other', () => {
    const inline = [...read('index.html').matchAll(/<script>(.*?)<\/script>/gs)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
    expect(inline).toHaveLength(1); expect(csp).toContain(`script-src 'self' ${inline[0]} https://js.puter.com;`); expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  });
  it('has one address everywhere', () => { expect(read('public/robots.txt')).toContain(`${SITE}sitemap.xml`); expect(read('public/sitemap.xml')).toContain(`<loc>${SITE}</loc>`); });
  it('answers only its own pages when it holds a key', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'not-a-real-key');
    const post = (headers: Record<string, string>) => api.fetch(new Request('https://a.test/api/claude', { method: 'POST', headers: { host: 'a.test', ...headers }, body: '{}' }));
    expect((await post({})).status).toBe(403); expect((await post({ origin: 'https://b.test' })).status).toBe(403); expect((await post({ origin: 'null' })).status).toBe(403); expect((await post({ origin: 'https://a.test' })).status).toBe(400);
    vi.unstubAllEnvs();
  });
});
