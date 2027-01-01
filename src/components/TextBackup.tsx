// The safe copy as text, for places where files cannot be saved or opened.
import { useState } from 'react';
import { bringBackText, copyAsText } from '../lib/backup';
import { CopyOut } from './CopyOut';
import { Popup } from './Popup';

export function TextBackup({ some, onClose }: { /** There is something to copy. */ some: boolean; onClose(): void }) {
  const [text, setText] = useState(''), [said, setSaid] = useState(''), [busy, setBusy] = useState(false);
  const back = async (e: React.FormEvent) => { e.preventDefault(); if (busy) return; setBusy(true); setSaid(await bringBackText(text).catch(() => 'That did not work. Please try again.')); setBusy(false); };
  return (
    <Popup title="Backup as text" onClose={onClose}>
      {some && <section><b>Keep a copy</b><p>Paste it somewhere safe, such as a note or an email to yourself. Photos are not in it.</p><div className="more"><CopyOut label="Copy my projects" text={copyAsText} /></div></section>}
      <form onSubmit={e => void back(e)}><label htmlFor="copied">Bring back a copy</label>
        <textarea id="copied" rows={3} placeholder="Paste the text here" autoComplete="off" spellCheck={false} value={text} onChange={e => { setText(e.target.value); setSaid(''); }} />
        <p role="status" className="said">{said}</p>
        <button className="main" disabled={busy || !text.trim()}>Bring back</button></form>
    </Popup>
  );
}
