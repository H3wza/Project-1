// Mine Finder. The first square is always safe. Every field you clear makes the next one harder.
import { C, H, W, art, box, dot, grid, rnd, text, type Game } from '../kit';
const N = 8, M = 10, S = 43, X = 8, TOP = 44, COLOURS = ['', C.cyan, C.green, C.orange, C.pink, C.purple, C.yellow, C.red, C.white];
export const mines: Game = k => {
  let field = 0, first = true, mine = grid(M, N, () => false), seen = grid(M, N, () => false), flag = grid(M, N, () => false), hold = -1, cell = [0, 0], used = false, end = 0, time = 0; const total = () => Math.min(22, 10 + field * 2);
  const round = (r: number, c: number) => { const l: number[][] = []; for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) if ((y !== r || x !== c) && y >= 0 && x >= 0 && y < M && x < N) l.push([y, x]); return l; }, count = (r: number, c: number) => round(r, c).filter(([y, x]) => mine[y][x]).length;
  const find = (x: number, y: number) => { const c = Math.floor((x - X) / S), r = Math.floor((y - TOP) / S); return r >= 0 && c >= 0 && r < M && c < N ? [r, c] : null; };
  const mark = (r: number, c: number) => { if (seen[r][c]) return; flag[r][c] = !flag[r][c]; k.s.flip(); };
  function open(r: number, c: number) {
    if (flag[r][c]) return; if (first) { first = false; const near = new Set([r * N + c, ...round(r, c).map(([y, x]) => y * N + x)]); for (let n = total(); n;) { const y = rnd(M), x = rnd(N); if (!mine[y][x] && !near.has(y * N + x)) { mine[y][x] = true; n--; } } }
    if (seen[r][c]) { const l = round(r, c); if (count(r, c) && l.filter(([y, x]) => flag[y][x]).length === count(r, c)) for (const [y, x] of l) if (!seen[y][x] && !flag[y][x] && !end) open(y, x); return; }
    if (mine[r][c]) { end = 1.1; k.s.boom(); k.shake(16); k.burst(X + c * S + S / 2, TOP + r * S + S / 2, C.orange, 34); return; }
    let n = 0; const todo = [[r, c]]; while (todo.length) { const [y, x] = todo.pop()!; if (seen[y][x] || flag[y][x]) continue; seen[y][x] = true; n++; if (!count(y, x)) todo.push(...round(y, x)); } k.add(n * 5); if (n > 3) k.s.slide(); else k.s.pop(n);
    if (seen.flat().filter(v => !v).length === total()) { const quick = Math.max(0, 120 - Math.floor(time)); k.add(100 + quick, W / 2, 200); k.s.level(); field++; first = true; time = 0; mine = grid(M, N, () => false); seen = grid(M, N, () => false); flag = grid(M, N, () => false); k.say(`Field ${field + 1}`, W / 2, 240, C.cyan); }
  }
  return {
    spots: () => grid(M, N, (r, c): [number, number] => [X + c * S + S / 2, TOP + r * S + S / 2]).flat(),
    press(x, y) { if (end) return; const at = find(x, y); used = false; if (at) { cell = at; hold = 0; } }, lift(x, y) { const at = find(x, y); if (!end && at && !used && hold >= 0 && at[0] === cell[0] && at[1] === cell[1]) open(at[0], at[1]); hold = -1; },
    type(key) { if (key.toLowerCase() !== 'f' && key !== 'ContextMenu') return false; const at = find(k.at.x, k.at.y); if (at && !end) mark(at[0], at[1]); hold = -1; return true; },
    step(dt) { if (!first) time += dt; if (hold >= 0 && !used && (hold += dt) > 0.36) { used = true; mark(cell[0], cell[1]); } if (end && (end -= dt) <= 0) k.over(`Field ${field + 1}`); },
    draw(g) {
      art(g, 'mines', 24, 22, 22); text(g, total() - flag.flat().filter(Boolean).length, 42, 23, 18, C.white, 'left'); text(g, `Field ${field + 1}`, W - 14, 23, 16, C.dim, 'right');
      for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) { const x = X + c * S, y = TOP + r * S, mid = [x + S / 2, y + S / 2] as const, n = count(r, c); if (seen[r][c]) { box(g, x + 1, y + 1, S - 2, S - 2, 6, '#1a1131'); if (n) text(g, n, mid[0], mid[1] + 1, 22, COLOURS[n]); } else { box(g, x + 1, y + 1, S - 2, S - 2, 6, C.line); box(g, x + 1, y + 1, S - 2, S - 6, 6, '#4a3680'); if (flag[r][c]) { g.fillStyle = C.white; g.fillRect(mid[0] - 5, y + 10, 3, 23); g.fillStyle = C.red; g.beginPath(); g.moveTo(mid[0] - 2, y + 9); g.lineTo(mid[0] + 12, y + 16); g.lineTo(mid[0] - 2, y + 23); g.fill(); } } if (end && mine[r][c]) { dot(g, ...mid, 12, C.red); dot(g, mid[0] - 4, mid[1] - 4, 3, C.white); } }
      if (first) text(g, 'Start anywhere', W / 2, H - 230, 18, C.white);
    },
  };
};
