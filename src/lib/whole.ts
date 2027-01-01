// Saved data can be damaged, by a full disk or another program. This keeps what can still be shown, so that one bad piece never stops the whole app.
import type { Idea, Size, Time } from '../../shared/types';
import { WANTS } from '../../shared/words';
import type { Made, Project } from './shelf';

const text = (v: unknown) => (typeof v === 'string' ? v : ''), texts = (v: unknown) => (Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string');
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && v >= lo && v <= hi ? v : d);

/** The idea with every missing part filled in, or null if there is too little of it left. Nothing that is fine is changed. */
export function wholeIdea<T extends Idea>(raw: T): T | null {
  if (!raw || typeof raw !== 'object' || !text(raw.id) || !text(raw.title) || !Array.isArray(raw.steps)) return null;
  const steps = raw.steps.filter(s => s && typeof s === 'object' && text(s.do)).map(s => ({ ...s, when: text(s.when) })), { pic, want, ...rest } = raw;
  return steps.length ? { ...rest, ...(text(pic) && { pic }), ...(typeof want === 'string' && Object.hasOwn(WANTS, want) && { want }), steps, pitch: text(raw.pitch), why: text(raw.why), stuck: text(raw.stuck), safety: text(raw.safety), gather: texts(raw.gather), buy: texts(raw.buy), tools: texts(raw.tools), level: num(raw.level, 1, 3, 1) as Size, time: num(raw.time, 0, 3, 1) as Time, cost: num(raw.cost, 0, 3, 1) as Idea['cost'] } as unknown as T : null;
}
export function wholeProject(raw: Project): Project | null {
  const p = wholeIdea(raw); if (!p) return null;
  const { made, due, ...rest } = p, at = num(p.at, 0, Infinity, 0), m = made as Partial<Made> | undefined;
  return { ...rest, at, ...(/^\d{4}-\d\d-\d\d$/.test(text(due)) && { due }), ticks: (Array.isArray(p.ticks) ? p.ticks : []).filter(n => Number.isInteger(n) && n >= 0 && n < p.steps.length),
    ...(m && typeof m === 'object' && /^\d{4}-\d\d-\d\d$/.test(text(m.on)) && { made: { ...m, on: m.on!, at: num(m.at, 0, Infinity, at), time: num(m.time, 0, 3, 1) as Time, hard: num(m.hard, 1, 3, 1) as Size, points: num(m.points, 0, 1000, 0) } }) };
}
/** Every good one in a saved list. Anything that is not a list counts as an empty one. */
export const wholeList = <T,>(raw: unknown, whole: (x: T) => T | null): T[] => (Array.isArray(raw) ? raw : []).map(x => whole(x as T)).filter((x): x is NonNullable<typeof x> => x !== null);
