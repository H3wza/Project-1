// Fruit Slash. Several fruits in one move are worth more.
import { C, H, W, between, clamp, dot, hearts, line, pick, text, type Game } from '../kit';
const FRUIT = [['#d8443f', '#ffe3d6'], ['#ff9a3a', '#ffd08a'], ['#4fae4a', '#ff6b74'], ['#ffd84a', '#fff2b0'], ['#8f55d8', '#dcb8ff'], ['#8a5a3a', '#f6f1e2']];
interface Thing { x: number; y: number; vx: number; vy: number; r: number; k: number; a: number; spin: number }
interface Half extends Thing { cut: number; side: number }
export const slash: Game = k => {
  let things: Thing[] = [], halves: Half[] = [], lives = 3, next = 0.6, time = 0, trail: { x: number; y: number; t: number }[] = [], row = 0, rowAt = 0, cuts = 0, end = 0, swish = 0;
  const cutAll = (x: number, y: number) => {
    const p = trail.at(-1); trail.push({ x, y, t: 0.16 }); if (!p || end) return; const dx = x - p.x, dy = y - p.y, l = Math.hypot(dx, dy); if (l > 24 && swish <= 0) { swish = 0.25; k.s.whoosh(); }
    for (const o of [...things]) { const t = l ? clamp(((o.x - p.x) * dx + (o.y - p.y) * dy) / (l * l), 0, 1) : 0; if (Math.hypot(o.x - p.x - dx * t, o.y - p.y - dy * t) > o.r + 3) continue; things = things.filter(q => q !== o);
      if (o.k < 0) { lives--; k.s.boom(); k.shake(20); k.burst(o.x, o.y, C.orange, 40); things = things.filter(q => q.k >= 0); if (!lives) end = 0.8; return; }
      cuts++; row = rowAt > 0 ? row + 1 : 1; rowAt = 0.28; const a = Math.atan2(dy, dx); for (const side of [-1, 1]) halves.push({ ...o, cut: a, side, vx: o.vx - Math.sin(a) * side * 70, vy: o.vy * 0.5 + Math.cos(a) * side * 70 }); k.add(10 * row, o.x, o.y); k.s.slice(); k.s.splat(); if (row > 2) { k.s.good(row); k.say(`${row} in a row`, W / 2, 90, C.cyan); } k.burst(o.x, o.y, FRUIT[o.k][1], 12); }
  };
  return {
    aim: true, press(x, y) { trail = [{ x, y, t: 0.16 }]; }, move(x, y, down) { if (down) cutAll(x, y); }, lift() { row = 0; rowAt = 0; },
    step(dt) {
      time += dt; swish -= dt; rowAt -= dt; for (const t of trail) t.t -= dt; trail = trail.filter((t, i) => t.t > 0 || (k.at.down && i === trail.length - 1)); for (const o of [...things, ...halves]) { o.vy += 520 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.spin * dt; } halves = halves.filter(o => o.y < H + 80); if (end) { if ((end -= dt) <= 0) k.over(`${cuts} fruits`); return; }
      for (const o of things) if (o.y > H + 50 && o.vy > 0) { if (o.k >= 0) { lives--; k.s.hurt(); k.say('Missed', o.x, H - 40, C.red); if (!lives) end = 0.6; } o.r = -1; } things = things.filter(o => o.r > 0);
      if ((next -= dt) < 0) { const hard = Math.min(1, time / 80), many = 1 + Math.floor(Math.random() * (1.6 + hard * 3)); for (let i = 0; i < many; i++) { const x = between(50, W - 50), bomb = time > 6 && Math.random() < 0.1 + hard * 0.12; things.push({ x, y: H + 30 + i * 26, vx: (W / 2 - x) * between(0.15, 0.7), vy: -between(590, 680), r: bomb ? 22 : between(22, 32), k: bomb ? -1 : pick([0, 1, 2, 3, 4, 5]), a: 0, spin: between(-4, 4) }); } next = between(1, 1.5) - hard * 0.5; k.s.launch(); }
    },
    draw(g) {
      g.fillStyle = '#1c1233'; for (let i = 0; i < 6; i++) g.fillRect(0, i * 80 + 38, W, 3); hearts(g, lives);
      for (const o of things) { g.save(); g.translate(o.x, o.y); g.rotate(o.a); if (o.k < 0) { dot(g, 0, 0, o.r, '#3a3350'); dot(g, -7, -7, 5, '#77709a'); line(g, [[0, -o.r], [6, -o.r - 9]], C.brown, 4); dot(g, 7, -o.r - 11, 4 + Math.random() * 3, C.orange); g.rotate(-o.a); text(g, '×', 0, 2, 30, C.red); } else { dot(g, 0, 0, o.r, FRUIT[o.k][0]); dot(g, -o.r * 0.35, -o.r * 0.35, o.r * 0.2, '#ffffff77'); if (o.k === 2) for (const q of [-0.5, 0, 0.5]) line(g, [[o.r * q, -o.r * 0.8], [o.r * q * 1.2, o.r * 0.8]], '#2f7d38', 3); line(g, [[0, -o.r + 2], [3, -o.r - 7]], C.brown, 3); } g.restore(); }
      for (const o of halves) { g.save(); g.translate(o.x, o.y); g.rotate(o.cut + o.a * 0.4); g.beginPath(); g.arc(0, 0, o.r, o.side > 0 ? 0 : Math.PI, o.side > 0 ? Math.PI : 6.283); g.fillStyle = FRUIT[o.k][0]; g.fill(); g.beginPath(); g.arc(0, 0, o.r - 4, o.side > 0 ? 0 : Math.PI, o.side > 0 ? Math.PI : 6.283); g.fillStyle = FRUIT[o.k][1]; g.fill(); g.restore(); }
      for (let i = 1; i < trail.length; i++) line(g, [[trail[i - 1].x, trail[i - 1].y], [trail[i].x, trail[i].y]], C.white, 2 + 6 * i / trail.length); if (!k.at.down && (k.at.x !== W / 2 || k.at.y !== H * 0.7)) dot(g, k.at.x, k.at.y, 4, '#ffffff88');
    },
  };
};
