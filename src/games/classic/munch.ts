// Maze Munch. Every maze is new. A star scares the magnets for a while, and then you can catch them.
import { C, DIRS, STEP, W, art, back, box, dot, hearts, pick, shuffle, text, type Dir, type Game } from '../kit';
export const N = 15, M = 17; const S = 24, TOP = 36;
/** A maze without dead ends, the same on the left and the right. True is a wall. */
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
  let level = 0, lives = 3, wall = maze(), food: number[][] = [], left = 0, want: Dir = 'left', me: Mover, foes: (Mover & { mind: number; out: number })[] = [], brave = 0, chain = 0, wait = 1, mouth = 0, eaten = 0;
  const open = (x: number, y: number) => !wall[y][x], at = (m: Mover) => { const [a, b] = STEP[m.d], p = m.on ? m.p : 0; return [(m.x + a * p) * S + S / 2, TOP + (m.y + b * p) * S + S / 2]; };
  const place = () => { me = { x: 7, y: 13, d: 'left', p: 0, on: false }; want = 'left'; foes = [0, 1, 2].slice(0, level ? 3 : 2).map(i => ({ x: 5 + i * 2, y: 7, d: 'up' as Dir, p: 0, on: false, mind: i, out: i * 2.5 })); wait = 1; brave = 0; };
  const build = () => { wall = maze(); food = wall.map(r => r.map(w => (w ? 0 : 1))); for (const [x, y] of [[1, 1], [13, 1], [1, 15], [13, 15]]) food[y][x] = 2; food[13][7] = 0; left = food.flat().filter(Boolean).length; place(); }; build();
  /** Moves along, and asks for a new way in the middle of every square. */
  const walk = (m: Mover, by: number, ask: () => Dir | null) => { if (!m.on) { const d = ask(); if (!d) return; m.d = d; m.on = true; m.p = 0; } m.p += by; if (m.p < 1) return; m.p -= 1; m.x += STEP[m.d][0]; m.y += STEP[m.d][1]; const d = ask(); if (d) m.d = d; else { m.on = false; m.p = 0; } };
  return {
    dir(d) { want = d; if (me.on && d === back(me.d)) { me.x += STEP[me.d][0]; me.y += STEP[me.d][1]; me.d = d; me.p = 1 - me.p; } },
    step(dt) {
      if ((wait -= dt) > 0) return; brave -= dt; mouth += dt * 9;
      walk(me, dt * 6, () => { const v = food[me.y][me.x]; if (v) { food[me.y][me.x] = 0; left--; k.add(v === 2 ? 50 : 10); if (v === 2) { brave = Math.max(3, 7 - level * 0.5); chain = 0; k.s.power(); } else k.s.eat(eaten++ % 2); } for (const d of [want, me.d]) if (open(me.x + STEP[d][0], me.y + STEP[d][1])) return d; return null; });
      for (const f of foes) {
        if ((f.out -= dt) > 0) continue;
        walk(f, dt * (brave > 0 ? 3 : Math.min(5.6, 4.3 + level * 0.25)), () => {
          const ways = DIRS.filter(d => open(f.x + STEP[d][0], f.y + STEP[d][1])), on = ways.filter(d => d !== back(f.d)), list = on.length ? on : ways, [mx, my] = STEP[me.d], tx = me.x + (f.mind === 1 ? mx * 4 : 0), ty = me.y + (f.mind === 1 ? my * 4 : 0);
          if (Math.random() < (f.mind === 2 ? 0.45 : 0.15)) return pick(list); const far = (d: Dir) => (f.x + STEP[d][0] - tx) ** 2 + (f.y + STEP[d][1] - ty) ** 2; return list.reduce((a, b) => (brave > 0 === far(b) > far(a) ? b : a));
        });
        const [a, b] = at(f), [c, d] = at(me); if (Math.hypot(a - c, b - d) > 15) continue;
        if (brave > 0) { chain++; k.add(100 * 2 ** chain, a, b); k.s.gold(); k.burst(a, b, C.blue, 18); Object.assign(f, { x: 7, y: 7, on: false, p: 0, out: 2.5 }); }
        else { lives--; k.s.hurt(); k.shake(12); k.burst(c, d, C.cyan, 24); if (lives) place(); else k.over(`Maze ${level + 1}`); return; }
      }
      if (!left) { level++; k.add(200); k.s.level(); k.say(`Maze ${level + 1}`, W / 2, 230, C.cyan); if (level % 3 === 0) lives = Math.min(5, lives + 1); build(); }
    },
    draw(g) {
      text(g, `Maze ${level + 1}`, 14, 17, 16, C.dim, 'left'); hearts(g, lives, W - 16, 16);
      for (let y = 0; y < M; y++) for (let x = 0; x < N; x++) { const X = x * S, Y = TOP + y * S; if (!wall[y][x]) { if (food[y][x] === 1) dot(g, X + 12, Y + 12, 2.6, C.yellow); if (food[y][x] === 2) art(g, 'star', X + 12, Y + 12, 17 + Math.sin(mouth) * 3); continue; } box(g, X + 6, Y + 6, 12, 12, 5, C.purple); if (wall[y][x + 1]) { g.fillStyle = C.purple; g.fillRect(X + 12, Y + 6, S, 12); } if (wall[y + 1]?.[x]) { g.fillStyle = C.purple; g.fillRect(X + 6, Y + 12, 12, S); } }
      for (const f of foes) { const [a, b] = at(f); g.globalAlpha = f.out > 0 ? 0.4 : 1; art(g, brave > 0 && (brave > 1.6 || brave % 0.4 < 0.2) ? 'scared' : 'magnet', a, b, 21); } g.globalAlpha = 1;
      const [x, y] = at(me), a = { right: 0, down: 1.57, left: 3.14, up: -1.57 }[me.d], gap = 0.08 + Math.abs(Math.sin(mouth)) * 0.65; g.fillStyle = C.cyan; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 11, a + gap, a + 6.28 - gap); g.fill(); dot(g, x + Math.cos(a - 1.3) * 6, y + Math.sin(a - 1.3) * 6, 2, C.bg); if (wait > 0) text(g, 'Ready?', W / 2, 460, 18, C.yellow);
    },
  };
};
