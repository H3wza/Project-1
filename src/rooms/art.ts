// The Art Studio, for decorations. Its colours are white, peach and a little plum.
import { COLOURS } from '../../shared/words';
import { front, studio } from './art-drawn';
import { either, line, type Room, type Synth } from './types';

/** Notes that always sound well together, like the pipes of a wind chime. */
const PIPES = [1046.5, 1174.7, 1318.5, 1568, 1760, 2093], any = (n: number) => Math.floor(Math.random() * n);
const chime = (s: Synth, loud = 1) => { for (let i = 0, t = 0; i < 3 + Math.round(loud * 4); i++) { const hz = PIPES[any(6)], k = (0.55 + Math.random() * 0.45) * (0.4 + loud * 0.6); s.note(hz, hz * 0.999, 0.024 * k, 1.9, t); s.note(hz * 2.76, hz * 2.75, 0.007 * k, 0.6, t); t += 0.09 + Math.random() * 0.2; } };
const birds = (s: Synth, size = 0.012) => { const hz = 2300 + Math.random() * 900; for (let i = 0; i < 3 + any(3); i++) s.note(hz * (1 + (i % 2) * 0.12), hz * (1.22 + Math.random() * 0.12), size * (0.6 + Math.random() * 0.4), 0.09, i * 0.13 + (i > 2 ? 0.16 : 0)); };
const drop = (s: Synth, size = 0.03, late = 0) => { const hz = 520 + Math.random() * 380; s.note(hz, hz * 2.1, size, 0.075, late); };
/** Soft strokes of a brush on cloth, first one way and then the other. */
const strokes = (s: Synth, time: number, size = 0.05) => { for (let t = 0.4, i = 0; t < time; i++) { const long = 0.2 + Math.random() * 0.16; s.brush(i % 2 ? 2100 : 2900, size, long, 0.16, t); t += long + 0.24; } };
const purr = (s: Synth, time: number, size = 0.42) => { for (let t = 0, i = 0; t < time; i++, t += 0.044) { const breath = 0.55 + 0.45 * Math.sin(t * 3.4); s.brush(190 + (i % 2) * 30, size * breath * Math.min(1, (time - t) * 2), 0.012, 0.034, t); } };


export const art: Room = {
  id: 'art', want: 'decor', open: true, name: 'The Art Studio', note: 'Decorations', invite: 'Get ideas for decorations in a bright art studio.',
  colours: {
    bg: ['#fbece2', '#1d111b'], panel: ['#fffdfb', '#2e1c2b'], edge: ['#d3ab98', '#130a11'], tint: ['#fbe7db', '#412a3c'], ink: ['#35202f', '#f9ece9'], soft: ['#705767', '#d3b8c8'], line: ['#e6cbbc', '#5f4258'],
    act: ['#a8442a', '#ffb392'], btn: ['#f6a27c', '#ffa985'], on: ['#3a1420', '#3a1420'], press: ['#c26e4a', '#b56a4b'], pick: ['#6b3a5b', '#dcb3d0'], pickon: ['#fff4ee', '#331a2c'],
    night: '20 11 18', bar1: '#452c40', bar2: '#281725', cream: '#fdeee8', barink: '#e0c1d0', hot1: '#ffcbb0', hot2: '#f49a75', onhot: '#3a1420', title1: '#fff8f4', title2: '#ffc8ad', deep: '#8c4a58', ring: '#ffb392',
  },
  glow: { light: ['#fff6ee', '#ffd9c2', '#f0aa88'], dark: ['#ffe9da', '#f3b697', '#b56f5c'], door: ['#ffe3c9', '#e68561'] },
  sparks: ['#e58a63', '#e9b75c', '#b98ac0'],
  counts: either('decor', 'decor', 'art', 'light'),
  line: n => line(n, 'parts of the painting. Each decoration adds one.', 'The painting is finished.'), cheer: last => `The painting in The Art Studio gets ${last ? 'its last part' : 'a new part'}.`,
  ask: { title: 'Which colours do you like?', key: 'colour', options: COLOURS, first: 4 }, pokes: [['jar3', 'Throw some paint'], ['cat', 'Stroke the cat'], ['art0', 'Tilt a picture'], ['chime', 'Ring the wind chime']],
  noises: {
    splash: s => { s.note(260, 70, 0.17, 0.13); s.brush(1500, 0.16, 0.003, 0.13); for (let i = 0; i < 4; i++) drop(s, 0.022, 0.12 + i * 0.09 + Math.random() * 0.05); },
    paint: (s, t) => strokes(s, t), done: s => { chime(s, 1); birds(s, 0.016); }, chime: (s, k) => chime(s, k), purr: s => purr(s, 3.2),
    step: s => s.brush(520, 0.02, 0.004, 0.035), hop: s => { s.brush(800, 0.03, 0.12, 0.14); s.note(120, 74, 0.09, 0.09, 0.9); }, tilt: s => { s.note(240, 180, 0.07, 0.07); s.brush(900, 0.03, 0.02, 0.1, 0.05); s.note(270, 210, 0.035, 0.06, 0.42); },
  },
  murmur: s => { const k = Math.random(); if (k < 0.35) birds(s); else if (k < 0.6) chime(s, 0.15); else if (k < 0.8) { drop(s, 0.018); drop(s, 0.013, 0.35); } else strokes(s, 1.6, 0.02); },
  drawn: studio, outside: { paint: '#e9a081', wall: 'plaster', art: front },
  build: async (...a) => (await import('../three/studio')).createStudio(...a),
};
