import { useEffect, useRef, useState } from 'react';
import { BLANK, pictureUrl } from '../lib/art';
import { route } from '../lib/nav';
import { party } from '../lib/party';
import { usePhotos } from '../lib/photos';
import { rankOf } from '../lib/points';
import { madeOf, shelf, totalOf } from '../lib/shelf';
import { looking, pointing } from '../lib/places';
import { aim, aimSky, aimStreet, attempt, look as openDoor, models, place, raise, setDark, setDrift, setLight, stage, tell } from '../lib/stage';
import { look } from '../lib/theme';
import { SKY, TOWN } from '../lib/town';
import { Room } from './Room';

const night = matchMedia('(prefers-color-scheme:dark)');
const image = (src: string) => new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

const town = { __html: TOWN }, sky = { __html: SKY };
/** The place behind every page. It stays while pages change, and its camera moves instead. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null), mode = stage.use(), tries = attempt.use(), { view } = route.use(), { items } = shelf.use(), shade = look.use(), stop = looking.use(), over = pointing.use(), shown = place.use(), frame = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  const made = madeOf(items).slice(0, 7), photos = usePhotos(made.map(p => p.made!.photo)), rank = rankOf(totalOf(items));
  useEffect(() => { void raise(canvas.current!); }, [tries]);
  const [under, setUnder] = useState(false); // the drawn scene stays under the 3D until that has faded in
  useEffect(() => { if (mode === 'flat') { setUnder(true); return; } if (mode !== 'on') return; const t = setTimeout(() => setUnder(false), 1300); return () => clearTimeout(t); }, [mode]);
  useEffect(() => { if (shown === 'lodge') setSeen(true); }, [shown]); // the drawn lodge is not even put on the page before someone goes in
  useEffect(() => { document.body.dataset.stage = mode; }, [mode]);

  useEffect(() => { // where the camera goes, from the page and how far down it you are
    const put = () => {
      if (view === 'street') { setDrift(0); aimStreet(stop || over || 'street', stop ? 1 : over ? 0.14 : 0); return; }
      if (view !== 'intro') { aim(view); setDrift(Math.min(1, scrollY / 1100)); return; }
      const [one, two] = document.querySelectorAll('.walk'), far = (el: Element | undefined) => (el ? Math.max(0, Math.min(1, (innerHeight * 0.92 - el.getBoundingClientRect().top) / (innerHeight * 0.85))) : 0), a = one ? Math.max(0, Math.min(1, (innerHeight * 0.46 - one.getBoundingClientRect().top) / (innerHeight * 0.6))) : 0, b = far(two);
      setDrift(0); if (b > 0) aimSky('among', 'deep', b); else aimSky('high', 'among', a);
      frame.current?.style.setProperty('--far', String(a + b));
    };
    put(); addEventListener('scroll', put, { passive: true }); addEventListener('resize', put);
    return () => { removeEventListener('scroll', put); removeEventListener('resize', put); };
  }, [view, stop, over]);
  useEffect(() => { const id = view === 'street' ? over || stop : ''; openDoor(id); document.querySelectorAll<SVGElement>('.town .swing').forEach(d => d.classList.toggle('wide', d.dataset.id === id)); }, [view, stop, over]);
  useEffect(() => { const f = () => setDark(shade === 'dark' || (shade === 'system' && night.matches)); f(); night.addEventListener('change', f); return () => night.removeEventListener('change', f); }, [shade]);
  useEffect(() => { if (!party.get()) tell(r => r.rank(rank)); }, [rank, mode]); // a finished project waits, so My projects can show it

  const key = made.map((p, i) => p.id + (p.pic?.length ?? 0) + (p.made!.photo ? photos[i] || 'wait' : '')).join('|');
  useEffect(() => { // finished projects hang on the walls
    let live = true;
    void (async () => {
      const m = await models();
      const all = await Promise.all(made.map(async (p, i) => {
        if (photos[i]) return image(photos[i]);
        const c = document.createElement('canvas'); c.width = 640; c.height = 416;
        return m?.paint(c, { id: p.id, pic: p.pic || BLANK }) ? c : image(pictureUrl(p));
      }));
      if (live) tell(r => r.frames(all.filter(x => x !== null)));
    })();
    return () => { live = false; };
  }, [key, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  return (<>
    <div ref={frame} className={`stage ${view === 'intro' || view === 'street' ? 'open-air' : ''}`} aria-hidden="true">
      {(mode === 'flat' || under) && <>{seen && <Room box={view === 'mine' ? '500 0 700 700' : '0 0 1200 700'} />}<div className={`town ${shown === 'street' ? 'on' : ''}`} dangerouslySetInnerHTML={town} /><div className={`heights ${view === 'intro' ? 'on' : ''}`} dangerouslySetInnerHTML={sky} /></>}
      {(mode !== 'flat' || tries > 0) && <canvas key={tries} ref={canvas} className={mode} />}
    </div>
    <div ref={setLight} className="firelight" aria-hidden="true" /></>
  );
}
