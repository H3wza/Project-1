// The dark column on the left: the name, what you are working on, and the button that finds a surprise.
import { shelf, waitingOf } from '../lib/shelf';
import { NAME } from '../../shared/brand';
import { roll } from '../lib/roll';
import { go } from '../lib/nav';
import { DiceIcon } from './icons';
import { SoundToggle } from './SoundToggle';
import { ThemeMenu } from './ThemeMenu';

export function Rail() {
  const going = waitingOf(shelf.use().items).find(p => p.ticks.length);
  return (
    <aside className="rail">
      <button type="button" className="brand" onClick={() => go('')} aria-label={`${NAME}, back to the intro`}><b>{NAME}</b><span>Project ideas</span></button>
      <div className="rail-end">
        <div className="rail-text">{going ? <><h2>Keep going</h2><p>{going.title}. {going.ticks.length} of {going.steps.length} steps done.</p><button type="button" className="link" onClick={() => go('plan-' + going.id)}>Open it</button></> : <><h2>Ready to start?</h2><p>Say what you have at home, and get three ideas you can build with it.</p></>}</div>
        <div className="corner"><SoundToggle /><ThemeMenu /></div>
        <div className="wish-box" data-notch="bl"><button type="button" className="wish" onClick={() => void roll()} aria-label="Surprise me with an idea"><span>Surprise me<em> with an idea</em></span><i><DiceIcon /></i></button></div>
      </div>
    </aside>
  );
}
