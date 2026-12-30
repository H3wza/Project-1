// The street outside. Each kind of idea has its own building. Pointing at one opens its door, and pressing it takes you there.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { go } from '../lib/nav';
import { BUILDINGS, looking, pointing, type Building } from '../lib/places';
import { setAnswers } from '../lib/session';
import { pick, place, stage, watchTags } from '../lib/stage';

export function Street() {
  const now = looking.use(), over = pointing.use(), here = place.use(), mode = stage.use(), list = useRef<HTMLUListElement>(null), one = BUILDINGS.find(b => b.id === now);
  useEffect(() => watchTags(at => { for (const li of (list.current?.children ?? []) as HTMLCollectionOf<HTMLElement>) { const p = at[li.dataset.id!]; if (p) { const half = li.offsetWidth / 2 + 8; li.style.setProperty('--x', `${Math.max(half, Math.min(innerWidth - half, p[0])).toFixed(1)}px`); li.style.setProperty('--y', `${p[1].toFixed(1)}px`); } } }), [mode]);
  useEffect(() => { const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') looking.set(''); }; addEventListener('keydown', esc); return () => { removeEventListener('keydown', esc); looking.set(''); pointing.set(''); }; }, []);
  // The building answers what they want to make, so the form does not ask again.
  const enter = (b: Building) => { if (!b.want) { go('mine'); return; } setAnswers({ want: b.want }); go('start'); };
  // With a mouse, pointing has already opened the door, so one press goes in. By touch, the first press opens the door and the second goes in.
  const press = (b: Building | undefined, touch: boolean) => { if (b?.open && (!touch || b.id === now)) enter(b); else looking.set(!b || (b.id === now && !b.open) ? '' : b.id); };
  const under = (e: React.MouseEvent) => { const t = e.target as Element, tag = t.closest<HTMLElement>('.places li')?.dataset.id; return tag ?? (t.closest('.soon') ? undefined : pick(e.clientX, e.clientY) ?? ''); };
  return (
    <main className={`street ${here === 'street' ? 'here' : ''} ${over ? 'over-building' : ''} ${one ? 'picked' : ''}`} style={{ cursor: over ? 'pointer' : undefined }}
      onClick={e => { const id = under(e), how = (e.nativeEvent as PointerEvent).pointerType; if (id !== undefined) press(BUILDINGS.find(b => b.id === id), how === 'touch' || how === 'pen'); }}
      onPointerMove={e => { if (e.pointerType === 'mouse') pointing.set((under(e) ?? '') as Building['id']); }} onPointerLeave={() => pointing.set('')}>
      <div className="say"><h1 tabIndex={-1}>What do you want to make?</h1><p>Pick a building.</p></div>
      <ul ref={list} className="places" onFocus={e => { if (e.target.matches(':focus-visible')) pointing.set((e.target.closest('li')?.dataset.id ?? '') as Building['id']); }} onBlur={() => pointing.set('')}>
        {BUILDINGS.map(b => <li key={b.id} data-id={b.id}><button type="button" className={`${b.open ? 'open' : ''} ${over === b.id || now === b.id ? 'over' : ''}`} aria-expanded={b.open ? undefined : b.id === now}><b>{b.name}</b><span>{b.note}</span></button></li>)}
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
