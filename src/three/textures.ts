// Every surface in the room is painted here at start-up, so there are no picture files to download.
import * as T from 'three';

/** Repeatable random numbers, so the room looks the same on every visit. */
export const dice = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
/** Lets the page breathe between big pieces of work, so nothing freezes while the room is built. */
export const pause = () => new Promise<void>(ok => setTimeout(ok));
const finish = (c: HTMLCanvasElement, colour: boolean, x = 1, y = 1) => {
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); t.anisotropy = colour ? 4 : 1; // sharper colour at an angle is worth its cost, but nobody can see it in the bumps
  if (colour) t.colorSpace = T.SRGBColorSpace;
  return t;
};

/** Wood with the grain running up the sheet. `boards` splits it into planks. */
const FINE = !matchMedia('(pointer:coarse)').matches;
const W = 512, H = 512;
export function wood(seed: number, light: string, dark: string, boards = 1, x = 1, y = 1) {
  const r = dice(seed), [c, g] = sheet(W, H), [b, k] = sheet(W, H);
  g.fillStyle = light; g.fillRect(0, 0, W, H); k.fillStyle = '#999'; k.fillRect(0, 0, W, H);
  const bw = W / boards;
  for (let p = 0; p < boards; p++) {
    g.save(); g.beginPath(); g.rect(p * bw, 0, bw, H); g.clip(); k.save(); k.beginPath(); k.rect(p * bw, 0, bw, H); k.clip();
    g.globalAlpha = r() * 0.28; g.fillStyle = r() > 0.4 ? dark : '#fff'; g.fillRect(p * bw, 0, bw, H);
    const knots = Array.from({ length: Math.round(r() * 1.6) }, () => ({ x: (p + 0.2 + r() * 0.6) * bw, y: 60 + r() * 390, s: 5 + r() * 9 }));
    const wave = r() * 9, amp = 2 + r() * 5;
    for (let i = 0; i < 260 / boards + 26; i++) {
      const x0 = p * bw + r() * bw; g.globalAlpha = 0.05 + r() * 0.2; g.strokeStyle = r() > 0.24 ? dark : '#fff3dc'; g.lineWidth = 0.5 + r() * 1.7;
      g.beginPath();
      for (let yy = 0; yy <= H; yy += FINE ? 16 : 32) {
        let xx = x0 + Math.sin((yy / H) * Math.PI * 2 + wave) * amp;
        for (const n of knots) { const d = xx - n.x, e = Math.exp(-(((yy - n.y) / (n.s * 3)) ** 2)); xx += Math.sign(d || 1) * n.s * 1.5 * e * Math.exp(-Math.abs(d) / (n.s * 3)); }
        if (yy) g.lineTo(xx, yy); else g.moveTo(xx, yy);
      }
      g.stroke(); k.globalAlpha = g.globalAlpha * 1.8; k.strokeStyle = '#000'; k.lineWidth = g.lineWidth; k.beginPath(); k.moveTo(x0, 0); k.lineTo(x0, H); k.stroke(); 
    }
    for (const n of knots) { g.globalAlpha = 0.55; g.fillStyle = dark; g.beginPath(); g.ellipse(n.x, n.y, n.s * 0.7, n.s * 1.3, 0, 0, 7); g.fill(); g.globalAlpha = 0.6; g.lineWidth = 1.5; g.strokeStyle = '#1d0f07'; g.stroke(); }
    g.restore(); k.restore();
    if (boards > 1) { g.globalAlpha = 0.8; g.fillStyle = '#1a0d06'; g.fillRect(p * bw - 1.5, 0, 3, H); k.globalAlpha = 1; k.fillStyle = '#000'; k.fillRect(p * bw - 2.5, 0, 5, H); }
  }
  if (boards > 1) for (let p = 0; p < boards; p++) { const yy = r() * H; g.globalAlpha = 0.7; g.fillStyle = '#1a0d06'; g.fillRect(p * bw, yy, bw, 2.5); k.fillStyle = '#000'; k.fillRect(p * bw, yy - 1, bw, 4); }
  return { map: finish(c, true, x, y), bumpMap: finish(b, false, x, y) };
}

/** Fine speckle for stone and cloth. */
export function speckle(seed: number, size = 256, rough = 0.5) {
  const [c, g] = sheet(size, size), r = dice(seed);
  g.fillStyle = '#8c8c8c'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < size * 14; i++) { const v = Math.round(110 + r() * 110); g.globalAlpha = rough * r(); g.fillStyle = `rgb(${v},${v},${v})`; const s = 1 + r() * (i % 9 ? 2 : 16); g.beginPath(); g.arc(r() * size, r() * size, s, 0, 7); g.fill(); }
  return finish(c, false, 1, 1);
}

/** A woven rug with a border, stripes and diamonds. */
export function rug() {
  const [c, g] = sheet(768, 512), r = dice(4), col = ['#7d2a1e', '#e2c08c', '#2c5547', '#c98a45', '#40231a'];
  const box = (i: number, colour: string) => { g.fillStyle = colour; g.fillRect(i, i, 768 - i * 2, 512 - i * 2); };
  box(0, col[0]); box(26, col[1]); box(34, col[2]); box(62, col[1]); box(70, col[0]);
  for (let x = 0; x < 7; x++) for (const [s, k] of [[58, 4], [44, 1], [31, 2], [15, 3]] as const) { const cx = 114 + x * 90; g.fillStyle = col[k]; g.beginPath(); g.moveTo(cx, 256 - s * 2.5); g.lineTo(cx + s * 0.75, 256); g.lineTo(cx, 256 + s * 2.5); g.lineTo(cx - s * 0.75, 256); g.fill(); }
  for (let x = 40; x < 730; x += 24) for (const y of [48, 464]) { g.fillStyle = col[3]; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 9, y); g.lineTo(x, y + 9); g.lineTo(x - 9, y); g.fill(); }
  for (let y = 0; y < 512; y += 3) { g.globalAlpha = 0.08 + r() * 0.12; g.fillStyle = r() > 0.5 ? '#000' : '#fff'; g.fillRect(0, y, 768, 1.3); }
  return finish(c, true);
}

/** Sky, far mountains and nearer hills for outside the window. */
export function outside(night: boolean) {
  const [c, g] = sheet(1024, 640), r = dice(12), s = g.createLinearGradient(0, 0, 0, 460);
  (night ? ['#0b1524', '#1b2c44', '#41587a'] : ['#7fb2cc', '#c5dde2', '#fbe6c4']).forEach((x, i) => s.addColorStop(i / 2, x));
  g.fillStyle = s; g.fillRect(0, 0, 1024, 640);
  if (night) for (let i = 0; i < 160; i++) { g.globalAlpha = 0.3 + r() * 0.7; g.fillStyle = '#fff'; g.beginPath(); g.arc(r() * 1024, r() * 300, 0.6 + r() * 1.3, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const orb = g.createRadialGradient(660, 130, 8, 660, 130, 150); orb.addColorStop(0, night ? '#fdf6dc' : '#fffbe8'); orb.addColorStop(0.16, night ? '#f3ecd0' : '#fff3c9'); orb.addColorStop(0.2, night ? '#b9c6dc44' : '#fff0c388'); orb.addColorStop(1, '#fff0'); g.fillStyle = orb; g.fillRect(480, 0, 360, 330);
  const ridge = (base: number, high: number, rough: number, colour: string, snow?: string) => {
    const pts: [number, number][] = []; let y = base;
    for (let x = 0; x <= 1024; x += 16) { y += (r() - 0.5) * rough; y += (base - Math.abs(Math.sin(x / 150 + base)) * high - y) * 0.35; pts.push([x, y]); }
    const draw = (d: number) => { g.beginPath(); g.moveTo(0, 640); pts.forEach(([x, yy], i) => g.lineTo(x, yy + (d ? d + (i % 3) * 13 : 0))); g.lineTo(1024, 640); g.fill(); };
    if (snow) { g.fillStyle = snow; draw(0); } g.fillStyle = colour; draw(snow ? 20 : 0);
  };
  ridge(390, 190, 46, night ? '#33465f' : '#8ea4ad', night ? '#8b9bb3' : '#f4f7f6');
  ridge(440, 80, 22, night ? '#20303f' : '#5f7f78'); ridge(520, 26, 6, night ? '#7487a0' : '#eef3f2');
  return finish(c, true);
}

/** Rows of tiles, bricks or paving stones, each a slightly different colour, with dark gaps. */
export function rows(seed: number, colour: string, gap: string, across: number, down: number, x = 1, y = 1, round = 5) {
  const S = FINE ? 512 : 256, r = dice(seed), [c, g] = sheet(S, S), [b, k] = sheet(S, S), w = S / across, h = S / down, e = S / 170;
  g.fillStyle = gap; g.fillRect(0, 0, S, S); k.fillStyle = '#000'; k.fillRect(0, 0, S, S);
  for (let j = 0; j < down; j++) for (let i = -1; i <= across; i++) {
    const at = i * w + (j % 2 ? w / 2 : 0), v = r(), put = (q: CanvasRenderingContext2D, px: number) => { q.beginPath(); q.roundRect(px + e, j * h + e, w - e * 2, h - e * 2, round * S / 512); q.fill(); };
    if (i === across && j % 2 === 0) continue;
    g.fillStyle = colour; put(g, at); g.globalAlpha = v * 0.4; g.fillStyle = r() > 0.55 ? '#fff' : '#000'; put(g, at); g.globalAlpha = 1; k.fillStyle = `hsl(0 0% ${55 + v * 45}%)`; put(k, at);
  }
  return { map: finish(c, true, x, y), bumpMap: finish(b, false, x, y) };
}

/** The sky all the way round, by day or by night. */
export function heaven(night: boolean) {
  const [c, g] = sheet(64, 512), s = g.createLinearGradient(0, 0, 0, 512);
  (night ? ['#050b18', '#0e1c33', '#2a3f5e'] : ['#4f93c9', '#97c4df', '#dcebee']).forEach((x, i) => s.addColorStop(i * 0.46, x)); g.fillStyle = s; g.fillRect(0, 0, 64, 512);
  return finish(c, true);
}
export function moonFace() {
  const [c, g] = sheet(256, 256), s = g.createRadialGradient(128, 128, 40, 128, 128, 128); s.addColorStop(0, '#dfe9ff66'); s.addColorStop(1, '#dfe9ff00'); g.fillStyle = s; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#f6f1de'; g.beginPath(); g.arc(128, 128, 44, 0, 7); g.fill(); g.globalAlpha = 0.13; g.fillStyle = '#6d7488'; for (const [x, y, k] of [[-13, -10, 13], [16, 8, 10], [-5, 21, 8], [14, -20, 6]]) { g.beginPath(); g.arc(128 + x, 128 + y, k, 0, 7); g.fill(); }
  return finish(c, true);
}
/** Soft clouds on a clear sheet. */
export function clouds() {
  const [c, g] = sheet(1024, 256), r = dice(8);
  for (let i = 0; i < 26; i++) { const x = r() * 1024, y = 60 + r() * 130, w = 40 + r() * 90; for (let k = 0; k < 16; k++) { const px = x + (r() - 0.5) * w * 2, py = y - r() * w * 0.32, q = w * (0.16 + r() * 0.24); for (const o of [-1024, 0, 1024]) { const s = g.createRadialGradient(px + o, py, 0, px + o, py, q); s.addColorStop(0, '#ffffff3d'); s.addColorStop(1, '#ffffff00'); g.fillStyle = s; g.fillRect(px + o - q, py - q, q * 2, q * 2); } } }
  return finish(c, true);
}
/** One big soft cloud, lighter on top. */
export function puffs(seed: number) {
  const [c, g] = sheet(512, 360), r = dice(seed);
  for (let i = 0; i < 90; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()), x = 256 + Math.cos(a) * d * 165, y = 200 + Math.sin(a) * d * 78 - (1 - d) * 26, q = (0.34 + r() * 0.5) * (118 - d * 52), s = g.createRadialGradient(x, y, 0, x, y, q); s.addColorStop(0, '#ffffff66'); s.addColorStop(0.5, '#ffffff30'); s.addColorStop(1, '#ffffff00'); g.fillStyle = s; g.fillRect(x - q, y - q, q * 2, q * 2); }
  const l = g.createLinearGradient(0, 70, 0, 310); l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#eef3f8'); l.addColorStop(1, '#b4c4d6'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = l; g.fillRect(0, 0, 512, 360);
  return finish(c, true);
}
/** What you see in a window: soft light from inside, with curtains. */
export function pane() {
  const [c, g] = sheet(128, 160), s = g.createRadialGradient(64, 96, 6, 64, 90, 110); s.addColorStop(0, '#fff'); s.addColorStop(0.55, '#c9c0b2'); s.addColorStop(1, '#6f675e'); g.fillStyle = s; g.fillRect(0, 0, 128, 160);
  for (const m of [0, 1]) for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#0000002e' : '#00000052'; const w = 5, x = i * w; g.fillRect(m ? 128 - x - w : x, 0, w, 160); }
  g.fillStyle = '#0003'; g.fillRect(0, 0, 128, 10); return finish(c, true);
}
/** Snow that has been walked on, with two wheel tracks. */
export function trodden() {
  const [c, g] = sheet(512, 1024), r = dice(6); g.fillStyle = '#eef3f8'; g.fillRect(0, 0, 512, 1024);
  for (let i = 0; i < 1500; i++) { g.globalAlpha = 0.05 + r() * 0.1; g.fillStyle = r() > 0.5 ? '#fff' : '#a9b7c6'; g.beginPath(); g.ellipse(r() * 512, r() * 1024, 4 + r() * 26, 3 + r() * 12, r() * 3, 0, 7); g.fill(); }
  for (const x of [150, 330]) for (let i = 0; i < 420; i++) { g.globalAlpha = 0.1 + r() * 0.16; g.fillStyle = r() > 0.35 ? '#8b949c' : '#6e6a65'; g.beginPath(); g.ellipse(x + (r() - 0.5) * 34, r() * 1024, 3 + r() * 9, 5 + r() * 18, 0, 0, 7); g.fill(); }
  for (let i = 0; i < 22; i++) { g.globalAlpha = 0.34; g.fillStyle = '#8796a6'; g.beginPath(); g.ellipse(236 + (i % 2) * 20, i * 47, 6, 12, 0.1, 0, 7); g.fill(); }
  return finish(c, true);
}

/** A painted name board above a shop. */
export function fascia(text: string, colour: string) {
  const [c, g] = sheet(1024, 164); g.fillStyle = colour; g.fillRect(0, 0, 1024, 164); g.strokeStyle = '#e6c98c'; g.lineWidth = 4; g.strokeRect(12, 12, 1000, 140);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "Familjen Grotesk", sans-serif'; g.fillStyle = '#0006'; g.fillText(text, 515, 91); g.fillStyle = '#f7e7c6'; g.fillText(text, 512, 87);
  return finish(c, true);
}

/** The neon sign of The Spark Shop: thin glowing letters on nothing, so it can be laid over the dark board. */
export function neon(text: string) {
  const [c, g] = sheet(1024, 200); g.clearRect(0, 0, 1024, 200); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '600 100px "Familjen Grotesk", sans-serif';
  g.shadowColor = '#38b6ff'; g.strokeStyle = '#4cbcff'; for (const [blur, w, a] of [[46, 9, 0.5], [22, 8, 0.75], [8, 7, 1]]) { g.shadowBlur = blur; g.lineWidth = w; g.globalAlpha = a; g.strokeText(text, 512, 104); }
  g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 3; g.strokeStyle = '#e4f7ff'; g.strokeText(text, 512, 104); return finish(c, true);
}

/** What stands in the window of The Spark Shop: a small robot, a wave on a screen, two old bulbs and a coil. */
export function wares() {
  const [c, g] = sheet(512, 420); g.clearRect(0, 0, 512, 420); const box = (x: number, y: number, w: number, h: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); }, dot = (x: number, y: number, r: number, f: string) => { g.fillStyle = f; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const glowAt = (x: number, y: number, r: number, f: string) => { const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, f); s.addColorStop(1, f.slice(0, 7) + '00'); g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2); };
  box(0, 0, 512, 420, 0, '#17323ccc'); glowAt(256, 210, 330, '#2f8fb888'); box(0, 372, 512, 48, 0, '#5b3a24');
  g.save(); g.translate(-134, 0);
  glowAt(256, 200, 130, '#7fd8ffaa'); box(212, 232, 88, 140, 40, '#efe9dd'); box(192, 130, 128, 90, 40, '#efe9dd'); box(208, 150, 96, 50, 24, '#10171b'); dot(236, 175, 9, '#a9ecff'); dot(276, 175, 9, '#a9ecff'); dot(256, 290, 13, '#8fe6ff'); box(253, 96, 6, 36, 3, '#c99a4b'); dot(256, 94, 9, '#ffb84f'); box(176, 250, 24, 74, 12, '#d9d2c4'); box(312, 250, 24, 74, 12, '#d9d2c4');
  g.restore(); g.save(); g.translate(192, 0);
  box(28, 262, 122, 110, 14, '#e9dfca'); box(42, 278, 94, 64, 8, '#0d2a2e'); g.strokeStyle = '#8bffd0'; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(48 + i * 2.05, 310 + Math.sin(i * 0.45) * 17); g.stroke(); g.restore();
  for (const x of [398, 462]) { glowAt(x, 288, 62, '#ffc46bcc'); dot(x, 288, 25, '#ffe0a0'); box(x - 13, 312, 26, 60, 5, '#7a4a2a'); } return finish(c, true);
}

/** A carved wooden sign. */
export function sign(text: string) {
  const [c, g] = sheet(1024, 320), w = wood(77, '#7a4a26', '#3a1d0c').map.image as HTMLCanvasElement;
  g.save(); g.translate(1024, 0); g.rotate(Math.PI / 2); g.drawImage(w, 0, 0, 320, 1024); g.restore();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 176px "Familjen Grotesk", sans-serif';
  g.fillStyle = '#1c0c04'; g.fillText(text, 508, 162); g.fillStyle = '#ffe3b3'; g.fillText(text, 512, 167);
  return finish(c, true);
}

/** Soft round glow, for lights and sparks. */
export function halo() {
  const [c, g] = sheet(128, 128), s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  s.addColorStop(0, '#ffffff'); s.addColorStop(0.25, '#ffffff88'); s.addColorStop(0.6, '#ffffff1c'); s.addColorStop(1, '#ffffff00');
  g.fillStyle = s; g.fillRect(0, 0, 128, 128);
  return finish(c, false);
}

/** Fits words on one or two lines, and shortens them if they still do not fit. */
function lines(g: CanvasRenderingContext2D, text: string, wide: number, most: number) {
  const out: string[] = []; let row = ''; for (const w of text.split(/\s+/)) { const next = row ? `${row} ${w}` : w; if (row && g.measureText(next).width > wide) { out.push(row); row = w; } else row = next; } if (row) out.push(row);
  const kept = out.slice(0, most); if (out.length > most) kept[most - 1] += '…'; return kept.map(l => { while (l.length > 2 && g.measureText(l).width > wide) l = l.replace(/.…?$/, '…'); return l; });
}
/** The small label on a stand: the name of the project, and the day it was finished. */
export function card(title: string, below: string) {
  const [c, g] = sheet(512, below ? 256 : 128); g.fillStyle = '#f6ead2'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#b98f55'; g.lineWidth = 6; g.strokeRect(8, 8, 496, c.height - 16);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2e1c12'; g.font = `700 ${below ? 50 : 46}px "Familjen Grotesk", sans-serif`; const rows = lines(g, title, 460, below ? 2 : 1), top = below ? (rows.length > 1 ? 68 : 96) : 66; rows.forEach((l, i) => g.fillText(l, 256, top + i * 56));
  if (below) { g.font = '500 36px Figtree, sans-serif'; g.fillStyle = '#6d5341'; g.fillText(below, 256, rows.length > 1 ? 196 : 166); } return finish(c, true);
}
/** The board over the back wall: level, points, and how far it is to the next level. */
export function board(title: string, below: string, share: number) {
  const [c, g] = sheet(1024, 320); g.fillStyle = '#3b2415'; g.fillRect(0, 0, 1024, 320); g.strokeStyle = '#d9b069'; g.lineWidth = 5; g.strokeRect(14, 14, 996, 292);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffe3b3'; let size = 92; do g.font = `700 ${size}px "Familjen Grotesk", sans-serif`; while (g.measureText(title).width > 920 && --size > 40); g.fillText(title, 512, 100); g.font = '600 54px Figtree, sans-serif'; g.fillStyle = '#e2c9a6'; g.fillText(below, 512, 186);
  g.fillStyle = '#1f1008'; g.fillRect(212, 238, 600, 24); g.fillStyle = '#f0a03c'; g.fillRect(212, 238, 600 * Math.max(0, Math.min(1, share)), 24); return finish(c, true);
}
/** A long red rug with a border. */
export function runner() {
  const [c, g] = sheet(256, 768); g.fillStyle = '#7f2c22'; g.fillRect(0, 0, 256, 768); g.strokeStyle = '#e0bd86'; g.lineWidth = 8; g.strokeRect(18, 18, 220, 732); g.lineWidth = 3; g.strokeRect(34, 34, 188, 700);
  g.fillStyle = '#c98f4e'; for (let y = 90; y < 720; y += 98) { g.save(); g.translate(128, y); g.rotate(Math.PI / 4); g.fillRect(-26, -26, 52, 52); g.fillStyle = '#2f5a4b'; g.fillRect(-14, -14, 28, 28); g.restore(); g.fillStyle = '#c98f4e'; }
  const r = dice(4); for (let i = 0; i < 2600; i++) { g.globalAlpha = 0.06; g.fillStyle = r() > 0.5 ? '#fff' : '#000'; g.fillRect(r() * 256, r() * 768, 2, 5); } g.globalAlpha = 1; return finish(c, true);
}
/** Letters cut into pale stone. */
export function carved(text: string) {
  const [c, g] = sheet(1024, 136); g.fillStyle = '#d9cfba'; g.fillRect(0, 0, 1024, 136); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 104px "Familjen Grotesk", sans-serif'; (g as unknown as { letterSpacing: string }).letterSpacing = '22px';
  g.fillStyle = '#f4ecdb'; g.fillText(text, 525, 77); g.fillStyle = '#4b3a2a'; g.fillText(text, 522, 73); return finish(c, true);
}
