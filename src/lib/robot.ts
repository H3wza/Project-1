// The robot in The Spark Shop gets one more part for every electronics project you finish. After the fifth it wakes up.
import type { Idea } from '../../shared/types';
import type { Project } from './shelf';

export const PARTS = 5;
// Words that only turn up when something runs on electricity. "LED" must be in capitals, because "led" is also a normal word.
const POWER = /\b(batter(y|ies)|motors?|buzzers?|circuits?|solar|usb|solder(ing)?)\b/i, LAMP = /\bLEDs?\b/;
/** Is this an electronics project? It goes by what the project is made of, so projects that were saved earlier count too. */
export function electronic(p: Pick<Idea, 'title' | 'pitch' | 'gather' | 'buy' | 'tools'>) { const all = [p.title, p.pitch, ...p.gather, ...p.buy, ...p.tools].join(' | '); return POWER.test(all) || LAMP.test(all); }
export const partsOf = (made: Project[]) => Math.min(PARTS, made.filter(electronic).length);
/** The line under the title in the shop. */
export const robotLine = (n: number) => (n >= PARTS ? 'Your robot is awake. Press it to say hello.' : `${n} of ${PARTS} robot parts. Each electronics project adds one.`);
