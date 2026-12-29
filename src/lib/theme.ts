import { flushSync } from 'react-dom';
import { calm } from './nav';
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

/** "System" needs no code to follow the device: the CSS uses color-scheme, so the browser does it, even while the page is open. */
export function setLook(next: Look) {
  const apply = () => { root.dataset.look = next; flushSync(() => look.set(next)); };
  disk.set('look', next);
  const shade = () => getComputedStyle(root).getPropertyValue('color-scheme') + matchMedia('(prefers-color-scheme:dark)').matches;
  const before = shade();
  if (!document.startViewTransition || calm.matches) return apply();
  root.dataset.vt = 'theme';
  const t = document.startViewTransition(() => { apply(); if (shade() === before) root.dataset.vt = ''; });
  t.ready.catch(() => {});
  t.finished.catch(() => {}).finally(() => { delete root.dataset.vt; });
}
