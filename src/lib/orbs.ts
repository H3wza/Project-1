// The glass bubbles of the 3D world, as the pages ask for them. A page puts an empty box where a bubble should be, and the world floats one there.
// A bubble with the same key on the next page is the same bubble, so it flies to its new place.
import type { Idea } from '../../shared/types';
import type { Want } from '../../shared/types';
import { createStore } from './store';

/** The five kinds, the gold ball of the home page and the glowing ball of the intro. */
export type Shape = Want | 'ball' | 'core';
export type Inside = { thing: Shape; /** How far it has burst into beads, 0 to 1. */ open?: number } | { idea: Pick<Idea, 'id' | 'pic'>; photo?: string; /** How much of it is built, 0 to 1. */ grown?: number };
export interface Orb { key: string; el: HTMLElement; inside: Inside; /** Dragging turns what is inside. */ yaw: number; pitch: number; held: boolean; over: boolean; /** Goes up to make it turn round once, and send off small bubbles. */ cheer: number }

export const orbs = new Map<string, Orb>();
/** wait: still loading. on: the 3D is showing. flat: this device cannot do 3D, so plain pictures show instead. */
export const stage = createStore<'wait' | 'on' | 'flat'>('wait');
/** Small bubbles that burst out at a point on the screen. The world picks them up. */
export const bursts: { x: number; y: number; n: number; size: number }[] = [];
export const burst = (x: number, y: number, n = 6, size = 1) => { if (bursts.length < 4) bursts.push({ x, y, n, size }); };
