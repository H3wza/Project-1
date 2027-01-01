// The colours of every place. Outside, in the intro and while things load they are plain and neutral, and inside they belong to the room.
import { ROOMS } from './index';
import type { Glow, Palette } from './types';

/** Colours that stay the same everywhere: warnings, safety notes and the red badge on ready-made examples. They are also in app.css. */
export const BAD = ['#9d1f12', '#ffb3a0'] as const, WARN = ['#8a2c10', '#ffb68c'] as const, OFF = ['#c4161c', '#ff7167'] as const;
export const PLAIN: Palette = {
  bg: ['#eceef0', '#111315'], panel: ['#fcfcfd', '#212427'], edge: ['#b0b6bc', '#090a0b'], tint: ['#e9ecee', '#30353a'], ink: ['#1c2024', '#f0f2f4'], soft: ['#555d65', '#b3bac1'], line: ['#c9ced3', '#4a5057'],
  act: ['#2b3a4a', '#dbe2e9'], btn: ['#2a323a', '#e9edf1'], on: ['#ffffff', '#181c20'], press: ['#0f1317', '#9099a2'], pick: ['#3b4753', '#ccd4dc'], pickon: ['#ffffff', '#181c20'],
  night: '14 16 18', bar1: '#33383d', bar2: '#1d2023', cream: '#f3f5f7', barink: '#c5cbd1', hot1: '#ffffff', hot2: '#d5dade', onhot: '#181c20', title1: '#ffffff', title2: '#d9e0e6', deep: '#4c5863', ring: '#e3e9ef',
};
const LODGE: Palette = {
  bg: ['#f1e4cd', '#1d130d'], panel: ['#fffaf0', '#2c1e15'], edge: ['#c9a877', '#140c07'], tint: ['#ecd9b8', '#3a281c'], ink: ['#2e1c12', '#f6e9d3'], soft: ['#6d5341', '#cdb598'], line: ['#d3b993', '#58402f'],
  act: ['#9d3a18', '#f0a765'], btn: ['#9d3a18', '#f0a765'], on: ['#fff8ec', '#2a160b'], press: ['#6d250c', '#a8622c'], pick: ['#2f5a4b', '#8dbba2'], pickon: ['#fff8ec', '#12231c'],
  night: '18 11 7', bar1: '#3a2316', bar2: '#24140c', cream: '#f9ecd6', barink: '#e2c9a6', hot1: '#ffbd7c', hot2: '#ea9650', onhot: '#2a160b', title1: '#fff6e2', title2: '#ffd9a0', deep: '#8a4a22', ring: '#ffc46b',
};
const MUSEUM: Palette = {
  bg: ['#ece7d8', '#101a15'], panel: ['#fdfaf1', '#1b2a22'], edge: ['#b9b08f', '#09110d'], tint: ['#e9e4d0', '#2a3d32'], ink: ['#1d2a22', '#f1eddd'], soft: ['#55614f', '#b9c4b0'], line: ['#cbc4a9', '#445a4c'],
  act: ['#1f5a41', '#e0c077'], btn: ['#22593f', '#dcbb70'], on: ['#fbf7e9', '#1c2412'], press: ['#113526', '#8f7434'], pick: ['#7a5a16', '#a9cdb0'], pickon: ['#fffaf0', '#10251a'],
  night: '10 16 12', bar1: '#25392e', bar2: '#14211a', cream: '#f6f1e0', barink: '#c9cfb8', hot1: '#f3dc9c', hot2: '#d5b05c', onhot: '#1d2412', title1: '#fffaeb', title2: '#ecd79c', deep: '#5c5a2c', ring: '#ecd08a',
};
/** The secret arcade: violet, with pink neon. */
const ARCADE: Palette = {
  bg: ['#ece6fb', '#140d28'], panel: ['#faf7ff', '#211640'], edge: ['#a797d6', '#0b0618'], tint: ['#e6ddfa', '#33255c'], ink: ['#23153f', '#f3eeff'], soft: ['#5f4f86', '#bdb0e0'], line: ['#c6b9ea', '#4c3b80'],
  act: ['#a3126b', '#ff8cc6'], btn: ['#b0187a', '#ff7fc0'], on: ['#fff5fb', '#2a0a20'], press: ['#7a0d52', '#b03f7c'], pick: ['#4b2fa0', '#8fe4ff'], pickon: ['#f8f5ff', '#0c2630'],
  night: '12 7 26', bar1: '#352663', bar2: '#1b1238', cream: '#f5f0ff', barink: '#cabfee', hot1: '#ffa3d3', hot2: '#ff6fb5', onhot: '#2a0a20', title1: '#fff5fc', title2: '#ffb3dc', deep: '#7a2f8f', ring: '#7fe6ff',
};
export const COLOURS = { street: PLAIN, sky: PLAIN, lodge: LODGE, museum: MUSEUM, arcade: ARCADE, spark: ROOMS.spark.colours, wood: ROOMS.wood.colours, art: ROOMS.art.colours, ribbon: ROOMS.ribbon.colours };
const GLOWS: Partial<Record<string, Glow>> = {
  lodge: { light: ['#ffeec2', '#ffcf7a', '#f4ab4e'], dark: ['#ffdf9c', '#f6b559', '#c97a30'], door: ['#ffdb8c', '#db782b'] },
  museum: { light: ['#fffef7', '#f2efdb', '#c6c9a4'], dark: ['#f7f4e2', '#d8d8b8', '#86946c'], door: ['#f6f2d9', '#a3a97c'] },
  arcade: { light: ['#fff0fa', '#e9b4f2', '#a07bff'], dark: ['#ffd9f0', '#c07be8', '#5a35b8'], door: ['#ff9ad6', '#5a2fd0'] },
};
/** The light behind the door of this place. */
export const glowFor = (of: string): Glow => GLOWS[of] ?? ROOMS[of as 'spark']?.glow ?? GLOWS.lodge!;
export const glowOf = (of: string) => { const g = glowFor(of); return g.light.map((c, i) => `light-dark(${c},${g.dark[i]})`); };
