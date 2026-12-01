# The seven games with a gate

Seven games made in the lab and tried by their owner, who asked for them to be put in the game. **They are
extras of the game now, each behind a switch of its own, off as the game is delivered**: with its switch off
nothing of a game is loaded, built or shown, and the game is the game as it was. The owner throws the switches on
the page `/admin` (`RELEASE` in `src/app/config.js`; the server keeps them and tells every browser at once).
They borrow the *mechanics* of games one knows — never their look, their names or their levels.

| Switch | What it is | Where it stands | Its checks |
|---|---|---|---|
| `waves` | **Big Tsunami** — a bank of sand off the beach and the sea of everybody: one runs, jumps, is thrown back by what catches one, for as long as one can | the north beach: a bank at about (57, -56), the arch at (40.4, -62.4) | `node tools/waves-test.mjs` (36) |
| `lava` | **No Touch Lava!** — the lava only rises, columns come up out of it: one keeps to the summits, and keeps a way on | a small volcano east of the head of the pier, at (188, 8); the gate on the deck of the pier head at (142.4, 13.3) | `node tools/lava-test.mjs` (36) |
| `hive` | **Bee Fly** — four combs of wax over a net: the cell one sets foot on gives way | the wooded slope south of the Great Pond: combs at (-213, 174) (the owner's green cross), the gate below the net at (-212.6, 158.6) | `node tools/hive-test.mjs` (35) |
| `flip` | **Mostly Up & Down** — one runs on the spot in a machine of travelling girders, and one key turns gravity over | a tall frame in the sea along the south side of the pier; the gate on the south beach at (41.1, 42.8) | `node tools/flip-test.mjs` (45) |
| `spiral` | **Spiral of Death** — a track wound round a tower: obstacles worse every turn, up to the bell | a tower in the south of the bay, at (168, 84); the gate on a little beach at its foot, at (154.1, 79.9), which one swims out to from the south beach | `node tools/spiral-test.mjs` (54) |
| `cars` | **Karting Simulator** — radio-controlled cars raced on a table, seen from above | the meadow south of the acid pond: a table at (-243.5, -55.8), the arch at (-243.5, -45.9) | `node tools/cars-test.mjs` (40) |
| `golf` | **Balthazar Golf** — nine holes of crazy golf round the acid pond | round the acid pond (-236, -82); the gate at (-225.5, -75.6) | `node tools/golf-test.mjs` (79) |

`node tools/play-test.mjs` plays all seven in the running game, in a headless browser: with its switch off
nothing of a game is in the world; switched on the way the game does it, it is built, its board of scores by its
gate (a sponsor's panel over it, its star on the map), offered there, played to the end by its own bot, its score
told, kept and on its board, the player let go at the gate; left half-way it leaves nothing behind.

**Each has its board of scores, as every game of the fair has** — and the game keeps it, as it does for the
other extras that are games: `LAB_GAMES` and `LAB_BOARD` in `src/main.js` (the stand by the gate, the panel of
its sponsors — five places, as at every big attraction —, its star on the map, its plank on the signposts), its
line in `server/scores.js` (what a score is, and what is believed: the figures each `tools/<id>-test.mjs` prints,
which the same checks hold against that table), its name in `server/catalog.js`. Three are scored by how long one
held (waves, lava, hive), three by a time (flip, spiral, cars), the golf by its strokes, then by the seconds of
the round (`src/world/zones/games/golf/score.js`). The time of the machine (flip) carries three seconds for each
fall: the server lets such a time be well over what the run lasted (`added`), never be told before the machine
is through (`length`).

**What the checks prove is that each game can be played — a bot does it — not that it is a pleasure to play.**
That is the owner's to say, game by game.

## How each is made

Four files a game (see the top of `src/extras/plug.js`):

- `src/world/zones/games/<id>/rules.js` — its rules, without a renderer: time in steps of 1/120 s, a player that plays by itself;
- `src/world/zones/games/<id>/<Name>.js` — what is seen of it, and a session that drives the player (the shape of `Hill.js`, of `Hollow.js`);
- `src/extras/<id>.js` — `attach(app)`: builds it in the running game and plugs it in (`plug`, in `src/extras/plug.js`);
- `tools/<id>-test.mjs` — its checks, without a browser; the last line it prints is its line for the boards of scores.

`src/extras/plug.js` plugs a game into the running game (the action at its gate, the session, the keys, the music,
one's own best; it tells the game when a run is on — `app.<id>Run()` — and what its score is — `app.<id>Done`);
`src/world/zones/games/gates.js` holds what the games share to build themselves (the starts on the shared clock,
the arch where one asks to play, a sign on a stake); `tools/lib/check.mjs` what their checks share (the lines
PASS / FAIL, the ground of the world). `src/extras/tunes.js` is their music: a tune for each game, in the notation
of the climb's (`src/audio/tunes.js`), written on the game's own synthesiser while a run is on — the world's music
steps back meanwhile — with voices that come in as the run goes on (each game hands the player its own rules: the
tune of one game loads nothing of another); `node tools/tunes-test.mjs` (175) checks the player and the tunes; `node lab/tools/tune-listen.mjs spiral,flip --out=<folder>` plays a tune on the game's own sound engine, measures it beside the orchestra of the climb and writes it as a .wav to listen to.
`tools/game-shots.mjs` takes pictures of a game in the running game: `node tools/game-shots.mjs waves
far=30,26,-78,-115,-28 gate=gate a=play:8` (its top says how).

## Six more, and a place (lab/NEWGAMES.md)

Asked for on 26 November 2026; each behind a switch that is off. What is built has its own notes:

| Switch | What it is | Its notes | Its checks |
|---|---|---|---|
| `ages` | **War Through the Ages** — two bases on one road, fifteen kinds of robot, five ages, turrets, a great blow each; a stage in the west meadow | `lab/games/ages.md` | `node tools/ages-test.mjs` (42) |
| `raft` | **Wild River** — a raft down 648 m of river on a headland of its own, north of the golden dog: pools, rapids, rocks, a fork, falls | `lab/games/raft.md` | `node tools/raft-test.mjs` (39) |
| `sneak` | **Robots Can See You** — a yard of containers on a shelf quarried out of the northern mountains over the race, five rooms, robots, cameras, a searchlight and beams whose sight is drawn on the ground; three cores, then the door | `lab/games/sneak.md` | `node tools/sneak-test.mjs` (30) |
| `walls` | **Run the Walls** — a citadel of pale stone on a rock in the south bay: 300 m along its walls, wall to wall, up to its tower; a fall winds time back | `lab/games/walls.md` | `node tools/walls-test.mjs` (34) |
| `mine` | **Little Mine Train** — ore carts hauled up inside the west mountain and let go: a trestle 125 m up, a spiral, tunnels, a fork, a drop, a lake under the rock; 1,035 m | `lab/games/mine.md` | `node tools/mine-test.mjs` (36) |
| `coaster` | **Hold the Rails!** — a wooden coaster on trestles round the three ranges, 2,419 m, up to 226 m over the sea, and one drives its car: speed pushes it out of the bends, further across than the sleepers are wide and it falls; gaps, rails missing, a fork, three lifts | `lab/games/coaster.md` | `node tools/coaster-test.mjs` (46) |
| `under` | **Still Humming** — a side-view cave under the oasis, 28 rooms, where the eight things one finds (spring legs, an umbrella, a head lamp, a crank, magnet hands, a sealed casing, bean seeds, a Geiger counter) open the ways; 100 things to find, a map with its count page, the end at the Friendly Atom; its gate an old lift by the valley path (−47, −17), and a drive-in screen where the others watch it live | `lab/NEWGAMES.md` (Still Humming) | `node tools/under-test.mjs` (91) |
| `guide` (on) | **Barnaby the butler** (a character) — a robot in a dinner suit and a top hat on the gravel before the carport of the mill: he greets who arrives, and, asked, says which games are open today and where, and that they are free to try (he reads it from the running game) | the top of `src/extras/guide.js` | seen in pictures; the walk and smoke tests pass with him there |
| `sanctuary` | **The Sanctuary** (a place) — a hall of pale stone under a dome at the north of the west meadow: a mosque, a church and a synagogue round its middle, and a chant | `lab/games/sanctuary.md` | `node tools/sanctuary-test.mjs` (15) |

`node tools/play-test.mjs ages raft sneak walls mine coaster` plays them in the running game. Their music is in
`src/extras/tunes.js` (`TUNES.<id>`: the rules of each say how far a run has come, `heatOf`). All six are built;
none has been played by a person yet.

## Several at once: one game, seen the same by all

Asked for by the owner after playing with a friend ("on voit le nom du robot qui bouge sans cesse", "chacun joue
mais pas sur la même carte"). Four things hold for every game of this folder:

- **One clock.** `worldClock()` (`gates.js`) and the clocks of the pond, the cleft and the slope are the server's
  (`sharedNow`, `src/net/api.js`), not the device's — and it is refined by what the relay says ten times a second
  (`heardRelay`: the message that took the least time on its way tells how far ahead the server is, to a few
  hundredths of a second; the clock is never made to jump). Two devices whose clocks are four seconds apart see
  the same waves (`node lab/tools/duo-games.mjs waves --skew=4000`).
- **The names are where the robots are.** The other visitors are placed, and their names laid out, once the world
  has had its turn (`src/main.js`): a game sets its camera there, and the names were being laid out for the camera
  of the walk — beside the robots, never still. A game may also say where a name goes (`peer.tagAt`: over a boat),
  that there is none (`peer.tagOff`), that a robot is head down (`peer.roll`) or not shown (`peer.hidden`):
  `src/net/RemoteAvatars.js`.
- **Who shares a run sees each other; who does not is not shown.** Each browser says a few times a second which run
  of which game it is in (`src/extras/mates.js`, through the small relayed message the boats use). `plug` does it
  for a game: a session's run is `session.instance`, else `session.start.n`, else 0 (one place for everybody);
  `session.tell()` adds up to six numbers. `io.mates()` are those who share one's run, `io.live()` the run most
  play now; the line of the run says "with Bob"; `game.crowd` gives the same to what the game shows to who only
  watches (`crowd.watch(run)`: only those of that run are seen in it).
- **Never two maps in one place.** No Touch Lava!: one crater, one round — who arrives while a round is on joins
  it (until its eleventh rise: later a newcomer would only be put in the lava), on its highest dry column, and is
  scored from then; who only watches sees that round. Mostly Up & Down: friends take the start that is waited for;
  only those of one's start are in one's machine and are solid; a runner who runs head down is drawn so. Bee Fly:
  a run is one's own (the cells that gave way are), so the others are not shown meanwhile. Harbor Heaven: the
  names are over the boats.

`node lab/tools/duo-games.mjs <id> [--late=6] [--at=4,12,25] [--skew=ms]` plays a game with two browsers on the
game's own server and photographs both screens. **What nobody has done: two people playing together.**

## Trying them

- **In the game**: on the page `/admin`, the switch of the game ("Big Tsunami", "No Touch Lava!"…). Every browser is
  told at once; switched off again, the game is gone at the next load of the page.
- **On the lab page**, without touching what is online: `npx vite --config lab/vite.config.js`, then `/lab/` —
  its panel lists them first ("★ …"), with an arrow that takes one to each. `node lab/tools/static-site.mjs
  <folder>` builds that page as a folder of plain files that works from any address and without a server (no
  rooms, no boards: one plays alone); `lab/wrangler.jsonc` deploys it as a Worker of its own (three steps, at the
  end of `lab/INTEGRATION.md`).

## The games, one by one

### Big Tsunami (`waves`)

*Rebuilt after its owner tried the first one ("c'est nul : more fun, better physics, movement, bigger waves").*

A bank of sand sixteen metres wide and nine deep lies off the north beach, a lagoon behind it, a neck of sand
to the beach (the arch at (40.4, -62.4)). The sea comes in over it, **the same for everybody** — it goes by
the clock of the world — and one jumps in **whenever one likes**. One runs anywhere on the bank (6.5 m/s),
jumps (1.25 m), jumps again in the air (2.4 m), steers in the air. Five kinds of wave, seen coming for five to
eight seconds: a roller (a metre, fast: a hop; they also come by twos and threes), a sweeper (its crest at an
angle: it crosses the bank from one side to the other), a wall (2.6 to 3.5 m, one low end: two jumps, or a hop
at the low end), a breaker (as tall, over half to two thirds of the width: one runs round it), and a great one
(4.6 m, slow, announced by a horn and by the sea drawing back: only through its one gap).

**A wave that catches one does not end the run**: it knocks one down and carries one towards the lagoon — 1.8 m
for every metre of wave —, head over heels; the backwash pulls a little seaward; one is up after a second or
so. Off the back of the bank, it is over: the score is how long one held. So where one stands is what one has
left: far forward there is room to be thrown back, but the waves stand tallest on the front edge and lose a
third crossing the bank.

The sea has a mood everybody shares, on a cycle of two and a half minutes: flat for thirteen seconds, building
to a hundred, wild to a hundred and thirty, then three great ones; the arch says where it is ("the sea:
building, wild in 45 s"). Who jumps into the wild sea is out in seconds; who wants a long run waits for the
lull.

A bot with a person's limits (one wave at a time, a third of a second to take in the next) holds 115 s from
the lull (the middle of three hundred runs; nine in ten are lost in the wild part, one in a hundred holds a
whole cycle) and 61 s from any moment; who stands still is carried off in 6 s. For the game's boards:
`waves: { order: 'desc', min: 2500, max: 900_000 }`.

What it adds to the world (only when it is on): the bank and its neck, the arch, the waves, foam and spray
(one group, `waves`) and one `collision.addPlatform`, so that one can walk out on the bank at any time.
What its maker could not see again after the last changes to its look: the whiter crests, the darker wet sand,
the runner lifted onto the water as it tumbles — to be looked at first.

### No Touch Lava! (`lava`)

*Reworked after its owner tried it ("the lava only rises, columns come up, one keeps to the summits").*

A small volcano stands in the sea east of the head of the pier ((188, 8); one asks to play on the deck of the
pier head, at (142.4, 13.3)); deep in its crater a pool of lava, and standing in it sixty-one columns of basalt,
six-sided. One runs and jumps on their tops. Heights are counted in levels: a jump climbs one level, never two;
any drop is fine. **The lava only rises** — a level at a time, in pulses, faster and faster — and a column
whose top it reaches is covered: whoever stands on it is out. Before each rise **new columns come up out of the
lava**: a glow shows where (the whiter, the higher), then they rise to at least one level above where the lava
is about to be, sometimes two, three or four. No column ever goes down. So the field becomes a relief of
terraces and summits that keeps climbing: what matters is to be high enough *and* to have a way on from where
one is. The score is how long one held; the camera follows the level.

A round leaves every ten seconds on the clock everybody shares, each start with its name, and what comes up in
a round is drawn from its number: the same for everybody who takes that start. What is fair in it: the columns
of a pulse come as small hills — a stair up from dry ground, a summit, lower steps round it, some missing. For
the first eight rises (a minute) the stairs are sure; later the hills are fewer and narrower, the notice
shorter; after the eighteenth rise nothing comes up any more. Lone tall columns, out of reach or with no way
on, are there from early on: to read the relief is the game.

Made a notch livelier after its owner asked: the first rise comes after 6.5 s (it was 9) and the rises close
in to 3 s apart; the lava takes 0.6 s to rise a level and a column half a second to come up; more, smaller
hills at each pulse, so that one moves at every one; one runs at 6.9 m/s (it was 6.3) with more grip in the
air; twice in a round the lava rises two levels in quick succession, said beforehand; the way on is sure for
the first eleven rises.

Its bot held 66 s in the running game; who stands still is out at the first or second rise. For the game's
boards: `lava: { order: 'desc', min: 1000, max: 98_000 }`.

What it does not do: two visitors who took different starts stand in the same crater with different columns
under them (each browser draws its own round) — only those who leave together see the same thing.

### Bee Fly (`hive`)

Four round combs of wax, fifty-five cells each, hang one above the other in a clearing of the wooded slope
south of the Great Pond, where its owner drew a green cross on a picture of the place (their middle at
(-213, 174); "mets bee fly sur la croix verte de mon screenshot") — from a great crook of timber standing up
the slope, a straw skep at its tip. Under them a net is slung level across the slope, 33.4 m over the sea, on a
ring of posts (a head over the ground at its uphill rim, ten metres up at the downhill one); the combs are 25,
19, 13 and 7 m over it (the fourth was asked for by its owner after trying three). One asks to play at the arch
on the slope below the net, at (-212.6, 158.6), a walk of 36 m up through the wood from the path round the
pond (a signpost of the games stands where the way up leaves it). One runs on the combs, and **the cell one
sets foot on gives way**: it holds a moment — 0.65 s on the top comb, then 0.6, 0.5 and 0.4 on the lowest —
and drops, whether one is still on it or not; it does not come back. Through a hole one falls to the comb
below; from the last one, into the net, and that is the run: how long one held. A run is one's own, and
starts when one asks.

*It hung over the sea in the north of the bay at first; the net is where the sea was, seven metres under the
last comb, so the falls, the runs and the board are the same. The trees in the way (under the net or over it,
by the pole, or up in the camera's room on the downhill side: fourteen of the twenty within 25 m of the middle)
are taken out of the wood while the game is on (`rules.js`: `inTheWay`, as the coaster does for its rails):
switched off, the wood is whole.*

One is not alone up there: on each comb a bee takes the wax apart by itself, on a path drawn from the seed of
the run — so nobody can stand and wait. Amber caps hold two seconds; on the three lower combs three cells of
royal jelly throw the first foot that touches them back up to the comb above, once. The camera looks down from
behind, up the slope (south), from over the trees on the downhill side; the comb over one's head is hidden,
those below are dimmed so that a hole reads as a hole. Into the net, one is caught, thrown up a little, and lies
back in it.

The bot holds 61 to 75 s over the twelve seeds of the checks; who stands still is in the net in 6.5 s. A run
has an end whatever one does: the bees have landed on every cell by 76 s, and one is in the net by 81 s at the
very latest. For the game's boards: `hive: { order: 'desc', min: 6000, max: 81_000 }` (a run held longer than
the bot's best, 74.8 s, waits for the owner).

What it does not do: the broken cells are each player's own — another visitor is seen running on whole combs
and falling through solid wax, and friends do not break each other's cells (reading the place of the other
robots could do it: not tried). Runs differ by seed, so the board has some luck in it.

### Mostly Up & Down (`flip`)

*Reworked twice after its owner tried it: first "four or five times as long, more room, a rhythm that quickens",
then "300 m more, more kinds of obstacle, and players who get in each other's way".*

A machine stands in the sea along the south side of the pier, ten metres off its head: a tall striped frame in
which painted girders travel from right to left, as the scenery does in the flying theatre (one asks to play on
the sand of the south beach, at (41.1, 42.8)). One runs in it on the spot, a third of the way from its left
end, faster and faster (7 m/s at the start, 18.5 at the end, over 1000 m of course), and has **one key: it
turns gravity over**. One then falls up to the underside of what is above — or back down onto what is below —
and runs on there, head down, in a space sixteen metres high. Gravity is turned over only while one's feet are
on something (a girder, another runner) or have just left it, never in the air.

Fourteen stretches, a flag every seventy metres: Easy Does It, The Steps, The Long Drop, In Step, **The Frames**
(hollow boxes: one runs under one and on top of the next, floor and ceiling in pieces), The Teeth, Upstairs
Downstairs, **Wide Open** (long girders far apart), **The Scatter** (short girders on four levels between an
unbroken floor and ceiling), Open Air, The Comb, **Crossing Stairs** (a staircase going down crosses one going
up: one hops between them in rhythm), Sea to Sky, The Dash.

**A girder in one's way does not end the run at once**: it holds one back while the others go by, and pushes
one towards the left end of the machine. Freed in time, one runs faster than the girders until one is back in
one's place — the further behind, the faster. **The machine never winds back**: pushed out at the left end, or
fallen out above or below, one drops back in after a moment, and pays for it in time. One's time is the time
the machine takes (84.5 s, the same for everybody) plus 3 s for every fall, less a quarter of a second for
every spark caught.

**Several players**: a start every ten seconds on the shared clock, and those who leave together are in the
same machine at the same metre from first to last. The other runners are solid: one cannot run through
another — running into a back holds one up as the end of a girder does — and one can land on another, on its
head from above, under its feet from below. So two runners with opposite gravities who meet between two
girders stop against each other and run on, each standing on the other; when one turns gravity over, the other
falls on. Who was held up catches up, and queues behind who is ahead. The game reads where the other visitors
are from what the game's network already carries (a tenth of a second late), and is forgiving with it: a
runner is solid only once it has been seen for a moment, and never from inside one.

Its bot: 76.5 s without a fall (76 flips; the tightest moment to flip is half a second wide in the first
third, 0.22 s after); with every one of the 67 sparks, 67.8 s. For the game's boards:
`flip: { order: 'asc', min: 67000, max: 600_000 }`.

What it does not do, and what nobody has seen: **two real players have not been tried** — only runners
simulated by the rules, each fed the other a tenth of a second late. Other visitors see a runner upright even
when it runs head down (the game's network does not carry which way up one is), so the game guesses it from
the girders round them. Runners who leave together start in the same spot and are solid for each other only
once they have parted. A runner of another start is solid where one sees it, though it is at another metre of
the course.

### Spiral of Death (`spiral`)

*Reworked twice after its owner tried it: first "no more running by itself (keep the camera)", then "a hundred
metres higher, and new obstacles".*

A striped helter-skelter stands on a stone plinth in the sea, in the south of the bay ((168, 84); one asks to
play on a little beach at its foot, at (154.1, 79.9), which one swims out to), and a track of planks winds up round it like a giant spiral
stair: **nineteen turns, 1146 m of track, from the foot to a bell 146 m higher** — it stands well over the big
wheel. **One runs as the stick asks**: pushed up, the legs run — a little faster as one climbs —; let go, they
stop within a quarter of a second; nobody runs back down. One steers across the track (a rail on each side),
jumps — as far as the run before it, and again in the air —, slides, dives back down, ducks when standing. So
one may stop before what moves, read it, and go: the clock is what that costs, and it starts with the first
step of an attempt.

**What is in the way never changes place** — it is the same for everybody, and learnt run after run — and
every turn has its theme: yellow and black is jumped, red and white is slid under, navy is gone round.

| Turn | | Turn | |
|---|---|---|---|
| 1 | Mind the Gap — holes, hurdles | 11 | Gusts — a wind that pushes one towards the holes, shown by streamers |
| 2 | Duck! — hung boards, fences | 12 | Against the Grain — belts that carry one back |
| 3 | Step Up — crates | 13 | Sliding Doors — walls, each with one door that slides |
| 4 | Clockwork — mills, stompers, hammers | 14 | Cannonade — balls across, jumped or slid under |
| 5 | Roll Out the Barrel — barrels | 15 | Tightrope — planks a foot wide, never in line |
| 6 | The Works — a mix, then narrow planks | 16 | Low Bridge — boards that come down a cable |
| 7 | Give Way — planks that drop after one sets foot on them | 17 | Pistons — rams from the tower or the rail, in waves |
| 8 | Spring Tide — springboards over holes no jump crosses | 18 | Clock of Hammers — rows of four, a beat apart |
| 9 | Three High — a stair of crates, a hole behind | 19 | The Last Straw — a mix, then planks a foot wide that give way, to the bell |
| 10 | Up and Down — bars that go low and high, in rhythm | | |

**A landing is a save.** There are six of them — a short level stretch with nothing in the way, a painted line,
a flag and a green sign "SAVE · 23 m" — every three turns, which is every 23 metres up (23, 46, 69, 92, 115 and
138 m; the bell is at 146). One touch — or a hole — and one is back within a second on the last landing one
reached, the clock running on: the time that counts is the time from the first step to the bell, falls and all
(the line of the run counts the falls and says where one is saved). Before the first landing nothing is saved:
a touch puts one back at the foot, where the clock waits for the first step again. Its owner asked for a save
every thirty metres; the landings were there, level and empty — the only places where one can be put back
without something landing on one's head — so they are the saves: a little closer together than asked. The first
rule (one touch and it is the foot again, the bell in one attempt) is still there behind one constant,
`SPIRAL.back = 'foot'`. The inside of the track is the shorter way round: who hugs the tower gains on who runs
along the rail.

**Asked by its owner on 27 November 2026, after playing it**: "at two places the ramp above gets in the way of
the view" — it was the net of dark cloth hung three metres under the planks over nothing (the tightrope, the
last straw), right between the eye and who ran the turn below: each length of a net is now a piece of its own,
not drawn while one runs under it (`this.nets` in `Spiral.js`). And "the last thing that moves before the gate of
the Pistons: let it start just before the jump" — the second cable of the Low Bridge ends at the edge of the
hole, the planks between the hole and the gate carry one hurdle and nothing else, and a board comes down onto
the top of its cable seven tenths of a second before it leaves (it harms nobody yet: it is seen coming).

**Asked by its owner on 29 November 2026**: "for Spiral of Death, put a beach one can swim to at the foot of the
tower, to get to it, rather than getting to it from the main beach". The gate stood on the sand of the south beach,
at (52, 71), 117 m away, and carried who asked across the water; now **one swims out to it**. A crescent of sand is
banked against the west face of the plinth, under the foot of the track (`BEACH`, `beachAt` in `rules.js`): a level
strip 0.7 m over the sea along the stone, 9 m long and 2.5 m deep, a dry face sloping into the sea at 0.2 and a toe
at 0.45 under it — 16 × 6 m of dry sand, 20 m along the stone in all. Every edge of what one stands on is about a
metre under the water, so a swimmer finds the bottom and walks out onto it from any side, as on the island's beach; past
that a flank goes down to the bed of the bay, 6 m down, where the sand fades into the deep. It is one mesh (784
triangles, one draw, no shadow of its own: the tower's falls on it), one platform of the same shape, and a circle
for the stone of the plinth, which nobody walks or swims through any more (before, a swimmer went through it); and
nobody flies to the tower — one swims. On the sand: the arch (6 m from the foot of the track, facing the tower),
the board of one's best time, and to the south of it the stand of the scores and the board of its five sponsors,
facing who comes out of the sea (`game.boardSpot`, `game.rollSpot`; `level: true` in main.js). A run ends, or is
left, on the sand at the arch. From the south beach it is some 80 m of swimming — 19 s from its sand to the arch,
at the pace one swims by default —, well out of the shark's reach; Barnaby says where it is ("on the beach at the foot of the tower in the bay — swim
out to it"), the star on the map and the plank of the signpost point at it. Nothing of the spiral is left on the
south beach. What its owner should know: the board of its scores and the panel of its sponsor are now seen up close
only by who swims there (from the south beach and the bay they are seen from afar); and the beach is not on the map
or the minimap, which are drawn once from the baked world — only the star is. `node tools/spiral-test.mjs` checks
the beach (level sand over the sea, its edges under the water, deep water under it, inside the bay, clear of the
quay of the robots, of the sight line of Run the Walls, of the Diver's Rest and of the cleft, out of the shark's
reach) and that the arch, the stand and the five sponsors stand in its sand; `node tools/play-test.mjs spiral`
swims there in the running game from the south beach and from out at sea all round — each time the swimmer walks
out onto the sand and is offered the run —, walks and swims into the stone, and is let go on the sand after a run.

The bot reaches the bell at its first attempt in 161 to 164 s (138 keys, three waits); the tightest moment it
has to act in is 0.29 s wide, half of them 0.41 s or more; the longest wait for something that moves is 2 s.
The fastest finish there can be is 144.9 s. For the game's boards:
`spiral: { order: 'asc', min: 144000, max: 900000 }`.

What its owner should look at first: whether a save every 23 metres makes the climb a pleasure, or too easy.
What nobody has seen: a person falling and being put back on a landing in the running game (the rules check it,
and the bot that plays in the browser never falls), and play beyond the sixth turn in a picture taken while
playing.

### Karting Simulator (`cars`)

*Reworked after its owner drove it ("the up arrow should make it go forward; drift, brighter colours, fire") —
and again when he found that it did not make one want to play: the table now runs races by itself, the rivals
stay in the fight, and the camera follows one's car.*

A table stands in the meadow south of the acid pond ((-243.5, -55.8), 27 × 15.6 m), and on it a circuit of
some eighty metres for radio-controlled cars: a
toy track in bright colours — a striped green infield, kerbs and tyre walls of six colours, bunting round the
table, a pad that glows, a patch of sand, a ramp under a hoop of fire, a patch of oil. One asks to play under an
arch at (-243.5, -45.9); one's robot stands on a little deck by the table and drives the red car (a white ring
and an arrow over it).

**The camera flies behind one's car**, a little above it, and turns the way the car goes (not the way its nose
points: a slide is seen as one) — the wheel is then one's own left and right all the way round; it falls back
and widens at speed, and shakes when the car is hit. It hangs over the table and looks straight down, as it
always did, for the count and after the flag, and whenever one asks: the mouse wheel (two fingers on a phone)
goes from one view to the other, and the choice is kept for the next race. Every car but one's own carries a
pennant of its colour on a whip, as a buggy does: from behind one's car it shows where the others are over the
tyre walls of a bend (one's own has none: it would stand in the middle of the view).

**While nobody plays, the table runs races by itself**: four cars alike that drive by themselves and pass each
other all the way round, a new race every 48 s of the clock of the world — the same for everybody who looks on —,
jets burning, sparks and all, without a sound (drawn only within 110 m of it).

**The car is driven as a radio-controlled car is**: stick up (W, the up arrow) and it goes forward the way it
faces; left and right are the car's own left and right; stick down brakes, then reverses. Thrown into a bend
at speed **it drifts**: the tail steps out, throttle and turning into the bend keep it sliding, straightening
up makes it grip again — and lets go a burst of speed, the stronger the longer the slide (the sparks under the
tyres say how much: yellow, orange, blue), with flames out of the exhaust; skid marks stay on the tarmac a
while. The jump key is a boost that comes back. Three jets of fire beside the straights burn every 3.2 s from
the fifteenth second of a race, on one side of the road only: through a burst one keeps half one's speed.
Three laps over sixteen gates (no corner is cut), a count of three, against the clock and against three cars
that drive by themselves (Blue, Yellow, Pink). **The three stay in the fight** (`CARS.pack`): a rival that is
ahead of one's car drives at less of its own pace — down to six tenths, eighteen metres ahead —, one that is
behind at a little more (never over what its line allows) and with its boost; all three boost off the line. So
a beginner keeps them in sight, a driver in between trades places with them to the flag, and a clean one has to
get past them on the track and is chased home. One's time — the score — is one's own driving all the same. A
race is seen only by who drives it: another visitor sees the robot standing at the table, and the table's own
race.

Its bot: 35.1 to 35.8 s, first every time, past the quick one after some eight seconds (alone on the table it
still does 34.8 s, as before: one's own car did not change, so the server's `fast` stays); the rivals 36.3 to 37.1,
37.9 to 38.5 and 40 to 40.6 s behind it; a driver with a keyboard 37.4 to 43 s, first in half its races; a clumsy
one 37 to 43 s; a tidy beginner 51 s, last, two seconds after them (they were thirteen seconds ahead before).
For the game's boards: `cars: { order: 'asc', min: 16_000, max: 180_000 }`.

What nobody has felt yet: the drift under a hand (it was only simulated), and the camera behind the car under a
hand. The table's own race is seen at the table's edge and from above, hardly from the grass further off: the
camera of the walk stands some 1.6 m over the tarmac there, fifteen metres away and more, so that the table is a
thin band and the cars hide behind its walls. The rivals keep to a line that never drifts nor meets a jet. The table is only seen (one walks through it).

### Balthazar Golf (`golf`)

*Rebuilt after its owner played it again ("change the tilt of the camera: one cannot see the slopes; and make
the holes enormously more complex, so that it is harder"), then made more fun ("none of it makes one want to
play; maybe add loop-the-loops"): a loop on the first hole, chevrons that speed the ball, a cannon on the ninth,
a hole in one, a trail behind a fast ball and paper thrown up for a hole well played.*

Nine holes of crazy golf round the acid pond (inside x -264 … -204, z -114 … -71; the gate, a striped ticket
kiosk and the board of scores make its entrance at (-225.5, -75.6)). **Each hole takes after a place of the
valley**, in miniature and in the paint of the fair; the beds stand half a metre and more over the meadow on
painted skirts, a path of planks goes from hole to hole, a rope on stakes keeps one off the acid, and there are
poles with bunting and bulbs, benches, flower tubs. The whole course is 19 meshes, 56 000 triangles.

**The camera is the one of who putts**: 3.8 m behind the ball and 2 m over it, looking along the aim (the
line of dots always goes straight up the screen; the view turns with the stick, as one with the aim). It follows
the ball as it runs, comes round gently when the aim jumps, and is lifted over what would stand between it and
the ball (a wall, the dog, a wheel: five places, from low to nearly overhead). When a hole begins it shows the
whole hole from above for three seconds (less if one aims at once), and again **for as long as the stick is
pushed forward (W)**. The robot stands beside the ball, square to the line — on the side the way does not turn
to, and where there is felt — and runs after its ball; the gauge is a bar held low on the screen (on a telephone held upright it stands
along the right edge, clear of the map and the buttons). **The relief is painted**: the felt has a
grid (a line every half metre), and wherever it rises or falls there are lines of equal height every 10 cm —
light above the level of the tee, dark below — and the felt itself is lighter on what faces the light. Colours
mean the same everywhere: yellow sand slows, pale blue ice (or steel) slides, an orange ramp is one to jump
from, blue water and the green acid cost a stroke, a pipe is purple at both ends (and so is the muzzle of the
cannon), chevrons of light running along a dark strip speed the ball, and the track of the loop is steel.

| | | what it asks | par |
|---|---|---|---|
| 1 | The Big Red Button | chevrons that speed the ball into a loop (too soft: it rolls back out); the loop lets it go as it came, onto a green a hand higher — a touch to the right of the lane goes for the cup; the big red button behind kicks back what comes too fast | 2 |
| 2 | The Swan Pond | short: off the orange ramp, over the pond, down into sand — long: round by the left where the swan glides; the green is a terrace with no kerb behind it | 3 |
| 3 | The Temple Stairs | three flights of 32 cm (too soft: it rolls back down), a balustrade on each landing with its door on the other side from the last, a basin in a dead corner; the cup inside the temple's three walls, open to the back | 3 |
| 4 | The Water Mill | short: under the paddles and through the door, softly — the mill pond lies right behind it; long: round by the left, through sand and over a ridge; the green is a tier up | 4 |
| 5 | The Floating Stones | stones in the air, each lower, a kerb behind each to stop the ball: on, then left, then on down to the green stone — or one long hop over the right of the first stone, into the green's sand | 3 |
| 6 | The Golden Dog | down the hill, between the paws, sand to the corner, through the door of a wall — or the kennel pipe on the right of the hill; the cup on top of a mound that falls away all round | 3 |
| 7 | The Big Wheel | the pier: no rail between the two wheels (off the left, the sea), gondolas across the lane, a hump-back — or down to the boardwalk on the right; then sand, and a pier head of steel with nothing behind it | 3 |
| 8 | The Plank | a plank 64 cm wide over the acid, a wrecking ball swinging across it — or round by the sandy shore; sand where the plank lands, a crowned green with no kerb on its acid sides | 4 |
| 9 | The Acid Test | past a boulder that rolls across the run-up, up the ramp, over the acid onto the island — or the pipe in the sandy pocket on the right, which ends in a cannon that fires the ball over the acid onto the island; the cup lies in a nest of low walls that opens to the back | 3 |

The ball is putted: the stick aims, a gauge swings up and down by itself, the jump key hits at the strength it
shows (stick back slows the gauge). **At the tee the aim points straight down the lane** — never the line: on
no hole does a putt straight down the lane go in, at any strength. **No stroke is stronger than 11 m of level
felt** (it was 22): a hole is played in stages — nothing carries a ball up three flights, or through sand and
up a ramp —, all but the first: **its chevrons and its loop take a firm putt to the cup, the only hole one can
hole in one** (an aim a few degrees right of the lane, the gauge from about half). The loop is a rail: the ball
climbs it paying in speed, as on any slope — 4.85 m/s at its foot goes over the top (the gauge's half, from the
tee), less climbs part of it and rolls back out to the tee side —, and lets it go as it came, as far off the
middle and at the same angle, so one aims through it. The chevrons push a ball that rolls their way (5 m/s² over
1.2 m) and no other: nothing see-saws on them. The pipe of the ninth ends in a cannon: it fires the ball 3.2 m
high over the acid, and it comes down on the island, a putt or two from the cup. The ball rolls with friction (3.2 times more in sand, 0.28 times on ice), follows the slopes, flies
off what ends in the air, comes back off the cushions, is carried by a pipe from its mouth to its spout, comes
down a level and not back up; the cup takes it only below 1.7 m/s (it was 2.4). In the water, in the acid or
off the bed it comes back where it was hit from, a stroke more. **Nine strokes at most a hole** (it was seven),
then on. The score is the strokes, time breaking ties: `strokes × 1000 + seconds`, written "31 strokes (2:07)".
**Par is 28.**

**Three players that play by themselves** (`botRound(t0, seed, limit, events, skill)`; `node
tools/golf-test.mjs` prints what they score):

- the **perfect** one plays every putt forward with the rules and hits it exactly. It is only the proof that
  every hole can be finished and the measure of the fewest strokes there can be: **1 2 2 2 2 3 2 2 2 = 18**
  (in one on the first, through its loop, and on no other); a round of 19 strokes in 83 s (the longer pause after a hole in one is there to enjoy it, and is not counted in the time). It is what `session.auto` plays (the play test).
- the one with **a person's hand** plans the same way but chooses the putt that still ends well a little to
  either side, and then its hand is off — the aim by 1.7° or so, the strength by five hundredths of the gauge,
  drawn from a seed. Twelve rounds: **23 23 23 25 26 26 26 27 28 28 29 30** (mean 26.2, par 28), the first
  hole in one in five of them. Its strokes depend on all those before (the seed), so twelve rounds say little of
  one hole: each hole played alone, 40 tries a hole (120 and 80 on the last two), gives **2.0 2.7 3.1 3.6 3.0 3.0 2.9 3.5 3.1**,
  and the par is that, rounded — and up on the plank (3.46 over 720 tries, but 3.2 to 3.7 from one batch to the
  next: par 4, as before). It plans far better than a person does (it knows what a slope will do): **a
  person will need more** — above all on the plank, which it plays in two or in four and more, seldom in three.
- the **clumsy** one (4° and nine hundredths, looks less closely): **33 to 50, mean 41.4**; it finishes 8.6
  holes of 9 within the nine strokes.

For the game's boards: `golf: { order: 'asc', min: 17_000, max: 81999, unit: 'strokes' }` (one stroke on the first
hole at least, through its loop, and two on each of the others — no stroke plays one of them in one go —, nine
strokes on all nine at most); the server also wants the seconds of a round to be no fewer than its rules wait
(24 s), and a round better than the perfect one's (19 strokes in 83 s) waits for the owner (`fast`, see the boards' notes in `server/scores.js`).

What nobody knows yet: **no person has played these holes** — everything above is bots and pictures. The
gauge's feel at 11 m, whether a first putt at the loop is firm enough more often than not (and whether "a
touch to the right" is found after one ride), whether the stages read as a plan or as a wall one runs into, whether the camera's lift
over the dog and the wheels is comfortable in motion, how the low view sits on a telephone held upright: all
unseen. The outlines of the beds are nearly those of before (the meadow round them was not re-surveyed for
room), so the holes are complex in what they hold, not wide. The meadow's grass pokes through the path of
planks in places, as before.
