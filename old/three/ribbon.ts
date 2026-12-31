// The Ribbon Room: a gift wrapping shop and a toy shop in one. A long wrapping table stands under an arched window, a teddy bear waddles along it,
// and a toy train runs on a shelf around the walls. It gets longer with every gift that is finished. Everything is deep red, cream, gold or wood. Sizes are in metres.
import * as T from 'three';
import { band, bow, lay } from './bow';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Spot, World } from './engine';
import { fuse, kit, std } from './kit';
import { BLUSH, CREAM, DEEP, GOLD, RED, roofs, ROSE, wallpaper, wrap, zigzag } from './papers';
import { teddy, type Says } from './teddy';
import { halo, pause, wood } from './textures';
import { coats, tint } from './tint';
import { track, train } from './train';

const W = 4, BACK = -3.4, FRONT = 4.8, H = 3.3, TABLE = { x: 0.95, z: -2.42, top: 0.9, w: 2.56, d: 1.02 }, RAIL = 1.98, ARCH = 0.6, LOW = 1.02;
export type RibbonSpot = 'start' | 'ideas' | 'plan';
const SPOTS: Record<RibbonSpot | 'door', Spot> = {
  door: { at: [0.5, 1.6, FRONT - 0.3], to: [TABLE.x, 1.4, BACK], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.42] },
  start: { at: [0.55, 1.72, 2.05], tallAt: [TABLE.x, 1.7, 1.85], to: [TABLE.x, 1.5, BACK], fov: 40, wide: [0.75, 0.5], tall: [0.5, 0.2] },
  ideas: { at: [-0.7, 1.75, 1.3], to: [-W, 1.55, -1.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.36] },
  plan: { at: [0.7, 1.8, 1.5], to: [W, 1.5, -1.1], fov: 40, wide: [0.5, 0.45], tall: [0.5, 0.4] },
};
export type Press = 'bear' | 'gift' | 'bell' | 'spool';
/** What the pages can ask of the shop. */
export interface RibbonRoom {
  /** How many wagons the train has, and how many you have already seen. New ones are put on while you watch. */
  parts(n: number, before?: number): void;
  /** Something was pressed. Returns false when it is not one of its things. */
  poke(id: string): boolean;
  /** The answer to the extra question. The shop looks the same for everyone. */
  choose(answer: string | number): void;
}

const SKY_V = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKY_F = `varying vec2 v;uniform sampler2D m;uniform float n;
void main(){vec3 c=texture2D(m,v).rgb;vec3 day=mix(vec3(.93,.90,.83),vec3(.50,.70,.82),smoothstep(.35,1.,v.y)),dusk=mix(vec3(.22,.20,.30),vec3(.035,.06,.14),smoothstep(.35,.95,v.y));
vec3 sky=mix(day,dusk,n)+c.b*(1.-step(.02,c.r))*n*.8;float far=step(.2,c.r)*(1.-step(.75,c.r)),close=step(.75,c.r);
sky=mix(sky,mix(vec3(.66,.63,.62),vec3(.10,.10,.17),n),far);sky=mix(sky,mix(vec3(.47,.36,.34),vec3(.055,.05,.085),n),close);sky=mix(sky,mix(vec3(.80,.72,.58),vec3(1.,.66,.28),n),close*step(.5,c.g));gl_FragColor=vec4(sky,1.);
#include <colorspace_fragment>
}`;
const BULB_V = 'attribute float phase;uniform float t,high,k;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=k*(.78+.22*sin(t*1.3+phase*6.283));gl_Position=projectionMatrix*p;gl_PointSize=high*.15*projectionMatrix[1][1]/-p.z*.5;}';
const BULB_F = `varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;float core=smoothstep(.2,.1,d),glow=pow(max(0.,1.-d),2.6);gl_FragColor=vec4((vec3(1.,.86,.6)*core+vec3(1.,.58,.25)*glow*.75)*a,1.);
#include <colorspace_fragment>
}`;

export async function createRibbon({ gl, small, quiet, mouse, eye }: Env, wake: () => void, says: Says = () => {}, seen: (parts: number) => void = () => {}): Promise<World<RibbonSpot> & { room: RibbonRoom; kept: { dispose(): void }[] }> {
  await pause();
  const root = new T.Group(), scene = new T.Scene(), glow = halo(), { add, mesh, box, tube, light } = kit(root, glow); scene.add(root);
  const boards = zigzag(12, '#b98452', '#8a5a36', 7, 7.2); await pause(); const timber = wood(9, '#b07a4b', '#7a4d2c', 1, 0.5, 0.5); await pause();
  // Polished brass is not part of the kept light. It mirrors a tiny copy of the room instead.
  const shiny = add(new T.Group(), 0, 0, 0, scene), brass = new T.MeshStandardMaterial({ color: GOLD, roughness: 0.28, metalness: 1, side: T.DoubleSide });
  /** Milky glass with a lamp inside: brightest in the middle, and warmer towards the edge. */
  const milky = () => { const x = new T.MeshBasicMaterial({ color: '#ffe2b4' }); x.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <project_vertex>', '#include <project_vertex>\nvEdge=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vEdge;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=mix(vec3(1.),vec3(.42,.27,.15),vEdge*vEdge);'); }; x.customProgramCacheKey = () => 'milky'; return x; };
  const paper = (...a: Parameters<typeof wrap>) => std({ map: wrap(...a) });
  const m = {
    floor: std({ map: boards }), oak: std({ map: timber.map }), wall: std({ map: wallpaper() }), panel: std({ color: '#7c1c28' }), edge: std({ color: '#6b1722' }), trim: std({ color: '#f4ead6' }), ceil: std({ color: '#f1e6d0' }), cream: std({ color: CREAM }), red: std({ color: RED }), deep: std({ color: DEEP }), gold: std({ color: '#c9983f' }), rose: std({ color: ROSE }), blush: std({ color: BLUSH }), dark: std({ color: '#4a2c1c' }), white: std({ color: '#faf3e6' }),
    stripe: paper('stripe', CREAM, RED), dots: paper('dots', RED, CREAM), stars: paper('stars', DEEP, '#e2b75e'), check: paper('check', '#f3e6cd', ROSE), lines: paper('lines', BLUSH, RED), dotsRose: paper('dots', BLUSH, '#fff6e8'), starsCream: paper('stars', CREAM, GOLD),
    globes: [0, 1, 2].map(() => milky()),
  };
  await pause();
  const mid = (BACK + FRONT) / 2, deep = FRONT - BACK;
  // ---- the room itself
  const wide = (w: number, d: number, mat: T.Material, y: number, down = false) => { const p = mesh(new T.PlaneGeometry(w, d), mat, 0, y, mid); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; }; wide(W * 2, deep, m.floor, 0); wide(W * 2, deep, m.ceil, H, true);
  const side = (w: number, x: number, z: number, turn: number, hole = NaN) => {
    const g = add(new T.Group(), x, 0, z); g.rotation.y = turn; const s = new T.Shape([new T.Vector2(-w / 2, 1), new T.Vector2(w / 2, 1), new T.Vector2(w / 2, H), new T.Vector2(-w / 2, H)]);
    if (hole === hole) { const a = new T.Path(); a.moveTo(hole - ARCH, LOW + 0.05); a.lineTo(hole + ARCH, LOW + 0.05); a.lineTo(hole + ARCH, RAIL); a.absarc(hole, RAIL, ARCH, 0, Math.PI, false); a.lineTo(hole - ARCH, LOW + 0.05); s.holes.push(a); }
    mesh(new T.ShapeGeometry(s, 24), m.wall, 0, 0, 0, g); box(w, 1, 0.04, m.panel, 0, 0.5, 0, g, 0.004); box(w, 0.055, 0.09, m.trim, 0, 1.0, 0.02, g, 0.01); box(w, 0.14, 0.07, m.trim, 0, 0.07, 0.02, g); box(w, 0.13, 0.13, m.trim, 0, H - 0.065, 0.04, g, 0.03); box(w, 0.03, 0.05, m.gold, 0, H - 0.16, 0.02, g);
    const n = Math.round(w / 0.8), k = w / n; for (let i = 0; i < n; i++) { const c = -w / 2 + k * (i + 0.5); for (const q of [-1, 1]) { box(k - 0.2, 0.018, 0.018, m.gold, c, 0.55 + q * 0.3, 0.026, g, 0.004); box(0.018, 0.6, 0.018, m.gold, c + q * (k / 2 - 0.1), 0.55, 0.026, g, 0.004); } } return g;
  };
  side(W * 2, 0, BACK, 0, TABLE.x); const left = side(deep, -W, mid, Math.PI / 2), right = side(deep, W, mid, -Math.PI / 2), door = side(W * 2, 0, FRONT, Math.PI); box(1.1, 2.3, 0.09, m.red, -0.5, 1.15, 0.03, door);
  await pause();
  // ---- the arched window. The train runs across it on its shelf.
  { const g = add(new T.Group(), TABLE.x, 0, BACK), bar = (w: number, h: number, x: number, y: number, z = -0.05, turn = 0) => { box(w, h, 0.03, m.trim, x, y, z, g, 0.006).rotation.z = turn; };
    const ring = (r1: number, r2: number, d: number, z: number, mat: T.Material) => { const s = new T.Shape(); s.absarc(0, RAIL, r2, 0, Math.PI, false); s.absarc(0, RAIL, r1, Math.PI, 0, true); mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 28 }), mat, 0, 0, z, g); }; ring(ARCH, ARCH + 0.085, 0.05, 0, m.trim); ring(ARCH - 0.012, ARCH, 0.16, -0.15, m.trim);
    for (const s of [-1, 1]) { box(0.085, RAIL - LOW, 0.05, m.trim, s * (ARCH + 0.0425), (RAIL + LOW) / 2, 0.025, g, 0.004); box(0.012, RAIL - LOW, 0.16, m.trim, s * ARCH, (RAIL + LOW) / 2, -0.07, g, 0.002); } box(ARCH * 2 + 0.34, 0.05, 0.2, m.trim, 0, LOW + 0.035, 0.04, g, 0.012);
    bar(0.026, RAIL + ARCH - LOW - 0.03, 0, (RAIL + ARCH + LOW - 0.03) / 2); bar(ARCH * 2, 0.026, 0, 1.53); for (const s of [-1, 1]) { bar(0.02, ARCH, s * ARCH * 0.35, RAIL + ARCH * 0.35, -0.05, -s * Math.PI / 4); bar(0.02, RAIL - LOW, s * ARCH * 0.52, (RAIL + LOW) / 2); } }
  // ---- the shelf for the train, with two rails
  const way = track(W - 0.18, BACK + 0.18, 3, 0.45), slab = (inner: number, outer: number, thick: number, y: number, mat: T.Material) => { const s = new T.Shape(), pts = (off: number) => Array.from({ length: 65 }, (_, i) => { const u = i <= 20 ? i / 20 * way.left(BACK + 0.18 + 0.45) : i <= 44 ? way.left(BACK + 0.63) + (i - 20) / 24 * (way.right(BACK + 0.63) - way.left(BACK + 0.63)) : way.right(BACK + 0.63) + (i - 44) / 20 * (way.long - way.right(BACK + 0.63)), p = way.at(Math.min(way.long, u)); return new T.Vector2(p.x + Math.sin(p.turn) * off, -(p.z + Math.cos(p.turn) * off)); }); s.setFromPoints([...pts(inner), ...pts(outer).reverse()]); const e = mesh(new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }), mat, 0, y, 0); e.rotation.x = -Math.PI / 2; };
  slab(-0.18, 0.13, 0.03, RAIL - 0.036, m.oak); slab(0.13, 0.142, 0.045, RAIL - 0.044, m.gold); slab(-0.049, -0.042, 0.006, RAIL - 0.006, m.gold); slab(0.042, 0.049, 0.006, RAIL - 0.006, m.gold);
  const bracket = (x: number, z: number, turn: number) => { const g = add(new T.Group(), x, RAIL - 0.04, z, shiny); g.rotation.y = turn; const c = mesh(new T.TorusGeometry(0.17, 0.009, 8, 16, Math.PI / 2), brass, 0, -0.19, 0.02, g); c.rotation.set(0, -Math.PI / 2, 0); c.scale.x = 1.25; box(0.018, 0.2, 0.012, brass, 0, -0.1, 0.008, g, 0.004); };
  for (const x of [-3, -1.55, -0.76, 2.86, 3.4]) bracket(x, BACK, 0); for (const z of [-2.4, -1, 0.4, 1.8]) { bracket(-W, z, Math.PI / 2); bracket(W, z, -Math.PI / 2); }
  await pause();

  // ---- the wrapping table: cream drawers under an oak top
  const table = add(new T.Group(), TABLE.x, 0, TABLE.z), TOP = TABLE.top; box(TABLE.w, 0.055, TABLE.d, m.oak, 0, TOP - 0.0275, 0, table, 0.014); box(TABLE.w - 0.14, 0.09, TABLE.d - 0.14, m.cream, 0, TOP - 0.1, 0, table, 0.006); box(TABLE.w - 0.2, 0.05, TABLE.d - 0.2, m.oak, 0, 0.16, 0, table, 0.01);
  for (const s of [-1, 1]) { const g = add(new T.Group(), s * 0.87, 0, 0, table); box(0.68, 0.72, TABLE.d - 0.18, m.cream, 0, 0.45, 0, g, 0.01); box(0.64, 0.09, TABLE.d - 0.22, m.edge, 0, 0.05, 0, g); for (const y of [0.22, 0.45, 0.68]) { box(0.6, 0.2, 0.024, m.white, 0, y, (TABLE.d - 0.18) / 2 + 0.006, g, 0.008); box(0.16, 0.018, 0.022, m.gold, 0, y + 0.03, (TABLE.d - 0.18) / 2 + 0.03, g, 0.006); } }
  { for (const [i, c] of [m.dots, m.starsCream, m.stripe, m.check, m.stars].entries()) { const r = tube(0.052, 0.052, 0.8, c, -0.24 + i * 0.12, 0.25 + (i % 2) * 0.075, 0, table, 16); r.rotation.x = Math.PI / 2; } }
  /** A wrapped box with a ribbon round it and a bow on top. */
  const gift = (g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, c: T.Material, r: T.Material, turn = 0, tie = 0.62) => { const o = add(new T.Group(), x, y, z, g); o.rotation.y = turn; box(w, h, d, c, 0, h / 2, 0, o, 0.007); const t = Math.min(0.05, w * 0.15); box(t, h + 0.006, d + 0.006, r, 0, h / 2, 0, o, 0.003); box(w + 0.006, h + 0.006, t, r, 0, h / 2, 0, o, 0.003); if (tie) { const b = bow(Math.min(0.3, w * tie + 0.05), r, 0.33, small ? 6 : 9, 0.36); b.position.set(0, h + 0.012, 0); b.rotation.x = -0.72; o.add(b); } return o; };
  gift(table, -1.0, TOP, -0.2, 0.42, 0.25, 0.36, m.stripe, m.red, 0.08, 0); gift(table, -1.02, TOP + 0.25, -0.2, 0.31, 0.19, 0.27, m.rose, m.white, -0.1, 0); gift(table, -0.99, TOP + 0.44, -0.19, 0.21, 0.14, 0.19, m.starsCream, m.red, 0.14, 0.95);
  gift(table, 0.74, TOP, -0.27, 0.25, 0.42, 0.24, m.stars, m.gold, -0.12, 0.9); gift(table, 1.03, TOP, -0.24, 0.24, 0.17, 0.22, m.check, m.red, 0.2, 0.8);
  // the paper being used: a roll in its holder, a sheet pulled out over the table, and a plain box waiting on it
  { const g = add(new T.Group(), -0.4, TOP, 0, table); for (const s of [-1, 1]) box(0.024, 0.17, 0.15, m.oak, s * 0.35, 0.085, -0.34, g, 0.02); const roll = tube(0.066, 0.066, 0.64, m.dots, 0, 0.1, -0.34, g, 26); roll.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const k = tube(0.018, 0.018, 0.02, m.gold, s * 0.372, 0.1, -0.34, g, 14); k.rotation.z = Math.PI / 2; }
    const line = new T.CatmullRomCurve3([[0, 0.104, -0.274], [0, 0.05, -0.26], [0, 0.008, -0.2], [0, 0.004, -0.05], [0, 0.004, 0.22], [0, 0.006, 0.31], [0, 0.034, 0.36]].map(p => new T.Vector3(...p as [number, number, number]))).getPoints(26), sheet = band(line, new T.Vector3(1, 0, 0), 0.6); { const uv = sheet.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1.5, uv.getX(i) * 2.5); } mesh(sheet, m.dots, 0, 0, 0, g); box(0.27, 0.13, 0.2, m.white, 0, 0.072, -0.08, g, 0.005); box(0.282, 0.035, 0.212, m.blush, 0, 0.142, -0.08, g, 0.005); }
  { const g = add(new T.Group(), -0.98, TOP + 0.012, 0.28, table); g.rotation.set(-Math.PI / 2, 0, 0.5); for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(0.03, 0.006, 6, 20), m.red, s * 0.032, -0.07, 0, g); r.scale.y = 1.25; const b = mesh(new T.ConeGeometry(0.0115, 0.17, 4), m.gold, -s * 0.009, 0.055, s * 0.002, g); b.scale.z = 0.35; b.rotation.z = s * 0.11; } }
  await pause();

  // ---- the back wall: gift wraps on the left, ribbons on the right, toys above the train
  { const g = add(new T.Group(), -0.24, 0, BACK); for (const s of [-1, 1]) box(0.05, 0.86, 0.13, m.oak, s * 0.42, 1.47, 0.065, g, 0.012); for (const [i, c] of [m.starsCream, m.stripe, m.stars, m.check].entries()) { const y = 1.8 - i * 0.2, r = tube(0.054, 0.054, 0.76, c, 0, y, 0.09, g, 22); r.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const k = tube(0.02, 0.02, 0.05, m.gold, s * 0.455, y, 0.09, g, 12); k.rotation.z = Math.PI / 2; } const flap = mesh(new T.PlaneGeometry(0.74, 0.07), c, 0, y - 0.075, 0.143, g); const uv = flap.geometry.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 2.2, uv.getY(j) * 0.17); flap.castShadow = false; } }
  const spoolOn = (g: T.Object3D, x: number, y: number, z: number, c: T.Material, tail: number) => { const r = 0.082, w = 0.1; for (const s of [-1, 1]) { const f = tube(r, r, 0.012, m.oak, x + s * (w / 2 + 0.006), y, z, g, 24); f.rotation.z = Math.PI / 2; } const q = tube(r * 0.8, r * 0.8, w, c, x, y, z, g, 24); q.rotation.z = Math.PI / 2; const l = new T.CatmullRomCurve3([[x, y + 0.01, z + r * 0.8], [x, y - 0.05, z + r * 0.83], [x + 0.004, y - tail * 0.6, z + r * 0.7], [x - 0.004, y - tail, z + r * 0.86]].map(p => new T.Vector3(...p as [number, number, number]))).getPoints(12); mesh(band(l, new T.Vector3(1, 0, 0), w * 0.8, 0.022), c, 0, 0, 0, g); };
  { const g = add(new T.Group(), 2.36, 0, BACK); for (const s of [-1, 1]) box(0.05, 0.86, 0.13, m.oak, s * 0.42, 1.47, 0.065, g, 0.012); const set = [[m.red, m.cream, m.gold, m.rose], [m.blush, m.gold, m.red, m.deep]]; for (const [j, y] of [1.76, 1.36].entries()) { const rod = tube(0.012, 0.012, 0.84, m.gold, 0, y, 0.11, g, 10); rod.rotation.z = Math.PI / 2; set[j].forEach((c, i) => spoolOn(g, (i - 1.5) * 0.186, y, 0.11, c, [0.22, 0.17, 0.25, 0.19, 0.23, 0.16][(i + j * 2) % 6])); } }
  // toys, simple and round, like wooden ones
  const drum = (g: T.Object3D, x: number, y: number, z: number) => { tube(0.11, 0.11, 0.13, m.red, x, y + 0.085, z, g, 28); for (const k of [0.02, 0.15]) tube(0.117, 0.117, 0.028, m.cream, x, y + k, z, g, 28); tube(0.108, 0.108, 0.006, m.white, x, y + 0.167, z, g, 28); for (let i = 0; i < 9; i++) { const a = i * 0.7, l = box(0.006, 0.125, 0.006, m.gold, x + Math.sin(a) * 0.112, y + 0.085, z + Math.cos(a) * 0.112, g, 0.002); l.rotation.set(0, a, i % 2 ? 0.4 : -0.4); } };
  const rings = (g: T.Object3D, x: number, y: number, z: number) => { tube(0.095, 0.1, 0.022, m.oak, x, y + 0.011, z, g, 24); for (const [i, c] of [m.deep, m.red, m.rose, m.blush, m.cream].entries()) { const r = mesh(new T.TorusGeometry(0.066 - i * 0.0095, 0.024, 10, 26), c, x, y + 0.046 + i * 0.041, z, g); r.rotation.x = Math.PI / 2; } mesh(new T.SphereGeometry(0.028, 16, 12), m.gold, x, y + 0.262, z, g); };
  const blocks = (g: T.Object3D, x: number, y: number, z: number) => { for (const [dx, dy, c, t] of [[-0.062, 0, m.cream, 0.1], [0.062, 0, m.red, -0.12], [0, 0.112, m.gold, 0.2]] as const) box(0.11, 0.11, 0.11, c, x + dx, y + dy + 0.055, z, g, 0.012).rotation.y = t; };
  const horse = (g: T.Object3D, x: number, y: number, z: number, k = 1) => { const o = add(new T.Group(), x, y, z, g); o.scale.setScalar(k); for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(0.3, 0.012, 8, 26, 1.5), m.gold, 0, 0.31, s * 0.06, o); r.rotation.z = -Math.PI / 2 - 0.75; for (const q of [-1, 1]) { const l = box(0.026, 0.16, 0.026, m.cream, q * 0.085, 0.115, s * 0.045, o, 0.008); l.rotation.set(s * 0.12, 0, q * 0.18); } } const b = mesh(new T.CapsuleGeometry(0.062, 0.13, 8, 20), m.cream, 0, 0.225, 0, o); b.rotation.z = Math.PI / 2; const n = mesh(new T.CapsuleGeometry(0.036, 0.1, 8, 16), m.cream, 0.125, 0.31, 0, o); n.rotation.z = -0.55; const h = mesh(new T.CapsuleGeometry(0.031, 0.06, 8, 16), m.cream, 0.185, 0.36, 0, o); h.rotation.z = 1.05; box(0.1, 0.022, 0.13, m.red, -0.005, 0.287, 0, o, 0.01); for (let i = 0; i < 4; i++) mesh(new T.SphereGeometry(0.02, 10, 8), m.red, 0.145 - i * 0.022, 0.405 - i * 0.045, 0, o); const t = mesh(new T.CapsuleGeometry(0.018, 0.09, 6, 12), m.red, -0.145, 0.205, 0, o); t.rotation.z = -0.5; for (const s of [-1, 1]) mesh(new T.ConeGeometry(0.012, 0.035, 8), m.cream, 0.165, 0.405, s * 0.018, o); };
  const top = (g: T.Object3D, x: number, y: number, z: number) => { const o = add(new T.Group(), x, y, z, g); o.rotation.z = 0.22; mesh(new T.LatheGeometry([[0, 0], [0.012, 0.012], [0.09, 0.085], [0.094, 0.1], [0.03, 0.135], [0.012, 0.15], [0.012, 0.2], [0, 0.205]].map(p => new T.Vector2(p[0], p[1])), 28), m.red, 0, 0, 0, o); const r = mesh(new T.TorusGeometry(0.093, 0.007, 8, 30), m.gold, 0, 0.095, 0, o); r.rotation.x = Math.PI / 2; };
  const shelf = (g: T.Object3D, w: number, x: number, y: number) => { box(w, 0.032, 0.26, m.oak, x, y, 0.14, g, 0.008); for (const s of [-1, 1]) box(0.024, 0.13, 0.2, m.gold, x + s * (w / 2 - 0.12), y - 0.08, 0.12, g, 0.006); };
  { const g = add(new T.Group(), 0, 0, BACK), y = 2.5, on = y + 0.016; shelf(g, 1.0, -0.4, y); drum(g, -0.72, on, 0.14); blocks(g, -0.38, on, 0.14); rings(g, -0.06, on, 0.14); shelf(g, 1.0, 2.36, y); horse(g, 2.1, on, 0.14, 0.72); top(g, 2.43, on, 0.14); gift(g, 2.7, on, 0.14, 0.2, 0.17, 0.17, m.lines, m.cream, 0.15, 0.85); }
  await pause();

  // ---- the side walls, which are behind the pages, and the floor in front of the table
  { const g = add(new T.Group(), 2.6, 0, 0, left); box(3, 0.86, 0.44, m.cream, 0, 0.45, 0.24, g, 0.01); box(3.08, 0.045, 0.5, m.oak, 0, 0.9, 0.25, g, 0.012); for (let i = 0; i < 4; i++) { box(0.69, 0.68, 0.022, m.white, -1.11 + i * 0.74, 0.47, 0.465, g, 0.01); box(0.018, 0.14, 0.024, m.gold, -1.11 + i * 0.74 + (i % 2 ? -0.27 : 0.27), 0.52, 0.488, g, 0.006); } const y = 0.9225; horse(g, -1.02, y, 0.26, 1.15); gift(g, -0.4, y, 0.24, 0.34, 0.24, 0.28, m.dots, m.cream, 0.1); drum(g, 0.05, y, 0.26); gift(g, 0.48, y, 0.24, 0.26, 0.38, 0.24, m.starsCream, m.red, -0.1); rings(g, 0.88, y, 0.26); gift(g, 1.24, y, 0.24, 0.28, 0.2, 0.24, m.stars, m.gold, 0.12); shelf(g, 2.7, 0, 1.52); const on = 1.536; for (const [x, w, h, c, r] of [[-1.05, 0.26, 0.18, m.check, m.red], [-0.68, 0.2, 0.24, m.red, m.gold], [0.72, 0.24, 0.16, m.lines, m.cream]] as const) gift(g, x, on, 0.14, w, h, 0.19, c, r, 0.06); blocks(g, -0.18, on, 0.14); top(g, 0.28, on, 0.14); gift(g, 1.08, on, 0.14, 0.2, 0.22, 0.18, m.stripe, m.red, -0.08); }
  { // rolls of paper standing in open cubes, with boxes on top
    const g = add(new T.Group(), -2.4, 0, 0, right), CW = 0.5, all = [m.stripe, m.dots, m.starsCream, m.stars, m.check, m.lines, m.dotsRose]; box(2.6, 0.05, 0.46, m.oak, 0, 1.4, 0.24, g, 0.012); box(2.6, 0.06, 0.44, m.oak, 0, 0.12, 0.23, g, 0.01); box(2.52, 0.04, 0.42, m.oak, 0, 0.76, 0.23, g, 0.008); box(2.52, 1.3, 0.02, m.edge, 0, 0.75, 0.03, g, 0.004); for (let i = 0; i <= 5; i++) box(0.04, 1.3, 0.44, m.oak, -1.25 + i * CW, 0.75, 0.23, g, 0.008); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 5; k++) { const r = tube(0.047, 0.047, 0.4, all[(i * 3 + j * 2 + k) % 7], -1 + i * CW + (k < 3 ? (k - 1) * 0.105 : (k - 3.5) * 0.105), 0.2 + j * 0.635 + (k < 3 ? 0 : 0.09), 0.25, g, 14); r.rotation.x = Math.PI / 2; const c = tube(0.02, 0.02, 0.404, m.dark, r.position.x, r.position.y, 0.25, g, 10); c.rotation.x = Math.PI / 2; }
    gift(g, -0.95, 1.425, 0.24, 0.36, 0.26, 0.28, m.red, m.gold, 0.08); gift(g, 0.94, 1.425, 0.24, 0.3, 0.2, 0.26, m.starsCream, m.red, -0.1); gift(g, 0.52, 1.425, 0.24, 0.22, 0.3, 0.22, m.check, m.white, 0.1); for (const [i, c] of [m.red, m.cream, m.gold, m.rose].entries()) { for (const s of [0, 1]) tube(0.075, 0.075, 0.012, m.oak, -0.45 + i * 0.19, 1.431 + s * 0.094, 0.26, g, 22); tube(0.06, 0.06, 0.082, c, -0.45 + i * 0.19, 1.478, 0.26, g, 22); } }
  { const r = mesh(new T.CircleGeometry(1.55, 60), m.deep, 0.75, 0.006, 0.35); r.rotation.x = -Math.PI / 2; for (const [a, b, c, y] of [[1.36, 1.42, m.gold, 0.008], [0.62, 0.66, m.gold, 0.008], [0, 0.62, m.red, 0.007]] as const) { const q = mesh(new T.RingGeometry(a, b, 60), c, 0.75, y, 0.35); q.rotation.x = -Math.PI / 2; } }
  { const g = add(new T.Group(), -1.55, 0, -2.75); gift(g, 0, 0, 0, 0.66, 0.5, 0.58, m.red, m.gold, 0.14, 0); gift(g, 0.02, 0.5, 0, 0.46, 0.34, 0.42, m.starsCream, m.red, -0.12, 0.75); gift(g, 0.62, 0, 0.32, 0.38, 0.32, 0.36, m.check, m.white, 0.3); const b = add(new T.Group(), 3.15, 0, -2.75); tube(0.2, 0.165, 0.42, m.oak, 0, 0.21, 0, b, 26); for (const y of [0.05, 0.38]) tube(0.206 - (y < 0.2 ? 0.03 : 0), 0.202 - (y < 0.2 ? 0.03 : 0), 0.024, m.gold, 0, y, 0, b, 26); for (const [i, c] of [m.stripe, m.stars, m.dotsRose, m.dots, m.starsCream].entries()) { const a = i * 1.257, r = tube(0.045, 0.045, 0.82, c, Math.cos(a) * 0.09, 0.56 + (i % 3) * 0.05, Math.sin(a) * 0.09, b, 16); r.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); } }
  await pause();
  // three globes of milky glass hang from the ceiling
  const held: Lamp[] = [], hung = [[-1.35, -1.25], [TABLE.x, -1.75], [2.95, -1.2]]; hung.forEach(([x, z], i) => { tube(0.007, 0.007, 0.5, brass, x, H - 0.25, z, shiny, 8); tube(0.05, 0.05, 0.02, brass, x, H - 0.01, z, shiny, 20); mesh(new T.CylinderGeometry(0.035, 0.065, 0.05, 24, 1, true), brass, x, H - 0.51, z, shiny); const b = mesh(new T.SphereGeometry(0.125, 28, 20), m.globes[i], x, H - 0.63, z); b.castShadow = b.receiveShadow = false; held.push({ at: new T.Vector3(x, H - 0.82, z), power: 8, reach: 9 }); });
  held.push({ at: new T.Vector3(1.3, 2.4, 2.3), power: 4.5, reach: 7.5 }, { at: new T.Vector3(-1.6, 2.4, 2.3), power: 3.5, reach: 7.5 }); for (const [x, y, z, power, reach] of [[TABLE.x, 2.75, BACK + 0.4, 0.95, 3.2], [-0.6, 2.95, BACK + 0.4, 0.8, 2.8], [2.5, 2.95, BACK + 0.4, 0.8, 2.8], [-W + 0.4, 2.9, -0.8, 0.9, 3.2], [W - 0.4, 2.9, -0.8, 0.9, 3.2]]) held.push({ at: new T.Vector3(x, y, z), power, reach, cool: true });
  fuse(shiny);
  const night1 = { m: { value: roofs() }, n: { value: 1 } }, sky = add(new T.Mesh(new T.PlaneGeometry(3.6, 3.6), new T.ShaderMaterial({ vertexShader: SKY_V, fragmentShader: SKY_F, uniforms: night1 })), TABLE.x, 1.75, BACK - 1.1, scene); void sky;

  // ---- fairy lights: soft swags under the ceiling, all the way round what you can see
  const bulbs: number[] = [], phase: number[] = [], wire: T.Vector3[] = [], swag = (a: number[], b: number[], sag: number, n: number) => { const at = (k: number) => new T.Vector3(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(Math.PI * k) * sag, a[2] + (b[2] - a[2]) * k); for (let i = 0; i < 20; i++) wire.push(at(i / 20), at((i + 1) / 20)); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); bulbs.push(p.x, p.y - 0.022, p.z); phase.push((bulbs.length * 0.137) % 1); } };
  { const y = H - 0.2, z = BACK + 0.13; for (let i = 0; i < 5; i++) swag([-W + 0.1 + i * 1.56, y, z], [-W + 0.1 + (i + 1) * 1.56, y, z], 0.17, 9); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) swag([s * (W - 0.13), y, BACK + 0.1 + i * 1.6], [s * (W - 0.13), y, BACK + 0.1 + (i + 1) * 1.6], 0.17, 9); }
  scene.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(wire), new T.LineBasicMaterial({ color: '#6d4a30' })));
  const fairy = new T.ShaderMaterial({ vertexShader: BULB_V, fragmentShader: BULB_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, high: { value: 900 }, k: { value: 1 } } }), string = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(bulbs, 3)).setAttribute('phase', new T.Float32BufferAttribute(phase, 1)), fairy); scene.add(string);

  // ---- its light is worked out once: daylight, the three lamps, and the fairy lights as a group of their own
  const sun = new T.DirectionalLight('#fff', 1); sun.position.set(3.2, 6, -9); sun.target.position.set(0.5, 0, 0.2); root.updateMatrixWorld(true); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const charts: Chart[] = [], views = Object.values(SPOTS).map(s => new T.Vector3(...s.at as [number, number, number])); fuse(root, [], (part, place, split) => unwrap(part, place, split, charts, views)); await pause(); root.updateMatrixWorld(true);
  const solid: T.Mesh[] = []; root.traverse(o => { const x = o as T.Mesh; if (x.isMesh && (x.material as T.MeshStandardMaterial).isMeshStandardMaterial && x.geometry.attributes.uv1) solid.push(x); });
  const kept = await bake(gl, root, solid, charts, sun, held, small ? 1024 : 2048, small ? 32 : 60).catch(() => null), painted = glowing(kept, sun, held), swap = new Map<string, T.Material>();
  for (const x of solid) { const from = x.material as T.MeshStandardMaterial; if (!swap.has(from.uuid)) swap.set(from.uuid, painted.plain(from, !!kept, !small)); x.material = swap.get(from.uuid)!; }
  const on = { globes: [1, 1, 1], fairy: 1 }, halos = hung.map(([x, z], i) => [light(1.15, '#ffc98a', x, H - 0.63, z, scene, 0.4), i] as const); await pause();

  // ---- a tiny copy of the room for reflections, and the light on everything that moves
  const around = new T.Scene(); { const wall = (w: number, h: number, c: string, k: number, x: number, y: number, z: number) => { const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); p.position.set(x, y, z); p.lookAt(0, 0, 0); around.add(p); }; around.add(new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: '#8c7a62', side: T.BackSide }))); wall(12, 12, '#7a4b30', 0.8, 0, -3.4, 0); wall(12, 12, '#d8c4a0', 0.8, 0, 3.4, 0); wall(12, 2, '#6a1822', 0.8, 0, -2, -5.8); wall(1.6, 1.6, '#ffe0b0', 8, -2.6, 3, 1.8); wall(1.6, 1.6, '#ffe0b0', 8, 2.6, 3, 1.8); wall(0.7, 3.4, '#fff0d8', 5, -4.6, 0.6, 3); wall(1.6, 2, '#ffe9cc', 3, 0, 1.2, -5); await pause(); }
  const key = new T.DirectionalLight('#ffe0b8', 1), rim = new T.DirectionalLight('#ffd0a0', 1); key.position.set(-1.8, 3.2, 3); rim.position.set(1.6, 2.6, -3); for (const l of [key, rim]) { scene.add(l); scene.add(l.target); }

  const coat = coats(), bear = teddy(scene, glow, small, coat, { left: TABLE.x - 0.72, right: TABLE.x + 0.5, y: TOP + 0.002, z: TABLE.z + 0.27, size: 1.12, clear: TABLE.x + 0.29 }, says); await pause();
  const loco = train(scene, glow, small, coat, way, RAIL + 0.001, says), HOME: Record<string, number> = { door: way.back(TABLE.x + 0.08), start: way.back(TABLE.x + 0.08), ideas: way.left(-1.1), plan: way.right(-0.9) }; loco.look(HOME.start, true); await pause();
  // the gift that pops open
  const live = kit(scene, glow), mat = (color: string, roughness = 0.5, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness }), red = mat(RED), cream = mat(CREAM), gold = mat(GOLD, 0.3, 1), rose = mat(ROSE), blush = mat(BLUSH);
  const G = { x: TABLE.x + 0.29, z: TABLE.z - 0.2, w: 0.33, h: 0.23 }, present = add(new T.Group(), G.x, TOP, G.z, scene), lid = add(new T.Group(), 0, G.h, 0, present), surprise = add(new T.Group(), 0, 0.05, 0, present); present.rotation.y = -0.1;
  { const t = 0.008, w = G.w; for (const s of [-1, 1]) { live.box(w, G.h, t, cream, 0, G.h / 2, s * (w / 2 - t / 2), present, 0.003); live.box(t, G.h, w, cream, s * (w / 2 - t / 2), G.h / 2, 0, present, 0.003); live.box(0.045, G.h, 0.004, red, 0, G.h / 2, s * (w / 2 + 0.001), present, 0.001); live.box(0.004, G.h, 0.045, red, s * (w / 2 + 0.001), G.h / 2, 0, present, 0.001); } live.box(w - 0.02, 0.01, w - 0.02, rose, 0, 0.012, 0, present, 0.002);
    live.box(w + 0.03, 0.055, w + 0.03, cream, 0, 0.016, 0, lid, 0.006); live.box(0.047, 0.058, w + 0.036, red, 0, 0.017, 0, lid, 0.003); live.box(w + 0.036, 0.058, 0.047, red, 0, 0.017, 0, lid, 0.003); const b = bow(0.27, red, 0.33, small ? 8 : 12, 0.38); b.position.set(0, 0.052, 0.01); b.rotation.x = -0.62; lid.add(b);
    // inside: a small bear cub would be too much, so it is a gold star on a spring
    const coil = new T.CatmullRomCurve3(Array.from({ length: 85 }, (_, i) => new T.Vector3(Math.cos(i * 0.52) * 0.03, i / 84 * 0.2, Math.sin(i * 0.52) * 0.03))); live.mesh(new T.TubeGeometry(coil, small ? 70 : 120, 0.0045, 5), gold, 0, 0, 0, surprise); const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 0.038 : 0.082; s.lineTo(Math.cos(a) * q, Math.sin(a) * q); } live.mesh(new T.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.009, bevelSegments: 3 }).translate(0, 0, -0.008), mat('#e6b95a', 0.35), 0, 0.27, 0, surprise); tint(lid, coat); tint(surprise, coat); tint(present, coat, [lid, surprise]); surprise.visible = false; }
  const CONF = small ? 22 : 44, bits = new T.InstancedMesh(new T.PlaneGeometry(0.02, 0.012), new T.MeshBasicMaterial({ side: T.DoubleSide }), CONF), bit = Array.from({ length: CONF }, (_, i) => ({ p: new T.Vector3(), v: new T.Vector3(), r: new T.Euler(), c: new T.Color([RED, CREAM, '#e2b75e', ROSE, BLUSH][i % 5]) })), puppet = new T.Object3D(); bit.forEach((b, i) => bits.setColorAt(i, b.c)); bits.frustumCulled = false; bits.visible = false; scene.add(bits);
  const shades = [[G.x, G.z, 0.62]].map(([x, z, s]) => { const q = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ color: '#1c0806', map: glow, transparent: true, opacity: 0.6, depthWrite: false })); q.rotation.x = -Math.PI / 2; add(q, x, TOP + 0.003, z, scene); return q; });
  // the shop bell, on a curled bracket beside the window
  const B = { x: 1.79, y: 1.78, z: BACK + 0.2 }, bell = add(new T.Group(), B.x, B.y, B.z, scene); { const arm = add(new T.Group(), B.x, B.y, BACK, scene), c = new T.CatmullRomCurve3([[0, -0.12, 0.01], [0, 0.0, 0.03], [0, 0.06, 0.1], [0, 0.055, 0.18], [0, 0.0, 0.2]].map(p => new T.Vector3(...p as [number, number, number]))); live.mesh(new T.TubeGeometry(c, 24, 0.0075, 8), gold, 0, 0, 0, arm); live.tube(0.028, 0.028, 0.012, gold, 0, -0.1, 0.008, arm, 18).rotation.x = Math.PI / 2; tint(arm, coat); live.mesh(new T.LatheGeometry([[0, -0.01], [0.018, -0.012], [0.032, -0.03], [0.04, -0.075], [0.052, -0.108], [0.068, -0.122], [0.066, -0.128], [0.048, -0.112], [0.036, -0.08], [0.026, -0.034], [0, -0.02]].map(p => new T.Vector2(p[0], p[1])), 32), gold, 0, 0, 0, bell); live.mesh(new T.SphereGeometry(0.014, 14, 10), gold, 0, -0.128, 0, bell); const k = bow(0.13, red, 0.34, 8, 0.44); k.position.set(0, -0.002, 0.022); bell.add(k); tint(bell, coat); }
  // the spool that unrolls along the front of the table
  const S = { x: TABLE.x + 1.04, z: TABLE.z + 0.3, r: 0.125 }, spool = add(new T.Group(), S.x, TOP + S.r + 0.012, S.z, scene), N = 56, line = Array.from({ length: N }, () => new T.Vector3()), across = new T.Vector3(0, 0, 1), satin = new T.MeshStandardMaterial({ color: '#a8293a', roughness: 0.34, metalness: 0.05 });
  { for (const z of [-0.043, 0.043]) { const d = live.tube(S.r, S.r, 0.011, cream, 0, 0, z, spool, 36); d.rotation.x = Math.PI / 2; const q = live.mesh(new T.TorusGeometry(S.r * 0.97, 0.004, 6, 40), gold, 0, 0, z + Math.sign(z) * 0.005, spool); void q; } const w = live.tube(S.r * 0.78, S.r * 0.78, 0.076, red, 0, 0, 0, spool, 36); w.rotation.x = Math.PI / 2; const c = live.tube(0.026, 0.026, 0.104, gold, 0, 0, 0, spool, 20); c.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const a = i * 1.257; const o = live.tube(0.013, 0.013, 0.1, blush, Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0, spool, 14); o.rotation.x = Math.PI / 2; } tint(spool, coat); }
  const shadeSpool = new T.Mesh(new T.PlaneGeometry(0.34, 0.2), shades[0].material); shadeSpool.rotation.x = -Math.PI / 2; add(shadeSpool, S.x, TOP + 0.003, S.z, scene);
  /** The ribbon leaves the top of the spool, falls to the table, runs along it, and ends in a curl. */
  const runOut = (len: number, wave: number) => { const r = S.r * 0.79, y0 = TOP + S.r + 0.012; for (let i = 0; i < N; i++) { const u = i / (N - 1), q = line[i]; if (u < 0.3) { const a = Math.PI / 2 + u / 0.3 * 1.75; q.set(S.x + Math.cos(a) * r, y0 + Math.sin(a) * r, S.z); } else { const a0 = Math.PI / 2 + 1.75, x0 = S.x + Math.cos(a0) * r, h0 = y0 + Math.sin(a0) * r, k = (u - 0.3) / 0.7, flat = len * Math.min(1, k / 0.72), drop = Math.exp(-flat * 26); let x = x0 - flat, y = TOP + 0.006 + (h0 - TOP - 0.006) * drop + Math.sin(k * 15 + wave) * 0.004 * wave; if (k > 0.72) { const c = (k - 0.72) / 0.28, a = c * 5.4, cr = 0.036 * (1 - c * 0.45); x -= Math.sin(a) * cr; y += (1 - Math.cos(a)) * cr; } q.set(x, y, S.z); } } }; runOut(0.1, 0); const strip = band(line, across, 0.066, 0.016), tongue = new T.Mesh(strip, satin); tongue.frustumCulled = false; scene.add(tongue);

  // ---- light
  let night = 1, first = true, since = 99, warm = 1; const mix = (a: number, b: number) => a + (b - a) * night, c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, a: string, b: string) => c.copy(c1.set(a)).lerp(c2.set(b), night), look = new T.Vector3(), ray = new T.Vector3();
  function paintAll() {
    const u = painted.u; warm = (on.globes[0] + on.globes[1] + on.globes[2]) / 3; const dimmed = mix(0.3, 0.68), low = 1 - dimmed * (1 - warm);
    blend(u.sunC.value, '#fff0d4', '#8fa3d8').multiplyScalar(mix(3.1, 0.28)); blend(u.skyC.value, '#fbf3e6', '#a08c86').multiplyScalar(mix(3.15, 0.6) * low); blend(u.landC.value, '#e2c3a0', '#8f6048').multiplyScalar(mix(1.5, 0.85) * low); blend(u.airC.value, '#fbeedb', '#b98f78').multiplyScalar(mix(0.4, 0.17) * low);
    u.lampC.value.set('#ffcf9c').multiplyScalar(mix(0.5, 1.05) * warm); u.coolC.value.set('#ffab62').multiplyScalar(mix(0.3, 1.5) * on.fairy); u.hot.value.set(TABLE.x, 2, TABLE.z, 0);
    night1.n.value = night; m.globes.forEach((b, i) => b.color.set('#ffcf8c').multiplyScalar(mix(0.95, 0.4) + mix(0.35, 0.95) * on.globes[i])); fairy.uniforms.k.value = mix(0.75, 1.1) * on.fairy; for (const [s, i] of halos) s.material.opacity = 0.42 * on.globes[i] * mix(0.25, 1);
    scene.environmentIntensity = mix(0.98, 0.5) * (1 - (dimmed + 0.1) * (1 - warm)); key.intensity = mix(1.7, 1.25) * (0.35 + 0.65 * warm); blend(rim.color, '#e8f0ff', '#ffc890'); rim.intensity = mix(1.5, 1.1) * (0.4 + 0.6 * warm); bear.light(night); loco.light(night, warm); for (const s of shades) s.material.opacity = mix(0.5, 0.7);
  }
  /** After the glow in the doorway has cleared, the lamps come on one by one, and then the fairy lights. */
  const START = 1.1, order = (t: number) => { const up = (at: number, long = 0.4) => { const k = Math.max(0, Math.min(1, (t - START - at) / long)); return k * k * (3 - 2 * k); }; on.globes = [up(0), up(0.3), up(0.6)]; on.fairy = up(0.95, 0.9); };

  // ---- the things you can press
  let pop = -1, open = 0, ring = 99, reel = -1, out = 0, shown = 0.1; const soft = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const POP = 4.4, REEL = 4.6, wasted = new T.Vector2();
  function things(dt: number, time: number) {
    if (pop >= 0) { pop += dt; const up = soft(pop / 0.32), down = soft((pop - POP + 0.7) / 0.6); open = up * (1 - down); const lift = Math.min(1, pop / 0.5), spring = 1 + Math.exp(-pop * 2.6) * Math.sin(pop * 17) * 0.38; lid.position.set(open * 0.03, G.h + open * (0.1 + 0.1 * Math.sin(Math.PI * lift)), -open * 0.255); lid.rotation.x = -open * 1.16; surprise.visible = open > 0.02; surprise.scale.set(1, Math.max(0.05, open * spring), 1); surprise.position.y = 0.03; surprise.rotation.y = Math.sin(pop * 2.3) * 0.5; surprise.rotation.z = Math.sin(pop * 9) * 0.1 * Math.exp(-pop * 0.9);
      if (pop < 3) { bits.visible = true; bit.forEach((b, i) => { b.v.y -= dt * 1.5; b.v.multiplyScalar(1 - dt * 1.5); b.p.addScaledVector(b.v, dt); const floor = Math.max(0, b.p.y); b.p.y = floor; b.r.x += dt * (4 + i % 5); b.r.y += dt * (3 + i % 4); puppet.position.copy(b.p); puppet.rotation.copy(b.r); puppet.scale.setScalar(soft((2.9 - pop) / 0.7)); puppet.updateMatrix(); bits.setMatrixAt(i, puppet.matrix); }); bits.instanceMatrix.needsUpdate = true; } else bits.visible = false;
      if (pop > POP) { pop = -1; lid.position.set(0, G.h, 0); lid.rotation.x = 0; surprise.visible = false; } }
    if (ring < 5) { ring += dt; const k = Math.exp(-ring * 0.95); bell.rotation.z = Math.sin(ring * 9.5) * 0.42 * k; bell.rotation.x = Math.sin(ring * 7.1) * 0.07 * k; } else bell.rotation.z = Math.sin(time * 0.8) * 0.012;
    if (reel >= 0) { reel += dt; const k = reel < 1.5 ? soft(reel / 1.5) : reel < REEL - 1.3 ? 1 : 1 - soft((reel - REEL + 1.3) / 1.3); out = 0.1 + k * 1.5; if (Math.abs(out - shown) > 1e-4) { spool.rotation.z += (out - shown) / (S.r * 0.79); shown = out; runOut(out, Math.sin(Math.min(1, reel / 1.6) * Math.PI)); lay(strip, line, across, 0.066, 0.016); } if (reel > REEL) reel = -1; }
  }
  function burst() { bit.forEach((b, i) => { const a = Math.random() * 6.283, r = 0.12 + Math.random() * 0.42; b.p.set(0, 0, 0); b.v.set(Math.cos(a) * r, 0.75 + Math.random() * 0.75, Math.sin(a) * r * 0.7 + 0.1); b.r.set(i, i * 2, i * 3); }); bits.position.set(G.x, TOP + G.h, G.z); }

  let at = 'start'; const lookAt = (): string => { let best = 'start', far = 1e9; for (const [id, s] of Object.entries(SPOTS)) for (const p of [s.at, s.tallAt]) if (p) { const d = (eye.position.x - p[0]) ** 2 + (eye.position.z - p[2]) ** 2; if (d < far) { far = d; best = id; } } return best; };
  function step(dt: number, time: number, n: number) {
    const still = quiet(); let paint = first || n !== night; night = n; first = false; gl.getDrawingBufferSize(wasted); fairy.uniforms.high.value = wasted.y;
    if (since < 5) { since = still ? 9 : since + dt; order(since); paint = true; }
    const spot = lookAt(); if (spot !== at) { at = spot; loco.look(HOME[spot], still); }
    if (still && loco.more()) { loco.finish(); seen(loco.count()); } if (paint) paintAll(); if (still) { bear.still(); loco.still(); bear.box(parts.bear.box); return; }
    fairy.uniforms.t.value = time % 1000; const ready = since > START + 1.6; if (mouse.on) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); look.copy(eye.position).addScaledVector(ray, Math.max(0.5, (eye.position.z - TABLE.z - 1) / Math.max(0.2, -ray.z))); }
    bear.step(dt, eye.position, mouse.on ? look : null, ready); const was = loco.count(); loco.step(dt, ready); if (loco.count() !== was) seen(loco.count()); things(dt, time); bear.box(parts.bear.box);
    if (!small) { const h = painted.u.hand.value, to = mouse.on ? 1.9 * (0.35 + 0.65 * night) : 0; h.w += (to - h.w) * Math.min(1, dt * 5); if (mouse.on) h.set(eye.position.x + ray.x * 3.3, eye.position.y + ray.y * 3.3, eye.position.z + ray.z * 3.3, h.w); }
  }
  const boxAt = (x: number, y: number, z: number, w: number, h: number, d: number) => new T.Box3(new T.Vector3(x - w / 2, y - h / 2, z - d / 2), new T.Vector3(x + w / 2, y + h / 2, z + d / 2)), parts: Record<Press, { box: T.Box3; tag: T.Vector3 }> = { bear: { box: new T.Box3(), tag: new T.Vector3() }, gift: { box: boxAt(G.x, TOP + 0.18, G.z, 0.4, 0.4, 0.4), tag: new T.Vector3() }, bell: { box: boxAt(B.x, B.y - 0.05, B.z, 0.26, 0.3, 0.26), tag: new T.Vector3() }, spool: { box: boxAt(S.x, TOP + 0.15, S.z, 0.32, 0.32, 0.2), tag: new T.Vector3() } }; bear.box(parts.bear.box);
  const room: RibbonRoom = {
    parts(n, before) { loco.set(n, before); if (quiet()) loco.finish(); wake(); }, choose() {},
    poke(id) {
      if (id === 'bear') { if (quiet()) says('bear'); else bear.poke(); } else if (id === 'gift') { if (pop < 0) { says('pop'); if (!quiet()) { pop = 0; burst(); } } } else if (id === 'bell') { ring = 0; says('bell'); } else if (id === 'spool') { if (reel < 0) { says('spool'); if (!quiet()) reel = 0; } } else return false; wake(); return true;
    },
  };
  return {
    scene, spots: SPOTS, far: 40, around, stale: true, plain: true, parts, room, step, kept: kept ? [kept] : [],
    light(n) { if (n !== night || first) { night = n; first = false; paintAll(); } return mix(1, 1.12); },
    busy: () => since < 5 || pop >= 0 || reel >= 0, rests: () => true, arrive() { if (!quiet()) { since = 0; order(0); paintAll(); } },
  };
}
