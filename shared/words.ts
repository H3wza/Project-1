import type { Size, Want } from './types.js';
export const WANTS: Record<Want, string> = { any: 'Anything', useful: 'Useful', decor: 'Decorative', elec: 'Electronic', gift: 'A gift' };
export const TIMES: Record<Size, string> = { 1: 'An afternoon', 2: 'A weekend', 3: 'A few weeks' };
export const LEVELS: Record<Size, string> = { 1: 'Easy', 2: 'Medium', 3: 'Advanced' };
export const COSTS = ['Free', 'Low cost', 'Medium cost', 'Higher cost'] as const;
export const COMMON = ['Cardboard', 'Glass jars', 'Old clothes', 'Wood scraps', 'Plastic bottles', 'Broken gadgets'];
