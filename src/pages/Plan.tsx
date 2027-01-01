import { useState } from 'react';
import { DoneDialog } from '../components/DoneDialog';
import { Facts } from '../components/IdeaCard';
import { BookmarkIcon, CheckIcon, CopyIcon, HammerIcon, IconButton, Marks, NextIcon, PrevIcon, Tick } from '../components/icons';
import { ShareDialog } from '../components/ShareDialog';
import { Leaves } from '../components/Leaves';
import { Making } from '../components/Making';
import { Picture } from '../components/Picture';
import { niceDay } from '../lib/days';
import { go, route } from '../lib/nav';
import { copyText } from '../lib/files';
import { askDay, plannedLine } from '../lib/plans';
import { deletePhoto } from '../lib/photos';
import { draw, session } from '../lib/session';
import { safetyOf } from '../lib/safety';
import { shelf } from '../lib/shelf';
import { useSize } from '../lib/size';

type Part = 'about' | 'need' | 'steps' | 'stuck';

export function Plan() {
  const { id, from } = route.use(), { ideas, live, drawing } = session.use(), kept = shelf.use().items.find(p => p.id === id);
  const [asking, setAsking] = useState(false), [making, setMaking] = useState(false), [sharing, setSharing] = useState(false), [undoing, setUndoing] = useState(false), [warned, setWarned] = useState(false), [copied, setCopied] = useState('Copy the steps'), { w, h } = useSize(), low = h < 480, short = h < 700, wide = w >= 900 || (low && w >= 640), [picked, setPicked] = useState<Part>(() => (kept?.ticks.length ? 'steps' : 'about'));
  const idea = kept ?? ideas.find(i => i.id === id);
  if (!idea) return (
    <main className="page"><div className="sheet"><h1 tabIndex={-1}>This project is not here</h1><p className="lead">It may have been removed, or saved in another browser.</p><button type="button" className="main" onClick={() => go('start')}>Get new ideas</button></div></main>
  );
  const back = from === 'mine' ? 'my museum' : from === 'ideas' ? 'your ideas' : 'saved ideas';
  const safety = safetyOf(idea), ticks = kept?.ticks ?? [], made = kept?.made;
  const tick = (n: number) => shelf.save(idea, { ticks: ticks.includes(n) ? ticks.filter(x => x !== n) : [...ticks, n] });
  const kit = ([['Find at home or outside', idea.gather], ['Buy', idea.buy], ['Tools you need', idea.tools]] as const).filter(([, a]) => a.length);
  async function copy() {
    const text = [idea!.title, idea!.pitch, '', ...kit.map(([t, a]) => `${t}: ${a.join('; ')}`), '', safety && `Stay safe: ${safety}\n`, ...idea!.steps.map(s => `${s.when}: ${s.do}${s.warn ? ` Careful: ${s.warn}` : ''}`), '', idea!.stuck && `If you get stuck: ${idea!.stuck}`].join('\n').trim();
    setCopied(await copyText(text) ? 'Copied' : 'Copying is blocked here');
    setTimeout(() => setCopied('Copy the steps'), 2500);
  }
  function undo() {
    if (made?.photo) void deletePhoto(made.photo);
    shelf.save(idea!, { made: undefined }); setUndoing(false);
  }
  // With room for two columns, the picture and the story stay on the left. On a phone they are the first of the parts.
  const parts = ([!wide && ['about', 'About'], ['need', wide ? 'What you need' : 'Need'], ['steps', ticks.length ? `Steps ${ticks.length}/${idea.steps.length}` : 'Steps'], idea.stuck && ['stuck', 'Stuck?']] as const).filter(x => !!x) as [Part, string][];
  const part = parts.some(([p]) => p === picked) ? picked : parts[0][0];
  const leave = <button type="button" className="back" aria-label={`Back to ${back}`} onClick={() => go(from)}><PrevIcon /><span>Back to {back}</span></button>;
  const title = <h1 tabIndex={-1}>{idea.title}</h1>, brief = (long: string, short: string) => (w >= 1160 && !low ? long : short);
  const about = (
    <aside>
      {wide && low && leave}
      <Picture idea={idea} big />
      {live && !idea.pic && !made?.photo && !drawing.includes(id) && idea.ai && <button type="button" className="link" onClick={() => void draw(idea)}>Draw a picture of this</button>}
      <Leaves className="story">
        {made && <p className="won"><b>You made this.</b> {made.points} points, finished {niceDay(made.on)}</p>}
        <Marks idea={idea} />
        {wide && title}
        <p className="lead">{idea.pitch}</p>
        <Facts idea={idea} />
        {kept && !made && <p className="when">{plannedLine(kept)} <button type="button" className="link" onClick={() => askDay.set(id)}>{plannedLine(kept) ? 'Change' : 'When will you make it?'}</button></p>}
        {idea.why && <p>{idea.why}</p>}
      </Leaves>
    </aside>
  );
  return (
    <main className={`page plan ${wide ? 'wide' : ''}`}>
      {!(wide && low) && <div className="plan-top">{leave}{!wide && title}</div>}
      <div className="sheet">
        {wide && about}
        <div className="how">
          <div className="parts" role="group" aria-label="Parts of the plan">{parts.map(([p, name]) => <button key={p} type="button" aria-pressed={p === part} onClick={() => setPicked(p)}>{name}</button>)}</div>
          {part === 'about' && about}
          {part === 'need' && <Leaves key="need" className="kit">{kit.map(([t, a]) => <section key={t}><h2>{t}</h2><ul>{a.map(x => <li key={x}>{x}</li>)}</ul></section>)}</Leaves>}
          {part === 'steps' && <Leaves key="steps" what="steps">
            {safety && (wide && !short ? <section className="safe"><h2>Stay safe</h2><p>{safety}</p></section>
              : <button type="button" className={`safe ${warned ? '' : 'brief'}`} aria-expanded={warned} onClick={() => setWarned(!warned)}><span><b>Stay safe:</b> {safety}</span><NextIcon /></button>)}
            <ol className="steps">
              {idea.steps.map((s, n) => (
                <li key={n}><label><input type="checkbox" checked={ticks.includes(n)} onChange={() => tick(n)} /><Tick on={ticks.includes(n)} /><b>{s.when}</b><span>{s.do}{s.warn && <em className="warn"><b>Careful:</b> {s.warn}</em>}</span></label></li>
              ))}
            </ol>
            <p className="fine">{idea.ai ? 'AI wrote this and can get things wrong.' : 'This was written with the help of AI, and we have not built it ourselves.'} Check anything that seems unsafe before you start. Children need an adult with them.</p>
          </Leaves>}
          {part === 'stuck' && <Leaves key="stuck"><section><h2>If you get stuck</h2><p>{idea.stuck}</p></section></Leaves>}
          {made && undoing && <p role="status">This takes back {made.points} points{made.photo ? ' and removes your photo' : ''}.</p>}
          <div className="more">
            {made ? undoing ? <><button type="button" className="second" onClick={undo}>Yes, take them back</button><button type="button" className="second" onClick={() => setUndoing(false)}>Keep it</button></> : <><button type="button" className="main" onClick={() => setSharing(true)}>Share</button><button type="button" className="second" onClick={() => setAsking(true)}>{brief('Edit my answers', 'Edit')}</button><button type="button" className="second" onClick={() => setUndoing(true)}>{brief('I haven’t finished this', 'Not finished')}</button></>
              : <>{ticks.length < idea.steps.length && <IconButton key="start" icon={<HammerIcon />} className="main" onClick={() => setMaking(true)}>{ticks.length ? 'Keep making' : 'Start making'}</IconButton>}{(part === 'steps' || ticks.length >= idea.steps.length) && <IconButton key="done" icon={<CheckIcon />} className={ticks.length >= idea.steps.length ? 'main' : `second ${wide && !low ? '' : 'mini'}`} aria-label="Mark as done" onClick={() => setAsking(true)}>{brief('Mark as done', 'Done')}</IconButton>}<IconButton icon={<BookmarkIcon on={!!kept} />} className={`second ${wide && !low ? '' : 'mini'}`} aria-pressed={!!kept} aria-label={kept ? 'Saved' : 'Save for later'} onClick={() => { if (kept) shelf.remove(id); else { shelf.save(idea); askDay.set(id); } }}>{kept ? 'Saved' : brief('Save for later', 'Save')}</IconButton></>}
            {!undoing && <IconButton icon={<CopyIcon done={copied === 'Copied'} />} className={`second ${(wide && !low) || copied.includes('blocked') ? '' : 'mini'}`} aria-label={copied} onClick={() => void copy()}>{brief(copied, copied === 'Copy the steps' ? 'Copy' : copied === 'Copied' ? copied : 'Blocked')}</IconButton>}
          </div>
        </div>
      </div>
      {making && <Making idea={idea} ticks={ticks} onTick={next => shelf.save(idea, { ticks: next })} onClose={done => { setMaking(false); if (done) setAsking(true); else if (ticks.length) setPicked('steps'); }} />}
      {sharing && made && <ShareDialog item={kept!} onClose={() => setSharing(false)} />}
      {asking && <DoneDialog idea={idea} onClose={first => { setAsking(false); if (first) go('mine'); }} />}
    </main>
  );
}
