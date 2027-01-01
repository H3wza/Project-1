// "Your data": what this browser keeps, and buttons that throw it away. Each one asks first.
import { useState } from 'react';
import { saveCopy } from '../lib/backup';
import { emptyMuseum, isShared, removeSaved, wipe } from '../lib/reset';
import { leavePuter } from '../lib/puter';
import { madeOf, shelf, waitingOf } from '../lib/shelf';
import { disk } from '../lib/store';

const some = (n: number, one: string, more = one + 's') => `${n} ${n === 1 ? one : more}`;

export function YourData() {
  const { items } = shelf.use(), todo = waitingOf(items).length, made = madeOf(items).length, photos = items.filter(p => p.made?.photo).length, puter = disk.get('puter', false), shared = isShared();
  const [ask, setAsk] = useState(''), [said, setSaid] = useState(''), [busy, setBusy] = useState(false);
  const everywhere = shared ? ' It also goes from your Claude account and your other devices.' : '', lost = ' This cannot be undone.';
  /** Its name, the button, the question, and the work. The work says what it did, or loads the page again. */
  const all: (false | [string, string, string, () => Promise<string>])[] = [
    todo > 0 && ['saved', 'Remove saved ideas', `Remove ${some(todo, 'saved idea')} and the steps you ticked?${everywhere}${lost}`, async () => { await removeSaved(); return 'Your saved ideas are gone.'; }],
    made > 0 && ['museum', 'Empty my museum', `Remove ${some(made, 'finished project')}${photos ? `, ${some(photos, 'photo')}` : ''} and all your points?${everywhere}${lost}`, async () => { await emptyMuseum(); return 'Your museum is empty.'; }],
    puter && ['puter', 'Stop using Puter', 'Sign out of Puter here and forget it? Your account at Puter stays. You can close it on puter.com.', async () => { leavePuter(); location.reload(); return ''; }],
    ['all', 'Delete everything', `Delete everything this app keeps in this browser? That is your projects, photos, points, answers and settings.${everywhere}${lost}`, async () => { await wipe(); location.reload(); return ''; }],
  ];
  const ways = all.filter(x => x !== false), now = ways.find(w => w[0] === ask);
  const run = async (work: () => Promise<string>) => { if (busy) return; setBusy(true); setSaid(await work().catch(() => 'That did not work. Please try again.')); setBusy(false); setAsk(''); };
  return (
    <div className="your-data">
      <p>This browser keeps {some(todo, 'saved idea')}, {some(made, 'finished project')} and {some(photos, 'photo')}. Your last answers and settings are here too. We cannot see any of it.</p>
      {now ? <div className="sure" role="group" aria-label={now[1]}><p role="alert"><b>{now[2]}</b></p>
        <div className="more"><button type="button" className="second" disabled={busy} onClick={() => void run(now[3])}>Yes, {now[1].toLowerCase().replace('puter', 'Puter')}</button><button type="button" className="main" disabled={busy} onClick={() => setAsk('')}>Keep it</button>{items.length > 0 && ask !== 'puter' && <button type="button" className="link" disabled={busy} onClick={() => void saveCopy().then(setSaid, () => setSaid('The copy could not be saved.'))}>Save a copy first</button>}</div></div>
        : <div className="more">{ways.map(w => <button key={w[0]} type="button" className="second" onClick={() => { setSaid(''); setAsk(w[0]); }}>{w[1]}</button>)}</div>}
      <p role="status" className="said">{said}</p>
    </div>
  );
}
