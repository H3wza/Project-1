// The Workshop, for useful things. Its colours are oak, charcoal and brass.
import { TOOLS } from '../../shared/words';
import { either, line, type Room, type Synth } from './types';
import { inside, outside } from './wood-drawn';

/** A saw or sandpaper: soft strokes, there and back, for `len` seconds. */
function strokes(s: Synth, len: number, hz: number, size: number, each: number) { for (let i = 0; i * each < len - 0.1; i++) { s.brush(hz * (i % 2 ? 0.8 : 1), size * (i % 2 ? 0.7 : 1), each * 0.45, each * 0.4, i * each); } }
/** A knock on wood. */
const knock = (s: Synth, hz: number, size: number, late = 0) => { s.note(hz, hz * 0.55, size, 0.09, late); s.brush(1500, size * 0.35, 0.002, 0.03, late); };
/** A few notes of a small bird. */
const tweet = (s: Synth, n: number, size: number, late = 0) => { for (let i = 0; i < n; i++) { const hz = 3100 + Math.random() * 900; s.note(hz, hz * (i % 2 ? 1.22 : 0.84), size, 0.075, late + i * 0.115); } };
const snore = (s: Synth, size: number) => { for (let i = 0; i < 9; i++) s.brush(250 + i * 9, size * (0.4 + i * 0.07), 0.02, 0.06, i * 0.075); s.brush(900, size * 0.3, 0.3, 0.7, 1.15); };

export const wood: Room = {
  id: 'wood', want: 'useful', open: true, name: 'The Workshop', note: 'Useful things', invite: 'Get ideas for useful things at the carpenter’s bench.',
  colours: {
    bg: ['#f0e0c4', '#191817'], panel: ['#fcf5e7', '#282624'], edge: ['#b8935f', '#100f0e'], tint: ['#ecdab9', '#383430'], ink: ['#2a2420', '#f4ead9'], soft: ['#675546', '#c5b8a4'], line: ['#cfb286', '#504a43'],
    act: ['#855000', '#eebb5c'], btn: ['#e3a436', '#e9b04a'], on: ['#2b1d08', '#271a05'], press: ['#a87113', '#9c6f1e'], pick: ['#3a3836', '#d8cbb5'], pickon: ['#fdf4e3', '#26211a'],
    night: '17 16 15', bar1: '#3b3734', bar2: '#211f1d', cream: '#f8eedd', barink: '#d8c7ab', hot1: '#ffd584', hot2: '#de9f38', onhot: '#2a1b05', title1: '#fff6e2', title2: '#f7cf83', deep: '#7d5a24', ring: '#f3bf5c',
  },
  glow: { light: ['#fff8dc', '#ffe08a', '#e9ab3c'], dark: ['#ffedb4', '#f2bd52', '#a8711d'], door: ['#ffe685', '#db8c1f'] },
  sparks: ['#f6dcae', '#e0b878', '#c99455'],
  counts: either('useful', 'useful', 'storage', 'furniture', 'kitchen', 'garden'),
  line: n => (n ? line(n, 'birdhouse pieces. Each useful project adds one.', 'The birdhouse is finished, and a bird lives in it.') : 'Finish a useful project, and the birdhouse gets its first piece.'), cheer: last => `The birdhouse in The Workshop gets ${last ? 'its last piece, and a bird moves in' : 'a new piece'}.`,
  ask: { title: 'Which tools do you have?', key: 'tools', options: TOOLS, first: 1 }, pokes: [['saw', 'Saw the plank'], ['hammer', 'Tap a nail in'], ['drawer', 'Open or close the drawer'], ['dog', 'Wake the dog'], ['house', 'Press the birdhouse']],
  noises: {
    saw: (s, t) => strokes(s, t, 2700, 0.11, 0.23), drop: s => { knock(s, 330, 0.14); knock(s, 270, 0.08, 0.11); knock(s, 300, 0.04, 0.19); }, tap: s => { s.note(1500, 900, 0.09, 0.05); knock(s, 420, 0.12); },
    open: s => { s.brush(620, 0.16, 0.12, 0.22); knock(s, 210, 0.07, 0.3); }, shut: s => { s.brush(620, 0.12, 0.08, 0.16); knock(s, 170, 0.16, 0.22); },
    woof: s => { for (const late of [0, 0.24]) { s.note(330, 150, 0.2, 0.13, late); s.brush(750, 0.16, 0.012, 0.1, late); } }, snore: s => snore(s, 0.13), sigh: s => s.brush(800, 0.07, 0.18, 0.5),
    fit: s => { knock(s, 520, 0.13); knock(s, 390, 0.1, 0.12); }, chirp: s => tweet(s, 2, 0.022), sing: s => { tweet(s, 4, 0.03); tweet(s, 3, 0.026, 0.62); tweet(s, 5, 0.03, 1.15); }, flap: s => { for (let i = 0; i < 6; i++) s.brush(520, 0.07, 0.012, 0.035, i * 0.065); }, home: s => { [523, 659, 784].forEach((hz, i) => s.note(hz, hz, 0.05, 0.9, i * 0.13)); tweet(s, 4, 0.028, 0.6); },
  },
  // now and then: somebody sands a board, or a bird sings far away
  murmur: s => { if (Math.random() < 0.5) strokes(s, 1.7, 1500, 0.022, 0.34); else tweet(s, 3, 0.009); },
  drawn: inside, outside: { paint: '#3a3e43', wall: 'brick', art: outside },
  build: async (...a) => (await import('../three/workshop')).createWorkshop(...a),
};
