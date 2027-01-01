// Wake the Robot. The wires are one big tree, cut into squares and turned at random, so it can always be put right.
import { C, DIRS, STEP, W, art, box, dot, grid, inside, line, pick, rnd, shuffle, text, timer, type Game } from '../kit';
const N = 5, M = 6, S = 66, X = 15, Y = 58;
interface Cell { ways: number[]; turn: number; shown: number; on: boolean; robot: boolean }
/** Ways are 0 up, 1 right, 2 down, 3 left, before turning. */
export const open = (c: Cell, d: number) => c.ways.includes((d - c.turn + 4) % 4);
export function board(robots: number): { cells: Cell[][]; from: number[] } {
  const cells = grid(M, N, (): Cell => ({ ways: [], turn: 0, shown: 0, on: false, robot: false })), from = [1 + rnd(N - 2), 1 + rnd(M - 2)], edge = [from]; while (edge.length) { const i = Math.random() < 0.6 ? edge.length - 1 : rnd(edge.length), [x, y] = edge[i], free = DIRS.map((d, n) => [x + STEP[d][0], y + STEP[d][1], n]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < M && !cells[b][a].ways.length && !(a === from[0] && b === from[1])); if (!free.length || cells[y][x].ways.length > 2) { edge.splice(i, 1); continue; } const [a, b, n] = pick(free); cells[y][x].ways.push(n); cells[b][a].ways.push((n + 2) % 4); edge.push([a, b]); }
  const ends = shuffle(cells.flatMap((r, y) => r.flatMap((c, x) => (c.ways.length === 1 && (x !== from[0] || y !== from[1]) ? [[x, y]] : [])))); for (const [x, y] of ends.slice(0, robots)) cells[y][x].robot = true; for (const c of cells.flat()) c.turn = c.shown = c.ways.length ? rnd(4) : 0; return { cells, from };
}
/** Sends the power round. Returns how many robots are awake. */
export function power(cells: Cell[][], from: number[]) { for (const c of cells.flat()) c.on = false; const todo = [from]; cells[from[1]][from[0]].on = true; while (todo.length) { const [x, y] = todo.pop()!; DIRS.forEach((d, i) => { const a = x + STEP[d][0], b = y + STEP[d][1], q = cells[b]?.[a]; if (q && !q.on && open(cells[y][x], i) && open(q, (i + 2) % 4)) { q.on = true; todo.push([a, b]); } }); } return cells.flat().filter(c => c.robot && c.on).length; }
export const wires: Game = k => {
  let level = 1, robots = 1, now = board(1), awake = 0, all = 60, time = 60, wait = 0, lit = 0; const mid = (x: number, y: number): [number, number] => [X + x * S + S / 2, Y + y * S + S / 2];
  const start = () => { robots = Math.min(4, 1 + Math.floor((level + 1) / 2)); do { now = board(robots); awake = power(now.cells, now.from); robots = now.cells.flat().filter(c => c.robot).length; } while (awake === robots); lit = now.cells.flat().filter(c => c.on).length; all = time = Math.max(24, 64 - level * 4); wait = 0; }; start();
  return {
    spots: () => grid(M, N, (r, c) => mid(c, r)).flat(),
    press(px, py) { if (wait) return; for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const c = now.cells[y][x]; if (!inside(px, py, ...mid(x, y), S, S) || !c.ways.length) continue; c.turn = (c.turn + 1) % 4; k.s.flip(); const was = awake; awake = power(now.cells, now.from); const n = now.cells.flat().filter(q => q.on).length; if (n > lit) k.s.zap(); lit = n; if (awake > was) { k.s.robot(); for (const [b, r] of now.cells.entries()) for (const [a, q] of r.entries()) if (q.robot && q.on) k.burst(...mid(a, b), C.cyan, 10); } if (awake === robots) { wait = 1.5; k.add(50 + level * 10 + Math.ceil(time) * 2, W / 2, 200); k.s.level(); } return; } },
    step(dt) { for (const c of now.cells.flat()) { const d = (c.turn - c.shown + 4) % 4; c.shown = d < 0.02 ? c.turn : (c.shown + d * Math.min(1, dt * 16)) % 4; } if (wait) { if ((wait -= dt) <= 0) { level++; start(); } return; } time -= dt; if (time < 8 && Math.floor(time) !== Math.floor(time + dt)) k.s.tick(); if (time < 0) { k.s.wrong(); k.over(`Night ${level}`); } },
    draw(g) {
      timer(g, time / all, 8); text(g, wait ? 'Good morning!' : `Awake: ${awake} of ${robots}`, W / 2, 36, 18, wait ? C.yellow : C.white); now.cells.forEach((r, y) => r.forEach((c, x) => { const [a, b] = mid(x, y); box(g, a - S / 2 + 1.5, b - S / 2 + 1.5, S - 3, S - 3, 8, c.on ? '#2b2150' : '#1b1233'); g.save(); g.translate(a, b); g.rotate(c.shown * Math.PI / 2); for (const w of c.ways) { const [dx, dy] = STEP[DIRS[w]]; line(g, [[0, 0], [dx * (S / 2 - 2), dy * (S / 2 - 2)]], c.on ? '#8a6a1c' : '#372a5c', 12); line(g, [[0, 0], [dx * (S / 2 - 2), dy * (S / 2 - 2)]], c.on ? C.yellow : '#6a589c', 6); } g.restore(); if (x === now.from[0] && y === now.from[1]) { dot(g, a, b, 20, C.bg); art(g, 'battery', a, b, 32); } else if (c.robot) { dot(g, a, b, 21, c.on ? C.white : '#0f0a20'); g.globalAlpha = c.on ? 1 : 0.45; art(g, 'robot', a, b - (wait ? Math.abs(Math.sin(wait * 9)) * 6 : 0), 30); g.globalAlpha = 1; } else if (c.ways.length > 2) dot(g, a, b, 6, c.on ? C.yellow : '#6a589c'); }));
    },
  };
};
