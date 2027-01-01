// Paddle Duel. The robot gets better with every goal you score. You have three tries.
import { C, H, W, box, clamp, dot, hearts, text, type Game } from '../kit';
export const duel: Game = k => {
  let x = W / 2, robot = W / 2, aimAt = W / 2, goals = 0, lives = 3, wait = 0.9, rally = 0, pace = 1, last = x, drift = 0; const b = { x: W / 2, y: H / 2, vx: 0, vy: 0 }, trail: number[][] = [];
  const serve = (down: boolean) => { b.x = W / 2; b.y = H / 2; const a = (Math.random() - 0.5) * 0.9; b.vx = Math.sin(a) * 250; b.vy = Math.cos(a) * 250 * (down ? 1 : -1); wait = 0.9; rally = 0; pace = 1; trail.length = 0; }; serve(true);
  const bounce = (at: number, up: boolean, spin: number) => { const v = Math.min(560, Math.hypot(b.vx, b.vy) * 1.045), a = clamp((b.x - at) / 40, -1, 1) * 0.95 + clamp(spin, -0.25, 0.25); b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v * (up ? -1 : 1); rally++; aimAt = b.x + (Math.random() - 0.5) * Math.max(16, 92 - goals * 7); k.s.paddle(); k.burst(b.x, b.y, up ? C.cyan : C.pink, 6); };
  return {
    move(px) { x = clamp(px, 38, W - 38); }, press(px) { x = clamp(px, 38, W - 38); },
    step(dt) {
      const d = +k.keys.has('right') - +k.keys.has('left'); if (d) x = clamp(x + d * 400 * dt, 38, W - 38); drift = (x - last) / Math.max(dt, 0.001) / 1600; last = x;
      if ((wait -= dt) > 0) return; const q = dt * pace; b.x += b.vx * q; b.y += b.vy * q; trail.push([b.x, b.y]); if (trail.length > 9) trail.shift();
      if (b.x < 8 || b.x > W - 8) { b.x = clamp(b.x, 8, W - 8); b.vx *= -1; k.s.wall(); }
      if (b.vy > 0 && b.y > H - 44 && b.y < H - 20 && Math.abs(b.x - x) < 46) { b.y = H - 45; bounce(x, true, drift); k.add(1); } if (b.vy < 0 && b.y < 44 && b.y > 20 && Math.abs(b.x - robot) < 44) { b.y = 45; bounce(robot, false, 0); }
      const goal = b.vy < 0 ? b.x + (aimAt - b.x) * 0.45 : W / 2, fast = Math.min(420, 125 + goals * 24) * dt; robot = clamp(robot + clamp(goal - robot, -fast, fast), 36, W - 36);
      if (b.y < -10) { goals++; k.add(50, W / 2, 80); k.s.gold(); k.burst(b.x, 10, C.yellow, 30); serve(false); if (goals % 5 === 0) k.say('The robot woke up', W / 2, 200, C.pink); }
      if (b.y > H + 10) { lives--; k.s.hurt(); k.shake(10); if (lives) serve(false); else k.over(`${goals} goals`); }
    },
    draw(g) {
      g.fillStyle = C.line; for (let i = 0; i < 12; i++) g.fillRect(12 + i * 29, H / 2 - 2, 16, 4); text(g, goals, W / 2, H / 2, 90, '#ffffff14'); hearts(g, lives, W - 16, H - 12);
      box(g, robot - 34, 26, 68, 13, 6, C.pink); box(g, x - 38, H - 39, 76, 13, 6, C.cyan); trail.forEach(([a, c], i) => { g.globalAlpha = i / 18; dot(g, a, c, 8, C.white); }); g.globalAlpha = 1; dot(g, b.x, b.y, 8 + (wait > 0 ? Math.sin(wait * 14) * 2 : 0), C.white); if (rally > 7) text(g, `Rally ${rally}`, 14, H / 2 - 18, 15, C.dim, 'left');
    },
  };
};
