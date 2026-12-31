import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { NAME } from '../shared/brand';
import { Frame } from './components/Frame';
import { Notices } from './components/Notices';
import { SoundToggle } from './components/SoundToggle';
import { Tabs } from './components/Tabs';
import { ThemeMenu } from './components/ThemeMenu';
import { TipProvider } from './components/Tip';
import { World } from './components/World';
import { go, route } from './lib/nav';
import { Home } from './pages/Home';
import { Ideas } from './pages/Ideas';
import { Intro } from './pages/Intro';
import { Mine } from './pages/Mine';
import { Plan } from './pages/Plan';
import { Saved } from './pages/Saved';
import { Start } from './pages/Start';

const PAGES = { intro: Intro, home: Home, start: Start, ideas: Ideas, saved: Saved, mine: Mine, plan: Plan };
const TITLES = { intro: '', home: '', start: 'New project', ideas: 'Your ideas', saved: 'Saved ideas', mine: 'My projects', plan: 'How to make it' };

export function App() {
  const { view, id } = route.use(), Page = PAGES[view];
  useEffect(() => { document.title = (TITLES[view] ? TITLES[view] + ' | ' : '') + NAME; document.body.dataset.view = view; }, [view]);
  return (
    <MotionConfig reducedMotion="user">
      <TipProvider>
        <World />
        <Frame />
        <header className="top">
          <button type="button" className="brand" onClick={() => go('')} aria-label={`${NAME}, back to the intro`}><svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="13" cy="18" r="10" /><circle cx="24" cy="8" r="4.500" /></svg><span>{NAME}</span></button>
          {view !== 'intro' && <Tabs />}
          <div className="corner" data-notch="tr"><SoundToggle /><ThemeMenu /></div>
        </header>
        <Page key={view + id} />
        <Notices />
      </TipProvider>
    </MotionConfig>
  );
}
