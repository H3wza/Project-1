// The buildings on the street. The lodge can be entered, and so can the museum, which has a square of its own to the side. The others are plain placeholders until each gets its own design:
// give it a name, build its inside, and set open to true.
import type { Want } from '../../shared/types';
import type { Stop } from '../three/street';
import { createStore } from './store';

/** `want` is the kind of idea you get there. The museum has none, because it holds finished projects. */
export interface Building { id: Stop; name: string; note: string; open: boolean; want?: Want; soon: string; button: string }
export const BUILDINGS: Building[] = [
  { id: 'lodge', name: 'Lodge', note: 'Anything', open: true, want: 'any', soon: 'Get ideas of every kind by the fire.', button: 'Go in' },
  { id: 'gift', name: 'A gift', note: 'Opening soon', open: false, want: 'gift', soon: 'This building opens soon. For now, you can get gift ideas in the lodge.', button: 'Get gift ideas' },
  { id: 'decor', name: 'Decorative', note: 'Opening soon', open: false, want: 'decor', soon: 'This building opens soon. For now, you can get decoration ideas in the lodge.', button: 'Get decoration ideas' },
  { id: 'useful', name: 'Useful', note: 'Opening soon', open: false, want: 'useful', soon: 'This building opens soon. For now, you can get ideas for useful things in the lodge.', button: 'Get useful ideas' },
  { id: 'elec', name: 'Electronic', note: 'Opening soon', open: false, want: 'elec', soon: 'This building opens soon. For now, you can get electronics ideas in the lodge.', button: 'Get electronics ideas' },
];
/** You see it after turning to the side on the street. */
export const MUSEUM: Building = { id: 'museum', name: 'Go inside', note: 'My projects', open: true, soon: 'Everything you have made is on show here.', button: 'Go in' };
/** Has the view turned to the side, where the museum stands? And is one of the turning buttons being pointed at? */
export const aside = createStore(false);
export const glance = createStore(false);
/** The building that was pressed, and the one under the mouse. */
export const looking = createStore<Stop | ''>('');
export const pointing = createStore<Stop | ''>('');
