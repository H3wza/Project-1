import { createStore, disk } from './store';

export type Look = 'system' | 'light' | 'dark';
export const LOOKS: Look[] = ['system', 'light', 'dark'];
const root = document.documentElement;
const stored = disk.get<Look>('look', 'system');
export const look = createStore<Look>(LOOKS.includes(stored) ? stored : 'system');
root.dataset.look = look.get();

/** From System, go first to the opposite of what the device shows, so that every first press visibly changes the page. */
export function nextLook(now: Look): Look {
  const order: Look[] = matchMedia('(prefers-color-scheme:dark)').matches ? ['system', 'light', 'dark'] : ['system', 'dark', 'light'];
  return order[(order.indexOf(now) + 1) % 3];
}

let timer = 0;
/** "System" needs no code to follow the device: the CSS uses color-scheme, so the browser does it, even while the page is open. */
export function setLook(next: Look) {
  disk.set('look', next);
  root.dataset.fading = ''; clearTimeout(timer); timer = window.setTimeout(() => { delete root.dataset.fading; }, 600); // panels melt to the new colours along with the room
  root.dataset.look = next; look.set(next);
}
