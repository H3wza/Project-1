// The link between the pages and the 3D places. The 3D code is large, so it loads after the page is usable.
import type { Engine, Env, Inner, Place } from '../three/engine';
import type { Lodge, LodgeSpot } from '../three/lodge';
import type { Museum, MuseumSpot } from '../three/museum';
import type { Spark } from '../three/spark';
import type { RoomApi, RoomSpot } from '../three/room';
import type { SkySpot } from '../three/sky';
import type { Stop, StreetSpot } from '../three/street';
import { calm } from './nav';
import { aside } from './places';
import { OPEN, ROOM_IDS, ROOMS, type RoomId } from '../rooms';
import { glowOf } from '../rooms/colours';
import { createStore, disk } from './store';
import { townPick, townTags } from './town';

/** wait: still loading. on: the live place is showing. flat: this device cannot do 3D, so a drawn one shows instead. */
export const stage = createStore<'wait' | 'on' | 'flat'>('wait');
/** Goes up by one each time the 3D is tried again, so the page can hand over a new canvas. */
export const attempt = createStore(0);
/** The place on screen. It changes a moment after the page does, because the camera flies there. */
export const place = createStore<Place | ''>('');
/** The place whose colours you see. It changes a little earlier, while the light of the door still fills the screen. */
export const around = createStore<Place | ''>(''); place.follow(() => around.set(place.get()));

let spare = 1, engine: Engine | null = null, lodge: Lodge | null = null, museum: Museum | null = null, spark: Spark | null = null, dark = true, drift = 0, near = '', begun = false;
let where: [Place, string, string, number] = ['sky', 'high', 'high', 0];
const queued: ((l: Lodge) => void)[] = [];
const waiting: ((m: Museum) => void)[] = [];
/** Asks something of the museum now, or as soon as it has been built. */
export const tellMuseum = (f: (m: Museum) => void) => { if (museum) f(museum); else if (stage.get() !== 'flat') waiting.push(f); };
const asked: ((s: Spark) => void)[] = [];
type NewRoom = Exclude<RoomId, 'spark'>;
const rooms: Partial<Record<NewRoom, RoomApi>> = {}, waits: Record<NewRoom, ((r: RoomApi) => void)[]> = { wood: [], art: [], ribbon: [] };
/** Asks something of one of the rooms now, or as soon as it has been built. The Spark Shop is an older design, so it is spoken to in its own way. */
export const tellRoom = (id: RoomId, f: (r: Pick<RoomApi, 'parts' | 'choose'>) => void) => {
  if (id === 'spark') { const g = (s: Spark) => f({ parts: s.robot, choose() {} }); if (spark) g(spark); else if (stage.get() !== 'flat') asked.push(g); return; }
  const r = rooms[id]; if (r) f(r); else if (stage.get() !== 'flat') waits[id].push(f);
};
/** What the robots are doing, so it can be heard. */
export const heard = createStore<[what: string, time?: number] | null>(null);
/** Goes up when a room had been cleared from memory and is built again, so that the pages tell it everything once more. */
export const rebuilt = createStore(0);
/** Something in a room was pressed. Returns true when it was one of its things. */
export const poke = (id: string | null) => { const at = place.get(); if (!id || at === 'lodge' || at === 'museum' || at === 'street' || at === 'sky' || !at) return false; return at === 'spark' ? pokeSpark(id) : rooms[at]?.poke(id) ?? false; };
const pokeSpark = (id: string) => { if (!spark || (id !== 'lamp' && id !== 'big' && id !== 'tiny')) return false; if (id === 'lamp') { spark.lamp(); heard.set(['lamp']); } else spark.poke(id); return true; };
/** Asks something of the lodge now, or as soon as it has been built. */
export const tell = (f: (l: Lodge) => void) => { if (lodge) f(lodge); else if (stage.get() !== 'flat') queued.push(f); };

/** The warm light that fills the screen while you go through the lodge door. It is one plain layer over the page, so it stays smooth while the next place gets ready. */
/** True while that light fills the screen, or is on its way to do so. */
export const lit = createStore(false);
let clearAt = 0, light: HTMLElement | null = null;
export const setLight = (el: HTMLElement | null) => { light = el; };
export function glow(to: 0 | 1, ms: number, of?: Place) {
  clearAt = to ? Infinity : performance.now() + ms * 0.9; lit.set(to === 1); if (!light) return; if (to) glowOf(of ?? 'lodge').forEach((c, i) => light!.style.setProperty(`--g${i}`, c));
  light.style.transition = `opacity ${Math.round(ms)}ms ${to ? 'cubic-bezier(.5,0,.8,.6)' : 'cubic-bezier(.4,0,.4,1)'}`; light.style.opacity = String(to);
}
/** Waits until that light has cleared. */
export const cleared = async () => { while (performance.now() < clearAt) await new Promise(ok => setTimeout(ok, Math.min(100, clearAt - performance.now()))); };
let passing = 0;
function drawn(to: Place) { // the drawn places, for devices without 3D
  const was = place.get(); clearTimeout(passing); if (was === to) { aside.set(false); if (clearAt === Infinity) glow(0, 400); return; }
  if (calm.matches || !was || was === 'sky' || to === 'sky') { if (clearAt === Infinity) glow(0, 400); place.set(to); return; }
  const enter = () => { glow(1, 600, to === 'street' ? was : to); passing = window.setTimeout(() => { place.set(to); glow(0, 1200); }, 740); };
  if (to === 'museum' && was === 'street' && !aside.get()) { aside.set(true); passing = window.setTimeout(enter, 900); } else enter(); // the drawing slides round to the museum first
}
const go = (...to: typeof where) => { const same = where[0] === to[0]; where = to; engine?.go(...to); if (stage.get() === 'flat' && !same) drawn(to[0]); };
export const aim = (a: LodgeSpot, b: LodgeSpot = a, k = 0) => go('lodge', a, b, k);
export const aimRoom = (id: RoomId, a: RoomSpot) => go(id, a, a, 0);
export const aimMuseum = (a: MuseumSpot) => go('museum', a, a, 0);
/** Turns your head in the museum, by dragging this many pixels. */
export const turn = (x: number, y: number) => engine?.turn(x, y);
/** The hand has let go. */
export const release = () => engine?.release();
/** Looks straight ahead again. */
export const centre = () => engine?.centre();
export const aimSky = (a: SkySpot, b: SkySpot, k: number) => go('sky', a, b, k);
/** How far to turn towards a building: 0 is the whole street, and 1 is right in front of it. */
export const aimStreet = (a: StreetSpot, k = 1) => go('street', 'street', a, k);
/** The same on the other side, where the museum stands. The view turns round to it. */
export const aimSide = (a: StreetSpot, k = 1) => go('street', 'side', a, k);
/** Opens the door of a building. */
export const look = (id: string) => { near = id; engine?.look(id); const door = INSIDE[id as Stop] as Inner | undefined; if (door) void engine?.prepare(door); };
/** What is behind each door. A room starts to build when someone points at its building, if it is not there yet. */
const INSIDE: Record<Stop, Inner> = { lodge: 'lodge', museum: 'museum', elec: 'spark', useful: 'wood', decor: 'art', gift: 'ribbon' };
/** Lets the picture stand still for a moment, on phones. */
export const setRest = (on: boolean) => engine?.rest(on);
export const setDark = (on: boolean) => { dark = on; engine?.dark(on); };
export const setDrift = (y: number) => { drift = y; engine?.drift(y); };
/** The building at this point on the screen. */
export const pick = (x: number, y: number) => (stage.get() === 'flat' ? townPick(x, y) : engine?.pick(x, y) ?? null);

/** What can be heard on the street: a handle that turns, a rocket, a purr. The number says how loud or how far along it is. */
export const outside = createStore<[what: string, strength: number] | null>(null);
/** Asks the street to do something: 'cat', 'post' or 'snowman' for its small characters, 'sky' for a firework or a balloon at a point from -1 to 1, 'cheer' for a celebration. */
export const act = (what: string, data?: unknown) => (place.get() === 'street' && engine?.act(what, data)) || false;
/** Turns the handle of the Surprise Machine, and waits until a capsule opens. */
export const capsule = () => new Promise<void>(ok => { if (!act('machine', ok)) ok(); });

/** Is it raining on the street? */
export const raining = createStore(false);

type Tags = (at: Record<string, [number, number]>) => void;
let tags: Tags | null = null;
/** Calls back with where each building is on the screen, whenever that changes. */
export function watchTags(f: Tags) {
  tags = f; engine?.tags(f);
  const flat = () => { if (stage.get() === 'flat') f(townTags()); }; flat(); addEventListener('resize', flat);
  return () => { removeEventListener('resize', flat); if (tags === f) { tags = null; engine?.tags(null); } };
}

const forget = (p: Place) => { if (p === 'lodge') lodge = null; else if (p === 'museum') museum = null; else if (p === 'spark') spark = null; else if (p === 'wood' || p === 'art' || p === 'ribbon') delete rooms[p]; };
export async function raise(canvas: HTMLCanvasElement) {
  if (begun) return; begun = true; let over = false; const start = performance.now();
  const flat = () => { if (over) return; over = true; engine?.end(); engine = null; for (const p of ['lodge', 'museum', ...ROOM_IDS] as const) forget(p); queued.length = waiting.length = asked.length = waits.wood.length = waits.art.length = waits.ribbon.length = 0; stage.set('flat'); place.set(where[0]); glow(0, 400); };
  // A phone can take the graphics memory back. The drawn scene shows at once, and a moment later the 3D is tried again: once, or again if it had been fine for a minute.
  const lost = () => {
    if (over) return; if (performance.now() - start > 60_000) spare = 1; flat(); if (spare-- < 1) return;
    const again = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', again); setTimeout(() => { begun = false; attempt.set(attempt.get() + 1); }, 1500); };
    document.addEventListener('visibilitychange', again); again();
  };
  const ears = (id: NewRoom) => [(what: string, time?: number) => heard.set([what, time]), (n: number) => disk.set('seen-' + id, n)] as const;
  const settle = <W extends { room: RoomApi }>(id: NewRoom, it: W) => { if (!over) { rooms[id] = it.room; waits[id].splice(0).forEach(f => f(it.room)); } return it; }, lately = new Set<Place>();
  const another = (id: NewRoom) => async (env: Env, wake: () => void) => settle(id, await ROOMS[id].build!(env, wake, ...ears(id)));
  try {
    // Downloads start at once, but the page itself is drawn before any building begins. A slow font is not waited for.
    const wait = (ms: number) => new Promise(ok => setTimeout(ok, ms));
    const [{ createEngine }] = await Promise.all([import('../three/engine'), Promise.race([document.fonts.load('700 40px "Familjen Grotesk"').catch(() => null), wait(2500)]), wait(120)]);
    const made = await createEngine(canvas, where[0], calm.matches, {
      build: {
        sky: async env => { const [{ createSky }, { season }] = await Promise.all([import('../three/sky'), import('./season')]); return createSky(env, season); },
        lodge: async (env, wake) => { const it = await (await import('../three/lodge')).createLodge(env, wake); if (over) return it; lodge = it.lodge; queued.splice(0).forEach(f => f(it.lodge)); return it; },
        museum: async (env, wake) => { const it = await (await import('../three/museum')).createMuseum(env, wake); if (over) return it; museum = it.museum; waiting.splice(0).forEach(f => f(it.museum)); return it; },
        spark: async (env, wake) => { const it = await (await import('../three/spark')).createSpark(env, wake, (...what) => heard.set(what), n => disk.set('robot', n)); if (over) return it; spark = it.spark; asked.splice(0).forEach(f => f(it.spark)); return it; },
        wood: another('wood'), art: another('art'), ribbon: another('ribbon'),
        street: async env => { const [{ createStreet }, { season, rainNow }] = await Promise.all([import('../three/street'), import('./season')]); return createStreet(env, season, rainNow, on => raining.set(on), (what, strength = 1) => outside.set([what, strength])); },
      },
      entered: name => { if (!over) around.set(name); },
      shown: name => { if (!over) { place.set(name); if (lately.delete(name)) rebuilt.set(rebuilt.get() + 1); } }, cleared: name => { forget(name); lately.add(name); }, lost, glow,
    });
    if (over) { made.end(); return; }
    engine = made; made.dark(dark); made.drift(drift); made.tags(tags); made.look(near); made.go(...where); made.open(); stage.set('on');
    // While the intro is being read, the street is built. The first project picture is made ready after that.
    const idle = (f: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 600)); // a busy phone is never idle, so it does not wait for long
    setTimeout(() => idle(() => void (async () => { if (where[0] === 'sky') await made.prepare('street'); await (await models())?.warm(); })()), 900);
    // The rooms are built behind the scenes once the street is showing, one after another, so their doors do not have to wait. A phone builds only the lodge, and the others when their building is picked.
    const next = async (list: Place[]) => { for (const p of list) { await new Promise<void>(ok => idle(ok)); if (over) return; await made.prepare(p); } };
    let off = () => {}; const early = () => { if (place.get() !== 'street') return; off(); setTimeout(() => void next(matchMedia('(pointer:coarse)').matches ? ['lodge'] : ['lodge', 'museum', ...OPEN]), 1500); };
    off = place.follow(early); early(); // the app can also open right on the street
  } catch { flat(); }
}

let painter: Promise<typeof import('../three/model') | null> | undefined;
/** The part that turns drawings into 3D models. */
export const models = () => (painter ??= import('../three/model').catch(() => null));
