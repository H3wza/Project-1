// The Workshop: a carpenter's room for useful things. A big oak bench stands under the window, with the birdhouse that people build bit by bit.
// By day the sun falls in through the window, and at night two lamps hang over the bench. Sizes are in metres.
import * as T from 'three';
import { season } from '../lib/season';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Spot, World } from './engine';
import { fuse, kit, std, type Copy } from './kit';
import type { RoomApi, RoomSpot, Tell } from './room';
import { dice, halo, pause, wood } from './textures';
import { birdhouse } from './wood/birdhouse';
import { dog } from './wood/dog';
import { limewash, plan, rooftops } from './wood/paint';

const W = 4.2, BACK = -3.4, FRONT = 4.8, H = 3.3, BENCH = { x: 0.95, z: -2.84, top: 0.92, w: 3.2, d: 0.88 }, WIN = { x: 1.45, y: 1.95, w: 1.56, h: 1.3 };
const SPOTS: Record<RoomSpot | 'door', Spot> = {
  door: { at: [0.5, 1.6, FRONT - 0.3], to: [BENCH.x, 1.3, BACK], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.42] },
  start: { at: [0.5, 1.72, 1.75], tallAt: [0.7, 1.78, 2.2], to: [BENCH.x, 1.2, BACK], fov: 41, wide: [0.73, 0.5], tall: [0.5, 0.17] },
  ideas: { at: [-0.7, 1.75, 1.3], to: [-W, 1.5, -1.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.36] },
  plan: { at: [0.7, 1.8, 1.5], to: [W, 1.45, -1.1], fov: 40, wide: [0.5, 0.45], tall: [0.5, 0.4] },
};

/** The things in here that can be pressed. What can be heard is in src/rooms/wood.ts. */
export type WorkshopThing = 'saw' | 'drawer' | 'hammer' | 'dog' | 'house';

const SHAFT_V = 'attribute float far;varying float f;varying vec2 v;void main(){f=far;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SHAFT_F = 'varying float f;varying vec2 v;uniform float k;uniform vec3 c;void main(){float edge=smoothstep(0.,.32,v.x)*smoothstep(1.,.68,v.x);float bars=.72+.28*smoothstep(.0,.05,abs(fract(v.x*3.+.5)-.5));gl_FragColor=vec4(c,k*edge*bars*pow(1.-f,1.4)*smoothstep(.12,.5,f));}';
const VIEW_F = 'varying vec2 v;uniform sampler2D a,b;uniform float n,k;void main(){gl_FragColor=vec4(mix(texture2D(a,v).rgb,texture2D(b,v).rgb,n)*k,1.);\n#include <colorspace_fragment>\n}';
const held = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), soft = (k: number) => { const x = held(k, 0, 1); return x * x * (3 - 2 * x); };

export async function createWorkshop({ gl, small, quiet, mouse, eye }: Env, wake: () => void, tell: Tell, seen: (parts: number) => void): Promise<World<RoomSpot> & { room: RoomApi }> {
  await pause();
  const root = new T.Group(), scene = new T.Scene(), glow = halo(), r = dice(77), { add, mesh, box, tube, light, many } = kit(root, glow); scene.add(root);
  const boards = wood(33, '#a78560', '#614630', 6, 1, 1); await pause();
  const oakW = wood(9, '#bd8c55', '#7d5230', 1, 1, 1); await pause();
  const paleW = wood(47, '#dcbf92', '#a98454', 1, 1, 1), darkW = wood(58, '#74503a', '#3a2417', 1, 1, 1); await pause();
  const bricks = limewash(); await pause();
  const lit = (c: string) => new T.MeshBasicMaterial({ color: c });
  const m = {
    floor: std({ map: boards.map }), oak: std({ map: oakW.map }), pale: std({ map: paleW.map }), dark: std({ map: darkW.map }), brick: std({ map: bricks }), ceil: std({ color: '#e4d9c4' }),
    coal: std({ color: '#565b61' }), night: std({ color: '#363a3f' }), brass: std({ color: '#c99a4b' }), steel: std({ color: '#b9bec1' }), cream: std({ color: '#efe5d2' }), rust: std({ color: '#955239' }), sand: std({ color: '#dcb980' }), paper: std({ map: plan() }), glass: lit('#ffe2b0'), bulbs: [0, 1].map(() => lit('#ffd596')),
  };
  await pause();
  /** A board with the grain along its length. `axis` is the way it points. 'x' lies flat, and 'up' points the same way but stands on its edge. */
  const board = (long: number, wide: number, thick: number, mat: T.Material, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' | 'up' = 'x', to: T.Object3D = root, round = 0.008) => {
    const b = box(wide, long, thick, mat, x, y, z, to, round), uv = b.geometry.attributes.uv, u0 = r(), v0 = r(), ku = held(wide / 0.42, 0.16, 3), kv = long / 1.25; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * ku, v0 + uv.getY(i) * kv);
    if (axis === 'x') b.rotation.set(Math.PI / 2, 0, Math.PI / 2); if (axis === 'up') b.rotation.z = Math.PI / 2; if (axis === 'z') b.rotation.x = Math.PI / 2; return b;
  };
  const wide = (w: number, d: number, mat: T.Material, x: number, y: number, z: number, down = false) => { const p = mesh(new T.PlaneGeometry(w, d), mat, x, y, z), uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / 1.15, uv.getY(i) * d / 2.4); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; return p; };

  // ---- the room: white painted brick above, charcoal boards below, oak beams, and a plank floor
  const mid = (BACK + FRONT) / 2, deep = FRONT - BACK; wide(W * 2 + 1, deep + 1, m.floor, 0, 0, mid); wide(W * 2 + 1, deep + 1, m.ceil, 0, H, mid, true);
  for (const z of [-2.5, -0.5, 1.5, 3.5]) board(W * 2, 0.2, 0.2, m.dark, 0, H - 0.1, z);
  const LOW = 0.98, side = (w: number, x: number, z: number, turn: number, hole = false) => {
    const g = add(new T.Group(), x, 0, z); g.rotation.y = turn; const s = new T.Shape([new T.Vector2(-w / 2, LOW), new T.Vector2(w / 2, LOW), new T.Vector2(w / 2, H), new T.Vector2(-w / 2, H)]);
    if (hole) { const a = WIN.x - WIN.w / 2, b = WIN.x + WIN.w / 2, c = WIN.y - WIN.h / 2, d = WIN.y + WIN.h / 2; s.holes.push(new T.Path([new T.Vector2(a, c), new T.Vector2(a, d), new T.Vector2(b, d), new T.Vector2(b, c)])); }
    mesh(new T.ShapeGeometry(s), m.brick, 0, 0, 0, g); box(w, LOW, 0.05, m.coal, 0, LOW / 2, 0, g, 0.004); board(w, 0.075, 0.07, m.oak, 0, LOW + 0.012, 0.035, 'x', g); box(w, 0.13, 0.075, m.night, 0, 0.065, 0.02, g); board(w, 0.13, 0.1, m.dark, 0, H - 0.07, 0.03, 'up', g);
    const n = Math.round(w / 0.27), k = w / n; for (let i = 1; i < n; i++) mesh(new T.BoxGeometry(0.012, LOW - 0.17, 0.006), m.night, -w / 2 + k * i, LOW / 2 + 0.06, 0.026, g).castShadow = false; return g;
  };
  side(W * 2 + 1, 0, BACK, 0, true); const left = side(deep + 0.6, -W, mid, Math.PI / 2), right = side(deep + 0.6, W, mid, -Math.PI / 2), door = side(W * 2, 0, FRONT, Math.PI); board(2.3, 1.1, 0.08, m.oak, -0.5, 1.15, 0.05, 'y', door);
  for (const s of [-1, 1]) for (const z of [BACK + 0.09, FRONT - 0.09]) board(H, 0.22, 0.22, m.dark, s * (W - 0.09), H / 2, z, 'y'); // timber posts in the corners
  await pause();
  // ---- the window, with a deep oak sill
  { const g = add(new T.Group(), WIN.x, WIN.y, BACK), { w, h } = WIN; for (const s of [-1, 1]) { box(0.03, h, 0.32, m.cream, s * (w / 2 + 0.012), 0, -0.15, g, 0.004); box(w + 0.05, 0.03, 0.32, m.cream, 0, s * (h / 2 + 0.012), -0.15, g, 0.004); box(0.07, h + 0.13, 0.05, m.coal, s * (w / 2 + 0.03), 0, 0.012, g); } box(w + 0.13, 0.075, 0.05, m.coal, 0, h / 2 + 0.035, 0.012, g);
    for (const s of [-1, 1]) { box(0.05, h, 0.045, m.coal, s * (w / 2 - 0.025), 0, -0.2, g); box(w, 0.05, 0.045, m.coal, 0, s * (h / 2 - 0.025), -0.2, g); box(0.032, h, 0.035, m.coal, s * w / 6, 0, -0.2, g); } box(w, 0.032, 0.035, m.coal, 0, 0.12, -0.2, g); board(w + 0.24, 0.42, 0.045, m.oak, 0, -h / 2 - 0.012, -0.02, 'x', g); }
  const sky = new T.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: VIEW_F, uniforms: { a: { value: rooftops(false, season) }, b: { value: rooftops(true, season) }, n: { value: 1 }, k: { value: 1 } } }); await pause();
  add(new T.Mesh(new T.PlaneGeometry(4.6, 3.68), sky), WIN.x + 0.3, WIN.y + 0.12, BACK - 2.4, scene);

  // ---- the bench: a thick oak top on square legs, a vice, a shelf below, and a chest of drawers
  const bench = add(new T.Group(), BENCH.x, 0, BENCH.z), bw = BENCH.w, bd = BENCH.d; for (const z of [-0.295, 0, 0.295]) board(bw, bd / 3 - 0.004, 0.085, m.oak, 0, BENCH.top - 0.0425, z, 'x', bench, 0.01); board(bw - 0.16, 0.13, 0.05, m.oak, 0, BENCH.top - 0.15, bd / 2 - 0.07, 'up', bench); board(bw - 0.16, 0.13, 0.05, m.oak, 0, BENCH.top - 0.15, -bd / 2 + 0.07, 'up', bench);
  for (const x of [-bw / 2 + 0.13, bw / 2 - 0.13]) for (const z of [-bd / 2 + 0.11, bd / 2 - 0.11]) { board(0.84, 0.115, 0.115, m.oak, x, 0.42, z, 'y', bench, 0.012); box(0.121, 0.05, 0.121, m.night, x, 0.026, z, bench, 0.006); } for (const z of [-0.2, 0.03, 0.26]) board(bw - 0.3, 0.215, 0.035, m.dark, 0, 0.215, z, 'x', bench);
  { const g = add(new T.Group(), -1.32, BENCH.top - 0.16, bd / 2, bench); board(0.36, 0.24, 0.055, m.pale, 0, 0, 0.13, 'up', g, 0.012); for (const x of [-0.12, 0.12]) { const q = tube(0.012, 0.012, 0.13, m.steel, x, -0.05, 0.065, g, 10); q.rotation.x = Math.PI / 2; } const s = tube(0.02, 0.02, 0.24, m.brass, 0, -0.05, 0.12, g, 14); s.rotation.x = Math.PI / 2; mesh(new T.SphereGeometry(0.03, 16, 12), m.brass, 0, -0.05, 0.245, g); const bar = tube(0.008, 0.008, 0.24, m.steel, 0, -0.05, 0.245, g, 8); bar.rotation.z = 0.5; for (const e of [-1, 1]) mesh(new T.SphereGeometry(0.014, 10, 8), m.steel, -Math.sin(0.5) * 0.12 * e, -0.05 + Math.cos(0.5) * 0.12 * e, 0.245, g); }
  const CHEST = { x: 1.0, w: 0.66, h: 0.56 }, chest = add(new T.Group(), CHEST.x, 0.235, 0.05, bench); { const { w, h } = CHEST, d = 0.7; for (const s of [-1, 1]) board(h, d, 0.022, m.oak, s * (w / 2 - 0.011), h / 2, 0, 'y', chest).rotation.y = Math.PI / 2; board(w, d, 0.022, m.oak, 0, 0.011, 0, 'x', chest); board(w, d, 0.022, m.oak, 0, h - 0.011, 0, 'x', chest); box(w - 0.04, h - 0.04, 0.02, m.night, 0, h / 2, -d / 2 + 0.02, chest); for (const y of [0.19, 0.37]) box(w - 0.04, 0.012, d - 0.03, m.night, 0, y, 0, chest, 0.002);
    for (const y of [0.105, 0.28]) { board(w - 0.05, 0.158, 0.024, m.pale, 0, y, d / 2 - 0.012, 'up', chest); box(0.17, 0.02, 0.024, m.brass, 0, y + 0.012, d / 2 + 0.012, chest, 0.008); } }
  // under the bench: a carpenter's box with a round handle, and a stack of short boards
  { const g = add(new T.Group(), -0.82, 0.235, 0.06, bench); g.rotation.y = 0.12; board(0.56, 0.17, 0.018, m.oak, 0, 0.09, 0.115, 'up', g); board(0.56, 0.17, 0.018, m.oak, 0, 0.09, -0.115, 'up', g); for (const s of [-1, 1]) { const e = mesh(new T.ExtrudeGeometry(new T.Shape([[-0.125, 0], [0.125, 0], [0.125, 0.17], [0.035, 0.33], [-0.035, 0.33], [-0.125, 0.17]].map(p => new T.Vector2(...p as [number, number]))), { depth: 0.018, bevelEnabled: false }), m.oak, s * 0.285 - 0.009, 0, 0, g); e.rotation.y = Math.PI / 2; } const rod = tube(0.014, 0.014, 0.56, m.pale, 0, 0.285, 0, g, 12); rod.rotation.z = Math.PI / 2; for (const [x, c, h] of [[-0.18, m.rust, 0.27], [-0.08, m.coal, 0.24], [0.1, m.brass, 0.25], [0.19, m.pale, 0.28]] as const) { const q = tube(0.013, 0.013, h, c, x, h / 2 + 0.02, 0.05, g, 10); q.rotation.z = x * 0.7; } }
  { const g = add(new T.Group(), 0.04, 0.235, 0.02, bench); for (const [y, l, c, o] of [[0.03, 0.66, m.pale, 0], [0.084, 0.6, m.oak, 0.02], [0.138, 0.64, m.pale, -0.02], [0.192, 0.46, m.dark, 0.05]] as const) board(l, 0.3, 0.05, c, o, y, 0, 'x', g); }
  await pause();
  // ---- the tool wall: a charcoal board with an oak edge, and every tool in its place
  const steelS = add(new T.Group(), 0, 0, 0, scene), polish = new T.MeshStandardMaterial({ color: '#c9ced1', roughness: 0.34, metalness: 0.6, emissive: '#8c7a60', emissiveIntensity: 0, side: T.DoubleSide }), gold = new T.MeshStandardMaterial({ color: '#d2a04c', roughness: 0.3, metalness: 1, side: T.DoubleSide });
  const sawBlade = (long: number, high: number, tip: number) => { const s = new T.Shape(), n = Math.round(long / 0.02); s.moveTo(0, high); s.lineTo(long, tip); s.lineTo(long, 0); for (let i = 0; i < n; i++) { s.lineTo(long - (i + 0.5) * long / n, i % 2 ? 0 : 0.009); s.lineTo(long - (i + 1) * long / n, 0); } return new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }).translate(0, 0, -0.002); };
  const sawGrip = () => { const s = new T.Shape(); s.moveTo(0.03, 0.005); s.bezierCurveTo(0.02, -0.02, -0.05, -0.035, -0.09, -0.02); s.bezierCurveTo(-0.115, -0.005, -0.1, 0.03, -0.105, 0.06); s.bezierCurveTo(-0.11, 0.1, -0.13, 0.13, -0.1, 0.145); s.bezierCurveTo(-0.06, 0.15, 0, 0.14, 0.03, 0.115); s.closePath(); s.holes.push(new T.Path().absellipse(-0.045, 0.062, 0.023, 0.04, 0, Math.PI * 2, true, 0.12)); return new T.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.009); };
  { const g = add(new T.Group(), -0.26, 1.94, BACK + 0.035), w = 1.62, h = 1.24; box(w, h, 0.03, m.coal, 0, 0, 0, g, 0.004); for (const s of [-1, 1]) { board(h + 0.1, 0.05, 0.05, m.oak, s * (w / 2 + 0.02), 0, 0.006, 'y', g); board(w + 0.09, 0.05, 0.05, m.oak, 0, s * (h / 2 + 0.02), 0.006, 'x', g); }
    const peg = (x: number, y: number) => { const p = tube(0.008, 0.008, 0.05, m.brass, x, y, 0.03, g, 10); p.rotation.x = Math.PI / 2; };
    const S = add(new T.Group(), g.position.x, g.position.y, g.position.z, steelS); // the blades, which mirror the room
    // a long saw across the top
    { const a = add(new T.Group(), -0.3, 0.39, 0.045, g), b = add(new T.Group(), -0.3, 0.39, 0.045, S); mesh(sawGrip(), m.oak, 0, 0, 0, a); mesh(sawBlade(0.72, 0.125, 0.06), polish, 0.02, 0, 0, b); a.rotation.z = b.rotation.z = -0.05; peg(-0.345, 0.47); }
    // a row of chisels in an oak rack, from wide to narrow
    { board(0.74, 0.05, 0.075, m.oak, -0.3, 0.12, 0.05, 'x', g); [0.05, 0.038, 0.028, 0.02, 0.013].forEach((k, i) => { const x = -0.58 + i * 0.14; tube(0.021, 0.017, 0.11, i % 2 ? m.pale : m.oak, x, 0.195, 0.055, g, 14); tube(0.0175, 0.0145, 0.018, m.brass, x, 0.136, 0.055, g, 14); box(k, 0.2 - i * 0.012, 0.007, polish, x, 0.0 + i * 0.006, 0.055, S, 0.002); }); }
    // a wooden mallet, a try square and a brass-ended level
    { const q = add(new T.Group(), 0.36, 0.05, 0.055, g); board(0.36, 0.032, 0.026, m.pale, 0, -0.05, 0, 'y', q); board(0.21, 0.12, 0.09, m.oak, 0, 0.15, 0.01, 'up', q, 0.016); peg(0.29, 0.13); peg(0.43, 0.13); }
    { const q = add(new T.Group(), 0.62, 0.08, 0.05, g), p = add(new T.Group(), 0.62, 0.08, 0.05, S); board(0.17, 0.045, 0.024, m.dark, 0, 0.12, 0, 'up', q); box(0.036, 0.31, 0.005, polish, -0.06, -0.05, 0, p, 0.001); for (const x of [-0.06, 0.0]) tube(0.007, 0.007, 0.028, m.brass, x, 0.12, 0, q, 8).rotation.x = Math.PI / 2; }
    { const q = add(new T.Group(), 0.08, -0.5, 0.05, g); board(1.0, 0.075, 0.03, m.oak, 0, 0, 0, 'up', q); for (const s of [-1, 1]) box(0.035, 0.079, 0.034, m.brass, s * 0.49, 0, 0, q, 0.003); const v = tube(0.012, 0.012, 0.09, m.glass, 0, 0.01, 0.014, q, 12); v.rotation.z = Math.PI / 2; box(0.12, 0.034, 0.006, m.brass, 0, 0.01, 0.0135, q, 0.002); peg(-0.3, -0.45); peg(0.45, -0.45); }
    // a coil of string
    { for (let i = 0; i < 3; i++) { const c = mesh(new T.TorusGeometry(0.075 + i * 0.008, 0.011, 8, 28), m.sand, -0.6, -0.33 - i * 0.004, 0.035 + i * 0.012, g); c.scale.y = 1.2; } peg(-0.6, -0.26); }
    // two wooden planes on a little shelf
    { board(0.62, 0.13, 0.026, m.oak, 0.02, -0.33, 0.08, 'x', g); for (const [x, k] of [[-0.12, 1], [0.2, 0.72]] as const) { const q = add(new T.Group(), x, -0.317, 0.085, g), p = add(new T.Group(), x, -0.317, 0.085, S); q.scale.setScalar(k); p.scale.setScalar(k); board(0.27, 0.062, 0.062, k === 1 ? m.pale : m.dark, 0, 0.031, 0, 'x', q, 0.008); const iron = box(0.045, 0.13, 0.006, polish, 0.012, 0.09, 0, p, 0.001); iron.rotation.y = Math.PI / 2; iron.rotation.order = 'ZYX'; iron.rotation.z = 0.62; mesh(new T.SphereGeometry(0.021, 14, 10), m.dark, -0.1, 0.083, 0, q); const h = box(0.03, 0.08, 0.024, m.dark, 0.088, 0.095, 0, q, 0.01); h.rotation.z = -0.25; } }
  }
  await pause();
  // ---- long planks leaning in the corner, right of the window
  { [[2.5, 2.2, 0.2, m.pale, 0], [2.73, 1.9, 0.17, m.oak, 0.03], [2.97, 2.45, 0.23, m.dark, 0], [3.2, 1.86, 0.18, m.pale, 0.02], [3.45, 2.28, 0.2, m.oak, 0]].forEach(([x, l, w, c, z], i) => { const a = 0.15 + (i % 2) * 0.03, p = board(l as number, w as number, 0.032, c as T.Material, x as number, Math.cos(a) * (l as number) / 2, BACK + 0.08 + Math.sin(a) * (l as number) / 2 + (z as number), 'y'); p.rotation.x = -a; p.rotation.z = [0.02, -0.03, 0.015, 0.04, -0.02][i]; }); }
  // ---- the side walls, which are behind the pages: a rack of timber on the left, and the drawing of the birdhouse on the right
  { const g = add(new T.Group(), 2.35, 0, 0, left); for (const x of [-1.35, 0, 1.35]) { board(2.35, 0.09, 0.09, m.coal, x, 1.2, 0.08, 'y', g); for (const y of [0.42, 1.02, 1.62, 2.18]) box(0.05, 0.05, 0.46, m.coal, x, y, 0.3, g); }
    const mats = [m.pale, m.oak, m.dark, m.pale, m.oak]; for (const [j, y] of [0.445, 1.045, 1.645, 2.205].entries()) for (let i = 0; i < (j === 3 ? 3 : 5); i++) { const l = 2.5 + r() * 0.75; board(l, 0.17 + r() * 0.05, 0.045, mats[(i + j) % 5], (r() - 0.5) * 0.35, y + 0.024 + Math.floor(i / 2) * 0.05, 0.17 + (i % 2) * 0.21, 'x', g); }
    const far = add(new T.Group(), -0.35, 0, 0, left); board(1.5, 0.5, 0.05, m.oak, 0, 0.86, 0.28, 'x', far); for (const x of [-0.66, 0.66]) for (const z of [0.1, 0.46]) board(0.83, 0.07, 0.07, m.oak, x, 0.415, z, 'y', far); for (const [x, c, h] of [[-0.45, m.coal, 0.2], [-0.2, m.cream, 0.16], [0.02, m.rust, 0.2]] as const) { tube(0.085, 0.085, h, c, x, 0.885 + h / 2, 0.28, far, 24); tube(0.088, 0.088, 0.014, m.steel, x, 0.885 + h, 0.28, far, 24); } }
  { const g = add(new T.Group(), -2.1, 0, 0, right); const p = mesh(new T.PlaneGeometry(1.42, 1.035), m.paper, 0, 1.98, 0.035, g); p.castShadow = false; for (const s of [-1, 1]) { board(1.15, 0.055, 0.05, m.oak, s * 0.735, 1.98, 0.03, 'y', g); board(1.52, 0.055, 0.05, m.oak, 0, 1.98 + s * 0.545, 0.03, 'x', g); }
    for (const z of [0.13, 0.35]) board(2.3, 0.215, 0.05, m.oak, 0, 0.86, z, 'x', g); for (const x of [-1.05, 1.05]) for (const z of [0.08, 0.4]) board(0.84, 0.08, 0.08, m.oak, x, 0.42, z, 'y', g); board(2, 0.4, 0.03, m.dark, 0, 0.25, 0.24, 'x', g);
    // a stool that somebody has just finished, and jars of screws
    { const q = add(new T.Group(), -0.55, 0.885, 0.24, g); tube(0.15, 0.15, 0.035, m.pale, 0, 0.29, 0, q, 32); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, l = tube(0.014, 0.018, 0.29, m.oak, Math.cos(a) * 0.1, 0.14, Math.sin(a) * 0.1, q, 10); l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2); } } for (const [x, c] of [[0.35, m.steel], [0.53, m.brass], [0.71, m.rust]] as const) { tube(0.06, 0.06, 0.11, c, x, 0.94, 0.24, g, 20); tube(0.063, 0.063, 0.05, m.cream, x, 1.02, 0.24, g, 20); tube(0.064, 0.064, 0.02, m.coal, x, 1.052, 0.24, g, 20); } for (const [x, w, c] of [[-0.6, 0.6, m.pale], [0.1, 0.5, m.oak], [0.7, 0.42, m.dark]] as const) for (let i = 0; i < 3; i++) board(w, 0.26, 0.045, c, x, 0.29 + i * 0.047, 0.24, 'x', g); }
  await pause();
  // ---- things that stay on the bench and the floor
  const inkpot = add(new T.Group(), 0.47, BENCH.top, -3.14); { tube(0.05, 0.046, 0.12, m.coal, 0, 0.06, 0, inkpot, 22); for (const [x, z, a, c] of [[0.012, 0, 0.12, m.brass], [-0.016, 0.01, -0.16, m.rust], [0, -0.018, 0.02, m.pale]] as const) { const q = add(new T.Group(), x, 0.05, z, inkpot); q.rotation.z = a; tube(0.006, 0.006, 0.17, c, 0, 0.085, 0, q, 6); mesh(new T.ConeGeometry(0.006, 0.018, 6), m.pale, 0, 0.179, 0, q); } }
  { const s = mesh(new T.PlaneGeometry(0.56, 0.41), m.paper, 1.43, BENCH.top + 0.004, -2.78); s.rotation.set(-Math.PI / 2, 0, 0.1); s.castShadow = false; } // the drawing lies under the birdhouse
  // the box that catches what is sawn off
  const BIN = { x: 0.53, z: -2.17, h: 0.3 }; { const g = add(new T.Group(), BIN.x, 0, BIN.z); g.rotation.y = 0.14; const w = 0.4, d = 0.3; for (const s of [-1, 1]) for (const y of [0.075, 0.225]) { board(w, 0.142, 0.018, m.pale, 0, y, s * (d / 2 - 0.009), 'up', g); const e = board(d - 0.036, 0.142, 0.018, m.pale, s * (w / 2 - 0.009), y, 0, 'x', g); e.rotation.set(0, 0, 0); e.rotation.order = 'YXZ'; e.rotation.set(0, Math.PI / 2, Math.PI / 2); } box(w - 0.02, 0.02, d - 0.02, m.dark, 0, 0.012, 0, g); for (const s of [-1, 1]) for (const k of [-1, 1]) box(0.026, BIN.h, 0.026, m.oak, s * (w / 2 - 0.025), BIN.h / 2, k * (d / 2 - 0.025), g, 0.003); for (const [x, y, z, a, b, c] of [[-0.09, 0.15, 0.02, 0.3, 0.5, m.oak], [0.09, 0.14, -0.03, 0.1, -0.7, m.pale], [0.0, 0.215, 0.05, 0.35, 1.6, m.dark]] as const) { const q = box(0.17, 0.034, 0.1, c, x, y, z, g, 0.004); q.rotation.set(a, b, 0.2); } }
  // the dog's bed: a few boards and a folded blanket
  const BED = { x: 1.24, z: -1.98, y: 0.128 }; { const g = add(new T.Group(), BED.x, 0, BED.z); g.rotation.y = 0.1; for (const z of [-0.2, 0, 0.2]) board(0.98, 0.19, 0.035, m.oak, 0, 0.062, z, 'x', g); for (const x of [-0.38, 0.38]) board(0.56, 0.07, 0.045, m.dark, x, 0.022, 0, 'z', g); box(0.86, 0.05, 0.52, m.rust, 0, 0.103, 0, g, 0.024); for (const x of [-0.34, -0.29, 0.29, 0.34]) { const q = box(0.018, 0.052, 0.524, m.cream, x, 0.1035, 0, g, 0.024); q.castShadow = false; } }
  // curls of wood on the floor, and one or two on the bench
  const curl = (() => { const p: number[] = [], ix: number[] = [], N = 34; for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 3.4, q = 0.016 + 0.017 * i / N, y = i / N * 0.012; for (const s of [-1, 1]) p.push(Math.cos(a) * q, Math.sin(a) * q + 0.031, s * 0.016 + y); if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; })();
  const curls: Copy[] = [], tones = ['#e3c795', '#d8b57c', '#edd8ae'].map(c => new T.Color(c)); for (let i = 0; i < (small ? 26 : 44); i++) { const near = r() < 0.7, x = near ? -0.35 + r() * 1.1 : -1.4 + r() * 4.2, z = near ? -2.32 + r() * 0.8 : -2.3 + r() * 1.7, on = Math.abs(x - BED.x) < 0.56 && Math.abs(z - BED.z) < 0.36, bin = Math.abs(x - BIN.x) < 0.25 && Math.abs(z - BIN.z) < 0.2; if (on || bin) continue; const s = 0.5 + r() * 0.55; curls.push({ p: [x, 0.002, z], s: [s, s, s * (0.9 + r() * 0.7)], q: [0, r() * 6.3, 0], c: tones[i % 3] }); }
  for (const [x, z, a] of [[-0.18, -2.62, 0.6], [0.02, -2.5, 2.1], [1.86, -2.58, 1.2]]) curls.push({ p: [x, BENCH.top, z], s: [0.8, 0.8, 0.9], q: [0, a, 0], c: tones[0] });
  const shavings = many(curl, new T.MeshStandardMaterial({ color: '#fff', roughness: 0.9, side: T.DoubleSide }), curls, scene); shavings.castShadow = shavings.receiveShadow = false;

  // ---- two charcoal lamps over the bench
  const LAMPS = [[-0.02, -2.25], [2.34, -2.25]], LY = 2.52, bulbs: Lamp[] = []; const enamel = new T.MeshStandardMaterial({ color: '#3a3f45', roughness: 0.38, metalness: 0.35, side: T.BackSide }), inner = new T.MeshBasicMaterial({ color: '#ffd9a0' });
  LAMPS.forEach(([x, z], i) => { tube(0.006, 0.006, H - LY - 0.14, m.night, x, (H + LY + 0.14) / 2, z, root, 6); const pts = [[0.028, 0.16], [0.05, 0.145], [0.075, 0.1], [0.16, 0.045], [0.2, 0]].map(p => new T.Vector2(...p as [number, number])), g = new T.LatheGeometry(new T.SplineCurve(pts).getPoints(18), small ? 28 : 44); mesh(g, enamel, x, LY, z, steelS); mesh(g.clone().scale(0.985, 0.985, 0.985), inner, x, LY, z, steelS); mesh(new T.TorusGeometry(0.2, 0.006, 8, 48), gold, x, LY, z, steelS).rotation.x = Math.PI / 2; tube(0.03, 0.03, 0.05, gold, x, LY + 0.175, z, steelS, 18); mesh(new T.SphereGeometry(0.052, 18, 12), m.bulbs[i], x, LY + 0.03, z).castShadow = false; bulbs.push({ at: new T.Vector3(x, LY - 0.1, z), power: 6.6, reach: 8 }); });
  bulbs.push({ at: new T.Vector3(1.6, 2.5, 1.8), power: 4.6, reach: 8 }, { at: new T.Vector3(-2, 2.5, 1.2), power: 4.4, reach: 8 }, { at: new T.Vector3(2.4, 1.9, -0.6), power: 1.6, reach: 5 });
  // the light of the sky that comes in through the window: the second group of lamps, so it follows the day
  for (const [x, y, z, p, d] of [[WIN.x - 0.4, WIN.y, BACK + 0.25, 1.5, 5.5], [WIN.x + 0.4, WIN.y, BACK + 0.25, 1.5, 5.5], [WIN.x, 1.5, BACK + 1.5, 1.7, 6], [0.3, 1.7, -0.2, 2, 7]]) bulbs.push({ at: new T.Vector3(x, y, z), power: p, reach: d, cool: true });
  fuse(steelS);

  // ---- its light is worked out once: the sun, the lamps, and the light of the sky
  const SUN = new T.Vector3(0.3, 1.24, -1).normalize(), sun = new T.DirectionalLight('#fff', 1); sun.target.position.set(1, 0, -1.8); sun.position.copy(sun.target.position).addScaledVector(SUN, 12); root.updateMatrixWorld(true); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const charts: Chart[] = [], views = Object.values(SPOTS).map(s => new T.Vector3(...s.at as [number, number, number])); fuse(root, [], (part, place, split) => unwrap(part, place, split, charts, views)); await pause(); root.updateMatrixWorld(true);
  const solid: T.Mesh[] = []; root.traverse(o => { const x = o as T.Mesh; if (x.isMesh && (x.material as T.MeshStandardMaterial).isMeshStandardMaterial && x.geometry.attributes.uv1) solid.push(x); });
  const kept = await bake(gl, root, solid, charts, sun, bulbs, small ? 1024 : 2048, small ? 32 : 60).catch(() => null), painted = glowing(kept, sun, bulbs), swap = new Map<string, T.Material>();
  for (const x of solid) { const from = x.material as T.MeshStandardMaterial; if (!swap.has(from.uuid)) swap.set(from.uuid, painted.plain(from, !!kept, !small)); x.material = swap.get(from.uuid)!; }
  await pause();
  const halos = LAMPS.map(([x, z]) => light(1.0, '#ffc27a', x, LY + 0.01, z + 0.06, scene, 0.5));

  // ---- sunlight you can see in the air, and dust that floats in it
  const beam = new T.ShaderMaterial({ vertexShader: SHAFT_V, fragmentShader: SHAFT_F, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new T.Color('#ffe6b0') } } });
  { const p: number[] = [], f: number[] = [], uv: number[] = [], ix: number[] = [], N = small ? 7 : 11; for (let i = 0; i < N; i++) { const y = WIN.y - WIN.h / 2 + 0.06 + (WIN.h - 0.12) * i / (N - 1), far = Math.min(y - 0.03, 2.4) / SUN.y, k = i * 4; for (const [s, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { p.push(WIN.x + (s - 0.5) * (WIN.w - 0.1) - SUN.x * far * q, y - SUN.y * far * q, BACK + 0.02 - SUN.z * far * q); f.push(q); uv.push(s, q); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3)).setAttribute('far', new T.Float32BufferAttribute(f, 1)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); scene.add(new T.Mesh(g, beam)); }
  const MOTES = small ? 24 : 54, mote = new Float32Array(MOTES * 3), drift = Array.from({ length: MOTES }, () => ({ q: r(), s: r(), h: r(), w: r() * 6 })), motes = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(mote, 3)), new T.PointsMaterial({ map: glow, color: '#ffe9bf', size: 0.022, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); motes.frustumCulled = false; scene.add(motes);
  function float(time: number) { drift.forEach((d, i) => { const q = (d.q + time * 0.008) % 1, y = WIN.y - WIN.h / 2 + 0.1 + d.h * (WIN.h - 0.2), far = q * 1.75; mote.set([WIN.x + (d.s - 0.5) * 1.4 - SUN.x * far + Math.sin(time * 0.3 + d.w) * 0.06, y - SUN.y * far + Math.sin(time * 0.23 + d.w * 2) * 0.07, BACK + 0.1 - SUN.z * far], i * 3); }); motes.geometry.attributes.position.needsUpdate = true; }

  // ---- what smooth and moving things mirror, and two lights that only shine on them
  const around = new T.Scene(); { const wall = (w: number, h: number, c: string, k: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); around.add(p); }; around.add(new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: '#8b7f6d', side: T.BackSide }))); wall(12, 12, '#7c5f42', 0.8, 0, -3.4, 0); wall(12, 12, '#d3c7b0', 0.7, 0, 3.4, 0); wall(3.4, 2.8, '#eaf4fa', 3.2, 1, 1, -5.4); wall(1.3, 1.3, '#ffd9a0', 7, -2.6, 3, 1.6); wall(1.3, 1.3, '#ffd9a0', 7, 2.6, 3, 1.6); wall(0.6, 3.2, '#fff0d8', 3, -4.6, 0.6, 3); await pause(); }
  const key = new T.DirectionalLight('#ffd9a6', 1), rim = new T.DirectionalLight('#ffe3b0', 1); key.position.set(-0.9, 2.8, 2.6); rim.position.copy(SUN).multiplyScalar(4); for (const l of [key, rim]) { scene.add(l); l.target.position.set(0, 0, 0); scene.add(l.target); }

  // ---- things that move. They are lit live, because the kept light does not follow them.
  const live = { oak: std({ map: oakW.map }), pale: std({ map: paleW.map }), dark: std({ map: darkW.map }), roof: std({ color: '#43484e', roughness: 0.7 }), coal: std({ color: '#3a3e43', roughness: 0.6 }), rust: std({ color: '#955239' }), cream: std({ color: '#efe5d2' }) };
  const shade = (w: number, d: number, x: number, y: number, z: number, k = 0.5, to: T.Object3D = scene) => { const s = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ color: '#1a0f06', map: glow, transparent: true, opacity: k, depthWrite: false })); s.rotation.x = -Math.PI / 2; return add(s, x, y, z, to); };
  const still = (o: T.Object3D) => { o.traverse(x => { x.castShadow = x.receiveShadow = false; }); return o; };
  // sawdust: a small cloud that jumps up and falls down
  const DUST = small ? 26 : 48, dustAt = new Float32Array(DUST * 3).fill(-9), bits = Array.from({ length: DUST }, () => ({ v: new T.Vector3(), age: 9, floor: 0 })), dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dustAt, 3)), new T.PointsMaterial({ map: glow, color: '#e9c98f', size: 0.03, transparent: true, depthWrite: false })); dust.frustumCulled = false; scene.add(dust); let next = 0;
  function puff(at: T.Vector3, n: number, wideness: number, up: number, floor: number) { if (quiet()) return; for (let i = 0; i < n; i++) { const b = bits[next]; b.age = 0; b.floor = floor; b.v.set((Math.random() - 0.5) * wideness, Math.random() * up, (Math.random() - 0.3) * wideness); dustAt.set([at.x + (Math.random() - 0.5) * 0.06, at.y, at.z + (Math.random() - 0.5) * 0.06], next * 3); next = (next + 1) % DUST; } }

  // the saw and the plank. The plank points out over the edge of the bench, and the blade goes across it.
  const cutAt = 0.47, PIECE = 0.16, sawing = add(new T.Group(), 0.27, BENCH.top, -2.75, scene); sawing.rotation.y = -1.06;
  const rest = add(new T.Group(), 0, 0, 0, sawing); for (const x of [-0.26, 0.18]) box(0.07, 0.03, 0.3, live.dark, x, 0.015, 0, rest, 0.004); const plank = add(new T.Group(), -0.44, 0.0475, 0, sawing); { const b = box(1, 0.035, 0.17, live.pale, 0.5, 0, 0, plank, 0.003), uv = b.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) * 0.4, u * 0.8); } }
  const offcut = add(new T.Group(), 0, 0, 0, scene), offcutBox = box(PIECE - 0.004, 0.035, 0.17, live.pale, 0, 0, 0, offcut, 0.003); { const uv = offcutBox.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) * 0.4, u * 0.15 + 0.7); } }
  const saw = add(new T.Group(), cutAt, 0.066, 0, sawing); { const g = add(new T.Group(), 0, 0, 0.3, saw); g.rotation.y = Math.PI / 2; mesh(sawBlade(0.56, 0.115, 0.055), polish, 0.02, 0, 0, g); const h = mesh(sawGrip(), live.oak, 0, 0, 0, g); void h; for (const [x, y] of [[0.012, 0.035], [0.012, 0.085]]) { const s = tube(0.006, 0.006, 0.034, gold, x, y, 0, g, 10); s.rotation.x = Math.PI / 2; } } fuse(saw); still(sawing); still(offcut); shade(0.9, 0.42, 0.34, BENCH.top + 0.003, -2.75, 0.38).rotation.z = -1.06;
  let cut = -1; const dropFrom = new T.Vector3(), turnFrom = new T.Quaternion(), dropTo = new T.Vector3(BIN.x - 0.02, 0.2, BIN.z + 0.01), STROKES = 5, SAWS = 2.3, FALL = 0.42, GROW = 0.7;
  /** One go with the saw: some strokes, a piece that falls into the box, and then the plank is pushed forward again. */
  function sawStep(dt: number) {
    const was = cut; if (cut >= 0) cut += dt; const t = cut, idle = t < 0, on = !idle && t < SAWS ? held(Math.min(t / 0.3, (SAWS - t) / 0.2), 0, 1) : 0, beat = t / SAWS * STROKES * Math.PI * 2, deepness = idle ? 0.08 : t < SAWS ? 0.08 + 0.92 * soft((t - 0.15) / (SAWS - 0.25)) : 1, lift = idle ? 0 : t > SAWS ? soft((t - SAWS) / 0.3) * (1 - soft((t - SAWS - FALL - GROW + 0.1) / 0.45)) : 0;
    saw.position.set(cutAt, 0.066 - 0.036 * (lift > 0 ? 1 - lift : deepness) + lift * 0.09, on * Math.sin(beat) * 0.1); saw.rotation.x = -0.12 + on * Math.cos(beat) * 0.035;
    const whole = cutAt + PIECE + 0.44, short = cutAt + 0.44, grow = t > SAWS + FALL ? soft((t - SAWS - FALL - 0.15) / GROW) : 0; plank.scale.x = idle ? whole : t < SAWS ? short : short + (whole - short) * grow;
    sawing.updateWorldMatrix(true, false); offcut.visible = !idle && t < SAWS + FALL + GROW + 0.5; if (idle || t < SAWS) { offcut.position.set(cutAt + PIECE / 2 + 0.002, 0.0475, 0); sawing.localToWorld(offcut.position); sawing.getWorldQuaternion(offcut.quaternion); dropFrom.copy(offcut.position); turnFrom.copy(offcut.quaternion); offcut.scale.setScalar(1); }
    else { const k = held((t - SAWS) / FALL, 0, 1); offcut.position.lerpVectors(dropFrom, dropTo, k); offcut.position.y = dropFrom.y + (dropTo.y - dropFrom.y) * k * k; offcut.quaternion.copy(turnFrom); offcut.rotateZ(-k * 1.0); offcut.rotateX(k * 0.35); const gone = t - SAWS - FALL - 0.25; offcut.position.y -= Math.max(0, gone) * 0.16; if (was < SAWS + FALL && t >= SAWS + FALL) { tell('drop'); puppy.hear(); puff(dropTo, 6, 0.3, 0.4, 0.2); } }
    if (on > 0.4 && Math.random() < dt * 34) puff(sawing.localToWorld(spare.set(cutAt, 0.04, (Math.random() - 0.5) * 0.15)), 1, 0.22, 0.25, 0.01); if (t > SAWS + FALL + GROW + 0.6) cut = -1;
  }
  const spare = new T.Vector3();

  // the drawer: it slides out on its own, and has a few nice things in it
  const drawer = add(new T.Group(), BENCH.x + CHEST.x, 0.235 + 0.462, BENCH.z + 0.05, scene); { const w = CHEST.w - 0.05, d = 0.6, z = 0.35, lay = (long: number, wideness: number, thick: number, mat: T.Material, x: number, y: number, at: number) => { const b = box(long, wideness, thick, mat, x, y, at, drawer, 0.003), uv = b.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) * wideness * 2.4, u * long * 0.8); } }; lay(w, 0.158, 0.024, live.pale, 0, 0, z - 0.012); box(0.17, 0.02, 0.024, gold, 0, 0.012, z + 0.012, drawer, 0.008); for (const s of [-1, 1]) box(0.014, 0.1, d, live.oak, s * (w / 2 - 0.02), -0.02, z - 0.02 - d / 2, drawer, 0.002); box(w - 0.05, 0.1, 0.014, live.oak, 0, -0.02, z - d - 0.01, drawer, 0.002); box(w - 0.05, 0.008, d, live.dark, 0, -0.066, z - 0.02 - d / 2, drawer, 0.002);
    const q = add(new T.Group(), -0.17, -0.062, z - 0.16, drawer); tube(0.055, 0.055, 0.045, gold, 0, 0.022, 0, q, 28); tube(0.03, 0.03, 0.049, live.coal, 0, 0.022, 0, q, 24); const tongue = box(0.09, 0.016, 0.002, live.cream, 0.08, 0.012, 0.05, q, 0.0005); void tongue; for (const [i, c] of [live.rust, live.coal, live.pale].entries()) { const p = tube(0.0065, 0.0065, 0.2, c, 0.09, -0.052, z - 0.1 - i * 0.028, drawer, 6); p.rotation.set(0, 0, Math.PI / 2); } for (let i = 0; i < 4; i++) { const f = box(0.17, 0.012, 0.022, i % 2 ? live.pale : live.oak, 0.1, -0.052 + i * 0.012, z - 0.25, drawer, 0.002); f.rotation.y = 0.06 * i; } tube(0.045, 0.045, 0.04, live.coal, -0.18, -0.042, z - 0.32, drawer, 22); }
  fuse(drawer); still(drawer); let out = 0, wantOut = 0, spring = 0;

  // the hammer, and a block with three nails
  const block = add(new T.Group(), 2.0, BENCH.top, -2.68, scene); block.rotation.y = 0.12; { const b = box(0.34, 0.075, 0.13, live.oak, 0, 0.0375, 0, block, 0.005), uv = b.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { const u = uv.getX(i); uv.setXY(i, uv.getY(i) * 0.3 + 0.3, u * 0.28 + 0.1); } } shade(0.5, 0.28, 2.0, BENCH.top + 0.003, -2.67, 0.45);
  const nails = [-0.105, -0.035, 0.035].map(x => { const g = add(new T.Group(), x, 0.075, 0, block); tube(0.004, 0.004, 0.075, polish, 0, 0.0, 0, g, 8); tube(0.0095, 0.0085, 0.004, polish, 0, 0.038, 0, g, 14); fuse(g); return { g, down: 0, to: 0 }; });
  const hammer = add(new T.Group(), 0, 0, 0, block); { const s = tube(0.012, 0.0165, 0.31, live.pale, 0.165, 0, 0, hammer, 14); s.rotation.z = Math.PI / 2; const grip = tube(0.0175, 0.0185, 0.1, live.coal, 0.27, 0, 0, hammer, 14); grip.rotation.z = Math.PI / 2; tube(0.019, 0.019, 0.05, polish, 0, -0.026, 0, hammer, 18); tube(0.0215, 0.0215, 0.012, polish, 0, -0.053, 0, hammer, 18); box(0.042, 0.032, 0.032, polish, 0, 0.008, 0, hammer, 0.006); for (const k of [-1, 1]) { const c = box(0.013, 0.062, 0.011, polish, 0.006, 0.046, k * 0.0095, hammer, 0.004); c.rotation.z = -0.32; } } fuse(hammer); still(block);
  let blow = -1, nail = 0, hung = 0; const TAPS = 3, TAP = 0.36, GRIP = 0.31;
  function hammerStep(dt: number) {
    const was = blow; if (blow >= 0) blow += dt; const at = nails[Math.min(nail, 2)], ready = soft((blow) / 0.3), end = 0.3 + TAPS * TAP;
    for (const n of nails) { if (n.down !== n.to) n.down = Math.abs(n.to - n.down) < 0.002 ? n.to : n.down + (n.to - n.down) * Math.min(1, dt * (n.to ? 40 : 7)); n.g.position.y = 0.086 - n.down * 0.05; }
    // at rest the hammer leans on the end of the block, and it comes up to the nail when it is wanted
    if (blow < 0) hung += (0 - hung) * Math.min(1, dt * 5); else hung = blow < end ? ready : 1 - soft((blow - end) / 0.4); let swing = 0; if (blow > 0.3 && blow < end) { const k = ((blow - 0.3) % TAP) / TAP; swing = k < 0.62 ? Math.sin(k / 0.62 * Math.PI / 2) : Math.max(0, 1 - ((k - 0.62) / 0.36) ** 2); const hit = Math.floor((blow - 0.3) / TAP + 0.03), before = Math.floor((was - 0.3) / TAP + 0.03); if (hit > before && hit > 0) { at.to = hit / TAPS; tell('tap'); if (hit === TAPS) { puppy.hear(); } } }
    else if (was < end && blow >= end) { at.to = 1; tell('tap'); }
    const angle = -(0.75 * swing) * hung, top = 0.075 + 0.049 + (1 - at.down) * 0.05 + 0.059, hx = at.g.position.x, px = hx + GRIP, x = 0.075 + (hx - 0.075) * hung, y = 0.075 + 0.02 + (top - 0.095) * hung, z = 0.02 * (1 - hung);
    hammer.rotation.set(-Math.PI / 2 * (1 - hung) * 0.98, 0, angle); if (hung > 0.01 && swing) { hammer.position.set(px - Math.cos(angle) * GRIP, y - Math.sin(angle) * GRIP, z); } else hammer.position.set(x, y, z); hammer.rotation.y = 0.35 * (1 - hung);
    if (blow > end + 0.45) { blow = -1; nail++; }
  }

  // the dog, and the birdhouse with its bird
  const puppy = dog(scene, glow, small, what => tell(what)); puppy.root.position.set(BED.x - 0.02, BED.y, BED.z - 0.02); puppy.root.rotation.y = -0.4; puppy.root.scale.setScalar(1.06); shade(0.95, 0.62, BED.x, BED.y + 0.004, BED.z, 0.5);
  const home = add(new T.Group(), 1.43, BENCH.top, -2.86, scene); { for (const [w, y, c] of [[0.34, 0.02, live.dark], [0.27, 0.052, live.oak]] as const) tube(w / 2, w / 2 + 0.01, y === 0.02 ? 0.04 : 0.024, c, 0, y, 0, home, 40); fuse(home); still(home); } shade(0.72, 0.5, 1.43, BENCH.top + 0.006, -2.84, 0.5);
  const house = birdhouse(home, glow, small, { pale: live.pale, roof: live.roof, brass: gold, dark: live.oak }, new T.Vector3(WIN.x + 0.56, WIN.y - WIN.h / 2 + 0.012, BACK + 0.08), what => tell(what), at => puff(at, 16, 0.5, 0.5, BENCH.top + 0.005)); house.root.position.y = 0.064; house.root.rotation.y = -0.42; house.root.scale.setScalar(1.18); scene.add(house.bird); await pause();

  // ---- light
  let night = 1, first = true, since = 99, hush = 0, awakeTimer = 0; const mix = (a: number, b: number) => a + (b - a) * night, c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, a: string, b: string) => c.copy(c1.set(a)).lerp(c2.set(b), night), on = { day: 1, bulbs: [1, 1] };
  function paintAll() {
    const u = painted.u, warm = (on.bulbs[0] + on.bulbs[1]) / 2, day = on.day, lamp = mix(0.1, 1) * warm, open = mix(0.45 + 0.55 * day, 0.3 + 0.7 * warm);
    blend(u.sunC.value, '#ffe2ab', '#8ea6dc').multiplyScalar(mix(8.2, 0.42) * day); blend(u.skyC.value, '#f3efe6', '#8390ab').multiplyScalar(mix(3.15, 0.5) * open); blend(u.landC.value, '#d8b48a', '#8a6548').multiplyScalar(mix(1.55, 0.72) * open); blend(u.airC.value, '#f4ead8', '#b08d6c').multiplyScalar(mix(0.42, 0.16) * open);
    u.lampC.value.set('#ffca92').multiplyScalar(1.42 * lamp); blend(u.coolC.value, '#e6f0f6', '#5f80c4').multiplyScalar(mix(1.35 * day, 0.34)); u.hot.value.set(0, 0, 0, 0);
    sky.uniforms.n.value = night; sky.uniforms.k.value = mix(0.98, 0.9); m.bulbs.forEach((b, i) => blend(b.color, '#fff1d6', '#ffe0a8').multiplyScalar(mix(0.7, 0.25 + 1.05 * on.bulbs[i]))); blend(inner.color, '#c9b48c', '#ffcf8a').multiplyScalar(mix(0.62, 0.25 + 0.8 * warm)); m.glass.color.set('#dbe9c8').multiplyScalar(mix(0.9, 0.55));
    polish.emissiveIntensity = mix(0, 0.34 * warm); // steel would only mirror the dark at night
    scene.environmentIntensity = mix(1.1, 0.4) * open; blend(key.color, '#fff0da', '#ffc98a'); key.intensity = mix(1.5, 1.75 * warm); blend(rim.color, '#ffe0a6', '#7f9ae0'); rim.intensity = mix(2.6 * day, 0.7); beam.uniforms.k.value = mix(0.042 * day, 0); (motes.material as T.PointsMaterial).opacity = mix(0.75 * day, 0.16); (dust.material as T.PointsMaterial).color.set(night > 0.5 ? '#e7bd7c' : '#f0d6a4');
    halos.forEach((s, i) => { s.material.opacity = 0.55 * on.bulbs[i] * mix(0.03, 1); }); house.ink(night);
  }
  /** After the glow in the doorway has cleared, the light comes in: the sun by day, and the two lamps one after the other at night. */
  const START = 1, order = (t: number) => { const up = (at: number, long: number) => soft((t - START - at) / long); on.day = 0.25 + 0.75 * up(0, 1.5); on.bulbs = [up(0.15, 0.4), up(0.6, 0.4)]; };
  const ray = new T.Vector3();
  let stood = false; // true once nothing moves any more. The dog must not stop halfway
  function step(dt: number, time: number, n: number) {
    const calm = quiet(); let paint = first || n !== night; night = n; first = false; if (calm && !stood) puppy.still(!!awakeTimer); stood = calm;
    if (since < 4) { since = calm ? 9 : since + dt; order(since); paint = true; }
    if (calm && (house.more() || hush)) { if (house.more()) { house.finish(); seen(house.count()); } hush = 0; } if (paint) paintAll();
    if (calm) { cut = blow = -1; out = wantOut; for (const x of nails) x.down = x.to; float(0); }
    else { const was = house.count(); house.step(dt, since > START + 1.6); if (house.count() !== was) seen(house.count()); puppy.step(dt, eye.position); float(time);
      spring += ((wantOut - out) * 95 - spring * 15) * dt; out += spring * dt; if (Math.abs(wantOut - out) < 0.001 && Math.abs(spring) < 0.01) { out = wantOut; spring = 0; }
      let moved = false; bits.forEach((b, i) => { if (b.age > 1.6) return; b.age += dt; moved = true; const y = dustAt[i * 3 + 1]; if (y > b.floor) { b.v.y -= 2.6 * dt; b.v.multiplyScalar(1 - dt * 1.4); dustAt[i * 3] += b.v.x * dt; dustAt[i * 3 + 1] = Math.max(b.floor, y + b.v.y * dt); dustAt[i * 3 + 2] += b.v.z * dt; } if (b.age > 1.6) dustAt[i * 3 + 1] = -9; }); if (moved) dust.geometry.attributes.position.needsUpdate = true; }
    sawStep(calm ? 0 : dt); hammerStep(calm ? 1 : dt); drawer.position.z = BENCH.z + 0.05 + held(out, 0, 1.06) * 0.33;
    if (!small && !calm) { const h = painted.u.hand.value, to = mouse.on ? 1.5 * (0.2 + 0.8 * night) : 0; h.w += (to - h.w) * Math.min(1, dt * 5); if (mouse.on) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); h.set(eye.position.x + ray.x * 3.3, eye.position.y + ray.y * 3.3, eye.position.z + ray.z * 3.3, h.w); } }
  }
  const around1 = (x: number, y: number, z: number, w: number, h: number, d: number) => ({ box: new T.Box3(new T.Vector3(x - w / 2, y - h / 2, z - d / 2), new T.Vector3(x + w / 2, y + h / 2, z + d / 2)), tag: new T.Vector3(x, y + h / 2 + 0.05, z) });
  const parts: Record<WorkshopThing, { box: T.Box3; tag: T.Vector3 }> = { saw: around1(0.3, BENCH.top + 0.08, -2.58, 0.62, 0.24, 0.6), hammer: around1(2.05, BENCH.top + 0.08, -2.66, 0.5, 0.24, 0.3), drawer: around1(BENCH.x + CHEST.x, 0.7, BENCH.z + 0.5, 0.66, 0.2, 0.2), dog: around1(BED.x, 0.3, BED.z, 0.86, 0.46, 0.5), house: around1(1.43, BENCH.top + 0.33, -2.86, 0.46, 0.64, 0.36) };
  const poke = (id: string) => {
    if (!(id in parts)) return false; const calm = quiet();
    if (id === 'dog') { if (calm) { tell('woof'); puppy.still(true); clearTimeout(awakeTimer); awakeTimer = window.setTimeout(() => { awakeTimer = 0; puppy.still(false); wake(); }, 2600); } else puppy.poke(); }
    if (id === 'drawer') { wantOut = wantOut ? 0 : 1; tell(wantOut ? 'open' : 'shut'); }
    if (id === 'saw') { if (calm) tell('saw', 1.2); else if (cut < 0) { cut = 0; tell('saw', SAWS); } }
    if (id === 'hammer') { if (calm) { if (nail > 2) { nail = 0; for (const n of nails) n.to = 0; } nails[nail++].to = 1; tell('tap'); } else if (blow < 0) { if (nail > 2) { nail = 0; for (const n of nails) n.to = 0; } blow = 0; } }
    if (id === 'house') house.poke(); wake(); return true;
  };
  let tools = 0;
  const room: RoomApi = { parts(n, before) { house.set(n, before); if (quiet()) house.finish(); paintAll(); wake(); }, poke, 
    // Something small answers when another answer is picked: the drawer with the scissors, the hammer, or the saw. The first time only tells what was picked before.
    choose(answer) { const was = tools; tools = answer; if (!was || was === answer) return; if (answer === 1) { if (!wantOut) poke('drawer'); } else poke(answer === 2 ? 'hammer' : 'saw'); }  };
  house.set(0); sawStep(0); hammerStep(0); float(0);
  return {
    scene, kept: kept ? [kept] : [], spots: SPOTS, far: 40, around, stale: true, plain: true, parts, room, step,
    light(n) { if (n !== night || first) { night = n; first = false; paintAll(); } return mix(1, 1.12); },
    busy: () => since < 4 || cut >= 0 || blow >= 0, rests: () => true, arrive() { if (!quiet()) { since = 0; order(0); paintAll(); } },
  };
}
