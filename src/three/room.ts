// The live 3D lodge that sits behind every page: lights, fire, and a camera that travels between pages.
import * as T from 'three';
import { buildLodge, HEARTH, W } from './furnish';
import { pause } from './textures';

export type Spot = 'intro' | 'start' | 'ideas' | 'plan' | 'mine' | 'bench' | 'wall';
/** Where the camera stands, what it looks at, and where on the screen that thing should appear: [x, y] on wide screens, then on tall ones. */
const SPOTS: Record<Spot, { at: number[]; to: number[]; fov: number; wide: number[]; tall: number[] }> = {
  intro: { at: [1.05, 1.5, 3.55], to: [HEARTH, 1.42, -3.2], fov: 44, wide: [0.5, 0.5], tall: [0.5, 0.46] },
  start: { at: [0.75, 1.5, 2.75], to: [HEARTH, 1.2, -3.2], fov: 41, wide: [0.73, 0.52], tall: [0.5, 0.2] },
  ideas: { at: [1.75, 1.8, 1.35], to: [W - 0.4, 1.42, -0.75], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.36] },
  plan: { at: [2.5, 1.95, 0.75], to: [W - 0.6, 1.15, -0.55], fov: 40, wide: [0.5, 0.45], tall: [0.5, 0.4] },
  mine: { at: [3.1, 1.75, 2.7], to: [-1.7, 1.35, -2.9], fov: 46, wide: [0.5, 0.44], tall: [0.3, 0.34] },
  bench: { at: [1.5, 1.6, 1.1], to: [W - 0.6, 1.5, -0.8], fov: 44, wide: [0.62, 0.5], tall: [0.5, 0.42] },
  wall: { at: [-0.6, 1.65, 0.6], to: [-W, 1.75, -1.2], fov: 46, wide: [0.42, 0.5], tall: [0.5, 0.42] },
};
/** Where to look when each rank's gift arrives: x, y, z, and how wide the view is. */
const GIFTS = [[0, 0, 0, 40], [-1.15, 2.25, -2.4, 34], [HEARTH - 0.15, 0.1, -1.35, 40], [-4.1, 0.95, -3.1, 32], [-0.6, 3.1, -2.75, 52], [HEARTH - 0.75, 0.15, -1.5, 26]];

export interface Room {
  /** Up to two places to be between, with 0 to 1 saying how far along. */
  go(a: Spot, b?: Spot, along?: number): void;
  drift(y: number): void;
  dark(on: boolean): void;
  rank(n: number): void;
  /** Shows the things unlocked after rank `from`: the camera turns to them and each one comes down into place. */
  unlock(from: number, to: number, landed: () => void): void;
  frames(pictures: (HTMLCanvasElement | HTMLImageElement)[]): void;
  cheer(): void;
  end(): void;
}

const FIRE_V = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FIRE_F = `varying vec2 v;uniform float t,seed,power;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return .5*n(p)+.25*n(p*2.03+3.1)+.125*n(p*4.1+7.7)+.0625*n(p*8.3);}
void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float up=t*1.25;
float w=fbm(vec2(p.x*1.6+seed,p.y*1.5-up*.7))-.47;p.x+=w*.95*p.y;
float body=fbm(vec2(p.x*2.6+seed*3.,p.y*2.1-up));
float side=1.-smoothstep(.12,.92-.62*p.y,abs(p.x));
float f=side*(1.25-p.y*1.12)+body*1.15-.92-(1.-power)*.25;f*=smoothstep(0.,.1,v.y);
float a=smoothstep(.02,.32,f);
vec3 c=mix(vec3(.75,.10,.01),vec3(1.,.36,.05),smoothstep(.05,.38,f));c=mix(c,vec3(1.,.72,.26),smoothstep(.32,.72,f));c=mix(c,vec3(1.,.95,.72),smoothstep(.72,1.15,f));
gl_FragColor=vec4(c*(.85+f*.35),a*.92);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;

export async function createRoom(canvas: HTMLCanvasElement, calm: boolean, lost: () => void): Promise<Room> {
  const small = matchMedia('(pointer:coarse)').matches; // phones and tablets get a lighter version of the same room, computers always get the full one
  const gl = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: small ? 'default' : 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  await pause(); const L = await buildLodge();
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(42, 1, 0.1, 40);
  scene.add(L.room); scene.background = new T.Color('#120b07');

  // Lights. Night belongs to the fire. By day the sun also comes in through the window.
  const air = new T.HemisphereLight('#ffe9cf', '#5a3318', 1), sun = new T.DirectionalLight('#ffe6bd', 1), fire = new T.PointLight('#ff8f42', 20, 14, 1.7), bench = new T.PointLight('#ffc27a', 6, 7, 1.8), gallery = new T.PointLight('#ffc98c', 6, 7, 1.8), hand = new T.PointLight('#ffb066', 0, 4.5, 1.6);
  sun.position.set(-4.6, 5, -9); sun.target.position.set(-1.2, 0, -0.6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 18 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  fire.position.set(HEARTH, 0.62, -2.85); fire.castShadow = true; fire.shadow.mapSize.setScalar(small ? 512 : 1024); fire.shadow.bias = -0.004; fire.shadow.normalBias = 0.04; fire.shadow.radius = 5; fire.shadow.camera.near = 0.15;
  bench.position.set(W - 1, 2.15, -0.6); gallery.position.set(-3.1, 2.75, -1.1);
  scene.add(air, sun, sun.target, fire, bench, gallery); if (!small) scene.add(hand); // touch screens have no mouse to follow, and each light costs time

  // Flames, their glow, and sparks.
  const flames = [0, 1, 2].map(i => {
    const mat = new T.ShaderMaterial({ vertexShader: FIRE_V, fragmentShader: FIRE_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 3 + i }, seed: { value: i * 3.7 }, power: { value: 1 } } });
    const f = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), mat); f.position.set((i - 1) * 0.12, 0.05, 0.02 + i * 0.09); L.fire.add(f); return f;
  });
  const bed = L.light(1.5, '#ff6a1f', 0, 0.22, 0.2, L.fire, 0.8), wash = L.light(4.2, '#ff7a2a', 0, 0.35, 0.75, L.fire, 0.24);
  const N = small ? 26 : 52, spark = new Float32Array(N * 3).fill(-9), born = Array.from({ length: N }, () => ({ x: 0, z: 0, age: 9, life: 1, sway: 0 }));
  const sparks = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(spark, 3)), new T.PointsMaterial({ map: L.glow, color: '#ffab4a', size: 0.045, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); sparks.frustumCulled = false; scene.add(sparks);

  let night = 1, nightTo = 1, blaze = 0.6, flare = 0, falls: { g: T.Object3D; t: number; y: number; high: number; landed(): void }[] = [], show = -1, showing = 0, over = false;
  const mix = (a: number, b: number) => a + (b - a) * night, day = new T.Color(), tone = (c: T.Color, a: string, b: string) => c.set(a).lerp(day.set(b), night);
  function lightUp() {
    tone(air.color, '#fff0dc', '#8a83a6'); tone(air.groundColor, '#a8794c', '#3a1c0c'); air.intensity = mix(1.75, 0.75);
    tone(sun.color, '#ffe2b0', '#9db4e6'); sun.intensity = mix(7, 0.7); bench.intensity = mix(4, 8.5); gallery.intensity = mix(4.5, 8);
    gl.toneMappingExposure = mix(0.98, 1.12); L.sky.map = L.views[night > 0.5 ? 1 : 0]; L.sky.color.setScalar(mix(1.15, 0.9)); tone(L.outTree.color, '#4c6e62', '#101f22');
  }

  // Every solid thing is first drawn as bare depth, which is cheap. Then the costly lighting runs only for what you can really see.
  const bare = new T.MeshBasicMaterial({ colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  scene.traverse(o => { const mat = (o as T.Mesh).material; if (mat && [mat].flat().some(x => x.transparent)) o.layers.set(1); });
  function render() {
    const shadows = gl.shadowMap.needsUpdate; gl.shadowMap.needsUpdate = false;
    eye.layers.set(0); scene.overrideMaterial = bare; gl.autoClear = true; gl.render(scene, eye);
    eye.layers.enable(1); scene.overrideMaterial = null; gl.autoClear = false; gl.shadowMap.needsUpdate = shadows; gl.render(scene, eye);
  }

  // Camera, moved a little every frame towards where it should be, so changing your mind mid-flight is smooth.
  const at = new T.Vector3(...SPOTS.start.at as [number, number, number]).add(new T.Vector3(0.2, 0.35, 1.5)), to = new T.Vector3(...SPOTS.start.to as [number, number, number]), aim = { at: at.clone(), to: to.clone(), fov: 41, x: 0.5, y: 0.5 }, now = { fov: 48, x: 0.6, y: 0.5 }, mouse = { x: 0, y: 0, sx: 0, sy: 0, on: 0 };
  let where: [Spot, Spot, number] = ['start', 'start', 0], sink = 0, w = 1, h = 1;
  function plan() {
    const [a, b, k] = where, A = SPOTS[a], B = SPOTS[b], tall = w / h < 0.9, e = k * k * (3 - 2 * k), l = (x: number, y: number) => x + (y - x) * e, fa = tall ? A.tall : A.wide, fb = tall ? B.tall : B.wide;
    aim.at.set(l(A.at[0], B.at[0]), l(A.at[1], B.at[1]), l(A.at[2], B.at[2])); aim.to.set(l(A.to[0], B.to[0]), l(A.to[1], B.to[1]), l(A.to[2], B.to[2]));
    if (k > 0 && k < 1) { const out = Math.sin(Math.PI * e) * 0.6; aim.at.z += out; }
    aim.fov = l(A.fov, B.fov); aim.x = l(fa[0], fb[0]); aim.y = l(fa[1], fb[1]);
    if (showing > 0) { const [x, y, z, f] = GIFTS[show]; aim.to.set(x, y, z); aim.at.set(2.5, 1.7, 2.3); aim.fov = f; aim.x = tall ? 0.5 : 0.66; aim.y = tall ? 0.24 : 0.46; return; }
    aim.at.y += sink * 0.35; aim.at.addScaledVector(aim.to.clone().sub(aim.at).normalize(), sink * 0.5);
  }
  function shoot(dt: number) {
    const k = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 2.6), q = calm || dt < 0 ? 1 : 1 - Math.exp(-dt * 5);
    at.lerp(aim.at, k); to.lerp(aim.to, k); now.fov += (aim.fov - now.fov) * k; now.x += (aim.x - now.x) * k; now.y += (aim.y - now.y) * k;
    mouse.sx += (mouse.x - mouse.sx) * q; mouse.sy += (mouse.y - mouse.sy) * q;
    eye.position.copy(at); eye.lookAt(to); eye.translateX(mouse.sx * 0.3); eye.translateY(-mouse.sy * 0.16); eye.lookAt(to);
    eye.aspect = w / h; eye.fov = w / h < 1 ? Math.min(74, T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(now.fov / 2)) * Math.min(1.75, 1.02 / (w / h)))))  : now.fov;
    eye.setViewOffset(w, h, (0.5 - now.x) * w, (0.5 - now.y) * h, w, h);
    return at.distanceToSquared(aim.at) + to.distanceToSquared(aim.to) > 0.0004 || Math.abs(mouse.x - mouse.sx) + Math.abs(mouse.y - mouse.sy) > 0.004;
  }

  const ray = new T.Vector3();
  function step(dt: number, time: number) {
    const quiet = calm || still;
    if (night !== nightTo) { night = quiet ? nightTo : night + Math.sign(nightTo - night) * Math.min(Math.abs(nightTo - night), dt / 0.9); lightUp(); if (night === nightTo) shade(); }
    flare = Math.max(0, flare - dt / 2); showing = Math.max(0, showing - dt);
    if (falls.length) { falls = falls.filter(f => { f.t += dt / 0.8; if (f.t < 0) return true; f.g.visible = true; const k = Math.min(1, f.t), hit = k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.09 * Math.sin(((k - 0.7) / 0.3) * Math.PI); if (k >= 0.7 && f.high) { f.landed(); f.landed = () => {}; } f.g.position.y = f.y + f.high * (1 - hit); return k < 1; }); if (!small || !falls.length) shade(); }
    const flick = quiet ? 1 : 0.9 + 0.1 * Math.sin(time * 9.1) * Math.sin(time * 5.3 + 1) + 0.07 * Math.sin(time * 17.7), size = blaze + flare * 0.45;
    fire.intensity = mix(9, 19) * (0.55 + size * 0.6) * flick; fire.position.x = HEARTH + (quiet ? 0 : Math.sin(time * 6.7) * 0.025);
    flames.forEach((f, i) => { f.material.uniforms.t.value = quiet ? 3 + i : time + i * 9; f.material.uniforms.power.value = Math.min(1.25, 0.55 + size * 0.6); f.scale.set(0.95 + size * 0.3 - i * 0.16, 0.42 + size * 0.62 - i * 0.12, 1); f.quaternion.copy(eye.quaternion); f.rotation.x = 0; f.rotation.z = 0; });
    bed.material.opacity = 0.62 * flick; wash.material.opacity = mix(0.13, 0.26) * flick * (0.7 + size * 0.5);
    if (!quiet) {
      for (let i = 0; i < N; i++) { const s = born[i]; s.age += dt; if (s.age > s.life) { if (Math.random() < dt * (1.5 + flare * 60)) { s.age = 0; s.life = 1.2 + Math.random() * 1.8; s.x = (Math.random() - 0.5) * 0.7; s.z = Math.random() * 0.3; s.sway = Math.random() * 6; } else { spark[i * 3 + 1] = -9; continue; } } const g = s.age / s.life; spark[i * 3] = HEARTH + s.x + Math.sin(s.sway + s.age * 3) * 0.09; spark[i * 3 + 1] = 0.35 + s.age * (0.55 + flare * 0.5); spark[i * 3 + 2] = -3.25 + s.z + g * (0.35 + flare); }
      sparks.geometry.attributes.position.needsUpdate = true;
      const p = L.snow.geometry.attributes.position as T.BufferAttribute; for (let i = 0; i < p.count; i++) { let y = p.getY(i) - dt * (0.22 + (i % 7) * 0.03); if (y < 0) y = 3.6; p.setY(i, y); p.setX(i, p.getX(i) + Math.sin(time * 0.7 + i) * dt * 0.05); } p.needsUpdate = true;
      L.breath.scale.y = 0.58 + Math.sin(time * 1.6) * 0.012; L.gifts[1].rotation.z = Math.sin(time * 0.8) * 0.02;
      // A lantern glow that follows the mouse over the walls.
      hand.intensity += ((mouse.on ? mix(1.4, 3.4) : 0) - hand.intensity) * Math.min(1, dt * 4);
      if (mouse.on) { ray.set(((mouse.sx * 0.5 + 0.5) * 2 - 1), -(mouse.sy * 0.5 + 0.5) * 2 + 1, 0.5).unproject(eye).sub(eye.position).normalize(); hand.position.copy(eye.position).addScaledVector(ray, 3.1); }
    }
  }
  function shade() { gl.shadowMap.needsUpdate = true; }

  // Drawing. Fast devices get every frame. Slow ones get fewer pixels, and very slow ones get still pictures that change only when needed.
  let px = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.75), raf = 0, last = 0, slow = 0, count = 0, still = calm, resting = false, stale = true, begun = 0;
  function size() { w = Math.max(1, innerWidth); h = Math.max(1, canvas.clientHeight || innerHeight); gl.setPixelRatio(px); gl.setSize(w, h, false); plan(); stale = true; }
  let set = false;
  function wake() { stale = true; if (set && !raf && !over && !document.hidden) raf = requestAnimationFrame(tick); }
  function tick(ms: number) {
    raf = 0; if (over || document.hidden) return;
    const time = ms / 1000;
    if (still) { if (stale) { stale = false; plan(); shoot(-1); if (night !== nightTo) { night = nightTo; lightUp(); shade(); } step(0.016, time); gl.render(scene, eye); } return; }
    raf = requestAnimationFrame(tick);
    const gap = ms - last; if (gap < (small ? (resting ? 46 : 24) : resting ? 28 : 12)) return; // about 30 pictures a second on phones and 60 on computers, and fewer while nothing but the fire moves
    last = ms; const dt = Math.min(0.06, gap / 1000); if (!begun) begun = ms;
    plan(); const moving = shoot(dt); step(dt, time); render();
    const was = resting; resting = !moving && night === nightTo && !falls.length && !flare && (!small || where[1] === 'ideas' || where[1] === 'plan'); if (was || resting) slow = count = 0;
    if (ms - begun > 900 && !was && !resting) { slow += gap; if (++count === 24 || slow > 3000) { const avg = slow / count; slow = count = 0; if (avg > 130) { still = true; flare = 0; stale = true; wake(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } else if (avg > (small ? 44 : px > 1 ? 21 : 30) && px > 0.75) { px = Math.max(px > 1 ? 1 : 0.75, px * 0.8); size(); } } }
  }
  const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; mouse.x = (e.clientX / w) * 2 - 1; mouse.y = (e.clientY / h) * 2 - 1; mouse.on = 1; };
  const out = () => { mouse.x = mouse.y = mouse.on = 0; }, seen = () => { last = performance.now(); wake(); }, gone = (e: Event) => { e.preventDefault(); lost(); };
  if (!calm) { addEventListener('pointermove', move, { passive: true }); document.documentElement.addEventListener('pointerleave', out); }
  addEventListener('resize', size); addEventListener('resize', wake); document.addEventListener('visibilitychange', seen); canvas.addEventListener('webglcontextlost', gone);
  size(); lightUp(); shade(); L.gifts.forEach((g, i) => { g.visible = i === 0; });
  // Reflections come from a tiny stand-in room: brown walls, a bright fire and a pale window.
  const mini = new T.Scene(), pm = new T.PMREMGenerator(gl), pane = (c: string, k: number, a: number, b: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); mini.add(p); };
  mini.add(new T.Mesh(new T.BoxGeometry(10, 4, 8), new T.MeshBasicMaterial({ color: '#4a2a16', side: T.BackSide }))); pane('#ff8a35', 9, 1.6, 1.2, 1, -1.2, -3.6); pane('#cfe0ea', 3, 1.7, 1.5, -2.8, 0, -3.6); pane('#ffd9a0', 5, 0.8, 0.8, 3.6, 0.7, -0.6);
  scene.environment = pm.fromScene(mini, 0.03, 0.1, 30).texture; scene.environmentIntensity = 0.3; pm.dispose();
  // The shaders are prepared in the background, so the page never freezes for them.
  // Surfaces and shaders go to the graphics card a few at a time, so scrolling stays free while that happens.
  eye.layers.enable(1); const sent = new Set<unknown>(), parts: T.Object3D[] = []; scene.traverse(o => { if ((o as T.Mesh).material) parts.push(o); });
  for (const o of parts) for (const mat of [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]) for (const t of [mat.map, mat.bumpMap]) if (t && !sent.has(t)) { sent.add(t); gl.initTexture(t); await pause(); }
  const kinds = new Map<string, T.Object3D>(); for (const o of parts) { const m = [(o as T.Mesh).material].flat() as T.MeshStandardMaterial[]; for (const x of m) kinds.set([x.type, !!x.map, !!x.bumpMap, x.side, x.flatShading, x.transparent, (o as T.InstancedMesh).isInstancedMesh, !!(o as T.InstancedMesh).instanceColor, o.receiveShadow, o.type].join(), o); }
  for (const o of kinds.values()) { gl.compile(o, eye, scene); await pause(); }
  await gl.compileAsync(scene, eye).catch(() => {});

  if (night !== nightTo) { night = nightTo; lightUp(); }
  await pause(); plan(); step(0.016, 1); shoot(1); render(); set = true; // the first picture is ready before the room is shown

  const hung: T.Texture[] = [], home = new Map(L.gifts.map(g => [g, g.position.y]));
  const api: Room = {
    go(a, b = a, along = 0) { where = [a, b, along]; if (still) wake(); },
    drift(y) { sink = y; if (still) wake(); },
    dark(on) { nightTo = on ? 1 : 0; if (still || !begun) { night = nightTo; lightUp(); shade(); } wake(); },
    rank(n) { falls = []; showing = 0; L.gifts.forEach(g => { g.position.y = home.get(g)!; }); blaze = 0.5 + n * 0.16; L.gifts.forEach((g, i) => { g.visible = i <= n; }); shade(); wake(); },
    frames(pictures) {
      hung.splice(0).forEach(t => t.dispose());
      const spare = L.hangers.slice(1);
      const fill = (i: number, x: HTMLCanvasElement | HTMLImageElement | undefined) => { const f = L.hangers[i]; if (x) { const t = new T.CanvasTexture(x as HTMLCanvasElement); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const have = (x.width || 1) / (x.height || 1), want = 1 / 0.65; if (have > want) { t.repeat.x = want / have; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = have / want; t.offset.y = (1 - t.repeat.y) / 2; } hung.push(t); f.art.map = t; f.art.color.set('#fff'); } else { f.art.map = null; f.art.color.set('#6b4a31'); } f.art.needsUpdate = true; };
      fill(0, pictures[0]); L.hangers[0].group.visible = !!pictures[0]; L.sign.visible = !pictures[0];
      spare.forEach((f, i) => { fill(i + 1, pictures[i]); f.group.visible = i < Math.max(3, pictures.length); }); shade(); wake();
    },
    unlock(from, n, landed) {
      const fresh = L.gifts.slice(from + 1, n + 1);
      if (calm || still || !set || !fresh.length) { api.rank(n); landed(); return; }
      blaze = 0.5 + n * 0.16; show = n; showing = 3.6;
      falls = fresh.map((g, i) => ({ g, t: -0.8 - i * 0.6, y: 0, high: 1.7, landed: i === fresh.length - 1 ? landed : () => {} }));
      falls.forEach(f => { f.y = home.get(f.g)!; f.high = f.g === L.gifts[5] ? 0.35 : f.g === L.gifts[4] ? 0.8 : 1.7; }); wake();
    },
    cheer() { flare = calm || still ? 0 : 1.2; if (still) wake(); },
    end() { over = true; cancelAnimationFrame(raf); removeEventListener('pointermove', move); document.documentElement.removeEventListener('pointerleave', out); removeEventListener('resize', size); removeEventListener('resize', wake); document.removeEventListener('visibilitychange', seen); canvas.removeEventListener('webglcontextlost', gone); scene.traverse(o => { const x = o as T.Mesh; x.geometry?.dispose(); }); gl.dispose(); },
  };
  return api;
}
