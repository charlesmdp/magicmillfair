# Atomic Oasis RPG — handoff

Where the work stands, for whoever continues it (a person, or another assistant). Read `ARCHITECTURE.md` first: it is
the plan. This file is brought up to date at every delivery.

## State

| Step (see ARCHITECTURE §12) | State |
|---|---|
| M0 Documents | **done** |
| M1 `/rpg` exists, alone | **done** |
| M2 The fight, in the page | **done** (first cut: one class, two families, one territory) |
| M3 The server's word | next |
| M4 Loot and the character | — |
| M5 The slice complete (first playable) | — |
| M6 The owner's tools | — |
| M7, M8 | — |

What is in the code:

| File | What it is |
|---|---|
| `rpg.html` | the page `/rpg`: a canvas, the loading card, one script (the door) |
| `src/rpg/gate.js` | the door: asks `api/status`, lets in if the switch `rpg` is on, or an administrator (the key the fair keeps in this browser, `mmf.admin`), or on a development page; only then fetches the game |
| `src/rpg/main.js` | the game: `start({ canvas, ui, admin, progress })` composes the fair's engine, world, robot, walker and camera (never the fair's entry), loads the ground, starts the fight; the frame; `window.__rpg` in development and test builds |
| `src/rpg/tables/` | **the numbers, as plain data**: `tuning.js` (the hero, the dash, experience, ranks, fire), `powers.js` (powers and classes), `monsters.js` (families), `territories.js` |
| `src/rpg/core/` | **the rules, in pure JavaScript** (no three.js, nothing of the browser — they will run in the server's rooms as they are): `rng.js` (seeded draws), `ground.js` (reads `nav.bin`: heights, links, ways, line of sight over the relief, places for camps), `instance.js` (heroes, machines, shots, strikes, burning ground; `join / move / cast / dash / revive`, `step()`, `drain()` → events) |
| `src/rpg/play/` | **the page's side**: `Link.js` (the page's link to an instance — for now the instance is in the page), `Fight.js` (hands, aim, casts, what the events look and sound like), `Monsters.js` + `shapes.js` (machines assembled from solids, instanced), `Fx.js` (what flies and bursts, marks on the ground, numbers) |
| `src/rpg/ui/` | the RPG's own HUD: `Shell.js` (title, keys, way back, figures on `P`), `Bars.js` (shield / integrity / energy, the six powers, dashes, level, the machine aimed at, banners), `rpg.css` |
| `vite.rpg.config.js` | the RPG's own build: adds `rpg.html` and `assets/rpg-*` to `dist/`, touches nothing else |
| `tools/rpg-sim-test.mjs` | the rules without a browser (a few seconds): see below |
| `tools/rpg-test.mjs` | the page in a real browser, and the proof that the fair knows nothing of it: see below |

As it stands: on `/rpg` the robot is a **Pyromancer** (Ember on the left button, Fireball on the right, Flame Wave,
Meteor and Combustion on `1 2 3`, `Shift` dashes — twice). West of the valley, in **The West Wilds**, camps of
**Skitters** (spiders: fast, they bite) and **Watchers** (drones: they keep their distance and shoot) wake when one
comes near; packs are drawn from a seed, never twice the same; a cleared camp fills again when left alone. Shield
over integrity, energy, experience and levels (kept for the visit only: nothing is saved yet). Destroyed, the shell
starts again at the edge of the territory. Everything is decided by the rules in `core/`; the page only shows.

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
- **Before pushing, test the commit, not the folder**: clone it somewhere new and run the tests there (`.gitignore`
  ignores every folder called `data/`, `dist/`, `tools/preview/`… — a file that git does not see passes every test
  on the machine that has it and breaks the build online).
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

`tools/rpg-sim-test.mjs` plays the rules on the real ground of the island, without a browser: the ground and its
ways; camps from a seed; a pack that wakes, comes and hurts; every kind of power; refusals (cooldown, energy, the
time of a gesture, no aim); falling, experience, levels; **the same seed and the same doings give the same fight,
event for event**; what a step costs (sixty machines awake: about a quarter of a millisecond).

`tools/rpg-test.mjs` (about eight minutes) holds the RPG to its promise: the RPG's build adds its own files and
writes none of the fair's (every file compared, byte for byte); no file of the fair holds or names anything of the
RPG; the fair's page fetches nothing of it; `/rpg` is served by the Node server and by Cloudflare's local runtime;
the switch gates it; the administrator's robot stands, runs and is drawn; then the fight, with the real mouse and
keys (a camp wakes, a machine is hit, falls, gives experience; a power costs and cools; a dash; destroyed and up
again). **Add to both at every step** — a new rule gets its check in the first, what is seen and done in the second.
`npm run test:rpg` runs both.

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

## How the fight is put together (read this before touching it)

- **The rules decide, the page shows.** `Instance` (core) is told what a hero does and says what happened as plain
  events (`{ e: 'hit', m, n, k, c }`, `'die'`, `'cast'`, `'shot'`, `'pop'`, `'boom'`, `'zone'`, `'wind'`, `'hurt'`,
  `'dodge'`, `'down'`, `'up'`, `'xp'`, `'level'`, `'lit'`, `'out'`, `'calm'`, `'spawn'`, `'cleared'`). The page never
  changes a number of the game: it calls `link.cast(slot, aim)` and `link.dash()`, and draws what `link.update()`
  returns. The only thing the page owns is where its robot is (`move`) — as the architecture says.
- **Ten steps a second.** `Instance.step()` advances a tenth of a second. What a hero does between two steps is
  taken at once, stamped with `late` (how long since the last step: the host sets it). The page eases what it draws
  between the last two steps (`link.alpha`). So the very same instance can sit in a room of the server.
- **A new power of a known kind is data only** (`tables/powers.js`: `bolt`, `cone`, `strike`, `detonate`). A new kind
  is a branch in `Instance.cast` plus what it looks like in `Fight._heard`. A new family is an entry in
  `tables/monsters.js`, a recipe in `play/shapes.js` and a pose in `play/Monsters.js` (`POSES`); a new way to attack
  is a branch in `Instance._think` / `_strike`.
- **The ground** is `nav.bin` (cells of 2.5 m). Walkers go cell to cell along its links, straight when they can,
  else along a way (A*, a few a step). Line of sight is the relief only — trees and walls do not stop a shot yet.
  The page puts each machine's feet on the real ground when it draws it.
- **Things used from the fair as they are** (no change to them): `world.sparks._spawn` (all the bright points),
  `Character._reach` (the arm stretched out when casting), `PlayerController.die / onRespawn / boost / canFly`,
  `Input.move / run` (written by the fight just before the walker reads them), `CameraRig.update` (given a point a
  little to the right of the robot), the sounds of `audio/Effects.js` by name.

## Known limits of this first cut (none is hidden work: each is a later step)

- Nothing is saved: level and experience last the visit (M4). No loot yet (M4).
- No server: a visitor fights alone, and a page could cheat itself (M3 moves the instance into the room).
- One class, five powers; two families; no modifiers, only a few rare machines (M5).
- No phones: the fight has no touch controls yet (the page loads and one can walk).
- Shots go through trees and walls (the rules only know the relief): a baked layer of cover is planned with M3.
- The town is "everything east of the territory's box": there is no gate yet (M3: expeditions start at a gate).

## Next: M3 — the server's word

The same `Instance`, in a room of the server; two pages see the same fight; a forged cast is refused.

1. Seams 3–5 of ARCHITECTURE §3: `server/protocol.js` — a room may carry a module (`mod.receive(player, message)`,
   `mod.flush(now)`), and nothing changes for rooms without one; both hosts (`server/index.js`,
   `cloudflare/worker.js`) attach `server/rpg/room.js` to rooms named `rpg-x-…`; the door lets those rooms be made
   only while the switch `rpg` is on (or for an administrator). Tests: `npm test` and `npm run test:cf` unchanged
   for the fair's rooms, plus new sections for an RPG room.
2. `server/rpg/room.js`: holds an `Instance`; reads `nav.bin` once (Node: the file; Cloudflare: `env.ASSETS`);
   joins a hero when a player says hello; takes `{t:'v', k:'rpg', d:{…}}` things from the page (`cast`, `dash`,
   `revive`) — the place of a hero is the state the relay already carries —; steps on the relay's tick; sends
   each player the events and the machines near it (small integers; only what changed).
3. `src/rpg/play/Link.js`: a `RemoteLink` with the same face as `LocalLink` (`hero`, `monsters`, `update`, `cast`,
   `dash`, `revive`, `alpha`, `now`), over `net/Presence.js` given the room explicitly; the page shows its own
   casts at once and takes the server's word for what they did. `LocalLink` stays (offline, tests).
4. Other players: `net/RemoteAvatars.js` with `Shell.tag / say`; their casts drawn from the events.
5. Speed and reach of a hero checked by the room (a hero that moves faster than a dash allows is put back).
6. Tests: `tools/rpg-net-test.mjs` (two scripted clients in one RPG room: same events; a cast on cooldown, without
   energy, or from a player who is not there, is refused), on Node and on the local Workers runtime.
