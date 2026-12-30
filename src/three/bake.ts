// Works out where the light falls on everything that stands still, once, and keeps it as a picture. After that a street with seven lamps,
// a sun and a sky costs little more to draw than plain colours. The picture holds how much sun, lamp light and open sky reaches each spot,
// and not the colours, so day, night, rain and any season all use the same one.
import * as T from 'three';
import { pause } from './textures';

/** One flat piece of a surface: how big it is in metres, and how sharp its light has to be. */
export interface Chart { w: number; h: number; sharp: number; x: number; y: number; pw: number; ph: number }
export interface Lamp { at: T.Vector3; power: number; reach: number; /** It belongs to the second group of lamps, which has its own colour and its own switch. */ cool?: boolean }

/** Lays the outside of one simple shape flat, as up to six pieces, one for each way it faces. `views` are the places it can be seen from. */
export function unwrap(g: T.BufferGeometry, place: T.Matrix4, split: boolean, charts: Chart[], views: T.Vector3[]) {
  const p = g.attributes.position, n = p.count, uv = new Float32Array(n * 2), which = new Float32Array(n), size = new T.Vector3().setFromMatrixScale(place), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e = new T.Vector3(), f = new T.Vector3();
  const sets = new Map<string, { id: number; min: number[]; max: number[]; axis: number; turn: T.Vector3; mid: T.Vector3; area: number; list: number[] }>();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i).multiply(size); b.fromBufferAttribute(p, i + 1).multiply(size); c.fromBufferAttribute(p, i + 2).multiply(size); e.subVectors(b, a).cross(f.subVectors(c, a)); const area = e.length() / 2; if (area > 0) e.normalize();
    const v = e.toArray(), axis = Math.abs(v[0]) > Math.abs(v[1]) ? (Math.abs(v[0]) > Math.abs(v[2]) ? 0 : 2) : Math.abs(v[1]) > Math.abs(v[2]) ? 1 : 2, key = axis + (v[axis] < 0 ? '-' : '+') + (split ? Math.round(e.dot(a) * 40) : '');
    let s = sets.get(key); if (!s) { s = { id: charts.length, min: [1e9, 1e9], max: [-1e9, -1e9], axis, turn: new T.Vector3(), mid: new T.Vector3(), area: 0, list: [] }; sets.set(key, s); charts.push({ w: 0, h: 0, sharp: 1, x: 0, y: 0, pw: 0, ph: 0 }); }
    s.turn.addScaledVector(e, area); s.area += area; s.list.push(i);
    for (const [j, q] of [a, b, c].entries()) { const xy = axis === 0 ? [q.z, q.y] : axis === 1 ? [q.x, q.z] : [q.x, q.y]; for (const k of [0, 1]) { uv[(i + j) * 2 + k] = xy[k]; s.min[k] = Math.min(s.min[k], xy[k]); s.max[k] = Math.max(s.max[k], xy[k]); } which[i + j] = s.id; s.mid.addScaledVector(q, area / 3); }
  }
  const rot = new T.Matrix3().getNormalMatrix(place);
  for (const s of sets.values()) {
    for (const i of s.list) for (let j = i; j < i + 3; j++) for (const k of [0, 1]) uv[j * 2 + k] -= s.min[k];
    const mid = s.mid.divideScalar(s.area || 1).divide(size).applyMatrix4(place), flat = s.turn.length() / (s.area || 1), way = s.turn.applyMatrix3(rot).normalize(); let sharp = 0.12;
    for (const v of views) { const d = f.subVectors(v, mid), far = d.length(); if (way.dot(d) / far > (flat > 0.99 ? -0.02 : -0.75)) sharp = Math.max(sharp, Math.min(1, Math.max(0.25, 9 / far))); }
    Object.assign(charts[s.id], { w: s.max[0] - s.min[0], h: s.max[1] - s.min[1], sharp });
  }
  g.setAttribute('uv1', new T.BufferAttribute(uv, 2)); g.setAttribute('chart', new T.BufferAttribute(which, 1));
}

/** Fits every piece into one square picture, as sharp as it can be, and points each corner at its place in it. */
function pack(charts: Chart[], size: number) {
  const PAD = 2, most = size * 0.45;
  const fits = (k: number) => {
    for (const c of charts) { c.pw = Math.max(2, Math.min(most, Math.ceil(c.w * k * c.sharp) + 1)); c.ph = Math.max(2, Math.min(most, Math.ceil(c.h * k * c.sharp) + 1)); }
    let x = 0, y = 0, row = 0; for (const c of [...charts].sort((p, q) => q.ph - p.ph)) { const w = c.pw + PAD * 2, h = c.ph + PAD * 2; if (x + w > size) { x = 0; y += row; row = 0; } if (y + h > size) return false; c.x = x + PAD; c.y = y + PAD; x += w; row = Math.max(row, h); }
    return true;
  };
  let low = 1, high = 120; for (let i = 0; i < 12; i++) { const k = (low + high) / 2; if (fits(k)) low = k; else high = k; } fits(low); return low;
}

const FULL = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FLAT = 'attribute vec2 uv1;varying vec3 p,n;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=vec4(uv1*2.-1.,0.,1.);}';
const SEEN = 'float seen(highp sampler2D m,mat4 k,vec3 q,float soft){vec4 c=k*vec4(q,1.);vec3 s=c.xyz*.5+.5;if(s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.)return 1.;float o=0.;for(int i=0;i<16;i++){float a=float(i)*2.4,r=sqrt((float(i)+.5)/16.)*soft;o+=step(s.z,texture2D(m,s.xy+vec2(cos(a),sin(a))*r).r);}return o/16.;}';
const SKIES = 4;

export interface Light { map: T.Texture | null; sunWay: T.Vector3; lamps: Lamp[] }
/** Draws the light picture. Returns null when this device cannot do it, and then everything keeps its live light. */
export async function bake(gl: T.WebGLRenderer, root: T.Object3D, meshes: T.Mesh[], charts: Chart[], sun: T.DirectionalLight, lamps: Lamp[], size: number, skies: number): Promise<T.Texture | null> {
  const g2 = gl.getContext(); if (!g2.getExtension('EXT_color_buffer_float') && !g2.getExtension('EXT_color_buffer_half_float')) return null;
  pack(charts, size); const LAMPS = Math.max(1, lamps.length);
  for (const m of meshes) { const g = m.geometry, uv = g.attributes.uv1 as T.BufferAttribute, which = g.attributes.chart, out = new Uint16Array(uv.count * 2); for (let i = 0; i < uv.count; i++) { const c = charts[which.getX(i)]; out[i * 2] = Math.round(65535 * (c.x + 0.5 + (c.w ? uv.getX(i) / c.w : 0) * (c.pw - 1)) / size); out[i * 2 + 1] = Math.round(65535 * (c.y + 0.5 + (c.h ? uv.getY(i) / c.h : 0) * (c.ph - 1)) / size); } g.setAttribute('uv1', new T.BufferAttribute(out, 2, true)); g.deleteAttribute('chart'); }
  await pause();
  const target = (type: T.TextureDataType, s = size) => new T.WebGLRenderTarget(s, s, { type, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false });
  const sky = target(T.HalfFloatType), direct = target(T.HalfFloatType), done = target(T.UnsignedByteType), flat = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const seer = (s: number) => { const t = new T.WebGLRenderTarget(s, s, { depthBuffer: true, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.depthTexture = new T.DepthTexture(s, s, T.UnsignedIntType); return t; };
  /** Draws in here without disturbing whatever else is using the graphics card. */
  const into = (t: T.WebGLRenderTarget, what: T.Scene, eye: T.Camera, clear: boolean) => { const was = gl.getRenderTarget(), auto = gl.autoClear, tone = gl.toneMapping, shade = gl.shadowMap.enabled, alpha = gl.getClearAlpha(); const colour = gl.getClearColor(new T.Color()); gl.toneMapping = T.NoToneMapping; gl.shadowMap.enabled = false; gl.autoClear = clear; gl.setClearColor(0, 0); gl.setRenderTarget(t); gl.render(what, eye); gl.setRenderTarget(was); gl.autoClear = auto; gl.toneMapping = tone; gl.shadowMap.enabled = shade; gl.setClearColor(colour, alpha); };
  const home = root.parent, hid: T.Object3D[] = []; root.traverse(o => { const mat = (o as T.Mesh).material as T.Material | undefined; if (o.visible && mat && (!(o as T.Mesh).isMesh || mat.transparent)) { o.visible = false; hid.push(o); } });
  const only = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), stands = new T.Scene(); stands.overrideMaterial = only; stands.add(root); // only solid things stand in the light
  const deep = (t: T.WebGLRenderTarget, way: T.Vector3, c: T.OrthographicCamera, mid: T.Vector3) => { c.position.copy(mid).addScaledVector(way, 40); c.up.set(0, Math.abs(way.y) > 0.95 ? 0 : 1, Math.abs(way.y) > 0.95 ? 1 : 0); c.lookAt(mid); c.updateMatrixWorld(); c.updateProjectionMatrix(); into(t, stands, c, true); return new T.Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); };
  const spread = (fragment: string, uniforms: Record<string, T.IUniform>, add = false) => { const mat = new T.ShaderMaterial({ vertexShader: FLAT, fragmentShader: fragment, uniforms, depthTest: false, depthWrite: false, side: T.DoubleSide, transparent: add, blending: add ? T.CustomBlending : T.NoBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }); return mat; };
  const copies = meshes.map(m => { const c = new T.Mesh(m.geometry); c.matrixAutoUpdate = false; c.matrix.copy(m.matrixWorld); c.frustumCulled = false; flat.add(c); return c; }), paint = async (t: T.WebGLRenderTarget, mat: T.Material, clear: boolean) => { copies.forEach(c => { c.material = mat; }); into(t, flat, cam, clear); await pause(); };
  // the sun, or at night the moon, with soft shadows, and every lamp
  const way = sun.position.clone().sub(sun.target.position).normalize(), eye = new T.OrthographicCamera(-23, 23, 21, -21, 1, 110), big = seer(Math.min(gl.capabilities.maxTextureSize, size)), look = deep(big, way, eye, new T.Vector3(5, 0, -1)); await pause();
  const lit = spread(`varying vec3 p,n;uniform highp sampler2D m;uniform mat4 k;uniform vec3 way;uniform vec4 at[${LAMPS}];uniform float reach[${LAMPS}],cool[${LAMPS}];${SEEN}
    void main(){vec3 N=normalize(n);float s=max(dot(N,way),0.);if(s>0.)s*=seen(m,k,p+N*.05+way*.03,.0016);float l=0.,o=0.;for(int i=0;i<${LAMPS};i++){vec3 d=at[i].xyz-p;float f=length(d),c=clamp(1.-pow(f/reach[i],4.),0.,1.);float g=at[i].w*pow(max(f,.01),-1.7)*c*c*max(dot(N,d/f),0.);l+=g*(1.-cool[i]);o+=g*cool[i];}gl_FragColor=vec4(s,l,o,1.);}`,
    { m: { value: big.depthTexture }, k: { value: look }, way: { value: way }, at: { value: Array.from({ length: LAMPS }, (_, i) => (lamps[i] ? new T.Vector4(...lamps[i].at.toArray(), lamps[i].power) : new T.Vector4())) }, reach: { value: Array.from({ length: LAMPS }, (_, i) => lamps[i]?.reach ?? 1) }, cool: { value: Array.from({ length: LAMPS }, (_, i) => (lamps[i]?.cool ? 1 : 0)) } });
  await paint(direct, lit, true); big.dispose();
  // how much open sky each spot can see: corners, doorways and the undersides of roofs get less
  const eyes = Array.from({ length: SKIES }, () => ({ map: seer(1024), way: new T.Vector3(), k: new T.Matrix4(), cam: new T.OrthographicCamera(-27, 27, 27, -27, 1, 90) })), mid = new T.Vector3(4, 2, -1);
  const open = spread(`varying vec3 p,n;${eyes.map((_, i) => `uniform highp sampler2D m${i};`).join('')}uniform mat4 k[${SKIES}];uniform vec3 way[${SKIES}];${SEEN}
    void main(){vec3 N=normalize(n);vec2 s=vec2(0.);float c;${eyes.map((_, i) => `c=max(dot(N,way[${i}]),0.);if(c>0.)s+=c*vec2(seen(m${i},k[${i}],p+N*.09+way[${i}]*.05,.004),1.);`).join('')}gl_FragColor=vec4(s,0.,1.);}`,
    { ...Object.fromEntries(eyes.map((e, i) => [`m${i}`, { value: e.map.depthTexture }])), k: { value: eyes.map(e => e.k) }, way: { value: eyes.map(e => e.way) } }, true);
  for (let i = 0; i < skies; i += SKIES) {
    for (const [j, e] of eyes.entries()) { const q = i + j, y = 0.08 + 0.92 * (q + 0.5) / skies, a = q * 2.39996, r = Math.sqrt(1 - y * y); e.way.set(Math.cos(a) * r, y, Math.sin(a) * r); e.k.copy(deep(e.map, e.way, e.cam, mid)); if (j % 2) await pause(); }
    await paint(sky, open, i === 0);
  }
  home?.add(root); hid.forEach(o => { o.visible = true; });
  // both together, and then the colours are carried a little past every edge, so that no dark lines show at the seams
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), page = new T.Scene(); page.add(quad); quad.frustumCulled = false;
  const pass = (fragment: string, a: T.Texture, b: T.Texture | null, t: T.WebGLRenderTarget) => { const m = new T.ShaderMaterial({ vertexShader: FULL, fragmentShader: `varying vec2 v;uniform sampler2D a,b;uniform float s;${fragment}`, uniforms: { a: { value: a }, b: { value: b }, s: { value: 1 / size } }, depthTest: false, depthWrite: false, blending: T.NoBlending }); quad.material = m; into(t, page, cam, true); m.dispose(); };
  pass(`void main(){vec4 d=texture2D(a,v),o=texture2D(b,v);float e=o.g>0.?o.r/o.g:.55;gl_FragColor=d.a<.5?vec4(0.):vec4(sqrt(d.r),sqrt(min(1.,d.g/${LAMP_MOST.toFixed(1)})),sqrt(min(1.,d.b/${LAMP_MOST.toFixed(1)})),max(e,.02));}`, direct.texture, sky.texture, done);
  const spare = target(T.UnsignedByteType); for (const [from, to] of [[done, spare], [spare, done]]) pass('void main(){vec4 c=texture2D(a,v);if(c.a==0.){vec4 t=vec4(0.);float n=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec4 q=texture2D(a,v+vec2(x,y)*s);if(q.a>0.){t+=q;n+=1.;}}if(n>0.)c=t/n;}gl_FragColor=c;}', from.texture, null, to);
  for (const t of [sky, direct, spare, ...eyes.map(e => e.map)]) t.dispose(); for (const m of [lit, open, only]) m.dispose(); quad.geometry.dispose();
  return done.texture;
}
const LAMP_MOST = 9;

/** What the light looks like right now. Every baked surface shares these, so a change of weather or time costs nothing. */
export function glowing(map: T.Texture | null, sun: T.DirectionalLight, lamps: Lamp[]) {
  const LAMPS = Math.max(1, lamps.length), u = { lightAt: { value: map }, sunC: { value: new T.Color() }, skyC: { value: new T.Color() }, landC: { value: new T.Color() }, airC: { value: new T.Color() }, lampC: { value: new T.Color() }, coolC: { value: new T.Color(0, 0, 0) }, sunWay: { value: sun.position.clone().sub(sun.target.position).normalize() },
    lampAt: { value: Array.from({ length: LAMPS }, (_, i) => (lamps[i] ? new T.Vector4(...lamps[i].at.toArray(), lamps[i].power) : new T.Vector4())) }, lampFar: { value: Array.from({ length: LAMPS }, (_, i) => lamps[i]?.reach ?? 1) }, lampCool: { value: Array.from({ length: LAMPS }, (_, i) => (lamps[i]?.cool ? 1 : 0)) },
    /** The lamp of the building that is pointed at, and how much brighter it is. */ hot: { value: new T.Vector4(0, 0, 0, 0) }, hand: { value: new T.Vector4(0, 0, 0, 0) }, handC: { value: new T.Color('#ffb866') }, wet: { value: 0 } };
  const HEAD = `uniform vec3 sunC,skyC,landC,airC,lampC,coolC,handC;uniform vec4 hot,hand;varying vec3 vAt;varying vec3 vFace;`;
  /** The same surface without live light. Things that move, or that there are many of, work out their light at each corner instead of from the picture. */
  function plain(from: T.MeshStandardMaterial, baked: boolean, lantern: boolean, shines = false) {
    const bumps = shines ? from.bumpMap : null; // stones that glint in the lamp light when they are wet
    const mat = new T.MeshBasicMaterial({ color: from.color, map: from.map, side: from.side, vertexColors: from.vertexColors }); mat.color = from.color;
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, u, { bumps: { value: bumps } });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt;varying vec3 vFace;${baked ? 'attribute vec2 uv1;varying vec2 vLight;' : `varying vec3 vLit;uniform vec3 sunWay;uniform vec4 lampAt[${LAMPS}];uniform float lampFar[${LAMPS}],lampCool[${LAMPS}];`}`)
        .replace('#include <project_vertex>', `#include <project_vertex>
          vec4 wAt=vec4(transformed,1.);vec3 wFace=normal;
          #ifdef USE_INSTANCING
          wAt=instanceMatrix*wAt;wFace=mat3(instanceMatrix)*(wFace/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
          #endif
          wAt=modelMatrix*wAt;vAt=wAt.xyz;vFace=normalize(mat3(modelMatrix)*wFace);
          ${baked ? 'vLight=uv1;' : `vec2 lampSum=vec2(0.);for(int i=0;i<${LAMPS};i++){vec3 d=lampAt[i].xyz-vAt;float f=length(d),c=clamp(1.-pow(f/lampFar[i],4.),0.,1.);lampSum+=lampAt[i].w*pow(max(f,.01),-1.7)*c*c*max(dot(vFace,d/f),0.)*vec2(1.-lampCool[i],lampCool[i]);}vLit=vec3(max(dot(vFace,sunWay),0.),lampSum);`}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD}${baked ? 'uniform sampler2D lightAt;varying vec2 vLight;' : 'varying vec3 vLit;'}${bumps ? `uniform sampler2D bumps;uniform float wet;uniform vec4 lampAt[${LAMPS}];uniform float lampFar[${LAMPS}];` : ''}`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          ${baked ? `vec4 lt=texture2D(lightAt,vLight);float sunK=lt.r*lt.r,lampK=lt.g*lt.g*${LAMP_MOST.toFixed(1)},coolK=lt.b*lt.b*${LAMP_MOST.toFixed(1)},openK=lt.a;` : 'float sunK=vLit.x,lampK=vLit.y,coolK=vLit.z,openK=1.;'}
          vec3 lamps=lampC*lampK*(.62+.38*openK);vec3 toHot=hot.xyz-vAt;lamps*=1.+hot.w*max(0.,1.-dot(toHot,toHot)*.03);lamps+=coolC*coolK*(.62+.38*openK);
          vec3 lightSum=(sunC*sunK+mix(landC,skyC,vFace.y*.5+.5)*(.3+.7*openK)+lamps)*RECIPROCAL_PI+airC*(.3+.7*openK);
          ${lantern ? 'vec3 toHand=hand.xyz-vAt;float farHand=max(length(toHand),.01),cutHand=clamp(1.-pow(farHand/6.,4.),0.,1.);lightSum+=handC*(hand.w*cutHand*cutHand*pow(farHand,-1.5)*max(dot(normalize(vFace),toHand/farHand),0.)*RECIPROCAL_PI);' : ''}
          diffuseColor.rgb=diffuseColor.rgb*lightSum+(airC*.05+sunC*sunK*.006+lamps*.006)*openK;
          ${bumps ? `if(wet>.02){float h=texture2D(bumps,vMapUv).r;vec3 N=normalize(vec3((h-texture2D(bumps,vMapUv+vec2(.004,0.)).r)*2.4,1.,(texture2D(bumps,vMapUv+vec2(0.,.004)).r-h)*2.4)),V=normalize(cameraPosition-vAt);float g=0.;for(int i=0;i<${LAMPS};i++){vec3 d=lampAt[i].xyz-vAt;float f=length(d),c=clamp(1.-pow(f/lampFar[i],4.),0.,1.);g+=lampAt[i].w*pow(max(f,.01),-1.7)*c*pow(max(dot(N,normalize(d/f+V)),0.),90.);}diffuseColor.rgb+=lampC*g*wet*.5;}` : ''}`);
    };
    mat.customProgramCacheKey = () => `plain${LAMPS}${baked}${lantern}${!!bumps}`;
    return mat;
  }
  return { u, plain };
}
