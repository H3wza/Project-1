// The window with the legal pages, opened by the small "i" at the top. Text that does not fit turns like a page, so nothing scrolls. The texts are in Papers.tsx and are only fetched when someone opens this.
import { useEffect, useState } from 'react';
import { NAME } from '../../shared/brand';
import { info, PAGES, type Paper } from '../lib/info';
import { PrevIcon } from './icons';
import { Leaves } from './Leaves';
import { Popup } from './Popup';
import { Tip } from './Tip';
import { YourData } from './YourData';

export function InfoButton() {
  return (
    <Tip text="About, privacy and your data">
      <button type="button" className="sound info-open" aria-label="About, privacy and your data" aria-haspopup="dialog" onClick={() => info.set('list')}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.500" /><path d="M12 11v5M12 7.800v.1" /></svg>
      </button>
    </Tip>
  );
}

/** A few of the pages as links, for the end of the intro. */
export const InfoLinks = () => <p className="info-links">{(['about', 'privacy', 'terms', 'contact'] as const).map(id => <button key={id} type="button" className="link" onClick={() => info.set(id)}>{PAGES[id]}</button>)}</p>;

type Papers = typeof import('./Papers');
export function Info() {
  const at = info.use(), [papers, setPapers] = useState<Papers | null>(null), [bad, setBad] = useState(false), open = !!at;
  useEffect(() => { if (open && !papers) { setBad(false); import('./Papers').then(setPapers, () => setBad(true)); } }, [open, papers]);
  useEffect(() => { if (at) document.querySelector<HTMLElement>('.info h2')?.focus({ preventScroll: true }); }, [at]);
  if (!at) return null;
  const Text = at !== 'list' && at !== 'data' ? papers?.PAPERS[at] : null;
  return (
    <Popup title={at === 'list' ? `About ${NAME}` : PAGES[at]} className="info" onClose={() => info.set('')}>
      {at === 'list' ? <ul className="info-list">{(Object.keys(PAGES) as Paper[]).map(id => <li key={id}><button type="button" onClick={() => info.set(id)}>{PAGES[id]}</button></li>)}</ul>
        : at === 'data' ? <YourData />
        : Text && papers ? <>{papers.DRAFT && <p className="draft"><b>Draft.</b> This page is not final yet. Who runs the app still has to be filled in.</p>}<Leaves key={at} className="legal"><Text /></Leaves></>
        : <p role="status">{bad ? 'This page could not be fetched. Check your internet and try again.' : 'One moment…'}</p>}
      {at !== 'list' && <button type="button" className="link info-back" onClick={() => info.set('list')}><PrevIcon />All pages</button>}
    </Popup>
  );
}
