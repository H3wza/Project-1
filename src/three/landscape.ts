// The painting on the easel in The Art Studio: a lake between green mountains at sunset, with a waterfall and birds.
// It is painted here at start-up, stroke by stroke, in layers, so each finished project can add one: sky, mountains, waterfall, lake, birds.
import * as T from 'three';
import { dice, pause } from './textures';

export const LAYERS = 5;
/** Where things are in the picture, from 0 to 1, left to right and top to bottom. */
const SHORE = 0.645, SUN = { x: 0.37, y: 0.405 }, FALL = { x: 0.725, top: 0.345 };
type RGB = [number, number, number];
const hex = (c: string): RGB => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const held = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), soft = (a: number, b: number, v: number) => { const k = held((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const mix = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ramp = (stops: [number, RGB][], k: number): RGB => { for (let i = 1; i < stops.length; i++) if (k <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], held((k - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]))); return stops[stops.length - 1][1]; };

// ---- soft random hills and valleys
const spot = (x: number, y: number, s: number) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const bumpy = (x: number, y: number, s: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (spot(i, j, s) * (1 - u) + spot(i + 1, j, s) * u) * (1 - v) + (spot(i, j + 1, s) * (1 - u) + spot(i + 1, j + 1, s) * u) * v; };
const cloudy = (x: number, y: number, s: number, n = 4) => { let k = 0.5, sum = 0; for (let i = 0; i < n; i++) { sum += k * bumpy(x, y, s + i); x *= 2.03; y *= 2.03; k *= 0.5; } return sum / (1 - 0.5 ** n); };
const folds = (x: number, y: number, s: number) => { let k = 0.5, sum = 0; for (let i = 0; i < 4; i++) { sum += k * (1 - Math.abs(bumpy(x, y, s + i) * 2 - 1)); x *= 2.1; y *= 2.1; k *= 0.5; } return sum / 0.94; };

const DUSK: [number, RGB][] = [[0, hex('#4d5596')], [0.26, hex('#8567a6')], [0.48, hex('#d3759a')], [0.66, hex('#f58d72')], [0.82, hex('#ffb765')], [1, hex('#ffe09a')]];
function skyAt(x: number, y: number): RGB {
  let c = ramp(DUSK, held(y / 0.6)); const d = Math.hypot((x - SUN.x) * 1.5, (y - SUN.y) * 1.25);
  c = mix(c, hex('#ffd98a'), 0.75 * Math.exp(-d * 6)); c = mix(c, hex('#fff6cf'), 1 - soft(0.036, 0.05, d)); c = mix(c, hex('#ffeeb0'), 0.6 * Math.exp(-Math.max(0, d - 0.045) * 26));
  // long clouds, lit from below by the low sun
  const w = cloudy(x * 3.1 + 7, y * 11 + cloudy(x * 2, y * 3, 5) * 2.2, 31, 5), under = cloudy(x * 3.1 + 7, (y + 0.022) * 11 + cloudy(x * 2, y * 3, 5) * 2.2, 31, 5), k = soft(0.52, 0.66, w) * soft(0.02, 0.1, y) * (1 - soft(0.4, 0.52, y));
  const glow = held(0.45 + (w - under) * 5 + 0.35 * Math.exp(-d * 3)); return mix(c, mix(hex('#7a5c9e'), hex(y < 0.2 ? '#f7a08c' : '#ffc489'), glow), k * 0.85);
}

/** The tops of the mountain rows, from far to near. */
const tops = [
  (x: number) => 0.455 - 0.13 * Math.exp(-(((x - 0.57) / 0.15) ** 2)) - 0.085 * Math.exp(-(((x - 0.16) / 0.13) ** 2)) - 0.05 * folds(x * 5, 1, 11) + 0.03,
  (x: number) => 0.52 - 0.15 * Math.exp(-(((x - 0.03) / 0.17) ** 2)) - 0.12 * Math.exp(-(((x - 0.64) / 0.12) ** 2)) - 0.075 * folds(x * 4.2, 4, 23) + 0.05,
  (x: number) => 0.7 - 0.46 * Math.exp(-(((x - 0.93) / 0.2) ** 2)) - 0.235 * Math.exp(-(((x - 0.722) / 0.085) ** 4)) - 0.27 * Math.exp(-(((x + 0.03) / 0.2) ** 2)) - 0.035 * folds(x * 7, 9, 37) - 0.012 * folds(x * 26, 2, 5) + 0.02,
];
const notch = (x: number) => 0.03 * Math.exp(-(((x - FALL.x) / 0.016) ** 2)); // the river leaves the hills here
const topOf = (i: number, x: number) => tops[i](x) + (i === 2 ? notch(x) : 0);
FALL.top = topOf(2, FALL.x) + 0.004; // the water starts where the ridge dips
/** How the light falls on a slope: gullies run down from the top, and the side towards the sun is bright. */
function slope(i: number, x: number, y: number) {
  const down = y - topOf(i, x), f = [9, 7, 6][i], run = x * f + down * (x < 0.4 ? 5 : -5) + cloudy(x * 9, y * 9, 70 + i, 3) * 0.7, e = 0.05; const a = folds(run - e, down * 3.2 * (i + 1) * 0.6, 50 + i * 7), b = folds(run + e, down * 3.2 * (i + 1) * 0.6, 50 + i * 7);
  return { light: held(0.5 + (x > SUN.x ? b - a : a - b) * 3.4 + (0.12 - Math.min(0.12, down)) * 1.6), down, fold: (a + b) / 2 };
}
/** How rocky it is: a cliff around the waterfall. */
const cliff = (x: number, y: number) => soft(0.12, 0.03, Math.abs(x - FALL.x - 0.005) + cloudy(x * 14, y * 9, 91, 3) * 0.07 - 0.03) * soft(0.0, 0.03, y - topOf(2, x)) * soft(0.66, 0.6, y);
/** Null where there is sky. */
function hillAt(x: number, y: number): RGB | null {
  const near = Math.exp(-Math.hypot((x - SUN.x) * 1.5, (y - SUN.y) * 1.3) * 4.2);
  if (y > topOf(2, x)) {
    const s = slope(2, x, y), wood = cloudy(x * 34, y * 40, 12, 3), l = held(s.light * 0.8 + (wood - 0.5) * 0.85); let c = ramp([[0, hex('#17453f')], [0.35, hex('#25694a')], [0.6, hex('#4a9450')], [0.82, hex('#96b84e')], [1, hex('#e3cf68')]], l);
    const k = cliff(x, y); if (k > 0) { const cut = folds(x * 26, y * 7, 3) * 0.75 + cloudy(x * 40, y * 16, 8, 2) * 0.35; c = mix(c, ramp([[0, hex('#4a3f55')], [0.45, hex('#7d6470')], [0.75, hex('#b98a78')], [1, hex('#f0be92')]], held(cut)), k * 0.92); }
    return mix(mix(c, hex('#ffb873'), near * 0.42), hex('#b9b98a'), soft(0.6, 0.66, y) * 0.22);
  }
  if (y > topOf(1, x)) { const s = slope(1, x, y); return mix(mix(ramp([[0, hex('#2c6a6c')], [0.5, hex('#4c9276')], [0.8, hex('#8fb972')], [1, hex('#e2c878')]], s.light), hex('#c79aa2'), 0.16 + soft(0.5, 0.64, y) * 0.3), hex('#ffb873'), near * 0.55); }
  if (y > topOf(0, x)) { const s = slope(0, x, y); return mix(mix(ramp([[0, hex('#5f6aa0')], [0.55, hex('#8f86b4')], [1, hex('#f0a896')]], s.light), hex('#eaa79a'), 0.2 + soft(0.42, 0.6, y) * 0.4), hex('#ffc27a'), near * 0.6); }
  return null;
}
/** The grassy bank at the front. */
const bank = (x: number) => 0.93 - 0.115 * Math.exp(-(((x + 0.02) / 0.3) ** 2)) - 0.06 * Math.exp(-(((x - 1.02) / 0.24) ** 2)) - 0.012 * folds(x * 9, 3, 77);
function lakeAt(x: number, y: number): RGB {
  const deep = (y - SHORE) / (0.95 - SHORE), wave = (cloudy(x * 7, y * 95, 41, 2) - 0.5) * (0.018 + deep * 0.03), up = SHORE - (y - SHORE) * 1.5 - wave * 1.4, m = held(x + wave, 0, 1);
  let c = up > 0.02 ? hillAt(m, up) ?? skyAt(m, up) : skyAt(m, 0.02); c = mix(c, hex('#2f7f8f'), 0.2 + deep * 0.2); c = mix(c, hex('#ffd9a0'), soft(0.62, 0.8, cloudy(x * 5, y * 70, 47, 3)) * 0.34);
  const lane = Math.exp(-(((x - SUN.x) / (0.035 + deep * 0.05)) ** 2)) * soft(0.36, 0.62, cloudy(x * 9, y * 120, 60, 2)); c = mix(c, hex('#fff0b8'), lane * 0.9); return mix(c, hex('#e9fbf6'), 0.75 * Math.exp(-(((x - FALL.x) / 0.06) ** 2) - ((y - SHORE) / 0.018) ** 2));
}
function grassAt(x: number, y: number): RGB { const d = y - bank(x); return mix(ramp([[0, hex('#c9c45c')], [0.25, hex('#6fa24a')], [0.6, hex('#2f7348')], [1, hex('#17473c')]], held(d * 7 + (cloudy(x * 30, y * 24, 15, 3) - 0.5) * 0.9)), hex('#ffc06c'), 0.35 * Math.exp(-(((x - SUN.x) / 0.22) ** 2)) * soft(0.05, 0, d)); }
/** The sides of the waterfall at this height. It gets a little wider on the way down, and has a small step in it. */
const fall = (y: number) => { const k = (y - FALL.top) / (SHORE - FALL.top); return { x: FALL.x + (k > 0.42 ? 0.006 : 0) + Math.sin(k * 7) * 0.0025, w: 0.0095 + k * 0.007 + (k > 0.42 ? 0.0045 : 0) }; };

/** Paints everything: the bare canvas with a pencil drawing on it, and then the three layers of paint. */
export async function paintLandscape(W: number): Promise<{ bare: HTMLCanvasElement; sky: HTMLCanvasElement; hills: HTMLCanvasElement; water: HTMLCanvasElement }> {
  const H = Math.round(W / 1.5), r = dice(77), K = W / 1024, sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')!] as const; };
  /** One stroke of the brush: a few hairs side by side, each with a slightly different colour. */
  const stroke = (g: CanvasRenderingContext2D, x: number, y: number, c: RGB, long: number, wide: number, turn: number, a = 0.9, bend = 0) => {
    const dx = Math.cos(turn), dy = Math.sin(turn), n = wide > 5 ? 4 : wide > 2.4 ? 3 : 2, tone = (r() - 0.5) * 20; g.globalAlpha = a; g.lineWidth = Math.max(0.7, wide * K / n * 1.5);
    for (let i = 0; i < n; i++) { const o = ((i + 0.5) / n - 0.5) * wide * K, t = tone + (r() - 0.5) * 20, l = long * K * (0.75 + r() * 0.5) / 2, cx = x * W - dy * o, cy = y * H + dx * o; g.strokeStyle = `rgb(${held(c[0] + t, 0, 255) | 0},${held(c[1] + t, 0, 255) | 0},${held(c[2] + t * 0.8, 0, 255) | 0})`; g.beginPath(); g.moveTo(cx - dx * l, cy - dy * l); g.quadraticCurveTo(cx - dy * bend * K, cy + dx * bend * K, cx + dx * l, cy + dy * l); g.stroke(); }
  };
  const layer = async (g: CanvasRenderingContext2D, at: (x: number, y: number) => RGB | null, top: number, foot: number, rounds: [n: number, long: number, wide: number, a: number][], turn: (x: number, y: number) => number) => {
    g.lineCap = 'round'; for (const [n, long, wide, a] of rounds) { for (let i = 0; i < n; i++) { const x = r(), y = top + r() * (foot - top), c = at(x, y); if (c) stroke(g, x, y, c, long * (0.7 + r() * 0.6), wide * (0.7 + r() * 0.6), turn(x, y) + (r() - 0.5) * 0.35, a, (r() - 0.5) * long * 0.25); if (i % 700 === 699) await pause(); } }
  };

  // ---- sky
  const [sky, s] = sheet(); for (let y = 0; y < 0.6; y += 0.02) { const c = skyAt(0.9, y); s.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; s.fillRect(0, y * H, W, 0.0215 * H); } await layer(s, skyAt, 0, 0.66, [[900, 70, 26, 1], [2200, 46, 13, 0.85], [3600, 26, 6, 0.7]], (x, y) => Math.sin(x * 5 + y * 9) * 0.22 - 0.06);
  { const x = SUN.x * W, y = SUN.y * H, o = s.createRadialGradient(x, y, 0, x, y, W * 0.05); o.addColorStop(0, '#fffbe2'); o.addColorStop(0.5, '#fff3bd'); o.addColorStop(0.62, '#ffe39a99'); o.addColorStop(1, '#ffd98a00'); s.globalAlpha = 1; s.fillStyle = o; s.fillRect(x - W * 0.06, y - W * 0.06, W * 0.12, W * 0.12); }
  // ---- mountains, from far to near, with trees along the shore
  const [hills, h] = sheet(); h.lineCap = 'round';
  for (const i of [0, 1, 2]) {
    h.globalAlpha = 1; for (let px = 0; px < W; px += 2) { const x = px / W, y = topOf(i, x), foot = SHORE + 0.012; for (let q = y; q < foot; q += 0.02) { const c = hillAt(x, Math.min(foot - 0.013, q + 0.004)); if (!c) continue; h.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; h.fillRect(px, q * H, 2.5, Math.min(0.0215, foot - q) * H); } } await pause();
    const own = (x: number, y: number) => (y > topOf(i, x) + 0.004 && (i === 2 || y < topOf(i + 1, x) + 0.02) ? hillAt(x, Math.min(y, SHORE - 0.002)) : null), lean = (x: number, y: number) => (cliff(x, y) > 0.4 && i === 2 ? Math.PI / 2 : (x < 0.4 ? 1 : -1) * (0.75 + (cloudy(x * 8, y * 8, 6, 2) - 0.5)));
    await layer(h, own, 0.1, SHORE + 0.004, i === 2 ? [[3600, 22, 8, 0.85], [7200, 11, 4, 0.8]] : [[2600, 18, 6, 0.85], [2600, 10, 3.4, 0.75]], lean);
  }
  const pine = (g: CanvasRenderingContext2D, x: number, y: number, t: number, dark: RGB, lit: RGB) => { if (t < 0.12) { for (let k = 0; k < 1; k += 0.09) { const w = t * 0.3 * (0.12 + k), q = y - t * (1 - k); for (const e of [-1, 1]) stroke(g, x + e * w * 0.42, q + t * 0.05, e * (SUN.x - x) > 0 ? mix(lit, dark, k * 0.5) : dark, w * W * 0.72 / K, t * H * 0.07 / K, e * 0.5, 0.95); } return; }
    stroke(g, x, y - t * 0.45, hex('#4a3340'), t * H / K, 4, Math.PI / 2); for (let i = 0; i < 520; i++) { const row = Math.floor(Math.sqrt(r()) * 13), k = (row + 0.2 + r() * 0.8) / 13, o = r() * 2 - 1, w = t * 0.21 * (0.06 + (row + 0.6) / 13) * (0.75 + 0.35 * r()), q = y - t * (1 - k) + Math.abs(o) * t * 0.035, sun = o * (SUN.x - x) > 0; stroke(g, x + o * w, q, mix(dark, lit, held((sun ? 0.55 : 0.08) + (1 - (k * 13 % 1)) * 0.3 - (1 - Math.abs(o)) * 0.25 + (r() - 0.5) * 0.2)), 13, 2.6, Math.sign(o) * (0.35 + r() * 0.35), 0.95); } };
  for (let i = 0; i < 120; i++) { const x = r(); if (Math.abs(x - FALL.x) < 0.035 || (x > 0.3 && x < 0.56 && r() < 0.65)) continue; pine(h, x, SHORE + 0.004 + r() * 0.006, 0.026 + r() * 0.03 + 0.03 * soft(0.3, 0, x) + 0.03 * soft(0.8, 1, x), hex('#143d38'), hex('#5d9150')); } await pause();
  // ---- water: the fall, the lake, and the bank at the front
  const [water, w] = sheet(); w.lineCap = 'round';
  for (let i = 0; i < 1500; i++) { const y = FALL.top + 0.012 + Math.sqrt(r()) * (SHORE - FALL.top - 0.012), f = fall(y), k = r() * 2 - 1, x = f.x + k * f.w * 0.8; stroke(w, x, y, mix(hex('#ffffff'), k > 0.35 ? hex('#8fbfd6') : hex('#ffe3cf'), r() * 0.75 * Math.abs(k) + r() * 0.22), 15, 2.6, Math.PI / 2 + k * 0.05, 0.85); }
  for (let i = 0; i < 240; i++) { const a = r() * Math.PI, d = Math.sqrt(r()); w.globalAlpha = 0.1; w.fillStyle = r() > 0.5 ? '#ffffff' : '#ffeede'; w.beginPath(); w.arc((FALL.x + 0.006 + Math.cos(a) * d * 0.05) * W, (SHORE + 0.001 - Math.sin(a) * d * 0.045) * H, (4 + r() * 7) * K, 0, 7); w.fill(); } await pause();
  const wet = (x: number, y: number) => (y < bank(x) + 0.02 ? lakeAt(x, y) : null);
  w.globalAlpha = 1; for (let y = SHORE; y < 0.96; y += 0.008) for (let x = 0; x < 1; x += 0.012) { const c = lakeAt(x, y); w.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; w.fillRect(x * W, y * H, 0.0135 * W, 0.0095 * H); } await pause();
  await layer(w, wet, SHORE + 0.004, 0.96, [[2600, 44, 5, 0.75], [4200, 22, 2.6, 0.75]], () => 0);
  w.globalAlpha = 1; for (let x = 0; x < 1; x += 0.004) { const c = grassAt(x, bank(x) + 0.05); w.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; w.fillRect(x * W, bank(x) * H, 0.005 * W, H); }
  await layer(w, (x, y) => (y > bank(x) ? grassAt(x, y) : null), 0.78, 1.02, [[3400, 20, 5, 0.9], [5200, 15, 2.4, 0.9]], x => -Math.PI / 2 + Math.sin(x * 9) * 0.25);
  for (const [x, t] of [[0.965, 0.36], [0.915, 0.25], [1.0, 0.28], [0.03, 0.2]]) pine(w, x, bank(held(x)) + 0.03, t, hex('#123a35'), hex('#6c9a4c')); await pause();
  const petals = ['#f7c7d9', '#ffffff', '#ffd34f', '#f2708f', '#c79be8'].map(hex); for (let i = 0; i < 260; i++) { const x = r() < 0.65 ? r() * 0.5 : r(), y = bank(x) + 0.012 + r() ** 1.3 * (1 - bank(x)), k = 0.5 + (y - 0.82) * 5; const c = petals[Math.floor(r() * 5)]; w.globalAlpha = 0.95; w.fillStyle = `rgb(${c.join()})`; for (let q = 0; q < 3; q++) { w.beginPath(); w.arc(x * W + Math.cos(q * 2.1 + i) * 1.3 * k * K, y * H + Math.sin(q * 2.1 + i) * 1.1 * k * K, 1.55 * k * K, 0, 7); w.fill(); } }
  // ---- the bare canvas, with everything drawn in soft pencil first
  const [bare, b] = sheet(); b.fillStyle = '#fbf5ea'; b.fillRect(0, 0, W, H); b.globalAlpha = 0.05; for (let i = 0; i < W; i += 3) { b.fillStyle = i % 2 ? '#8a7a68' : '#fff'; b.fillRect(i, 0, 1, H); if (i < H) b.fillRect(0, i, W, 1); } b.lineCap = b.lineJoin = 'round';
  const line = (at: (k: number) => [number, number], a = 0.5, wide = 1.7) => { for (let n = 0; n < 2; n++) { b.globalAlpha = a * (n ? 0.45 : 1); b.strokeStyle = '#6c5a66'; b.lineWidth = wide * K; b.beginPath(); const o = n * 2.6 * K; for (let i = 0; i <= 160; i++) { const [x, y] = at(i / 160), j = (bumpy(i * 0.22, n * 9, 3) - 0.5) * 3 * K; if (i) b.lineTo(x * W + o, y * H + j + o); else b.moveTo(x * W + o, y * H + j + o); } b.stroke(); } };
  line(k => [k, Math.min(topOf(0, k), topOf(1, k), topOf(2, k))], 0.5); for (const i of [1, 2]) line(k => [k, topOf(i, k)], i === 2 ? 0.55 : 0.4); line(k => [k, SHORE], 0.55); line(k => [k, bank(k)], 0.5); line(k => [SUN.x + Math.cos(k * 6.4) * 0.034, SUN.y + Math.sin(k * 6.4) * 0.051], 0.5);
  for (const e of [-1, 1]) line(k => { const y = FALL.top + 0.012 + k * (SHORE - FALL.top - 0.012), f = fall(y); return [f.x + e * f.w, y]; }, 0.5); for (const [x, y, l] of [[0.16, 0.12, 0.2], [0.5, 0.2, 0.24], [0.72, 0.09, 0.18]]) line(k => [x + k * l, y - (0.022 + 0.012 * Math.sin(k * 7 + x * 9)) * Math.sin(k * 3.14) - 0.006 * Math.abs(Math.sin(k * 15))], 0.3); for (let i = 0; i < 6; i++) line(k => [0.12 + i * 0.09 + k * 0.13, SHORE + 0.045 + i * 0.026], 0.2);
  for (const [x, t] of [[0.965, 0.36], [0.915, 0.25], [0.03, 0.2]]) line(k => { const y = bank(held(x)) + 0.03 - t * (1 - k); return [x + Math.sin(k * 34) * 0.2 * t * k, y]; }, 0.3); 
  for (const c of [s, h, w, b]) c.globalAlpha = 1; return { bare, sky, hills, water };
}

const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
/** `p` says how much of each layer has been painted, from 0 to 1. Paint appears along the path of the brush, in rows from side to side. */
const FRAG = `varying vec2 v;uniform sampler2D bare,sky,hills,water;uniform float p[5],t,alive,lamp;uniform vec3 tint;
float rnd(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);}
float shown(float k,float top,float foot,float rows,vec2 q){if(k<=0.)return 0.;if(k>=1.)return 1.;float r=(q.y-top)/(foot-top)*rows+(rnd(floor(q*vec2(26.,150.)))-.5)*.34,i=clamp(floor(r),0.,rows-1.),f=mod(i,2.)<.5?q.x:1.-q.x;return smoothstep(0.,.012,k*1.03-(i+f+(rnd(floor(q*vec2(3.,190.)))-.5)*.05)/rows);}
vec4 over(vec4 a,vec4 b,float k){return vec4(mix(a.rgb,b.rgb,b.a*k),1.);}
void main(){vec2 q=vec2(v.x,1.-v.y),w=q;
 float lake=smoothstep(${SHORE.toFixed(3)},${(SHORE + 0.02).toFixed(3)},q.y)*alive,deep=(q.y-${SHORE.toFixed(3)})*3.;
 w.x+=lake*(sin(q.y*210.+t*1.9)*.0011+sin(q.y*90.-t*1.3+q.x*9.)*.0022)*(.5+deep);w.y+=lake*sin(q.x*31.+q.y*130.+t*1.6)*.0013;
 vec4 c=texture2D(bare,v),S=texture2D(sky,v),M=texture2D(hills,v),L=texture2D(water,vec2(w.x,1.-w.y)),L0=texture2D(water,v);
 float bankK=smoothstep(.0,.03,L0.g-L0.r*.55-L0.b*.62)*step(.8,q.y);L=mix(L,L0,bankK);
 float isFall=1.-step(${(SHORE + 0.004).toFixed(3)},q.y);
 c=over(c,S,shown(p[0],0.,.67,6.,q));c=over(c,M,shown(p[1],.1,.67,6.,q));
 float down=(q.y-${(FALL.top - 0.02).toFixed(3)})/${(SHORE - FALL.top + 0.04).toFixed(3)};
 c=over(c,L,isFall*(p[2]>=1.?1.:smoothstep(0.,.03,p[2]*1.05-down)));c=over(c,L,(1.-isFall)*shown(p[3],${SHORE.toFixed(3)},1.,5.,q));
 // the water falls, and the light on the lake glitters
 if(alive>0.){float run=rnd(vec2(floor(q.x*420.),floor(q.y*46.-t*13.)))*.6+rnd(vec2(floor(q.x*230.),floor(q.y*24.-t*9.)))*.4;c.rgb+=isFall*L.a*smoothstep(.6,.95,L.b)*alive*(run-.55)*.3;
  float gl=smoothstep(.93,1.,rnd(floor(vec2(q.x*150.,q.y*210.))+floor(t*3.+rnd(floor(vec2(q.x*150.,q.y*210.)))*9.)));c.rgb+=vec3(1.,.86,.6)*gl*lake*(1.-bankK)*exp(-pow((q.x-${SUN.x.toFixed(2)})/(.05+deep*.05),2.))*.5;}
 // five birds, drawn as two bent wings each
 for(int i=0;i<5;i++){float n=float(i),on=clamp(p[4]*5.-n,0.,1.);if(on<=0.)continue;float far=.72+.28*sin(n*2.3+1.),go=t*(.0085+.0016*n);vec2 at=vec2(fract(.44+n*.052+go)*1.16-.08,.2+.045*sin(n*2.1)+.012*sin(t*.5+n*1.7)+.02*n*.4);
  vec2 d=(q-at)*vec2(1.5,1.)/(.034*far*on);float x=abs(d.x),flap=sin(t*(5.2+n*.5)+n*2.)*alive*(.55+.45*sin(t*.6+n)),bend=x*(1.1-x*1.15)*(.62+flap*.8)-.16;float e=abs(d.y+bend)-(.115*(1.-x)+.015);float in_=smoothstep(.05,-.03,e)*step(x,1.);c.rgb=mix(c.rgb,vec3(.075,.04,.1),in_*.92);}
 // a little shine on the thick paint
 float h=dot(texture2D(sky,v+vec2(.0009,-.0013)).rgb-texture2D(sky,v).rgb,vec3(.4))*(1.-M.a)+dot(texture2D(hills,v+vec2(.0009,-.0013)).rgb-M.rgb,vec3(.4))*M.a;c.rgb*=1.+clamp(h,-.12,.12)*1.1*p[0];
 vec2 m=v-vec2(.5,.75);gl_FragColor=vec4(c.rgb*tint*(1.+lamp*(.22-dot(m,m)*.55)),1.);
 #include <colorspace_fragment>
}`;

export interface Landscape { mesh: T.Mesh; /** How much of each layer has been painted. */ done: number[]; /** Where the brush is on the picture for this layer, from 0 to 1 each way. */ tip(layer: number, k: number): [number, number]; light(tint: T.Color, lamp: number): void; move(time: number, alive: number): void; dispose(): void }
export async function landscape(width: number, small: boolean): Promise<Landscape> {
  const all = await paintLandscape(small ? 768 : 1152); const map = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = small ? 2 : 8; return t; };
  const maps = [all.bare, all.sky, all.hills, all.water].map(map), done = [0, 0, 0, 0, 0], u = { bare: { value: maps[0] }, sky: { value: maps[1] }, hills: { value: maps[2] }, water: { value: maps[3] }, p: { value: done }, t: { value: 0 }, alive: { value: 0 }, lamp: { value: 0 }, tint: { value: new T.Color('#fff') } };
  const mesh = new T.Mesh(new T.PlaneGeometry(width, width / 1.5), new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u }));
  const rows = (top: number, foot: number, n: number) => (k: number): [number, number] => { const r = Math.min(n - 0.001, k * n), i = Math.floor(r), f = r - i; return [i % 2 ? 1 - f : f, top + (i + 0.5) / n * (foot - top)]; };
  const paths = [rows(0, 0.67, 6), rows(0.1, 0.67, 6), (k: number): [number, number] => [FALL.x + Math.sin(k * 60) * 0.012, FALL.top + k * (SHORE - FALL.top)], rows(SHORE, 1, 5), (k: number): [number, number] => { const i = Math.min(4, Math.floor(k * 5)); return [0.44 + i * 0.052, 0.2 + 0.045 * Math.sin(i * 2.1) + 0.008 * i + Math.sin(k * 90) * 0.006]; }];
  return { mesh, done, tip: (i, k) => paths[i](k), light(tint, lamp) { u.tint.value.copy(tint); u.lamp.value = lamp; }, move(time, alive) { u.t.value = time; u.alive.value = alive; }, dispose() { maps.forEach(m => m.dispose()); } };
}
