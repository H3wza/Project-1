// A copy of every project in one file, with its photos, so that nothing is lost if the browser clears its data.
import { KINDS, WANTS } from '../../shared/words';
import type { Size, Time } from '../../shared/types';
import { inClaude } from './ai';
import { cleanArt } from './art';
import { today } from './days';
import { readPhoto, savePhoto } from './photos';
import { shelf, type Made, type Project } from './shelf';

const MARK = 'what2make-projects';
interface Copy { file: typeof MARK; version: 1; saved: string; projects: Project[]; photos: Record<string, string> }

export const toText = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b); });
export function toBlob(url: unknown): Blob | null {
  const m = typeof url === 'string' ? /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(url) : null; if (!m) return null;
  try { return new Blob([Uint8Array.from(atob(m[2]), c => c.charCodeAt(0))], { type: 'image/' + m[1] }); } catch { return null; }
}

type Downloads = { save(f: { filename: string; data: Blob }): Promise<unknown> };
/** Hands the file to the person. Returns what to tell them. */
export async function saveCopy(): Promise<string> {
  const projects = shelf.all(), photos: Record<string, string> = {}; let lost = 0;
  for (const p of projects) { const id = p.made?.photo; if (!id) continue; const b = await readPhoto(id); if (b) photos[id] = await toText(b); else lost++; }
  const copy: Copy = { file: MARK, version: 1, saved: today(), projects, photos }, data = new Blob([JSON.stringify(copy)], { type: 'application/json' }), filename = `what2make-projects-${today()}.json`;
  const said = `Copy saved, with ${projects.length} project${projects.length === 1 ? '' : 's'}. Keep the file somewhere safe.${lost ? ` ${lost} photo${lost === 1 ? '' : 's'} could not be read, so ${lost === 1 ? 'it is' : 'they are'} not in it.` : ''}`;
  if (inClaude()) {
    const d = await Promise.race([window.claude!.use!('downloads').catch(() => null), new Promise<null>(no => setTimeout(no, 12_000, null))]) as Downloads | null;
    if (!d) return 'Files cannot be saved from here. Sign in to Claude and open this page again, then try once more.';
    try { await d.save({ filename, data }); return said; } catch (e) { return (e as { code?: string })?.code === 'declined' ? 'No copy was saved.' : 'The copy could not be saved here. Try again, or open this page in a browser on a computer.'; }
  }
  const url = URL.createObjectURL(data), a = document.createElement('a'); a.href = url; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return said;
}

/** Never trust a file: keeps only what the app itself could have saved, or returns null. */
export function cleanProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>, s = (v: unknown, max = 400) => (typeof v === 'string' ? v.slice(0, max) : ''), items = (v: unknown) => (Array.isArray(v) ? v : []).map(x => s(x, 160)).filter(Boolean).slice(0, 12);
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d), size = (v: unknown, d: Size) => num(v, 1, 3, d) as Size;
  const id = s(r.id, 80), title = s(r.title, 120), steps = (Array.isArray(r.steps) ? r.steps : []).slice(0, 12).map(x => ({ when: s(x?.when, 40), do: s(x?.do), ...(s(x?.warn) && { warn: s(x.warn, 200) }) })).filter(x => x.do);
  if (!/^[\w-]+$/.test(id) || !title || !steps.length) return null;
  const m = r.made as Record<string, unknown> | undefined, on = s(m?.on, 10), at = num(r.at, 0, Date.now(), Date.now()), pic = cleanArt(r.pic);
  const made: Made | undefined = m && /^\d{4}-\d\d-\d\d$/.test(on) ? { on, at: num(m.at, 0, Date.now(), at), time: num(m.time, 0, 3, 1) as Time, hard: size(m.hard, 1), points: num(m.points, 0, 250, 0), ...(typeof m.photo === 'string' && { photo: s(m.photo, 80) }) } : undefined;
  return { id, ai: r.ai === true, title, why: s(r.why), pitch: s(r.pitch), ...(Object.hasOwn(KINDS, String(r.kind)) && { kind: r.kind as Project['kind'] }), ...(Object.hasOwn(WANTS, String(r.want)) && { want: r.want as Project['want'] }), level: size(r.level, 1), time: num(r.time, 0, 3, 1) as Time, cost: num(r.cost, 0, 3, 1) as Project['cost'], gather: items(r.gather), buy: items(r.buy), tools: items(r.tools), steps, stuck: s(r.stuck), safety: s(r.safety), ...(pic && { pic }),
    ticks: [...new Set((Array.isArray(r.ticks) ? r.ticks : []).filter((n): n is number => Number.isInteger(n) && n >= 0 && n < steps.length))], at, ...(made && { made }) };
}
/** Is the project in the file further along than the one that is here? */
export const further = (file: Project, here: Project) => (here.made ? false : file.made ? true : file.ticks.length > here.ticks.length);

/** Adds the projects from a file to the ones that are here. Nothing here is removed, and nothing goes backwards. Returns what to tell the person. */
export async function bringBack(file: File): Promise<string> {
  const wrong = 'That file is not a copy from What2Make, so nothing was changed.'; let copy: Partial<Copy>;
  try { copy = JSON.parse(await file.text()) as Partial<Copy>; } catch { return wrong; }
  if (copy?.file !== MARK || !Array.isArray(copy.projects)) return wrong;
  const add: Project[] = []; let lost = 0;
  for (const raw of copy.projects) {
    const p = cleanProject(raw), here = p && shelf.get(p.id); if (!p || (here && !further(p, here)) || add.some(x => x.id === p.id)) continue;
    if (p.made?.photo) { const blob = toBlob(copy.photos?.[p.made.photo]); delete p.made.photo; if (blob) try { p.made.photo = await savePhoto(blob); } catch { lost++; } else lost++; }
    add.push(p);
  }
  if (!add.length) return 'Everything in that copy is already here.';
  if (!shelf.add(add)) return 'This browser is blocking storage or is full, so the projects could not be kept.';
  return `${add.length} project${add.length === 1 ? ' is' : 's are'} back.${lost ? ` ${lost} photo${lost === 1 ? '' : 's'} could not be kept.` : ''}`;
}
