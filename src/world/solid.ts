// Turns a project drawing into a solid, lit 3D model. The way flat shapes become rounded solids follows Canvas UI's
// Liquid Object by David Haz (https://canvasui.dev, MIT with Commons Clause).
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const NS = 'http://www.w3.org/2000/svg';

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

/** The pieces of a drawing, each a mesh, in the order they were drawn. The drawing is 400 by 260, with its middle at 200, -130. */
export function solid(pic: string, lite = false): T.Group | null {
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
      const m = new T.Mesh(g, shadow && lit ? new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: clear, depthWrite: false }) : new T.MeshStandardMaterial({ color: colour, roughness: 0.42, metalness: 0.02, transparent: clear < 0.99, opacity: clear, depthWrite: clear > 0.5, emissive: lit ? colour : '#000', emissiveIntensity: lit ? 0.75 : 0 }));
      m.castShadow = clear > 0.7; m.receiveShadow = true; m.renderOrder = clear < 0.99 ? made + 1 : 0; group.add(m); made++;
    }
    if (st.stroke && st.stroke !== 'none' && Number(st.strokeWidth) > 0) for (const sub of path.subPaths) {
      const g = SVGLoader.pointsToStroke(sub.getPoints(), st as never, 6, 0.01); if (!g) continue;
      const colour = new T.Color().setStyle(String(st.stroke)), k = see * Number(st.strokeOpacity ?? 1), wide = Number(st.strokeWidth); 
      for (const lift of wide > 2.5 && k > 0.6 ? [0, 0.7, 1.4] : [0]) { const c = g.clone(); c.translate(0, 0, -z - 0.9 - lift); c.rotateX(Math.PI); const m = new T.Mesh(c, new T.MeshStandardMaterial({ color: colour, side: T.DoubleSide, roughness: 0.5, transparent: k < 0.99, opacity: k })); m.castShadow = wide > 2.5 && k > 0.6; m.renderOrder = made + 1; group.add(m); }
      g.dispose(); made++;
    }
  }
  return made ? group : null;
}

