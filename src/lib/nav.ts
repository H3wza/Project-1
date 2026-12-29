// Moving between pages. The address holds the page (#ideas, #plan-abc), so Back and reload both work.
import { flushSync } from 'react-dom';
import { createStore } from './store';

export type View = 'start' | 'ideas' | 'mine' | 'plan';
export interface Route { view: View; id: string; from: 'ideas' | 'mine' }

const read = (from: Route['from']): Route => {
  const h = location.hash.slice(1);
  if (h.startsWith('plan-')) return { view: 'plan', id: h.slice(5), from };
  return { view: h === 'ideas' || h === 'mine' ? h : 'start', id: '', from };
};
export const route = createStore<Route>(read('ideas'));
export const calm = matchMedia('(prefers-reduced-motion:reduce)');

let leaving: HTMLElement | null = null;
const scrolls: Partial<Record<View, number>> = {};

/** Pass the picture that was pressed, and it grows into the plan page's picture. */
export function go(to: string, picture?: HTMLElement | null) {
  if (location.hash.slice(1) === to) { scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); return; }
  leaving = picture ?? null;
  location.hash = to;
}

addEventListener('hashchange', () => {
  const was = route.get(), next = read(was.view === 'mine' ? 'mine' : was.view === 'ideas' ? 'ideas' : was.from);
  const el = leaving; leaving = null;
  if (next.view === was.view && next.id === was.id) return;
  scrolls[was.view] = scrollY;
  let landed: HTMLElement | null = null;
  const swap = () => {
    if (el) el.style.viewTransitionName = '';
    flushSync(() => route.set(next));
    const back = was.view === 'plan' && next.view === was.from;
    scrollTo({ top: back ? scrolls[next.view] ?? 0 : 0, behavior: 'instant' });
    document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
    if (back) { landed = document.querySelector(`[data-id="${CSS.escape(was.id)}"] .pic`); if (landed) landed.style.viewTransitionName = 'pic'; }
  };
  if (!document.startViewTransition || calm.matches || document.hidden) { swap(); if (landed) (landed as HTMLElement).style.viewTransitionName = ''; return; }
  if (el) el.style.viewTransitionName = 'pic';
  const t = document.startViewTransition(swap);
  t.ready.catch(() => {}); t.updateCallbackDone.catch(() => {});
  t.finished.catch(() => {}).finally(() => { if (landed) landed.style.viewTransitionName = ''; });
});
