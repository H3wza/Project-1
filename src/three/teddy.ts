// The teddy bear of The Ribbon Room. It is a plush bear with a brass key in its back, and it waddles along the table like a wind-up toy:
// the key turns, it walks a little, slows down, stops to look at you, and sets off again.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bow } from './bow';
import { kit } from './kit';
import { GOLD, RED } from './papers';
import { tint, type Coats } from './tint';

const FUR = '#b57a45', PALE = '#ecd3a8';
const soft = (k: number) => k * k * (3 - 2 * k), held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), near = (a: number, b: number, k: number) => a + (b - a) * k;
export type Says = (what: string, time?: number) => void;

export function teddy(scene: T.Object3D, glow: T.Texture, small: boolean, coat: Coats, lane: { left: number; right: number; y: number; z: number; size: number; /** Something it never stops in front of. */ clear: number }, says: Says) {
  const { add } = kit(scene, glow), n = small ? 16 : 26, SHELLS = small ? 9 : 16;
  // Plush: the same skin many times, each a little further out, with only the tips of the hairs left in the outer ones.
  const plush = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
  plush.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float layer;varying float vLayer;varying vec3 vRoot;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer=layer;vRoot=position;transformed+=normal*layer*.0138;transformed.y-=layer*layer*.004;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLayer;varying vec3 vRoot;float rnd(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=vRoot/.0043;q+=.6*sin(vRoot.yzx*90.);vec3 id=floor(q);float hair=rnd(id),d=length(fract(q)-.5);if(vLayer>0.&&vLayer>(.3+.7*hair)*(1.12-d*d*1.5))discard;
        diffuseColor.rgb*=(.6+.5*vLayer)*(.9+.2*rnd(id+7.));`);
  };
  plush.customProgramCacheKey = () => 'plush';
  const ball = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, c: string, tilt = 0) => { const g = new T.SphereGeometry(r, n, Math.round(n * 0.7)).toNonIndexed(); g.scale(sx, sy, sz); if (tilt) g.rotateZ(tilt); g.translate(x, y, z); g.deleteAttribute('uv'); const col = new T.Color(c), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([col.r, col.g, col.b], i); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
  const furry = (to: T.Object3D, parts: T.BufferGeometry[]) => { const one = mergeGeometries(parts), g = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color']) g.setAttribute(k, one.attributes[k]); g.instanceCount = SHELLS; g.setAttribute('layer', new T.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1)); one.computeBoundingSphere(); g.boundingSphere = one.boundingSphere; const m = new T.Mesh(g, plush); to.add(m); return m; };
  const std = (color: string, roughness = 0.5, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness }), black = std('#1a100c'), brass = std(GOLD, 0.3, 1), ribbon = std(RED), thread = std('#4a2a1a');

  const bear = add(new T.Group(), lane.left, lane.y, lane.z, scene), body = add(new T.Group(), 0, 0, 0, bear), head = add(new T.Group(), 0, 0.3, 0, body), key = add(new T.Group(), 0, 0.2, -0.105, body); bear.scale.setScalar(lane.size);
  const arms = [-1, 1].map(s => add(new T.Group(), s * 0.092, 0.262, 0.005, body)), legs = [-1, 1].map(s => add(new T.Group(), s * 0.056, 0.098, 0, bear));
  const mesh = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, to: T.Object3D) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); to.add(o); return o; };
  furry(body, [ball(0.1, 1.08, 1.16, 0.98, 0, 0.175, 0, FUR), ball(0.069, 1, 1.12, 0.78, 0, 0.166, 0.057, PALE), ball(0.024, 1, 1, 1, 0, 0.1, -0.095, FUR)]);
  furry(head, [ball(0.092, 1.1, 0.98, 0.98, 0, 0.075, 0, FUR), ball(0.043, 1.12, 0.84, 0.95, 0, 0.05, 0.075, PALE), ...[-1, 1].flatMap(s => [ball(0.036, 1, 1, 0.62, s * 0.073, 0.148, -0.004, FUR), ball(0.021, 1, 1, 0.5, s * 0.073, 0.147, 0.016, PALE)])]);
  arms.forEach((g, i) => { const s = i ? 1 : -1; furry(g, [ball(0.037, 1, 1.85, 1, s * 0.022, -0.052, 0, FUR, s * 0.24), ball(0.021, 1, 0.9, 0.5, s * 0.04, -0.108, 0.02, PALE)]); });
  legs.forEach((g, i) => { const s = i ? 1 : -1; furry(g, [ball(0.043, 1, 1.35, 1, s * 0.004, -0.035, 0, FUR), ball(0.04, 1.02, 0.74, 1.4, s * 0.006, -0.067, 0.026, FUR)]); });
  // eyes with a small light in them, a nose and a stitched smile
  const eyes = [-1, 1].map(s => { const e = add(new T.Group(), s * 0.0375, 0.09, 0.0905, head); mesh(new T.SphereGeometry(0.0118, 16, 12), black, 0, 0, 0, e); mesh(new T.SphereGeometry(0.0034, 8, 6), new T.MeshBasicMaterial({ color: '#fff' }), 0.0035, 0.0045, 0.0098, e); return e; });
  { const nose = mesh(new T.SphereGeometry(0.0165, 16, 12), black, 0, 0.069, 0.124, head); nose.scale.set(1.15, 0.78, 0.7); const line = (pts: number[][]) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p as [number, number, number]))), 10, 0.0021, 5), thread, 0, 0, 0, head); line([[0, 0.06, 0.1305], [0, 0.045, 0.1315]]); for (const s of [-1, 1]) line([[0, 0.045, 0.1315], [s * 0.011, 0.036, 0.129], [s * 0.023, 0.041, 0.122]]); }
  { const b = bow(0.165, ribbon, 0.36, small ? 7 : 11, 0.3); b.position.set(0, 0.284, 0.083); b.rotation.x = -0.12; body.add(b); const c = mesh(new T.TorusGeometry(0.068, 0.0085, 8, 36), ribbon, 0, 0.29, 0.004, body); c.rotation.x = Math.PI / 2 - 0.1; c.scale.set(1.06, 1, 1.4); }
  { const stem = mesh(new T.CylinderGeometry(0.0065, 0.0065, 0.06, 10), brass, 0, 0, -0.022, key); stem.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(0.023, 0.0068, 8, 22), brass, s * 0.026, 0, -0.052, key); r.scale.y = 0.85; } }
  tint(key, coat); tint(head, coat, eyes); tint(body, coat, [head, key, ...arms]); eyes.forEach(e => tint(e, coat));
  const shade = new T.Mesh(new T.PlaneGeometry(0.62, 0.5), new T.MeshBasicMaterial({ color: '#1c0806', map: glow, transparent: true, opacity: 0.6, depthWrite: false })); shade.rotation.x = -Math.PI / 2; add(shade, lane.left, lane.y + 0.004, lane.z, scene);

  let goal = near(lane.left, lane.right, 0.3), speed = 0, stride = 0, facing = 0.2, rest = 2.4, wound = 1, hug = -1, blink = 2, clock = 0, lastFoot = 0, walking = false, turnFirst = 0; bear.position.x = goal; shade.position.x = goal; const from = new T.Vector3();
  return {
    bear, x: () => bear.position.x,
    /** It was pressed: it jumps for joy and holds up its arms. */
    poke() { if (hug < 0) { hug = 0; says('bear'); } },
    light(night: number) { shade.material.opacity = near(0.5, 0.72, night); },
    /** Where it stands when nothing may move. */
    still() { bear.rotation.y = 0.12; body.rotation.set(0, 0, 0); arms.forEach((a, i) => { a.rotation.set(0, 0, (i ? 1 : -1) * 0.12); }); },
    step(dt: number, seen: T.Vector3, to: T.Vector3 | null, ready: boolean) {
      clock += dt; const x = bear.position.x, gap = goal - x, off = Math.abs(gap);
      if (!walking) { speed = near(speed, 0, Math.min(1, dt * 9)); if (ready && hug < 0) rest -= dt; if (rest < 0) { let next: number; do next = lane.left + Math.random() * (lane.right - lane.left); while (Math.abs(next - x) < 0.35 || Math.abs(next - lane.clear) < 0.3); goal = next; walking = true; wound = 1; turnFirst = 0.5; says('wind'); } }
      else if (off < 0.012) { walking = false; rest = 5 + Math.random() * 5; }
      // look: along the way while it walks, and otherwise at you or at your mouse
      const aim = to ?? seen; from.set(x, lane.y + 0.4 * lane.size, lane.z); const yaw = Math.atan2(aim.x - from.x, aim.z - from.z), pitch = Math.atan2(aim.y - from.y, Math.hypot(aim.x - from.x, aim.z - from.z)), way = Math.sign(gap) * 1.02;
      facing = near(facing, walking ? way : held(yaw, -0.7, 0.7) * 0.6, Math.min(1, dt * 4)); turnFirst -= dt;
      // a spring drives it, so it starts briskly and gets slower towards the end
      if (walking && turnFirst < 0) { wound = Math.max(0.45, wound - dt * 0.09); speed = near(speed, Math.min(0.17 * wound, off * 1.6 + 0.03), Math.min(1, dt * 4)); } const moved = Math.min(off, speed * dt) * Math.sign(gap); if (walking) { bear.position.x += moved; stride += Math.abs(moved) * 34 / lane.size; }
      const pace = held(speed / 0.09, 0, 1), sway = Math.sin(stride), foot = Math.floor(stride / Math.PI); if (foot !== lastFoot) { lastFoot = foot; if (walking && pace > 0.3) says('step'); }
      legs.forEach((l, i) => { const s = i ? 1 : -1; l.rotation.x = sway * s * 0.42 * pace; l.position.y = 0.098 + Math.max(0, Math.cos(stride) * s) * 0.017 * pace; });
      body.rotation.z = Math.cos(stride) * 0.085 * pace; body.rotation.y = -sway * 0.07 * pace; body.position.y = Math.abs(Math.cos(stride)) * 0.007 * pace; key.rotation.z -= dt * (walking ? 5 * wound : 0.0);
      let up = 0, lift = 0; if (hug >= 0) { hug += dt; const k = held(Math.min(hug / 0.3, (1.9 - hug) / 0.45), 0, 1); lift = soft(k); up = Math.abs(Math.sin(held(hug / 1.1, 0, 1) * Math.PI * 2)) * 0.05; if (hug > 1.9) hug = -1; }
      arms.forEach((a, i) => { const s = i ? 1 : -1; a.rotation.x = -sway * s * 0.5 * pace - lift * 0.35; a.rotation.z = s * (0.12 + lift * (2.15 + Math.sin(clock * 12) * 0.13) + Math.sin(clock * 1.6) * 0.015); });
      bear.position.y = lane.y + up * lane.size; bear.rotation.y = facing; shade.position.x = bear.position.x; shade.scale.setScalar(1 - up * 3);
      const q = Math.min(1, dt * 4.5); head.rotation.y = near(head.rotation.y, held(walking ? 0 : yaw - facing, -0.6, 0.6), q); head.rotation.x = near(head.rotation.x, walking ? 0.02 : held(-pitch, -0.3, 0.25), q); head.rotation.z = near(head.rotation.z, walking ? -Math.cos(stride) * 0.05 : Math.sin(clock * 0.45) * 0.09, q);
      blink -= dt; if (blink < -0.12) blink = 2 + Math.random() * 4; eyes.forEach(e => { e.scale.y = blink < 0 ? 0.12 : 1; });
    },
    box(b: T.Box3) { const p = bear.position, k = lane.size; b.min.set(p.x - 0.15 * k, lane.y, p.z - 0.13 * k); b.max.set(p.x + 0.15 * k, lane.y + 0.5 * k, p.z + 0.15 * k); },
  };
}
