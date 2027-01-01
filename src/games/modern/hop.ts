// Sky Hop. The little robot jumps by itself. Leave the screen on one side, and you come back on the other.
import { C, H, W, art, between, box, clamp, line, text, type Game } from '../kit';
interface Step { x: number; y: number; k: 'plain' | 'move' | 'thin' | 'spring'; v: number; gone?: number }
export const hop: Game = k => {
  let x = W / 2, y = 380, vy = -560, vx = 0, to: number | null = null, view = 0, best = 0, given = 0, end = 0, face = 1, last = 440; let steps: Step[] = [{ x: W / 2, y: 440, k: 'plain', v: 0 }], bolts: { x: number; y: number }[] = [];
  const grow = () => { while (last > view - 80) { const high = Math.min(1, (440 - last) / 9000), gap = between(44, 66 + high * 42), q = Math.random(); last -= gap; const kind = q < 0.08 ? 'spring' : q < 0.08 + high * 0.4 + (last < -300 ? 0.1 : 0) ? 'move' : 'plain'; steps.push({ x: between(36, W - 36), y: last, k: kind, v: kind === 'move' ? between(40, 80 + high * 80) * (Math.random() < 0.5 ? 1 : -1) : 0 }); if (Math.random() < 0.14 + high * 0.25) steps.push({ x: between(36, W - 36), y: last - gap * 0.45, k: 'thin', v: 0 }); if (Math.random() < 0.16) bolts.push({ x: between(30, W - 30), y: last - 34 }); } }; grow();
  return {
    move(px) { to = px; }, press(px) { to = px; },
    step(dt) {
      if (end) { y += vy * dt; vy += 1000 * dt; if ((end -= dt) <= 0) k.over(`${best} metres high`); return; } const d = +k.keys.has('right') - +k.keys.has('left'); if (d) { to = null; vx += (d * 300 - vx) * Math.min(1, dt * 9); } else if (to !== null) vx += (clamp((to - x) * 7, -340, 340) - vx) * Math.min(1, dt * 14); else vx *= 1 - Math.min(1, dt * 6); if (Math.abs(vx) > 25) face = Math.sign(vx);
      x += vx * dt; if (d) { if (x < -14) x = W + 14; if (x > W + 14) x = -14; } else x = clamp(x, 8, W - 8); const was = y; vy += 1080 * dt; y += vy * dt; for (const s of steps) { if (s.v) { s.x += s.v * dt; if (s.x < 34 || s.x > W - 34) { s.v *= -1; s.x = clamp(s.x, 34, W - 34); } } if (s.gone) { s.gone += dt * 300; s.y += s.gone * dt; } }
      if (vy > 0) for (const s of steps) if (!s.gone && was + 15 <= s.y + 3 && y + 15 >= s.y && Math.abs(x - s.x) < 42) { if (s.k === 'thin') { s.gone = 60; k.s.crack(); continue; } y = s.y - 15; vy = s.k === 'spring' ? -960 : -560; if (s.k === 'spring') { k.s.spring(); k.burst(s.x, s.y - view, C.yellow, 14); } else k.s.jump(); break; }
      for (const b of bolts) if (Math.hypot(b.x - x, b.y - y) < 25) { b.y = 1e6; k.add(15, x, y - view - 20); k.s.coin(); } view = Math.min(view, y - 205); const high = Math.max(0, Math.floor((380 - y) / 10)); if (high > best) { best = high; if (best - given >= 5) { k.add(best - given); given = best; } if (best % 100 === 0 && best) { k.s.level(); k.say(`${best} metres`, W / 2, 120, C.cyan); } } grow(); steps = steps.filter(s => s.y < view + H + 20); bolts = bolts.filter(b => b.y < view + H); if (y > view + H + 20) { end = 0.5; k.s.lose(); }
    },
    draw(g) {
      const h = Math.min(1, best / 900), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, h > 0.4 ? '#0a0618' : '#241a5c'); s.addColorStop(1, h > 0.4 ? '#241a5c' : '#5a3f8f'); g.fillStyle = s; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff55'; for (let i = 0; i < 40; i++) { const q = ((i * 137 - view * 0.25) % H + H) % H; g.fillRect((i * 89) % W, q, 2, 2); }
      for (const p of steps) { const py = p.y - view, c = { plain: C.green, move: C.cyan, thin: C.brown, spring: C.pink }[p.k]; box(g, p.x - 31, py, 62, 12, 6, c); box(g, p.x - 27, py + 2, 54, 3, 2, '#ffffff55'); if (p.k === 'thin') line(g, [[p.x - 4, py], [p.x + 3, py + 6], [p.x - 2, py + 12]], C.bg, 2); if (p.k === 'spring') line(g, [[p.x - 8, py], [p.x + 8, py - 4], [p.x - 8, py - 8], [p.x + 8, py - 12]], C.white, 3); }
      for (const b of bolts) art(g, 'bolt', b.x, b.y - view, 22); g.save(); g.translate(x, y - view - 2); g.scale(face, vy < -300 ? 1.1 : 1); art(g, 'robot', 0, 0, 38); g.restore(); box(g, 8, 8, 84, 30, 15, '#140c2ecc'); text(g, `${best} m`, 50, 24, 18, C.white);
    },
  };
};
