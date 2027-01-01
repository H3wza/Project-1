// Fresh Paint. You push a paint roller through a studio and colour the whole floor. Wet sponges wander after you, and now and then they wipe a tile clean.
// A bucket splashes everything around you, and sponges that get splashed stand still for a while. Every floor plan is new.
import { DIRS, STEP, W, art, back, box, dot, hearts, line, pick, shuffle, text, type Dir, type Game } from '../kit';
export const N = 15, M = 17; const S = 24, TOP = 36, INK = '#3d2c49';
/** How much of the floor has to be painted. The last few tiles may stay bare, because hunting for them is no fun. */
export const ENOUGH = 0.95;
const PAINTS = ['#e8694a', '#2f9c95', '#e3a32c', '#6a78c9', '#c65a8a', '#5fa04e'];
/** A floor plan without dead ends, the same on the left and the right. True is a wall. */
export function maze(): boolean[][] {
  const wall = Array.from({ length: M }, (_, y) => Array.from({ length: N }, (_, x) => !x || !y || x === N - 1 || y === M - 1 || (x % 2 === 0 && y % 2 === 0)));
  const exits = (x: number, y: number) => DIRS.filter(d => !wall[y + STEP[d][1]][x + STEP[d][0]]).length;
  const whole = () => { const seen = new Set([N + 1]), todo = [[1, 1]]; while (todo.length) { const [x, y] = todo.pop()!; for (const d of DIRS) { const a = x + STEP[d][0], b = y + STEP[d][1]; if (!wall[b][a] && !seen.has(b * N + a)) { seen.add(b * N + a); todo.push([a, b]); } } } return seen.size === wall.flat().filter(w => !w).length; };
  const gaps: [number, number][] = []; for (let y = 1; y < M - 1; y++) for (let x = 1; x <= N >> 1; x++) if (x % 2 !== y % 2) gaps.push([x, y]);
  for (const [x, y] of shuffle(gaps).slice(0, 46)) { const twin = N - 1 - x; wall[y][x] = wall[y][twin] = true; const ends = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1], [twin - 1, y], [twin + 1, y]].filter(([a, b]) => a % 2 && b % 2); if (ends.some(([a, b]) => !wall[b][a] && exits(a, b) < 2) || !whole()) wall[y][x] = wall[y][twin] = false; }
  return wall;
}
interface Mover { x: number; y: number; d: Dir; p: number; on: boolean }
export const munch: Game = k => {
  let level = 0, lives = 3, wall = maze(), wet: number[][] = [], tiles = 0, done = 0, want: Dir = 'left', me: Mover, foes: (Mover & { mind: number; out: number; stuck: number })[] = [], buckets: [number, number][] = [], wait = 1, roll = 0, streak = 0;
  const open = (x: number, y: number) => !wall[y]?.[x] && x >= 0 && x < N && y >= 0 && y < M, at = (m: Mover) => { const [a, b] = STEP[m.d], p = m.on ? m.p : 0; return [(m.x + a * p) * S + S / 2, TOP + (m.y + b * p) * S + S / 2]; }, hue = () => PAINTS[level % PAINTS.length];
  const place = () => { me = { x: 7, y: 15, d: 'left', p: 0, on: false }; want = 'left'; foes = [0, 1, 2].slice(0, level > 1 ? 3 : 2).map(i => ({ x: 3 + i * 4, y: 1, d: 'down' as Dir, p: 0, on: false, mind: i, out: i * 2, stuck: 0 })); wait = 1; };
  /** 0 is bare, 1 is painted, 2 was painted once and is wiped clean. Painting a wiped tile again gives less. */
  const paint = (x: number, y: number) => { const v = wet[y][x]; if (v === 1) return; wet[y][x] = 1; done++; k.add(v ? 2 : 10); };
  const build = () => { wall = maze(); wet = wall.map(r => r.map(() => 0)); tiles = wall.flat().filter(w => !w).length; done = 0; buckets = [[1, 5], [13, 5], [1, 11], [13, 11]]; place(); }; build();
  /** Moves along, and asks for a new way in the middle of every square. */
  const walk = (m: Mover, by: number, ask: () => Dir | null) => { if (!m.on) { const d = ask(); if (!d) return; m.d = d; m.on = true; m.p = 0; } m.p += by; if (m.p < 1) return; m.p -= 1; m.x += STEP[m.d][0]; m.y += STEP[m.d][1]; const d = ask(); if (d) m.d = d; else { m.on = false; m.p = 0; } };
  const splash = (x: number, y: number) => {
    k.s.splash(); k.shake(5); for (let b = y - 2; b <= y + 2; b++) for (let a = x - 2; a <= x + 2; a++) if (Math.abs(a - x) + Math.abs(b - y) < 4 && open(a, b)) { paint(a, b); k.burst(a * S + S / 2, TOP + b * S + S / 2, hue(), 3); }
    for (const f of foes) if (Math.abs(f.x - x) + Math.abs(f.y - y) < 6) { if (f.stuck <= 0) k.add(100, f.x * S + S / 2, TOP + f.y * S); f.stuck = Math.max(3, 5 - level * 0.3); }
  };
  return {
    dir(d) { want = d; if (me.on && d === back(me.d)) { me.x += STEP[me.d][0]; me.y += STEP[me.d][1]; me.d = d; me.p = 1 - me.p; } },
    step(dt) {
      if ((wait -= dt) > 0) return; if (me.on) roll += dt * 9;
      walk(me, dt * 6, () => {
        if (wet[me.y][me.x] !== 1) { paint(me.x, me.y); k.s.roll(streak = (streak + 1) % 8); }
        const b = buckets.findIndex(([a, c]) => a === me.x && c === me.y); if (b >= 0) { buckets.splice(b, 1); splash(me.x, me.y); }
        for (const d of [want, me.d]) if (open(me.x + STEP[d][0], me.y + STEP[d][1])) return d; return null;
      });
      for (const f of foes) {
        if ((f.out -= dt) > 0) continue; if (f.stuck > 0) { f.stuck -= dt; continue; }
        walk(f, dt * Math.min(5.2, 3.3 + level * 0.3), () => {
          if (wet[f.y][f.x] === 1 && Math.random() < 0.07) { wet[f.y][f.x] = 2; done--; k.s.wipe(); }
          const ways = DIRS.filter(d => open(f.x + STEP[d][0], f.y + STEP[d][1])), on = ways.filter(d => d !== back(f.d)), list = on.length ? on : ways;
          // One follows you, one cuts you off, and one mostly wanders.
          const [mx, my] = STEP[me.d], tx = me.x + (f.mind === 1 ? mx * 4 : 0), ty = me.y + (f.mind === 1 ? my * 4 : 0), far = (d: Dir) => (f.x + STEP[d][0] - tx) ** 2 + (f.y + STEP[d][1] - ty) ** 2;
          return Math.random() < (f.mind === 2 ? 0.6 : 0.28) ? pick(list) : list.reduce((a, b) => (far(b) < far(a) ? b : a));
        });
        const [a, b] = at(f), [c, d] = at(me); if (f.stuck > 0 || Math.hypot(a - c, b - d) > 13) continue;
        lives--; k.s.hurt(); k.shake(10); k.burst(c, d, '#8fd3f0', 24); if (lives) place(); else k.over(`Floor ${level + 1}`); return;
      }
      if (done >= tiles * ENOUGH) { level++; k.add(250); k.s.level(); k.say(`Floor ${level + 1}`, W / 2, 230, INK); if (level % 3 === 0) lives = Math.min(5, lives + 1); build(); }
    },
    draw(g) {
      const c = hue(); g.fillStyle = '#cdb694'; g.fillRect(-20, -20, 400, 520); box(g, 0, TOP, N * S, M * S, 4, '#f4ead6');
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) {
        const X = x * S, Y = TOP + y * S;
        if (!wall[y][x]) { if (wet[y][x] === 1) { g.fillStyle = c; g.fillRect(X, Y, S, S); g.fillStyle = '#ffffff26'; g.fillRect(X + (x * 7 + y * 5) % 15, Y + 4, 3, S - 8); } else { g.fillStyle = '#e2d3b6'; g.fillRect(X + S - 1, Y, 1, S); g.fillRect(X, Y + S - 1, S, 1); if (wet[y][x] === 2) { g.globalAlpha = 0.3; dot(g, X + 9, Y + 10, 4, c); dot(g, X + 16, Y + 15, 3, c); g.globalAlpha = 1; } } continue; }
        // walls are low wooden benches, seen from above with their front side showing
        g.fillStyle = '#8a5f3c'; g.fillRect(X, Y, S, S); if (!wall[y + 1]?.[x]) { g.fillStyle = '#5e3c22'; g.fillRect(X, Y + S - 7, S, 7); } g.fillStyle = '#a87a50'; g.fillRect(X, Y, S, 2); if ((x + y) % 2) g.fillRect(X + 5, Y + 9, 12, 2);
      }
      for (const [x, y] of buckets) art(g, 'bucket', x * S + S / 2, TOP + y * S + S / 2, 21);
      for (const f of foes) { const [a, b] = at(f); g.globalAlpha = f.out > 0 ? 0.4 : 1; art(g, 'sponge', a, b, 21); if (f.stuck > 0) { g.globalAlpha = f.stuck < 1 && f.stuck % 0.3 < 0.15 ? 0.3 : 0.9; dot(g, a, b - 2, 8, c); dot(g, a - 6, b + 5, 4, c); dot(g, a + 6, b + 5, 4, c); } g.globalAlpha = 1; }
      // the roller: a fat sleeve across the way you go, with its handle behind it
      const [x, y] = at(me), [dx, dy] = STEP[me.d], px = -dy, py = dx; line(g, [[x - dx * 11, y - dy * 11], [x - dx * 2, y - dy * 2]], INK, 5); line(g, [[x + dx * 4 - px * 8, y + dy * 4 - py * 8], [x + dx * 4 + px * 8, y + dy * 4 + py * 8]], INK, 12); line(g, [[x + dx * 4 - px * 7, y + dy * 4 - py * 7], [x + dx * 4 + px * 7, y + dy * 4 + py * 7]], '#fffaf0', 8); const s = Math.sin(roll) * 6; line(g, [[x + dx * 4 + px * s - dx * 2, y + dy * 4 + py * s - dy * 2], [x + dx * 4 + px * s + dx * 2, y + dy * 4 + py * s + dy * 2]], c, 3);
      text(g, `Floor ${level + 1}`, 14, 18, 16, INK, 'left'); box(g, 96, 12, 150, 12, 6, '#a98f6a'); box(g, 96, 12, 150 * Math.min(1, done / (tiles * ENOUGH)), 12, 6, c); hearts(g, lives, W - 16, 18); if (wait > 0) text(g, 'Ready?', W / 2, 462, 18, INK);
    },
  };
};
