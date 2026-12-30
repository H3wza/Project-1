// The sleepy dog of The Workshop. It lies on its blanket and snores. When you press it, it lifts its head, looks at you and wags its tail,
// and a few seconds later it goes back to sleep.
import * as T from 'three';
import { fuse, kit } from '../kit';

const ease = (k: number) => k * k * (3 - 2 * k), near = (a: number, b: number, k: number) => a + (b - a) * k, held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function dog(to: T.Object3D, glow: T.Texture, small: boolean, says: (what: 'snore' | 'woof' | 'sigh') => void) {
  const n = small ? 18 : 28, mat = (color: string, roughness = 0.9) => new T.MeshStandardMaterial({ color, roughness });
  const fur = mat('#efe3cf'), tan = mat('#b06f3a'), ink = mat('#231d1b', 0.35), strap = mat('#2f3236', 0.6), brass = new T.MeshStandardMaterial({ color: '#d9a748', roughness: 0.4, metalness: 0.5 }), shine = new T.MeshBasicMaterial({ color: '#fff' });
  const root = new T.Group(); to.add(root); const { add, mesh } = kit(root, glow);
  const ball = (m: T.Material, x: number, y: number, z: number, a: number, b: number, c: number, on: T.Object3D) => { const o = mesh(new T.SphereGeometry(1, n, Math.round(n * 0.7)), m, x, y, z, on); o.scale.set(a, b, c); return o; };

  // ---- the body, lying down with the front paws stretched out
  const body = add(new T.Group()); ball(fur, 0, 0.135, -0.1, 0.148, 0.128, 0.25, body); ball(fur, 0, 0.15, 0.08, 0.125, 0.13, 0.13, body); ball(tan, 0.012, 0.165, -0.13, 0.139, 0.108, 0.17, body);
  for (const s of [-1, 1]) {
    ball(fur, s * 0.115, 0.095, -0.21, 0.075, 0.098, 0.125, body); ball(fur, s * 0.165, 0.032, -0.1, 0.036, 0.032, 0.085, body);
    const leg = mesh(new T.CapsuleGeometry(0.038, 0.18, 8, n), fur, s * 0.088, 0.04, 0.23, body); leg.rotation.x = Math.PI / 2; leg.rotation.z = s * 0.07; ball(fur, s * 0.094, 0.037, 0.355, 0.046, 0.037, 0.055, body);
    for (const k of [-0.016, 0.016]) { const toe = mesh(new T.CapsuleGeometry(0.0022, 0.02, 3, 6), tan, s * 0.094 + k, 0.042, 0.405, body); toe.rotation.x = -0.75; }
  }
  // ---- the tail, on a hinge
  const tail = add(new T.Group(), 0, 0.17, -0.325), curve = new T.CatmullRomCurve3([[0, 0, 0.03], [0.03, 0.03, -0.06], [0.1, 0.05, -0.12], [0.17, 0.09, -0.11]].map(p => new T.Vector3(...p as [number, number, number])));
  { const g = new T.TubeGeometry(curve, 16, 0.026, 10), p = g.attributes.position; for (let i = 0; i <= 16; i++) { const c = curve.getPointAt(i / 16), k = 1 - 0.55 * (i / 16); for (let j = 0; j <= 10; j++) { const q = i * 11 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * k, c.y + (p.getY(q) - c.y) * k, c.z + (p.getZ(q) - c.z) * k); } } g.computeVertexNormals(); mesh(g, tan, 0, 0, 0, tail); const e = curve.getPointAt(1); ball(fur, e.x, e.y, e.z, 0.018, 0.018, 0.018, tail); }
  // ---- the head: `neck` joins it to the body wherever it is
  const neck = add(new T.Group(), 0, 0.17, 0.12), pole = mesh(new T.CylinderGeometry(0.072, 0.098, 1, n, 1), fur, 0, 0.5, 0, neck), collar = add(new T.Group()); void pole;
  mesh(new T.TorusGeometry(0.083, 0.013, 8, n * 2), strap, 0, 0, 0, collar).rotation.x = Math.PI / 2; const tag = mesh(new T.CylinderGeometry(0.02, 0.02, 0.005, 18), brass, 0, -0.022, 0.094, collar); tag.rotation.x = Math.PI / 2;
  const head = add(new T.Group()); ball(fur, 0, 0.012, 0, 0.102, 0.093, 0.098, head); ball(fur, 0, -0.026, 0.082, 0.058, 0.046, 0.072, head); for (const s of [-1, 1]) ball(fur, s * 0.026, -0.038, 0.112, 0.034, 0.03, 0.036, head);
  ball(tan, 0.045, 0.034, 0.018, 0.063, 0.074, 0.082, head); ball(tan, 0, 0.035, -0.032, 0.0985, 0.079, 0.075, head); ball(ink, 0, -0.004, 0.147, 0.0235, 0.0175, 0.0155, head); ball(shine, 0.007, 0.007, 0.158, 0.005, 0.0028, 0.003, head); { const m = mesh(new T.CapsuleGeometry(0.0022, 0.022, 3, 6), ink, 0, -0.032, 0.1475, head); m.rotation.x = 0.1; }
  const ears = [-1, 1].map(s => { const g = add(new T.Group(), s * 0.078, 0.068, -0.012, head), e = ball(tan, s * 0.02, -0.062, 0.008, 0.02, 0.078, 0.046, g); e.rotation.z = s * 0.16; return g; });
  const lids = [-1, 1].map(s => { const a = mesh(new T.TorusGeometry(0.0155, 0.0028, 6, 16, Math.PI), ink, s * 0.043, 0.024, 0.0935, head); a.rotation.set(-0.12, s * 0.42, Math.PI); return a; });
  const eyes = [-1, 1].map(s => { const g = add(new T.Group(), s * 0.042, 0.022, 0.085, head); ball(ink, 0, 0, 0, 0.0155, 0.018, 0.012, g); ball(shine, 0.005, 0.007, 0.0105, 0.0046, 0.0046, 0.003, g); return g; });
  fuse(body); fuse(tail); fuse(head, [...ears, ...eyes, ...lids]); for (const e of [...ears, ...eyes]) fuse(e); fuse(collar);
  root.traverse(o => { o.castShadow = o.receiveShadow = false; });

  // ---- what it does
  let up = 0, awake = 0, wag = 0, clock = 0, breath = 0, blink = 2, twitch = -1, look = 0, tip = 0, snored = true, sighed = true; const from = new T.Vector3(), aim = new T.Vector3(), low = new T.Vector3(0.012, 0.118, 0.292), high = new T.Vector3(0, 0.355, 0.215), link = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function pose(open: boolean) {
    const e = ease(up); head.position.lerpVectors(low, high, e); head.position.y += Math.sin(Math.PI * e) * 0.02; head.position.x += Math.sin(Math.PI * e) * 0.03;
    head.rotation.set(near(0.13, 0.02, e), look * e, near(-0.1, tip, e)); for (const [i, s] of [-1, 1].entries()) ears[i].rotation.set(near(-0.35, 0, e), 0, near(s * 0.42, s * (0.12 + (twitch >= 0 && !i ? Math.sin(twitch * 30) * 0.25 : 0)), e));
    if (twitch >= 0 && up < 0.2) ears[0].rotation.x += Math.sin(twitch * 26) * 0.22; for (const o of eyes) o.visible = open; for (const o of lids) o.visible = !open;
    link.set(head.position.x, head.position.y - 0.02, head.position.z - 0.045).sub(neck.position); const long = link.length(); neck.scale.set(1, long, 1); neck.quaternion.setFromUnitVectors(UP, link.clone().normalize()); collar.position.copy(neck.position).addScaledVector(link, 0.5); collar.quaternion.copy(neck.quaternion); collar.scale.setScalar(near(1.03, 1.05, e));
  }
  pose(false);
  return {
    root,
    poke() { if (!awake) says('woof'); else if (awake < 3.4) { tip = tip > 0 ? -0.26 : 0.26; says('sigh'); } awake = 5.2; snored = sighed = false; },
    /** An ear moves when something falls or is hammered near it. */
    hear() { if (twitch < 0) twitch = 0; },
    /** For people who asked for less motion: awake or asleep, with nothing in between. */
    still(on: boolean) { awake = 0; up = on ? 1 : 0; look = tip = 0; tail.rotation.set(0, on ? 0.4 : 0, 0); pose(on); },
    step(dt: number, seen: T.Vector3) {
      clock += dt; awake = Math.max(0, awake - dt); const goal = awake > 0.9 ? 1 : 0; up = held(up + (goal ? dt / 0.55 : -dt / 1.25), 0, 1); wag = near(wag, awake > 1.3 ? 1 : 0, Math.min(1, dt * 4));
      root.updateWorldMatrix(true, false); from.copy(seen); root.worldToLocal(from); aim.subVectors(from, high); look = near(look, held(Math.atan2(aim.x, aim.z), -0.9, 0.9), Math.min(1, dt * 3)); if (!awake) tip = near(tip, 0, Math.min(1, dt * 3));
      breath += dt * near(1.35, 2.1, up); const b = Math.sin(breath); body.scale.set(1 + b * 0.012, 1 + b * 0.02, 1); if (b > 0.98 && !snored && up === 0) { snored = true; says('snore'); } if (b < 0) snored = false; if (up < 0.4 && !sighed && !goal) { sighed = true; says('sigh'); }
      if (twitch >= 0) { twitch += dt; if (twitch > 0.42) twitch = -1; } else if (Math.random() < dt / 11) twitch = 0;
      blink -= dt; if (blink < -0.12) blink = 1.6 + Math.random() * 2.6; tail.rotation.y = Math.sin(clock * 13) * 0.55 * wag; tail.rotation.x = wag * 0.35; body.rotation.z = Math.sin(clock * 13 + 0.6) * 0.018 * wag; pose(up > 0.45 && blink > 0);
    },
  };
}
