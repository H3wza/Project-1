// Runs one game: it passes on keys and fingers, and adds what all games share, such as sparks, floating points and a shaking screen. It knows nothing about the page, so the tests can play every game with it.
import { C, H, W, clamp, dot, text, type Ctx, type Dir, type Game, type Kit } from './kit';
import type { Sounds } from './sounds';

const DIR: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down' };
const SWIPE = 24;
export type Runner = ReturnType<typeof run>;

export function run(game: Game, s: Sounds, on: { score(n: number): void; over(n: number, note: string): void }, calm = false) {
  let score = 0, done = false, shake = 0, focus: [number, number] | null = null, swiped = false, from = [0, 0], first = [0, 0];
  let bits: { x: number; y: number; vx: number; vy: number; t: number; c: string; r: number }[] = [], words: { w: string; x: number; y: number; t: number; c: string }[] = [];
  const k: Kit = {
    s, keys: new Set(), at: { x: W / 2, y: H * 0.7, down: false }, points: () => score,
    add(n, x, y) { if (done) return; score = Math.max(0, score + n); on.score(score); if (x !== undefined && y !== undefined) k.say(`${n > 0 ? '+' : ''}${n}`, x, y, n > 0 ? C.yellow : C.red); },
    over(note = '') { if (done) return; done = true; on.over(score, note); },
    burst(x, y, c, many = 12) { if (calm) return; for (let i = 0; i < many; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 170; bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.4 + Math.random() * 0.4, c, r: 1.5 + Math.random() * 2.5 }); } if (bits.length > 220) bits = bits.slice(-220); },
    shake(size = 6) { if (!calm) shake = Math.max(shake, size); },
    say(w, x, y, c = C.white) { words.push({ w, x: clamp(x, 30, W - 30), y: clamp(y, 24, H - 10), t: 0.9, c }); },
  };
  const play = game(k);
  /** Walks from the thing that is chosen to the nearest one in this direction. */
  function walk(d: Dir) {
    const all = play.spots!(); if (!all.length) return; const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (!focus) { focus = all[0]; s.tick(); return; } const here = focus, flat = d === 'left' || d === 'right', sign = d === 'left' || d === 'up' ? -1 : 1;
    const ahead = all.map(p => ({ p, far: (flat ? p[0] - here[0] : p[1] - here[1]) * sign, off: Math.abs(flat ? p[1] - here[1] : p[0] - here[0]) })).filter(o => o.far > 4 && o.off <= o.far * 2.2).sort((a, b) => a.far + a.off * 2.5 - b.far - b.off * 2.5)[0];
    focus = ahead?.p ?? all.reduce((a, b) => (dist(b, here) < dist(a, here) ? b : a)); s.tick();
  }
  const put = (x: number, y: number) => { k.at.x = clamp(x, 0, W); k.at.y = clamp(y, 0, H); };
  return {
    get done() { return done; }, get score() { return score; },
    step(dt: number) {
      shake = Math.max(0, shake - dt * 26);
      bits = bits.filter(b => (b.t -= dt) > 0); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt; } words = words.filter(w => (w.t -= dt) > 0);
      if (done) return;
      if (play.aim) { const x = +k.keys.has('right') - +k.keys.has('left'), y = +k.keys.has('down') - +k.keys.has('up'); if (x || y) { put(k.at.x + x * 330 * dt, k.at.y + y * 330 * dt); play.move?.(k.at.x, k.at.y, k.at.down); } }
      play.step?.(dt);
    },
    draw(g: Ctx) {
      g.save(); g.fillStyle = C.bg; g.fillRect(0, 0, W, H); if (shake > 0.3) g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      play.draw(g); g.globalAlpha = 1;
      if (focus && play.spots) { g.strokeStyle = C.white; g.lineWidth = 3; g.setLineDash([6, 5]); g.beginPath(); g.arc(focus[0], focus[1], 21, 0, 7); g.stroke(); g.setLineDash([]); }
      for (const b of bits) { g.globalAlpha = Math.min(1, b.t * 2.5); dot(g, b.x, b.y, b.r, b.c); } for (const w of words) { g.globalAlpha = Math.min(1, w.t * 2.5); text(g, w.w, w.x, w.y - (0.9 - w.t) * 34, 19, w.c); } g.globalAlpha = 1; g.restore();
    },
    down(x: number, y: number) { if (done) return; focus = null; put(x, y); k.at.down = true; swiped = false; from = [x, y]; first = [x, y]; if (play.press) play.press(x, y); else play.go?.(); },
    move(x: number, y: number) {
      if (done) return; put(x, y); play.move?.(k.at.x, k.at.y, k.at.down); if (!k.at.down || !play.dir) return;
      const dx = x - from[0], dy = y - from[1]; if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE) return; swiped = true; from = [x, y]; play.dir(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down', true);
    },
    up(x: number, y: number) { if (!k.at.down) return; k.at.down = false; if (done) return; put(x, y); if (play.lift) play.lift(k.at.x, k.at.y); else play.letgo?.(); if (!swiped && Math.hypot(x - first[0], y - first[1]) < SWIPE) play.tap?.(x, y); },
    /** Returns true when the game used this key, so the page does not. */
    key(code: string, key: string, repeat = false) {
      if (done) return false; if (!repeat && play.type?.(key)) return true; const d = DIR[code];
      if (d) { k.keys.add(d); if (play.spots) walk(d); else if (!repeat) play.dir?.(d, false); return true; }
      if (code !== 'Space' && code !== 'Enter') return false; if (repeat) return true; k.keys.add('go');
      if (play.spots) { if (!focus) walk('down'); else { const [x, y] = focus; k.at.x = x; k.at.y = y; play.press?.(x, y); play.lift?.(x, y); play.tap?.(x, y); } }
      else if (play.aim) { k.at.down = true; play.press?.(k.at.x, k.at.y); } else if (play.go) play.go(); else play.press?.(k.at.x, k.at.y);
      return true;
    },
    keyup(code: string) { const d = DIR[code]; if (d) k.keys.delete(d); if (code !== 'Space' && code !== 'Enter') return; k.keys.delete('go'); if (done) return; if (play.aim) { k.at.down = false; play.lift?.(k.at.x, k.at.y); } else if (!play.spots) play.letgo?.(); },
    /** Nothing is held down any more, such as when the game is paused. */
    rest() { k.keys.clear(); if (k.at.down) { k.at.down = false; if (!done) { if (play.lift) play.lift(k.at.x, k.at.y); else play.letgo?.(); } } },
  };
}
