// Flappy Robin. The robin from the street flies between brick chimneys.
import { C, H, W, between, box, dot, line, text, type Game } from '../kit';
const FLOOR = H - 34, BIRD = 96;
export const flappy: Game = k => {
  let y = 210, v = 0, on = false, time = 0, flap = 0, passed = 0, towers: { x: number; gap: number; tall: number; done: boolean }[] = [], end = 0, next = 0; const clouds = Array.from({ length: 5 }, (_, i) => [i * 90, between(40, 200), between(0.6, 1.2)]);
  const go = () => { if (end) return; on = true; v = -285; flap = 0.2; k.s.flap(); }, fast = () => Math.min(200, 128 + passed * 1.6);
  return {
    go,
    step(dt) {
      time += dt; flap -= dt; if (end) { v += 1100 * dt; y = Math.min(FLOOR - 10, y + v * dt); if ((end -= dt) <= 0) k.over(`${passed} chimneys`); return; } for (const c of clouds) { c[0] -= 14 * c[2] * dt; if (c[0] < -60) c[0] = W + 50; }
      if (!on) { y = 210 + Math.sin(time * 3.4) * 8; return; } v += 860 * dt; y += v * dt; if ((next -= fast() * dt) < 0) { next = 168; const tall = Math.max(104, 152 - passed * 1.4); towers.push({ x: W + 30, gap: between(60, FLOOR - 60 - tall), tall, done: false }); }
      let hit = y > FLOOR - 11; if (y < 8) { y = 8; v = 0; } for (const t of towers) { t.x -= fast() * dt; if (Math.abs(t.x - BIRD) < 26 + 9 && (y - 9 < t.gap || y + 9 > t.gap + t.tall)) hit = true; if (!t.done && t.x < BIRD - 24) { t.done = true; passed++; k.add(1, BIRD, y - 24); k.s.good(passed % 6); if (passed % 10 === 0) { k.s.level(); k.burst(BIRD, y, C.yellow, 24); } } } towers = towers.filter(t => t.x > -40);
      if (hit) { end = 0.75; v = -240; k.s.hurt(); k.shake(12); k.burst(BIRD, y, C.orange, 20); }
    },
    draw(g) {
      const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#1b1748'); s.addColorStop(1, '#6a3d7d'); g.fillStyle = s; g.fillRect(0, 0, W, H); dot(g, 290, 70, 24, '#ffeec2'); for (const [x, cy, z] of clouds) { g.globalAlpha = 0.16; dot(g, x, cy, 18 * z, C.white); dot(g, x + 20 * z, cy + 5, 14 * z, C.white); dot(g, x - 20 * z, cy + 5, 13 * z, C.white); g.globalAlpha = 1; }
      const tower = (x: number, top: number, bottom: number) => { box(g, x - 26, top, 52, bottom - top, 2, '#a4513f'); g.fillStyle = '#7d3a2d'; for (let r = 0, b = top + 9; b < bottom; b += 10, r++) { g.fillRect(x - 26, b, 52, 1.6); for (let q = r % 2 ? -13 : 0; q < 26; q += 26) if (q > -26) g.fillRect(x + q, b - 9, 1.6, 9); } g.fillStyle = '#ffffff18'; g.fillRect(x - 26, top, 7, bottom - top); };
      for (const t of towers) { tower(t.x, 0, t.gap); tower(t.x, t.gap + t.tall, FLOOR); box(g, t.x - 31, t.gap - 13, 62, 14, 3, '#cfc6b5'); box(g, t.x - 31, t.gap + t.tall - 1, 62, 14, 3, '#cfc6b5'); }
      g.fillStyle = '#2c2145'; g.fillRect(0, FLOOR, W, H); g.fillStyle = C.line; g.fillRect(0, FLOOR, W, 4);
      g.save(); g.translate(BIRD, y); g.rotate(on ? Math.max(-0.4, Math.min(1.1, v / 520)) : 0); dot(g, 0, 0, 12, '#7a5a44'); dot(g, 4, 4, 8.5, '#ff6b3d'); dot(g, 5, -4, 3.6, C.white); dot(g, 6.2, -4, 1.9, C.bg); g.fillStyle = C.yellow; g.beginPath(); g.moveTo(10, -3); g.lineTo(19, 1); g.lineTo(10, 3); g.fill(); g.rotate(flap > 0 ? -0.8 : 0.35); box(g, -14, -4, 14, 8, 4, '#5b4232'); g.restore(); line(g, [[BIRD - 11, y - 1], [BIRD - 20, y - 4]], '#5b4232', 4);
      if (on) text(g, passed, W / 2, 60, 46); else text(g, 'Tap to flap', W / 2, 290, 20);
    },
  };
};
