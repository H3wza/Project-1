# What2Make

An app for people who want to make something with their hands but need the idea. You answer a few short questions, and Claude suggests three real objects to build, each with a drawing, materials and steps. Finished projects earn points and raise your level.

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

- Projects, points and photos live in the visitor's browser. There are no accounts, so they do not follow people to another device, and clearing the browser's data removes them. The app asks the browser to keep them, and **Save a copy** in My projects puts everything in one file that **Bring back a copy** can read (`src/lib/backup.ts`).
- Claude draws the pictures as simple illustrations. To use a photo-style image service later, change `draw` in `src/lib/session.ts` and add the request to `api/claude.ts`.

## Where things are

`CLAUDE.md` has the map. `npm test` runs the checks, and `npm run build` makes the finished site in `dist`.

## How the glass works

The whole background is one 3D picture, made in four steps: soft light with the big headlines, then the ribbon and the objects, then the bubbles that bend it, then the panels of the page, which bend and frost all of that. The page tells the 3D where its panels and bubbles are, many times a second, so real text can lie on real glass. Slow devices get fewer pixels, and devices without 3D get frosted panels from the browser instead.

**Only the intro scrolls.** Every other page fills the window. `src/lib/size.ts` says how much fits, `Flip.tsx` is the two arrows with "2 of 5", and `Leaves.tsx` cuts text of any length into pages. If you add something, check it at 360 by 600 and 1366 by 625 pixels.

## Credits

The gliding text cursor, tooltip and scroll fade are adapted from the free version of [Skiper UI](https://skiper-ui.com), which asks for credit, and the way drawings become solid follows [Canvas UI](https://canvasui.dev). Keep the credit line and the file `THIRD-PARTY.md`. The fonts are Michroma and Nunito Sans (free, Open Font License).
