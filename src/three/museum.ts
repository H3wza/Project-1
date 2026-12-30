// The museum: one warm room under a glass roof. It fills up as projects are finished. Every project has a frame on the wall and its model on a stand,
// and what is still being made waits on the workbench in the corner. Sizes are in metres.
import * as T from 'three';
import { bake, glowing, unwrap, type Chart, type Lamp } from './bake';
import type { Env, Spot, World } from './engine';
import { fuse, kit, std } from './kit';
import { statue } from './model';
import { board, card, dice, halo, pause, runner, wood } from './textures';

const W = 4.5, D = 5.4, H = 4, PIC = [1.2, 0.78], TOP = 0.98;
/** Where each project goes: x, z and the way it faces. The first one hangs in the middle of the back wall, in view from the door. */
const BAYS = [[0, -D, 0], [-2.75, -D, 0], [-W, -3.1, 1], [W, -1.75, -1], [-W, -0.9, 1], [W, 0.45, -1], [-W, 1.3, 1], [W, 2.65, -1], [-W, 3.5, 1]].map(([x, z, side]) => ({ x, z, turn: side * Math.PI / 2, nx: side, nz: side ? 0 : 1 }));
const ROOM = BAYS.length;
const BENCH = { x: 2.85, z: -D + 0.5 };
export type MuseumSpot = 'hall' | 'plan' | 'work' | `p${number}`;
const SPOTS: Record<string, Spot> = {
  door: { at: [0, 1.7, D - 0.2], to: [0, 1.6, -D], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.46] },
  hall: { at: [0, 1.95, D - 0.75], to: [0, 1.52, -D], fov: 48, wide: [0.5, 0.45], tall: [0.5, 0.42] },
  plan: { at: [-1.6, 1.9, 2.4], to: [3.4, 1.7, -3.4], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  work: { at: [1.9, 1.75, -1.5], to: [BENCH.x, 1.35, -D], fov: 42, wide: [0.62, 0.48], tall: [0.5, 0.28] },
  ...Object.fromEntries(BAYS.map((b, i) => [`p${i}`, { at: [b.x + b.nx * 3.7, 1.72, b.z + b.nz * 3.7], to: [b.x, 1.5, b.z], fov: 41, wide: [0.62, 0.48], tall: [0.5, 0.27] }])),
};

/** A finished project, ready to be put on show. */
export interface Piece { id: string; title: string; day: string; picture: HTMLCanvasElement | HTMLImageElement | null; pic: string; best: boolean; /** It waits out of sight until the page asks for its entrance. */ fresh?: boolean }
/** What the pages can ask of the museum. */
export interface Museum {
  /** Puts these projects on show, oldest first, and takes everything else down and out of memory. */
  show(pieces: Piece[], making: { id: string; pic: string }[]): Promise<void>;
  level(title: string, points: number, share: number): void;
  /** The newest project comes down onto its stand. */
  cheer(id: string): void;
  /** The cat likes to be stroked. */
  pet(): void;
}

export async function createMuseum({ gl, small, quiet, mouse, eye, warm }: Env, wake: () => void): Promise<World & { museum: Museum }> {
  await pause();
  const root = new T.Group(), scene = new T.Scene(), glow = halo(), { add, mesh, box, tube } = kit(root, glow); scene.add(root);
  const boards = wood(14, '#c08c58', '#7a4c2a', 7, 3, 3.4); await pause();
  const timber = wood(9, '#a87447', '#6b4224', 1, 0.5, 0.5); await pause();
  const cloth = runner(); await pause();
  const m = {
    floor: std({ map: boards.map }), oak: std({ map: timber.map }), dark: std({ color: '#6b4428' }), panel: std({ color: '#8f5f38' }), wall: std({ color: '#dcbb92' }), cream: std({ color: '#efe2c8' }), ceil: std({ color: '#e6d6b8' }), stone: std({ color: '#cfc4ae' }),
    rug: std({ map: cloth }), green: std({ color: '#3f6b50' }), clay: std({ color: '#b2613d' }), iron: std({ color: '#2a2523' }), brass: std({ color: '#c99a4b' }), leather: std({ color: '#7d3423' }), steel: std({ color: '#aeb2b1' }),
    lamp: new T.MeshBasicMaterial({ color: '#ffd596' }), sky: new T.MeshBasicMaterial({ color: '#9cc6e0', fog: false }),
  };
  // ---- the room itself
  const wide = (w: number, d: number, mat: T.Material, x: number, y: number, z: number, down = false, k = 0) => { const g = new T.PlaneGeometry(w, d); if (k) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w * k, uv.getY(i) * d * k); } const p = mesh(g, mat, x, y, z); p.rotation.x = down ? Math.PI / 2 : -Math.PI / 2; return p; };
  wide(W * 2, D * 2, m.floor, 0, 0, 0);
  const GX = 1.7, GZ = [-3.2, 1.8]; // the opening for the glass roof
  for (const [x0, x1, z0, z1] of [[-W, W, -D, GZ[0]], [-W, W, GZ[1], D], [-W, -GX, GZ[0], GZ[1]], [GX, W, GZ[0], GZ[1]]]) { wide(x1 - x0, z1 - z0, m.ceil, (x0 + x1) / 2, H, (z0 + z1) / 2, true); const lid = wide(x1 - x0 + 0.6, z1 - z0 + 0.6, m.dark, (x0 + x1) / 2 + (x1 === -GX ? -0.3 : x0 === GX ? 0.3 : 0), H + 0.5, (z0 + z1) / 2 + (z1 === GZ[0] ? -0.3 : z0 === GZ[1] ? 0.3 : 0)); lid.castShadow = true; }
  for (const s of [-1, 1]) { box(0.1, 0.55, GZ[1] - GZ[0], m.cream, s * GX, H + 0.24, (GZ[0] + GZ[1]) / 2); box(GX * 2 + 0.1, 0.55, 0.1, m.cream, 0, H + 0.24, s < 0 ? GZ[0] : GZ[1]); }
  for (let i = 1; i < 5; i++) box(GX * 2, 0.07, 0.06, m.iron, 0, H + 0.47, GZ[0] + (GZ[1] - GZ[0]) * i / 5); for (const x of [-0.57, 0.57]) box(0.06, 0.07, GZ[1] - GZ[0], m.iron, x, H + 0.47, (GZ[0] + GZ[1]) / 2);
  const side = (w: number, x: number, z: number, turn: number) => {
    const g = add(new T.Group(), x, 0, z); g.rotation.y = turn; mesh(new T.PlaneGeometry(w, H - 0.98), m.wall, 0, 0.98 + (H - 0.98) / 2, 0, g); box(w, 0.98, 0.05, m.panel, 0, 0.49, 0, g, 0.005); box(w, 0.07, 0.12, m.dark, 0, 0.99, 0.02, g); box(w, 0.16, 0.09, m.dark, 0, 0.08, 0.02, g); box(w, 0.2, 0.16, m.cream, 0, H - 0.1, 0.05, g, 0.03); box(w, 0.06, 0.07, m.cream, 0, H - 0.36, 0.02, g);
    const n = Math.round(w / 0.9), k = w / n; for (let i = 0; i < n; i++) { const px = -w / 2 + k * (i + 0.5); for (const [a, b, c, d] of [[k - 0.2, 0.025, 0, 0.82], [k - 0.2, 0.025, 0, 0.24], [0.025, 0.6, -(k - 0.2) / 2, 0.53], [0.025, 0.6, (k - 0.2) / 2, 0.53]]) box(a, b, 0.03, m.dark, px + c, d, 0.03, g, 0.004); }
    return g;
  };
  side(W * 2, 0, -D, 0); side(D * 2, -W, 0, Math.PI / 2); side(D * 2, W, 0, -Math.PI / 2); side(W * 2, 0, D, Math.PI);
  for (const s of [-1, 1]) { box(0.34, H, 0.2, m.cream, s * 1.42, H / 2, D - 0.08); box(0.95, 2.6, 0.08, m.oak, s * 0.5, 1.3, D - 0.05); }
  await pause();
  // ---- things that always stand here
  wide(1.7, 5.2, m.rug, 0, 0.012, -0.6);
  const seat = add(new T.Group(), 0, 0, 0.35); box(1.7, 0.12, 0.5, m.leather, 0, 0.44, 0, seat, 0.05); box(1.66, 0.07, 0.46, m.dark, 0, 0.35, 0, seat); for (const x of [-0.72, 0.72]) for (const z of [-0.17, 0.17]) box(0.07, 0.32, 0.07, m.dark, x, 0.16, z, seat);
  const plant = (x: number, z: number) => { const g = add(new T.Group(), x, 0, z); tube(0.23, 0.17, 0.42, m.clay, 0, 0.21, 0, g, 18); tube(0.03, 0.04, 0.7, m.dark, 0, 0.7, 0, g, 8); for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 9, o = mesh(new T.IcosahedronGeometry(0.2 - k * 0.07, 1), m.green, Math.cos(a) * 0.17 * (1 - k * 0.6), 1.02 + k * 0.46, Math.sin(a) * 0.17 * (1 - k * 0.6), g); o.rotation.y = i; } }; plant(-W + 0.42, -D + 0.42); plant(W - 0.42, 4.6); plant(-1.42, -D + 0.36);
  { // the workbench in the corner, with its tools on a board
    const g = add(new T.Group(), BENCH.x, 0, BENCH.z); box(2.3, 0.09, 0.78, m.oak, 0, 0.88, 0, g, 0.015); for (const x of [-1.02, 1.02]) for (const z of [-0.29, 0.29]) box(0.09, 0.84, 0.09, m.dark, x, 0.42, z, g); box(2.05, 0.06, 0.55, m.dark, 0, 0.26, 0, g); box(0.5, 0.34, 0.4, m.clay, -0.6, 0.46, 0, g); box(0.62, 0.22, 0.42, m.cream, 0.45, 0.4, 0, g);
    const back = add(new T.Group(), 0, 1.72, -0.42, g); box(2.1, 0.92, 0.05, m.dark, 0, 0, 0, back); for (const [x, y] of [[-0.8, 0.12], [-0.45, 0.12]]) { box(0.05, 0.44, 0.04, m.oak, x, y - 0.14, 0.06, back); box(0.2, 0.08, 0.07, m.steel, x, y + 0.1, 0.06, back); } const saw = box(0.5, 0.15, 0.02, m.steel, 0.12, -0.02, 0.06, back); saw.rotation.z = -0.12; box(0.14, 0.18, 0.05, m.oak, -0.16, 0.02, 0.06, back); box(0.6, 0.045, 0.02, m.brass, 0.12, -0.28, 0.05, back); for (let i = 0; i < 4; i++) { tube(0.018, 0.018, 0.14, m.clay, 0.6 + i * 0.12, 0.08, 0.06, back, 8); tube(0.008, 0.008, 0.16, m.steel, 0.6 + i * 0.12, -0.06, 0.06, back, 6); }
    tube(0.09, 0.08, 0.16, m.green, 0.98, 1.0, 0.16, g, 14); for (const [i, c] of [m.brass, m.leather, m.oak].entries()) { const p = tube(0.01, 0.01, 0.24, c, 0.95 + i * 0.03, 1.14, 0.16, g, 6); p.rotation.z = (i - 1) * 0.16; } box(0.36, 0.02, 0.08, m.brass, -0.9, 0.935, 0.22, g).rotation.y = 0.4;
  }
  // three hanging lamps
  const held: Lamp[] = []; for (const [x, z] of [[-2.7, -2.5], [2.7, -2.5], [-2.7, 1.9], [2.7, 1.9]]) { tube(0.008, 0.008, 0.75, m.iron, x, H - 0.38, z, root, 6); mesh(new T.ConeGeometry(0.26, 0.2, 24, 1, true), m.brass, x, H - 0.82, z).castShadow = false; const b = mesh(new T.SphereGeometry(0.09, 16, 12), m.lamp, x, H - 0.93, z); b.castShadow = false; held.push({ at: new T.Vector3(x, H - 1.05, z), power: 7.5, reach: 9 }); }
  held.push({ at: new T.Vector3(0, 3.05, -D + 1.3), power: 4.4, reach: 6 });
  const above = mesh(new T.PlaneGeometry(60, 60), m.sky, 0, 7, -8); above.rotation.x = Math.PI / 2; above.castShadow = false; above.removeFromParent(); scene.add(above);
  const dots: number[] = [], roll = dice(12); for (let i = 0; i < 150; i++) dots.push((roll() - 0.5) * 16, 6.9, 3 - roll() * 22); const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(dots, 3)), new T.PointsMaterial({ map: glow, color: '#fff', size: 0.14, transparent: true, opacity: 0, depthWrite: false })); scene.add(stars);
  const cat = add(new T.Group(), -0.42, 0.5, 0.33); { const fur = std({ color: '#c47a3a' }), pale = std({ color: '#f1e4d0' }); mesh(new T.SphereGeometry(0.2, 22, 14), fur, 0, 0.08, 0, cat).scale.set(1.15, 0.62, 0.88); mesh(new T.SphereGeometry(0.1, 18, 12), fur, 0.19, 0.09, 0.09, cat).scale.set(1, 0.85, 1); for (const s of [-1, 1]) mesh(new T.ConeGeometry(0.035, 0.07, 4), fur, 0.2 + s * 0.05, 0.18, 0.08, cat); mesh(new T.SphereGeometry(0.03, 10, 8), pale, 0.235, 0.065, 0.165, cat); const tail = mesh(new T.TorusGeometry(0.2, 0.035, 8, 22, 3.6), fur, 0, 0.05, 0.02, cat); tail.rotation.set(Math.PI / 2, 0, -0.4); }

  // ---- its light is worked out once: what comes through the glass roof, and the lamps
  const sun = new T.DirectionalLight('#fff', 1); sun.position.set(3.4, 10, 1.6); sun.target.position.set(0, 0, -0.9); root.updateMatrixWorld(true); sun.updateMatrixWorld(); sun.target.updateMatrixWorld();
  const charts: Chart[] = [], views = Object.values(SPOTS).map(s => new T.Vector3(...s.at as [number, number, number])); fuse(root, [cat], (part, place, split) => unwrap(part, place, split, charts, views)); fuse(cat); await pause(); root.updateMatrixWorld(true);
  const solid: T.Mesh[] = [], loose: T.Mesh[] = []; root.traverse(o => { const x = o as T.Mesh; if (!x.isMesh || !(x.material as T.MeshStandardMaterial).isMeshStandardMaterial) return; (x.geometry.attributes.uv1 ? solid : loose).push(x); });
  const kept = await bake(gl, root, solid, charts, sun, held, small ? 1024 : 1536, small ? 32 : 60).catch(() => null), painted = glowing(kept, sun, held), swap = new Map<string, T.Material>();
  const plain = (from: T.MeshStandardMaterial, flat = false) => { const key = from.uuid + flat; if (!swap.has(key)) swap.set(key, painted.plain(from, flat && !!kept, !small)); return swap.get(key)!; };
  for (const x of solid) x.material = plain(x.material as T.MeshStandardMaterial, true); for (const x of loose) x.material = plain(x.material as T.MeshStandardMaterial);

  // ---- the places for projects. They are shown as they are needed.
  const wood1 = plain(m.dark), wood2 = plain(m.oak), brass = plain(m.brass), gold = plain(std({ color: '#f0bd4e' })), mat = plain(m.cream), shade = new T.MeshBasicMaterial({ map: glow, color: '#1c0d05', transparent: true, opacity: 0.55, depthWrite: false });
  const paper = (t: T.Texture | null = null) => painted.plain(std({ color: '#fff', map: t }), false, false);
  const blob = (w: number, d: number, x: number, z: number, to: T.Object3D) => { const p = new T.Mesh(new T.PlaneGeometry(w, d), shade); p.rotation.x = -Math.PI / 2; add(p, x, 0.02, z, to); };
  const F = [PIC[0] + 0.16, PIC[1] + 0.16], blank = new T.Color('#8a6f55');
  const bays = BAYS.map(b => {
    const g = add(new T.Group(), b.x, 0, b.z, scene); g.rotation.y = b.turn;
    const hung = add(new T.Group(), 0, 2.02, 0.05, g), k = kit(hung, glow); for (const s of [-1, 1]) { k.box(0.09, F[1] + 0.09, 0.07, wood1, s * F[0] / 2, 0, 0.02, hung, 0.015); k.box(F[0] + 0.09, 0.09, 0.07, wood1, 0, s * F[1] / 2, 0.02, hung, 0.015); } k.box(F[0], F[1], 0.02, mat, 0, 0, 0, hung, 0.002); k.tube(0.02, 0.02, 0.5, brass, 0, F[1] / 2 + 0.17, 0.16, hung, 10).rotation.z = Math.PI / 2; k.box(0.02, 0.02, 0.16, brass, 0, F[1] / 2 + 0.17, 0.08, hung);
    const art = paper(), show = add(new T.Mesh(new T.PlaneGeometry(PIC[0], PIC[1]), art), 0, 0, 0.014, hung); fuse(hung, [show]);
    const beam = add(new T.Mesh(new T.PlaneGeometry(2.3, 2.2), new T.MeshBasicMaterial({ map: glow, color: '#ffb562', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })), 0, 2.1, 0.034, g);
    const stand = add(new T.Group(), 0, 0, 0.98, g), q = kit(stand, glow); q.box(0.62, 0.07, 0.5, wood1, 0, 0.035, 0, stand); q.box(0.5, TOP - 0.12, 0.38, wood2, 0, TOP / 2, 0, stand); q.box(0.62, 0.05, 0.5, wood1, 0, TOP - 0.025, 0, stand); fuse(stand); const tops = stand.children.filter(o => (o as T.Mesh).isMesh) as T.Mesh[]; blob(1.15, 0.95, 0, 0, stand);
    const label = paper(), tag = add(new T.Mesh(new T.PlaneGeometry(0.46, 0.23), label), 0, 0.66, 0.194, stand), hold = add(new T.Group(), 0, TOP, 0, stand);
    return { g, hung, art, beam, stand, tops, was: tops.map(t => t.material as T.Material), label, tag, hold, id: '', fall: 1 };
  });
  const rope = add(new T.Group(), 0, 0, 0, scene); { const k = kit(rope, glow); for (const s of [-1, 1]) for (const z of [0.55, 1.62]) { k.tube(0.022, 0.022, 0.72, brass, s * 0.72, 0.36, z, rope, 10); k.tube(0.09, 0.1, 0.03, brass, s * 0.72, 0.015, z, rope, 16); k.mesh(new T.SphereGeometry(0.038, 12, 8), brass, s * 0.72, 0.74, z, rope); } const line = (a: T.Vector3, b: T.Vector3) => { const mid = a.clone().add(b).multiplyScalar(0.5); mid.y -= 0.24; k.mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(a, mid, b), 16, 0.017, 7), plain(m.leather), 0, 0, 0, rope); }; for (const s of [-1, 1]) line(new T.Vector3(s * 0.72, 0.68, 0.55), new T.Vector3(s * 0.72, 0.68, 1.62)); fuse(rope); rope.visible = false; }
  const over = paper(board('', '', 0)), sign = add(new T.Mesh(new T.PlaneGeometry(1.9, 0.594), over), 0, 3.12, -D + 0.075, scene); { const k = kit(sign, glow); k.box(2, 0.69, 0.05, wood1, 0, 0, -0.035, sign); }
  const corner = paper(card('Currently in progress', '')), note = add(new T.Mesh(new T.PlaneGeometry(1.1, 0.275), corner), BENCH.x, 2.42, -D + 0.075, scene); kit(note, glow).box(1.18, 0.35, 0.04, wood1, 0, 0, -0.028, note);
  const works = [-0.42, 0.36].map((x, i) => ({ hold: add(new T.Group(), BENCH.x + x, 0.93, BENCH.z + 0.08 + i * 0.03, scene), id: '' }));
  await pause();

  // ---- light
  let night = 1, first = true, near = '', shown = 0; const mix = (a: number, b: number) => a + (b - a) * night, c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, a: string, b: string) => c.copy(c1.set(a)).lerp(c2.set(b), night);
  function paintAll() {
    const u = painted.u; blend(u.sunC.value, '#fff0d2', '#9db4e6').multiplyScalar(mix(2.6, 0.25)); blend(u.skyC.value, '#f2f0ea', '#8d93a8').multiplyScalar(mix(3.4, 0.9)); blend(u.landC.value, '#d9b78e', '#a87c55').multiplyScalar(mix(1.5, 1.1)); blend(u.airC.value, '#ffe9cd', '#d9a878').multiplyScalar(mix(0.42, 0.2)); u.lampC.value.set('#ffc78c').multiplyScalar(mix(0.32, 1.05));
    blend(m.sky.color, '#a9d0e8', '#1c2c4a'); stars.material.opacity = night; m.lamp.color.set('#ffd596').multiplyScalar(mix(0.85, 1.2)); shade.opacity = mix(0.4, 0.6); glowUp();
  }
  const glowUp = () => { bays.forEach((b, i) => { b.beam.material.opacity = (b.id || i === shown ? 1 : 0.35) * mix(0.1, 0.4) * (b.id && b.id === near ? 1.5 : 1); }); };

  const old: { dispose(): void }[] = []; let turn = 0, came = '', purr = 0; const parts: Record<string, { box: T.Box3; tag: T.Vector3 }> = {};
  const area = (o: T.Object3D, w: number, y0: number, y1: number, z0: number, z1: number) => { o.updateWorldMatrix(true, false); const b = new T.Box3(); for (const x of [-w / 2, w / 2]) for (const y of [y0, y1]) for (const z of [z0, z1]) b.expandByPoint(o.localToWorld(new T.Vector3(x, y, z))); return b; };
  const put = (to: T.Object3D, pic: string, most: number) => { to.clear(); const s = statue(pic); if (!s) return; for (const [g, clear] of [[s.solid, false], [s.clear, true]] as const) { if (!g) continue; const from = std({ color: '#fff', vertexColors: true, side: T.DoubleSide, transparent: clear }), mat = painted.plain(from, false, false); mat.transparent = clear; mat.depthWrite = !clear; const o = new T.Mesh(g, mat); if (clear) o.layers.set(1); to.add(o); old.push(g, mat, from); } const k = Math.min(most / s.size.x, most / s.size.y); to.scale.setScalar(k); };
  const api: Museum = {
    async show(pieces, making) {
      const mine = ++turn; old.splice(0).forEach(d => d.dispose()); shown = pieces.length; for (const k of Object.keys(parts)) delete parts[k]; rope.visible = false;
      bays.forEach((b, i) => { b.id = pieces[i]?.id ?? ''; b.fall = 1; b.hold.clear(); b.hold.visible = true; b.hold.position.y = TOP; b.g.visible = i < Math.max(3, Math.min(ROOM, pieces.length + 1)); b.art.map = null; b.art.color.copy(blank); b.art.needsUpdate = true; b.label.map = null; b.tag.visible = i <= pieces.length; const next = i === pieces.length; b.tag.position.set(0, next ? TOP + 0.15 : 0.66, next ? 0.06 : 0.194); b.tag.rotation.x = next ? -0.3 : 0; b.tag.scale.setScalar(next ? 1.25 : 1); b.tops.forEach((t, j) => { t.material = b.was[j]; }); });
      works.forEach((w, i) => { w.id = making[i]?.id ?? ''; w.hold.clear(); }); glowUp(); world.stale = true; wake();
      const print = (b: (typeof bays)[number], t: T.Texture) => { b.label.map = t; b.label.needsUpdate = true; old.push(t); };
      if (bays[shown]) print(bays[shown], card(shown ? 'Your next project' : 'Your first project', 'goes here'));
      for (const [i, p] of pieces.entries()) { // one at a time, so the room never stops moving
        await pause(); if (mine !== turn) return; const b = bays[i]; if (!b) break;
        if (p.picture) { const t = new T.CanvasTexture(p.picture as HTMLCanvasElement); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; const have = (p.picture.width || 1) / (p.picture.height || 1), want = PIC[0] / PIC[1]; if (have > want) { t.repeat.x = want / have; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = have / want; t.offset.y = (1 - t.repeat.y) / 2; } b.art.map = t; b.art.color.set('#fff'); b.art.needsUpdate = true; old.push(t); gl.initTexture(t); }
        print(b, card(p.title, p.day)); put(b.hold, p.pic, 0.6); if (p.fresh && came !== p.id) b.hold.visible = false; if (p.best) { b.tops.forEach(t => { t.material = gold; }); rope.visible = true; rope.position.copy(b.g.position); rope.rotation.y = b.g.rotation.y; }
        parts[p.id] = { box: area(b.g, 1.45, 0.1, 2.75, 0, 1.3), tag: new T.Vector3() }; world.stale = true; wake();
      }
      for (const [i, w] of making.entries()) { await pause(); if (mine !== turn) return; const to = works[i]; if (!to) break; put(to.hold, w.pic, i ? 0.42 : 0.52); }
      if (making.length) parts.work = { box: area(note, 2.4, -2.3, 0.2, 0, 1.1), tag: new T.Vector3() }; parts.cat = { box: new T.Box3(new T.Vector3(-0.75, 0.45, 0.05), new T.Vector3(-0.05, 0.8, 0.62)), tag: new T.Vector3() }; for (const b of bays) if (b.g.visible) warm(scene, b.g); for (const w of works) warm(scene, w.hold); world.stale = true; wake();
    },
    level(title, points, share) { over.map?.dispose(); over.map = board(title, `${points} point${points === 1 ? '' : 's'}`, share); over.needsUpdate = true; wake(); },
    cheer(id) { came = id; const b = bays.find(x => x.id === id); if (b) { b.fall = quiet() || !b.hold.children.length ? 1 : 0; b.hold.visible = true; b.hold.position.y = TOP; world.stale = true; wake(); } },
    pet() { purr = 1; wake(); },
  };
  const ray = new T.Vector3();
  function step(dt: number, time: number, n: number) {
    if (n !== night || first) { night = n; first = false; paintAll(); }
    const still = quiet();
    for (const b of bays) { if (!b.id) continue; const want = still || b.id !== near ? 0 : Math.sin(time * 0.9) * 0.55; b.hold.rotation.y += (want - b.hold.rotation.y) * Math.min(1, dt * 3);
      if (b.fall < 1) { b.fall = Math.min(1, b.fall + dt / 1.1); const k = Math.max(0, b.fall), hit = k < 0.7 ? (k / 0.7) ** 2 : 1 - 0.07 * Math.sin(((k - 0.7) / 0.3) * Math.PI); b.hold.position.y = TOP + 1.9 * (1 - hit); b.hold.rotation.y = (1 - k) * 4; } }
    if (still) return; purr = Math.max(0, purr - dt / 1.6); const up = Math.sin(purr * Math.PI); cat.scale.set(1 + up * 0.05, 1 + Math.sin(time * 1.4) * 0.02 + up * 0.22 + Math.sin(time * 60) * 0.012 * up, 1); cat.rotation.y = up * 0.25;
    if (!small) { const h = painted.u.hand.value; const to = mouse.on ? 3.2 * (0.35 + 0.65 * night) : 0; h.w += (to - h.w) * Math.min(1, dt * 5); if (mouse.on) { ray.set(mouse.sx, -mouse.sy, 0.5).unproject(eye).sub(eye.position).normalize(); h.set(eye.position.x + ray.x * 3.4, eye.position.y + ray.y * 3.4, eye.position.z + ray.z * 3.4, h.w); } }
  }
  const world: World & { museum: Museum } = {
    scene, kept: kept ? [kept] : [], spots: SPOTS as World['spots'], far: 40, around: new T.Scene(), stale: true, plain: true, parts, museum: api, step, turns: 'hall',
    light(n) { if (n !== night || first) { night = n; first = false; paintAll(); } return mix(1, 1.15); },
    busy: () => purr > 0 || bays.some(b => b.fall < 1), rests: () => true, look(id) { if (near !== id) { near = id; glowUp(); } },
  };
  await api.show([], []);
  return world;
}
