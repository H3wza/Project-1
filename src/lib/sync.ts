// The same projects on every device. Inside Claude the page has a private place for its owner, which nobody else can read: data/users/<id>/.
// People who open the app through the public link cannot save there, so for them nothing changes: their projects stay in their browser.
// The live page must declare `db` and `user` for this (see "Publish live" in CLAUDE.md). lib/merge.ts decides what wins.
import { cleanProject, toBlob, toText } from './backup';
import { reconcile, same, type Kept, type Last } from './merge';
import { deletePhoto, putPhoto, readPhoto, shrinkPhoto } from './photos';
import { removals, shelf } from './shelf';
import { createStore, disk } from './store';

interface Doc { id: string; exists: boolean; data(): Record<string, unknown> | undefined }
interface Snap { docs: Doc[]; metadata: { fromCache: boolean; hasPendingWrites: boolean } }
interface Ref { get(): Promise<Doc>; set(data: object): Promise<void>; delete(): Promise<void> }
interface Db { doc(path: string): Ref; collection(path: string): { onSnapshot(next: (s: Snap) => void, error: (e: { code: string }) => void): () => void } }
interface User { id(): Promise<string | null>; isOwner(): Promise<boolean>; can(what: string): Promise<boolean | null> }

/** What this device remembers: whose projects these are, what was agreed last, and which photos the account has. */
interface Memory { who: string; off: boolean; last: Record<string, Last>; photos: string[] }
const memory = (): Memory => ({ who: '', off: false, last: {}, photos: [], ...disk.get<Partial<Memory>>('sync', {}) });
const remember = (part: Partial<Memory>) => disk.set('sync', { ...memory(), ...part });

/** `none` means that it cannot be done here, and then the app says nothing about it. `other` means that the projects here belong to another account. */
export type Sync = 'none' | 'off' | 'other' | 'busy' | 'on' | 'late' | 'full';
export const sync = createStore<Sync>('none');

let db: Db | null = null, who = '', there: Map<string, Kept> | null = null, stop = () => {}, working = false, again = false, timer = 0;
const skip = new Set<string>(), have = new Set<string>(); // photos that did not work out during this visit, and ones that are here
const place = (id: string) => db!.doc(`data/users/${who}/${id}`), album = (id: string) => db!.doc(`data/users/${who}/lists/photos/${id}`);
const soon = (ms: number) => { clearTimeout(timer); timer = window.setTimeout(() => void work(), ms); };

/** A photo has to fit in one small document, so a smaller copy is sent. */
async function sendPhoto(id: string) {
  const own = await readPhoto(id); if (!own) { skip.add(id); return; }
  for (const [most, quality] of [[1100, 0.78], [900, 0.7], [700, 0.6]]) { const small = await shrinkPhoto(own, most, quality); if (small.size < 175_000) { await album(id).set({ photo: await toText(small) }); remember({ photos: [...new Set([...memory().photos, id])] }); return; } }
  skip.add(id);
}
async function fetchPhoto(id: string) {
  const found = await album(id).get(), photo = found.exists ? toBlob(found.data()?.photo) : null;
  if (photo) { await putPhoto(id, photo); remember({ photos: [...new Set([...memory().photos, id])] }); } else skip.add(id);
}

/** Brings this device and the account together. It runs again if something changed meanwhile. */
async function work() {
  if (working) { again = true; return; } if (!db || !there) return;
  working = true; let trouble: Sync = 'on'; const mine = who;
  try {
    const before = shelf.all(), was = memory().last, plan = reconcile(before, there, was, removals.all(), Date.now());
    plan.push = plan.push.filter(k => 'gone' in k || !same(cleanProject(k), there!.get(k.id))); // what the account would read back is what counts, or it could go round in circles
    // Photos first, so that a project never arrives without its picture.
    for (const k of plan.push) { const id = 'made' in k ? k.made?.photo : undefined; if (id && !memory().photos.includes(id) && !skip.has(id)) try { await sendPhoto(id); } catch (e) { skip.add(id); if ((e as { code?: string })?.code === 'quota_exceeded') trouble = 'full'; } }
    for (const p of plan.shelf ?? before) { const id = p.made?.photo; if (!id || skip.has(id) || have.has(id)) continue; if (!(await readPhoto(id))) await fetchPhoto(id).catch(() => skip.add(id)); if (!skip.has(id)) have.add(id); }
    if (who !== mine || !db) return;
    if (shelf.all() !== before) { again = true; return; } // someone ticked a step while the photos were on their way, so start over
    if (plan.shelf && !shelf.replace(plan.shelf)) { shelf.replace(before); return; }
    const last = { ...was };
    for (const id of Object.keys(was)) if (!plan.last[id]) delete last[id];
    for (const [id, l] of Object.entries(plan.last)) if (!plan.push.some(k => k.id === id)) last[id] = l; // these already agree
    remember({ last });
    for (const k of plan.push) {
      try { await place(k.id).set(JSON.parse(JSON.stringify(k)) as object); } catch (e) { const code = (e as { code?: string })?.code; trouble = code === 'quota_exceeded' ? 'full' : 'late'; if (code === 'invalid_argument') continue; break; }
      if (who !== mine) return;
      there.set(k.id, k); if (plan.last[k.id]) { last[k.id] = plan.last[k.id]; remember({ last }); }
      if ('gone' in k) removals.done([k.id]);
    }
    if (trouble === 'on') removals.done(plan.settled);
    // A photo that was replaced or taken away here, or on the other device, is not needed any more.
    const used = new Set([...shelf.all().map(p => p.made?.photo), ...[...there.values()].map(k => ('made' in k ? k.made?.photo : undefined))]);
    for (const l of Object.values(was)) { const old = l.made?.photo; if (old && !used.has(old)) { void deletePhoto(old); void album(old).delete().catch(() => {}); remember({ photos: memory().photos.filter(x => x !== old) }); } }
  } finally {
    working = false; if (who === mine && db && there) sync.set(trouble);
    if (again) { again = false; soon(300); } else if (trouble === 'late') soon(30_000);
  }
}

function listen() {
  sync.set('busy'); const slow = setTimeout(() => { if (!there) sync.set('late'); }, 10_000);
  const off = db!.collection(`data/users/${who}`).onSnapshot(s => {
    if (s.metadata.fromCache || s.metadata.hasPendingWrites) return; // only what the account itself confirms
    clearTimeout(slow); const now = new Map<string, Kept>();
    for (const d of s.docs) { const raw = d.data(); if (typeof raw?.gone === 'number') now.set(d.id, { id: d.id, gone: raw.gone }); else { const p = cleanProject(raw); if (p && p.id === d.id) now.set(p.id, p); } }
    there = now; soon(50);
  }, () => { clearTimeout(slow); stop(); there = null; sync.set('late'); });
  const unfollow = shelf.follow(() => { if (!working) soon(1200); else again = true; });
  stop = () => { clearTimeout(slow); clearTimeout(timer); off(); unfollow(); stop = () => {}; };
}

/** Looks whether this visitor has a private place. Everyone else notices nothing. */
export async function startSync() {
  const use = window.claude?.use; if (!use) return;
  const user = (await use('user').catch(() => null)) as User | null, store = user && ((await use('db').catch(() => null)) as Db | null); if (!user || !store) return;
  const id = await user.id(); if (!id || !((await user.can('data.write')) ?? (await user.isOwner()))) return;
  db = store; who = id; const m = memory();
  if (m.off) sync.set('off'); else if (m.who && m.who !== id) sync.set('other'); else { remember({ who: id }); listen(); }
}
/** Switches it on or off for this device. Projects that belong to another account are added to this one. */
export function setSync(on: boolean) {
  if (!db) return; stop(); there = null; skip.clear();
  if (on) { const m = memory(); remember(m.who === who ? { off: false } : { off: false, who, last: {}, photos: [] }); listen(); } else { remember({ off: true }); sync.set('off'); }
}
