// Text of any length that never scrolls. The browser flows it into columns as wide and as high as the box, and each column is a page to turn. The width in `columns` (app.css) is for Safari, which makes no columns from a count of 1 alone.
import { useLayoutEffect, useRef, useState } from 'react';
import { useSize, useTurn } from '../lib/size';
import { Flip } from './Flip';

const GAP = 40;
export function Leaves({ children, what = 'part', className = '' }: { children: React.ReactNode; what?: string; className?: string }) {
  const flow = useRef<HTMLDivElement>(null), [page, setPage] = useState(0), [{ pages, wide }, setFit] = useState({ pages: 1, wide: 0 }), at = Math.min(page, pages - 1);
  useSize();
  const turn = (n: number) => setPage(Math.max(0, Math.min(pages - 1, n))), box = useTurn<HTMLDivElement>(by => turn(at + by));
  const fit = () => { const el = flow.current; if (!el?.clientWidth) return; const w = el.clientWidth, n = Math.max(1, Math.round((el.scrollWidth + GAP) / (w + GAP))); setFit(was => (was.pages === n && was.wide === w ? was : { pages: n, wide: w })); };
  useLayoutEffect(fit); // the text may have changed
  useLayoutEffect(() => { const watch = new ResizeObserver(fit); watch.observe(flow.current!); void document.fonts?.ready.then(fit); return () => watch.disconnect(); }, []);
  /** Something on another page was reached with the keyboard, so turn to it. */
  const reach = (e: React.FocusEvent) => { const el = flow.current!, x = e.target.getBoundingClientRect().left - el.getBoundingClientRect().left; turn(Math.floor((x + 1) / (wide + GAP))); };
  return (
    <div className={`leaves ${className}`}>
      <div ref={box} className="leaf-box"><div ref={flow} className="leaf-flow" style={{ columnGap: GAP, transform: at ? `translateX(${-at * (wide + GAP)}px)` : undefined }} onFocus={reach}>{children}</div></div>
      <Flip page={at} pages={pages} onPage={turn} what={what} />
    </div>
  );
}
