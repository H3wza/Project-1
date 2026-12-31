// The Surprise Machine on the street: a glass globe full of capsules. Turning its handle stirs them, one rolls out, flies up to you and pops open.
// The page shows the idea that was inside. The machine only plays the show, and calls back when the capsule opens.
import * as T from 'three';
import type { kit, Mat } from './kit';
import { carved, dice } from './textures';

interface Tools extends ReturnType<typeof kit> {
  std(o: T.MeshStandardMaterialParameters): Mat; m: Record<'post' | 'brass' | 'iron' | 'white' | 'coal' | 'pale' | 'glass', T.Material>;
  halo(size: number, colour: string, x: number, y: number, z: number, to: T.Object3D, k: number): void;
  cap(w: number, h: number, d: number, x: number, y: number, z: number, to: T.Object3D): void;
  snowy: boolean; small: boolean; said(what: string, strength?: number): void;
}
export interface Machine {
  /** What moves, so it is left out of the light that is worked out beforehand. */
  moves: T.Object3D[];
  /** Turns the handle. `done` is called when the capsule opens, and straight away when nothing may move. */
  pull(done: () => void, still: boolean): void;
  step(dt: number, time: number, eye: T.PerspectiveCamera, looked: boolean): void;
}
const COLOURS = ['#c8402f', '#e8a93a', '#3f8a86', '#e9e1cf', '#3c5f8c', '#d9734a'], R = 0.082, BOWL = 0.43, MID = 1.52, ROOM = BOWL - R - 0.012;
/** When each part of the show starts, in seconds. */
const AT = { drop: 1.05, fly: 1.75, shake: 2.6, pop: 3.25, end: 4.6 };

export function createMachine(g: T.Group, { add, mesh, box, tube, std, m, halo, cap, snowy, small, said }: Tools): Machine {
  const r = dice(23), moves: T.Object3D[] = [], ball = (a: number, mat: T.Material, y: number, to: T.Object3D = g) => mesh(new T.SphereGeometry(a, 22, 16), mat, 0, y, 0, to);
  // ---- the body: a cast-iron foot, a red post and box, brass trims
  tube(0.27, 0.34, 0.09, m.iron, 0, 0.045, 0, g, 28); tube(0.13, 0.24, 0.12, m.iron, 0, 0.15, 0, g, 28); tube(0.105, 0.125, 0.34, m.post, 0, 0.36, 0, g, 24); for (const y of [0.24, 0.5]) tube(0.15, 0.15, 0.035, m.brass, 0, y, 0, g, 24);
  box(0.74, 0.07, 0.6, m.iron, 0, 0.55, 0, g, 0.02); box(0.68, 0.5, 0.54, m.post, 0, 0.83, 0, g, 0.05); box(0.74, 0.055, 0.6, m.brass, 0, 1.095, 0, g, 0.02); tube(0.33, 0.36, 0.07, m.iron, 0, 1.15, 0, g, 32);
  // the name, and the flap that a capsule comes out of
  const name = mesh(new T.PlaneGeometry(0.58, 0.077), std({ map: carved('SURPRISE'), roughness: 0.7 }), 0, 1.015, 0.274, g); name.castShadow = false; box(0.61, 0.1, 0.012, m.brass, 0, 1.015, 0.268, g, 0.004);
  box(0.27, 0.27, 0.03, m.brass, -0.14, 0.785, 0.262, g, 0.03); box(0.215, 0.215, 0.02, m.coal, -0.14, 0.785, 0.274, g, 0.03); box(0.25, 0.025, 0.17, m.brass, -0.14, 0.672, 0.35, g); for (const x of [-0.255, -0.025]) box(0.02, 0.06, 0.17, m.brass, x, 0.695, 0.35, g); box(0.25, 0.06, 0.02, m.brass, -0.14, 0.695, 0.43, g);
  // the round plate behind the handle
  const plate = tube(0.115, 0.115, 0.025, m.brass, 0.17, 0.79, 0.275, g, 30); plate.rotation.x = Math.PI / 2;
  // the lid, with a star on top
  tube(0.2, 0.31, 0.12, m.post, 0, MID + 0.405, 0, g, 32); tube(0.315, 0.315, 0.03, m.brass, 0, MID + 0.345, 0, g, 32); const dome = ball(0.2, m.post, MID + 0.46); dome.scale.y = 0.45; if (snowy) { cap(0.3, 0.07, 0.3, 0, MID + 0.56, 0, g); }
  halo(1.7, '#ffcf8a', 0, MID, 0.1, g, 0.3);
  const glass = new T.Mesh(new T.SphereGeometry(BOWL, 40, 28), m.glass); glass.castShadow = glass.receiveShadow = false; add(glass, 0, MID, 0, g);
  const shine = new T.Mesh(new T.TorusGeometry(BOWL * 0.8, 0.016, 8, 20, 0.95), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, depthWrite: false })); add(shine, 0, MID, 0.22, g); shine.rotation.z = 2.1;

  const star = add(new T.Group(), 0, MID + (snowy ? 0.7 : 0.66), 0, g); { const s = new T.Shape(Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.05 : 0.115; return new T.Vector2(Math.cos(a) * q, Math.sin(a) * q); })); mesh(new T.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 1 }).translate(0, 0, -0.015), m.brass, 0, 0, 0, star); tube(0.012, 0.012, 0.12, m.brass, 0, -0.11, 0, star, 8); }
  const handle = add(new T.Group(), 0.17, 0.79, 0.3, g); box(0.2, 0.042, 0.035, m.white, 0, 0, 0.02, handle, 0.015); const knob = mesh(new T.CylinderGeometry(0.03, 0.03, 0.06, 18), m.iron, 0, 0, 0.03, handle); knob.rotation.x = Math.PI / 2; for (const s of [-1, 1]) mesh(new T.SphereGeometry(0.032, 14, 10), m.white, s * 0.1, 0, 0.03, handle);
  moves.push(star, handle);

  // ---- the capsules. Each one is a coloured cup with a pale lid, and they really do lie on top of each other.
  const N = small ? 28 : 38, halfway = Math.PI / 2, cup = new T.SphereGeometry(R, 16, 8, 0, Math.PI * 2, halfway, halfway), lid = new T.SphereGeometry(R * 0.985, 16, 8, 0, Math.PI * 2, 0, halfway), cream = std({ color: '#e4d8bf', roughness: 0.35 });
  const cups = new T.InstancedMesh(cup, std({ color: '#ffffff', roughness: 0.4 }), N), lids = new T.InstancedMesh(lid, cream, N), spare = new T.Object3D(), tints = COLOURS.map(c => new T.Color(c));
  for (const o of [cups, lids]) { o.frustumCulled = false; o.castShadow = o.receiveShadow = false; g.add(o); }
  const at = Array.from({ length: N }, () => new T.Vector3((r() - 0.5) * 0.4, (r() - 0.6) * 0.4, (r() - 0.5) * 0.4)), old = at.map(p => p.clone()), turn = at.map(() => new T.Quaternion().setFromEuler(new T.Euler(r() * 6, r() * 6, r() * 6))), roll = new T.Quaternion(), axis = new T.Vector3(), d = new T.Vector3(); at.forEach((_, i) => cups.setColorAt(i, tints[i % tints.length]));
  let awake = 3, stir = 0, lost = 0;
  /** One small step of falling and bumping. */
  function tumble(dt: number, time: number) {
    for (let i = 0; i < N; i++) { const p = at[i], o = old[i]; d.subVectors(p, o).multiplyScalar(0.985); o.copy(p); p.add(d); p.y -= 9 * dt * dt; if (stir > 0) { const k = stir * 26 * dt * dt; p.x += (-p.z * 2.2 + Math.sin(time * 9 + i * 2.4)) * k; p.z += (p.x * 2.2 + Math.cos(time * 8 + i)) * k; p.y += (0.6 + Math.sin(time * 11 + i * 1.7)) * k * 1.5; } }
    for (let q = 0; q < 3; q++) {
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) { d.subVectors(at[j], at[i]); const far = d.lengthSq(); if (far > 4 * R * R || far < 1e-9) continue; const l = Math.sqrt(far), push = (2 * R - l) / 2 / l; d.multiplyScalar(push); at[i].sub(d); at[j].add(d); }
      for (const p of at) { const l = p.length(); if (l > ROOM) p.multiplyScalar(ROOM / l); if (p.y < -0.3) p.y = -0.3; }
    }
    for (let i = 0; i < N; i++) { d.subVectors(at[i], old[i]); const l = d.length(); if (l > 0.0004) { axis.set(d.z, 0, -d.x); if (axis.lengthSq() > 1e-10) turn[i].premultiply(roll.setFromAxisAngle(axis.normalize(), Math.min(0.3, l / R))); } else old[i].lerp(at[i], 0.5); }
  }
  function show() { for (let i = 0; i < N; i++) { spare.position.copy(at[i]); spare.position.y += MID; spare.quaternion.copy(turn[i]); spare.scale.setScalar(1); spare.updateMatrix(); cups.setMatrixAt(i, spare.matrix); lids.setMatrixAt(i, spare.matrix); } cups.instanceMatrix.needsUpdate = lids.instanceMatrix.needsUpdate = true; }
  for (let i = 0; i < 420; i++) tumble(1 / 120, 0); show();

  // ---- the capsule that comes out, and the paper that flies when it opens
  const hero = add(new T.Group(), 0, 0, 0, g), shell = std({ color: '#c8402f', roughness: 0.35, side: T.DoubleSide }), pale = std({ color: '#e4d8bf', roughness: 0.35, side: T.DoubleSide }), low = mesh(new T.SphereGeometry(R, 30, 14, 0, Math.PI * 2, halfway, halfway), shell, 0, 0, 0, hero), high = mesh(new T.SphereGeometry(R * 0.985, 30, 14, 0, Math.PI * 2, 0, halfway), pale, 0, 0, 0, hero), band = mesh(new T.TorusGeometry(R, R * 0.07, 8, 34), m.brass, 0, 0, 0, hero); band.rotation.x = halfway; for (const o of [low, high, band]) o.castShadow = o.receiveShadow = false; hero.visible = false; hero.userData.whole = true; moves.push(hero);
  const flash = new T.Sprite(new T.SpriteMaterial({ map: (g.userData.glow as T.Texture) ?? null, color: '#ffe3a8', transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, opacity: 0 })); flash.visible = false; flash.renderOrder = 40; g.add(flash);
  const M = small ? 44 : 80, bits = new T.InstancedMesh(new T.PlaneGeometry(0.016, 0.026), new T.MeshBasicMaterial({ color: '#ffffff', side: T.DoubleSide }), M), way = Array.from({ length: M }, () => { const a = r() * 6.283, y = r() * 1.5 - 0.35; return { v: new T.Vector3(Math.cos(a), y + 0.45, Math.sin(a)).multiplyScalar(0.35 + r() * 0.6), s: r() * 9, k: 0.7 + r() * 0.7 }; }); bits.frustumCulled = false; bits.visible = false; way.forEach((_, i) => bits.setColorAt(i, tints[i % tints.length])); g.add(bits);

  let t = -1, done: (() => void) | null = null, ticks = 0, told = 0, swing = 0, late = 0;
  const from = new T.Vector3(), goal = new T.Vector3(), popped = new T.Vector3(), upright = new T.Quaternion(), back = new T.Quaternion(), ease = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
  const tray = new T.Vector3(-0.14, 0.685 + R, 0.345);
  /** A point right in front of you, over the picture of the machine. */
  const before = (eye: T.PerspectiveCamera) => { const tall = eye.aspect < 0.9; goal.set(tall ? 0 : -0.27, tall ? 0.34 : 0.04, 0.5).unproject(eye).sub(eye.position).normalize().multiplyScalar(tall ? 1.35 : 1.15).add(eye.position); g.worldToLocal(goal); };
  const say = (n: number, what: string, strength = 1) => { if (told < n) { told = n; said(what, strength); } };
  return {
    moves,
    pull(f, still) {
      if (still) { f(); return; } if (t >= 0 && t < AT.pop) return;
      done = f; t = 0; ticks = told = 0; let best = 0; at.forEach((p, i) => { if (p.y < at[best].y) best = i; }); lost = best; shell.color.copy(tints[lost % tints.length]); (low.material as Mat).color?.copy(shell.color); hero.visible = flash.visible = bits.visible = false; awake = 6; said('crank');
    },
    step(dt, time, eye, looked) {
      star.rotation.y = time * 0.7; swing += ((looked && t < 0 ? Math.sin(time * 3.2) * 0.16 : 0) - swing) * Math.min(1, dt * 6);
      if (t >= 0) {
        t += dt; const turnK = ease(t / 0.95); handle.rotation.z = -turnK * Math.PI * 2; stir = t < 0.95 ? Math.sin(Math.PI * Math.min(1, t / 0.95)) : 0; const n = Math.floor(turnK * 7.99); if (n > ticks) { ticks = n; said('tick', n); }
        if (t > AT.drop - 0.15 && lost >= 0) { at[lost].set(0, 0.3, 0); old[lost].copy(at[lost]); lost = -1; awake = 4; } // another one drops in at the top
        if (t > AT.drop && t < AT.fly) { say(1, 'drop'); const k = (t - AT.drop) / (AT.fly - AT.drop), e = Math.min(1, k * 1.9), bounce = Math.abs(Math.sin(Math.min(1, k * 1.25) * Math.PI * 2.5)) * 0.05 * (1 - Math.min(1, k * 1.25)); hero.visible = true; hero.position.set(tray.x, tray.y + bounce + (1 - e) * 0.03, tray.z - (1 - e) * 0.14); hero.scale.setScalar(1); hero.rotation.set(e * 5, 0.3, 0.2); from.copy(hero.position); upright.copy(hero.quaternion); }
        if (t >= AT.fly && t < AT.end) {
          say(2, 'fly'); before(eye); const k = ease((t - AT.fly) / (AT.shake - AT.fly)), up = Math.sin(k * Math.PI) * 0.16; g.getWorldQuaternion(back).invert(); back.multiply(eye.getWorldQuaternion(new T.Quaternion()));
          if (t < AT.pop) { hero.position.lerpVectors(from, goal, k); hero.position.y += up; hero.quaternion.slerpQuaternions(upright, back, k); hero.rotateY(Math.PI * 2 * k); const w = Math.max(0, (t - AT.shake) / (AT.pop - AT.shake)); if (w > 0) { say(3, 'shake'); hero.rotateZ(Math.sin(t * 46) * 0.3 * w); hero.scale.setScalar(1.35 + 0.22 * w); } else hero.scale.setScalar(1 + 0.35 * k); for (const o of [low, high]) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); } band.visible = true; }
          else {
            if (done) { say(4, 'pop'); popped.copy(hero.position); band.visible = false; bits.visible = flash.visible = true; flash.position.copy(popped); const f = done; done = null; f(); }
            const q = (t - AT.pop) / (AT.end - AT.pop), e = 1 - (1 - q) ** 3, s = 1.57 * (1 - ease((q - 0.12) / 0.6)); high.position.set(-e * 0.05, e * 0.17, 0); low.position.set(e * 0.03, -e * 0.13, 0); high.rotation.set(-e * 0.5, 0, e * 0.7); low.rotation.set(e * 0.25, 0, -e * 0.3); hero.scale.setScalar(Math.max(0.001, s)); hero.visible = s > 0.01;
            flash.scale.setScalar(0.25 + e * 1.5); flash.material.opacity = 0.95 * (1 - q) ** 2;
          }
        }
        if (t > AT.pop) { late = t - AT.pop; for (let i = 0; i < M; i++) { const { v, s, k } = way[i], drag = 1 - Math.exp(-late * 3.4); spare.position.copy(v).multiplyScalar(drag * 0.75).add(popped); spare.position.y -= 0.16 * late * late + 0.05 * late; spare.rotation.set(late * 5 * k + s, s, late * 4 + s); spare.scale.setScalar(k * Math.max(0, 1 - Math.max(0, late - 1.5) / 1.3)); spare.updateMatrix(); bits.setMatrixAt(i, spare.matrix); } bits.instanceMatrix.needsUpdate = true; }
        if (t > AT.pop + 2.8) { t = -1; stir = 0; bits.visible = flash.visible = hero.visible = false; }
      } else handle.rotation.z = swing;
      if (awake > 0) { awake -= dt; const n = Math.min(4, Math.max(1, Math.round(dt * 120))); for (let i = 0; i < n; i++) tumble(1 / 120, time); show(); }
    },
  };
}
