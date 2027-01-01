// Perfect Cut. A piece of wood, and how much of it has to come off. The line you draw is the saw.
import { C, W, between, dot, hearts, line, pick, shape, text, type Game } from '../kit';
type P = number[];
export const area = (p: P[]) => Math.abs(p.reduce((a, [x, y], i) => { const [q, r] = p[(i + 1) % p.length]; return a + x * r - q * y; }, 0)) / 2;
/** The part of a shape on one side of the line through a and b. */
export function half(p: P[], a: P, b: P, side: 1 | -1) { const f = ([x, y]: P) => ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) * side, out: P[] = []; p.forEach((q, i) => { const r = p[(i + 1) % p.length], u = f(q), v = f(r); if (u >= 0) out.push(q); if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); out.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } }); return out; }
const CX = W / 2, CY = 262, WOOD = [['#c98f5a', '#a8714a'], ['#e0b77e', '#c1935a'], ['#9a6544', '#7c4d32'], ['#d7a06a', '#b57d4b']];
export const cut: Game = k => {
  let round = 0, lives = 3, wood = WOOD[0], part: P[] = [], goal = 50, a: P | null = null, b: P = [0, 0], halves: { p: P[]; share: number }[] | null = null, n: P = [0, 0], show = 0, off = 0, chain = 0, good = false;
  const next = () => { const m = 3 + Math.floor(Math.random() * Math.min(7, 2 + round)), turn = between(0, 6), odd = Math.min(0.45, 0.12 + round * 0.04); part = Array.from({ length: m }, (_, i) => { const w = turn + (i + between(-0.18, 0.18)) / m * 6.283, r = 128 * between(1 - odd, 1); return [CX + Math.cos(w) * r, CY + Math.sin(w) * r]; }); goal = round < 2 ? 50 : pick([50, 25, 33, 40, 20, 10, 30, 45]); wood = pick(WOOD); halves = null; a = null; }; next(); const limit = () => Math.max(4, 9 - round * 0.4);
  return {
    aim: true, press(x, y) { if (!halves) { a = [x, y]; b = [x, y]; } }, move(x, y, down) { if (down && a) b = [x, y]; },
    lift(x, y) {
      if (!a || halves) return; b = [x, y]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 30) { a = null; return; } const one = half(part, a, b, 1), two = half(part, a, b, -1), all = area(part), s = area(one) / all * 100; if (s < 0.5 || s > 99.5) { k.say('Cut through the wood', CX, 120, C.red); k.s.no(); a = null; return; }
      halves = [{ p: one, share: s }, { p: two, share: 100 - s }]; n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; off = Math.abs(Math.min(s, 100 - s) - goal); good = off <= limit(); show = 1.7; k.s.saw(); for (let i = 1; i < 8; i++) k.burst(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8, '#ffe0a8', 3);
      if (good) { const p = Math.max(10, Math.round(100 - off * 9)); chain = off < 1.5 ? chain + 1 : 0; k.add(p + chain * 10, CX, 112); if (off < 1.5) k.s.perfect(chain); else k.s.good(3); } else { chain = 0; lives--; k.s.clunk(); k.s.hurt(); }
    },
    step(dt) { if (show > 0 && (show -= dt) <= 0) { if (!lives) { k.over(`${round} good cuts`); return; } if (good) round++; next(); } },
    draw(g) {
      text(g, goal === 50 ? 'Cut it in half' : `Cut off ${goal}%`, W / 2, 52, 30, C.yellow); text(g, halves ? (off < 1.5 ? 'Perfect!' : `${off.toFixed(1)}% off`) : `No more than ${limit().toFixed(0)}% off`, W / 2, 84, 16, halves ? (good ? C.green : C.red) : C.dim); hearts(g, lives, W - 16, 16);
      const e = halves ? Math.min(1, (1.7 - show) * 3) : 0; for (const [i, h] of (halves ?? [{ p: part, share: 0 }]).entries()) { const s = halves ? (i ? -1 : 1) * e * 20 : 0, dx = n[0] * s, dy = n[1] * s, p = h.p.map(([x, y]) => [x + dx, y + dy]); shape(g, p.map(([x, y]) => [x + 4, y + 7]), '#00000055'); shape(g, p, wood[0]); g.save(); g.beginPath(); p.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.clip(); g.strokeStyle = wood[1]; g.lineWidth = 2; for (let y = 120; y < 410; y += 13) { g.beginPath(); for (let x = 30; x <= 330; x += 20) g.lineTo(x + dx, y + dy + Math.sin(x * 0.025 + y) * 5); g.stroke(); } g.restore(); if (halves && e >= 1) { const cx = p.reduce((q, v) => q + v[0], 0) / p.length, cy = p.reduce((q, v) => q + v[1], 0) / p.length; text(g, `${h.share.toFixed(1)}%`, cx, cy, 20, C.bg); } }
      if (a && !halves) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l; g.setLineDash([9, 8]); line(g, [[a[0] - x * 500, a[1] - y * 500], [b[0] + x * 500, b[1] + y * 500]], '#ffffffaa', 2); g.setLineDash([]); dot(g, a[0], a[1], 5, C.white); dot(g, b[0], b[1], 5, C.white); } else if (!halves) dot(g, k.at.x, k.at.y, 5, '#ffffff88');
    },
  };
};
