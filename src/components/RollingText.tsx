// Our own rolling text: letters turn over one after another, like a split-flap sign.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

const ease = [0.2, 0.8, 0.2, 1] as const;
const Letters = ({ text }: { text: string }) => [...text].map((c, i) => (
  <motion.span key={i} className="roll-c" transition={{ duration: 0.5, delay: i * 0.028, ease }}
    initial={{ y: '105%', rotateX: -80, opacity: 0 }} animate={{ y: 0, rotateX: 0, opacity: 1 }} exit={{ y: '-105%', rotateX: 80, opacity: 0 }}>{c === ' ' ? '\u00a0' : c}</motion.span>
));

/** A headline line that rolls through its words once and rests on the last. Pointing at it or tapping it rolls again. */
export function RollingText({ words }: { words: string[] }) {
  const calm = useReducedMotion();
  const [at, setAt] = useState(0);
  const end = words.length - 1, now = calm ? end : at;
  useEffect(() => {
    if (calm || at >= end) return;
    const t = setTimeout(() => setAt(at + 1), at ? 1700 : 2400);
    return () => clearTimeout(t);
  }, [at, end, calm]);
  const again = () => { if (at === end) setAt(0); };
  return (
    <>
      <span className="sr">{words[end]}</span>
      <span className="roll" aria-hidden="true" onPointerEnter={again} onClick={again}>
        <AnimatePresence initial={false} mode="popLayout"><motion.span key={now} className="roll-word"><Letters text={words[now]} /></motion.span></AnimatePresence>
      </span>
    </>
  );
}

/** A page title whose letters roll into place when the page opens. */
export function RollTitle({ children }: { children: string }) {
  const calm = useReducedMotion();
  return <h1 tabIndex={-1} aria-label={children}><span className="roll fit" aria-hidden="true" key={children}>{calm ? children : <Letters text={children} />}</span></h1>;
}
