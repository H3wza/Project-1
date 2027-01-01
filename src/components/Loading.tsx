import { useEffect, useState } from 'react';
import { route, spot } from '../lib/nav';
import { place, stage } from '../lib/stage';

const NAMES: Record<string, string> = { street: 'the street', museum: 'the museum', arcade: 'the arcade' };
/** A line of words while a place takes long to arrive, so that nobody looks at an empty screen. The intro shows its own words, so it needs none. */
export function Loading() {
  const at = spot(route.use()), here = place.use(), mode = stage.use(), late = at !== 'sky' && here !== at, [show, setShow] = useState(false);
  useEffect(() => { setShow(false); if (!late) return; const t = setTimeout(() => setShow(true), mode === 'wait' ? 900 : 3500); return () => clearTimeout(t); }, [late, at, mode]);
  return <div role="status">{late && show && <p className="coming">Opening {NAMES[at] ?? 'the room'}…</p>}</div>;
}
