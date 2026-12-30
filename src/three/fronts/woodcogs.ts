// The pieces outside The Workshop: wooden cogs that turn in a round, lit opening, a hammer that taps, the painted name board, and the window display.
import * as T from 'three';

const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const done = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; return t; };

/** A wooden cog: `teeth` around the edge, `arms` between the rim and the middle. Its middle is at zero, and it is `thick` deep. */
export function cog(radius: number, teeth: number, arms: number, thick: number) {
  const s = new T.Shape(), tooth = Math.PI * 2 / teeth, low = radius - 0.06, high = radius + 0.05;
  for (let i = 0; i < teeth; i++) { const a = i * tooth; for (const [k, q] of [[-0.27, low], [-0.17, high], [0.17, high], [0.27, low]]) { const x = Math.cos(a + k * tooth) * q, y = Math.sin(a + k * tooth) * q; if (i || k !== -0.27) s.lineTo(x, y); else s.moveTo(x, y); } } s.closePath();
  const out = low - 0.11 * Math.min(1, radius / 0.6), inn = 0.2 * radius + 0.03, gap = 0.055 * Math.min(1.2, radius / 0.6);
  for (let i = 0; i < arms; i++) { const a = i / arms * Math.PI * 2, b = (i + 1) / arms * Math.PI * 2, o = Math.asin(gap / out), n = Math.asin(Math.min(0.9, gap / inn)), h = new T.Path(); h.absarc(0, 0, out, a + o, b - o, false); h.absarc(0, 0, inn, b - n, a + n, true); h.closePath(); s.holes.push(h); }
  const g = new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, -thick / 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.1, uv.getY(i) * 0.7); return g;
}

/** The name in pale carved letters with a brass line, on an oak board. */
export function nameBoard(text: string, grain: CanvasImageSource) {
  const [c, g] = sheet(1024, 172); g.save(); g.translate(1024, 0); g.rotate(Math.PI / 2); g.drawImage(grain, 0, 0, 172, 1024); g.restore(); g.fillStyle = '#3b241033'; g.fillRect(0, 0, 1024, 172);
  g.strokeStyle = '#2c2f33'; g.lineWidth = 9; g.strokeRect(5, 5, 1014, 162); g.strokeStyle = '#e0b25c'; g.lineWidth = 3; g.strokeRect(19, 19, 986, 134);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 106px "Familjen Grotesk", sans-serif'; g.fillStyle = '#ffe2b0aa'; g.fillText(text, 513, 95); g.fillStyle = '#23262a'; g.fillText(text, 511, 91); return done(c);
}

/** What stands in the shop window: a birdhouse, a stool, a wooden plane and a lamp, in front of warm light. */
export function display() {
  const [c, g] = sheet(780, 640), box = (x: number, y: number, w: number, h: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, shape = (f: string, ...p: number[]) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
  const back = g.createRadialGradient(400, 250, 30, 400, 300, 520); back.addColorStop(0, '#ffe0a0'); back.addColorStop(0.5, '#eeb768'); back.addColorStop(1, '#a56f3a'); g.fillStyle = back; g.fillRect(0, 0, 780, 640);
  // tools on the wall behind, only as soft shapes
  g.globalAlpha = 0.26; box(70, 120, 150, 14, 4, '#4a2c16'); for (let i = 0; i < 4; i++) box(84 + i * 36, 96, 14, 86, 5, '#4a2c16'); shape('#4a2c16', 560, 100, 710, 128, 710, 146, 560, 168); box(530, 96, 34, 76, 14, '#4a2c16'); g.globalAlpha = 1;
  const wood = g.createLinearGradient(0, 560, 0, 640); wood.addColorStop(0, '#9c6a3c'); wood.addColorStop(1, '#6b4325'); g.fillStyle = wood; g.fillRect(0, 556, 780, 84); g.fillStyle = '#c08a52'; g.fillRect(0, 556, 780, 7);
  // the birdhouse
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(190, 566, 118, 12, 0, 0, 7); g.fill(); box(92, 540, 196, 20, 4, '#8a5a32'); shape('#e4c089', 112, 540, 112, 372, 190, 300, 268, 372, 268, 540); g.strokeStyle = '#0000001c'; g.lineWidth = 2; for (const x of [150, 190, 230]) { g.beginPath(); g.moveTo(x, 540); g.lineTo(x, 372 - (39 - Math.abs(x - 190)) * 0.9); g.stroke(); } shape('#3c4147', 82, 386, 190, 282, 298, 386, 284, 404, 190, 314, 96, 404); g.fillStyle = '#2b1a0f'; g.beginPath(); g.arc(190, 408, 27, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#d2a04c'; g.stroke(); box(186, 466, 8, 8, 4, '#d2a04c');
  // the stool
  g.fillStyle = '#0003'; g.beginPath(); g.ellipse(430, 566, 100, 11, 0, 0, 7); g.fill(); shape('#8a5a32', 372, 404, 392, 404, 366, 560, 348, 560); shape('#8a5a32', 488, 404, 468, 404, 494, 560, 512, 560); shape('#7a4e2a', 422, 404, 438, 404, 438, 552, 422, 552); box(362, 484, 136, 11, 4, '#8a5a32'); box(338, 382, 184, 26, 12, '#d9ab6c');
  // the wooden plane, and a lamp with a charcoal shade
  box(566, 508, 170, 50, 8, '#d9b27a'); shape('#c9ced1', 632, 440, 648, 434, 676, 514, 654, 514); box(690, 460, 26, 54, 10, '#5a3520'); g.fillStyle = '#5a3520'; g.beginPath(); g.arc(594, 500, 16, 0, 7); g.fill();
  g.strokeStyle = '#2c2f33'; g.lineWidth = 4; g.beginPath(); g.moveTo(430, 0); g.lineTo(430, 88); g.stroke(); const glow = g.createRadialGradient(430, 150, 0, 430, 150, 170); glow.addColorStop(0, '#fff3cfee'); glow.addColorStop(1, '#fff3cf00'); g.fillStyle = glow; g.fillRect(260, -20, 340, 340); shape('#33373c', 414, 86, 446, 86, 500, 142, 360, 142); g.fillStyle = '#fff6dc'; g.beginPath(); g.arc(430, 144, 15, 0, 7); g.fill(); return done(c);
}

/** The light behind the cogs: brightest in the middle. */
export function lamplight() { const [c, g] = sheet(256, 256), s = g.createRadialGradient(128, 128, 6, 128, 128, 132); s.addColorStop(0, '#fff'); s.addColorStop(0.45, '#e2d3b8'); s.addColorStop(1, '#8a7558'); g.fillStyle = s; g.fillRect(0, 0, 256, 256); return done(c); }
