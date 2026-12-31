// The outside of The Workshop: charcoal paint, an oak door and an oak name board. Upstairs, wooden cogs turn slowly in a round, lit opening,
// a little hammer taps a nail on the ledge, and sawdust floats out into the light.
import * as T from 'three';
import { std } from '../kit';
import { dice, wood as timber } from '../textures';
import type { Front } from './types';
import { cog, display, lamplight, nameBoard } from './woodcogs';

const Y = 4.52, TAP = 2.6, UP = 1.02; // the middle of the round opening, the seconds between two taps, and how far the hammer is lifted
/** The three cogs: where they stand, how big they are, and how many teeth they have. Two that touch are one size plus the other apart. */
const A = { x: -0.29, y: -0.13, r: 0.5, n: 16 }, B = { r: 0.3125, n: 10, at: 0.62 }, C = { r: 0.25, n: 8, at: -0.5 };

export const wood: Front = {
  paint: '#3a3e43', wall: 'red', board: false, upstairs: false,
  dress(k) {
    const { g, w, wx, dx, m, box, tube, mesh, add, plane, front } = k, grain = timber(31, '#c98f52', '#8a5628', 1, 1, 1), oak = std({ ...grain, bumpScale: 1.1, roughness: 0.62 }), brass = std({ color: '#d9a94f', roughness: 0.3, metalness: 0.85 }), pale = std({ color: '#e6c793', roughness: 0.8 }), turned = std({ map: grain.map, color: '#d6b08a', roughness: 0.7 });
    // the door that the street made is painted like the shop, and this one is oak
    for (const o of g.children) if (Math.abs(o.position.x - dx + 0.46) < 0.02 && Math.abs(o.position.z + 0.1) < 0.02) o.traverse(p => { const q = p as T.Mesh; if (q.isMesh && q.material === front) q.material = oak; });
    // the name on an oak board, and what is in the window
    const name = nameBoard('The Workshop', grain.map!.image as CanvasImageSource); plane(w - 0.36, (w - 0.36) * 0.168, std({ map: name, roughness: 0.55 }), 0, 2.86, 0.135, g);
    for (const s of [-1, 1]) { box(0.13, 0.5, 0.2, oak, s * (w / 2 - 0.09), 2.86, 0.12, g); box(0.16, 0.07, 0.24, brass, s * (w / 2 - 0.09), 2.6, 0.13, g); }
    const goods = new T.MeshBasicMaterial({ map: display() }); plane(1.93, 1.58, goods, wx, 1.45, 0.028, g);
    // the round opening upstairs
    const light = new T.MeshBasicMaterial({ map: lamplight() }); mesh(new T.CircleGeometry(0.98, 48), light, 0, Y, -0.035, g).castShadow = false;
    const hoop = (out: number, inn: number, deep: number, mat: T.Material, z: number) => { const s = new T.Shape().absarc(0, 0, out, 0, Math.PI * 2, false) as T.Shape; s.holes.push(new T.Path().absarc(0, 0, inn, 0, Math.PI * 2, true) as T.Path); return mesh(new T.ExtrudeGeometry(s, { depth: deep, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 40 }), mat, 0, Y, z, g); };
    hoop(1.14, 0.98, 0.2, oak, -0.05); hoop(0.985, 0.93, 0.235, front, -0.05); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2, b = tube(0.026, 0.026, 0.03, brass, Math.cos(a) * 1.06, Y + Math.sin(a) * 1.06, 0.17, g, 12); b.rotation.x = Math.PI / 2; }
    if (k.snowy) { const s = mesh(new T.TorusGeometry(1.13, 0.06, 8, 26, 1.7), m.snow, 0, Y, 0.06, g); s.rotation.z = Math.PI / 2 - 0.85; s.scale.z = 1.7; }
    // the cogs. Each one is turned so that its teeth fall between those of its neighbour
    const wheel = (x: number, y: number, r: number, n: number, z: number, arms: number) => { const o = add(new T.Group(), x, y, z, g); mesh(cog(r, n, arms, 0.075), turned, 0, 0, 0, o); const hub = tube(r * 0.17 + 0.025, r * 0.17 + 0.025, 0.12, brass, 0, 0, 0.01, o, 18); hub.rotation.x = Math.PI / 2; k.moves(o); return o; };
    const big = wheel(A.x, Y + A.y, A.r, A.n, 0.075, 5), small = [B, C].map(c => ({ o: wheel(A.x + Math.cos(c.at) * (A.r + c.r), Y + A.y + Math.sin(c.at) * (A.r + c.r), c.r, c.n, 0.075, 4), c }));
    const turn = (a: number) => { big.rotation.z = a; for (const { o, c } of small) o.rotation.z = (c.at * (A.n + c.n) + Math.PI * c.n - Math.PI) / c.n - a * A.n / c.n; };
    // the hammer on the ledge, beside the cogs
    const ledge = add(new T.Group(), 1.4, 3.35, 0.19, g); ledge.scale.setScalar(1.16); box(0.28, 0.17, 0.14, pale, 0, 0.085, 0, ledge); box(0.07, 0.4, 0.09, oak, -0.54, 0.2, -0.02, ledge); const pin = tube(0.024, 0.024, 0.16, brass, -0.54, 0.33, 0.02, ledge, 12); pin.rotation.x = Math.PI / 2;
    tube(0.012, 0.012, 0.11, m.iron, 0, 0.21, 0.02, ledge, 8).castShadow = false; const arm = add(new T.Group(), -0.54, 0.33, 0.06, ledge); box(0.6, 0.038, 0.038, oak, 0.26, 0, 0, arm); tube(0.055, 0.055, 0.17, m.iron, 0.54, -0.012, -0.03, arm, 14); tube(0.061, 0.061, 0.03, brass, 0.54, 0.05, -0.03, arm, 14); k.moves(arm);
    // a bench end and a crate of planks under the window
    for (const [x, h, s, mat] of [[1.12, 0.92, 0.09, pale], [1.25, 1.06, -0.04, oak], [1.37, 0.84, -0.12, pale]] as const) { const p = box(0.11, h, 0.03, mat, x, 0.05 + h / 2, 0.42, g); p.rotation.set(-0.16, 0, s); } for (const y of [0.1, 0.24, 0.38]) { box(0.56, 0.11, 0.03, oak, 1.25, y, 0.62, g); for (const s of [-1, 1]) box(0.03, 0.11, 0.3, oak, 1.25 + s * 0.27, y, 0.48, g); }
    // a brass lantern beside the door
    const lx = -0.5; box(0.05, 0.05, 0.16, brass, lx, 2.3, 0.18, g); box(0.13, 0.19, 0.13, m.lamp, lx, 2.13, 0.26, g).castShadow = false; box(0.17, 0.03, 0.17, brass, lx, 2.24, 0.26, g); box(0.17, 0.03, 0.17, brass, lx, 2.02, 0.26, g);
    k.halo(1, '#ffc263', lx, 2.13, 0.4, 0.55); k.halo(3.3, '#ffbe5c', 0, Y, 0.4, 0.42);
    // sawdust: it leaves the opening, floats down and outwards, and fades
    const r = dice(77), n = k.small ? 46 : 90, spots = new Float32Array(n * 3), own = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, q = Math.sqrt(r()) * 0.7; spots.set([Math.cos(a) * q, Y - 0.25 + Math.sin(a) * q * 0.7, 0.2], i * 3); own.set([r(), 0.6 + r() * 0.7, r() * 6.28], i * 3); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(spots, 3)); geo.setAttribute('own', new T.BufferAttribute(own, 3));
    const dust = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, n: { value: 0 }, k: { value: 0 }, s: { value: k.small ? 1.3 : 1 } },
      vertexShader: 'attribute vec3 own;uniform float t,s;varying float f;void main(){float a=fract(own.x+t*.052*own.y);vec3 p=position;p.z+=a*1.5+a*a*.5;p.y-=a*a*2.3-.22*a;p.x+=sin(own.z+t*.6+a*5.)*.16*(.4+a);f=smoothstep(0.,.1,a)*(1.-smoothstep(.55,1.,a));vec4 e=modelViewMatrix*vec4(p,1.);gl_PointSize=s*(10.+own.y*9.)*projectionMatrix[1][1]/-e.z*1.35;gl_Position=projectionMatrix*e;}',
      fragmentShader: 'uniform float n,k;varying float f;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(.93,.72,.4),vec3(1.,.8,.42),n),smoothstep(.5,.12,d)*f*(.62+.2*n+.15*k));}' });
    const cloud = new T.Points(geo, dust); cloud.frustumCulled = false; g.add(cloud); k.moves(cloud);
    let a = 0.2, late = 0; turn(a); arm.rotation.z = 0.02;
    return {
      paint(night, open) { const warm = 0.62 + 0.38 * Math.max(night, open); turned.color.set('#d9b48e').multiplyScalar(1 - 0.5 * night); light.color.set('#ffc66e').multiplyScalar(warm * (1 + 0.12 * open)); goods.color.setScalar(0.66 + 0.14 * night + 0.14 * open); dust.uniforms.n.value = night; dust.uniforms.k.value = open; },
      step(dt, time, _night, open, still) {
        a += dt * (0.2 + 0.5 * open); turn(a); if (still) { arm.rotation.z = 0.02; return; } dust.uniforms.t.value = time;
        // two quick taps, then a rest. While someone points at the shop it taps without resting
        late = (late + dt * (1 + open * 0.6)) % TAP; const j = late < 1.3 ? (late % 0.65) / 0.65 : open > 0.5 ? (late % 0.65) / 0.65 : 0, lift = j < 0.6 ? Math.sin(j / 0.6 * Math.PI / 2) : j < 0.78 ? 1 - ((j - 0.6) / 0.18) ** 2 : 0;
        arm.rotation.z = 0.02 + lift * UP * 0.62;
      },
    };
  },
};
