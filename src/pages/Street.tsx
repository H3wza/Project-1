// The street outside. Each kind of idea has its own building. Pointing at one opens its door, and pressing it takes you there.
// The museum is not on the street itself: a button turns the whole view round to it, and another one turns it back.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BulbIcon, DiceIcon, IconButton, MuseumIcon } from '../components/icons';
import { nudge } from '../lib/eggs';
import { go } from '../lib/nav';
import { records, sfx } from '../lib/arcade';
import { aside, BUILDINGS, glance, looking, MUSEUM, pointing, SECRET, type Building } from '../lib/places';
import { backToIdeas, session, setAnswers, surpriseMe } from '../lib/session';
import { pick, place, stage, watchTags } from '../lib/stage';

export function Street() {
  const now = looking.use(), over = pointing.use(), here = place.use(), peek = glance.use(), mode = stage.use(), beside = aside.use(), list = useRef<HTMLUListElement>(null), { key, found } = records.use(), secret = found ? { ...SECRET, name: 'Secret arcade', note: '15 games', soon: 'Fifteen games to play.', button: 'Go in' } : SECRET, all = beside ? [MUSEUM] : key ? [...BUILDINGS, secret] : BUILDINGS, [away, setAway] = useState(false), one = all.find(b => b.id === now), [turned, setTurned] = useState(false);
  useEffect(() => watchTags(at => {
    const tags = ([...(list.current?.children ?? [])] as HTMLElement[]).filter(li => at[li.dataset.id!] && li.dataset.id !== 'arcade').map(li => { const [x, y] = at[li.dataset.id!]; return { li, x, y, half: li.offsetWidth / 2, tall: li.offsetHeight }; }).sort((a, b) => a.x - b.x);
    // Two names that would lie over each other move apart, each by half.
    for (let round = 0; round < 3; round++) tags.forEach((a, i) => { for (const b of tags.slice(i + 1)) { const over = a.half + b.half + 6 - (b.x - a.x); if (over > 0 && Math.abs(a.y - b.y) < Math.max(a.tall, b.tall)) { a.x -= over / 2; b.x += over / 2; } } });
    // The red door is a secret: its name does not push the others, and on a narrow screen the door itself is out of sight.
    const [dx, dy] = at.arcade ?? [-99, 0], hush = list.current?.querySelector<HTMLElement>('[data-id=arcade]'); setAway(dx < 26); if (hush) tags.push({ li: hush, x: dx, y: dy, half: hush.offsetWidth / 2, tall: 0 });
    for (const { li, x, y, half } of tags) { li.style.setProperty('--x', `${Math.max(half + 8, Math.min(innerWidth - half - 8, x)).toFixed(1)}px`); li.style.setProperty('--y', `${y.toFixed(1)}px`); }
  }), [mode, beside, key]);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (looking.get()) looking.set(''); else if (aside.get()) turn(false); } }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); looking.set(''); pointing.set(''); glance.set(false); }; }, []);
  const { ideas, waiting } = session.use(), [rolling, setRolling] = useState(false);
  const surprise = async () => { if (rolling) return; setRolling(true); await surpriseMe(); go('ideas'); };
  const knocked = useRef(0), door = !beside && (over === 'arcade' || now === 'arcade'); useEffect(() => { if (!door || performance.now() - knocked.current < 4000) return; knocked.current = performance.now(); sfx.knock(); }, [door]);
  /** Turns the view to the museum, or back to the street. */
  const turn = (on: boolean) => { looking.set(''); pointing.set(''); glance.set(false); setTurned(true); aside.set(on); };
  const swing = useRef<HTMLButtonElement>(null); useEffect(() => { if (turned) { swing.current?.focus({ preventScroll: true }); glance.set(false); } }, [beside, turned]);
  // The building answers what they want to make, so the form does not ask again.
  const enter = (b: Building) => { if (b.id === 'arcade') { sfx.unlock(); go('arcade'); return; } if (!b.want) { go('mine'); return; } setAnswers({ want: b.want }); go('start'); };
  // With a mouse, pointing has already opened the door, so one press goes in. By touch, the first press opens the door and the second goes in. The museum needs only one, because you have already turned to it.
  const press = (b: Building | undefined, touch: boolean) => { if (b?.open && (!touch || b.id === now || b === MUSEUM)) enter(b); else looking.set(!b || (b.id === now && !b.open) ? '' : b.id); };
  /** Small things on the street that do something when they are poked. */
  const poke = (id: string) => { if (id === 'arcade' && !key) { sfx.rap(); nudge('knock', 3); } else if (id === 'post') { sfx.rap(); nudge('post', 3); } else if (id === 'bench' || id === 'snow') { sfx.step(); nudge(id, 3); } };
  const under = (e: React.MouseEvent) => { const t = e.target as Element, tag = t.closest<HTMLElement>('.places li')?.dataset.id; return tag ?? (t.closest('.soon,.swing-round,.quick') ? undefined : pick(e.clientX, e.clientY) ?? ''); };
  return (
    <main className={`street ${here === 'street' ? 'here' : ''} ${over ? 'over-building' : ''} ${one ? 'picked' : ''} ${beside ? 'beside' : ''} ${turned ? 'turned' : ''}`} style={{ cursor: over || peek ? 'pointer' : undefined }}
      onClick={e => { const id = under(e), how = (e.nativeEvent as PointerEvent).pointerType; if (id === 'sign') turn(true); else if (id !== undefined) { poke(id); press(all.find(b => b.id === id), how === 'touch' || how === 'pen'); } }}
      onPointerMove={e => { if (e.pointerType !== 'mouse') return; const id = under(e) ?? '', sign = id === 'sign' || !!(e.target as Element).closest('.swing-round'); glance.set(sign); pointing.set(all.some(b => b.id === id) ? id as Building['id'] : ''); }} onPointerLeave={() => { pointing.set(''); glance.set(false); }}>
      <div className="say" key={beside ? 'side' : 'street'}>{beside ? <><h1 tabIndex={-1}>My museum</h1><p>Everything you have made is inside.</p></> : <><h1 tabIndex={-1}>What do you want to make?</h1><p>Pick a building.</p></>}</div>
      {here === 'street' && !beside && <div className={`quick ${now ? 'off' : ''}`}>
        {!waiting && <IconButton icon={<DiceIcon />} disabled={rolling} onClick={() => void surprise()}>Surprise me</IconButton>}
        {(waiting > 0 || ideas.length > 0) && <IconButton icon={<BulbIcon />} onClick={() => { backToIdeas(); go('ideas'); }}>{waiting ? 'Ideas being made' : 'Your last ideas'}</IconButton>}
      </div>}
      <AnimatePresence initial={false}>
        {here === 'street' && <motion.button key={beside ? 'back' : 'museum'} ref={swing} type="button" className={`swing-round ${beside ? 'left' : 'right'}`} aria-label={beside ? 'Turn back to the street' : 'Turn to the museum'} onClick={() => turn(!beside)}
          initial={{ opacity: 0, x: beside ? -60 : 60 }} animate={{ opacity: 1, x: 0, transition: { delay: turned ? 0.95 : 0.6, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } }} exit={{ opacity: 0, x: beside ? 160 : -160, transition: { duration: 0.4, ease: 'easeIn' } }}
          onFocus={e => { if (e.target.matches(':focus-visible')) glance.set(true); }} onBlur={() => glance.set(false)}>
          {!beside && <MuseumIcon />}<span><b>{beside ? 'Street' : 'My museum'}</b><small>{beside ? 'Turn back' : 'What you made'}</small></span><svg className="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d={beside ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
        </motion.button>}
      </AnimatePresence>
      {here === 'street' && !beside && !now && away && key && <motion.button type="button" className="peek" aria-label="A red door" initial={{ x: -50 }} animate={{ x: 0, transition: { delay: 1.1, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } }} onClick={e => { e.stopPropagation(); looking.set('arcade'); }}><i /></motion.button>}
      <ul key={beside ? 'one' : 'all'} ref={list} className="places" onFocus={e => { if (e.target.matches(':focus-visible')) pointing.set((e.target.closest('li')?.dataset.id ?? '') as Building['id']); }} onBlur={() => pointing.set('')}>
        {all.map(b => <li key={b.id} data-id={b.id} className={b.id === 'arcade' ? 'hush' : undefined}><button type="button" className={`${b.open ? 'open' : ''} ${over === b.id || now === b.id ? 'over' : ''}`} aria-expanded={b.open ? undefined : b.id === now}><b>{b.name}</b><span>{b.note}</span></button></li>)}
      </ul>
      <div role="status">
        <AnimatePresence mode="wait">
          {one && (
            <motion.div key={one.id} className="soon" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.2 }}>
              <h2>{one.name}</h2><p>{one.soon}</p>
              <button type="button" className="main" onClick={() => enter(one)}>{one.button}</button>
              <button type="button" className="shut" aria-label="Close" onClick={() => looking.set('')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
