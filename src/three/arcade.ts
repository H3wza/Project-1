// The secret arcade behind the red door: fifteen cabinets along three walls, one for every game in src/games/list.ts.
// The cabinets switch on wall by wall when you come in, and every screen shows its own game. Sizes are in metres.
import * as T from 'three';
import { ART, PAINT } from '../games/art';
import { GAMES, type Info, type Wall } from '../games/list';
import type { Env, Spot, World } from './engine';
import { std } from './kit';
import { boxAt, room, walls, type RoomSpot, type Tools } from './room';
import { pause } from './textures';

const W = 3.9, BACK = -3.7, FRONT = 4.3, H = 3.4, GAP = 1.12, HIGH = 1.86, MID = 0.3;
export type ArcadeSpot = Wall;
const SPOTS: Record<ArcadeSpot | 'door', Spot> = {
  door: { at: [0, 1.65, FRONT - 0.35], to: [0, 1.4, BACK], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.45] },
  classic: { at: [2.1, 1.6, 0.9], to: [-W, 1.3, MID], fov: 36, wide: [0.5, 0.46], tall: [0.5, 0.42] },
  modern: { at: [0.5, 1.6, 2.3], to: [0, 1.3, BACK], fov: 36, wide: [0.5, 0.46], tall: [0.5, 0.42] },
  ours: { at: [-2.1, 1.6, 0.9], to: [W, 1.3, MID], fov: 36, wide: [0.5, 0.46], tall: [0.5, 0.42] },
};
const TINT: Record<Wall, string> = { classic: '#ff5fa8', modern: '#4fe0ff', ours: '#ffd84a' }, SIDES: Wall[] = ['classic', 'modern', 'ours'];
/** Where a cabinet stands, and the way it looks. */
const stand = (g: Info) => { const i = GAMES.filter(q => q.wall === g.wall).indexOf(g) - 2; return g.wall === 'modern' ? { x: i * GAP, z: BACK + 0.06, turn: 0 } : g.wall === 'classic' ? { x: -W + 0.06, z: MID - i * GAP, turn: Math.PI / 2 } : { x: W - 0.06, z: MID + i * GAP, turn: -Math.PI / 2 }; };

const paper = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!]; };
const ink = (c: HTMLCanvasElement) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const COLS = 5, SX = 128, SY = 104;
/** All the screens on one sheet, twice, so that they can move without drawing anything again. */
function screens() {
  const [c, g] = paper(COLS * SX, SY * 6);
  for (const frame of [0, 1]) GAMES.forEach((one, i) => {
    const x = (i % COLS) * SX, y = (Math.floor(i / COLS) + frame * 3) * SY, rows = ART[one.id], p = 7, s = g.createLinearGradient(0, y, 0, y + SY); s.addColorStop(0, '#2a1a55'); s.addColorStop(1, '#0f0820'); g.fillStyle = s; g.fillRect(x, y, SX, SY);
    rows.forEach((row, r) => [...row].forEach((q, n) => { if (!PAINT[q]) return; g.fillStyle = PAINT[q]; g.fillRect(x + 29 + n * p, y + 8 + r * p - frame * 4, p, p); })); g.fillStyle = frame ? '#ffffff' : '#ffffff55'; g.fillRect(x + 44, y + SY - 16, 40, 4);
    g.fillStyle = '#00000038'; for (let q = 0; q < SY; q += 4) g.fillRect(x, y + q, SX, 1.4);
  });
  return ink(c);
}
/** The names on the lit boards above the screens. */
function names() {
  const [c, g] = paper(COLS * 160, 48 * 3); g.textAlign = 'center'; g.textBaseline = 'middle';
  GAMES.forEach((one, i) => { const x = (i % COLS) * 160, y = Math.floor(i / COLS) * 48, s = g.createLinearGradient(x, 0, x + 160, 0); s.addColorStop(0, '#2b1658'); s.addColorStop(0.5, '#43218a'); s.addColorStop(1, '#2b1658'); g.fillStyle = s; g.fillRect(x, y, 160, 48); g.strokeStyle = TINT[one.wall]; g.lineWidth = 5; g.strokeRect(x + 3, y + 3, 154, 42); let size = 28; do g.font = `700 ${size}px "Familjen Grotesk",sans-serif`; while (g.measureText(one.name).width > 138 && size-- > 14); g.fillStyle = '#ffffff'; g.fillText(one.name, x + 80, y + 26); });
  return ink(c);
}
/** Thin glowing letters on nothing. */
function neon(words: string, colour: string) {
  const [c, g] = paper(768, 160); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = '700 104px "Familjen Grotesk",sans-serif'; g.shadowColor = g.strokeStyle = colour; for (const [blur, w, a] of [[40, 9, 0.5], [18, 8, 0.8], [6, 6, 1]]) { g.shadowBlur = blur; g.lineWidth = w; g.globalAlpha = a; g.strokeText(words, 384, 84); } g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 2.5; g.strokeStyle = '#ffffff'; g.strokeText(words, 384, 84); return ink(c);
}
/** The carpet that every old arcade had: dark, with bright shapes all over it. */
function carpet() {
  const [c, g] = paper(512, 512); let seed = 9; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; g.fillStyle = '#2a1c56'; g.fillRect(0, 0, 512, 512); g.lineCap = g.lineJoin = 'round'; const COL = ['#ff5fa8', '#4fe0ff', '#ffd84a', '#5fe08a', '#a07bff'];
  for (let i = 0; i < 30; i++) { const x = r() * 512, y = r() * 512, s = 14 + r() * 24, a = r() * 6.3, k = i % 4; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.save(); g.translate(x + dx, y + dy); g.rotate(a); g.fillStyle = g.strokeStyle = COL[i % 5]; g.lineWidth = 6; g.globalAlpha = 0.85; g.beginPath(); if (k === 0) { g.moveTo(-s, 0); for (let q = 0; q < 4; q++) g.lineTo(-s + (q + 1) * s / 2, q % 2 ? 0 : -s * 0.6); g.stroke(); } else if (k === 1) { g.arc(0, 0, s * 0.5, 0, 7); g.stroke(); } else if (k === 2) { g.moveTo(0, -s * 0.7); g.lineTo(s * 0.62, s * 0.45); g.lineTo(-s * 0.62, s * 0.45); g.closePath(); g.stroke(); } else { g.arc(0, 0, 5, 0, 7); g.fill(); } g.restore(); } }
  const t = ink(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
}
/** Puts one square of a sheet on a plane. */
const cell = (g: T.PlaneGeometry, i: number, down: number) => { const uv = g.attributes.uv, c = i % COLS, r = Math.floor(i / COLS); for (let q = 0; q < uv.count; q++) uv.setXY(q, (c + uv.getX(q)) / COLS, 1 - (r + 1 - uv.getY(q)) / down); return g; };

export async function createArcade(env: Env, wake: () => void): Promise<World<ArcadeSpot>> {
  await pause(); const sheet = screens(); await pause(); const plates = names(); await pause(); const rug = carpet(); await pause(); const lit = (map: T.Texture | null = null) => new T.MeshBasicMaterial({ color: '#fff', map });
  const glass = SIDES.map(() => lit(sheet)), boards = SIDES.map(() => lit(plates)), tubes = SIDES.map(() => lit()), white = lit(); let point: T.Sprite, lights: T.Sprite[] = [], near = '', flick = 0; const signs: T.MeshBasicMaterial[] = [];
  const world = await room(env, wake, () => {}, () => {}, {
    spots: SPOTS as unknown as Record<RoomSpot | 'door', Spot>, sun: { at: [1, 9, 3], to: [0, 0, 0] }, mirror: ['#3a2670', '#2a1c56', '#c9a8ff'],
    day: { sun: ['#fff', 0], sky: ['#c9b8ff', 3.4], land: ['#8a6ad0', 2.2], air: ['#cdbcff', 0.55], lamp: ['#ff9ad0', 1.25], other: ['#7fdcff', 1.25], around: 0.7, key: ['#e9dcff', 1.6], rim: ['#ff9ad0', 1.2], bright: 1.12 },
    dark: { sun: ['#fff', 0], sky: ['#6a58b0', 1.35], land: ['#4a3590', 1.1], air: ['#8a72d8', 0.3], lamp: ['#ff6fbb', 1.5], other: ['#4fcfff', 1.5], around: 0.4, key: ['#b89cff', 0.9], rim: ['#ff6fbb', 1.2], bright: 1.08 },
    async build(k: Tools) {
      const { add, mesh, box, tube, light, sleek } = k, m = { wall: std({ color: '#3d2a78' }), low: std({ color: '#281a55' }), rail: std({ color: '#563c9e' }), floor: std({ map: rug }), ceil: std({ color: '#241749' }), body: std({ color: '#2b2148' }), coal: std({ color: '#191230' }) };
      const faces = [std({ color: '#c23b7f' }), std({ color: '#2c8fb8' }), std({ color: '#a8a42c' })], shiny = ['#ff4f6d', '#ffd23f', '#3fd0ff', '#efe8ff'].map(color => new T.MeshStandardMaterial({ color, roughness: 0.3 })), metal = new T.MeshStandardMaterial({ color: '#b8b0d0', roughness: 0.3, metalness: 0.7 });
      const sides = walls(k, { w: W, back: BACK, front: FRONT, h: H, wall: m.wall, floor: m.floor, ceil: m.ceil, low: m.low, rail: m.rail, dado: 0.9 }), floor = k.root.children[0] as T.Mesh, uv = floor.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4);
      await pause();
      // ---- the cabinets
      const side = new T.Shape([[0, 0], [0.6, 0], [0.6, 0.8], [0.74, 0.9], [0.72, 0.97], [0.47, 1.06], [0.36, 1.5], [0.56, 1.58], [0.56, HIGH], [0, HIGH]].map(p => new T.Vector2(...p as [number, number]))), boxes: Record<string, T.Box3> = {}, slope = Math.atan2(0.11, 0.44);
      for (const [i, one] of GAMES.entries()) {
        const at = stand(one), w = SIDES.indexOf(one.wall), g = add(new T.Group(), at.x, 0, at.z), s = add(new T.Group(), at.x, 0, at.z, sleek); g.rotation.y = s.rotation.y = at.turn;
        const body = mesh(new T.ExtrudeGeometry(side, { depth: 0.6, bevelEnabled: false }).translate(0, 0, -0.3), i % 2 ? m.body : m.coal, 0, 0, 0, g); body.rotation.y = -Math.PI / 2;
        box(0.54, 0.66, 0.012, faces[w], 0, 0.42, 0.603, g, 0.003); box(0.3, 0.26, 0.012, m.coal, 0, 0.36, 0.612, g, 0.003); for (const x of [-0.07, 0.07]) mesh(new T.PlaneGeometry(0.035, 0.07), tubes[w], x, 0.4, 0.6195, g).castShadow = false; // the coin slots
        const glassAt = mesh(cell(new T.PlaneGeometry(0.53, 0.43), i, 6), glass[w], 0, 1.285, 0.424, g); glassAt.rotation.x = -slope; glassAt.castShadow = false; mesh(cell(new T.PlaneGeometry(0.58, 0.2), i, 3), boards[w], 0, 1.72, 0.565, g).castShadow = false;
        for (const x of [-0.303, 0.303]) { mesh(new T.PlaneGeometry(0.012, 0.76), tubes[w], x * 0.975, 0.41, 0.607, g).castShadow = false; }
        const stick = tube(0.009, 0.009, 0.09, metal, -0.15, 1.05, 0.6, s, 8); stick.rotation.x = 0.2; mesh(new T.SphereGeometry(0.028, 14, 10), shiny[i % 4], -0.15, 1.1, 0.61, s); for (const [q, x] of [0.06, 0.14, 0.22].entries()) { const b = tube(0.021, 0.021, 0.024, shiny[(i + q + 1) % 4], x, 1.022 - (q % 2) * 0.012, 0.585 + (q % 2) * 0.035, s, 12); b.rotation.x = 0.34; }
        const mid = at.turn ? [at.x + Math.sign(at.turn) * 0.36, at.z] : [at.x, at.z + 0.36]; boxes[one.id] = at.turn ? boxAt(mid[0], HIGH / 2, mid[1], 0.74, HIGH, 0.72) : boxAt(mid[0], HIGH / 2, mid[1], 0.72, HIGH, 0.74); if (i % 5 === 4) await pause();
      }
      // ---- neon: a sign on every wall, a line of light all round under the ceiling, and two rings that hang in the middle
      for (const [i, [words, wall]] of ([['CLASSIC', sides.left], ['MODERN', sides.back], ['ORIGINALS', sides.right]] as const).entries()) { const mat = new T.MeshBasicMaterial({ map: neon(words, TINT[SIDES[i]]), transparent: true, blending: T.AdditiveBlending, depthWrite: false }); signs.push(mat); const p = mesh(new T.PlaneGeometry(3, 0.625), mat, i === 1 ? 0 : i ? MID - (FRONT + BACK) / 2 : (FRONT + BACK) / 2 - MID, 2.42, 0.06, wall); p.castShadow = p.receiveShadow = false; }
      const long = [FRONT - BACK, W * 2, FRONT - BACK]; for (const [i, wall] of [sides.left, sides.back, sides.right].entries()) { mesh(new T.PlaneGeometry(long[i], 0.035), tubes[i], 0, H - 0.2, 0.05, wall).castShadow = false; mesh(new T.PlaneGeometry(long[i], 0.02), tubes[i], 0, 1.98, 0.05, wall).castShadow = false; }
      for (const [x, z, r] of [[-0.8, -0.5, 0.62], [0.85, 0.9, 0.46]]) { const o = mesh(new T.TorusGeometry(r, 0.022, 8, 48), white, x, H - 0.55, z); o.rotation.x = Math.PI / 2; o.castShadow = false; for (let q = 0; q < 3; q++) { const a = q * 2.094; tube(0.004, 0.004, 0.55, m.coal, x + Math.cos(a) * r, H - 0.27, z + Math.sin(a) * r, k.root, 5); } }
      box(1, 2.2, 0.06, std({ color: '#7d2430' }), 0, 1.1, 0.03, sides.front); // the red door, from the inside
      lights = GAMES.length ? SIDES.map((wall, i) => light(3.6, TINT[wall], i === 1 ? 0 : i ? W - 0.4 : -W + 0.4, 2.45, i === 1 ? BACK + 0.4 : MID, k.scene, 0.25)) : []; point = light(1.5, '#ffffff', 0, -9, 0, k.scene, 0.6);
      const lamps = [{ at: new T.Vector3(0, H - 0.7, 0.2), power: 9, reach: 9 }, ...[-1.4, 1.6].flatMap(z => [{ at: new T.Vector3(-W + 1.35, 2.2, z + 0.3), power: 4.2, reach: 5 }, { at: new T.Vector3(W - 1.35, 2.2, z + 0.3), power: 4.2, reach: 5 }]), ...[-1.5, 1.5].map(x => ({ at: new T.Vector3(x, 2.2, BACK + 1.35), power: 5.5, reach: 5.5, cool: true }))];
      return {
        lamps, steps: 4, boxes, poke: () => false, warm: on => 0.25 * on[0] + 0.75 * (on[1] + on[3]) / 2, other: on => on[2],
        shine(now) { const n = now.night, up = 0.82 + n * 0.28; SIDES.forEach((wall, i) => { const o = now.on[i + 1], on = o < 1 && o > 0 ? o * (Math.sin(o * 40) > -0.3 ? 1 : 0.35) : o; glass[i].color.setScalar((0.05 + 1.05 * on) * up); boards[i].color.setScalar((0.12 + 0.98 * on) * up); tubes[i].color.set(TINT[wall]).multiplyScalar((0.1 + 1.0 * on) * up); signs[i].color.setScalar(on * (0.8 + 0.3 * n)); lights[i].material.opacity = 0.26 * on * (0.45 + 0.55 * n); }); white.color.set('#f0e4ff').multiplyScalar(0.2 + 0.9 * now.on[0]); },
        step(_dt, now) { const f = now.still ? 0 : Math.floor(now.time * 1.7) % 2; if (f !== flick) { flick = f; sheet.offset.y = f ? -0.5 : 0; } },
      };
    },
  });
  sheet.wrapT = T.RepeatWrapping; const spot = new T.Vector3();
  return Object.assign(world as unknown as World<ArcadeSpot>, {
    kept: [...(world.kept ?? []), rug, sheet, plates],
    /** The cabinet that is pointed at gets a soft light around it. */
    look(id: string) { if (id === near) return; near = id; const b = world.parts?.[id]?.box; if (!b) { point.position.y = -9; return; } b.getCenter(spot); const g = GAMES.find(q => q.id === id)!; point.material.color.set(TINT[g.wall]); point.position.set(spot.x * (g.wall === 'modern' ? 1 : 0.9), 1.45, g.wall === 'modern' ? spot.z + 0.42 : spot.z); wake(); },
  });
}
