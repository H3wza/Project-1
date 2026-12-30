// The Ribbon Room, for gifts. Its colours are deep red, cream and gold.
import { WHO } from '../../shared/words';
import { line, type Room } from './types';

export const ribbon: Room = {
  id: 'ribbon', want: 'gift', open: false, name: 'The Ribbon Room', note: 'Gifts', invite: 'Get gift ideas among the ribbons and wrapping paper.',
  colours: {
    bg: ['#f8e7da', '#210b0f'], panel: ['#fff9f0', '#35151b'], edge: ['#c99a85', '#16070a'], tint: ['#f7e2d3', '#48212b'], ink: ['#3a1518', '#fbeadd'], soft: ['#77504c', '#dcb8ac'], line: ['#e2bfae', '#67363d'],
    act: ['#a1202c', '#ffaea4'], btn: ['#a8232f', '#f39c96'], on: ['#fff6e8', '#3b0d12'], press: ['#6c111b', '#a3514f'], pick: ['#7c560b', '#e8c679'], pickon: ['#fffaf0', '#35200a'],
    night: '22 7 9', bar1: '#56242c', bar2: '#301015', cream: '#fdeedd', barink: '#e6c2b4', hot1: '#f9dc99', hot2: '#dcab4c', onhot: '#35200a', title1: '#fff5e4', title2: '#f3cd8c', deep: '#8a2f33', ring: '#f0c677',
  },
  glow: { light: ['#fff0ee', '#fbb9b7', '#dd7f86'], dark: ['#ffdcd8', '#e78e90', '#a54754'], door: ['#ffccc9', '#b83d52'] },
  sparks: ['#f3b7b4', '#e6c27a', '#f8ead6'],
  counts: p => p.want === 'gift' || (!p.want && /\b(gifts?|presents?)\b/i.test(`${p.title} ${p.pitch} ${p.why}`)),
  line: n => line(n, 'parts of the train. Each gift you make adds one.', 'The train is finished.'), cheer: last => `The train in The Ribbon Room gets ${last ? 'its last part' : 'a new part'}.`,
  ask: { title: 'Who is it for?', key: 'who', options: WHO, first: 1 }, pokes: [],
  noises: {}, murmur() {},
  drawn: () => '', outside: { paint: '#8c2f38', wall: 'brick', art: '' },
  build: async (...a) => (await import('../three/ribbon')).createRibbon(...a),
};
