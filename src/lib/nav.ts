// Moving between pages. The address holds the page (#ideas, #plan-abc). No page name means the intro.
import { flushSync } from 'react-dom';
import { den } from './places';
import { cleared, glow, place } from './stage';
import { createStore, disk } from './store';

export type View = 'intro' | 'street' | 'start' | 'ideas' | 'mine' | 'plan';
export interface Route { view: View; id: string; from: 'ideas' | 'mine' }

const read = (from: Route['from']): Route => {
  const h = location.hash.slice(1);
  if (h.startsWith('plan-')) return { view: 'plan', id: h.slice(5), from };
  return { view: h === 'ideas' || h === 'mine' || h === 'street' ? h : h ? 'start' : 'intro', id: '', from };
};
// The first visit starts with the intro. After that the app always opens on the street, whatever page the address remembers.
// Pressing the name at the top plays the intro again. If the browser cannot remember anything, the intro plays.
const opening = disk.get('met', false) ? '#street' : '';
if (location.hash !== opening) { try { history.replaceState(null, '', location.pathname + location.search + opening); } catch { location.hash = opening; } }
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
const fade = (el: Element | null, to: 'in' | 'out', ms = 300) => el?.animate(to === 'in' ? [{ opacity: 0, translate: '0 10px' }, { opacity: 1, translate: '0 0' }] : { opacity: 0 }, { duration: to === 'in' ? ms : 110, easing: to === 'in' ? 'cubic-bezier(.2,.8,.2,1)' : 'ease-in', fill: to === 'in' ? 'backwards' : 'forwards' });
/** Waits until this place is on the screen, but never for more than 8 seconds. */
const reached = (name: string) => new Promise<void>(ok => { const done = () => { off(); clearTimeout(late); ok(); }, off = place.follow(() => { if (place.get() === name) done(); }), late = setTimeout(done, 8000); if (place.get() === name) done(); });
/** The place that belongs to a page. A project that was opened in the museum stays there. */
export const spot = (r: Route) => (r.view === 'intro' ? 'sky' : r.view === 'street' ? 'street' : r.view === 'mine' || (r.view === 'plan' && r.from === 'mine') ? 'museum' : den.get());
let turn = 0;
/** Keeps the page hidden until its place is on the screen, and then lets it come in slowly, after the light in the doorway has cleared. False when a newer press has taken over. */
async function arrive(mine: number, at: string, door: boolean) {
  const page = document.querySelector('main'), hold = page?.animate([{ opacity: 0 }, { opacity: 0 }], 60000); await reached(at); if (mine === turn && place.get() !== at) glow(0, 600); await cleared(); hold?.cancel(); if (mine !== turn) return false;
  fade(page, 'in', door ? 750 : 300); return true;
}

addEventListener('hashchange', async () => {
  const mine = ++turn, el = leaving; leaving = null;
  const start = route.get(), first = read('ideas');
  if (first.view === start.view && first.id === start.id) { document.querySelector('main')?.getAnimations().forEach(a => a.cancel()); if (!calm.matches && document.body.dataset.stage !== 'wait' && place.get() !== spot(start)) await arrive(mine, spot(start), true); return; } // came straight back
  const y = scrollY, from = el?.getBoundingClientRect(), move = !calm.matches && !document.hidden;
  if (move) { await fade(document.querySelector('main'), 'out')?.finished.catch(() => {}); if (mine !== turn) return; } // a newer press takes over
  const was = route.get(), next = read(was.view === 'mine' ? 'mine' : was.view === 'ideas' ? 'ideas' : was.from);
  scrolls[was.view] = y; if (was.view === 'intro') disk.set('met', true); // Skip counts too
  flushSync(() => route.set(next));
  const back = was.view === 'plan' && next.view === was.from;
  scrollTo({ top: back ? scrolls[next.view] ?? 0 : 0, behavior: 'instant' });
  document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
  if (!move) return;
  // Going in or out of a building takes a moment, and the page waits until the camera has got there.
  const door = spot(was) !== 'sky' && spot(next) !== 'sky', travels = document.body.dataset.stage !== 'wait' && spot(was) !== spot(next);
  if (travels) { if (!await arrive(mine, spot(next), door)) return; } else fade(document.querySelector('main'), 'in');
  const pic = from && document.querySelector<HTMLElement>('.pic.big'), to = pic && pic.getBoundingClientRect();
  if (to && to.width) pic.animate([{ transformOrigin: '0 0', transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.2,1)' });
});
