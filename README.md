# What2Make

An app for people who want to make something with their hands but need the idea. You answer a few short questions, and Claude suggests three real objects to build, each with a drawing, materials and steps. Finished projects earn points that grow the fire in your lodge.

To change the app's name everywhere on screen, edit the one line in `shared/brand.ts`.

## Try it on your own computer

1. Install [Node.js](https://nodejs.org) (version 22 or newer).
2. In this folder, run `npm install`, then `npm run dev`.
3. Open the address it prints.

Without a key you get ready-written examples. For live AI, copy `.env.example` to `.env` and put your key in it. Never upload `.env`; Git is already told to ignore it.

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
- Claude draws the pictures as simple illustrations. To use a photo-style image service later, change `draw` in `src/lib/session.ts` and add the request to `api/claude.ts`.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages` | The screens: intro, street, start, ideas, plan, my museum |
| `src/components` | The menu, theme switch, cards, museum frames, and other pieces |
| `src/lib` | Points, saving, photos, the lodge drawing, talking to Claude |
| `api` | The small server that holds the key |
| `shared` | Words, prompts and checks used by both sides |

`npm test` runs the checks, and `npm run build` makes the finished site in `dist`.

## Credits

The app opens on `src/pages/Intro.tsx`, a short scroll through the clouds. Its button comes down onto the street, where each kind of idea has its own building. The building you pick decides what kind of ideas you get, so the form does not ask. The intro plays on the first visit only. After that a new tab always opens on the street, a refresh stays on the page you were on (`src/lib/nav.ts`), and pressing the What2Make name plays the intro again.

The lodge, the museum and the street are real 3D, drawn with [three.js](https://threejs.org). In `src/three`, `engine.ts` runs the camera and moves from one place to the next, and builds a place only when it is needed. `furnish.ts` and `lodge.ts` make the lodge, `museum.ts` makes the museum, `sky.ts` makes the clouds of the intro, `street.ts` makes the street, `weather.ts` makes the sky and what falls from it, and `model.ts` turns each project drawing into a solid model. Pages fade with `src/lib/nav.ts` instead of the browser's page transitions, because those show live 3D as black. Phones and tablets get a lighter version: fewer pixels, smaller shadows and fewer pictures a second. When pictures come too slowly, the app draws fewer pixels, and goes back to sharp once the device keeps up. If that is not enough, it draws each place once, keeps that as a picture, and moves only the snow, rain or fire on top (see `keep` in `engine.ts`). `src/lib/sound.ts` and `noise.ts` make every sound in code, so there are no sound files. If a phone takes the graphics memory back, the drawn scene shows at once and the 3D is tried again a moment later. Devices without 3D get the drawings in `src/lib/scene.ts` and `town.ts`.

**Only the intro scrolls.** Every page after it fills the window exactly, on computers and phones. A page asks `src/lib/size.ts` how much fits and shows the rest on a next page: `Flip.tsx` is the two arrows with "2 of 5", and `Leaves.tsx` cuts text of any length into pages. Swiping or turning the mouse wheel over them turns a page too. The form shows all questions in a big window and one at a time in a smaller one. Saved ideas, the level and the backup open inside My museum. If you add something to a page, check it at 360 by 600 and 1366 by 625 pixels.

**The street.** `src/lib/season.ts` picks the season from today's date and decides when it rains. To see another one, add `?season=summer` (or `spring`, `autumn`, `winter`) and `&weather=rain` or `&weather=dry` to the address, before any `#`. Light mode is day and dark mode is night. The lodge and the museum can be entered so far. The other four buildings are plain placeholders: each is one call to `shop()` in `street.ts` and one line in `src/lib/places.ts`. Nearly everything on the street stands still, so `bake.ts` works out its light once, on the visitor's own device, and keeps it as one picture of how much sun, lamp light and sky reaches each spot. That makes each picture two to three times quicker to draw, and the same light picture works by day, by night and in the rain. A device that cannot do this keeps live light.

**The Spark Shop.** Electronics ideas have a room of their own: `src/three/spark.ts` is the workshop, and `src/three/robots.ts` holds its two robots. The big one gets one part for every finished electronics project and wakes up after the fifth. `src/lib/robot.ts` decides what counts as electronics. The form asks one more question there, about soldering, so that beginners never get an idea that needs it. In `src/lib/places.ts`, `denOf` says which kind of idea belongs in which room.

**Saved ideas.** On the street and in the museum, this button in the menu asks which room's saved ideas you want to see (`src/components/Ask.tsx`), and walks you there (`src/pages/Saved.tsx`). Inside a room it shows that room's saved ideas straight away. `roomOf` in `src/rooms/index.ts` says which room an idea belongs to. Get ideas in the museum asks the same way, but for new ideas. While you answer questions or read new ideas in a room, no button in the menu is chosen.

**The museum.** My museum is the museum. It has its own square to the right of the street, out of sight. The Museum button at the side of the street, or the signpost, turns the whole view round to it, and another button turns it back (`aside` in `src/lib/places.ts`, `side` and `face` in `engine.ts`). My museum in the menu does the same turn and then walks in through the door, the same way as the lodge: the door opens, warm light fills the screen, and the room fades in. The room holds the nine newest projects, each with a frame on the wall (the photo, or the drawing as a model) and its model on a stand. Projects that have been started lie on the workbench, and the hardest one gets a gold stand. The strip under the room follows the walls in order, so it is the map, and it is also the way in for the keyboard and for screen readers. **Frames** shows every project, and is what devices without 3D start with. In the room you look around by dragging: `src/three/gaze.ts` moves the head, and `src/components/LookHint.tsx` is the small box in the corner that says how. The page is `src/pages/Mine.tsx`, and what is on show is decided in `src/lib/museum.ts`.

**The secret arcade.** Behind the red door on the far left of the street are fifteen small games: five classic, five modern and five of our own. To everybody else it is an ordinary house. Knock three times and a voice tells you who has the key: the cat in The Art Studio, who gives it to you when you stroke it five times. From then on the door has a name, and on a narrow screen it looks in from the left side. Best scores stay in the visitor's browser. The games are in `src/games`, and each group is only downloaded when somebody plays one of it.

**Easter eggs.** Small silly things that show up when someone pokes around. They are all in `src/lib/eggs.ts`, and what they look like is in `src/components/Eggs.tsx`. Presses go straight through them, so they never stand in the way.

The rolling words in the menu, gliding text cursor, tooltip, scroll fade, mouse light and the text lying back in space are adapted from the free version of [Skiper UI](https://skiper-ui.com), which asks for credit. The leaning cards, deep titles and click sparks are adapted from [React Bits](https://reactbits.dev), and the way drawings become solid follows [Canvas UI](https://canvasui.dev). Keep the line at the bottom of the site and the file `THIRD-PARTY.md`. The museum's frames are our own code after a Skiper UI idea, Expand on hover. The menu, rolling headline, icons, loading line and sideways text are our own. The headline font is Familjen Grotesk (free, Open Font License), found on [Fontshare](https://www.fontshare.com).

The flat version from before the 3D room is commit `b99dba4`. The version with the lodge but no street is commit `ad5b8ea`.
