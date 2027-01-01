// "Photo of my things": Claude looks at a photo and lists the materials, and the person corrects the list.
import { findClaude } from './ai';
import { objectsIn } from './parse';
import { shrinkPhoto } from './photos';
import { WHY } from './session';

/** Never trust the reply: short plain names only, each one once. */
export function cleanItems(raw: unknown): string[] {
  const list = (raw as { items?: unknown } | null)?.items, seen = new Set<string>();
  return (Array.isArray(list) ? list : []).filter((x): x is string => typeof x === 'string').map(x => x.replace(/[^\p{L}\p{N} '’-]/gu, ' ').replace(/\s+/g, ' ').trim()).filter(x => { const k = x.toLowerCase(); return x.length > 1 && x.length <= 30 && !seen.has(k) && !!seen.add(k); }).slice(0, 8);
}
const toBase64 = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(b); });

/** The materials in this photo. It throws an Error with words for the person. The photo is not kept. */
export async function lookAt(file: File, signal: AbortSignal): Promise<string[]> {
  let image = ''; try { image = await toBase64(await shrinkPhoto(file, 1000)); } catch { throw new Error('That photo could not be opened. Try a JPG or PNG.'); }
  const ask = await findClaude(); if (!ask) throw new Error('Claude is not here right now, so please type your materials.');
  const late = AbortSignal.any([signal, AbortSignal.timeout(90_000)]), stopped = new Promise<never>((_, no) => late.addEventListener('abort', () => no(new Error(WHY.slow)), { once: true }));
  let all = ''; try { all = await Promise.race([ask({ task: 'photo', image }, { signal: late, onText() {} }), stopped]); } catch (e) { const code = (e as { code?: string }).code; throw new Error(code && code in WHY ? WHY[code as 'busy'] : late.aborted ? WHY.slow : WHY.failed); }
  const items = cleanItems(objectsIn(all).find(Boolean)); if (!items.length) throw new Error('Claude saw no materials in that photo. Try one from closer by, or type them.');
  return items;
}
