// The camera and the drawing. It shows one place at a time, builds a place only when it is needed, and flies from one to the next.
import * as T from 'three';
import { createGaze } from './gaze';
import { pause } from './textures';

export type Place = 'sky' | 'street' | Inner;
/** The places you go into through a door on the street. */
export type Inner = 'lodge' | 'museum' | 'spark' | 'wood' | 'art' | 'ribbon' | 'arcade';
const inner = (p: Place): p is Inner => p !== 'sky' && p !== 'street';
/** Where the camera stands, what it looks at, and where on the screen that thing should appear: [x, y] on wide screens, then on tall ones. */
export interface Spot { at: number[]; to: number[]; fov: number; wide: number[]; tall: number[]; /** Where it stands on tall screens, if that differs. */ tallAt?: number[] }
export interface Env {
  gl: T.WebGLRenderer; eye: T.PerspectiveCamera; small: boolean; mouse: { x: number; y: number; sx: number; sy: number; on: number };
  /** True when nothing should move: the person asked for less motion, or the device is very slow. */
  quiet(): boolean;
  /** Gets these things ready on the graphics card a few at a time, while another place is on the screen. */
  warm(scene: T.Scene, things: T.Object3D): void;
}
export interface World<S extends string = string> {
  /** Its light is already in its surfaces, so one simple drawing is enough. */
  plain?: boolean;
  scene: T.Scene; spots: Record<S | 'door', Spot>; far: number;
  /** A tiny stand-in for the surroundings, used only for reflections. */
  around: T.Scene;
  /** Sets every light for 0 (light theme) to 1 (dark theme), and returns the brightness of the picture. */
  light(night: number): number;
  step(dt: number, time: number, night: number): void;
  /** True while something is happening that needs every picture. */
  busy(): boolean;
  /** Places where phones may draw fewer pictures, because hardly anything moves. */
  rests(spot: string): boolean;
  /** Things that can be pressed, and the point above each one where its name goes. */
  parts?: Record<string, { box: T.Box3; tag: T.Vector3 }>;
  /** Something is being pointed at, or nothing is. */
  look?(id: string): void;
  /** The camera has just come in through the door. */
  arrive?(from: Place | ''): void;
  /** The few things that keep moving in light mode. */
  live?: { parts: T.Object3D[]; move(time: number): void; /** Where they can be seen without anything standing in front of them. */ at(spot: string): boolean };
  /** The camera is on its way out. */
  leave?(to: Place): void;
  /** True while clouds still cover it, so its names wait. */
  hidden?(): boolean;
  /** The spot where the camera comes in from another place, and goes out to it. It is the door unless this says otherwise. */
  way?(other: Place): S | 'door';
  /** A spot that you reach by turning round where you stand, and not by flying there. */
  side?: string;
  /** The doorways that you can walk through. The light from inside fills the screen on the way, so you never see one place turn into the other. */
  gates?: Record<Inner, Gate>;
  /** Here you turn your head by dragging, so the camera does not move along with the mouse by itself. */
  turns?: boolean;
  /** Pictures that are only used inside its light, so that they can be cleared as well. */
  kept?: T.Texture[];
  /** True when shadows must be drawn again. */
  stale: boolean;
}
/** The back of a doorway: its middle at the height of your eyes, which way it faces (0 is towards you, in radians), and how wide it is. */
export interface Gate { at: number[]; turn: number; w: number; /** You have to turn to the side first to see it. */ side?: boolean }
export interface Hooks {
  build: Record<Place, (env: Env, wake: () => void) => Promise<World>>;
  shown(place: Place): void;
  /** The camera has just moved to this place, and the light of the door is still full. */
  entered(place: Place): void;
  /** A room was cleared from memory. It is built again the next time someone goes there. */
  cleared(place: Place): void;
  lost(): void;
  /** Fills the screen with light (1) or clears it again (0), in this many milliseconds. Each building has its own colour of light. */
  glow(to: 0 | 1, ms: number, of?: Place): void;
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;

export async function createEngine(canvas: HTMLCanvasElement, first: Place, calm: boolean, hooks: Hooks) {
  const small = matchMedia('(pointer:coarse)').matches; // phones and tablets get a lighter version of the same places, computers always get the full one
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: small ? 'default' : 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const eye = new T.PerspectiveCamera(42, 1, 0.1, 40), mouse = { x: 0, y: 0, sx: 0, sy: 0, on: 0 };
  const chip = gl.getContext().getExtension('WEBGL_debug_renderer_info'), weak = !!chip && /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getContext().getParameter(chip.UNMASKED_RENDERER_WEBGL))); // no graphics card is helping
  let over = false, still = calm || weak, night = 1, nightTo = 1, w = 1, h = 1;
  const env: Env = { gl, eye, small, mouse, quiet: () => calm || still, warm: (scene, things) => { if (!still) things.traverse(o => { if ((o as T.Light).isLight) o.layers.enable(31); else if ((o as T.Mesh).material) cold.push([scene, o]); }); } };
  // Many devices only finish preparing a thing when it is first drawn. So each one is drawn once in a tiny corner that is painted over straight away, and going through a door never has to wait for it.
  const cold: [T.Scene, T.Object3D][] = [], corner = new T.PerspectiveCamera(); corner.layers.set(31);
  function heat() {
    if (!cold.length) return; const start = performance.now(); gl.autoClear = false; gl.shadowMap.needsUpdate = false; gl.setViewport(0, 0, 8, 8);
    while (cold.length && performance.now() - start < 4) { const [scene, o] = cold.shift()!, cut = o.frustumCulled, seen = o.visible; o.frustumCulled = false; o.visible = true; o.layers.enable(31); gl.render(scene, corner); o.layers.disable(31); o.frustumCulled = cut; o.visible = seen; }
    gl.setViewport(0, 0, w, h);
  }
  // Every solid thing is first drawn as bare depth, which is cheap. Then the costly lighting runs only for what you can really see.
  const bare = new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

  // ---- places, each built once, the first time it is needed
  const worlds: Partial<Record<Place, World>> = {}, making: Partial<Record<Place, Promise<void>>> = {};
  function make(name: Place) {
    return (making[name] ??= (async () => {
      const it = await hooks.build[name](env, () => wake()); if (over) return;
      it.scene.traverse(o => { const mat = (o as T.Mesh).material; if (mat && [mat].flat().some(x => x.transparent)) o.layers.set(1); }); it.live?.parts.forEach(o => o.layers.set(2));
      await pause(); if (it.around.children.length) { const pm = new T.PMREMGenerator(gl); it.scene.environment = pm.fromScene(it.around, 0.03, 0.1, 30).texture; pm.dispose(); }
      // Surfaces and shaders go to the graphics card a few at a time in the background, so the page never freezes for them.
      it.light(night); const all = new T.PerspectiveCamera(); all.layers.enable(1); all.layers.enable(2);
      const sent = new Set<unknown>(), parts: T.Object3D[] = []; it.scene.traverse(o => { if ((o as T.Mesh).material) parts.push(o); });
      for (const o of parts) for (const mat of [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]) for (const t of [mat.map, mat.bumpMap]) if (t && !sent.has(t)) { sent.add(t); gl.initTexture(t); await pause(); }
      const kinds = new Map<string, T.Object3D>(); for (const o of parts) { const m = [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]; for (const x of m) kinds.set([x.type, !!x.map, !!x.bumpMap, x.side, x.flatShading, x.transparent, (o as T.InstancedMesh).isInstancedMesh, !!(o as T.InstancedMesh).instanceColor, o.receiveShadow, o.type].join(), o); }
      for (const o of kinds.values()) { if (over) return; gl.compile(o, all, it.scene); await pause(); }
      await gl.compileAsync(it.scene, all).catch(() => {});
      if (over) return; it.stale = true; worlds[name] = it; use(name); env.warm(it.scene, it.scene); wake();
    })());
  }

  // A phone has little memory for pictures, so it keeps only the two rooms it used last, and the street. A computer keeps them all.
  const KEEP = small ? 2 : 7, rooms: Place[] = [], use = (name: Place) => { const i = rooms.indexOf(name); if (i >= 0) rooms.splice(i, 1); rooms.push(name); };
  function empty(name: Place) {
    const it = worlds[name]!, seen = new Set<unknown>(), drop = (v: unknown) => { const t = v as T.Texture | null; if (!t?.isTexture || seen.has(t)) return; seen.add(t); if (t.renderTarget) t.renderTarget.dispose(); else t.dispose(); }; delete worlds[name]; delete making[name]; rooms.splice(rooms.indexOf(name), 1);
    for (let i = cold.length; i--;) if (cold[i][0] === it.scene) cold.splice(i, 1);
    for (const scene of [it.scene, it.around]) scene.traverse(o => { const m = o as T.Mesh; m.geometry?.dispose(); (o as T.InstancedMesh).isInstancedMesh && (o as T.InstancedMesh).dispose(); for (const mat of [m.material ?? []].flat() as T.ShaderMaterial[]) { if (seen.has(mat)) continue; seen.add(mat); Object.values(mat).forEach(drop); if (mat.uniforms) for (const u of Object.values(mat.uniforms)) drop(u.value); mat.dispose(); } });
    drop(it.scene.environment); it.kept?.forEach(drop); hooks.cleared(name);
  }
  /** Clears the rooms that were not used for the longest time. */
  function tidy() { const full = rooms.filter(p => inner(p) && worlds[p]); for (const p of full) { if (full.length <= KEEP) return; if (p === here || p === want) continue; empty(p); tidy(); return; } }

  let here: Place = first, world: World, want: Place = first, left = 0, gain = 1, was: Place | '' = '';
  function relight() { gl.toneMappingExposure = world.light(night); }
  function render() {
    if (world.plain) { eye.layers.set(0); eye.layers.enable(1); if (!moving()) eye.layers.enable(2); world.stale = false; gl.autoClear = true; gl.render(world.scene, eye); return; }
    gl.shadowMap.needsUpdate = false; eye.layers.set(0); world.scene.overrideMaterial = bare; gl.autoClear = true; gl.render(world.scene, eye);
    eye.layers.enable(1); if (!moving()) eye.layers.enable(2); world.scene.overrideMaterial = null; gl.autoClear = false; gl.shadowMap.needsUpdate = world.stale; world.stale = false; gl.render(world.scene, eye);
  }

  // Camera, moved a little every frame towards where it should be, so changing your mind mid-flight is smooth.
  const p = new T.Vector3(), at = new T.Vector3(), to = new T.Vector3(), aim = { at: new T.Vector3(), to: new T.Vector3(), fov: 41, x: 0.5, y: 0.5 }, now = { fov: 48, x: 0.5, y: 0.5 };
  let where: [string, string, number] = ['', '', 0], sink = 0; const gaze = createGaze();
  // How far the whole view has turned to the side: 0 is the street, and 1 is what stands to the right of you.
  let face = 0, spin = 0; const base = { at: new T.Vector3(), to: new T.Vector3() };
  const faceTo = () => { if (!world.side) return 0; const w = walk && walk.k !== 'away' ? walk.door : inner(want) ? want : ''; if (w) return world.gates?.[w].side ? 1 : 0; const [a, b, j] = where, k = still && j < 0.2 ? 0 : j; return a === world.side ? (b === 'street' ? 1 - k : 1) : b === world.side ? k : 0; };
  /** Turns a little further. It starts and stops gently, and it can change its mind halfway. */
  function swing(dt: number) {
    const goal = faceTo(); if (still || dt < 0) { face = goal; spin = 0; return; } if (face === goal && !spin) return;
    for (let left = dt; left > 0; left -= 0.008) { const t = Math.min(0.008, left); spin += ((goal - face) * STIFF - spin * 2 * Math.sqrt(STIFF)) * t; face += spin * t; } if (Math.abs(goal - face) < 0.0004 && Math.abs(spin) < 0.002) { face = goal; spin = 0; }
  }
  const STIFF = 9.5, round = (v: T.Vector3) => Math.atan2(v.x, -v.z), a0 = new T.Vector3(), d0 = new T.Vector3();
  /** Turns, and takes this view along, so the turn has the same speed from start to end whatever else the camera is doing. */
  function carry(o: { at: T.Vector3; to: T.Vector3 }, n: { fov: number; x: number; y: number }, dt: number) {
    if (!world.side || (face === faceTo() && !spin)) return; plan(); a0.copy(aim.at); const { fov, x, y } = aim, was = round(d0.subVectors(aim.to, aim.at)); swing(dt); plan(); const by = round(d0.subVectors(aim.to, aim.at)) - was;
    d0.subVectors(o.to, o.at).applyAxisAngle(eye.up, -by); o.at.add(aim.at).sub(a0); o.to.addVectors(o.at, d0); n.fov += aim.fov - fov; n.x += aim.x - x; n.y += aim.y - y;
  }
  function plan() {
    const S = world.spots as Record<string, Spot>, street = want === here || (here === 'street' && inner(want)), [a, b, j] = street ? where : [world.way?.(want) ?? 'door', '', 0] as const;
    if (!world.side || !street) { lean(a, b, j); return; }
    const beside = a === world.side, to = b === world.side || (beside && b === 'street') ? a : b; // a glance to the other side is part of the turn, so it is not a step as well
    if (face <= 0) { lean(beside || !S[a] ? 'street' : a, beside || !S[a] ? 'street' : to, beside ? 0 : j); return; }
    if (face >= 1) { lean(world.side, beside ? to : world.side, beside ? j : 0); return; }
    lean(beside || !S[a] ? 'street' : a, beside || !S[a] ? 'street' : to, beside ? 0 : j); base.at.copy(aim.at); base.to.subVectors(aim.to, aim.at); const { fov, x, y } = aim;
    lean(world.side, beside ? to : world.side, beside ? j : 0); aim.to.sub(aim.at);
    // the view turns like a head does, all the way round, and does not slide across
    const l = (p: number, q: number) => p + (q - p) * face, way = l(round(base.to), round(aim.to)), far = l(Math.hypot(base.to.x, base.to.z), Math.hypot(aim.to.x, aim.to.z)), high = l(base.to.y, aim.to.y);
    aim.at.lerpVectors(base.at, aim.at, face); aim.to.set(Math.sin(way) * far, high, -Math.cos(way) * far).add(aim.at); aim.fov = l(fov, aim.fov) + Math.sin(Math.PI * face) * 3; aim.x = l(x, aim.x); aim.y = l(y, aim.y);
  }
  function lean(a: string, b: string, j: number) {
    const tall = w / h < 0.9, stand = (s: Spot) => (tall && s.tallAt) || s.at, S = world.spots as Record<string, Spot>, k = still && (j < 0.2 || here === 'sky') ? 0 : j, // in light mode the camera does not lean towards what you point at
      A = S[a] ?? S.door, B = S[b] ?? A;
    const e = k * k * (3 - 2 * k), l = (x: number, y: number) => x + (y - x) * e, pa = stand(A), pb = stand(B), fa = tall ? A.tall : A.wide, fb = tall ? B.tall : B.wide;
    aim.at.set(l(pa[0], pb[0]), l(pa[1], pb[1]), l(pa[2], pb[2])); aim.to.set(l(A.to[0], B.to[0]), l(A.to[1], B.to[1]), l(A.to[2], B.to[2]));
    if (k > 0 && k < 1 && a !== world.side) aim.at.z += Math.sin(Math.PI * e) * 0.6;
    aim.fov = l(A.fov, B.fov); aim.x = l(fa[0], fb[0]); aim.y = l(fa[1], fb[1]);
    aim.at.y += sink * 0.35; aim.at.addScaledVector(aim.to.clone().sub(aim.at).normalize(), sink * 0.5);
  }
  // Walking through a doorway: up to it, in, and later back out and away. The speed is the same on both sides, so it is one move.
  interface Pose { at: T.Vector3; to: T.Vector3; fov: number; x: number; y: number }
  interface Walk { k: 'up' | 'in' | 'back' | 'away'; /** It has to turn round first. */ wait?: boolean; /** The turn is part of it. */ round?: boolean; /** The building it is about. */ door: Inner; u: number; long: number; from: Pose; push: number }
  const PACE = 3; let walk: Walk | null = null, loose = 1, bright = 0, lift = 0;
  const soft = (x: number) => x * x * (3 - 2 * x), lens = (fov: number) => (w / h < 1 ? Math.min(74, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(fov / 2)) * Math.min(1.75, 1.02 / (w / h))))) : fov), slope = (fov: number) => Math.tan(T.MathUtils.degToRad(lens(fov) / 2));
  const mine = (): Pose => ({ at: at.clone(), to: to.clone(), fov: now.fov, x: now.x, y: now.y }), goal = (): Pose => ({ at: aim.at, to: aim.to, fov: aim.fov, x: aim.x, y: aim.y });
  /** Just inside the front door of a building. */
  const inside = (name: Inner): Pose => { const d = worlds[name]!.spots as Record<string, Spot>, s = d.door, tall = w / h < 0.9, f = tall ? s.tall : s.wide; return { at: new T.Vector3().fromArray((tall && s.tallAt) || s.at), to: new T.Vector3().fromArray(s.to), fov: s.fov, x: f[0], y: f[1] }; };
  /** So close to the back of the doorway that it fills the whole screen. */
  const facing = (g: Gate) => new T.Vector3(Math.sin(g.turn), 0, Math.cos(g.turn)), ahead = new T.Vector3(0, 0, 1);
  const threshold = (g: Gate): Pose => { const mid = new T.Vector3().fromArray(g.at), n = facing(g); return { at: mid.clone().addScaledVector(n, Math.min(1, 0.92 * g.w / (2 * slope(46) * (w / h)))), to: mid.addScaledVector(n, -4), fov: 46, x: 0.5, y: 0.5 }; };
  /** `n` is the way the door faces: `e` is how far along it you are, and `f` how far sideways, which goes faster, so you walk straight in. */
  function between(a: Pose, b: Pose, e: number, f: number, n = ahead) { at.subVectors(b.at, a.at); const deep = at.dot(n); at.multiplyScalar(f).addScaledVector(n, deep * (e - f)).add(a.at); to.lerpVectors(a.to, b.to, f); now.fov = a.fov + (b.fov - a.fov) * f; now.x = a.x + (b.x - a.x) * f; now.y = a.y + (b.y - a.y) * f; }
  function stroll(k: Walk['k'], door: Inner, from: Pose, b: Pose) { const far = from.at.distanceTo(b.at), out = k === 'up' || k === 'away', long = out ? 1.1 + far * 0.035 : Math.max(0.5, Math.min(1.7, 2 * far / PACE)); walk = { k, door, u: 0, long, from, push: Math.min(2.5, PACE * long / Math.max(0.1, far)) }; }
  function halt() { if (!walk) return; walk = null; loose = 1; gain = 0.3; }
  /** Fills the screen with light, or clears it. `bright` is when it is full. */
  const shine = (ms: number, long: number) => { if (!bright) { bright = ms + long + 60; hooks.glow(1, long, inner(want) ? want : here); } }, clear = (long: number) => { lift = 0; if (bright) { bright = 0; hooks.glow(0, long); } };
  const indoors = () => here !== want && (inner(here) || here === 'street') && (inner(want) || want === 'street');
  /** Decides on walks in and out of the buildings, and from one to the other. Returns true while one of them is in charge. */
  function doorway(dt: number, ms: number) {
    if (want !== here && (gaze.yaw || gaze.pitch || gaze.held)) gaze.centre();
    if (walk && (walk.k === 'up' || walk.k === 'back') && want === here) { halt(); clear(500); world.look?.(''); }
    if (walk && want === 'sky') { halt(); clear(500); }
    if (here === 'street' && inner(want) && world.gates && (walk?.k !== 'up' || walk.door !== want)) { left = 0; clear(400); stroll('up', want, mine(), threshold(world.gates[want])); const off = Math.abs(faceTo() - face); walk!.round = off > 0 || !!spin; walk!.wait = off > 0.22; if (!walk!.wait) world.leave?.(want); }
    if (inner(here) && indoors() && walk?.k !== 'back') { left = 0; clear(400); stroll('back', here, mine(), inside(here)); }
    if (!walk) return false;
    if (walk.k === 'up' && walk.round) { carry(walk.from, walk.from, dt); if (walk.wait) { if (Math.abs(faceTo() - face) < 0.22) { walk.wait = false; world.leave?.(walk.door); } else { between(walk.from, walk.from, 0, 0); point(); return true; } } }
    if (!lift) walk.u = Math.min(1, walk.u + dt / walk.long); const { k, u, from, push, long, door } = walk, n = world.gates ? facing(world.gates[door]) : ahead, rush = (v: number) => v * v * (3 - 2 * v) + push * (v * v * v - v * v);
    if (k === 'up') { between(from, threshold(world.gates![door]), rush(u), soft(Math.min(1, u * 1.35)), n); loose = Math.max(0, 1 - u * 2); if (u > 0.5) shine(ms, (1 - u) * long * 1000); }
    if (k === 'away') { if (u > 0.4) swing(dt); plan(); between(from, goal(), 1 - rush(1 - u), 1 - soft(Math.min(1, (1 - u) * 1.35)), n); loose = Math.max(0, u * 2 - 1); }
    if (k === 'in') { plan(); const e = 1 - (1 - u) ** 2; between(from, goal(), e, e); loose = u; }
    if (k === 'back') { between(from, inside(door), u * u, u * u); loose = Math.min(loose, 1 - u); if (u > 0.2) shine(ms, (1 - u) * long * 1000); }
    point();
    if (u === 1 && (k === 'in' || k === 'away')) { halt(); gain = 1; }
    return true;
  }
  /** Once the light is full and the other place is ready, you are there. Two pictures are drawn behind the light before it clears, so a slow start stays hidden. */
  function cross(ms: number) {
    if (lift && !--lift) clear(walk?.k === 'in' ? 1300 : 900);
    if (!walk || walk.u < 1 || !bright || ms < bright || !worlds[want]) return;
    if (inner(want)) { enter(want); const d = inside(want); at.copy(d.at); to.copy(d.to); stroll('in', want, d, goal()); walk!.long += 0.9; lift = 3; }
    else if (walk.k === 'back') { const door = walk.door; enter('street'); const d = threshold(world.gates![door]); at.copy(d.at); to.copy(d.to); now.fov = d.fov; now.x = d.x; now.y = d.y; stroll('away', door, d, goal()); lift = 3; }
  }
  function shoot(dt: number) {
    gain = Math.min(1, gain + Math.max(0, dt) / 1.5); const k = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 2.6 * gain * gain), q = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 5);
    at.lerp(aim.at, k); to.lerp(aim.to, k); now.fov += (aim.fov - now.fov) * k; now.x += (aim.x - now.x) * k; now.y += (aim.y - now.y) * k;
    trail(q); point();
    return at.distanceToSquared(aim.at) + to.distanceToSquared(aim.to) > 0.0004 || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.004;
  }
  const trail = (q: number) => { mouse.sx += (mouse.x - mouse.sx) * q; mouse.sy += (mouse.y - mouse.sy) * q; };
  function point() {
    eye.position.copy(at); eye.lookAt(to); if (!still && !world.turns) { eye.translateX(mouse.sx * 0.3 * loose); eye.translateY(-mouse.sy * 0.16 * loose); } eye.lookAt(to); if (world.turns) { eye.rotateOnWorldAxis(eye.up, gaze.yaw); eye.rotateX(gaze.pitch); }
    eye.aspect = w / h; eye.fov = lens(now.fov);
    eye.setViewOffset(w, h, (0.5 - now.x) * w, (0.5 - now.y) * h, w, h);
  }
  /** Puts the camera just inside the door of the place it has come to, so the next pictures glide in. */
  function enter(name: Place) {
    const from = name === here ? '' : here; world = worlds[name]!; here = name; was = from; const d = (world.spots as Record<string, Spot>)[(from && world.way?.(from)) || 'door'], tall = w / h < 0.9, f = tall ? d.tall : d.wide;
    at.fromArray((tall && d.tallAt) || d.at); to.fromArray(d.to); now.fov = d.fov; [now.x, now.y] = f; eye.far = world.far;
    gaze.reset(); spin = 0; face = from && inner(from) ? (world.gates?.[from].side ? 1 : 0) : faceTo(); world.stale = true; relight(); plan(); begun = 0; slow = count = 0; gain = 0.3; world.arrive?.(from); due = true; hooks.entered(name);
  }
  // The last picture of the old place is kept, and it melts into the new one while the camera carries on in the same direction.
  let old: T.FramebufferTexture | null = null, melt = 0;
  const sheet = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, a: { value: 1 }, zoom: { value: 0 }, mid: { value: new T.Vector2(0.5, 0.5) } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D map;uniform float a,zoom;uniform vec2 mid;void main(){gl_FragColor=vec4(texture2D(map,mid+(v-mid)*(1.+zoom)).rgb,a);}' });
  const cover = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), sheet); quad.frustumCulled = false; cover.add(quad);
  const MELT = 0.95, snap = () => { const t = new T.FramebufferTexture(canvas.width, canvas.height); gl.copyFramebufferToTexture(t); return t; }, lay = (t: T.Texture, a: number, zoom = 0) => { sheet.uniforms.map.value = t; sheet.uniforms.a.value = a; sheet.uniforms.zoom.value = zoom; gl.autoClear = false; eye.layers.set(0); gl.render(cover, eye); };
  /** Leaving: move to the door, then let the picture melt into the next place. */
  function travel(ms: number) {
    if (want === here) { left = 0; return; }
    if (!left) { left = ms; gain = 0.45; world.leave?.(want); }
    if (!worlds[want] || ms - left < (inner(here) ? 650 : here === 'sky' ? 850 : 1000)) return; // while the next place is still being built, the camera keeps gliding
    old?.dispose(); render(); old = snap(); melt = 1; left = 0; enter(want);
  }
  function blend(dt: number) {
    if (!old) return; melt -= dt / MELT; if (melt <= 0) { old.dispose(); old = null; return; }
    const k = 1 - melt; lay(old, melt * melt * (3 - 2 * melt), (was && inner(was) ? 0.16 : was === 'sky' ? 0 : -0.3) * k * (2 - k));
  }

  /** Light mode, for slow devices and for people who asked for less motion. The place is drawn once and kept as a picture. When something changes,
   * a new picture melts in over the old one. Snow and rain are cheap, so they keep moving on top of it. */
  const moving = () => (still && !calm && world.live?.at(where[1]) ? world.live : null);
  let fresh: T.FramebufferTexture | null = null, since = 0, span = 300;
  function keep(ms: number) {
    const soft = (k: number) => 1 - k * k * (3 - 2 * k), along = () => Math.min(1, (ms - since) / span);
    if (stale && fresh && want !== here && !worlds[want]) stale = false; // the picture stays as it is until the next place has been built
    if (indoors() && fresh && !calm) { if (!bright) { shine(ms, 650); } if (ms < bright || !worlds[want]) { const k = Math.min(1, 1 - (bright - ms) / 710); const seen = here === 'street' && inner(want) && world.gates && !!world.gates[want].side === face > 0.5; if (seen && inner(want) && world.gates) { p.fromArray(world.gates[want].at).project(eye); sheet.uniforms.mid.value.set(T.MathUtils.clamp(p.x / 2 + 0.5, 0, 1), T.MathUtils.clamp(p.y / 2 + 0.5, 0, 1)); } lay(fresh, 1, seen ? -0.6 * k * k : 0); sheet.uniforms.mid.value.set(0.5, 0.5); raf = requestAnimationFrame(tick); return; } stale = true; } else if (bright) clear(500);
    if (stale) {
      stale = false; if (fresh) { lay(fresh, 1); if (old && along() < 1) lay(old, soft(along())); old?.dispose(); old = snap(); fresh.dispose(); }
      const go = want !== here && worlds[want]; if (go) { if (!old) { render(); old = snap(); } enter(want); } span = go ? 700 : 300; since = ms;
      if (night !== nightTo) { night = nightTo; relight(); world.stale = true; }
      swing(-1); gaze.step(-1); plan(); shoot(-1); world.step(0.016, ms / 1000, night); render(); label(); if (go) clear(1300); reached(); fresh = snap(); if (gaze.held) { old?.dispose(); old = null; } // while you drag, every picture shows at once
    }
    lay(fresh!, 1); if (old) { if (along() < 1) lay(old, soft(along())); else { old.dispose(); old = null; } }
    const live = moving(); if (live) { live.move(ms / 1000); gl.clearDepth(); eye.layers.set(2); const back = world.scene.background; world.scene.background = null; gl.render(world.scene, eye); world.scene.background = back; }
    if (old || live) raf = requestAnimationFrame(tick);
  }

  // ---- names above the things that can be pressed
  let tags: ((at: Record<string, [number, number]>) => void) | null = null;
  function label() {
    if (!tags || !world.parts || want !== here) return;
    tags(Object.fromEntries(Object.entries(world.parts).map(([id, one]) => { p.copy(one.tag).project(eye); return [id, [(p.x / 2 + 0.5) * w, (0.5 - p.y / 2) * h]]; })));
  }

  // Drawing. When pictures come too slowly, they get fewer pixels, and very slow devices get still pictures. Both are only for as long as it lasts:
  // it goes back up as soon as the device keeps pace. If that turns out to be too much, the next try waits twice as long, so it does not flicker up and down.
  const full = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.5), least = Math.min(full, small ? 0.85 : 1), late = small ? 44 : 24;
  let px = full, next = full, good = 0, wait = 3000, tried = -1e9, again = 20000, tries = 2, held = false, total = 0, raf = 0, last = 0, slow = 0, count = 0, stale = true, begun = 0, set = false, due = false; if (weak) { px = next = least; tries = 0; }
  function size() { old?.dispose(); fresh?.dispose(); old = fresh = null; w = Math.max(1, innerWidth); h = Math.max(1, canvas.clientHeight || innerHeight); gl.setPixelRatio(px); gl.setSize(w, h, false); if (set) plan(); stale = true; }
  // The app can be open twice, such as in a chat and in a side panel. A copy that nobody can see stops, and one that nobody is using draws half as often.
  let apart = false, used = 0, resting = false; const unseen = () => document.hidden || apart, idle = (ms: number) => !document.hasFocus() && ms - used > 5000;
  const watch = new IntersectionObserver(all => { const now = !all.at(-1)!.isIntersecting; if (now !== apart) { apart = now; if (!now) seen(); } });
  function wake() { stale = true; if (set && !raf && !over && !unseen()) raf = requestAnimationFrame(tick); }
  const reached = () => { if (due && !bright && !world.hidden?.() && !(walk?.k === 'away' && walk.u < 0.5) && Math.abs(face - faceTo()) < 0.3) { due = false; use(here); tidy(); hooks.shown(here); } };
  function tick(ms: number) {
    raf = 0; if (over || unseen() || ((held || (resting && small)) && want === here && !walk && !left && !old)) return;
    const time = ms / 1000;
    if (still) { halt(); if (!stale && ms - last < (small || idle(ms) ? 24 : 12)) { raf = requestAnimationFrame(tick); return; } last = ms; keep(ms); return; }
    raf = requestAnimationFrame(tick);
    const gap = ms - last; const half = !small && idle(ms); if (gap < (small || half ? 24 : 12)) return; // a steady 30 pictures a second on phones and 60 on computers
    if (next !== px) { px = next; size(); } // changing size empties the canvas, so it is drawn again at once
    last = ms; const dt = Math.min(0.06, gap / 1000); if (!begun) begun = ms;
    if (left && here === 'sky' && !worlds[want] && world.hidden?.()) return; // nothing but cloud to see, so the next place gets all the power
    gaze.step(dt); if (doorway(Math.min(0.1, gap / 1000), ms)) trail(1 - Math.exp(-dt * 5)); else { travel(ms); carry({ at, to }, now, dt); plan(); shoot(dt); }
    if (bright && ms > bright && !lift && !worlds[want]) return; // only light to see, and the next place is still being built
    if (night !== nightTo) { night += Math.sign(nightTo - night) * Math.min(Math.abs(nightTo - night), dt / 0.9); relight(); if (night === nightTo) world.stale = true; }
    world.step(dt, time, night); if (!walk && !left && !old) heat(); render(); blend(dt); label(); cross(ms); reached();
    if (half) slow = count = total = good = 0; else pace(ms, gap);
  }
  /** Decides how many pixels to draw, from how fast the last pictures came. A moment of loading or moving between places does not count. */
  function pace(ms: number, gap: number) {
    if (ms - begun < 1200 || left || old || walk || spin || gap > 1500) { slow = count = total = 0; return; }
    if (gap > late) slow++; good = gap > late ? 0 : good + gap; count++; total += gap;
    if (count === 60 || (total > 2500 && count > 3)) {
      const bad = slow > count * 0.66, avg = total / count; slow = count = total = 0; // most of the last pictures were late
      if (bad && (px === least ? avg > (small ? 75 : 45) : avg > 150)) { light(avg < 200); return; }
      if (bad && px > least) { if (ms - tried < 8000) wait = Math.min(120000, wait * 2); next = Math.max(least, px * 0.8); good = 0; }
    }
    if (px < full && good > wait) { good = 0; tried = ms; next = Math.min(full, px * 1.25); }
  }
  /** Turns light mode on. It tries the full version again a few times, in case the device was only busy. */
  function light(sharp: boolean) {
    still = true; next = px = sharp ? full : least; size(); wake(); if (tries-- < 1) return;
    setTimeout(() => { if (over || !still) return; still = false; next = px = least; size(); old?.dispose(); old = null; last = begun = 0; slow = count = total = good = 0; wake(); }, again); again *= 4;
  }
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; mouse.x = (e.clientX / w) * 2 - 1; mouse.y = (e.clientY / h) * 2 - 1; mouse.on = 1; used = performance.now(); };
  const out = () => { mouse.x = mouse.y = mouse.on = 0; }, seen = () => { // shown again: start fresh at full quality, whatever happened before
    if (document.hidden) return; last = used = performance.now(); begun = slow = count = total = good = 0; wait = 3000;
    if (!calm && !weak) { if (still) { still = false; old?.dispose(); old = null; tries = 2; again = 20000; } next = full; } wake();
  }, gone = (e: Event) => { e.preventDefault(); hooks.lost(); };
  if (!calm) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', out); }
  watch.observe(canvas); addEventListener('resize', size); addEventListener('resize', wake); document.addEventListener('visibilitychange', seen); canvas.addEventListener('webglcontextlost', gone);

  size(); await make(first); if (!worlds[first]) throw new Error('This place could not be built.');
  const ray = new T.Raycaster(), spot = new T.Vector2(), hit = new T.Vector3();
  const api = {
    /** Starts drawing. The first picture is ready before the canvas is shown. */
    open() { night = nightTo; enter(here); if (here === 'street') shoot(-1); /* the app opens on the whole street, already in view */ world.step(0.016, 1, night); shoot(1); render(); label(); reached(); set = true; wake(); },
    /** Up to two spots to be between, with 0 to 1 saying how far along. */
    go(place: Place, a: string, b = a, along = 0) { if (place !== want) { want = place; void make(place).catch(() => { if (want === place) hooks.lost(); }); } const lean = (k: number) => (k < 0.2 ? 0 : k), same = here === place && place === 'sky' || here === place && a === where[0] && lean(along) === lean(where[2]) && (b === where[1] || !lean(along)); if (place !== here || a !== where[0]) gaze.centre(); where = [a, b, along]; if (still && !same) wake(); },
    /** Builds a place early, while nothing else is going on. */
    prepare: (place: Place) => make(place).catch(() => {}),
    /** Turns your head by dragging this many pixels, where the place allows it. The room moves along with the hand, a little faster. */
    turn(x: number, y: number) { if (!world.turns || want !== here) return; const each = 3 * slope(now.fov) / h; gaze.hold(true); gaze.turn(x * each, y * each); if (still) wake(); },
    /** The hand has let go. */
    release() { gaze.hold(false); if (still) wake(); },
    /** Looks straight ahead again. */
    centre() { gaze.centre(); if (still) wake(); },
    drift(y: number) { sink = y; if (still) wake(); },
    /** While a glass panel lies over a phone's screen the picture stands still, so that the glass has to be made only once. */
    rest(on: boolean) { if (on === resting) return; resting = on; if (!on) { last = performance.now(); slow = count = total = good = 0; wake(); } },
    /** Someone plays a game in front of it, so it stands still and leaves all the power to the game. */
    hold(on: boolean) { if (on === held) return; held = on; if (!on) { last = performance.now(); slow = count = total = good = 0; wake(); } },
    dark(on: boolean) { nightTo = on ? 1 : 0; if (set) wake(); },
    tags(f: typeof tags) { tags = f; if (set) { label(); wake(); } },
    look(id: string) { for (const it of Object.values(worlds)) it.look?.(id); if (set) wake(); },
    /** The same, only for the place you are in. */
    glance(id: string) { if (want === here) world.look?.(id); if (still && set) wake(); },
    /** What is at this point on the screen? */
    pick(x: number, y: number) {
      if (!world.parts || want !== here) return null;
      ray.setFromCamera(spot.set((x / w) * 2 - 1, 1 - (y / h) * 2), eye); let best: string | null = null, near = Infinity;
      for (const [id, one] of Object.entries(world.parts)) if (ray.ray.intersectBox(one.box, hit)) { const d = hit.distanceTo(eye.position); if (d < near) { near = d; best = id; } }
      return best;
    },
    end() {
      over = true; watch.disconnect(); cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); removeEventListener('resize', size); removeEventListener('resize', wake); document.removeEventListener('visibilitychange', seen); canvas.removeEventListener('webglcontextlost', gone);
      for (const it of Object.values(worlds)) it.scene.traverse(o => { (o as T.Mesh).geometry?.dispose(); }); gl.dispose();
    },
  };
  return api;
}
