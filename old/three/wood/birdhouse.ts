// The birdhouse on the workbench. It gets one more piece for every useful project that is finished, and until then you see the missing pieces as thin pencil lines.
// A blue tit waits on the windowsill. When the last piece is on, it moves in.
import * as T from 'three';
import { fuse, kit } from '../kit';

export const PIECES = 5;
const ease = (k: number) => k * k * (3 - 2 * k), held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), near = (a: number, b: number, k: number) => a + (b - a) * k;
const WIDE = 0.3, DEEP = 0.24, EAVE = 0.27, RIDGE = 0.42, BASE = 0.03, HOLE = { y: 0.255, r: 0.047 }, PERCH = { y: 0.165, z: 0.075 };

export type HouseSays = 'fit' | 'sing' | 'flap' | 'home' | 'chirp';
export interface Woods { pale: T.Material; roof: T.Material; brass: T.Material; dark: T.Material }

export function birdhouse(to: T.Object3D, glow: T.Texture, small: boolean, m: Woods, sill: T.Vector3, says: (what: HouseSays) => void, dust: (at: T.Vector3) => void) {
  const root = new T.Group(); to.add(root); const { add, mesh, box, tube } = kit(root, glow), t = 0.018;
  const gable = (hole: boolean) => { const s = new T.Shape([[-WIDE / 2, 0], [WIDE / 2, 0], [WIDE / 2, EAVE], [0, RIDGE], [-WIDE / 2, EAVE]].map(p => new T.Vector2(...p as [number, number]))); if (hole) s.holes.push(new T.Path().absarc(0, HOLE.y, HOLE.r, 0, Math.PI * 2, true)); const g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 20 }), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * 0.8); return g; };
  const pieces = Array.from({ length: PIECES }, () => add(new T.Group()));
  // 1: the floor and the back. 2: the two sides. 3: the front, with a round door. 4: the roof. 5: a brass ring and a perch.
  box(WIDE + 0.07, BASE, DEEP + 0.09, m.dark, 0, BASE / 2, 0.01, pieces[0], 0.006); mesh(gable(false), m.pale, 0, BASE, -DEEP / 2, pieces[0]);
  for (const s of [-1, 1]) box(t, EAVE - 0.004, DEEP - t * 2, m.pale, s * (WIDE / 2 - t / 2), BASE + EAVE / 2, 0, pieces[1], 0.002);
  mesh(gable(true), m.pale, 0, BASE, DEEP / 2 - t, pieces[2]);
  { const slope = Math.hypot(WIDE / 2, RIDGE - EAVE), tilt = Math.atan2(RIDGE - EAVE, WIDE / 2), long = slope + 0.055, ROWS = 4; for (const s of [-1, 1]) { const g = add(new T.Group(), 0, BASE + RIDGE + 0.012, 0, pieces[3]); g.rotation.z = -s * tilt; for (let i = 0; i < ROWS; i++) for (let j = 0; j < 5; j++) { const w = (DEEP + 0.08) / 5, one = box(long / ROWS + 0.018, 0.013, w - 0.004, m.roof, s * (long * (i + 0.5) / ROWS), 0.006 + (ROWS - i) * 0.0012, -(DEEP + 0.08) / 2 + w * (j + 0.5), g, 0.003); one.rotation.z = -s * 0.07; } } const cap = box(0.034, 0.02, DEEP + 0.09, m.roof, 0, BASE + RIDGE + 0.026, 0, pieces[3], 0.008); void cap; }
  { const ring = mesh(new T.TorusGeometry(HOLE.r + 0.004, 0.006, 10, 40), m.brass, 0, BASE + HOLE.y, DEEP / 2 + 0.004, pieces[4]); void ring; const p = tube(0.0065, 0.0065, PERCH.z + 0.02, m.brass, 0, BASE + PERCH.y, DEEP / 2 + PERCH.z / 2, pieces[4], 12); p.rotation.x = Math.PI / 2; mesh(new T.SphereGeometry(0.0105, 14, 10), m.brass, 0, BASE + PERCH.y, DEEP / 2 + PERCH.z + 0.01, pieces[4]); }
  const inside = add(new T.Mesh(new T.CircleGeometry(HOLE.r + 0.006, 24), new T.MeshBasicMaterial({ color: '#17110d' })), 0, BASE + HOLE.y, DEEP / 2 - t - 0.006, root);
  // the pencil lines
  const pencil = new T.LineBasicMaterial({ color: '#6a5a4a', transparent: true, opacity: 0.7, depthWrite: false }), outline = (g: T.BufferGeometry, x: number, y: number, z: number) => { const l = new T.LineSegments(new T.EdgesGeometry(g, 25), pencil); l.position.set(x, y, z); g.dispose(); return l; };
  const flat = (hole: boolean) => { const p: number[] = [], pts = [[-WIDE / 2, 0], [WIDE / 2, 0], [WIDE / 2, EAVE], [0, RIDGE], [-WIDE / 2, EAVE]]; pts.forEach((a, i) => { const b = pts[(i + 1) % 5]; p.push(a[0], a[1], 0, b[0], b[1], 0); }); if (hole) for (let i = 0; i < 28; i++) for (const k of [i, i + 1]) p.push(Math.cos(k / 28 * Math.PI * 2) * HOLE.r, HOLE.y + Math.sin(k / 28 * Math.PI * 2) * HOLE.r, 0); return new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)), pencil); };
  /** The outline of a flat piece, given by its corners. */
  const sheet = (...p: number[][]) => { const l: number[] = []; p.forEach((a, i) => l.push(...a, ...p[(i + 1) % p.length])); return new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(l, 3)), pencil); };
  const ghosts = Array.from({ length: PIECES }, () => add(new T.Group())), back = flat(false), face = flat(true), D = DEEP / 2, X = WIDE / 2; back.position.set(0, BASE, -D); face.position.set(0, BASE, D);
  ghosts[0].add(outline(new T.BoxGeometry(WIDE + 0.07, BASE, DEEP + 0.09), 0, BASE / 2, 0.01), back); ghosts[2].add(face);
  for (const s of [-1, 1]) { ghosts[1].add(sheet([s * X, BASE, -D], [s * X, BASE, D], [s * X, BASE + EAVE, D], [s * X, BASE + EAVE, -D])); const k = (X + 0.045) / X, low = BASE + RIDGE + 0.014 - (RIDGE - EAVE) * k; ghosts[3].add(sheet([0, BASE + RIDGE + 0.014, -D - 0.04], [0, BASE + RIDGE + 0.014, D + 0.04], [s * X * k, low, D + 0.04], [s * X * k, low, -D - 0.04])); }
  pieces.forEach(p => fuse(p)); root.traverse(o => { o.castShadow = o.receiveShadow = false; });

  // ---- the blue tit
  const mat = (color: string, roughness = 0.75) => new T.MeshStandardMaterial({ color, roughness }), blue = mat('#3d79b8'), slate = mat('#56789a'), yellow = mat('#f0c33c'), white = mat('#f7f3ea'), ink = mat('#1d2230', 0.4), n = small ? 14 : 22;
  const bird = new T.Group(); to.add(bird); const K = kit(bird, glow), ball = (c: T.Material, x: number, y: number, z: number, a: number, b: number, d: number, on: T.Object3D) => { const o = K.mesh(new T.SphereGeometry(1, n, Math.round(n * 0.7)), c, x, y, z, on); o.scale.set(a, b, d); return o; };
  const torso = K.add(new T.Group()), head = K.add(new T.Group(), 0, 0.083, 0.018), wings = [-1, 1].map(s => K.add(new T.Group(), s * 0.031, 0.062, 0.002));
  ball(yellow, 0, 0.048, 0.008, 0.035, 0.038, 0.041, torso); ball(slate, 0, 0.055, -0.012, 0.034, 0.034, 0.041, torso); { const f = K.box(0.024, 0.006, 0.062, blue, 0, 0.046, -0.07, torso, 0.003); f.rotation.x = 0.28; } for (const s of [-1, 1]) { const l = K.tube(0.0022, 0.0022, 0.022, ink, s * 0.012, 0.008, 0.008, torso, 6); void l; }
  ball(white, 0, 0, 0, 0.029, 0.027, 0.029, head); ball(blue, 0, 0.0095, -0.001, 0.0272, 0.0205, 0.0275, head); ball(slate, 0, -0.003, -0.012, 0.0262, 0.023, 0.0205, head); for (const s of [-1, 1]) { ball(ink, s * 0.0215, 0.0028, 0.0165, 0.0052, 0.0055, 0.0045, head); ball(ink, s * 0.0245, 0.0022, 0.004, 0.0035, 0.003, 0.014, head); } ball(ink, 0, -0.021, 0.017, 0.008, 0.007, 0.008, head); { const b = K.mesh(new T.ConeGeometry(0.0055, 0.018, 8), ink, 0, -0.002, 0.036, head); b.rotation.x = Math.PI / 2; }
  wings.forEach((w, i) => { const s = i ? 1 : -1, o = ball(blue, s * 0.004, -0.014, -0.016, 0.0065, 0.021, 0.036, w); o.rotation.x = 0.22; const b = ball(white, s * 0.0075, -0.012, -0.006, 0.004, 0.013, 0.0045, w); b.rotation.x = -0.4; });
  for (const g of [torso, head, ...wings]) fuse(g); head.scale.setScalar(1.14); bird.scale.setScalar(1.28); bird.traverse(o => { o.castShadow = o.receiveShadow = false; });

  // ---- putting pieces on, and where the bird is
  let built = 0, target = 0, putting = -1, since = 0, hop = -1, seat = -1, goal = -1, fly = 1, stay = 5, clock = 0, sing = -1, wobble = -1, turn = 0; const start = new T.Vector3(), end = new T.Vector3(), mid = new T.Vector3();
  // the places to sit: 0 the windowsill, 1 the perch, 2 the roof, 3 inside, looking out
  const seats = [() => end.copy(sill), () => root.localToWorld(end.set(0, BASE + PERCH.y + 0.006, DEEP / 2 + PERCH.z * 0.62)), () => root.localToWorld(end.set(0.02, BASE + RIDGE + 0.036, 0.05)), () => root.localToWorld(end.set(0, BASE + HOLE.y - 0.088, DEEP / 2 - 0.068))], ways = [0.35, 0.25, -0.5, 0];
  const place = (i: number) => { seat = goal = i; fly = 1; bird.position.copy(seats[i]()); };
  function dress() { pieces.forEach((p, i) => { p.visible = built > i || putting === i; p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(1); }); ghosts.forEach((g, i) => { g.visible = !pieces[i].visible; }); inside.visible = built >= 3; }
  const go = (i: number) => { if (i === goal) return; seat = goal; goal = i; fly = 0; start.copy(bird.position); if (i !== 3 && seat !== 3) says('flap'); };
  dress();
  return {
    root, bird,
    set(parts: number, before = parts) { root.updateWorldMatrix(true, false); target = held(parts, 0, PIECES); built = Math.min(target, held(before, 0, PIECES)); putting = -1; dress(); place(built >= PIECES ? 1 : 0); stay = 4; },
    more: () => built < target, count: () => built, home: () => built >= PIECES,
    finish() { built = target; putting = -1; dress(); place(built >= PIECES ? 1 : 0); },
    poke() { if (hop >= 0 || sing >= 0) return; if (built >= PIECES) { if (goal === 3) go(1); sing = 0; stay = 5; says('sing'); } else { wobble = 0; hop = 0; says('chirp'); } },
    ink(night: number) { pencil.color.set(night > 0.5 ? '#ffe3b4' : '#4f4238'); pencil.opacity = near(0.62, 0.55, night); },
    step(dt: number, ready: boolean) {
      clock += dt;
      if (putting < 0 && ready && built < target) { putting = built; since = 0; dress(); }
      if (putting >= 0) { // the next piece glides into place, and then it is sanded and tapped home
        since += dt; const k = Math.min(1, since / 0.95), e = 1 - (1 - k) ** 3, off = 1 - e, p = pieces[putting]; if (putting === 1) p.scale.set(1 + off * 0.7, 1, 1); else p.position.set(0, off * (putting === 2 ? 0.06 : 0.28), putting === 2 ? off * 0.3 : putting === 4 ? off * 0.16 : 0); p.rotation.y = off * 0.22; if (since - dt < 0.86 && since >= 0.86) { says('fit'); dust(root.localToWorld(mid.set(0, BASE + 0.2, DEEP / 2))); }
        if (since > 1.45) { built++; putting = -1; dress(); wobble = 0; if (built >= PIECES) { says('home'); go(2); stay = 2.2; } }
      }
      if (wobble >= 0) { wobble += dt; root.rotation.z = Math.sin(wobble * 22) * 0.022 * Math.exp(-wobble * 6); if (wobble > 0.8) { wobble = -1; root.rotation.z = 0; } }
      // the bird
      if (fly < 1) {
        const to3 = goal === 3 || seat === 3, len = to3 ? 0.35 : 0.8; fly = Math.min(1, fly + dt / len); const e = ease(fly); seats[goal](); bird.position.lerpVectors(start, end, e); bird.position.y += Math.sin(Math.PI * e) * (to3 ? 0.02 : 0.13); if (!to3) bird.position.z += Math.sin(Math.PI * e) * 0.12;
        const dx = end.x - start.x, dz = end.z - start.z; turn = to3 ? ways[goal] : near(Math.atan2(dx, dz), ways[goal], held(fly * 2 - 1, 0, 1)); wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (to3 ? 0 : 0.9 + Math.sin(clock * 46) * 0.8) * Math.sin(Math.PI * fly) ** 0.4; });
      } else {
        seats[goal](); bird.position.copy(end); wings.forEach(w => { w.rotation.z = 0; }); stay -= dt; turn = ways[goal] + Math.sin(clock * 0.7) * (goal === 3 ? 0.1 : 0.3);
        if (stay < 0) { stay = 4 + Math.random() * 6; if (built >= PIECES) { const next = goal === 3 ? [1] : goal === 1 ? [3, 2, 0] : [1]; go(next[Math.floor(Math.random() * next.length)]); } else hop = 0; if (Math.random() < 0.3) says('chirp'); }
      }
      if (hop >= 0) { hop += dt; bird.position.y += Math.abs(Math.sin(hop * 9)) * 0.022; if (hop > 0.7) hop = -1; }
      head.position.y = 0.083; head.rotation.set(0, Math.sin(clock * 1.3) > 0.5 ? 0.6 : Math.sin(clock * 0.9) < -0.6 ? -0.6 : 0, 0); if (sing >= 0) { sing += dt; head.rotation.x = -0.42 + Math.sin(sing * 26) * 0.09; head.position.y += 0.003; if (sing > 1.5) sing = -1; }
      bird.rotation.y = near(bird.rotation.y, turn + root.rotation.y * (goal === 0 ? 0 : 1), Math.min(1, dt * 10));
    },
  };
}
