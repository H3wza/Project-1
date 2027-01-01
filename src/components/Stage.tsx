import { useEffect, useMemo, useRef, useState } from 'react';
import { BLANK } from '../lib/art';
import { route, spot } from '../lib/nav';
import { party } from '../lib/party';
import { useAlbum, usePhotos } from '../lib/photos';
import { pictures } from '../lib/pictures';
import { RANKS, rankOf } from '../lib/points';
import { answerOf, OPEN, partsIn, ROOMS } from '../rooms';
import { session } from '../lib/session';
import { madeOf, shelf, totalOf, waitingOf } from '../lib/shelf';
import { aside, den, glance, looking, pointing } from '../lib/places';
import { aim, aimArcade, aimMuseum, aimRoom, aimSide, aimSky, aimStreet, attempt, look as openDoor, place, raise, rebuilt, setDark, setDrift, setLight, stage, tell, tellMuseum, tellRoom } from '../lib/stage';
import { disk } from '../lib/store';
import { look } from '../lib/theme';
import { HALL, SIDE, SKY, TOWN } from '../lib/town';
import { infoOf } from '../games/list';
import { wall as shelfWall } from '../lib/arcade';
import { ARCADE_DRAWN } from '../rooms/arcade-drawn';
import { niceDay } from '../lib/days';
import { facing, hardest, onShow, started } from '../lib/museum';
import { Room } from './Room';

const night = matchMedia('(prefers-color-scheme:dark)');

const town = { __html: TOWN }, sky = { __html: SKY }, hall = { __html: HALL }, side = { __html: SIDE }, den2 = { __html: ARCADE_DRAWN };

/** The place behind every page. It stays while pages change, and its camera moves instead. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null), mode = stage.use(), tries = attempt.use(), at = route.use(), { view } = at, { items } = shelf.use(), shade = look.use(), stop = looking.use(), over = pointing.use(), beside = aside.use(), room = den.use(), peek = glance.use(), shown = place.use(), games = shelfWall.use(), frame = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(false);
  const done = madeOf(items), made = done.slice(0, 7), photos = usePhotos(made.map(p => p.made!.photo)), points = totalOf(items), rank = rankOf(points), parts = OPEN.map(id => partsIn(id, done)), grown = parts.join(), again = rebuilt.use(), { answers } = session.use(), told = OPEN.map(id => answerOf(id, answers)), said = told.join();
  const inside = spot(at) === 'museum', near = facing.use(), show = onShow(done), album = useAlbum(show.map(p => p.made!.photo)), shots = album.urls, bench = started(waitingOf(items)).slice(0, 2);
  useEffect(() => { void raise(canvas.current!); }, [tries]);
  const drawn = useMemo(() => OPEN.map((id, i) => ({ id, html: { __html: ROOMS[id].drawn(parts[i]) } })), [grown]); // eslint-disable-line react-hooks/exhaustive-deps
  const [under, setUnder] = useState(false); // the drawn scene stays under the 3D until that has faded in
  useEffect(() => { if (mode === 'flat') { setUnder(true); return; } if (mode !== 'on') return; const t = setTimeout(() => setUnder(false), 1300); return () => clearTimeout(t); }, [mode]);
  useEffect(() => { if (shown === 'lodge') setSeen(true); }, [shown]); // the drawn lodge is not even put on the page before someone goes in
  useEffect(() => { if (shown && shown !== 'street') aside.set(false); }, [shown]); // you always come back to the street itself
  useEffect(() => { document.body.dataset.stage = mode; }, [mode]);

  useEffect(() => { // where the camera goes, from the page and how far down it you are
    const put = () => {
      if (view === 'street') { setDrift(0); if (beside) aimSide(peek ? 'street' : over || 'side', peek ? 0.07 : over ? 0.19 : 0); else aimStreet(stop || (peek ? 'side' : over || 'street'), stop ? 1 : peek ? 0.07 : over ? 0.14 : 0); return; }
      if (view === 'arcade') { aimArcade(infoOf(at.id)?.wall ?? games); setDrift(0); return; }
      if (inside) { const i = show.findIndex(p => p.id === near); aimMuseum(view === 'plan' ? 'plan' : near === 'work' ? 'work' : i < 0 ? 'hall' : `p${i}`); setDrift(0); return; }
      if (view !== 'intro') { const to = (view === 'saved' ? 'ideas' : view) as 'start'; if (room === 'lodge') aim(to); else aimRoom(room, to); setDrift(0); return; }
      const [one, two] = document.querySelectorAll('.walk'), far = (el: Element | undefined) => (el ? Math.max(0, Math.min(1, (innerHeight * 0.92 - el.getBoundingClientRect().top) / (innerHeight * 0.85))) : 0), a = one ? Math.max(0, Math.min(1, (innerHeight * 0.94 - one.getBoundingClientRect().top) / (innerHeight * 1.08))) : 0, b = far(two);
      setDrift(0); if (b > 0) aimSky('among', 'deep', b); else aimSky('high', 'among', a);
      frame.current?.style.setProperty('--far', String(a + b));
    };
    put(); addEventListener('scroll', put, { passive: true }); addEventListener('resize', put);
    return () => { removeEventListener('scroll', put); removeEventListener('resize', put); };
  }, [view, stop, over, beside, peek, room, inside, near, show.length, games, at.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const id = view === 'street' ? over || stop : ''; openDoor(id); document.querySelectorAll<SVGElement>('.town .swing').forEach(d => d.classList.toggle('wide', d.dataset.id === id)); }, [view, stop, over]);
  useEffect(() => { const f = () => setDark(shade === 'dark' || (shade === 'system' && night.matches)); f(); night.addEventListener('change', f); return () => night.removeEventListener('change', f); }, [shade]);
  useEffect(() => { if (!party.get()) tell(r => r.rank(rank)); }, [rank, mode, again]); // a finished project waits, so My museum can show it

  useEffect(() => { let live = true; OPEN.forEach((id, i) => tellRoom(id, r => { if (live) r.parts(parts[i], Math.min(parts[i], disk.get(id === 'spark' ? 'robot' : 'seen-' + id, 0))); })); return () => { live = false; }; }, [grown, mode, again]); // eslint-disable-line react-hooks/exhaustive-deps -- new parts are put on the next time you are in that room
  useEffect(() => { let live = true; OPEN.forEach((id, i) => tellRoom(id, r => { if (live) r.choose(told[i]); })); return () => { live = false; }; }, [said, mode, again]); // eslint-disable-line react-hooks/exhaustive-deps

  const key = made.map((p, i) => p.id + (p.pic?.length ?? 0) + (p.made!.photo ? photos[i] || 'wait' : '')).join('|');
  useEffect(() => { // finished projects hang on the walls
    let live = true;
    void (async () => {
      const all = await pictures(made, photos, () => live);
      if (live) tell(r => r.frames(all.filter(x => x !== null)));
    })();
    return () => { live = false; };
  }, [key, mode, again]); // eslint-disable-line react-hooks/exhaustive-deps

  // The museum: once the room has been built, everything goes on show, so it is ready before you come in.
  const shownKey = [...show.map((p, i) => p.id + p.title + p.made!.on + p.made!.points + (p.pic?.length ?? 0) + (p.made!.photo ? shots[i] || 'wait' : '')), 'bench', ...bench.map(p => p.id + (p.pic?.length ?? 0))].join('|'), shares = RANKS[rank + 1] ? (points - RANKS[rank].at) / (RANKS[rank + 1].at - RANKS[rank].at) : 1;
  useEffect(() => { let live = true; tellMuseum(m => { if (live) m.level(`Level ${rank + 1}: ${RANKS[rank].name}`, points, shares); }); return () => { live = false; }; }, [rank, points, shares, mode, again]);
  useEffect(() => {
    if (!album.ready) return; let live = true; const best = hardest(done);
    tellMuseum(m => { if (live) void pictures(show, shots, () => live).then(all => { if (live) void m.show(show.map((p, i) => ({ id: p.id, title: p.title, day: niceDay(p.made!.on), picture: all[i], pic: p.pic || BLANK, best: p.id === best, fresh: p.id === party.get() })), bench.map(p => ({ id: p.id, pic: p.pic || BLANK }))); }); });
    return () => { live = false; };
  }, [shownKey, mode, album.ready, again]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!inside) facing.set(''); }, [inside]);

  return (<>
    <div ref={frame} className={`stage ${view === 'intro' || view === 'street' ? 'open-air' : ''} ${view === 'intro' ? 'first' : ''}`} aria-hidden="true">
      {(mode === 'flat' || under) && <>{seen && <Room box="0 0 1200 700" />}<div className={`whole ${beside ? 'beside' : ''}`}><div className={`town ${shown === 'street' ? 'on' : ''}`} dangerouslySetInnerHTML={town} /><div className={`town side ${shown === 'street' ? 'on' : ''}`} dangerouslySetInnerHTML={side} /></div><div className={`town museum-hall ${shown === 'museum' ? 'on' : ''}`} dangerouslySetInnerHTML={hall} /><div className={`town museum-hall ${shown === 'arcade' ? 'on' : ''}`} dangerouslySetInnerHTML={den2} />{drawn.map(d => <div key={d.id} className={`town museum-hall ${shown === d.id ? 'on' : ''}`} dangerouslySetInnerHTML={d.html} />)}<div className={`heights ${view === 'intro' ? 'on' : ''}`} dangerouslySetInnerHTML={sky} /></>}
      {(mode !== 'flat' || tries > 0) && <canvas key={tries} ref={canvas} className={mode} />}
    </div>
    <div ref={setLight} className="firelight" aria-hidden="true" /></>
  );
}
