// The small box in the corner of the museum room that says how to look around. It can be folded into a "?", and stays that way.
import { useState } from 'react';
import { disk } from '../lib/store';

const touch = matchMedia('(pointer:coarse)');

export function LookHint({ projects }: { /** There is something in the room to walk to. */ projects: boolean }) {
  const [open, setOpen] = useState(() => disk.get('look-hint', true)), finger = touch.matches, show = (on: boolean) => { disk.set('look-hint', on); setOpen(on); };
  if (!open) return <button type="button" className="look-hint shut" aria-label="How to look around" onClick={() => show(true)}>?</button>;
  return (
    <aside className="look-hint" aria-label="How to look around">
      <ul>
        <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4" /></svg><span><b>{finger ? 'Swipe' : 'Drag'}</b> to look around</span></li>
        {projects && <li><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6.500-6-6.500-11a6.500 6.500 0 0 1 13 0c0 5-6.500 11-6.500 11z" /><circle cx="12" cy="10" r="2" /></svg><span><b>{finger ? 'Tap' : 'Click'}</b> a project to go to it</span></li>}
      </ul>
      <button type="button" aria-label="Hide this tip" onClick={() => show(false)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></button>
    </aside>
  );
}
