import { art } from './art';
import { ribbon } from './ribbon';
import type { Front } from './types';
import { wood } from './wood';

export const FRONTS: Record<'wood' | 'art' | 'ribbon', Front> = { wood, art, ribbon };
