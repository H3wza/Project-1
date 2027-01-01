import { KINDS } from '../../shared/words';
import { tooDangerous } from './safety';
import type { Answers, Idea, Kind } from '../../shared/types';

/** Finds every finished {...} in text that may still be arriving. A broken one comes back as null. */
export function objectsIn(text: string): unknown[] {
  const out: unknown[] = [];
  let depth = 0, from = 0, quoted = false, escaped = false;
  for (let n = 0; n < text.length; n++) {
    const c = text[n];
    if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; continue; }
    if (c === '"' && depth) quoted = true;
    else if (c === '{') { if (!depth++) from = n; }
    else if (c === '}' && depth && !--depth) { try { out.push(JSON.parse(text.slice(from, n + 1))); } catch { out.push(null); } }
  }
  return out;
}

/** The ideas in an answer that someone pasted. Some apps turn plain quotes into curly ones, so it also tries them straight. */
export function pastedIdeas(text: string, q: Answers, name: string): Idea[] {
  for (const t of [text, text.replace(/[\u201c\u201d]/g, '"')]) {
    const raw = objectsIn(t).flatMap(o => (o && typeof o === 'object' ? Object.values(o).find(v => Array.isArray(v) && typeof v[0]?.title === 'string') ?? [o] : []) as unknown[]); // one object around a whole list is fine too
    const ideas = raw.map((o, n) => cleanIdea(o, q, `${name}-${n}`)).filter(i => i !== null).slice(0, 6);
    if (ideas.length) return ideas;
  }
  return [];
}

/** Never trust the reply's shape: keep only what the page can show, or return null. An idea that asks for something very dangerous is dropped too. */
export function cleanIdea(raw: unknown, q: Answers, id: string): Idea | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const s = (v: unknown, max = 400) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
  const items = (a: unknown) => (Array.isArray(a) ? a : []).map(x => s(x, 160)).filter(Boolean).slice(0, 8);
  const steps = (Array.isArray(r.steps) ? r.steps : [])
    .map((x, n) => { const warn = s(x?.warn, 200); return { when: s(x?.when, 40) || `Step ${n + 1}`, do: s(x?.do ?? x), ...(warn && { warn }) }; }).filter(x => x.do).slice(0, 8);
  const idea: Idea = {
    id, ai: true, want: q.want, title: s(r.title, 120), pitch: s(r.what) || s(r.pitch), kind: Object.hasOwn(KINDS, String(r.type)) ? (r.type as Kind) : 'useful', why: s(r.why),
    level: num(r.level, 1, 3, 1) as Idea['level'], time: num(r.time, 0, 3, q.time) as Idea['time'], cost: num(r.cost, 0, 3, 1) as Idea['cost'],
    gather: items(r.gather), buy: items(r.buy), tools: items(r.tools), steps, stuck: s(r.stuck), safety: s(r.safety),
  };
  return idea.title && idea.pitch && steps.length >= 3 && idea.gather.length + idea.buy.length && !tooDangerous(idea) ? idea : null;
}

/** What Claude saw in a photo. Never trust the reply: short plain names only, each one once. */
export function cleanItems(raw: unknown): string[] {
  const list = (raw as { items?: unknown } | null)?.items, seen = new Set<string>();
  return (Array.isArray(list) ? list : []).filter((x): x is string => typeof x === 'string').map(x => x.replace(/[^\p{L}\p{N} '’-]/gu, ' ').replace(/\s+/g, ' ').trim()).filter(x => { const k = x.toLowerCase(); return x.length > 1 && x.length <= 30 && !seen.has(k) && !!seen.add(k); }).slice(0, 6);
}
