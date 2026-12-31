# What2Make: code map

Read this first, then open only the files you need. `README.md` explains the why; where the two differ, trust the code.
If you move something listed here, update its line. Keep this file short, because every thread reads it.

This branch is a playful copy of the real app, fully redesigned with liquid glass. The real app looks different: see the repository's default branch.
Stack: React 19, TypeScript, Vite, three.js. No picture or sound files: everything is drawn or made in code.

## Map (paths inside `src/`)

| Page | File |
|---|---|
| Intro, the only page that scrolls | `pages/Intro.tsx` |
| Home: one big object, the five kinds, Surprise me | `pages/Home.tsx`, `lib/picked.ts` (kind on show), `lib/capsules.ts` (which surprise) |
| Questions, then ideas | `pages/Start.tsx`, `pages/Ideas.tsx`, `components/IdeaCard.tsx` |
| One idea, and making it step by step | `pages/Plan.tsx`, `components/Making.tsx`, `lib/making.ts`, `lib/waits.ts`; finishing: `DoneDialog.tsx`, `lib/points.ts` |
| Saved ideas, My projects | `pages/Saved.tsx`, `pages/Mine.tsx`, `lib/shelf.ts`, `lib/photos.ts`, `lib/backup.ts` |

- **The five kinds** (names, colours, own question): `areas.ts`. Each colour is a pair: light, dark. `PLAIN` is home and saved ideas, `HALL` is My projects.
- **3D world:** `world/world.ts` (moves everything), `world/shaders.ts` (light, bubbles, glass), `world/things.ts` (objects, and the beads they burst into), `world/solid.ts` (drawing to model). It starts in `components/World.tsx`.
- **A bubble on a page:** put `<Orb id inside />` where it should float. The same `id` on the next page makes it fly there.
- **The big object:** `<Orb id="hero" inside={{ thing }} />` has no bubble. When `thing` changes it bursts into beads and comes back as the next one.
- **The frame** round the 3D window: `components/Frame.tsx`. `data-notch="tr"` or `"bl"` cuts a corner in for an element, where its CSS sets `--notch:1`.
- **Big headlines:** the class `deep` draws them in the 3D, so glass bends them. Plain words show when the 3D runs small or not at all.
- **Glass ribbon and metal balls:** `LIE` and `balls` in `world/world.ts` say where they are on each page. Keep them off the headlines.
- **A glass panel:** give any element the class `glass`. The 3D draws the glass behind it, at most 16 at once. Only one layer: buttons inside a panel are plain CSS.
- **No 3D on this device:** `data-stage=flat` on the body, and CSS draws the glass and bubbles.
- **Menu, theme, sound:** `components/Tabs.tsx`, `ThemeMenu.tsx`, `lib/sound.ts`. Moving between pages: `lib/nav.ts`.
- **Ideas from Claude:** `lib/session.ts`, `lib/ai.ts`, `shared/prompts.ts`, `api/claude.ts`; without AI `lib/examples.json`.
- **Styles:** all in `styles/app.css`. **App name:** `shared/brand.ts`.
- `old/` holds the town, rooms and museum from before the redesign. Nothing uses it.

## Check

`npm install` once, `npm test` (logic, colour contrast), `npm run build` (types, then `dist/`), `npm run dev` to look.
Only the intro scrolls. Check changed pages at 360x600 and 1366x625, light and dark. `?3d=on` keeps the 3D on when the test computer is slow, `?3d=full` also keeps it sharp.

## Publish live

- **This branch is a playful copy** with its own artifact, `1cf7633c-ef66-422c-8e14-80d1e2d16ac0`. Keep it unmerged and publish it only there. The lines below are about the real app.
- The live app is the public artifact [What2Make](https://claude.ai/artifact/CuYzn7Eq3gRURq7tWCTNWm). Update that one, never make a new one, and only when the user wants the change live.
- Run `npm run build` and publish everything in `dist/`, removing old `assets/` files that the new build no longer has. Saved projects live in visitors' browsers, so never rename storage keys (`lib/store.ts`).
- The live `index.html` has a `claude:search` description that the repository does not. Read the live page first and carry it over.
- `/mnt/project-files/what2make/live-build/` is an older build than the live one. Do not publish from it.
- There is no `main` branch. Start from the repository's default branch and merge back through a pull request.
