// What the small characters on the street do when you press them: the snowmen hop and lose their hats, the cat gets a cuddle, and the postbox sends a paper plane.
import * as T from 'three';
import type { Mat } from './kit';

/** A snowman that can hop. `hat` flies off its head and comes down again. */
export interface Hopper { all: T.Group; hat: T.Group; y: number; turn: number }
export function antics(scene: T.Object3D, root: T.Object3D, std: (o: T.MeshStandardMaterialParameters) => Mat, box: T.Vector3, cat: T.Vector3, said: (what: string, strength?: number) => void) {
  // a dart, folded from one sheet
  const p = [[0, 0, 0.5], [-0.3, 0.05, -0.38], [-0.045, 0.02, -0.38], [0, -0.13, -0.38], [0.045, 0.02, -0.38], [0.3, 0.05, -0.38]], tri = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]], g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(tri.flat().flatMap(i => p[i]), 3)); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(24), 2));
  const plane = new T.Mesh(g, std({ color: '#fbfaf5', side: T.DoubleSide, roughness: 0.8 })); plane.visible = false; root.add(plane);
  const path = new T.CatmullRomCurve3([[0, 0, 0], [0.6, 0.9, 1.4], [3, 2.1, 2.4], [6.8, 2.4, 0.9], [9.6, 2.8, -2.2], [7, 3.6, -5], [3.4, 4.4, -3.6], [2.6, 5.4, -0.2], [6.2, 6.8, -1.2], [8.6, 9.2, -8], [6, 13, -18], [1, 17, -30]].map(q => new T.Vector3(...q as [number, number, number]).add(box)));
  const at = new T.Vector3(), ahead = new T.Vector3(), later = new T.Vector3(); let flown = 99;
  // hearts
  const c = document.createElement('canvas'); c.width = c.height = 64; const d = c.getContext('2d')!; d.fillStyle = '#fff'; d.beginPath(); d.moveTo(32, 56); d.bezierCurveTo(-8, 28, 8, 4, 32, 20); d.bezierCurveTo(56, 4, 72, 28, 32, 56); d.fill(); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace;
  const hearts = Array.from({ length: 6 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map, color: ['#e0566a', '#f08a8f', '#d8405a'][i % 3], transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; scene.add(s); return s; }); let loved = 99;
  const hops = new Map<Hopper, number>();
  return {
    plane, post() { if (flown < 5) return; flown = 0; said('paper'); }, cuddle() { if (loved < 1.2) return; loved = 0; said('purr'); }, hop(who: Hopper) { if ((hops.get(who) ?? 9) < 1.1) return; hops.set(who, 0); said('boing'); },
    /** How much the cat is enjoying itself, from 0 to 1. */
    joy: () => (loved < 2.6 ? Math.sin(Math.PI * loved / 2.6) : 0),
    step(dt: number, time: number) {
      flown += dt; const k = flown / 6.4; plane.visible = k < 1; if (k < 1) { const e = k < 0.12 ? k * k / 0.24 : 0.06 + (k - 0.12) * 1.068; path.getPointAt(Math.min(1, e), at); path.getPointAt(Math.min(1, e + 0.02), ahead); path.getPointAt(Math.min(1, e + 0.05), later); plane.position.copy(at); if (ahead.distanceToSquared(at) > 1e-6) plane.lookAt(ahead); const a = ahead.sub(at).normalize(), b = later.sub(at).normalize(); plane.rotateZ(Math.max(-1, Math.min(1, (a.z * b.x - a.x * b.z) * -5)) + Math.sin(time * 3) * 0.08); plane.scale.setScalar(Math.min(1, k * 14) * 0.9); }
      loved += dt; hearts.forEach((s, i) => { const t = loved - i * 0.22, q = t / 1.7; s.visible = q > 0 && q < 1; if (!s.visible) return; s.position.set(cat.x + Math.sin(t * 3 + i * 2) * 0.12 + (i % 3 - 1) * 0.12, cat.y + 0.55 + q * 0.85, cat.z + 0.1); s.scale.setScalar(0.17 * Math.min(1, q * 6)); s.material.opacity = 1 - q ** 3; });
      for (const [who, was] of hops) { const t = was + dt; hops.set(who, t); const n = Math.min(1, t / 1.05), j = Math.abs(Math.sin(n * Math.PI * 2)) * (1 - n * 0.45), land = Math.max(0, 1 - Math.abs((n * 2) % 1 - 0.02) * 9) * (1 - n); who.all.position.y = who.y + j * 0.3; const s = who.all.scale.x; who.all.scale.y = s * (1 + j * 0.07 - land * 0.12); who.all.rotation.y = who.turn + Math.sin(n * Math.PI) * 0.5; const f = Math.min(1, t / 0.95); who.hat.position.y = Math.sin(f * Math.PI) * 0.75; who.hat.rotation.y = f * Math.PI * 4; who.hat.rotation.z = Math.sin(f * Math.PI * 2) * 0.35; if (t > 1.1) { who.all.position.y = who.y; who.all.scale.y = s; who.all.rotation.y = who.turn; who.hat.position.y = who.hat.rotation.y = who.hat.rotation.z = 0; hops.delete(who); } }
    },
  };
}
