import { useEffect, useState } from 'react';
import { COMMON, TIMES, WANTS } from '../../shared/words';
import { Choice } from '../components/Choice';
import { RollingText } from '../components/RollingText';
import { Room } from '../components/Room';
import { SmoothInput } from '../components/SmoothInput';
import { go } from '../lib/nav';
import { find, session, setAnswers } from '../lib/session';

const wide = matchMedia('(min-width:1080px)');
const MAKES = ['a jar lantern', 'a wall clock', 'a plant shelf', 'a tin radio', 'something real'];

export function Start() {
  const { answers: q, live, waiting, ideas } = session.use();
  const [big, setBig] = useState(wide.matches);
  useEffect(() => { const f = () => setBig(wide.matches); wide.addEventListener('change', f); return () => wide.removeEventListener('change', f); }, []);
  const parts = q.stuff.split(',').map(s => s.trim()).filter(Boolean);
  const has = (t: string) => parts.some(s => s.toLowerCase() === t.toLowerCase());
  const toggle = (t: string) => {
    const stuff = (has(t) ? parts.filter(s => s.toLowerCase() !== t.toLowerCase()) : [...parts, t]).join(', ');
    if (stuff.length <= 300) setAnswers({ stuff });
  };
  return (
    <main className="start">
      <Room box={big ? '0 0 1200 700' : '560 130 640 500'} />
      <div className="hello"><div className="ask">
        <h1 tabIndex={-1}>By the fire, make <RollingText words={MAKES} /></h1>
        <p className="lead">Tell us what you have. Get three things to build by hand.</p>
        <form onSubmit={e => { e.preventDefault(); void find('', true); go('ideas'); }}>
          <Choice title="What would you like to make?" options={WANTS} value={q.want} onPick={want => setAnswers({ want })} />
          <div>
            <label htmlFor="stuff">What do you have to work with? <i>Optional</i></label>
            <SmoothInput id="stuff" maxLength={300} autoComplete="off" placeholder="Type anything, or tap to add" value={q.stuff} onChange={e => setAnswers({ stuff: e.target.value })} />
            <div className="add">{COMMON.map(t => <button key={t} type="button" aria-pressed={has(t)} onClick={() => toggle(t)}>{t}</button>)}</div>
          </div>
          <Choice title="How much time do you have?" options={TIMES} value={q.time} onPick={time => setAnswers({ time })} />
          {live !== false && (
            <div>
              <label htmlFor="about">Anything about you or who it is for? <i>Optional</i></label>
              <SmoothInput id="about" maxLength={300} autoComplete="off" placeholder="I live in Cairo and love football" value={q.about} onChange={e => setAnswers({ about: e.target.value })} />
            </div>
          )}
          <button className="main" disabled={waiting > 0}>Get 3 ideas</button>
          {(ideas.length > 0 || waiting > 0) && <button type="button" className="link" onClick={() => go('ideas')}>Back to your ideas</button>}
        </form>
      </div></div>
    </main>
  );
}
