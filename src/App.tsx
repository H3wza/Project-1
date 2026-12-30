import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { NAME } from '../shared/brand';
import { HandGlow } from './components/HandGlow';
import { PageFade } from './components/PageFade';
import { SoundToggle } from './components/SoundToggle';
import { Sparks } from './components/Sparks';
import { Stage } from './components/Stage';
import { Tabs } from './components/Tabs';
import { ThemeToggle } from './components/ThemeToggle';
import { TipProvider } from './components/Tip';
import { go, route } from './lib/nav';
import { Ideas } from './pages/Ideas';
import { Intro } from './pages/Intro';
import { Mine } from './pages/Mine';
import { Plan } from './pages/Plan';
import { Start } from './pages/Start';
import { Street } from './pages/Street';

const PAGES = { intro: Intro, street: Street, start: Start, ideas: Ideas, mine: Mine, plan: Plan };
const TITLES = { intro: '', street: 'The street', start: '', ideas: 'Your ideas', mine: 'My projects', plan: 'How to make it' };

export function App() {
  const { view, id } = route.use(), Page = PAGES[view];
  useEffect(() => { document.title = (TITLES[view] ? TITLES[view] + ' | ' : '') + NAME; }, [view]);
  return (
    <MotionConfig reducedMotion="user">
      <TipProvider>
        <Stage />
        <header className={`top ${view === 'intro' ? 'aloft' : ''}`}>
          <button type="button" className="brand" onClick={() => go('')} aria-label={`${NAME}, back to the intro`}>
            <svg viewBox="-60 -156 120 160" aria-hidden="true"><path d="M0 0C-46 0-58-34-44-66-36-84-30-92-30-112-14-100-8-84-8-72 0-92 2-118-6-146 26-128 50-88 48-46 47-18 30 0 0 0z" fill="#f08a2c" /><path d="M3 0C-18 0-26-18-18-36-12-48-8-54-8-66 6-58 8-46 8-38 14-50 16-60 14-74 30-58 34-38 32-22 30-8 20 0 3 0z" fill="#ffd27a" /></svg>
            <span>{NAME}</span>
          </button>
          {view !== 'intro' && <Tabs />}
          <div className="corner"><SoundToggle /><ThemeToggle /></div>
        </header>
        <Page key={view + id} />
        <footer className="foot"><p>Some interface pieces are from <a href="https://skiper-ui.com" target="_blank" rel="noreferrer">Skiper UI</a>, <a href="https://reactbits.dev" target="_blank" rel="noreferrer">React Bits</a> and <a href="https://canvasui.dev" target="_blank" rel="noreferrer">Canvas UI</a>.</p></footer>
        {view !== 'start' && view !== 'intro' && view !== 'street' && view !== 'mine' && <PageFade />}
        <HandGlow /><Sparks />
      </TipProvider>
    </MotionConfig>
  );
}
