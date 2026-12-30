// The sky and what comes out of it, shared by the street and by the clouds above it.
import * as T from 'three';
import type { Season } from '../lib/season';
import { clouds, dice, halo, heaven, moonFace, pause, puffs } from './textures';

const c1 = new T.Color(), c2 = new T.Color(), blend = (c: T.Color, x: string, y: string, k: number) => c.copy(c1.set(x)).lerp(c2.set(y), k);

/** The sky all the way round: blue with clouds by day, and stars and a moon at night. */
export async function heavens(scene: T.Object3D, small: boolean, ratio: number) {
  const r = dice(31);
  const ball = new T.SphereGeometry(70, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.56), sky = (map: T.Texture, order: number, clear: boolean) => { const o = new T.Mesh(ball, new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, depthWrite: false, depthTest: true, transparent: clear, toneMapped: false })); o.renderOrder = order; o.position.y = -6; scene.add(o); return o; };
  const dayMap = heaven(false); await pause(); const nightMap = heaven(true); await pause(); const cloudMap = clouds(); cloudMap.wrapS = T.RepeatWrapping; cloudMap.wrapT = T.RepeatWrapping; cloudMap.repeat.set(1, 2);
  const daySky = sky(dayMap, -9, false), nightSky = sky(nightMap, -8, true), over = sky(cloudMap, -7, true), grey = new T.Mesh(ball, new T.MeshBasicMaterial({ color: '#aab2b8', side: T.BackSide, fog: false, transparent: true, depthWrite: false, toneMapped: false })); grey.renderOrder = -6; grey.position.y = -6; scene.add(grey); 
  const starAt: number[] = [], starColour: number[] = []; for (let i = 0; i < 1500; i++) { const a = r() * Math.PI * 2, y = r() ** 1.2, h = Math.sqrt(1 - y * y * 0.9), k = 0.6 + r() ** 3 * 1.2; starAt.push(Math.cos(a) * h * 62, y * 58, Math.sin(a) * h * 62); const c = new T.Color(r() > 0.8 ? '#ffdcb0' : '#e4edff').multiplyScalar(k); starColour.push(c.r, c.g, c.b); }
  const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(starAt, 3)).setAttribute('color', new T.Float32BufferAttribute(starColour, 3)), new T.PointsMaterial({ map: halo(), size: (small ? 5.5 : 6.5) * ratio, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: T.AdditiveBlending })); stars.renderOrder = -7.8; scene.add(stars);
  const moon = new T.Sprite(new T.SpriteMaterial({ map: moonFace(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); moon.position.set(18, 20.5, -52); moon.scale.setScalar(11); moon.renderOrder = -7.5; scene.add(moon);
  return {
    /** `dull` is how much grey covers it, from 0 to 1. */
    paint(night: number, dull: number, snowy: boolean) {
      const mix = (x: number, y: number) => x + (y - x) * night;
      nightSky.material.opacity = night; nightSky.visible = night > 0.01; daySky.visible = night < 0.999; // never two whole skies on top of each other
      moon.material.opacity = night * (1 - dull * 0.7); moon.visible = night > 0.01; stars.material.opacity = night * (1 - dull * 0.85); stars.visible = stars.material.opacity > 0.01;
      over.material.opacity = mix(snowy ? 1 : 0.9, snowy ? 0.3 : 0.14 + dull * 0.4); blend(over.material.color, '#ffffff', '#4a5a74', night);
      blend(grey.material.color, '#b4bdc4', '#1a2433', night); grey.material.opacity = snowy ? mix(0.55, 0.1) : dull * mix(0.85, 0.72); grey.visible = grey.material.opacity > 0.01;
    },
    turn(time: number) { over.rotation.y = time * 0.004; }, moon,
  };
}

// Things that fall. The graphics card moves them, so even heavy snow costs the page nothing.
const FALL_V = `attribute vec3 seed;uniform float t,size,speed,sway,high;varying float s;varying float turn;
void main(){vec3 p=position;float f=speed*(.7+seed.x*.6);p.y=mod(p.y-t*f,high);p.x+=sin(t*(.4+seed.y)+seed.z*6.3)*sway;p.z+=cos(t*(.3+seed.z)+seed.x*6.3)*sway;
s=seed.y;turn=seed.z*6.3+t*(seed.x-.5)*2.4;vec4 e=modelViewMatrix*vec4(p,1.);gl_PointSize=min(42.,size*(.6+seed.y*.8)/-e.z);gl_Position=projectionMatrix*e;}`;
const FALL_F = `uniform vec3 a,b;uniform float k,leaf;varying float s,turn;
void main(){vec2 q=gl_PointCoord-.5;float c=cos(turn),d=sin(turn);q=mat2(c,-d,d,c)*q;if(leaf>.5)q.x*=2.1;float l=1.-smoothstep(leaf>.5?.4:.08,.5,length(q));
gl_FragColor=vec4(mix(a,b,s),l*k);
#include <colorspace_fragment>
}`;
/** Snow in winter, petals in spring, specks of light in summer and leaves in autumn. */
export function falling(season: Season, small: boolean) {
  const r = dice(17);
  const cloth = (n: number, high: number) => { const p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 26, r() * high, 9 - r() * 26], i * 3); s.set([r(), r(), r()], i * 3); } return new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(p, 3)).setAttribute('seed', new T.BufferAttribute(s, 3)); };
  const drift = { winter: ['#ffffff', '#e6eef8', small ? 420 : 1100, 36, 0.95, 0.35, 0], spring: ['#f8d9e0', '#eaa1b6', small ? 26 : 54, 60, 0.5, 0.8, 1], summer: ['#fff3cf', '#ffe9a8', small ? 16 : 34, 18, 0.12, 1.1, 0], autumn: ['#c9682a', '#dba53a', small ? 26 : 54, 88, 0.75, 1, 1] }[season] as [string, string, number, number, number, number, number];
  const fall = new T.Points(cloth(drift[2], 11), new T.ShaderMaterial({ vertexShader: FALL_V, fragmentShader: FALL_F, transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, size: { value: 1 }, speed: { value: drift[4] }, sway: { value: drift[5] }, high: { value: 11 }, a: { value: new T.Color(drift[0]) }, b: { value: new T.Color(drift[1]) }, k: { value: 0.9 }, leaf: { value: drift[6] } } })); fall.frustumCulled = false
  const u = fall.material.uniforms, snowy = season === 'winter';
  return {
    points: fall,
    paint(night: number) { u.a.value.set(drift[0]).multiplyScalar(1 - night * (snowy ? 0.25 : 0.45)); u.b.value.set(drift[1]).multiplyScalar(1 - night * (snowy ? 0.3 : 0.5)); },
    move(time: number, ratio: number) { u.t.value = time % 3000; u.size.value = drift[3] * ratio * (small ? 1.5 : 1.25); },
  };
}

/** The colour of a cloud. */
export const cloudColour = (c: T.Color, night: number) => blend(c, '#ffffff', '#8b9dc0', night);
/** Clouds right in front of you. At 1 they hide everything, and below that they part to the sides. */
export function clouding(scene: T.Scene, small: boolean) {
  const map = puffs(3), many = small ? 7 : 11, r = dice(5), root = new T.Group(), full = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false }));
  const all = Array.from({ length: many }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })), a = i / many * Math.PI * 2; s.userData = { x: Math.cos(a) * (0.55 + r() * 0.25), y: Math.sin(a) * (0.5 + r() * 0.25), z: 0.8 + r() * 0.5 }; s.renderOrder = 51 + i; root.add(s); return s; });
  full.renderOrder = 50; root.add(full); root.visible = false; scene.add(root); const right = new T.Vector3(), up = new T.Vector3(), ahead = new T.Vector3();
  return {
    paint(night: number) { for (const s of all) cloudColour(s.material.color, night); cloudColour(full.material.color, night).multiplyScalar(0.93); },
    set(k: number, eye: T.PerspectiveCamera) {
      root.visible = k > 0.002; if (!root.visible) return;
      const far = 3, hh = Math.tan(T.MathUtils.degToRad(eye.fov / 2)) * far, hw = hh * eye.aspect, e = 1 - k, out = 1 + e * e * 2.6; eye.matrixWorld.extractBasis(right, up, ahead);
      const at = (o: T.Object3D, x: number, y: number) => o.position.copy(eye.position).addScaledVector(ahead, -far).addScaledVector(right, x).addScaledVector(up, y);
      at(full, 0, 0); full.scale.set(hw * 4, hh * 4, 1); full.material.opacity = T.MathUtils.smoothstep(k, 0.5, 0.95);
      for (const s of all) { const { x, y, z } = s.userData as { x: number; y: number; z: number }; at(s, x * hw * 1.1 * out, y * hh * 1.1 * out); const size = Math.max(hw, hh) * 2.3 * z * (1 + e * 0.5); s.scale.set(size * 1.4, size, 1); s.material.opacity = T.MathUtils.smoothstep(k, 0, 0.45); }
    },
  };
}
