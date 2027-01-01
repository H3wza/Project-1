// Just Enough. A narrow part of the jar fills faster than a wide one. You can hear how full it is.
import { C, H, W, between, box, clamp, dot, hearts, line, pick, text, type Game } from '../kit';
const FOOT = 418, TALL = 262, CX = W / 2, JUICE = [C.cyan, C.pink, C.orange, C.green, C.yellow, C.purple];
export const pour: Game = k => {
  let round = 0, lives = 3, wide: number[] = [], goal = 100, level = 0, on = false, begun = false, show = 0, off = 0, juice = C.cyan, chain = 0, bubble = 0, time = 0, good = false, label = 0, wait = 0; const flow = () => (7600 + Math.min(9000, round * 900)) * (round > 5 ? 1 + Math.sin(time * 5) * 0.45 : 1);
  const width = (h: number) => { const q = clamp(h / TALL, 0, 1) * (wide.length - 1), i = Math.min(wide.length - 2, Math.floor(q)), f = q - i, e = f * f * (3 - 2 * f); return wide[i] + (wide[i + 1] - wide[i]) * e; };
  const next = () => { const n = 3 + Math.min(3, Math.floor(round / 2)); wide = Array.from({ length: n + 1 }, () => between(round < 1 ? 70 : 34, round < 1 ? 80 : 100)); goal = between(TALL * 0.35, TALL * 0.88); level = 0; begun = false; on = false; juice = pick(JUICE.filter(c => c !== juice)); label = round > 3 && Math.random() < 0.6 ? 1 : 0; }; next();
  const check = () => { off = Math.abs(level - goal); good = off <= Math.max(9, 17 - round * 0.6); show = 1.5; on = false; if (good) { const p = Math.max(20, Math.round(100 - off * 6)); chain = off < 3 ? chain + 1 : 0; k.add(p + chain * 10, CX, 120); k.s.clink(); if (off < 3) { k.s.perfect(chain); k.burst(CX, FOOT - level, C.white, 24); } else k.s.good(2); } else { chain = 0; lives--; k.s.wrong(); } };
  return {
    go() { if (!show && !begun) { on = begun = true; } }, letgo() { if (on) { on = false; wait = 0.25; } },
    step(dt) {
      time += dt; if (show > 0) { if ((show -= dt) <= 0) { show = 0; if (!lives) { k.over(`${round} jars`); return; } if (good) round++; next(); } return; } if (wait > 0 && (wait -= dt) <= 0) { check(); return; }
      if (!on) return; level += flow() * dt / width(level); if ((bubble -= dt) < 0) { bubble = 0.075; k.s.pour(level / TALL); } if (level > TALL) { level = TALL; k.s.splash(); k.burst(CX, FOOT - TALL, juice, 40); k.shake(8); check(); }
    },
    draw(g) {
      hearts(g, lives, W - 16, 16); text(g, show ? (off < 3 ? 'Perfect!' : level > goal ? 'Too much' : good ? 'Good' : 'Too little') : 'Fill it to the line', W / 2, 42, 25, show ? (good ? C.green : C.red) : C.white); text(g, show ? (good && off >= 3 ? 'Close enough' : '') : `Jar ${round + 1}`, W / 2, 68, 15, C.dim);
      const edge = (h: number, s: number) => [CX + s * width(h) / 1, FOOT - h], side = (s: number, to: number) => Array.from({ length: 41 }, (_, i) => edge(to * i / 40, s)); g.fillStyle = '#ffffff12'; g.beginPath(); [...side(-1, TALL), ...side(1, TALL).reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill();
      if (level > 0) { g.fillStyle = juice; g.beginPath(); [...side(-1, level), ...side(1, level).reverse()].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); const [l, y] = edge(level, -1), w = width(level); g.fillStyle = '#ffffff66'; g.fillRect(l, y - 2 + (on ? Math.sin(time * 30) * 1.5 : 0), w * 2, 4); for (let i = 0; i < 6; i++) { const q = (time * 0.5 + i * 0.17) % 1; if (q * level < level - 8) dot(g, CX + Math.sin(i * 9 + time) * 24, FOOT - q * level, 3, '#ffffff55'); } }
      if (on) { box(g, CX - 5, 100, 10, FOOT - level - 100, 4, juice); } box(g, CX - 17, 82, 34, 22, 5, '#c3b8e0'); box(g, CX - 6, 100, 12, 8, 2, '#8d7fb5'); if (label && !show) { box(g, CX - 118, FOOT - goal * 0.92, 236, goal * 0.62, 10, '#efe3c8'); text(g, 'You cannot see in here', CX, FOOT - goal * 0.61, 15, '#5b4232'); }
      line(g, side(-1, TALL), '#e7dcff', 5); line(g, side(1, TALL), '#e7dcff', 5); line(g, [edge(0, -1), edge(0, 1)], '#e7dcff', 6); const y = FOOT - goal; g.setLineDash([8, 6]); line(g, [[CX - 130, y], [CX + 130, y]], C.yellow, 3); g.setLineDash([]); g.fillStyle = C.yellow; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 134, y); g.lineTo(CX + s * 148, y - 8); g.lineTo(CX + s * 148, y + 8); g.fill(); } if (!begun && !round) text(g, 'Hold to pour, let go to stop', W / 2, H - 28, 16, C.dim);
    },
  };
};
