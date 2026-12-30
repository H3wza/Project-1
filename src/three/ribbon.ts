// The Ribbon Room. This is only an empty room until its own thread fills it in. Sizes are in metres.
import * as T from 'three';
import type { Env, Spot } from './engine';
import { std } from './kit';
import { room, walls, type Look, type RoomSpot, type Tell } from './room';

const W = 4, BACK = -3.4, FRONT = 4.8, H = 3.35;
const SPOTS: Record<RoomSpot | 'door', Spot> = {
  door: { at: [-0.4, 1.6, FRONT - 0.3], to: [0.85, 1.35, BACK], fov: 46, wide: [0.5, 0.5], tall: [0.5, 0.42] },
  start: { at: [0.3, 1.62, 1.75], to: [0.85, 1.36, BACK], fov: 40, wide: [0.73, 0.5], tall: [0.5, 0.2] },
  ideas: { at: [-0.6, 1.75, 1.3], to: [-W, 1.5, -1.3], fov: 42, wide: [0.5, 0.42], tall: [0.5, 0.36] },
  plan: { at: [0.7, 1.8, 1.5], to: [W, 1.45, -1.1], fov: 40, wide: [0.5, 0.45], tall: [0.5, 0.4] },
};
const DAY: Look = { sun: ['#fff0da', 4], sky: ['#f7f4f0', 3.6], land: ['#ecd3bd', 2], air: ['#f8efe6', 0.6], lamp: ['#ffd2ad', 0.4], other: ['#ffd9b8', 0.5], around: 1.2, key: ['#fff0dc', 1.8], rim: ['#fdf5ec', 1.8], bright: 1.1 };
const DARK: Look = { sun: ['#8fa8dc', 0.4], sky: ['#8f8078', 0.62], land: ['#94715c', 0.85], air: ['#b89b8c', 0.2], lamp: ['#ffc7a0', 1], other: ['#ffd2a4', 1.5], around: 0.55, key: ['#ffd2ac', 1.1], rim: ['#ffc2a0', 0.8], bright: 1.1 };

export const createRibbon = (env: Env, wake: () => void, tell: Tell, seen: (n: number) => void) => room(env, wake, tell, seen, {
  spots: SPOTS, day: DAY, dark: DARK, sun: { at: [7.9, 7.2, -9.4], to: [0.3, 0.3, -1.2] }, mirror: ['#cdbfb2', '#b89a7c', '#ffe6d0'],
  async build(k) {
    walls(k, { w: W, back: BACK, front: FRONT, h: H, wall: std({ color: '#f0e6d8' }), floor: std({ color: '#b89068' }), ceil: std({ color: '#f3ece0' }) });
    return { lamps: [{ at: new T.Vector3(0, 2.6, -1), power: 8, reach: 9 }], steps: 1, warm: on => on[0], other: () => 0, shine() {}, step() {}, boxes: {}, poke: () => false };
  },
});
