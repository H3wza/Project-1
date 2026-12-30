// What the newer rooms share: the light is worked out once, the lamps come on one by one after the door,
// and something in the middle of the room gets one more part for every project that is finished. Each room says what it looks like, and this does the rest.
import * as T from 'three';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Spot, World } from './engine';
import { fuse, kit } from './kit';
import { halo, pause } from './textures';

export type RoomSpot = 'start' | 'ideas' | 'plan';
/** What a room is doing, so that it can be heard. The number is how long it takes, in seconds. */
export type Tell = (what: string, time?: number) => void;
/** What the pages can ask of a room. */
export interface RoomApi {
  /** How many parts are done, and how many you have already seen. New ones are put on while you watch. */
  parts(n: number, before?: number): void;
  /** Something was pressed. Returns false when it is not one of its things. */
  poke(id: string): boolean;
  /** The answer to the room's own question, for rooms that show it. */
  choose(answer: number): void;
}
/** The light of a room by day or by night: colours, and how strong each one is. */
export interface Look { sun: [string, number]; sky: [string, number]; land: [string, number]; air: [string, number]; lamp: [string, number]; other: [string, number]; around: number; key: [string, number]; rim: [string, number]; bright: number }
export interface Now { night: number; on: number[]; time: number; ready: boolean; mouse: T.Vector3 | null; seen: T.Vector3; still: boolean }
export interface Set {
  /** The lamps that light the room. The ones marked cool belong to the second colour. */
  lamps: Lamp[];
  /** Things in the room that move, so their light is worked out as they go. */
  move?: T.Object3D[];
  /** How many steps the lamps come on in, how bright the lamps are at that moment, and the second colour. */
  steps: number; warm(on: number[]): number; other(on: number[]): number;
  /** Colours everything that shines by itself. */
  shine(now: Now): void;
  /** Moves things. `dt` is very large when nothing may move, so that everything lands where it ends. */
  step(dt: number, now: Now): void;
  boxes: Record<string, T.Box3>;
  poke(id: string): boolean;
  reward?: Reward;
  choose?(answer: number): void;
}
export interface Tools extends ReturnType<typeof kit> { env: Env; root: T.Group; sleek: T.Group; scene: T.Scene; glow: T.Texture; tell: Tell; repaint(): void }

export const near = (a: number, b: number, k: number) => a + (b - a) * k, held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), ease = (k: number) => k * k * (3 - 2 * k), soon = (dt: number, k: number) => 1 - Math.exp(-dt * k);
export const boxAt = (x: number, y: number, z: number, w: number, h: number, d: number) => new T.Box3(new T.Vector3(x - w / 2, y - h / 2, z - d / 2), new T.Vector3(x + w / 2, y + h / 2, z + d / 2));

/** Thin lines of light that show a part which is not there yet. */
export const outline = (colour: string, solid = 0) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: solid ? T.NormalBlending : T.AdditiveBlending, uniforms: { k: { value: 1 }, c: { value: new T.Color(colour) } },
  vertexShader: 'varying vec3 n,e;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader: `varying vec3 n,e;uniform float k;uniform vec3 c;void main(){float r=pow(1.-abs(dot(normalize(n),normalize(e))),2.);gl_FragColor=${solid ? 'vec4(c,(r*.6+.22)*k)' : 'vec4(c*(r*.8+.16)*k,1.)'};
#include <colorspace_fragment>
}` });

/** Something that grows with your finished projects. */
export interface Reward {
  set(n: number, before?: number): void; count(): number; done(): boolean; more(): boolean; finish(): void;
  /** Returns true in the moment that a part is finished. */
  step(dt: number, ready: boolean): boolean;
}
/** Something that is built in steps. Each step is one or more groups, which come down into place one after another. */
export function reward(steps: T.Object3D[][], ghost: T.ShaderMaterial, tell: Tell, drop = 0.4): Reward {
  const all = steps.map(groups => groups.map(g => { fuse(g); const real = g.children.filter(o => (o as T.Mesh).isMesh) as T.Mesh[], twins = real.map(m => { const t = new T.Mesh(m.geometry, ghost); t.renderOrder = 1; g.add(t); return t; }); return { g, y: g.position.y, real, twins }; }));
  let built = 0, target = 0, putting = -1, since = 0;
  const dress = () => all.forEach((groups, i) => { const has = built > i || putting === i; for (const o of groups) { o.real.forEach(m => { m.visible = has; }); o.twins.forEach(m => { m.visible = !has; }); if (putting !== i) o.g.position.y = o.y; } }); dress();
  return {
    set(n: number, before = n) { target = held(n, 0, all.length); built = Math.min(target, held(before, 0, all.length)); putting = -1; dress(); },
    count: () => built, done: () => built >= all.length, more: () => built < target,
    finish() { built = target; putting = -1; dress(); },
    /** Returns true in the moment that a part has landed. */
    step(dt: number, ready: boolean) {
      if (putting < 0 && ready && built < target) { putting = built; since = 0; dress(); tell('build'); } if (putting < 0) return false;
      since += dt; const k = Math.min(1, since / 0.7), fall = (1 - k) ** 2 * drop, squash = k < 1 ? 0 : Math.sin(Math.min(1, (since - 0.7) / 0.35) * Math.PI) * 0.012; for (const o of all[putting]) o.g.position.y = o.y + fall - squash;
      if (since < 1.1) return false; built++; putting = -1; dress(); tell(built >= all.length ? 'done' : 'land'); return true;
    },
  };
}

const START = 1.2, GAP = 0.32;
export async function room(env: Env, wake: () => void, tell: Tell, seen: (n: number) => void, o: { spots: Record<RoomSpot | 'door', Spot>; sun: { at: number[]; to: number[] }; day: Look; dark: Look; mirror: [string, string, string]; build(k: Tools): Promise<Set> }): Promise<World<RoomSpot> & { room: RoomApi }> {
  const { gl, small, quiet, mouse, eye } = env; await pause(); const root = new T.Group(), scene = new T.Scene(), glow = halo(), sleek = new T.Group(); scene.add(root, sleek); let paint = true;
  const it = await o.build({ ...kit(root, glow), env, root, sleek, scene, glow, tell, repaint: () => { paint = true; } }); await pause();
  // ---- its light is worked out once, in two groups that can have their own colour
  const sun = new T.DirectionalLight('#fff', 1); sun.position.fromArray(o.sun.at); sun.target.position.fromArray(o.sun.to); root.updateMatrixWorld(true); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const loose = it.move ?? [], charts: Chart[] = [], views = Object.values(o.spots).flatMap(s => [s.at, s.tallAt ?? s.at]).map(p => new T.Vector3().fromArray(p)); loose.forEach(g => fuse(g)); fuse(root, loose, (part, place, split) => unwrap(part, place, split, charts, views)); fuse(sleek, [...sleek.children].filter(x => x.userData.free)); await pause(); root.updateMatrixWorld(true);
  const solid: T.Mesh[] = [], free: T.Mesh[] = []; root.traverse(x => { const m = x as T.Mesh, mat = m.material as T.MeshStandardMaterial; if (m.isMesh && mat.isMeshStandardMaterial && !mat.transparent) (m.geometry.attributes.uv1 ? solid : free).push(m); });
  const kept = await bake(gl, root, solid, charts, sun, it.lamps, small ? 1024 : 1536, small ? 32 : 60).catch(() => null), painted = glowing(kept, sun, it.lamps), swap = new Map<string, T.Material>();
  for (const [list, flat] of [[solid, !!kept], [free, false]] as const) for (const m of list) { const from = m.material as T.MeshStandardMaterial, key = from.uuid + flat; if (!swap.has(key)) swap.set(key, painted.plain(from, flat, !small)); m.material = swap.get(key)!; }
  // ---- the tiny copy of the room that smooth things mirror, and two lamps that only shine on them
  const around = new T.Scene(); { const wall = (w: number, h: number, c: string, k: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); around.add(p); }, [walls, floor, light] = o.mirror; around.add(new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: walls, side: T.BackSide }))); wall(12, 12, floor, 0.8, 0, -3.4, 0); wall(12, 12, walls, 1.2, 0, 3.4, 0); wall(1.6, 1.6, light, 8, -2.6, 3, 1.8); wall(1.6, 1.6, light, 8, 2.6, 3, 1.8); wall(0.7, 3.4, '#fff4e2', 5, -4.6, 0.6, 3); wall(1.2, 2.6, '#eaf2f8', 3, 4.6, 0.9, -2); await pause(); }
  const key = new T.DirectionalLight('#fff', 1), rim = new T.DirectionalLight('#fff', 1); key.position.set(-1.6, 3.2, 2.4); rim.position.set(2.2, 2.4, -3); scene.add(key, rim, key.target, rim.target);

  // ---- light
  let first = true, since = 99; const now: Now = { night: 1, on: Array(it.steps).fill(1), time: 0, ready: true, mouse: null, seen: eye.position, still: false }, mix = (a: number, b: number) => a + (b - a) * now.night, other = new T.Color();
  const blend = (c: T.Color, k: keyof Omit<Look, 'around' | 'bright'>, times: number) => { const [a, x] = o.day[k], [b, y] = o.dark[k]; c.set(a).lerp(other.set(b), now.night).multiplyScalar(mix(x, y) * times); };
  function paintAll() {
    paint = false; const u = painted.u, warm = it.warm(now.on), low = 1 - mix(0.3, 0.68) * (1 - warm); blend(u.sunC.value, 'sun', 1); blend(u.skyC.value, 'sky', low); blend(u.landC.value, 'land', low); blend(u.airC.value, 'air', low); blend(u.lampC.value, 'lamp', warm); blend(u.coolC.value, 'other', it.other(now.on));
    scene.environmentIntensity = mix(o.day.around, o.dark.around) * (1 - (mix(0.3, 0.68) + 0.12) * (1 - warm)); blend(key.color, 'key', warm); blend(rim.color, 'rim', low); it.shine(now);
  }
  const START_ALL = START + it.steps * GAP + 0.3, order = () => { now.on = now.on.map((_, i) => ease(held((since - START - i * GAP) / GAP, 0, 1))); }, ray = new T.Vector3(), point = new T.Vector3();
  function step(dt: number, time: number, n: number) {
    const still = quiet(), r = it.reward; now.still = still; now.time = time; if (n !== now.night) { now.night = n; paint = true; } if (since < START_ALL) { since = still ? 99 : since + dt; order(); paint = true; } now.ready = since >= START_ALL;
    now.mouse = null; if (mouse.on && !still) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); now.mouse = point.copy(eye.position).addScaledVector(ray, Math.max(0.5, (eye.position.z + 1.9) / Math.max(0.2, -ray.z))); }
    if (r) { if (still && r.more()) { r.finish(); seen(r.count()); paint = true; } else if (!still && r.step(dt, now.ready)) { seen(r.count()); paint = true; } }
    it.step(still ? 10 : dt, now); if (paint || first) { first = false; paintAll(); } if (still || small) return;
    const h = painted.u.hand.value, to = mouse.on ? 2.2 * (0.35 + 0.65 * n) : 0; h.w += (to - h.w) * Math.min(1, dt * 5); if (mouse.on) h.set(eye.position.x + ray.x * 3.3, eye.position.y + ray.y * 3.3, eye.position.z + ray.z * 3.3, h.w);
  }
  const parts = Object.fromEntries(Object.entries(it.boxes).map(([id, box]) => [id, { box, tag: new T.Vector3() }]));
  return {
    scene, kept: kept ? [kept] : [], spots: o.spots, far: 40, around, stale: true, plain: true, parts, step,
    light(n) { if (n !== now.night || first) { now.night = n; first = false; paintAll(); } return mix(o.day.bright, o.dark.bright); },
    busy: () => since < START_ALL, rests: () => true, arrive() { if (!quiet()) { since = 0; order(); paintAll(); } },
    room: { parts(n, before) { it.reward?.set(n, before); if (quiet()) it.reward?.finish(); paint = true; wake(); }, poke(id) { const yes = it.poke(id); if (yes) wake(); return yes; }, choose(k) { it.choose?.(k); paint = true; wake(); } },
  };
}

/** The four walls, the floor and the ceiling. Each wall is a group whose middle is on the floor, looking into the room. */
export function walls(k: Tools, s: { w: number; back: number; front: number; h: number; wall: T.Material; floor: T.Material; ceil: T.Material; low?: T.Material; rail?: T.Material; dado?: number; holes?: T.Path[]; front2?: T.Path[] }) {
  const { add, mesh, box } = k, mid = (s.back + s.front) / 2, deep = s.front - s.back, d = s.dado ?? 0, flat = (mat: T.Material, y: number, down: boolean) => { const p = mesh(new T.PlaneGeometry(s.w * 2, deep), mat, 0, y, mid); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; }; flat(s.floor, 0, false); flat(s.ceil, s.h, true);
  const one = (w: number, x: number, z: number, turn: number, holes: T.Path[] = []) => {
    const g = add(new T.Group(), x, 0, z); g.rotation.y = turn; const shape = new T.Shape([new T.Vector2(-w / 2, d), new T.Vector2(w / 2, d), new T.Vector2(w / 2, s.h), new T.Vector2(-w / 2, s.h)]); shape.holes.push(...holes); mesh(new T.ShapeGeometry(shape, 40), s.wall, 0, 0, 0, g);
    if (d && s.low) box(w, d, 0.05, s.low, 0, d / 2, 0, g, 0.004); if (s.rail) { if (d) box(w, 0.055, 0.09, s.rail, 0, d + 0.01, 0.02, g); box(w, 0.14, 0.07, s.rail, 0, 0.07, 0.03, g); box(w, 0.1, 0.09, s.rail, 0, s.h - 0.05, 0.03, g); } return g;
  };
  return { back: one(s.w * 2, 0, s.back, 0, s.holes), left: one(deep, -s.w, mid, Math.PI / 2), right: one(deep, s.w, mid, -Math.PI / 2), front: one(s.w * 2, 0, s.front, Math.PI, s.front2) };
}
