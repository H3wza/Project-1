// The kind that the big object on the home page is showing right now. Nothing means the gold ball.
import type { Want } from '../../shared/types';
import { createStore } from './store';

export const picked = createStore<Want | ''>('');
