# What2Make

What2Make gives you ideas for things to make with your hands. You walk down a 3D street, go into a room, answer a few short questions and get three ideas. Each idea comes with a picture, a list of what you need, the steps and help. Finished projects earn points and get a place in your museum.

**[Open What2Make](https://claude.ai/artifact/CuYzn7Eq3gRURq7tWCTNWm)**

## The places

| Place | What you find there |
|---|---|
| Lodge | Ideas of every kind, and things to mend. Your points make its fire grow. |
| The Spark Shop | Electronics. Finished projects build a robot. |
| The Workshop | Useful things. Finished projects build a birdhouse. |
| The Art Studio | Decorations. Finished projects add to a painting. |
| The Ribbon Room | Gifts. Finished projects make a toy train longer. |
| My museum | Everything you made, on the walls and on stands. |
| Red door | A secret. It needs a key. |

## Try it on your own computer

1. Install [Node.js](https://nodejs.org) (version 22 or newer).
2. In this folder, run `npm install`, then `npm run dev`.
3. Open the address it prints.

Without a key you get ready-made ideas, or you can sign in to Puter for live ones. To use your own key, copy `.env.example` to `.env` and put the key in it. Never upload `.env`. Git is already told to ignore it.

## Put it online with Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub, choose **Add New > Project** and import this repository. Keep the suggested settings.
2. That is all it needs. Without a key, visitors get the ready-made ideas, and can sign in to [Puter](https://docs.puter.com/user-pays-model/) for live ones. Their own Puter account pays, never you (`src/lib/puter.ts`). Puter gives each account a free amount each month, and offers a paid plan when it is used up. Add `?test` to the address to see what a set of ideas costs and to switch between two AI models.

To pay for everyone's AI yourself instead, so that nobody signs in:

1. Make a key at [platform.claude.com](https://platform.claude.com) and add some credit. **Set a monthly spend limit there first**, because every visitor uses your credit.
2. In Vercel, open **Settings > Environment Variables**, add `ANTHROPIC_API_KEY` with your key, and redeploy.

The key stays on the server and never reaches the browser. If someone gets hold of it, delete it at platform.claude.com and make a new one.

The server limits each visitor to 12 sets of ideas, 45 drawings, 40 questions about a step and 20 photos of materials an hour. That is a light brake, not a guarantee, so the spend limit matters. `CLAUDE_MODEL` picks another Claude model; the default, `claude-opus-5-6`, requires Anthropic to keep requests for 30 days.

## Good to know

- Projects, points and photos live in the visitor's browser. On your own server there are no accounts, so they do not follow people to another device, and clearing the browser's data removes them. Inside Claude, the app's owner gets the same projects on every device (`src/lib/sync.ts`). The app asks the browser to keep them, and **Save a copy** in My museum puts everything in one file that **Bring back a copy** can read (`src/lib/backup.ts`).

- The small "i" at the top opens the legal pages and **Your data**, where a visitor can delete everything. Before you run your own copy, fill in who you are in `shared/brand.ts`, or the pages keep saying that they are a draft. They are written with care, but a lawyer has not read them.
- On Vercel, `vercel.json` sends security headers that let only our own code and Puter's run. If you change the small script in `index.html`, `npm test` tells you the new hash to put there.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages` | The screens |
| `src/components` | The menu, cards, small windows and other pieces |
| `src/three` | The 3D places |
| `src/rooms` | The texts, colours and sounds of each room. Its [README](src/rooms/README.md) says how to add one |
| `src/games` | The games behind the red door |
| `src/lib` | Saving, points, sounds, and talking to Claude |
| `src/lib/ready` | The ready-made ideas |
| `src/styles`, `src/fonts` | How it looks |
| `api` | The small server that holds the key |
| `shared` | The app's name, and the words, prompts and checks used by both sides |
| `tests` | The checks that `npm test` runs |

[CLAUDE.md](CLAUDE.md) is a more detailed map, file by file. To change the app's name everywhere on screen, edit `shared/brand.ts`.

## How it works

- **Everything is made in code.** The 3D is drawn with [three.js](https://threejs.org), and there are no picture or sound files.
- **Only the intro scrolls.** Every other page fills the window exactly, and shows what does not fit on a next page. Check changes at 360 by 600 and 1366 by 625 pixels.
- **The street follows the real world.** The season comes from today's date, light mode is day and dark mode is night. To see another one, add `?season=winter` or `&weather=rain` to the address, before any `#`.
- **It stays quick.** The light on things that stand still is worked out once and kept (`src/three/bake.ts`). Phones and slow devices draw fewer pixels, and devices without 3D get drawings.

Before you share a change, run `npm test` and `npm run build`. The finished site is then in `dist`.

## Credits

Some interface pieces are adapted from the free version of [Skiper UI](https://skiper-ui.com), from [React Bits](https://reactbits.dev) and from [Canvas UI](https://canvasui.dev). The fonts are Figtree and Familjen Grotesk, both under the Open Font License. [THIRD-PARTY.md](THIRD-PARTY.md) lists every piece and its licence. Keep that file, and the credit line inside the app.
