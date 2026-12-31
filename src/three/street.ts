// A small English town street that ends at the lodge. Four plain shops stand near it, one for each kind of idea.
// They are placeholders: each is one call to shop(), so any of them can be swapped for a building of its own.
// The season comes from the date, and rain comes and goes. Sizes are in metres.
import * as T from 'three';
import type { Season } from '../lib/season';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Gate, Inner, Spot, World } from './engine';
import { ROOMS, type RoomId } from '../rooms';
import { glowFor } from '../rooms/colours';
import { FRONTS } from './fronts';
import type { Dressed } from './fronts/types';
import { fuse, kit, std, type Copy } from './kit';
import { carved, dice, fascia, halo, neon, pane, pause, rows, speckle, trodden, wares, wood } from './textures';
import { antics, type Hopper } from './antics';
import { createMachine } from './machine';
import { aurora, balloons, fireworks } from './skyshow';
import { clouding, falling, heavens } from './weather';

export type Stop = 'lodge' | 'museum' | 'gift' | 'decor' | 'useful' | 'elec';
type Shop = Exclude<Stop, 'lodge' | 'museum'>;
/** The building on the street that leads to each place. */
const DOORS: Record<Inner, Stop> = { lodge: 'lodge', museum: 'museum', spark: 'elec', wood: 'useful', art: 'decor', ribbon: 'gift' }, WHOSE = { elec: 'spark', useful: 'wood', decor: 'art', gift: 'ribbon' } as const;
export type StreetSpot = 'street' | 'side' | 'above' | 'machine' | Stop;
/** Small things on the street that do something when you press them. */
export type Toy = 'machine' | 'cat' | 'post' | 'snowman' | 'snowboy';
export const TOYS: string[] = ['cat', 'post', 'snowman', 'snowboy'];
const SPOTS: Record<StreetSpot | 'door', Spot> = {
  door: { at: [0, 1.9, -5.4], to: [0, 1.8, -13], fov: 44, wide: [0.5, 0.5], tall: [0.5, 0.45] },
  above: { at: [0, 34, 19], to: [0, 4, -13], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  street: { at: [0, 3.7, 8.6], tallAt: [0, 4.6, 15], to: [0, 3.5, -11], fov: 47, wide: [0.5, 0.58], tall: [0.5, 0.47] },
  // The museum has a square of its own round the corner. You see it only when you turn to your right on the street.
  side: { at: [0, 3.3, 8.6], tallAt: [-1.5, 3.9, 8.6], to: [16, 3.2, 8.6], fov: 45, wide: [0.5, 0.56], tall: [0.5, 0.47] },
  museum: { at: [7.4, 2.6, 8.6], to: [16, 2.6, 8.6], fov: 45, wide: [0.5, 0.55], tall: [0.5, 0.4] },
  lodge: { at: [0, 2.7, -1.6], to: [0, 2.6, -12.5], fov: 42, wide: [0.5, 0.5], tall: [0.5, 0.32] },
  gift: { at: [-1.35, 2.7, -3.1], to: [-5.1, 3.45, -11.3], fov: 46, wide: [0.5, 0.42], tall: [0.5, 0.3] },
  decor: { at: [-3, 2.4, -2.4], to: [-7.9, 2.3, -9.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.3] },
  useful: { at: [0.75, 2.4, -4.0], to: [5.1, 2.85, -11.3], fov: 44, wide: [0.5, 0.42], tall: [0.5, 0.3] },
  machine: { at: [1.8, 1.66, 1.95], tallAt: [1.9, 1.7, 2.6], to: [2.55, 1.22, -1.5], fov: 41, wide: [0.32, 0.56], tall: [0.5, 0.33] },
  elec: { at: [3, 2.4, -2.4], to: [7.9, 2.3, -9.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.3] },
};

/** A block whose surface is measured in metres, so that bricks are the same size on every wall. */
function block(w: number, h: number, d: number) {
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) { const [a, b] = size[Math.floor(i / 4)]; uv.setXY(i, uv.getX(i) * a, uv.getY(i) * b); } return g;
}
/** A flat wall with holes cut in it: x and y of the middle of the bottom edge, then width and height. */
function wall(w: number, h: number, thick: number, holes: number[][]) {
  const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(w / 2, h), new T.Vector2(-w / 2, h)]);
  for (const [x, y, a, b] of holes) s.holes.push(new T.Path([new T.Vector2(x - a / 2, y), new T.Vector2(x - a / 2, y + b), new T.Vector2(x + a / 2, y + b), new T.Vector2(x + a / 2, y)]));
  return new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick);
}

const RAIN_V = 'attribute float tip;uniform float t,high;varying float f;void main(){vec3 p=position;p.y=mod(p.y-t*13.,high)+tip*.42;p.x+=tip*.03;f=tip;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}';
const RAIN_F = 'uniform float k,n;varying float f;void main(){gl_FragColor=vec4(mix(vec3(.62,.7,.78),vec3(.6,.68,.8),n),k*(.12+f*.3));}';

const asked = new URLSearchParams(globalThis.location?.search).get('show');
export async function createStreet({ gl, small, quiet, eye, mouse }: Env, season: Season, rainNow: () => boolean, wet: (raining: boolean) => void, said: (what: string, strength?: number) => void = () => {}): Promise<World<StreetSpot>> {
  await pause();
  const snowy = season === 'winter', green = season === 'spring' || season === 'summer';
  const root = new T.Group(), scene = new T.Scene(), r = dice(44), glow = halo(), tools = kit(root, glow), { add, mesh, box, tube, light, many } = tools; scene.add(root);
  const grain = speckle(5), timber = wood(9, '#7a5233', '#38200f', 1, 1, 1); await pause();
  const planks = wood(24, '#7b5a3f', '#33200f', 5, 0.7, 0.7); await pause();
  const setts = rows(3, '#77736c', '#2d2b29', 9, 14, 3, 11, 14), slabs = rows(8, '#9a9388', '#57534d', 3, 4, 0.45, 0.45, 6); await pause();
  const slate = rows(17, '#56606a', '#262b30', 8, 10, 0.5, 0.5, 6), red = rows(29, '#9a5440', '#b9ab99', 8, 26, 0.5, 0.5, 2); await pause();
  const buff = rows(35, '#b99a6e', '#cfc3ae', 8, 26, 0.5, 0.5, 2), stone = rows(41, '#aaa08c', '#6e675a', 4, 7, 0.45, 0.45, 10); await pause();
  const inside = pane(), walked = snowy ? trodden() : null; if (walked) walked.repeat.set(1, 3);
  const basic = (c: string, map: T.Texture | null = null) => new T.MeshBasicMaterial({ color: c, map });
  const m = {
    road: std(walked ? { map: walked, bumpMap: setts.bumpMap, bumpScale: 0.6, roughness: 0.95 } : { ...setts, bumpScale: 3, roughness: 0.75 }),
    path: std(snowy ? { color: '#eef2f6', bumpMap: grain, bumpScale: 2.4, roughness: 1 } : { ...slabs, bumpScale: 1.5, roughness: 0.85 }),
    land: std({ color: { winter: '#e8eef3', spring: '#5f8a45', summer: '#568040', autumn: '#7c7a42' }[season], bumpMap: grain, bumpScale: 2, roughness: 1 }), snow: std({ color: '#f3f7fb', bumpMap: grain, bumpScale: 1.6, roughness: 0.95 }),
    red: std({ ...red, bumpScale: 1.4, roughness: 0.92 }), buff: std({ ...buff, bumpScale: 1.4, roughness: 0.92 }), stone: std({ ...stone, bumpScale: 1.8, roughness: 0.95 }), slate: std({ ...slate, bumpScale: 2, roughness: 0.7 }),
    oak: std({ ...timber, bumpScale: 1.4 }), planks: std({ ...planks, bumpScale: 1.4 }), render: std({ color: '#ece1cc', bumpMap: grain, bumpScale: 1, roughness: 0.95 }), sill: std({ color: '#cfc6b5', roughness: 0.9 }), pale: std({ color: '#d9cfba', roughness: 0.9 }),
    white: std({ color: '#f1ede4', roughness: 0.55 }), navy: std({ color: '#26394f', roughness: 0.5 }), post: std({ color: '#b3261e', roughness: 0.42 }), clay: std({ color: '#b2613d', roughness: 0.85 }),
    iron: std({ color: '#1f1e1e', roughness: 0.45, metalness: 0.6 }), brass: std({ color: '#c99a4b', roughness: 0.3, metalness: 0.9 }),
    carrot: std({ color: '#e07a2b' }), coal: std({ color: '#1b1918' }),
    glass: std({ color: '#bcd6d8', roughness: 0.06, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }),
    lamp: basic('#ffd596'), dim: basic('#fff', inside), homes: [0, 1, 2, 3].map(() => basic('#fff', inside)), lodge: basic('#fff', inside), museum: basic('#fff', inside), gift: basic('#fff', inside), decor: basic('#fff', inside), useful: basic('#fff', inside), elec: basic('#fff', inside), hall: basic('#ffbf74'),
  };
  const group = (x: number, y: number, z: number, turn = 0, to: T.Object3D = root) => { const g = add(new T.Group(), x, y, z, to); g.rotation.y = turn; return g; };
  const brick = (w: number, h: number, d: number, mat: T.Material, x: number, y: number, z: number, to: T.Object3D) => mesh(block(w, h, d), mat, x, y, z, to);
  const plane = (w: number, h: number, mat: T.Material, x: number, y: number, z: number, to: T.Object3D) => { const p = mesh(new T.PlaneGeometry(w, h), mat, x, y, z, to); p.castShadow = p.receiveShadow = false; return p; };
  const pool = (w: number, d: number, x: number, z: number, colour: string, k: number, to: T.Object3D = root) => { const p = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: glow, color: colour, transparent: true, opacity: k, blending: T.AdditiveBlending, depthWrite: false })); p.rotation.x = -Math.PI / 2; add(p, x, 0.17, z, to); pools.push([p.material, k]); return p; };
  const glows: [T.Material, number][] = [], pools: [T.Material, number][] = [], halos = (size: number, c: string, x: number, y: number, z: number, to: T.Object3D, k: number) => { const s = light(size, c, x, y, z, to, k); glows.push([s.material, k]); return s; };
  const cap = (w: number, h: number, d: number, x: number, y: number, z: number, to: T.Object3D) => { if (snowy) box(w, h, d, m.snow, x, y, z, to, h * 0.45); };

  /** A sash window with a stone sill, drawn on the front of a wall. */
  function sash(w: number, h: number, x: number, y: number, to: T.Object3D, lit: T.Material, bars = 1, frame: T.Material = m.white) {
    plane(w, h, lit, x, y, 0.02, to); for (const s of [-1, 1]) { brick(0.08, h, 0.1, frame, x + s * w / 2, y, 0.04, to); brick(w + 0.08, 0.08, 0.1, frame, x, y + s * h / 2, 0.04, to); }
    brick(w, 0.06, 0.09, frame, x, y, 0.04, to); for (let i = 1; i <= bars; i++) brick(0.035, h, 0.06, frame, x - w / 2 + w * i / (bars + 1), y, 0.035, to);
    brick(w + 0.3, 0.12, 0.2, m.sill, x, y - h / 2 - 0.1, 0.08, to); brick(w + 0.36, 0.2, 0.06, m.sill, x, y + h / 2 + 0.14, 0.02, to); cap(w + 0.26, 0.08, 0.18, x, y - h / 2, 0.09, to);
  }
  /** A slate roof whose ridge runs along the street, or towards it. */
  function roof(w: number, d: number, rise: number, y: number, end: T.Material, to: T.Object3D, front = false, over = 0.25) {
    const g = group(0, y, -d / 2, front ? 0 : Math.PI / 2, to), span = front ? w : d, long = front ? d : w, tilt = Math.atan2(rise, span / 2), slope = (span / 2 + over) / Math.cos(tilt);
    for (const s of [-1, 1]) for (const [thick, mat, lift, trim] of [[0.12, m.slate, 0, 0], [0.13, m.snow, 0.1, 0.12]] as const) { if (mat === m.snow && !snowy) continue; const p = new T.Mesh(mat === m.snow ? kitRound(slope - trim, thick, long + (front ? 0.5 : 0.06)) : block(slope, thick, long + (front ? 0.6 : 0)), mat); p.position.set(s * slope / 2 * Math.cos(tilt), rise - slope / 2 * Math.sin(tilt) + 0.04 + lift, 0); p.rotation.z = -s * tilt; p.castShadow = p.receiveShadow = true; g.add(p); }
    const tri = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-span / 2, 0), new T.Vector2(span / 2, 0), new T.Vector2(0, rise)]), { depth: long - 0.02, bevelEnabled: false }).translate(0, 0, -long / 2 + 0.01), end); tri.castShadow = tri.receiveShadow = true; g.add(tri);
    if (!front) { brick(w, 0.14, 0.14, m.iron, 0, y - 0.02, 0.2, to); }
  }
  const kitRound = (w: number, h: number, d: number) => { const o = box(w, h, d, m.snow, 0, 0, 0, root, 0.06); o.removeFromParent(); return o.geometry; };
  function chimney(x: number, y: number, z: number, to: T.Object3D, mat: T.Material, pots = 3) {
    brick(0.5 + pots * 0.24, 1.7, 0.62, mat, x, y, z, to); brick(0.62 + pots * 0.24, 0.14, 0.74, m.sill, x, y + 0.86, z, to); cap(0.6 + pots * 0.24, 0.1, 0.7, x, y + 0.97, z, to);
    for (let i = 0; i < pots; i++) tube(0.1, 0.12, 0.42, m.clay, x + (i - (pots - 1) / 2) * 0.3, y + 1.14, z, to, 10);
  }
  /** A door on a hinge. `turn` is how far it opens, and the sign is the side it opens to. */
  const doors: Record<Stop, { o: T.Object3D; shut: number; turn: number; axis: 'x' | 'y' }[]> = { lodge: [], museum: [], gift: [], decor: [], useful: [], elec: [] };
  function door(id: Stop, w: number, h: number, x: number, y: number, z: number, mat: T.Material, to: T.Object3D, hinge: 1 | -1, turn: number, paned = 0, knob = m.brass) {
    const g = group(x + hinge * w / 2, y, z, 0, to), c = -hinge * w / 2; if (paned) { for (const s of [-1, 1]) box(0.13, h, 0.07, mat, c + s * (w / 2 - 0.065), h / 2, 0, g); box(w - 0.26, h * (1 - paned), 0.07, mat, c, h * (1 - paned) / 2, 0, g); box(w - 0.26, 0.13, 0.07, mat, c, h - 0.065, 0, g); mesh(new T.PlaneGeometry(w - 0.26, h * paned - 0.13), m.glass, c, h * (1 - paned) + (h * paned - 0.13) / 2, 0, g).castShadow = false; }
    else { box(w, h, 0.07, mat, c, h / 2, 0, g); for (const [px, py, ph] of [[-1, 0.28, 0.36], [1, 0.28, 0.36], [-1, 0.72, 0.34], [1, 0.72, 0.34]]) box(w * 0.32, h * ph, 0.03, mat, c + px * w * 0.21, h * py, 0.035, g); }
    mesh(new T.SphereGeometry(0.045, 10, 8), knob, c - hinge * (w / 2 - 0.12), h * 0.47, 0.07, g); doors[id].push({ o: g, shut: 0, turn: hinge * turn, axis: 'y' }); return g;
  }
  /** The plain, lit space behind an open door. */
  function hall(w: number, h: number, d: number, x: number, z: number, to: T.Object3D, mat: T.Material = m.hall) { plane(w, h, mat, x, h / 2, z - d, to); const f = plane(w, d, m.planks, x, 0.16, z - d / 2, to); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; for (const s of [-1, 1]) { const q = plane(d, h, m.oak, x + s * w / 2, h / 2, z - d / 2, to); q.rotation.y = -s * Math.PI / 2; q.receiveShadow = true; } const c = plane(w, d, m.oak, x, h, z - d / 2, to); c.rotation.x = Math.PI / 2; }

  const front = (o: T.Object3D, x: number, y: number, z: number) => { o.updateWorldMatrix(true, false); return o.localToWorld(new T.Vector3(x, y, z)); };

  // ---- ground
  const flat = (w: number, d: number, mat: T.Material, y: number, z: number) => { const g = new T.PlaneGeometry(w, d); if (mat !== m.road) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w, uv.getY(i) * d); } const p = mesh(g, mat, 0, y, z); p.rotation.x = -Math.PI / 2; p.castShadow = false; return p; };
  flat(120, 90, m.land, -0.02, -20); flat(38, 30, m.path, 0.13, 2.4); flat(5.6, 26, m.road, 0.145, 4); for (const s of [-1, 1]) brick(0.16, 0.12, 26, snowy ? m.snow : m.stone, s * 2.85, 0.13, 4, root);
  if (snowy) { const heap: Copy[] = []; for (let i = 0; i < 46; i++) { const s = i % 2 ? 1 : -1, z = 14 - r() * 23; heap.push({ p: [s * (3.05 + r() * 0.25), 0.12, z], s: [0.3 + r() * 0.3, 0.1 + r() * 0.13, 0.5 + r() * 0.6] }); } many(new T.SphereGeometry(1, 10, 7), m.snow, heap); }

  // Behind every door there is only light, in the colour of that place. It grows until it fills the screen, and then it clears inside.
  const beyond = (of: Inner) => { const [mid, edge] = glowFor(of).door, raw = (c: string) => new T.Vector3().fromArray([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255)); return new T.ShaderMaterial({ uniforms: { a: { value: raw(edge) }, b: { value: raw(mid) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;uniform vec3 a,b;void main(){vec2 d=(v-vec2(.5,.45))*vec2(1.5,1.2);gl_FragColor=vec4(mix(a,b,exp(-dot(d,d)*4.)),1.);}' }); };
  // ---- the lodge: an old timber-framed house at the end of the road
  const T0 = 0.62, lodge = group(0, 0.1, -12.4), LW = 6.3;
  mesh(wall(LW, 3, 0.3, [[0, 0, 1.3, 2.25]]), m.render, 0, 0, 0, lodge); brick(LW, 3, 4.6, m.render, 0, 1.5, -3.7, lodge); for (const s of [-1, 1]) { brick(2.4, 3, 1.2, m.render, s * 1.94, 1.5, -0.9, lodge); brick(2.45, 0.55, 0.14, m.stone, s * 1.93, 0.27, 0.05, lodge); } hall(1.4, 2.7, 1.15, 0, -0.1, lodge); plane(1.4, 2.7, beyond('lodge'), 0, 1.35, -1.235, lodge); brick(LW + 0.5, 2.1, 6.2, m.render, 0, 4.05, -2.85, lodge); brick(LW + 0.6, 0.24, 0.24, m.oak, 0, 3.05, 0.27, lodge);
  roof(LW + 0.5, 6.2, 3.3, 5.1, m.render, lodge, true, 0.4); (lodge.children.at(-1) as T.Group).position.z += 0.25;
  const beam = (x1: number, y1: number, x2: number, y2: number, z: number, w = 0.17) => { const l = Math.hypot(x2 - x1, y2 - y1), b = brick(w, l, 0.07, m.oak, (x1 + x2) / 2, (y1 + y2) / 2, z, lodge); b.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; };
  for (const x of [-3.05, -0.78, 0.78, 3.05]) beam(x, x * x > 1 ? 0.5 : 0, x, 3, 0.03); beam(-3.05, 0.6, -0.78, 0.6, 0.03); beam(3.05, 0.6, 0.78, 0.6, 0.03);
  for (const x of [-3.3, -1.95, -0.75, 0.75, 1.95, 3.3]) beam(x, 3.1, x, 5.1, 0.28); beam(-3.4, 5.1, 3.4, 5.1, 0.28, 0.22); for (const s of [-1, 1]) { beam(s * 3.3, 3.15, s * 1.95, 5.05, 0.27, 0.14); beam(s * 1.6, 5.1, s * 1.6, 6.75, 0.28); beam(s * 0.8, 5.1, s * 0.8, 6.4, 0.28); beam(s * 3.45, 5.12, 0, 8.45, 0.3, 0.2); } beam(-1.75, 6.45, 1.75, 6.45, 0.28);
  for (const s of [-1, 1]) { sash(1.25, 1.25, s * 1.92, 1.75, lodge, m.lodge, 3, m.oak); const up = group(0, 0, 0.25, 0, lodge); sash(0.85, 1, s * 1.35, 4.1, up, m.lodge, 2, m.oak); } { const up = group(0, 0, 0.25, 0, lodge); sash(0.9, 0.8, 0, 5.75, up, m.lodge, 2, m.oak); sash(0.95, 1, 0, 4.1, up, m.lodge, 2, m.oak); }
  door('lodge', 1.22, 2.18, 0, 0.04, -0.12, m.oak, lodge, -1, 1.75, 0, m.iron); brick(1.7, 0.14, 0.7, m.stone, 0, 0.05, 0.36, lodge); brick(1.15, 8.6, 1.1, m.stone, 2.5, 4.3, -2.6, lodge); brick(1.35, 0.2, 1.3, m.sill, 2.5, 8.6, -2.6, lodge); cap(1.3, 0.12, 1.25, 2.5, 8.75, -2.6, lodge); tube(0.17, 0.2, 0.5, m.clay, 2.5, 8.95, -2.6, lodge, 12);
  halos(1.4, '#ffb35c', 1.02, 2.35, 0.35, lodge, 0.6); box(0.16, 0.28, 0.16, m.lamp, 1.02, 2.3, 0.2, lodge).castShadow = false; box(0.22, 0.06, 0.22, m.iron, 1.02, 2.47, 0.2, lodge); pool(5, 3.4, 0, 1.9, '#ff9c45', 0.5, lodge);
  await pause();

  // ---- both sides of the street. Each side is one straight terrace, turned towards you.
  const side = (s: 1 | -1) => group(s * 3.6, 0.12, -12.3, -s * T0), L = side(-1), R = side(1), SW = 3.45;
  /** A shop: an ordinary shop with a painted front, a name board, and a flat above it. `f` is the side its door is on. */
  function shop(id: Shop, to: T.Object3D, x: number, f: 1 | -1, plain: string, bricks: T.Material, floors: number) {
    // A room that is open dresses its own front. Until then its shop stays plain.
    const spark = id === 'elec', own = !spark && ROOMS[WHOSE[id]].open ? FRONTS[WHOSE[id]] : null, text = ROOMS[WHOSE[id]].name, paint = own?.paint ?? plain, mat = own ? { red: m.red, buff: m.buff, render: m.render, white: m.white }[own.wall] : bricks;
    const g = group(x, 0, 0, 0, to), front = std({ color: paint, roughness: 0.5 }), W1 = SW - 0.03, dx = f * 1.08, wx = -f * 0.5, up = 3.2 + floors * 2.55;
    mesh(wall(W1, 3.1, 0.25, [[dx, 0, 0.95, 2.2]]), front, 0, 0, 0, g); hall(1, 2.5, 1, dx, -0.15, g); plane(1, 2.5, beyond(WHOSE[id]), dx, 1.25, -1.13, g); brick(W1, 3.1, 4, mat, 0, 1.55, -3.3, g); brick(W1 - 1.18, 3.1, 1.1, mat, -f * 0.59, 1.55, -0.8, g); brick(0.12, 3.1, 1.1, mat, f * (W1 / 2 - 0.06), 1.55, -0.8, g);
    door(id, 0.92, 2.16, dx, 0.02, -0.1, front, g, f, 1.6, 0.55); plane(0.88, 0.34, own ? beyond(WHOSE[id]) : m[id], dx, 2.42, 0.02, g); brick(1.02, 0.07, 0.1, m.white, dx, 2.22, 0.03, g);
    plane(1.95, 1.6, m[id], wx, 1.45, 0.02, g); for (const y of [0.62, 2.28]) brick(2.1, 0.1, 0.16, front, wx, y, 0.06, g); for (const k of [-1, 1]) brick(0.1, 1.7, 0.14, front, wx + k * 1, 1.45, 0.05, g); for (const k of [-0.33, 0.33]) brick(0.045, 1.6, 0.07, front, wx + k, 1.45, 0.04, g); brick(1.95, 0.045, 0.07, front, wx, 1.95, 0.04, g); brick(2.2, 0.12, 0.3, m.sill, wx, 0.52, 0.12, g); cap(2.1, 0.07, 0.24, wx, 0.61, 0.13, g);
    for (const k of [-1, 1]) brick(0.16, 3, 0.12, front, k * (W1 / 2 - 0.09), 1.5, 0.05, g);
    if (own?.board !== false) { const name = mesh(new T.PlaneGeometry(W1 - 0.4, (W1 - 0.4) * 0.16), std(spark ? { color: '#10181e', roughness: 0.5 } : { map: fascia(text, paint), roughness: 0.6 }), 0, 2.86, 0.13, g); name.castShadow = false; } brick(W1 - 0.2, 0.62, 0.12, front, 0, 2.86, 0.06, g); brick(W1 + 0.02, 0.12, 0.3, m.white, 0, 3.22, 0.1, g); cap(W1, 0.09, 0.27, 0, 3.32, 0.11, g);
    brick(W1, up - 3.1, 5.4, mat, 0, 3.1 + (up - 3.1) / 2, -2.75, g); const above = group(0, 0, -0.05, 0, g); if (own?.upstairs !== false) for (let i = 0; i < floors; i++) for (const k of [-1, 1]) sash(0.88, 1.45, k * 0.82, 4.55 + i * 2.5, above, i ? m.homes[(floors + (k > 0 ? 1 : 0)) % 4] : m[id], 1);
    roof(W1, 5.4, 2.1, up, mat, g); chimney(-f * (SW / 2 - 0.1), up + 1.8, -2.7, g, mat, 2 + (floors % 2)); if (green) blooms(g, wx, 0.66, 0.16, 1.9, 16);
    pool(3.4, 2.8, 0, 1.4, '#ffab55', 0.5, g); halos(2.6, '#ffb35c', wx, 1.5, 0.3, g, 0.2); if (spark) electrics(g, wx, up); if (own) dressed.push([id, own.dress({ ...tools, g, w: W1, wx, dx, up, m, front, std, plane, cap, moves: (...o) => { own2.push(...o); }, halo: (size, colour, x, y, z, k) => { halos(size, colour, x, y, z, g, k); }, season, snowy, small })]); return g;
  }
  const dressed: [Shop, Dressed][] = [], own2: T.Object3D[] = [];
  /** What makes The Spark Shop different: a neon sign that flickers slowly, gadgets in the window, and an antenna on the roof. */
  const tubes = new T.MeshBasicMaterial({ map: neon('The Spark Shop'), transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }), display = new T.MeshBasicMaterial({ map: wares(), transparent: true, depthWrite: false }), shimmer: T.SpriteMaterial[] = []; let buzz = 1;
  function electrics(g: T.Group, wx: number, up: number) {
    plane(3.1, 0.605, tubes, 0, 2.855, 0.15, g); plane(1.95, 1.6, display, wx, 1.45, 0.028, g); const s = light(3.4, '#3fb0ff', 0, 2.86, 0.5, g, 0.3); s.scale.y = 1.5; shimmer.push(s.material);
    const top = up + 1.9, z = -2.75; tube(0.022, 0.035, 1.9, m.iron, 0.55, top + 0.7, z, g, 8); for (const [y, w] of [[1.25, 0.95], [1.0, 0.72], [0.75, 0.5]]) { const b = tube(0.013, 0.013, w, m.iron, 0.55, top + y, z, g, 6); b.rotation.z = Math.PI / 2; } mesh(new T.SphereGeometry(0.05, 12, 8), m.lamp, 0.55, top + 1.69, z, g).castShadow = false;
  }
  const petals: Copy[] = [], bloomColours = (season === 'spring' ? ['#f2cf4a', '#f7efdc', '#e88fa0', '#f2cf4a'] : ['#d8453c', '#f4ead7', '#e9a13b', '#c9507a']).map(c => new T.Color(c)), bush: Copy[] = [];
  function blooms(to: T.Object3D, x: number, y: number, z: number, w: number, n: number) { to.updateWorldMatrix(true, false); for (let i = 0; i < n; i++) { const p = to.localToWorld(new T.Vector3(x + (r() - 0.5) * w, y + r() * 0.12, z + (r() - 0.5) * 0.16)), s = 0.05 + r() * 0.04; petals.push({ p: p.toArray(), s: [s, s, s], c: bloomColours[i % 4] }); bush.push({ p: [p.x, p.y - 0.09, p.z], s: [0.1, 0.09, 0.1] }); } }
  const shops: Record<Shop, T.Group> = { gift: shop('gift', L, -SW / 2, 1, '#6e2230', m.red, 1), decor: shop('decor', L, -SW * 1.5, 1, '#27495c', m.buff, 2), useful: shop('useful', R, SW / 2, -1, '#274d40', m.red, 1), elec: shop('elec', R, SW * 1.5, -1, '#26373f', m.buff, 2) };
  await pause();

  // ordinary houses, each with its own front door
  const paint = ['#7d2430', '#2f5a6b', '#3d5a34', '#c79a3c', '#33373d', '#5e3a5c'.replace('5e3a5c', '6b4a2c')].map(c => std({ color: c, roughness: 0.45 })), W2 = 4.4;
  const house = (to: T.Object3D, x: number, i: number, mat: T.Material) => { const g = group(x, 0, 0, 0, to), f = i % 2 ? 1 : -1; brick(W2 - 0.02, 5.7, 5.4, mat, 0, 2.85, -2.7, g); brick(W2 - 0.02, 0.18, 0.08, m.sill, 0, 3.05, 0.02, g);
    sash(1.35, 1.5, f * 0.85, 1.65, g, m.homes[i % 4], 2); for (const s of [-1, 1]) sash(0.95, 1.45, s * 1.05, 4.3, g, m.homes[(i + (s > 0 ? 1 : 2)) % 4], 1);
    brick(1.25, 2.6, 0.12, m.sill, -f * 1.15, 1.3, 0.02, g); box(0.92, 2.05, 0.08, paint[i % paint.length], -f * 1.15, 1.1, 0.09, g); plane(0.8, 0.26, m.homes[(i + 3) % 4], -f * 1.15, 2.32, 0.09, g); for (const [a, b] of [[-1, 0.6], [1, 0.6], [-1, 1.5], [1, 1.5]]) box(0.3, 0.68, 0.03, paint[i % paint.length], -f * 1.15 + a * 0.2, b, 0.14, g); mesh(new T.SphereGeometry(0.04, 8, 6), m.brass, -f * 1.15 + f * 0.36, 1.05, 0.17, g); brick(1.3, 0.15, 0.5, m.stone, -f * 1.15, 0.05, 0.25, g); cap(1.2, 0.05, 0.3, -f * 1.15, 0.14, 0.33, g);
    roof(W2, 5.4, 2.1, 5.7, mat, g); chimney(W2 / 2 * f, 7.5, -2.7, g, mat, 3); tube(0.05, 0.05, 5.5, m.iron, -W2 / 2 + 0.1, 2.75, 0.08, g, 6);
    if (green) { brick(1.4, 0.2, 0.24, m.planks, f * 0.85, 0.72, 0.2, g); blooms(g, f * 0.85, 0.9, 0.22, 1.3, 12); } };
  [0, 1].forEach(i => house(L, -(SW * 2 + 0.05) - W2 * (i + 0.5), i, i % 2 ? m.buff : m.red));
  // On the right, after the shops, there is a small green with a tree.
  const rails = (to: T.Object3D, a: number, b: number, z = -0.15) => { const n = Math.round((b - a) / 0.38); for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; tube(0.018, 0.018, 0.75, m.iron, x, 0.38, z, to, 5); mesh(new T.ConeGeometry(0.035, 0.1, 5), m.iron, x, 0.79, z, to); } for (const y of [0.18, 0.66]) brick(b - a, 0.035, 0.025, m.iron, (a + b) / 2, y, z, to); };
  const PLOT = 6.6, P = SW * 2 + 0.05; house(R, P + PLOT + W2 / 2, 4, m.red);
  { const g = flat(PLOT, 6, m.land, 0, 0); R.add(g); g.position.set(P + PLOT / 2, 0.035, -3.2); rails(R, P + 0.2, P + 2.6); rails(R, P + 4, P + 6.4); }
  // ---- the museum: small and brick like its neighbours, with a grand stone front. It holds the finished projects.
  // It stands on a square to the right of the road, and faces the place where you stand on the street.
  const SIDE = -Math.PI / 2, square = group(16, 0.12, 8.6, SIDE), museum = group(0, 0, 0, 0, square), MW = 6.2, MH = 5; {
    const g = museum, gold = std({ map: carved('MUSEUM'), roughness: 0.7 }), column = (x: number, z: number) => { brick(0.5, 0.16, 0.5, m.pale, x, 0.5, z, g); tube(0.23, 0.23, 0.08, m.pale, x, 0.62, z, g, 22); tube(0.165, 0.2, 2.62, m.pale, x, 1.96, z, g, 22); tube(0.24, 0.17, 0.12, m.pale, x, 3.32, z, g, 22); brick(0.5, 0.1, 0.5, m.pale, x, 3.42, z, g); };
    mesh(wall(MW, MH, 0.25, [[0, 0.4, 1.5, 2.5]]), m.red, 0, 0, 0, g); for (const s of [-1, 1]) brick((MW - 1.7) / 2, MH, 1.2, m.red, s * (MW + 1.7) / 4, MH / 2, -0.8, g); brick(1.7, MH - 2.95, 1.2, m.red, 0, 2.95 + (MH - 2.95) / 2, -0.8, g); brick(MW, MH, 4.4, m.red, 0, MH / 2, -3.6, g);
    for (const s of [-1, 1]) { const q = plane(1.2, 2.6, m.oak, s * 0.8, 1.7, -0.75, g); q.rotation.y = -s * Math.PI / 2; } plane(1.7, 2.65, beyond('museum'), 0, 1.7, -1.3, g); const ceiling = plane(1.7, 1.2, m.oak, 0, 2.93, -0.75, g); ceiling.rotation.x = Math.PI / 2; plane(1.7, 1.2, m.planks, 0, 0.405, -0.75, g).rotation.x = -Math.PI / 2;
    // steps, columns and the triangle above them
    for (const [i, w] of [4.5, 4.2, 3.9].entries()) { brick(w, 0.14, 1.55 - i * 0.26, m.pale, 0, 0.07 + i * 0.14, 0.775 - i * 0.13, g); } for (const x of [-1.66, -1.06, 1.06, 1.66]) column(x, 0.68);
    brick(4.1, 0.46, 1.1, m.pale, 0, 3.7, 0.45, g); brick(4.4, 0.12, 1.3, m.pale, 0, 3.98, 0.5, g); const words = mesh(new T.PlaneGeometry(2.7, 0.36), gold, 0, 3.7, 1.012, g); words.castShadow = false;
    const tri = (w: number, h: number, d: number, mat: T.Material, y: number, z: number) => mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, h)]), { depth: d, bevelEnabled: false }).translate(0, 0, -d), mat, 0, y, z, g); tri(4, 0.92, 1, m.pale, 4.04, 0.92); const slope = Math.atan2(1.06, 2.2); for (const s of [-1, 1]) { const e = brick(2.52, 0.14, 1.34, snowy ? m.snow : m.pale, s * 1.12, 4.6, 0.5, g); e.rotation.z = -s * slope; } mesh(new T.CylinderGeometry(0.24, 0.24, 0.05, 24), m.brass, 0, 4.4, 0.94, g).rotation.x = Math.PI / 2;
    // a tall window on each side, stone corners, and the edge of the roof
    for (const s of [-1, 1]) { plane(0.86, 1.9, m.museum, s * 2.45, 2.05, 0.02, g); const arch = mesh(new T.CircleGeometry(0.43, 20, 0, Math.PI), m.museum, s * 2.45, 3, 0.02, g); arch.castShadow = false; for (const k of [-1, 1]) brick(0.1, 1.92, 0.1, m.white, s * 2.45 + k * 0.43, 2.05, 0.04, g); brick(0.04, 2.3, 0.06, m.white, s * 2.45, 2.25, 0.04, g); for (const y of [1.7, 2.35, 3]) brick(0.86, 0.045, 0.06, m.white, s * 2.45, y, 0.04, g); brick(1.2, 0.13, 0.24, m.pale, s * 2.45, 1.05, 0.08, g); cap(1.1, 0.08, 0.2, s * 2.45, 1.14, 0.1, g); const ring = mesh(new T.TorusGeometry(0.5, 0.07, 6, 18, Math.PI), m.pale, s * 2.45, 3, 0.03, g); ring.scale.z = 0.8; for (let i = 0; i < 9; i++) brick(i % 2 ? 0.34 : 0.24, 0.5, 0.1, m.pale, s * (MW / 2 - (i % 2 ? 0.15 : 0.1)), 0.72 + i * 0.5, 0.03, g); }
    brick(MW + 0.06, 0.45, 0.12, m.pale, 0, 0.22, 0.03, g); brick(MW + 0.3, 0.2, 0.42, m.pale, 0, MH, 0.05, g); brick(MW, 0.62, 0.24, m.red, 0, MH + 0.36, -0.06, g); brick(MW + 0.1, 0.12, 0.34, m.pale, 0, MH + 0.7, -0.06, g); cap(MW + 0.06, 0.1, 0.3, 0, MH + 0.8, -0.06, g); for (const s of [-1, 1]) { brick(0.46, 0.8, 0.46, m.pale, s * (MW / 2 - 0.2), MH + 0.42, -0.1, g); mesh(new T.SphereGeometry(0.2, 18, 12), m.pale, s * (MW / 2 - 0.2), MH + 1.0, -0.1, g); brick(0.2, 0.62, 5, m.red, s * (MW / 2 - 0.1), MH + 0.36, -3, g); }
    brick(MW - 0.3, 0.1, 5.2, snowy ? m.snow : m.slate, 0, MH + 0.12, -3.1, g); // the glass roof that lets the light in
    brick(3, 0.55, 3, m.white, 0, MH + 0.4, -3, g); const top = mesh(new T.ConeGeometry(2.1, 1.15, 4), m.museum, 0, MH + 1.25, -3, g); top.rotation.y = Math.PI / 4; top.castShadow = false; for (let i = 0; i < 4; i++) { const bar = brick(0.07, 2.35, 0.07, m.white, 0, 0, 0, g), a = Math.PI / 4 + i * Math.PI / 2, foot = new T.Vector3(Math.sin(a) * 2.1, MH + 0.68, -3 + Math.cos(a) * 2.1), tip = new T.Vector3(0, MH + 1.84, -3); bar.position.copy(foot).lerp(tip, 0.5); bar.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), tip.clone().sub(foot).normalize()); }
    for (const s of [-1, 1]) { door('museum', 0.73, 2.44, s * 0.375, 0.42, -0.1, m.oak, g, s as 1 | -1, 1.65, 0); box(0.17, 0.32, 0.17, m.lamp, s * 1.36, 2.35, 0.2, g).castShadow = false; box(0.23, 0.06, 0.23, m.iron, s * 1.36, 2.54, 0.2, g); halos(1.3, '#ffb35c', s * 1.36, 2.35, 0.36, g, 0.5); }
    pool(5.6, 3.6, 0, 2.2, '#ff9c45', 0.5, g); if (green) for (const s of [-1, 1]) { tube(0.24, 0.17, 0.4, m.clay, s * 2.6, 0.2, 0.7, g, 16); blooms(g, s * 2.6, 0.5, 0.7, 0.4, 12); }
  }
  await pause();
  // the rest of the square: a way across it, a green on the left, and houses on the right and further back
  { const lane = flat(2.7, 11.4, m.road, 0.15, 0), uv = lane.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.48, uv.getY(i) * 0.44); lane.rotation.z = Math.PI / 2; lane.position.set(8.6, 0.15, 8.6); for (const s of [-1, 1]) brick(11.4, 0.1, 0.12, snowy ? m.snow : m.stone, 8.6, 0.13, 8.6 + s * 1.4, root);
    const lawn = flat(6.4, 5.4, m.land, 0, 0); square.add(lawn); lawn.position.set(-6.7, 0.035, -2.9); rails(square, -9.8, -3.6); house(square, MW / 2 + 1.3 + W2 / 2, 3, m.buff); house(square, MW / 2 + 1.3 + W2 * 1.5, 0, m.red); }
  // roofs and a church further back
  [[27, -1, 6, SIDE, 5.4], [29, 6.5, 5, SIDE, 6.2], [28, 13, 6, SIDE - 0.1, 5.2], [-9.5, -21, 5, 0.3, 5], [9.8, -21, 5, -0.2, 5.4], [-17, -17, 6, 0.6, 5], [17, -17, 6, -0.6, 5], [4.6, -26, 6, 0, 6.4], [-4.8, -27, 5, 0.1, 6]].forEach(([x, z, w, t, h], i) => { const g = group(x, 0, z, t); brick(w, h, 5, i % 2 ? m.red : m.buff, 0, h / 2, -2.5, g); roof(w, 5, 2, h, i % 2 ? m.red : m.buff, g); chimney(w * 0.3, h + 1.8, -2.5, g, m.red); sash(0.8, 1.1, -w * 0.2, h - 1.1, g, m.homes[i % 4]); });
  const church = group(-11.5, 0, -34); brick(4, 13, 4, m.stone, 0, 6.5, 0, church); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mesh(new T.ConeGeometry(0.4, 1.4, 4), m.stone, x * 1.8, 13.6, z * 1.8, church); const spire = mesh(new T.ConeGeometry(2.3, 8, 8), snowy ? m.snow : std({ color: '#56606a', roughness: 0.8 }), 0, 17, 0, church); spire.castShadow = false; for (const s of [-1, 1]) plane(0.7, 1.9, m.dim, s * 0.8, 10.6, 2.03, church); const clock = mesh(new T.CircleGeometry(0.85, 24), m.lamp, 0, 8, 2.05, church); clock.castShadow = false;

  // ---- things on the street
  const lampAt: number[][] = [[-7, -1], [7.4, -0.4], [-3.15, -10.6], [3.15, -10.6], [10.6, 5.6], [10.6, 11.6]];
  for (const [x, z] of lampAt) { const g = group(x, 0.13, z); tube(0.05, 0.09, 3.1, m.iron, 0, 1.55, 0, g, 10); tube(0.15, 0.2, 0.3, m.iron, 0, 0.15, 0, g, 12); brick(0.6, 0.05, 0.05, m.iron, 0, 2.8, 0, g); const gls = tube(0.2, 0.12, 0.42, m.lamp, 0, 3.3, 0, g, 6); gls.castShadow = false; mesh(new T.ConeGeometry(0.28, 0.24, 6), m.iron, 0, 3.62, 0, g); cap(0.34, 0.08, 0.34, 0, 3.72, 0, g); halos(1.8, '#ffbc6b', 0, 3.3, 0, g, 0.6); pool(4, 4, 0, 0, '#ffab55', 0.42, g); if (green) { mesh(new T.SphereGeometry(0.2, 12, 8), m.planks, 0.3, 2.35, 0, g); blooms(g, 0.3, 2.5, 0, 0.34, 9); blooms(g, 0.3, 2.42, 0.1, 0.34, 7); } }
  const pillar = group(-6.5, 0.13, -3.9); tube(0.25, 0.25, 1.3, m.post, 0, 0.7, 0, pillar, 24); tube(0.29, 0.29, 0.08, m.post, 0, 1.38, 0, pillar, 24); mesh(new T.SphereGeometry(0.27, 20, 8, 0, 7, 0, 1.5), m.post, 0, 1.38, 0, pillar).scale.y = 0.35; tube(0.27, 0.27, 0.12, m.coal, 0, 0.07, 0, pillar, 24); brick(0.24, 0.035, 0.03, m.coal, 0.03, 1.16, 0.24, pillar); cap(0.5, 0.1, 0.5, 0, 1.5, 0, pillar);
  const bench = group(4.9, 0.13, -3.4, -0.75); for (let i = 0; i < 3; i++) { brick(1.6, 0.05, 0.12, m.oak, 0, 0.45, -0.15 + i * 0.15, bench); brick(1.6, 0.11, 0.04, m.oak, 0, 0.62 + i * 0.15, -0.26, bench); } for (const s of [-1, 1]) { brick(0.06, 0.9, 0.06, m.iron, s * 0.7, 0.45, -0.24, bench); brick(0.06, 0.45, 0.4, m.iron, s * 0.7, 0.22, -0.02, bench); } cap(1.5, 0.07, 0.4, 0, 0.5, 0, bench);
  // a signpost at the green, which points to the museum
  const sign = group(4.9, 0.13, -1, -0.12); tube(0.045, 0.06, 2.7, m.iron, 0, 1.35, 0, sign, 10); tube(0.12, 0.16, 0.26, m.iron, 0, 0.13, 0, sign, 12); mesh(new T.SphereGeometry(0.075, 14, 10), m.brass, 0, 2.76, 0, sign); { const arm = mesh(new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.25, -0.15), new T.Vector2(1.3, -0.15), new T.Vector2(1.5, 0), new T.Vector2(1.3, 0.15), new T.Vector2(-0.25, 0.15)]), { depth: 0.06, bevelEnabled: false }), m.pale, 0, 2.38, -0.03, sign); arm.castShadow = true; const words = mesh(new T.PlaneGeometry(1.42, 0.189), std({ map: carved('MUSEUM'), roughness: 0.7 }), 0.52, 2.38, 0.034, sign); words.castShadow = false; cap(1.5, 0.05, 0.08, 0.5, 2.56, 0, sign); }
  // the machine that hands out surprise ideas
  const stall = group(2.55, 0.13, -1.5, -0.2); stall.userData.glow = glow; const machine = createMachine(stall, { ...tools, std, m, cap, snowy, small, said, halo: halos }), whole: T.Object3D[] = [stall.children.find(o => o.userData.whole)!]; pool(3, 2.4, 0, 0.5, '#ffb45f', 0.4, stall);
  // The street has three parts: what is on your left, the square with the museum on your right, and the rest. The first two are not drawn while they are out of sight.
  const ZONES = ['left', 'side', 'mid'], zone = (x: number, z: number) => (x > 11 && z > -1 ? 'side' : x < -2 && z < 2 ? 'left' : 'mid');
  // trees
  const twig = (from: T.Vector3, to: T.Vector3, thick: number, mat: T.Material) => { const d = to.clone().sub(from), b = mesh(new T.CylinderGeometry(thick * 0.62, thick, d.length(), 7), mat); b.position.copy(from).addScaledVector(d, 0.5); b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); };
  const puffs: Copy[] = [], leafy = { winter: ['#fff'], spring: ['#f3bccb', '#f8d9e0', '#eaa1b6', '#fbeaee'], summer: ['#4c7a38', '#5f9044', '#3f6a31', '#6d9a4a'], autumn: ['#c9682a', '#d98a2e', '#a8432a', '#dba53a'] }[season].map(c => new T.Color(c));
  const tree = (x: number, z: number, size: number) => { const grow = (p: T.Vector3, d: T.Vector3, len: number, thick: number, n: number) => { const q = p.clone().addScaledVector(d, len); twig(p, q, thick, m.planks); if (snowy && n < 3) puffs.push({ p: [q.x, q.y + thick, q.z], s: [0.1 * size, 0.045 * size, 0.1 * size] }); if (!snowy && n < 2) for (let i = 0; i < (small ? 9 : 16); i++) { const s = (0.15 + r() * 0.17) * size; puffs.push({ p: [q.x + (r() - 0.5) * 1.3 * size, q.y + (r() - 0.35) * 0.9 * size, q.z + (r() - 0.5) * 1.3 * size], s: [s, s * 0.8, s], q: [r() * 6, r() * 6, 0], c: leafy[Math.floor(r() * leafy.length)] }); }
    if (n) for (let i = 0; i < 3; i++) grow(q, d.clone().add(new T.Vector3(Math.cos(i * 2.1 + r() * 2 + n) * 0.75, 0.2 + r() * 0.3, Math.sin(i * 2.1 + r() * 2 + n) * 0.75)).normalize(), len * 0.68, thick * 0.6, n - 1); };
    grow(new T.Vector3(x, 0, z), new T.Vector3(0, 1, 0), 1.75 * size, 0.15 * size, 3); };
  tree(-8.3, -1.6, 1); { const g = front(R, P + 3.4, 0, -3.4); tree(g.x, g.z, 1.1); } { const g = front(square, -6.6, 0, -2.6); tree(g.x, g.z, 1.25); } tree(12.2, 17.2, 1.05); tree(24.5, 3.2, 1.6); tree(6.6, -17.5, 1.5); tree(-6.2, -18, 1.5);
  const tuft = snowy ? m.snow : std({ color: '#fff', roughness: 0.95, flatShading: true }); await pause(); {
    const leaf = snowy ? new T.SphereGeometry(1, 8, 6) : new T.IcosahedronGeometry(1, 1); for (const id of ZONES) { const list = puffs.filter(q => zone(q.p[0], q.p[2]) === id); if (list.length) many(leaf, tuft, list).name = id; } }
  // what each season leaves on the street
  const snowmen: Hopper[] = [], blob = (x: number, z: number, size: number) => { const p = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: glow, color: '#1c2a3e', transparent: true, opacity: 0.5, depthWrite: false })); p.rotation.x = -Math.PI / 2; add(p, x, 0.165, z); };
  if (snowy) for (const [x, z, k, scarf, turn] of [[-2.5, -1.4, 1, m.post, 0.35], [2.7, -8.9, 0.72, m.navy, -0.4]] as const) { const g = group(x, 0.13, z, turn); g.scale.setScalar(k); [[0.42, 0.36], [0.31, 0.92], [0.22, 1.36]].forEach(([s, y]) => mesh(new T.SphereGeometry(s, 24, 18), m.snow, 0, y, 0, g)); const nose = mesh(new T.ConeGeometry(0.04, 0.24, 8), m.carrot, 0, 1.36, 0.3, g); nose.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { mesh(new T.SphereGeometry(0.028, 8, 6), m.coal, s * 0.08, 1.43, 0.195, g); const arm = tube(0.015, 0.024, 0.7, m.oak, s * 0.52, 1.08, 0, g, 6); arm.rotation.z = -s * 1.05; } for (let i = 0; i < 5; i++) mesh(new T.SphereGeometry(0.016, 6, 5), m.coal, (i - 2) * 0.045, 1.28 + Math.abs(i - 2) * 0.014, 0.205, g); for (const y of [0.8, 0.95, 1.08]) mesh(new T.SphereGeometry(0.028, 8, 6), m.coal, 0, y, 0.305 - Math.abs(y - 0.92) * 0.12, g); const s = mesh(new T.TorusGeometry(0.2, 0.055, 8, 24), scarf, 0, 1.19, 0, g); s.rotation.x = Math.PI / 2; box(0.11, 0.36, 0.05, scarf, 0.13, 1, 0.27, g); const neck = add(new T.Group(), 0, 1.53, 0, g), hat = add(new T.Group(), 0, 0, 0, neck); tube(0.27, 0.27, 0.03, m.coal, 0, 0, 0, hat, 24); tube(0.17, 0.18, 0.26, m.coal, 0, 0.14, 0, hat, 24); blob(x + 0.12, z - 0.08, 1.75 * k); snowmen.push({ all: g, hat, y: 0.13, turn }); }
  if (season === 'autumn') { const drop: Copy[] = []; for (let i = 0; i < (small ? 160 : 320); i++) { const s = r() > 0.5 ? 1 : -1, near = r() > 0.35; drop.push({ p: [near ? (s < 0 ? -8 : 11.5) + (r() - 0.5) * 5 : (r() - 0.5) * 16, 0.17 + r() * 0.02, near ? (s < 0 ? -1.6 : -6.5) + (r() - 0.5) * 5 : 6 - r() * 16], s: [0.07 + r() * 0.05, 0.012, 0.05 + r() * 0.03], q: [r() * 0.4, r() * 6, 0], c: leafy[i % 4] }); } many(new T.IcosahedronGeometry(1, 0), tuft, drop);
    for (const [x, z, k] of [[-3.4, -1.2, 1], [-2.95, -0.9, 0.7], [2.6, -8.9, 0.8], [-1.25, -11.9, 0.75], [1.3, -11.8, 0.9]]) { const g = group(x, 0.13, z); g.scale.setScalar(k); for (let i = 0; i < 7; i++) { const b = mesh(new T.SphereGeometry(0.19, 12, 10), m.carrot, Math.cos(i * 0.9) * 0.1, 0.18, Math.sin(i * 0.9) * 0.1, g); b.scale.y = 0.92; } tube(0.025, 0.035, 0.14, m.oak, 0.01, 0.4, 0, g, 6); } }
  if (green) for (const [x, z] of [[-3.4, -1.2], [2.9, -9], [-1.35, -11.7], [1.35, -11.7]]) { const g = group(x, 0.13, z); tube(0.24, 0.17, 0.36, m.clay, 0, 0.18, 0, g, 16); blooms(g, 0, 0.45, 0, 0.4, 12); blooms(g, 0, 0.4, 0.1, 0.4, 8); }
  if (petals.length) { many(new T.IcosahedronGeometry(1, 0), std({ color: '#fff', roughness: 0.8 }), petals); many(new T.IcosahedronGeometry(1, 0), std({ color: '#47703a', roughness: 1 }), bush); }
  // Two wires over the road: bulbs in the darker half of the year, and flags in summer. The front one hangs between two posts, and the back one between brackets on the shop walls.
  const bulbs: number[] = [], wires: T.Vector3[] = [], hang = (a: T.Vector3, b: T.Vector3, sag: number) => (k: number) => { const p = a.clone().lerp(b, k); p.y -= Math.sin(Math.PI * k) * sag; return p; };
  const post = (s: 1 | -1, x = s * 6.8, z = -3.4, turn = 0) => { const g = group(x, 0.13, z, turn); tube(0.045, 0.07, 5.3, m.iron, 0, 2.65, 0, g, 10); tube(0.13, 0.17, 0.34, m.iron, 0, 0.17, 0, g, 12); tube(0.085, 0.085, 0.06, m.iron, 0, 1.1, 0, g, 12); mesh(new T.SphereGeometry(0.085, 14, 10), m.iron, 0, 5.36, 0, g); brick(0.22, 0.04, 0.04, m.iron, -s * 0.13, 5.16, 0, g); cap(0.16, 0.05, 0.16, 0, 5.46, 0, g); return front(g, -s * 0.24, 5.14, 0); };
  const bracket = (g: T.Group) => { brick(0.14, 0.34, 0.04, m.iron, 0, 5.92, -0.02, g); brick(0.045, 0.045, 0.6, m.iron, 0, 6, 0.28, g); const b = brick(0.035, 0.035, 0.5, m.iron, 0, 5.86, 0.2, g); b.rotation.x = -0.62; return front(g, 0, 5.97, 0.56); };
  const lines = [hang(post(-1), post(1), 1), hang(bracket(shops.decor), bracket(shops.elec), 0.6), hang(post(-1, 9.6, 2.9, SIDE), post(1, 9.6, 14.3, SIDE), 0.7)];
  for (const at of lines) for (let i = 0; i < 24; i++) { wires.push(at(i / 24), at((i + 1) / 24)); if (i && season !== 'summer') { const p = at(i / 24); bulbs.push(p.x, p.y - 0.07, p.z); } }
  if (season === 'summer') { const flags = ['#b3261e', '#f1ede4', '#26394f', '#d9a441'].map(c => std({ color: c, side: T.DoubleSide })); for (const at of lines) for (let i = 1; i < 24; i++) { const p = at(i / 24), f = mesh(new T.ShapeGeometry(new T.Shape([new T.Vector2(-0.13, 0), new T.Vector2(0.13, 0), new T.Vector2(0, -0.32)])), flags[i % 4], p.x, p.y, p.z); f.rotation.y = (r() - 0.5) * 0.5; } }
  root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wires), new T.LineBasicMaterial({ color: '#1a1512' })));
  const strings = new T.PointsMaterial({ map: glow, color: '#ffc878', size: 0.42, transparent: true, depthWrite: false, blending: T.AdditiveBlending }); if (bulbs.length) root.add(new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(bulbs, 3)), strings));
  await pause();

  // ---- a cat on the bench, and a robin that hops about
  const cat = group(4.55, 0.62, -3.15, -0.35), fur = std({ color: '#c47a3a', roughness: 1 }), bib = std({ color: '#f1e4d0', roughness: 1 }), tail = new T.Group(); { mesh(new T.SphereGeometry(0.15, 18, 14), fur, 0, 0.14, 0, cat).scale.set(0.95, 1.15, 1.1); mesh(new T.SphereGeometry(0.09, 14, 10), bib, 0, 0.17, 0.1, cat); mesh(new T.SphereGeometry(0.11, 18, 14), fur, 0, 0.37, 0.05, cat).scale.set(1.08, 0.95, 0.95); mesh(new T.SphereGeometry(0.045, 10, 8), bib, 0, 0.34, 0.145, cat); for (const s of [-1, 1]) { mesh(new T.ConeGeometry(0.042, 0.09, 4), fur, s * 0.065, 0.48, 0.04, cat); mesh(new T.SphereGeometry(0.014, 8, 6), m.coal, s * 0.045, 0.39, 0.148, cat); mesh(new T.SphereGeometry(0.035, 8, 6), bib, s * 0.055, 0.02, 0.15, cat); } add(tail, -0.12, 0.05, -0.08, cat); mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [-0.13, 0, 0.05], [-0.19, -0.06, 0.12], [-0.2, -0.16, 0.16]].map(p => new T.Vector3(...p as [number, number, number]))), 12, 0.026, 7), fur, 0, 0, 0, tail); }
  const robin = group(-6.5, 1.66, -3.9, 0.6), breast = std({ color: '#c8502a' }), feather = std({ color: '#6b5642' }); mesh(new T.SphereGeometry(0.075, 14, 10), feather, 0, 0.08, 0, robin).scale.set(0.9, 0.95, 1.15); mesh(new T.SphereGeometry(0.058, 12, 10), breast, 0, 0.09, 0.034, robin); mesh(new T.SphereGeometry(0.05, 12, 10), feather, 0, 0.17, 0.025, robin); const beak = mesh(new T.ConeGeometry(0.011, 0.04, 6), m.coal, 0, 0.17, 0.085, robin); beak.rotation.x = Math.PI / 2; brick(0.05, 0.012, 0.12, feather, 0, 0.08, -0.11, robin);
  const perches = [[-6.5, snowy ? 1.69 : 1.62, -3.9], [5.6, snowy ? 1.02 : 1, -3.75], [-1.9, 0.16, 0.9], [2.9, 0.17, 0.3]].map(p => new T.Vector3(...p as [number, number, number]));

  const fun = antics(scene, root, std, new T.Vector3(-6.5, 1.75, -3.7), cat.position, said); whole.push(fun.plane); const party = balloons(many, std, small);
  // ---- where each building is, for pressing it and for its name
  root.updateMatrixWorld(true);
  const area = (o: T.Object3D, w: number, low: number, high: number) => { const b = new T.Box3(); for (const x of [-w / 2, w / 2]) for (const z of [0.3, -1.4]) b.expandByPoint(front(o, x, low, z)).expandByPoint(front(o, x, high, z)); return b; };
  const near3 = (x: number, y: number, z: number, w: number, h: number) => ({ box: new T.Box3(new T.Vector3(x - w, y, z - w), new T.Vector3(x + w, y + h, z + w)), tag: new T.Vector3(x, y + h + 0.1, z) });
  const parts: Record<string, { box: T.Box3; tag: T.Vector3 }> = {
    lodge: { box: area(lodge, 6, 0, 7.5), tag: front(lodge, 0, 3.1, 0.4) }, museum: { box: area(museum, MW, 0, 6), tag: front(museum, 0, 5.1, 0.6) }, sign: { box: new T.Box3(new T.Vector3(4.5, 0, -1.4), new T.Vector3(6.6, 3.1, -0.5)), tag: front(sign, 0.5, 2.8, 0) }, machine: { ...near3(2.55, 0.1, -1.5, 0.48, 2.2), tag: front(stall, 0, 2.42, 0) }, cat: near3(4.55, 0.5, -3.15, 0.3, 0.7), post: near3(-6.5, 0.1, -3.9, 0.34, 1.6), ...Object.fromEntries(snowmen.map(({ all }, i) => [i ? 'snowboy' : 'snowman', near3(all.position.x, 0.1, all.position.z, 0.5 * all.scale.x, 1.95 * all.scale.x)])),
    ...Object.fromEntries(Object.entries(shops).map(([id, g]) => [id, { box: area(g, SW, 0, 6), tag: front(g, 0, 3.75, 0.5) }])) as Record<Shop, { box: T.Box3; tag: T.Vector3 }>,
  };
  const moving = [...Object.values(doors).flat().map(d => d.o), ...own2, cat, robin, ...machine.moves.filter(o => !whole.includes(o)), ...snowmen.map(s => s.all)], held3 = snowmen.map(s => s.hat.parent!); const charts: Chart[] = [], views = [SPOTS.street.at, SPOTS.street.tallAt!, SPOTS.above.at, SPOTS.door.at, SPOTS.gift.at, SPOTS.decor.at, SPOTS.useful.at, SPOTS.elec.at, SPOTS.side.at, SPOTS.side.tallAt!, SPOTS.museum.at, [0, 1.6, -12.7]].map(p => new T.Vector3(...p as [number, number, number]));
  fuse(root, [...moving, ...whole], (part, place, split) => unwrap(part, place, split, charts, views), zone); moving.forEach(o => fuse(o, o === cat ? [tail] : held3)); fuse(tail); snowmen.forEach(s => fuse(s.hat));
  await pause();

  // ---- sky, chimney smoke, and what falls from the clouds
  const dome = await heavens(scene, small, gl.getPixelRatio());
  const N = small ? 5 : 8, puff = (x: number, y: number, z: number, n: number) => Array.from({ length: n }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#d9d6d2', transparent: true, opacity: 0, depthWrite: false })); s.userData = { k: i / n, x, y, z }; scene.add(s); return s; }), smoke = [...puff(2.5, 9.2, -15, N), ...(small ? [] : puff(...front(shops.decor, -SW / 2 + 0.1, 11.4, -2.7).toArray(), 4))];
  const falls = falling(season, small); scene.add(falls.points); const beside = (o: T.Points | T.LineSegments, deep: number) => { const c = o.clone(); c.position.z += deep; c.frustumCulled = false; scene.add(c); return c; }, falls2 = beside(falls.points, 26); const curtain = clouding(scene, small), rockets = fireworks(scene, glow, small, said), north = snowy ? aurora(scene) : null;
  const drops = small ? 260 : 620, rp = new Float32Array(drops * 6), tip = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const x = (r() - 0.5) * 24, y = r() * 10, z = 9 - r() * 22; rp.set([x, y, z, x, y, z], i * 6); tip[i * 2 + 1] = 1; }
  const rain = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(rp, 3)).setAttribute('tip', new T.BufferAttribute(tip, 1)), new T.ShaderMaterial({ vertexShader: RAIN_V, fragmentShader: RAIN_F, transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, high: { value: 10 }, k: { value: 0 }, n: { value: 1 } } })); rain.frustumCulled = false; scene.add(rain); const rain2 = beside(rain, 22);
  // Puddles only mirror a tiny painted stand-in of the street, which costs almost nothing.
  const water = std({ color: '#3a4148', roughness: 0.04, metalness: 0.55, transparent: true, opacity: 0, depthWrite: false, envMapIntensity: 1.6 }), puddles = new T.Group(); if (!snowy) for (const [x, z, s] of [[-1.3, 1.9, 1], [1.5, 0.6, 0.6], [-1.1, -4.2, 0.9], [-0.6, -8, 0.75], [3.7, -1, 0.5], [-4.4, -3.2, 0.7], [1.7, -6.4, 0.65]]) { const shape = new T.Shape(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * Math.PI * 2, q = s * (0.75 + 0.2 * Math.sin(a * 2 + x) + 0.1 * Math.sin(a * 5 + z)); return new T.Vector2(Math.cos(a) * q * 1.3, Math.sin(a) * q * 0.75); })), p = new T.Mesh(new T.ShapeGeometry(shape), water); p.rotation.x = -Math.PI / 2; p.position.set(x, 0.158, z); puddles.add(p); } scene.add(puddles);

  // ---- lights
  const air = new T.HemisphereLight('#8fa6c4', '#2a221c', 1), sun = new T.DirectionalLight('#fff', 1);
  sun.position.set(-7, 15, 10); sun.target.position.set(0, 0, -6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -20, right: 26, top: 18, bottom: -18, near: 1, far: 60 }); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
  const lamp = (colour: string, k: number, reach: number, o: T.Object3D, x: number, y: number, z: number) => { const l = new T.PointLight(colour, k, reach, 1.7); l.position.copy(front(o, x, y, z)); scene.add(l); return l; };
  const lamps: Record<Stop, T.PointLight> = { lodge: lamp('#ff9d4c', 16, 9, lodge, 0, 2.4, 1.6), museum: lamp('#ff9d4c', 15, 9, museum, 0, 2.6, 2.3), gift: lamp('#ffab5c', 11, 7, shops.gift, 0, 1.9, 1.7), decor: lamp('#ffb468', 11, 7, shops.decor, 0, 1.9, 1.7), useful: lamp('#ffab5c', 11, 7, shops.useful, 0, 1.9, 1.7), elec: lamp('#ffb468', 11, 7, shops.elec, 0, 1.9, 1.7) }, full = Object.fromEntries(Object.entries(lamps).map(([k, l]) => [k, l.intensity])) as Record<Stop, number>;
  const stops: Stop[] = ['lodge', 'museum', 'gift', 'decor', 'useful', 'elec'], near = new T.PointLight('#ffc98a', 14, 11, 1.7); near.position.set(-5.6, 3.4, 0.2); scene.add(near); // the street lamps closest to you
  const lantern = new T.PointLight('#ffb866', 0, 6, 1.5); if (!small) scene.add(lantern); // follows the mouse
  // Nearly everything here stands still, so its light is worked out once. Only what is wet or made of glass still needs live light.
  root.updateMatrixWorld(true);
  const held: Lamp[] = [...stops.map(id => ({ at: lamps[id].position, power: full[id], reach: lamps[id].distance })), { at: near.position, power: 14, reach: 11 }, { at: front(stall, 0, 1.9, 1.1), power: 5, reach: 4.5 }, { at: front(shops.elec, 0, 2.7, 1), power: 4.5, reach: 6, cool: true }], solid: T.Mesh[] = [], loose: T.Mesh[] = [];
  root.traverse(o => { const x = o as T.Mesh, mat = x.material as T.MeshStandardMaterial; if (!x.isMesh || !mat.isMeshStandardMaterial || mat.transparent) return; (x.geometry.attributes.uv1 ? solid : loose).push(x); });
  const kept = await bake(gl, root, solid, charts, sun, held, small ? 1536 : 2048, small ? 24 : 40).catch(() => null), painted = glowing(kept, sun, held);
  if (kept) { const swap = new Map<string, T.Material>(); for (const [list, flat] of [[solid, true], [loose, false]] as const) for (const x of list) { const from = x.material as T.MeshStandardMaterial, key = from.uuid + flat; if (!swap.has(key)) swap.set(key, painted.plain(from, flat, !small, !snowy && (from === m.road || from === m.path))); if (from.flatShading) x.geometry.computeVertexNormals(); x.material = swap.get(key)!; } sun.castShadow = false; }
  scene.add(air, sun, sun.target); scene.fog = new T.Fog('#1b2836', 28, 85); scene.environmentIntensity = 0.35;
  const around = new T.Scene(), wallOf = (c: string, k: number, a: number, b: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(a, b), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); around.add(p); };
  around.add(new T.Mesh(new T.BoxGeometry(24, 16, 24), new T.MeshBasicMaterial({ color: '#6d8296', side: T.BackSide }))); wallOf('#6b4434', 1, 9, 5, -9, 1, -5); wallOf('#6b4434', 1, 9, 5, 9, 1, -5); for (const x of [-8.4, -6.8, 6.8, 8.4]) wallOf('#ffb566', 5, 1.1, 1.4, x, 0.5, -4.6); wallOf('#ffb566', 4, 1.4, 1.6, 0, 1, -10);

  // ---- light, weather and small things that happen
  let night = 1, parting = 0, rising = false, beat = 0, downpour = rainNow() ? 1 : 0, damp = downpour, chance = 70, pointed = '', first = true, dayAir = 0, shake = 0, hop = 6, seat = 0, from = perches[0], fly = 1, homes = [1, 0.12, 1, 0.12], homesTo = [...homes], flip = 5;
  // On the last and the first day of the year there are fireworks by themselves, and they write the new year in the sky.
  const today = new Date(), eve = today.getMonth() === 11 && today.getDate() === 31, newYear = eve || (today.getMonth() === 0 && today.getDate() === 1) || asked === 'newyear', year = String(today.getFullYear() + (today.getMonth() === 11 ? 1 : 0)); let show = 2.5, sign27 = 5, flashed = false; const skyLight = new T.Color(), up = new T.Vector3();
  /** Somewhere in the sky that you can see from where you stand. */
  const above = () => { const side = Math.min(24, 20 * eye.aspect); return up.set((Math.random() - 0.5) * 2 * side, 19 + Math.random() * (eye.aspect < 0.9 ? 16 : 9), -40 - Math.random() * 6); };
  function skies(dt: number, time: number) {
    if (newYear && night > 0.6 && !rising && parting < 0.1) { show -= dt; if (show < 0) { show = 1.6 + Math.random() * 3; rockets.launch(above(), 0); if (Math.random() > 0.6) rockets.launch(above(), 0.35); } sign27 -= dt; if (sign27 < 0) { sign27 = 26 + Math.random() * 14; rockets.write(year, up.set(0, eye.aspect < 0.9 ? 25 : 21.5, eye.aspect < 0.9 ? -60 : -44)); said('year'); } }
    const lit = rockets.step(time, gl.getPixelRatio() * innerHeight / 768); if (lit) { const c = painted.u.skyC.value; c.setRGB(skyLight.r + lit.r * 0.75, skyLight.g + lit.g * 0.75, skyLight.b + lit.b * 0.75); flashed = true; } else if (flashed) { flashed = false; painted.u.skyC.value.copy(skyLight); }
    party.step(time); north?.set(night * 0.85, time);
  }
  const c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, x: string, y: string, k: number) => c.copy(c1.set(x)).lerp(c2.set(y), k), open: Record<Stop, number> = { lodge: 0, museum: 0, gift: 0, decor: 0, useful: 0, elec: 0 }, ids = Object.keys(open) as Stop[];
  wet(downpour > 0);
  const warmth = (mat: T.MeshBasicMaterial, k: number, day = 0.55) => { blend(mat.color, '#8b9aa3', '#ffbf72', Math.max(night * k, k > 1 ? 0.8 : 0) * 1); mat.color.multiplyScalar((day + (1 - day) * night) * (0.24 + 0.86 * k * (0.35 + 0.65 * night)) + (1 - night) * 0.32); };
  function paintAll() {
    const mix = (x: number, y: number) => x + (y - x) * night, gloom = snowy ? 0.45 : damp;
    blend(air.color, snowy ? '#e4edf6' : '#dbe8f2', '#6d86ad', night); blend(air.groundColor, snowy ? '#c9d3dd' : '#8d8272', snowy ? '#46536a' : '#2a2420', night); air.intensity = mix(2 - gloom * 0.25, snowy ? 0.95 : 0.8);
    blend(sun.color, season === 'autumn' ? '#ffdca8' : '#fff1d8', '#a9c1ea', night); sun.intensity = mix(3.4 - gloom * 2.3, 0.9 - gloom * 0.4);
    dome.paint(night, snowy ? 0.2 : damp, snowy);
    blend((scene.fog as T.Fog).color, '#c6d4da', '#1d2b40', night); scene.background = (scene.fog as T.Fog).color;
    m.lamp.color.set('#ffd596').multiplyScalar(mix(0.75, 1.15)); for (const [g, k] of glows) g.opacity = k * mix(0.05, 1); strings.opacity = mix(0.25, 1);
    (rain.material as T.ShaderMaterial).uniforms.n.value = night; m.road.roughness = snowy ? 0.95 : 0.75 - damp * 0.4; m.road.color.setScalar(1 - damp * 0.32); if (!snowy) m.path.color.setScalar(1 - damp * 0.22); water.opacity = damp * 0.78; puddles.visible = damp > 0.02; blend(water.color, '#7c8a94', '#2b333d', night); scene.environmentIntensity = mix(0.55, 0.3); water.envMapIntensity = mix(1.5, 1.2);
    falls.paint(night); curtain.paint(night);
    const lit = painted.u; lit.wet.value = damp; lit.sunC.value.copy(sun.color).multiplyScalar(sun.intensity); skyLight.copy(air.color).multiplyScalar(air.intensity); lit.skyC.value.copy(skyLight); lit.landC.value.copy(air.groundColor).multiplyScalar(air.intensity); lit.airC.value.set('#7f8ea3').multiplyScalar(scene.environmentIntensity);
    glowUp();
  }
  /** Windows, lamps and pools of light. A building that is pointed at gets brighter. */
  function glowUp() {
    const up = (id: Stop) => 1 + open[id] * 0.55, dim = 0.12 + 0.88 * night; for (const id of ids) lamps[id].intensity = full[id] * dim * (1 + open[id] * 0.9); near.intensity = 14 * night; painted.u.lampC.value.set('#ffaa5c').multiplyScalar(dim); const hot = stops.reduce((a, b) => (open[b] > open[a] ? b : a)), p = lamps[hot].position; painted.u.hot.value.set(p.x, p.y, p.z, open[hot] * 0.9);
    for (const [id, d] of dressed) d.paint?.(night, open[id]); m.homes.forEach((x, i) => warmth(x, homes[i])); for (const id of ids) warmth(m[id], up(id)); warmth(m.dim, 0.5); m.hall.color.set('#ffb768').multiplyScalar(0.55 + 0.35 * night); for (const [g, k] of pools) g.opacity = k * dim; hum(buzz);
  }
  /** The neon sign: how bright it is right now, from 0 to 1. */
  function hum(k: number) { buzz = k; const dim = 0.6 + 0.4 * night; tubes.color.setScalar((0.35 + 0.65 * k) * dim); for (const s of shimmer) s.opacity = 0.3 * k * (0.1 + 0.9 * night); display.color.setScalar(0.5 + 0.55 * night + open.elec * 0.25); painted.u.coolC.value.set('#4fb8f5').multiplyScalar(k * (0.05 + 0.95 * night)); }
  const ray = new T.Vector3(), ground = new T.Plane(new T.Vector3(0, 1, 0), -0.6), hit = new T.Vector3(), line = new T.Ray();
  /** Snow, petals, leaves and rain. */
  function move(time: number) {
    const rm = (rain.material as T.ShaderMaterial).uniforms; rm.t.value = time % 1000; rm.k.value = Math.max(0, Math.min(1, downpour ? damp * 1.6 : damp * 3 - 2)); rain.visible = rain2.visible = rm.k.value > 0.01;
    falls.move(time, gl.getPixelRatio());
  }
  const hides = ['left', 'side'].map(id => { const things: T.Object3D[] = [], box = new T.Box3(); root.traverse(o => { if (o.name === id) { things.push(o); box.expandByObject(o); } }); return { things, box: box.expandByScalar(1) }; }), sees = new T.Frustum(), lens = new T.Matrix4();
  function hide() { eye.updateMatrixWorld(); sees.setFromProjectionMatrix(lens.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); for (const { things, box } of hides) { const on = sees.intersectsBox(box); for (const o of things) o.visible = on; } }
  let shaded = 0; const busy = () => ids.some(id => open[id] !== (pointed === id ? 1 : 0));
  function step(dt: number, time: number, n: number) {
    hide(); const still = quiet(); if (n !== night || first) { night = n; first = false; paintAll(); }
    let stir = false;
    for (const id of ids) { const to = pointed === id ? 1 : 0; if (open[id] === to) continue; const v = open[id] + (to - open[id]) * (still ? 1 : 1 - Math.exp(-dt * 4.2)); open[id] = Math.abs(to - v) < 0.004 ? to : v; for (const d of doors[id]) d.o.rotation[d.axis] = d.shut + (d.turn - d.shut) * open[id]; stir = true; }
    if (stir) { glowUp(); if (!small && (time - shaded > 0.12 || time < shaded || !busy())) { shaded = time; world.stale = true; } } // shadows are costly, so a moving door redraws them only a few times a second
    for (const [id, d] of dressed) d.step?.(still ? 0 : dt, time, night, open[id], still);
    if (still) { parting = 0; curtain.set(0, eye); for (const s of smoke) puffAt(s, s.userData.k, 0); (rain.material as T.ShaderMaterial).uniforms.k.value = damp; return; }
    // the weather may change every minute or two
    chance -= dt; if (chance < 0) { chance = 60 + Math.random() * 80; const now = rainNow() ? 1 : 0; if (now !== downpour) { downpour = now; wet(now > 0); } }
    if (damp !== downpour) { damp += Math.sign(downpour - damp) * Math.min(Math.abs(downpour - damp), dt / (downpour ? 7 : 16)); dayAir += dt; if (dayAir > 0.1 || damp === downpour) { dayAir = 0; paintAll(); } }
    move(time); dome.turn(time); const real = Math.min(0.25, Math.max(0, time - beat)); beat = time; parting = rising ? Math.min(1, parting + real / 0.95) : Math.max(0, parting - real / 1.9); curtain.set(parting, eye);
    for (const s of smoke) { s.userData.k = (s.userData.k + dt / 9) % 1; puffAt(s, s.userData.k, time); }
    // the sign breathes slowly, and every few seconds it dips for a moment
    { const dip = Math.sin(time * 0.37) * Math.sin(time * 0.91 + 1) > 0.72 ? 0.22 * (0.5 + 0.5 * Math.sin(time * 9)) : 0; hum(0.93 + 0.07 * Math.sin(time * 1.1) - dip); }
    // someone turns a light on or off
    flip -= dt; if (flip < 0) { flip = 5 + Math.random() * 9; const i = Math.floor(Math.random() * 4); homesTo[i] = homesTo[i] > 0.5 ? 0.12 : 1; } homes.forEach((v, i) => { if (Math.abs(v - homesTo[i]) > 0.01) { homes[i] = v + (homesTo[i] - v) * Math.min(1, dt * 5); stir = true; } }); if (stir) glowUp();
    skies(dt, time); fun.step(dt, time); machine.step(dt, time, eye, pointed === 'machine'); const joy = fun.joy();
    tail.rotation.y = Math.sin(time * (1.3 + joy * 0.02)) * (0.22 + joy * 0.3); cat.scale.y = 1 + Math.sin(time * 1.9) * 0.012 + joy * (0.1 + Math.sin(time * 22) * 0.008); cat.scale.x = 1 + joy * 0.05; shake = pointed === 'elec' ? Math.min(1, shake + dt * 3) : Math.max(0, shake - dt * 3); cat.rotation.y = -0.35 + shake * 0.9 + Math.sin(time * 0.23) * 0.12;
    // the robin sits for a while, then flies somewhere else
    hop -= dt; if (hop < 0) { hop = 7 + Math.random() * 9; from = perches[seat]; seat = (seat + 1 + Math.floor(Math.random() * (perches.length - 1))) % perches.length; fly = 0; } const to = perches[seat]; if (fly < 1) { fly = Math.min(1, fly + dt / 1.5); const e = fly * fly * (3 - 2 * fly); robin.position.lerpVectors(from, to, e); robin.position.y += Math.sin(Math.PI * e) * 1.3; robin.rotation.y = Math.atan2(to.x - from.x, to.z - from.z); robin.rotation.z = Math.sin(time * 34) * 0.35; } else { robin.rotation.z = 0; robin.rotation.x = Math.max(0, Math.sin(time * 5)) * (Math.sin(time * 0.7) > 0.4 ? 0.45 : 0); if (hop > 1 && fly === 1 && Math.abs(Math.sin(time * 0.31)) < 0.006) robin.rotation.y += 0.7; }
    if (!small) { lantern.intensity += ((mouse.on ? 7 * night : 0) - lantern.intensity) * Math.min(1, dt * 5); if (mouse.on && night > 0) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); line.set(eye.position, ray); const g = line.intersectPlane(ground, hit), far = g ? Math.min(9, Math.max(3, g.distanceTo(eye.position) - 1)) : 9; lantern.position.copy(eye.position).addScaledVector(ray, far); } const p = lantern.position; painted.u.hand.value.set(p.x, p.y, p.z, lantern.intensity); }
  }
  function puffAt(s: T.Sprite, k: number, time: number) { const { x, y, z } = s.userData as { x: number; y: number; z: number }; s.position.set(x + k * k * 2.2 + Math.sin(time * 0.5 + z + k * 4) * 0.14 * k, y + k * 3.4, z); s.scale.setScalar(0.5 + k * 2.1); s.material.opacity = (0.34 - night * 0.14) * Math.sin(Math.PI * Math.min(1, k * 1.1 + 0.05)); }

  let shutting = 0;
  const world: World<StreetSpot> = {
    scene, spots: SPOTS, side: 'side', far: 95, around, parts, stale: true, step, busy, rests: () => true, plain: !!kept, live: { parts: [falls.points, falls2, rain, rain2], move, at: () => true },
    light(n) { if (n !== night || first) { night = n; first = false; paintAll(); } return 1.02 + n * 0.12; },
    look(id) { clearTimeout(shutting); pointed = id; },
    act(what, data) {
      const still = quiet(); if (what === 'machine') { machine.pull(data as () => void, still); return true; } if (still) return false;
      if (what === 'cat') fun.cuddle(); else if (what === 'post') fun.post(); else if (what === 'snowman' || what === 'snowboy') { const who = snowmen[what === 'snowman' ? 0 : 1]; if (!who) return false; fun.hop(who); }
      else if (what === 'cheer') { if (night > 0.5) for (let i = 0; i < 6; i++) rockets.launch(above().clone(), i * 0.55 + Math.random() * 0.2); else for (const x of [-9, 0, 9]) party.launch(up.set(x, 8, -15), beat, 5); said('cheer'); }
      else if (what === 'sky') { const { x, y } = data as { x: number; y: number }; ray.set(x, y, 0.5).unproject(eye).sub(eye.position).normalize(); if (ray.y < 0.03) return false; if (night > 0.5) { up.copy(eye.position).addScaledVector(ray, 48); up.y = Math.max(11, up.y); rockets.launch(up, 0, true); } else { up.copy(eye.position).addScaledVector(ray, 27); up.y = Math.max(8, up.y); party.launch(up, beat, 4); said('balloon'); } }
      else return false; return true;
    },
    // From the sky you come down through the clouds. From a building you come out of its door, which closes behind you.
    gates: { lodge: { at: [0, 1.6, -13.635], turn: 0, w: 1.4 }, museum: { at: front(museum, 0, 1.75, -1.3).toArray(), turn: SIDE, w: 1.7, side: true }, ...Object.fromEntries((Object.keys(WHOSE) as Shop[]).map(id => { const s = id === 'elec' || id === 'useful' ? -1 : 1; return [WHOSE[id], { at: front(shops[id], s * 1.08, 1.3, -1.13).toArray(), turn: s * T0, w: 1 }]; })) as unknown as Record<RoomId, Gate> },
    hidden: () => parting > 0.4 && !rising,
    way: other => (other === 'sky' ? 'above' : 'door'),
    arrive(from) { clearTimeout(shutting); rising = false; parting = from === 'sky' ? 0.92 : 0; const id = from && from !== 'sky' && from !== 'street' ? DOORS[from] : ''; if (id && !pointed && !quiet()) { pointed = id; open[id] = 0.999; shutting = window.setTimeout(() => { if (pointed === id) pointed = ''; }, 1500); } },
    leave(to) { clearTimeout(shutting); if (to !== 'sky' && to !== 'street') pointed = DOORS[to]; rising = to === 'sky'; },
  };
  return world;
}
