// Small helpers for building places out of simple solid shapes.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Mat = T.MeshStandardMaterial;
export const std = (o: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ roughness: 0.82, ...o });

/** Joins every still shape that shares a material into one, so that a phone has about 60 things to draw instead of 600.
 * `flat` is asked to lay out each lit part before it is joined, so its light can be kept in a picture.
 * `zone` names the part of the place that a shape is in. Zones are joined apart, so the ones out of sight can be left out. */
export function fuse(root: T.Object3D, leave: T.Object3D[] = [], flat?: (part: T.BufferGeometry, place: T.Matrix4, split: boolean) => void, zone?: (x: number, z: number) => string) {
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(), sets = new Map<string, { in: string; mat: T.Material; cast: boolean; get: boolean; parts: T.BufferGeometry[] }>(), done: T.Mesh[] = [];
  const visit = (o: T.Object3D) => {
    if (leave.includes(o)) return;
    const m = o as T.Mesh;
    if (m.isMesh && !(m as unknown as T.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && !m.material.transparent) {
      let where = ''; if (zone) { m.geometry.computeBoundingSphere(); const c = m.geometry.boundingSphere!.center.clone().applyMatrix4(m.matrixWorld); where = zone(c.x, c.z); }
      const key = where + m.material.uuid + m.castShadow + m.receiveShadow, set = sets.get(key) ?? { in: where, mat: m.material, cast: m.castShadow, get: m.receiveShadow, parts: [] }; sets.set(key, set);
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.clearGroups();
      const place = back.clone().multiply(m.matrixWorld); if (flat && (m.material as Mat).isMeshStandardMaterial) flat(g, place, /Extrude|Shape/.test(m.geometry.type));
      set.parts.push(g.applyMatrix4(place)); done.push(m);
    }
    [...o.children].forEach(visit);
  };
  [...root.children].forEach(visit);
  done.forEach(m => { m.geometry.dispose(); if (m.children.length) { const hold = new T.Group(); hold.position.copy(m.position); hold.quaternion.copy(m.quaternion); hold.scale.copy(m.scale); hold.add(...m.children); m.parent!.add(hold); } m.removeFromParent(); });
  for (const s of sets.values()) { const o = new T.Mesh(mergeGeometries(s.parts), s.mat); o.castShadow = s.cast; o.receiveShadow = s.get; o.name = s.in; root.add(o); }
}

/** One of many copies: position, size, turn and colour. */
export interface Copy { p: number[]; s: number[]; q?: number[]; c?: T.Color }

/** The shapes, each added to `root` unless told otherwise. `glow` is the soft picture used for lights. */
export function kit(root: T.Object3D, glow: T.Texture) {
  const add = <O extends T.Object3D>(o: O, x = 0, y = 0, z = 0, to: T.Object3D = root) => { o.position.set(x, y, z); to.add(o); return o; };
  const mesh = (g: T.BufferGeometry, mat: T.Material | T.Material[], x = 0, y = 0, z = 0, to: T.Object3D = root) => { const o = new T.Mesh(g, mat); o.castShadow = o.receiveShadow = true; return add(o, x, y, z, to); };
  const box = (w: number, h: number, d: number, mat: T.Material, x = 0, y = 0, z = 0, to: T.Object3D = root, round = 0.012) => mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z, to);
  const tube = (a: number, b: number, h: number, mat: T.Material, x = 0, y = 0, z = 0, to: T.Object3D = root, n = 20) => mesh(new T.CylinderGeometry(a, b, h, n), mat, x, y, z, to);
  const light = (size: number, colour: string, x: number, y: number, z: number, to: T.Object3D = root, opacity = 0.7) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: colour, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity })); s.scale.setScalar(size); return add(s, x, y, z, to); };
  /** Many copies of one shape, drawn in one go. */
  const many = (g: T.BufferGeometry, mat: T.Material, list: Copy[], to: T.Object3D = root) => {
    const o = new T.InstancedMesh(g, mat, list.length), h = new T.Object3D();
    list.forEach((e, i) => { h.position.set(e.p[0], e.p[1], e.p[2]); h.rotation.set(e.q?.[0] ?? 0, e.q?.[1] ?? 0, e.q?.[2] ?? 0); h.scale.set(e.s[0], e.s[1], e.s[2]); h.updateMatrix(); o.setMatrixAt(i, h.matrix); if (e.c) o.setColorAt(i, e.c); });
    o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o;
  };
  return { add, mesh, box, tube, light, many };
}
