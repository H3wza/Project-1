// By Ear. The wave shows the note too, so it can be played without sound: a higher note has more hills.
import { C, W, box, button, clamp, dot, hearts, inside, text, type Ctx, type Game } from '../kit';
const LOW = 220, X0 = 30, X1 = W - 30, SY = 318, hz = (x: number) => LOW * 2 ** ((x - X0) / (X1 - X0) * 2);
/** How far two notes are apart, in hundredths of a half step. */
export const cents = (a: number, b: number) => Math.abs(1200 * Math.log2(a / b));
export const ear: Game = k => {
  let round = 0, lives = 3, goal = 440, x = W / 2, show = 0, off = 0, hear = 0, hum = 0, soft = 0, time = 0, heard = false, chain = 0; const limit = () => Math.max(55, 150 - round * 10);
  const listen = () => { if (show) return; hear = 1.1; heard = true; k.s.bell(goal); }, next = () => { const old = goal; do goal = LOW * 2 ** (0.12 + Math.random() * 1.76); while (cents(goal, old) < 250); heard = false; hear = 0; }; next(); let first = 0.4;
  const sing = () => { if (soft > 0) return; soft = 0.16; hum = 0.35; k.s.hum(hz(x)); };
  const guess = () => { if (show) return; if (!heard) { listen(); return; } off = cents(hz(x), goal); const good = off <= limit(); show = 1.9; k.s.bell(goal); k.s.note(hz(x), 0.9, 0.1); if (good) { chain = off < 20 ? chain + 1 : 0; k.add(Math.max(20, Math.round(110 - off * 0.8)) + chain * 10, W / 2, 90); if (off < 20) k.burst(W / 2, 170, C.yellow, 34); } else { lives--; chain = 0; } };
  const slide = (px: number, py: number) => { if (show || Math.abs(py - SY) > 44) return; x = clamp(px, X0, X1); sing(); };
  const wave = (g: Ctx, f: number, y: number, c: string, a: number) => { if (a <= 0) return; g.globalAlpha = Math.min(1, a); g.strokeStyle = c; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 150; i++) { const q = i / 150, e = Math.sin(q * Math.PI); g.lineTo(X0 + q * (X1 - X0), y + Math.sin(q * f / 24 - time * 9) * 26 * e * Math.min(1, a)); } g.stroke(); g.globalAlpha = 1; };
  return {
    press(px, py) { if (inside(px, py, 96, 424, 150, 56)) listen(); else if (inside(px, py, W - 96, 424, 150, 56)) guess(); else slide(px, py); }, move(px, py, down) { if (down) slide(px, py); }, dir(d) { if (d === 'up') listen(); }, go: guess,
    step(dt) { time += dt; hear -= dt; hum -= dt; soft -= dt; if (first > 0 && (first -= dt) <= 0) listen(); const d = +k.keys.has('right') - +k.keys.has('left'); if (d && !show) { x = clamp(x + d * 105 * dt, X0, X1); sing(); } if (show && (show -= dt) <= 0) { show = 0; if (off <= limit()) { round++; next(); first = 0.3; if (round % 5 === 0) k.s.level(); } else if (!lives) k.over(`${round} notes found`); } },
    draw(g) {
      hearts(g, lives, W - 16, 16); const good = off <= limit(); text(g, show ? (off < 20 ? 'Perfect!' : good ? 'Yes, close enough' : hz(x) > goal ? 'Too high' : 'Too low') : 'Find the note of the bell', W / 2, 44, 23, show ? (good ? C.green : C.red) : C.white); text(g, `Bell ${round + 1}`, 14, 17, 15, C.dim, 'left');
      box(g, 16, 76, W - 32, 176, 16, '#0d0820'); wave(g, goal, show ? 164 : 122, C.yellow, show ? 1 : hear * 1.2); wave(g, hz(x), show ? 164 : 206, C.cyan, show ? 0.9 : hum * 3); if (!show) { text(g, 'Bell', 30, 92, 13, C.dim, 'left'); text(g, 'You', 30, 238, 13, C.dim, 'left'); }
      box(g, X0 - 8, SY - 6, X1 - X0 + 16, 12, 6, C.line); for (let i = 0; i <= 12; i++) { g.fillStyle = C.dim; g.fillRect(X0 + (X1 - X0) * i / 12 - 1, SY + 16, 2, i % 6 ? 6 : 12); } if (show) { const gx = X0 + Math.log2(goal / LOW) / 2 * (X1 - X0); dot(g, gx, SY, 12, C.yellow); } dot(g, x, SY, 19, C.cyan); dot(g, x, SY, 8, C.bg); text(g, 'Low', X0 - 4, SY + 44, 14, C.dim, 'left'); text(g, 'High', X1 + 4, SY + 44, 14, C.dim, 'right'); button(g, 'Hear the bell', 96, 424, 150, 52); button(g, 'This is it', W - 96, 424, 150, 52);
    },
  };
};
