// The lodge: its lights, its fire, and what happens when a project is finished.
import * as T from 'three';
import type { Env, Spot, World } from './engine';
import { buildLodge, HEARTH, W } from './furnish';
import { pause } from './textures';

export type LodgeSpot = 'intro' | 'start' | 'ideas' | 'plan' | 'mine' | 'bench' | 'wall';
const SPOTS: Record<LodgeSpot | 'door', Spot> = {
  door: { at: [0.95, 1.6, 4.9], to: [HEARTH, 1.3, -3.2], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.42] },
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

/** What the pages can ask of the lodge. */
export interface Lodge {
  rank(n: number): void;
  /** Shows the things unlocked after rank `from`: the camera turns to them and each one comes down into place. */
  unlock(from: number, to: number, landed: () => void): void;
  frames(pictures: (HTMLCanvasElement | HTMLImageElement)[]): void;
  cheer(): void;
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

export async function createLodge({ eye, small, mouse, quiet: calmed }: Env, wake: () => void): Promise<World<LodgeSpot> & { lodge: Lodge }> {
  await pause(); const L = await buildLodge();
  const scene = new T.Scene(); scene.add(L.room); scene.background = new T.Color('#120b07'); scene.environmentIntensity = 0.3;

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

  let night = 1, blaze = 0.6, flare = 0, falls: { g: T.Object3D; t: number; y: number; high: number; landed(): void }[] = [], show = -1, showing = 0;
  const mix = (a: number, b: number) => a + (b - a) * night, day = new T.Color(), tone = (c: T.Color, a: string, b: string) => c.set(a).lerp(day.set(b), night);
  function light(n: number) {
    night = n;
    tone(air.color, '#fff0dc', '#8a83a6'); tone(air.groundColor, '#a8794c', '#3a1c0c'); air.intensity = mix(1.75, 0.75);
    tone(sun.color, '#ffe2b0', '#9db4e6'); sun.intensity = mix(7, 0.7); bench.intensity = mix(4, 8.5); gallery.intensity = mix(4.5, 8);
    L.sky.map = L.views[night > 0.5 ? 1 : 0]; L.sky.color.setScalar(mix(1.15, 0.9)); tone(L.outTree.color, '#4c6e62', '#101f22');
    return mix(0.98, 1.12);
  }

  const ray = new T.Vector3();
  function step(dt: number, time: number) {
    const quiet = calmed(); if (quiet) flare = 0;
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
  function shade() { world.stale = true; }

  L.gifts.forEach((g, i) => { g.visible = i === 0; });
  // Reflections come from a tiny stand-in room: brown walls, a bright fire and a pale window.
  const mini = new T.Scene(), pane = (c: string, k: number, a: number, b: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); mini.add(p); };
  mini.add(new T.Mesh(new T.BoxGeometry(10, 4, 8), new T.MeshBasicMaterial({ color: '#4a2a16', side: T.BackSide }))); pane('#ff8a35', 9, 1.6, 1.2, 1, -1.2, -3.6); pane('#cfe0ea', 3, 1.7, 1.5, -2.8, 0, -3.6); pane('#ffd9a0', 5, 0.8, 0.8, 3.6, 0.7, -0.6);

  const hung: T.Texture[] = [], home = new Map(L.gifts.map(g => [g, g.position.y]));
  const api: Lodge = {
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
      if (calmed() || !fresh.length) { api.rank(n); landed(); return; }
      blaze = 0.5 + n * 0.16; show = n; showing = 3.6;
      falls = fresh.map((g, i) => ({ g, t: -0.8 - i * 0.6, y: 0, high: 1.7, landed: i === fresh.length - 1 ? landed : () => {} }));
      falls.forEach(f => { f.y = home.get(f.g)!; f.high = f.g === L.gifts[5] ? 0.35 : f.g === L.gifts[4] ? 0.8 : 1.7; }); wake();
    },
    cheer() { flare = calmed() ? 0 : 1.2; wake(); },
  };
  const world: World<LodgeSpot> & { lodge: Lodge } = {
    live: { parts: flames, move: time => flames.forEach((f, i) => { f.material.uniforms.t.value = time + i * 9; }), at: spot => spot === 'start' || spot === 'door' || spot === 'intro' },
    scene, spots: SPOTS, far: 40, around: mini, stale: true, lodge: api, light, step: (dt, time) => step(dt, time),
    busy: () => falls.length > 0 || flare > 0 || showing > 0, rests: spot => spot === 'ideas' || spot === 'plan',
    borrow(tall) { if (showing <= 0) return null; const [x, y, z, fov] = GIFTS[show]; return { at: [2.5, 1.7, 2.3], to: [x, y, z], fov, wide: tall ? [0.5, 0.24] : [0.66, 0.46] }; },
  };
  return world;
}
