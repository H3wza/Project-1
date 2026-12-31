// The toy train of The Ribbon Room. It runs on a shelf along three walls, and gets one more wagon for every gift that somebody finishes.
// It follows you: whichever wall you look at, the train comes to that wall and shunts up and down there.
import * as T from 'three';
import { bow } from './bow';
import { kit } from './kit';
import { BLUSH, CREAM, DEEP, GOLD, RED, ROSE } from './papers';
import type { Says } from './teddy';
import { tint, type Coats } from './tint';

export const WAGONS = 5;
const ENGINE = 0.37, WAGON = 0.285, held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The line of the track: up the left wall, along the back and down the right wall, with round corners. `s` is how far along it is, in metres. */
export function track(x: number, back: number, front: number, r: number) {
  const a = front - back - r, q = Math.PI * r / 2, b = 2 * (x - r), long = a * 2 + q * 2 + b;
  const at = (s: number) => {
    if (s < a) return { x: -x, z: front - s, turn: Math.PI / 2 }; s -= a; if (s < q) { const k = s / r; return { x: -x + r - Math.cos(k) * r, z: back + r - Math.sin(k) * r, turn: Math.PI / 2 - k }; } s -= q;
    if (s < b) return { x: -x + r + s, z: back, turn: 0 }; s -= b; if (s < q) { const k = s / r; return { x: x - r + Math.sin(k) * r, z: back + r - Math.cos(k) * r, turn: -k }; } s -= q; return { x, z: back + r + s, turn: -Math.PI / 2 };
  };
  return { long, at, /** How far along the back wall, the left wall or the right wall a point is. */ back: (px: number) => a + q + (px + x - r), left: (pz: number) => front - pz, right: (pz: number) => a + q * 2 + b + pz - back - r };
}
export type Track = ReturnType<typeof track>;

export function train(scene: T.Object3D, glow: T.Texture, small: boolean, coat: Coats, way: Track, y: number, says: Says) {
  const { add, mesh, box, tube, light } = kit(scene, glow), n = small ? 16 : 26, paint = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.5 }), gold = new T.MeshStandardMaterial({ color: GOLD, roughness: 0.3, metalness: 1 });
  const red = paint(RED), deep = paint(DEEP), cream = paint(CREAM), rose = paint(ROSE), blush = paint(BLUSH), dark = paint('#2b1a17'), oak = paint('#a9713f');
  const wheel = (r: number, x: number, z: number, to: T.Object3D, c: T.Material) => { const w = tube(r, r, 0.014, c, x, r, z, to, n); w.rotation.x = Math.PI / 2; const k = tube(r * 0.36, r * 0.36, 0.019, gold, x, r, z, to, 12); k.rotation.x = Math.PI / 2; return w; };
  const cars: T.Group[] = [];
  // the engine points to the right
  const engine = add(new T.Group(), 0, 0, 0, scene), rods: T.Group[] = []; {
    box(0.3, 0.026, 0.1, deep, 0, 0.056, 0, engine, 0.008); const boiler = tube(0.047, 0.047, 0.17, red, 0.055, 0.118, 0, engine, n); boiler.rotation.z = Math.PI / 2; for (const x of [-0.012, 0.06, 0.128]) { const b = tube(0.0485, 0.0485, 0.009, gold, x, 0.118, 0, engine, n); b.rotation.z = Math.PI / 2; } const nose = mesh(new T.SphereGeometry(0.043, n, n / 2), deep, 0.14, 0.118, 0, engine); nose.scale.x = 0.35; mesh(new T.SphereGeometry(0.01, 12, 8), gold, 0.157, 0.118, 0, engine);
    tube(0.021, 0.014, 0.062, deep, 0.1, 0.186, 0, engine, n); tube(0.025, 0.022, 0.012, gold, 0.1, 0.219, 0, engine, n); mesh(new T.SphereGeometry(0.019, n, n / 2), gold, 0.03, 0.165, 0, engine);
    box(0.092, 0.075, 0.108, red, -0.092, 0.104, 0, engine, 0.008); for (const x of [-0.13, -0.054]) for (const z of [-0.045, 0.045]) box(0.012, 0.07, 0.012, red, x, 0.172, z, engine, 0.003); box(0.118, 0.016, 0.128, cream, -0.092, 0.213, 0, engine, 0.007); box(0.05, 0.036, 0.112, cream, -0.092, 0.106, 0, engine, 0.004);
    for (const z of [-0.053, 0.053]) { wheel(0.036, -0.09, z, engine, cream); wheel(0.036, 0.01, z, engine, cream); wheel(0.024, 0.098, z, engine, cream); const rod = add(new T.Group(), -0.04, 0.036, z * 1.24, engine); box(0.112, 0.008, 0.006, gold, 0, 0, 0, rod, 0.002); rods.push(rod); } const guard = mesh(new T.ConeGeometry(0.052, 0.04, 4), gold, 0.156, 0.032, 0, engine); guard.rotation.set(0, Math.PI / 4, -Math.PI / 2); guard.scale.z = 1; box(0.03, 0.009, 0.012, gold, -0.166, 0.05, 0, engine, 0.003);
    rods.forEach(o => tint(o, coat)); tint(engine, coat, rods); cars.push(engine); }
  const lampGlow = light(0.2, '#ffd08a', 0.19, 0.12, 0, engine, 0.5);
  const under = (g: T.Group, c: T.Material) => { box(0.23, 0.022, 0.098, c, 0, 0.05, 0, g, 0.007); for (const x of [-0.07, 0.07]) for (const z of [-0.05, 0.05]) wheel(0.026, x, z, g, cream); box(0.04, 0.009, 0.012, gold, -0.128, 0.05, 0, g, 0.003); }, parcel = (g: T.Group, x: number, by: number, w: number, h: number, d: number, c: T.Material, r: T.Material, knot = 0.085) => { box(w, h, d, c, x, by + h / 2, 0, g, 0.004); box(0.014, h + 0.003, d + 0.003, r, x, by + h / 2, 0, g, 0.001); box(w + 0.003, h + 0.003, 0.014, r, x, by + h / 2, 0, g, 0.001); const b = bow(knot, r, 0.34, small ? 5 : 7, 0.3); b.rotation.x = -0.9; b.position.set(x, by + h + 0.006, 0.004); g.add(b); };
  const tray = (g: T.Group, c: T.Material) => { for (const z of [-0.046, 0.046]) box(0.23, 0.04, 0.009, c, 0, 0.08, z, g, 0.003); for (const x of [-0.111, 0.111]) box(0.009, 0.04, 0.098, c, x, 0.08, 0, g, 0.003); };
  const LOADS: ((g: T.Group) => void)[] = [
    g => { tray(g, cream); parcel(g, 0, 0.062, 0.12, 0.09, 0.075, red, gold); },
    g => { tray(g, rose); for (const [i, c] of [cream, red, blush].entries()) mesh(new T.SphereGeometry(0.036, n, n / 2), c, (i - 1) * 0.068, 0.1, 0, g); mesh(new T.SphereGeometry(0.034, n, n / 2), rose, 0.034, 0.152, 0, g); mesh(new T.SphereGeometry(0.034, n, n / 2), gold, -0.034, 0.152, 0, g); },
    g => { tray(g, red); parcel(g, -0.052, 0.062, 0.085, 0.125, 0.072, cream, red); parcel(g, 0.055, 0.062, 0.082, 0.062, 0.072, blush, gold, 0.07); },
    g => { tray(g, cream); for (const [i, c] of [red, gold, rose].entries()) { const s = add(new T.Group(), (i - 1) * 0.066, 0.108, 0, g); for (const z of [-0.022, 0.022]) { const d = tube(0.037, 0.037, 0.006, cream, 0, 0, z, s, n); d.rotation.x = Math.PI / 2; } const q = tube(0.031, 0.031, 0.04, c, 0, 0, 0, s, n); q.rotation.x = Math.PI / 2; const hole = tube(0.008, 0.008, 0.052, oak, 0, 0, 0, s, 10); hole.rotation.x = Math.PI / 2; } },
    g => { box(0.2, 0.085, 0.09, red, 0, 0.108, 0, g, 0.007); box(0.235, 0.016, 0.115, cream, 0, 0.157, 0, g, 0.007); box(0.085, 0.03, 0.075, red, 0, 0.176, 0, g, 0.005); box(0.105, 0.012, 0.092, cream, 0, 0.196, 0, g, 0.005); for (const x of [-0.06, 0, 0.06]) box(0.036, 0.036, 0.094, dark, x, 0.118, 0, g, 0.004); },
  ];
  const lit = new T.MeshBasicMaterial({ color: '#ffd38c' }); LOADS.forEach((load, i) => { const g = add(new T.Group(), 0, 0, 0, scene); under(g, i % 2 ? deep : red); load(g); tint(g, coat); if (i === 4) for (const x of [-0.06, 0, 0.06]) mesh(new T.PlaneGeometry(0.026, 0.026), lit, x, 0.118, 0.0476, g).castShadow = false; cars.push(g); });
  // steam, drawn as a few soft puffs
  const PUFFS = small ? 5 : 8, puffs = Array.from({ length: PUFFS }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#fff6ea', transparent: true, opacity: 0, depthWrite: false })); s.userData.k = i / PUFFS; scene.add(s); return s; }), funnel = new T.Vector3();

  let built = 0, target = 0, putting = -1, since = 0, s = way.back(0.9), speed = 0, goal = s, rest = 1.5, mid = s, clock = 0, roll = 0, toot = -1;
  /** From the middle of the engine back to the middle of each wagon. */
  const behind = (i: number) => (i ? ENGINE / 2 + WAGON * (i - 0.5) : 0), tail = () => behind(built + (putting >= 0 ? 1 : 0));
  function lay() { cars.forEach((c, i) => { c.visible = i <= built || (putting >= 0 && i === built + 1); if (!c.visible) return; const p = way.at(held(s - behind(i), 0.05, way.long - 0.05)); c.position.set(p.x, y, p.z); c.rotation.y = p.turn; }); }
  const middle = () => mid + tail() / 2;
  s = goal = middle(); lay();
  return {
    set(parts: number, before = parts) { target = held(parts, 0, WAGONS); built = Math.min(target, held(before, 0, WAGONS)); putting = -1; s = goal = held(middle(), 0.6, way.long - 0.3); lay(); },
    count: () => built, more: () => built < target, finish() { built = target; putting = -1; s = goal = middle(); lay(); },
    /** The part of the track that people are looking at. */
    look(at: number, now = false) { if (Math.abs(at - mid) < 0.01) return; mid = at; goal = middle(); rest = 0; if (now) { s = goal; speed = 0; lay(); } },
    whistle() { if (toot < 0) { toot = 0; says('toot'); } },
    light(night: number, warm: number) { lit.color.set('#ffd38c').multiplyScalar(0.35 + 0.75 * warm * (0.5 + 0.5 * night)); lampGlow.material.opacity = 0.55 * night * warm; },
    still() { for (const p of puffs) p.material.opacity = 0; },
    step(dt: number, ready: boolean) {
      clock += dt;
      // the next wagon comes down from above, and clicks on
      if (putting < 0 && ready && built < target && Math.abs(goal - s) < 0.02) { putting = built; since = 0; says('build'); }
      if (putting >= 0) { since += dt; const k = Math.min(1, since / 0.75), e = 1 - (1 - k) ** 3, bounce = k === 1 ? Math.max(0, Math.sin((since - 0.75) * 14)) * Math.exp(-(since - 0.75) * 9) * 0.03 : 0, c = cars[built + 1]; lay(); c.position.y = y + (1 - e) * 0.42 + bounce; c.scale.setScalar(0.5 + 0.5 * e); if (since > 1.25) { c.scale.setScalar(1); built++; putting = -1; goal = middle(); says(built >= WAGONS ? 'awake' : 'click'); if (built >= WAGONS) toot = 0; } }
      else {
        const gap = goal - s, off = Math.abs(gap); if (off < 0.006) { speed = 0; if (ready) rest -= dt; if (rest < 0) { rest = 3.5 + Math.random() * 4; goal = middle() + (goal > middle() + 0.02 ? -1 : 1) * (0.14 + Math.random() * 0.16); says('roll', 2); } }
        else { const top = Math.min(off > 1.2 ? 1.15 : 0.16, Math.sqrt(off * 0.55) + 0.012); speed += (top * Math.sign(gap) - speed) * Math.min(1, dt * 2.6); const go = Math.min(off, Math.abs(speed) * dt) * Math.sign(gap); s += go; roll -= go / 0.036; lay(); }
      }
      rods.forEach((r, i) => { r.position.x = -0.04 + Math.cos(roll + i * 1.57) * 0.014; r.position.y = 0.036 + Math.sin(roll + i * 1.57) * 0.014; });
      if (toot >= 0) { toot += dt; if (toot > 1.6) toot = -1; } const strong = toot >= 0 ? 1 : Math.min(1, Math.abs(speed) * 5);
      funnel.set(0.1, 0.235, 0); engine.localToWorld(funnel); for (const p of puffs) { const was = p.userData.k as number; p.userData.k = (was + dt / 1.7) % 1; const k = p.userData.k as number; if (k < was) { p.userData.x = funnel.x; p.userData.y = funnel.y; p.userData.z = funnel.z; p.userData.a = strong; } if (p.userData.x === undefined) continue; p.position.set(p.userData.x + Math.sin(clock + was * 9) * 0.015 * k, p.userData.y + k * 0.2, p.userData.z + k * 0.03); p.scale.setScalar(0.05 + k * 0.17); p.material.opacity = 0.42 * p.userData.a * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - k * 0.4); }
    },
  };
}
