// The lodge and everything in it, built from simple solid shapes. Sizes are in metres.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NAME } from '../../shared/brand';
import { dice, halo, outside, rug, sign, speckle, wood, pause } from './textures';

export const W = 5, D = 4, H = 3.7; // half width, half depth, height
export const HEARTH = 1;            // where the fireplace is on the back wall

type Mat = T.MeshStandardMaterial;
const std = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: 0.82, ...o });

/** Joins every still shape that shares a material into one, so that a phone has about 60 things to draw instead of 600. */
function fuse(root: T.Object3D, leave: T.Object3D[] = []) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), sets = new Map<string, { mat: T.Material; cast: boolean; get: boolean; parts: T.BufferGeometry[] }>(), done: T.Mesh[] = [];
  const visit = (o: T.Object3D) => {
    if (leave.includes(o)) return;
    const m = o as T.Mesh;
    if (m.isMesh && !(m as unknown as T.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && !m.material.transparent) {
      const key = m.material.uuid + m.castShadow + m.receiveShadow, set = sets.get(key) ?? { mat: m.material, cast: m.castShadow, get: m.receiveShadow, parts: [] }; sets.set(key, set);
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.clearGroups();
      set.parts.push(g.applyMatrix4(back.clone().multiply(m.matrixWorld))); done.push(m);
    }
    [...o.children].forEach(visit);
  };
  [...root.children].forEach(visit);
  done.forEach(m => { m.geometry.dispose(); if (m.children.length) { const hold = new T.Group(); hold.position.copy(m.position); hold.quaternion.copy(m.quaternion); hold.scale.copy(m.scale); hold.add(...m.children); m.parent!.add(hold); } m.removeFromParent(); });
  for (const s of sets.values()) { const o = new T.Mesh(mergeGeometries(s.parts), s.mat); o.castShadow = s.cast; o.receiveShadow = s.get; root.add(o); }
}

export async function buildLodge() {
  const room = new T.Group(), r = dice(21);
  const grain = speckle(3), glow = halo();
  const oak = wood(8, '#b07a45', '#5a3218', 1, 2, 3); await pause();
  const beam = wood(31, '#7a4b29', '#331a0c', 1, 1, 2); await pause();
  const floorboards = wood(14, '#96602f', '#43230f', 6, 2, 2); await pause();
  const ceiling = wood(52, '#8a5a31', '#3f210f', 7, 3, 2); await pause();
  const pine = wood(63, '#b9834c', '#623a1d', 1, 1, 1); await pause();
  const walnut = wood(71, '#5d3820', '#241208', 1, 1, 1); await pause();
  const m = {
    log: std({ ...oak, bumpScale: 1.4 }),
    beam: std({ ...beam, bumpScale: 1.4 }),
    floor: std({ ...floorboards, bumpScale: 1.6, roughness: 0.55 }),
    roof: std({ ...ceiling, bumpScale: 1.2 }),
    plank: std({ ...pine, bumpScale: 1.2, roughness: 0.62 }),
    dark: std({ ...walnut, bumpScale: 1.2, roughness: 0.6 }),
    stone: std({ color: '#fff', bumpMap: grain, bumpScale: 0.9, roughness: 0.95 }),
    mortar: std({ color: '#5b5046', bumpMap: grain, bumpScale: 3, roughness: 1 }),
    soot: std({ color: '#1b1310', roughness: 1 }),
    green: std({ color: '#2f5d4c', bumpMap: grain, bumpScale: 1.5, roughness: 0.95 }),
    rust: std({ color: '#a4492a', bumpMap: grain, bumpScale: 1.5, roughness: 0.95 }),
    cream: std({ color: '#efdfc2', roughness: 0.9 }),
    clay: std({ color: '#b5603a', roughness: 0.75 }),
    leaf: std({ color: '#4d7a55', roughness: 0.8, side: T.DoubleSide }),
    iron: std({ color: '#25211f', roughness: 0.42, metalness: 0.75 }),
    brass: std({ color: '#c99a4b', roughness: 0.3, metalness: 0.9 }),
    steel: std({ color: '#b9bcbc', roughness: 0.3, metalness: 0.9 }),
    glass: std({ color: '#cfe3df', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.3, depthWrite: false }),
    lit: new T.MeshBasicMaterial({ color: '#ffd08a' }),
  };
  const add = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, to: T.Object3D = room) => { o.position.set(x, y, z); to.add(o); return o; };
  const mesh = (g: T.BufferGeometry, mat: T.Material | T.Material[], x = 0, y = 0, z = 0, to: T.Object3D = room) => { const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return add(o, x, y, z, to); };
  const box = (w: number, h: number, d: number, mat: T.Material, x = 0, y = 0, z = 0, to: T.Object3D = room, round = 0.012) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, to);
  const tube = (a: number, b: number, h: number, mat: T.Material, x = 0, y = 0, z = 0, to: T.Object3D = room, n = 20) => mesh(new T.CylinderGeometry(a, b, h, n), mat, x, y, z, to);
  const light = (size: number, colour: string, x: number, y: number, z: number, to: T.Object3D = room, opacity = 0.7) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: colour, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity })); s.scale.setScalar(size); return add(s, x, y, z, to); };
  /** Many copies of one shape, drawn in one go. */
  const many = (g: T.BufferGeometry, mat: T.Material, list: { p: number[]; s: number[]; q?: number[]; c?: T.Color }[], to: T.Object3D = room) => {
    const o = new T.InstancedMesh(g, mat, list.length), h = new T.Object3D();
    list.forEach((e, i) => { h.position.set(e.p[0], e.p[1], e.p[2]); h.rotation.set(e.q?.[0] ?? 0, e.q?.[1] ?? 0, e.q?.[2] ?? 0); h.scale.set(e.s[0], e.s[1], e.s[2]); h.updateMatrix(); o.setMatrixAt(i, h.matrix); if (e.c) o.setColorAt(i, e.c); });
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o;
  };

  await pause();
  // ---- shell: round logs, plank floor, roof and beams
  const floor = mesh(new T.PlaneGeometry(W * 2, D * 2 + 3), m.floor, 0, 0, 1.5); floor.rotation.x = -Math.PI / 2;
  const roof = mesh(new T.PlaneGeometry(W * 2, D * 2 + 3), m.roof, 0, H, 1.5); roof.rotation.x = Math.PI / 2;
  const LOG = 0.31, rad = 0.2, log = new T.CylinderGeometry(rad, rad, 1, 14, 1), logs: Parameters<typeof many>[2] = [];
  const WIN = { x: -2.75, y: 1.78, w: 1.75, h: 1.5 };
  const put = (a: number, b: number, y: number, side: number) => {
    const tint = new T.Color().setHSL(0.075, 0.12, 0.72 + r() * 0.24), len = b - a, mid = (a + b) / 2;
    if (len < 0.05) return;
    logs.push(side ? { p: [side * (W + 0.06), y, mid], s: [1, len, 1], q: [Math.PI / 2, r() * 6, 0], c: tint } : { p: [mid, y, -D - 0.06], s: [1, len, 1], q: [r() * 6, 0, Math.PI / 2], c: tint });
  };
  for (let y = 0.12; y < H + 0.1; y += LOG) {
    const cut = Math.abs(y - WIN.y) < WIN.h / 2 + 0.04;
    if (cut) { put(-W, WIN.x - WIN.w / 2 - 0.05, y, 0); put(WIN.x + WIN.w / 2 + 0.05, W, y, 0); } else put(-W, W, y, 0);
    put(-D, D + 3, y, -1); put(-D, D + 3, y, 1);
  }
  many(log, m.log, logs);
  for (const side of [-1, 1]) { const p = mesh(new T.PlaneGeometry(D * 2 + 3, H), m.mortar, side * (W + 0.04), H / 2, 1.5); p.rotation.y = -side * Math.PI / 2; }
  for (const [x0, x1, y0, y1] of [[-W, WIN.x - WIN.w / 2, 0, H], [WIN.x + WIN.w / 2, W, 0, H], [WIN.x - WIN.w / 2, WIN.x + WIN.w / 2, 0, WIN.y - WIN.h / 2], [WIN.x - WIN.w / 2, WIN.x + WIN.w / 2, WIN.y + WIN.h / 2, H]]) mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), m.mortar, (x0 + x1) / 2, (y0 + y1) / 2, -D - 0.05);
  for (const z of [-2.9, -0.9, 1.1, 3.1]) box(W * 2, 0.26, 0.24, m.beam, 0, H - 0.13, z, room, 0.03);
  box(0.26, 0.24, D * 2 + 3, m.beam, -1.4, H - 0.3, 1.5, room, 0.03);
  box(W * 2, 0.16, 0.06, m.beam, 0, 0.08, -D + 0.17); for (const s of [-1, 1]) box(0.06, 0.16, D * 2 + 3, m.beam, s * (W - 0.17), 0.08, 1.5);

  await pause();
  // ---- window, with real distance outside
  const win = add(new T.Group(), WIN.x, WIN.y, -D + 0.08);
  for (const s of [-1, 1]) { box(0.15, WIN.h + 0.28, 0.62, m.plank, s * WIN.w / 2, 0, -0.18, win, 0.02); box(WIN.w + 0.13, 0.15, 0.62, m.plank, 0, s * WIN.h / 2, -0.18, win, 0.02); }
  box(0.055, WIN.h, 0.07, m.plank, 0, 0, -0.06, win); box(WIN.w, 0.055, 0.07, m.plank, 0, 0.1, -0.06, win); box(WIN.w + 0.4, 0.07, 0.42, m.plank, 0, -WIN.h / 2 - 0.1, 0.1, win, 0.02);
  const views = [outside(false), outside(true)], sky = new T.MeshBasicMaterial({ map: views[0], fog: false });
  const back = mesh(new T.PlaneGeometry(15, 9), sky, WIN.x - 0.6, 2.1, -11); back.castShadow = back.receiveShadow = false;
  const fir = (h: number, mat: T.Material, to: T.Object3D, x: number, y: number, z: number) => { const g = add(new T.Group(), x, y, z, to); tube(0.05 * h, 0.07 * h, 0.3 * h, m.beam, 0, 0.12 * h, 0, g, 8); for (let i = 0; i < 5; i++) { const c = mesh(new T.ConeGeometry((0.36 - i * 0.062) * h, 0.34 * h, 14), mat, 0, (0.36 + i * 0.15) * h, 0, g); c.rotation.y = i; } return g; };
  const outTree = new T.MeshBasicMaterial({ color: '#3f6055' }), yard = add(new T.Group(), 0, 0, 0);
  [[-4.35, 1.7, -7.6], [-2.1, 1.25, -8.2], [-3.75, 1.2, -7], [-5.3, 2, -8.8], [-2.75, 0.9, -7.4]].forEach(([x, h, z]) => fir(h, outTree, yard, x, 0.1, z)); yard.traverse(o => { o.castShadow = o.receiveShadow = false; });
  const flakes = new Float32Array(150 * 3); for (let i = 0; i < 150; i++) { flakes[i * 3] = WIN.x + (r() - 0.5) * 4.6; flakes[i * 3 + 1] = r() * 3.6; flakes[i * 3 + 2] = -D - 0.5 - r() * 3; }
  const snow = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(flakes, 3)), new T.PointsMaterial({ map: glow, color: '#fff', size: 0.075, transparent: true, depthWrite: false, opacity: 0.95 })); room.add(snow);

  await pause();
  // ---- fireplace: a mortar body with rounded stones laid over it
  const stoneShape = new RoundedBoxGeometry(1, 1, 1, 2, 0.2), sp = stoneShape.attributes.position;
  for (let i = 0; i < sp.count; i++) { const [x, y, z] = [sp.getX(i), sp.getY(i), sp.getZ(i)], n = 1 + 0.05 * Math.sin(x * 7 + y * 5) + 0.04 * Math.sin(z * 9 + y * 8); sp.setXYZ(i, x * n, y * n, z * n); }
  stoneShape.computeVertexNormals();
  const tones = ['#9a8b7a', '#8a7d70', '#a99a86', '#776c62', '#b3a38c', '#8f8072', '#a08a72'], stones: Parameters<typeof many>[2] = [];
  const lay = (cx: number, y0: number, y1: number, half: number, z: number, hole?: (y: number) => number) => {
    for (let y = y0; y < y1 - 0.06;) {
      const h = Math.min(0.17 + r() * 0.1, y1 - y), mid = y + h / 2, gap = hole ? hole(mid) : 0;
      const runs = gap > 0 ? [[-half, -gap], [gap, half]] : [[-half, half]];
      for (const [a, b] of runs) for (let x = a; x < b - 0.02;) { let w = 0.2 + r() * 0.3; if (b - x - w < 0.14) w = b - x; stones.push({ p: [cx + x + w / 2, mid, z + (r() - 0.5) * 0.05], s: [w - 0.018, h - 0.018, 0.24 + r() * 0.06], q: [0, 0, (r() - 0.5) * 0.05], c: new T.Color(tones[Math.floor(r() * 7)]).multiplyScalar(0.86 + r() * 0.24) }); x += w; }
      y += h;
    }
  };
  const flank = (x: number, y0: number, y1: number, z0: number, z1: number) => { for (let y = y0; y < y1 - 0.05;) { const h = Math.min(0.2 + r() * 0.08, y1 - y), cut = 0.35 + r() * 0.3; for (const [a, b] of [[z0, z0 + (z1 - z0) * cut], [z0 + (z1 - z0) * cut, z1]]) stones.push({ p: [x, y + h / 2, (a + b) / 2], s: [0.2, h - 0.018, b - a - 0.018], c: new T.Color(tones[Math.floor(r() * 7)]).multiplyScalar(0.86 + r() * 0.24) }); y += h; } };
  const OPEN = 0.72, SPRING = 0.72, RISE = 0.42, arch = (y: number) => (y < SPRING ? OPEN : y < SPRING + RISE ? OPEN * Math.sqrt(Math.max(0, 1 - ((y - SPRING) / RISE) ** 2)) : 0);
  const front = -D + 0.98, face = -D + 0.66;
  lay(HEARTH, 0.1, 1.5, 1.36, front, y => { const a = arch(y); return a ? a + 0.17 : y < SPRING + RISE + 0.16 ? 0.24 : 0; });
  lay(HEARTH, 1.66, H, 1.06, face); for (const s of [-1, 1]) { flank(HEARTH + s * 1.3, 0.1, 1.5, -D, front + 0.06); flank(HEARTH + s * 1.0, 1.66, H, -D, face + 0.06); }
  for (let i = 0; i <= 12; i++) { const a = Math.PI * (i / 12), cx = Math.cos(a), sy = Math.sin(a); stones.push({ p: [HEARTH + cx * (OPEN + 0.09), SPRING + sy * (RISE + 0.09), front + 0.02], s: [0.17, 0.19, 0.3], q: [0, 0, Math.atan2(sy / RISE, cx / OPEN)], c: new T.Color(i === 6 ? '#b8a68a' : tones[i % 7]) }); }
  many(stoneShape, m.stone, stones);
  const body = new T.Shape(); body.moveTo(-1.36, 0); body.lineTo(1.36, 0); body.lineTo(1.36, 1.5); body.lineTo(-1.36, 1.5); const hole = new T.Path(); hole.moveTo(-OPEN, 0.1); hole.lineTo(-OPEN, SPRING); hole.absellipse(0, SPRING, OPEN, RISE, Math.PI, 0, true, 0); hole.lineTo(OPEN, 0.1); body.holes.push(hole);
  mesh(new T.ExtrudeGeometry(body, { depth: 0.96, bevelEnabled: false, curveSegments: 20 }), [m.mortar, m.soot], HEARTH, 0, -D + 0.02);
  box(2, H - 1.6, 0.66, m.mortar, HEARTH, (H + 1.6) / 2, -D + 0.33); const deep = mesh(new T.PlaneGeometry(1.7, 1.4), m.soot, HEARTH, 0.6, -D + 0.17); deep.castShadow = false;
  box(3.1, 0.11, 0.75, m.stone, HEARTH, 0.055, front + 0.38, room, 0.03).material = std({ color: '#8d8072', bumpMap: grain, bumpScale: 3 });
  box(3.1, 0.17, 0.62, m.dark, HEARTH, 1.6, front - 0.13, room, 0.03); for (const s of [-1, 1]) box(0.17, 0.24, 0.3, m.dark, HEARTH + s * 1.12, 1.42, front + 0.02, room, 0.03);
  // fire irons, logs in the grate, log basket
  const fire = add(new T.Group(), HEARTH, 0.16, -D + 0.62);
  const bark = std({ ...wood(91, '#4a2f1d', '#170c06', 1, 2, 1), bumpScale: 3 }), cutEnd = std({ color: '#c79a63' });
  const billet = (len: number, rr: number, to: T.Object3D, x: number, y: number, z: number, q: [number, number, number]) => { const g = add(new T.Group(), x, y, z, to); g.rotation.set(...q); tube(rr, rr, len, bark, 0, 0, 0, g, 12); for (const s of [-1, 1]) { const e = mesh(new T.CircleGeometry(rr * 0.93, 14), cutEnd, 0, s * (len / 2 + 0.002), 0, g); e.rotation.x = -s * Math.PI / 2; } return g; };
  billet(0.8, 0.075, fire, 0, 0.07, 0.1, [0, 0, 1.6]); billet(0.72, 0.07, fire, 0.03, 0.09, -0.12, [0.2, 0, 1.5]); billet(0.66, 0.065, fire, -0.05, 0.21, 0.02, [0.5, 0, 1.25]); billet(0.5, 0.055, fire, 0.12, 0.24, 0.04, [-0.7, 0, 1.9]);
  const pile = add(new T.Group(), HEARTH - 1.85, 0, front + 0.1); [[0, 0.1], [0.2, 0.1], [0.4, 0.1], [0.1, 0.27], [0.3, 0.27], [0.2, 0.44]].forEach(([x, y], i) => billet(0.55, 0.095, pile, x - 0.2, y, 0, [Math.PI / 2, 0, i * 0.4]));

  await pause();
  // ---- mantel pieces
  const top = add(new T.Group(), HEARTH, 1.685, front - 0.08);
  const candle = (x: number, h: number) => { tube(0.07, 0.08, 0.02, m.brass, x, 0.01, 0, top); tube(0.036, 0.038, h, m.cream, x, h / 2 + 0.02, 0, top); const f = mesh(new T.SphereGeometry(0.017, 10, 10), m.lit, x, h + 0.062, 0, top); f.scale.y = 2; f.castShadow = false; light(0.42, '#ffb050', x, h + 0.07, 0.02, top); };
  candle(-1.28, 0.26); candle(-1.1, 0.17);
  const clock = add(new T.Group(), 1.22, 0.19, 0, top); box(0.34, 0.38, 0.14, m.plank, 0, 0, 0, clock, 0.05); const dial = tube(0.125, 0.125, 0.02, m.cream, 0, 0.02, 0.07, clock, 32); dial.rotation.x = Math.PI / 2; const ring = mesh(new T.TorusGeometry(0.128, 0.012, 10, 36), m.brass, 0, 0.02, 0.08, clock); ring.castShadow = false; const hand = (l: number, a: number) => { const h = box(0.011, l, 0.006, m.iron, Math.sin(a) * l / 2, 0.02 + Math.cos(a) * l / 2, 0.086, clock, 0.002); h.rotation.z = -a; }; hand(0.09, 0.4); hand(0.065, 2.2);
  const pot = add(new T.Group(), 0.86, 0, 0, top); const vase = mesh(new T.LatheGeometry([[0.001, 0], [0.06, 0], [0.09, 0.06], [0.085, 0.13], [0.045, 0.18], [0.055, 0.21]].map(([x, y]) => new T.Vector2(x, y)), 26), m.green, 0, 0, 0, pot); vase.material = std({ color: '#3b6a7a', roughness: 0.35, side: T.DoubleSide });
  for (let i = 0; i < 9; i++) { const l = mesh(new T.SphereGeometry(0.045, 8, 6), m.leaf, 0, 0.21, 0, pot); l.scale.set(0.45, 2.1 + (i % 3) * 0.5, 0.12); l.rotation.set((r() - 0.5) * 0.7, i * 0.7, (i - 4) * 0.16); l.translateY(0.1); }

  await pause();
  // ---- armchair, table, rug, cat
  const chair = add(new T.Group(), 2.95, 0, -1.2); chair.rotation.y = -0.95;
  box(0.98, 0.3, 0.86, m.green, 0, 0.32, 0, chair, 0.09); box(0.72, 0.18, 0.74, m.green, 0, 0.51, 0.06, chair, 0.085); const rest = box(0.96, 0.78, 0.25, m.green, 0, 0.77, -0.37, chair, 0.12); rest.rotation.x = -0.16; for (const s of [-1, 1]) { box(0.22, 0.38, 0.86, m.green, s * 0.45, 0.56, 0.02, chair, 0.1); for (const z of [-0.33, 0.33]) tube(0.035, 0.022, 0.18, m.dark, s * 0.4, 0.09, z, chair, 10); }
  const pillow = box(0.42, 0.42, 0.16, m.rust, 0.02, 0.77, -0.16, chair, 0.08); pillow.rotation.set(-0.28, 0, 0.2);
  const stool = add(new T.Group(), 2.25, 0, -2.35); tube(0.25, 0.25, 0.045, m.plank, 0, 0.5, 0, stool, 30); for (let i = 0; i < 3; i++) { const l = tube(0.02, 0.026, 0.5, m.dark, Math.cos(i * 2.1) * 0.15, 0.25, Math.sin(i * 2.1) * 0.15, stool, 8); l.rotation.set(Math.sin(i * 2.1) * 0.14, 0, -Math.cos(i * 2.1) * 0.14); }
  tube(0.048, 0.042, 0.1, m.rust, 0.03, 0.57, 0.03, stool, 20); const grip = mesh(new T.TorusGeometry(0.03, 0.009, 8, 18), m.rust, 0.08, 0.57, 0.03, stool); grip.castShadow = false; box(0.2, 0.035, 0.15, m.cream, -0.1, 0.54, -0.05, stool, 0.006).rotation.y = 0.4;

  await pause();
  // ---- workbench on the right wall
  const bench = add(new T.Group(), W - 0.68, 0, -0.75);
  box(0.9, 0.09, 3.3, m.plank, 0, 0.92, 0, bench, 0.02); box(0.06, 0.16, 3.1, m.dark, -0.36, 0.8, 0, bench); box(0.74, 0.05, 3, m.plank, 0, 0.3, 0, bench); for (const x of [-0.34, 0.34]) for (const z of [-1.5, 1.5]) box(0.11, 0.9, 0.11, m.dark, x, 0.44, z, bench);
  const crate = (w: number, h: number, d: number, x: number, y: number, z: number) => { const g = add(new T.Group(), x, y, z, bench); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) box(w, h / 3 - 0.015, 0.02, m.plank, 0, (i + 0.5) * h / 3, s * d / 2, g, 0.004); for (let i = 0; i < 3; i++) box(0.02, h / 3 - 0.015, d, m.plank, s * w / 2, (i + 0.5) * h / 3, 0, g, 0.004); } box(w, 0.02, d, m.dark, 0, 0.02, 0, g); return g; };
  crate(0.6, 0.32, 0.75, 0, 0.33, -0.9); crate(0.6, 0.26, 0.6, 0, 0.33, 0.1); const roll = tube(0.11, 0.11, 0.7, m.cream, 0, 0.45, 1, bench); roll.rotation.z = 1.57; const roll2 = tube(0.09, 0.09, 0.66, m.rust, -0.05, 0.43, 1.25, bench); roll2.rotation.z = 1.57;
  const jar = (x: number, z: number, h: number, fill?: T.Material) => { const g = add(new T.Group(), x, 0.965, z, bench); const j = mesh(new T.LatheGeometry([[0.001, 0], [0.075, 0], [0.082, 0.02], [0.082, h], [0.062, h + 0.03], [0.062, h + 0.05]].map(([a, b]) => new T.Vector2(a, b)), 24), m.glass, 0, 0, 0, g); j.castShadow = false; if (fill) tube(0.072, 0.072, h * 0.65, fill, 0, h * 0.34, 0, g); return g; };
  const brush = jar(0.2, -1.3, 0.17); [[0, 0, 0.1], [0.02, 0.02, -0.12], [-0.02, 0.01, 0.2], [0.01, -0.03, -0.05]].forEach(([x, z, a], i) => { const b = add(new T.Group(), x, 0.02, z, brush); b.rotation.set(a, 0, a * 1.4); tube(0.008, 0.006, 0.3, i % 2 ? m.rust : m.plank, 0, 0.15, 0, b, 8); tube(0.012, 0.01, 0.04, m.brass, 0, 0.31, 0, b, 8); tube(0.004, 0.013, 0.06, m.cream, 0, 0.355, 0, b, 8); });
  jar(0.24, -1.08, 0.13, m.rust); jar(0.25, -0.88, 0.15, m.cream); jar(0.27, 1.38, 0.16, m.clay);
  const hut = add(new T.Group(), 0.16, 0.965, 1.02, bench); hut.rotation.y = -1.3; box(0.24, 0.26, 0.2, m.plank, 0, 0.13, 0, hut); for (const s of [-1, 1]) { const p = box(0.22, 0.02, 0.27, m.rust, s * 0.075, 0.305, 0, hut); p.rotation.z = -s * 0.75; } const doorway = tube(0.032, 0.032, 0.01, m.soot, 0, 0.17, 0.101, hut); doorway.rotation.x = 1.57; const perch = tube(0.007, 0.007, 0.06, m.dark, 0, 0.1, 0.12, hut, 8); perch.rotation.x = 1.57;
  const hammer = (to: T.Object3D, x: number, y: number, z: number) => { const g = add(new T.Group(), x, y, z, to); tube(0.014, 0.018, 0.34, m.plank, 0, 0, 0, g, 10); const h = tube(0.026, 0.026, 0.13, m.steel, 0, 0.17, 0, g, 14); h.rotation.z = 1.57; return g; }; const h1 = hammer(bench, -0.2, 0.99, -0.72); h1.rotation.set(1.57, 0, 0.5);
  const sheet = box(0.42, 0.006, 0.6, m.cream, -0.08, 0.969, -0.05, bench, 0.002); sheet.rotation.y = 0.15; const rule = box(0.04, 0.008, 0.5, m.brass, -0.3, 0.972, 0.1, bench, 0.002); rule.rotation.y = -0.2;
  for (const [x, z, c] of [[0.1, 0.45, m.rust], [0.02, 0.56, m.green], [0.16, 0.6, m.brass]] as const) { tube(0.034, 0.034, 0.07, c, x, 1.0, z, bench); for (const y of [0.968, 1.036]) tube(0.044, 0.044, 0.01, m.plank, x, y, z, bench); }
  const board = add(new T.Group(), W - 0.24, 1.78, -0.75); board.rotation.y = -Math.PI / 2; box(2.7, 0.95, 0.04, m.dark, 0, 0, 0, board, 0.01);
  [-1.15, -0.95].forEach((x, i) => hammer(board, x, 0.05 - i * 0.03, 0.05));
  const saw = new T.Shape(); saw.moveTo(0, 0); saw.lineTo(0.62, 0.06); for (let i = 0; i <= 20; i++) saw.lineTo(0.62 - i * 0.031, 0.165 + (i % 2) * 0.016 + i * 0.0014); const blade = mesh(new T.ExtrudeGeometry(saw, { depth: 0.006, bevelEnabled: false }), m.steel, -0.62, 0.1, 0.04, board); blade.rotation.z = -0.06; const hold = mesh(new T.TorusGeometry(0.075, 0.024, 10, 22), m.plank, -0.68, 0.18, 0.05, board); hold.scale.y = 1.25;
  for (let i = 0; i < 5; i++) { const x = 0.25 + i * 0.12; tube(0.02, 0.016, 0.12, [m.rust, m.green, m.brass, m.rust, m.green][i], x, 0.2, 0.05, board, 10); tube(0.006, 0.006, 0.2 - (i % 2) * 0.05, m.steel, x, 0.06, 0.05, board, 8); }
  const coil = mesh(new T.TorusGeometry(0.13, 0.03, 10, 34), std({ color: '#cbb07c', bumpMap: grain, bumpScale: 5 }), 1.1, 0.02, 0.06, board); coil.scale.set(1, 1.15, 1); const square = add(new T.Group(), -0.35, -0.28, 0.04, board); box(0.45, 0.04, 0.008, m.steel, 0, 0, 0, square, 0.002); box(0.04, 0.24, 0.02, m.plank, -0.22, 0.1, 0, square, 0.004);
  const ledge = add(new T.Group(), W - 0.36, 2.5, -0.75); box(0.34, 0.05, 2.9, m.plank, 0, 0, 0, ledge); for (const z of [-1.2, 1.2]) box(0.28, 0.2, 0.05, m.dark, 0.02, -0.12, z, ledge); [[-1.2, '#a4492a', 0.24], [-0.9, '#2f5d4c', 0.18], [-0.62, '#d1a05a', 0.28], [0.1, '#4a6572', 0.2], [0.4, '#a4492a', 0.16], [1.1, '#d1a05a', 0.22]].forEach(([z, c, h]) => tube(0.09, 0.09, h as number, std({ color: c as string, roughness: 0.6 }), 0, 0.03 + (h as number) / 2, z as number, ledge)); for (let i = 0; i < 6; i++) box(0.22, 0.24 + (i % 3) * 0.03, 0.045, [m.rust, m.green, m.cream, m.dark][i % 4], 0, 0.16, 0.62 + i * 0.05, ledge, 0.004);
  const lamp = add(new T.Group(), W - 0.95, 2.35, -0.6); tube(0.008, 0.008, 1.2, m.iron, 0, 0.75, 0, lamp, 6); mesh(new T.LatheGeometry([[0.05, 0.16], [0.07, 0.12], [0.24, 0]].map(([a, b]) => new T.Vector2(a, b)), 32), std({ color: '#2f5d4c', roughness: 0.35, metalness: 0.2, side: T.DoubleSide }), 0, 0, 0, lamp); const bulb = mesh(new T.SphereGeometry(0.055, 16, 12), m.lit, 0, 0.03, 0, lamp); bulb.castShadow = false; light(0.95, '#ffb45c', 0, 0, 0, lamp, 0.55);

  await pause();
  // ---- picture frames: one over the fire, and a wall of them on the left
  const plaqueMat = std({ map: sign(NAME), roughness: 0.6 }), board2 = add(new T.Group(), HEARTH, 2.4, face + 0.2);
  const plate = box(1.5, 0.47, 0.06, m.dark, 0, 0, 0, board2, 0.02), text = mesh(new T.PlaneGeometry(1.44, 0.41), plaqueMat, 0, 0, 0.032, board2); plate.castShadow = true; text.castShadow = false;
  const hangers: { group: T.Group; art: T.MeshStandardMaterial }[] = [];
  const frame = (w: number, x: number, y: number, z: number, turn: number) => {
    const g = add(new T.Group(), x, y, z), h = w * 0.65, b = 0.055; g.rotation.y = turn; g.rotation.x = 0;
    for (const s of [-1, 1]) { box(w + b * 2, b, 0.07, m.dark, 0, s * (h / 2 + b / 2), 0, g, 0.012); box(b, h, 0.07, m.dark, s * (w / 2 + b / 2), 0, 0, g, 0.012); }
    const art = std({ color: '#6b4a31', roughness: 0.75 }); const p = mesh(new T.PlaneGeometry(w, h), art, 0, 0, 0.005, g); p.castShadow = false; hangers.push({ group: g, art }); return g;
  };
  frame(1.12, HEARTH, 2.5, face + 0.18, 0).visible = false;
  [[-2.95, 2.1, 0.92], [-1.75, 2.22, 0.98], [-0.5, 2.1, 0.92], [-2.35, 1.3, 0.92], [-1.1, 1.36, 0.92], [0.7, 2.18, 0.92], [0.2, 1.3, 0.9]].forEach(([z, y, w]) => frame(w, -W + 0.2, y, z, Math.PI / 2));
  const seat = add(new T.Group(), -W + 0.55, 0, -1.2); box(0.42, 0.06, 1.9, m.plank, 0, 0.45, 0, seat, 0.02); for (const z of [-0.8, 0.8]) box(0.34, 0.44, 0.07, m.dark, 0, 0.22, z, seat); const throwRug = box(0.46, 0.03, 0.5, m.rust, 0, 0.49, 0.4, seat, 0.014); throwRug.castShadow = true;

  await pause();
  // ---- gifts that points unlock
  const gifts: T.Object3D[] = [new T.Group()];
  const lantern = add(new T.Group(), -1.15, 2.3, -2.4); tube(0.006, 0.006, 1.1, m.iron, 0, 0.75, 0, lantern, 6); mesh(new T.ConeGeometry(0.17, 0.12, 4), m.iron, 0, 0.22, 0, lantern).rotation.y = Math.PI / 4; box(0.24, 0.02, 0.24, m.iron, 0, -0.15, 0, lantern, 0.005); for (const x of [-0.1, 0.1]) for (const z of [-0.1, 0.1]) box(0.014, 0.32, 0.014, m.iron, x, 0, z, lantern, 0.004); const flameL = mesh(new T.SphereGeometry(0.05, 14, 10), m.lit, 0, -0.03, 0, lantern); flameL.scale.y = 1.7; flameL.castShadow = false; light(1.5, '#ffa850', 0, 0, 0, lantern, 0.75); gifts.push(lantern);
  const carpet = mesh(new T.PlaneGeometry(3, 1.95), std({ map: rug(), bumpMap: grain, bumpScale: 4, roughness: 1 }), HEARTH - 0.15, 0.012, -1.35); carpet.rotation.x = -Math.PI / 2; carpet.castShadow = false; gifts.push(carpet);
  const tree = add(new T.Group(), -4.1, 0, -3.1); const potM = tube(0.24, 0.17, 0.34, m.clay, 0, 0.17, 0, tree, 26); tube(0.26, 0.26, 0.06, m.clay, 0, 0.34, 0, tree, 26); potM.castShadow = true; fir(1.55, std({ color: '#35624c', bumpMap: grain, bumpScale: 6, roughness: 0.95, flatShading: true }), tree, 0, 0.3, 0); gifts.push(tree);
  const string = add(new T.Group()), bulbs: Parameters<typeof many>[2] = []; const wire = new T.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => { const x = -W + 0.3 + i * (W * 2 - 0.6) / 24; return new T.Vector3(x, H - 0.34 - Math.abs(Math.sin(i / 24 * Math.PI * 4)) * 0.26, -2.75); })); mesh(new T.TubeGeometry(wire, 90, 0.006, 5), m.iron, 0, 0, 0, string); for (let i = 1; i < 32; i++) { const p = wire.getPointAt(i / 32); bulbs.push({ p: [p.x, p.y - 0.04, p.z], s: [1, 1.35, 1] }); if (i % 2) light(0.4, '#ffb45c', p.x, p.y - 0.04, p.z + 0.02, string, 0.6); } const bl = many(new T.SphereGeometry(0.028, 10, 8), m.lit, bulbs, string); bl.castShadow = false; gifts.push(string);
  const cat = add(new T.Group(), HEARTH - 0.75, 0.02, -1.5), fur = std({ color: '#b56f36', roughness: 1, bumpMap: grain, bumpScale: 5 }), pale = std({ color: '#efdcc0', roughness: 1 }); cat.rotation.y = 0.5;
  const bodyC = mesh(new T.SphereGeometry(0.25, 26, 18), fur, 0, 0.13, 0, cat); bodyC.scale.set(1.25, 0.58, 0.9); const head = mesh(new T.SphereGeometry(0.115, 22, 16), fur, -0.24, 0.15, 0.13, cat); head.scale.set(1, 0.85, 0.95); for (const s of [-1, 1]) { const e = mesh(new T.ConeGeometry(0.04, 0.075, 10), fur, -0.24 + s * 0.06, 0.25, 0.12, cat); e.rotation.z = -s * 0.25; } const muz = mesh(new T.SphereGeometry(0.045, 14, 10), pale, -0.25, 0.125, 0.225, cat); muz.scale.set(1.25, 0.75, 0.8); const tail = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0.28, 0.07, -0.02], [0.3, 0.06, 0.18], [0.12, 0.055, 0.29], [-0.08, 0.05, 0.27]].map(([x, y, z]) => new T.Vector3(x, y, z))), 24, 0.036, 10), fur, 0, 0, 0, cat); tail.castShadow = true; gifts.push(cat);

  await pause();
  gifts.slice(1).forEach(g => fuse(g, [bodyC])); [chair, bench, board, ledge, pile].forEach(g => fuse(g));
  await pause();
  fuse(room, [...gifts, fire, back, board2, yard, ...hangers.map(h => h.group)]); hangers.forEach(h => fuse(h.group, [h.group.children[h.group.children.length - 1]])); fuse(yard);
  return { room, m: m as Record<string, Mat | T.MeshBasicMaterial>, fire, glow, sky, views, outTree, snow, hangers, sign: board2, gifts, lamp, light, breath: bodyC };
}
