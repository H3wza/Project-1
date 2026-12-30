// Ribbon, as thin bands of cloth that bend through the air, and the bows tied from them.
import * as T from 'three';

/** A band of ribbon along a line. `out` is which way its width runs at each point, and `wide` how wide it is there. `cut` gives the end two points, like a real gift ribbon.
 * It has a front and a back, a hair apart, so the light is right on both. */
export function band(line: T.Vector3[], out: T.Vector3[] | T.Vector3, wide: number[] | number, cut = 0, thick = 0.0015) {
  const n = line.length, at = new Float32Array(n * 6 * 3), uv = new Float32Array(n * 6 * 2), idx: number[] = [], g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(at, 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 18), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  for (let i = 0; i < n - 1; i++) for (const side of [0, 3]) for (const c of [0, 1]) { const a = i * 6 + side + c, b = a + 1, d = a + 6, e = d + 1; if (side) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d); }
  g.setIndex(idx); lay(g, line, out, wide, cut, thick); return g;
}
const side = new T.Vector3(), along = new T.Vector3(), face = new T.Vector3(), p = new T.Vector3();
/** Moves a band to a new line with the same number of points. */
export function lay(g: T.BufferGeometry, line: T.Vector3[], out: T.Vector3[] | T.Vector3, wide: number[] | number, cut = 0, thick = 0.0015) {
  const n = line.length, at = g.attributes.position as T.BufferAttribute, nor = g.attributes.normal as T.BufferAttribute, uv = g.attributes.uv as T.BufferAttribute; let far = 0;
  for (let i = 0; i < n; i++) {
    const w = typeof wide === 'number' ? wide : wide[i]; side.copy(Array.isArray(out) ? out[i] : out).normalize(); along.subVectors(line[Math.min(n - 1, i + 1)], line[Math.max(0, i - 1)]); if (along.lengthSq() < 1e-12) along.set(1, 0, 0); along.normalize(); face.crossVectors(side, along).normalize(); if (i) far += line[i].distanceTo(line[i - 1]);
    for (let k = 0; k < 6; k++) { const c = (k % 3) - 1, s = k < 3 ? 1 : -1; p.copy(line[i]).addScaledVector(side, c * w / 2).addScaledVector(face, s * thick); if (cut && i === n - 1 && !c) p.addScaledVector(along, -cut); at.setXYZ(i * 6 + k, p.x, p.y, p.z); nor.setXYZ(i * 6 + k, face.x * s, face.y * s, face.z * s); uv.setXY(i * 6 + k, far, (c + 1) / 2); }
  }
  at.needsUpdate = nor.needsUpdate = uv.needsUpdate = true; g.boundingSphere = null;
}

const curve = (pts: number[][], n: number) => new T.CatmullRomCurve3(pts.map(q => new T.Vector3(q[0], q[1], q[2]))).getPoints(n);
/** The five pieces of a bow that is one metre wide and faces you: two loops, two tails and the knot. `w` is the width of the ribbon. */
export function bowParts(w = 0.3, detail = 18, tail = 0.62) {
  const loop = (s: number) => { const l = curve([[0, 0, 0.03], [s * 0.16, 0.035, 0.125], [s * 0.36, 0.075, 0.15], [s * 0.495, 0.095, 0.075], [s * 0.48, 0.09, -0.015], [s * 0.3, 0.06, -0.035], [s * 0.12, 0.02, -0.02], [0, 0, 0]], detail * 2); return band(l, l.map((_, i) => new T.Vector3(-s * 0.16 * Math.sin(Math.PI * i / l.length), 1, 0)), l.map(q => w * (0.34 + 0.86 * Math.min(1, Math.abs(q.x) / 0.42) ** 0.8))); };
  const end = (s: number) => { const l = curve([[0, 0, 0.012], [s * 0.07, -0.1 * tail / 0.62, 0.045], [s * 0.16, -0.32 * tail / 0.62, 0.03], [s * 0.2, -0.5 * tail / 0.62, 0.055], [s * 0.27, -tail, 0.03]], detail); return band(l, new T.Vector3(1, s * 0.32, 0.12 * s), l.map((_, i) => w * (0.4 + 0.52 * Math.min(1, i / (l.length * 0.45)))), w * 0.34); };
  const knot = new T.SphereGeometry(0.5, detail, detail >> 1); knot.scale(w * 0.52, w * 0.62, w * 0.42); knot.translate(0, 0, 0.045);
  return { left: loop(-1), right: loop(1), tailLeft: end(-1), tailRight: end(1), knot };
}
/** A whole bow as separate meshes in one group. Lay it on a box by turning it back. */
export function bow(size: number, mat: T.Material, w = 0.3, detail = 10, tail = 0.42) {
  const g = new T.Group(); for (const x of Object.values(bowParts(w, detail, tail))) { const m = new T.Mesh(x, mat); m.castShadow = m.receiveShadow = true; g.add(m); } g.scale.setScalar(size); return g;
}
