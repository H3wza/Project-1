// Plays every game of the secret arcade without a screen: random presses for a long time must never break one, and each must be able to end.
import { describe, expect, it } from 'vitest';
import { ART, PAINT } from '../src/games/art';
import { choose, winner } from '../src/games/classic/four';
import { maze } from '../src/games/classic/munch';
import { DIRS, STEP, grid, type Ctx } from '../src/games/kit';
import { GAMES, WALLS, load } from '../src/games/list';
import { settle, type Ball } from '../src/games/modern/planets';
import { slide, type Tile } from '../src/games/modern/tiles';
import { can, deal, pour, solved, solvable } from '../src/games/modern/tubes';
import { LIST, judge } from '../src/games/modern/words';
import { area, half } from '../src/games/ours/cut';
import { cave } from '../src/games/ours/echo';
import { cents } from '../src/games/ours/ear';
import { match, mix } from '../src/games/ours/paint';
import { board, power } from '../src/games/ours/wires';
import { run } from '../src/games/runner';
import { makeSounds, type Sounds } from '../src/games/sounds';

/** A screen that checks every number it is given. */
const screen = () => { const bad: string[] = []; const g = new Proxy({} as Record<string, unknown>, { get: (o, key) => (key in o ? o[key as string] : key === 'createLinearGradient' ? () => ({ addColorStop() {} }) : (...a: unknown[]) => { if (a.flat().some(v => typeof v === 'number' && !Number.isFinite(v))) bad.push(`${String(key)}(${a.join()})`); }), set: (o, key, v) => { o[key as string] = v; if (typeof v === 'number' && !Number.isFinite(v)) bad.push(String(key)); if (typeof v === 'string' && /undefined|NaN/.test(v)) bad.push(`${String(key)}=${v}`); return true; } }); return { g: g as unknown as Ctx, bad }; };
/** Counts the sounds instead of playing them. */
const ears = () => { const heard = new Set<string>(), real = makeSounds(() => null); return { heard, s: new Proxy(real, { get: (o, key) => { const f = o[key as keyof Sounds]; if (!f) throw new Error(`No sound called ${String(key)}`); return (...a: never[]) => { heard.add(String(key)); return (f as (...q: never[]) => void)(...a); }; } }) }; };
const CODES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'KeyD', 'KeyF', 'KeyE', 'Digit2'], KEY: Record<string, string> = { Space: ' ', KeyD: 'd', KeyF: 'f', KeyE: 'e', Digit2: '2' };

describe('the secret arcade', () => {
  it('has a picture for every game, ten squares by ten', () => { for (const g of GAMES) expect(ART[g.id], g.id).toBeTruthy(); for (const [id, rows] of Object.entries(ART)) { expect(rows.length, id).toBe(10); for (const r of rows) { expect(r.length, `${id}: ${r}`).toBe(10); for (const c of r) expect(c === '.' || c in PAINT, `${id}: ${c}`).toBe(true); } } });
  it('has ten games on every wall', () => { for (const w of WALLS) expect(GAMES.filter(g => g.wall === w.id).length).toBe(10); expect(new Set(GAMES.map(g => g.id)).size).toBe(30); });
});

describe.each(GAMES.map(g => [g.id]))('%s', id => {
  it.each(['keys', 'touch'])('can be played with %s', async how => {
    const game = await load(id), heard = new Set<string>(); let ended = 0, most = 0;
    for (let round = 0; round < 4; round++) {
      const e = ears(), { g, bad } = screen(); let overs = 0; const it = run(game, e.s, { score: n => { most = Math.max(most, n); }, over: () => { overs++; } }); let x = 180, y = 240, down = false; const held = new Set<string>();
      for (let i = 0; i < 30 * 150 && !it.done; i++) {
        if (how === 'keys') { if (Math.random() < 0.3) { const c = CODES[Math.floor(Math.random() * CODES.length)]; if (held.has(c)) { it.keyup(c); held.delete(c); } else { it.key(c, KEY[c] ?? c); held.add(c); } } }
        else if (Math.random() < 0.35) { if (!down) { x = Math.random() * 360; y = Math.random() * 480; it.down(x, y); down = true; } else if (Math.random() < 0.5) { x += (Math.random() - 0.5) * 140; y += (Math.random() - 0.5) * 140; it.move(x, y); } else { it.up(x, y); down = false; } }
        it.step(1 / 30); if (i % 10 === 0) it.draw(g);
      }
      it.draw(g); it.rest(); expect(bad.slice(0, 3)).toEqual([]); expect(overs).toBe(it.done ? 1 : 0); ended += overs; e.heard.forEach(h => heard.add(h));
    }
    expect(heard.size, 'sounds').toBeGreaterThan(0); if (!['tubes', 'tiles', 'words', 'paint'].includes(id)) expect(ended, 'it can end').toBeGreaterThan(0); expect(Number.isInteger(most)).toBe(true);
  });
});

describe('the rules', () => {
  it('a maze has no dead ends, and every square can be reached', () => { for (let n = 0; n < 30; n++) { const w = maze(), free = w.flat().filter(v => !v).length, seen = new Set(['1,1']), todo = [[1, 1]]; while (todo.length) { const [x, y] = todo.pop()!, ways = DIRS.map(d => [x + STEP[d][0], y + STEP[d][1]]).filter(([a, b]) => !w[b][a]); expect(ways.length).toBeGreaterThan(1); for (const [a, b] of ways) if (!seen.has(`${a},${b}`)) { seen.add(`${a},${b}`); todo.push([a, b]); } } expect(seen.size).toBe(free); expect(w[13][7] || w[7][5] || w[7][7] || w[7][9]).toBe(false); } });
  it('2048 joins each tile once', () => { const row = (v: number[]): Tile[] => v.flatMap((n, c) => (n ? [{ v: n, r: 0, c, fr: 0, fc: c, pop: 0 }] : [])), after = (v: number[], d: 'left' | 'right') => { const s = slide(row(v), d), out = [0, 0, 0, 0]; for (const t of s.tiles) if (!t.gone) out[t.c] = t.v; return [out, s.points, s.moved]; }; expect(after([2, 2, 2, 2], 'left')).toEqual([[4, 4, 0, 0], 8, true]); expect(after([2, 2, 4, 0], 'left')).toEqual([[4, 4, 0, 0], 4, true]); expect(after([2, 2, 2, 0], 'right')).toEqual([[0, 0, 2, 4], 4, true]); expect(after([2, 4, 2, 4], 'left')).toEqual([[2, 4, 2, 4], 0, false]); });
  it('the robot takes a win and blocks yours', () => { const b = grid(6, 7, () => 0); b[5][0] = b[5][1] = b[5][2] = 1; expect(choose(b, 2)).toBe(3); b[4][0] = b[4][1] = b[4][2] = 2; b[5][3] = 1; b[5][0] = 0; expect(choose(b, 2)).toBe(3); expect(winner(grid(6, 7, () => 0))).toBeUndefined(); });
  it('words are judged like the real game', () => { expect(judge('sleep', 'steel')).toEqual([2, 1, 2, 2, 0]); expect(judge('eerie', 'ember')).toEqual([2, 1, 1, 0, 0]); expect(LIST.length).toBeGreaterThan(150); expect(new Set(LIST).size).toBe(LIST.length); });
  it('every tube puzzle has a way out', () => { for (let n = 3; n <= 8; n++) { const s = deal(n); expect(solvable(s)).toBe(true); expect(s.flat().length).toBe(n * 4); } expect(can([1], [1, 1])).toBe(true); expect(can([1], [2])).toBe(false); expect(solved(pour([[1, 1, 1], [1], [], []], 1, 0))).toBe(true); });
  it('a cut keeps all the wood', () => { const sq = [[0, 0], [10, 0], [10, 10], [0, 10]]; expect(area(sq)).toBe(100); expect([1, -1].map(s => Math.round(area(half(sq, [2, -5], [2, 15], s as 1)))).sort()).toEqual([20, 80]); });
  it('every cave can be walked', () => { for (let n = 0; n < 20; n++) { const c = cave(0), seen = new Set(['0,0']), todo = [[0, 0]]; while (todo.length) { const [x, y] = todo.pop()!; for (const d of c[y][x]) { const k = `${x + STEP[d][0]},${y + STEP[d][1]}`; if (!seen.has(k)) { seen.add(k); todo.push([x + STEP[d][0], y + STEP[d][1]]); } } } expect(seen.size).toBe(48); } });
  it('the power reaches every robot when the wires are put right', () => { for (let n = 0; n < 40; n++) { const { cells, from } = board(3), robots = cells.flat().filter(c => c.robot).length; expect(robots).toBeGreaterThan(0); for (const c of cells.flat()) c.turn = 0; expect(power(cells, from)).toBe(robots); } });
  it('paint mixes like paint', () => { const [r, g, b] = mix([1, 2]); expect(g).toBeGreaterThan(r); expect(g).toBeGreaterThan(b); expect(match([1, 2, 3], [1, 2, 3])).toBe(100); expect(mix([0, 1])).toEqual(mix([1, 0])); expect(cents(440, 880)).toBeCloseTo(1200); });
  it('planets come to rest inside the box', () => { const balls: Ball[] = Array.from({ length: 24 }, (_, i) => { const x = 60 + (i * 53) % 240, y = -i * 60; return { x, y, px: x, py: y, n: i, r: 14 + i % 4 * 7, age: 0, high: 0 }; }); for (let i = 0; i < 120 * 14; i++) settle(balls, () => { throw new Error('none are the same'); }); for (const b of balls) { expect(b.x - b.r).toBeGreaterThan(13); expect(b.x + b.r).toBeLessThan(347); expect(b.y + b.r).toBeLessThan(469); expect(Math.hypot(b.x - b.px, b.y - b.py)).toBeLessThan(0.6); } });
});
