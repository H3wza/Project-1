// The camera and the drawing. It shows one place at a time, builds a place only when it is needed, and flies from one to the next.
import * as T from 'three';
import { pause } from './textures';

export type Place = 'lodge' | 'street';
/** Where the camera stands, what it looks at, and where on the screen that thing should appear: [x, y] on wide screens, then on tall ones. */
export interface Spot { at: number[]; to: number[]; fov: number; wide: number[]; tall: number[]; /** Where it stands on tall screens, if that differs. */ tallAt?: number[] }
export interface Env {
  gl: T.WebGLRenderer; eye: T.PerspectiveCamera; small: boolean; mouse: { x: number; y: number; sx: number; sy: number; on: number };
  /** True when nothing should move: the person asked for less motion, or the device is very slow. */
  quiet(): boolean;
}
export interface World<S extends string = string> {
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
  /** Takes the camera over for a moment. */
  borrow?(tall: boolean): Pick<Spot, 'at' | 'to' | 'fov' | 'wide'> | null;
  /** Things that can be pressed, and the point above each one where its name goes. */
  parts?: Record<string, { box: T.Box3; tag: T.Vector3 }>;
  /** Something is being pointed at, or nothing is. */
  look?(id: string): void;
  /** The camera has just come in through the door. */
  arrive?(): void;
  /** The camera is on its way out. */
  leave?(): void;
  /** True when shadows must be drawn again. */
  stale: boolean;
}
export interface Hooks {
  build: Record<Place, (env: Env, wake: () => void) => Promise<World>>;
  shown(place: Place): void;
  lost(): void;
}
export type Engine = Awaited<ReturnType<typeof createEngine>>;

export async function createEngine(canvas: HTMLCanvasElement, first: Place, calm: boolean, hooks: Hooks) {
  const small = matchMedia('(pointer:coarse)').matches; // phones and tablets get a lighter version of the same places, computers always get the full one
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: small ? 'default' : 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const eye = new T.PerspectiveCamera(42, 1, 0.1, 40), mouse = { x: 0, y: 0, sx: 0, sy: 0, on: 0 };
  let over = false, still = calm, night = 1, nightTo = 1, w = 1, h = 1;
  const env: Env = { gl, eye, small, mouse, quiet: () => calm || still };
  // Every solid thing is first drawn as bare depth, which is cheap. Then the costly lighting runs only for what you can really see.
  const bare = new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });

  // ---- places, each built once, the first time it is needed
  const worlds: Partial<Record<Place, World>> = {}, making: Partial<Record<Place, Promise<void>>> = {};
  function make(name: Place) {
    return (making[name] ??= (async () => {
      const it = await hooks.build[name](env, () => wake()); if (over) return;
      it.scene.traverse(o => { const mat = (o as T.Mesh).material; if (mat && [mat].flat().some(x => x.transparent)) o.layers.set(1); });
      await pause(); const pm = new T.PMREMGenerator(gl); it.scene.environment = pm.fromScene(it.around, 0.03, 0.1, 30).texture; pm.dispose();
      // Surfaces and shaders go to the graphics card a few at a time in the background, so the page never freezes for them.
      it.light(night); const all = new T.PerspectiveCamera(); all.layers.enable(1);
      const sent = new Set<unknown>(), parts: T.Object3D[] = []; it.scene.traverse(o => { if ((o as T.Mesh).material) parts.push(o); });
      for (const o of parts) for (const mat of [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]) for (const t of [mat.map, mat.bumpMap]) if (t && !sent.has(t)) { sent.add(t); gl.initTexture(t); await pause(); }
      const kinds = new Map<string, T.Object3D>(); for (const o of parts) { const m = [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]; for (const x of m) kinds.set([x.type, !!x.map, !!x.bumpMap, x.side, x.flatShading, x.transparent, (o as T.InstancedMesh).isInstancedMesh, !!(o as T.InstancedMesh).instanceColor, o.receiveShadow, o.type].join(), o); }
      for (const o of kinds.values()) { if (over) return; gl.compile(o, all, it.scene); await pause(); }
      await gl.compileAsync(it.scene, all).catch(() => {});
      if (over) return; it.stale = true; worlds[name] = it; wake();
    })());
  }

  let here: Place = first, world: World, want: Place = first, left = 0, gain = 1;
  function relight() { gl.toneMappingExposure = world.light(night); }
  function render() {
    gl.shadowMap.needsUpdate = false; eye.layers.set(0); world.scene.overrideMaterial = bare; gl.autoClear = true; gl.render(world.scene, eye);
    eye.layers.enable(1); world.scene.overrideMaterial = null; gl.autoClear = false; gl.shadowMap.needsUpdate = world.stale; world.stale = false; gl.render(world.scene, eye);
  }

  // Camera, moved a little every frame towards where it should be, so changing your mind mid-flight is smooth.
  const at = new T.Vector3(), to = new T.Vector3(), aim = { at: new T.Vector3(), to: new T.Vector3(), fov: 41, x: 0.5, y: 0.5 }, now = { fov: 48, x: 0.5, y: 0.5 };
  let where: [string, string, number] = ['', '', 0], sink = 0;
  function plan() {
    const tall = w / h < 0.9, lent = want === here && world.borrow?.(tall), stand = (s: Spot) => (tall && s.tallAt) || s.at;
    if (lent) { aim.at.fromArray(lent.at); aim.to.fromArray(lent.to); aim.fov = lent.fov; [aim.x, aim.y] = lent.wide; return; }
    const S = world.spots as Record<string, Spot>, [a, b, k] = want === here ? where : ['door', 'door', 0] as const, A = S[a] ?? S.door, B = S[b] ?? A;
    const e = k * k * (3 - 2 * k), l = (x: number, y: number) => x + (y - x) * e, pa = stand(A), pb = stand(B), fa = tall ? A.tall : A.wide, fb = tall ? B.tall : B.wide;
    aim.at.set(l(pa[0], pb[0]), l(pa[1], pb[1]), l(pa[2], pb[2])); aim.to.set(l(A.to[0], B.to[0]), l(A.to[1], B.to[1]), l(A.to[2], B.to[2]));
    if (k > 0 && k < 1) aim.at.z += Math.sin(Math.PI * e) * 0.6;
    aim.fov = l(A.fov, B.fov); aim.x = l(fa[0], fb[0]); aim.y = l(fa[1], fb[1]);
    aim.at.y += sink * 0.35; aim.at.addScaledVector(aim.to.clone().sub(aim.at).normalize(), sink * 0.5);
  }
  function shoot(dt: number) {
    gain = Math.min(1, gain + Math.max(0, dt) / 1.5); const k = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 2.6 * gain * gain), q = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 5);
    at.lerp(aim.at, k); to.lerp(aim.to, k); now.fov += (aim.fov - now.fov) * k; now.x += (aim.x - now.x) * k; now.y += (aim.y - now.y) * k;
    mouse.sx += (mouse.x - mouse.sx) * q; mouse.sy += (mouse.y - mouse.sy) * q;
    eye.position.copy(at); eye.lookAt(to); eye.translateX(mouse.sx * 0.3); eye.translateY(-mouse.sy * 0.16); eye.lookAt(to);
    eye.aspect = w / h; eye.fov = w / h < 1 ? Math.min(74, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(now.fov / 2)) * Math.min(1.75, 1.02 / (w / h))))) : now.fov;
    eye.setViewOffset(w, h, (0.5 - now.x) * w, (0.5 - now.y) * h, w, h);
    return at.distanceToSquared(aim.at) + to.distanceToSquared(aim.to) > 0.0004 || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.004;
  }
  /** Puts the camera just inside the door of the place it has come to, so the next pictures glide in. */
  function enter(name: Place) {
    world = worlds[name]!; here = name; const d = world.spots.door, tall = w / h < 0.9, f = tall ? d.tall : d.wide;
    at.fromArray((tall && d.tallAt) || d.at); to.fromArray(d.to); now.fov = d.fov; [now.x, now.y] = f; eye.far = world.far;
    world.stale = true; relight(); plan(); begun = 0; slow = count = 0; gain = 0.3; world.arrive?.(); hooks.shown(name);
  }
  // The last picture of the old place is kept, and it melts into the new one while the camera carries on in the same direction.
  let old: T.FramebufferTexture | null = null, melt = 0;
  const sheet = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { map: { value: null }, a: { value: 1 }, zoom: { value: 0 } },
    vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D map;uniform float a,zoom;void main(){gl_FragColor=vec4(texture2D(map,.5+(v-.5)*(1.+zoom)).rgb,a);}' });
  const cover = new T.Scene(), quad = new T.Mesh(new T.PlaneGeometry(2, 2), sheet); quad.frustumCulled = false; cover.add(quad);
  const MELT = 0.95, snap = () => { const t = new T.FramebufferTexture(canvas.width, canvas.height); gl.copyFramebufferToTexture(t); return t; }, lay = (t: T.Texture, a: number, zoom = 0) => { sheet.uniforms.map.value = t; sheet.uniforms.a.value = a; sheet.uniforms.zoom.value = zoom; gl.autoClear = false; gl.render(cover, eye); };
  /** Leaving: move to the door, then let the picture melt into the next place. */
  function travel(ms: number) {
    if (want === here) { left = 0; return; }
    if (!left) { left = ms; gain = 0.45; world.leave?.(); }
    if (!worlds[want] || ms - left < (here === 'street' ? 1000 : 650)) return; // while the next place is still being built, the camera keeps gliding
    old?.dispose(); render(); old = snap(); melt = 1; left = 0; enter(want);
  }
  function blend(dt: number) {
    if (!old) return; melt -= dt / MELT; if (melt <= 0) { old.dispose(); old = null; return; }
    const k = 1 - melt; lay(old, melt * melt * (3 - 2 * melt), (here === 'street' ? 0.16 : -0.3) * k * (2 - k));
  }

  /** On very slow devices, and for people who asked for less motion, two finished pictures melt into each other. */
  let fresh: T.FramebufferTexture | null = null, since = 0;
  function slide(ms: number) {
    if (!old || !fresh) return false; since ||= ms; const k = Math.min(1, (ms - since) / 600);
    lay(fresh, 1); if (k < 1) { lay(old, 1 - k * k * (3 - 2 * k)); raf = requestAnimationFrame(tick); return true; }
    old.dispose(); fresh.dispose(); old = fresh = null; since = 0; return false;
  }

  // ---- names above the things that can be pressed
  let tags: ((at: Record<string, [number, number]>) => void) | null = null; const p = new T.Vector3();
  function label() {
    if (!tags || !world.parts || want !== here) return;
    tags(Object.fromEntries(Object.entries(world.parts).map(([id, one]) => { p.copy(one.tag).project(eye); return [id, [(p.x / 2 + 0.5) * w, (0.5 - p.y / 2) * h]]; })));
  }

  // Drawing. Fast devices get every frame. Slow ones get fewer pixels, and very slow ones get still pictures that change only when needed.
  let px = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.75), raf = 0, last = 0, slow = 0, count = 0, resting = false, stale = true, begun = 0, set = false;
  function size() { old?.dispose(); fresh?.dispose(); old = fresh = null; w = Math.max(1, innerWidth); h = Math.max(1, canvas.clientHeight || innerHeight); gl.setPixelRatio(px); gl.setSize(w, h, false); if (set) plan(); stale = true; }
  function wake() { stale = true; if (set && !raf && !over && !document.hidden) raf = requestAnimationFrame(tick); }
  function tick(ms: number) {
    raf = 0; if (over || document.hidden) return;
    const time = ms / 1000;
    if (still) {
      if (slide(ms) || !stale) return; stale = false;
      if (want !== here && worlds[want]) { old?.dispose(); render(); old = snap(); enter(want); }
      if (night !== nightTo) { night = nightTo; relight(); world.stale = true; }
      plan(); shoot(-1); world.step(0.016, time, night); render(); label(); if (old) { fresh?.dispose(); fresh = snap(); since = 0; slide(ms); } return;
    }
    raf = requestAnimationFrame(tick);
    const gap = ms - last; if (gap < (small ? (resting ? 46 : 24) : resting ? 28 : 12)) return; // about 30 pictures a second on phones and 60 on computers, and fewer while nothing but the fire moves
    last = ms; const dt = Math.min(0.06, gap / 1000); if (!begun) begun = ms;
    travel(ms); plan(); const moving = shoot(dt);
    if (night !== nightTo) { night += Math.sign(nightTo - night) * Math.min(Math.abs(nightTo - night), dt / 0.9); relight(); if (night === nightTo) world.stale = true; }
    world.step(dt, time, night); render(); blend(dt); label();
    const was = resting; resting = !moving && want === here && !old && night === nightTo && !world.busy() && (!small || world.rests(where[1])); if (was || resting) slow = count = 0;
    if (ms - begun > 900 && !was && !resting) { slow += gap; if (++count === 24 || slow > 3000) { const avg = slow / count; slow = count = 0; if (avg > 130) { still = true; wake(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } else if (avg > (small ? 44 : px > 1 ? 21 : 30) && px > 0.75) { px = Math.max(px > 1 ? 1 : 0.75, px * 0.8); size(); } } }
  }
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; mouse.x = (e.clientX / w) * 2 - 1; mouse.y = (e.clientY / h) * 2 - 1; mouse.on = 1; };
  const out = () => { mouse.x = mouse.y = mouse.on = 0; }, seen = () => { last = performance.now(); wake(); }, gone = (e: Event) => { e.preventDefault(); hooks.lost(); };
  if (!calm) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', out); }
  addEventListener('resize', size); addEventListener('resize', wake); document.addEventListener('visibilitychange', seen); canvas.addEventListener('webglcontextlost', gone);

  size(); await make(first); if (!worlds[first]) throw new Error('This place could not be built.');
  const ray = new T.Raycaster(), spot = new T.Vector2(), hit = new T.Vector3();
  const api = {
    /** Starts drawing. The first picture is ready before the canvas is shown. */
    open() { night = nightTo; enter(here); world.step(0.016, 1, night); shoot(1); render(); label(); set = true; wake(); },
    /** Up to two spots to be between, with 0 to 1 saying how far along. */
    go(place: Place, a: string, b = a, along = 0) { if (place !== want) { want = place; void make(place).catch(() => { if (want === place) hooks.lost(); }); } where = [a, b, along]; if (still) wake(); },
    /** Builds a place early, while nothing else is going on. */
    prepare: (place: Place) => make(place).catch(() => {}),
    drift(y: number) { sink = y; if (still) wake(); },
    dark(on: boolean) { nightTo = on ? 1 : 0; if (set) wake(); },
    tags(f: typeof tags) { tags = f; if (set) { label(); wake(); } },
    look(id: string) { for (const it of Object.values(worlds)) it.look?.(id); if (set) wake(); },
    /** What is at this point on the screen? */
    pick(x: number, y: number) {
      if (!world.parts || want !== here) return null;
      ray.setFromCamera(spot.set((x / w) * 2 - 1, 1 - (y / h) * 2), eye); let best: string | null = null, near = Infinity;
      for (const [id, one] of Object.entries(world.parts)) if (ray.ray.intersectBox(one.box, hit)) { const d = hit.distanceTo(eye.position); if (d < near) { near = d; best = id; } }
      return best;
    },
    end() {
      over = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); removeEventListener('resize', size); removeEventListener('resize', wake); document.removeEventListener('visibilitychange', seen); canvas.removeEventListener('webglcontextlost', gone);
      for (const it of Object.values(worlds)) it.scene.traverse(o => { (o as T.Mesh).geometry?.dispose(); }); gl.dispose();
    },
  };
  return api;
}
