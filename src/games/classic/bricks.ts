// Brick Breaker. Some bricks drop something useful: a wider paddle, two more balls, a slower ball, or a heart.
import { C, H, RAINBOW, W, box, clamp, dot, hearts, pick, text, type Game } from '../kit';
interface Ball { x: number; y: number; vx: number; vy: number; stuck?: boolean }
const BW = 41, BH = 18, TOP = 46, PLANS = ['########|########|########|########|########', '#.#.#.#.|.#.#.#.#|#.#.#.#.|.#.#.#.#|#.#.#.#.|.#.#.#.#', '...##...|..####..|.######.|########|.######.|..####..', '##.##.##|##.##.##|22.22.22|##.##.##|##.##.##', '22222222|#......#|#.####.#|#.#22#.#|#.####.#|#......#', '2#2#2#2#|#2#2#2#2|2#2#2#2#|#2#2#2#2|########'];
export const bricks: Game = k => {
  let level = 0, lives = 3, x = W / 2, wide = 0, slow = 0, chain = 0, wall: { x: number; y: number; hp: number; c: string }[] = [], balls: Ball[] = [], gifts: { x: number; y: number; k: 'wide' | 'more' | 'slow' | 'life' }[] = [];
  const serve = () => { balls = [{ x, y: H - 44, vx: 0, vy: 0, stuck: true }]; chain = 0; }, half = () => (wide > 0 ? 52 : 34), speed = () => Math.min(430, 265 + level * 18);
  const build = () => { wall = PLANS[level % PLANS.length].split('|').flatMap((row, r) => [...row].flatMap((q, c) => (q === '.' ? [] : [{ x: 16 + c * BW, y: TOP + r * (BH + 5), hp: q === '2' ? 2 : 1, c: RAINBOW[(r + level) % 8] }]))); gifts = []; serve(); }; build();
  const launch = () => { for (const b of balls) if (b.stuck) { b.stuck = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.7; b.vx = Math.cos(a) * speed(); b.vy = Math.sin(a) * speed(); k.s.paddle(); } };
  return {
    move(px) { x = clamp(px, half(), W - half()); }, press(px) { x = clamp(px, half(), W - half()); }, tap: launch, go: launch, letgo: launch,
    step(dt) {
      const d = +k.keys.has('right') - +k.keys.has('left'); if (d) x = clamp(x + d * 380 * dt, half(), W - half()); wide -= dt; slow -= dt;
      for (const b of balls) {
        if (b.stuck) { b.x = x; continue; }
        for (let i = 0, q = dt * (slow > 0 ? 0.6 : 1) / 3; i < 3; i++) {
          b.x += b.vx * q; b.y += b.vy * q; if (b.x < 7 || b.x > W - 7) { b.x = clamp(b.x, 7, W - 7); b.vx *= -1; k.s.wall(); } if (b.y < 35) { b.y = 35; b.vy = Math.abs(b.vy); k.s.wall(); }
          if (b.vy > 0 && b.y > H - 40 && b.y < H - 22 && Math.abs(b.x - x) < half() + 6) { const a = -Math.PI / 2 + clamp((b.x - x) / half(), -1, 1) * 1.05; b.vx = Math.cos(a) * speed(); b.vy = Math.sin(a) * speed(); b.y = H - 41; chain = 0; k.s.paddle(); }
          const hit = wall.find(o => b.x > o.x - 6 && b.x < o.x + BW - 4 + 6 && b.y > o.y - 6 && b.y < o.y + BH + 6); if (!hit) continue;
          const side = Math.min(Math.abs(b.x - (hit.x - 6)), Math.abs(b.x - (hit.x + BW + 2))), flat = Math.min(Math.abs(b.y - (hit.y - 6)), Math.abs(b.y - (hit.y + BH + 6))); if (side < flat) b.vx = Math.abs(b.vx) * (b.x < hit.x + BW / 2 ? -1 : 1); else b.vy = Math.abs(b.vy) * (b.y < hit.y + BH / 2 ? -1 : 1);
          k.s.brick(chain++); if (--hit.hp) continue; const mx = hit.x + BW / 2, my = hit.y + BH / 2; k.add(10 + Math.min(40, chain * 2)); k.burst(mx, my, hit.c, 9); wall = wall.filter(o => o !== hit); if (Math.random() < 0.14) gifts.push({ x: mx, y: my, k: pick(['wide', 'more', 'slow', 'wide', 'more', 'life']) });
        }
      }
      for (const o of gifts) { o.y += 120 * dt; if (o.y > H - 44 && o.y < H - 18 && Math.abs(o.x - x) < half() + 12) { o.y = 999; k.s.power(); k.add(25); if (o.k === 'wide') wide = 14; if (o.k === 'slow') slow = 9; if (o.k === 'life') lives = Math.min(5, lives + 1); if (o.k === 'more') { const b = balls.find(q => !q.stuck) ?? balls[0]; for (const a of [-0.5, 0.5]) balls.push({ x: b.x, y: b.y, vx: Math.sin(a) * speed(), vy: -Math.cos(a) * speed() }); } k.say({ wide: 'Wider', more: 'More balls', slow: 'Slower', life: 'Extra try' }[o.k], x, H - 70, C.cyan); } } gifts = gifts.filter(o => o.y < H);
      balls = balls.filter(b => b.y < H + 10); if (!balls.length) { lives--; k.s.hurt(); k.shake(10); if (lives) serve(); else k.over(`Level ${level + 1}`); }
      if (!wall.length) { level++; k.add(100); k.s.level(); k.say(`Level ${level + 1}`, W / 2, 240, C.cyan); build(); }
    },
    draw(g) {
      g.fillStyle = C.deep; g.fillRect(0, 0, W, 28); text(g, `Level ${level + 1}`, 14, 15, 16, C.dim, 'left'); hearts(g, lives, W - 16, 15);
      for (const o of wall) { box(g, o.x, o.y, BW - 4, BH, 4, o.c); g.fillStyle = '#ffffff50'; g.fillRect(o.x + 4, o.y + 3, BW - 12, 3); if (o.hp > 1) { g.strokeStyle = C.white; g.lineWidth = 2; g.strokeRect(o.x + 2, o.y + 2, BW - 8, BH - 4); } }
      for (const o of gifts) { box(g, o.x - 13, o.y - 9, 26, 18, 9, { wide: C.cyan, more: C.yellow, slow: C.green, life: C.pink }[o.k]); text(g, { wide: '↔', more: '3', slow: '~', life: '♥' }[o.k], o.x, o.y + 1, 14, C.bg); }
      box(g, x - half(), H - 34, half() * 2, 12, 6, wide > 0 && wide < 2 && wide % 0.3 < 0.15 ? C.white : C.cyan); for (const b of balls) dot(g, b.x, b.y, 7, C.white); if (balls[0]?.stuck) text(g, 'Tap to launch', W / 2, 300, 18, C.dim);
    },
  };
};
