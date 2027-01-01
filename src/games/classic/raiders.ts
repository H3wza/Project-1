// Star Raiders. The fewer there are left, the faster they march.
import { C, H, W, art, box, clamp, dot, hearts, pick, text, type Game } from '../kit';
const SHAPES = [['..#..#..', '.######.', '##.##.##', '########', '#.####.#', '..#..#..'], ['...##...', '..####..', '.######.', '##.##.##', '.######.', '#.#..#.#'], ['.######.', '########', '#..##..#', '########', '..#..#..', '##....##']];
export const raiders: Game = k => {
  let x = W / 2, wave = 0, lives = 3, foes: { x: number; y: number; t: number }[] = [], side = 1, beat = 0, tock = 0, load = 0, safe = 0, triple = 0, ufo: { x: number; v: number } | null = null, nextUfo = 12, shots: { x: number; y: number; vx: number }[] = [], bombs: { x: number; y: number }[] = [], box1: { x: number; y: number } | null = null; const stars = Array.from({ length: 50 }, () => [Math.random() * W, Math.random() * H, Math.random()]);
  const build = () => { foes = []; for (let r = 0; r < Math.min(6, 4 + Math.floor(wave / 2)); r++) for (let c = 0; c < 7; c++) foes.push({ x: 42 + c * 40, y: 62 + r * 32 + Math.min(4, wave) * 10, t: r % 3 }); side = 1; shots = []; bombs = []; }; build();
  const put = (px: number) => { x = clamp(px, 18, W - 18); };
  return {
    move: put, press: put,
    step(dt) {
      const d = +k.keys.has('right') - +k.keys.has('left'); if (d) put(x + d * 300 * dt); safe -= dt; triple -= dt; for (const s of stars) { s[1] += (12 + s[2] * 30) * dt; if (s[1] > H) s[1] = 0; }
      if ((load -= dt) < 0) { load = 0.36; for (const vx of triple > 0 ? [-70, 0, 70] : [0]) shots.push({ x, y: H - 52, vx }); k.s.shoot(); }
      if ((beat -= dt) < 0) { beat = clamp(foes.length * 0.021, 0.07, 0.62) * 0.94 ** wave; k.s.march(tock++); if (foes.some(f => (side > 0 ? f.x > W - 24 : f.x < 24))) { side = -side; for (const f of foes) f.y += 13; } else for (const f of foes) f.x += side * 9; if (Math.random() < 0.3 + wave * 0.05 && foes.length) { const f = pick(foes); bombs.push({ x: f.x, y: f.y + 12 }); k.s.enemy(); } }
      if ((nextUfo -= dt) < 0 && !ufo) { const l = Math.random() < 0.5; ufo = { x: l ? -20 : W + 20, v: l ? 85 : -85 }; nextUfo = 16; } if (ufo) { ufo.x += ufo.v * dt; if (Math.random() < dt * 7) k.s.tick(); if (ufo.x < -30 || ufo.x > W + 30) ufo = null; }
      for (const s of shots) { s.y -= 460 * dt; s.x += s.vx * dt; const hit = foes.find(f => Math.abs(f.x - s.x) < 15 && Math.abs(f.y - s.y) < 13); if (hit) { foes = foes.filter(f => f !== hit); s.y = -99; k.add([30, 20, 10][hit.t]); k.s.pow(); k.burst(hit.x, hit.y, [C.pink, C.yellow, C.green][hit.t], 12); } else if (ufo && Math.abs(ufo.x - s.x) < 20 && Math.abs(40 - s.y) < 13) { k.add(150, ufo.x, 50); k.s.gold(); k.burst(ufo.x, 40, C.red, 26); box1 = { x: ufo.x, y: 44 }; ufo = null; s.y = -99; } } shots = shots.filter(s => s.y > 20);
      if (box1) { box1.y += 110 * dt; if (box1.y > H - 60 && box1.y < H - 16 && Math.abs(box1.x - x) < 26) { triple = 10; k.s.power(); k.say('Triple shot', x, H - 80, C.cyan); box1 = null; } else if (box1.y > H) box1 = null; }
      for (const b of bombs) { b.y += (170 + wave * 14) * dt; if (safe < 0 && Math.abs(b.x - x) < 15 && b.y > H - 50 && b.y < H - 20) { b.y = 999; lives--; safe = 2; k.s.boom(); k.shake(14); k.burst(x, H - 36, C.cyan, 30); if (!lives) k.over(`Wave ${wave + 1}`); } } bombs = bombs.filter(b => b.y < H);
      if (foes.some(f => f.y > H - 66)) { k.s.boom(); k.over('They landed'); } if (!foes.length) { wave++; k.add(100); k.s.level(); k.say(`Wave ${wave + 1}`, W / 2, 220, C.cyan); build(); }
    },
    draw(g) {
      for (const [a, b, z] of stars) { g.globalAlpha = 0.2 + z * 0.5; dot(g, a, b, 0.7 + z, C.white); } g.globalAlpha = 1; text(g, `Wave ${wave + 1}`, 14, 17, 16, C.dim, 'left'); hearts(g, lives, W - 16, 16);
      for (const f of foes) { g.fillStyle = [C.pink, C.yellow, C.green][f.t]; SHAPES[f.t].forEach((row, r) => [...row].forEach((q, c) => { if (q === '#') g.fillRect(f.x - 12 + c * 3, f.y - 9 + r * 3 + (tock % 2 && r === 5 ? 1.5 : 0), 3.2, 3.2); })); }
      if (ufo) { box(g, ufo.x - 18, 38, 36, 9, 5, C.red); dot(g, ufo.x, 38, 8, C.white); } if (box1) art(g, 'gift', box1.x, box1.y, 24);
      for (const s of shots) box(g, s.x - 1.5, s.y - 7, 3, 13, 1, C.cyan); for (const b of bombs) box(g, b.x - 2, b.y - 6, 4, 11, 2, C.orange); if (safe < 0 || safe % 0.24 < 0.12) { box(g, x - 16, H - 40, 32, 12, 4, C.cyan); box(g, x - 4, H - 50, 8, 12, 3, C.cyan); box(g, x - 9, H - 30, 18, 4, 2, C.white); } g.fillStyle = C.line; g.fillRect(0, H - 14, W, 2);
    },
  };
};
