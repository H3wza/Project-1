// Road Hopper. The way ahead never ends, and it does not wait for you either.
import { C, H, STEP, W, art, between, box, clamp, dot, pick, rnd, text, type Dir, type Game } from '../kit';
const S = 40, N = 9;
interface Lane { k: 'grass' | 'road' | 'water'; v: number; trees: number[]; bolt: number; things: { x: number; w: number; c: string }[]; span: number }
export const road: Game = k => {
  const lanes: Lane[] = []; let x = 4 * S + S / 2, row = 2, fx = x, fr = 2, jump = 1, best = 2, view = 0, face: Dir = 'up', end = 0, wet = false, next: Dir | null = null, started = false, toot = 0;
  const more = () => { const n = lanes.length, hard = Math.min(1, n / 120); let kind: Lane['k'] = n < 4 ? 'grass' : pick(['road', 'road', 'water', 'grass', 'road']); if (lanes.slice(-3).every(l => l.k === kind) && kind !== 'road') kind = kind === 'water' ? 'grass' : 'road'; if (lanes.slice(-5).every(l => l.k === 'road') && kind === 'road') kind = 'grass';
    const l: Lane = { k: kind, v: 0, trees: [], bolt: -1, things: [], span: W + 160 }; if (kind === 'grass') { if (n > 3) for (let i = 0; i < 1 + rnd(3); i++) l.trees.push(rnd(N)); if (n > 3 && Math.random() < 0.35) { const c = rnd(N); if (!l.trees.includes(c)) l.bolt = c; } }
    else { const flip = lanes.at(-1)?.k === kind && lanes.at(-1)!.v > 0 ? -1 : Math.random() < 0.5 && lanes.at(-1)?.k !== kind ? -1 : 1; l.v = flip * between(42 + hard * 25, 78 + hard * 75); const count = kind === 'water' ? 3 : 2 + rnd(2); for (let i = 0; i < count; i++) l.things.push({ x: i * l.span / count + between(0, 36), w: kind === 'water' ? between(92, 130) - hard * 18 : pick([48, 48, 78]), c: pick([C.red, C.cyan, C.yellow, C.orange, C.pink]) }); if (kind === 'water') l.v *= 0.72; } lanes.push(l); };
  while (lanes.length < 18) more(); const at = (t: { x: number }) => t.x - 80;
  const hop = (d: Dir) => { if (end) return; if (jump < 0.7) { next = d; return; } const [dx, dy] = STEP[d], r = row - dy, q = lanes[row].k === 'water' ? x + dx * S : (Math.round((x - S / 2) / S) + dx) * S + S / 2, col = Math.round((q - S / 2) / S); face = d; if (r < Math.max(0, Math.floor(view)) || q < 0 || q > W || (lanes[r].k === 'grass' && lanes[r].trees.includes(col))) { k.s.no(); return; } started = true; fx = x; fr = row; row = r; x = lanes[r].k === 'water' ? q : clamp(col, 0, N - 1) * S + S / 2; jump = 0; k.s.hop(); while (lanes.length < row + 18) more(); if (row > best) { best = row; k.add(1); if ((best - 2) % 25 === 0) { k.s.level(); k.say(`${best - 2} steps`, W / 2, 120, C.cyan); } } };
  const lose = (how: string) => { end = 0.9; wet = how === 'wet'; if (wet) k.s.splash(); else k.s.pow(); k.shake(wet ? 4 : 14); };
  return {
    dir: hop, tap: () => hop('up'), go: () => hop('up'),
    step(dt) {
      for (let r = Math.max(0, Math.floor(view) - 1); r < Math.min(lanes.length, view + 14); r++) { const l = lanes[r]; for (const t of l.things) { t.x += l.v * dt; t.x = ((t.x % l.span) + l.span) % l.span; } } if (end) { if ((end -= dt) <= 0) k.over(`${best - 2} steps`); return; }
      jump = Math.min(1, jump + dt * 8); view = Math.max(view, view + (best - 4.5 - view) * Math.min(1, dt * 3)); if (started) view += dt * Math.min(0.75, 0.22 + best * 0.004); if (next && jump >= 0.7) { const d = next; next = null; hop(d); } const l = lanes[row];
      if (jump >= 0.75) { if (l.k === 'water') { if (l.things.some(t => x > at(t) - 8 && x < at(t) + t.w + 8)) { x += l.v * dt; if (x < -6 || x > W + 6) { lose('wet'); return; } } else { lose('wet'); k.burst(x, H - (row - view) * S - S / 2, C.cyan, 26); return; } } if (l.k === 'grass' && l.bolt === Math.round((x - S / 2) / S)) { l.bolt = -1; k.add(5, x, H - (row - view) * S - S); k.s.coin(); } }
      if (l.k === 'road') { if (l.things.some(t => x + 11 > at(t) && x - 11 < at(t) + t.w)) { lose('hit'); k.burst(x, H - (row - view) * S - S / 2, C.orange, 26); return; } if ((toot -= dt) < 0 && l.things.some(t => { const d = l.v > 0 ? x - at(t) - t.w : at(t) - x; return d > 0 && d < 60; })) { toot = 1.4; k.s.horn(); } } if (row < view - 0.7) { k.s.whoosh(); k.over(`${best - 2} steps`); }
    },
    draw(g) {
      for (let r = Math.floor(view) - 1; r < view + 13; r++) {
        const l = lanes[r], y = H - (r - view + 1) * S; g.fillStyle = !l || l.k === 'grass' ? (r % 2 ? '#2c6b4a' : '#317552') : l.k === 'road' ? '#2a2440' : '#255a9e'; g.fillRect(0, y, W, S + 1); if (!l) continue; if (l.k === 'road' && lanes[r + 1]?.k === 'road') { g.fillStyle = '#ffffff40'; for (let i = 0; i < 9; i++) g.fillRect(i * 42 + 8, y - 1, 20, 2); }
        for (const c of l.trees) { box(g, c * S + 16, y + 20, 8, 16, 2, C.brown); dot(g, c * S + 20, y + 14, 15, '#4fb873'); dot(g, c * S + 15, y + 9, 5, '#7fd99b'); } if (l.bolt >= 0) art(g, 'bolt', l.bolt * S + 20, y + 20, 24);
        for (const t of l.things) { const a = at(t); if (l.k === 'water') { box(g, a, y + 6, t.w, 28, 12, C.brown); g.fillStyle = '#00000025'; for (let i = 18; i < t.w - 10; i += 26) g.fillRect(a + i, y + 11, 14, 3); dot(g, a + t.w - 12, y + 20, 9, '#d9a877'); } else { box(g, a, y + 7, t.w, 26, 7, t.c); box(g, l.v > 0 ? a + t.w - 22 : a + 9, y + 11, 12, 18, 3, '#12203a'); for (const q of [11, 25]) dot(g, l.v > 0 ? a + t.w - 3 : a + 3, y + q + 2, 2.6, '#fff6c9'); } }
      }
      const e = Math.min(1, jump / 0.75), px = jump < 0.75 ? fx + (x - fx) * e : x, pr = fr + (row - fr) * e, py = H - (pr - view) * S - S / 2 - Math.sin(e * Math.PI) * 13; if (!(end && wet)) { g.save(); g.translate(px, py); if (end) g.scale(1.3, 0.35); dot(g, 0, 3, 13, C.white); dot(g, 0, -7, 9, C.white); const [dx, dy] = STEP[face]; box(g, dx * 9 - 4, -9 + dy * 8, 8, 6, 2, C.orange); if (dy >= 0) for (const s of [-1, 1]) dot(g, s * 4 + dx * 3, -9, 1.8, C.bg); box(g, -4, -20, 8, 6, 3, C.red); g.restore(); }
      box(g, 8, 8, 58, 34, 17, '#140c2ecc'); text(g, best - 2, 37, 26, 22, C.white); if (!started) text(g, 'Tap to hop', W / 2, 200, 20);
    },
  };
};
