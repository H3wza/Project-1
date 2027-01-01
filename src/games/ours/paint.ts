// Paint Mixer. The colours mix like real paint: yellow and blue make green.
import { C, H, W, box, button, dot, hearts, inside, ring, rnd, text, type Game } from '../kit';
const PAINTS = [['Red', 228, 52, 50], ['Yellow', 250, 212, 42], ['Blue', 42, 92, 214], ['White', 250, 248, 244], ['Black', 34, 32, 40]] as [string, number, number, number][];
/** Every drop takes away some light, so the middle is found by multiplying and not by adding. */
export const mix = (drops: number[]): number[] => [1, 2, 3].map(i => Math.round(Math.exp(drops.reduce((a, d) => a + Math.log(PAINTS[d][i] as number), 0) / drops.length)));
export const match = (a: number[], b: number[]) => Math.max(0, Math.round(100 - Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 0.72));
const css = (c: number[]) => `rgb(${c.join()})`, POT = (i: number): [number, number] => [42 + i * 69, 338], MOST = 8;
export const paint: Game = k => {
  let round = 0, lives = 3, goal: number[] = [], count = 2, drops: number[] = [], show = 0, share = 0, now = [60, 48, 90], fall: { i: number; t: number }[] = [], old = ''; const next = () => { count = round < 2 ? 2 : round < 5 ? 3 : Math.min(6, 4 + Math.floor((round - 5) / 3)); let made: number[], key: string; do { made = Array.from({ length: count }, () => rnd(5)); key = [...made].sort().join(); } while (new Set(made).size < Math.min(3, count > 3 ? 3 : 2) || key === old || made.filter(d => d === 4).length > 1); old = key; goal = mix(made); drops = []; }; next();
  return {
    spots: () => [...PAINTS.map((_, i) => POT(i)), [98, H - 40], [W - 98, H - 40]],
    press(x, y) {
      if (show) return; const i = PAINTS.findIndex((_, q) => inside(x, y, ...POT(q), 66, 84)); if (i >= 0) { if (drops.length >= MOST) { k.s.no(); k.say('The bowl is full', W / 2, 270, C.red); return; } drops.push(i); fall.push({ i, t: 0 }); k.s.drip(drops.length); return; }
      if (inside(x, y, 98, H - 40, 156, 48)) { if (drops.length) { drops.pop(); k.s.splash(); } else k.s.no(); return; } if (!inside(x, y, W - 98, H - 40, 156, 48)) return; if (!drops.length) { k.s.no(); return; }
      share = match(mix(drops), goal); show = 1.6; if (share >= 88) { k.add(share + (share === 100 ? 50 : 0), W / 2, 60); if (share === 100) k.s.perfect(5); else k.s.good(4); k.burst(W / 2, 150, css(goal), 34); } else { lives--; k.s.wrong(); }
    },
    step(dt) { const to = drops.length ? mix(drops) : [60, 48, 90]; now = now.map((v, i) => v + (to[i] - v) * Math.min(1, dt * 7)); for (const f of fall) f.t += dt * 4; fall = fall.filter(f => f.t < 1); if (!show || (show -= dt) > 0) return; show = 0; if (share >= 88) { round++; next(); if (round % 5 === 0) k.s.level(); } else if (!lives) k.over(`${round} colours matched`); },
    draw(g) {
      hearts(g, lives, W - 16, 16); text(g, show ? `${share}% the same` : 'Make them the same', W / 2, 40, 23, show ? (share >= 88 ? C.green : C.red) : C.white); const x = W / 2, y = 160; dot(g, x, y + 6, 92, '#00000055'); dot(g, x, y, 92, '#cfc4ea'); g.fillStyle = css(goal); g.beginPath(); g.arc(x, y, 82, Math.PI / 2, Math.PI * 1.5); g.fill(); g.fillStyle = css(now.map(Math.round)); g.beginPath(); g.arc(x, y, 82, -Math.PI / 2, Math.PI / 2); g.fill(); ring(g, x, y, 82, '#00000022', 3); text(g, 'Goal', x - 118, y - 72, 15, C.dim); text(g, 'Yours', x + 120, y - 72, 15, C.dim);
      for (let i = 0; i < Math.max(count, drops.length); i++) { const n = Math.max(count, drops.length), px = x + (i - (n - 1) / 2) * 25; if (i < drops.length) dot(g, px, 272, 9, css(PAINTS[drops[i]].slice(1) as number[])); ring(g, px, 272, 9, i < count ? C.dim : C.red, 2); } text(g, `Made from ${count} drops`, x, 296, 13, C.dim);
      PAINTS.forEach(([name, ...c], i) => { const [px, py] = POT(i); box(g, px - 27, py - 28, 54, 56, 10, '#c3b8e0'); box(g, px - 23, py - 24, 46, 34, 7, css(c)); box(g, px - 17, py - 20, 14, 5, 2, '#ffffff55'); text(g, name, px, py + 19, 12, C.bg); }); for (const f of fall) { const [px, py] = POT(f.i); dot(g, px + (x + 40 - px) * f.t, py - 30 + (y - py + 30) * f.t - Math.sin(f.t * 3.14) * 40, 8, css(PAINTS[f.i].slice(1) as number[])); } button(g, 'Take one out', 98, H - 40, 156, 44, drops.length > 0); button(g, 'Compare', W - 98, H - 40, 156, 44, drops.length > 0);
    },
  };
};
