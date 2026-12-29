import { useEffect, useRef } from 'react';

/** The same fade for the whole page: content melts away at the top and bottom of the screen as you scroll. */
export function PageFade() {
  const top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const set = () => {
      const left = document.documentElement.scrollHeight - innerHeight - scrollY;
      top.current!.style.opacity = String(Math.max(0, Math.min(1, (scrollY - 60) / 80)));
      bottom.current!.style.opacity = String(Math.max(0, Math.min(1, (left - 60) / 120)));
    };
    set(); addEventListener('scroll', set, { passive: true });
    const watch = new ResizeObserver(set); watch.observe(document.body);
    return () => { removeEventListener('scroll', set); watch.disconnect(); };
  }, []);
  return <div aria-hidden="true"><div ref={top} className="fade-edge up" /><div ref={bottom} className="fade-edge down" /></div>;
}
