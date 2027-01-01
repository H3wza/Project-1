// Stack Up. What hangs over the edge falls off. Three perfect floors in a row make the tower wider again.
import { C, H, RAINBOW, W, box, clamp, text, type Game } from '../kit';
const T = 26, BASE = H - 70;
export const stack: Game = k => {
  const floors = [{ x: W / 2, w: 170 }]; let now = { x: 60, w: 170 }, way = 1, view = 0, chain = 0, glow = 0, scraps: { x: number; y: number; w: number; v: number; c: string; r: number }[] = [], end = 0; const colour = (i: number) => RAINBOW[Math.floor(i / 2) % 8], top = () => BASE - floors.length * T;
  const speed = () => Math.min(330, 140 + floors.length * 4.6);
  return {
    go() {
      if (end) return; const last = floors.at(-1)!, off = now.x - last.x, y = top(), c = colour(floors.length);
      if (Math.abs(off) >= (now.w + last.w) / 2) { scraps.push({ x: now.x, y, w: now.w, v: 0, c, r: way }); end = 0.9; k.s.hurt(); k.shake(10); return; }
      if (Math.abs(off) < 5) { chain++; glow = 0.4; let w = last.w; if (chain >= 3) w = Math.min(170, w + 9); floors.push({ x: last.x, w }); k.add(2 + Math.min(8, chain), last.x, y + view - 12); k.s.perfect(chain); k.burst(last.x - w / 2, y + view, C.white, 6); k.burst(last.x + w / 2, y + view, C.white, 6); }
      else { chain = 0; const a = Math.max(now.x - now.w / 2, last.x - last.w / 2), b = Math.min(now.x + now.w / 2, last.x + last.w / 2); floors.push({ x: (a + b) / 2, w: b - a }); scraps.push({ x: off > 0 ? b + off / 2 : a + off / 2, y, w: Math.abs(off), v: 0, c, r: Math.sign(off) }); k.add(1); k.s.land(); k.s.slice(); k.shake(3); }
      const l = floors.at(-1)!; way = floors.length % 2 ? 1 : -1; now = { x: way > 0 ? -l.w / 2 : W + l.w / 2, w: l.w }; if (floors.length % 10 === 1) { k.s.level(); k.say(`${floors.length - 1} floors`, W / 2, 150, C.cyan); }
    },
    step(dt) { glow -= dt; for (const s of scraps) { s.v += 900 * dt; s.y += s.v * dt; s.x += s.r * 40 * dt; } scraps = scraps.filter(s => s.y + view < H + 60); const want = Math.max(0, (floors.length - 8) * T); view += (want - view) * Math.min(1, dt * 6); if (end) { if ((end -= dt) <= 0) k.over(`${floors.length - 1} floors`); return; } now.x += way * speed() * dt; if (now.x > W - now.w / 2 + 40) way = -1; if (now.x < now.w / 2 - 40) way = 1; },
    draw(g) {
      const h = clamp(floors.length / 60, 0, 1), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, h > 0.5 ? '#0c0719' : '#2b1a5a'); s.addColorStop(1, h > 0.5 ? '#2b1a5a' : '#7a3f7e'); g.fillStyle = s; g.fillRect(0, 0, W, H); const slab = (x: number, y: number, w: number, c: string) => { box(g, x - w / 2, y, w, T - 1, 3, c); g.fillStyle = '#ffffff40'; g.fillRect(x - w / 2 + 2, y + 2, Math.max(0, w - 4), 3); g.fillStyle = '#0000002a'; g.fillRect(x - w / 2, y + T - 7, w, 6); if (w > 40) { g.fillStyle = '#ffeec2'; for (let q = x - w / 2 + 12; q < x + w / 2 - 12; q += 20) g.fillRect(q, y + 9, 7, 7); } };
      g.fillStyle = '#241640'; g.fillRect(0, BASE + view, W, H); floors.forEach((f, i) => { const y = BASE - i * T + view; if (y < H && y > -T) slab(f.x, y - (i ? 0 : 0), f.w, colour(i)); }); for (const q of scraps) slab(q.x, q.y + view, q.w, q.c); if (!end) slab(now.x, top() + view, now.w, colour(floors.length)); if (glow > 0) { const f = floors.at(-1)!; g.globalAlpha = glow; box(g, f.x - f.w / 2 - 6, BASE - (floors.length - 1) * T + view - 4, f.w + 12, T + 7, 6, C.white); g.globalAlpha = 1; } text(g, floors.length - 1, W / 2, 56, 52, '#ffffffdd');
    },
  };
};
