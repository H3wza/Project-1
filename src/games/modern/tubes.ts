// Colour Tubes. Every puzzle is solved by the computer first, so there is always a way.
import { C, H, RAINBOW, W, button, inside, shuffle, text, type Game } from '../kit';
const CAP = 4, TW = 42, UNIT = 34;
export type Tubes = number[][];
const top = (t: number[]) => { let n = 0; while (n < t.length && t[t.length - 1 - n] === t.at(-1)) n++; return n; };
export const can = (a: number[], b: number[]) => a.length > 0 && b.length < CAP && (!b.length || a.at(-1) === b.at(-1));
export const pour = (s: Tubes, i: number, j: number): Tubes => { const n = Math.min(top(s[i]), CAP - s[j].length), c = s[i].at(-1)!; return s.map((t, q) => (q === i ? t.slice(0, t.length - n) : q === j ? [...t, ...Array(n).fill(c)] : t)); };
export const solved = (s: Tubes) => s.every(t => !t.length || (t.length === CAP && top(t) === CAP));
/** Is there a way? It looks at up to `most` positions. */
export function solvable(start: Tubes, most = 12000) {
  const seen = new Set<string>(), todo = [start]; while (todo.length && seen.size < most) { const s = todo.pop()!; if (solved(s)) return true; const key = s.map(t => t.join('')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
    for (let i = 0; i < s.length; i++) { if (!s[i].length || (s[i].length === CAP && top(s[i]) === CAP)) continue; let empty = false; for (let j = 0; j < s.length; j++) { if (i === j || !can(s[i], s[j])) continue; if (!s[j].length) { if (empty || top(s[i]) === s[i].length) continue; empty = true; } todo.push(pour(s, i, j)); } } } return false;
}
export const deal = (n: number): Tubes => { for (;;) { const all = shuffle(Array.from({ length: n * CAP }, (_, i) => i % n)), s: Tubes = [...Array.from({ length: n }, (_, i) => all.slice(i * CAP, i * CAP + CAP)), [], []]; if (!s.some(t => t.length === CAP && top(t) === CAP) && solvable(s)) return s; } };
export const tubes: Game = k => {
  let level = 1, now = deal(3), past: Tubes[] = [], held = -1, first = now, moves = 0, wait = 0, run = 1, from = -1, to = -1, colour = 0, amount = 0; const size = () => Math.min(8, 2 + Math.ceil(level * 0.75)), across = () => Math.min(5, Math.ceil(now.length / 2));
  const mid = (i: number): [number, number] => { const a = across(), r = Math.floor(i / a), n = r ? now.length - a : a; return [W / 2 + (i % a - (n - 1) / 2) * 66, 148 + r * 184]; };
  const start = () => { now = first = deal(size()); past = []; held = -1; moves = 0; k.s.clink(); };
  return {
    spots: () => [...now.map((_, i) => mid(i)), [92, H - 26], [W - 92, H - 26]],
    press(x, y) {
      if (wait || run < 1) return; if (inside(x, y, 92, H - 26, 140, 44)) { if (past.length) { now = past.pop()!; held = -1; k.s.flip(); } else k.s.no(); return; } if (inside(x, y, W - 92, H - 26, 140, 44)) { now = first; past = []; held = -1; k.s.slide(); return; }
      const i = now.findIndex((_, q) => { const [a, b] = mid(q); return inside(x, y, a, b, 62, 180); }); if (i < 0) { held = -1; return; } if (held < 0) { if (now[i].length) { held = i; k.s.clink(); } return; } if (held === i) { held = -1; k.s.tap(); return; } if (!can(now[held], now[i])) { held = now[i].length ? i : -1; k.s.no(); return; }
      from = held; to = i; colour = now[held].at(-1)!; past.push(now); const was = now[i].length; now = pour(now, held, i); amount = now[i].length - was; held = -1; moves++; run = 0; k.s.glug(amount + 1); if (now[i].length === CAP && top(now[i]) === CAP) { const [a, b] = mid(i); k.s.good(3); k.burst(a, b - 60, RAINBOW[colour], 20); }
      if (solved(now)) { wait = 1.3; k.add(level * 50 + Math.max(0, 60 - moves), W / 2, 60); k.s.level(); }
    },
    step(dt) { run = Math.min(1, run + dt * 4); if (wait && (wait -= dt) <= 0) { wait = 0; level++; start(); } },
    draw(g) {
      text(g, wait ? 'Sorted!' : `Puzzle ${level}`, W / 2, 26, 20, wait ? C.yellow : C.dim);
      now.forEach((t, i) => { const [x, y0] = mid(i), y = y0 - (held === i ? 14 : 0), foot = y + 72, all = t.length, live = i === to ? all - amount * (1 - run) : i === from ? all + amount * (1 - run) : all; g.save(); g.beginPath(); g.roundRect(x - TW / 2, y - 76, TW, 150, [6, 6, 20, 20]); g.clip(); g.fillStyle = '#ffffff10'; g.fillRect(x - TW / 2, y - 76, TW, 150); for (let q = 0; q < Math.ceil(live); q++) { const c = q < all ? t[q] : colour, h = Math.min(1, live - q) * UNIT; g.fillStyle = RAINBOW[c]; g.fillRect(x - TW / 2, foot - q * UNIT - h, TW, h + 0.6); } g.fillStyle = '#ffffff2b'; g.fillRect(x - TW / 2 + 6, y - 70, 5, 130); g.restore(); g.strokeStyle = held === i ? C.white : '#c3b8e0'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - TW / 2 - 3, y - 77); g.lineTo(x - TW / 2, y - 77); g.lineTo(x - TW / 2, y + 54); g.arcTo(x - TW / 2, y + 74, x, y + 74, 20); g.arcTo(x + TW / 2, y + 74, x + TW / 2, y + 54, 20); g.lineTo(x + TW / 2, y - 77); g.lineTo(x + TW / 2 + 3, y - 77); g.stroke(); });
      button(g, 'Undo', 92, H - 26, 140, 40, past.length > 0); button(g, 'Start over', W - 92, H - 26, 140, 40, past.length > 0);
    },
  };
};
