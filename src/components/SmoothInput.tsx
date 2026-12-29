// Adapted from Skiper UI, skiper106 "Smooth caret input" (free version, https://skiper-ui.com). The tuning panel and password mode are removed.
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { useCallback, useEffect, useRef, type ComponentPropsWithoutRef } from 'react';

type Props = Omit<ComponentPropsWithoutRef<'input'>, 'value' | 'type'> & { value: string };

export function SmoothInput({ value, onBlur, ...props }: Props) {
  const x = useMotionValue(0), opacity = useMotionValue(0);
  const input = useRef<HTMLInputElement>(null), ruler = useRef<HTMLSpanElement>(null);
  const calm = useReducedMotion();
  const caretX = useSpring(x, calm ? { stiffness: 10000, damping: 100, mass: 0.1 } : { stiffness: 500, damping: 30, mass: 0.5 });

  const place = useCallback(() => {
    const el = input.current, span = ruler.current;
    if (!el || !span || document.activeElement !== el) return;
    const css = getComputedStyle(el), left = parseFloat(css.paddingLeft) || 0, right = parseFloat(css.paddingRight) || 0;
    span.style.font = css.font; span.style.letterSpacing = css.letterSpacing;
    const a = el.selectionStart ?? 0, b = el.selectionEnd ?? 0;
    span.textContent = el.value.slice(0, a);
    const at = left + span.offsetWidth - el.scrollLeft;
    x.set(Math.min(at, el.clientWidth - right));
    opacity.set(a === b && at >= left - 1 && at <= el.clientWidth - right + 1 ? 1 : 0);
  }, [x, opacity]);

  useEffect(() => { place(); }, [value, place]);
  useEffect(() => {
    const el = input.current!;
    const soon = () => requestAnimationFrame(place);
    document.addEventListener('selectionchange', soon);
    el.addEventListener('scroll', place);
    void document.fonts.ready.then(place);
    const size = new ResizeObserver(place); size.observe(el);
    return () => { document.removeEventListener('selectionchange', soon); el.removeEventListener('scroll', place); size.disconnect(); };
  }, [place]);

  return (
    <div className="smooth">
      <input {...props} type="text" ref={input} value={value} onFocus={() => requestAnimationFrame(place)} onBlur={e => { opacity.set(0); onBlur?.(e); }} />
      <span ref={ruler} aria-hidden className="ruler" />
      <motion.i aria-hidden className="caret" style={{ x: caretX, opacity }} />
    </div>
  );
}
