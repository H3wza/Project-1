// Throwing things away, always after a question (components/YourData.tsx). With the same projects on every device (lib/sync.ts), removals go to the account too.
import { clearPhotos } from './photos';
import { leavePuter } from './puter';
import { shelf } from './shelf';
import { disk } from './store';

export const removeSaved = () => shelf.clear(p => !p.made);
export const emptyMuseum = () => shelf.clear(p => !!p.made);
/** True when what is removed here also goes from the person's Claude account and their other devices. */
export const isShared = () => { const s = disk.get<{ who?: string; off?: boolean }>('sync', {}); return !!s.who && !s.off; };

/** Everything that the app keeps in this browser. Load the page again right after it. */
export async function wipe() {
  const shared = isShared(), off = !!disk.get<{ off?: boolean }>('sync', {}).off;
  await shelf.clear(() => true); await clearPhotos(); leavePuter();
  // The account still has to hear what was removed, or everything would come back from there. And someone who had switched the account off keeps it off.
  const stays = shared ? ['hearthmade.removed', 'hearthmade.sync'] : []; disk.clear(k => k.startsWith('hearthmade.') && !stays.includes(k));
  if (off) disk.set('sync', { off: true });
  try { sessionStorage.removeItem('hearthmade.tab'); } catch { /* blocked here */ }
}
