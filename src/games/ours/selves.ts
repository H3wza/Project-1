// Past Me. Every star you take wakes a copy of you. It walks the way you just walked, there and back, for ever.
import { C, H, W, art, between, clamp, dot, line, text, type Game } from '../kit';
const EACH = 1 / 40, FAST = 205, TINTS = [C.pink, C.orange, C.purple, C.blue, C.red, C.yellow];
export const selves: Game = k => {
  let x = W / 2, y = H * 0.7, to: number[] | null = null, path = [[x, y]], ghosts: { path: number[][]; t: number }[] = [], star = [W / 2, 130], left = 0, safe = 0, taken = 0, time = 9, face = 1; const at = (o: { path: number[][]; t: number }) => { const n = o.path.length - 1; if (n < 1) return o.path[0]; let q = o.t % (2 * n); if (q > n) q = 2 * n - q; const i = Math.min(n - 1, Math.floor(q)), f = q - i; return [o.path[i][0] + (o.path[i + 1][0] - o.path[i][0]) * f, o.path[i][1] + (o.path[i + 1][1] - o.path[i][1]) * f]; };
  const place = () => { let best = [0, 0], far = -1; for (let i = 0; i < 8; i++) { const p = [between(34, W - 34), between(64, H - 34)], d = Math.min(Math.hypot(p[0] - x, p[1] - y), 230); if (d > far) { far = d; best = p; } } star = best; };
  return {
    press(px, py) { to = [px, py]; }, move(px, py) { to = [px, py]; },
    step(dt) {
      let dx = +k.keys.has('right') - +k.keys.has('left'), dy = +k.keys.has('down') - +k.keys.has('up'), v = FAST; if (dx || dy) { to = null; const l = Math.hypot(dx, dy); dx /= l; dy /= l; } else if (to) { dx = to[0] - x; dy = to[1] - y; const l = Math.hypot(dx, dy); if (l < 3) dx = dy = 0; else { v = Math.min(FAST, l * 12); dx /= l; dy /= l; } }
      if (Math.abs(dx) > 0.2) face = Math.sign(dx); x = clamp(x + dx * v * dt, 16, W - 16); y = clamp(y + dy * v * dt, 50, H - 16); safe -= dt; time -= dt; left += dt; while (left > EACH) { left -= EACH; path.push([x, y]); } for (const o of ghosts) o.t += dt / EACH;
      if (time < 3 && Math.floor(time * 2) !== Math.floor((time + dt) * 2)) k.s.tick();
      if (Math.hypot(star[0] - x, star[1] - y) < 26) { taken++; k.add(10 + Math.ceil(Math.max(0, time)) * 3, star[0], star[1]); k.s.good(taken % 8); k.s.robot(); k.burst(star[0], star[1], C.yellow, 20); path.push([x, y]); ghosts.push({ path, t: 0 }); path = [[x, y]]; left = 0; safe = 0.7; time = Math.max(5, 9 - taken * 0.15); place(); if (taken % 5 === 0) { k.s.level(); k.say(`${taken} copies`, W / 2, 200, C.cyan); } }
      if (safe < 0) for (const o of ghosts) { const [a, b] = at(o); if (Math.hypot(a - x, b - y) < 21) { k.s.zap(); k.s.hurt(); k.shake(14); k.burst(x, y, C.cyan, 34); k.over(`${taken} copies of you`); return; } } if (time < 0) { k.s.wrong(); k.over('Too slow for the star'); }
    },
    draw(g) {
      g.fillStyle = '#ffffff08'; for (let i = 0; i < 9; i++) for (let j = 1; j < 12; j++) if ((i + j) % 2) g.fillRect(i * 40, j * 40, 40, 40); text(g, `${taken} copies`, 14, 22, 16, C.dim, 'left');
      ghosts.forEach((o, i) => { const c = TINTS[i % 6]; g.globalAlpha = i === ghosts.length - 1 ? 0.35 : 0.12; line(g, o.path.filter((_, j) => j % 4 === 0), c, 3); const [a, b] = at(o); g.globalAlpha = safe > 0 && i === ghosts.length - 1 ? 0.45 : 0.95; dot(g, a, b, 15, c); art(g, 'robot', a, b - 1, 22); g.globalAlpha = 1; });
      if (path.length > 4) { g.globalAlpha = 0.25; line(g, path.filter((_, j) => j % 4 === 0), C.cyan, 3); g.globalAlpha = 1; } g.strokeStyle = time < 3 ? C.red : C.yellow; g.lineWidth = 3; g.beginPath(); g.arc(star[0], star[1], 21, -1.57, -1.57 + 6.28 * clamp(time / 9, 0, 1)); g.stroke(); art(g, 'star', star[0], star[1], 25);
      g.save(); g.translate(x, y); if (safe > 0) { g.globalAlpha = 0.3; dot(g, 0, 0, 24, C.white); g.globalAlpha = 1; } g.scale(face, 1); art(g, 'robot', 0, 0, 36); g.restore(); if (!taken) text(g, 'Get the star', W / 2, 300, 18, C.dim);
    },
  };
};
