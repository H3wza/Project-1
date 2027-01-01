import { useRef, useState } from 'react';
import { bringBack, saveCopy } from '../lib/backup';
import { shelf } from '../lib/shelf';
import { sync } from '../lib/sync';
import { SyncLine } from './SyncLine';

/** Save every project to a file, or bring them back from one. */
export function Backup() {
  const { items, kept } = shelf.use(), now = sync.use(), shared = kept && now !== 'none' && now !== 'off' && now !== 'other', file = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [said, setSaid] = useState('');
  const run = async (work: () => Promise<string>) => { if (busy) return; setBusy(true); setSaid(''); setSaid(await work().catch(() => 'That did not work. Please try again.')); setBusy(false); };
  return (
    <section className="backup">
      <h2>Keep your projects safe</h2>
      <SyncLine />
      <p>{shared ? 'You can also keep a copy in a file.' : kept ? 'Your projects are saved in this browser, on this device only. Some browsers clear them if you do not visit for a week, so keep a copy too.' : 'This browser is blocking storage, so your projects will be lost when you close the page.'}</p>
      <div className="more">
        {items.length > 0 && <button type="button" className="second" disabled={busy} onClick={() => void run(saveCopy)}>Save a copy</button>}
        <input ref={file} type="file" id="copy" className="sr" accept=".json,application/json" disabled={busy} onChange={e => { const f = e.target.files?.[0]; if (f) void run(() => bringBack(f)); e.target.value = ''; }} /><label htmlFor="copy" className="second">Bring back a copy</label>
      </div>
      <p role="status" className="said">{said}</p>
    </section>
  );
}
