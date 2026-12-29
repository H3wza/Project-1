import { COMMON, TIMES, WANTS } from '../../shared/words';
import { HammerIcon, IconButton } from '../components/icons';
import { Choice } from '../components/Choice';
import { RollingText } from '../components/RollingText';
import { Walk } from '../components/Walk';
import { SmoothInput } from '../components/SmoothInput';
import { inClaude } from '../lib/ai';
import { calm, go } from '../lib/nav';
import { find, session, setAnswers } from '../lib/session';
import { madeOf, shelf } from '../lib/shelf';

// Each one must read as a full sentence after "Not sure what to make?". The last one stays on screen.
const MAKES = ['Try a jar lantern.', 'Try a phone stand.', 'Try a plant shelf.', 'Try a night light.', 'Try a desk fan.', 'Get 3 ideas here.'];

export function Start() {
  const { answers: q, live, waiting, ideas } = session.use();
  const again = madeOf(shelf.use().items).length > 0;
  const parts = q.stuff.split(',').map(s => s.trim()).filter(Boolean);
  // Finds a material anywhere in the text, because people do not always type commas.
  const spot = (t: string) => new RegExp(`(^|[^\\p{L}])${t}(?![\\p{L}])`, 'iu');
  const has = (t: string) => spot(t).test(q.stuff);
  const toggle = (t: string) => {
    const stuff = has(t) ? q.stuff.replace(spot(t), '$1').split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean).join(', ') : [...parts, t].join(', ');
    if (stuff.length <= 300) setAnswers({ stuff });
  };
  return (
    <main className="start">
      <div className="hello"><div className="ask">
        <h1 tabIndex={-1}>Not sure what to make? <RollingText words={MAKES} /></h1>
        <p className="lead">Answer {live === false ? 3 : 4} quick questions and we’ll suggest things you can make by hand, with step-by-step instructions.</p>
        <form onSubmit={e => { e.preventDefault(); void find('', true); go('ideas'); }}>
          <Choice title="What do you want to make?" options={WANTS} value={q.want} onPick={want => setAnswers({ want })} />
          <div>
            <label htmlFor="stuff">What materials do you have?</label>
            <SmoothInput id="stuff" maxLength={300} autoComplete="off" placeholder="Example: cardboard, glue, jars" value={q.stuff} onChange={e => setAnswers({ stuff: e.target.value })} />
            <div className="add">{COMMON.map(t => <button key={t} type="button" aria-pressed={has(t)} onClick={() => toggle(t)}>{t}</button>)}</div>
          </div>
          <Choice title="How much time do you have?" options={TIMES} value={q.time} onPick={time => setAnswers({ time })} />
          {(live !== false || q.about) && (
            <div>
              <label htmlFor="about">Anything else you want to add?</label>
              <SmoothInput id="about" maxLength={300} autoComplete="off" placeholder="Example: it’s a gift for my sister" value={q.about} onChange={e => setAnswers({ about: e.target.value })} />
            </div>
          )}
          {live === false && inClaude() && <p className="fine">Sign in to Claude to get ideas made for you. Without it, you get ready-made examples.</p>}
          <IconButton icon={<HammerIcon />} type="submit" className="main" disabled={waiting > 0}>Get 3 ideas</IconButton>
          {(ideas.length > 0 || waiting > 0) && <button type="button" className="link" onClick={() => go('ideas')}>Back to your ideas</button>}
        </form>
      </div></div>
      <Walk again={again} onStart={() => scrollTo({ top: 0, behavior: calm.matches ? 'auto' : 'smooth' })} />
    </main>
  );
}
