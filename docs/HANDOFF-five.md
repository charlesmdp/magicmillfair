# Five things asked on 2026-12-07 — where each stands

**Where to start (2026-12-08, evening): *What the owner asked after that*, further down — four things, its table
says where each stands.** Everything asked before it is done and online.

Work of the branch `claude/optimistic-ritchie-xi2mys` (the lab). The owner asked for five things in one message, and
ended it with **"ship as you go"**: each goes to production when it is written and tested, without asking again —
behind its own switch on `/admin`, **off as delivered**, as every novelty is. That word covers these five and
nothing else.

## What the owner asked

1. **An arena** where the robots fight each other with the powers they have in the RPG: one chooses a class;
   thirty seconds to choose one's powers (less if the two, three, four or five of them all press "ready");
   "perhaps three or four more powers a class".
2. **Fishing**: "find fun models online and make at least fifty different fish and animals to catch, in fun sizes
   and colours, with funny names that mean something" — from the pier, from the beach and in the ponds.
3. **A stair at the end of the pier** (behind the big wheel) down to the sea, and stones to walk on, one after the
   other, to the volcano game.
4. **Battles of great ships**: one takes a boat and sails the bay; "very beautiful galleons". (The mechanic of the
   kind — nothing of another game's look, names or levels: see the rules of `CLAUDE.md`.)
5. **The best film in the world**: it opens slowly, pulling back until one sees how huge the world is; then fast,
   like a blockbuster — that it is played by many, that there are many games, that it is fun —, with brutal words
   that hit the screen like bullets. "Your last video was not great."

## The order, and where each stands

They are done in this order — the shortest first, the film last so that it can show the others:

| | What | Switch | Where it stands |
|---|---|---|---|
| 3 | The stepping stones to the volcano | `stones` | **online since 2026-12-07** (commit `96e9f61`; Cloudflare built it) |
| 2 | Fishing | `fish` | **online since 2026-12-07** (commit `93a353c`; Cloudflare built it) |
| 1 | The arena | `arena` | **online since 2026-12-07** (commit `185a57a`) — three more powers a class came after; **before the wall of thanks since 2026-12-08** (commit `2627ab8`; Cloudflare built it) |
| 4 | The galleons | `galleons` | **online since 2026-12-07** (commit `8f06b70`); **out at sea since 2026-12-08** (commit `17025e7`; Cloudflare built it) |
| 5 | The film | (none: a file) | **delivered to the owner on 2026-12-07**, again on 2026-12-08 with the shots of what had moved made again, and a third time that day with a new opening (an MP4; its tools are in the repository) — see *5. The film* below |

## What the owner said after trying them (2026-12-07, evening) — to do once the film is delivered

The owner switched them on and played, and wrote (a picture came with it: a robot swimming by a galleon at her
berth, the whole picture hazy, the settings open with *The weather where you are* off, and two action buttons side
by side that both say *Dive* — keys `E` and `L`). **"Finish your film first, before doing all that"**: so, in this
order, after the film:

1. **Fog although the weather is off.** "The weather is switched off and I still see fog (which is the weather
   where I live)." Either the weather of the place still reaches the picture with the setting off, or the haze is
   something else (the sea? the quality *Ultra*?): find which, and say.
2. **Two identical action buttons** "for the galleons" — in the picture, two *Dive*. One is to stay.
3. **The galleons much further out to sea**: "they take too much room in the bay". The berths at the head of the
   pier and the fleet's round are what crowds it. (The relay reaches 160 m: think of it when choosing where.)
4. **The arena is in the wrong place**: "move it in front of the sponsors' wall, and move the minigolf and the
   Karting Simulator onto the plain".
5. **Fishing is "catastrophic"**: "one does not understand how to fish, and there is no time to see the fish —
   one presses a key and everything goes away fast."

Each is the owner's word on something already online: when done and tested it goes the same way (behind its
switch; "ship as you go" was said of these five things, and these are corrections to them). **Where each of the
five stands**: 1 and 2 mended (one cause, below), 3 done (the galleons are out at sea), 5 done (fishing says what
to do, and a catch stays) — and 4 half done, on purpose: the arena stands before the wall, the minigolf and the
karts were not moved, and the owner is asked (*Point 4*, below). The film showed the bay as it was — the galleons
at the pier, the arena north of it —: its shots that showed them (`world`, `fish`, `fight`, `sail`, `free`,
`title`) were made again on 2026-12-08 and the film delivered a second time (`node tools/film3.mjs <frames>
--only=…`; the frames are not kept in the repository: making it again from nothing takes some forty minutes).

## What the owner asked next (2026-12-08) — in this order

The corrections above done, the owner wrote again; the line about loading came a little later, and the one about
the rails on seeing the first pictures of the new opening. They are done in this order ("do the film before [the
race], in case I run out of tokens", "finish with [the race]"), each published when it is written and tested, as
the five were:

| | What | Where it stands |
|---|---|---|
| a | **The film's opening**: "much faster, and somewhat circular, so that one sees the whole oasis and the cove while it zooms out — your first eleven seconds lack WOW"; "up to 200 live players" where it said "100 robots"; the jump on Mostly Up. Then: "the robot must not be hidden by rails at the start". | **delivered on 2026-12-08** (the third film: *5. The film*) |
| b | **Everything loaded on arrival**: "have the whole game loaded when one arrives, so that it does not lag for the first five or ten seconds". | **online since 2026-12-08** (commit `6b030af`): *The door*, below |
| c | **Stars on the map** for the arena, the minigolf and the galleons. **The place where one starts sailing is not visible enough**: "move all the panels of the lava to the foot of the island (where you already put a No Touch Lava panel), and put the galleons' entrance about where you put it, but make it clearer that one can go on the ships". | **online since 2026-12-08** (commit `a966100`, then `3b40497` for the two things that were left; Cloudflare built both): *c, where it stands*, below |
| d | **The small island with the cave under it**: palms on it, and one must be able to swim to it. | **online since 2026-12-08** (commit `174eb60`; Cloudflare built it): *d, where it stands*, below |
| e | **The galleons**: a better design; walk about on deck on foot ("not only at the helm"); climb to the top of the mast; islands in the distance, and reefs one can turn behind and shelter. (The mechanic of the kind — nothing of another game's look: `CLAUDE.md`.) | **online since 2026-12-08**, in three steps — the new ship (`8c1485a`), the walk on deck and up the mast (`c88e2a3`), the reefs and the islands with the bigger sea of g (`6888b9f`); Cloudflare built all three: *e, where it stands*, below |
| f | **A timed race on foot**: "each time a different course — they must pass at given places, but it changes; some ten courses that rotate"; "reuse what we have as much as possible, so as not to make the game heavier"; "the start must change place every ten minutes". Last. | **online since 2026-12-08** (commit `9ae7f6f`; Cloudflare built it) — *The Dash*, behind its switch `dash`: *f, where it stands*, below |
| g | (asked on 2026-12-08, while e was being done) **The galleons' sea**: "isn't the map too small for the galleons? (enlarge where one can sail by a hundred metres or so)". And: "I do not understand the things *port* and *starboard* on the galleon". | **online since 2026-12-08**: the two words are gone (*Left guns*, *Right guns*: with the walk, `c88e2a3`); the sea is twice as large (`6888b9f`) — *e, where it stands* |
| h | (the same message, with a drawing) **The arena, the karts, the golf**: "move the karting and the golf a little to the left, and make the arena more central in front of the wall of the sponsors; enlarge it by 15 %, and generate stones / trees / small hills on it all the time, so that people can hide from the spells". | **online since 2026-12-08** (commits `114a24a`, `f22f146`; Cloudflare built them): *h, where it stands*, below — the golf was not moved, and why |

**The session that did a, b and c stopped there: the owner's weekly allowance was all but spent** ("at 99 % ship
what you have and write it in a file I can hand to another session" — this file). Another session took it up the
same day, on the production branch itself, and did d, then the two things that were left of c, then e and g — the
new ship, the walk on deck and up the mast, a sea twice as large with its reefs and its far islands —, then h: the
arena before the wall, larger, with cover that changes; then f, the race on foot (*The Dash*). **All of this table
is done. Next: *What the owner asked after that* (the evening of 2026-12-08), further down.**

### c, where it stands (2026-12-08)

**What was written** (commit `a966100`):
- **Stars** (`src/main.js`: `attractions()`, `LAB_BOARD.golf`): the golf has its star again (the owner had it taken
  away in November, and asks for it now); the arena has one at its gate (`extras.arena.ring.gate`), the galleons at
  their quay (`extras.galleons.gate`).
- **The quay of the galleons** (`QUAY` in `galleons/rules.js`, built in `Galleons.js`): an arch like every game's
  across the way of who walks up the pier (*THE GALLEONS — take the helm of a great ship · ask at her board*), by
  the south corner of the far end where the four boards already stood; each board bigger, in its ship's colours,
  with *take her helm here*; a mast of eleven metres with a long pennant in the corner. The boards did not move
  (`BERTHS[k].quay`): nothing of the game's rules changed. (The boards and the mast were moved since: *the two
  things that were left*, below.)
- **The panels of the lava at the foot of the cone** (`src/extras/stones.js`, `Stones.js`, `Lava.js`): when the
  stepping stones are on as the page opens, the game is asked for on the shelf and there only — the arch of the
  pier is hidden (`Lava.pierArch`), `Lava.gates` holds the shelf's gate alone and `Lava.gate` is that gate (so the
  star, the planks and the boards follow), and the board of scores and the board of the five sponsors stand
  beside the arch of the shelf (`boardSpot`, `rollSpot`; the shelf is 12.6 m wide for them). A board at the
  wicket says *NO TOUCH LAVA! · down the stair*. Switched on later (the boards already on the pier), everything
  stays on the pier until the next visit and the shelf is one more place to ask at, as before (`extras.stones.moved`
  says which).
- The tests that follow it: `tools/door-test.mjs` (two more checks: the panels on the shelf, the quay, the stars —
  the case "on as the page opens"), `tools/stones-test.mjs` (one more: room for the two boards beside the arch;
  its old check now names the case "switched on after the volcano"). README, the switches' notes in `/admin`.

**Tested.** In a fresh clone of `a966100`: the build, `extras-once-test` (10), `door-test` (14: with the two
checks of this), `stones-test` (18), `galleons-test` (16), `galleons-two-test` (12), `all-extras-test` (11),
`play-test.mjs lava`, `smoke.mjs`, `extras-test`. The server was not touched since `6b030af` (`npm test` 358 and
`npm run test:cf` 271 passed there — run them alone: with a film being cut beside them they timed out, and passed
alone). **Looked at** in a browser as a visitor sees it (a returning visitor, the switches on by the server's
first answer): the arch of the quay across the way with the boards behind it, the pier's end without the lava's
arch, the board at the wicket, the shelf with the arch between the two boards, and the map with its stars (the
golf, the arena, the galleons, the lava at the foot of the cone).

**Published** on 2026-12-08: production is at `a966100`; the workflow run succeeded and Cloudflare's *Workers
Builds* of that push too.

**The two things that were left — done** (2026-12-08, commit `3b40497`). Measured in the running game, in the
pier's own frame (along it, across it): the booth of *Ring the Bell* is a box round (123, 19.4), its board of scores
stands across 15.6 to 18.8 at 128.1 along, a small machine at the rail at (130.6, 7.0), and one of the pier's lamps
on the end rail at 12.7 across. So:
- **The four boards stand in a row in the one stretch that nothing hides from who walks up the deck** — between
  that machine and the booth's board of scores, seven metres —, a good step before the rail, so that the lamp is
  behind them (`QUAY_ROW` in `galleons/rules.js`: across the pier at 9.05, 10.8, 12.55 and 14.3, 1.7 m before the
  end). Four boards of 2.4 m do not fit seven metres: each is narrower and taller (1.65 m wide, her name on two
  lines under *THE*, her colours in a band, *take her helm here*). `BERTHS[k].quay` follows, and with it where one
  asks for a ship and where one stands again on leaving her; the arch is across the way before the middle of the
  row.
- **The mast stands in the sea just beyond the rail, behind the middle of the row** (`QUAY.mast`): fourteen metres
  over the deck, a yard, a pennant half as big again. From the deck it is seen over the boards, through the arch.

**Tested** in a fresh clone of `3b40497`: the build, `galleons-test` (16: its check of the boards now wants the row
inside that stretch, the boards clear of each other, the mast behind the middle), `galleons-two-test` (12),
`door-test` (14), `all-extras-test` (11), `smoke.mjs`, `stones-test` (18). **Looked at** in a browser: from the deck
the four boards in an even row through the arch, the mast behind them, the ships at anchor beyond. **Published**:
production is at `3b40497`; the workflow run succeeded, and *Workers Builds* said success.

**Not verified.** The live site itself (it cannot be reached from a sandbox). **From the beach the pennant is
small against the cone of the volcano** — it is seen, it does not call: if the owner still does not find the place
from the shore, a taller mast will not do it (the cone is behind it from there); a sign at the root of the pier
would.

### d, where it stands (2026-12-08)

The small island is **The Diver's Rest** (the extra `dive`; `src/world/zones/places/deep/`: `plan.js` says where
the rock is solid and everything is drawn from it; `Deep.js` builds it): a stack of rock in the south-east of the
bay, hollow, its cave entered by diving. One swam to it already, but its sides are a cliff all round and a swimmer
of the game climbs only onto what stands lower than 0.4 m over the sea: nobody had ever stood on it.

**What was written** (commit `174eb60`; the rock itself, its cave and the dive are untouched):
- **A landing and a flight of steps** (`ASHORE`, `flight()`, `ashore()` in `plan.js`; `Deep._ashore`): planks on
  piles in open water, 30 cm over the sea, on the side one comes from — its line points at the far end of the
  pier —, and twenty open steps with a handrail, over the rim, onto the shoulder of the rock (3.9 m). From there
  the rock itself is walked, to its top (8.5 m).
- **Seven palms on its top** (`PALMS`; `Deep._palms`): the forest's own palm — its shapes, its bark, its fronds
  that sway — at the level places of the top, each with a trunk one walks round. They are drawn whole whatever the
  distance (the forest swaps its trees for flat pictures from afar, by materials that fade with the distance:
  these are made by the forest's own two makers, `forest._mkWood` and `_mkLeaf`, with the mode that never fades —
  the one its own bakes use). Four draw calls, and two for the timber.
- **The walls of the rock stand only as high as who they stop** (`WALL_HIGH`; `walls()` now says which is which):
  they were as high as the rock, which was right while nobody could be on it — on its top they would have stopped
  a walker at every rise. A wall of the chamber stands 2.6 m (who jumps on the strand does not reach that), the
  cliff outside 0.25 m (it stops who swims). **This is the one thing that changed for what was there before**: the
  test still shuts a walker in the chamber with the chamber's walls alone, and a swimmer out.
- `/admin`: the switch's note says there is a rock to climb. Nothing in the README: this extra is told in
  `lab/NEWGAMES.md`, which is the owner's to have changed (`lab/` is changed only when asked) — **what is written
  there about the rock ("nobody stands on it") is no longer true; ask before touching it.**

**Tested** in a fresh clone of `174eb60`: the build, `node tools/dive-test.mjs` (51: ten more — the landing, every
step of the flight, the walk from its head to the very top and to every palm, the cliff that still holds everywhere
else; and in the game a bot that swims to the landing, climbs out, goes up to the top, meets a palm and walks off
again), `node tools/dive-duo.mjs` (7), `node tools/all-extras-test.mjs` (11), `node tools/smoke.mjs`,
`node tools/extras-test.mjs` (15), `node tools/door-test.mjs` (14), `npm test` (358). `174eb60` is what went to
production: the workflow ran, and *Workers Builds* said success (two builds are listed on that commit — Cloudflare's
own trigger and the workflow's hook both fired —: the one that finished said success).

**Looked at** in a browser, the extra switched on, from the sea and from above: the rock with its tuft of palms,
the stair coming down to the landing.

**Not verified.** The live site. How it looks from the beach on a real screen (the palms are six to nine metres
tall on a rock of eight: they are meant to be seen from far). A phone. And one thing left as it was: **no jetpack
over the rock** (`world.noFly`, 12.5 m round its middle) — now that one walks on it, somebody will try to fly
off its top and find the jetpack dead there; say if it should go.

### e, where it stands (2026-12-08)

**The new ship** (commit `8c1485a`). A galleon is drawn from her plan now:
- **`galleons/plan.js`** (new, nothing of the page in it): her measures (`GALLEON`), the lines of her hull
  (`section`, `sideAt`, `sheer`, `wales`, `zOf`: thirty-six sections, a sheer, sides that lean in, a bow full at
  the deck), her four decks and the three pairs of stairs (`DECKS`, `STAIRS`, `floorAt`), what stands on them
  (`THINGS`), the walk (`aboard`, `PACE`) and the way up the main mast (`CLIMB`). The frame: +z the bow, **+x her
  left** (the old file said starboard, and was wrong: `broadside` in `rules.js` has side 1 to port, at +x).
- **`Galleon.js`** builds her from it: the hull and its wales, a strake of varnished wood with the ports and
  their lids, upper works in her colours with a band of teeth; sides with an inside and a rail; stairs,
  bulkheads with a door and lit windows; a raking stern with two rows of windows, a balcony, a crest, lanterns,
  a gallery on each quarter; a beakhead and its figure, anchors; masts with tops, a nest on the main, shrouds
  with ratlines; a course and a topsail on the fore and the main, a lateen, a spritsail; a mark on the courses
  of each livery (`EMBLEMS`). Two sets of parts: what throws a shadow and shows in the water, and what is too
  small to (ropes, rails, anchors: the main pass only). 9,465 triangles — 9,458 before —, ten draw calls a
  ship in the main pass (seven before), seven in the two others.
- **The sails**: `canvasMaterial()` — the game's surface material with a new option, `cloth` (**the one line of
  this that touches a file everything shares**, `src/render/SurfaceMaterial.js`: under `#ifdef CLOTH`, nothing
  else compiles it): lit on both sides, the sun goes through, and no shadow map (a sail speckled itself). And
  `sheet()`: every corner of a cloth carries the sail's own normal — lit cloth by cloth, a sail was a set of
  facets, which is what made the old ones look like slabs of grey stone.
- The rules did not change: the hull the balls strike, the muzzles, the helm's camera.

**The walk on deck, the climb** (commit `c88e2a3`; `src/extras/galleons.js`):
- `mine.mode` is `'wheel'`, `'deck'` or `'climb'`. At the wheel, as before. The first action key *leaves the
  wheel* (one stands beside it, in line with the stair: `GALLEON.aside`), the second goes *back to the pier* (two
  sources in `world.actionSources`: `Interact` shows the first two). On deck `session.step` reads the keys from
  where the camera looks, turns them into the ship's frame and calls `aboard()`; by the wheel the key *takes*
  it, by the shrouds of the main mast it *climbs* (`CLIMB.ask`), and `W`/`S` go up and down `CLIMB`, with a word
  at the top and at the nest. She sails on meanwhile as she was set, rudder amidships.
- **The robot is put where it is once the ship is placed** (`stand()`, after `view.update`, with
  `Galleons.where`: the swell and the heel are in it), and the camera of the deck is the extra's own — round the
  robot, by the rig's yaw, pitch and distance; a higher deck between it and the robot brings it nearer, a lower
  rise lifts it. (`player.update` runs before the world: without that the robot was a frame late on a ship that
  makes ten metres a second.)
- **What travels**: nothing more. Where the captain is on board is packed into the `run` of the ship's own word
  (`packCrew`/`readCrew` in `rules.js`: `OP.ship + 16 ×` it; 0 at the wheel — what an older page sends, and
  reads as the wheel). A page that hears it puts that visitor's robot on the ship **as that page draws her**
  (`peer.x/y/z`, set after `presence.update` and before the avatars are placed), eased from one word to the
  next: the relay's eight a second are what they were (`galleons-two-test` counts them).
- The panel's two lights say *Left guns* and *Right guns* (the owner did not know what *Port* and *Starboard*
  were).

**The sea, the reefs, the islands** (commit `6888b9f`; g and the last of e):
- **`SEA` is 310 m by 570** (x 300 to 610, z −270 to 300; it was 208 by 430, and ended at the edge of the map of
  the world, x 508). The bed was measured from the world's own files (`public/assets/world/height.png` inside the
  map, `backdrop.png` beyond it): the sea is 9 to 18 m deep everywhere east of x 320, a kilometre out. **What
  bounds it is the relay**: a ship's word is handed on 560 m (`THING_FAR` in `server/protocol.js`), and who stands
  at the boards on the pier must hear of every ship that is out — or a berth whose ship is far away would look
  free. The farthest corner is 556 m from the boards (`galleons-test` checks it). To go further: raise
  `THING_FAR[4]` in the server, and the sea with it.
- **Five reefs** (`REEFS`, `reefAt`, `rockAt`, `inReef` in `rules.js`): a hull finds no water within a reef's
  radius (`free()` in the extra: it is stopped with a bump and a word, and sails round), and a ball that meets
  its rock — a mound, as high as the reef in its middle — stops there on every page (`Galleons.update`): who
  lies behind a reef is out of the guns of who is on the other side. They are clear of the anchorage, of the way
  out of each berth and of the fleet's round. Drawn in `Galleons._sea()` with the game's own boulders
  (`boulder` is exported from `props/Rocks.js` now), a beacon on each.
- **The fleet's round is wider** (`ROUTE`: round the largest reef, 843 m, three minutes a lap), a hundred metres
  from the anchorage.
- **Three islands far to the east** (`_sea()`): beyond the edge of the sea, never reached — scenery.

**Tested** in a fresh clone of `6888b9f`: the build, `galleons-test` (27: four more — the size of the sea and the
relay's reach, the reefs' places, a hull stopped by one, a broadside that ends in the rock of the reef a ship lies
behind), `galleons-two-test` (16: its check of the water now also asks every place of the sea beyond the map's
edge, and the reefs), `all-extras-test` (11), `door-test` (14), `smoke.mjs`, `npm test` (358). The workflow ran,
*Workers Builds* said success. **Looked at**: a reef with a ship behind it, the islands from the edge of the sea
and from the end of the pier — where they are shapes in the haze, as meant.

**Tested** (the ship and the walk) in fresh clones of `8c1485a` and of `c88e2a3`: the build, `galleons-test` (23: seven of the plan — the
ship of the rules, the decks and stairs, a walk from the wheel to the bow and to the stern rail, the rail and
the jump, six thousand turns at random that never leave her, what is walked round, the way up — and one of what
travels), `galleons-two-test` (16: four more — she leaves the wheel and the ship sails on, walks to the
forecastle, climbs to the top and to the nest, comes down and takes the wheel; Bob's page has her robot where she
is each time, to half a metre), `all-extras-test` (11), `door-test` (14), `smoke.mjs`. Both pushes: the workflow
ran, *Workers Builds* said success.

**Looked at** in a browser: the ship from afar and from every side, in three liveries, from the helm's camera;
her decks with a robot on them — the waist, the stairs, the forecastle, the poop —, the climb, the top, the
nest.

**Not verified.** The live site. A phone (the stick walks and climbs; the two action buttons are the game's
own). How it feels by hand — nobody has played it: the paces are the game's (4.4 and 8.2 m/s), which is fast
for a deck of twenty-seven metres. **The film still shows the old ships** (`tools/TRAILER.md`: the shots
`sail`, `fire`, `free` and the end of `world`): it was not made again — say if it should be, and whether a shot
on deck or in the nest is wanted in it.

### h, where it stands (2026-12-08)

The owner's drawing: the karts and the golf circled, an arrow to their left (south, along the foot of the cliff);
the arena circled, an arrow to the place before the wall of thanks. *Point 4* below says what the ground is
there: one flat terrace, on which the karts and the golf stood, and a slope east of it.

**What was written** (commit `114a24a`):
- **The arena stands before the wall** (`ARENA` in `arena/rules.js`: middle at −217, −56 — it was at −196, −58):
  where the terrace ends, half on it, half over the slope, fifty-four metres from the wall and seven south of
  the line the wall looks along. **15 % larger**: the ring 13.2 m, the deck 18.4, its floor at 31.4 (a metre
  over the highest ground under it). The long walkway is a ramp of five metres now, up from the terrace
  (`RING.ramp`, `ARENA.shore`).
- **The karts' table went fifteen metres south-west** (`CARS.at`: −252, −44; its gate and its stand with it).
  The ground was measured from the world's own height map for every place it could go: this one has 1.1 m of
  drop under the table (0.65 where it stood; nothing else near is under 1 m) — the table is a block of timber
  down to the lowest ground, so it only stands a little taller on its low side.
- **The golf was not moved — only the board of its scores** (`GOLF.stand`: behind its kiosk; the board of its
  five sponsors follows it). Its nine holes are built round the pond of acid, two of them play over it, and the
  pond is the world's (baked into its ground, fished in, kept clear by the regulars): it does not move. Moving
  the course means a pond of its own somewhere else — a basin built on the grass — and every coordinate of its
  rules; it is a rebuild, not a move. As it is, the arena's gallery passes three metres from the golf's arch, and
  the arena is what stands before the wall. **Say if the golf is to be rebuilt further south all the same.**
- **The cover of the ring** (`COVER`, `coverAt`, `coverHeight`, `clearSpot` in `arena/rules.js`): nine places —
  three round the middle, six further out, none on the spokes a round of two or three starts from —, in each a
  stone, a mound or a tree that rises out of the floor in 2.4 s, stands, sinks, and after 3.5 s another rises
  within 2.6 m of the place. Each place has its own pace (24 to 38 s), so they never change together: seven
  stand at any moment, give or take. **It is told by the clock everybody shares** (`sharedNow`): no message.
  - drawn in `Ring._cover()` / `Ring.show(list)`: four instanced meshes (stones — the game's `boulder` —,
    mounds, trunks, heads of trees), each thing as far out of the floor as it is;
  - for who walks: two platforms of the collision — the mounds (walked over) and, `thick`, the stones and the
    trunks (their sides stop one; who stands where one rises is lifted with it);
  - **for the rules of the fight it is ground**: `ringGround()` gives the RPG's `Ground` a `cover` list (the
    extra keeps it up to date, every frame: `brawl.link.ground.cover`), a `heightAt` that includes it, a `sees`
    that walks the line in short steps, and `stops` — how far along its way a shot meets what stands on the
    ground. **`src/rpg/core/instance.js` asks `ground.stops` in `_fly`, where a ground has it** (the lands' grounds
    do not: nothing changes there; `rpg-sim-test` passes): a dart makes five metres in a step of the rules,
    which asked the ground twice in it — it went through a stone, and struck who stood behind it.
  - who comes into the ring, or begins a round, is put where no cover is (`stand()` in the extra).
- `tools/play-test.mjs` said the golf has no star on the map: it has had one again since `a966100`, and that
  check had failed since (commit `f22f146` puts the test right).

**Tested** in a fresh clone of `114a24a` (and `play-test golf` again on `f22f146`): the build, `arena-test` (39:
five of the cover — the same list on every page for the same moment, each thing rising and sinking smoothly and
always on the floor; its shapes; nobody seen through it; no dart through it, thrown from a hundred places; who
is put in the ring is put clear of it), `rpg-sim-test` (230), `cars-test` (46: its rectangle is the new one,
clear of the arena and of its ramp), `golf-test` (80), `arena-two-test` (17), `play-test.mjs golf` (13),
`play-test.mjs cars`, `all-extras-test` (11), `door-test` (14), `smoke.mjs`. The workflow ran, *Workers Builds*
said success.

**Looked at** in a browser: the meadow from above and from where the owner's picture was taken — the arena
before the wall, the karts to its left, the golf to its right —, the ring with its stones, trees and mounds,
the golf's arch and boards from the gallery.

**Not verified.** The live site. A round fought by hand with the cover (the bots of the tests stand still and
throw): whether seven things on a ring of thirteen metres is too much or too little, and whether being lifted
on a stone that rises under one is fun or a nuisance — `COVER` holds every number. The machines one spars with
alone do not know the cover (they walk through it, and over it). A phone.

### f, where it stands (2026-12-08)

**The Dash: written, tested, behind its switch `dash` — off as delivered.** What it is: README, *The Dash*. For
who takes it up:

- **Nothing is built for it but an arch** (`games/gates.js`: `gateArch`) and four small meshes for a runner's
  marks — a ring on the ground, a shaft of light, the ring after it, an arrow: "reuse what we have as much as
  possible, so as not to make the game heavier". Its courses are ways the world already has (`PATHS`, `PROMENADE`,
  the pier: `layout/layout.js`).
- **Ten courses** (`src/world/zones/games/dash/rules.js`: `WAYS` → `COURSES`). A course is a line of points;
  `lay()` walks it from its start (`skip` m along it) and puts a mark each time the crow's flight from the last one
  reaches 25 m: ten marks, 250 m from mark to mark, on every course — one board serves them all. **To add or
  change a course: one line of `WAYS`** (its name, the words for where it starts, its line); the checks then say
  whether every mark is on dry ground with nothing standing on it, and whether the walker gets through.
- **Which is on**: `courseAt(sharedNow())`, ten minutes each — the same for everybody, nothing travels. The
  extra asks every frame; when it changes, `Dash.place(n)` takes the arch down and builds it at the new start, and
  `app.extrasBuilt()` is called so that the star of the map follows. **`dash.only = n`** holds course `n` on,
  whatever the clock: for the checks, and to go and look at a course (`delete dash.only` gives the clock back).
- **A run** is the page's own (`newRun`, `stepRun`); its time goes to the board like any game's of the lab
  (`app.dashRun`, `app.dashDone` — `LAB_GAMES`, `LAB_BOARD` in `src/main.js`; `planks: false` there: no plank of
  the forks points at an arch that moves). `dash.step` is the extra's frame, for the checks to call in a time of
  their own.
- **The board** (`server/scores.js`): `min: 28_500` is what the rules prove — `shortest()` finds the shortest way
  through each course, from its start into the reach of each mark in turn: 28.63 s at a run on the shortest —;
  `max` is the limit of a run; no `fast` (the comment there says why). **`dash` is the last key of `BOARDS` and a
  new board goes after it**: the scores of the regulars are drawn from the place of each board in that list
  (`net/RegularScores.js`) — one put in the middle would change what they scored on every board after it.
- Besides: Barnaby names it and says where it is (`extras/guide.js`: a gate may carry `where`), the regulars score
  on it when their scores are on (`net/RegularScores.js`: `PLAY.dash`), the back office has its note.

**Tested**: `node tools/dash-test.mjs` (27 checks: the rules alone; then, in the running game, the arch, the star,
the butler, the board, each course in turn, the game's own walker over the ten courses — 29.7 to 33.4 s, in a time
of its own —, what ends a run with nothing on the board). Before the push, from a fresh clone of the commit: the
build, that test, `scores-test`, `regulars-test`, `extras-once-test`, `extras-test`, `all-extras-test`,
`door-test`, `play-test`, `smoke`, `npm test`, `npm run test:cf`.

**Looked at** (pictures): the arch on the plaza before the gate of the pier, by the sluice of the mill pond, at
the line of the quads' race; a ring and its shaft of light on the walk of the pier; the board on the plaza.

**Not verified**: the live site; a phone; **how it feels by hand** — whether 2.8 m is the right reach for a mark,
whether the shaft of light and the arrow are enough to find the way where the crow's flight between two marks
leaves the path (it cuts the bends: on *Round the Pond* and on *The Race Track, Backwards* the walker goes round a
bank and round the ramp of the quads); whether one board for ten courses is fair enough (by their shortest way
they differ by under a second; the walker's times by three and a half). The arch of the two courses of the race
track stands just past the quads' start line: it is not solid, quads drive through it.

**The owner's to say**: when it goes on (`dash`, in the back office); whether Barnaby and the regulars' scores
should have it; whether the courses please — which to drop, which to add.

Still the owner's to say, asked and not answered: whether both ships of the fleet should hold a grudge (*4. The
galleons*); whether the golf is to be built again further south all the same (*h, where it stands*).

### The door: everything is built before anybody is let in (2026-12-08)

**What was wrong.** The game let its visitor in as soon as the world of the game as delivered stood — and only
then heard what the owner had switched on: the files of the extras were fetched **one after the other** (a trip
to the server and back for each: with some twenty on, seconds on a slow line), each was built with the visitor
already walking, the graphics card compiled the program of each material and received each picture the first time
the thing came into view, and the engine — which judges a device by its frames — lowered the sharpness for those
frames and gave it back two seconds a step. Five to ten seconds of stutter and blur, on every visit.

**What was done.** `loadExtras` (src/extras/index.js) asks for all the files at once, and builds each in its turn.
`door()` (src/main.js) is waited for before anybody is let in: it waits until nothing the switches add is being
built (`building === 0`: the extras, the wall of the companions), then gives the graphics card the program of
every material there is (`renderer.compileAsync`) and the pictures of what is in sight (`renderer.initTexture`),
a slice at a time so that the loading screen keeps moving. Somebody who has been here waits behind the loading
screen (*Opening the attractions…*, *Polishing the brass…*); a newcomer has the card meanwhile, and its button
waits if it is pressed too early (*Opening the gates…*, src/ui/Hud.js: `welcome({ ready })`). The engine's
adaptation is off while the door is shut. Twenty seconds at most (`DOOR_MS`), eight of them at most for the
graphics card (`WARM_MS`): then one walks in and the rest arrives as it used to — and the warm-up stops when the
door opens (no work behind the visitor's back). A switch thrown while the game runs is applied as before.

**Tested.** `node tools/door-test.mjs` (12 checks: somebody known, a newcomer, files that never come — see the
README's row; it holds the files itself and counts frames: nothing in it depends on the machine's speed, which
the first two versions of it did — the limit of twenty seconds fell while it counted its frames, then the limit
of eight cut the pictures short: hence `?door=seconds`). `node tools/extras-once-test.mjs` (10: one more, the
files asked for all at once and each once). On the test machine, which has no graphics card: eleven extras built
in about six seconds, and at the quality *Light* 215 materials, 72 programs, 172 pictures (59 million pixels)
on the graphics card when the door opens.

**Not verified.** How long the door takes on a real device, and whether the first seconds are smooth there: only
a visit says (the test machine draws without a graphics card). Phones: the pictures of what is in sight are now
sent all at once instead of as one walks — the same pictures, sooner; a phone short of memory would say so by
losing its graphics context, which the game reports. If that is seen, `warm` is where to send fewer.

### Point 4, the arena: before the wall — and what was not moved (2026-12-08)

The owner's words were: the arena "in front of the sponsors' wall", the minigolf and the karts "onto the plain".
**The ground decides otherwise, and the owner is to be told and to choose** (measured in the page:
`data.heightAt`, every six metres):
- The meadow before the wall of thanks has **one flat terrace** (x −268 to −212, z −74 to −44, at 29.5–30.4 m),
  and the karts' table stands on the flattest of it (66 cm of drop under its 27 × 16 m: there is no flatter place
  that size in the whole valley), the minigolf north of it round its pond of acid, Jump the Logs south of it.
- What looks like a plain east of the terrace, from above, is **a slope of one in six** (28 m at x −215, 17 m at
  x −150): 7.5 m of drop under the karts' table wherever it is put there, 9 to 11 m under the minigolf. Nothing
  else in the valley is flat and free either (a map of it was made: the few flat places are the wheat field, the
  seafront and this terrace).
- The minigolf is built round the pond of acid (`GOLF.acid` is the layout's `ACID`): two of its holes, *The Plank*
  and *The Acid Test*, play over it. Moving the course means making it a pond of its own.

**What was done**: the arena went where its build is at home — a deck on piles —: **on the slope, on the line the
wall looks along** (the wall's own heading, seventy metres from it), its floor a metre over the terrace, reached
by a walkway that leaves the terrace by the karts' table. From its gallery one sees the wall, the games before it
and the whole valley behind. Nothing else was moved: the minigolf and the karts are where the ground is flat.
- `ARENA` (`x`, `z`, `floor`, `shore`) and `RING.ramp` say where; a pile goes into the ground now, or into the bed
  under water (`bed` in `Ring.js`); the deck stands a metre over the highest ground under it because **the grass
  of the meadow is tall and comes through whatever lies lower** (the first build, level with the terrace, had
  grass growing through the planks of its walkway).
- Golf players stand within `ARENA.watch` (46 m) of the ring: their page fetches the RPG's files when a fight
  begins there, as a spectator's does.
- The regulars' map is of the world as delivered (`tools/bake-nav.mjs`): they know nothing of the walkway's
  rails, as of any extra on land.
- **To ask the owner**: is that "in front of the wall"? If the karts and the minigolf are still to go down the
  slope, the karts want a levelled timber terrace under their table (a build of its own) and the minigolf a
  course laid out again for a hillside, with a pond of its own — both can be done; neither is a move.
- **Tested** in a fresh clone of `2627ab8`: the build, `node tools/arena-test.mjs` (34),
  `node tools/arena-two-test.mjs` (17), `node tools/all-extras-test.mjs` (11), `node tools/smoke.mjs`,
  `node tools/play-test.mjs golf` (13), `node tools/play-test.mjs cars` (13) — the neighbours still play —,
  `node tools/rpg-sim-test.mjs` (230), `npm run test:update` (16), `npm test` (358), `npm run test:cf` (271).
  `2627ab8` is what went to production: the workflow ran, *Workers Builds* said success.
- **Not verified**: a fight seen by somebody who plays golf thirty metres away (does it disturb?), and how the
  ring looks from the valley floor in the game drawn light.

### One cause for three of them: the extras were built twice (found 2026-12-07, reading the picture)

Two buttons that both say *Dive* can only be two `dive` extras attached: its action is put first in the list by a
wrapper round `interact.update`, and the second button shows what was first before it (`src/extras/dive.js`).
**`loadExtras` built twice whatever was not finished when it was asked a second time** (`src/extras/index.js`: it
looked at what was built, not at what was being built), and it is asked more than once as every page opens —
`Updates.start` hears the switches, and a moment later the relay is reached and `updates.check()` hears them again
(`src/main.js`, `src/app/Updates.js`: `hear` → `applyRelease` → `loadExtras`, every time, changed or not) — and
again each time the owner flips a switch. With a few extras on and a server next door the first pass is over
before the second comes: no test ever saw it. Online, with some thirty switches on and files that come from far,
the second pass arrives in the middle: **everything from there to the end of the list is there twice** — the last
of the list are `dive`, `weapons`, `bar`, `fish`, `arena`, `galleons`, `under`.
- Point 2 is that, certainly. **Point 1 too, by the code**: the dive lends the world's haze the colour of the water
  while the camera is under the surface, and gives it back when it comes up (`Deep.update`,
  `src/world/zones/places/deep/Deep.js`: it keeps what the haze was). With two of them, the second keeps what the
  first has just changed — the water's colour — and "gives back" that: after the camera has once been under water
  the whole world stays hazed in green-blue until the page is loaded again. The weather has nothing to do with it
  (the sky of the owner's picture is clear). Point 5 very likely (two fishing sessions answer one key: cast and
  strike, show and put away, at once) — **to be tried again by the owner once this is mended, before anything of
  fishing is changed**.
- **Mended, and online since 2026-12-07** (commit `bb85204`; the workflow ran, *Workers Builds* said success): an
  extra that is being built is waited for, never built again (`going` beside `built` in `loadExtras`). `tools/extras-once-test.mjs` (9 checks, no browser: asked twice, six times, at
  any moment; one that fails; the game's own list) — the same test against the code that was online builds each
  extra two to six times. And `tools/all-extras-test.mjs` now asks for all the extras three times while they are
  being built, as a page does, and counts: one fleet, one ring, one fishing, one causeway — and one button to dive
  (against the code that was online: three of each, and *Dive, Dive, Dive*).
- **Tested** in a fresh clone of `bb85204`: the build, `node tools/extras-once-test.mjs` (9),
  `node tools/all-extras-test.mjs` (11), `node tools/smoke.mjs`, `node tools/fish-two-test.mjs` (12),
  `node tools/arena-two-test.mjs` (17), `node tools/galleons-two-test.mjs` (12), `node tools/stones-test.mjs` (17),
  `node tools/extras-test.mjs` (15), `node tools/galleons-test.mjs` (16), `npm run test:update` (16), `npm test`
  (357), `npm run test:cf` (270).
- **Not verified**: the haze itself was not made to stay and then not to stay in a browser — its cause is read in
  the code and taken away; and whether fishing now feels right is for the owner's hands (points 1 and 5 above).

## What the owner asked after that (2026-12-08, evening) — all four done (2026-12-09)

Written by the owner while f was being finished (in French; these are the words, translated):

| | What | Where it stands |
|---|---|---|
| i | **The film**: "make me two more tries of the video (the trailer); the ships should take one second less, and the beginning does not catch the eye enough: so give me three different beginnings; in particular the intro should take five seconds less and hit harder. Make an intro more in the same way for when one arrives as an ordinary player." | **delivered on 2026-12-09**: three films, one for each opening, handed to the owner (files, not in the repository); their tools online (commit `df4b4cd`); and the arrival in the game, behind the switch `arrival`, off as delivered (commit `6426cf4`) — *i, where it stands*, below |
| j | **The arena**: "make the arena at least twice as good: as it is, it is not good enough!" | **online since 2026-12-09, in two steps** — its dress and a little of a show (commit `d811994`; Cloudflare built it), then the champions of the fair, an opponent for who is alone (commit `5a13cea`; Cloudflare built it): *j, where it stands*, below |
| k | **Smoothness**: "improve the smoothness for everybody!!!" — and, a little later: "I find the game lags more than before: is it the bots? the galleons? the new games? what mainly?" | **online since 2026-12-09, in two steps** (commits `88cb699`, `4cd909e`; Cloudflare built both) — measured first: *k, where it stands*, below, says what cost the most, what was done, and what is left |
| l | **The light jetpack**: "make the message one gets with the light jetpack less horrible, and let people do a forward somersault when they double-press [jump] and have no jetpack." | **online since 2026-12-08** (commit `d6bd79b`; Cloudflare built it): *l, where it stands*, below |

**Where the last session stopped (2026-12-09).** The four are done and online; nothing is half-made. What waits
is the owner's word, on things only the owner can judge — none of it was seen moving or tried by hand:
- **the film**: which of the three openings to keep (the others stay in the tool), and the music, which nobody
  has heard;
- **the arrival** (`arrival`, off): whether to switch it on, and whether 5.6 s — 4.2 s for who has been here — is
  the right length (`ARRIVAL` in `src/app/Arrival.js`);
- **the champions of the arena**: whether the first is easy enough and the last hard enough for a person
  (`LADDER` in `champion.js`: `hits`, `takes`, `skill`), and whether a board of who beat The Champion is wanted;
- **the light jetpack**: whether the gauge and the somersault are what "less horrible" meant — if it was the bar
  that offers the Jetpack, or the line "the free day is over", their words are in `src/app/pitches.js`
  (`JETPACK_OFFER`) and `src/main.js` —, and whether the reminders of the shop to who has no jetpack may stay as
  rare as they are now (a minute, then five, where they were eight seconds, then ninety);
- **smoothness**: what is left to gain is listed in *k, where it stands* — the booths of the fair's own games
  first —, and what it gives on a real graphics card, on a phone, was not measured;
- older ones, still open: whether the golf is to be built again further south (it was not moved: it stands round
  the world's pond of acid); whether both ships of the fleet should hold a grudge; when the Dash goes on, whether
  Barnaby and the regulars' scores should have it; the bloom of the RPG; whether the no-jetpack zone over the
  Diver's Rest should go (`lab/NEWGAMES.md` still says nobody stands on it: `lab/` is the owner's to change).
Which switches are on in production is not known from a sandbox: `/admin` says it.

**The order they were taken in** (the owner gave none): l first — the smallest —, then k, then j, then i: the
film shows the arena (its shot *FIGHT*) and the ships (*SAIL*, *FIRE!*), which are the new galleons now, so it was
filmed once the arena was what it would be. Each was published when it was written and tested, as everything before.

- **i** answers a question that was open: the film is to be made again with the new ships. Three films, then:
  each with an opening of its own, seven seconds instead of twelve, and the ships' two shots one second shorter
  together. *5. The film* says where its tools are; `tools/TRAILER.md` has the cut shot by shot. Its last
  sentence asks for something of the game itself: an arrival, for an ordinary visitor, in the manner of the
  film's opening — behind a switch, as every novelty.
- **j**: what "better" is was not said — to be read from the pictures of a round, and asked if they do not say.
- **k**: to be measured before anything is changed (where the time of a frame goes, at each quality), and said
  plainly: a sandbox draws without a graphics card, so what is gained there is the page's own work, not the
  card's.

### i, where it stands (2026-12-09)

**Three films, one for each opening** (25.2 s each: 756 pictures, 1280 × 720, 30 a second — the one before was
31.6 s). What follows the opening is the same in the three.

| Opening (`--opening=`) | Its seven seconds |
|---|---|
| `plunge` | the whole oasis from high over the sea — the word DROP IN on the first picture —, and the lens falls round and down onto a robot on the pier, who waves as it arrives (the spiral of the opening before, the other way and nearly twice as fast) |
| `broadside` | under the guns of a galleon: she fires at the lens, which is thrown back — out astern of two ships that hammer each other, the volcano ahead of them —, then up and away until the whole world is in the picture: ONE WORLD · open to all |
| `liftoff` | low on the boards of the pier, between two rows of robots: one, in gold, runs at the lens, somersaults over it — the somersault of *l* —, and the lens goes up after it like a rocket, rockets bursting on its way, until the whole world is in the picture: ONE WORLD · open to all |

- **Five seconds less**: an opening is seventeen beats (6.8 s) where it was thirty (12 s).
- **The ships, one second less**: `sail` two beats and `fire` three (2.0 s) where they were three and five (3.2 s).
- **Every shot was filmed again** (2026-12-09): the arena as it is dressed now (`fight`: from over its gallery
  first — the floor of sand, the fires, the benches full —, then from inside the ring), the galleons as they are
  drawn now.
- **Where**: `tools/lib/film3-plan.mjs` (`OPENINGS`, `BODY`, `planOf(opening)`), `tools/film3.mjs` (the shots
  `plunge`, `broadside`, `liftoff`; `spiralAt`, `WIDE`: where the three meet; `world`, the long opening of before,
  is kept: `--only=world`, `--opening=world`), `tools/film3-music.mjs` and `tools/film3-cut.mjs` (`--opening=`).
  `tools/TRAILER.md`, *The blockbuster*, has the cut, how each is made again, and what was learned.
- **The files** were handed to the owner in the conversation (three MP4 of 38 MB: `atomic-oasis-plunge.mp4`, `-broadside`, `-liftoff`); they are not in the
  repository, and the frames they were cut from were in the session's scratch folder: to have them again,
  `node tools/film3.mjs <frames>` (about half an hour) and the two commands after it, once for each opening.

**The arrival, as the film opens** — the switch **`arrival`**, off as delivered (`src/app/Arrival.js`). "Make an
intro more in the same way for when one arrives as an ordinary player": with the switch on, whoever walks in sees
the whole oasis first — from where the film's opening has its widest view —, and the camera comes down and round
onto their robot, to where the camera of the walk is: 5.6 s the first time, 4.2 s for who has been here
(`ARRIVAL`). A key, a click, a finger or a step cuts it short, and the camera eases home from where it was. It
keeps over the ground, and over the leaves of the forest (`Forest.canopyAt`, new: the first pictures of it, by the
lane where one arrives, went through the crown of a tree — it is lifted over what the leaves reach, smoothly,
until it comes down behind the robot). The interface steps aside meanwhile, but for one
line (*Any key to skip*), and the engine does not judge the device by those frames. Not for who comes back from a
change of quality or of version, nor for who is led straight to a sky village. In `src/main.js`: `arrival`,
`arrivalDone`, the three lines after the camera of the walk in the loop, and where the visitor is let in
(`plunge`); `Hud.setArriving`; the note of the switch in `public/admin/admin.js`.
`node tools/arrival-test.mjs` checks its way without a browser (it begins where the film opens, ends on the
camera of the walk, never jumps, keeps over the ground and over the leaves, bends when the visitor turns the
camera, is over at once when cut), then the game as built on its own server (as delivered: nothing of it; switched on: a newcomer sees the
whole oasis first, the interface steps aside, the camera comes down behind the robot; who has been here gets the
shorter one, and a key cuts it short).

**Not verified.** Nobody has seen any of it move: the films were looked at as sheets of small pictures and a few
at full size; the arrival was checked by figures (where the camera is, picture after picture) and looked at as
nine pictures of one visit — from one of the places where a visitor is put: the others were not looked at. **The music was
never heard** (made and balanced by figures, as before). Whether an opening "catches the eye" is the owner's to
say — as is which of the three to keep, and whether the arrival is the right length (`ARRIVAL.seconds`, `again`).
On a phone the arrival was not tried.

### j, where it stands (2026-12-09)

What "better" is was not said; the pictures said it: the arena was a round deck with railings in a meadow —
nothing of an arena —, and who came alone found nobody to fight. Three things make it one:

1. **Its dress — online.** `Ring.js`: a floor of sand, a star of gold in its middle; the red fence of the ring is
   a wall of stone with a red rail (the same obstacle: nobody gets over it); ten pillars on it, a fire on each
   (`arena-fires`: one flame drawn twelve times, kept alive by `flicker()`), a banner on both their faces; two rows
   of benches on the gallery, on the side of the valley (`RING.stands`, `rows`, `step`, `aisles`), the second on a
   step — fifty-eight seats (`world.seats`), each looking at the ring —; a gate of stone where the walkway reaches
   the deck, the name over it; five tall flags. Its footprint is what it was (`ARENA.ring`, `deck`): nothing of the
   rules moved. Some 2,500 triangles more, in the materials the deck already had and three more draw calls.
2. **A little of a show — online.** A gong (`gong` in `audio/Effects.js`) and the fires leaping when a round
   begins; when it is won: the fires, three rockets from the edge of the ring, a cheer for who watches.
3. **An opponent for who is alone — online: the champions of the fair.** Most visitors come alone, and alone
   there were only the waves of machines. Now the panel of the lobby offers a robot of the fair to fight: five of
   them, one after the other — Rusty (a Guardian), Sprocket (a Pyromancer), Piston (a Cryomancer), Dynamo (a
   Stormcaller), The Champion (a Voidwalker) —, each better than the one before; the next one is offered, and
   those one has beaten, again (the browser remembers how many: `mmf.arena.rung`). How it is made:
   - `src/world/zones/games/arena/champion.js` — `LADDER` (who they are: class, how far they like to stand,
     `skill`, `hits`, `takes`, colour and paint), `traits(skill)` (how fast it walks, how long it waits between
     two powers, how wide it aims) and `Champion`: its hero lives in a `DuelLink` of its own (given to it: the
     file fetches nothing of the RPG), in which the visitor is a rival; `update(dt, me, cover)` walks it (it
     keeps its distance or comes close, goes round the other, walks into neither the wall nor a stone; a charge
     of its own carries it), casts for it (at what it sees only) and gives back what its powers took from the
     visitor; `casts` is what it cast, to be shown; `struck(n, daze, cover)` is what the visitor's powers did to
     it. Nothing of the page in it: `tools/arena-test.mjs` plays it.
   - `src/extras/arena.js` — `duel()`, `endBout()`, `stepBout()`: the bout is a third way of being in the lobby
     (as sparring is: `round.mine.at` stays `AT.lobby`, so a visitor may walk in — and the champion goes at
     once). Each frame: what the champion's powers took is given to one's hero as a visitor's blows are
     (`brawl.struck(CHAMPION, …)`), what it cast is cast by a ghost in one's own rules (`ghostCast`: one sees it),
     what one's own powers took from its rival is handed to it. Its robot is drawn by the page (a `Character`
     from the factory of one's own robot, its name over it as over a visitor): it is in no room, it is not
     counted among the visitors, nobody else sees it. A bout ends when one of the two is down; after
     `ARENA.limit` seconds it goes to who is the more whole. The action key gives a bout up.
   - How hard they are was set by play between robots, not by hand: `tools/arena-test.mjs` makes each of them
     fight a stand-in of middling skill (the same rules, `skill` 0.5) of every class, six times — Rusty never
     wins (it is left with 86 % less than the stand-in, on average), Sprocket never, Piston never (−40 %), Dynamo
     twelve times in thirty, The Champion twenty-three. A person runs faster than any of them (8.2 m/s against
     3.9 to 6.8), dashes, and hides behind the cover — which a stand-in does not: the last two should be within
     reach of somebody who uses the stones. **Not tried by hand.** If they are too hard or too soft: `hits` and
     `takes` in `LADDER` (what its blows take, what a blow takes from it), then `skill`.

Then, if the owner wants more: a board of the champions (who beat The Champion, in how short a time; it needs a
board on the server — at the end of `BOARDS`); the champion shown to who watches (today a watcher sees the
visitor's powers and nobody in front of it: the champion would have to travel, or be played by every page from a
seed and the clock everybody shares); names and bars of the fighters on a board over the gate.

**Looked at** (pictures, Balanced quality): the arena from the meadow, from above, from inside the ring, from the
benches — a robot sitting on the second row —, the gate.
**Tested**: a robot walks through an aisle up onto the step, is stopped by a bench, by the wall and by a pillar,
sits on a bench of each row; `arena-test` (49 checks: ten of them the champions'), `arena-two-test` (24: six of
them the champions' — offered, met, struck and striking, fallen and the next one offered, given up, gone when a
visitor walks in), `all-extras-test`, `smoke`, the audio test, the RPG's own two.
**Not verified**: by hand — how a bout feels, whether the first champion is easy enough and the last hard
enough for a person —, at night (the fires are bright shapes: nothing lights the stone), on a phone (the powers
under a finger against a champion).

### k, where it stands (2026-12-08)

**What was measured** (a sandbox draws without a graphics card: frames a second mean nothing there; the time the
page's own script takes for a frame, the draw calls and the triangles do). On the Balanced quality, from the
plaza, looking up the pier:

| | Script, ms a frame | Draw calls a frame | Triangles a frame |
|---|---|---|---|
| The game as delivered | 6 to 8 | 311 | 650,000 |
| … with the galleons | + 1.4 | **437** (+126) | 758,000 |
| … with every extra on | 15 | **708** | 1,100,000 |
| … with sixty regulars (44 of them drawn) | **+ 4 to 5** for good, and + 20 to 40 while their ways are worked out | + 40 | + 30,000 |

- **The regulars were the first cost.** Not their drawing: the matrices of their bones — fifty and more a robot —
  were worked out three times a frame (once for each pass: the shadows, the mirror of the water, the picture), for
  every robot, in sight or not: 3.2 ms a frame with sixty of them. And when they come — a visitor arrives, the
  switch goes on — the ways of all of them are worked out at once (2 s of work for sixty, here), which took over a
  fifth of every frame until it was done.
- **The galleons are the heaviest thing to draw**: six ships of ten meshes each, drawn in the picture and again in
  the mirror of the water — 126 draw calls of a frame, from anywhere the sea is in sight.
- **The new games together**, seen from the plaza: the raft's river 65 draw calls, the slide 35, the spiral's tower
  30, the walls 25, the machine of girders 20, the others under 15 each. Each is merged by material, none is hidden
  with distance.
- The scratch tools that measured it are not in the repository (they are a few lines each: a page opened as a
  visitor, a place, `engine.perf`, the browser's own profiler through `Profiler.start`; hiding each child of the
  scene in turn and counting what a frame then draws).

**Step 1, online since 2026-12-09** (commits `88cb699`, `47fd195`; Cloudflare built it. Not behind a switch: it
draws the same picture): the matrices of the scene are worked out once
a frame — by the picture; the shadows that follow the camera and the mirror take them as the last picture left
them —, a robot that is not in sight is left alone altogether, and the working out of the regulars' ways takes an
eighth of a frame at the most (it was over a fifth). With sixty regulars the matrices went from 3.2 ms a frame to
0.8. Looked at: a robot's shadow on the pier, a swimmer's reflection in the pond — as before.

**Step 2, online since 2026-12-09** (commits `4cd909e`, `889d970`; Cloudflare built it. The same picture from
where one stands; from afar, plainer where nobody can tell): a galleon
further than 75 m from the lens is three meshes instead of ten (`Galleon.js`: the far meshes are built from the
same parts, the textures replaced by their mean colour; `Galleons._place` shows the ones or the others — looked
at side by side at 44 m: the same ship without her ropes); the headland of the Wild River and the trough of the
slide are one mesh each while none of their pieces is near (`_whole`); on the Balanced quality the mirror of the
water is refreshed one frame in two, on the frames the shadows skip. From the plaza with every extra on: **737
draw calls a frame down to 531**, the galleons 127 → 30, the river 65 → 21, the slide 35 → under 10.

**Two checks were made exact on the way** — both failed for no fault of the game, and would have again: the
arena's two-browser test depended on what the clock had raised on the ring between the two robots (it now checks
that both browsers see the same cover, then keeps the ring bare for the fight: `arena.bare`); the galleons' compared
where two pages had the fleet without knowing for which moment each had placed it (`galleons.fleetT` says).

**What is left, by what it would save** (from the plaza, every extra on, a whole frame): the fair's own games
zone 209 draw calls — the booths of the pier are 72 of them, seven a booth —, the forest 49, the spiral's tower
35, the pier 23, the walls 14, the machine of girders 12, the waves 11; what an extra's zone works out every frame
when nobody is near (the karts' table and the waves: a quarter of a millisecond each; 1.75 ms for all of them);
the working out of a regular's way (39 ms a chapter here: the search itself).

**Not verified**: a real graphics card, a telephone — the gains are those of the page's own work, measured here.

### l, where it stands (2026-12-08)

**The somersault, and a gauge for the light jetpack. Not behind a switch**: it changes what every visitor has, and
was asked for as such.

- **A somersault.** "Jump" pressed again in the air when no jetpack lights — none, the light one out of breath,
  one that has burnt out, a place where none works — turns the robot once round, forwards, in six tenths of a
  second, with a sound of its own. **The jump is what it was**: as high, as long (the walk test measures both). It
  travels in the state of the robot like any other (`ANIM.flip = 11`; the relay lets 0 … 15 through), so
  everybody sees it; a page of an older version shows such a robot standing in the air for that half second.
- **The light jetpack out of breath says nothing any more.** No line of words and no buzzer when it is asked
  for too soon: the robot turns its somersault, and a small gauge at the bottom of the screen — it fills during
  the fifteen seconds, from the moment the jetpack has fired — gives a start; it says "ready" for a moment, and
  goes. The offer of the Jetpack that comes with that moment (once in five minutes at the most) is as it was.
- **Who has no jetpack is reminded of the shop less often**: the short line once a minute at the most (it was
  every eight seconds), the long one with its button once in five minutes (it was ninety seconds) — a press is a
  somersault now, made for its own sake. **The owner's to say if these should come as often as before.**
- Where: `src/player/PlayerController.js` (`FLIP`, `flip`, `flipped`), `src/player/Character.js` (`ANIM.flip`,
  `flipT`: the turn about the middle of the body, as the dive's), `src/audio/Effects.js` (`flip`),
  `src/main.js` (the frame of the walk: the gauge, the sound), `src/ui/Hud.js` (`setJet`), `src/ui/styles.css`
  (`.jetbar`).
- **Tested**, from a fresh clone of the commit: the build, `npm run test:walk` (70 checks: one more — the
  somersault: once round, the jump unchanged, none when a jetpack lights; and the Lite out of breath: a
  somersault, the gauge, the offer), `npm run test:shop`, `node tools/offers-test.mjs`, `npm run test:audio`,
  `npm run test:duo`, `node tools/smoke.mjs`.
- **Looked at** (pictures): the gauge at a desk and on a phone (between the stick and the buttons), the robot
  half-way round.
- **Not verified**: by hand; and **whether this is the message the owner meant** ("make the message one gets
  with the light jetpack less horrible"): if it was the offer of the Jetpack at the bottom of the screen, or the
  line about the free day that is over, their words are in `src/app/pitches.js` (`JETPACK_OFFER`) and in
  `src/main.js` (the frame of the walk, `player.noJet`).

## 3. The stepping stones (`stones`)

**What it is.** A wicket in the railing at the far end of the pier, in front of the arch of *No Touch Lava!*; a
timber stair down the outside of that end, on piles (25 risers of 17 cm), to a landing 38 cm over the sea; ten
six-sided columns of basalt standing in the water, a hand apart, in a slow curve of thirteen metres; a shelf of the
same columns at the foot of the cone, with an arch: one asks to play there as under the arch of the pier, and is
put back there when the round is over. The cone is a wall now. Nothing of it is built unless the volcano is there
(`lava`).

**Where.** `src/world/zones/places/Stones.js` (what is built, what one stands on: `STONES` has its measures),
`src/extras/stones.js` (the extra: it waits for the volcano), `tools/stones-test.mjs` (17 checks). In the game
itself: the wicket (`WICKET` in `layout/layout.js`, `PierZone.wicket`, `World.wicketRail` — shut, the railing is
as it was), and `Lava.gates` (the places one asks at). The README says how it holds together (*The stepping
stones*, under the tables of the games).

**What the tests found while it was written.**
- A walker fell in the water between two stones as soon as the next stood four centimetres higher, and a runner at
  every gap: the controller drops whoever is over a gap by a fifth of a metre and more in one frame
  (`PlayerController`: the feet follow the ground). The way is now carried from the middle of each stone to the
  middle of the next — a strip for who is on foot —, and the stones are turned flat side to flat side.
- The map of the regulars (`public/assets/world/nav.bin`) is of the world as it is sealed: the railing in three
  pieces is another world to it — **`npm run bake:nav` was run again**, as after any change of the world.
- The regulars' test, run for it, failed one check in two runs out of two — after ten without it: *each is
  somewhere one can be* took a regular for out of place. Once a swimmer at the steep bank of the pool of the
  tower, on a square of the map that is bank already, a square from water three metres deep (the water is
  known by the metre); once one that hopped off the platform under the wheel, 0.9 m over the deck, and was a
  jump and a half over the deck a step later. Nothing to do with the pier: **who is in the room depends on the
  hour**, these runs were the first of an evening, and other regulars go other ways than those the check's
  bounds were set on. The check now takes a swimmer one square from deep water, and holds a jump against the
  highest ground a metre round. It may find another such at another hour: look at what it names before
  believing it (a place, a pose), and at `tools/preview/regulars/` for the pictures of the run.

**Tested** in a fresh clone of `2487131` (2026-12-07): the build, `node tools/stones-test.mjs` (17),
`node tools/play-test.mjs lava` (13), `node tools/all-extras-test.mjs` (9), `node tools/lava-test.mjs` (36),
`node tools/smoke.mjs`, `npm run test:update` (16), `npm test` (357), `npm run test:cf` (270); and
`node tools/regulars-test.mjs` (61) in a fresh clone of `96e9f61`, two commits on, which differs by that test
alone. `96e9f61` is what went to production.

**Not verified.** How it feels: a test that passes says that one gets across, not that it is a pleasure — the
owner is to try it. The pictures are of the game drawn light (`?q=low`).

## 2. Fishing (`fish`)

**What it is.** By any water the action key casts a line: deep water from the pier, the shallows from the beach
and the stones, fresh water from the banks of the four ponds, the pool of acid. The float lands where one looks;
a twitch is a nibble (who strikes then has lost it); when it goes under one strikes, and fights: a bar held up
round what is on the hook (`Space`, or the round button on a phone) until the line is in. The catch is held up
over the robot — its model, at its length —, a card says what it is, and it goes into the fish book (`J`).
**Seventy-five things to catch**: fifty-five fish and animals, twenty lost things; five rarities; lengths drawn
round a usual one; one in forty or so *Golden*, fewer *Atomic*. **Five rods**, handed over as the book fills.

**Where.** `src/world/zones/games/fish/species.js` (the table: names, waters, rarities, sizes, how each fights,
what its card says), `rules.js` (a cast told whole by its seed; the fight, a step at a time; the bot's hand),
`Fishing.js` (the rod, the line, the float, the models, the session that holds the player), `src/extras/fish.js`
(the interface, the book, what the others are told), `public/assets/fish/` (74 free models, 9.5 MB, each read
when it is first needed), `tools/fish-test.mjs` (24 checks; `--rules`: the ten without a browser), `tools/fish-two-test.mjs` (12 checks:
two browsers on the game's own server — what the others see). The README has its paragraph (*Fishing*) and its
credits.

**The models** are Quaternius's, public domain (CC0), as their author made them — the *Animated Cute Fish Pack*
mostly. They came from the mirror the RPG's handoff names (`trebeljahr/quaternius-showcase`, a sparse checkout);
its `LICENSES.md` said CC0 for every pack on 2026-10-10. Still there, unused: six lures, docks, a boat — and
`ships_pack` (a sailing ship, a viking boat) and a cannon, for the galleons.

**What was found while it was written.**
- A model is measured point by point where its bones put each (`measure`): three.js's own box of the crab is not a
  number. What is kept of a model's colours hangs on its geometry, not on the object: a copy of the object copies
  what hangs on it as text.
- The fish are made standing on their tails: each is turned so that its longest side lies across the robot's
  shoulders and the next one stands up.
- The game's stylesheet has a `.size`, a `.rare`, a `.tags` of its own: the card's classes are all `fish-…`.
- The sea is under the pier: a float does not land where something stands over the water (a deck, a stone), and
  one is "in the water" by one's height, not by where one stands on the map.

- The others are told where the float is from the moment it leaves the rod — in the air too (state 1): a check
  that looks for it "on the water" has to wait until it is there. And a note of the HUD lasts until the next one:
  a test that moves the camera (which says so in a note) has lost the note it wanted to read — `fish-two-test`
  keeps what `hud.note` is given.

**Tested** in a fresh clone of `93a353c` (2026-12-07): the build, `node tools/fish-test.mjs` (24),
`node tools/fish-two-test.mjs` (12), `node tools/all-extras-test.mjs` (9), `node tools/smoke.mjs`,
`npm run test:update` (16), `npm test` (357), `npm run test:cf` (270). `93a353c` is what went to production.
(One thing came after it and rides with the next delivery: the fish book, open, is over the button of the keys.)

**After the owner tried it** ("catastrophic: one does not understand how to fish, and there is no time to see the
fish — one presses a key and everything goes away fast"). Two things were behind it. The first was not fishing's:
the extra was there twice (see *One cause for three of them*, above), and one key was a cast and a strike, a catch
shown and a catch put away. The second was: what to do was a box of five lines at the top of the picture, read
once or not at all — and it covered the middle of the picture —, and a catch went as soon as a key was pressed,
while the hand that had been reeling was still on that key. Now (`src/extras/fish.js`, `Fishing.js`):
- **A catch is there to be looked at**: held up nine seconds (`HOLD`), and nothing puts it away during the first
  second and a half (`LOOK`; the session says `ready` after it); then one press casts again, and the card says so.
- **What to do is said in the middle of the picture, a step at a time** (`.fish-coach`): *Wait for a bite…* (the
  float goes under, a bell rings: press Space at once), *Not yet…* on a nibble, *Hold Space to reel in* (keep the
  fish inside the green), to who has caught fewer than six kinds (`NOVICE`) — and **NOW!**, when it bites, to
  everybody. The long list of keys is no longer opened over the picture (`H` shows it).
- The bar of the fight stands beside the middle of the picture on a wide screen, not at its edge.
- `tools/fish-test.mjs` has two more checks (26): the catch that stays, and what is said at each step.
**Not verified**: whether it is clear and pleasant now — **the owner is to try it again**; a phone (the same
words say "the round button": nobody held one).

**Not verified.**
- How the fight feels, and whether the numbers are right: a bot lands everything, slow hands lose a quarter of the
  epic ones on the first rod — that is what the rules say, not what a hand says. The owner is to try it.
- A real telephone: the round button is there and takes a finger; nobody held one.

## 1. The arena (`arena`)

**What it is.** A round timber deck on piles on the slope of the north-western meadow, before the wall of thanks
(its middle at (−196, −58) of the game's world, its floor at 30.9 — since 2026-12-08: see *Point 4, the arena*,
near the top; it stood in the bay, at (74, −44), at first), with a ramp and a walkway from the terrace of the games. In its middle the ring, inside a red
parapet nobody gets over; round it a gallery. Under the arch on the gallery the action key lets one in: a panel —
the five classes of the RPG, the powers of the one chosen (its first power and its greatest are worn anyway; one
takes four of the others), *Ready*, *Spar with machines*, *Leave the ring*. Alone one waits, or spars (waves of
the RPG's machines). With two in, thirty seconds; with everybody ready, three. Then the round, two to five robots,
each for itself, until one stands. Who falls goes down as the fair has it ("Knocked out by …") and stands again
on the gallery, out of the round; the winner stays in the ring, in the lobby of the next round. Who stands within
46 m of the ring is shown the powers of those who fight or spar.

**How it holds together** — read this before touching it.
- **Nobody referees, and the server is not changed.** Every page runs the RPG's own rules for its own hero and
  tells the others, through the relay's small message (`Presence.sendThing`, kind 3; `rules.js`: `OP`): *here*
  (twice a second: what it is at, its class, its six powers, what it has left, what it is under — and, from who
  keeps the time, the phase, the round, when it changes, who won), *cast* (a power, from where, which way), *hit*
  (who was struck, for how much — several in one message) and *daze* (frozen, slowed, shocked for so long; thrown
  so far). **Who throws says what it struck; who is struck takes it** (`Brawl.struck` → `Instance._harm`: its
  shield first, nothing while it dashes, less under a ward — the rules' own way). It is a toy among visitors: a
  browser that lies wins, and nothing is kept of a round.
- **A ghost and a rival** (`src/rpg/play/DuelLink.js`). In one's own instance each of the others is a *ghost* — a
  hero, number 1000 + its visitor's, that casts what its page says it cast (`ghostCast`): it is drawn, and what it
  strikes counts for nothing — and a *rival* — a machine of a family of its own (`rules.js`: `duelTables`), put
  back where its robot is drawn before every step, that does nothing and has a thousand million of health. One's
  powers strike it as they strike any machine: what they take, what they freeze, how far they throw is read off
  it after each step (`_reap`) and told. So **every kind of power works between robots and the rules do not know**
  (`tools/arena-test.mjs` casts every one of them — fifty).
- **The time of a round** is kept by the contender with the lowest number (`Round`: `host`, `tick`, `word`); the
  others go by what it says; when it leaves — with a word or without — the next lowest carries on from the time
  it had. Who lies where the last round left it is not counted for the next.
- **The numbers between heroes** are `DUEL` (`rules.js`), applied by `duelTables` to a copy of the RPG's tables
  (which are not touched): integrity ×9, shield ×7.5, what mends a shield ×2 to ×4, a freeze ×0.4 and never over
  1.6 s, no power waits more than 30 s, the greatest not before 12 s into a round. With these, two bots that never
  miss take 11 to 45 s to finish each other (the test prints the table, class against class).
- **The RPG's files are not the fair's** (`docs/rpg/HANDOFF.md`, *The arena of the fair*): the extra asks for
  `src/rpg/rpg.js` — one file of its own in what is built, `assets/rpg-*` — the first time somebody walks in or
  watches, and takes from it `Brawl`, the tables, a power's icon and card. `Fight` got three methods that make
  its lands, its link and its panel (`_lands`, `_link`, `_bag`) and one for where a caster's feet are (`_feet`);
  `Brawl` (a `Fight`) gives its own. At `/rpg`, for an administrator, both would be mounted on the same robot:
  nobody has tried it.
- The arena is not one of the games with a board (`LAB_GAMES` in `src/main.js` makes a board for each): the game
  knows a round is on by `app.arenaRun()`.

**Where.** `src/world/zones/games/arena/rules.js` (the place's measures, the round, what travels, the numbers
between heroes — nothing of the page in it), `Ring.js` (what is built, what one stands on, the arch),
`src/rpg/play/DuelLink.js` and `Brawl.js`, `src/extras/arena.js` (the way in, the panel, the round as the page
lives it, the wire). `tools/arena-test.mjs` (34 checks, no browser), `tools/arena-two-test.mjs` (two browsers on
the game's own server). The README has its paragraph (*The arena*).

**Three more powers a class** (the owner's words: "perhaps three or four more powers a class") came in a second
step: fifteen lines in `src/rpg/tables/powers.js`, all of known kinds — a class knows ten now, and one takes four
of eight. `docs/rpg/HANDOFF.md` names them (*Three more powers a class, since the arena*). The RPG has them too.

**Tested** in a fresh clone of `185a57a` (2026-12-07): the build, `node tools/arena-test.mjs` (34),
`node tools/rpg-sim-test.mjs` (230), `node tools/arena-two-test.mjs` (17), `node tools/fish-test.mjs` (24),
`node tools/all-extras-test.mjs` (9), `node tools/smoke.mjs`, `node tools/rpg-test.mjs` (105),
`npm run test:update` (16), `npm test` (357), `npm run test:cf` (270). `185a57a` is what went to production.
That day the workflow of GitHub did not start for the push (`startup_failure` on the work branch, no run at all
for the production branch): the site was built all the same — the check *Workers Builds* of the commit said
success a minute after the push. It is that check that says whether the site was built.

**Still to do.**
- A board of the champions; a count of the rounds won; a name over the ring on the map (`PLACES` in
  `src/main.js` is made when the game starts: an extra cannot add to it).
- A phone: the tiles of the bar take a finger (`Brawl._taps`) and the camera aims; nobody held one.

**Not verified.**
- **Whether it is fun**, and whether the numbers are right: bots that never miss say a round ends, not that it
  is a good fight. The owner is to try it — with somebody: alone there are only the machines.
- More than two in a round, in browsers: the rules' test plays up to five pages, the browser test two.
- What a slow line does to it: who throws decides what it struck, from where it saw the other.

## 4. The galleons (`galleons`)

**What it is** (as moved on 2026-12-08, after the owner's word that they "take too much room in the bay": see
*Out of the bay*, below). Four galleons lie at anchor in a line out at sea, two hundred metres beyond the end of
the pier, each in its livery; each has its name on a board at the far end of the pier (the south corner of its
rail, from where one sees them past the cone). By a board the action key gives one the helm — one is aboard at
once —: the robot stands at the wheel, the camera goes round the ship. `W`/`S`: more sail, less sail (four settings);
`A`/`D`: the rudder. Looking out over a side shows six marks on the sea — where that side's balls would fall,
further off the higher one looks —; a click or `Space` fires it; four seconds to load again. A hull has 100, a
ball takes 7; at nothing the ship goes down, and her captain stands on the pier again; she lies at anchor
fourteen seconds later. Two more galleons — the fleet — sail a round of the open sea east of the anchorage (560 m,
two minutes) and fire back at a captain whose balls struck one of them in the last fifty seconds, when that
captain is within 78 m and abeam of them (their gunners train their guns: they do not fire straight across their
keel as a captain's do); each has 160, and is back fifty seconds after going down. Who does not fire on them is
left alone.

**How it holds together** — read this before touching it.
- `rules.js` (nothing of the page in it): `SHIP` and `FLEET` (the numbers), `sail` (a moment of sailing; `free(x,
  z)` says where a hull has water), `broadside` / `fly` / `fall` / `layFor` / `strikes` (the guns), `BERTHS`,
  `ROUTE` and `Way` (the fleet's round: a smooth closed way through points, known by how far along it one is),
  `fleetAt(k, t)`, `packShip` / `readShip`.
- **Who decides what.** A ship is its captain's page's word (`OP.ship`, four times a second: where, which way,
  how fast, rudder and sails, what it has left, how many it sank, its berth, going down or left). A broadside is
  told once (`OP.fire`: where from, heading, side, how high, a seed) and **every page flies the same balls**
  (`Galleons.fire`, `update`). **A page says what strikes its own ship** (`OP.hit`) — one sees the balls come,
  and may turn away. The fleet is where the clock says (`fleetAt`), the same on every page; **of its own balls, a
  page says what they take from the fleet** (`OP.hit`, which = 100 + the ship), and every page adds it up; what a
  captain's page knows of the fleet is said every three seconds (`OP.fleet`), so that who comes later knows too.
  The fleet's own broadsides are fired by the page of the captain they are aimed at, and told like any other.
  What struck is told with the ship's own word, a few at a time: the relay takes eight messages a second.
- **Where a hull has water** (`free`, in the extra): inside the sea of the great ships (`SEA` in `rules.js`: the
  open water east of the bay, x 300 to 508 — the map knows the bed as far as 512 —, z −230 to 200), 2.7 m of
  water or more, nothing standing in it (`col.groundAt(x, z, 1e4)`). Who runs into its edge is told which edge
  it is: the bay, or the end of the charts.
- **What is drawn** (`Galleon.js`): one group for each livery, made once and cloned; the ship's frame is +z to
  the bow, y up, the waterline at 0. `Galleons.js` puts each where it is (the swell, the heel, down by the stern
  as it sinks), flies the balls, and makes smoke, white water and splinters out of the world's own sparks and
  ripples.
- The captain is the walker's `driver` (as in a game): the robot is put at the helm each frame; the camera is
  set after the rig, from the rig's own yaw, pitch and distance.
- Like the arena, the galleons have no board: the game knows one has a ship by `app.galleonsRun()`.

**Where.** `src/world/zones/games/galleons/` (`rules.js`, `Galleon.js`, `Galleons.js`), `src/extras/galleons.js`,
`tools/galleons-test.mjs` (16 checks, no browser), `tools/galleons-two-test.mjs` (12 checks: two browsers on the
game's own server). The README has its paragraph (*The galleons*).

**What the tests found while it was written.**
- **The relay carries no number over ten million** (`THING_LIMIT`), and drops the whole message that has one: the
  first broadsides were told with a seed of thirty-one bits, and no other page ever heard of them — the test saw
  balls on the other page all the same, which were the fleet's. A seed is under nine million now (`newSeed`).
- **The relay hands a message on to those within 160 m of who sends it** (`THING_REACH`): the bay was larger —
  a ship further off than that lay at its berth on one's page until one came nearer. *(No longer: since the ships
  went out to sea their kind is handed on 560 m — `THING_FAR`, below.)*
- **West of the island there is not 2.7 m of water**, and the ships at their berths swing their bows nearly twenty
  metres out: the fleet's round keeps east of the pier, in the deep water (the two-browser test asks the real
  world for water under every hull all along it, and at every berth).
- The fleet first fired on any captain within its reach — on one who had just left a berth, too: it fires back
  now, and only then.
- The smoke of the guns is the world's own sparks (`world.sparks._spawn`: under a glow of 1 a puff hides what is
  behind it): a picture taken with the game's clock running slow, before the side was loaded again, showed none
  because no shot had been fired.
- **The fleet is where the clock says, which no test chooses.** The two-browser test passed three times in the
  working folder and failed in the fresh clone: the step where Alice fires on the fleet put her fifty metres from
  where The Golden Goose would be a little later and looked no further. Asked of the real world for every moment
  of the round (a scratch script: the same search, `free` and all), that place was wrong for a good part of it —
  the other ship came by first (she struck it, **both fired back**: the grudge is the whole fleet's, and where the
  two cross a captain takes twelve balls at once, 84 of her 100), or the place was more than 160 m from the pier
  where Bob watches (the relay did not hand him her word), or there was no free water at all. The test now takes
  a place that suits whatever the hour (water, away from every other stretch of the round and from the berths,
  the other ship out of reach until the step is over, near enough to Bob) and waits for the fleet to sail on if
  there is none; either ship may be the one she strikes; and a lost ship is said, with her page's notes, instead
  of stopping the run. **What depends on `sharedNow()` is not the same from one run to the next: a check that
  meets the fleet must hold all round its round.**

**Tested** in a fresh clone of `27e1271` (2026-12-07): the build, `node tools/galleons-test.mjs` (16),
`node tools/all-extras-test.mjs` (9), `node tools/smoke.mjs`, `node tools/stones-test.mjs` (17),
`node tools/arena-two-test.mjs` (17), `npm run test:update` (16), `npm test` (357), `npm run test:cf` (270) —
and `node tools/galleons-two-test.mjs` failed there (above). In a fresh clone of `8f06b70`, which differs by that
test alone: the build, `node tools/galleons-test.mjs` (16), and `node tools/galleons-two-test.mjs` (12) twice,
at two moments of the fleet's round. `8f06b70` is what went to production: the workflow ran, and the check
*Workers Builds* of the commit said success a minute later.

**Out of the bay** (2026-12-08). The owner, having tried them: "the galleons must be much further out to sea
after all: there, they take too much room in the bay."
- The berths along the head of the pier are gone; `BERTHS` is the anchorage (x 340, z 40 to 172: 194 m from the
  end of the pier, sterns to the bay) and, for each, the place of its board on the pier (`quay`; `BOARD_YAW`).
  One is put aboard, and put back before one's board (`ashore`).
- `SEA` is theirs and the bay is not; the fleet's `ROUTE` is an oval of that sea, seventy metres east of the
  anchorage (who weighs anchor has room to gather way).
- **The relay hands the ships' word on further than the others**: `THING_FAR = { 4: 560 }` in
  `server/protocol.js` (the Worker runs the same file). Without it nobody on the pier knew which ship was taken —
  two captains could have asked for the same one — nor saw anything of what happened out there. It is the one
  thing of the server that the galleons changed; `tools/net-test.mjs` has its check (a ship's word reaches who is
  400 m away, a boat's does not; 700 m away, nothing).
- The tests were rewritten for it (`galleons-test`: the sea, the anchorage, the boards; `galleons-two-test`:
  Alice aboard two hundred metres out, Bob watching from the pier).
- **The film shows them along the pier** (it was made the day before): its shots `world`, `fish`, `sail`, `free`
  and `title` are to be made again once the arena has moved too (`tools/TRAILER.md`).
- The fleet's first round ran six metres from the tower of the Spiral of Death when that extra was on (the
  two-browser test switched on the volcano and the stones only, and never saw it): out at sea there is nothing.
- **Tested** in a fresh clone of `17025e7`: the build, `node tools/galleons-test.mjs` (16),
  `node tools/galleons-two-test.mjs` (12) twice, `node tools/all-extras-test.mjs` (11), `node tools/smoke.mjs`,
  `node tools/stones-test.mjs` (17), `node tools/fish-two-test.mjs` (12), `node tools/arena-two-test.mjs` (17),
  `npm run test:update` (16), `npm test` (358), `npm run test:cf` (271). `17025e7` is what went to production:
  the workflow ran, *Workers Builds* said success.
- **Not verified**: how it feels to be put aboard two hundred metres from where one stood (nobody rows one out:
  one is there), and whether the sea is the right size — the owner is to say.

**Still to do, or to decide.**
- A count of the ships sunk that outlives the visit; a board at the pier. Wind. Boarding. More than one aboard.
- Whether a captain who strikes one ship of the fleet should be fired on by both (as now) or by that one alone:
  where the two cross it is the difference between a hard fight and going down in ten seconds.
- What the fleet has left is known on a page only while a captain is at sea (it is said with a captain's word,
  every three seconds): who comes when nobody sails sees the fleet whole.
- The galleons do not stop the *boats* of other games (the raft, the regatta are elsewhere), nor swimmers: one
  swims through a hull. The regulars never go to sea.
- A phone: the stick sets the sails and the rudder, the jump button fires; nobody held one.

**Not verified.**
- **Whether it is fun**, and whether the numbers are right (how fast, how far the guns carry, how many
  broadsides a hull takes): the tests say two ships can find, hit and sink each other, not that it is a good
  fight. The owner is to try it — with somebody, and alone against the fleet.
- More than two captains at once in browsers.
- What it costs to draw on a slow machine: a galleon is some six thousand triangles, six of them at the most are
  in the bay with nobody at sea.

## 5. The film

**What it is.** Since 2026-12-09, **three films of twenty-five seconds**, one for each opening (*i, where it
stands*, above, says which and why): seven seconds of an opening — a plunge from the sky onto a robot on the pier, a
galleon that fires at the lens, a robot that somersaults over it —, then a shot a second,
each with a word that hits the screen — UP TO 200 (live players), RIDE, RACE, FISH, FIGHT, SAIL, FIRE!, JUMP (on
Mostly Up), DANCE, GAMES · AND GAMES · AND MORE, TOGETHER (a heart of eighty-four robots on the pier, from above),
FREE · NOW — and the name. (The film before them, of 2026-12-08: thirty-two seconds, 948 pictures, opening with
twelve seconds of one move — a robot waves in the open of the pier's deck, and the picture goes round it in a
spiral, out and up at once, until the whole oasis is in it: the opening `world`, kept in the tool.)
`tools/TRAILER.md`, *The blockbuster*, has the cut shot by shot, how
it is made again, and what was learned making it.

**Where.** `tools/film3.mjs` (the pictures: the stage, the robots, the words and every shot — all in one function
that runs in the page), `tools/film3-music.mjs` (the music, written sample by sample: no sample file, nothing
borrowed), `tools/film3-cut.mjs` (ffmpeg), `tools/lib/film3-plan.mjs` (the beats, the words and the guns, for the
three). Nothing of the game was changed for it.

**The third film (2026-12-08).** The owner, of the second: the opening "lacks WOW" — faster, circular, the whole
oasis and the cove while it zooms out —, "up to 200 live players" where it said "100 robots", the jump on Mostly
Up; and, seeing the first pictures of the new opening as they were filmed: "the robot must not be hidden by rails".
Done and delivered the same day (`world`, `crowd`, `climb` and `title` filmed again, the music made again): the
robot stands in the open of the deck and the lens climbs over everything before it is as far out as anything
stands (`tools/TRAILER.md` says how, and what the first try got wrong).

**Still waited for**: what the owner says of the three openings — which to keep — and of the music, of which
nothing was said yet. (The galleons changed, and so did the arena: every shot was filmed again on 2026-12-09.)

**Not verified.** **Whether it is "the best film in the world"** is the owner's to say — and **the music was never
heard**: it was made and balanced by figures (how loud each second is, how much of it lies in each band) and by a
picture of its spectrum. If it does not please, the pictures stand without it: any other music 25.2 s long, 150
beats a minute from 6.8 s on, falls on the same cuts (`node tools/film3-cut.mjs <frames> <other.wav>
out.mp4 --opening=<which>`).

## To know (for all five)

- The lab's documents are under `lab/` (`GAMES.md`, `NEWGAMES.md`, `INTEGRATION.md`), and **`lab/` is changed only
  when the owner asks**: what is written about these five is in the README and here.
- An extra is `src/extras/<id>.js` with `attach(app)`; its switch goes in `RELEASE` (`src/app/config.js`), in
  `EXTRAS` (`src/extras/index.js`), in `EXTRA` (`src/main.js`) and in `SWITCH` (`public/admin/admin.js`).
- Free models: the RPG's handoff says where its own came from and how they were fetched (Quaternius, CC0: a
  mirror on GitHub, a sparse checkout) — the README's *Credits* names every one.
