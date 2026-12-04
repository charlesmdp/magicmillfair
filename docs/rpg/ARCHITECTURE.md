# Atomic Oasis RPG — architecture

A multiplayer action RPG laid over the fair: at `/rpg` the whole game is there — the island, the attractions, the
settings, the chat, the other visitors — and the RPG on top of it. This document is the plan: what exists and is
reused, what is built, how the RPG is kept out of the way of whoever did not ask for it, and in which order things
are delivered. `HANDOFF.md`, next to it, says where the work stands and what to do next.

## 1. What is asked, in one page

- An action RPG in the browser — the loot hunt of Diablo II, the builds of Guild Wars 1, the nerve of Apex Legends —
  in the world that exists: the Oasis is the town (safe, social: classes, builds, trade, parties, inspection,
  duels); beyond it, corrupted machines to fight, components to find, a robot to turn into an **Ultimate Machine**.
- The lore is kept: the players are humans who moved their minds into small robots; an AI ended the world in an
  afternoon. In the RPG, **fragments of that AI survived and corrupted machines of the island**. The world stays
  colourful and cheerful; nothing military, nothing grim for its own sake.
- No riddles, no fetch quests: the fun is the fight, the loot and the build.
- **The fair at `/` must not change** while the RPG is being made: no RPG code, asset, state or computation
  there; no regression; no weight. And **the RPG must be able to join the main game** one day: so it is a layer of
  the fair, not a game apart (the owner's word, after seeing a first version on a page of its own: "too much
  apart — one does not even see the mini-games any more").
- Server-side validation of combat, loot, experience and inventories. Performance first. Tools for the owner to tune
  everything without code. Delivered in steps, each one playable or at least safe.

## 2. What the project already has (and the RPG reuses as it is)

| What | Where | Reused for |
|---|---|---|
| Renderer, quality tiers, adaptive resolution, perf figures | `src/core/Engine.js`, `Quality.js` | everything drawn; the stress tool reads `engine.perf` |
| The island: baked relief, water, forest, grass, places, pier, caves, sky | `src/world/World.js`, `WorldData.js`, `zones/`, `public/assets/world/` | the town and the first territories (no new download) |
| Collisions, ground heights, walkable areas | `src/world/Collision.js` | players; `seal()`/`changes()` tell what was added |
| A map of where one can walk and swim, made ahead of time | `src/net/Regulars.js` (`Nav`, `loadNav`), `public/assets/world/nav.bin` (35 KB) | **monsters' movement — in the page and on the server** |
| The robot: one skinned mesh, one draw call, bones, IK for the arms, hats, paints, sizes | `src/player/Character.js`, `Cosmetics.js` | the player's shell; components are attachments and paints |
| Third-person walking, running, jumping, swimming, jetpack | `src/player/PlayerController.js`, `CameraRig.js`, `core/Input.js` | movement and camera (aiming is the camera's) |
| Procedural geometry from primitives, merged | `src/world/props/MeshBuilder.js` (`Parts`) | monsters, projectiles, loot, attachments |
| Shared uniforms: light, fog, wind; the surface shader | `src/render/globals.js`, `SurfaceMaterial.js` | monsters and effects light like the world |
| Sparks, rings, fireworks (pooled particles) | `src/world/effects/Sparks.js` | sparks, embers, scraps — the powers themselves are surfaces of the RPG's own (`src/rpg/play/Vfx.js`) |
| Synthesised sound (no file) | `src/audio/` | skills, hits, monsters |
| Presence: rooms, relay, interpolation, chat, names | `src/net/Presence.js`, `RemoteAvatars.js`, `server/protocol.js`, `rooms.js`, `door.js` | the other players, the town's rooms, the chat |
| Accounts, devices, the store kept by the server (one "notebook") | `server/accounts.js`, `routes.js`, `cloudflare/worker.js` | who a character belongs to; where it is kept |
| Release switches, the back office | `src/app/config.js`, `server/release.js`, `public/admin/` | the switch `rpg`; a tuning tab |
| Test harness: real game in a headless browser, Node and Cloudflare servers | `tools/*-test.mjs`, `tools/net-test.mjs` | `tools/rpg-test.mjs`, `tools/rpg-sim-test.mjs` |

The fair's entry (`src/main.js`, 3,200 lines) is one large `boot()` that wires the fair's own HUD, shop, games and
extras, and hands the lot to its lazy modules as `app` (`src/extras/`: each has an `attach(app)` and plugs itself
into the running game). **The RPG is one more such module**: `src/rpg/rpg.js`, `attach(app)`. It builds nothing the
fair already has — no engine, no world, no robot, no camera, no chat of its own.

## 3. A layer of the fair, loaded only when asked

*(The first versions had a page and a bundle of their own — `rpg.html`, a second build, an entry that composed the
engine, the world and the robot once more. It kept `/` safe, but it made a second game: no attractions, no
settings, no chat, and no way to bring the RPG into the main game later without doing the work again. It was
replaced by what follows.)*

**The page.** `/rpg` is the fair's own page: the build writes `rpg.html` as a copy of `index.html` (`rpgPage()` in
`vite.config.js`), Cloudflare serves it as `/rpg` by itself, and the Node server learns that `/name` may be
`name.html`. One build, one entry, the same files.

**The layer.** The fair's entry has one seam (`rpgChoice()` in `src/main.js`): it fetches `src/rpg/rpg.js` — a lazy
chunk, `assets/rpg-*.js` and `assets/rpg-*.css`, about 110 kB and 14 kB — and calls its `attach(app)`:

- at `/rpg`, when the owner's switch **`rpg`** is on — or for an administrator, or on a development page;
- everywhere (at `/` too), when the switch **`rpgEverywhere`** is on. *This is "adding it to the main game": a
  switch in the back office, no code.*

Both are off as delivered. A visitor at `/`, or at `/rpg` while it is closed, fetches nothing of the RPG and runs
none of its code: the page is the fair, as it was.

**What `attach(app)` does.** It reads the map of the ground, starts the fight (`play/Fight.js`), and puts itself in
the game's frame by wrapping four things the fair exposes — the same way the fair's own extras do:

| Wrapped | Why |
|---|---|
| `player.update` | just before the robot walks: is the fight on? (then `Shift` dashes, the gait is the fight's) |
| `rig.update` | the camera looks a little over the robot's shoulder while the fight is on — and follows as the visitor set it |
| `world.update` | once a frame: the rules advance, machines, shots and effects are drawn; the owner's bench |
| `player.canFly`, `player.onRespawn` | no jetpack inside a territory; destroyed, the shell stands again where the RPG says |

Its own HUD goes in one element of its own (`.rpg-layer`), under the fair's.

**Who has the hands.** In the town — everywhere out of a territory — the RPG is quiet: the mouse, the keys, the
camera, the attractions and the HUD are the fair's, untouched; the only thing the RPG shows is the button of the
shell's panel. Inside a territory the fight is on: the two buttons of the mouse and `1 2 3` cast, `Shift` dashes,
the bars and the powers show, the fair's flight is refused. A game of the fair in progress, a seat, an open panel
or the chat always come first (`Fight.quiet()`).

**The code.** Everything of the RPG is in folders of its own:

```
src/rpg/                    the layer (entry: src/rpg/rpg.js — attach(app))
  tables/                   the numbers, shared with the server: classes, powers, monsters, items, territories, balance
  core/                     combat, statuses, stats, loot rolls — pure functions, no three.js (the server runs them too)
  play/                     the page's side: the link to an instance, the fight, machines, effects, loot
  ui/                       its HUD: bars, powers, the shell and its bag, the owner's bench
server/rpg/                 the server's side (M5): instance simulation, validation, characters, tuning (no three.js)
tools/rpg-*.mjs             tests and tools
docs/rpg/                   this document, the handoff
```

**The rule for shared files.** The RPG may *import* any shared module and *wrap* what the fair exposes on `app`; it
may not change what a shared file does for a page that has not attached it. Every seam is listed in `HANDOFF.md`
(section *Seams*) with the test that covers it. Made so far: the page (`vite.config.js`, `server/index.js`,
`public/_headers`), the choice (`src/main.js`), the switches (`src/app/config.js`, `public/admin/admin.js`), and one
line of `src/net/Presence.js` (`/rpg` is not the name of a room: a visitor there is in the same rooms as at `/`).
Planned, for the server (M5):

3. `server/routes.js`: one line handing `/api/rpg/*` to `server/rpg/routes.js`.
4. `server/protocol.js`: a room may carry a `mod` (a game module): two calls, `mod.receive(p, m)` for messages the
   relay does not know and `mod.flush(now)` at its tick. A room without one behaves exactly as today.
5. The two hosts (`server/index.js`, `cloudflare/worker.js`): rooms named `rpg-…` are given the RPG module; the door
   opens them only while the switch is on. **No new Durable Object class** (same `Room`, another behaviour by name).

**State.** Browser storage keys `rpg.*`; server keys `rpg:*`; rooms `rpg-*`. The fair reads none of them.

**Proof, kept as tests** (`tools/rpg-test.mjs`): `rpg.html` is `index.html`, byte for byte; what marks the RPG is
found in the files `assets/rpg-*` only; a visitor at `/`, and one at `/rpg` while it is closed, fetch none of
them and stand in the fair's room; the switches open it live; with the layer on, in the town, a click and a key
cast nothing and the fair's settings hold. And the fair's own tests (smoke, duo, walk, net, cf) pass unchanged.

## 4. The world

**The Oasis is the town.** The valley's heart — the mill, the ponds, the fields, the seafront, the pier — is safe:
no monster ever spawns or walks there. The town's rooms are the fair's own rooms: who plays the RPG and who does
not walk the same Oasis and talk in the same chat.
The attractions are there and are played as in the fair — it is the same page (§3). Until the server runs the
fights (M5), the rooms are the fair's own: visitors see each other, but each page fights its own machines.

**Expeditions are instances** (Guild Wars 1): a party of one to eight leaves the town through a gate; the page stays
in the same loaded world and only changes room (`rpg-x-<territory>-<id>`), about a second. Monsters, loot and bosses
exist in that room alone, simulated by the server for those players. Why instances rather than monsters in the
shared town rooms: the town stays a town; difficulty scales with the party; the server only simulates where
somebody fights; nobody's boss is stolen.

> **Overruled by the owner (2026-12-04): there is no Act I on the island.** No machine in today's Oasis — the
> whole island is the town; the territories are the lands of Act II, of which the first is made (`HANDOFF.md`, *The
> lands*: how one is made from a seed and laid far out over the sea, without a baked map). The table below is kept
> for its ideas — its Guardians, its families.

**Act I — the island as it is** (no new map, no download; the relief that exists gives the fights their shape):

| Territory | Existing places | Flavour, families | Guardian (core) |
|---|---|---|---|
| The West Wilds | far shore of the Great Pond, the Waterfall, Above the Falls, the Hidden Grotto | first steps: drones, husks, spiders | — |
| The Lost Stair | the Stairway up to the Lost Temple (a climb: high ground matters) | golems, sentinels on the landings | **The Warden of the Temple** — Ember Core |
| The Hollow | the Old Tree, its hollow, the south slopes, the caves | swarms, burrowers | **The Rootmother** — Verdant Core |
| The North Coves | Echo Cave, the golden cove, the secret cove, the cliffs | fliers, scorpions | **The Gilded Hound** — Storm Core |
| The Drowned Reach | the island of the boulder, the bay, the deep | crabs, serpents | **The Tide Engine** — Abyss Core |

**Act II — at least five new zones**, each a map of its own reached through a rift gate in the town, generated from
a seed (terrain, cover, props, spawns) with the same pipeline that bakes the island, in a palette of its own: the
**Ash Flats** (arid), the **Glass Glacier** (frozen), the **Overgrowth** (jungle), the **Drowned City** (abandoned
city), the **Iron Peaks** (high mountain). Then **The Core**: the central fragment of the AI. This is the largest
technical unknown (see *Risks*): the world loader reads one baked map today; it must learn to load another (small
ones: 384 m, about a megabyte) or to build one from a seed. It is prototyped after the first playable version, not
before.

## 5. The game

**The loop.** Leave the town → fight packs that are never twice the same → pick up components → come back
stronger, change a power, try a combination → go further, beat a Guardian, take its core → repeat at a higher
tier. A run of ten minutes must already be fun alone.

**Health is Integrity, with a Shield over it** (Apex): the shield recharges after a few seconds without being hit;
integrity does not (repairs, drops, the town). So fights have a rhythm — push, break line of sight, come back —
and relief and cover matter.

**Energy and cooldowns** (Guild Wars): powers cost energy, which comes back steadily; strong ones also have a
cooldown. Managing energy is part of the build.

**Controls.** The existing third-person camera aims. Left button: the class's basic power; right button: a second;
`1` `2` `3`: three more; `F`: the ultimate. **Six powers equipped** out of the many unlocked (Guild Wars'
limit, sized for a hand on WASD). `Shift`: a dash with a short moment of invulnerability (two charges) — in the
RPG one always runs. `Space` jumps as today. Phones: the same six buttons on screen with aim assist — after the
desktop version feels right.

**Classes** — the six proposed archetypes are kept, each tied to the kind of core its shell runs on. Changing class
is done in the town; the robot's level and its components stay, each class keeps its own mastery.

| Class | Force | Plays like | Weak to | Gives the party |
|---|---|---|---|---|
| **Pyromancer** | fire, explosions | ranged bursts and burning ground | being rushed; energy-hungry | *Burning* (damage over time, sets up Thermal Shock) |
| **Cryomancer** | ice, slow | control: chill, freeze, walls of ice | low burst alone | *Chilled / Frozen* (shatter, Superconduct) |
| **Stormcaller** | lightning, speed | no waiting: a lash held on its target, bolts that leap between machines, gone in a flash | fragile, short range | *Shocked* (chains, interrupts) |
| **Voidwalker** | gravity | pulls, lifts, slams; moves the fight | slow casts | *Lifted / Crushed* (groups packs for the others) |
| **Necrobot** | corruption turned against itself | raises wrecks as minions, corrodes armour | weak without wrecks | *Corroded* (everything hits harder), bodies in the way |
| **Guardian** | force, protection | hand to hand: a hammer, a charge through the pack, machines dragged to its feet — and barriers | has to get close | shields, a dome that stops shots, *Fortified* |

*First playable: Pyromancer, Stormcaller, Guardian* — three hands that must not feel alike: things thrown from afar; lightning held on its target, at once; a hammer, up close. (A first cut gave each a bolt to throw as its first power: the owner found them "too much alike", rightly.)
Cryomancer follows at once — it shares the Pyromancer's machinery. A seventh, in the spirit of Guild Wars'
Mesmer — a **Glitchweaver** that interrupts, copies and denies energy — is worth considering once interrupts
matter (bosses with cast bars).

**Interactions between powers** are a table (`tables/combos.js`), not special cases: a status on a target plus a hit
of another kind gives an effect. The first ones: *Frozen + fire* → **Thermal Shock** (burst, both removed);
*Chilled + lightning* → **Superconduct** (the chain jumps twice as far, short stun); *Burning + gravity pull* →
**Firestorm** (the burn spreads to everything pulled); *Lifted + lightning* → **Skystrike** (bonus, slam);
*Corroded + anything* → armour ignored; a projectile through a Guardian's barrier takes the element the barrier was
charged with. Alone, a class sets up and triggers its own small combos; together, the big ones.

**Relief and movement.** High ground: +15 % range and damage downwards, monsters climb or go round (the map of
ways says how). Knock-backs push off ledges (fall damage for machines). Line of sight is asked of the collisions:
trees, rocks and walls are cover. Dashes cross gaps the map says are too wide to walk.

**Progression.** The robot has a **level** (1–50, experience from fights; shared by all classes): each level
raises base Integrity and Energy. Each class has a **mastery** (its own experience while it is played): it unlocks
that class's powers (twenty or more in time; eight in the first version) and points to strengthen them. The
**cores** of the Guardians are guaranteed at the first victory; all of them open **The Core**; beating it unlocks
the **Ultimate Machine** evolution (a new form of the shell, a seventh slot, and **Meltdown tiers**: the same
territories and Guardians, harder, with better drops). That is the endgame, with arenas and duels in the town.

## 6. Monsters

**Bodies are assembled, not modelled.** A family is a recipe of `Parts` primitives (spheres, boxes, cylinders,
plates, legs) with rules: *husk* (a broken biped — the only one that reuses the robot's skeleton), *spider* (body +
8 legs), *scorpion* (plates + claws + tail), *flier* (rotor or wings), *crab* (wide shell + 6 legs + claws),
*serpent* (a chain of segments), *golem* (heavy blocks), *drone* (a floating core), *colossus* (bosses: several
recipes joined). A seed picks proportions, the number of segments, plating, colour, glow, size. Corruption shows
the same way on all of them — a dark alloy with a magenta-violet glow in the seams — so that a corrupted machine is
never mistaken for a player.

**Drawing.** Per family, each kind of part is one instanced mesh for all monsters in view: a pack of forty spiders
is a handful of draw calls. Legs and segments are animated by a few numbers per instance (phase, speed, reach) in
the vertex shader or on the instance matrix — no skeleton, no mixer. Far monsters are drawn lighter (fewer parts),
then not at all. Target: all monsters ≤ 25 draw calls, ≤ 150,000 triangles.

**Ranks and modifiers.** Normal, **Rare** (one modifier, a name), **Elite** (two or three, a pack around it),
**Legendary** (a seeded one-off: three or four modifiers, a guaranteed good drop). Modifiers combine: Regenerating,
Teleporting, Venomous, Charged (lightning nova on hit), Volatile (explodes on death), Plated (resists one kind),
Hasted, Shielded, Splitting (two smaller ones on death), Magnetic (pulls projectiles), Mending (repairs
neighbours)… Each is data plus a small hook; the tuning tab can change their numbers and odds.

**Spawns.** A territory is cut in cells; each cell has a budget and a table (families, levels, ranks). When a party
comes near, the server draws the cell's pack from the seed of the instance, the cell and the *visit number*:
positions, composition and modifiers change at every reappearance, the territory's identity and difficulty do not.

**Behaviour** (server): asleep until a player is within reach → roam → chase along the map of ways → attack by its
kind (melee, ranged, charge, leap, burrow, swoop) → flee or enrage by modifier. Monsters far from every player are
not simulated at all; near but unseen ones tick slowly.

## 7. Components and loot

**Six slots**: Processor (powers: cooldowns, critical hits), Memory (energy; some carry a power of another class),
Reactor (the element: power, what the powers do), Chassis (Integrity, resistances), Arms (the basic power: speed,
reach, chains), Legs (movement: speed, dash, jumps — `Striders`, `Springs`, `Treads`, `Hoverpads`: bases with their
own feel).

**Rarities**: Common (white), Tuned (blue: 1–2 affixes), Rare (yellow: 3–5), **Legendary** (orange: a fixed
unique effect + rolled affixes), **Mythic** (red: a unique effect that changes a build, very rare, from Guardians
and Legendary monsters). Generation is Diablo II's: a base (slot, level) → rarity → prefixes and suffixes drawn
from pools by item level, each a range (`Searing … of the Gale`: +18 % fire, +9 % move speed), a few "+N to a
power" among them. All rolls are the server's, from a seeded generator: an item is twelve numbers, rebuilt
anywhere from them.

**Unique effects are designed by hand** and are small programs over the same hooks the powers use (on cast, on hit,
on dash, on kill, on death): a Reactor that splits Fireball in three; Legs whose dash is a blink; a Processor that
casts some powers twice; a Memory with a seventh, foreign, power; a Chassis that restarts once after destruction.
The first version ships six; each new one is a table entry and, when needed, a hook.

**They show.** Each slot has a mount on the robot (head, back, chest, arms, legs); the base of a component gives
its shape, its rarity its trim and glow, a Legendary or Mythic its own silhouette piece. Proportions and style stay
the robot's. **Inspecting** another player in town opens their six components and their build.

## 8. Multiplayer and the server's word

**Rooms.** The town is the fair's rooms, as they are (same door, same sharing between rooms). An expedition room carries
the RPG module: the relay's `Room` with a simulation attached (seam 4). On Cloudflare that is the same Durable
Object class; it wakes while somebody acts in the instance and sleeps otherwise.

**Who decides what.** The page moves its own robot (as today) — the server checks speed and reach. Everything else
is the server's: monsters (place, health, state), whether a power may be cast (cooldown, energy, slot), what it
hits (computed on the server's positions, with a short allowance for lag), damage, statuses, deaths, experience,
drops (who sees which), pickups, the inventory, equipping, the build. The page predicts its own casts so that
nothing feels late, and corrects itself when the server says otherwise.

**The simulation** (`server/rpg/sim.js`) is pure JavaScript, no three.js, the same file under Node and in the
Worker, ten steps a second while awake. It walks monsters on the map of ways (`nav.bin`, fetched once from the
static assets), asks line of sight of a coarse copy of the obstacles, and runs the same `src/rpg/core/` functions
the page uses to predict. It is tested without a browser (`tools/rpg-sim-test.mjs`): scripted fights, replays.

**What travels.** Players' states as today. Monsters near a player, ten times a second, as small integers (place,
facing, health, state — only when they change). Events: casts, hits, statuses, drops. Nothing about what is far.

**Characters** are kept by the server's notebook under `rpg:char:<account or browser>`: level, masteries, cores,
six equipped components, a bag, the builds. The instance writes to it in batches (a pickup is not a write) and on
leaving. A character is a few kilobytes.

**Tuning.** Every table has its defaults in `src/rpg/tables/`; the owner's changes are one JSON document on the
server (`rpg:tuning`) laid over them, validated, versioned; pages and instances read the same.

## 9. The owner's tools (`/admin`, a tab *RPG*)

- **Tuning**: classes, powers (cost, cooldown, damage, range, status), monsters (families, levels, health,
  damage, speed), modifiers and their odds, ranks, territories and spawn budgets, loot (rarity odds, affix pools
  and ranges, uniques' drop rates), bosses, experience curves — tables with sliders and numbers, a diff of what was
  changed, undo, export/import. No code.
- **Stress test**: in a private instance, spawn N monsters of chosen families, M projectiles a second, K scripted
  players casting; read frames per second, frame time (script / GPU where the browser gives it), draw calls,
  triangles, memory, server step time, bytes a second each way. The same run can be recorded as a number to
  compare versions.
- **Watch**: live instances, players, kills and drops per hour; give or remove an item (for support).

## 10. Performance budget

| | Target (Balanced quality, a laptop) |
|---|---|
| The fair, the layer not attached | unchanged: nothing of the RPG fetched, nothing run |
| The layer attached, in town | within 1 ms of the fair in the same place (sleeping camps cost nothing) |
| A fight: 40 monsters, 8 players, 60 projectiles | ≥ 50 frames a second; ≤ 60 more draw calls; ≤ 2 ms of script for the RPG |
| Server step, 60 monsters awake | ≤ 2 ms of work every 100 ms |
| Network, in a fight | ≤ 12 KB/s down, ≤ 2 KB/s up per player |
| Download to play | the fair's own + the RPG's chunk (about 110 kB, fetched when the layer is asked for); Act I adds no asset |

Means: instancing and shared materials; pools for projectiles, numbers and effects; nothing allocated per frame;
monsters asleep away from players (server) and undrawn away from the camera (page); the spatial hash of the
collisions for hits; levels of detail by distance; the engine's own adaptive resolution.

## 11. Risks, said plainly

- **Scope.** This is a game of months, not days. The order below makes every step small, shippable and kept
  behind the switch. The first playable is a *slice*, deliberately narrow, that must feel good.
- **Server cost of simulation.** An awake instance is a Durable Object kept in memory and ticking: cents a day per
  busy instance on the paid plan, nothing while empty. To be measured early (stress tool) rather than believed.
- **New maps (Act II).** The loader reads one baked island. Loading or generating others is real work in shared
  code — to be done as an *addition* (a second data source), never by changing how the island loads.
- **Aiming on phones.** Action combat on a touch screen needs aim assist and its own layout; desktop first.
- **Latency.** Ten steps a second and prediction feel fine for powers with travel time and areas; instant
  precise hits need lag compensation. Kept simple first: generous areas, cones and travelling projectiles.
- **Two games in one page.** The fair's keys, mouse and HUD and the fight's must never both answer: one rule
  decides who has the hands (§3), and it is tested. Every new thing the fair gains must be thought of there.
- **Cheating.** Movement is the page's; a cheater can move fast until the speed check bites, but cannot grant
  themselves damage, loot or experience.

## 12. Order of delivery

Each step ends with tests, a push, and `HANDOFF.md` brought up to date.

| # | Step | Done when |
|---|---|---|
| M0 | These documents | they are in the repository |
| M1 | **`/rpg` exists**: the page, the switch, the proof that `/` is untouched *(first as a page of its own; since, as a layer of the fair — §3)* | `tools/rpg-test.mjs` passes; the fair's tests pass |
| M2 | **The fight, in the page**: data tables, one class, basic power + three powers + dash, shield/integrity/energy, two monster families drawn instanced with their behaviour, hits, numbers, sound — offline, no server yet | it is fun for five minutes against a pack |
| M3 | **Loot and the character**: drops, the six slots, affixes, uniques, the bag, equipping, the robot shows it — kept in the browser for now | an item found is still there at the next visit |
| M4 | **The slice complete**: three classes, eight powers each, four families, ranks and modifiers, the West Wilds and the Lost Stair, the Warden and its core, the build screen | the first playable version asked for |
| M5 | **The server's word**: expedition rooms, the same rules run by the room, casts validated, the character kept by the server | two pages see the same fight; a forged cast or a forged component is refused |
| M6 | **The owner's tools**: tuning tab, stress test, watch | a number changed in the tab changes the game without a deploy |
| M7 | Party, trade, town services; Cryomancer, Voidwalker, Necrobot; the other Act I territories and Guardians | Act I can be finished |
| M8 | New maps (Act II), The Core, the Ultimate Machine, Meltdown tiers, arenas and duels | the endgame |

*The order of M3 to M5 was changed while building (it was: the server, then loot, then the slice).* The owner's
first wish is that fighting, finding components and improving the robot feel right before anything else; and the
rules were written so that they do not care where they run (`src/rpg/core` has nothing of the browser). So the
game is made fun in the page first, and the server takes the same files over afterwards — nothing is written
twice. Until M5 the page is its own referee: the switch `rpg` stays off, the game is the owner's to try.

## 13. Decisions taken by default (the owner may overrule any)

1. Expeditions are **instanced per party** (1–8), the town is shared. *(Alternative: monsters in shared rooms.)*
2. First three classes: **Pyromancer, Stormcaller, Guardian**; Cryomancer next.
3. **Six powers equipped**; one robot level shared by the classes, one mastery per class.
4. Shield over Integrity; energy plus cooldowns.
5. ~~Act I uses the island as it is; the five new zones are Act II.~~ **Overruled by the owner (2026-12-04):** no
   machine in today's Oasis — the whole island is the town, and every territory is a new zone (`HANDOFF.md`,
   *what the owner's second look asked for*). §4's table of Act I is kept for its ideas, not as the plan.
6. The RPG is a layer of the fair (§3): `/rpg` is the whole game plus the RPG; a switch adds it to `/`.
7. Characters are saved like the fair's belongings: by browser, or by account when signed in.
8. Nothing is sold in the RPG's first versions.
