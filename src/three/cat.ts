// The cat of The Art Studio: grey with a white chest and socks, and a plum scarf. It naps by the window, comes down to look at the painting, and leaves coloured paw prints.
// Its body is one soft tube around a bending back, so it can curl up, sit and walk without any joins showing.
import * as T from 'three';
import { fuse, kit } from './kit';

const ease = (k: number) => k * k * (3 - 2 * k), held = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), V = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);
const GREY = new T.Color('#59617a'), DARK = new T.Color('#424a61'), WHITE = new T.Color('#f7f1ea');

/** A closed soft tube around a line of points. Its shape is worked out again whenever the points move. */
class Soft {
  mesh: T.Mesh; private pos: Float32Array; private nor: Float32Array; private a = V(0, 0); private t = V(0, 0); private s = V(0, 0); private u = V(0, 0);
  constructor(private rings: number, private round: number, mat: T.Material, colour: (along: number, up: number) => T.Color) {
    const n = (rings + 1) * (round + 1), g = new T.BufferGeometry(), ix: number[] = [], col = new Float32Array(n * 3); this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3);
    for (let i = 0; i <= rings; i++) for (let j = 0; j <= round; j++) { colour(i / rings, Math.cos((j / round) * Math.PI * 2)).toArray(col, (i * (round + 1) + j) * 3); if (i < rings && j < round) { const p = i * (round + 1) + j, q = p + round + 1; ix.push(p, q, p + 1, q, q + 1, p + 1); } }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix); this.mesh = new T.Mesh(g, mat); this.mesh.frustumCulled = false;
  }
  /** `pts` has x, y, z and how thick it is there. */
  set(pts: number[][], flat = 1) {
    const { rings, round, pos, nor, a, t, s, u } = this, n = pts.length - 1;
    const at = (k: number, c: number) => { const f = held(k) * n, i = Math.min(n - 1, Math.floor(f)), h = f - i, p1 = pts[i][c], p2 = pts[i + 1][c], p0 = i ? pts[i - 1][c] : 2 * p1 - p2, p3 = i < n - 1 ? pts[i + 2][c] : 2 * p2 - p1; return p1 + 0.5 * h * (p2 - p0 + h * (2 * p0 - 5 * p1 + 4 * p2 - p3 + h * (3 * (p1 - p2) + p3 - p0))); };
    for (let i = 0; i <= rings; i++) {
      const k = (1 - Math.cos((i / rings) * Math.PI)) / 2 * 0.5 + (i / rings) * 0.5, e = 0.002; a.set(at(k, 0), at(k, 1), at(k, 2)); t.set(at(k + e, 0) - at(k - e, 0), at(k + e, 1) - at(k - e, 1), at(k + e, 2) - at(k - e, 2)).normalize(); s.set(t.z, 0, -t.x); if (s.lengthSq() < 1e-6) s.set(0, 0, 1); s.normalize(); u.crossVectors(t, s).normalize();
      const end = Math.min(1, Math.min(k, 1 - k) / 0.13), cap = Math.sqrt(1 - (1 - end) ** 2), r = Math.max(0.0005, at(k, 3)) * cap, tilt = (k < 0.5 ? -1 : 1) * (1 - end);
      for (let j = 0; j <= round; j++) { const b = (j / round) * Math.PI * 2, c = Math.cos(b), d = Math.sin(b), o = (i * (round + 1) + j) * 3; for (const [q, x] of [a.x, a.y, a.z].entries()) { const uu = u.getComponent(q), ss = s.getComponent(q); pos[o + q] = x + (uu * c * flat + ss * d) * r; nor[o + q] = (uu * c + ss * d) * Math.sqrt(1 - tilt * tilt * 0.98) + t.getComponent(q) * tilt; } }
    }
    this.mesh.geometry.attributes.position.needsUpdate = true; this.mesh.geometry.attributes.normal.needsUpdate = true;
  }
}

/** Points along the back (x is forward, y is up), the head and the four feet, for each way it can be. */
interface Pose { back: number[][]; head: number[]; /** How far the head is turned to the side, and down. */ turn: number; nod: number; paws: number[][]; hips: number[][]; tail: number[][] }
const curl = (a: number, r: number, y: number, t: number) => [Math.cos(a) * r, y, Math.sin(a) * r, t];
const POSES: Record<'nap' | 'sit' | 'walk', Pose> = {
  nap: { back: [curl(-0.5, 0.105, 0.07, 0.066), curl(-1.35, 0.115, 0.078, 0.082), curl(-2.2, 0.115, 0.08, 0.084), curl(-3.05, 0.11, 0.075, 0.074), curl(-3.95, 0.108, 0.072, 0.058)], head: [-0.035, 0.066, 0.115], turn: -1.15, nod: 0.34, paws: [[0.03, 0.022, 0.125], [0.0, 0.024, 0.08], [0.09, 0.02, 0.07], [0.07, 0.02, 0.03]], hips: [[-0.05, 0.06, 0.05], [-0.05, 0.06, 0.02], [0.08, 0.05, 0], [0.07, 0.05, -0.02]], tail: [curl(-0.35, 0.115, 0.05, 0.024), curl(0.2, 0.15, 0.03, 0.023), curl(0.75, 0.165, 0.025, 0.022), curl(1.25, 0.168, 0.025, 0.02), curl(1.7, 0.165, 0.028, 0.015)] },
  sit: { back: [[-0.105, 0.085, 0, 0.08], [-0.095, 0.14, 0, 0.097], [-0.035, 0.225, 0, 0.083], [0.022, 0.3, 0, 0.066], [0.045, 0.355, 0, 0.046]], head: [0.075, 0.412, 0], turn: 0, nod: 0, paws: [[0.085, 0.017, 0.036], [0.085, 0.017, -0.036], [0.03, 0.02, 0.082], [0.03, 0.02, -0.082]], hips: [[0.03, 0.23, 0.04], [0.03, 0.23, -0.04], [-0.075, 0.095, 0.06], [-0.075, 0.095, -0.06]], tail: [[-0.16, 0.05, 0, 0.026], [-0.22, 0.026, 0.05, 0.024], [-0.2, 0.024, 0.13, 0.023], [-0.12, 0.024, 0.18, 0.021], [-0.03, 0.026, 0.19, 0.014]] },
  walk: { back: [[-0.215, 0.25, 0, 0.056], [-0.12, 0.268, 0, 0.078], [0.01, 0.255, 0, 0.082], [0.125, 0.268, 0, 0.074], [0.2, 0.32, 0, 0.047]], head: [0.268, 0.368, 0], turn: 0, nod: 0.02, paws: [[0.135, 0.017, 0.04], [0.135, 0.017, -0.04], [-0.17, 0.017, 0.045], [-0.17, 0.017, -0.045]], hips: [[0.115, 0.235, 0.045], [0.115, 0.235, -0.045], [-0.16, 0.235, 0.048], [-0.16, 0.235, -0.048]], tail: [[-0.25, 0.27, 0, 0.024], [-0.33, 0.29, 0, 0.022], [-0.385, 0.36, 0, 0.021], [-0.395, 0.45, 0, 0.02], [-0.365, 0.525, 0, 0.014]] },
};
const between = (a: number[][], b: number[][], k: number) => a.map((p, i) => p.map((v, j) => v + (b[i][j] - v) * k));

export type CatSays = (what: 'purr' | 'step' | 'hop' | 'mew') => void;
const BIG = 1.22;
/** `bed` is the cushion by the window, `seat` is where it sits to look at the painting, and `view` is what it looks at there. */
export function studioCat(scene: T.Object3D, glow: T.Texture, small: boolean, plain: (m: T.MeshStandardMaterial) => T.Material, at: { bed: T.Vector3; land: T.Vector3; seat: T.Vector3; view: T.Vector3 }, says: CatSays, print: (x: number, z: number, turn: number) => void) {
  const std = (color: string, more: T.MeshStandardMaterialParameters = {}) => plain(new T.MeshStandardMaterial({ color, ...more })), fur = std('#fff', { vertexColors: true }), white = std('#f7f1ea'), grey = std('#59617a'), pink = std('#e79a93'), scarf = std('#7d2f60'), ink = new T.MeshBasicMaterial({ color: '#20161f' }), iris = new T.MeshBasicMaterial({ color: '#a9cf6a' }), dot = new T.MeshBasicMaterial({ color: '#fff' });
  const all = new T.Group(); all.scale.setScalar(BIG); scene.add(all); const R = small ? 12 : 18, { add, mesh } = kit(all, glow);
  const back = new Soft(small ? 20 : 30, R, fur, (k, up) => (up < -0.45 || (k > 0.72 && up < 0.05) ? WHITE : Math.sin(k * 34) > 0.72 && up > 0.35 && k < 0.8 ? DARK : GREY)), tail = new Soft(small ? 14 : 22, 9, fur, k => (k > 0.84 ? WHITE : Math.sin(k * 40) > 0.6 ? DARK : GREY)); all.add(back.mesh, tail.mesh);
  const legs = [0, 1, 2, 3].map(i => { const l = new Soft(9, 9, fur, k => (k > 0.84 ? WHITE : GREY)); all.add(l.mesh); const paw = mesh(new T.SphereGeometry(0.024, 12, 8), white); paw.scale.set(1.3, 0.72, 1); return { l, paw, i }; }), hams = [1, -1].map(() => { const o = mesh(new T.SphereGeometry(0.062, 16, 12), grey); o.scale.set(1.05, 1.1, 0.62); return o; });
  const ring = mesh(new T.TorusGeometry(0.05, 0.0085, 8, 30), scarf), head = add(new T.Group()); const ball = (r: number, m: T.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, to: T.Object3D = head) => { const o = mesh(new T.SphereGeometry(r, small ? 16 : 24, small ? 12 : 18), m, x, y, z, to); o.scale.set(sx, sy, sz); return o; };
  // the head looks along x
  ball(0.074, grey, 0, 0, 0, 0.94, 0.88, 1.03); ball(0.034, white, 0.05, -0.02, 0.019, 0.85, 0.72, 0.9); ball(0.034, white, 0.05, -0.02, -0.019, 0.85, 0.72, 0.9); ball(0.024, white, 0.045, -0.04, 0, 1, 0.8, 1.1); ball(0.026, white, 0.057, 0.008, 0, 0.55, 1.25, 0.5); ball(0.0075, pink, 0.079, -0.005, 0, 0.7, 0.72, 1.15);
  const ears = [1, -1].map(s => { const e = add(new T.Group(), -0.006, 0.05, s * 0.042, head); e.rotation.set(s * 0.32, 0, 0); const o = mesh(new T.ConeGeometry(0.031, 0.062, 4, 1), grey, 0, 0.02, 0, e); o.rotation.y = Math.PI / 4; o.scale.set(1, 1, 1); const q = mesh(new T.ConeGeometry(0.02, 0.043, 3, 1), pink, 0.0095, 0.018, 0, e); q.rotation.y = Math.PI / 2; q.scale.x = 1; return e; });
  const open = [1, -1].map(s => { const e = add(new T.Group(), 0.056, 0.012, s * 0.031, head); e.rotation.y = -s * 0.46; const i = mesh(new T.SphereGeometry(0.0155, 16, 12), iris, 0, 0, 0, e); i.scale.set(0.42, 1, 1); const p = mesh(new T.SphereGeometry(0.0125, 14, 10), ink, 0.0022, 0, 0, e); p.scale.set(0.42, 1.02, 0.62); mesh(new T.SphereGeometry(0.0034, 8, 6), dot, 0.007, 0.0055, 0.003, e); return e; });
  const shut = [1, -1].map(s => { const o = mesh(new T.TorusGeometry(0.0135, 0.0024, 5, 14, Math.PI), ink, 0.0605, 0.014, s * 0.031, head); o.rotation.set(Math.PI, Math.PI / 2 - s * 0.46, 0, 'YXZ'); return o; });
  { const w: number[] = []; for (const s of [1, -1]) for (const a of [-0.22, 0, 0.2]) w.push(0.068, -0.016 + a * 0.02, s * 0.024, 0.062, -0.016 + a * 0.2, s * 0.09); head.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(w, 3)), new T.LineBasicMaterial({ color: '#cfc9d2' }))); }
  all.traverse(o => { o.castShadow = o.receiveShadow = false; }); fuse(head, [...ears, ...open, ...shut]); [...ears, ...open].forEach(e => fuse(e));
  const shade = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#1c0f18', map: glow, transparent: true, opacity: 0.5, depthWrite: false })); shade.rotation.x = -Math.PI / 2; scene.add(shade);

  // ---- what it is doing. Every way of being melts into the next one.
  type Way = keyof typeof POSES; let from: Way = 'nap', to: Way = 'nap', turnK = 1, slow = 1; const spot = at.bed.clone(); let yaw = 0, yawTo = 0, stride = 0, last = -1;
  const pose = (w: Way, ms = 1) => { if (to === w) return; from = to; to = w; turnK = 0; slow = ms; };
  type Plan = { do: 'nap' | 'sit' | 'jump' | 'go'; for?: number; to?: T.Vector3; face?: T.Vector3 | number }; const BED = 0.35, round = (): Plan[] => [{ do: 'nap', for: 16 + Math.random() * 14 }, { do: 'sit', for: 2.6 }, { do: 'jump', to: at.land }, { do: 'go', to: at.seat }, { do: 'sit', for: 11 + Math.random() * 8, face: at.view }, { do: 'go', to: at.land }, { do: 'sit', for: 1.1, face: at.bed }, { do: 'jump', to: at.bed }, { do: 'sit', for: 1.4, face: BED }];
  let list = round(), now = list.shift()!, since = 0, start = spot.clone(), pet = -1, blink = 3, look = 0, lookY = 0, clock = 0, lift = 0; const p = V(0, 0), q = V(0, 0);
  const way = (a: T.Vector3, b: T.Vector3) => Math.atan2(-(b.z - a.z), b.x - a.x), bend = (a: number, b: number, k: number) => a + (Math.atan2(Math.sin(b - a), Math.cos(b - a))) * k;
  function next() { now = list.shift() ?? (list = round(), list.shift()!); since = 0; start = spot.clone(); if (now.do === 'nap') { pose('nap', 1.7); yawTo = BED; } if (now.do === 'sit') { pose('sit', 0.9); if (typeof now.face === 'number') yawTo = now.face; else if (now.face) yawTo = way(spot, now.face); } if (now.do === 'go' || now.do === 'jump') { pose('walk', 0.45); yawTo = way(spot, now.to!); if (now.do === 'jump') says('hop'); } }
  function draw(dt: number, eyes: T.Vector3 | null) {
    turnK = Math.min(1, turnK + dt / slow); const k = ease(turnK), A = POSES[from], B = POSES[to], b = between(A.back, B.back, k), breath = Math.sin(clock * (to === 'nap' ? 1.5 : 2.4)) * (to === 'nap' ? 0.0028 : 0.0014); b[1][3] += breath; b[2][3] += breath * 1.3; if (turnK < 1) for (const o of b) o[1] += Math.sin(k * Math.PI) * 0.02;
    const walking = now.do === 'go' ? Math.min(1, since * 3) : 0, bob = Math.sin(stride * 2) * 0.004 * walking; for (const o of b) o[1] += bob; back.set(b);
    const paws = between(A.paws, B.paws, k), hips = between(A.hips, B.hips, k); legs.forEach(({ l, paw, i }) => { const f = paws[i], h = hips[i], ph = stride + [0, Math.PI, Math.PI * 0.5 + 3.4, Math.PI * 1.5 + 3.4][i], x = f[0] + Math.cos(ph) * 0.052 * walking, y = f[1] + Math.max(0, Math.sin(ph)) * 0.034 * walking + (now.do === 'jump' ? 0.05 * Math.sin(Math.min(1, since / 0.62) * Math.PI) : 0), hy = h[1] + bob, front = i < 2, len = Math.max(0, hy - y); const mx = (h[0] + x) / 2 + (front ? -0.014 : 0.03) * Math.min(1, len / 0.15), low = !front ? 0.2 : 0.4; l.set([[h[0], hy, h[2], front ? 0.036 : 0.044], [mx, y + len * 0.5, (h[2] + f[2]) / 2, front ? 0.026 : 0.031], [x - (front ? 0 : 0.022) * Math.min(1, len / 0.15), y + len * low * 0.5, f[2], 0.0185], [x, y, f[2], 0.0205]]); paw.position.set(x + 0.009, y - 0.002, f[2]); });
    hams.forEach((o, i) => { const h = hips[i + 2], c = to === 'sit' ? k : from === 'sit' ? 1 - k : 0, w = to === 'walk' || from === 'walk' ? 1 : 0; o.position.set(h[0] + 0.012 + c * 0.035, h[1] - 0.012 - c * 0.012, h[2] * (0.8 + c * 0.25)); o.scale.setScalar(1).set(0.95 + c * 0.35, 1.08 + c * 0.16, 0.58); o.visible = c > 0 || w > 0; });
    const t = between(A.tail, B.tail, k), sway = to === 'nap' ? 0 : 1; t.forEach((o, i) => { const g = i / 4; o[2] += Math.sin(clock * 1.7 - i * 0.7) * 0.03 * g * g * sway * (to === 'sit' ? 0.5 : 1); if (to === 'sit') o[1] += Math.max(0, Math.sin(clock * 1.7 - 2.6)) * 0.03 * g * g * g * k; if (to === 'nap' && pet > 0) o[1] += 0.02 * g * Math.sin(Math.min(1, pet / 2) * Math.PI); }); t[0] = [b[0][0] * 0.93 + t[0][0] * 0.07, b[0][1], b[0][2] * 0.93 + t[0][2] * 0.07, 0.03]; tail.set(t);
    // the head follows the mouse a little while the cat is awake
    const asleep = to === 'nap' && turnK > 0.4, up = pet >= 0 ? ease(held(Math.min(pet / 0.5, (3.4 - pet) / 0.7))) : 0, H = [0, 1, 2].map(i => A.head[i] + (B.head[i] - A.head[i]) * k); let ly = 0, lz = 0; if (eyes && to !== 'nap') { p.copy(eyes); all.worldToLocal(p); q.set(H[0], H[1], H[2]); p.sub(q); ly = held(Math.atan2(-p.z, p.x), -1, 1); lz = held(Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.5, 0.5); }
    look += (ly - look) * Math.min(1, dt * 4); lookY += (lz - lookY) * Math.min(1, dt * 4); head.position.set(H[0], H[1] + bob + up * (to === 'nap' ? 0.055 : 0.004), H[2]); const nod = A.nod + (B.nod - A.nod) * k; head.rotation.set(up * Math.sin(clock * 2.3) * 0.16, A.turn + (B.turn - A.turn) * k + look, -nod * (1 - up * 0.9) + lookY + up * 0.12, 'YXZ');
    ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.x = s * (0.32 + (Math.sin(clock * 0.7 + i * 2) > 0.985 ? 0.3 : 0)); }); const n = b[4]; ring.position.set(n[0], n[1], n[2]); p.copy(head.position).sub(ring.position).normalize(); ring.position.addScaledVector(p, -0.004); ring.quaternion.setFromUnitVectors(q.set(0, 0, 1), p); ring.scale.setScalar((n[3] + 0.002) / 0.05);
    blink -= dt; if (blink < -0.14) blink = 2.4 + Math.random() * 4; const closed = asleep ? up < 0.5 || Math.sin(pet * 4) > 0 : blink < 0 || up > 0.6; open.forEach(e => { e.visible = !closed; }); shut.forEach(e => { e.visible = closed; });
    all.position.copy(spot); all.position.y += lift; all.rotation.y = yaw; const s = to === 'nap' ? 0.62 : 0.56; shade.position.set(spot.x, spot.y + 0.004 + (now.do === 'jump' ? 0 : 0), spot.z); shade.scale.set(s, s, 1); (shade.material as T.MeshBasicMaterial).opacity = now.do === 'jump' ? 0 : 0.42;
  }
  yaw = yawTo = BED; draw(9, null); const box = new T.Box3();
  return {
    box, asleep: () => to === 'nap',
    pet() { if (pet < 0) { pet = 0; says('purr'); } },
    /** Starts its round again in a hurry. Used to show it off. */ rouse() { if (now.do === 'nap') since = 99; },
    still() { spot.copy(at.bed); list = round(); now = list.shift()!; from = to = 'nap'; turnK = 1; yaw = yawTo = BED; pet = -1; lift = 0; draw(0, null); this.bounds(); },
    bounds() { const h = to === 'nap' ? 0.24 : 0.62; box.min.set(spot.x - 0.27, spot.y, spot.z - 0.27); box.max.set(spot.x + 0.27, spot.y + h, spot.z + 0.27); },
    light(k: number) { iris.color.set('#a9cf6a').multiplyScalar(k); (shade.material as T.MeshBasicMaterial).color.set('#1c0f18'); },
    step(dt: number, eyes: T.Vector3 | null) {
      clock += dt; if (pet >= 0) { pet += dt; if (pet > 3.4) pet = -1; } if (pet < 0 || now.do === 'go' || now.do === 'jump') since += dt; yaw = bend(yaw, yawTo, 1 - Math.exp(-dt * (now.do === 'go' ? 5 : 3.2))); lift = 0;
      if (now.do === 'nap' || now.do === 'sit') { if (since > now.for!) next(); }
      else if (now.do === 'jump') { const k = held((since - 0.28) / 0.62), g = now.to!, e = ease(k); spot.lerpVectors(start, g, e); lift = Math.sin(k * Math.PI) * 0.2; if (since > 1.05) { spot.copy(g); next(); } }
      else { const g = now.to!, far = Math.hypot(g.x - spot.x, g.z - spot.z), off = Math.abs(Math.atan2(Math.sin(yawTo - yaw), Math.cos(yawTo - yaw))), pace = 0.34 * held(since * 2) * held(far * 6 + 0.12) * held(1.5 - off * 1.4, 0.05); yawTo = far > 0.12 ? way(spot, g) : yawTo; spot.x += Math.cos(yaw) * pace * dt; spot.z -= Math.sin(yaw) * pace * dt; stride += pace * dt * 21;
        const foot = Math.floor(stride / Math.PI + 0.5); if (foot !== last) { last = foot; const s = foot % 2 ? 1 : -1; print(spot.x + Math.cos(yaw) * 0.17 * BIG - Math.sin(yaw) * s * 0.04 * BIG, spot.z - Math.sin(yaw) * 0.17 * BIG - Math.cos(yaw) * s * 0.04 * BIG, yaw); says('step'); } if (far < 0.035 || since > 24) next(); }
      draw(dt, eyes); this.bounds();
    },
  };
}
