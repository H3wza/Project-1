// Turns a project drawing into a solid, lit 3D model. The way flat shapes become rounded solids follows Canvas UI's
// Liquid Object by David Haz (https://canvasui.dev, MIT with Commons Clause). One hidden drawing surface serves every picture on the page.
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { speckle, wood } from './textures';

const WALLS = ['#5b7568', '#a98263', '#8f6252', '#6d787b'];
const NS = 'http://www.w3.org/2000/svg';
let gl: T.WebGLRenderer | null | undefined, stage: ReturnType<typeof build> | undefined;

function build() {
  const scene = new T.Scene(); scene.background = new T.Color('#3a2417'); const eye = new T.PerspectiveCamera(24, 1.54, 10, 3000), grain = speckle(9);
  const wall = new T.MeshStandardMaterial({ ...wood(41, '#ffffff', '#a39585', 1, 1, 1), roughness: 0.9 }), shelf = new T.MeshStandardMaterial({ ...wood(17, '#a06a3c', '#4a2811', 1, 1, 1), roughness: 0.6 });
  // Boards behind the object, and the shelf it stands on.
  const hold = new T.Group(); scene.add(hold);
  const board = new T.BoxGeometry(1200, 60, 8), uv = board.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.5, uv.getX(i));
  for (let i = 0; i < 7; i++) { const b = new T.Mesh(board, wall); b.position.set(200, -i * 61 + 90, -46 - (i % 2) * 1.5); b.receiveShadow = true; hold.add(b); }
  const plank = new T.BoxGeometry(1200, 22, 300), pv = plank.attributes.uv; for (let i = 0; i < pv.count; i++) pv.setXY(i, pv.getY(i), pv.getX(i) * 2);
  const s = new T.Mesh(plank, shelf); s.position.set(200, -226, 100); s.receiveShadow = s.castShadow = true; hold.add(s);
  const sun = new T.DirectionalLight('#ffe9cb', 3.1); sun.position.set(20, 200, 330); sun.target.position.set(200, -130, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 1; Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 200, bottom: -200, near: 40, far: 800 });
  const warm = new T.PointLight('#ff9a4d', 60000, 0, 1.9); warm.position.set(410, -40, 150);
  scene.add(sun, sun.target, new T.HemisphereLight('#fff3e2', '#6b4326', 1.25), warm);
  return { scene, eye, wall, grain, hold };
}
function ready(): boolean {
  if (gl === undefined) {
    try { gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 0.95; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.domElement.addEventListener('webglcontextlost', () => { gl = null; }); stage = build(); }
    catch { gl = null; }
  }
  return !!gl;
}

/** Gets the drawing surface ready ahead of time, in the background. */
export async function warm() { if (gl === undefined && ready()) { await gl!.compileAsync(stage!.scene, stage!.eye).catch(() => {}); } }

function parse(pic: string) {
  const doc = new DOMParser().parseFromString(`<svg xmlns="${NS}">${pic}</svg>`, 'image/svg+xml');
  if (doc.querySelector('parsererror,[clip-path],[mask],[filter]')) return null; // cut-outs cannot be made solid, so those stay flat pictures
  // Shaded fills become their middle colour, because real light now does the shading.
  const flat = new Map<string, string>();
  for (const g of doc.querySelectorAll('linearGradient,radialGradient')) { const st = [...g.querySelectorAll('stop')], c = st[Math.floor((st.length - 1) / 2)]; flat.set(g.id, c?.getAttribute('stop-color') ?? '#c08a58'); if (st.some(x => Number(x.getAttribute('stop-opacity') ?? 1) < 0.5)) flat.set(g.id, 'none'); }
  for (const el of doc.querySelectorAll('*')) for (const a of ['fill', 'stroke']) { const u = /url\(['"]?#([^'")]+)/.exec(el.getAttribute(a) ?? ''); if (u) el.setAttribute(a, flat.get(u[1]) ?? '#c08a58'); }
  doc.querySelectorAll('defs').forEach(d => d.remove());
  return new SVGLoader().parse(new XMLSerializer().serializeToString(doc.documentElement));
}

function solid(pic: string, lite = false): T.Group | null {
  const data = parse(pic); if (!data?.paths.length) return null;
  const group = new T.Group(), size = new T.Box2(), n = data.paths.length, gap = Math.min(3, 46 / n); let z = 0, made = 0;
  for (const path of data.paths) {
    const st = path.userData!.style as Record<string, string | number>, see = Number(st.opacity ?? 1); z += gap;
    if (st.fill && st.fill !== 'none') for (const shape of path.toShapes()) {
      const pts = shape.getPoints(6); if (pts.length < 3) continue;
      size.makeEmpty(); pts.forEach(p => size.expandByPoint(p)); const thin = Math.min(size.max.x - size.min.x, size.max.y - size.min.y); if (!(thin > 0.4)) continue;
      const area = Math.abs(T.ShapeUtils.area(pts)), body = Math.min(thin, (area / Math.max(size.max.x - size.min.x, size.max.y - size.min.y)) * 1.1), colour = new T.Color().setStyle(String(st.fill)), hsl = colour.getHSL({ h: 0, s: 0, l: 0 });
      const round = Math.min(2.6, body * 0.13), deep = Math.max(3, Math.min(38, body * 0.5)), clear = see * Number(st.fillOpacity ?? 1), shadow = clear < 0.6;
      let g: T.BufferGeometry = new T.ExtrudeGeometry(shape, { depth: shadow ? 0.6 : deep, bevelEnabled: !shadow && round > 0.25, bevelThickness: round, bevelSize: round, bevelOffset: -round, bevelSegments: lite ? 1 : 3, curveSegments: lite ? 5 : 9 });
      if (!shadow) g = toCreasedNormals(g, Math.PI / 6);
      g.translate(0, 0, -z - (shadow ? 0 : round)); g.rotateX(Math.PI); // the front face ends up at height z, the body behind it
      const lit = hsl.h > 0.09 && hsl.h < 0.17 && hsl.s > 0.8 && hsl.l > 0.6;
      const m = new T.Mesh(g, shadow && lit ? new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: clear, depthWrite: false }) : new T.MeshStandardMaterial({ color: colour, roughness: 0.62, bumpMap: stage?.grain ?? null, bumpScale: 0.6, transparent: clear < 0.99, opacity: clear, depthWrite: clear > 0.5, emissive: lit ? colour : '#000', emissiveIntensity: lit ? 0.75 : 0 }));
      m.castShadow = clear > 0.7; m.receiveShadow = true; m.renderOrder = clear < 0.99 ? made + 1 : 0; group.add(m); made++;
    }
    if (st.stroke && st.stroke !== 'none' && Number(st.strokeWidth) > 0) for (const sub of path.subPaths) {
      const g = SVGLoader.pointsToStroke(sub.getPoints(), st as never, 6, 0.01); if (!g) continue;
      const colour = new T.Color().setStyle(String(st.stroke)), k = see * Number(st.strokeOpacity ?? 1), wide = Number(st.strokeWidth); 
      for (const lift of wide > 2.5 && k > 0.6 ? [0, 0.7, 1.4] : [0]) { const c = g.clone(); c.translate(0, 0, -z - 0.9 - lift); c.rotateX(Math.PI); const m = new T.Mesh(c, new T.MeshStandardMaterial({ color: colour, side: T.DoubleSide, roughness: 0.7, transparent: k < 0.99, opacity: k })); m.castShadow = wide > 2.5 && k > 0.6; m.renderOrder = made + 1; group.add(m); }
      g.dispose(); made++;
    }
  }
  return made ? group : null;
}

const kept = new Map<string, T.Group | null>();
/** The solid for a drawing, or null when it has to stay flat. The newest 24 are remembered. */
function modelOf(pic: string): T.Group | null {
  if (kept.has(pic)) { const g = kept.get(pic)!; kept.delete(pic); kept.set(pic, g); return g; }
  let g: T.Group | null = null; try { g = solid(pic); } catch { g = null; }
  kept.set(pic, g);
  if (kept.size > 24) { const [k, old] = kept.entries().next().value!; kept.delete(k); old?.traverse(o => { const m = o as T.Mesh; m.geometry?.dispose(); (m.material as T.Material | undefined)?.dispose?.(); }); }
  return g;
}

const ghost = new T.MeshBasicMaterial({ color: '#fff3dc', transparent: true, opacity: 0.1, depthWrite: false });
/** Shows only the pieces that have been made. Returns what puts everything back. */
function part(model: T.Group, grown: number) {
  const all = model.children as T.Mesh[], n = grown * all.length, was = all.map(o => [o.material, o.castShadow, o.position.x, o.position.y, o.position.z] as const);
  all.forEach((o, i) => { const k = Math.max(0, Math.min(1, n - i)); if (k <= 0) { o.material = ghost; o.castShadow = false; } else if (k < 1) { const e = 1 - (1 - k) ** 3; o.position.set((i % 2 ? 1 : -1) * 26 * (1 - e), 44 * (1 - e), 130 * (1 - e)); } });
  return () => all.forEach((o, i) => { const [m, c, x, y, z] = was[i]; o.material = m; o.castShadow = c; o.position.set(x, y, z); });
}

/** Draws the model onto an ordinary canvas, turned by `yaw` and `pitch`. Returns false if this drawing or device cannot do it. */
export function paint(canvas: HTMLCanvasElement, idea: { id: string; pic?: string }, yaw = 0, pitch = 0, near = 1, /** How much of it has been made, from 0 to 1. The rest shows as a faint ghost, and the newest piece is still on its way in. */ grown = 1): boolean {
  if (!idea.pic || !ready()) return false;
  const model = modelOf(idea.pic), { scene, eye, wall, hold } = stage!, W = canvas.width, H = canvas.height; if (!model) return false;
  const room = gl!.domElement; if (room.width < W || room.height < H) gl!.setSize(Math.max(room.width, W), Math.max(room.height, H), false);
  wall.color.set(WALLS[[...idea.id].reduce((a, c) => a + c.charCodeAt(0), 0) % WALLS.length]);
  const far = 560 / near; eye.aspect = W / H; eye.position.set(200 + Math.sin(yaw) * far, -118 + Math.sin(pitch + 0.07) * far, Math.cos(yaw) * Math.cos(pitch) * far); eye.lookAt(200, -128, 4); eye.updateProjectionMatrix();
  const back = grown < 1 ? part(model, grown) : null; hold.visible = true; scene.add(model); gl!.setViewport(0, 0, W, H); gl!.setScissor(0, 0, W, H); gl!.setScissorTest(true); gl!.render(scene, eye); scene.remove(model); back?.();
  const g = canvas.getContext('2d')!; g.drawImage(room, 0, room.height - H, W, H, 0, 0, W, H);
  return !gl!.getContext().isContextLost();
}

/** The same model as one or two simple shapes with their colours inside, to stand in the museum. It stands on 0, in the middle, and `size` is how big it is. */
export function statue(pic: string): { solid: T.BufferGeometry | null; clear: T.BufferGeometry | null; size: T.Vector3 } | null {
  let from: T.Group | null = null; try { from = solid(pic, true); } catch { /* it cannot be made solid */ }
  if (!from) return null;
  const sets: [T.BufferGeometry[], T.BufferGeometry[]] = [[], []];
  for (const o of from.children as T.Mesh[]) {
    const mat = o.material as T.MeshStandardMaterial, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), n = g.attributes.position.count, c = new Float32Array(n * 4), lit = (mat.emissive?.getHex() ?? 0) > 0 ? 1.5 : 1, k = mat.transparent ? mat.opacity : 1;
    if (!g.attributes.normal) g.computeVertexNormals(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    for (let i = 0; i < n; i++) c.set([mat.color.r * lit, mat.color.g * lit, mat.color.b * lit, k], i * 4); g.setAttribute('color', new T.BufferAttribute(c, 4)); g.clearGroups(); sets[k < 0.99 ? 1 : 0].push(g); o.geometry.dispose(); mat.dispose();
  }
  const [a, b] = sets.map(s => (s.length ? mergeGeometries(s) : null)), box = new T.Box3(); for (const g of [a, b]) if (g) { g.computeBoundingBox(); box.union(g.boundingBox!); }
  const mid = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()); for (const g of [a, b]) g?.translate(-mid.x, -box.min.y, -mid.z); sets.flat().forEach(g => g.dispose());
  return { solid: a, clear: b, size };
}
