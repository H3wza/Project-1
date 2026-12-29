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
