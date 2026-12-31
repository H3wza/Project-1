import { MotionConfig } from 'motion/react';
import { useEffect } from 'react';
import { NAME } from '../shared/brand';
import { Frame } from './components/Frame';
import { Notices } from './components/Notices';
import { Rail } from './components/Rail';
import { Tabs } from './components/Tabs';
import { TipProvider } from './components/Tip';
import { World } from './components/World';
import { go, route } from './lib/nav';
import { begin, Home } from './pages/Home';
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
        <Rail />
        <header className="top">
          {view !== 'intro' && <Tabs />}
          <div className="call" data-notch="tr"><button type="button" onClick={view === 'intro' ? () => go('home') : begin}>{view === 'intro' ? 'Open the app' : 'Start a project'}</button></div>
        </header>
        <Page key={view + id} />
        <Notices />
      </TipProvider>
    </MotionConfig>
  );
}
