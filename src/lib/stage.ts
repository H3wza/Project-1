// The link between the pages and the 3D places. The 3D code is large, so it loads after the page is usable.
import type { Engine, Place } from '../three/engine';
import type { Lodge, LodgeSpot } from '../three/lodge';
import type { Museum, MuseumSpot } from '../three/museum';
import type { Spark, SparkSpot } from '../three/spark';
import type { Says } from '../three/robots';
import type { SkySpot } from '../three/sky';
import type { StreetSpot } from '../three/street';
import { calm } from './nav';
import { aside } from './places';
import { createStore, disk } from './store';
import { townPick, townTags } from './town';

/** wait: still loading. on: the live place is showing. flat: this device cannot do 3D, so a drawn one shows instead. */
export const stage = createStore<'wait' | 'on' | 'flat'>('wait');
/** Goes up by one each time the 3D is tried again, so the page can hand over a new canvas. */
export const attempt = createStore(0);
/** The place on screen. It changes a moment after the page does, because the camera flies there. */
export const place = createStore<Place | ''>('');

let spare = 1, engine: Engine | null = null, lodge: Lodge | null = null, museum: Museum | null = null, spark: Spark | null = null, dark = true, drift = 0, near = '', begun = false;
let where: [Place, string, string, number] = ['sky', 'high', 'high', 0];
const queued: ((l: Lodge) => void)[] = [];
const waiting: ((m: Museum) => void)[] = [];
/** Asks something of the museum now, or as soon as it has been built. */
export const tellMuseum = (f: (m: Museum) => void) => { if (museum) f(museum); else if (stage.get() !== 'flat') waiting.push(f); };
const asked: ((s: Spark) => void)[] = [];
/** Asks something of The Spark Shop now, or as soon as it has been built. */
export const tellSpark = (f: (s: Spark) => void) => { if (spark) f(spark); else if (stage.get() !== 'flat') asked.push(f); };
/** What the robots are doing, so it can be heard. */
export const heard = createStore<Parameters<Says> | null>(null);
/** Something in the shop was pressed. Returns true when it was one of its things. */
export const pokeSpark = (id: string | null) => { if (!spark || (id !== 'lamp' && id !== 'big' && id !== 'tiny')) return false; if (id === 'lamp') { spark.lamp(); heard.set(['lamp']); } else spark.poke(id); return true; };
/** Asks something of the lodge now, or as soon as it has been built. */
export const tell = (f: (l: Lodge) => void) => { if (lodge) f(lodge); else if (stage.get() !== 'flat') queued.push(f); };

/** The warm light that fills the screen while you go through the lodge door. It is one plain layer over the page, so it stays smooth while the next place gets ready. */
let clearAt = 0, light: HTMLElement | null = null;
export const setLight = (el: HTMLElement | null) => { light = el; };
export function glow(to: 0 | 1, ms: number, of?: Place) {
  clearAt = to ? Infinity : performance.now() + ms * 0.9; if (!light) return; if (to) light.classList.toggle('blue', of === 'spark');
  light.style.transition = `opacity ${Math.round(ms)}ms ${to ? 'cubic-bezier(.5,0,.8,.6)' : 'cubic-bezier(.4,0,.4,1)'}`; light.style.opacity = String(to);
}
/** Waits until that light has cleared. */
export const cleared = async () => { while (performance.now() < clearAt) await new Promise(ok => setTimeout(ok, Math.min(100, clearAt - performance.now()))); };
let passing = 0;
function drawn(to: Place) { // the drawn places, for devices without 3D
  const was = place.get(); clearTimeout(passing); if (was === to) { aside.set(false); if (clearAt === Infinity) glow(0, 400); return; }
  if (calm.matches || !was || was === 'sky' || to === 'sky') { if (clearAt === Infinity) glow(0, 400); place.set(to); return; }
  const enter = () => { glow(1, 600, to === 'street' ? was : to); passing = window.setTimeout(() => { place.set(to); glow(0, 1200); }, 640); };
  if (to === 'museum' && was === 'street' && !aside.get()) { aside.set(true); passing = window.setTimeout(enter, 900); } else enter(); // the drawing slides round to the museum first
}
const go = (...to: typeof where) => { const same = where[0] === to[0]; where = to; engine?.go(...to); if (stage.get() === 'flat' && !same) drawn(to[0]); };
export const aim = (a: LodgeSpot, b: LodgeSpot = a, k = 0) => go('lodge', a, b, k);
export const aimSpark = (a: SparkSpot) => go('spark', a, a, 0);
export const aimMuseum = (a: MuseumSpot) => go('museum', a, a, 0);
/** Turns your head in the museum, by this many radians. */
export const turn = (by: number) => engine?.turn(by);
export const aimSky = (a: SkySpot, b: SkySpot, k: number) => go('sky', a, b, k);
/** How far to turn towards a building: 0 is the whole street, and 1 is right in front of it. */
export const aimStreet = (a: StreetSpot, k = 1) => go('street', 'street', a, k);
/** The same on the other side, where the museum stands. The view turns round to it. */
export const aimSide = (a: StreetSpot, k = 1) => go('street', 'side', a, k);
/** Opens the door of a building. */
export const look = (id: string) => { near = id; engine?.look(id); };
export const setDark = (on: boolean) => { dark = on; engine?.dark(on); };
export const setDrift = (y: number) => { drift = y; engine?.drift(y); };
/** The building at this point on the screen. */
export const pick = (x: number, y: number) => (stage.get() === 'flat' ? townPick(x, y) : engine?.pick(x, y) ?? null);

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

export async function raise(canvas: HTMLCanvasElement) {
  if (begun) return; begun = true; let over = false; const start = performance.now();
  const flat = () => { if (over) return; over = true; engine?.end(); engine = lodge = museum = spark = null; queued.length = waiting.length = asked.length = 0; stage.set('flat'); place.set(where[0]); glow(0, 400); };
  // A phone can take the graphics memory back. The drawn scene shows at once, and a moment later the 3D is tried again: once, or again if it had been fine for a minute.
  const lost = () => {
    if (over) return; if (performance.now() - start > 60_000) spare = 1; flat(); if (spare-- < 1) return;
    const again = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', again); setTimeout(() => { begun = false; attempt.set(attempt.get() + 1); }, 1500); };
    document.addEventListener('visibilitychange', again); again();
  };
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
        street: async env => { const [{ createStreet }, { season, rainNow }] = await Promise.all([import('../three/street'), import('./season')]); return createStreet(env, season, rainNow, on => raining.set(on)); },
      },
      shown: name => { if (!over) place.set(name); }, lost, glow,
    });
    if (over) { made.end(); return; }
    engine = made; made.dark(dark); made.drift(drift); made.tags(tags); made.look(near); made.go(...where); made.open(); stage.set('on');
    // While the intro is being read, the street is built. The first project picture is made ready after that.
    const idle = (f: () => void) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 600)); // a busy phone is never idle, so it does not wait for long
    setTimeout(() => idle(() => void (async () => { if (where[0] === 'sky') await made.prepare('street'); await (await models())?.warm(); })()), 900);
    // The lodge, the museum and The Spark Shop are built behind the scenes once the street is showing, so their doors do not have to wait.
    let off = () => {}; const early = () => { if (place.get() !== 'street') return; off(); setTimeout(() => idle(() => void made.prepare('lodge').then(() => { idle(() => void made.prepare('museum').then(() => { idle(() => void made.prepare('spark')); })); })), 1500); };
    off = place.follow(early); early(); // the app can also open right on the street
  } catch { flat(); }
}

let painter: Promise<typeof import('../three/model') | null> | undefined;
/** The part that turns drawings into 3D models. */
export const models = () => (painter ??= import('../three/model').catch(() => null));
