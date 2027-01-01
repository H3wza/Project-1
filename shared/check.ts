// Turns whatever the browser sent into a safe Task, or null. Nothing else ever reaches Claude.
import type { Task } from './types.js';
import { COLOURS, MENDS, SOLDER, TIMES, TOOLS, WANTS, WHO } from './words.js';

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const list = (v: unknown, count: number, max: number) =>
  (Array.isArray(v) ? v : []).slice(-count).map(x => text(x, max)).filter(Boolean);

/** The answer to the question that belongs to this kind of idea, and nothing else. A missing or odd answer becomes the most careful one. */
const OWN = { elec: ['solder', SOLDER, 1], useful: ['tools', TOOLS, 0], decor: ['colour', COLOURS, 0], gift: ['who', WHO, 0], any: ['mend', MENDS, 0] } as const;
function own(a: Record<string, unknown>) { const q = OWN[a.want as keyof typeof OWN]; if (!q) return {}; const v = Object.hasOwn(q[1], String(a[q[0]])) ? Number(a[q[0]]) : q[2]; return v ? { [q[0]]: v as never } : {}; }

export function checkTask(raw: unknown): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.task === 'ideas') {
    const a = (r.answers ?? {}) as Record<string, unknown>;
    if (!Object.hasOwn(WANTS, String(a.want)) || !Object.hasOwn(TIMES, String(a.time))) return null;
    return {
      task: 'ideas',
      answers: { want: a.want as never, time: Number(a.time) as never, stuff: text(a.stuff, 300), about: text(a.about, 300), ...own(a) },
      seen: list(r.seen, 30, 120),
      nudge: r.nudge === 'easier' || r.nudge === 'cheaper' ? r.nudge : '',
    };
  }
  if (r.task === 'picture') {
    const title = text(r.title, 120);
    return title ? { task: 'picture', title, pitch: text(r.pitch, 400), materials: list(r.materials, 8, 160) } : null;
  }
  if (r.task === 'help') {
    const title = text(r.title, 120), step = text(r.step, 600);
    return title && step ? { task: 'help', title, step, before: list(r.before, 12, 600), have: list(r.have, 16, 160), question: text(r.question, 300) } : null;
  }
  // At most about 900 KB. The page shrinks a photo to far less than that.
  if (r.task === 'photo') return typeof r.image === 'string' && r.image.length <= 1_200_000 && /^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(r.image) ? { task: 'photo', image: r.image } : null;
  return null;
}
