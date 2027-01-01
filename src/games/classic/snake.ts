// Snake. A golden apple shows up now and then, and is worth more the faster you get there.
import { C, STEP, W, back, between, box, dot, rnd, text, type Dir, type Game } from '../kit';
const N = 15, M = 18, S = 24, TOP = 40;
export const snake: Game = k => {
  let body = [[7, 10], [6, 10], [5, 10]], way: Dir = 'right', wait = 0, eaten = 0, late = 0.2, gold: { x: number; y: number; t: number } | null = null, next = 9; const turns: Dir[] = [];
  const free = () => { for (;;) { const x = rnd(N), y = rnd(M); if (!body.some(b => b[0] === x && b[1] === y) && !(gold && gold.x === x && gold.y === y)) return [x, y]; } };
  let food = free(); const mid = (x: number, y: number) => [x * S + S / 2, TOP + y * S + S / 2] as const;
  return {
    dir(d) { const last = turns.at(-1) ?? way; if (d !== last && d !== back(last) && turns.length < 3) { turns.push(d); k.s.move(); } },
    step(dt) {
      if (gold && (gold.t -= dt) < 0) gold = null; if (!gold && (next -= dt) < 0) { const [x, y] = free(); gold = { x, y, t: 6 }; next = between(8, 14); k.s.answer(0); }
      late -= dt; if (late > 0) return; late += Math.max(0.075, 0.17 - body.length * 0.0022); way = turns.shift() ?? way;
      const [dx, dy] = STEP[way], x = body[0][0] + dx, y = body[0][1] + dy, [px, py] = mid(x, y);
      if (x < 0 || y < 0 || x >= N || y >= M || body.slice(0, -1).some(b => b[0] === x && b[1] === y)) { const [hx, hy] = mid(body[0][0], body[0][1]); k.s.hurt(); k.shake(12); k.burst(hx, hy, C.green, 26); k.over(`${body.length} long`); return; }
      body.unshift([x, y]);
      if (x === food[0] && y === food[1]) { eaten++; k.add(10, px, py); k.s.eat(eaten % 8); k.burst(px, py, C.red); food = free(); wait = 1; if (body.length >= N * M - 3) k.over('The whole field'); }
      else if (gold && x === gold.x && y === gold.y) { k.add(20 + Math.ceil(gold.t) * 5, px, py); k.s.gold(); k.burst(px, py, C.yellow, 20); gold = null; wait = 1; }
      if (wait) wait = 0; else body.pop();
    },
    draw(g) {
      for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) if ((r + c) % 2) { g.fillStyle = '#ffffff07'; g.fillRect(c * S, TOP + r * S, S, S); } g.fillStyle = C.deep; g.fillRect(0, 0, W, TOP); text(g, `${body.length} long`, 14, 21, 16, C.dim, 'left');
      const [fx, fy] = mid(food[0], food[1]); dot(g, fx, fy + 1, 9, C.red); box(g, fx - 1, fy - 12, 3, 6, 1, C.green); if (gold) { const [x, y] = mid(gold.x, gold.y); dot(g, x, y, 9 + Math.sin(gold.t * 9) * 1.5, C.yellow); dot(g, x - 3, y - 3, 2.5, C.white); }
      body.forEach(([x, y], i) => { const [a, b] = mid(x, y), next = body[i + 1]; g.fillStyle = i % 2 ? '#4cc977' : C.green; if (next) { const [p, q] = mid(next[0], next[1]); g.fillRect(Math.min(a, p) - 9, Math.min(b, q) - 9, Math.abs(a - p) + 18, Math.abs(b - q) + 18); } dot(g, a, b, 10, g.fillStyle as string); });
      const [hx, hy] = mid(body[0][0], body[0][1]), [dx, dy] = STEP[way]; for (const s of [-1, 1]) { dot(g, hx + dx * 3 + dy * s * 4.5, hy + dy * 3 + dx * s * 4.5, 3, C.white); dot(g, hx + dx * 4.5 + dy * s * 4.5, hy + dy * 4.5 + dx * s * 4.5, 1.6, C.bg); }
    },
  };
};
