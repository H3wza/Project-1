// The outside of The Ribbon Room: a red shopfront wrapped like a present. A satin ribbon runs up the wall and over the roof,
// and ties itself into a bow. A lit pole with red, white and blue stripes turns slowly beside the window.
import * as T from 'three';
import { band, bowParts } from '../bow';
import { kit, std } from '../kit';
import { CREAM, DEEP, GOLD, RED, ROSE, wrap } from '../papers';

const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const paper = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

/** The name in gold on deep red, with a thin gold line around it. */
export function nameboard() {
  const [c, g] = sheet(1024, 164); g.fillStyle = DEEP; g.fillRect(0, 0, 1024, 164); g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(12, 12, 1000, 140);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = "700 92px 'Familjen Grotesk', sans-serif"; g.fillStyle = '#2f060c'; g.fillText('The Ribbon Room', 512, 91); g.fillStyle = '#f0c877'; g.fillText('The Ribbon Room', 512, 87); return paper(c);
}
/** What stands in the window: presents, a teddy and a reel of ribbon, under a row of small lights. */
function display() {
  const [c, g] = sheet(624, 512), base = 494;
  const fill = (colour: string, draw: () => void) => { g.fillStyle = colour; g.beginPath(); draw(); g.fill(); };
  g.fillStyle = '#4a1a17'; g.fillRect(0, base, 624, 18);
  const gift = (x: number, y: number, w: number, h: number, colour: string, tie: string) => { fill(colour, () => g.rect(x, y - h, w, h)); fill('#0000001c', () => g.rect(x + w * 0.8, y - h, w * 0.2, h)); fill(colour, () => g.rect(x - 5, y - h - 4, w + 10, h * 0.2)); fill('#00000024', () => g.rect(x, y - h + h * 0.2 - 4, w, 5)); fill(tie, () => g.rect(x + w / 2 - 9, y - h - 4, 18, h + 4));
    for (const s of [-1, 1]) fill(tie, () => { const cx = x + w / 2, cy = y - h - 5; g.moveTo(cx, cy); g.bezierCurveTo(cx + s * 16, cy - 44, cx + s * 66, cy - 42, cx + s * 48, cy - 10); g.bezierCurveTo(cx + s * 40, cy + 3, cx + s * 14, cy + 2, cx, cy); }); fill(tie, () => g.arc(x + w / 2, y - h - 8, 10, 0, 7)); };
  gift(30, base, 168, 122, RED, '#efc97a'); gift(58, base - 126, 112, 84, CREAM, RED); gift(456, base, 138, 150, ROSE, CREAM);
  // the teddy sits in the middle
  const fur = '#b77b45', pale = '#e8c79a', ball = (x: number, y: number, a: number, b: number, colour: string) => fill(colour, () => g.ellipse(x, y, a, b, 0, 0, 7)), tx = 318;
  for (const s of [-1, 1]) { ball(tx + s * 48, 250, 23, 23, fur); ball(tx + s * 48, 252, 12, 12, pale); } ball(tx, 408, 72, 84, fur); ball(tx, 418, 44, 54, pale); ball(tx, 298, 70, 62, fur); ball(tx, 320, 30, 23, pale); for (const s of [-1, 1]) { ball(tx + s * 27, 288, 7, 8, '#22140d'); ball(tx + s * 70, 390, 21, 42, fur); ball(tx + s * 46, 470, 36, 25, fur); ball(tx + s * 50, 472, 17, 14, pale); } ball(tx, 311, 10, 7, '#22140d'); for (const s of [-1, 1]) fill(RED, () => { g.moveTo(tx, 358); g.lineTo(tx + s * 40, 340); g.lineTo(tx + s * 40, 378); }); ball(tx, 359, 9, 9, DEEP);
  // small lights on a wire
  g.strokeStyle = '#4a2a20'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 20); g.quadraticCurveTo(156, 96, 312, 26); g.quadraticCurveTo(468, 96, 624, 20); g.stroke();
  for (let i = 1; i < 14; i++) { const k = (i / 14) * 2 % 1, y = (1 - k) ** 2 * 22 + 2 * k * (1 - k) * 96 + k * k * 22, x = i / 14 * 624; g.globalAlpha = 0.35; ball(x, y + 9, 15, 15, '#ffcf80'); g.globalAlpha = 1; ball(x, y + 9, 6, 7, '#fff3d0'); }
  return paper(c);
}
/** Red, white and blue bands that climb as the pole turns. It repeats evenly all the way round. */
function stripes() {
  const [c, g] = sheet(128, 128), three = ['#c4222f', '#fbf4e6', '#2b5aa6', '#fbf4e6'], px = g.createImageData(128, 128), rgb = three.map(x => new T.Color(x).convertLinearToSRGB()).map(x => [x.r * 255, x.g * 255, x.b * 255]);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) px.data.set([...rgb[((x + y) >> 5) % 4], 255], (y * 128 + x) * 4);
  g.putImageData(px, 0, 0); const t = paper(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}

/** Cream ribbon with a red line woven along both edges, so it stands out from brick and snow. */
function edged() {
  const [c, g] = sheet(8, 128); g.fillStyle = '#f6e6cb'; g.fillRect(0, 0, 8, 128); g.fillStyle = '#a3212f'; g.fillRect(0, 9, 8, 13); g.fillRect(0, 106, 8, 13); const t = paper(c); t.wrapS = T.RepeatWrapping; return t;
}

const ease = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, spring = (k: number) => { k = Math.min(1, Math.max(0, k)); return 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; };
/** How long the bow takes to tie, in seconds. */
const TIE = 3.4;

export interface Dressed { /** Things that move, so they are left out of the joining. */ moving: T.Object3D[]; step(dt: number, time: number, night: number, near: boolean, still: boolean): void }
/** Dresses the shop. `g` stands at the middle of the front, at the pavement. `wx` and `dx` are the middles of the window and the door, `up` is where the roof begins. */
export function dress(g: T.Group, glow: T.Texture, o: { wide: number; wx: number; dx: number; up: number; snowy: boolean; small: boolean }): Dressed {
  const { mesh, box, tube, light, add } = kit(g, glow), { wide, wx, dx, up, snowy, small } = o;
  const gold = std({ color: '#d2a24a', roughness: 0.34, metalness: 0.75 }), satin = std({ map: edged(), roughness: 0.4 }), white = std({ color: '#f4ead8', roughness: 0.5 });
  const flat = (w: number, h: number, mat: T.Material, x: number, y: number, z: number) => { const p = mesh(new T.PlaneGeometry(w, h), mat, x, y, z); p.castShadow = p.receiveShadow = false; return p; };
  const shown = new T.MeshBasicMaterial({ map: display(), transparent: true, depthWrite: false }); flat(1.95, 1.6, shown, wx, 1.45, 0.028);
  // behind the door, a warm rose light
  flat(1, 2.5, new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){vec2 d=(v-vec2(.5,.45))*vec2(1.5,1.2);gl_FragColor=vec4(mix(vec3(.72,.27,.28),vec3(1.,.80,.72),exp(-dot(d,d)*4.)),1.);}' }), dx, 1.25, -1.13);
  // thin gold lines on the red
  for (const y of [2.52, 3.17]) box(wide - 0.16, 0.022, 0.02, gold, 0, y, 0.128, g, 0.004); for (const s of [-1, 1]) box(0.022, 2.2, 0.02, gold, s * (wide / 2 - 0.09), 1.3, 0.115, g, 0.004); box(1.9, 0.02, 0.02, gold, wx, 0.33, 0.012, g, 0.004); box(1.9, 0.02, 0.02, gold, wx, 0.14, 0.012, g, 0.004);
  // two presents by the window
  const present = (w: number, h: number, x: number, y: number, z: number, turn: number, map: T.Texture, tie: T.Material) => { const p = add(new T.Group(), x, y, z); p.rotation.y = turn; const skin = std({ map, roughness: 0.6 }); box(w, h, w, skin, 0, h / 2, 0, p, 0.012); box(w + 0.03, h * 0.2, w + 0.03, skin, 0, h * 0.92, 0, p, 0.012); box(0.055, h + 0.026, w + 0.036, tie, 0, h / 2 + 0.01, 0, p, 0.004); box(w + 0.036, h + 0.026, 0.055, tie, 0, h / 2 + 0.01, 0, p, 0.004); const b = bowParts(0.3, 7, 0.3), k = w * 0.95; for (const [n, x2] of Object.entries(b)) { if (n.startsWith('tail')) continue; x2.scale(k, k, k); mesh(x2, tie, 0, h * 1.02 + 0.045 * k + 0.02, 0, p); } if (snowy) box(w * 0.9, 0.03, w * 0.3, std({ color: '#f3f7fb' }), 0, h * 1.02 + 0.012, -w * 0.28, p, 0.014); };
  const cream = std({ color: CREAM, roughness: 0.42 }), red = std({ color: RED, roughness: 0.42 }); present(0.42, 0.36, wx - 0.55, 0.02, 0.52, 0.3, wrap('lines', RED, '#a83240', 1, 1), cream); present(0.3, 0.26, wx - 0.1, 0.02, 0.6, -0.35, wrap('dots', CREAM, ROSE, 1, 1), red);

  // ---- the ribbon: up the wall, over the roof, and along under the eaves
  const lift = snowy ? 0.34 : 0.16, line = (pts: number[][], n: number) => new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.12).getPoints(n), eave = up - 0.24, W = 0.34;
  const climb = band(line([[0, 0, 0], [0, eave - 3.3, 0], [0, up - 3.3 + 0.02, 0.2], [0, up - 3.3 + 0.12 + lift * 0.4, 0.28], [0, up - 3.3 + lift + 0.32, -0.12], [0, up - 3.3 + 2.1 + lift, -2.72]], small ? 24 : 40), new T.Vector3(1, 0, 0), W);
  const wall = mesh(climb, satin, 0, 3.3, 0.17); const half = (s: number) => { const b = mesh(band(line([[0, 0, -0.04], [-s * 0.1, 0, 0], [-s * wide / 2, 0, 0]], 8), new T.Vector3(0, 1, 0), 0.3), satin, s * (wide / 2 - 0.01), eave, 0.19); return b; }, sides = [half(-1), half(1)];
  const bow = add(new T.Group(), 0, eave + 0.02, 0.24), size = 2.1, bits = bowParts(0.3, small ? 10 : 18, 0.66), hold = (x: T.BufferGeometry) => { const h = add(new T.Group(), 0, 0, 0, bow); mesh(x, satin, 0, 0, 0, h); return h; }; bow.scale.setScalar(size);
  const loops = [hold(bits.left), hold(bits.right)], tails = [hold(bits.tailLeft), hold(bits.tailRight)], knot = hold(bits.knot); (knot.children[0] as T.Mesh).material = std({ color: '#a3212f', roughness: 0.4 });

  // ---- the pole
  const pole = add(new T.Group(), -Math.sign(dx) * (wide / 2 - 0.1), 1.72, 0.36), R = 0.105, H = 0.86, map = stripes(); map.repeat.set(1, 1.3);
  const lit = new T.MeshBasicMaterial({ map }), core = mesh(new T.CylinderGeometry(R, R, H, 28, 1, true), lit, 0, 0, 0, pole); core.castShadow = false;
  for (const s of [-1, 1]) { tube(R + 0.025, R + 0.025, 0.05, gold, 0, s * (H / 2 + 0.02), 0, pole, 28); mesh(new T.SphereGeometry(R + 0.005, 24, 10, 0, 7, 0, Math.PI / 2), white, 0, s * (H / 2 + 0.045), 0, pole).rotation.x = s < 0 ? Math.PI : 0; box(0.035, 0.035, 0.32, gold, 0, s * (H / 2 + 0.02), -0.16, pole, 0.006); } mesh(new T.SphereGeometry(0.035, 14, 10), gold, 0, H / 2 + 0.17, 0, pole);
  const shine = light(1.5, '#ffd9b0', 0, 0, 0.12, pole, 0.3); shine.scale.y = 2;

  let tied = 0, was = false, puff = 0, dark = -1;
  /** The bow at one moment of its tying, from 0 to 1. */
  const pose = (k: number, time: number) => {
    const at = (a: number, b: number) => (k - a) / (b - a); wall.scale.y = Math.max(0.001, ease(at(0, 0.32))); wall.visible = k > 0; for (const s of sides) { s.scale.x = Math.max(0.001, ease(at(0.12, 0.4))); s.visible = k > 0.12; }
    const kn = spring(at(0.36, 0.52)), lo = [spring(at(0.44, 0.78)), spring(at(0.54, 0.88))], ta = spring(at(0.68, 1)), breath = Math.sin(time * 1.1);
    knot.scale.setScalar(Math.max(0.001, kn)); knot.visible = k > 0.36;
    loops.forEach((l, i) => { const s = i ? 1 : -1, v = Math.max(0.001, lo[i]); l.visible = k > 0.44; l.scale.set(v * (1 + puff * 0.06), v * (1 + puff * 0.1), v); l.rotation.z = s * ((1 - v) * 0.9 + breath * 0.012); });
    tails.forEach((l, i) => { const s = i ? 1 : -1, v = Math.max(0.001, ta); l.visible = k > 0.68; l.scale.set(0.4 + 0.6 * v, v, 1); l.rotation.z = s * (1 - v) * 0.5 + Math.sin(time * 1.3 + i * 1.7) * (0.02 + puff * 0.05); l.rotation.x = Math.sin(time * 0.9 + i) * 0.02 - 0.02; });
  };
  pose(1, 0);
  return { moving: [wall, ...sides, bow, core],
    step(dt, time, night, near, still) {
      if (night !== dark) { dark = night; shown.color.setScalar(0.62 + 0.4 * night); lit.color.setScalar(0.86 + 0.2 * night); shine.material.opacity = 0.06 + 0.3 * night; }
      if (still) { tied = 1; puff = 0; was = near; pose(1, 0); return; }
      if (near && !was && tied >= 1) tied = 0.4; was = near; // it ties itself again when you walk up to it
      tied = Math.min(1, tied + dt / TIE); puff += ((near ? 1 : 0) - puff) * Math.min(1, dt * 3); pose(tied, time); core.rotation.y = -(time * 0.7) % (Math.PI * 2);
    } };
}
