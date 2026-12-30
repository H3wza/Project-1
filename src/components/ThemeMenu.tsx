// Light, Dark or Auto. The three choices flow out of the button like drops, and flow back into it.
// Our own code, after the idea of Skiper UI's paid skiper46, "Nextjs gooey menu". The drops are blurred together and then made sharp again, which joins those that are close.
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { look, setLook, type Look } from '../lib/theme';
import { calm } from '../lib/nav';

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const Icon = ({ of }: { of: Look }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...line}>
    {of === 'light' && <><circle cx="12" cy="12" r="4.200" fill="currentColor" /><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400" /></>}
    {of === 'dark' && <path fill="currentColor" d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z" />}
    {of === 'system' && <><circle cx="12" cy="12" r="8.500" /><path d="M12 3.500a8.500 8.500 0 0 1 0 17z" fill="currentColor" /></>}
  </svg>
);
const CHOICES: { of: Look; name: string; more?: string }[] = [{ of: 'light', name: 'Light' }, { of: 'dark', name: 'Dark' }, { of: 'system', name: 'Auto', more: 'like your device' }];
/** How far apart the drops come to rest, and how wide they are. */
const STEP = 55, WIDE = 164;
const jelly = (i: number) => ({ type: 'spring', stiffness: 380, damping: 24, delay: i * 0.05 }) as const, back = (i: number) => ({ duration: 0.24, ease: [0.5, 0, 0.7, 0.4], delay: (2 - i) * 0.035 }) as const;

export function ThemeMenu() {
  const now = look.use(), [open, setOpen] = useState(false), at = CHOICES.findIndex(c => c.of === now), goo = useId().replace(/[^\w-]/g, ''), button = useRef<HTMLButtonElement>(null), list = useRef<HTMLUListElement>(null), wait = useRef(0), [from, setFrom] = useState(44);
  const shut = (focus = true) => { clearTimeout(wait.current); setOpen(false); if (focus) button.current?.focus({ preventScroll: true }); };
  useEffect(() => () => clearTimeout(wait.current), []);
  useLayoutEffect(() => { if (open) list.current?.querySelector<HTMLElement>('[aria-checked=true]')?.focus({ preventScroll: true }); }, [open]);
  const choose = (to: Look) => { setLook(to); clearTimeout(wait.current); wait.current = window.setTimeout(shut, calm.matches ? 0 : 480); }; // stays a moment, so you see the highlight arrive
  const keys = (e: React.KeyboardEvent) => {
    const all = [...(list.current?.querySelectorAll<HTMLElement>('button') ?? [])], i = all.indexOf(document.activeElement as HTMLElement), to = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? 2 : null;
    if (e.key === 'Tab') shut(false); else if (e.key === 'Escape') { e.stopPropagation(); shut(); } else if (to !== null) { e.preventDefault(); e.stopPropagation(); all[(to + 3) % 3]?.focus(); }
  };
  const drop = (i: number) => ({ initial: { y: 0, width: from }, animate: { y: (i + 1) * STEP, width: WIDE, transition: jelly(i) }, exit: { y: 0, width: from, transition: back(i) } });
  return (
    <div className="theme">
      <AnimatePresence>{open && <motion.div key="goo" className="theme-goo" aria-hidden="true" style={{ filter: `url(#${goo})` }} exit={{ opacity: 1, transition: { duration: 0.32 } }}>
        <svg width="0" height="0"><filter id={goo} x="-20%" y="-10%" width="140%" height="120%" colorInterpolationFilters="sRGB"><feGaussianBlur stdDeviation="6" /><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 24 -12" /></filter></svg>
        <span style={{ width: from }} />{CHOICES.map((c, i) => <motion.span key={c.of} {...drop(i)} />)}
      </motion.div>}</AnimatePresence>
      <button ref={button} type="button" className={`look ${open ? 'open' : ''}`} aria-haspopup="menu" aria-expanded={open} aria-label={`Light or dark mode: ${CHOICES[at].name}`} onClick={() => { if (open) { shut(); return; } setFrom(button.current!.offsetWidth); setOpen(true); }}>
        <span className="look-icon"><AnimatePresence initial={false} mode="popLayout"><motion.span key={now} initial={{ rotate: -120, scale: 0.3, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} exit={{ rotate: 120, scale: 0.3, opacity: 0 }} transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}><Icon of={now} /></motion.span></AnimatePresence></span>
        <span className="look-word">{CHOICES[at].name}</span>
        <svg className="look-arrow" viewBox="0 0 24 24" aria-hidden="true" {...line} strokeWidth={2.6}><path d="m6 9.500 6 6 6-6" /></svg>
      </button>
      <AnimatePresence>{open && <motion.div key="menu" className="theme-menu" exit={{ opacity: 0, transition: { duration: 0.16 } }}>
        <div className="theme-catch" onClick={() => shut()} />
        <ul ref={list} role="menu" aria-label="Light or dark mode" onKeyDown={keys}>
          <motion.li role="presentation" aria-hidden="true" className="theme-at" initial={{ y: (at + 1) * STEP, opacity: 0, scale: 0.7 }} animate={{ y: (at + 1) * STEP, opacity: 1, scale: 1 }} transition={{ y: { type: 'spring', stiffness: 420, damping: 30 }, default: { delay: 0.16, duration: 0.2 } }} />
          {CHOICES.map((c, i) => <motion.li key={c.of} role="none" initial={{ y: 0, opacity: 0 }} animate={{ y: (i + 1) * STEP, opacity: 1, transition: { ...jelly(i), opacity: { duration: 0.16, delay: 0.08 + i * 0.05 } } }}>
            <button type="button" role="menuitemradio" aria-checked={c.of === now} tabIndex={c.of === now ? 0 : -1} onClick={() => choose(c.of)}><Icon of={c.of} /><span><b>{c.name}</b>{c.more && <small>{c.more}</small>}</span></button>
          </motion.li>)}
        </ul>
      </motion.div>}</AnimatePresence>
    </div>
  );
}
