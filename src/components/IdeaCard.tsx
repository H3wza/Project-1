import type { Idea } from '../../shared/types';
import { COSTS, LEVELS, TIMES } from '../../shared/words';
import { go } from '../lib/nav';
import { gone, shelf, type Project } from '../lib/shelf';
import { BinIcon, BookmarkIcon, IconButton, Marks } from './icons';
import { Orb } from './World';

export const Facts = ({ idea }: { idea: Idea }) => <p className="facts"><span>{LEVELS[idea.level]}</span><span>{TIMES[idea.time]}</span><span>{COSTS[idea.cost]}</span></p>;

/** An idea: its model in a bubble, and the words on a slab of glass under it. `kept` is for the pages of saved ideas and projects. */
export function IdeaCard({ idea, kept }: { idea: Idea | Project; kept?: boolean }) {
  const saved = shelf.use().items.find(p => p.id === idea.id), done = 'ticks' in idea ? idea.ticks.length : 0;
  return (
    <article className="idea">
      <Orb id={'idea-' + idea.id} inside={{ idea }} name={`3D model of ${idea.title}`} />
      <div className="card glass">
        <Marks idea={idea} />
        <h2>{idea.title}</h2>
        <p className="pitch">{idea.pitch}</p>
        {done ? <div className="progress" role="img" aria-label={`${done} of ${idea.steps.length} steps done`}><i style={{ width: `${(done / idea.steps.length) * 100}%` }} /></div> : <Facts idea={idea} />}
        <div className="acts">
          <button type="button" className="main" onClick={() => go('plan-' + idea.id)}>{done ? 'Continue' : 'How to make it'}</button>
          {kept ? <IconButton icon={<BinIcon />} className="second round" aria-label={`Remove ${idea.title}`} title="Remove" onClick={() => { gone.set(idea as Project); shelf.remove(idea.id); }}>{''}</IconButton>
            : <IconButton icon={<BookmarkIcon on={!!saved} />} className="second round" aria-label={saved ? 'Saved' : 'Save'} title={saved ? 'Saved' : 'Save'} aria-pressed={!!saved} disabled={!!saved?.made} onClick={() => (saved ? shelf.remove(idea.id) : shelf.save(idea))}>{''}</IconButton>}
        </div>
      </div>
    </article>
  );
}
