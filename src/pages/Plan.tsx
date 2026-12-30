import { useState } from 'react';
import { DoneDialog } from '../components/DoneDialog';
import { Facts } from '../components/IdeaCard';
import { BookmarkIcon, CheckIcon, CopyIcon, IconButton, Marks, Tick } from '../components/icons';
import { Picture } from '../components/Picture';
import { useScrollFade } from '../lib/fade';
import { niceDay } from '../lib/days';
import { go, route } from '../lib/nav';
import { deletePhoto } from '../lib/photos';
import { draw, session } from '../lib/session';
import { safetyOf } from '../lib/safety';
import { shelf } from '../lib/shelf';

function Kit({ kit }: { kit: (readonly [string, string[]])[] }) {
  const box = useScrollFade<HTMLDivElement>();
  return <div className="kit"><div ref={box} className="scroll-fade">{kit.map(([t, a]) => <div key={t}><h2>{t}</h2><ul>{a.map(x => <li key={x}>{x}</li>)}</ul></div>)}</div></div>;
}

export function Plan() {
  const { id, from } = route.use(), { ideas, live, drawing } = session.use(), kept = shelf.use().items.find(p => p.id === id);
  const [asking, setAsking] = useState(false), [undoing, setUndoing] = useState(false), [copied, setCopied] = useState('Copy the steps');
  const idea = kept ?? ideas.find(i => i.id === id);
  if (!idea) return (
    <main className="page"><div className="sheet"><h1 tabIndex={-1}>This project is not here</h1><p className="lead">It may have been removed, or saved in another browser.</p><button type="button" className="main" onClick={() => go('start')}>Get new ideas</button></div></main>
  );
  const safety = safetyOf(idea), ticks = kept?.ticks ?? [], made = kept?.made;
  const tick = (n: number) => shelf.save(idea, { ticks: ticks.includes(n) ? ticks.filter(x => x !== n) : [...ticks, n] });
  const kit = ([['Find at home or outside', idea.gather], ['Buy', idea.buy], ['Tools you need', idea.tools]] as const).filter(([, a]) => a.length);
  async function copy() {
    const text = [idea!.title, idea!.pitch, '', ...kit.map(([t, a]) => `${t}: ${a.join('; ')}`), '', safety && `Stay safe: ${safety}\n`, ...idea!.steps.map(s => `${s.when}: ${s.do}${s.warn ? ` Careful: ${s.warn}` : ''}`), '', idea!.stuck && `If you get stuck: ${idea!.stuck}`].join('\n').trim();
    try { await navigator.clipboard.writeText(text); setCopied('Copied'); } catch { setCopied('Copying is blocked here'); }
    setTimeout(() => setCopied('Copy the steps'), 2500);
  }
  function undo() {
    if (made?.photo) void deletePhoto(made.photo);
    shelf.save(idea!, { made: undefined }); setUndoing(false);
  }
  return (
    <main className="page plan">
      <button type="button" className="second" onClick={() => go(from)}>Back to {from === 'mine' ? 'my projects' : 'your ideas'}</button>
      <div className="sheet">
      <header>
        <Marks idea={idea} />
        <h1 tabIndex={-1}>{idea.title}</h1>
        <p className="lead">{idea.pitch}</p>
        {idea.why && <p>{idea.why}</p>}
        <Facts idea={idea} />
      </header>
      {made && <div className="won"><p className="big">You made this</p><p>{made.points} points, finished {niceDay(made.on)}</p></div>}
      <div className="plan-cols">
        <aside>
          <Picture idea={idea} big />
          {live && !idea.pic && !made?.photo && !drawing.includes(id) && idea.ai && <button type="button" className="link" onClick={() => void draw(idea)}>Draw a picture of this</button>}
          <Kit kit={kit} />
        </aside>
        <div className="how">
          {safety && <section className="safe"><h2>Stay safe</h2><p>{safety}</p></section>}
          <h2>Steps</h2>
          <ol className="steps">
            {idea.steps.map((s, n) => (
              <li key={n}><label><input type="checkbox" checked={ticks.includes(n)} onChange={() => tick(n)} /><Tick on={ticks.includes(n)} /><b>{s.when}</b><span>{s.do}{s.warn && <em className="warn"><b>Careful:</b> {s.warn}</em>}</span></label></li>
            ))}
          </ol>
          {idea.stuck && <section><h2>If you get stuck</h2><p>{idea.stuck}</p></section>}
          {made && undoing && <p role="status">This takes back {made.points} points{made.photo ? ' and removes your photo' : ''}.</p>}
          <div className="more">
            {made ? undoing ? <><button type="button" className="second" onClick={undo}>Yes, take them back</button><button type="button" className="second" onClick={() => setUndoing(false)}>Keep it</button></> : <><button type="button" className="second" onClick={() => setAsking(true)}>Edit my answers</button><button type="button" className="second" onClick={() => setUndoing(true)}>I haven’t finished this</button></>
              : <><IconButton icon={<CheckIcon />} className="main" onClick={() => setAsking(true)}>Mark as done</IconButton><IconButton icon={<BookmarkIcon on={!!kept} />} className="second" aria-pressed={!!kept} onClick={() => (kept ? shelf.remove(id) : shelf.save(idea))}>{kept ? 'Saved' : 'Save for later'}</IconButton></>}
            <IconButton icon={<CopyIcon done={copied === 'Copied'} />} className="second" onClick={() => void copy()}>{copied}</IconButton>
          </div>
          {idea.ai && <p className="fine">AI can get things wrong, so check anything that seems unsafe before you start.</p>}
        </div>
      </div>
      </div>
      {asking && <DoneDialog idea={idea} onClose={first => { setAsking(false); if (first) go('mine'); }} />}
    </main>
  );
}
