// Moving between pages. The address holds the page (#ideas, #plan-abc). No page name means the intro.
import { flushSync } from 'react-dom';
import { place } from './stage';
import { createStore } from './store';

export type View = 'intro' | 'street' | 'start' | 'ideas' | 'mine' | 'plan';
export interface Route { view: View; id: string; from: 'ideas' | 'mine' }

const read = (from: Route['from']): Route => {
  const h = location.hash.slice(1);
  if (h.startsWith('plan-')) return { view: 'plan', id: h.slice(5), from };
  return { view: h === 'ideas' || h === 'mine' || h === 'street' ? h : h ? 'start' : 'intro', id: '', from };
};
// Opening or reloading the app always starts with the intro, whatever page the address remembers. A link to one plan still opens that plan.
if (location.hash.length > 1 && !location.hash.startsWith('#plan-')) { try { history.replaceState(null, '', location.pathname + location.search); } catch { location.hash = ''; } }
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

/** The page fades out and the next one fades in, over a room that never stops. The browser's own page transitions are not used,
 * because they show a frozen copy of the screen, and in that copy the live 3D room is black. */
const fade = (el: Element | null, to: 'in' | 'out', delay = 0) => el?.animate(to === 'in' ? [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }] : { opacity: 0 }, { duration: to === 'in' ? 300 : 110, easing: to === 'in' ? 'cubic-bezier(.2,.8,.2,1)' : 'ease-in', delay, fill: to === 'in' ? 'backwards' : 'forwards' });
/** Waits until this place is on the screen, but never for more than 8 seconds. */
const reached = (name: string) => new Promise<void>(ok => { const done = () => { off(); clearTimeout(late); ok(); }, off = place.follow(() => { if (place.get() === name) done(); }), late = setTimeout(done, 8000); if (place.get() === name) done(); });
let turn = 0;

addEventListener('hashchange', async () => {
  const mine = ++turn, el = leaving; leaving = null;
  const start = route.get(), first = read('ideas');
  if (first.view === start.view && first.id === start.id) { document.querySelector('main')?.getAnimations().forEach(a => a.cancel()); return; } // came straight back
  const y = scrollY, from = el?.getBoundingClientRect(), move = !calm.matches && !document.hidden;
  if (move) { await fade(document.querySelector('main'), 'out')?.finished.catch(() => {}); if (mine !== turn) return; } // a newer press takes over
  const was = route.get(), next = read(was.view === 'mine' ? 'mine' : was.view === 'ideas' ? 'ideas' : was.from);
  scrolls[was.view] = y;
  flushSync(() => route.set(next));
  const back = was.view === 'plan' && next.view === was.from;
  scrollTo({ top: back ? scrolls[next.view] ?? 0 : 0, behavior: 'instant' });
  document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  if (!move) return;
  // Going in or out of a building takes a moment, and the page waits until the camera has got there.
  const spot = (v: View) => (v === 'intro' || v === 'street' ? v : 'lodge'), travels = document.body.dataset.stage === 'on' && spot(was.view) !== spot(next.view);
  const page = document.querySelector('main'); if (travels) { const hold = page?.animate([{ opacity: 0 }, { opacity: 0 }], 9000); await reached(spot(next.view) === 'intro' ? 'sky' : spot(next.view) as 'street' | 'lodge'); hold?.cancel(); if (mine !== turn) return; }
  fade(page, 'in');
  const pic = from && document.querySelector<HTMLElement>('.pic.big'), to = pic && pic.getBoundingClientRect();
  if (to && to.width) pic.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
});
