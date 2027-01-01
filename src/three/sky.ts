// The intro happens here, so that nothing of the town is seen before its button is pressed. It opens on a plain backdrop with the bulb from idea.ts. Scrolling lifts that away, and you are high above the town, among the clouds.
import * as T from 'three';
import type { Season } from '../lib/season';
import type { Env, Spot, World } from './engine';
import { createIdea, lamps } from './idea';
import { dice, pause, puffs } from './textures';
import { clouding, cloudColour, falling, heavens } from './weather';

export type SkySpot = 'high' | 'among' | 'deep' | 'below';
const SPOTS: Record<SkySpot | 'door', Spot> = {
  door: { at: [0, 2.6, 15], to: [0, 4.4, -30], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  high: { at: [0, 2.4, 12], to: [0, 4.4, -30], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  among: { at: [2.4, 1.2, -7], to: [1, 2.6, -48], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  deep: { at: [-1.6, 0.6, -26], to: [-1, 2.2, -68], fov: 50, wide: [0.5, 0.5], tall: [0.5, 0.5] },
  below: { at: [-1.6, -7, -33], to: [-1.6, -22, -58], fov: 54, wide: [0.5, 0.5], tall: [0.5, 0.5] },
};

export async function createSky({ gl, eye, mouse, small, quiet }: Env, season: Season): Promise<World<SkySpot>> {
  await pause();
  const scene = new T.Scene(), r = dice(9), snowy = season === 'winter', maps = [puffs(3), puffs(12)]; await pause();
  const high = new T.Group(), ground = new T.Color(); scene.add(high); scene.background = ground; const dome = await heavens(high, small, gl.getPixelRatio()); dome.moon.position.set(19, 45, -52);
  const falls = falling(season, small); scene.add(falls.points); const curtain = clouding(scene, small);
  // A floor of clouds below, and loose ones at the sides to fly between. The middle stays open, so the words are easy to read.
  const count = small ? 20 : 34, all = Array.from({ length: count }, (_, i) => {
    const floor = i < count * 0.62, side = i % 2 ? 1 : -1, s = new T.Sprite(new T.SpriteMaterial({ map: maps[i % 2], transparent: true, depthWrite: false, fog: false, toneMapped: false }));
    const z = 6 - (i % Math.round(count * 0.31)) / Math.round(count * 0.31) * 84 - r() * 5, size = floor ? 17 + r() * 13 : 7 + r() * 9;
    s.position.set(floor ? side * r() * 26 : side * (8.5 + r() * 15), floor ? -6.5 - r() * 3 : -0.5 + r() * 9, z); s.scale.set(size * 1.4, size * (floor ? 0.72 : 0.9), 1); s.userData = { x: s.position.x, speed: 0.12 + r() * 0.22, k: floor ? 0.96 : 0.8 }; scene.add(s); return s;
  });
  // The plain backdrop covers the whole sky, but not the bulb in front of it. `away` is how far you have left it: 0 at the top of the intro, 1 once you are among the clouds.
  const veil = new T.Mesh(new T.SphereGeometry(40, 24, 12), new T.MeshBasicMaterial({ side: T.BackSide, transparent: true, depthWrite: false, fog: false, toneMapped: false })); veil.renderOrder = 10; scene.add(veil);
  await pause(); const idea = createIdea(small), lamp = new T.DirectionalLight('#fff0dd', 1.6); lamp.position.set(-4, 7, 9); scene.add(idea.root, lamp);
  const START = SPOTS.high.at[2], away = () => T.MathUtils.clamp((START - eye.position.z) / (START - SPOTS.among.at[2]), 0, 1), plain = () => 1 - T.MathUtils.smoothstep(away(), 0.12, 0.6);
  let night = -1, hiding = 0, clock = 0, going = false; const tint = new T.Color();
  return {
    scene, spots: SPOTS, far: 95, around: lamps(), stale: false, busy: () => hiding > 0, hidden: () => hiding === 1, rests: () => true, live: { parts: [falls.points], move: time => { falls.move(time, gl.getPixelRatio()); falls.points.visible = plain() < 0.05; }, at: () => true },
    light(n) { if (n !== night) { night = n; dome.paint(n, 0, false); falls.paint(n); curtain.paint(n); idea.paint(n); veil.material.color.set('#eef3f8').lerp(tint.set('#070a11'), n); cloudColour(tint, n); ground.copy(tint).multiplyScalar(0.8); all.forEach((s, i) => s.material.color.copy(tint).multiplyScalar(0.92 + (i % 5) * 0.025)); } return 1; },
    step(_, time) {
      const gone = away(), cover = plain(), tall = eye.aspect < 0.9;
      const calm = quiet(), real = Math.min(0.25, Math.max(0, time - clock)); clock = time; high.position.set(eye.position.x, -26, eye.position.z); dome.moon.position.x = eye.aspect < 0.9 ? 9 : 19; if (!calm) { falls.move(time, gl.getPixelRatio()); dome.turn(time); }
      falls.points.position.set(eye.position.x, eye.position.y - 5, eye.position.z); falls.points.visible = !calm || snowy;
      for (const s of all) { const { x, speed, k } = s.userData as { x: number; speed: number; k: number }; if (!calm) s.position.x = x + Math.sin(time * speed * 0.35 + x) * 1.8; const d = eye.position.z - s.position.z; s.visible = d > 1.6 && hiding < 1; s.material.opacity = (1 - cover) * k * T.MathUtils.smoothstep(d, 1.5, 9) * (1 - T.MathUtils.smoothstep(d, 62, 84) * 0.6); }
      hiding = going ? Math.min(1, hiding + real / 0.8) : 0; curtain.set(calm ? 0 : hiding, eye); high.visible = hiding < 1; falls.points.visible &&= hiding < 1 && cover < 1;
      veil.position.copy(eye.position); veil.material.opacity = cover * (1 - hiding); veil.visible = cover > 0.002 && hiding < 1;
      idea.root.visible = gone < 0.7 && hiding < 1; idea.root.position.set(0, (tall ? 5.9 : 4.4) + gone * 17, 0); idea.root.scale.setScalar(tall ? 1.5 : 1.32); idea.move(calm ? 1.2 : time, calm ? 0 : mouse.sx, calm ? 0 : mouse.sy);
    },
    way: () => 'below',
    arrive() { going = false; hiding = 0; }, leave() { going = true; },
  };
}
