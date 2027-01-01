import { useEffect, useRef, useState } from 'react';
import type { Want } from '../../shared/types';
import { COMMON, MENDS, TIMES, WANTS } from '../../shared/words';
import { HammerIcon, IconButton } from '../components/icons';
import { Choice } from '../components/Choice';
import { RollingText } from '../components/RollingText';
import { SignIn } from '../components/SignIn';
import { SmoothInput } from '../components/SmoothInput';
import { Snap } from '../components/Snap';
import { inClaude } from '../lib/ai';
import { hatch, MAIN, poked } from '../lib/eggs';
import { go } from '../lib/nav';
import { answerOf, denOf, PARTS, partsIn, ROOMS } from '../rooms';
import { find, session, setAnswers } from '../lib/session';
import { madeOf, shelf } from '../lib/shelf';
import { useSize } from '../lib/size';
import { pick, place, poke, stage } from '../lib/stage';

// Each one must finish the sentence "You could make". The last one stays on screen.
const MAKES: Record<Want, string[]> = {
  any: ['a jar lantern.', 'a phone stand.', 'a plant shelf.', 'a desk fan.', 'almost anything.'],
  useful: ['a phone stand.', 'a hook rail.', 'a tool holder.', 'something useful.'],
  decor: ['a jar lantern.', 'a paper garland.', 'a wall hanging.', 'a decoration.'],
  elec: ['a night light.', 'a desk fan.', 'a drawer alarm.', 'something electronic.'],
  gift: ['a light-up card.', 'a photo frame.', 'a small music box.', 'a great gift.'],
};
const MENDABLE = ['ripped jeans.', 'a wobbly chair.', 'an old book.', 'almost anything.'];

export function Start() {
  const { answers: q, live, waiting, ideas } = session.use();
  const id = denOf(q.want), shop = id === 'lodge' ? null : ROOMS[id], done = madeOf(shelf.use().items), built = id === 'lodge' ? 0 : partsIn(id, done), three = stage.use() === 'on', [over, setOver] = useState(false);
  /** What in the room is under the mouse or finger, when nothing of the page is in front of it. */
  const thing = (e: React.MouseEvent) => (three && place.get() === id && !(e.target as Element).closest('.ask,.back') ? pick(e.clientX, e.clientY) : null);
  const touch = (t: string | null) => { if (!t) return; poke(t); poked(id, t); }, bare = (e: React.MouseEvent) => !(e.target as Element).closest('.ask,.back,.pokes');
  const parts = q.stuff.split(',').map(s => s.trim()).filter(Boolean);
  // Finds a material anywhere in the text, because people do not always type commas.
  const spot = (t: string) => new RegExp(`(^|[^\\p{L}])${t}(?![\\p{L}])`, 'iu');
  const has = (t: string) => spot(t).test(q.stuff);
  const toggle = (t: string) => {
    const stuff = has(t) ? q.stuff.replace(spot(t), '$1').split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join(', ') : [...parts, t].join(', ');
    if (stuff.length <= 300) setAnswers({ stuff });
  };
  const mend = !shop && q.mend === 2;
  const questions = [
    <div key="stuff">
      <label htmlFor="stuff">What materials do you have?</label>
      <SmoothInput id="stuff" maxLength={300} autoComplete="off" placeholder="Example: cardboard, glue, jars" value={q.stuff} onChange={e => { const duck = /(^|[^\p{L}])duck(?![\p{L}])/iu; if (duck.test(e.target.value) && !duck.test(q.stuff)) hatch('duck'); setAnswers({ stuff: e.target.value }); }} />
      <Snap chips={(more, seen) => <div className={seen.length ? 'add seen' : 'add'}>{more}{(seen.length ? seen : COMMON).map(t => <button key={t} type="button" aria-pressed={has(t)} onClick={() => toggle(t)}>{t}</button>)}</div>} onSeen={found => { let all = parts.filter(Boolean); for (const t of found) if (!has(t) && [...all, t].join(', ').length <= 300) all = [...all, t]; setAnswers({ stuff: all.join(', ') }); }} />
    </div>,
    <Choice key="time" title="How much time do you have?" options={TIMES} value={q.time} onPick={time => setAnswers({ time })} />,
    shop && id !== 'lodge' && <Choice key="room" title={shop.ask.title} options={shop.ask.options} value={answerOf(id, q)} onPick={k => setAnswers({ [shop.ask.key]: k })} />,
    !shop && <Choice key="mend" title="Make something new, or mend?" options={MENDS} value={q.mend ?? 1} onPick={k => setAnswers({ mend: k })} />,
    (live !== false || q.about || mend) && <div key="about">
      <label htmlFor="about">{mend ? 'What do you want to mend?' : 'Anything else you want to add?'}</label>
      <SmoothInput id="about" maxLength={300} autoComplete="off" placeholder={mend ? 'Example: a hole in my jumper' : 'Example: it’s a gift for my sister'} value={q.about} onChange={e => setAnswers({ about: e.target.value })} />
    </div>,
  ].filter(x => x !== false && x !== null && x !== '');
  // A big window shows every question at once. Otherwise they come one by one, so that nothing has to scroll.
  const { w, h } = useSize(), all = w >= 900 && h >= 920, last = questions.length - 1, [step, setStep] = useState(0), n = Math.min(step, last), end = all || n === last;
  const asked = useRef<HTMLDivElement>(null), was = useRef(n);
  useEffect(() => { if (was.current !== n) { was.current = n; asked.current?.focus({ preventScroll: true }); } }, [n]);
  return (
    <main className="start" style={{ cursor: over ? 'pointer' : undefined }} onClick={e => touch(three ? thing(e) : bare(e) && stage.get() === 'flat' ? MAIN[id] : null)} onPointerMove={shop ? e => { if (e.pointerType === 'mouse') setOver(!!thing(e)); } : undefined}>
      <div className="hello"><button type="button" className="back" onClick={() => go('street')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6" /></svg>Back to the street</button><div className="ask">
        <p className="making">{mend ? <b>Mending something</b> : <>Making: <b>{WANTS[q.want].toLowerCase()}</b></>}<button type="button" className="link" aria-label="Change what you are making" onClick={() => go('street')}>Change</button></p>
        <h1 tabIndex={-1}>You could {mend ? 'mend' : 'make'} <RollingText key={mend ? 'mend' : 'make'} words={mend ? MENDABLE : MAKES[q.want]} /></h1>
        {(all || n === 0) && <p className="lead">Answer {questions.length} quick questions and we’ll suggest things you can {mend ? 'mend' : 'make'} by hand, with step-by-step instructions.</p>}
        {shop && (all || n === 0) && <p className="built"><span aria-hidden="true">{Array.from({ length: PARTS }, (_, i) => <i key={i} className={i < built ? 'on' : ''} />)}</span>{shop.line(built)}</p>}
        <form onSubmit={e => { e.preventDefault(); if (!end) { setStep(n + 1); return; } void find('', true); go('ideas'); }}>
          {all ? questions : <div key={n} ref={asked} className="asked" tabIndex={-1} role="group" aria-label={`Question ${n + 1} of ${last + 1}`}>{questions[n]}</div>}
          {end && live === false && inClaude() && <p className="fine">Live ideas are not available here right now, so you will get ready-made ones.</p>}
          {end && <SignIn line />}
          <div className="ask-foot">
            {!all && n > 0 && <button type="button" className="second" onClick={() => setStep(n - 1)}>Back</button>}
            {end ? <IconButton key="go" icon={<HammerIcon />} type="submit" className="main" disabled={waiting > 0}>Get 3 ideas</IconButton> : <button key="next" type="submit" className="main">Next</button>}
            {!all && <span className="beads" aria-hidden="true">{questions.map((_, i) => <i key={i} className={i === n ? 'on' : ''} />)}</span>}
            {(ideas.length > 0 || waiting > 0) && (all || n === 0) && <button type="button" className="link" onClick={() => go('ideas')}>Back to your ideas</button>}
          </div>
        </form>
      </div>{shop && three && <p className="pokes">{shop.pokes.map(([thing, label]) => <button key={thing} type="button" onClick={e => { e.stopPropagation(); touch(thing); }}>{label}</button>)}</p>}</div>
    </main>
  );
}
