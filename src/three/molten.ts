// Our own liquid effect: a drop of molten glass that hangs over the workbench while Claude thinks.
// It wobbles, leans away from the mouse, and splits off a finished bead each time an idea arrives.
import * as T from 'three';

const WAVE = `uniform float t,wild;uniform vec2 poke;
vec3 hh(vec3 p){p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6)));return -1.+2.*fract(sin(p)*43758.5453);}
float sn(vec3 p){vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(mix(dot(hh(i),f),dot(hh(i+vec3(1,0,0)),f-vec3(1,0,0)),u.x),mix(dot(hh(i+vec3(0,1,0)),f-vec3(0,1,0)),dot(hh(i+vec3(1,1,0)),f-vec3(1,1,0)),u.x),u.y),mix(mix(dot(hh(i+vec3(0,0,1)),f-vec3(0,0,1)),dot(hh(i+vec3(1,0,1)),f-vec3(1,0,1)),u.x),mix(dot(hh(i+vec3(0,1,1)),f-vec3(0,1,1)),dot(hh(i+vec3(1,1,1)),f-vec3(1,1,1)),u.x),u.y),u.z);}
vec3 melt(vec3 p){vec3 d=normalize(p);float k=sn(d*1.6+vec3(0,-t*.5,t*.35))*.2+sn(d*3.4+vec3(t*.4,-t*.7,0))*.05*wild;float push=max(0.,dot(d,normalize(vec3(poke,.8))));float s=length(p)/.27;return p*(1.+k)-vec3(poke,.4)*push*.1*wild*s+vec3(0,(.3*pow(max(0.,d.y),4.)-.03)*s,0);}`;

export function molten(glow: T.Texture) {
  const group = new T.Group(), uniforms = { t: { value: 0 }, wild: { value: 1 }, poke: { value: new T.Vector2() } };
  const mat = new T.MeshPhysicalMaterial({ color: '#2b0c02', emissive: '#ff5a12', emissiveIntensity: 0.75, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6, iridescence: 0.35, iridescenceIOR: 1.35 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDir;\n${WAVE}`)
      .replace('#include <beginnormal_vertex>', `vec3 tx=normalize(cross(normal,vec3(.31,.9,.2))),ty=cross(normal,tx);vec3 a0=melt(position),a1=melt(normalize(position+tx*.02)*length(position)),a2=melt(normalize(position+ty*.02)*length(position));vec3 objectNormal=normalize(cross(a1-a0,a2-a0));vDir=normal;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=a0;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDir;')
      .replace('#include <emissivemap_fragment>', `float rim=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),2.2);totalEmissiveRadiance=mix(vec3(1.,.42,.05)*.95,vec3(.42,.035,.004),rim)*(.6+.5*smoothstep(-1.,.8,-vDir.y));`);
  };
  const blob = new T.Mesh(new T.IcosahedronGeometry(0.27, 16), mat), beads = [0, 1, 2].map(() => new T.Mesh(new T.IcosahedronGeometry(0.075, 6), mat));
  const halo = new T.Sprite(new T.SpriteMaterial({ map: glow, color: '#ff8a33', blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.55 })), lamp = new T.PointLight('#ff8a3a', 0, 5, 1.7);
  beads.forEach(b => b.scale.setScalar(0.001)); halo.scale.setScalar(1.7); halo.position.z = -0.1; group.add(blob, ...beads, halo, lamp); group.visible = false;
  let show = 0;
  return {
    group,
    step(left: number, time: number, dt: number, x: number, y: number, calm: boolean) {
      show = calm ? (left ? 1 : 0) : Math.max(0, Math.min(1, show + (left ? dt / 0.7 : -dt / 0.5)));
      group.visible = show > 0; if (!group.visible) { lamp.intensity = 0; return; }
      const e = 1 - (1 - show) ** 3;
      uniforms.t.value = calm ? 2 : time; uniforms.poke.value.lerp(new T.Vector2(x, -y), Math.min(1, dt * 5));
      blob.scale.setScalar(e * (0.62 + 0.13 * left)); blob.rotation.y = time * 0.25; halo.material.opacity = 0.5 * e; lamp.intensity = 2.5 * e;
      beads.forEach((b, i) => { const on = left && i < 3 - left ? 1 : 0, s = b.scale.x + (on * e - b.scale.x) * Math.min(1, calm ? 1 : dt * 3); b.scale.setScalar(Math.max(0.001, s)); const a = time * (calm ? 0 : 0.7) + i * 2.1; b.position.set(Math.cos(a) * 0.1, Math.sin(a * 1.4) * 0.12, Math.cos(a) * 0.52 + 0.001).multiplyScalar(0.4 + s * 0.6); });
    },
  };
}
