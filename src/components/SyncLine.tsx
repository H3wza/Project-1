// Says whether your projects are the same on all your devices, and lets you switch that on or off here. Visitors who cannot do this see nothing.
import { setSync, sync, type Sync } from '../lib/sync';

const SAYS: Record<Exclude<Sync, 'none'>, string> = {
  on: 'Your projects are the same on every device where you open this while signed in to Claude. Only you can see them.',
  busy: 'Fetching your projects from your other devices…',
  late: 'Your other devices cannot be reached right now. Everything is safe here, and it goes on by itself later.',
  full: 'Your private space is full, so some photos stay on this device only.',
  off: 'Projects stay on this device only. You can also keep them the same on your phone and computer.',
  other: 'The projects here belong to another Claude account. Do you want to add them to yours?',
};
export function SyncLine() {
  const now = sync.use(); if (now === 'none') return null; const on = now !== 'off' && now !== 'other';
  return <div className="synced"><p role="status">{SAYS[now]}</p><button type="button" className="link" onClick={() => setSync(!on)}>{on ? 'Stop on this device' : now === 'other' ? 'Add them' : 'Switch on'}</button></div>;
}
