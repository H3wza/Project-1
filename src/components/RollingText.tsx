// Our own rolling headline word: each letter turns over like a split-flap sign. It plays through once, then rests on the last one.
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

export function RollingText({ words }: { words: string[] }) {
  const calm = useReducedMotion();
  const [at, setAt] = useState(0);
  const end = words.length - 1, now = calm ? end : at;
  useEffect(() => {
    if (calm || at >= end) return;
    const t = setTimeout(() => setAt(at + 1), at ? 1500 : 2400);
    return () => clearTimeout(t);
  }, [at, end, calm]);
  return (
    <>
      <span className="sr">{words[end]}</span>
      <span className="roll" aria-hidden="true">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={now} className="roll-word">
            {[...words[now]].map((c, i) => (
              <motion.span key={i} className="roll-c" transition={{ duration: 0.42, delay: i * 0.022, ease: [0.2, 0.8, 0.2, 1] }}
                initial={{ y: '105%', rotateX: -70, opacity: 0 }} animate={{ y: 0, rotateX: 0, opacity: 1 }} exit={{ y: '-105%', rotateX: 70, opacity: 0 }}>{c === ' ' ? '\u00a0' : c}</motion.span>
            ))}
          </motion.span>
        </AnimatePresence>
      </span>
    </>
  );
}
