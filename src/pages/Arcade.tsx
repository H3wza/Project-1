// The secret arcade behind the red door. You pick one of the thirty games here, from the list or from the cabinets in the room, and play it.
import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { another, Cabinet, Pixels } from '../components/Cabinet';
import { DiceIcon, PrevIcon } from '../components/icons';
import { GAMES, infoOf, WALLS, type Wall } from '../games/list';
import { found, records, sfx, wall } from '../lib/arcade';
import { go, route } from '../lib/nav';
import { glance, pick, place } from '../lib/stage';

const open = (id: string) => { sfx.chosen(); go(`arcade-${id}`); };

export function Arcade() {
  const game = infoOf(route.get().id), here = place.use() === 'arcade';
  useEffect(() => { if (here) found(); }, [here]);
  useEffect(() => { if (game) wall.set(game.wall); }, [game]);
  return game ? <main className="arcade playing"><Cabinet info={game} /></main> : <Shelf here={here} />;
}

function Shelf({ here }: { here: boolean }) {
  const on = wall.use(), { best } = records.use(), [over, setOver] = useState(''), last = useRef(''), games = GAMES.filter(g => g.wall === on);
  const point = (id: string) => { setOver(id); glance(id); if (id && id !== last.current) sfx.hover(); last.current = id; };
  const turn = (id: Wall) => { if (id === on) return; sfx.chosen(); point(''); wall.set(id); };
  useEffect(() => { if (!here) return; let t = 0, n = Math.floor(Math.random() * 9); const next = () => { t = window.setTimeout(() => { sfx.far(n++ % 9); next(); }, 2500 + Math.random() * 5500); }; next(); return () => clearTimeout(t); }, [here]); // other cabinets play to themselves now and then
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.theme-menu,.asker')) go('street'); }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); glance(''); }; }, []);
  /** The cabinet under the mouse. The list lies over the room, so it comes first. */
  const under = (e: React.MouseEvent) => ((e.target as Element).closest('button,.shelf') ? '' : infoOf(pick(e.clientX, e.clientY) ?? '')?.id ?? '');
  return (
    <main className="arcade hall" style={{ cursor: over ? 'pointer' : undefined }} onClick={e => { const id = under(e); if (id) open(id); }}
      onPointerMove={e => { if (e.pointerType !== 'mouse' || (e.target as Element).closest('.games button')) return; const id = under(e); if (id !== over) point(id); }}>
      <div className="hall-top">
        <button type="button" className="back" onClick={() => go('street')}><PrevIcon /><span>Street</span></button>
        <div className="hall-name"><h1 tabIndex={-1}>The Secret Arcade</h1><p>{GAMES.length} games. Pick one.</p></div>
        <motion.button type="button" className="back lucky" initial="rest" whileHover="play" animate="rest" onClick={() => open(another())}><DiceIcon /><span>Surprise me</span></motion.button>
      </div>
      <div className="shelf">
        <div className="ways" role="group" aria-label="Kinds of games">{WALLS.map(w => <button key={w.id} type="button" aria-pressed={on === w.id} onClick={() => turn(w.id)}>{on === w.id && <motion.span layoutId="wall" className="ember" transition={{ type: 'spring', stiffness: 420, damping: 36 }} />}<span>{w.name}</span></button>)}</div>
        <motion.ul key={on} className="games" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
          {games.map(g => <li key={g.id}><button type="button" className={over === g.id ? 'over' : ''} onClick={() => open(g.id)} onPointerEnter={e => { if (e.pointerType === 'mouse') point(g.id); }} onPointerLeave={() => point('')} onFocus={e => { if (e.target.matches(':focus-visible')) point(g.id); }} onBlur={() => point('')}><Pixels id={g.id} /><span><b>{g.name}</b><small>{best[g.id] ? `Best ${best[g.id]}` : 'Not played yet'}</small></span></button></li>)}
        </motion.ul>
      </div>
    </main>
  );
}
