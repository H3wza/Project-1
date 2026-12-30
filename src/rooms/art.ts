// The Art Studio, for decorations. Its colours are white, peach and a little plum.
import { COLOURS } from '../../shared/words';
import { either, line, type Room } from './types';

export const art: Room = {
  id: 'art', want: 'decor', open: false, name: 'The Art Studio', note: 'Decorations', invite: 'Get ideas for decorations in a bright art studio.',
  colours: {
    bg: ['#fbece2', '#1d111b'], panel: ['#fffdfb', '#2e1c2b'], edge: ['#d3ab98', '#130a11'], tint: ['#fbe7db', '#412a3c'], ink: ['#35202f', '#f9ece9'], soft: ['#705767', '#d3b8c8'], line: ['#e6cbbc', '#5f4258'],
    act: ['#a8442a', '#ffb392'], btn: ['#f6a27c', '#ffa985'], on: ['#3a1420', '#3a1420'], press: ['#c26e4a', '#b56a4b'], pick: ['#6b3a5b', '#dcb3d0'], pickon: ['#fff4ee', '#331a2c'],
    night: '20 11 18', bar1: '#452c40', bar2: '#281725', cream: '#fdeee8', barink: '#e0c1d0', hot1: '#ffcbb0', hot2: '#f49a75', onhot: '#3a1420', title1: '#fff8f4', title2: '#ffc8ad', deep: '#8c4a58', ring: '#ffb392',
  },
  glow: { light: ['#fff6ee', '#ffd9c2', '#f0aa88'], dark: ['#ffe9da', '#f3b697', '#b56f5c'], door: ['#ffe3c9', '#e68561'] },
  sparks: ['#e58a63', '#e9b75c', '#b98ac0'],
  counts: either('decor', 'decor', 'art', 'light'),
  line: n => line(n, 'parts of the painting. Each decoration adds one.', 'The painting is finished.'), cheer: last => `The painting in The Art Studio gets ${last ? 'its last part' : 'a new part'}.`,
  ask: { title: 'Which colours do you like?', key: 'colour', options: COLOURS, first: 1 }, pokes: [],
  noises: {}, murmur() {},
  drawn: () => '', outside: { paint: '#b4684a', wall: 'plaster', art: '' },
  build: async (...a) => (await import('../three/studio')).createStudio(...a),
};
