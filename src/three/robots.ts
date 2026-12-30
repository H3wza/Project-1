// The two robots of The Spark Shop. The big one stands on the workbench and gets one more part for every electronics project that is finished.
// Until then you see the missing parts as thin blue light. The small one rolls along the bench and looks at your mouse.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { PARTS } from '../lib/robot';
import { fuse, kit } from './kit';

/** What the robots are doing, so it can be heard. The number is how long it takes, in seconds. */
export type Says = (what: 'roll' | 'turn' | 'beep' | 'happy' | 'build' | 'awake' | 'lamp', time?: number) => void;

const BIG = 1.24, TINY = 1.5;
const ease = (k: number) => k * k * (3 - 2 * k), near = (a: number, b: number, k: number) => a + (b - a) * k, held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function robots(scene: T.Scene, glow: T.Texture, small: boolean, at: { x: number; z: number; top: number }, says: Says) {
  const n = small ? 20 : 32, shell = new T.MeshStandardMaterial({ color: '#efe9dd', roughness: 0.3, metalness: 0.05 }), dark = new T.MeshStandardMaterial({ color: '#15191c', roughness: 0.16, metalness: 0.3 }), grey = new T.MeshStandardMaterial({ color: '#3a4247', roughness: 0.42, metalness: 0.55 }), brass = new T.MeshStandardMaterial({ color: '#d2a04c', roughness: 0.28, metalness: 1 }), teal = new T.MeshStandardMaterial({ color: '#2f6f78', roughness: 0.34, metalness: 0.1 });
  const eyes = new T.MeshBasicMaterial({ color: '#8fe6ff' }), chestGlow = new T.MeshBasicMaterial({ color: '#8fe6ff' }), tip = new T.MeshBasicMaterial({ color: '#ffb84f' }), little = new T.MeshBasicMaterial({ color: '#8fe6ff' });
  const ghost = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 1 }, t: { value: 0 } },
    vertexShader: 'varying vec3 n,e;varying float y;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);y=(modelMatrix*vec4(position,1.)).y;gl_Position=projectionMatrix*p;}',
    fragmentShader: `varying vec3 n,e;varying float y;uniform float k,t;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),2.2),l=.75+.25*sin(y*260.-t*2.);gl_FragColor=vec4(vec3(.25,.72,1.)*(r*.95+.045)*l*k,1.);
#include <colorspace_fragment>
}` });
  const { add, mesh, tube } = kit(scene, glow), solid = <M extends T.Mesh>(m: M) => { m.castShadow = m.receiveShadow = false; return m; };
  const rounded = (w: number, h: number, d: number, r: number, mat: T.Material, x: number, y: number, z: number, to: T.Object3D) => mesh(new RoundedBoxGeometry(w, h, d, small ? 4 : 6, r), mat, x, y, z, to), ball = (r: number, mat: T.Material, x: number, y: number, z: number, to: T.Object3D) => mesh(new T.SphereGeometry(r, n, n / 2), mat, x, y, z, to);
  const blob = (size: number, x: number, z: number) => { const s = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ color: '#000', map: glow, transparent: true, opacity: 0.6, depthWrite: false })); s.rotation.x = -Math.PI / 2; return add(s, x, at.top + 0.003, z, scene); };

  // ---- the big robot
  const big = add(new T.Group(), at.x, at.top + 0.037, at.z, scene), torso = add(new T.Group(), 0, 0, 0, big), chest = add(new T.Group(), 0, 0.27, 0, torso), head = add(new T.Group(), 0, 0.475, 0, big), aerial = add(new T.Group(), 0, 0.125, -0.01, head), left = add(new T.Group(), -0.178, 0.385, 0, big), right = add(new T.Group(), 0.178, 0.385, 0, big);
  big.scale.setScalar(BIG);
  const profile = [[0, 0.03], [0.085, 0.03], [0.112, 0.045], [0.128, 0.085], [0.146, 0.17], [0.155, 0.27], [0.15, 0.345], [0.128, 0.4], [0.086, 0.432], [0, 0.44]].map(([x, y]) => new T.Vector2(x, y));
  mesh(new T.LatheGeometry(new T.SplineCurve(profile.slice(1, -1)).getPoints(small ? 20 : 34), n * 1.5), shell, 0, 0, 0, torso); tube(0.094, 0.1, 0.034, grey, 0, 0.017, 0, torso, n); mesh(new T.TorusGeometry(0.1465, 0.004, 6, n * 2), brass, 0, 0.168, 0, torso).rotation.x = Math.PI / 2; tube(0.034, 0.045, 0.05, grey, 0, 0.45, 0, torso, n); for (const s of [-1, 1]) { const j = tube(0.03, 0.03, 0.02, grey, s * 0.15, 0.352, 0, torso, n); j.rotation.z = Math.PI / 2; }
  { const plate = tube(0.047, 0.047, 0.02, dark, 0, 0, 0.146, chest, n); plate.rotation.x = Math.PI / 2; const rim = mesh(new T.TorusGeometry(0.047, 0.005, 8, n * 2), brass, 0, 0, 0.156, chest); void rim; }
  const heart = add(new T.Group(), 0, 0, 0, chest); mesh(new T.RingGeometry(0.02, 0.031, n * 2), chestGlow, 0, 0, 0.158, heart); mesh(new T.CircleGeometry(0.009, n), chestGlow, 0, 0, 0.158, heart);
  rounded(0.33, 0.225, 0.235, 0.1, shell, 0, 0.12, 0, head); rounded(0.258, 0.132, 0.1, 0.048, dark, 0, 0.118, 0.077, head); for (const s of [-1, 1]) { const e = tube(0.043, 0.043, 0.026, teal, s * 0.17, 0.12, 0, head, n); e.rotation.z = Math.PI / 2; const c = tube(0.022, 0.022, 0.03, brass, s * 0.172, 0.12, 0, head, n); c.rotation.z = Math.PI / 2; }
  tube(0.0045, 0.0055, 0.115, brass, 0, 0.15, 0, aerial, 10); tube(0.017, 0.022, 0.016, grey, 0, 0.1, 0, aerial, n); ball(0.0155, tip, 0, 0.215, 0, aerial);
  for (const [g, s] of [[left, -1], [right, 1]] as const) { ball(0.036, teal, s * 0.006, -0.033, 0, g); mesh(new T.CapsuleGeometry(0.0285, 0.12, 8, n), shell, s * 0.012, -0.135, 0, g); mesh(new T.TorusGeometry(0.0285, 0.0035, 6, n), brass, s * 0.012, -0.198, 0, g).rotation.x = Math.PI / 2; mesh(new T.CapsuleGeometry(0.024, 0.018, 8, n), dark, s * 0.012, -0.235, 0.004, g); }
  const look = add(new T.Group(), 0, 0.118, 0.129, head), pair = [-1, 1].map(s => { const e = solid(mesh(new T.CircleGeometry(0.019, n), eyes, s * 0.055, 0, 0, look)); return e; }), bigShade = blob(0.72, at.x, at.z); bigShade.position.y = at.top + 0.0385;

  // ---- each part as thin blue light, shown until the real one is there
  const groups = { torso, head, aerial, left, right, chest }, twins: Record<string, T.Mesh[]> = {};
  for (const g of [aerial, chest, heart]) fuse(g, g === chest ? [heart] : []); fuse(head, [aerial, look]); for (const g of [left, right]) fuse(g); fuse(torso, [chest]);
  const real: Record<string, T.Mesh[]> = {}; for (const [k, g] of Object.entries(groups)) real[k] = g.children.filter(o => (o as T.Mesh).isMesh) as T.Mesh[];
  for (const k of ['head', 'aerial', 'left', 'right'] as const) twins[k] = real[k].map(m => { const x = solid(new T.Mesh(m.geometry, ghost)); groups[k].add(x); return x; });
  let built = 0, target = 0, putting = -1, since = 0; const ORDER = [['head'], ['left', 'right'], ['chest'], ['aerial'], []] as const;
  const has = (k: string) => { const i = ORDER.findIndex(p => (p as readonly string[]).includes(k)); return i < 0 || built > i || putting === i; };
  function dress() { for (const k of ['head', 'aerial', 'left', 'right']) { const on = has(k); real[k].forEach(m => { m.visible = on; }); twins[k].forEach(m => { m.visible = !on; }); } heart.visible = has('chest'); look.visible = built >= PARTS; }

  // ---- the small robot
  const tiny = add(new T.Group(), at.x - 0.52, at.top, at.z + 0.32, scene), hull = add(new T.Group(), 0, 0.058, 0, tiny), wheels = [-1, 1].map(s => add(new T.Group(), s * 0.057, 0.041, 0, tiny));
  tiny.scale.setScalar(TINY);
  { const b = mesh(new T.SphereGeometry(0.056, n, n), shell, 0, 0.012, 0, hull); b.scale.set(0.92, 0.95, 0.92); const v = mesh(new T.SphereGeometry(0.0535, n, n, Math.PI * 1.18, Math.PI * 0.64, Math.PI * 0.27, Math.PI * 0.3), dark, 0, 0.012, 0.0045, hull); v.scale.set(0.94, 0.95, 0.94); v.rotation.y = Math.PI; tube(0.002, 0.002, 0.03, brass, 0, 0.078, -0.006, hull, 6); ball(0.0052, tip, 0, 0.096, -0.006, hull); mesh(new T.TorusGeometry(0.0525, 0.0018, 6, n * 2), brass, 0, 0.002, 0, hull).rotation.x = Math.PI / 2; }
  const small2 = [-1, 1].map(s => { const e = solid(mesh(new T.CircleGeometry(0.0072, 16), little, s * 0.0165, 0.021, 0.0562, hull)); e.rotation.set(-0.16, s * 0.28, 0); return e; }); fuse(hull, small2);
  wheels.forEach((w, i) => { const s = i ? 1 : -1, t = tube(0.041, 0.041, 0.019, grey, 0, 0, 0, w, n); t.rotation.z = Math.PI / 2; const c = tube(0.024, 0.024, 0.0215, teal, 0, 0, 0, w, n); c.rotation.z = Math.PI / 2; for (let k = 0; k < 3; k++) ball(0.0038, brass, s * 0.0108, Math.sin(k * 2.094) * 0.0155, Math.cos(k * 2.094) * 0.0155, w); fuse(w); });
  const tinyShade = blob(0.3, tiny.position.x, tiny.position.z), LANE = [-0.98, 1.15], home = at.x - 0.52;
  let speed = 0, goal = home, halt = 3.4, facing = 0, hop = -1, wave = -1, nod = -1, blink = 3, blink2 = 2, glance = 0, glanceAt = 0, turnAt = 0, rolling = false, clock = 0; const aim = new T.Vector3(), from = new T.Vector3();

  /** Which way to look to see that point: sideways, and up or down. */
  const towards = (o: T.Object3D, high: number, p: T.Vector3): [number, number] => { from.set(o.position.x, high, o.position.z); const dx = p.x - from.x, dz = p.z - from.z; return [Math.atan2(dx, dz), Math.atan2(p.y - from.y, Math.hypot(dx, dz))]; };
  dress();
  return {
    big, tiny,
    /** How many parts it has. `before` is how many you saw last time, so the new ones can be put on while you watch. */
    set(parts: number, before = parts) { target = held(parts, 0, PARTS); built = Math.min(target, held(before, 0, PARTS)); putting = -1; dress(); },
    /** True while there is a part left to put on. */
    more: () => built < target, count: () => built,
    /** Straight to the end, for people who asked for less motion. */
    finish() { built = target; putting = -1; dress(); },
    awake: () => built >= PARTS,
    poke(which: 'big' | 'tiny') { if (which === 'tiny') { if (hop < 0) { hop = 0; says('happy'); } } else if (built >= PARTS) { if (wave < 0) { wave = 0; says('happy'); } } else if (nod < 0) { nod = 0; says('beep'); } },
    /** The light the robots give and get. `power` is 0 while the room is dark. */
    light(night: number, warm: number, cool: number) { const k = 0.25 + 0.75 * cool; eyes.color.set('#9beaff').multiplyScalar(1.1 * k); little.color.set('#9beaff').multiplyScalar(1.1 * k); chestGlow.color.set(built >= PARTS ? '#ffc56b' : '#8fe6ff').multiplyScalar(1.05 * k); tip.color.set('#ffb84f').multiplyScalar(0.35 + 0.75 * warm); ghost.uniforms.k.value = near(0.72, 1, night) * cool; (bigShade.material as T.MeshBasicMaterial).opacity = (tinyShade.material as T.MeshBasicMaterial).opacity = near(0.5, 0.66, night); },
    /** `seen` is where the person is, `to` is what the mouse points at, and `ready` is true once the lights are on. */
    step(dt: number, seen: T.Vector3, to: T.Vector3 | null, ready: boolean) {
      clock += dt; ghost.uniforms.t.value = clock % 1000;
      // putting on the next part: it comes down from above, and the robot gives a little nod
      if (putting < 0 && ready && built < target) { putting = built; since = 0; dress(); says('build'); }
      if (putting >= 0) { since += dt; const k = Math.min(1, since / 0.8), e = 1 - (1 - k) ** 3, drop = (1 - e) * 0.34; const now = ORDER[putting] as readonly string[]; for (const g of now) { const o = groups[g as keyof typeof groups]; if (g === 'chest') heart.scale.set(Math.max(0.01, e), Math.max(0.01, e), 1); else if (g === 'left' || g === 'right') o.position.x = (g === 'left' ? -1 : 1) * (0.178 + drop); else o.position.y = (g === 'head' ? 0.475 : 0.125) + drop; } if (since > 1.15) { built++; putting = -1; nod = 0; dress(); if (built >= PARTS) { wave = 0; says('awake'); } } }
      const up = built >= PARTS; look.visible = up;
      // the big robot: still until it is awake, then it breathes, blinks and looks around
      glanceAt -= dt; if (glanceAt < 0) { glanceAt = 2.5 + Math.random() * 4; glance = Math.random() < 0.45 ? 0 : (Math.random() - 0.5) * 0.9; }
      aim.copy(to ?? seen); const [hy, hp] = towards(big, at.top + 0.63 * BIG, aim), soft = Math.min(1, dt * 4.5); let bow = 0; if (nod >= 0) { nod += dt; bow = Math.sin(Math.min(1, nod / 0.5) * Math.PI) * 0.13; if (nod > 0.5) nod = -1; }
      head.rotation.y = near(head.rotation.y, up ? held(hy + (to ? 0 : glance), -0.85, 0.85) : 0, soft); head.rotation.x = near(head.rotation.x, up ? held(-hp, -0.32, 0.28) : 0.05, soft) + bow * dt * 6; big.rotation.y = near(big.rotation.y, up ? held(hy, -0.6, 0.6) * 0.28 : 0, soft * 0.5);
      if (up && putting < 0) head.position.y = 0.475 + Math.sin(clock * 1.5) * 0.0035; blink -= dt; if (blink < -0.13) blink = 2 + Math.random() * 4; const lid = blink < 0 ? 0.12 : 1; pair.forEach(e => { e.scale.set(1, 1.28 * lid, 1); }); if (up) { const b = 1 + Math.sin(clock * 1.9) * 0.05; heart.scale.set(b, b, 1); }
      let lift = 0, swing = 0; if (wave >= 0) { wave += dt; const k = held(Math.min(wave / 0.35, (2.1 - wave) / 0.4), 0, 1); lift = ease(k) * 2.55; swing = Math.sin(wave * 11) * 0.24 * ease(k); if (wave > 2.1) wave = -1; } right.rotation.z = lift + swing + (up ? 0.05 + Math.sin(clock * 1.5) * 0.012 : 0.05); left.rotation.z = -(up ? 0.05 + Math.sin(clock * 1.5) * 0.012 : 0.05); aerial.rotation.z = Math.sin(clock * 2.3) * (up ? 0.03 : 0);
      // the small robot: it rolls somewhere, stops, and turns to look at you or at your mouse
      const x = tiny.position.x, gap = goal - x, busy = Math.abs(gap) > 0.008; if (!busy) { speed = near(speed, 0, Math.min(1, dt * 12)); if (ready) halt -= dt; if (halt < 0) { halt = 4.5 + Math.random() * 6; do goal = at.x + LANE[0] + Math.random() * (LANE[1] - LANE[0]); while (Math.abs(goal - x) < 0.25); turnAt = 0.45; says('roll', Math.abs(goal - x) / 0.3 + 0.7); } }
      const [ty, tp] = towards(tiny, at.top + 0.08 * TINY, aim), side = Math.sign(gap) * (Math.PI / 2 - 0.22); const want = busy ? side : held(ty, -1.25, 1.25); facing = near(facing, want, Math.min(1, dt * 7)); turnAt -= dt;
      if (busy && turnAt < 0) { const top = Math.min(0.34, Math.abs(gap) * 2.6 + 0.02); speed = near(speed, top * Math.sign(gap), Math.min(1, dt * 5)); } const moved = speed * dt; tiny.position.x += moved; if (busy !== rolling) { rolling = busy; if (!busy) says('beep'); }
      let high = 0, spin = 0; if (hop >= 0) { hop += dt; const k = Math.min(1, hop / 0.62); high = Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.1; if (high < 0) high = 0; spin = ease(k) * Math.PI * 2; if (hop > 0.62) hop = -1; }
      tiny.position.y = at.top + high; tiny.rotation.y = facing + spin; tinyShade.position.x = tiny.position.x; tinyShade.scale.setScalar(1 - high * 3); hull.rotation.x = near(hull.rotation.x, busy ? Math.abs(speed) * 0.35 : held(-tp, -0.42, 0.25) * 0.8, Math.min(1, dt * 7));
      wheels.forEach((w, i) => { w.rotation.x += (Math.abs(moved) + (i ? 1 : -1) * (want - facing) * dt * 0.25) / (0.041 * TINY); }); blink2 -= dt; if (blink2 < -0.12) blink2 = 1.5 + Math.random() * 4; small2.forEach(e => { e.scale.y = blink2 < 0 ? 0.12 : 1.25; });
    },
    /** Things that move at once when the pointer does: used to know what was pressed. */
    boxes(a: T.Box3, b: T.Box3) { a.min.set(at.x - 0.29, at.top + 0.02, at.z - 0.22); a.max.set(at.x + 0.29, at.top + 0.98, at.z + 0.22); const p = tiny.position; b.min.set(p.x - 0.14, at.top, p.z - 0.12); b.max.set(p.x + 0.14, at.top + 0.26, p.z + 0.12); },
  };
}
