// The street outside. Each kind of idea has its own building. Pointing at one opens its door, and pressing it takes you there.
// The museum is not on the street itself: a button turns the whole view round to it, and another one turns it back.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { MuseumIcon } from '../components/icons';
import { Surprise, turnHandle } from '../components/Surprise';
import { surprise } from '../lib/capsules';
import { go } from '../lib/nav';
import { aside, BUILDINGS, glance, looking, MUSEUM, pointing, type Building } from '../lib/places';
import { setAnswers } from '../lib/session';
import { outdoors } from '../lib/party';
import { act, outside, pick, place, stage, watchTags } from '../lib/stage';

/** The small things on the street that do something when you press them, for people who use the keyboard. */
const TOYS: [string, string][] = [['cat', 'Stroke the cat'], ['post', 'Send a paper plane'], ['cheer', 'Light up the sky']];

export function Street() {
  const now = looking.use(), over = pointing.use(), here = place.use(), peek = glance.use(), mode = stage.use(), beside = aside.use(), list = useRef<HTMLUListElement>(null), all = beside ? [MUSEUM] : BUILDINGS, one = all.find(b => b.id === now), [turned, setTurned] = useState(false), machine = now === 'machine' && !beside, [toy, setToy] = useState(false), [clear, setClear] = useState(false);
  // While a year is written in the sky, the words in front of it step aside.
  useEffect(() => { let t = 0; const off = outside.follow(() => { if (outside.get()?.[0] !== 'year') return; setClear(true); clearTimeout(t); t = window.setTimeout(() => setClear(false), 4800); }); return () => { off(); clearTimeout(t); }; }, []);
  useEffect(() => watchTags(at => { for (const li of (list.current?.children ?? []) as HTMLCollectionOf<HTMLElement>) { const p = at[li.dataset.id!]; if (p) { const half = li.offsetWidth / 2 + 8; li.style.setProperty('--x', `${Math.max(half, Math.min(innerWidth - half, p[0])).toFixed(1)}px`); li.style.setProperty('--y', `${p[1].toFixed(1)}px`); } } }), [mode, beside]);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (looking.get()) looking.set(''); else if (aside.get()) turn(false); } }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); looking.set(''); pointing.set(''); glance.set(false); }; }, []);
  // Something was finished, so the town celebrates when you come outside.
  const party = outdoors.use(); useEffect(() => { if (!party || here !== 'street' || mode !== 'on' || beside || machine) return; const t = setTimeout(() => { outdoors.set(false); act('cheer'); }, 1300); return () => clearTimeout(t); }, [party, here, mode, beside, machine]);
  /** Turns the view to the museum, or back to the street. */
  const turn = (on: boolean) => { looking.set(''); pointing.set(''); glance.set(false); setTurned(true); aside.set(on); };
  const swing = useRef<HTMLButtonElement>(null); useEffect(() => { if (turned) { swing.current?.focus({ preventScroll: true }); glance.set(false); } }, [beside, turned]);
  // The building answers what they want to make, so the form does not ask again.
  const enter = (b: Building) => { if (!b.want) { go('mine'); return; } setAnswers({ want: b.want }); go('start'); };
  // With a mouse, pointing has already opened the door, so one press goes in. By touch, the first press opens the door and the second goes in. The museum needs only one, because you have already turned to it.
  const press = (b: Building | undefined, touch: boolean) => { if (b?.open && (!touch || b.id === now || b === MUSEUM)) enter(b); else looking.set(!b || (b.id === now && !b.open) ? '' : b.id); };
  const under = (e: React.MouseEvent) => { const t = e.target as Element, tag = t.closest<HTMLElement>('.places li')?.dataset.id; return tag ?? (t.closest('.soon,.swing-round,.surprise,.toys') ? undefined : pick(e.clientX, e.clientY) ?? ''); };
  return (
    <main className={`street ${here === 'street' ? 'here' : ''} ${over ? 'over-building' : ''} ${one ? 'picked' : ''} ${beside ? 'beside' : ''} ${turned ? 'turned' : ''} ${machine ? 'at-machine' : ''} ${clear ? 'clear' : ''}`} style={{ cursor: over || peek || toy ? 'pointer' : undefined }}
      onClick={e => { const id = under(e), how = (e.nativeEvent as PointerEvent).pointerType; if (machine) { if (id === 'machine' && !surprise.get()) void turnHandle(); return; } if (id === 'sign') turn(true); else if (id === 'machine') looking.set('machine'); else if (id && act(id)) looking.set(''); else if (id === '' && !now && act('sky', { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 })) return; else if (id !== undefined) press(all.find(b => b.id === id), how === 'touch' || how === 'pen'); }}
      onPointerMove={e => { if (e.pointerType !== 'mouse') return; const id = under(e) ?? '', sign = id === 'sign' || !!(e.target as Element).closest('.swing-round'); glance.set(sign && !machine); setToy(!beside && (['cat', 'post', 'snowman', 'snowboy'].includes(id) || (machine && id === 'machine'))); pointing.set(!machine && (all.some(b => b.id === id) || (id === 'machine' && !beside)) ? id as Building['id'] : ''); }} onPointerLeave={() => { pointing.set(''); glance.set(false); }}>
      <div className="say" key={beside ? 'side' : 'street'}>{beside ? <><h1 tabIndex={-1}>Your museum</h1><p>Everything you have made is inside.</p></> : <><h1 tabIndex={-1}>What do you want to make?</h1><p>Pick a building, or press the sky.</p></>}</div>
      <AnimatePresence initial={false}>
        {here === 'street' && !machine && <motion.button key={beside ? 'back' : 'museum'} ref={swing} type="button" className={`swing-round ${beside ? 'left' : 'right'}`} aria-label={beside ? 'Turn back to the street' : 'Turn to the museum'} onClick={() => turn(!beside)}
          initial={{ opacity: 0, x: beside ? -60 : 60 }} animate={{ opacity: 1, x: 0, transition: { delay: turned ? 0.95 : 0.6, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] } }} exit={{ opacity: 0, x: beside ? 160 : -160, transition: { duration: 0.4, ease: 'easeIn' } }}
          onFocus={e => { if (e.target.matches(':focus-visible')) glance.set(true); }} onBlur={() => glance.set(false)}>
          {!beside && <MuseumIcon />}<span><b>{beside ? 'Street' : 'Museum'}</b><small>{beside ? 'Turn back' : 'My projects'}</small></span><svg className="arrow" viewBox="0 0 24 24" aria-hidden="true"><path d={beside ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} /></svg>
        </motion.button>}
      </AnimatePresence>
      <ul key={beside ? 'one' : 'all'} ref={list} className="places" onFocus={e => { if (e.target.matches(':focus-visible')) pointing.set((e.target.closest('li')?.dataset.id ?? '') as Building['id']); }} onBlur={() => pointing.set('')}>
        {all.map(b => <li key={b.id} data-id={b.id}><button type="button" className={`${b.open ? 'open' : ''} ${over === b.id || now === b.id ? 'over' : ''}`} aria-expanded={b.open ? undefined : b.id === now}><b>{b.name}</b><span>{b.note}</span></button></li>)}
        {!beside && <li data-id="machine"><button type="button" className={`open ${over === 'machine' ? 'over' : ''}`} onClick={e => { e.stopPropagation(); looking.set('machine'); }}><b>Surprise me</b></button></li>}
      </ul>
      {!beside && !machine && stage.get() === 'on' && <p className="toys">{TOYS.map(([id, label]) => <button key={id} type="button" onClick={e => { e.stopPropagation(); act(id); }}>{label}</button>)}</p>}
      <AnimatePresence>{machine && <motion.div key="machine" exit={{ opacity: 0, transition: { duration: 0.2 } }}><Surprise /></motion.div>}</AnimatePresence>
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
