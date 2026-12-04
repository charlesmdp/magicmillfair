# Atomic Oasis RPG — handoff

Where the work stands, for whoever continues it (a person, or another assistant). Read `ARCHITECTURE.md` first: it is
the plan. This file is brought up to date at every delivery.

## State

| Step (see ARCHITECTURE §12) | State |
|---|---|
| M0 Documents | **done** |
| M1 `/rpg` exists, alone | **done** |
| M2 The fight, in the page | **done** (first cut: one class, two families, one territory) |
| M3 Loot and the character | **done** (kept in the browser until the server takes it: M5) |
| M4 The slice complete (first playable) | **the first playable version is there**: three classes, three families with ranks and modifiers, a Guardian, a territory, loot, a hero that is kept. Left of M4: a fourth family, the build screen, the Lost Stair |
| M5 The server's word | — |
| M6 The owner's tools | **begun**: the stress test and the tuning, on the RPG's page, for an administrator (in the browser: the server-wide tuning and the tab in `/admin` come with M5) |
| M7, M8 | — |

What is in the code:

| File | What it is |
|---|---|
| `rpg.html` | the page `/rpg`: a canvas, the loading card, one script (the door) |
| `src/rpg/gate.js` | the door: asks `api/status`, lets in if the switch `rpg` is on, or an administrator (the key the fair keeps in this browser, `mmf.admin`), or on a development page; only then fetches the game |
| `src/rpg/main.js` | the game: `start({ canvas, ui, admin, progress })` composes the fair's engine, world, robot, walker and camera (never the fair's entry), loads the ground, starts the fight; the frame; `window.__rpg` in development and test builds |
| `src/rpg/tables/` | **the numbers, as plain data**: `tuning.js` (the hero, the dash, experience, ranks, fire), `powers.js` (powers and classes), `monsters.js` (families), `modifiers.js` (what makes a machine out of the ordinary), `territories.js`, `items.js` (slots, rarities, stats, bases, affixes, uniques, drop rates) |
| `src/rpg/core/` | **the rules, in pure JavaScript** (no three.js, nothing of the browser — they will run in the server's rooms as they are): `rng.js` (seeded draws), `ground.js` (reads `nav.bin`: heights, links, ways, line of sight over the relief, places for camps), `loot.js` (drawing a component, its name, its lines, what a shell is worth with what it wears, what is a valid component), `instance.js` (heroes, machines, shots, strikes, burning ground, components on the ground; `join / move / cast / dash / revive / equip / unequip / discard`, `character()`, `step()`, `drain()` → events) |
| `src/rpg/play/` | **the page's side**: `Link.js` (the page's link to an instance — for now the instance is in the page), `Fight.js` (hands, aim, casts, what the events look and sound like), `Monsters.js` + `shapes.js` (machines assembled from solids, instanced), `Fx.js` (what flies and bursts, marks on the ground, numbers), `Loot.js` (components on the ground; the pieces the robot wears, hung from its bones) |
| `src/rpg/ui/` | the RPG's own HUD: `Shell.js` (title, keys, way back, figures on `P`), `Bars.js` (shield / integrity / energy, the six powers, dashes, level, the machine aimed at, banners), `Bag.js` (the shell and its bag: the key `I`), `rpg.css` |
| `vite.rpg.config.js` | the RPG's own build: adds `rpg.html` and `assets/rpg-*` to `dist/`, touches nothing else |
| `src/rpg/ui/Bench.js`, `src/rpg/core/tune.js` | the owner's bench (`F9`, an administrator's only): the stress test, and the tuning of the tables without the code |
| `tools/rpg-sim-test.mjs` | the rules without a browser (a few seconds): see below |
| `tools/rpg-balance.mjs` | how hard the game is, in figures: a simple scripted player goes through camps and the Guardian with each class (`node tools/rpg-balance.mjs`) |
| `tools/rpg-test.mjs` | the page in a real browser, and the proof that the fair knows nothing of it: see below |

As it stands: on `/rpg` the robot is one of **three classes**, chosen in the town from the shell's panel (`I`):
the **Pyromancer** (fire: Ember, Fireball, Flame Wave, Meteor, Combustion), the **Stormcaller** (lightning: Spark
that leaps on, Chain Lightning, Static Surge, Thunderbolt, Flash Step — shocked machines lose the blow they were
winding up) and the **Guardian** (force: Pulse, Shield Bash, Bulwark, Aegis Dome that stops shots, Quake that
slows — a thicker shell). The two buttons of the mouse and `1 2 3` cast; `Shift` dashes — twice.

West of the valley, in **The West Wilds**, camps of **Skitters** (spiders: fast, they bite) and **Watchers**
(drones: they keep their distance and shoot) wake when one comes near; packs are drawn from a seed, never twice
the same; a cleared camp fills again when left alone. Shield over integrity, energy, experience and levels.
Destroyed, the shell starts again at the edge of the territory. Nothing hunts in the town.

Most machines are ordinary; now and then one is **Rare**, **Elite** or **Legendary** — larger, sturdier, and with
one, two or three **modifiers** drawn from the seed, which combine and show in its name (*Hasted Volatile Skitter*):
Hasted, Plated (takes less), Mending (its health comes back), Volatile (it bursts where it falls — a ring says
where first), Splitting (two smaller ones stand where it fell).

**Crushers** (golems: slow and heavy — their slam is drawn on the ground before it lands: leave the ring) walk
with the packs. The camp furthest from the way in is held by **The Warden**, the Guardian of the territory: it
throws a volley at who keeps away, slams who comes near, calls machines to it at two thirds and one third of its
health, and rages at the end; its health is shown across the top of the picture. Fallen, it yields the **Ember
Core** — once — with a Legendary component; the cores are kept with the hero (they will open the way to the heart
of the machine).

Fallen machines sometimes leave a **component** (a rare machine always does): a gem under a shaft of light the
colour of its rarity — Common, Tuned, Rare, Legendary, Mythic. Walking over it picks it up. A component is a base
(one of twelve, two a slot: Processor, Memory, Reactor, Chassis, Arms, Legs), a level, and words before and after
its name, each a stat in a range (*Searing Ember Cell of Plenty*). Six **uniques** change how one plays (the
fireball leaves as three; a dash that blinks and burns; a shell that restarts once a minute…). `I` opens the shell
and its bag: a click puts a component on or takes it off; the robot shows what it wears. The hero — level,
experience, what it wears and carries — is kept in this browser (`localStorage`, key `rpg.char`) and looked at by
the rules before it is believed. Everything is decided by the rules in `core/`; the page only shows.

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

`tools/rpg-test.mjs` (about a quarter of an hour on a machine without a graphics card) holds the RPG to its promise: the RPG's build adds its own files and
writes none of the fair's (every file compared, byte for byte); no file of the fair holds or names anything of the
RPG; the fair's page fetches nothing of it; `/rpg` is served by the Node server and by Cloudflare's local runtime;
the switch gates it; the administrator's robot stands, runs and is drawn; then the fight, with the real mouse and
keys (the classes; a camp wakes, a machine is hit, falls, gives experience; a power costs and cools; a dash; a
component dropped, picked up, put on, still there after the page is loaded again; the Guardian and its core; the
owner's bench; destroyed and up again). **Add to both at every step** — a new rule gets its check in the first, what is seen and done in the second.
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

## How hard it is (a first pass — nobody has played it by hand yet)

`node tools/rpg-balance.mjs` plays each class with a simple scripted player (it aims at the nearest machine, casts
what is ready, backs away from what bites, dashes out of a slam's ring — it never misses and never hesitates, but
it does not dodge shots nor use the ground). After the first pass on the numbers (machines made sturdier, packs
larger and acting as one — when one of a camp wakes, all come), bare heroes with no component:

| | Pyromancer | Stormcaller | Guardian |
|---|---|---|---|
| A camp (six machines on average), level 1 | 3.6 s, 1 % of integrity lost | 3.8 s, 2 % | 10 s, 0 % |
| The Warden, hero of level 4 | wins 38 %, 38 s | wins 13 %, 41 s | wins 50 %, 97 s |
| The Warden, hero of level 6 | wins 50 %, 43 s | wins 25 %, 46 s | wins 75 %, 93 s |

Read: **ordinary camps are easy** for who opens with its strongest power on a sleeping camp (a person will be
slower: it has to aim); **the Warden is a wall** for who does not dodge its volley and its machines — which is what
a Guardian should be, but the Stormcaller looks too frail against one large target. None of this replaces an
afternoon of play: the owner's tuning (F9) is there for that, and the tool tells at once what a change does.

## The owner's bench (`F9` on `/rpg`, for an administrator)

- **Stress test.** Choose how many machines (20 to 160) and of which family, *Put them round me* (the robot is
  taken to open ground in the territory first; the territory's own camps sleep meanwhile), tick *The robot fights
  by itself* to have casts, shots and bursts without playing. The figures are read twice a second: pictures a
  second, the time of a frame and its worst, what of it is script, what a step of the rules takes, draw calls,
  triangles, machines, sparks, memory. *Measure ten seconds* keeps one line (date, build, quality, the averages)
  to paste somewhere and compare with another version. Two things a page cannot read are said so in the panel:
  the graphics card's own time, and the network (none until M5).
- **Tuning.** Every table of `src/rpg/tables` is shown as text. Change numbers, *Apply*: only numbers that are
  already there are changed (`core/tune.js`), at once, and kept in this browser (`rpg.tuning`) — the owner's own
  game is tuned, nobody else's. *Copy what I changed* gives the difference from the game as delivered: that text
  is what to hand over to have it made the default (edit the tables), or — after M5 — what the server will keep
  for everybody (`rpg:tuning`, the same shape, laid over by the same function).

## How the fight is put together (read this before touching it)

- **The rules decide, the page shows.** `Instance` (core) is told what a hero does and says what happened as plain
  events (`{ e: 'hit', m, n, k, c }`, `'die'`, `'cast'`, `'shot'`, `'pop'`, `'boom'`, `'zone'`, `'wind'`, `'hurt'`,
  `'dodge'`, `'down'`, `'up'`, `'xp'`, `'level'`, `'lit'`, `'out'`, `'calm'`, `'spawn'`, `'cleared'`, `'arc'`, `'stun'`,
  `'slam'`, `'phase'`, `'enrage'`, `'boss'`, `'core'`, `'class'`, `'drop'`, `'got'`, `'gone'`, `'full'`, `'gear'`,
  `'phoenix'` — `Fight._heard` is the list of them all, with what each looks and sounds like). The page never
  changes a number of the game: it calls `link.cast(slot, aim)` and `link.dash()`, and draws what `link.update()`
  returns. The only thing the page owns is where its robot is (`move`) — as the architecture says.
- **Ten steps a second.** `Instance.step()` advances a tenth of a second. What a hero does between two steps is
  taken at once, stamped with `late` (how long since the last step: the host sets it). The page eases what it draws
  between the last two steps (`link.alpha`). So the very same instance can sit in a room of the server.
- **A new power of a known kind is data only** (`tables/powers.js`: `bolt`, `cone`, `strike`, `detonate`, `chain`,
  `nova`, `blink`, `ward`, `dome`; with `burn`, `shock`, `slow`, `push`, `jump`, `gain` as options). A new kind is a
  branch in `Instance._do` plus what it looks like in `Fight._heard` and an icon in `Bars.js` (`KIND`). A new class
  is an entry in `CLASSES` (its five powers, what it is made of) — the panel and the bar follow. A new family is an entry in
  `tables/monsters.js`, a recipe in `play/shapes.js` and a pose in `play/Monsters.js` (`POSES`); a new way to attack
  is a branch in `Instance._think` / `_strike` (`bite`, `shot`, `slam`; a Guardian also has a `volley`, `phases`
  and an `enrage`). A new modifier is an entry in `tables/modifiers.js` and, if its numbers are of a new sort,
  the place in `Instance` that reads them.
- **A camp is one pack**: when one of its machines wakes, all come. A machine is always put inside its
  territory; one that cannot find its way back home is simply put back there after a while (`TUNING.monster.back`).
- **The ground** is `nav.bin` (cells of 2.5 m). Walkers go cell to cell along its links, straight when they can,
  else along a way (A*, a few a step). Line of sight is the relief only — trees and walls do not stop a shot yet.
  The page puts each machine's feet on the real ground when it draws it.
- **A component is a handful of numbers** (`{ b, l, r, a: [[affix, value]…], u }`): its name, lines and colour are
  worked out from the tables. A new base or affix is a line in `tables/items.js`. A unique is a line there plus the
  place in `Instance` where its `fx` is looked for (`h.fx.has('…')`: see `trident`, `pilot`, `echo`, `detonator`,
  `blink`, `phoenix`). What a hero wears becomes factors in `h.mod` (`Instance._stats`): a new stat is a line in
  `STATS`, a field of `h.mod`, and the place where it is used.
- **Things used from the fair as they are** (no change to them): `world.sparks._spawn` (all the bright points),
  `Character._reach` (the arm stretched out when casting), `PlayerController.die / onRespawn / boost / canFly`,
  `Input.move / run` (written by the fight just before the walker reads them), `CameraRig.update` (given a point a
  little to the right of the robot), the sounds of `audio/Effects.js` by name.

## Known limits of this first cut (none is hidden work: each is a later step)

- No server: a visitor fights alone, and its hero is kept in its own browser — a page can cheat itself (it can
  only claim components the tables know: `validItem`). M5 moves the instance and the character to the server.
  **Until then the switch `rpg` must stay off for visitors.**
- Three classes of five powers each, all worn at once (no choice of build yet); three families and one
  Guardian; five modifiers — which show in the name only: a mark on the body of the machine would be better.
- The Guardian's camp is simply the one furthest from the way in — in a wood, on a slope: an arena of its own,
  on open ground, would be better (a fixed place in `tables/territories.js`).
- Components cannot be sold, traded or broken down yet; nothing is done with a full bag but throwing away.
- No phones: the fight has no touch controls yet (the page loads and one can walk).
- Shots go through trees and walls (the rules only know the relief): a baked layer of cover is planned with M5.
- The town is "everything out of the territory's box": there is no gate yet (M5: expeditions start at a gate).

## Next: what is left of M4

What the owner asked for as the first playable version — three classes, a few powers each, several families of
machines, a territory, loot, a progress that is kept, a first boss — is there. What M4 still wants, in the order
that seems best (none of it needs the server; the owner may well prefer M5 first — see below):

1. ~~Two more classes~~ — **done**: Stormcaller and Guardian, their kinds (`chain`, `nova`, `blink`, `ward`,
   `dome`), `shock` and `slow`, the choice of class in the town (`Instance.setClass`: refused in a territory).
2. ~~A heavy family~~ — **done**: the Crusher (`golem`), with the `slam` attack (a ring that warns). Still
   wanted: a *scorpion* (a charge in a straight line: wind-up, then a dash that hits what is in the way).
3. ~~Ranks and modifiers~~ — **done** (`tables/modifiers.js`; `TUNING.monster.odds`): five modifiers, each data
   plus the place in `Instance` that uses it (`spawn`, `_hurt`, `_kill`, `step`). Wanted: more of them (Charged,
   Shielded, Teleporting…), and a mark on the body for each.
4. **The Lost Stair** (a second territory, `tables/territories.js`): the stairway up to the Lost Temple. The baked
   map does not link the cells of a stair (`pure` links only): either bake an RPG map with the ways laid
   (`tools/bake-nav.mjs` knows them: `Nav.to`), or let machines stand on the landings only.
5. ~~The first Guardian~~ — **done**: The Warden (`warden`: `boss`, `volley`, `phases`, `enrage` in
   `tables/monsters.js`; `boss: { family, level, core }` in the territory; the core kept in the character).
   Wanted next: a fight that scales with the number of heroes; an arena.
6. **The build screen**: more powers than slots (eight a class), chosen in the town.
7. Tests: each new kind and modifier in `rpg-sim-test`; a boss fight scripted there from a seed; the class panel
   and the boss in `rpg-test`.

## Then: M5 — the server's word

The same `Instance`, in a room of the server; two pages see the same fight; a forged cast is refused.

1. Seams 3–5 of ARCHITECTURE §3: `server/protocol.js` — a room may carry a module (`mod.receive(player, message)`,
   `mod.flush(now)`), and nothing changes for rooms without one; both hosts (`server/index.js`,
   `cloudflare/worker.js`) attach `server/rpg/room.js` to rooms named `rpg-x-…`; the door lets those rooms be made
   only while the switch `rpg` is on (or for an administrator). Tests: `npm test` and `npm run test:cf` unchanged
   for the fair's rooms, plus new sections for an RPG room.
2. `server/rpg/room.js`: holds an `Instance`; reads `nav.bin` once (Node: the file; Cloudflare: `env.ASSETS`);
   joins a hero when a player says hello — its character read from the server's notebook (`rpg:char:<account or
   browser>`), no longer from the page —; takes `{t:'v', k:'rpg', d:{…}}` things from the page (`cast`, `dash`,
   `revive`, `equip`…) — the place of a hero is the state the relay already carries —; steps on the relay's tick;
   sends each player the events and the machines near it (small integers; only what changed); writes the
   character back in batches and on leaving.
3. `src/rpg/play/Link.js`: a `RemoteLink` with the same face as `LocalLink` (`hero`, `monsters`, `drops`, `update`,
   `cast`, `dash`, `revive`, `equip`…, `alpha`, `now`), over `net/Presence.js` given the room explicitly; the page
   shows its own casts at once and takes the server's word for what they did. `LocalLink` stays (offline, tests).
4. Other players: `net/RemoteAvatars.js` with `Shell.tag / say`; their casts drawn from the events; their gear.
5. Speed and reach of a hero checked by the room (a hero that moves faster than a dash allows is put back).
6. Tests: `tools/rpg-net-test.mjs` (two scripted clients in one RPG room: same events; a cast on cooldown, without
   energy, or from a player who is not there, is refused; a component the server did not give is not worn), on
   Node and on the local Workers runtime.
