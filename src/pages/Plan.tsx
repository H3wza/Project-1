import { useState } from 'react';
import { DoneDialog } from '../components/DoneDialog';
import { Facts } from '../components/IdeaCard';
import { Making } from '../components/Making';
import { BookmarkIcon, CheckIcon, HammerIcon, CopyIcon, IconButton, Marks, PrevIcon, Tick } from '../components/icons';
import { Leaves } from '../components/Leaves';
import { Orb } from '../components/World';
import { niceDay } from '../lib/days';
import { go, route } from '../lib/nav';
import { deletePhoto, usePhotos } from '../lib/photos';
import { draw, ideaOf, session } from '../lib/session';
import { safetyOf } from '../lib/safety';
import { shelf } from '../lib/shelf';
import { useSize } from '../lib/size';

type Part = 'about' | 'need' | 'steps' | 'stuck';

export function Plan() {
  const { id, from } = route.use(), { live, drawing } = session.use(), kept = shelf.use().items.find(p => p.id === id), [url] = usePhotos([kept?.made?.photo]), [photo, setPhoto] = useState(true);
  const [asking, setAsking] = useState(false), [making, setMaking] = useState(false), [undoing, setUndoing] = useState(false), [copied, setCopied] = useState('Copy the steps'), { w, h } = useSize(), low = h < 480, wide = w >= 900 || (low && w >= 640), [picked, setPicked] = useState<Part>(() => (kept?.ticks.length ? 'steps' : 'about'));
  const idea = ideaOf(id);
  if (!idea) return <main className="page split empty"><Orb id="area-any" className="hero" inside={{ thing: 'any' }} /><section className="glass sheet"><h1 tabIndex={-1}>This project is not here</h1><p className="lead">It may have been removed, or saved in another browser.</p><div className="acts"><button type="button" className="main" onClick={() => go('home')}>Get new ideas</button></div></section></main>;
  const back = from === 'mine' ? 'My projects' : from === 'home' ? 'Home' : from === 'ideas' ? 'Your ideas' : 'Saved ideas';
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
  // With room for two columns, the picture and the story stay on the left. On a phone they are the first of the parts.
  const parts = ([!wide && ['about', 'About'], ['need', wide ? 'What you need' : 'Need'], ['steps', ticks.length ? `Steps ${ticks.length}/${idea.steps.length}` : 'Steps'], idea.stuck && ['stuck', 'Stuck?']] as const).filter(x => !!x) as [Part, string][];
  const part = parts.some(([p]) => p === picked) ? picked : parts[0][0];
  const title = <h1 tabIndex={-1}>{idea.title}</h1>, brief = (long: string, short: string) => (w >= 1500 && !low ? long : short);
  const about = <Leaves className="story">
    {made && <p className="won"><b>You made this.</b> {made.points} points, finished {niceDay(made.on)}</p>}
    <Marks idea={idea} />{wide && title}<p className="lead">{idea.pitch}</p>{idea.why && <p>{idea.why}</p>}<Facts idea={idea} />
  </Leaves>;
  if (making) return <Making idea={idea} ticks={ticks} onTick={next => shelf.save(idea, { ticks: next })} onClose={done => { setMaking(false); if (done) setAsking(true); else if (ticks.length) setPicked('steps'); }} />;
  return (
    <main className={`page split plan ${wide ? 'wide' : ''}`}>
      <div className="plan-side">
        <Orb id={'idea-' + id} className="hero" turns inside={{ idea, photo: photo ? url : undefined, grown: made || !ticks.length ? 1 : ticks.length / idea.steps.length }} name={`3D model of ${idea.title}`} />
        {!wide && title}
        {url && <button type="button" className="pill glass" onClick={() => setPhoto(!photo)}>{photo ? 'Show the model' : 'Show my photo'}</button>}
        {live && !idea.pic && !drawing.includes(id) && idea.ai && <button type="button" className="pill glass" onClick={() => void draw(idea)}>Draw a model of this</button>}
        {wide && about}
      </div>
      <div className="glass sheet">
        <button type="button" className="back" onClick={() => go(from)}><PrevIcon />{back}</button>
        <div className="how">
          <div className="parts" role="group" aria-label="Parts of the plan">{parts.map(([p, name]) => <button key={p} type="button" aria-pressed={p === part} onClick={() => setPicked(p)}>{name}</button>)}</div>
          {part === 'about' && about}
          {part === 'need' && <Leaves key="need" className="kit">{kit.map(([t, a]) => <section key={t}><h2>{t}</h2><ul>{a.map(x => <li key={x}>{x}</li>)}</ul></section>)}</Leaves>}
          {part === 'steps' && <Leaves key="steps" what="steps">
            {safety && <section className="safe"><h2>Stay safe</h2><p>{safety}</p></section>}
            <ol className="steps">
              {idea.steps.map((s, n) => (
                <li key={n}><label><input type="checkbox" checked={ticks.includes(n)} onChange={() => tick(n)} /><Tick on={ticks.includes(n)} /><b>{s.when}</b><span>{s.do}{s.warn && <em className="warn"><b>Careful:</b> {s.warn}</em>}</span></label></li>
              ))}
            </ol>
            {idea.ai && <p className="fine">AI can get things wrong, so check anything that seems unsafe before you start.</p>}
          </Leaves>}
          {part === 'stuck' && <Leaves key="stuck"><section><h2>If you get stuck</h2><p>{idea.stuck}</p></section></Leaves>}
          {made && undoing && <p role="status">This takes back {made.points} points{made.photo ? ' and removes your photo' : ''}.</p>}
          <div className="more">
            {made ? undoing ? <><button type="button" className="second" onClick={undo}>Yes, take them back</button><button type="button" className="second" onClick={() => setUndoing(false)}>Keep it</button></> : <><button type="button" className="second" onClick={() => setAsking(true)}>{brief('Edit my answers', 'Edit')}</button><button type="button" className="second" onClick={() => setUndoing(true)}>{brief('I haven’t finished this', 'Not finished')}</button></>
              : <>{ticks.length < idea.steps.length && <IconButton icon={<HammerIcon />} className="main" onClick={() => setMaking(true)}>{ticks.length ? 'Keep making' : 'Start making'}</IconButton>}<IconButton icon={<CheckIcon />} className={ticks.length < idea.steps.length ? 'second' : 'main'} aria-label="Mark as done" onClick={() => setAsking(true)}>{brief('Mark as done', 'Done')}</IconButton><IconButton icon={<BookmarkIcon on={!!kept} />} className={`second ${w >= 1240 && !low ? '' : 'mini'}`} title={kept ? 'Saved' : 'Save for later'} aria-pressed={!!kept} aria-label={kept ? 'Saved' : 'Save for later'} onClick={() => (kept ? shelf.remove(id) : shelf.save(idea))}>{kept ? 'Saved' : brief('Save for later', 'Save')}</IconButton></>}
            {!undoing && <IconButton icon={<CopyIcon done={copied === 'Copied'} />} className={`second ${made ? '' : 'mini'}`} title={copied} aria-label={copied} onClick={() => void copy()}>{brief(copied, copied === 'Copy the steps' ? 'Copy' : copied === 'Copied' ? copied : 'Blocked')}</IconButton>}
          </div>
        </div>
      </div>
      {asking && <DoneDialog idea={idea} onClose={first => { setAsking(false); if (first) go('mine'); }} />}
    </main>
  );
}
