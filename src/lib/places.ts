// The buildings on the street. The lodge and the museum can be entered. The others are plain placeholders until each gets its own design:
// give it a name, build its inside, and set open to true.
import type { Want } from '../../shared/types';
import type { Stop } from '../three/street';
import { createStore } from './store';

/** `want` is the kind of idea you get there. The museum has none, because it holds finished projects. */
export interface Building { id: Stop; name: string; note: string; open: boolean; want?: Want; soon: string; button: string }
export const BUILDINGS: Building[] = [
  { id: 'lodge', name: 'Lodge', note: 'Anything', open: true, want: 'any', soon: 'Get ideas of every kind by the fire.', button: 'Go in' },
  { id: 'museum', name: 'Museum', note: 'My projects', open: true, soon: 'Everything you have made is on show here.', button: 'Go in' },
  { id: 'gift', name: 'A gift', note: 'Opening soon', open: false, want: 'gift', soon: 'This building opens soon. For now, you can get gift ideas in the lodge.', button: 'Get gift ideas' },
  { id: 'decor', name: 'Decorative', note: 'Opening soon', open: false, want: 'decor', soon: 'This building opens soon. For now, you can get decoration ideas in the lodge.', button: 'Get decoration ideas' },
  { id: 'useful', name: 'Useful', note: 'Opening soon', open: false, want: 'useful', soon: 'This building opens soon. For now, you can get ideas for useful things in the lodge.', button: 'Get useful ideas' },
  { id: 'elec', name: 'Electronic', note: 'Opening soon', open: false, want: 'elec', soon: 'This building opens soon. For now, you can get electronics ideas in the lodge.', button: 'Get electronics ideas' },
];
/** The building that was pressed, and the one under the mouse. */
export const looking = createStore<Stop | ''>('');
export const pointing = createStore<Stop | ''>('');
