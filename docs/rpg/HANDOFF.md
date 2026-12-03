# Atomic Oasis RPG — handoff

Where the work stands, for whoever continues it (a person, or another assistant). Read `ARCHITECTURE.md` first: it is
the plan. This file is brought up to date at every delivery.

## State

| Step (see ARCHITECTURE §12) | State |
|---|---|
| M0 Documents | **done** |
| M1 `/rpg` exists, alone | **done** |
| M2 The fight, in the page | next |
| M3 The server's word | — |
| M4 Loot and the character | — |
| M5 The slice complete (first playable) | — |
| M6 The owner's tools | — |
| M7, M8 | — |

What is in the code:

| File | What it is |
|---|---|
| `rpg.html` | the page `/rpg`: a canvas, the loading card, one script (the door) |
| `src/rpg/gate.js` | the door: asks `api/status`, lets in if the switch `rpg` is on, or an administrator (the key the fair keeps in this browser, `mmf.admin`), or on a development page; only then fetches the game |
| `src/rpg/main.js` | the game: `start({ canvas, ui, admin, progress })` composes the fair's engine, world, robot, walker and camera (never the fair's entry); the frame; `window.__rpg` in development and test builds |
| `src/rpg/ui/Shell.js`, `rpg.css` | the RPG's own HUD and styles (title, keys, way back, the figures on `P`) |
| `vite.rpg.config.js` | the RPG's own build: adds `rpg.html` and `assets/rpg-*` to `dist/`, touches nothing else |
| `tools/rpg-test.mjs` | the test: see below |

As it stands the robot runs about the island on `/rpg`; nothing fights yet.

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
npm run dev            # the fair and its server, for development — the RPG is at /rpg.html there (always open)
npm run build          # what is put online: the fair's build, then the RPG's on top (vite.rpg.config.js)
npm start              # the built site on the Node server: / and /rpg
npm test               # the server, without a browser
node tools/smoke.mjs   # the fair in a headless browser (needs Playwright's Chromium)
node tools/rpg-test.mjs  # the RPG in a headless browser, and the proof that the fair knows nothing of it
```

To see `/rpg` on the deployed site while the switch is off: say `/admin <key>` once in the chat of the fair (the
browser then keeps the key), and open `/rpg`. The switch is in the back office (`/admin` → what is released → "The
RPG").

The tests of the fair that must keep passing whatever the RPG does: `tools/smoke.mjs`, `tools/duo.mjs`,
`tools/walk-test.mjs`, `npm test`, `npm run test:cf`. Those that drive a browser take minutes on a machine without a
graphics card.

`tools/rpg-test.mjs` (about six minutes) holds the RPG to its promise: the RPG's build adds its own files and
writes none of the fair's (every file compared, byte for byte); no file of the fair holds or names anything of the
RPG; the fair's page fetches nothing of it; `/rpg` is served by the Node server and by Cloudflare's local runtime;
the switch gates it; the administrator's robot stands, runs and is drawn. **Add to it at every step** — a new
system gets its checks there (or in a test of its own beside it).

## Seams (shared files the RPG touches)

Each one: *file — what was added — why it changes nothing for `/` — the test that says so.* The planned ones that
are not made yet are in ARCHITECTURE §3 (3: the API's routes; 4: the room's module; 5: the door for `rpg-…` rooms).

1. `server/index.js`, `serveStatic` — a path that is not found and has no extension is served from `<path>.html`
   (`/rpg` → `rpg.html`), and `<path>/` is sent to `<path>`; Cloudflare does both by itself. — Only requests that
   were answered "not found" before come to these lines. — `rpg-test` ("/rpg is the page of the RPG", "/ is the
   fair, as it was", "an address of nothing is still not found"); `npm test` (the static files).
2. `src/app/config.js`, `RELEASE.rpg` (off), and its line in `public/admin/admin.js` — the owner's switch. — The
   fair reads no such switch: its bundle gains the name of a switch, nothing else. — `rpg-test` ("the switch is off
   as delivered", "the owner switches the RPG on"); `npm test` (the release switches).
6. `public/_headers` — the RPG's bundle is kept for good, its page never (`/assets/rpg-*`, `/rpg`). `package.json`
   — `build` runs the fair's build then the RPG's (`build:fair`: the fair's alone). — The fair's files are made by
   the same command as before, first; the second only adds. — `rpg-test` ("writes none of the fair's").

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

## Next: M2 — the fight, in the page

The aim: five minutes against a pack must already be fun. No server yet — but written so that the server takes it
over in M3 without a rewrite:

1. `src/rpg/data/`: the tables (classes, powers, monsters, tuning) — plain data, no code.
2. `src/rpg/core/`: the rules, in pure JavaScript (no three.js, no DOM: the same files will run in the server's
   rooms): seeded random numbers, the ground the monsters walk on (read from `nav.bin`), the instance (players,
   monsters, shots, areas; `step(dt)`; inputs in, events out).
3. `src/rpg/play/`: the page's side: the link to an instance (in the page for now, the server's later — the same
   interface), the hero (aim, casts, dash, shield / integrity / energy), the monsters drawn instanced, the effects
   (pooled), the HUD (bars, the six powers).
4. One class first (Pyromancer), two families (drone, spider), one stretch of the West Wilds.
5. `tools/rpg-sim-test.mjs`: the rules without a browser (a scripted fight gives the same result twice; a power on
   cooldown is refused; a monster dies at zero); `rpg-test` gains: monsters appear, a cast hits, the bars move.
