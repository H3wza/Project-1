import { useEffect, useMemo, useState } from 'react';
import { saveFile } from '../lib/files';
import { sharePicture, shareText } from '../lib/share';
import type { Project } from '../lib/shelf';
import { Popup } from './Popup';

/** The picture of a finished project, to send to friends. The phone's own share menu is offered only where it works. */
export function ShareDialog({ item, onClose }: { item: Project; onClose(): void }) {
  const [blob, setBlob] = useState<Blob | null>(null), [said, setSaid] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { let live = true; sharePicture(item).then(b => { if (live) setBlob(b); }, () => { if (live) setSaid('The picture could not be made here.'); }); return () => { live = false; }; }, [item]);
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]); useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const name = `${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'my-project'}.jpg`, file = useMemo(() => (blob ? new File([blob], name, { type: 'image/jpeg' }) : null), [blob, name]);
  const [menu, setMenu] = useState(true), can = menu && !!file && !!navigator.canShare?.({ files: [file] }), other = 'Press and hold the picture, or right-click it, to save or copy it.';
  async function share() {
    setSaid(''); try { await navigator.share({ files: [file!], text: shareText(item) }); } catch (e) { if ((e as Error).name !== 'AbortError') { setMenu(false); setSaid(`The share menu is blocked here. ${other}`); } }
  }
  async function save() {
    setSaid(''); setBusy(true); const how = await saveFile(blob!, name); setBusy(false);
    setSaid(how === 'saved' ? 'Picture saved.' : how === 'declined' ? 'The picture was not saved.' : `Files cannot be saved here. ${other}`);
  }
  return (
    <Popup title="Share what you made" className="sharing" onClose={onClose}>
      <div className="share-pic">{url ? <img src={url} alt={`${item.title} in a frame, with its name and the day you finished it`} /> : !said && <p role="status">Making your picture…</p>}</div>
      <div><div className="more">{can && <button type="button" className="main" onClick={() => void share()}>Share</button>}<button type="button" className={can ? 'second' : 'main'} disabled={!blob || busy} onClick={() => void save()}>Save picture</button></div>
        <p role="status" className="fine">{said || other}</p></div>
    </Popup>
  );
}
