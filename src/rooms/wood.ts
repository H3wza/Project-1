// The Workshop, for useful things. Its colours are oak, charcoal and brass.
import { TOOLS } from '../../shared/words';
import { either, line, type Room } from './types';

export const wood: Room = {
  id: 'wood', want: 'useful', open: false, name: 'The Workshop', note: 'Useful things', invite: 'Get ideas for useful things at the carpenter’s bench.',
  colours: {
    bg: ['#f0e0c4', '#191817'], panel: ['#fcf5e7', '#282624'], edge: ['#b8935f', '#100f0e'], tint: ['#ecdab9', '#383430'], ink: ['#2a2420', '#f4ead9'], soft: ['#675546', '#c5b8a4'], line: ['#cfb286', '#504a43'],
    act: ['#855000', '#eebb5c'], btn: ['#e3a436', '#e9b04a'], on: ['#2b1d08', '#271a05'], press: ['#a87113', '#9c6f1e'], pick: ['#3a3836', '#d8cbb5'], pickon: ['#fdf4e3', '#26211a'],
    night: '17 16 15', bar1: '#3b3734', bar2: '#211f1d', cream: '#f8eedd', barink: '#d8c7ab', hot1: '#ffd584', hot2: '#de9f38', onhot: '#2a1b05', title1: '#fff6e2', title2: '#f7cf83', deep: '#7d5a24', ring: '#f3bf5c',
  },
  glow: { light: ['#fff8dc', '#ffe08a', '#e9ab3c'], dark: ['#ffedb4', '#f2bd52', '#a8711d'], door: ['#ffe685', '#db8c1f'] },
  sparks: ['#f6dcae', '#e0b878', '#c99455'],
  counts: either('useful', 'useful', 'storage', 'furniture', 'kitchen', 'garden'),
  line: n => line(n, 'parts. Each useful project adds one.', 'It is finished.'), cheer: last => `The Workshop gets ${last ? 'its last part' : 'a new part'}.`,
  ask: { title: 'Which tools do you have?', key: 'tools', options: TOOLS, first: 1 }, pokes: [],
  noises: {}, murmur() {},
  drawn: () => '', outside: { paint: '#6b4a2c', wall: 'brick', art: '' },
  build: async (...a) => (await import('../three/workshop')).createWorkshop(...a),
};
