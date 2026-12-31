// The Spark Shop, for electronics. It is warm blue, like the light in its doorway.
import { SOLDER } from '../../shared/words';
import { electronic, robotLine } from '../lib/robot';
import { workshop } from './spark-drawn';
import type { Room, Synth } from './types';

/** A few short, soft notes, like a small machine that is thinking. */
function blip(s: Synth, n: number, size: number, up = 0) { const base = 880 * 2 ** (Math.floor(Math.random() * 5) / 12); for (let i = 0; i < n; i++) { const hz = base * 2 ** ((up ? i * up : Math.floor(Math.random() * 7)) / 12); s.note(hz, hz * 1.01, size, 0.11, i * 0.1); } }
export const spark: Room = {
  id: 'spark', want: 'elec', open: true, name: 'The Spark Shop', note: 'Electronics', invite: 'Get electronics ideas in the inventor’s workshop.',
  colours: {
    bg: ['#dcebf3', '#0a1724'], panel: ['#f5fafd', '#122537'], edge: ['#86abc0', '#060e17'], tint: ['#d6e7f0', '#1b3449'], ink: ['#10242f', '#e6f2fa'], soft: ['#45606f', '#a7c1d2'], line: ['#a9c6d6', '#34526b'],
    act: ['#0b6393', '#83cff6'], btn: ['#0f6da1', '#72c6f3'], on: ['#f5fbff', '#06202f'], press: ['#084763', '#3782ab'], pick: ['#1c4a5e', '#a5d8d3'], pickon: ['#f0faff', '#0c2624'],
    night: '6 14 22', bar1: '#1b364b', bar2: '#0e1f2e', cream: '#e8f4fb', barink: '#b3cfe0', hot1: '#a2dfff', hot2: '#58b4e8', onhot: '#06202f', title1: '#f4fbff', title2: '#a6ddfa', deep: '#235f84', ring: '#7fd0ff',
  },
  glow: { light: ['#f1fbff', '#a9dcf5', '#5fa9d6'], dark: ['#dff4ff', '#7fc4ea', '#2f6f9f'], door: ['#9ee3ff', '#1a6ba8'] },
  sparks: ['#d6f4ff', '#8fdcff', '#4fb4ea'],
  counts: electronic, line: robotLine, cheer: last => `The robot in The Spark Shop gets ${last ? 'its last part, and wakes up' : 'a new part'}.`,
  ask: { title: 'Have you used a soldering iron before?', key: 'solder', options: SOLDER, first: 1 }, pokes: [['lamp', 'Switch the lamp'], ['big', 'Press the big robot'], ['tiny', 'Press the small robot']],
  noises: {
    roll: (s, t) => s.whir(Math.min(8, t), 210, 0.045), turn: s => s.whir(0.4, 170, 0.03), beep: s => blip(s, 2, 0.028), happy: s => { blip(s, 4, 0.04, 4); s.whir(0.55, 300, 0.04); },
    build: s => { s.whir(0.75, 130, 0.06); s.note(210, 90, 0.16, 0.12, 0.72); s.brush(2200, 0.05, 0.002, 0.05, 0.74); }, awake: s => blip(s, 6, 0.045, 3), lamp: s => { s.note(1400, 700, 0.05, 0.03); s.brush(2600, 0.05, 0.001, 0.02); },
  },
  murmur: s => blip(s, 1, 0.012),
  drawn: workshop, outside: { paint: '#26373f', wall: 'buff', art: '' },
};
