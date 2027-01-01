import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/files';
import { CopyIcon, IconButton } from './icons';

/** A button that copies text. Where copying is blocked, the text itself appears, already selected, to copy by hand. */
export function CopyOut({ label, text }: { label: string; text(): string | Promise<string> }) {
  const [done, setDone] = useState(false), [byHand, setByHand] = useState(''), box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (byHand) { box.current!.focus(); box.current!.select(); } }, [byHand]);
  useEffect(() => { if (!done) return; const t = setTimeout(() => setDone(false), 2500); return () => clearTimeout(t); }, [done]);
  const copy = async () => { const all = await text(); if (await copyText(all)) { setByHand(''); setDone(true); } else setByHand(all); };
  return (<>
    <IconButton icon={<CopyIcon done={done} />} className="second" onClick={() => void copy()}>{done ? 'Copied' : label}</IconButton><span className="sr" role="status">{done ? 'Copied' : ''}</span>
    {byHand && <label className="by-hand-copy">Copying is blocked here. Copy this text yourself:<textarea ref={box} readOnly rows={2} value={byHand} onFocus={e => e.target.select()} /></label>}
  </>);
}
