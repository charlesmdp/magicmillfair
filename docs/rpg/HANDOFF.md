# Atomic Oasis RPG — handoff

Where the work stands, for whoever continues it (a person, or another assistant). Read `ARCHITECTURE.md` first: it is
the plan. This file is brought up to date at every delivery.

## State

| Step (see ARCHITECTURE §12) | State |
|---|---|
| M0 Documents | **done** |
| M1 `/rpg` exists, alone | next |
| M2 The fight, in the page | — |
| M3 The server's word | — |
| M4 Loot and the character | — |
| M5 The slice complete (first playable) | — |
| M6 The owner's tools | — |
| M7, M8 | — |

Nothing of the RPG is in the code yet: only these two documents.

## Rules of this work (the owner's, not to be bent)

- **Work on `/rpg`, never on `/`.** The fair must stay exactly what it is: no RPG code, asset, state or computation
  on its page; no regression; no weight. A shared file may be imported; it may only be *changed* through a seam that
  does nothing unless the RPG uses it — and each seam is written down below with the test that covers it.
- **Deliver as you go.** Every step is small, tested, pushed, and written down here, so that the work can be picked
  up by somebody else at any moment. A push to the deployed branch goes online: it must be safe each time.
- **Keep the lore** (ARCHITECTURE §1): players are humans in robot shells; the enemy is what is left of the AI. The
  world stays bright and cheerful.
- **The fun first**: fighting, looting and improving the robot must feel great before content is multiplied. No
  riddles, no fetch quests.
- **Performance is a priority**, and the server has the last word on combat, loot, experience and inventories.
- Everything in the repository is in English (the game, the comments, the documents, the commits), in the plain
  style of the rest of the code. New features sit behind an owner's switch, off as delivered (`rpg`).
- No new Durable Object class: the rooms of the RPG are the existing `Room`, behaving differently by their name.

## How to run and test

```bash
npm install
npm run dev            # the fair and its server, for development
npm run build          # what is put online (the fair; from M1 on, the RPG's bundle too)
npm test               # the server, without a browser
node tools/smoke.mjs   # the fair in a headless browser (needs Playwright's Chromium)
```

The tests of the fair that must keep passing whatever the RPG does: `tools/smoke.mjs`, `tools/duo.mjs`,
`tools/walk-test.mjs`, `npm test`, `npm run test:cf`. Those that drive a browser take minutes on a machine without a
graphics card.

From M1 on: `node tools/rpg-test.mjs` (the RPG page in a real browser, and the proof that `/` is untouched).

## Seams (shared files the RPG touches)

None yet. The planned ones are listed in ARCHITECTURE §3; each must be added here when it is made, as:
*file — what was added — why it changes nothing for `/` — the test that says so.*

## Useful facts about the existing code

- The fair's entry is `src/main.js` (one large `boot()`); the RPG does not import it. The smallest composition that
  gives a robot walking in the island is: `new Engine(canvas)` → `new World(engine)` → `await world.load()` →
  `world.buildCollision()`; `world.bakeShadows()` → `await new CharacterFactory({...}).load()` → `factory.create(color)`
  → `new PlayerController(character, world.collision, world.data, input)` → `new CameraRig(engine.camera, input,
  world.collision, world.data)`; each frame: `input.update()`, `player.update(dt, rig.heading, true)`,
  `rig.update(dt, player.pos, player)`, `world.update(dt, camera)`, `engine.renderer.render(scene, camera)`
  (`engine.start(fn)` runs the loop). See the top of `src/main.js` and its `engine.start(...)`.
- Shared modules build their addresses from `import.meta.env.BASE_URL` relative to the page: a page at the root of
  the site (`/rpg` ← `rpg.html`) finds the maps, the robot, the API and the relay where the fair does.
- `Presence` picks its room from the address of the page unless told: give it `room` explicitly.
- The relay (`server/protocol.js`) has no authority over the game: it hands states on. Both hosts (Node:
  `server/index.js`; Cloudflare: `cloudflare/worker.js`, where a room hibernates when nobody moves) drive the same
  `Room` class.
- `public/assets/world/nav.bin` is a map of where one can walk and swim on the island (2.5 m cells, heights, which
  neighbours are reached), made by `npm run bake:nav`; `src/net/Regulars.js` reads it (`loadNav`, `Nav`). It is what
  monsters should walk on, in the page and on the server.
- `Collision.seal()` / `changes()` tell what was added to the world after it was built.
- The robot is one skinned mesh; its bones are reachable (`character.bones`), its arms have inverse kinematics
  (`_reach`), hats mount on the head (`headMount`); see `src/player/Character.js`, `Cosmetics.js`.
- Procedural geometry: `Parts` in `src/world/props/MeshBuilder.js`. Pooled particles: `src/world/effects/Sparks.js`.
  Sounds are synthesised: `src/audio/`.
- Release switches: `RELEASE` in `src/app/config.js`, described for the back office in `public/admin/admin.js`.
- The server keeps everything in one store behind `route(req, ctx)` (`server/routes.js`); its limits are in
  `server/api.js` (`LIMITS`).

## Next: M1 — `/rpg` exists, alone

1. `rpg.html` (root) with its own minimal page shell; `src/rpg/main.js` composing engine, world, character,
   controller, camera (see above); its own small HUD (`src/rpg/ui/`): a loading line, a name tag provider with the
   two methods `RemoteAvatars` needs (`tag`, `say`).
2. `vite.rpg.config.js`: input `rpg.html`, `outDir: dist`, `emptyOutDir: false`, `publicDir: false`, entry and chunk
   names `assets/rpg-*`; `package.json`: `"build": "vite build && vite build --config vite.rpg.config.js"`.
3. Seams 1, 2, 6 of ARCHITECTURE §3: the Node server serves `/rpg`; the switch `rpg`; `_headers`.
4. While the switch is off, `/rpg` lets only an administrator in (the page asks `api/status`, as the fair does) and
   shows everybody else a short "not open yet" card with a link to the fair.
5. `tools/rpg-test.mjs`: builds both; the fair's files are identical with and without the RPG's build; the fair's
   page fetches nothing of the RPG; `/rpg` loads, the robot walks, the frame runs; the switch gates it.
6. Run the fair's own tests; push; update this file.
