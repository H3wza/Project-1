// The first thing you see: a light bulb bent from one copper wire. Small things you may have at home circle round it, and a spark leads the way.
import * as T from 'three';
import { halo } from './textures';

const TAU = Math.PI * 2, WIRE = 0.115;
/** The outline of the bulb, from its neck to its top: [how wide, how high]. */
const SHAPE = new T.CatmullRomCurve3([[0.43, -1.2], [0.5, -0.92], [0.86, -0.42], [1.16, 0.1], [1.2, 0.58], [0.98, 1.06], [0.56, 1.38], [0, 1.5]].map(([x, y]) => new T.Vector3(x, y, 0)));

/** One wire: over the top, over the top again a quarter turn further, and then round and round to make the cap. */
function wire() {
  const all: T.Vector3[] = [], put = (r: number, y: number, a: number) => all.push(new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)), p = new T.Vector3(), SWIRL = 0.5, N = 14;
  for (const [turn, lift] of [[0, 0], [Math.PI / 2, WIRE * 2]]) {
    for (let i = 0; i <= N; i++) { SHAPE.getPoint(i / N, p); put(p.x, p.y + lift * (i / N) ** 3, turn + SWIRL * i / N); }
    for (let i = N - 1; i >= 0; i--) { SHAPE.getPoint(i / N, p); put(p.x, p.y + lift * (i / N) ** 3, turn + Math.PI + SWIRL * i / N); }
    if (!turn) for (let i = 1; i < 4; i++) put(0.43, -1.2 - Math.sin(i / 4 * Math.PI) * 0.1, Math.PI * (1 + i / 8 * 3)); // along the neck to where the second one starts
  }
  const from = Math.PI * 1.5; for (let i = 1; i <= 40; i++) put(0.43, -1.2 - i / 40 * 0.74, from + i / 40 * TAU * 2.6);
  for (let i = 1; i <= 5; i++) put(0.43 * (1 - i / 5), -1.94 - Math.sin(i / 5 * Math.PI / 2) * 0.16, from + TAU * (2.6 + i / 5 * 0.3));
  return new T.CatmullRomCurve3(all);
}

/** What shines in the metal: a dark room with a few soft lamps. It is never seen itself. */
export function lamps() {
  const room = new T.Scene(), add = (w: number, h: number, at: number[], colour: string, power: number) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(colour).multiplyScalar(power), side: T.DoubleSide })); o.position.fromArray(at); o.lookAt(0, 0, 0); room.add(o); };
  room.add(new T.Mesh(new T.SphereGeometry(14, 24, 12), new T.MeshBasicMaterial({ color: '#1a1416', side: T.BackSide })));
  add(3, 11, [-7, 3, 5], '#fff1df', 7); add(9, 2, [2, 9, 2], '#ffffff', 6); add(2, 9, [8, 0, 1], '#ff9a4a', 5); add(6, 3, [3, -8, 4], '#6f8cff', 1.6); add(4, 5, [-3, 2, -9], '#ffd2a0', 3);
  return room;
}

/** A flat shape with a little thickness and round edges. */
const solid = (shape: T.Shape, depth: number) => new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 24 }).center();
const hole = (s: T.Shape, x: number, y: number, r: number) => { s.holes.push(new T.Path().absarc(x, y, r, 0, TAU, true)); return s; };
function nut() { const s = new T.Shape(Array.from({ length: 6 }, (_, i) => new T.Vector2(Math.cos(i / 6 * TAU) * 0.27, Math.sin(i / 6 * TAU) * 0.27))); return solid(hole(s, 0, 0, 0.13), 0.14); }
function button() { const s = new T.Shape().absarc(0, 0, 0.26, 0, TAU, false) as T.Shape; for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) hole(s, x * 0.075, y * 0.075, 0.036); return solid(s, 0.05); }

export function createIdea(small: boolean) {
  const root = new T.Group(), lean = new T.Group(), bulb = new T.Group(), metal = (color: string, roughness: number, metalness = 1) => new T.MeshStandardMaterial({ color, roughness, metalness });
  bulb.add(new T.Mesh(new T.TubeGeometry(wire(), small ? 420 : 620, WIRE, small ? 12 : 18), metal('#e58a4c', 0.16))); lean.add(bulb); root.add(lean); lean.rotation.z = -0.2;
  const core = new T.Mesh(new T.TorusKnotGeometry(0.25, 0.035, 90, 10), new T.MeshBasicMaterial({ color: '#ffe3ae', toneMapped: false })); core.position.y = 0.45; bulb.add(core);
  const shine = (size: number, order: number) => { const s = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: '#ffb25c', transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.renderOrder = order; return s; };
  const glow = shine(3.4, 11); glow.position.y = 0.45; bulb.add(glow);

  // The rings, and what goes round on each of them.
  const line = new T.LineBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }), round = new T.BufferGeometry().setFromPoints(Array.from({ length: 160 }, (_, i) => new T.Vector3(Math.cos(i / 160 * TAU), 0, Math.sin(i / 160 * TAU))));
  const spark = new T.Group(); spark.add(new T.Mesh(new T.SphereGeometry(0.1, 20, 14), new T.MeshBasicMaterial({ color: '#ffe9c4', toneMapped: false })), shine(1.5, 13));
  const rings = ([[3.15, 0.42, -0.34, 0.16, 0.45, spark], [2.75, 0.5, 0.66, -0.12, 0.02, new T.Mesh(nut(), metal('#dfe6ee', 0.34, 0.55))], [2.95, -0.3, -0.74, 0.1, 0.47, new T.Mesh(button(), metal('#e9503f', 0.3, 0.1))]] as [number, number, number, number, number, T.Object3D][]).map(([r, x, z, speed, start, thing]) => {
    const g = new T.Group(), ring = new T.LineLoop(round, line); ring.scale.setScalar(r); ring.renderOrder = 12; g.rotation.set(x, 0, z); g.add(ring, thing); root.add(g); return { r, speed, start, thing };
  });
  return {
    root,
    paint(night: number) { line.color.set('#173a5c').lerp(new T.Color('#dfe8f5'), night); line.opacity = 0.26 - night * 0.06; glow.material.opacity = 0.55 + night * 0.35; },
    /** `x` and `y` are where the mouse is, from -1 to 1. */
    move(time: number, x: number, y: number) {
      bulb.rotation.y = 0.5 + time * 0.22; lean.rotation.x = 0.16 + y * 0.16; lean.rotation.z = -0.2 - x * 0.12; root.rotation.y = x * 0.14;
      rings.forEach(({ r, speed, start, thing }, i) => { const a = (start + time * speed / 3) * TAU; thing.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); if (i) thing.rotation.set(0.5 + time * 0.5, 0.6 + time * 0.35, 0); });
    },
  };
}
