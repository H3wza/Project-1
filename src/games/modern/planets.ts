// Planet Drop. Round things that roll and push each other, worked out 120 times a second.
import { C, H, W, box, clamp, dot, rnd, text, type Ctx, type Game } from '../kit';
const SIZES = [12, 17, 23, 30, 38, 47, 57, 68, 80], COLOURS = ['#c3b8e0', C.red, C.orange, C.yellow, C.green, C.cyan, C.blue, C.purple, C.pink], L = 14, R = W - 14, FLOOR = H - 12, LINE = 104, FIX = 1 / 120;
export interface Ball { x: number; y: number; px: number; py: number; n: number; r: number; age: number; high: number; dead?: boolean }
/** Moves everything one small step. Returns the pairs that touched and are the same. */
export function settle(balls: Ball[], joined: (a: Ball, b: Ball) => void) {
  for (const b of balls) { const vx = clamp((b.x - b.px) * 0.996, -9, 9), vy = clamp((b.y - b.py) * 0.996, -9, 9); b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + 1150 * FIX * FIX; b.age += FIX; }
  for (let i = 0; i < 5; i++) {
    for (let p = 0; p < balls.length; p++) for (let q = p + 1; q < balls.length; q++) { const a = balls[p], b = balls[q]; if (a.dead || b.dead) continue; const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= min * min) continue; if (a.n === b.n) { joined(a, b); continue; } const d = Math.sqrt(d2) || 0.01, over = (min - d) * 0.5, ma = a.r * a.r, mb = b.r * b.r, ka = 2 * mb / (ma + mb), kb = 2 * ma / (ma + mb); a.x -= dx / d * over * ka; a.y -= dy / d * over * ka; b.x += dx / d * over * kb; b.y += dy / d * over * kb; }
    for (const b of balls) { if (b.x < L + b.r) b.x = L + b.r; if (b.x > R - b.r) b.x = R - b.r; if (b.y > FLOOR - b.r) { b.y = FLOOR - b.r; b.px += (b.x - b.px) * 0.12; } }
  }
}
function planet(g: Ctx, x: number, y: number, r: number, n: number) { dot(g, x, y, r, COLOURS[n]); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); g.fillStyle = '#00000020'; if (n % 3 === 0) { dot(g, x - r * 0.4, y - r * 0.1, r * 0.24, '#00000022'); dot(g, x + r * 0.35, y + r * 0.4, r * 0.18, '#00000022'); dot(g, x + r * 0.3, y - r * 0.5, r * 0.14, '#00000022'); } else if (n % 3 === 1) for (const q of [-0.45, 0.1, 0.55]) g.fillRect(x - r, y + r * q, r * 2, r * 0.17); else { g.beginPath(); g.arc(x + r * 0.5, y + r * 0.5, r, 0, 7); g.fill(); } dot(g, x - r * 0.38, y - r * 0.42, r * 0.2, '#ffffff66'); g.restore(); if (n === 4 || n === 7) { g.strokeStyle = '#ffffff99'; g.lineWidth = Math.max(2, r * 0.07); g.beginPath(); g.ellipse(x, y, r * 0.98, r * 0.3, -0.3, 0.25, 2.9); g.stroke(); } }
export const planets: Game = k => {
  let balls: Ball[] = [], hand = rnd(3), next = rnd(4), x = W / 2, wait = 0, left = 0, most = 0; const drop = () => { if (wait > 0) return; const r = SIZES[hand], at = clamp(x, L + r, R - r); balls.push({ x: at + (Math.random() - 0.5) * 0.4, y: 66, px: at, py: 65, n: hand, r, age: 0, high: 0 }); hand = next; next = rnd(4); wait = 0.55; k.s.whoosh(); };
  return {
    move(px) { x = px; }, press(px) { x = px; }, lift: drop, go: drop,
    step(dt) {
      const d = +k.keys.has('right') - +k.keys.has('left'); if (d) x = clamp(x + d * 260 * dt, L, R); wait -= dt; left += dt;
      while (left > FIX) { left -= FIX; const born: Ball[] = []; settle(balls, (a, b) => { a.dead = b.dead = true; const n = a.n + 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; k.add(n * (n + 1) / 2 + 1, n > 3 ? mx : undefined, my); k.s.merge(n); k.burst(mx, my, COLOURS[a.n], 6 + n * 3); if (n >= SIZES.length) { k.add(300, mx, my); k.s.best(); k.shake(16); return; } if (n > 4) k.shake(n); if (n > most) { most = n; if (n > 5) k.s.level(); } born.push({ x: mx, y: my, px: mx, py: my, n, r: SIZES[n], age: 0.4, high: 0 }); }); if (born.length) balls = [...balls.filter(b => !b.dead), ...born]; }
      for (const b of balls) { b.high = b.age > 1.2 && b.y - b.r < LINE ? b.high + dt : 0; if (b.high > 1.3) { k.s.boom(); k.shake(14); k.over(most > 0 ? `Planet ${most + 1} of ${SIZES.length}` : ''); return; } }
    },
    draw(g) {
      box(g, L - 6, LINE - 30, R - L + 12, H - LINE + 40, 12, C.line); g.fillStyle = C.deep; g.fillRect(L, LINE - 30, R - L, FLOOR - LINE + 30); const near = balls.some(b => b.high > 0); g.strokeStyle = near ? C.red : '#ffffff30'; g.lineWidth = 2; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(L, LINE); g.lineTo(R, LINE); g.stroke(); g.setLineDash([]);
      const at = clamp(x, L + SIZES[hand], R - SIZES[hand]); if (wait <= 0.2) { g.fillStyle = '#ffffff14'; g.fillRect(at - 1, 70, 2, FLOOR - 70); planet(g, at, 48, SIZES[hand], hand); } for (const b of balls) planet(g, b.x, b.y, b.r, b.n); text(g, 'Next', W - 46, 22, 14, C.dim); planet(g, W - 46, 48, SIZES[next] * 0.7, next);
    },
  };
};
