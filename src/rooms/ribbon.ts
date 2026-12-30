// The Ribbon Room, for gifts. Its colours are deep red, cream and gold.
import { WHO } from '../../shared/words';
import { ribbonFront, wrappingRoom } from './ribbon-drawn';
import { line, type Room, type Synth } from './types';

/** One note of a music box: a clear pluck with a faint, high ring over it. */
const pluck = (s: Synth, step: number, late: number, size = 0.035) => { const hz = 1046.5 * 2 ** (step / 12); s.note(hz, hz * 0.999, size, 1.3, late); s.note(hz * 3.01, hz * 3, size * 0.22, 0.35, late); };
const box = (s: Synth, tune: number[], pace: number, size?: number) => tune.forEach((n, i) => pluck(s, n, i * pace, size));
/** Thin paper that is folded: a few short, uneven crackles. */
const rustle = (s: Synth, size: number, n = 5) => { let t = 0; for (let i = 0; i < n; i++) { s.brush(3200 + Math.random() * 2600, size * (0.5 + Math.random() * 0.5), 0.012, 0.05 + Math.random() * 0.08, t); t += 0.05 + Math.random() * 0.12; } };
const wheel = (s: Synth, late: number) => { s.note(300, 210, 0.03, 0.04, late); s.brush(1500, 0.02, 0.002, 0.03, late); };
/** Short tunes of its own, for now and then. */
const TUNES = [[0, 4, 7, 12, 7], [7, 4, 9, 7, 4, 0], [4, 7, 12, 11, 7], [0, 7, 4, 9, 7]];

export const ribbon: Room = {
  id: 'ribbon', want: 'gift', open: true, name: 'The Ribbon Room', note: 'Gifts', invite: 'Get gift ideas among the ribbons and wrapping paper.',
  colours: {
    bg: ['#f8e7da', '#210b0f'], panel: ['#fff9f0', '#35151b'], edge: ['#c99a85', '#16070a'], tint: ['#f7e2d3', '#48212b'], ink: ['#3a1518', '#fbeadd'], soft: ['#77504c', '#dcb8ac'], line: ['#e2bfae', '#67363d'],
    act: ['#a1202c', '#ffaea4'], btn: ['#a8232f', '#f39c96'], on: ['#fff6e8', '#3b0d12'], press: ['#6c111b', '#a3514f'], pick: ['#7c560b', '#e8c679'], pickon: ['#fffaf0', '#35200a'],
    night: '22 7 9', bar1: '#56242c', bar2: '#301015', cream: '#fdeedd', barink: '#e6c2b4', hot1: '#f9dc99', hot2: '#dcab4c', onhot: '#35200a', title1: '#fff5e4', title2: '#f3cd8c', deep: '#8a2f33', ring: '#f0c677',
  },
  glow: { light: ['#fff1ea', '#fbbdb1', '#dd8079'], dark: ['#ffdfd4', '#e99388', '#a84a4a'], door: ['#ffd3c4', '#bd4646'] },
  sparks: ['#f3b7b4', '#e6c27a', '#f8ead6'],
  counts: p => p.want === 'gift' || (!p.want && /\b(gifts?|presents?)\b/i.test(`${p.title} ${p.pitch} ${p.why}`)),
  line: n => line(n, 'wagons on the toy train. Each gift you make adds one.', 'The toy train has all its wagons.'), cheer: last => `The toy train in The Ribbon Room gets ${last ? 'its last wagon' : 'a new wagon'}.`,
  ask: { title: 'Who is it for?', key: 'who', options: WHO, first: 1 }, pokes: [['bear', 'Press the teddy bear'], ['gift', 'Open the gift'], ['bell', 'Ring the shop bell'], ['spool', 'Unroll the ribbon']],
  noises: {
    step: s => { s.note(210, 150, 0.018, 0.05); s.brush(700, 0.02, 0.004, 0.05); }, wind: s => { for (let i = 0; i < 7; i++) s.note(1500 + (i % 2) * 260, 900, 0.018, 0.025, i * 0.085); },
    bear: s => { s.note(520, 760, 0.05, 0.12); s.note(760, 560, 0.04, 0.14, 0.13); box(s, [0, 4, 7, 12, 11, 7, 9, 7], 0.2, 0.03); },
    pop: s => { rustle(s, 0.09, 6); s.note(320, 980, 0.09, 0.09, 0.18); s.brush(2400, 0.09, 0.003, 0.1, 0.2); box(s, [7, 12, 16, 19], 0.08, 0.03); },
    bell: s => { for (const [i, k] of [1, 0.6, 0.34].entries()) { s.note(2093, 2088, 0.06 * k, 1.4, i * 0.21); s.note(4320, 4310, 0.02 * k, 0.8, i * 0.21); s.note(2637, 2630, 0.024 * k, 1, i * 0.21 + 0.02); } },
    spool: s => { s.brush(2600, 0.05, 0.3, 0.7); rustle(s, 0.03, 8); s.note(260, 330, 0.02, 0.5); },
    build: s => { s.note(240, 120, 0.12, 0.1, 0.7); s.brush(2000, 0.05, 0.002, 0.05, 0.71); pluck(s, 12, 0.85, 0.03); }, click: s => wheel(s, 0),
    awake: s => box(s, [0, 4, 7, 12, 16, 12, 19], 0.16), roll: (s, t) => { for (let i = 0; i < Math.min(24, t * 5); i++) wheel(s, i * 0.2); }, toot: s => { for (const [late, len] of [[0, 0.16], [0.24, 0.42]]) { s.note(784, 776, 0.035, len, late); s.note(988, 980, 0.028, len, late); s.brush(1800, 0.02, 0.02, len, late); } },
  },
  murmur(s) { if (Math.random() < 0.4) rustle(s, 0.022, 6); else box(s, TUNES[Math.floor(Math.random() * TUNES.length)], 0.34, 0.014); },
  drawn: wrappingRoom, outside: { paint: '#8c2030', wall: 'brick', art: ribbonFront },
  build: async (...a) => (await import('../three/ribbon')).createRibbon(...a),
};
