// Four in a Row against the robot. It thinks one move further ahead each time you win.
import { C, W, box, dot, grid, text, type Game } from '../kit';
const N = 7, M = 6, S = 48, X = 12, Y = 130, ORDER = [3, 2, 4, 1, 5, 0, 6];
type Board = number[][];
const LINES: number[][][] = []; for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) for (const [a, b] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const l = [0, 1, 2, 3].map(i => [r + a * i, c + b * i]); if (l.every(([y, x]) => y >= 0 && y < M && x >= 0 && x < N)) LINES.push(l); }
export const winner = (b: Board) => LINES.find(l => b[l[0][0]][l[0][1]] && l.every(([y, x]) => b[y][x] === b[l[0][0]][l[0][1]]));
const low = (b: Board, c: number) => { for (let r = M; r--;) if (!b[r][c]) return r; return -1; };
/** How good this is for the robot, which is 2. */
const worth = (b: Board) => { let v = 0; for (const l of LINES) { let a = 0, z = 0; for (const [y, x] of l) if (b[y][x] === 1) a++; else if (b[y][x] === 2) z++; if (!a) v += [0, 1, 6, 30, 0][z]; else if (!z) v -= [0, 1, 6, 34, 0][a]; } return v; };
function look(b: Board, deep: number, who: number, a: number, z: number): number {
  if (winner(b)) return who === 1 ? 10000 + deep : -10000 - deep; if (!deep) return worth(b); let best = who === 2 ? -1e9 : 1e9, any = false;
  for (const c of ORDER) { const r = low(b, c); if (r < 0) continue; any = true; b[r][c] = who; const v = look(b, deep - 1, 3 - who, a, z); b[r][c] = 0; if (who === 2) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); z = Math.min(z, v); } if (a >= z) break; } return any ? best : 0;
}
export function choose(b: Board, deep: number) { let best = -1e9, at = -1; for (const c of ORDER) { const r = low(b, c); if (r < 0) continue; b[r][c] = 2; const v = look(b, deep - 1, 1, -1e9, 1e9) + Math.random(); b[r][c] = 0; if (v > best) { best = v; at = c; } } return at; }
export const four: Game = k => {
  let b: Board = grid(M, N, () => 0), wins = 0, turn = 1, think = 0, drop: { r: number; c: number; y: number; v: number; who: number } | null = null, line: number[][] | null = null, end = 0, over = -1, mine = true; const px = (c: number) => X + c * S + S / 2, py = (r: number) => Y + r * S + S / 2;
  const put = (c: number, who: number) => { const r = low(b, c); if (r < 0) { k.s.no(); return; } drop = { r, c, y: Y - 26, v: 0, who }; k.s.whoosh(); };
  return {
    spots: () => Array.from({ length: N }, (_, c): [number, number] => [px(c), 96]), move(x) { over = Math.floor((x - X) / S); },
    press(x) { const c = Math.floor((x - X) / S); if (c >= 0 && c < N && turn === 1 && !drop && !end) put(c, 1); },
    step(dt) {
      if (end) { if ((end -= dt) > 0) return; end = 0; const won = line && b[line[0][0]][line[0][1]] === 1; if (line && !won) { k.over(`${wins} wins in a row`); return; } if (won) wins++; b = grid(M, N, () => 0); line = null; mine = !mine; turn = mine ? 1 : 2; think = 0.7; return; }
      if (drop) { drop.v += 1900 * dt; drop.y += drop.v * dt; if (drop.y < py(drop.r)) return; b[drop.r][drop.c] = drop.who; k.s.land(); turn = 3 - drop.who; drop = null; think = 0.45; line = winner(b) ?? null; if (line) { const you = b[line[0][0]][line[0][1]] === 1; end = 1.5; if (you) { k.add(100 + wins * 50, W / 2, 60); k.s.gold(); for (const [r, c] of line) k.burst(px(c), py(r), C.yellow, 12); } else k.s.wrong(); } else if (b[0].every(Boolean)) { end = 1.2; k.add(25, W / 2, 60); k.say('A draw', W / 2, 90); k.s.no(); } return; }
      if (turn === 2 && (think -= dt) < 0) put(choose(b, Math.min(6, 2 + wins)), 2);
    },
    draw(g) {
      text(g, end ? (line ? (b[line[0][0]][line[0][1]] === 1 ? 'You win!' : 'The robot wins') : 'A draw') : turn === 1 ? 'Your turn' : 'The robot thinks', W / 2, 40, 24, turn === 1 || end ? C.yellow : C.red); text(g, `Wins in a row: ${wins}`, W / 2, 66, 15, C.dim);
      if (drop) dot(g, px(drop.c), drop.y, 19, drop.who === 1 ? C.yellow : C.red); else if (turn === 1 && !end && over >= 0 && over < N) dot(g, px(over), 104, 15, '#ffd84a77');
      g.fillStyle = C.blue; g.beginPath(); g.roundRect(X - 4, Y - 4, N * S + 8, M * S + 8, 14); for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) { g.moveTo(px(c) + 19, py(r)); g.arc(px(c), py(r), 19, 0, 7); } g.fill('evenodd');
      for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) if (b[r][c]) { dot(g, px(c), py(r), 19, b[r][c] === 1 ? C.yellow : C.red); dot(g, px(c), py(r), 12, '#00000022'); } if (line) for (const [r, c] of line) { g.strokeStyle = C.white; g.lineWidth = 4; g.beginPath(); g.arc(px(c), py(r), 17, 0, 7); g.stroke(); } box(g, X + 10, Y + M * S + 6, N * S - 20, 8, 4, '#3d64c4');
    },
  };
};
