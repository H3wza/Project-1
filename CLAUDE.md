# What2Make: code map

Read this first, then open only the files you need. Where it differs from the code, trust the code.
If you move something listed here, update its line. Keep this file short, because every thread reads it.

Stack: React 19, TypeScript, Vite, three.js. No picture or sound files: everything is drawn or made in code (only `public/share.jpg`, for links in chats, is a picture). The two fonts are in `src/fonts/`.

## Places

| Place | Page | 3D inside | Outside | Texts, colours, sounds |
|---|---|---|---|---|
| Intro (opening screen, then clouds) | `pages/Intro.tsx` | `three/idea.ts` (the wire bulb), `three/sky.ts` | | |
| Street | `pages/Street.tsx` | `three/street.ts`, `weather.ts`, `lib/season.ts` | | `lib/places.ts` (buildings) |
| Lodge (any idea) | `pages/Start.tsx` | `three/lodge.ts` (light, fire), `furnish.ts` (objects) | `street.ts` | |
| The Spark Shop, `spark` (electronics) | `Start.tsx` | `three/spark.ts`, `robots.ts` | `street.ts` | `rooms/spark.ts` |
| The Workshop, `wood` (useful things) | `Start.tsx` | `three/workshop.ts`, `three/wood/` | `three/fronts/wood.ts`, `woodcogs.ts` | `rooms/wood.ts` |
| The Art Studio, `art` (decorations) | `Start.tsx` | `three/studio.ts`, `cat.ts`, `landscape.ts`, `paint.ts` | `three/fronts/art.ts` | `rooms/art.ts` |
| The Ribbon Room, `ribbon` (gifts) | `Start.tsx` | `three/ribbon.ts`, `teddy.ts`, `train.ts`, `bow.ts`, `papers.ts` | `three/fronts/ribbon.ts` | `rooms/ribbon.ts` |
| Secret arcade, `arcade` (red door on the far left, locked until you have the key) | `pages/Arcade.tsx`, `components/Cabinet.tsx` (one game) | `three/arcade.ts` | `street.ts` (`den`) | `lib/arcade.ts` (scores), `games/` |
| Museum (My museum) | `pages/Mine.tsx` | `three/museum.ts`, `lib/museum.ts` (what is on show) | `street.ts` | |

Paths are inside `src/`. The Workshop and The Art Studio share `three/room.ts`. To add a room, read `src/rooms/README.md`.
Devices without 3D get drawings: `lib/town.ts` (street), `lib/scene.ts` (lodge), `rooms/*-drawn.ts` (rooms, arcade).

## Everything else

- **Pages and moving between them:** `App.tsx`, `lib/nav.ts` (`go`, `route`; `spot` says which place a page is in).
- **Main menu** (Street, Saved ideas, My museum): `components/Tabs.tsx`. The "which room?" question: `Ask.tsx`. Icons: `icons.tsx`.
- **Light, Dark, Auto:** `components/ThemeMenu.tsx`, `lib/theme.ts`. Sound: `SoundToggle.tsx`, `lib/sound.ts`.
- **Colours and door glow:** `rooms/colours.ts` holds street and menus (`PLAIN`), lodge and museum; the other rooms keep theirs in `rooms/<id>.ts`. `lib/colours.ts` puts them on the page. Each colour is a pair: light, dark.
- **Camera:** `three/engine.ts` moves it and walks through doors. Each place's `SPOTS`, near the top of its 3D file, say where it stands. Dragging to look around: `three/gaze.ts`, only where a place sets `turns` (the museum). Pages talk to the 3D through `lib/stage.ts` and `components/Stage.tsx`.
- **Games:** `games/list.ts` lists all 15. Each one is a file in `games/classic`, `modern` or `ours`, drawn on 360x480. `kit.ts` is what a game gets, `runner.ts` passes on keys and touch, `sounds.ts` and `art.ts` hold sounds and pixel pictures. `tests/games.test.ts` plays them all.
- **Easter eggs:** `lib/eggs.ts` (what each one says, how often to poke), `components/Eggs.tsx` (what crosses the screen). The cat in The Art Studio has the key of the red door.
- **Speed:** `three/bake.ts` (light worked out once), `keep` and `pace` in `engine.ts`.
- **Ideas:** `pages/Ideas.tsx`, `lib/session.ts` (answers, asking), `lib/ai.ts` (Claude or server), `shared/prompts.ts`, `api/claude.ts` (server), `lib/ready/<room>/*.json` (ready-made ideas for when there is no AI, picked by `lib/examples.ts`, which fetches one room at a time; a new file in a room's folder is found by itself. `want` is `elec` in `spark`, `useful` in `wood`, `decor` in `art`, `craft` with `"gift":true` in `ribbon`, and `craft` or `mend` (a repair, shown after "Mend something") in `lodge`).
- **One idea and its steps:** `pages/Plan.tsx`; finishing it: `DoneDialog.tsx`, `lib/points.ts`; picture to share: `ShareDialog.tsx`, `lib/share.ts`.
- **Making mode** (one big step at a time): `components/Making.tsx`, with the timer and reading aloud in `lib/making.ts`, `TimerAlert.tsx`, `lib/waits.ts`. Its Help button: `lib/tips.ts` (swaps and fixes without AI), then Claude.
- **Live ideas on our own website:** `lib/puter.ts` (the visitor's own free Puter account pays, so no key is needed), `components/SignIn.tsx` (the window that explains Puter before its script is loaded, the sign-in in a new tab, and the line with costs that shows with `?test` in the address). Never runs inside Claude.
- **Photo of my things:** `components/Snap.tsx`, `lib/look.ts`.
- **Same projects on every device:** `lib/sync.ts` (talks to the Claude account), `lib/merge.ts` (joins two lists, loses nothing), `SyncLine.tsx`. Only the app's owner has it. Anyone else keeps projects in the browser.
- **Small windows and messages:** `Popup.tsx` (any window over the page), `Notices.tsx` (undo, "When will you make it?", the reminder; days in `lib/plans.ts`).
- **When Claude blocks something:** `lib/files.ts` copies text and saves files. Without live ideas: `AskYourself.tsx`. Backup as text: `TextBackup.tsx`.
- **Saved ideas and projects:** `lib/shelf.ts` (kept in the browser), `pages/Saved.tsx`, `lib/photos.ts`, `lib/backup.ts`. `roomOf` in `rooms/index.ts` picks an idea's room.
- **Legal pages and your data** (the "i" at the top, or an address such as `#privacy`): `lib/info.ts` (names), `components/Info.tsx` (window), `Papers.tsx` (the texts, which must match what the app really does), `YourData.tsx` and `lib/reset.ts` (deleting). Who runs the app is in `shared/brand.ts`. While that is empty, the pages say "Draft". Never name the arcade there.
- **Safety of ideas:** `lib/safety.ts` adds warnings that an idea forgot, and `tooDangerous` drops live and pasted ideas that could badly hurt someone.
- **Website settings:** `vercel.json` (security headers; the hash in it belongs to the small script in `index.html`, and `tests/launch.test.ts` checks it), `public/` (robots, sitemap, 404). `licenses.txt` is made by the build (`vite.config.ts`).
- **Slow or broken:** `components/Loading.tsx` and `.opening` in `index.html` (words while something loads), `Rescue.tsx` (a page that breaks), `lib/whole.ts` (damaged saved data).
- **Styles:** all in `styles/app.css`. **App name:** `shared/brand.ts`.

## Check

`npm install` once, `npm test` (logic, colour contrast), `npm run build` (types, then `dist/`), `npm run dev` to look.
Only the intro scrolls. Check changed pages at 360x600 and 1366x625, light and dark. `?season=winter&weather=rain` forces the weather.

## Publish live

- The live app is the public artifact [What2Make](https://claude.ai/artifact/CuYzn7Eq3gRURq7tWCTNWm). Update that one, never make a new one, and only when the user wants the change live.
- Run `npm run build` and publish everything in `dist/` except `404.html`, `robots.txt` and `sitemap.xml`, with the title What2Make, removing old `assets/` files that the new build no longer has. Saved projects live in visitors' browsers, so never rename storage keys (`lib/store.ts`).
- The live page must declare these capabilities before the new files go live: `downloads: {}`, `sample: {"images": true}`, `db: {}`, `user: {}`. Without the last three, the photo button and the sync stay hidden and the rest works.
- The live `index.html` has a `claude:search` description that the repository does not. Read the live page first and carry it over.
- `/mnt/project-files/what2make/live-build/` is an older build than the live one. Do not publish from it.
- Start from the repository's default branch and merge back through a pull request.
