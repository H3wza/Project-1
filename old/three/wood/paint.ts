// The painted surfaces that only The Workshop uses. Like everywhere else, they are drawn at start-up, so there are no picture files.
import * as T from 'three';
import type { Season } from '../../lib/season';
import { dice } from '../textures';

const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const done = (c: HTMLCanvasElement, x = 1, y = 1) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return t; };

/** Old bricks under many coats of white paint. One sheet covers 1.2 by 0.8 metres. */
export function limewash() {
  const [c, g] = sheet(512, 512), r = dice(63), across = 5, down = 10, w = 512 / across, h = 512 / down;
  g.fillStyle = '#ddd0ba'; g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < down; j++) for (let i = -1; i < across; i++) {
    const x = i * w + (j % 2 ? w / 2 : 0) + w * (j % 2 ? 0 : 1), tone = 88 + r() * 4;
    for (const at of [x, x - 512]) { g.fillStyle = `hsl(${36 + r() * 6} ${30 + r() * 10}% ${tone}%)`; g.beginPath(); g.roundRect(at + 2, j * h + 2, w - 4, h - 4, 5); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(at + 6, j * h + 3); g.lineTo(at + w - 6, j * h + 3); g.stroke(); }
  }
  for (let i = 0; i < 260; i++) { g.globalAlpha = 0.03 + r() * 0.05; g.fillStyle = r() > 0.5 ? '#fff' : '#b7a487'; g.beginPath(); g.ellipse(r() * 512, r() * 512, 6 + r() * 34, 3 + r() * 9, 0, 0, 7); g.fill(); }
  return done(c, 1 / 1.2, 1 / 0.8);
}

/** What you see through the window: the roofs of the town, a church, and a wide sky. */
export function rooftops(night: boolean, season: Season) {
  const [c, g] = sheet(1024, 820), r = dice(19), snowy = season === 'winter', s = g.createLinearGradient(0, 0, 0, 640);
  (night ? ['#0d1730', '#21355a', '#4a5f86'] : ['#8fc0dc', '#c9e0e6', '#fdf0d6']).forEach((x, i) => s.addColorStop(i / 2, x)); g.fillStyle = s; g.fillRect(0, 0, 1024, 820);
  if (night) { for (let i = 0; i < 90; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillStyle = '#fff'; g.beginPath(); g.arc(r() * 1024, r() * 330, 0.8 + r() * 1.3, 0, 7); g.fill(); } g.globalAlpha = 1; }
  else for (let i = 0; i < 5; i++) { const x = r() * 1024, y = 90 + r() * 210; for (let k = 0; k < 14; k++) { const q = 26 + r() * 40, px = x + (r() - 0.5) * 210, py = y - r() * 26, a = g.createRadialGradient(px, py, 0, px, py, q); a.addColorStop(0, '#ffffff66'); a.addColorStop(1, '#ffffff00'); g.fillStyle = a; g.fillRect(px - q, py - q, q * 2, q * 2); } }
  const lit = night ? '#ffcf82' : '#6f7f8c', row = (base: number, size: number, wall: string[], roof: string[], cap: string) => {
    for (let x = -60 - r() * 40; x < 1040;) {
      const w = size * (0.9 + r() * 0.7), h = size * (0.55 + r() * 0.45), top = base - h, rise = size * (0.42 + r() * 0.2), k = Math.floor(r() * wall.length);
      g.fillStyle = wall[k]; g.fillRect(x, top, w, 820 - top); g.fillRect(x + w * 0.7, top - rise * 0.95, size * 0.17, rise); g.fillStyle = roof[k % roof.length]; g.beginPath(); g.moveTo(x - 7, top + 3); g.lineTo(x + w * 0.16, top - rise); g.lineTo(x + w * 0.84, top - rise); g.lineTo(x + w + 7, top + 3); g.fill();
      if (snowy) { g.fillStyle = cap; g.beginPath(); g.moveTo(x - 7, top + 1); g.lineTo(x + w * 0.16, top - rise - 4); g.lineTo(x + w * 0.84, top - rise - 4); g.lineTo(x + w + 7, top + 1); g.quadraticCurveTo(x + w * 0.75, top - 7, x + w * 0.5, top - 3); g.quadraticCurveTo(x + w * 0.25, top - 8, x - 7, top + 1); g.fill(); g.fillRect(x + w * 0.7 - 2, top - rise * 0.95 - 5, size * 0.17 + 4, 6); }
      for (const p of [0.24, 0.62]) { g.fillStyle = !night || r() > 0.45 ? lit : '#1d2740'; g.fillRect(x + w * p, top + h * 0.24, size * 0.17, size * 0.23); } x += w + 2 + r() * 12;
    }
  };
  // a church far away
  g.fillStyle = night ? '#2c3d5f' : '#a9b7bd'; g.fillRect(238, 330, 60, 170); g.beginPath(); g.moveTo(232, 334); g.lineTo(271, 176); g.lineTo(310, 334); g.fill();
  row(470, 66, night ? ['#2b3a59', '#313f5e'] : ['#b7a89c', '#c2b29f'], night ? ['#26334f'] : ['#8b97a0', '#95a0a7'], night ? '#6c7fa3' : '#eef3f5');
  row(600, 104, night ? ['#2a2f45', '#33303f', '#252c42'] : ['#b98a72', '#cdb796', '#a8785f'], night ? ['#1b2237', '#20283e'] : ['#66727c', '#74808a'], night ? '#7e90b2' : '#f8fbfc');
  const haze = g.createLinearGradient(0, 420, 0, 820); haze.addColorStop(0, night ? '#4a5f8600' : '#fdf0d600'); haze.addColorStop(1, night ? '#1a2540aa' : '#fdf0d688'); g.fillStyle = haze; g.fillRect(0, 420, 1024, 400); return done(c);
}

/** The pencil drawing of the birdhouse, on squared paper. */
export function plan() {
  const [c, g] = sheet(768, 560), r = dice(3); g.fillStyle = '#f3e8d1'; g.fillRect(0, 0, 768, 560); g.strokeStyle = '#cdb88f66'; g.lineWidth = 1; for (let i = 24; i < 768; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 560); g.stroke(); if (i < 560) { g.beginPath(); g.moveTo(0, i); g.lineTo(768, i); g.stroke(); } }
  g.strokeStyle = '#4b4540'; g.lineWidth = 4; g.lineJoin = 'round'; g.lineCap = 'round';
  const line = (...p: number[]) => { for (let k = 0; k < 2; k++) { g.globalAlpha = k ? 0.4 : 0.9; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] + (k ? r() * 3 : 0), p[i + 1] + (k ? r() * 3 : 0)); g.stroke(); } g.globalAlpha = 1; };
  line(150, 440, 150, 240, 250, 150, 350, 240, 350, 440, 150, 440); line(122, 262, 250, 144, 378, 262); line(130, 440, 370, 440, 370, 458, 130, 458, 130, 440); g.beginPath(); g.arc(250, 268, 32, 0, 7); g.stroke(); line(250, 342, 250, 356); g.beginPath(); g.arc(250, 338, 7, 0, 7); g.stroke();
  line(490, 440, 490, 230, 620, 230, 620, 440, 490, 440); line(474, 246, 474, 158, 636, 158, 636, 246, 474, 246); g.lineWidth = 2; line(150, 500, 350, 500); line(150, 490, 150, 510); line(350, 490, 350, 510); line(490, 500, 620, 500); line(490, 490, 490, 510); line(620, 490, 620, 510);
  g.fillStyle = '#4b4540'; g.font = '600 30px "Familjen Grotesk", sans-serif'; g.textAlign = 'center'; g.fillText('20 cm', 250, 538); g.fillText('14 cm', 555, 538); g.font = '700 40px "Familjen Grotesk", sans-serif'; g.fillText('Birdhouse', 384, 78); return done(c);
}
