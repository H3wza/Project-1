import { createStore } from './store';
/** The id of a project that was finished a moment ago, so My projects can celebrate it once. */
export const party = createStore('');
/** The street has not celebrated it yet. It does so the next time you are outside. */
export const outdoors = createStore(false);
