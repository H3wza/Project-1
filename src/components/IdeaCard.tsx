import type { Idea } from '../../shared/types';
import { COSTS, LEVELS, TIMES } from '../../shared/words';
import { go } from '../lib/nav';
import { askDay } from '../lib/plans';
import { shelf, type Project } from '../lib/shelf';
import { BinIcon, BookmarkIcon, IconButton, Marks } from './icons';
import { Picture } from './Picture';
import { Tilt } from './Tilt';

export const Facts = ({ idea }: { idea: Idea }) => (
  <p className="facts">{LEVELS[idea.level]}, takes {TIMES[idea.time].toLowerCase()}, {COSTS[idea.cost].toLowerCase()}</p>
);

export function IdeaCard({ idea, place = 0, slides, ref }: { idea: Idea | Project; place?: number; /** The others move up when one is removed, and a card that goes fades away. */ slides?: boolean; ref?: React.Ref<HTMLElement> }) {
  const saved = shelf.use().items.find(p => p.id === idea.id), mine = 'ticks' in idea;
  return (
    <Tilt ref={ref} layout={slides ? 'position' : undefined} exit={slides ? { opacity: 0, scale: 0.88, transition: { duration: 0.22 } } : undefined} data-id={idea.id} initial={{ opacity: 0, y: 90, z: -420 }} animate={{ opacity: 1, y: 0, z: 0 }} transition={{ duration: 0.8, delay: (place % 3) * 0.12, ease: [0.2, 0.8, 0.2, 1] }}>
      <Marks idea={idea} />
      <Picture idea={idea} />
      <div className="body">
        <h3>{idea.title}</h3>
        <p>{idea.pitch}</p>
        {mine ? <p className="facts">{idea.ticks.length} of {idea.steps.length} steps done</p> : <Facts idea={idea} />}
        <div className="acts">
          <button type="button" className="main" onClick={e => go('plan-' + idea.id, e.currentTarget.closest('article')!.querySelector<HTMLElement>('.pic'))}>{mine && idea.ticks.length ? 'Continue' : 'How to make it'}</button>
          {mine ? <IconButton icon={<BinIcon />} className="second" onClick={() => shelf.remove(idea.id, true)}>Remove</IconButton>
            : <IconButton icon={<BookmarkIcon on={!!saved} />} className="second" aria-pressed={!!saved} disabled={!!saved?.made} onClick={() => { if (saved) shelf.remove(idea.id); else { shelf.save(idea); askDay.set(idea.id); } }}>{saved?.made ? 'Made' : saved ? 'Saved' : 'Save'}</IconButton>}
        </div>
      </div>
    </Tilt>
  );
}
