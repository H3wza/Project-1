// The kind that the big object on the home page is showing right now. The whole world takes its colours.
import type { Want } from '../../shared/types';
import { createStore } from './store';

export const picked = createStore<Want>('any');
