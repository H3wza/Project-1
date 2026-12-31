// The object for each of the five kinds, made of simple rounded shapes, and an idea as a solid model. Everything fits in a ball of size 1.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { BLANK } from '../lib/art';
import type { Want } from '../../shared/types';
import { solid } from './solid';

const mat = (color: string, roughness = 0.4, more: T.MeshPhysicalMaterialParameters = {}) => new T.MeshPhysicalMaterial({ color, roughness, clearcoat: 0.35, clearcoatRoughness: 0.3, ...more });
const steel = () => mat('#c9cfd6', 0.22, { metalness: 1, clearcoat: 0 });
function put(g: T.Group, geo: T.BufferGeometry, m: T.Material, at: [number, number, number] = [0, 0, 0], turn: [number, number, number] = [0, 0, 0]) { const o = new T.Mesh(geo, m); o.position.set(...at); o.rotation.set(...turn); o.castShadow = o.receiveShadow = true; if (geo.type === 'LatheGeometry') m.side = T.DoubleSide; g.add(o); return o; }
// Lathed shapes are lit from both sides, so it does not matter which way their outline runs.
const lathe = (pts: [number, number][], n = 64) => new T.LatheGeometry(new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(60), n);

const MAKE: Record<Want, () => T.Group> = {
  elec() {
    const g = new T.Group(), metal = steel();
    const clear = put(g, lathe([[0.001, 0.86], [0.24, 0.82], [0.48, 0.62], [0.56, 0.34], [0.47, 0.06], [0.29, -0.18], [0.23, -0.34], [0.22, -0.4]]), mat('#ffffff', 0.04, { transparent: true, opacity: 0.12, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false, envMapIntensity: 2.2 })); clear.castShadow = false; clear.renderOrder = 2;
    const wire = new T.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => { const k = i / 89, a = k * Math.PI * 14; return new T.Vector3((k - 0.5) * 0.52, 0.36 + Math.sin(k * Math.PI) * 0.14 + Math.cos(a) * 0.045, Math.sin(a) * 0.045); })); put(g, new T.TubeGeometry(wire, 420, 0.014, 8), mat('#ffd9a0', 0.4, { emissive: '#ff9a2e', emissiveIntensity: 3.4 })).castShadow = false;
    for (const s of [-1, 1]) put(g, new T.TubeGeometry(new T.CatmullRomCurve3([[s * 0.05, -0.42, 0], [s * 0.07, -0.05, 0], [s * 0.19, 0.16, 0], [s * 0.26, 0.36, 0]].map(p => new T.Vector3(...p as [number, number, number]))), 40, 0.013, 8), metal); put(g, lathe([[0.001, 0.02], [0.05, 0], [0.06, -0.2], [0.14, -0.42]]), mat('#eef4fa', 0.08, { transparent: true, opacity: 0.4, depthWrite: false })).castShadow = false;
    for (let i = 0; i < 4; i++) put(g, new T.TorusGeometry(0.215, 0.05, 16, 48), metal, [0, -0.45 - i * 0.085, 0], [Math.PI / 2 + 0.06, 0, 0]);
    put(g, new T.CylinderGeometry(0.21, 0.2, 0.34, 40), metal, [0, -0.57, 0]); put(g, lathe([[0.2, -0.74], [0.13, -0.82], [0.001, -0.86]]), mat('#22272d', 0.5));
    return g;
  },
  useful() {
    const g = new T.Group(), wood = mat('#d58b4c', 0.5), pale = mat('#f0c08c', 0.52);
    put(g, lathe([[0.001, 0.52], [0.5, 0.53], [0.64, 0.5], [0.68, 0.43], [0.62, 0.36], [0.001, 0.35]]), wood);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, leg = put(g, new T.CapsuleGeometry(0.066, 1.14, 10, 24), pale, [Math.cos(a) * 0.45, -0.17, Math.sin(a) * 0.45]); leg.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-Math.cos(a) * 0.23, 1, -Math.sin(a) * 0.23).normalize()); }
    put(g, new T.TorusGeometry(0.47, 0.035, 14, 64), steel(), [0, -0.27, 0], [Math.PI / 2, 0, 0]);
    return g;
  },
  /** Loose parts: a flower of bent rods round a warm light, each with a glowing tip. */
  any() {
    const g = new T.Group(), n = 190, rod = new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0.12, 0], [0.02, 0.4, 0], [0.1, 0.66, 0.02], [0.27, 0.84, 0.06]].map(p => new T.Vector3(...p as [number, number, number]))), 22, 0.034, 10);
    const rods = new T.InstancedMesh(rod, mat('#f1ece6', 0.34, { side: T.DoubleSide }), n), tips = new T.InstancedMesh(new T.SphereGeometry(0.05, 18, 14), mat('#ff9a3d', 0.3, { emissive: '#ff6a10', emissiveIntensity: 1.5 }), n), up = new T.Vector3(0, 1, 0), at = new T.Matrix4(), turn = new T.Quaternion(), roll = new T.Quaternion(), one = new T.Vector3(), tip = new T.Vector3(0.27, 0.84, 0.06);
    for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), long = 0.86 + ((i * 37) % 17) / 110; turn.setFromUnitVectors(up, one.set(Math.cos(a) * r, y, Math.sin(a) * r)).multiply(roll.setFromAxisAngle(up, -a + 0.9)); at.compose(new T.Vector3(), turn, one.setScalar(long)); rods.setMatrixAt(i, at); tips.setMatrixAt(i, at.multiply(new T.Matrix4().makeTranslation(tip))); }
    rods.castShadow = rods.receiveShadow = true; g.add(rods, tips); put(g, new T.SphereGeometry(0.34, 48, 32), mat('#ff8a3a', 0.5, { emissive: '#ff5a08', emissiveIntensity: 1.1 })).castShadow = false; return g;
  },
  decor() {
    const g = new T.Group(), clay = mat('#e9dfd4', 0.55), stem = mat('#4f7d5b', 0.6);
    put(g, lathe([[0.001, -0.86], [0.27, -0.85], [0.42, -0.6], [0.44, -0.36], [0.27, -0.1], [0.15, 0.04], [0.19, 0.12]]), clay); put(g, new T.TorusGeometry(0.18, 0.03, 12, 48), clay, [0, 0.12, 0], [Math.PI / 2, 0, 0]);
    ([['#e0476f', -0.36, 0.52, 0.1, 0.24], ['#f28c5b', 0.1, 0.72, -0.04, 0.27], ['#f6c4d1', 0.44, 0.38, 0.12, 0.2]] as const).forEach(([c, x, y, z, r]) => {
      put(g, new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(0, 0, 0), new T.Vector3(x * 0.3, y * 0.7, z), new T.Vector3(x, y, z)), 24, 0.022, 10), stem);
      const flower = new T.Group(); flower.position.set(x, y, z); flower.rotation.set(0.25, x * 0.8, -x * 0.7); const petal = new T.SphereGeometry(r * 0.52, 24, 18); petal.scale(1, 1, 0.42);
      for (let i = 0; i < 6; i++) { const a = i * 1.0472; put(flower, petal, mat(c, 0.45), [Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 0], [0, 0, a]); } put(flower, new T.SphereGeometry(r * 0.32, 24, 18), mat('#f3c33c', 0.5), [0, 0, r * 0.16]); g.add(flower);
    }); return g;
  },
  gift() {
    const g = new T.Group(), box = mat('#12806f', 0.42), band = mat('#f6e3b4', 0.28, { metalness: 0.15 });
    put(g, new RoundedBoxGeometry(1.06, 0.8, 1.06, 5, 0.06), box, [0, -0.38, 0]); put(g, new RoundedBoxGeometry(1.18, 0.24, 1.18, 5, 0.06), mat('#17a08b', 0.4), [0, 0.09, 0]);
    put(g, new T.BoxGeometry(0.2, 0.8, 1.08), band, [0, -0.38, 0]); put(g, new T.BoxGeometry(1.08, 0.8, 0.2), band, [0, -0.38, 0]); put(g, new RoundedBoxGeometry(0.21, 0.255, 1.2, 3, 0.05), band, [0, 0.09, 0]); put(g, new RoundedBoxGeometry(1.2, 0.255, 0.21, 3, 0.05), band, [0, 0.09, 0]);
    for (const s of [-1, 1]) { const loop = new T.TorusGeometry(0.19, 0.055, 16, 48); loop.scale(1.25, 0.85, 1.7); put(g, loop, band, [s * 0.235, 0.38, 0], [0.1, 0.35 * s, s * 0.42]); } put(g, new T.SphereGeometry(0.09, 24, 18), band, [0, 0.29, 0]);
    g.rotation.y = 0.6; const hold = new T.Group(); hold.add(g); return hold;
  },
};

/** Moves and shrinks an object so that it sits in the middle of a ball of size 1. */
function fit(g: T.Object3D) { const b = new T.Box3().setFromObject(g), mid = b.getCenter(new T.Vector3()), r = b.getSize(new T.Vector3()).length() / 2 || 1, hold = new T.Group(); g.position.sub(mid); hold.add(g); hold.scale.setScalar(1 / r); const out = new T.Group(); out.add(hold); return out; }
export interface Thing { root: T.Group; /** Shows only the pieces that have been made. */ grow?(k: number): void; end(): void }
const drop = (root: T.Object3D) => root.traverse(o => { const m = o as T.Mesh; m.geometry?.dispose(); if (m.material) for (const x of [m.material].flat()) { (x as T.MeshStandardMaterial).map?.dispose(); x.dispose(); } });

export function thing(want: Want): Thing { const root = fit(MAKE[want]()); return { root, end: () => drop(root) }; }

/** An idea as a model. Pieces that are not made yet are a faint outline of themselves, and the newest one flies in. */
export function model(pic: string | undefined): Thing {
  let g: T.Group | null = null; try { g = solid(pic || BLANK); } catch { g = null; } g ??= solid(BLANK)!;
  const all = [...g.children] as T.Mesh[], home = all.map(o => [o.material, o.castShadow] as const), ghost = new T.MeshBasicMaterial({ color: '#8d99a6', transparent: true, opacity: 0.13, depthWrite: false }), root = fit(g); let was = 1;
  return { root, grow(k) {
    if (Math.abs(k - was) < 1e-4) return; was = k; const n = k * all.length;
    all.forEach((o, i) => { const q = Math.max(0, Math.min(1, n - i)), e = 1 - (1 - q) ** 3; o.material = q > 0 ? home[i][0] : ghost; o.castShadow = q > 0 && home[i][1]; o.position.set(0, 0, 0); if (q > 0 && q < 1) o.position.set((i % 2 ? 1 : -1) * 30 * (1 - e), 52 * (1 - e), 120 * (1 - e)); });
  }, end() { all.forEach((o, i) => { o.material = home[i][0]; }); drop(root); ghost.dispose(); } };
}
/** A photo as a thin card with round corners. */
export function photo(url: string, ready: () => void): Thing {
  const root = new T.Group(), rim = mat('#ffffff', 0.4); let over = false;
  new T.TextureLoader().load(url, map => {
    if (over) { map.dispose(); return; } map.colorSpace = T.SRGBColorSpace; const { width: w, height: h } = map.image as HTMLImageElement, k = 1.5 / Math.hypot(w, h), W = w * k, H = h * k, r = 0.07, s = new T.Shape();
    s.moveTo(-W / 2 + r, -H / 2).lineTo(W / 2 - r, -H / 2).quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r).lineTo(W / 2, H / 2 - r).quadraticCurveTo(W / 2, H / 2, W / 2 - r, H / 2).lineTo(-W / 2 + r, H / 2).quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - r).lineTo(-W / 2, -H / 2 + r).quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2);
    const back = new T.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.03, bevelThickness: 0.02, bevelSegments: 4 }), face = new T.ShapeGeometry(s, 8), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / W + 0.5, uv.getY(i) / H + 0.5);
    const hold = new T.Group(); put(hold, back, rim, [0, 0, -0.05]); const m = new T.Mesh(face, new T.MeshStandardMaterial({ map, roughness: 0.6, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.35 })); m.position.z = 0.022; hold.add(m); root.add(hold); ready();
  });
  return { root, end() { over = true; drop(root); } };
}

/** A cloud of small beads. It can take the form of any object, and burst from one into the next. */
export interface Pieces { root: T.Mesh; /** From the shape it has now to this one. With nothing before it, the beads come from all around. */ to(shape: T.Object3D): void; /** 0 is the old shape, 1 the new one, and between them they fly. */ at(k: number): void; end(): void }
export function pieces(n: number): Pieces {
  const beads = new T.InstancedMesh(new T.IcosahedronGeometry(1, 2), new T.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }), n); beads.frustumCulled = false; beads.castShadow = true;
  const from = new Float32Array(n * 3), goal = new Float32Array(n * 3), was = new Float32Array(n * 3).fill(0.8), will = new Float32Array(n * 3), fly = new Float32Array(n * 3), size = new Float32Array(n), p = new T.Vector3(), c = new T.Color(), m = new T.Matrix4(), one = new T.Matrix4();
  for (let i = 0; i < n; i++) { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), far = 0.35 + Math.random() * 0.85; fly.set([Math.cos(a) * r * far, y * far, Math.sin(a) * r * far], i * 3); goal.set([Math.cos(a) * r * 2.4, y * 2.4, Math.sin(a) * r * 2.4], i * 3); size[i] = 0.016 + Math.random() ** 3 * 0.05; } will.fill(0.8);
  return { root: beads, to(shape) {
    from.set(goal); was.set(will); shape.updateWorldMatrix(true, true); const back = new T.Matrix4().copy(shape.matrixWorld).invert(), parts: { s: MeshSurfaceSampler; o: T.Mesh; big: number }[] = []; let sum = 0;
    shape.traverse(o => { const q = o as T.Mesh; if (!q.isMesh || !q.geometry) return; q.geometry.computeBoundingSphere(); const big = (q.geometry.boundingSphere!.radius * q.matrixWorld.getMaxScaleOnAxis() / shape.matrixWorld.getMaxScaleOnAxis()) ** 1.5 * ((q as T.InstancedMesh).isInstancedMesh ? 6 : 1); parts.push({ s: new MeshSurfaceSampler(q).build(), o: q, big }); sum += big; });
    let k = 0, left = parts[0].big; for (let i = 0; i < n; i++) { while (k < parts.length - 1 && (i / n) * sum > left) left += parts[++k].big; const { s, o } = parts[k], many = o as T.InstancedMesh; s.sample(p); if (many.isInstancedMesh) { many.getMatrixAt(Math.floor(Math.random() * many.count), one); p.applyMatrix4(one); } p.applyMatrix4(m.multiplyMatrices(back, o.matrixWorld)).toArray(goal, i * 3); const x = o.material as T.MeshStandardMaterial; c.copy(x.color); if (x.emissiveIntensity > 1) c.lerp(x.emissive, 0.5); c.toArray(will, i * 3); }
  }, at(k) {
    const e = k * k * (3 - 2 * k), out = Math.sin(Math.PI * k), puff = Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.14); beads.visible = puff > 0.01; if (!beads.visible) return;
    for (let i = 0; i < n; i++) { const j = i * 3, a = out * (0.9 + (i % 7) * 0.12), x = from[j] + (goal[j] - from[j]) * e + fly[j] * out, y = from[j + 1] + (goal[j + 1] - from[j + 1]) * e + fly[j + 1] * out, z = from[j + 2] + (goal[j + 2] - from[j + 2]) * e + fly[j + 2] * out, s = size[i] * puff; m.makeScale(s, s, s).setPosition(x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)); beads.setMatrixAt(i, m); beads.setColorAt(i, c.setRGB(was[j] + (will[j] - was[j]) * e, was[j + 1] + (will[j + 1] - was[j + 1]) * e, was[j + 2] + (will[j + 2] - was[j + 2]) * e)); }
    beads.instanceMatrix.needsUpdate = true; beads.instanceColor!.needsUpdate = true;
  }, end() { beads.geometry.dispose(); (beads.material as T.Material).dispose(); beads.dispose(); } };
}
