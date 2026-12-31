// Moving between pages. The address holds the page (#ideas, #plan-abc). No page name means the intro.
import { flushSync } from 'react-dom';
import { createStore, disk } from './store';

export type View = 'intro' | 'home' | 'start' | 'ideas' | 'saved' | 'mine' | 'plan';
export interface Route { view: View; id: string; /** The page a plan was opened from. */ from: 'home' | 'ideas' | 'saved' | 'mine' }
const VIEWS = ['home', 'start', 'ideas', 'saved', 'mine'] as const;
/** The device asks for less movement. */
export const calm = matchMedia('(prefers-reduced-motion:reduce)');

const read = (from: Route['from']): Route => {
  const h = location.hash.slice(1);
  if (h.startsWith('plan-')) return { view: 'plan', id: h.slice(5), from };
  return { view: VIEWS.find(v => v === h) ?? (h ? 'home' : 'intro'), id: '', from };
};
/** Remembers the page while this tab is open, so a refresh in the middle of a project comes back to it. */
const tab = { get(): [string, Route['from']] | null { try { return JSON.parse(sessionStorage.getItem('hearthmade.page')!) as [string, Route['from']] | null; } catch { return null; } }, set(r: Route) { try { sessionStorage.setItem('hearthmade.page', JSON.stringify([r.view === 'plan' ? 'plan-' + r.id : r.view === 'intro' ? 'home' : r.view, r.from])); } catch { /* then it opens at home */ } } }, kept = tab.get();
// The first visit starts with the intro. After that the app opens at home. Pressing the name plays the intro again.
const opening = disk.get('met', false) ? '#' + (kept?.[0] ?? 'home') : '';
if (location.hash !== opening) { try { history.replaceState(null, '', location.pathname + location.search + opening); } catch { location.hash = opening; } }
export const route = createStore<Route>(read((['home', 'ideas', 'saved', 'mine'] as const).find(v => v === kept?.[1]) ?? 'home'));
route.follow(() => tab.set(route.get()));

export function go(to: string) {
  if (location.hash.slice(1) === to) { if (!to) scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' }); return; }
  location.hash = to;
}
let turn = 0;
addEventListener('hashchange', async () => {
  const mine = ++turn, was = route.get(), next = read(was.view === 'plan' ? was.from : was.view === 'intro' || was.view === 'start' ? 'home' : was.view); if (was.view === next.view && was.id === next.id) return;
  if (next.view !== 'intro') disk.set('met', true);
  if (!calm.matches) { document.body.dataset.leaving = ''; await new Promise(ok => setTimeout(ok, 170)); if (mine !== turn) return; }
  flushSync(() => route.set(next)); delete document.body.dataset.leaving; scrollTo(0, 0);
  document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
});
