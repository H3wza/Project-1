// The outside of The Art Studio: white bricks with splashes of paint, tall black windows, and a white sign with paint that slowly runs down it and changes colour.
import * as T from 'three';
import { splat } from '../paint';
import { rows } from '../textures';
import type { Front } from './types';

const PAINT = ['#f4586b', '#ff9b54', '#ffc53d', '#2fbfa7', '#3f74ea', '#b45fd0'];
const sheet = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const; };
const done = (c: HTMLCanvasElement, colour = true) => { const t = new T.CanvasTexture(c); if (colour) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };

/** The name, twice: the letters in red, and a wider line around them in green. */
function letters() {
  const [c, g] = sheet(1240, 328); g.fillStyle = '#000'; g.fillRect(0, 0, 1240, 328); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 150px "Familjen Grotesk", sans-serif'; g.globalCompositeOperation = 'lighter';
  g.strokeStyle = '#0f0'; g.lineWidth = 15; g.lineJoin = 'round'; g.strokeText('The Art Studio', 620, 134); g.fillStyle = '#0f0'; g.fillText('The Art Studio', 620, 134); g.fillStyle = '#f00'; g.fillText('The Art Studio', 620, 134); return done(c, false);
}
/** A little landscape, like the one that grows inside. */
function scene(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const s = g.createLinearGradient(0, 0, 0, h * 0.6); s.addColorStop(0, '#75609f'); s.addColorStop(0.6, '#f2876f'); s.addColorStop(1, '#ffc980'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#fff0bd'; g.beginPath(); g.arc(w * 0.42, h * 0.46, h * 0.09, 0, 7); g.fill();
  const hill = (c: string, pts: number[]) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let i = 0; i < pts.length; i += 2) g.lineTo(pts[i] * w, pts[i + 1] * h); g.lineTo(w, h); g.fill(); };
  hill('#9a7596', [0, 0.52, 0.16, 0.36, 0.3, 0.5, 0.46, 0.4, 0.62, 0.54, 1, 0.5]); hill('#478c50', [0, 0.56, 0.25, 0.52, 0.55, 0.6, 0.72, 0.28, 0.84, 0.24, 1, 0.36]); g.fillStyle = '#f4fbff'; g.fillRect(w * 0.73, h * 0.36, w * 0.04, h * 0.28); g.fillStyle = '#3f7d86'; g.fillRect(0, h * 0.62, w, h); g.fillStyle = '#ffd08f'; for (let i = 0; i < 4; i++) g.fillRect(w * (0.32 + i * 0.02), h * (0.67 + i * 0.05), w * (0.2 - i * 0.03), h * 0.016); hill('#4f9a4c', [0, 0.88, 0.4, 0.92, 1, 0.86]); g.restore();
}
const plant = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => { for (let i = 0; i < 9; i++) { const a = -1.57 + (i - 4) * 0.27, l = s * (0.75 + ((i * 7) % 4) * 0.12); g.fillStyle = i % 2 ? '#3f7f58' : '#5b9a68'; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.55, -l * 0.2, l, 0); g.quadraticCurveTo(l * 0.55, l * 0.2, 0, 0); g.fill(); g.restore(); } };
const wash = (g: CanvasRenderingContext2D, w: number, h: number) => { const s = g.createRadialGradient(w / 2, h * 0.3, h * 0.1, w / 2, h * 0.5, w * 0.72); s.addColorStop(0, '#fff1e2'); s.addColorStop(0.55, '#ffd9bf'); s.addColorStop(1, '#e2a080'); g.fillStyle = s; g.fillRect(0, 0, w, h); };

/** The shop window: a small easel, jars of paint, a plant, and the cat looking out. */
function display() {
  const W = 780, H = 640, [c, g] = sheet(W, H), dot = (x: number, y: number, a: number, b = a) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fill(); }; wash(g, W, H); g.fillStyle = '#f0a583'; g.beginPath(); g.arc(395, 260, 190, Math.PI, 0); g.lineTo(585, H); g.lineTo(205, H); g.fill(); g.fillStyle = '#8a5a38'; g.fillRect(0, 560, W, 80); g.fillStyle = '#b57c50'; g.fillRect(0, 560, W, 9);
  g.strokeStyle = '#9a6a42'; g.lineWidth = 15; g.lineCap = 'round'; for (const [a, b, p, q] of [[395, 100, 395, 540], [372, 130, 290, 562], [418, 130, 500, 562]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(p, q); g.stroke(); } g.fillStyle = '#fbf3ea'; g.fillRect(253, 168, 284, 200); scene(g, 260, 175, 270, 186); g.fillStyle = '#9a6a42'; g.fillRect(262, 368, 266, 15);
  plant(g, 112, 470, 190); g.fillStyle = '#6d3a62'; g.beginPath(); g.moveTo(66, 462); g.lineTo(158, 462); g.lineTo(142, 562); g.lineTo(82, 562); g.fill();
  PAINT.slice(0, 5).forEach((p, i) => { const x = 214 + i * 50; g.fillStyle = p; g.fillRect(x, 512, 40, 50); g.fillStyle = '#fff8f0'; g.fillRect(x - 3, 502, 46, 13); });
  // the cat
  g.fillStyle = '#5f6780'; dot(636, 500, 52, 66); dot(622, 545, 40, 20); dot(640, 408, 41, 36); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(640 + s * 38, 398); g.lineTo(640 + s * 31, 350); g.lineTo(640 + s * 6, 378); g.fill(); } g.strokeStyle = '#5f6780'; g.lineWidth = 17; g.beginPath(); g.moveTo(680, 545); g.quadraticCurveTo(748, 548, 734, 474); g.stroke(); g.fillStyle = '#fbf4ec'; dot(638, 492, 25, 40); dot(640, 424, 20, 14); dot(616, 556, 16, 9); dot(658, 556, 16, 9); g.fillStyle = '#7d2f60'; g.fillRect(610, 438, 60, 9); g.fillStyle = '#b5d878'; for (const s of [-1, 1]) dot(640 + s * 16, 404, 8, 9); g.fillStyle = '#20161f'; for (const s of [-1, 1]) dot(640 + s * 16, 404, 3.4, 8); g.fillStyle = '#e79a93'; dot(640, 418, 5, 3.6);
  return done(c);
}
/** What you see through the big window upstairs, and through the two small ones above it. */
function loft() {
  const W = 1000, H = 700, [c, g] = sheet(W, H); wash(g, W, H); const pic = (x: number, y: number, w: number, h: number, f: () => void) => { g.fillStyle = '#3a3038'; g.fillRect(x - 7, y - 7, w + 14, h + 14); g.fillStyle = '#fff6ec'; g.fillRect(x, y, w, h); g.save(); g.beginPath(); g.rect(x + 10, y + 10, w - 20, h - 20); g.clip(); f(); g.restore(); };
  pic(150, 220, 170, 220, () => { g.fillStyle = '#ff6a4d'; g.beginPath(); g.arc(250, 300, 42, 0, 7); g.fill(); g.fillStyle = '#6d3a62'; g.beginPath(); g.ellipse(200, 440, 110, 75, 0, 0, 7); g.fill(); g.fillStyle = '#2f62e8'; g.beginPath(); g.ellipse(290, 460, 110, 60, 0, 0, 7); g.fill(); });
  pic(400, 260, 200, 145, () => ['#ff4b4b', '#ffb703', '#12b3a6', '#6d3a62', '#e6399b'].forEach((p, i) => { g.strokeStyle = p; g.lineWidth = 24; g.beginPath(); for (let x = 400; x <= 610; x += 10) g.lineTo(x, 280 + i * 27 + Math.sin(x / 32) * 9); g.stroke(); }));
  plant(g, 800, 560, 260); g.fillStyle = '#fff6ee'; g.fillRect(752, 548, 96, 160); for (const [x, y, q] of [[250, 96, 54], [690, 120, 66]]) { g.strokeStyle = '#3a3038'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - q); g.stroke(); const s = g.createRadialGradient(x, y, q * 0.2, x, y, q * 2.4); s.addColorStop(0, '#fff'); s.addColorStop(0.38, '#fff8ea'); s.addColorStop(0.42, '#fff3dc88'); s.addColorStop(1, '#fff3dc00'); g.fillStyle = s; g.beginPath(); g.arc(x, y, q * 2.4, 0, 7); g.fill(); } return done(c);
}
const sign = (map: T.Texture) => new T.ShaderMaterial({
  transparent: true, uniforms: { map: { value: map }, t: { value: 40 }, k: { value: 1 }, warm: { value: new T.Color('#fff') }, c: { value: PAINT.map(x => new T.Color(x)) } },
  vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec2 v;uniform sampler2D map;uniform float t,k;uniform vec3 warm,c[6];
float h(float n){return fract(sin(n*127.1)*43758.5453);}
float join(float a,float b,float s){float q=clamp(.5+.5*(b-a)/s,0.,1.);return mix(b,a,q)-s*q*(1.-q);}
vec3 tint(float x){x=mod(x,6.);vec3 o=vec3(0.);for(int i=0;i<6;i++){float d=abs(x-float(i));d=min(d,6.-d);o+=c[i]*smoothstep(1.,0.,d);}return o;}
void main(){vec2 p=vec2(v.x*3.1,(1.-v.y)*.82);float e=fwidth(p.y)*1.2+.001,d=p.y-.075-.014*sin(p.x*7.+t*.06)-.008*sin(p.x*17.);float id=floor(p.x/.155);
for(float o=-1.;o<2.;o++){float n=id+o,a=h(n),b=h(n+31.),q=h(n+67.),f=fract(t*(.011+.013*b)+q),w=(.022+.024*a)*(1.-smoothstep(.9,1.,f)*.75),l=.09+.08*b+(.24+.42*a)*smoothstep(0.,.86,f)*(1.-smoothstep(.93,1.,f)*.9),x=p.x-(n+.5+(b-.5)*.35)*.155,y=p.y-l;
float s=length(vec2(x,max(y,0.)))-w*(1.+.35*smoothstep(-.09,0.,y));d=join(d,s,.035);}
float wet=smoothstep(e,-e,d),board=step(p.y,.62)*step(.012,p.x)*step(p.x,3.088);vec3 paint=tint(p.x*.62+t*.045);
float edge=smoothstep(-.02,0.,d);paint=mix(paint,paint*.78,edge*.7);paint+=.22*smoothstep(.010,.0,abs(d+.0135))*smoothstep(.05,.0,fract(p.x/.155)-.62)*step(.08,p.y);
vec4 q=texture2D(map,v);vec3 col=mix(vec3(.93,.885,.84),paint,wet);col*=1.-.16*(1.-wet)*smoothstep(.05,0.,d)*board;
float ring=smoothstep(.35,.65,q.g)*board,word=smoothstep(.35,.65,q.r)*board;col=mix(col,vec3(.96,.92,.88),ring*wet*.9);col=mix(col,vec3(.105,.03,.085),word);
gl_FragColor=vec4(col*k*warm,max(board,wet));
#include <colorspace_fragment>
}`,
});

export const art: Front = {
  paint: '#eba488', wall: 'white', board: false, upstairs: false,
  dress({ g, w, wx, m, std, plane, cap, box, tube, moves, halo, small }) {
    // white bricks, where the street only has plain white
    const clay = rows(53, '#f6f0e8', '#cfc4b8', 8, 26, 0.5, 0.5, 2); { const c = clay.map.image as HTMLCanvasElement, q = c.getContext('2d')!; q.globalAlpha = 0.52; q.fillStyle = '#f8f2ea'; q.fillRect(0, 0, c.width, c.height); } const brick = std({ ...clay, bumpScale: 1.6, roughness: 0.9 }), size = new T.Vector3(); g.traverse(o => { const x = o as T.Mesh; if (!x.isMesh || x.material !== m.white) return; x.geometry.computeBoundingBox(); if (x.geometry.boundingBox!.getSize(size).y > 1.2) x.material = brick; });
    const glass = (map: T.Texture | null, c = '#fff') => new T.MeshBasicMaterial({ map, color: c }), shop = glass(display()), high = glass(loft()), panes = glass(high.map), black = m.iron, Z = -0.05; plane(1.95, 1.6, shop, wx, 1.45, 0.03, g);
    // tall black windows upstairs
    const grid = (x: number, y: number, a: number, b: number, across: number, down: number, mat: T.Material, part = [0, 0, 1, 1]) => {
      const p = plane(a, b, mat, x, y, Z + 0.012, g), uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, part[0] + uv.getX(i) * part[2], part[1] + uv.getY(i) * part[3]);
      for (const s of [-1, 1]) { box(0.07, b + 0.07, 0.1, black, x + s * a / 2, y, Z + 0.04, g, 0.01); box(a + 0.07, 0.07, 0.1, black, x, y + s * b / 2, Z + 0.04, g, 0.01); } for (let i = 1; i < across; i++) box(0.035, b, 0.06, black, x - a / 2 + a * i / across, y, Z + 0.035, g, 0.006); for (let i = 1; i < down; i++) box(a, 0.035, 0.06, black, x, y - b / 2 + b * i / down, Z + 0.035, g, 0.006);
      box(a + 0.3, 0.1, 0.2, m.sill, x, y - b / 2 - 0.09, Z + 0.09, g, 0.01); cap(a + 0.26, 0.08, 0.17, x, y - b / 2, Z + 0.1, g);
    };
    grid(0, 4.85, 2.4, 1.75, 4, 3, high); for (const s of [-1, 1]) grid(s * 0.82, 7.1, 0.88, 1.35, 2, 3, panes, s < 0 ? [0.1, 0.1, 0.42, 0.8] : [0.52, 0.1, 0.42, 0.8]);
    // the sign, its lamps, and splashes of paint on the bricks
    const name = sign(letters()), s = new T.Mesh(new T.PlaneGeometry(3.1, 0.82), name); s.position.set(0, 2.76, 0.136); s.renderOrder = 2; g.add(s);
    for (const x of [-1.05, 0, 1.05]) { const a = tube(0.014, 0.014, 0.5, black, x, 3.6, 0.17, g, 8); a.rotation.x = Math.PI / 2; const b = tube(0.03, 0.09, 0.13, black, x, 3.53, 0.42, g, 18); b.rotation.x = 0.25; const l = tube(0.076, 0.076, 0.01, m.lamp, x, 3.467, 0.404, g, 16); l.rotation.x = 0.25; l.castShadow = false; halo(0.8, '#ffc9a0', x, 3.42, 0.46, 0.3); } halo(3.4, '#ffb394', 0, 2.8, 0.4, 0.1);
    const wet: [T.MeshBasicMaterial, T.Color][] = [], S = small ? 256 : 512, shapes = [splat(40, S), splat(54, S)]; for (const [i, c, x, y, z, turn] of [[0, 4, -1.12, 6.15, 1.0, 0], [1, 2, -0.52, 6.3, 0.6, 0.3], [1, 0, 1.2, 6.1, 0.86, 0], [0, 3, 0.02, 7.35, 0.7, 0], [1, 5, 1.42, 3.95, 0.5, 0.2]] as const) { const q = new T.MeshBasicMaterial({ map: shapes[i], color: PAINT[c], transparent: true, depthWrite: false }); wet.push([q, new T.Color(PAINT[c])]); plane(z, z, q, x, y, Z + 0.008 + i * 0.002, g).rotation.z = turn; }
    // a small easel on the pavement, and a pot with brushes
    { const X = -w / 2 + 0.42, [c, k] = sheet(320, 240); k.fillStyle = '#fff6ec'; k.fillRect(0, 0, 320, 240); scene(k, 12, 12, 296, 216); const face = std({ map: done(c), roughness: 0.8 }), e = new T.Group(); e.position.set(X, 0.02, 0.86); e.rotation.y = 0.2; g.add(e); for (const q of [-1, 1]) box(0.045, 1.35, 0.035, m.oak, q * 0.2, 0.66, 0, e, 0.006).rotation.z = q * 0.13; box(0.045, 1.3, 0.035, m.oak, 0, 0.62, -0.24, e, 0.006).rotation.x = 0.36; box(0.66, 0.04, 0.1, m.oak, 0, 0.56, 0.04, e, 0.006); box(0.64, 0.48, 0.03, m.white, 0, 0.82, 0.03, e, 0.004); plane(0.62, 0.46, face, 0, 0.82, 0.048, e).receiveShadow = true; cap(0.6, 0.05, 0.09, 0, 1.07, 0.03, e); }
    moves(s); const warm = new T.Color('#fff0e4');
    return {
      paint(night, open) { const lit = 0.5 + 0.42 * night + 0.22 * open; shop.color.setScalar(lit + 0.12); high.color.setScalar(lit); panes.color.set('#ffe2c8').multiplyScalar(0.42 + 0.3 * night + 0.1 * open); name.uniforms.k.value = 1 - 0.1 * night + 0.06 * open; name.uniforms.warm.value.set('#fff').lerp(warm, night); for (const [q, c] of wet) q.color.copy(c).multiplyScalar(1 - 0.62 * night); },
      step(_, time, _n, _o, still) { name.uniforms.t.value = still ? 40 : 40 + (time % 7200); },
    };
  },
};
