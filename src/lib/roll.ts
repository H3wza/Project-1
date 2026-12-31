// Finds a surprise idea and shows it on the home page.
import { surprise, surpriseMe } from './capsules';
import { go, route } from './nav';
import { burst } from './orbs';
import { play } from './sound';

let busy = false;
export async function roll() {
  if (busy) return; busy = true; play('pop'); burst(innerWidth * 0.55, innerHeight / 2, 10, 1.8);
  try { surprise.set(await surpriseMe()); if (route.get().view !== 'home') go('home'); } finally { busy = false; }
}
