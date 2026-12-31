# How to add a room

A room has three files of its own, and may have more next to them. Nothing else has to change.

1. `src/rooms/<id>.ts` holds everything that is not 3D: name, texts, colours, door glow, mouse sparks, what counts, the extra question, the things to press, the sounds, and the drawing for devices without 3D. `src/rooms/types.ts` explains each line.
2. `src/three/<name>.ts` builds the inside. It gives back what `room()` in `src/three/room.ts` gives back: a place, plus `room { parts, poke, choose }` and `kept`.
3. `src/three/fronts/<id>.ts` dresses the outside of its shop. `src/three/fronts/types.ts` explains what it gets.

Set `open` to true in the first file when the room is ready. Until then its building says "Opening soon", and its ideas are made in the lodge.

`npm test` checks that every colour is easy to read, in light and in dark.
