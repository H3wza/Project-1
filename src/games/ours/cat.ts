// Sneaky Cat. The purring stops just before the cat looks. Listen for it.
import { C, H, W, art, between, box, clamp, dot, hearts, line, text, timer, type Game } from '../kit';
const LANE = 408, A = 34, Z = 322;
export const cat: Game = k => {
  let far = 0, lives = 3, jars = 0, time = 34, mode: 'sleep' | 'stir' | 'look' | 'caught' = 'sleep', left = 2.4, eye = 0, on = false, steps = 0, purr = 0, breath = 0, trick = false, grace = 0;
  const stirs = () => Math.max(0.34, 0.85 - jars * 0.08), stop = () => { on = false; };
  return {
    go() { on = true; }, letgo: stop,
    step(dt) {
      breath += dt; time -= dt; if (time < 6 && Math.floor(time) !== Math.floor(time + dt)) k.s.tick(); if (time < 0) { k.s.lose(); k.over(`${jars} jars. The sun came up`); return; } left -= dt; const want = mode === 'look' || mode === 'caught' ? 1 : mode === 'stir' ? 0.12 : 0; eye += (want - eye) * Math.min(1, dt * 16);
      if (mode === 'sleep') { if ((purr -= dt) < 0) { purr = 0.85; k.s.purr(); } if (left < 0) { mode = 'stir'; left = stirs(); trick = jars > 0 && Math.random() < 0.28; k.s.stir(); } }
      else if (mode === 'stir') { if (left < 0) { if (trick) { mode = 'sleep'; left = between(0.7, 1.8); purr = 0; } else { mode = 'look'; left = between(0.8, 1.7); grace = 0.1; } } }
      else if (mode === 'look') { grace -= dt; if (on && grace < 0) { mode = 'caught'; left = 1.3; lives--; on = false; k.s.meow(); k.shake(12); k.say('It saw you!', W / 2, 330, C.red); } else if (left < 0) { mode = 'sleep'; left = between(1, Math.max(1.6, 3.4 - jars * 0.25)); purr = 0.1; } }
      else if (left < 0) { if (!lives) { k.over(`${jars} jars`); return; } mode = 'sleep'; left = between(1.4, 2.6); far = Math.max(0, far - 0.25); }
      if (!on || mode === 'caught') return; const was = Math.floor(steps); steps += dt * 5.5; if (Math.floor(steps) !== was) k.s.step(); far += dt * 0.125; if (far < 1) return; far = 0; jars++; time = Math.min(45, time + Math.max(12, 24 - jars)); k.add(100 + Math.ceil(time), Z, LANE - 60); k.s.level(); k.s.gold(); k.burst(Z, LANE - 14, C.yellow, 30);
    },
    draw(g) {
      const s = g.createLinearGradient(0, 0, 0, 340); s.addColorStop(0, '#1a1445'); s.addColorStop(1, time < 12 ? '#a4577a' : '#3b2463'); g.fillStyle = s; g.fillRect(0, 0, W, H); box(g, 26, 60, 92, 112, 6, '#0f1a3f'); dot(g, 88, 92, 14, '#ffeec2'); line(g, [[72, 60], [72, 172]], '#5a3f8f', 5); line(g, [[26, 116], [118, 116]], '#5a3f8f', 5); g.fillStyle = '#4a2f44'; g.fillRect(0, 336, W, H); g.fillStyle = '#5d3c50'; for (let i = 0; i < 5; i++) g.fillRect(0, 350 + i * 30, W, 2); timer(g, time / 40, 8); hearts(g, lives, W - 16, 30); text(g, `${jars} jars`, 14, 30, 16, C.dim, 'left');
      // the cat, curled up on its cushion
      const cx = 196, cy = 262, up = Math.sin(breath * 2.2) * (mode === 'sleep' ? 3 : 0.5), fur = '#f0954a', dark = '#c96f2c'; g.fillStyle = '#7a3f7e'; g.beginPath(); g.ellipse(cx, 332, 128, 24, 0, 0, 7); g.fill(); g.fillStyle = '#95559a'; g.beginPath(); g.ellipse(cx, 324, 120, 19, 0, 0, 7); g.fill(); g.fillStyle = fur; g.beginPath(); g.ellipse(cx + 34, cy + 24 - up / 2, 88, 48 + up, 0, 0, 7); g.fill(); for (const q of [30, 58, 86]) line(g, [[cx + q, cy - 18 - up], [cx + q + 6, cy + 4]], dark, 6); line(g, [[cx + 110, cy + 40], [cx + 92, cy + 64], [cx + 30, cy + 66]], fur, 17);
      const lift = eye * 16, hx = cx - 44, hy = cy + 6 - lift, ear = mode === 'stir' ? Math.sin(breath * 34) * 5 : 0; for (const q of [-1, 1]) { g.fillStyle = fur; g.beginPath(); g.moveTo(hx + q * 44, hy - 14); g.lineTo(hx + q * 38 + ear, hy - 62); g.lineTo(hx + q * 8, hy - 36); g.fill(); g.fillStyle = '#ffb6a3'; g.beginPath(); g.moveTo(hx + q * 37, hy - 24); g.lineTo(hx + q * 34 + ear, hy - 50); g.lineTo(hx + q * 17, hy - 34); g.fill(); } g.fillStyle = fur; g.beginPath(); g.ellipse(hx, hy, 50, 42, 0, 0, 7); g.fill(); for (const q of [-9, 0, 9]) line(g, [[hx + q, hy - 40], [hx + q * 0.8, hy - 27]], dark, 4);
      for (const q of [-1, 1]) { const ex = hx + q * 20, ey = hy - 4; if (eye < 0.3) line(g, [[ex - 9, ey], [ex, ey + 4], [ex + 9, ey]], C.bg, 3); else { g.fillStyle = mode === 'caught' ? '#ffd84a' : '#d9f28a'; g.beginPath(); g.ellipse(ex, ey, 11, 11 * eye, 0, 0, 7); g.fill(); g.fillStyle = C.bg; g.beginPath(); g.ellipse(ex + (far - 0.5) * 8, ey + 3 * eye, 3.5, 8 * eye, 0, 0, 7); g.fill(); } line(g, [[hx + q * 15, hy + 14], [hx + q * 54, hy + 10]], '#ffffff88', 1.5); line(g, [[hx + q * 15, hy + 18], [hx + q * 52, hy + 22]], '#ffffff88', 1.5); } g.fillStyle = '#ff8fa0'; g.beginPath(); g.moveTo(hx - 5, hy + 9); g.lineTo(hx + 5, hy + 9); g.lineTo(hx, hy + 15); g.fill(); line(g, [[hx - 8, hy + 21], [hx, hy + 16], [hx + 8, hy + 21]], C.bg, 2);
      if (mode === 'sleep') for (let i = 0; i < 3; i++) { const q = (breath * 0.4 + i / 3) % 1; g.globalAlpha = Math.sin(q * 3.14); text(g, 'z', hx - 40 - q * 24, hy - 40 - q * 60, 14 + q * 14); g.globalAlpha = 1; } if (mode === 'stir' || mode === 'look') text(g, mode === 'look' ? '!' : '?', hx - 58, hy - 58, 40, mode === 'look' ? C.red : C.yellow);
      box(g, A - 16, LANE + 18, Z - A + 36, 5, 2, '#00000033'); art(g, 'biscuits', Z, LANE - 6, 46); const x = A + (Z - A - 34) * clamp(far, 0, 1); art(g, 'robot', x, LANE - 2 + (on && mode !== 'caught' ? -Math.abs(Math.sin(steps * 3.14)) * 5 : 0), 38); if (!jars && far < 0.05) text(g, 'Hold to tiptoe', W / 2, 456, 17, C.white);
    },
  };
};
