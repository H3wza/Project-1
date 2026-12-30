// Joins many small coloured shapes into one or two, keeping each colour in its corners. A toy of forty pieces then costs one or two things to draw.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Painted wood and card, and polished metal, for everything in the shop that moves. */
export const coats = () => ({ paint: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0 }), metal: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.27, metalness: 1 }) });
export type Coats = ReturnType<typeof coats>;

export function tint(group: T.Object3D, coat: Coats, leave: T.Object3D[] = []) {
  group.updateMatrixWorld(true); const back = group.matrixWorld.clone().invert(), sets: Record<'paint' | 'metal', T.BufferGeometry[]> = { paint: [], metal: [] }, done: T.Mesh[] = [];
  const visit = (o: T.Object3D) => {
    if (leave.includes(o)) return; const m = o as T.Mesh, mat = m.material as T.MeshStandardMaterial;
    if (m.isMesh && mat.isMeshStandardMaterial && !mat.map && !mat.vertexColors) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a); g.clearGroups(); g.applyMatrix4(back.clone().multiply(m.matrixWorld)); const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set([mat.color.r, mat.color.g, mat.color.b], i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); sets[mat.metalness > 0.5 ? 'metal' : 'paint'].push(g); done.push(m); }
    [...o.children].forEach(visit);
  };
  [...group.children].forEach(visit); done.forEach(m => { m.geometry.dispose(); m.removeFromParent(); });
  for (const k of ['paint', 'metal'] as const) if (sets[k].length) { const m = new T.Mesh(mergeGeometries(sets[k]), coat[k]); m.castShadow = m.receiveShadow = false; group.add(m); }
}
