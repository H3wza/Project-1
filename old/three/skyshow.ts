// What happens in the sky over the street: fireworks at night, balloons by day, and northern lights on clear winter nights.
import * as T from 'three';
import type { Copy, Mat } from './kit';
import { dice } from './textures';

const BURST_V = `uniform float t,ratio;uniform vec4 o[COUNT];uniform vec4 k[COUNT];uniform vec3 a[COUNT],b[COUNT];attribute vec3 way;attribute vec2 seed;attribute float n;varying vec3 c;varying float f;
void main(){int i=int(n+.5);vec4 q=o[i],z=k[i];float s=t-q.w,l=z.y*(.75+seed.x*.35);
if(s<0.||s>l){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}
float e=1.-exp(-s*2.6),u=s/l;vec3 p=q.xyz+way*z.x*e;p.y-=s*s*.55+z.z*s*s*.9*seed.y;
c=mix(vec3(1.,.96,.86),mix(a[i],b[i],step(.6,seed.y)),smoothstep(0.,.22,s));f=(1.-u*u)*(u>.55?.45+.55*sin(s*38.+seed.x*60.):1.);
vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=ratio*(430.+260.*seed.x)*(1.1-u*.55)/-v.z;gl_Position=projectionMatrix*v;}`;
const SPOT_F = 'uniform sampler2D map;varying vec3 c;varying float f;void main(){float g=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(c*f*(g*1.5+smoothstep(.35,1.,g)*3.),1.);}';
const PAIRS = [['#ffb347', '#fff1c4'], ['#ff5d5d', '#ffd0a0'], ['#5fd0ff', '#d9f3ff'], ['#8be28b', '#f4ffc2'], ['#ff8ad0', '#ffe0f2'], ['#b79bff', '#e9ddff'], ['#ffd24a', '#ff8a3c']].map(p => p.map(c => new T.Color(c)));

/** Fireworks. Each one is a rocket that climbs, and then a ball of sparks that all live on the graphics card. */
export function fireworks(scene: T.Object3D, glow: T.Texture, small: boolean, said: (what: string, strength?: number) => void) {
  const COUNT = small ? 5 : 9, EACH = small ? 110 : 210, r = dice(8), way: number[] = [], seed: number[] = [], n: number[] = [];
  for (let i = 0; i < COUNT; i++) for (let j = 0; j < EACH; j++) { const y = 1 - 2 * (j + 0.5) / EACH, w = Math.sqrt(1 - y * y), a = j * 2.39996, k = 0.9 + r() * 0.14; way.push(Math.cos(a) * w * k, y * k, Math.sin(a) * w * k); seed.push(r(), r()); n.push(i); }
  const u = { t: { value: 0 }, ratio: { value: 1 }, map: { value: glow }, o: { value: Array.from({ length: COUNT }, () => new T.Vector4(0, 0, 0, -99)) }, k: { value: Array.from({ length: COUNT }, () => new T.Vector4(7, 2, 0, 0)) }, a: { value: Array.from({ length: COUNT }, () => new T.Color()) }, b: { value: Array.from({ length: COUNT }, () => new T.Color()) } };
  const mat = new T.ShaderMaterial({ vertexShader: BURST_V.replaceAll('COUNT', String(COUNT)), fragmentShader: SPOT_F, uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const all = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(new Float32Array(way.length), 3)).setAttribute('way', new T.Float32BufferAttribute(way, 3)).setAttribute('seed', new T.Float32BufferAttribute(seed, 2)).setAttribute('n', new T.Float32BufferAttribute(n, 1)), mat); all.frustumCulled = false; all.renderOrder = -5; all.visible = false; scene.add(all);
  const rockets = Array.from({ length: COUNT }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ffdf9e', transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); s.scale.set(0.9, 3.4, 1); s.visible = false; s.renderOrder = -5; scene.add(s); return s; });
  // a year, written in sparks
  const wu = { t: { value: -99 }, ratio: u.ratio, map: { value: glow } }; let words: T.Points | null = null, wordsAt = -99;
  function year(text: string) {
    const c = document.createElement('canvas'); c.width = 230; c.height = 84; const g = c.getContext('2d', { willReadFrequently: true })!; g.font = '700 92px "Familjen Grotesk", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 115, 47); const px = g.getImageData(0, 0, 230, 84).data, to: number[] = [], sd: number[] = [], gap = small ? 6 : 4.5;
    for (let y = 0; y < 84; y += gap) for (let x = 0; x < 230; x += gap) if (px[(Math.floor(y) * 230 + Math.floor(x)) * 4 + 3] > 120) { to.push((x - 115) * 0.085, (42 - y) * 0.085, 0); sd.push(r(), r()); }
    const p = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(to, 3)).setAttribute('seed', new T.Float32BufferAttribute(sd, 2)), new T.ShaderMaterial({ uniforms: wu, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fragmentShader: SPOT_F,
      vertexShader: 'uniform float t,ratio;attribute vec2 seed;varying vec3 c;varying float f;void main(){float e=1.-exp(-t*3.2),u=t/4.6;vec3 p=position*e;p.y-=max(0.,t-2.8)*max(0.,t-2.8)*(.35+seed.y*.5);p.x+=sin(t*1.7+seed.x*6.3)*.05;c=mix(vec3(1.,.95,.82),mix(vec3(1.,.72,.3),vec3(1.,.9,.62),seed.y),smoothstep(0.,.5,t));f=(t<0.||u>1.?0.:1.-smoothstep(.65,1.,u))*(.72+.28*sin(t*16.+seed.x*50.));vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=ratio*(400.+120.*seed.x)/-v.z;gl_Position=projectionMatrix*v;}' }));
    p.frustumCulled = false; p.visible = false; p.renderOrder = -5; scene.add(p); return p;
  }
  interface Shot { i: number; at: T.Vector3; from: T.Vector3; start: number; boom: number; c: T.Color; far: number; gone?: boolean }
  let shots: Shot[] = [], next = 0, clock = 0; const flash = new T.Color();
  return {
    /** Sends one up, so that it opens at this point. */
    launch(at: T.Vector3, late = 0, quick = false) {
      const i = next++ % COUNT, [a, b] = PAIRS[Math.floor(Math.random() * PAIRS.length)], climb = quick ? 0.75 : 1.05, start = clock + late; shots = shots.filter(s => s.i !== i); shots.push({ i, at: at.clone(), from: new T.Vector3(at.x + (Math.random() - 0.5) * 5, Math.min(at.y - 9, 2), at.z), start, boom: start + climb, c: a, far: at.length() });
      u.o.value[i].set(at.x, at.y, at.z, start + climb); u.k.value[i].set(5.2 + Math.random() * 3.2, 1.9 + Math.random() * 0.9, Math.random() > 0.7 ? 1 : 0, 0); u.a.value[i].copy(a); u.b.value[i].copy(b);
    },
    /** Writes a year in the sky. */
    write(text: string, at: T.Vector3) { words ??= year(text); words.position.copy(at); wordsAt = clock + 0.2; },
    /** Moves everything on. Returns the colour of the light that falls on the street, or null when the sky is quiet. */
    step(time: number, ratio: number): T.Color | null {
      clock = time; u.t.value = time; u.ratio.value = ratio; flash.setRGB(0, 0, 0); let lit = false;
      for (const s of shots) {
        const k = (time - s.start) / (s.boom - s.start), o = rockets[s.i]; if (k >= 0 && k < 1) { if (!o.visible) said('rocket'); o.visible = true; o.position.lerpVectors(s.from, s.at, 1 - (1 - k) ** 2); o.material.opacity = 0.9 * (1 - k * k * 0.6); } else o.visible = false;
        const q = time - s.boom; if (q >= 0) { if (!s.gone) { s.gone = true; said('boom', Math.max(0.35, 1 - Math.abs(s.at.x) / 60)); } const b = Math.exp(-q * 3.4); flash.r += s.c.r * b; flash.g += s.c.g * b; flash.b += s.c.b * b; lit ||= q < 1.6; }
      }
      shots = shots.filter(s => time < s.boom + 3.4); all.visible = shots.length > 0;
      if (words) { const q = time - wordsAt; wu.t.value = q; words.visible = q > 0 && q < 4.6; if (words.visible) { const b = Math.exp(-q * 1.4) * 1.3; flash.r += b; flash.g += b * 0.75; flash.b += b * 0.4; lit = true; } }
      return lit ? flash : null;
    },
    /** True while something is still in the air. */
    going: () => shots.length > 0 || !!words?.visible,
  };
}

/** Party balloons that float up over the roofs by day. */
export function balloons(many: (g: T.BufferGeometry, mat: T.Material, list: Copy[]) => T.InstancedMesh, std: (o: T.MeshStandardMaterialParameters) => Mat, small: boolean) {
  const N = small ? 9 : 16, tints = ['#c8402f', '#e8a93a', '#3f8a86', '#f1ede4', '#3c5f8c', '#d9734a'].map(c => new T.Color(c)), shape = new T.LatheGeometry([[0.001, -0.62], [0.06, -0.6], [0.035, -0.55], [0.2, -0.36], [0.38, -0.08], [0.44, 0.16], [0.4, 0.36], [0.26, 0.52], [0.001, 0.58]].map(([x, y]) => new T.Vector2(x, y)), small ? 14 : 22), none: Copy[] = Array.from({ length: N }, (_, i) => ({ p: [0, -50, 0], s: [1, 1, 1], c: tints[i % tints.length] }));
  shape.computeVertexNormals(); const skins = many(shape, std({ color: '#ffffff', roughness: 0.35 }), none), strings = many(new T.CylinderGeometry(0.008, 0.008, 1.5, 4).translate(0, -1.36, 0), std({ color: '#f1ede4' }), none.map(({ p, s }) => ({ p, s }))), h = new T.Object3D(), list = none.map(() => ({ start: -99, x: 0, y: 0, z: 0, s: 1, k: 0 })); for (const o of [skins, strings]) { o.castShadow = o.receiveShadow = false; o.visible = false; }
  let next = 0;
  return {
    launch(at: T.Vector3, time: number, count = 4) { for (let j = 0; j < count; j++) { const b = list[next++ % N]; Object.assign(b, { start: time + j * 0.16, x: at.x + (Math.random() - 0.5) * 3.4, y: at.y - 3.4 - Math.random() * 1.6, z: at.z + (Math.random() - 0.5) * 3, s: 0.8 + Math.random() * 0.5, k: Math.random() * 6 }); } },
    step(time: number) {
      let any = false; list.forEach((b, i) => { const t = time - b.start, on = t > 0 && t < 14; any ||= on; if (on) { h.position.set(b.x + Math.sin(t * 0.7 + b.k) * 0.5 + t * 0.22, b.y + t * (1.15 + b.s * 0.3), b.z); h.rotation.set(Math.sin(t * 1.1 + b.k) * 0.1, b.k, Math.sin(t * 0.9 + b.k) * 0.13); h.scale.setScalar(b.s * Math.min(1, t * 2.5) * Math.min(1, (14 - t) / 2)); } else { h.position.set(0, -50, 0); h.scale.setScalar(0.001); } h.updateMatrix(); skins.setMatrixAt(i, h.matrix); strings.setMatrixAt(i, h.matrix); });
      if (any || skins.visible) { skins.instanceMatrix.needsUpdate = strings.instanceMatrix.needsUpdate = true; } skins.visible = strings.visible = any; return any;
    },
  };
}

/** Curtains of green light far behind the roofs. */
export function aurora(scene: T.Object3D) {
  const mat = new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform float t,k;
float h(float n){return fract(sin(n*127.1)*43758.5);}float w(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
float band(float x,float y,float s,float at){float low=at+.13*sin(x*5.+t*.11+s)+.07*sin(x*13.-t*.17+s*2.),up=y-low;if(up<0.)return exp(up*46.)*.5*w(x*20.+t*.2+s);
float ray=.45+.55*w(x*95.+s*9.+t*.35),slow=smoothstep(.22,.8,w(x*6.+t*.07+s*3.));return exp(-up*(4.2+3.*w(x*30.-t*.1)))*ray*slow;}
void main(){float x=v.x,y=v.y,a=band(x,y,0.,.24),b=band(x,y,4.,.4)*.6;vec3 low=vec3(.12,.85,.5),mid=vec3(.1,.6,.62),top=vec3(.42,.26,.78);
vec3 c=a*mix(low,mix(mid,top,smoothstep(.35,.8,y)),smoothstep(.2,.55,y))+b*mix(mid,top,smoothstep(.4,.85,y));float e=smoothstep(0.,.16,x)*smoothstep(1.,.84,x)*smoothstep(1.,.7,y);gl_FragColor=vec4(c*e*k*1.55,1.);}` });
  const o = new T.Mesh(new T.CylinderGeometry(61, 61, 44, 40, 1, true, Math.PI - 1.35, 2.7), mat); o.position.set(0, 25, 0); o.renderOrder = -7.6; o.frustumCulled = false; scene.add(o);
  return { set(k: number, time: number) { mat.uniforms.k.value = k; mat.uniforms.t.value = time; o.visible = k > 0.01; } };
}
