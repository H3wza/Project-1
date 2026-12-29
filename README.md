# What2Make

An app for people who want to make something with their hands but need the idea. You answer four short questions, and Claude suggests three real objects to build, each with a drawing, materials and steps. Finished projects earn points that grow the fire in your lodge.

To change the app's name everywhere on screen, edit the one line in `shared/brand.ts`.

## Try it on your own computer

1. Install [Node.js](https://nodejs.org) (version 22 or newer).
2. In this folder, run `npm install`, then `npm run dev`.
3. Open the address it prints.

Without a key you get ready-written examples. For live AI, copy `.env.example` to `.env` and put your key in it. Never upload `.env`; Git is already told to ignore it.

## Put it online with Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub, choose **Add New > Project** and import this repository. Keep the suggested settings.
2. For live AI, make a key at [platform.claude.com](https://platform.claude.com) and add some credit. **Set a monthly spend limit there first**, because every visitor uses your credit.
3. In Vercel, open **Settings > Environment Variables**, add `ANTHROPIC_API_KEY` with your key, and redeploy.

The key stays on the server and never reaches the browser. If someone gets hold of it, delete it at platform.claude.com and make a new one.

The server limits each visitor to 12 sets of ideas and 45 drawings an hour. That is a light brake, not a guarantee, so the spend limit matters. `CLAUDE_MODEL` picks another Claude model; the default, `claude-opus-5-6`, requires Anthropic to keep requests for 30 days.

## Good to know

- Projects, points and photos live in the visitor's browser. There are no accounts, so they do not follow people to another device, and clearing the browser's data removes them.
- Claude draws the pictures as simple illustrations. To use a photo-style image service later, change `draw` in `src/lib/session.ts` and add the request to `api/claude.ts`.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages` | The four screens: start, ideas, plan, my projects |
| `src/components` | The menu, theme switch, cards, showcase and other pieces |
| `src/lib` | Points, saving, photos, the lodge drawing, talking to Claude |
| `api` | The small server that holds the key |
| `shared` | Words, prompts and checks used by both sides |

`npm test` runs the checks, and `npm run build` makes the finished site in `dist`.

## Credits

The room is real 3D, drawn with [three.js](https://threejs.org). `src/three/furnish.ts` builds the lodge from simple shapes, `room.ts` runs the light, fire and camera, and `model.ts` turns each project drawing into a solid model. The app opens on `src/pages/Intro.tsx`, a short scroll through the room, and its button leads to the questions. Links such as `#mine` skip it. Pages fade with `src/lib/nav.ts` instead of the browser's page transitions, because those show the live 3D room as black. Phones and tablets get a lighter version of the same room: fewer pixels, smaller shadows, one light less and fewer pictures a second. Very slow devices get a still picture. `src/lib/sound.ts` and `noise.ts` make every sound in code, so there are no sound files. Devices without 3D get the drawn room in `src/lib/scene.ts`.

The theme switch, gliding text cursor, tooltip, scroll fade, mouse light and the text lying back in space are adapted from the free version of [Skiper UI](https://skiper-ui.com), which asks for credit. The leaning cards, deep titles and click sparks are adapted from [React Bits](https://reactbits.dev), and the way drawings become solid follows [Canvas UI](https://canvasui.dev). Keep the line at the bottom of the site and the file `THIRD-PARTY.md`. The menu, rolling headline, icons, project showcase, loading line and sideways text are our own. The headline font is Familjen Grotesk (free, Open Font License), found on [Fontshare](https://www.fontshare.com).

The flat version from before the 3D room is commit `b99dba4`.
