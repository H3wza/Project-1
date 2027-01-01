// Scrap Quilt. Patches of cloth fall onto the sewing table. A whole row is sewn into the quilt that grows at the side.
// The patches have two, three or five squares, and the look is cloth and wood, so the game has its own face.
import { box, grid, line, shuffle, text, type Ctx, type Game } from '../kit';
const N = 8, M = 14, S = 32, X = 10, Y = 16;
/** Two in a row, three in a row, a small corner, two flags, a cup and a big corner. */
export const PATCHES = ['XX..', '...XXX...', 'X.XX', 'XX.XX.X..', '.XX.XX..X', 'X.XXXX...', 'X..X..XXX'];
const CLOTH: [string, string][] = [['#c8553d', '#eeb9a4'], ['#3f7f7a', '#a9d3c8'], ['#d99a2b', '#ecc06a'], ['#5f6f9f', '#c3cce8'], ['#9a5470', '#e8bccd'], ['#6f8a45', '#d2dfae'], ['#8a5f3c', '#e2c39c']];
const INK = '#4a2f1d', THREAD = '#fff6e2', TABLE = '#e9d7b5', WOOD = '#8f5f38';
/** One square of cloth with its own print: dots, stripes, checks, crosses or plain with a fleck. */
function cloth(g: Ctx, x: number, y: number, s: number, c: number) {
  const [base, print] = CLOTH[c], u = s / 32; g.fillStyle = base; g.fillRect(x, y, s, s); g.fillStyle = print;
  if (c === 0 || c === 4) for (const [a, b] of [[8, 8], [24, 8], [16, 16], [8, 24], [24, 24]]) { const r = (c ? 1.8 : 2.6) * u; g.fillRect(x + a * u - r, y + b * u - r, r * 2, r * 2); }
  else if (c === 1) for (const a of [5, 15, 25]) g.fillRect(x + a * u, y, 3 * u, s);
  else if (c === 2) { g.fillRect(x, y, s / 2, s / 2); g.fillRect(x + s / 2, y + s / 2, s / 2, s / 2); }
  else if (c === 3) for (const a of [7, 21]) g.fillRect(x, y + a * u, s, 3 * u);
  else if (c === 5) for (const [a, b] of [[10, 10], [23, 22]]) { g.fillRect(x + (a - 4) * u, y + (b - 1) * u, 8 * u, 2 * u); g.fillRect(x + (a - 1) * u, y + (b - 4) * u, 2 * u, 8 * u); }
  else for (const a of [4, 20]) { g.fillRect(x + a * u, y + a * u, 8 * u, 2 * u); g.fillRect(x + a * u, y + (a + 4) * u, 5 * u, 2 * u); }
}
interface Piece { a: boolean[][]; c: number; x: number; y: number }
export const blocks: Game = k => {
  const table = grid(M, N, () => -1); let bag: number[] = [], held = 0, soft = 0, rows = 0, late = 0, fall = 0, rest = 0, sewn: number[] = [], needle = 0, dropped = false; const quilt: number[][] = [];
  const deal = (): Piece => { if (!bag.length) bag = shuffle([0, 1, 1, 2, 2, 3, 4, 5, 6]); const c = bag.pop()!, n = Math.sqrt(PATCHES[c].length), a = grid(n, n, (r, q) => PATCHES[c][r * n + q] === 'X'); return { a, c, x: Math.floor((N - n) / 2), y: c === 1 ? -1 : 0 }; };
  let now = deal(), next = deal(); const level = () => Math.floor(rows / 6) + 1;
  const fits = (a: boolean[][], x: number, y: number) => a.every((row, r) => row.every((on, c) => !on || (x + c >= 0 && x + c < N && y + r < M && (y + r < 0 || table[y + r][x + c] < 0))));
  const shift = (d: number) => { if (sewn.length || !fits(now.a, now.x + d, now.y)) return; now.x += d; rest = 0; k.s.step(); };
  const turn = () => { if (sewn.length) return; const n = now.a.length, a = grid(n, n, (r, c) => now.a[n - 1 - c][r]); for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]]) if (fits(a, now.x + dx, now.y + dy)) { now = { ...now, a, x: now.x + dx, y: now.y + dy }; rest = 0; k.s.flip(); return; } k.s.no(); };
  function lay() {
    now.a.forEach((row, r) => row.forEach((on, c) => { if (on && now.y + r >= 0) table[now.y + r][now.x + c] = now.c; })); const high = now.a.some((row, r) => now.y + r < 0 && row.some(Boolean));
    sewn = table.flatMap((row, r) => (row.every(v => v >= 0) ? [r] : []));
    if (sewn.length) { needle = 0; k.s.sew(sewn.length); k.add([0, 100, 250, 450, 700, 1000][sewn.length] * level(), X + N * S / 2, Y + sewn[0] * S); } else k.s.slide();
    now = next; next = deal(); fall = rest = 0; soft = 0.2; if (high || (!sewn.length && !fits(now.a, now.x, now.y))) { k.s.hurt(); k.over(`${rows} rows`); }
  }
  const drop = () => { if (sewn.length) return; let n = 0; while (fits(now.a, now.x, now.y + 1)) { now.y++; n++; } k.add(n * 2); k.shake(2); lay(); };
  /** The seam that holds a patch together: a dashed thread just inside its edge. */
  const seam = (g: Ctx, a: boolean[][], x: number, y: number, s: number, colour: string) => { g.setLineDash([s / 7, s / 9]); const on = (r: number, c: number) => !!a[r]?.[c], e = s / 9; a.forEach((row, r) => row.forEach((v, c) => { if (!v) return; const l = x + c * s, t = y + r * s, L = on(r, c - 1) ? l : l + e, R = on(r, c + 1) ? l + s : l + s - e; const T = on(r - 1, c) ? t : t + e, B = on(r + 1, c) ? t + s : t + s - e; if (!on(r - 1, c)) line(g, [[L, t + e], [R, t + e]], colour, s / 18); if (!on(r + 1, c)) line(g, [[L, t + s - e], [R, t + s - e]], colour, s / 18); if (!on(r, c - 1)) line(g, [[l + e, T], [l + e, B]], colour, s / 18); if (!on(r, c + 1)) line(g, [[l + s - e, T], [l + s - e, B]], colour, s / 18); })); g.setLineDash([]); };
  return {
    press() { dropped = false; }, tap: turn, go: drop,
    dir(d, touch) { if (d === 'left') shift(-1); else if (d === 'right') shift(1); else if (d === 'up') { if (!touch) turn(); } else if (touch && !dropped) { dropped = true; drop(); } held = 0.18; },
    step(dt) {
      if (sewn.length) { needle += dt / 0.42; if (needle >= 1) { const was = level(); for (const r of sewn) { quilt.push(table[r].slice()); table.splice(r, 1); table.unshift(Array(N).fill(-1)); } rows += sewn.length; sewn = []; if (level() > was) { k.s.level(); k.say(`Level ${level()}`, X + N * S / 2, 200, INK); } if (!fits(now.a, now.x, now.y)) k.over(`${rows} rows`); } return; }
      const side = +k.keys.has('right') - +k.keys.has('left'); held -= dt; if (side && held < 0) { held = 0.06; shift(side); } soft -= dt; late = k.keys.has('down') && soft < 0 ? 0.045 : Math.max(0.09, 0.8 * 0.85 ** (level() - 1));
      fall += dt; if (fits(now.a, now.x, now.y + 1)) { rest = 0; while (fall > late && fits(now.a, now.x, now.y + 1)) { fall -= late; now.y++; } } else { fall = 0; rest += dt; if (rest > 0.45) lay(); }
    },
    draw(g) {
      g.fillStyle = WOOD; g.fillRect(-20, -20, 400, 520); g.fillStyle = '#7f5230'; for (const y of [96, 212, 330, 440]) g.fillRect(-20, y, 400, 3);
      box(g, X - 6, Y - 6, N * S + 12, M * S + 12, 10, '#5b3a21'); g.fillStyle = TABLE; g.fillRect(X, Y, N * S, M * S);
      for (let r = 0; r <= M; r++) for (let c = 0; c <= N; c++) { g.fillStyle = '#c9b084'; g.fillRect(X + c * S - 1, Y + r * S - 1, 2, 2); } // the dots of pattern paper
      table.forEach((row, r) => row.forEach((v, c) => { if (v < 0) return; const x = X + c * S, y = Y + r * S; cloth(g, x, y, S, v); g.fillStyle = '#4a2f1d55'; if (row[c + 1] !== v) g.fillRect(x + S - 1, y, 1, S); if (table[r + 1]?.[c] !== v) g.fillRect(x, y + S - 1, S, 1); }));
      for (const r of sewn) { const to = X + N * S * Math.min(1, needle), y = Y + r * S + S / 2; g.setLineDash([9, 6]); line(g, [[X, y], [to, y]], THREAD, 4); g.setLineDash([]); line(g, [[to - 4, y], [to + 16, y - 9]], '#dfe6ea', 3); }
      if (!sewn.length) { let low = now.y; while (fits(now.a, now.x, low + 1)) low++; if (low > now.y) seam(g, now.a, X + now.x * S, Y + low * S, S, '#8a6a45'); g.save(); g.beginPath(); g.rect(X, Y, N * S, M * S); g.clip(); now.a.forEach((row, r) => row.forEach((on, c) => { if (on) { g.fillStyle = '#4a2f1d33'; g.fillRect(X + (now.x + c) * S + 3, Y + (now.y + r) * S + 4, S, S); } })); now.a.forEach((row, r) => row.forEach((on, c) => { if (on) cloth(g, X + (now.x + c) * S, Y + (now.y + r) * S, S, now.c); })); seam(g, now.a, X + now.x * S, Y + now.y * S, S, THREAD); g.restore(); }
      // the side of the table: the next patch, and the quilt so far
      const mid = 316; box(g, 280, 10, 72, 96, 8, TABLE); text(g, 'Next', mid, 26, 15, INK); const n = next.a.length, z = 19, filled = next.a.map(r => r.some(Boolean)), t0 = filled.indexOf(true), tall = filled.filter(Boolean).length, nx = mid - n * z / 2, ny = 70 - tall * z / 2 - t0 * z; next.a.forEach((row, r) => row.forEach((on, c) => { if (on) cloth(g, nx + c * z, ny + r * z, z, next.c); })); seam(g, next.a, nx, ny, z, THREAD);
      text(g, 'Level', mid, 128, 15, '#f3dfbd'); text(g, level(), mid, 152, 26, '#fff6e2'); text(g, 'Rows', mid, 182, 15, '#f3dfbd'); text(g, rows, mid, 206, 26, '#fff6e2');
      const q = 8, show = quilt.slice(-28); box(g, 280, 226, 72, 244, 8, TABLE); if (show.length) show.forEach((row, r) => row.forEach((v, c) => { cloth(g, 284 + c * q, 462 - (r + 1) * q, q, v); })); else { text(g, 'Your', mid, 338, 15, '#7a5a3a'); text(g, 'quilt', mid, 356, 15, '#7a5a3a'); }
    },
  };
};
