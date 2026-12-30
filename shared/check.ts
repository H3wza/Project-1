// Turns whatever the browser sent into a safe Task, or null. Nothing else ever reaches Claude.
import type { Task } from './types.js';
import { SOLDER, TIMES, WANTS } from './words.js';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v: unknown, count: number, max: number) =>
  (Array.isArray(v) ? v : []).slice(-count).map(x => text(x, max)).filter(Boolean);

export function checkTask(raw: unknown): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.task === 'ideas') {
    const a = (r.answers ?? {}) as Record<string, unknown>;
    if (!Object.hasOwn(WANTS, String(a.want)) || !Object.hasOwn(TIMES, String(a.time))) return null;
    return {
      task: 'ideas',
      answers: { want: a.want as never, time: Number(a.time) as never, stuff: text(a.stuff, 300), about: text(a.about, 300), ...(a.want === 'elec' && { solder: (Object.hasOwn(SOLDER, String(a.solder)) ? Number(a.solder) : 1) as never }) },
      seen: list(r.seen, 30, 120),
      nudge: r.nudge === 'easier' || r.nudge === 'cheaper' ? r.nudge : '',
    };
  }
  if (r.task === 'picture') {
    const title = text(r.title, 120);
    return title ? { task: 'picture', title, pitch: text(r.pitch, 400), materials: list(r.materials, 8, 160) } : null;
  }
  return null;
}
