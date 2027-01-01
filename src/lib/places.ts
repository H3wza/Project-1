// The buildings on the street. Each one can be entered, and so can the museum, which has a square of its own to the side.
// What makes each room special is in src/rooms, and what it looks like is in src/three.
import type { Want } from '../../shared/types';
import type { Stop } from '../three/street';
import { ROOMS, type Den, type Room } from '../rooms';
import { createStore } from './store';

/** `want` is the kind of idea you get there. The museum has none, because it holds finished projects. */
export interface Building { id: Stop; name: string; note: string; open: boolean; want?: Want; soon: string; button: string }
const shop = (id: Stop, r: Room, ideas: string): Building => (r.open ? { id, name: r.name, note: r.note, open: true, want: r.want, soon: r.invite, button: 'Go in' } : { id, name: r.name, note: 'Opening soon', open: false, want: r.want, soon: `This room opens soon. For now, you can get ${ideas} in the lodge.`, button: 'Go to the lodge' });
export const BUILDINGS: Building[] = [
  { id: 'lodge', name: 'Lodge', note: 'Anything', open: true, want: 'any', soon: 'Get ideas of every kind by the fire.', button: 'Go in' },
  shop('elec', ROOMS.spark, 'electronics ideas'), shop('gift', ROOMS.ribbon, 'gift ideas'), shop('decor', ROOMS.art, 'ideas for decorations'), shop('useful', ROOMS.wood, 'ideas for useful things'),
];
/** You see it after turning to the side on the street. */
export const MUSEUM: Building = { id: 'museum', name: 'Go inside', note: 'What you made', open: true, soon: 'Everything you have made is on show here.', button: 'Go in' };
/** The red door on the left of the street. It is only a house, until you have its key. Where the key is: `lib/eggs.ts`. */
export const SECRET: Building = { id: 'arcade', name: 'Red door', note: 'Try the key', open: true, soon: 'The old key might fit this door.', button: 'Try the key' };
/** Has the view turned to the side, where the museum stands? And is one of the turning buttons being pointed at? */
export const aside = createStore(false);
export const glance = createStore(false);
/** The question about the kind of idea, when it is on the screen: to look at saved ideas, or to get new ones. */
export const asking = createStore<'' | 'saved' | 'new'>('');
/** The building that was pressed, and the one under the mouse. */
export const looking = createStore<Stop | ''>('');
export const pointing = createStore<Stop | ''>('');
/** The room where you answer the questions and read your ideas. */
export const den = createStore<Den>('lodge');
