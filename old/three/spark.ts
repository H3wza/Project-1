// The Spark Shop: an inventor's workshop with a few things from the future in it. It is kept clean and simple. A round window glows behind the workbench,
// and in front of it stands the robot that people build bit by bit. Sizes are in metres.
import * as T from 'three';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Spot, World } from './engine';
import { fuse, kit, std } from './kit';
import { robots, type Says } from './robots';
import { halo, pause, wood } from './textures';

const W = 4, BACK = -3.4, FRONT = 4.8, H = 3.3, BENCH = { x: 0.95, z: -2.85, top: 0.92 }, RING = 1.86;
export type SparkSpot = 'start' | 'ideas' | 'plan';
const SPOTS: Record<SparkSpot | 'door', Spot> = {
  door: { at: [0.5, 1.6, FRONT - 0.3], to: [BENCH.x, 1.4, BACK], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.42] },
  start: { at: [0.45, 1.62, 1.75], to: [BENCH.x, 1.36, BACK], fov: 40, wide: [0.73, 0.5], tall: [0.5, 0.2] },
  ideas: { at: [-0.7, 1.75, 1.3], to: [-W, 1.5, -1.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.36] },
  plan: { at: [0.7, 1.8, 1.5], to: [W, 1.45, -1.1], fov: 40, wide: [0.5, 0.45], tall: [0.5, 0.4] },
};

/** What the pages can ask of the shop. */
export interface Spark {
  /** Turns the lamp on the workbench on or off. Returns true when it is on. */
  lamp(): boolean;
  /** How many parts the big robot has, and how many you have already seen. New ones are put on while you watch. */
  robot(parts: number, before?: number): void;
  /** One of the robots was pressed. */
  poke(which: 'big' | 'tiny'): void;
}

const TRACE_V = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const TRACE_F = `varying vec2 v;uniform float t,k;
void main(){vec2 p=v*2.-1.;float y=sin(p.x*7.+t*2.2)*.34*(.6+.4*sin(p.x*2.+t*.7))+sin(p.x*19.-t*3.1)*.06;float d=abs(p.y-y);
vec2 g=abs(fract(v*vec2(8.,6.))-.5);float grid=smoothstep(.47,.5,max(g.x,g.y));
vec3 c=vec3(.012,.05,.055)+vec3(.05,.2,.17)*grid*.5+vec3(.35,1.,.72)*(smoothstep(.05,.0,d)+.32*exp(-d*9.));gl_FragColor=vec4(c*(.12+.88*k),1.);
#include <colorspace_fragment>
}`;

export async function createSpark({ gl, small, quiet, mouse, eye }: Env, wake: () => void, says: Says = () => {}, seen: (parts: number) => void = () => {}): Promise<World<SparkSpot> & { spark: Spark }> {
  await pause();
  const root = new T.Group(), scene = new T.Scene(), glow = halo(), { add, mesh, box, tube, light } = kit(root, glow); scene.add(root);
  // Smooth metal and the robots are not part of the kept light. They mirror a tiny copy of the room instead, which is what makes them look sleek.
  const sleek = add(new T.Group(), 0, 0, 0, scene), polish = new T.MeshStandardMaterial({ color: '#d2a04c', roughness: 0.3, metalness: 1, side: T.DoubleSide });
  const boards = wood(21, '#a9764a', '#5f3b22', 7, 3, 3.6); await pause();
  const timber = wood(9, '#a87447', '#6b4224', 1, 0.5, 0.5); await pause();
  const lit = (c: string) => new T.MeshBasicMaterial({ color: c });
  const m = {
    floor: std({ map: boards.map }), oak: std({ map: timber.map }), dark: std({ color: '#5a3a24' }), wall: std({ color: '#50757a' }), deep: std({ color: '#2c4a52' }), cream: std({ color: '#e9dfca' }), ceil: std({ color: '#d8ccb4' }),
    iron: std({ color: '#262a2d' }), brass: std({ color: '#c99a4b' }), steel: std({ color: '#b4babd' }), copper: std({ color: '#a86a43' }), green: std({ color: '#3f6b50' }), clay: std({ color: '#b2613d' }), print: std({ color: '#2b5d86' }), red: std({ color: '#a8432f' }),
    sky: lit('#9cc6e0'), ring: lit('#a8e4ff'), strip: lit('#8fdcff'), bulbs: [0, 1, 2].map(() => lit('#ffd596')), desk: lit('#ffdda0'), green1: lit('#7dffc0'), blue1: lit('#7fd4ff'), amber: lit('#ffb84f'),
  };
  // ---- the room itself
  const wide = (w: number, d: number, mat: T.Material, x: number, y: number, z: number, down = false) => { const p = mesh(new T.PlaneGeometry(w, d), mat, x, y, z); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; return p; };
  const mid = (BACK + FRONT) / 2, deep = FRONT - BACK; wide(W * 2, deep, m.floor, 0, 0, mid); wide(W * 2, deep, m.ceil, 0, H, mid, true); for (const z of [-2.1, 0.1, 2.3]) box(W * 2, 0.2, 0.22, m.dark, 0, H - 0.1, z);
  const side = (w: number, x: number, z: number, turn: number, hole = 0) => {
    const g = add(new T.Group(), x, 0, z); g.rotation.y = turn; const s = new T.Shape([new T.Vector2(-w / 2, 1), new T.Vector2(w / 2, 1), new T.Vector2(w / 2, H), new T.Vector2(-w / 2, H)]); if (hole) { const p = new T.Path(); p.absarc(hole, RING, 0.62, 0, Math.PI * 2, true); s.holes.push(p); }
    mesh(new T.ShapeGeometry(s, 40), m.wall, 0, 0, 0, g); box(w, 1, 0.05, m.deep, 0, 0.5, 0, g, 0.005); box(w, 0.06, 0.1, m.dark, 0, 1.01, 0.02, g); box(w, 0.14, 0.08, m.dark, 0, 0.07, 0.02, g); box(w, 0.12, 0.1, m.dark, 0, H - 0.06, 0.03, g);
    const n = Math.round(w / 1), k = w / n; for (let i = 1; i < n; i++) box(0.02, 0.84, 0.02, m.iron, -w / 2 + k * i, 0.56, 0.028, g, 0.002); return g;
  };
  side(W * 2, 0, BACK, 0, BENCH.x); const left = side(deep, -W, mid, Math.PI / 2), right = side(deep, W, mid, -Math.PI / 2), door = side(W * 2, 0, FRONT, Math.PI); box(1.1, 2.3, 0.09, m.oak, -0.5, 1.15, 0.03, door);
  await pause();
  // ---- the round window behind the workbench, with a ring of cool light around it
  { const g = add(new T.Group(), BENCH.x, RING, BACK, sleek); mesh(new T.CylinderGeometry(0.62, 0.62, 0.3, 48, 1, true), polish, 0, 0, -0.15, g).rotation.x = Math.PI / 2; mesh(new T.TorusGeometry(0.655, 0.04, 14, 72), polish, 0, 0, 0.015, g); for (const a of [0, Math.PI / 2]) box(0.02, 1.24, 0.02, polish, 0, 0, -0.05, g).rotation.z = a; }
  { const r = mesh(new T.TorusGeometry(0.735, 0.012, 8, 72), m.ring, BENCH.x, RING, BACK + 0.02); r.castShadow = false; }
  // ---- the workbench
  const bench = add(new T.Group(), BENCH.x, 0, BENCH.z); box(3, 0.07, 0.86, m.oak, 0, BENCH.top - 0.035, 0, bench, 0.015); box(2.9, 0.09, 0.78, m.dark, 0, BENCH.top - 0.11, 0, bench); for (const x of [-1.38, 1.38]) for (const z of [-0.34, 0.34]) { box(0.07, 0.8, 0.07, m.iron, x, 0.4, z, bench); box(0.08, 0.05, 0.08, m.brass, x, 0.025, z, bench); }
  { const g = add(new T.Group(), 0.98, 0, 0, bench); box(0.72, 0.56, 0.72, m.deep, 0, 0.51, 0, g, 0.01); for (const y of [0.34, 0.52, 0.7]) { box(0.66, 0.15, 0.03, m.dark, 0, y, 0.365, g, 0.006); box(0.16, 0.018, 0.03, m.brass, 0, y, 0.395, g); } }
  box(1.95, 0.05, 0.6, m.dark, -0.4, 0.24, 0, bench); for (const [x, c, w] of [[-1.08, m.copper, 0.42], [-0.5, m.cream, 0.5], [0.1, m.deep, 0.42]] as const) { box(w, 0.26, 0.4, c, x, 0.4, 0, bench, 0.02); box(0.12, 0.05, 0.01, m.brass, x, 0.42, 0.205, bench); }
  tube(0.24, 0.26, 0.035, m.iron, 0, BENCH.top + 0.018, 0, bench, 40); const base = mesh(new T.TorusGeometry(0.235, 0.008, 6, 48), m.ring, 0, BENCH.top + 0.037, 0, bench); base.rotation.x = Math.PI / 2; base.castShadow = false; // the robot stands here
  // things on the bench: a wave screen, a soldering iron in its stand, two reels of wire, and a lamp
  const scope = add(new T.Group(), -1.12, BENCH.top, -0.16, bench); scope.rotation.y = 0.3; box(0.46, 0.34, 0.26, m.cream, 0, 0.18, 0, scope, 0.03); box(0.29, 0.24, 0.02, m.iron, -0.06, 0.19, 0.13, scope, 0.01); for (let i = 0; i < 3; i++) { const k = tube(0.022, 0.022, 0.03, m.brass, 0.165, 0.27 - i * 0.075, 0.14, scope, 14); k.rotation.x = Math.PI / 2; } const trace = new T.ShaderMaterial({ vertexShader: TRACE_V, fragmentShader: TRACE_F, uniforms: { t: { value: 0 }, k: { value: 1 } } }), screen = add(new T.Mesh(new T.PlaneGeometry(0.26, 0.21), trace), -0.06, 0.19, 0.142, scope);
  const iron = add(new T.Group(), 0.66, BENCH.top, 0.06, bench); { tube(0.075, 0.085, 0.025, m.iron, 0, 0.013, 0, iron, 24); const coil = mesh(new T.TorusGeometry(0.03, 0.006, 6, 20), m.steel, 0, 0.1, 0.01, iron); coil.rotation.x = 0.9; tube(0.007, 0.007, 0.1, m.steel, 0, 0.06, -0.01, iron, 8); const p = add(new T.Group(), 0, 0.1, 0.01, iron); p.rotation.x = 0.9; tube(0.018, 0.022, 0.15, m.print, 0, 0.1, 0, p, 14); tube(0.007, 0.007, 0.09, m.steel, 0, -0.02, 0, p, 8); mesh(new T.ConeGeometry(0.007, 0.03, 8), m.copper, 0, -0.08, 0, p).rotation.x = Math.PI; }
  for (const [x, z, c] of [[-0.66, -0.26, m.copper], [-0.54, -0.2, m.red]] as const) { for (const y of [0.01, 0.1]) tube(0.055, 0.055, 0.012, m.dark, x, BENCH.top + y, z, bench, 20); tube(0.043, 0.043, 0.08, c, x, BENCH.top + 0.055, z, bench, 20); }
  const lampAt = new T.Vector3(BENCH.x + 1.0, BENCH.top + 0.56, BENCH.z + 0.14), arm = add(new T.Group(), BENCH.x + 1.24, BENCH.top, BENCH.z - 0.2, sleek);
  { tube(0.1, 0.11, 0.03, polish, 0, 0.015, 0, arm, 36); const bar = (x1: number, y1: number, x2: number, y2: number) => { const b = tube(0.009, 0.009, Math.hypot(x2 - x1, y2 - y1), polish, (x1 + x2) / 2, (y1 + y2) / 2, 0, arm, 10); b.rotation.z = Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2; }; bar(0, 0.02, 0.1, 0.42); bar(0.1, 0.42, -0.2, 0.7); mesh(new T.SphereGeometry(0.02, 16, 10), polish, 0.1, 0.42, 0, arm); const hood = add(new T.Group(), -0.2, 0.66, 0, arm); hood.rotation.z = -0.35; mesh(new T.CylinderGeometry(0.035, 0.12, 0.14, 36, 1, true), polish, 0, -0.02, 0, hood); mesh(new T.SphereGeometry(0.045, 16, 12), m.desk, 0, -0.06, 0, hood); }
  await pause();
  // ---- the wall: a tidy tool board on the left, a shelf on the right, both with a thin line of cool light
  const board = add(new T.Group(), BENCH.x - 1.78, 1.92, BACK + 0.03); box(1.5, 1.05, 0.04, m.deep, 0, 0, 0, board, 0.012); { const line = box(1.5, 0.018, 0.02, m.strip, 0, 0.555, 0.03, board); line.castShadow = false;
    const at = (x: number) => add(new T.Group(), x, 0.1, 0.05, board), a = at(-0.58), b = at(-0.32), c = at(-0.02), d = at(0.3), e = at(0.56);
    box(0.045, 0.42, 0.03, m.oak, 0, -0.1, 0, a, 0.012); box(0.18, 0.07, 0.05, m.steel, 0, 0.13, 0, a); for (const s of [-1, 1]) { const q = box(0.028, 0.3, 0.025, m.red, s * 0.035, -0.17, 0, b, 0.01); q.rotation.z = s * 0.12; const t = box(0.026, 0.13, 0.022, m.steel, -s * 0.018, 0.05, 0, b, 0.006); t.rotation.z = -s * 0.12; }
    for (let i = 0; i < 3; i++) { tube(0.017, 0.017, 0.13, m.print, (i - 1) * 0.085, 0.07, 0, c, 10); tube(0.006, 0.006, 0.2 - i * 0.03, m.steel, (i - 1) * 0.085, -0.09, 0, c, 8); } box(0.05, 0.4, 0.02, m.steel, 0, -0.08, 0, d, 0.01); const n = mesh(new T.TorusGeometry(0.045, 0.018, 8, 20, 4.6), m.steel, 0, 0.15, 0, d); n.rotation.z = 2.4; const w = mesh(new T.TorusGeometry(0.09, 0.02, 8, 28), m.copper, 0, 0, 0, e); w.castShadow = true; }
  const shelf = (g: T.Group, w: number, x: number, y: number, z = 0.17) => { box(w, 0.04, 0.3, m.oak, x, y, z, g); const s = box(w - 0.06, 0.012, 0.02, m.strip, x, y - 0.028, z + 0.1, g); s.castShadow = false; for (const k of [-1, 1]) box(0.03, 0.14, 0.24, m.brass, x + k * (w / 2 - 0.12), y - 0.09, z - 0.03, g, 0.005); };
  const jar = (g: T.Group, x: number, y: number, z: number, c: T.Material) => { tube(0.055, 0.055, 0.15, c, x, y + 0.095, z, g, 18); tube(0.058, 0.058, 0.03, m.brass, x, y + 0.185, z, g, 18); }, crate = (g: T.Group, x: number, y: number, z: number, w: number, h: number, c: T.Material) => { box(w, h, 0.22, c, x, y + h / 2 + 0.02, z, g, 0.015); box(w * 0.36, 0.045, 0.01, m.brass, x, y + h * 0.55, z + 0.113, g); };
  { const g = add(new T.Group(), BENCH.x + 1.83, 0, BACK + 0.02); shelf(g, 1.35, 0, 1.62); shelf(g, 1.35, 0, 2.16); crate(g, -0.42, 1.62, 0.17, 0.32, 0.22, m.deep); jar(g, -0.12, 1.62, 0.18, m.copper); jar(g, 0.03, 1.62, 0.18, m.green); crate(g, 0.38, 1.62, 0.17, 0.4, 0.28, m.cream); const bulb = add(new T.Group(), -0.38, 2.18, 0.18, g); tube(0.06, 0.07, 0.05, m.oak, 0, 0.025, 0, bulb, 18); mesh(new T.SphereGeometry(0.075, 20, 14), m.amber, 0, 0.14, 0, bulb).castShadow = false; crate(g, 0.02, 2.16, 0.17, 0.3, 0.2, m.copper); tube(0.075, 0.055, 0.12, m.clay, 0.42, 2.24, 0.18, g, 16); for (let i = 0; i < 6; i++) mesh(new T.IcosahedronGeometry(0.075, 1), m.green, 0.42 + Math.cos(i * 1.05) * 0.06, 2.35 + (i % 2) * 0.05, 0.18 + Math.sin(i * 1.05) * 0.05, g); }
  // ---- the side walls, which are behind the pages: small drawers and shelves on the left, and a drawing of the robot on the right
  { const g = add(new T.Group(), 2.5, 0, 0, left); box(2.5, 1.02, 0.42, m.oak, 0, 0.52, 0.22, g); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { box(0.37, 0.2, 0.02, j % 2 === i % 2 ? m.deep : m.dark, -1.02 + i * 0.408, 0.17 + j * 0.235, 0.435, g, 0.006); mesh(new T.SphereGeometry(0.014, 8, 6), m.brass, -1.02 + i * 0.408, 0.17 + j * 0.235, 0.452, g); }
    shelf(g, 2.5, 0, 1.6); shelf(g, 2.5, 0, 2.2); for (const [x, y, w, h, c] of [[-0.95, 1.6, 0.42, 0.3, m.cream], [-0.42, 1.6, 0.34, 0.22, m.copper], [0.85, 1.6, 0.5, 0.26, m.deep], [-0.7, 2.2, 0.4, 0.22, m.deep], [0.3, 2.2, 0.36, 0.28, m.cream]] as const) crate(g, x, y, 0.17, w, h, c); for (const [i, c] of [m.copper, m.green, m.print].entries()) jar(g, 0.05 + i * 0.16, 1.6, 0.18, c); const r = add(new T.Group(), 0.95, 2.24, 0.18, g); box(0.5, 0.3, 0.2, m.oak, 0, 0.15, 0, r, 0.04); for (const x of [-0.12, 0.13]) { const q = tube(0.075, 0.075, 0.015, x < 0 ? m.brass : m.iron, x, 0.15, 0.105, r, 24); q.rotation.x = Math.PI / 2; }
  }
  { const g = add(new T.Group(), -2.1, 0, 0, right); const p = box(1.5, 1.05, 0.03, m.print, 0, 1.95, 0.03, g, 0.004); p.castShadow = false; for (const s of [-1, 1]) { box(0.05, 1.13, 0.05, m.dark, s * 0.77, 1.95, 0.03, g); box(1.58, 0.05, 0.05, m.dark, 0, 1.95 + s * 0.55, 0.03, g); }
    const l = (w: number, h: number, x: number, y: number) => { box(w, h, 0.004, m.cream, x, 1.95 + y, 0.05, g, 0.001).castShadow = false; }, ring = (r: number, x: number, y: number, sx = 1) => { const o = mesh(new T.TorusGeometry(r, 0.006, 4, 40), m.cream, x, 1.95 + y, 0.05, g); o.scale.set(sx, 1, 0.4); o.castShadow = false; }; ring(0.13, -0.25, 0.24, 1.25); ring(0.2, -0.25, -0.12, 0.85); ring(0.045, -0.31, 0.24); ring(0.045, -0.19, 0.24); l(0.006, 0.12, -0.25, 0.43); for (let i = 0; i < 4; i++) { l(0.34, 0.01, 0.42, 0.25 - i * 0.14); l(0.22, 0.006, 0.36, 0.21 - i * 0.14); } l(0.5, 0.005, -0.25, -0.38);
    box(2.2, 0.06, 0.5, m.oak, 0, 0.86, 0.27, g); box(2.1, 0.78, 0.44, m.deep, 0, 0.42, 0.26, g); for (const x of [-0.7, 0, 0.7]) { box(0.64, 0.66, 0.02, m.dark, x, 0.44, 0.49, g, 0.006); box(0.14, 0.016, 0.03, m.brass, x, 0.68, 0.51, g); } jar(g, -0.85, 0.87, 0.25, m.copper); jar(g, -0.68, 0.87, 0.25, m.green); crate(g, 0.7, 0.87, 0.25, 0.5, 0.3, m.cream); }
  await pause();
  // three brass lamps hang from the ceiling
  const held: Lamp[] = [], hung = [[-1.35, -1.3], [BENCH.x, -1.75], [2.75, -1.1]]; hung.forEach(([x, z], i) => { tube(0.007, 0.007, 0.72, m.iron, x, H - 0.36, z, root, 6); mesh(new T.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), polish, x, H - 0.86, z, sleek); const b = mesh(new T.SphereGeometry(0.075, 16, 12), m.bulbs[i], x, H - 0.87, z); b.castShadow = false; held.push({ at: new T.Vector3(x, H - 1.02, z), power: 8.5, reach: 9 }); });
  held.push({ at: lampAt, power: 1.7, reach: 3.4 }, { at: new T.Vector3(1.4, 2.3, 2.2), power: 4, reach: 7 }, { at: new T.Vector3(-1.6, 2.3, 2.2), power: 3, reach: 7 });
  for (const [x, y, z, power, reach] of [[BENCH.x, RING, BACK + 0.55, 2.2, 4.5], [BENCH.x - 2.2, 2.75, BACK + 0.8, 0.8, 3], [BENCH.x - 1.4, 2.75, BACK + 0.8, 0.8, 3], [BENCH.x + 1.83, 1.5, BACK + 0.4, 0.5, 2.2], [-W + 0.4, 1.9, -0.6, 1.1, 3.4]]) held.push({ at: new T.Vector3(x, y, z), power, reach, cool: true });
  fuse(sleek);
  const sky = add(new T.Mesh(new T.PlaneGeometry(8, 6), m.sky), BENCH.x, RING, BACK - 2, scene); void sky;

  // ---- its light is worked out once, in two groups: the warm lamps, and the cool lines of light
  const sun = new T.DirectionalLight('#fff', 1); sun.position.set(2.4, 5.4, -9); sun.target.position.set(0.3, 0, 0.4); root.updateMatrixWorld(true); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const charts: Chart[] = [], views = Object.values(SPOTS).map(s => new T.Vector3(...s.at as [number, number, number])); fuse(root, [screen], (part, place, split) => unwrap(part, place, split, charts, views)); await pause(); root.updateMatrixWorld(true);
  const solid: T.Mesh[] = []; root.traverse(o => { const x = o as T.Mesh; if (x.isMesh && (x.material as T.MeshStandardMaterial).isMeshStandardMaterial && x.geometry.attributes.uv1) solid.push(x); });
  const kept = await bake(gl, root, solid, charts, sun, held, small ? 1024 : 1536, small ? 32 : 60).catch(() => null), painted = glowing(kept, sun, held), swap = new Map<string, T.Material>();
  for (const x of solid) { const from = x.material as T.MeshStandardMaterial; if (!swap.has(from.uuid)) swap.set(from.uuid, painted.plain(from, !!kept, !small)); x.material = swap.get(from.uuid)!; }
  // soft light around the lamps
  const halos: [T.Sprite, number, () => number][] = []; const shine = (size: number, c: string, x: number, y: number, z: number, k: number, of: () => number) => { halos.push([light(size, c, x, y, z, scene, k), k, of]); };
  const on = { ring: 1, strip: 1, bulbs: [1, 1, 1], desk: 1, screen: 1 }; hung.forEach(([x, z], i) => shine(0.85, '#ffc27a', x, H - 0.88, z, 0.5, () => on.bulbs[i])); shine(0.62, '#ffc87f', BENCH.x + 1.04, BENCH.top + 0.6, BENCH.z - 0.1, 0.5, () => on.desk); shine(2.7, '#58c4f5', BENCH.x, RING, BACK + 0.12, 0.2, () => on.ring);
  await pause();

  // ---- the tiny copy of the room that smooth things mirror, and two lamps that only shine on them
  const around = new T.Scene(); { const wall = (w: number, h: number, c: string, k: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); around.add(p); }; const shellBox = new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: '#3a4a4c', side: T.BackSide })); around.add(shellBox); wall(12, 12, '#6b4a30', 0.8, 0, -3.4, 0); wall(12, 12, '#a08a6c', 0.7, 0, 3.4, 0); wall(1.6, 1.6, '#ffd9a0', 9, -2.6, 3, 1.8); wall(1.6, 1.6, '#ffd9a0', 9, 2.6, 3, 1.8); wall(0.7, 3.4, '#fff0d8', 5, -4.6, 0.6, 3); wall(0.35, 3, '#8fdcff', 5, 4.8, 0.6, 1.4); wall(5, 0.3, '#8fdcff', 4, 0, 1.6, -5); await pause(); }
  const key = new T.DirectionalLight('#ffd9a6', 1), rim = new T.DirectionalLight('#7fd0ff', 1); key.position.set(-1.6, 3.2, 2.4); rim.position.set(1.4, 2.4, -3); for (const l of [key, rim]) { scene.add(l); l.target.position.set(0, 0, 0); scene.add(l.target); }
  const bots = robots(scene, glow, small, BENCH, says), look = new T.Vector3(); await pause();

  // ---- light
  let night = 1, first = true, since = 99, lampOn = true, deskNow = 1; const mix = (a: number, b: number) => a + (b - a) * night, c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, a: string, b: string) => c.copy(c1.set(a)).lerp(c2.set(b), night);
  function paintAll() {
    const u = painted.u, warm = (on.bulbs[0] + on.bulbs[1] + on.bulbs[2]) / 3, cool = (on.ring * 0.7 + on.strip * 0.3), dimmed = mix(0.3, 0.68); blend(u.sunC.value, '#fff0d2', '#9db4e6').multiplyScalar(mix(3, 0.3)); blend(u.skyC.value, '#eef1f0', '#7f93a8').multiplyScalar(mix(3.3, 0.7) * (1 - dimmed * (1 - warm))); blend(u.landC.value, '#cfae88', '#8f6d50').multiplyScalar(mix(1.5, 0.95) * (1 - dimmed * (1 - warm))); blend(u.airC.value, '#f3eadb', '#b59a86').multiplyScalar(mix(0.42, 0.2) * (1 - dimmed * (1 - warm)));
    u.lampC.value.set('#ffc284').multiplyScalar(mix(0.6, 1.28) * warm); u.coolC.value.set('#5cc2f7').multiplyScalar(mix(0.7, 2) * cool); u.hot.value.set(lampAt.x, lampAt.y, lampAt.z, deskNow * on.desk * 0.9 - 0.25);
    blend(m.sky.color, '#b9dcee', '#16263f'); m.bulbs.forEach((b, i) => b.color.set('#ffd596').multiplyScalar(0.18 + mix(0.75, 1.05) * on.bulbs[i])); m.ring.color.set('#b5e8ff').multiplyScalar(0.2 + 0.95 * on.ring); m.strip.color.set('#9fe0ff').multiplyScalar(0.2 + 0.9 * on.strip); m.desk.color.set('#ffe0a8').multiplyScalar(0.3 + 0.85 * deskNow * on.desk); m.amber.color.set('#ffb84f').multiplyScalar(0.3 + 0.75 * on.bulbs[2]); trace.uniforms.k.value = on.screen;
    scene.environmentIntensity = mix(1.15, 0.62) * (1 - (dimmed + 0.12) * (1 - warm)); key.intensity = mix(1.5, 1) * warm; rim.intensity = mix(0.8, 1.9) * cool; bots.light(night, warm, cool);
    for (const [s, k, of] of halos) s.material.opacity = k * of() * mix(0.45, 1) * (s === halos[3][0] ? deskNow : 1);
  }
  /** After the glow in the doorway has cleared, the lights come on one by one: first the ring, then the lines, the three lamps, and the lamp on the bench. */
  const START = 1.2, order = (t: number) => { const up = (at: number) => { const k = Math.max(0, Math.min(1, (t - START - at) / 0.32)); return k * k * (3 - 2 * k); }; on.ring = 0.25 + 0.75 * up(0); on.strip = up(0.3); on.bulbs = [up(0.65), up(0.95), up(1.25)]; on.desk = up(1.6); on.screen = up(1.8); };
  function step(dt: number, time: number, n: number) {
    const still = quiet(); let paint = first || n !== night; night = n; first = false;
    if (since < 5) { since = still ? 9 : since + dt; order(since); paint = true; }
    const want = lampOn ? 1 : 0; if (deskNow !== want) { deskNow = still ? want : Math.abs(want - deskNow) < 0.02 ? want : deskNow + (want - deskNow) * Math.min(1, dt * 14); paint = true; }
    if (still && bots.more()) { bots.finish(); seen(bots.count()); paint = true; }
    if (paint) paintAll(); if (still) return; trace.uniforms.t.value = time % 600;
    const was = bots.count(); if (mouse.on) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); look.copy(eye.position).addScaledVector(ray, Math.max(0.5, (eye.position.z - BENCH.z - 0.75) / Math.max(0.2, -ray.z))); }
    bots.step(dt, eye.position, mouse.on ? look : null, since > START + 2.2); if (bots.count() !== was) { seen(bots.count()); paintAll(); } bots.boxes(parts.big.box, parts.tiny.box);
    if (!small) { const h = painted.u.hand.value, to = mouse.on ? 2.2 * (0.35 + 0.65 * night) : 0; h.w += (to - h.w) * Math.min(1, dt * 5); if (mouse.on) { h.set(eye.position.x + ray.x * 3.3, eye.position.y + ray.y * 3.3, eye.position.z + ray.z * 3.3, h.w); } }
  }
  const ray = new T.Vector3(), boxAt = (x: number, y: number, z: number, w: number, h: number, d: number) => new T.Box3(new T.Vector3(x - w / 2, y - h / 2, z - d / 2), new T.Vector3(x + w / 2, y + h / 2, z + d / 2));
  const parts: Record<string, { box: T.Box3; tag: T.Vector3 }> = { lamp: { box: boxAt(BENCH.x + 1.12, BENCH.top + 0.38, BENCH.z - 0.2, 0.5, 0.86, 0.4), tag: new T.Vector3() }, big: { box: new T.Box3(), tag: new T.Vector3() }, tiny: { box: new T.Box3(), tag: new T.Vector3() } }; bots.boxes(parts.big.box, parts.tiny.box);
  const api: Spark = { lamp() { lampOn = !lampOn; wake(); return lampOn; }, robot(n, before) { bots.set(n, before); if (quiet()) bots.finish(); paintAll(); wake(); }, poke(which) { if (quiet()) says(which === 'tiny' || bots.awake() ? 'happy' : 'beep'); else bots.poke(which); } };
  return {
    scene, kept: kept ? [kept] : [], spots: SPOTS, far: 40, around, stale: true, plain: true, parts, spark: api, step,
    light(n) { if (n !== night || first) { night = n; first = false; paintAll(); } return mix(1, 1.15); },
    busy: () => since < 5, rests: () => true, arrive() { if (!quiet()) { since = 0; order(0); paintAll(); } },
  };
}
