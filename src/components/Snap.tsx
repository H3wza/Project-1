// The button that takes a photo of your materials. What Claude sees becomes buttons that you can switch off again. It is only there where Claude can look at pictures.
import { useEffect, useRef, useState } from 'react';
import { canSee } from '../lib/ai';
import { lookAt } from '../lib/look';
import { createStore } from '../lib/store';

/** What was in the last photo, kept while you move between the questions. */
const seen = createStore<string[]>([]);

export function Snap({ chips, onSeen }: { /** Draws the row of materials, with the photo button in front. */ chips(button: React.ReactNode, seen: string[]): React.ReactNode; onSeen(found: string[]): void }) {
  const [can, setCan] = useState(false), [busy, setBusy] = useState(false), [said, setSaid] = useState(''), found = seen.use(), stop = useRef<AbortController | null>(null), then = useRef(onSeen); then.current = onSeen;
  useEffect(() => { let live = true; void canSee().then(yes => { if (live) setCan(yes); }); return () => { live = false; stop.current?.abort(); }; }, []);
  async function look(file: File | undefined) {
    if (!file || busy) return; const c = (stop.current = new AbortController()); setBusy(true); setSaid('');
    try { const items = await lookAt(file, c.signal); if (c.signal.aborted) return; seen.set(items); then.current(items); setSaid(''); } catch (e) { if (!c.signal.aborted) setSaid((e as Error).message); }
    if (!c.signal.aborted) setBusy(false);
  }
  const button = can && <><input type="file" id="things" className="sr" accept="image/*" disabled={busy} onChange={e => { void look(e.target.files?.[0]); e.target.value = ''; }} /><label htmlFor="things" className="snap"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" /><circle cx="12" cy="13" r="3.500" /></svg>{busy ? 'Looking…' : 'Photo of my things'}</label></>;
  return <>{chips(button, found)}{can && <p className="fine snap-said" role="status">{said || 'A photo is sent to the AI, which looks at it. This app does not keep it.'}</p>}</>;
}
