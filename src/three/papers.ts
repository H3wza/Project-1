// The papers of The Ribbon Room, painted at start-up: wallpaper, gift wraps, and the roofs outside its window.
import * as T from 'three';
import { dice } from './textures';

/** The colours of the shop. Everything in it is one of these, or wood. */
export const RED = '#8f1f2b', DEEP = '#64131f', CREAM = '#f3e6cd', GOLD = '#c9983f', ROSE = '#cf8583', BLUSH = '#e8c1b2';

const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const finish = (c: HTMLCanvasElement, x: number, y: number, colour = true) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = 4; if (colour) t.colorSpace = T.SRGBColorSpace; return t; };

/** Cream wallpaper with soft stripes, a hair apart in colour, so it stays calm behind everything. Three stripes to the metre. */
export function wallpaper() {
  const [c, g] = sheet(256, 32); g.fillStyle = '#f7ecdb'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#f0dfca'; g.fillRect(0, 0, 118, 32); g.fillStyle = '#dfbd8d'; for (const x of [0, 115]) g.fillRect(x, 0, 3, 32);
  return finish(c, 3, 1);
}
export type Wrap = 'stripe' | 'dots' | 'stars' | 'check' | 'lines';
/** One gift wrap: a pattern of `ink` on `paper`. */
export function wrap(kind: Wrap, paper: string, ink: string, x = 2, y = 2) {
  const S = 128, [c, g] = sheet(S, S); g.fillStyle = paper; g.fillRect(0, 0, S, S); g.fillStyle = g.strokeStyle = ink;
  const star = (cx: number, cy: number, r: number) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.fill(); }, dot = (cx: number, cy: number, r: number) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
  if (kind === 'stripe') { g.lineWidth = 23; for (const o of [-S, 0, S]) for (const k of [0, 64]) { g.beginPath(); g.moveTo(o + k - 10, S + 10); g.lineTo(o + k + S + 10, -10); g.stroke(); } }
  if (kind === 'dots') { dot(32, 32, 11); dot(96, 96, 11); }
  if (kind === 'stars') { star(32, 34, 17); star(96, 98, 17); dot(96, 32, 3.5); dot(32, 96, 3.5); }
  if (kind === 'check') { g.globalAlpha = 0.5; g.fillRect(0, 0, 64, S); g.fillRect(0, 0, S, 64); }
  if (kind === 'lines') { g.fillRect(14, 0, 9, S); g.fillRect(78, 0, 9, S); }
  return finish(c, x, y);
}
/** Oak laid in a zigzag. */
export function zigzag(seed: number, light: string, dark: string, x: number, y: number) {
  const S = 512, [c, g] = sheet(S, S), r = dice(seed), L = S / 4, B = S / 16; g.fillStyle = dark; g.fillRect(0, 0, S, S);
  const board = (cx: number, cy: number, turn: number) => { g.save(); g.translate(cx, cy); g.rotate(turn); const w = L * Math.SQRT2 * 0.995, h = B * Math.SQRT2 * 0.94; g.fillStyle = light; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = r() * 0.26; g.fillStyle = r() > 0.45 ? dark : '#fff1d8'; g.fillRect(-w / 2, -h / 2, w, h); g.globalAlpha = 0.16; g.strokeStyle = dark; g.lineWidth = 1; for (let i = 0; i < 5; i++) { const q = (r() - 0.5) * h; g.beginPath(); g.moveTo(-w / 2, q); g.quadraticCurveTo(0, q + (r() - 0.5) * 7, w / 2, q); g.stroke(); } g.restore(); };
  for (let col = -1; col <= 4; col++) for (let i = -4; i < 12; i++) { const s0 = r; void s0; board(col * L + L / 2, i * B * 2 + (col % 2 ? 0 : 0) + B, (col & 1 ? 1 : -1) * Math.PI / 4); }
  return finish(c, x, y);
}
/** Roofs across the street: how solid it is, which windows are lit, and the stars, each in its own colour of the picture. */
export function roofs() {
  const [c, g] = sheet(512, 512), r = dice(31); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#00f'; for (let i = 0; i < 46; i++) { g.globalAlpha = 0.35 + r() * 0.65; g.beginPath(); g.arc(r() * 512, r() * 270, 0.8 + r() * 1.3, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  const house = (x: number, w: number, top: number, shade: string, lit: boolean) => { g.fillStyle = shade; g.beginPath(); g.moveTo(x - 6, top + w * 0.42); g.lineTo(x + w / 2, top); g.lineTo(x + w + 6, top + w * 0.42); g.lineTo(x + w, top + w * 0.42); g.lineTo(x + w, 512); g.lineTo(x, 512); g.lineTo(x, top + w * 0.42); g.fill(); g.fillRect(x + w * 0.68, top - 12, w * 0.15, w * 0.4); if (lit) { g.fillStyle = '#ff0'; for (const k of [0.24, 0.62]) for (const j of [0, 1]) if (r() > 0.25) g.fillRect(x + w * k, top + w * 0.6 + j * 58, w * 0.15, 27); } };
  for (let i = 0; i < 6; i++) house(i * 92 - 20, 88, 282 + r() * 34, '#800000', false); for (let i = 0; i < 4; i++) house(i * 140 - 34 + r() * 12, 126, 338 + r() * 34, '#ff0000', true);
  return finish(c, 1, 1, false);
}
