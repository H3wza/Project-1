import { setSound, sound } from '../lib/sound';
import { Tip } from './Tip';

/** A faint speaker next to the theme switch. */
export function SoundToggle() {
  const on = sound.use();
  return (
    <Tip text={on ? 'Click to turn sound off' : 'Click to turn sound on'}>
      <button type="button" className={`sound ${on ? 'on' : ''}`} aria-pressed={on} aria-label="Sound" onClick={() => setSound(!on)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.2L12 18.6V5.4L7.2 9.5z" /><path className="wave" d="M15.2 9.2a4 4 0 0 1 0 5.6" /><path className="wave" d="M17.8 6.7a7.5 7.5 0 0 1 0 10.6" /><path className="cross" d="m16 9.8 4.4 4.4m0-4.4L16 14.2" /></svg>
      </button>
    </Tip>
  );
}
