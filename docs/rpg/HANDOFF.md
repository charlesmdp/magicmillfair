# Atomic Oasis RPG — handoff

Where the work stands, for whoever continues it (a person, or another assistant). Read `ARCHITECTURE.md` first: it is
the plan. This file is brought up to date at every delivery. The rules of the whole project (the owner, what is
never to be done, how things go online) are in `CLAUDE.md`, at the root.

## Start here

**Everything described in this file is in the repository, and production follows the work branch a tested step
at a time** (the owner's word, below; `git log origin/claude/busy-ptolemy-7mspwe -1` says where it stands): the RPG
laid over the fair, five classes that play five ways, powers drawn as surfaces, painted icons, a sixth power for
each class on the key `F`, the build chosen in the town, ten powers for each class, a card for every power, the
components made plain, the machines drawn with models — and no machine in the Oasis any more: lands of their
own, each reached through its rift — five of them: the Ash Flats, the Shattered Peaks, the Frost Hollow, the
Overgrowth, the Silent City —, and, the last step made, the beginning of an adventure: rifts that open with the
cores of the Guardians rather than by level, ground one climbs, chests, a vault, and an ability to win in one land
that opens the heights of another (see *The adventure*) — ten more families of machines, each with a way to
fight of its own (see *Ten machines that fight each their own way*) — and, on every land, places to go to:
outposts to take, beacons to climb and light, ruins, survivors to free, a root of the corruption to destroy, a
camp where one rests by the fire — each dressed with things of its own —, with trails between them and a map of
the land (see *The places of a land*). Both owner's switches are **off**: only
an administrator sees the RPG, at `/rpg`.

**The owner's word on publishing**, given on 2026-12-04 when asked in so many words: *each step of the RPG, once
tested, is put online without asking again — the two switches staying off.* "Tested" is the fresh clone of the
commit (the rules, the browser, the fair's smoke test) and a look at the deploy's outcome afterwards. It covers
the RPG's own steps (`src/rpg`, `tools/`, `docs/`); what changes the main game, what is sold, and turning a
switch on are still asked first.

**The owner has played it three times.** What they said the second time is answered (*Next: what the owner's
second look asked for*, below). **What they said the third time — and what they wrote after it: lands as rich as
the Oasis, with places to go — is the work in hand**: *Next: what the owner's third look asked for*, just below
it. It comes before everything else in this file.

1. **Run it** — `npm install`, then `npm run dev` and open `/rpg` on the address it prints (a development page
   always gets the RPG). In the town press `I` to choose a class and its powers, then walk west to the marker: the
   rifts stand there in a row, each with its land's name over it — two are open (**the Ash Flats**, **the Shattered
   Peaks**), three are sealed and say which core opens them. Stand in an open one: a moment later the robot is on
   that land. On the Ash Flats, beams of light mark what is to be found (a chest on each table rock; the vault
   behind the Guardian gives the **Spring Legs**); on the Peaks one climbs — a ramp, ledges one hops (`Space`), then
   ledges only the Spring Legs take. Every land has **places** — their names stand over them, the land's map
   (bottom left) marks them, pale trails lead to them: an outpost to take, a beacon to climb and light (the map then
   shows everything), a ruin, a survivor in a cage, a root of the corruption, a camp of survivors where one's
   shell mends by the fire. To judge without playing it all: `F9`, *Fit my hero for this land* and *Open every
   rift*. The fight begins a few steps west of the gate; the rift behind leads home. Left and right buttons of the
   mouse, `1 2 3`, `F` (the sixth power), `Shift`; `F9` is the owner's bench.
2. **Check it** — the rules, without a browser, five seconds: `node tools/rpg-sim-test.mjs` (230 checks). The game
   with the RPG in a real browser, five to twenty minutes without a graphics card: `node tools/rpg-test.mjs` (105
   checks; `--no-cf` leaves Cloudflare's local runtime out). Before a push, on the commit as git has it:

   ```bash
   git clone -q . /tmp/fresh && ln -s "$PWD/node_modules" /tmp/fresh/node_modules
   (cd /tmp/fresh && node tools/rpg-sim-test.mjs && node tools/rpg-test.mjs && node tools/smoke.mjs)
   ```

   A change outside `src/rpg` also wants the fair's own tests (`npm test`, `npm run test:cf`, `node tools/duo.mjs`,
   `node tools/walk-test.mjs`, `npm run test:update`, `node tools/join-test.mjs`, `node tools/peek-test.mjs`): all
   passed when the RPG became a layer of the fair, and nothing outside `src/rpg`, `tools/` and `docs/` has changed
   since.
3. **Look at it** — `node tools/rpg-look.mjs` writes pictures of every power, slowed down, and of every icon
   (`--only=meteor,hammer,icons` for a few): the only way to judge an effect of a third of a second. `node
   tools/rpg-balance.mjs` prints how hard the game is for a scripted player.
4. **What to do next** — the owner's second look is answered; this is what was put to them afterwards
   (2026-12-04), theirs to choose and to order:
   - **More machines, and the Guardians' own bodies.** Five families now (two of them for the later lands); the
     kit has turrets (no skeleton: the reader wants one, and the rules have no machine that stands still), and
     the *Animated Mech Pack* has four mechs for the Guardians — textured: `play/Rigs.js` must learn to take a
     model's picture as well as its flat colours.
   - **The classes of the brief that are not made** (a Cryomancer, a Voidwalker, a Necrobot — three are: the
     Pyromancer, the Stormcaller, the Guardian).
   - **Loot with more depth**: legendary and mythic components with effects of their own, and components that
     change the robot's look.
   - **What the five cores open**: the heart of the machine — a last land, the final antagonist of the brief.
   - **A map of the land one is on**, and whether the rifts open one after the other.
   - **The tuning of the later lands** (measured once: *How hard it is*).
   Still open beside these, from before:
   - **Play it and tune it.** Nobody has played by hand yet. The figures say the Guardian is too safe (see *How
     hard it is*); the tuning needs no code (`F9`, then the tables in `src/rpg/tables/`).
   - **A glow after the picture is drawn (bloom).** Asked of the owner, not answered yet: the demo they showed owes
     much of its look to one; this engine has none, and adding a post-processing chain changes the shared
     renderer — the main game's — so it is theirs to decide. If yes: behind a quality tier, measured with `npm run
     bench`, and the fair's own tests again.
   - **M5, the server's word** (see the end of this file): until then each page fights its own machines and the
     switches must stay off for visitors. Its first step is a decision — the fair's rooms carry the fight (simple),
     or a territory is a room of its own (instances) — to put to the owner in plain words.
5. **Traps met on the way** (each cost a failed run):
   - `.gitignore` ignores folders called `data/`: the RPG's tables are in `src/rpg/tables/` for that reason.
   - A browser check must not lean on the clock: energy comes back in a second, a machine that falls can raise a
     level and refill everything, a dash can carry the robot out of the territory (where nothing fights), the
     machines throw things too. Compare what the rules say happened, not what is left a moment later.
   - In a development page or a test build the running game is `window.__mmf` (`__mmf.rpg.fight`, `.link.inst` is
     the rules' instance): that is how the tests and `rpg-look` put machines where they want them.
   - Colours of effects are light before the tone curve; an effect seen from behind the robot must face the
     camera (see *What the powers look like*).

## State

| Step (see ARCHITECTURE §12) | State |
|---|---|
| M0 Documents | **done** |
| M1 `/rpg` exists | **done** — and since remade: `/rpg` is the whole fair with the RPG laid over it (ARCHITECTURE §3), no longer a page apart |
| M2 The fight, in the page | **done** (first cut: one class, two families, one territory) |
| M3 Loot and the character | **done** (kept in the browser until the server takes it: M5) |
| M4 The slice complete (first playable) | **the first playable version is there**: three classes, three families with ranks and modifiers, a Guardian, a territory, loot, a hero that is kept. **Remade after the owner's first look**: the RPG laid over the fair instead of beside it; classes that play three different ways; powers drawn as surfaces, not dots; painted icons. Left of M4: a fourth family, the build screen, the Lost Stair |
| M5 The server's word | — |
| M6 The owner's tools | **begun**: the stress test and the tuning, in the game, for an administrator (in the browser: the server-wide tuning and the tab in `/admin` come with M5) |
| M7, M8 | — |

What is in the code:

| File | What it is |
|---|---|
| `src/rpg/rpg.js` | **the layer's entry**: `attach(app)` — given the running game, reads the ground, starts the fight and wraps what the fair exposes (`player.update`, `rig.update`, `world.update`; `Fight` wraps `player.canFly` and `player.onRespawn`); `app.rpg = { fight, link, bench, layer }` |
| `src/main.js` (`rpgChoice`) | the one seam in the fair's entry: fetches the layer when it is asked for (see *Seams*) |
| `vite.config.js` (`rpgPage`) | the build writes `rpg.html`, a copy of `index.html`: `/rpg` is the fair's own page |
| `src/rpg/tables/` | **the numbers, as plain data**: `tuning.js` (the hero, the dash, experience, ranks, fire), `powers.js` (powers and classes), `monsters.js` (families), `modifiers.js` (what makes a machine out of the ordinary), `territories.js`, `items.js` (slots, rarities, stats, bases, affixes, uniques, drop rates) |
| `src/rpg/core/` | **the rules, in pure JavaScript** (no three.js, nothing of the browser — they will run in the server's rooms as they are): `rng.js` (seeded draws), `ground.js` (reads `nav.bin`: heights, links, ways, line of sight over the relief, places for camps), `loot.js` (drawing a component, its name, its lines, what a shell is worth with what it wears, what is a valid component), `instance.js` (heroes, machines, shots, strikes, burning ground, components on the ground; `join / move / cast / dash / revive / equip / unequip / discard / setClass / setBuild`, `character()`, `step()`, `drain()` → events) |
| `src/rpg/play/` | **the page's side**: `Link.js` (the page's link to an instance — for now the instance is in the page), `Fight.js` (hands, aim, casts, what the events look and sound like), `Monsters.js` (the machines, instanced: a family that has a model is one mesh, posed on the graphics card — `Rigs.js` reads the model and works out its poses —, a family that has none is assembled from solids: `shapes.js`), `Vfx.js` (what the effects are made of: ribbons and shells, two meshes whatever their number — see *What the powers look like*), `Fx.js` (what each thing looks like, put together from those: what is thrown, bursts, lightning, blows, domes, marks on the ground, numbers), `Loot.js` (components on the ground; the pieces the robot wears, hung from its bones) |
| `src/rpg/ui/` | the RPG's own HUD, in one element of its own (`.rpg-layer`, under the fair's): `Bars.js` (shield / integrity / energy, the six powers, dashes, level, the machine aimed at, banners), `Icons.js` (the pictures of the powers and of the components: painted by the page, framed — no image file; a component is painted by its place on the shell, in the colour of its rarity: `partIconOf`), `Bag.js` (the shell's panel, the key `I`, in two leaves: the powers — the class, the six worn, the others known, and the card of the one pointed at — and the components: the six places of the shell, each saying what goes there while it is empty, what the shell is worth, the bag with what the colours of rarity mean, and for the component pointed at its card — what it gives, how much more or less than what is worn in its place, what a click does), `facts.js` (the card of a power: what it does, its energy, its wait, its figures, written from the powers' table by the names the rules know, with this hero's level and components — no page needed, the rules' test reads it), `rpg.css` |
| `src/rpg/ui/Bench.js`, `src/rpg/core/tune.js` | the owner's bench (`F9`, an administrator's only): the stress test, and the tuning of the tables without the code |
| `tools/rpg-sim-test.mjs` | the rules without a browser (a few seconds): see below |
| `tools/rpg-balance.mjs` | how hard the game is, in figures: a simple scripted player goes through camps and the Guardian with each class (`node tools/rpg-balance.mjs`) |
| `tools/rpg-look.mjs` | pictures of every power, slowed down, of every icon, and of every component in every rarity (`--only=parts`) — in `tools/preview/rpg-look/`: how the effects and the paintings are judged |
| `tools/rpg-test.mjs` | the game with the layer in a real browser, and the proof that a visitor who did not ask for it gets nothing of it: see below |

As it stands: `/rpg` is the fair — its attractions, settings, chat, visitors — with the RPG over it. In the town
nothing changes but one more button (the shell's panel, `I`); the fight begins when one walks into a territory:
the bars and the powers appear, the camera comes over the shoulder, the jetpack is refused. The robot is one of
**five classes**, chosen in the town from the shell's panel:
each played its own way (the owner found the first three "too much alike": each had a bolt for a first power; the
two last came with their third look — "make other classes of robot"):

- the **Pyromancer** — *from afar, with things that fly and ground that burns*: Ember (a dart of fire), Fireball
  (it bursts), Flame Wave (a fan of flame in front), Meteor (falls where one points; the ground keeps burning),
  Combustion (every machine on fire bursts); and on `F`, **Firestorm** (a rain of eight meteors, one after the
  other, round where one points). It knows a seventh, to be put on a key in the town: **Flame Wall** (a wall of
  fire across where one points, for seven seconds: whatever comes through it catches fire);
- the **Stormcaller** — *no waiting, nothing flies*: Arc Lash (**held**: lightning on what one aims at, harder
  the longer it stays on the same machine, leaping on to a second), Chain Lightning (leaps from machine to
  machine and shocks), Ball Lightning (a slow ball that **hunts** the machines and strikes them again and again),
  Thunderbolt (out of the sky, almost at once), Flash Step (gone from here, there at once); and on `F`, **Tempest**
  (a storm rides over the robot for eight seconds, wherever it goes: lightning falls on the machines round it,
  again and again). Its seventh: **Lightning Rod** (planted where one points for ten seconds: it strikes the
  machine nearest to it, again and again — while the robot is busy elsewhere);
- the **Guardian** — *hand to hand*: Hammer (a swing at what is in front; **every third swing** comes down on the
  ground, twice as hard, all round — and sends a wave of force running on ahead: its only blow from afar, wound
  up by two swings in the air), Shield Charge (a rush through the pack: nothing touches it meanwhile), Bulwark
  (shield back, blows weaker), Aegis Dome (stops what is thrown), Quake (drags the machines to its feet, slows
  them — to be hammered); and on `F`, **Colossus** (ten seconds a giant: the robot is drawn half as large again,
  every swing of the hammer is the heavy one, every blow harder). Its seventh: **Whirlwind** (five seconds turning
  on itself, wherever it goes: everything within reach is struck, again and again). A thicker shell;
- the **Cryomancer** — *the one who decides who moves*: Ice Shard (a dart that **slows**), Glacial Spike (it bursts
  and **freezes** what it reaches), Cone of Cold (in front: struck, slowed for long), Frost Nova (everything round
  it frozen where it stands), Blizzard (planted where one points for eight seconds: everything in it struck again
  and again, and slowed); and on `F`, **Absolute Zero** (everything within fifteen metres frozen for more than four
  seconds). Its seventh: **Ice Armour** (shield back, blows weaker). A frozen machine neither moves nor strikes,
  loses the blow it was winding up, **takes a quarter more** from every hit (`TUNING.freeze`), and is drawn under
  ice, in the pose it was caught in; a Guardian is not frozen: slowed, for as long (`Instance._cold`);
- the **Voidwalker** — *in and out*: Rift Blade (quick cuts hand to hand; **each that lands mends its shield** —
  `siphon`; every third sends a rift running on ahead), Rift Step (thirteen metres through nothing, every three
  seconds and a half: what stands where it leaves **and where it arrives** is struck and slowed — `arrive`),
  Entropy (leaps from machine to machine, slowing each), Singularity (a hole in the world where one points:
  everything near is **dragged into it**), Phase (two seconds and a half when blows barely reach it); and on `F`,
  **Event Horizon** (five holes in the world, one after the other). Its seventh: **Devourer** (a slow sphere that
  hunts). Faster, a little frailer.

Their elements are two more: `frost` (pale blue) and `void` (teal — violet is the corruption's own colour: what a
machine is about to do is told in it, so no hero's power may be). Components give them as they give fire (a *Rime
Cell*, a *Void Cell*, the words *Freezing* and *Abyssal*). A power of a known kind needs nothing but its line in
`tables/powers.js`: its card writes itself (`ui/facts.js`), its icon is the painting of its kind in its element's
colours (`ui/Icons.js`: seven of the fourteen have a painting of their own), its effect the kind's in those colours
(`ELEMENT` in `play/Fx.js`) — a planted storm of frost is drawn as a blizzard (`Fx.blizzard`: clouds that stay,
snow), what falls and drags in as a hole in the world (`Fx.quake`).

**Three more powers a class, since the arena** (2026-12-07 — the owner: "perhaps three or four more powers a
class"): each class knows ten now — one basic, one great, eight to take four from. All of known kinds, so each
is its line in the table and nothing else: the Pyromancer's **Wildfire Wisp** (an orb that hunts and scorches),
**Phoenix Dive** (a blink that burns at both ends) and **Flash Fire** (a nova that sets on fire and throws
back); the Stormcaller's **Storm Javelin** (a fast bolt that shocks), **Static Field** (a nova that shocks and
throws back) and **Faraday Shell** (a ward); the Guardian's **Hammer Throw** (a bolt that knocks back),
**Shockwave** (a narrow cone that throws far) and **Bounding Leap** (a blink that strikes at both ends); the
Cryomancer's **Frost Step** (a blink that slows), **Avalanche** (four falls of ice) and **Frozen Orb**; the
Voidwalker's **Void Lance** (a bolt that slows), **Collapse** (a nova that drags to one's feet) and **Rupture**
(a cone that slows). None has a painting of its own (its kind's, in its element's colours — no two alike in a
class), and nobody has weighed them against the machines: they were made for the choice in the arena. A bolt
now shocks what it strikes as well as what its burst reaches (`Instance._fly`) — no bolt shocked before.

The two buttons of the mouse, `1 2 3` and `F` cast; `Shift` dashes — twice. The sixth power (`F`) is the class's
greatest and waits the longest — close to a minute: its slot is larger, lit in the class's colour when it is
ready, and counts the seconds left (as every power that waits five seconds or more does).

**The build.** A class *knows* powers (`CLASSES[cls].powers`) and a robot *wears* six of them. The first button of
the mouse casts a basic power (`basic: true`: it costs nothing and does not wait), `F` a great one (`great: true`),
and neither sort goes anywhere else. In the town the shell's panel shows the six, each under what casts it —
and, for the one the pointer is on, its card (`ui/facts.js`; the same card stands over a power of the bar pointed at
in a territory); a
click on one, then on another, and the two change places — a power that is known and not worn takes the place of
one that is. Each class keeps its own choice, kept with the hero (`builds`). A power keeps what it has left to
wait wherever it is put, and through a change of class and back (`hero.cool`): changing places is no way round a
wait. **For now a class knows only the six it wears**: they can change places, and that is all — the powers to
come are listed under *what is left of M4*.

**No machine is in the Oasis** (the owner's word: the whole island is the town). In their lands — five of them, each a
land of its own reached through its rift west of the mill: see *The lands* — camps of **Skitters** (walkers: fast, they
bite) and **Watchers** (flying eyes: they keep their distance and shoot) wake when one comes near; packs are drawn from a seed, never twice
the same; a cleared camp fills again when left alone. Shield over integrity, energy, experience and levels.
Destroyed, the shell goes down as it does in the fair (the same screen) and stands again by the rift of that
land, where nothing hunts. Nothing hunts in the town.

**Where the territory ends.** A territory is its box (`tables/territories.js`) and the `TUNING.monster.edge` m
round it — 7 m. That one line is everybody's: short of it the machines hunt (they take a hero for target, and
go that far themselves) and the hero fights (`Fight.before`: the bars, the hands, no jetpack; the class and the
build are not changed there); beyond it is the town — nothing wakes for who stands there, **what hunted them lets
go** (even a Watcher that could still reach them from where it stands), and the fight's keys are the fair's
again. (`Instance._town` in the rules; the page draws the same line from the same tables.) It used to be two
lines — machines hunted 7 m out of the box, the hero fought inside it only: for a few steps one was shot at and
could not answer, and a Watcher went on shooting at who had walked back into the town. Camps keep
`camps.inside` m (6) from the edge of the box, whatever the seed: there are 10 to 14 of them a visit.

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

- **Work on `/rpg`, never on `/`.** The fair must stay exactly what it is for who did not ask for the RPG: none of
  its code fetched or run, no regression, no weight. A shared file may be imported, and what the fair exposes on
  `app` may be wrapped; a shared file may only be *changed* through a seam that does nothing unless the RPG is
  attached — and each seam is written down below with the test that covers it.
- **The RPG is to join the main game one day** (the owner's word): it is a layer of the fair, never a game apart.
  What the fair has — settings, camera, chat, attractions — is used, not made again.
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
npm run dev            # the fair and its server, for development — the RPG is at /rpg there (always open)
npm run build          # what is put online: one build; /rpg is the same page as / (rpg.html, a copy)
npm start              # the built site on the Node server: / and /rpg
npm test               # the server, without a browser
node tools/smoke.mjs   # the fair in a headless browser (needs Playwright's Chromium)
node tools/rpg-test.mjs  # the game with the RPG in a headless browser, and the proof that a visitor gets nothing of it
```

To see the RPG on the deployed site while the switches are off: say `/admin <key>` once in the chat of the fair
(the browser then keeps the key), and open `/rpg`. The two switches are in the back office (`/admin` → what is
released): **"The RPG"** opens it to everybody at `/rpg`; **"The RPG, in the main game"** adds it at `/` too. Both
act at once on the pages that are open.

The tests of the fair that must keep passing whatever the RPG does: `tools/smoke.mjs`, `tools/duo.mjs`,
`tools/walk-test.mjs`, `npm test`, `npm run test:cf`. Those that drive a browser take minutes on a machine without a
graphics card.

`tools/rpg-sim-test.mjs` plays the rules on the real ground of the island, without a browser: the ground and its
ways; camps from a seed; a pack that wakes, comes and hurts; every kind of power; refusals (cooldown, energy, the
time of a gesture, no aim); falling, experience, levels; **the same seed and the same doings give the same fight,
event for event**; what a step costs (sixty machines awake: about a quarter of a millisecond).

`tools/rpg-test.mjs` (about a quarter of an hour on a machine without a graphics card) holds the RPG to its
promise: `rpg.html` is `index.html`, byte for byte; what marks the RPG is in the files `assets/rpg-*` and nowhere
else; `/rpg` is served by the Node server and by Cloudflare's local runtime; a visitor at `/`, and one at `/rpg`
as delivered, fetch nothing of it and stand in the fair's room; the two switches open it live, one after the
other; then an administrator at `/rpg`: the layer is there, the fair's settings hold (the camera follows), a click
and a key cast nothing in the town; then the fight, with the real mouse and keys (the classes; a camp wakes, a
machine is hit, falls, gives experience; a power costs and cools; a dash; a component dropped, picked up, put on,
still there after the page is loaded again; the Guardian and its core; the owner's bench; destroyed and up
again). **Add to both at every step** — a new rule gets its check in the first, what is seen and done in the
second. `npm run test:rpg` runs both.

Two things learnt the hard way in the browser test:

- **The camps are drawn afresh at each visit** (a seed drawn by the page). A check that stands "at the camp
  nearest the way in" stands on the territory's edge two visits in three, and whatever moves the robot from there
  (a dash, a charge — which goes where the camera looks, and the test's camera looks at the nearest machine,
  whichever woke) may carry it out, where nothing fights and `F` is the fair's. The parts that put a class on by
  hand stand at the camp deepest in the territory, the sleeping camps left asleep (`window.__alone` in the test).
- **A click proves nothing of what is seen.** The build's row was first given the class name of the bar of powers
  (`.rpg-powers`: clear as glass in the town) — the tiles were there, clicked, and invisible. The test now asks
  that they be *seen* (`seen`: no ancestor clear as glass, inside the panel, in a row); a new element of the HUD
  wants a name `rpg.css` does not have yet, and a look at a picture (`tools/preview/rpg/`).

## Seams (shared files the RPG touches)

Each one: *file — what was added — why it changes nothing for who did not ask for the RPG — the test that says so.*
The planned ones that are not made yet are in ARCHITECTURE §3 (3: the API's routes; 4: the room's module; 5: the
door for `rpg-…` rooms).

1. `server/index.js`, `serveStatic` — a path that is not found and has no extension is served from `<path>.html`
   (`/rpg` → `rpg.html`), and `<path>/` is sent to `<path>`; Cloudflare does both by itself. — Only requests that
   were answered "not found" before come to these lines. — `rpg-test` ("/rpg is the game's page, as / is",
   "/rpg/ sends to /rpg", "an address of nothing is still not found"); `npm test` (the static files).
2. `src/app/config.js`, `RELEASE.rpg` and `RELEASE.rpgEverywhere` (both off), and their lines in
   `public/admin/admin.js` — the owner's switches. — Off, they do nothing. — `rpg-test` ("the two switches of the
   RPG are off as delivered", "the owner switches the RPG on at /rpg…", "made part of the fair (the second
   switch), it comes at / too"); `npm test` (the release switches).
6. `public/_headers` — the RPG's chunk is kept for good, its page never (`/assets/rpg-*`, `/rpg`).
7. `vite.config.js`, `rpgPage()` — after the build, `rpg.html` is written as a copy of `index.html`. — It adds a
   file, changes none. — `rpg-test` ("the page of /rpg is the game's own page").
8. `src/main.js`, `rpgChoice()` — fetches `./rpg/rpg.js` and calls `attach(app)`, when the page is `/rpg` and the
   switch `rpg` is on (or an administrator, or a development page), or anywhere when `rpgEverywhere` is on; called
   at the start, when the switches arrive or change, and when the visitor becomes an administrator. — For anybody
   else it is one test of the address and nothing more: no fetch, no code of the RPG. — `rpg-test` ("the fair's page
   loads… having fetched nothing of the RPG", "as delivered, /rpg is the fair for a visitor… not a byte fetched");
   the fair's own tests.
9. `src/net/Presence.js` — the room is read from the address of the page; `/rpg` is now taken off it like
   `/index.html` is (it is a page, not a room's name). — At any other address the line gives what it gave. —
   `rpg-test` ("as delivered, /rpg is the fair for a visitor… in the fair's own room"); `tools/duo.mjs` (rooms by address).

10. **The lands** (`src/rpg/play/Zone.js` — no shared file is changed: it uses what the world offers its extras).
    `world.collision.addArea / addPlatform / addCircle` for each land, the first time one goes to it, far from the
    island; the rifts' own meshes in the town (they take no room in the collision); the world's fog (`G.uFogColor`,
    `G.uFogParams`) kept when one arrives on the land and put back when one leaves; the text of the fair's label of
    where one is (`.pill.zone`), put back likewise; and, in `rpg.css`, `html.rpg-zone .minimap` hidden. — None of it
    is there unless the layer is attached, and all of it is six kilometres from anything of the fair; the fair's
    regulars see the collision world changed once a land and mark their map again — nothing of theirs is near. —
    `rpg-test` ("no machine is in the Oasis…", "standing in the rift…", "…one walks on it as on the island",
    "…and its own rift leads home", "the second rift leads to another land…", "…and every other rift to its own land…"), and the fair's own tests (`tools/smoke.mjs`: the walk, the map, the relics).

**What `attach(app)` wraps** (nothing of it happens unless the layer is attached — and the fair's own extras wrap
the same way, so the order matters little: each calls what was there before): `player.update` (→ `fight.before`),
`rig.update` (→ `fight.focus`), `world.update` (→ `fight.update`, the bench), `player.canFly` (no flight inside a
territory), `player.onRespawn` (the hero stands again in the rules too). `Fight.quiet()` says why the fight keeps
its hands off: `'town'`, `'down'`, `'menu'` (the chat, a panel, the map, the roster), `'game'` (an attraction in
progress), `'seat'`.

## Useful facts about the existing code

- The fair's entry is `src/main.js` (one large `boot()`). It hands the running game to its lazy modules as `app`:
  `engine, world, input, hud, audio, who, player, rig, me, presence, avatars, regulars, fair, shop, interact…`
  (`hud.root` is `#ui`, `hud.note(text, ms)` the line of text at the bottom, `who.admin` the administrator,
  `fair.session` an attraction in progress, `input.enabled` false until the visitor walked in). Each frame:
  `input.update()`, `player.update(dt, rig.heading, true)`, `rig.update(dt, player.pos, player)`, … ,
  `world.update(dt, camera)`, `avatars.update(…)`, the render. `player.boost` is set back by the fair every frame.
- The fair's settings are the RPG's: `mmf.follow` (the camera follows the robot: `rig.follow`), `mmf.run`,
  `mmf.behind`, `mmf.sound`, `mmf.music`, `mmf.quality`. The fair uses no digit key; `1 2 3` are the fight's.
- **`F` is the fair's key too**: the camera that flies (`toggleCamera` in `src/main.js`), for who may fly it — an
  administrator, so the owner, as long as the RPG is not released. While the fight is on, `Fight.js` reads its
  keys before the fair does and keeps `F` to itself (the sixth power); out of the fight `F` is the fair's, as
  ever. The fair's letters are in `src/core/Input.js` (`f p m h t r g b o v x`, and `e` `q` `c` for what moves):
  look there before giving the fight another key. `rpg-test` checks both sides ("F is the fair's own key there",
  "the fair's camera does not take off at that key while the fight is on").
- `app.bench` is the fair's own benchmark: the RPG's is `app.rpg.bench`.
- Shared modules build their addresses from `import.meta.env.BASE_URL` relative to the page: a page at the root of
  the site (`/rpg` ← `rpg.html`) finds the maps, the robot, the API and the relay where the fair does.
- The relay (`server/protocol.js`) has no authority over the game: it hands states on. Both hosts (Node:
  `server/index.js`; Cloudflare: `cloudflare/worker.js`, where a room hibernates when nobody moves) drive the same
  `Room` class.
- `public/assets/world/nav.bin` is a map of where one can walk and swim on the island (2.5 m cells, heights, which
  neighbours are reached), made by `npm run bake:nav`; `src/net/Regulars.js` reads it (`loadNav`, `Nav`). The
  rules read the same kind of map (`core/ground.js`): the game no longer gives them the island's — the machines
  are on lands of their own, whose ground is made from a seed in that very shape — but their test still does (the
  island is a harder ground: walls, water, kerbs).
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
what is ready, backs away from what bites — or walks up to it when its class fights hand to hand —, dashes out of
a slam's ring; it never misses and never hesitates, but it does not dodge shots, has no map of the ways, and does
not use the ground). Bare heroes with no component, with the six powers (`--runs=72`: 72 camps and 24 fights
against the Warden a class — with the 24 camps and 8 fights of a plain run, the Warden's figures move by twenty
points from one run to the next):

| | Pyromancer | Stormcaller | Guardian |
|---|---|---|---|
| A camp (five or six machines), level 1 | 3.3 s, 0 % of integrity lost | 2.3 s, 0 % | 3.2 s, 0 % |
| …the same without the sixth power (`--slots=5`) | 5.3 s, 1 % | 4.6 s, 0 % | 5.5 s, 0 % |
| The Warden, hero of level 4 | wins 88 %, 41 s | wins 100 %, 29 s | wins 100 %, 51 s |
| …without the sixth power | wins 71 %, 61 s | wins 92 %, 37 s | wins 100 %, 60 s |
| The Warden, hero of level 6 | wins 92 %, 39 s | wins 100 %, 27 s | wins 100 %, 45 s |
| …without the sixth power | wins 92 %, 41 s | wins 96 %, 32 s | wins 100 %, 55 s |

(These are on the Ash Flats. The Warden is beaten more often there than it was on the island's far shore — 63 %
and 96 % for the first two: its camp stands on open ground, with nothing in the way of who shoots from afar.)

**The four other lands: a first guess, measured once** (`--land=frost --fit --runs=72`, and so on: a hero of the
land's first level — of its Guardian's level against the Guardian —, fitted as the owner's bench fits it: a rare
component of its level in every place; 72 camps and 24 fights a class):

| | Pyromancer | Stormcaller | Guardian |
|---|---|---|---|
| The Frost Hollow: a camp (5 machines), level 3 | 4.3 s, 0 % | 3.0 s, 0 % | 3.3 s, 0 % |
| …the Icebreaker, hero of level 6 | wins 75 %, 36 s | wins 96 %, 28 s | wins 100 %, 45 s |
| The Overgrowth: a camp (7 or 8 machines), level 5 | 4.3 s, 2 % | 2.7 s, 0 % | 3.2 s, 0 % |
| …the Gardener, hero of level 8 | wins 46 %, 111 s | wins 88 %, 55 s | wins 100 %, 60 s |
| The Shattered Peaks: a camp (4 or 5 machines), level 7 | 4.1 s, 0 % | 3.0 s, 0 % | 3.8 s, 0 % |
| …the Quarrymaster, hero of level 10 | wins 63 %, 58 s | wins 83 %, 40 s | wins 100 %, 62 s |
| The Silent City: a camp (7 machines), level 9 | 7.2 s, 8 % of integrity lost, falls 1 % | 4.4 s, 1 % | 4.9 s, 0 % |
| …the Overseer, hero of level 13 | wins 29 %, 85 s | wins 79 %, 72 s | wins 96 %, 100 s |

Read: **a land is not harder than the one before for a hero of its level** — the machines and the hero grow at the
same pace, and a camp stays easy for who opens with its strongest power — only the Silent City's, with its
Stalkers and Raiders shooting from every side, begin to cost something. What changes from land to land is the
Guardian: the Gardener's swarms and the Overseer's wide fans are hard on the Pyromancer (this player stands still
under fire), and the Guardian class is safe everywhere (as on the first land: it may want less). Whether the later lands should bite harder — more machines a
camp, more of the rare ones, modifiers that only they have — is the tuning still to do, with the owner. A level
asks six to nine camps from the third on, and a land (sixteen to twenty camps and its Guardian) gives two or
three: what the steps between the lands are.

The sixth power: the tool starts every camp with every power ready, so it opens each one with it — a person, who
waits close to a minute for it, has it for one camp in three or so. Read its line as the most it can do: a camp
a third shorter and more, the Warden's fight up to a third shorter and won somewhat more often.

Read: **ordinary camps are easy** for who opens with its strongest power on a sleeping camp (a person will be
slower: it has to aim). The Stormcaller is no longer frail against one large target (its lash bites harder the
longer it is held). **The Guardian looks too safe**: nothing gets through its shell in a camp, and the Warden never
beats it — the scripted player steps out of every slam, which a person will not; still, its shield, its ward and
its dome together may want less. None of this replaces an afternoon of play: the owner's tuning (F9) is there for
that, and the tool tells at once what a change does. (The scripted player comes at a camp from the east, the gate's
side — or from the nearest side it can stand on: it has no map of the ways. A camp it could not end in 150 s is
counted apart and said, not hidden in the mean: none as these figures were taken — on the Ash Flats, with the six
powers a class wears as delivered: this player knows no seventh.)

## The owner's bench (`F9` with the RPG on, for an administrator)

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
  events (`{ e: 'hit', m, n, k, c }`, `'die'`, `'cast'`, `'shot'`, `'pop'`, `'boom'`, `'bolt'`, `'still'`, `'zone'`, `'wind'`, `'hurt'`,
  `'dodge'`, `'down'`, `'up'`, `'xp'`, `'level'`, `'lit'`, `'out'`, `'calm'`, `'spawn'`, `'cleared'`, `'arc'`, `'stun'`,
  `'slam'`, `'phase'`, `'enrage'`, `'boss'`, `'core'`, `'class'`, `'build'`, `'drop'`, `'got'`, `'gone'`, `'full'`, `'gear'`,
  `'phoenix'`, `'roll'` (where a ball that rolls is, at every step), `'lob'`, `'ray'`, `'mend'`, `'rush'`, `'leap'`, `'crash'`, `'chest'`, `'vault'`, `'sealed'` — `Fight._heard` is the list of them all, with what each looks and sounds like). The page never
  changes a number of the game: it calls `link.cast(slot, aim)` and `link.dash()`, and draws what `link.update()`
  returns. The only thing the page owns is where its robot is (`move`) — as the architecture says.
- **Ten steps a second.** `Instance.step()` advances a tenth of a second. What a hero does between two steps is
  taken at once, stamped with `late` (how long since the last step: the host sets it). The page eases what it draws
  between the last two steps (`link.alpha`). So the very same instance can sit in a room of the server.
- **A new power of a known kind is data only** (`tables/powers.js`: `bolt`, `cone`, `strike` — one, or with `rain`
  several, one after the other, round the point —, `detonate`, `chain`, `nova`, `blink`, `ward`, `dome`, `beam` —
  held —, `melee` — with its `combo` —, `charge`, `orb`, `storm` — it rides over the hero for a time and strikes
  the machines round it (`Instance.storms`, the event `'bolt'` for each one struck); with `plant` it stays where
  one points and strikes the nearest (it has an `id` and a place of its own there; the cast says `rod`, `px`,
  `py`, `pz`, and each `'bolt'` which `rod`; one of each power a hero at a time); `spin` is a look only: the hero
  itself turning, for a storm of short reach that strikes all it can (`most: 99`) —, `surge` — for a time every
  swing is the heavy one and every blow is harder (`surgeUntil`, `might`) —, `wall` — a wall across the way,
  through where one points, for a time: a burning zone that is a stretch between two places (`wall: true`, `x2`,
  `z2`; `Instance._off`: how far one is from it), which lights what is in it at every step and not only when it
  bites, so that nothing runs through it untouched (the cast says where: `wall`, `py`, `r`, `t`); with `burn`,
  `shock`, `slow`, `push`, `pull`, `jump`, `gain`, `busy` as options). What lasts and ends before its time (the hero falls, or changes
  class) is said with the event `'still'`: the page puts away what it was showing. A new kind is a branch in `Instance._do`,
  what it looks like in `Fight._heard` (made of what `Fx.js` has), and a painting in `ui/Icons.js` (`PAINT`, by the
  power's name or by its kind). A new class
  is an entry in `CLASSES` (its six powers — the last on `F`, its greatest —, what it is made of) — the panel and the bar follow. A new family is an entry in
  `tables/monsters.js` and a body: a model (a line in `tables/models.js` — see *The machines' bodies*) or, without
  one, a recipe in `play/shapes.js` and a pose in `play/Monsters.js` (`POSES`); a new way to attack
  is a branch in `Instance._think` / `_strike` (`bite`, `shot`, `slam`, and the seven of *Ten machines that fight
  each their own way*: `blast`, `mortar`, `charge`, `leap`, `beam`, `mend`, `spawn`; a Guardian also has a
  `volley`, `phases` and an `enrage`). A new modifier is an entry in `tables/modifiers.js` and, if its numbers are of a new sort,
  the place in `Instance` that reads them.
- **A camp is one pack**: when one of its machines wakes, all come. A machine is always put inside its
  territory; one that cannot find its way back home is simply put back there after a while (`TUNING.monster.back`).
- **The ground** is a `Ground` (cells of 2.5 m: `core/ground.js`) — of a land, made by `core/zone.js`; of the island,
  read from `nav.bin`, in the rules' test. Walkers go cell to cell along its links, straight when they can,
  else along a way (A*, a few a step). Line of sight is the relief only — trees and walls do not stop a shot yet.
  The page puts each machine's feet on the real ground when it draws it.
- **A component is a handful of numbers** (`{ b, l, r, a: [[affix, value]…], u }`): its name, lines and colour are
  worked out from the tables. A new base or affix is a line in `tables/items.js`. A unique is a line there plus the
  place in `Instance` where its `fx` is looked for (`h.fx.has('…')`: see `trident`, `pilot`, `echo`, `detonator`,
  `blink`, `phoenix`). What a hero wears becomes factors in `h.mod` (`Instance._stats`): a new stat is a line in
  `STATS`, a field of `h.mod`, and the place where it is used.
- **What moves the robot is the page's** — the rules only say what happened: a dash and a charge are the walker
  carried for a moment (`Fight.before`: `dashT`, `rush`), a flash step is `player.teleport`. A charge is told where
  it ends (`ev.to`: as far as the rules found the ground lets it) and how long it takes.
- **Things used from the fair as they are** (no change to them): `world.sparks._spawn` (all the bright points),
  `Character._reach` (the arm stretched out when casting), `PlayerController.die / onRespawn / boost / canFly`
  (destroyed in a fight, the robot goes down with the fair's own screen), `Input.run` (written by the fight just
  before the walker reads it), `CameraRig.update` (given a point a little to the right of the robot), `hud.note`,
  the sounds of `audio/Effects.js` by name.

## The arena of the fair (read this before touching `Fight`'s constructor, or `rpg.js`)

The fair has an arena (an extra, behind its own switch `arena`, off as delivered: `src/extras/arena.js`,
`docs/HANDOFF-five.md`) where robots fight each other **with these powers** — the owner asked for it on
2026-12-07. It is the first thing outside `/rpg` that uses the RPG, and it does so on the fair's own address:
that is what was asked, and it bends none of the rules above — with the switch off nothing of the RPG is fetched
at `/`, and with it on, only when somebody walks into the ring or stands near a round.

- **It asks for `src/rpg/rpg.js`, and never calls `attach`.** That file hands it what it needs — `Brawl`, the
  tables, `iconOf`, `powerCard`, `layerOf` (the RPG's layer over the picture), `mount` (a fight plugged into the
  frame: `attach` uses the same two) — so that the RPG stays in files of its own in what is built
  (`tools/rpg-test.mjs`: what marks the RPG is in `assets/rpg-*`). **The extra must not import anything else of
  `src/rpg` by name**: a second way in would make the bundler put the shared part in a file that is not named
  `rpg-*`.
- **`Brawl` is a `Fight`** (`play/Brawl.js`): the hands, the aim, the bars and what every power looks like are
  the Fight's own. What a fight is made on is given by three methods the constructor calls — `_lands(layer)`,
  `_link(first, p)`, `_bag(ui)` — and where a caster's feet are by `_feet(ev, mine)`; `Brawl` gives lands that
  are no lands (one ground: the ring, or nowhere for who is not in a round), a link of its own, a panel that is
  none. It says when the hands are the fight's without asking the fair (`quiet`), and takes `'down'` for itself.
- **`DuelLink`** (`play/DuelLink.js`) has the face of `LocalLink` and nothing of the page in it (the arena's
  test plays it without a browser). Its instance is given tables of its own (`Instance`'s `tables`) — the RPG's
  numbers as they are between heroes, and a family `rival` — and holds, besides one's hero, a ghost and a rival
  for each of the others: `docs/HANDOFF-five.md` says what they are. Nothing is earned or kept there: no
  experience, no level, no component, and `rpg.char` is not read or written.
- **A new power is the arena's too**: its panel shows whatever a class's `powers` has, and
  `tools/arena-test.mjs` casts every power of every class at another hero — a new *kind* wants its line there
  (how far the two stand, how long to wait for it).
- An administrator at `/rpg` with the arena on would have two fights mounted on one robot. Nobody has tried it.
- **What the arena found in the rules**: a Glacial Spike froze everything round what it struck — and not what it
  struck (the burst leaves out the machine already hit, and the line that chilled that one was only for bolts
  that do not burst). It is chilled now (`Instance._fly`), and `tools/rpg-sim-test.mjs` asks for it (230 checks).

## The adventure (read this before touching what one climbs, finds or opens)

The owner's third look (2026-12-04), in their words: *the zones must be more fun — it is flat, there is nothing to
do but kill monsters; it must not be by level: some zones are not reachable until others are finished, because
some zones give legs that jump further, which let one finish the ascent of the mountain; more fun, more
complicated, more of an adventure.* What answers it so far:

- **No level opens a land: cores do** (`needs` in `tables/territories.js`). The Ash Flats and the Shattered Peaks
  are open from the start; the Frost Hollow asks for the Ember Core (the Warden's, in the Ash Flats), the
  Overgrowth for the Stone Core (the Quarrymaster's, on the summit of the Peaks), the Silent City for the Frost and
  Bloom Cores. A sealed rift is small and grey, says what opens it, and lets nobody through (`Rifts`, `Lands.update`
  → `'sealed'`). `level` in the table is still what a land's machines are worth — nothing shows it any more.
- **Abilities** (`ABILITIES`, same file): what a land's vault gives, kept on the hero for good (`hero.abilities`,
  in `Instance.character` — whatever is worn). One so far: **the Spring Legs** (`hop: 1.75` — the page lays it over
  the fair's walker, `player.hop`, in `Fight.before`, **on a land only**: in the Oasis the legs are the fair's; whether
  an ability should work in the fair too is the owner's to say, it changes the main game). They are the Ash Flats'
  gift (`zone.gift`), and what the upper half of the Peaks asks for.
- **A land may stand in steps** (`core/zone.js`, `relief`). Over the ground that rolls, each cell has a *lift* for
  each of its four corners (`zone.lift`), so two cells side by side may stand at different heights: a **ledge**.
  The page's walker (the fair's, untouched) takes a step of 0.62 m, jumps 0.97 m, and 2.98 m with the Spring Legs —
  on a platform, which a land is, it is stopped by anything higher than its feet plus a hand: so a ledge of `HOP`
  (0.8 m) wants a jump, one of `SPRING` (2.4 m) wants the Spring Legs, and a cliff (4.8 m) nobody takes. Both
  heights leave room for a slow computer (a jump is lower when the pictures are few). A **ramp** is cells whose
  lift is not the same at their two ends: it is walked. What is built with them: `mesas` (table rocks, each with one
  way up — a ramp, shelves one hops, shelves for the Spring Legs) and a `peak` (terraces one inside the other, a
  way up each: ramp, hop, spring, spring — the first facing the way in, the next a quarter of the way round).
  `zone.ledge(a, b)` says how much higher a cell stands than its neighbour; `zone.ways` where the ways up are.
- **Who gets where**: the rules' ground gets no link across a ledge — **a machine takes no ledge**, it goes up and
  down by the ramps or not at all (one that cannot reach its target gives up and goes home whole: there is no
  shooting it for free from a shelf). `zone.reach` says, cell by cell, what a hero needs to get there from the way
  in: 1 walked to, 2 a hop on the way, 3 the Spring Legs, 0 nobody. The rules test holds the lands to it (every camp
  is where a hero gets to; the summit of the Peaks asks for the Spring Legs; almost no land is out of reach).
- **Drawn** (`ZoneView._land`): a cell is a square of its own (four vertices: 4 × N² of them), and where two cells
  do not meet a wall joins them — bare rock, both its faces drawn. Nothing stands on a ledge or beside one (`edgy`).
- **What is found** (`zone.chests`, `Instance._finds`, `ZoneView._finds`): a **chest** on each height (a table rock's
  top, each terrace — across the mountain from its way up), which says what its place asks of the legs (`needs`);
  who comes within two metres opens it: two components, Rare at least. Once a visit. And, where the land has a
  gift, a **vault** a few steps behind its Guardian's ground: sealed while the Guardian stands (unless the hero holds
  its core already), then it gives the ability and three components — once: a vault that has given holds nothing
  more. Both are free models (a loot box and a large console of the *Cyberpunk Game Kit*), under a beam of light
  for as long as they are closed.
- **The Guardian's own ground** (`zone.bossAt`, passed to the rules by `landOf`): the summit of the Peaks; on a
  land of table rocks, the open place furthest from the way in. Its camp is put there and none stands near it. A
  land without relief keeps the old rule (the furthest camp). `zone.depth` tells the rules how deep a camp is — on
  the Peaks, how high: the higher the camp, the stronger its machines.
- **The owner's shortcuts** (`F9`): *Fit my hero for this land* (its level and components), and *Open every rift*
  (every core and every ability, as if every Guardian had fallen and every vault been opened).
- **A flaw found on the way**: `Ground.path` never found a long way round (two cells sent each other the same cost
  back and forth, the costs being kept rounded) — the lands had been open ground, a way was always nearly straight.
  It gives a hair's breadth now. A machine still looks no further than 900 cells for its way (`_go`): round a
  mountain it gives up, which is what one wants.
- **Not done — the next steps of this**: the three other lands are still open ground (frost: ice one slides on —
  `player.grip` is there —, ledges of ice; jungle; city: its roofs) and give nothing yet (`zone.gift`); more
  abilities, each opening something in another land (a way across a gap, through a barrier, over what burns); things
  to do that are neither a fight nor a climb (something to switch on or carry back, somebody to bring home to the
  Oasis…); moving things (lifts, platforms); a chest a visit is generous — who runs in, opens the one by the gate and
  leaves is paid for it: to be weighed with the owner; a land's map.

## The places of a land (read this before touching what one goes to)

What the owner wrote after their third look (2026-12-04), in their words: *I want zones as complex as the base
Oasis, with more things to do and "places to go" — not big zones where one just has to climb in the middle.* What
answers it so far is **two slices**: every land has ten named places, of six kinds, each with something of its
own to do there and things of its own standing there, trails between them, and a map.

| Kind (`sites` in `tables/territories.js`) | What stands there | What one does | What it gives |
|---|---|---|---|
| `outpost` (two a land) | a walled yard with one gate, a taller block at each corner | take it: a garrison holds it (`garrison` in the land's table — turrets among it) | its cache, sealed while the garrison stands: two components |
| `beacon` (two) | a tower of five steps, a mast on its top | climb it — each step by its one shelf, on a side of its own: one goes round the tower as one climbs — and stand on its top | it is lit: every place of the land, and all that is to be found there, is on the map; experience, a component. Kept with the hero (`lit`) |
| `ruin` (two) | what is left of two or three rooms: runs of wall, gaps | search it | its cache: two components |
| `cage` (two) | a small robot sitting in a cage — a survivor, with a name | free it: its guards (one of the land's packs) stand in the way, the cage is locked while they do | experience and two components the first time. Kept with the hero (`rescued`), counted in the panel |
| `node` (one) | a Root of the Corruption: a machine that stands still and makes Skitters, a pack round it, violet crystals | destroy it | the land's Guardian has 12 % less health for the rest of the visit (`TUNING.node`) |
| `camp` (one) | a camp of survivors: a fire, a tent, a lamp, a radio — a third of the way from the middle of the land to its way in | rest: nothing of the machines' is within sight of its fire | by the fire — within 6 m, 4 s after the last blow taken — a quarter of one's integrity, shield and energy a second (`TUNING.rest`, `Instance._rest`, the event `rest`) |

- **Made with the land** (`core/zone.js`, after its relief; they draw from a seed of their own, so a land without
  `sites` is the land it was). Each stands on level ground a hero walks or hops to, well apart from the others and
  from the way in; the ground that rolls is pressed flat under it. A site is `{ id, kind, name, x, z, i, j, half,
  span, r, level, gate, camp?, top?, y, needs }` — `id` is its number in the land's table and stays so when a place
  could not be put anywhere: **look a site up by its `id`, never by where it is in the list** (`Fight._siteOf`).
  `gate` is where one comes to it. Walls are `houses` with `wall: 1`: nobody's cells, drawn with the city's blocks,
  without windows. What a place holds is one of the land's `chests`, of a kind of its own: `chest` (with `sealed`
  at an outpost), `beacon` (`wide`: lit from anywhere on its top), `survivor`.
- **Dressed** (`zone.dress`: `{ kind, v, x, y, z, turn, s }`, laid out in `core/zone.js` from numbers of its own;
  `DRESS` in `play/Zone.js` says which model draws each kind, how tall, and what is painted otherwise): a
  watchtower with the machines' violet flag, a console and a cooler in the yard of an outpost, lamps at its gate; a
  console and a lamp at the foot of a beacon; a lamp over a cage; crystals of the corruption round a root, and
  creeping into a ruin; the fire, the tent, a tank and a radio of a camp. What is big stands on cells that are
  nobody's (the tower: three by three). They are drawn as the land's trees are — an instanced mesh a sort, seen as
  far —, in their own colours. A camp is not put by chance like the others: `nearest()` gives it the first place
  with room from a point a third of the way to the way in; it is the last of the land's table, so that the nine
  others stand where they stood.
- **Trails** (`zone.trail`, a mark a cell): from the way in to each place, the nearest first, along the ground's own
  paths — a paler ground (`Zone._land`), and lines on the map.
- **The rules** (`core/instance.js`). A place that is held has a camp of its own (`camp.site`): the garrison of an
  outpost, the guards of a cage, a root and the pack round it; the land's own camps keep off the places. **A
  place's camp does not come back while the visit lasts**: taken is taken (the land's own camps still fill again).
  Events: `sealed` (a cache, a cage: its camp still stands), `beacon`, `freed`, `node`, and the camp's `cleared`.
  `inst.weak` is what the roots have taken from the Guardian: applied when it wakes, and to one that stands. A
  hero's `lit` and `rescued` (`'ash:4'`: the land, the site) are kept with it and looked at before they are
  believed (`join`): a beacon lit on an earlier visit is alight on arrival, a survivor freed earlier is gone from
  its cage — neither gives anything twice.
- **Shown** (`play/Zone.js`, `play/Fight.js`, `ui/Map.js`). A name over each place within 80 m, with a line that
  says where it stands (`Fight._siteSays`); its name across the picture as one comes to it, once a visit; the marker
  names a place's camp by its place. **The map of the land** (`LandMap`) is where the fair's map of the island is
  (smaller, top right, on a phone): the land painted once — its ground by height, its trails, its walls —, and four
  times a second its places (a square: an outpost; a triangle: a beacon; a diamond: a ruin; a disc: a cage; six
  sides: a root — dim while unknown, bright once the robot has been within 62 m, gold once done; a green cross: the
  camp), what is to be found, the Guardian's ground, the rift home, and the robot with the way it looks; beside the
  land's name, how many of its places are done (*The Ash Flats · 3/9* — the camp is not one to do). The mast is a free model
  (`lands/mast.glb`); the survivor is the fair's own robot read sitting (`loadProp` reads a model that has a
  skeleton in a pose of one of its animations); its cage is a few cylinders; the root is `machines/node.glb`.
- **The Shattered Peaks changed for it**: their mountain is smaller and stands to the west (`at`, `radii` in the
  table) — the floor of the land has room for places, and the mountain is one thing to do there among others. Its
  terraces are narrower for it: each way up has four cells of level ground at its foot, which stand out from a
  terrace too narrow to hold them.
- **Tested**: `rpg-sim-test`, *the places of a land* — nine checks: ten places on every land, apart, reached, the
  same from the same seed; trails; an outpost; a beacon (its steps, the way up by the rules' own reach, lit from
  its top only, kept); a survivor; a root and the Guardian's health; a ruin; the camp (where it stands, nothing
  near it, the rest by its fire); what dresses the places. `rpg-test` — six checks on the Ash Flats: the map and
  the places; an outpost taken; a beacon whose first step is climbed with the keyboard, lit at its top, everything
  on the map, kept; a ruin, and a survivor freed and counted; a root destroyed, the map's count; the camp — the
  shell mends by the fire — and the dressing. (The checks of the fight that follow them are played on a visit
  without the places' camps: `classic()`.) Both towers of the
  Ash Flats were also climbed to their top with the keyboard by a scripted player (a probe, not kept: fourteen
  spots round the tower, the camera turned to each): it can be done.
- **Not done** — these are two slices of what was asked, not all of it:
  - the walls themselves are still plain blocks, and the places are dressed alike on every land: a look of its own
    for each land (snow on the tents of the Frost Hollow, vines in the Overgrowth…) would be the next thing;
  - nothing rewards having done every place of a land, and nothing in the Oasis shows the survivors brought home (a
    camp that grows there would); the survivors of a land could sit at its camp once freed;
  - the fire has no light of its own and no sound; the camp sells and tells nothing yet;
  - more kinds of places are wanted — ideas: a shrine that gives a blessing for the visit, an arena (waves, then a
    reward), a canyon with a bridge to lower, jump pads, a merchant among the survivors — and an ability for each
    land that has none (only the Spring Legs exist);
  - the Frost Hollow, the Overgrowth and the Silent City have places now, but still little relief of their own;
  - the numbers (garrisons, what a place gives, the 12 %) are a first guess nobody has played by hand.

## The lands (read this before touching a zone)

The owner's word (2026-12-04): *no monster where the Oasis is today — only in new zones* (the brief: at least five
— arid, frozen, mountain, jungle, an abandoned city). The island is the town, all of it. A territory is a **land of
its own**, made from a seed, far from the island; one goes there through its rift in the town and comes back
through the rift that stands on the land. The five are made:

| Land | Its rift opens with | What it is | Its Guardian, its core |
|---|---|---|---|
| **The Ash Flats** (`ash`) | nothing: open | arid: dunes, cacti, bare trees, rocks — and table rocks with a chest on each; its vault gives the Spring Legs | The Warden — Ember Core |
| **The Shattered Peaks** (`peaks`) | nothing: open | a mountain of four terraces in the west of the land: a ramp, ledges one hops, then ledges for the Spring Legs; snow on the heights | The Quarrymaster, on the summit — Stone Core |
| **The Frost Hollow** (`frost`) | the Ember Core | frozen: snow, a lake of ice (flat, open), pines and bare birches | The Icebreaker — Frost Core |
| **The Overgrowth** (`wilds`) | the Stone Core | a jungle: dense groves, a thick green haze — one does not see far —, more camps | The Gardener — Bloom Core |
| **The Silent City** (`city`) | the Frost and Bloom Cores | an abandoned city: streets in a grid, towers — one fights in the streets, round the corners | The Overseer — Signal Core |

(How a land is reached, what one climbs and finds there: *The adventure*, above.) **What they are worth as fights is a first guess** — see *Not done* at the end of this section.

- **Made from a seed** (`core/zone.js`, pure: the page makes it, the server will make the same). A land is a hollow
  ringed by mountains — one walks up to its edge, never out —, 400 m across, with dunes, a few hills (the high
  ground counts in a fight) and rocks in clusters. What else it has is said by its table: a **frozen lake** (flat,
  open: nowhere to hide on it), **trees** in groves (each stands in the middle of a cell of the rules' ground, and
  that cell is nobody's — the rules and the page agree on where a trunk is; never two side by side: a row of trunks
  would be a wall to the machines), a **city** (streets in a grid — one runs along the middle, from the way in —,
  a block between four of them and, on most blocks, a building or two side by side: boxes on whole cells that are
  nobody's; some blocks are left bare, and the middle is an open square), and **decor** (small things that are only
  looked at: they have numbers of their own, so that more or less of them changes nothing else, and the rules know
  nothing of them — in a city they stand along the walls, on the pavement). `makeZone(def)`
  gives the heights at the corners of its cells, `heightAt` (between them: what is drawn, to the centimetre), the
  **`Ground`** the rules walk the machines on (`core/ground.js`: the same face as the island's map), its `box`
  (where the machines hunt), its `entry` (where one arrives: on the east side, a few steps from the edge — **the
  territory stops short of it**, so the gate's own ground is "the town" to the rules: nothing hunts there, a pack
  lets go of who reaches it), its `outline`, its `rocks`, `trees`, `decor`, `houses`, `lake`. 60 to 150 ms on a slow
  computer. The same seed, the same land. **A change of the generator must leave the lands that exist as they
  are** unless it means to change them: what a land asks for is an option of its table, and the numbers it draws
  come after those the others draw.
- **Where they are**: `at` in each table — six to nine kilometres east of the island, out over the sea, 2.6 km
  from one another: beyond what the fair draws (the camera sees 3.2 km), where the fair's own ground is the sea bed and its
  sea is at 0 — a land lies above it (`floor`: 12 m). Nothing of a land shows from anywhere else.
- **Made when one first goes there** (`play/Zone.js`, `Lands`): `lands.make(key)` makes the land and its view the
  first time it is asked for — in the dark of the crossing. The first land is made at the start (the link needs an
  instance from the first frame). `lands.cur` is the land one is on, or was on last: `fight.land` is its territory.
  A land is drawn only while one is on it (`group.visible`).
- **A visit, an instance**: going through a rift of the Oasis, the link leaves its instance and makes a new one on
  that land's ground (`LocalLink.enter`, called by `Fight._enter` in the dark of the crossing): camps drawn afresh
  from a new seed, and the hero as it is — class, level, what it wears and carries, its cores (`Instance.character`
  → `join`: what is kept from one visit to the next). Falling does not change instance (one stands again by the
  land's rift, what was destroyed stays destroyed); leaving by the rift and coming back does. In the Oasis the
  last instance stays the link's: the hero is "in the town" to it (class and build may be changed).
- **A page that comes back over a land.** The fair puts a visitor back where they stood when it loads itself
  again (a new version published, a change of quality: `mmf.resume`, in `src/main.js`) — and no land is there yet
  at that moment: the robot would be left in the sea under it. `Fight.update` looks once, as the visitor walks in:
  a robot over a land (`Lands.over`) goes through that land's rift again, to its way in.
- **Drawn and walked on** (`ZoneView`). One mesh for the ground (a corner of a cell a vertex: its colour from how
  high and how steep it is, darker round the rocks, the ice of a lake; the world's light, shadows and fog; veins of
  the corruption's light on the flat) and one instanced mesh for the rocks (cut in facets, with what lies on top
  of them where the palette has a `cap`: snow, moss); what lies on the heights of a land that has some (`top`,
  from `crest`: the snow of the Peaks); and the **buildings** of a city: ONE box, drawn once for all of them, each
  its own size and its own grey — their windows are the shader's work (a bay and a floor each, dark, broken, or lit
  with the corruption's light: twelve triangles a tower). It is given to the world **the way the fair's extras give theirs**:
  an area one may be in (`collision.addArea`: the outline), a floor (`addPlatform`, with a clearance so wide that
  it is always the ground there, and `bounds` so that the fair's regulars know it is not over their map), an
  obstacle a rock and a trunk (`addCircle`), a building (`addBox`). The fair's walker, camera and jumps then work there untouched. On a
  land the page says so (`html.rpg-zone`): the fair's map of the island is put away, its label of where one is
  reads the land's name, the air is the land's own haze (the world's fog, kept and put back), and no jetpack.
- **What stands on it** (`play/Props.js`, and `ZoneView._props`): free models by Quaternius, CC0 (the *Ultimate
  Nature Pack*; for the city, a street light and a fence of the *Cyberpunk Game Kit*, a traffic light and a sign of
  the *Modular Streets Pack* — `public/assets/rpg/lands/`, credited in the README), each read once and made one geometry in
  its materials' flat colours (`look.paint` gives a material another colour, by its name: the same pine is green
  here and frosted there). All the trees of a sort are ONE instanced mesh — two for the trees: those within 46 m
  cast a shadow, the others do not —, filled each time the camera has moved with those near enough and not behind
  it (they shrink to nothing over the last steps before the limit: nothing pops). The models of a land are asked
  for when the robot comes near its rift, so they are there on arrival. How far they are drawn is the land's to
  say (`look.far`: the jungle's haze hides what is beyond 125 m). A land costs 150 000 to 320 000 triangles a
  frame with its machines — the jungle up to 400 000 —; the Oasis costs 300 000 to 530 000.
- **The rifts** (`Rifts`): one for each land, in a row west of the mill (`look.gate` — ten metres apart, on ground
  checked free and level), each of its land's light (`look.vein`), with the land's name and its levels over it when
  one is near. The levels read as a warning ("beyond your level") for a hero more than a level short of the
  land's first. Standing in one for a third of a second: the picture goes dark, the robot is elsewhere
  (`player.teleport`), the picture comes back. `lands.cross(key)` does it by hand (`null`: home). Coming home, one
  stands by the rift of the land one comes from.
- **Its table** (`tables/territories.js`): `zone` (seed, size, place, shape and what stands on it), `look` (the
  colours of its ground and its stone, its haze, its models, where its rift stands, what it makes of its machines'
  plating), then what a territory always had (camps, packs, its Guardian — a family of its own in
  `tables/monsters.js` — and the core it yields). **A new land is an entry there** (the order of the entries is
  the order of the rifts and of how hard they are; the rules test checks every entry: its seed, its way in, its
  camps, a way to each, its machines, its Guardian, its core), its models in `public/assets/rpg/lands/`, and — to
  be worth it — something of its own in `core/zone.js`.
- **The tools follow**: `rpg-look` stands the robot on the flattest open ground of the land one is on; `rpg-balance`
  plays the land it is given (`--land`: the Ash Flats unless said — the figures are below); `rpg-sim-test` makes
  every land and plays the rules on them — and still tests them on the island's map, which is a harder ground.
- **The owner's shortcut** (`F9`, *Fit my hero for this land*): the hero gets the level of the land it is on — never
  a lower one than it has — and a rare component of that level in every place where it wears nothing better: to
  judge a land without playing the ones before it. (It writes in this page's own instance; once the server keeps
  the game — M5 — it is an administrator's request to it.)
- **Not done**: **the balance of the lands after the first** — their packs, their Guardians' numbers and their
  levels are a first guess, written to be different from one another (`rpg-balance --land=… --fit` measures them:
  the figures are in *How hard it is* — nobody has tuned from them yet); more families of machines (the later
  lands have two of their own, the Stalker and the Raider — see *The machines' bodies* — beside the first three,
  plated in each land's colours) and a body of its own for each Guardian (three are the Crusher's, larger, two the
  large one with a gun); a map of the land (a marker points at the
  nearest camp the machines still hold, then at the Guardian, then at the rift home); what another visitor sees of
  somebody who is on a land (the server keeps every position within two kilometres of the island's middle: seen
  from the fair they stand far out at sea, out of sight — M5 gives a land its own room); a sky of its own for each;
  whether the rifts open one after the other (a land's core opening the next) or all at once as now: the owner's
  to say.

## Ten machines that fight each their own way (read this before adding one)

The owner's third look: *"Can you not put in ten new types of monster? I feel I see the same three on a loop, and
there is nothing to do but kill the next wave."* Five families existed, and three ways to fight (a bite, a shot, a
slam). There are fifteen families now, and ten ways — what a new family asks of whoever meets it is what makes
it new, not its plating:

| Family | Its body (all CC0, by Quaternius) | How it fights (`attack.kind`) | What it asks of the player | Lands |
|---|---|---|---|---|
| **Sentry** | a gun turret (*Cyberpunk Game Kit*) | `shot`, `fixed`: it stands, and shoots fast from its gun's height | break its line of sight, or bring it down | Ash Flats, Silent City |
| **Bombard** | a cannon turret (same kit) | `mortar`, `fixed`: three shells high over anything, rings where they come down | keep moving; go and find it | Shattered Peaks, Silent City |
| **Fabricator** | a teleporter pad (same kit) | `spawn`, `fixed`: it makes Skitters — smaller, plain —, four at the most | kill it first: its brood falls with it | Overgrowth, Silent City |
| **Roller** | a spiked ball (*Platformer Game Kit*) | `blast`: it rolls in, a ring, it bursts — and is no more | shoot it first, or be elsewhere | Ash Flats, Shattered Peaks |
| **Ripper** | a saw blade (same kit) | `charge`: a lane on the ground, then it runs it, striking once whoever is in it | step out of the lane; strike it while it is dazed (a rock, a wall stops it short) | Shattered Peaks, Frost Hollow, Silent City |
| **Crawler** | a tank (*Animated Tanks Pack*) | `beam` + `guard` + `turn`: plated in front, slow to turn; a line, then a ray down it | get round it, or strike while it fires; leave the line | Frost Hollow, Silent City |
| **Stinger** | a wasp (*Easy Enemy Pack*) | `bite`, flying, in swarms | nowhere is out of their reach: a shelf is no shelter | Ash Flats, Frost Hollow, Overgrowth |
| **Pouncer** | a spider on eight legs (same pack) | `leap`: a ring where it comes down — on a shelf as well as anywhere | watch the ring; no ledge keeps it off | Shattered Peaks, Overgrowth |
| **Mender** | a cage with a green cross (*Cyberpunk Game Kit*) | `mend`: it fights nobody, keeps away, gives the worst hurt machine near it 30 % of its health back | kill it first | Frost Hollow, Overgrowth, Silent City |
| **Thumper** | a spiked block (*Platformer Game Kit*) | `leap` with `hop`: it only gets about by short heavy hops, each landing with a blow | keep out of its rings; it cannot follow up a tall ledge | Ash Flats, Overgrowth |

- **The rules** (`core/instance.js`; the table's head, `tables/monsters.js`, says every field). A machine's `state`
  has one more value, `rush`: it is *carried* — a charge along the line it chose, a leap through the air — and
  nothing else happens to it until that is over (`_launch`, `_rush`). What is told before a blow is always in the
  `wind` event: a ring (`r`, `x y z`: a slam, a burst, where a leap comes down), a lane (`line`, `w`, `y`, `y1`: a
  charge, a ray) — `lob` tells each shell of a mortar (it comes down through `bursts`, as a machine that bursts
  when it falls does). `fixed`: nothing moves it (`_go`, `_push`, and the pass that keeps two machines apart).
  `turn`: it faces where it wants to only so fast (`veer`). `guard`: in `_hurt` — what comes from in front is
  worth `takes`, except while it winds up or recovers, while it is shocked, and what burns it already (the event
  says `g: 1`). What a Fabricator makes has `maker` set: it falls with its maker and leaves nothing — neither does
  a Roller that burst by itself (`spent`): **nothing can be farmed off a machine that makes machines**.
- **Who cannot get at its target gives up, whole again** — the old rule (a walker stopped by a ledge), kept for the
  new ones: a leaper with nowhere to come down where its target is (the Thumper under a tall ledge: `climb`), a
  charge stopped short of where its target stood twice running (`short`: a Ripper under a shelf). The Stinger
  flies up, the Pouncer leaps up (6 m: every ledge of the lands), what shoots shoots up: a shelf is a place to
  fight from, never a place to shoot from for free.
- **Drawn** (`play/Rigs.js`, `play/Monsters.js`, `tables/models.js`). Seven of the ten are *one piece* — no
  skeleton: `loadRig` reads such a model as hanging on a single joint that does not move, so the same shader and
  the same instanced mesh draw it; what moves it is where the machine is put: `spin` (`roll`: the ball rolls as far
  as it goes; `y`: the blade and the cage turn round themselves, faster in a wind-up, faster still when carried),
  `rise` (how high its middle is over the ground), `lay` (a blade that stands on its edge in the file is laid
  flat, leaning the way it goes). The three others have their own animations (`clips`; `rush` is the one a machine
  is carried in — the spider's jump). `paint` gives a material of a model, by its name, another colour — or makes
  it an `eye`: it glows with the corruption's light (the turrets' sockets, the ball's rings, the spider's eyes, the
  wasp's sting). A leaper in the air is drawn where the rules say (`leaps`), its shadow left on the ground.
- **Told** (`play/Fx.js`, `Fight._heard`): `lane()` — a sheet on the ground from one end to the other, following
  the slope between them, a front running down it as the moment comes (the fourth kind of mark: `iKind.x = 3`);
  `lob()` — a shell on a high arc; `ray()` — a straight bolt; a mending is a green ray and a green number; a blow
  the plating turned aside is small and grey, rings, and says *plated in front* now and then; a charge that met
  something says *dazed*.
- **Where they are**: `packs` in `tables/territories.js` — every land has four to six of the ten and none has them
  all, and the old packs weigh a little less: a land's camps are no longer three families on a loop.
- **Tested**: ten checks of `rpg-sim-test` (each on the open ice of the Frost Hollow alone with a hero — and, at
  the foot of a table rock of the Ash Flats with the hero on top of it, who gets up there and who gives up), one of
  `rpg-test` (all ten put round the robot: each drawn with its model, a lane, rings, a leap in the air, a mending,
  plating). The checks of the fight written before them want the first three families: `classic()` in `rpg-test`
  gives that visit's camps those, whatever the seed drew.
- **To look at them**: `node tools/rpg-look.mjs --only=machines --fams=ripper,pouncer` (any of the families).
- **Not done**: `tools/rpg-balance.mjs` plays a simple player that knows a slam's ring only — it does not step out
  of a lane or a shell's ring, so its figures for a land that has these are too dark, and the numbers of the ten
  (their health, what they deal, how many a camp holds) are a first guess that nobody has played by hand. A Guardian
  uses none of the new ways yet (a charge, a leap, a mortar would suit them). The Sentry's and the Bombard's bases
  turn with their guns. No machine of the ten has a sound of its own.

## The machines' bodies (read this before touching them)

The owner found the first machines — balls, boxes and tubes put together by a recipe — not pretty, and asked for
existing models, "as for the main robot". The robot is *RobotExpressive* by Quaternius (Tomás Laulhé); the
machines are now from his *Cyberpunk Game Kit*, public domain (CC0) like it: a walker on two legs (the Skitter), a
flying eye with two claws (the Watcher), a large one (the Crusher — and, drawn larger, the Warden, the Gardener and
the Quarrymaster) — and, for the later lands, the same three with a gun: the **Stalker** (a walker that shoots: it
keeps its distance on foot — from the Frost Hollow on), the **Raider** (a flier with a gun: two quick shots — from
the Shattered Peaks on), and the large one with a gun, which is the body of the Icebreaker and of the Overseer.
The files are in `public/assets/rpg/machines/`, as their author made them, and credited in the README.

- **Where they were found.** The author's own site cannot be reached from a sandbox. The public repository
  `trebeljahr/quaternius-showcase` holds his free packs as `.glb` (`public/glb/<pack>/`), and its `LICENSES.md`
  names the licence of each (all CC0-1.0 when this was written — look again before taking another: his newer
  packs are under a licence that does not allow handing the files on). A sandbox reads it through git:
  `git clone --depth 1 --filter=blob:none --no-checkout https://github.com/trebeljahr/quaternius-showcase`, then
  `git sparse-checkout set '/public/glb/cyberpunk_pack/Enemy_*'` and `git checkout`. The ten later families came
  from there too (three more packs: the table of *Ten machines…*, above). Still there, not used yet: a turret with
  two guns (`Turret_GunDouble`), three more tanks, a spring pad (`platformer_game_pack/Bouncer` — something to
  stand on that throws one up: a thing for the lands, not a machine), and the *Animated Mech Pack* (four mechs
  with twenty animations each — textured, 2 to 3 MB: bodies for the Guardians, once the reader takes a model's
  picture as well as its flat colours). The *Ultimate Space Kit*'s robots are compressed (Draco) and painted from
  a picture: neither is read yet.
- **How one is drawn** (`play/Rigs.js`). A model is read once (`loadRig`): its meshes become ONE geometry — each
  vertex where it is in the model's own space, its colour (the models are painted in flat colours: what is red is
  an eye, and glows with the corruption's light; what is orange is the livery, which `main` in the table may
  change — or the table says, material by material: `paint`), the joints it hangs on (a mesh that is one rigid
  piece — a whole model with no skeleton, or the turret on a tank whose tracks alone are skinned — hangs on one
  joint of its own: where that mesh is) — and every pose of every animation it needs is worked out then and there, 30 a
  second, and kept as a row of a texture: three texels a joint, the twelve numbers of where that joint puts what
  hangs on it (`uBones`; its size and which way it faces are folded in). Drawing is then one instanced mesh a
  family (`Rigged` in `play/Monsters.js`): each machine gives two rows and how far between them (`iAnim`), and the
  vertex shader does the rest (`GLSL_RIG`). No skeleton and no mixer a machine: forty cost one draw call.
- **Which pose** (`animate` in `play/Monsters.js`): standing; moving — its steps follow the ground it covers (`gait`),
  what flies follows the clock —; winding up its blow, spread so that the animation reaches `strikeAt` exactly
  when the rules strike, then the rest of it; falling, once — and only then is it taken apart (`gone`). A change
  goes from the pose it was in to the new one in a sixth of a second.
- **Its table** (`tables/models.js`, by the `shape` of a family): the file, how tall it stands for a machine whose
  `scale` is 1, whether it is hung by its middle (`afloat`), which animation is which, `strikeAt`. A family without
  a line there, or whose model has not come (it is told once in the console), is drawn from solids as before:
  nothing waits for a model. The models of the first three families are fetched at the start; those of the later
  lands (`late`) when one first goes through a rift to a land that has them (`Fight._enter` asks `Monsters.want`
  for every family of that land, its Guardian's and what it calls) — and until one has come its machines are drawn
  with the solids of the family it is `like`.
- **To look at them**: `node tools/rpg-look.mjs --only=machines` — each family comes at the robot, strikes, falls: a
  plain one and one of each rank (`--fams=crawler,mender` for a few of them). In the game: `F9`, *Machines*, any
  family, one to a hundred and sixty of it round the robot.

## What the powers look like (read this before touching the effects)

The owner found the first effects — dots of light — not impressive, and pointed at a demo where spells are
*surfaces*: water swept along a line, shards of ice. So the effects are now surfaces too, on what this engine has
(WebGL, no post-processing: **there is no bloom**, glow has to be painted):

- `play/Vfx.js` — two meshes for everything, whatever is on screen. **Ribbons**: strips swept along a line of
  points rewritten every frame (one geometry for all of them) — a flame that trails (`kind 0`), a bolt (`1`), a
  sheet of light (`2`), a wall of flame thrown along the ground (`3`), a line of fire that stays — tongues of all
  heights, white-hot at its foot (`4`); facing the eye, lying flat, or standing.
  **Shells**: instances of one sphere — a ball of fire that boils and is eaten away (`0`), a wave of pressure
  (`1`), a dome with its lines of force (`2`), a glow (`3`), a cloud (`4`: torn like the ball of fire, but it gives
  no light and hides what is behind it — a storm's). Their stuff is the world's own noise texture
  (`uNoiseTex`), scrolled and cut: no image. One lasts `life` seconds, or is `held` until `release()`.
- `play/Fx.js` — each thing seen in a fight, put together from those and from the world's sparks: `shot` (a ball
  and the flame it leaves), `burst`, `fan`, `meteor`, `arc`, `thunder`, `beam` (held), `orb`, `streak`, `slash`,
  `slam`, `ridge`, `rush`, `ward`, `dome`, `quake`, `wreck`, `storm` (clouds that follow somebody, and where its
  bolts leave from: `stormAt`), `rod` (a planted storm: a shaft of lightning, a ball of it at its top — `rodAt`),
  `whirl` (blades of light round who turns on itself; `clang` on what it strikes), `surge`, `wall` (two lines of fire on a foot of white heat, held for its time)… A new look is a function there, called from `Fight._heard`.
- **A giant** (the Guardian's Colossus) is the fair's own robot drawn larger: `Fight.update` lays its factor over
  the size the fair sets every frame (`me.size`, in `src/main.js`) — over what the fair wants, never over what it
  wrote the frame before, so nothing of it stays once it is over. Nothing in the fair's files was changed for it.
  Other visitors do not see it (a robot's size travels with its look, which is the fair's).
- **Colours are light, before the picture's tone curve** (`outputColor`): a flame's edge is `[1.25, 0.13, 0.006]`,
  not an orange picked on a screen (and a dark thing is very dark: a storm cloud is `[0.04, 0.05, 0.09]` at its
  palest — `0.3` is already a pale grey). The first try used ordinary colours times a "glow" and added them up: in broad
  daylight everything burnt out to white. What reads in daylight: fire that **hides** what is behind it (mostly
  opaque, cut sharply out of the noise, dark at its torn edge), and lightning with a **band of its colour round
  the white core**.
- What comes from above or behind the robot is seen edge on by a camera that is behind it: a swing of the hammer
  is a ribbon that faces the eye (as the trail of a blade), not a crescent lying flat.
- The pools are fixed (96 ribbons, 72 shells): when one is full, `ribbon()` / `shell()` give `null` — every caller
  lives with that. Two draw calls more than before, whatever happens.
- To look at one: `node tools/rpg-look.mjs --only=<power>` (it slows `performance.now`, the engine's clock, so the
  whole game goes slowly, and takes pictures; `?shot=1` hides the HUD; a power that is not among the usual six of
  its class is put on a key there with `power:` in `LOOKS`). That is how these were judged, frame by
  frame — **on a machine without a graphics card, never yet on a real one**.

## Known limits of this first cut (none is hidden work: each is a later step)

- No server: each page fights its own machines — visitors see each other (the rooms are the fair's), but not each
  other's machines nor powers: another robot looks like it is fighting the air. The hero is kept in its own
  browser — a page can cheat itself (it can only claim components the tables know: `validItem`). M5 moves the
  instance and the character to the server. **Until then the switches `rpg` and `rpgEverywhere` must stay off for
  visitors.**
- Five classes: the build chooses among the powers a class knows — ten each for now, of which one basic
  and one great (those two tiles do not move); three families and one
  Guardian; five modifiers — which show in the name only: a mark on the body of the machine would be better.
- The Guardian has no sound of its own for the hammer, nor a hammer in its hand: the swing is light only. The
  machines' own blows and shots still look much as before (a ball, a burst): they deserve the same care.
- Other players' powers are not seen at all yet (M5) — the effects take a caster's place, so they will be.
- The Guardian's camp is simply the one furthest from the way in — in a wood, on a slope: an arena of its own,
  on open ground, would be better (a fixed place in `tables/territories.js`).
- Components cannot be sold, traded or broken down yet; nothing is done with a full bag but throwing away.
- No phones: the fight has no touch controls yet (one can walk, the fair is all there).
- The fair's regulars (the stand-in robots) walk through the territories as if nothing was there.
- Shots go through trees and walls (the rules only know the relief): a baked layer of cover is planned with M5.
- The town is "everything out of the territory's box": there is no gate yet (M5: expeditions start at a gate).
- **The first fight is often a few steps from the town.** A territory is its box and `TUNING.monster.edge` (7 m)
  round it (see *As it stands*); camps keep `camps.inside` (6 m) from the edge of the box, but a machine sees a
  hero from 22 to 30 m: the pack nearest the way in wakes as one walks in, and a step back over the line lets it
  go — whole again. A gate, a line drawn on the ground, or a first camp further in would say where the line is.

## Next: what the owner's third look asked for (2026-12-04) — the work in hand

The owner played the five lands online and said (in their words, translated):

| What was said | What it asks for | Where it stands |
|---|---|---|
| "The other zones must be more fun: it is flat, there is nothing to do but kill monsters" — "more fun, more complicated, more of an adventure" | ground one climbs, things to find, ways that open: an adventure, not a row of camps | **begun**: see *The adventure* — ledges, ramps, table rocks and a mountain of terraces, chests, a vault. Done on the Ash Flats and the Shattered Peaks; the three other lands are still open ground |
| "It must not be by level: some zones are not reachable until others are finished, because some zones give legs that jump further, which let one finish the ascent of the mountain" | no level on a rift; lands sealed until others are finished; abilities won in one land that open something in another | **done for the first of them**: rifts open with cores (`needs`), no level is shown; the Ash Flats' vault gives the Spring Legs, and the upper half of the Peaks cannot be climbed without them. More abilities are to make, one a land |
| "Can you not put in ten new types of monster? I feel I see the same three on a loop, and there is nothing to do but kill the next wave" | ten new families: other bodies, and above all other ways to fight (a charge, a leap, a mortar, a turret, one that bursts, one that mends the others, a nest…) | **done**: fifteen families, ten ways to fight — see *Ten machines that fight each their own way*. Their numbers are a first guess: nobody has played them by hand |
| "Make other classes of robot" | the classes of the brief that are not made (a Cryomancer, a Voidwalker, a Necrobot…) | **two made**: the Cryomancer and the Voidwalker (five classes; see *State*). The Necrobot is not: it wants allies that fight beside the hero, which the rules do not have |
| (written after it) "I want zones as complex as the base Oasis, with more things to do and 'places to go' — not big zones where one just has to climb in the middle" | lands made of places: each with a name, a look, something of its own to do; ways between them; a map | **two slices made**: ten places a land, of six kinds, dressed (a watchtower, consoles, lamps, crystals, a tent and a fire…), trails, the land's map — see *The places of a land*, and its *Not done*: more kinds of places, things to collect, relief for the three later lands. **This is where to go on** |

## Next: what the owner's second look asked for (2026-12-04), in this order

The owner played the version online at `3ce99d7` as an administrator, then gave the brief the RPG was started from
(it is ARCHITECTURE §1, in their words) and said: continue.

| What was said | What it asks for | Where it stands |
|---|---|---|
| "No place to see what a spell is for, what it costs in mana, and so on" | a card for every power — what it does, its energy, how long it takes to come back, its figures — on the bar and in the panel | done: the panel opens on a leaf *Powers* where the power pointed at has its card (`ui/facts.js`), and a power of the bar pointed at has the same card over it. In a fight the pointer is the camera's (the first cast takes it): `I` opens the panel there too and gives it back. Still wanted: a way to read a power without leaving the fight (a key held that shows the six cards' first lines) |
| "One understands nothing of the components, and it is not pretty enough" | the shell's panel made again: the six places named and drawn, painted tiles, rarity one can read, what a component changes in plain words and against what is worn, what the shell is worth in all | done: the panel's leaf *Components* (`ui/Bag.js`, the paintings in `ui/Icons.js`: `node tools/rpg-look.mjs --only=parts` shows them all). Still wanted: the owner's word on whether it is now understood; what a component does to the robot's look is small (`Gear` in `play/Loot.js`) and could be made more of |
| "I cannot use the greatest power: F puts me in the free view" | it was not online yet | online since `687acc4`: in a fight `F` is the fight's key |
| "The monsters are not very pretty — can you not find existing things online, as you did for the main robot?" | free models by the robot's own author (Quaternius, CC0): the *Cyberpunk Game Kit* (a walker on two legs, a flying one, a large one, turrets, each also with a gun) for the families, the *Animated Mech Pack* (four mechs) for the Guardians. Found in the public repository `trebeljahr/quaternius-showcase` (`public/glb/`; its `LICENSES.md` names every pack CC0-1.0), which a sandbox reaches through git — the author's own site is not reachable from one. To be drawn as the machines are today — one instanced mesh a family — skinned on the graphics card from a texture of baked bone matrices; credited in the README | done for the three families (the Warden is the large one, drawn larger): see *The machines' bodies*. Still wanted: the owner's word on them; a mech of the *Animated Mech Pack* for each Guardian; the gun-bearing ones and the turrets as families of their own |
| "I do not want the monsters where the Oasis is today: only in the new zones we are going to make" (the brief: at least five new zones — more arid, more frozen, more mountain, more jungle, an abandoned city…) | **overrules decision 5 of ARCHITECTURE §13**: no Act I on the island. The whole island is the town; every territory is a new zone, generated from a seed, reached through a gate in the town, fetched with the RPG only | **done: five lands** — the Ash Flats, the Frost Hollow, the Overgrowth, the Shattered Peaks, the Silent City: see *The lands*. No machine is left on the island; the five rifts stand in a row west of the mill, each with its land's name and levels over it, all open. Still wanted: the owner's word on them — and on whether the rifts should open one after the other (a land's core opening the next); the tuning of the four later lands (measured once: *How hard it is*); machines of their own for each (the same three families are everywhere, plated in each land's colours) and a body of its own for each Guardian; a small map of the land one is on (a marker points at the nearest camp instead) |

## Next: what the owner's first look asked for, and where each stands

| What was said | What was done | What is still open |
|---|---|---|
| "Too much apart — one does not even see the mini-games; settings are missing (the camera that follows…)" | the RPG is a layer of the fair (ARCHITECTURE §3); a switch adds it to `/` | the fair's regulars walk through the territories; nothing of the RPG shows on the fair's map |
| "The spells are too alike between the classes" | far / at once and held / hand to hand (see *As it stands*) | to be played by hand: the figures say the Guardian is too safe |
| "The icons are ugly next to Guild Wars or Diablo II" | painted, framed (`ui/Icons.js`) | — (the components are painted too since the second look) |
| "The spells are not impressive enough" (a demo of water and ice swept along lines was shown) | ribbons and shells (`play/Vfx.js`, `play/Fx.js`) | never seen on a real graphics card; no bloom in this engine — adding a post-processing chain to the shared renderer would lift everything, and is a change to the fair: the owner's call |

## Then: what is left of M4

What the owner asked for as the first playable version — three classes, a few powers each, several families of
machines, a territory, loot, a progress that is kept, a first boss — is there. What M4 still wants, in the order
that seems best (none of it needs the server; the owner may well prefer M5 first — see below):

1. ~~Two more classes~~ — **done**: Stormcaller and Guardian, their kinds (`chain`, `nova`, `blink`, `ward`,
   `dome`), `shock` and `slow`, the choice of class in the town (`Instance.setClass`: refused in a territory).
2. ~~A heavy family~~ — **done**: the Crusher (`golem`), with the `slam` attack (a ring that warns). ~~Still
   wanted: a charge in a straight line~~ — **done** too: the Ripper, with nine others (*Ten machines…*).
3. ~~Ranks and modifiers~~ — **done** (`tables/modifiers.js`; `TUNING.monster.odds`): five modifiers, each data
   plus the place in `Instance` that uses it (`spawn`, `_hurt`, `_kill`, `step`). Wanted: more of them (Charged,
   Shielded, Teleporting…), and a mark on the body for each.
4. **The Lost Stair** (a second territory, `tables/territories.js`): the stairway up to the Lost Temple. The baked
   map does not link the cells of a stair (`pure` links only): either bake an RPG map with the ways laid
   (`tools/bake-nav.mjs` knows them: `Nav.to`), or let machines stand on the landings only.
5. ~~The first Guardian~~ — **done**: The Warden (`warden`: `boss`, `volley`, `phases`, `enrage` in
   `tables/monsters.js`; `boss: { family, level, core }` in the territory; the core kept in the character).
   Wanted next: a fight that scales with the number of heroes; an arena.
6. **The build screen** — the mechanism is **done**: `CLASSES[cls].powers` (what a class knows), `basic` and
   `great` (what goes on the first button, on `F`, and nowhere else), `Instance.setBuild` (six of them, none
   twice, refused in a territory — why `'build'` or `'territory'`), a build a class in the character (`builds`),
   the panel (`ui/Bag.js`: `_powers`). And each class has a sixth power, its greatest (Firestorm, Tempest,
   Colossus — the kinds `storm` and `surge`, the option `rain`). **Wanted: more powers than slots** — eight a
   class, one at a time (the rules and their checks, the effect judged on slowed pictures, the painting, the
   handoff). **Done: the Pyromancer's *Flame Wall*** (the kind `wall`, `Fx.wall`, the ribbon kind `4`) **and the
   Stormcaller's *Lightning Rod*** (the kind `storm` with `plant`, `Fx.rod`; pointed at a machine it is planted
   beside it, not inside it; wanted: its reach shown on the ground) **and the Guardian's *Whirlwind***
   (the kind `storm` with `spin` and `most: 99`, `Fx.whirl`, `Fight.spin`: the fair's robot is drawn turning, as
   the giant is drawn larger — laid over what the game wrote, every frame). The scripted player of `rpg-balance`
   wears the usual six: it knows none of the three. Proposed next, an eighth each: Pyromancer — *Cinder Volley*
   (a fan of embers), Stormcaller — *Static Field* (a nova that shocks), Guardian — *Leap*. A second basic power and a second great one a class would make the first button and
   `F` a choice too (today each class has one of each: their tiles do not move).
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
   `cast`, `dash`, `revive`, `equip`…, `alpha`, `now`); the page shows its own casts at once and takes the server's
   word for what they did. `LocalLink` stays (offline, tests). **To decide first, now that the RPG lives in the
   fair's page**: the visitor's connection is the fair's (`app.presence`, in the fair's room). Either the fight's
   messages ride on it and the fair's rooms carry the RPG module (machines shared by everybody in the room, no
   instances: simplest, and the world looks alive), or walking into a territory changes room (instances by party,
   as ARCHITECTURE §4 says: see how the fair's private rooms change room). The first is the smaller step.
4. Other players are already drawn, named and heard by the fair (`app.avatars`): add their casts, drawn from the
   events, and what they wear.
5. Speed and reach of a hero checked by the room (a hero that moves faster than a dash allows is put back).
6. Tests: `tools/rpg-net-test.mjs` (two scripted clients in one RPG room: same events; a cast on cooldown, without
   energy, or from a player who is not there, is refused; a component the server did not give is not worn), on
   Node and on the local Workers runtime.
