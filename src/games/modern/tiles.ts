// 2048. The tiles slide to their new place first, and only then join.
import { C, W, box, clamp, grid, pick, text, type Dir, type Game } from '../kit';
const S = 82, X = 16, Y = 104;
export interface Tile { v: number; r: number; c: number; fr: number; fc: number; pop: number; gone?: boolean }
const COLOURS = ['#3b2a66', '#5b4a92', '#7d5fd0', '#5b8cff', '#36b7e8', '#35c99a', '#7fce4e', '#ffc93d', '#ff9a4a', '#ff6f61', '#ff5fa8', '#f8f3ff'];
/** Slides everything one way. Returns the new tiles, the points, and whether anything moved. The ones marked gone are swallowed. */
export function slide(tiles: Tile[], d: Dir) {
  const flat = d === 'left' || d === 'right', far = d === 'right' || d === 'down', at = grid<Tile | null>(4, 4, () => null); for (const t of tiles) at[t.r][t.c] = t; const out: Tile[] = []; let points = 0, moved = false, top = 0;
  for (let i = 0; i < 4; i++) {
    let to = 0, last: Tile | null = null; for (let j = 0; j < 4; j++) {
      const q = far ? 3 - j : j, t = flat ? at[i][q] : at[q][i]; if (!t) continue; const place = (n: number) => { const z = far ? 3 - n : n; return flat ? [i, z] : [z, i]; };
      if (last && last.v === t.v && !last.pop) { const [r, c] = place(to - 1); out.push({ ...t, fr: t.r, fc: t.c, r, c, pop: 0, gone: true }); last.v *= 2; last.pop = 1; points += last.v; top = Math.max(top, last.v); moved = true; }
      else { const [r, c] = place(to++), n: Tile = { v: t.v, r, c, fr: t.r, fc: t.c, pop: 0 }; if (r !== t.r || c !== t.c) moved = true; out.push(n); last = n; }
    }
  }
  return { tiles: out, points, moved, top };
}
export const tiles: Game = k => {
  let all: Tile[] = [], run = 1, most = 2, waiting: Dir | null = null, won = false;
  const add = () => { const free = grid(4, 4, (r, c) => [r, c]).flat().filter(([r, c]) => !all.some(t => t.r === r && t.c === c)); if (!free.length) return; const [r, c] = pick(free); all.push({ v: Math.random() < 0.9 ? 2 : 4, r, c, fr: r, fc: c, pop: 2 }); }; add(); add();
  const settle = () => { all = all.filter(t => !t.gone).map(t => ({ ...t, fr: t.r, fc: t.c })); };
  const go = (d: Dir) => {
    if (run < 1) { waiting = d; return; } settle(); const n = slide(all, d); if (!n.moved) return; all = n.tiles; run = 0; k.s.slide(); add(); if (!n.points) return; k.add(n.points); k.s.merge(Math.log2(n.top)); const big = all.find(t => t.v === n.top)!; k.burst(X + big.c * S + S / 2, Y + big.r * S + S / 2, COLOURS[Math.min(11, Math.log2(n.top))], 10);
    if (n.top > most) { most = n.top; if (most >= 128) { k.s.level(); k.say(`${most}!`, W / 2, 90, C.yellow); } if (most === 2048 && !won) { won = true; k.s.best(); k.shake(14); } }
  };
  return {
    dir: go,
    step(dt) { if (run >= 1) return; run += dt * 9; if (run < 1) return; run = 1; settle(); if (all.length > 15 && !(['left', 'up'] as Dir[]).some(d => slide(all, d).moved)) { k.s.wrong(); k.over(`Biggest tile ${most}`); return; } if (waiting) { const d = waiting; waiting = null; go(d); } },
    draw(g) {
      text(g, `Biggest tile ${most}`, W / 2, 56, 20, C.dim); box(g, X - 6, Y - 6, S * 4 + 12, S * 4 + 12, 14, C.cell); for (let i = 0; i < 16; i++) box(g, X + (i % 4) * S + 4, Y + Math.floor(i / 4) * S + 4, S - 8, S - 8, 10, C.bg);
      const e = clamp(run, 0, 1); for (const t of [...all].sort((a, b) => +!!b.gone - +!!a.gone)) { const x = X + (t.fc + (t.c - t.fc) * e) * S + S / 2, y = Y + (t.fr + (t.r - t.fr) * e) * S + S / 2, n = Math.log2(t.v), v = t.pop === 1 && e < 1 ? t.v / 2 : t.v, z = t.pop === 2 ? clamp(e * 1.4 - 0.4, 0, 1) : t.pop === 1 ? 1 + Math.sin(e * Math.PI) * 0.1 : 1, w = (S - 8) * z; if (w <= 0) continue; box(g, x - w / 2, y - w / 2, w, w, 10, COLOURS[Math.min(11, v === t.v ? n : n - 1)]); if (z > 0.5) text(g, v, x, y + 2, v > 999 ? 25 : v > 99 ? 30 : 36, n > 10 ? C.bg : C.white); }
    },
  };
};
