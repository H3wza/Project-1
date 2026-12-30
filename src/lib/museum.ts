// What is on show in the museum, and what is being looked at. The page and the 3D room both follow this.
import { createStore } from './store';
import type { Project } from './shelf';

/** How many projects the room holds. Older ones make way, and stay in the other two views. The same number of places is in src/three/museum.ts. */
export const ROOM = 9;
export type Way = 'room' | 'frames' | 'carousel';
/** The order you walk past the places: along the left wall from the door, then the back wall, the workbench, and the right wall. The numbers are places in `onShow`. */
export const WALK: (number | 'work')[] = [8, 6, 4, 2, 1, 0, 'work', 3, 5, 7];
/** The way that was picked, remembered while the app is open. Until then it is the room, or the frames on a device without 3D. */
export const way = createStore<Way | ''>('');
/** The two other parts of My projects, which open in place of the room: ideas saved for later, and the level with the safe copy. */
export const aside = createStore<'' | 'saved' | 'care'>('');
/** The id of the project you stand in front of, "work" for the workbench, or nothing for the whole room. */
export const facing = createStore('');

/** The projects in the room, oldest first, so each one keeps its place when a new one comes in. */
export const onShow = (made: Project[]) => made.slice(0, ROOM).reverse();
/** What lies on the workbench: the projects that have been started. There is room for two models, and the page lists the rest. */
export const started = (todo: Project[]) => todo.filter(p => p.ticks.length);
/** The hardest project gets the gold stand, once there are two or more. */
export const hardest = (made: Project[]) => (made.length < 2 ? '' : [...made].sort((a, b) => b.made!.hard - a.made!.hard || b.made!.points - a.made!.points || a.made!.at - b.made!.at)[0].id);
