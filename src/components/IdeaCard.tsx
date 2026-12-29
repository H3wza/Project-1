import { motion } from 'motion/react';
import type { Idea } from '../../shared/types';
import { COSTS, LEVELS, TIMES } from '../../shared/words';
import { go } from '../lib/nav';
import { shelf, type Project } from '../lib/shelf';
import { BinIcon, BookmarkIcon, IconButton, Marks } from './icons';
import { Picture } from './Picture';

export const Facts = ({ idea }: { idea: Idea }) => (
  <p className="facts">{LEVELS[idea.level]}, takes {TIMES[idea.time].toLowerCase()}, {COSTS[idea.cost].toLowerCase()}</p>
);

export function IdeaCard({ idea, place = 0 }: { idea: Idea | Project; place?: number }) {
  const saved = shelf.use().items.find(p => p.id === idea.id), mine = 'ticks' in idea;
  return (
    <motion.article data-id={idea.id} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: (place % 3) * 0.08, ease: [0.2, 0.8, 0.2, 1] }}>
      <Marks idea={idea} />
      <Picture idea={idea} />
      <div className="body">
        <h3>{idea.title}</h3>
        <p>{idea.pitch}</p>
        {mine ? <p className="facts">{idea.ticks.length} of {idea.steps.length} steps done</p> : <Facts idea={idea} />}
        <div className="acts">
          <button type="button" className="main" onClick={e => go('plan-' + idea.id, e.currentTarget.closest('article')!.querySelector<HTMLElement>('.pic'))}>{mine && idea.ticks.length ? 'Continue' : 'How to make it'}</button>
          {mine ? <IconButton icon={<BinIcon />} className="second" onClick={() => shelf.remove(idea.id)}>Remove</IconButton>
            : <IconButton icon={<BookmarkIcon on={!!saved} />} className="second" aria-pressed={!!saved} disabled={!!saved?.made} onClick={() => (saved ? shelf.remove(idea.id) : shelf.save(idea))}>{saved?.made ? 'Made' : saved ? 'Saved' : 'Save'}</IconButton>}
        </div>
      </div>
    </motion.article>
  );
}
