// Falling Blocks. Seven shapes, always dealt in full rounds, so no shape stays away for long.
import { C, box, grid, shuffle, text, type Game } from '../kit';
const N = 10, M = 19, S = 24, X = 8, Y = 14;
const SHAPES = ['....XXXX........', 'X..XXX...', '..XXXX...', 'XXXX', '.XXXX....', '.X.XXX...', 'XX..XX...'], COLOURS = [C.cyan, C.blue, C.orange, C.yellow, C.green, C.purple, C.red];
interface Piece { a: boolean[][]; c: number; x: number; y: number }
export const blocks: Game = k => {
  const well = grid(M, N, () => -1); let bag: number[] = [], held = 0, soft = 0, lines = 0, late = 0, fall = 0, rest = 0, flash: number[] = [], glow = 0, dropped = false;
  const deal = (): Piece => { if (!bag.length) bag = shuffle([0, 1, 2, 3, 4, 5, 6]); const c = bag.pop()!, n = Math.sqrt(SHAPES[c].length), a = grid(n, n, (r, q) => SHAPES[c][r * n + q] === 'X'); return { a, c, x: Math.floor((N - n) / 2), y: c === 0 ? -1 : 0 }; };
  let now = deal(), next = deal(); const level = () => Math.floor(lines / 8) + 1;
  const fits = (a: boolean[][], x: number, y: number) => a.every((row, r) => row.every((on, c) => !on || (x + c >= 0 && x + c < N && y + r < M && (y + r < 0 || well[y + r][x + c] < 0))));
  const shift = (d: number) => { if (flash.length || !fits(now.a, now.x + d, now.y)) return; now.x += d; rest = 0; k.s.move(); };
  const turn = () => { if (flash.length) return; const n = now.a.length, a = grid(n, n, (r, c) => now.a[n - 1 - c][r]); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [-1, -1], [1, -1]]) if (fits(a, now.x + dx, now.y + dy)) { now = { ...now, a, x: now.x + dx, y: now.y + dy }; rest = 0; k.s.turn(); return; } k.s.no(); };
  function lock() {
    now.a.forEach((row, r) => row.forEach((on, c) => { if (on && now.y + r >= 0) well[now.y + r][now.x + c] = now.c; })); const high = now.a.some((row, r) => now.y + r < 0 && row.some(Boolean));
    flash = well.flatMap((row, r) => (row.every(v => v >= 0) ? [r] : [])); if (flash.length) { glow = 0.24; k.s.lines(flash.length); k.add([0, 100, 300, 500, 800][flash.length] * level(), X + N * S / 2, Y + flash[0] * S); k.shake(flash.length * 3); for (const r of flash) for (let c = 0; c < N; c += 2) k.burst(X + c * S, Y + r * S, COLOURS[well[r][c]], 3); } else k.s.land();
    now = next; next = deal(); fall = rest = 0; soft = 0.2; if (high || (!flash.length && !fits(now.a, now.x, now.y))) { k.s.hurt(); k.over(`${lines} rows`); }
  }
  const slam = () => { if (flash.length) return; let n = 0; while (fits(now.a, now.x, now.y + 1)) { now.y++; n++; } k.add(n * 2); k.s.slam(); k.shake(4); lock(); };
  return {
    press() { dropped = false; }, tap: turn, go: slam,
    dir(d, touch) { if (d === 'left') shift(-1); else if (d === 'right') shift(1); else if (d === 'up') { if (!touch) turn(); } else if (touch && !dropped) { dropped = true; slam(); } held = 0.18; },
    step(dt) {
      if (flash.length) { glow -= dt; if (glow <= 0) { const was = level(); lines += flash.length; for (const r of flash) { well.splice(r, 1); well.unshift(Array(N).fill(-1)); } flash = []; if (level() > was) { k.s.level(); k.say(`Level ${level()}`, X + N * S / 2, 200, C.cyan); } if (!fits(now.a, now.x, now.y)) k.over(`${lines} rows`); } return; }
      const side = +k.keys.has('right') - +k.keys.has('left'); held -= dt; if (side && held < 0) { held = 0.05; shift(side); } soft -= dt; late = k.keys.has('down') && soft < 0 ? 0.04 : Math.max(0.06, 0.75 * 0.83 ** (level() - 1));
      fall += dt; if (fits(now.a, now.x, now.y + 1)) { rest = 0; while (fall > late && fits(now.a, now.x, now.y + 1)) { fall -= late; now.y++; } } else { fall = 0; rest += dt; if (rest > 0.42) lock(); }
    },
    draw(g) {
      const cell = (x: number, y: number, c: string, a = 1) => { g.globalAlpha = a; box(g, x + 1, y + 1, S - 2, S - 2, 4, c); g.fillStyle = '#ffffff45'; g.fillRect(x + 4, y + 3, S - 8, 3); g.globalAlpha = 1; };
      box(g, X - 3, Y - 3, N * S + 6, M * S + 6, 6, C.line); g.fillStyle = C.deep; g.fillRect(X, Y, N * S, M * S); g.fillStyle = '#ffffff08'; for (let c = 1; c < N; c += 2) g.fillRect(X + c * S, Y, S, M * S);
      well.forEach((row, r) => row.forEach((v, c) => { if (v >= 0) cell(X + c * S, Y + r * S, flash.includes(r) ? C.white : COLOURS[v]); }));
      if (!flash.length) { let low = now.y; while (fits(now.a, now.x, low + 1)) low++; for (const [y, a] of [[low, 0.22], [now.y, 1]]) now.a.forEach((row, r) => row.forEach((on, c) => { if (on && y + r >= 0) cell(X + (now.x + c) * S, Y + (y + r) * S, COLOURS[now.c], a); })); }
      text(g, 'Next', 304, 26, 16, C.dim); box(g, 262, 42, 86, 80, 8, C.cell); const n = next.a.length, z = 18; next.a.forEach((row, r) => row.forEach((on, c) => { if (on) box(g, 305 + (c - n / 2) * z + 1, 82 + (r - (next.c === 0 || next.c === 3 ? n / 2 : 1)) * z + 1, z - 2, z - 2, 3, COLOURS[next.c]); }));
      text(g, 'Level', 304, 156, 16, C.dim); text(g, level(), 304, 182, 28, C.cyan); text(g, 'Rows', 304, 222, 16, C.dim); text(g, lines, 304, 248, 28);
    },
  };
};
