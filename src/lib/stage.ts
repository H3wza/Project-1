// The link between the pages and the 3D room. The 3D code is large, so it loads after the page is usable.
import type { Room, Spot } from '../three/room';
import { calm } from './nav';
import { createStore } from './store';

/** wait: still loading. on: the live room is showing. flat: this device cannot do 3D, so the drawn room shows instead. */
export const stage = createStore<'wait' | 'on' | 'flat'>('wait');
let room: Room | null = null;
const queued: ((r: Room) => void)[] = [];
/** Runs now if the room is ready, or as soon as it is. */
export const tell = (f: (r: Room) => void) => { if (room) f(room); else if (stage.get() === 'wait') queued.push(f); };
export const aim = (a: Spot, b?: Spot, k?: number) => tell(r => r.go(a, b, k));

export async function raise(canvas: HTMLCanvasElement) {
  const flat = () => { room = null; stage.set('flat'); };
  await new Promise(ok => setTimeout(ok, 350)); // the page itself comes first
  try {
    const [{ createRoom }] = await Promise.all([import('../three/room'), document.fonts.load('700 40px "Familjen Grotesk"').catch(() => null)]);
    if (room) return;
    room = createRoom(canvas, calm.matches, flat);
    queued.splice(0).forEach(f => f(room!)); stage.set('on');
  } catch { flat(); }
}

let painter: Promise<typeof import('../three/model') | null> | undefined;
/** The part that turns drawings into 3D models. */
export const models = () => (painter ??= import('../three/model').catch(() => null));
