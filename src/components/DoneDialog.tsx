import { useEffect, useRef, useState } from 'react';
import type { Size, Time } from '../../shared/types';
import { TIMES } from '../../shared/words';
import { useScrollFade } from '../lib/fade';
import { today } from '../lib/days';
import { deletePhoto, savePhoto, shrinkPhoto, usePhotos } from '../lib/photos';
import { party } from '../lib/party';
import { HARD, PHOTO_POINTS, pointsFor } from '../lib/points';
import { shelf, type Project } from '../lib/shelf';
import { sync } from '../lib/sync';
import type { Idea } from '../../shared/types';
import { Choice } from './Choice';

export function DoneDialog({ idea, onClose }: { idea: Idea | Project; onClose(firstTime: boolean): void }) {
  const was = 'made' in idea ? idea.made : undefined;
  const body = useScrollFade<HTMLDivElement>(), box = useRef<HTMLDialogElement>(null), file = useRef<HTMLInputElement>(null);
  const [time, setTime] = useState<Time>(was?.time ?? idea.time), [hard, setHard] = useState<Size>(was?.hard ?? idea.level);
  const [fresh, setFresh] = useState<{ blob: Blob; url: string } | null>(null), [kept, setKept] = useState(was?.photo);
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [keptUrl] = usePhotos([kept]), now = sync.use(), alone = now === 'none' || now === 'off' || now === 'other';
  const shown = fresh?.url || keptUrl, points = pointsFor(time, hard, !!(fresh || kept));

  useEffect(() => { box.current!.showModal(); }, []);
  useEffect(() => () => { if (fresh) URL.revokeObjectURL(fresh.url); }, [fresh]);

  async function choose(f: File | undefined) {
    if (!f) return;
    setProblem(''); setBusy(true);
    try { const blob = await shrinkPhoto(f); setFresh({ blob, url: URL.createObjectURL(blob) }); }
    catch { setProblem('That photo could not be opened. Try a JPG or PNG, or carry on without one.'); }
    if (file.current) file.current.value = '';
    setBusy(false);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true); let photo = kept;
    if (fresh) try { photo = await savePhoto(fresh.blob); } catch { setBusy(false); setProblem('This browser could not keep the photo. Remove it to finish without one.'); return; }
    if (was?.photo && was.photo !== photo) void deletePhoto(was.photo);
    if (!was) party.set(idea.id); // first, so the room waits for the celebration
    shelf.save(idea, { due: undefined, made: { on: was?.on ?? today(), at: was?.at ?? Date.now(), time, hard, points: points.total, photo } });
    onClose(!was);
  }
  return (
    <dialog ref={box} aria-labelledby="d-title" onCancel={e => { e.preventDefault(); onClose(false); }} onClick={e => { if (e.target === box.current) onClose(false); }}>
      <form onSubmit={save} className="done">
        <h2 id="d-title">Nice work. How did it go?</h2>
        <div ref={body} className="done-body scroll-fade">
          <Choice title="How long did it take?" options={TIMES} value={time} onPick={setTime} />
          <Choice title="How hard was it?" options={HARD} value={hard} onPick={setHard} />
          <div>
            <p className="label">Photo of what you made <i>Optional, adds {PHOTO_POINTS} points</i></p>
            {shown && <img src={shown} alt="What you made" className="shot" />}
            <div className="more"><input ref={file} type="file" id="photo" className="sr" accept="image/*" onChange={e => void choose(e.target.files?.[0])} /><label htmlFor="photo" className="second">{shown ? 'Change photo' : 'Choose a photo'}</label>
            {shown && <button type="button" className="link" onClick={() => { setFresh(null); setKept(undefined); setProblem(''); }}>Remove photo</button>}</div>
            <p className="fine">{alone ? 'Your photo stays in this browser. It is not uploaded.' : 'Only you can see your photo. It is also kept for your other devices.'}</p>
          </div>
        </div>
        {problem && <p className="bad" role="alert">{problem}</p>}
        <div className="done-foot">
          <p className="sum" role="status"><b>{points.total} points</b> <span>{points.base} for time{points.extra ? `, ${points.extra} for difficulty` : ''}{points.pic ? `, ${points.pic} for the photo` : ''}</span></p>
          <div className="more"><button className="main" disabled={busy}>{was ? 'Save changes' : 'Mark as done'}</button><button type="button" className="second" onClick={() => onClose(false)}>Cancel</button></div>
        </div>
      </form>
    </dialog>
  );
}
