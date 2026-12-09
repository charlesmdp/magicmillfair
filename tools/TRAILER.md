# The trailer of the world after (the second video)

What the owner asked for: something more post-apocalyptic — a quick succession of pictures that shows one lives in the
world after (the shelter, the car with a tree through its roof, the shopping trolley by the water…) — then short clips,
about 1.5 s each, of the robot: in a gondola of the big wheel, on a quad, climbing Mostly Up, swimming, climbing stairs.
At most 20 s, a brisk rhythm, ending on the name of the game. No Spiral of Death (an extra, off by default and never
loaded by tools/film.mjs; the red and white tower seen behind Mostly Up is the tower of those who watch the climb).

## The cut (15.9 s, 476 pictures)
Everything falls on a beat of 14 pictures (0.467 s at 30 a second); the music has the same beat.

| Beats | Shot (`tools/film.mjs --cut=v2`) | What one sees |
|---|---|---|
| 2 | `v2-ended` | black, white words: THE WORLD ENDED. |
| 8 × 1 | `v2-billboard` `v2-car` `v2-trolley` `v2-hatch` `v2-scarecrow` `v2-forecast` `v2-news` `v2-sign` | the ruins, the camera coming a little closer on each: the billboard "THE FUTURE IS BRIGHT" with its hole, the car with a tree through its roof, the trolley by the water, the shelter door ("BACK IN 5 MINUTES"), the scarecrow in a hazmat suit, the weather board ("radiation: mild"), the newspaper box ("EVERYTHING FINE, SAY EXPERTS"), the evacuation sign that points into the sea |
| 2 | `v2-fair` | black: THE FAIR DIDN'T. |
| 3 | `v2-wheel` | the robot in a gondola of the big wheel, three quarters of the way up, the beach far below |
| 3 | `v2-quad` | on a quad along the water's edge, towards the pier and the beach huts |
| 3 | `v2-climb` | from stone to stone up Mostly Up, fifty metres over the valley; the beach, the pier and the wheel come into the picture |
| 3 | `v2-swim` | swimming in the bay, the pier behind |
| 4 | `v2-stairs` | up the stairs cut in the cliff of the Golden Cove, to the golden dog |
| 6 | `v2-name` | the whole valley, high, towards the sea: ATOMIC OASIS, a line, the address |

The ruins are drained of half their colour, a little darker, with a grain (`tools/film-cut.mjs`): the world before the
fair comes in. The robot is orange (`--color=0`): it stands out against the sea, the grass and the pink gondola.

**The music** (`tools/film-music.mjs`) is the game's own — the tune of the bar, rendered without ears through the
game's sound engine: ten beats played softly and heard as through a wall, a Geiger counter ticking over them and a low
wind under them; one deep thud and two beats of near silence on the second card; then the tune from its first bar in
full, its cymbal on the first clip of the robot and again on the name.

## Making it again
```
node tools/film.mjs <frames> --cut=v2                 # every shot, a folder each (about 25 minutes at 1280×720)
node tools/film.mjs <frames> --cut=v2 --only=v2-quad  # one shot again
node tools/film-music.mjs <frames>/music.wav          # the music (a few seconds)
node tools/film-cut.mjs <frames> <frames>/music.wav trailer.mp4
```
The result is what Twitter asks for: H.264 (High), yuv420p, 30 pictures a second, AAC, 1280×720, the index at the
front of the file (`+faststart`).

## Where things are
- The relics: RELICS in src/world/layout/layout.js (some by a path: `by: [path, along, aside]`); their real place is
  worked out in the page (src/world/zones/games/Relics.js, built by GamesZone as `world.games.relics`: `list` — id, x,
  y, z, yaw, the way each faces). `ruin(id, distance, height, look, side)` in tools/film.mjs frames one from there.
- The big wheel: two seats per car, boarded from the platform while the car passes its lowest point
  (src/world/zones/pier/PierZone.js: `boarding(pos)`, then `player.sit(seat)`). The wheel follows the clock, not the
  pictures: once seated, `page.clock.fastForward(46_000)` lifts the car without rendering anything. The cars are
  red, yellow, teal, orange, blue and pink in turn: the clock is moved on a car at a time until a teal or a blue
  one is at the platform — an orange robot in an orange car is hard to see.
- The quad: `player.riding = true`, then a key held forward (Shift: faster — some 15 m a second).
- Mostly Up: the stones are `world.games.course` (x, y, z, r); the robot is steered as the bot of tools/walk-test.mjs
  is — a run to the edge of the stone, a jump, then the next stone aimed at. A jump without a run-up falls short.
- Swimming: walk into the sea (the player swims by itself where the water is over 1.2 m deep; the sea is at 0).
- The stairs: NORTH.stairs in layout.js (the Golden Cove) — straight flights; the last one ends at the golden dog.

## How tools/film.mjs works (and what went wrong)
- The page's clock is installed before the page loads and stopped; each picture moves it on by 1/30 s. `setCam(x, y,
  z, yaw, pitch)` puts the free camera somewhere (it switches to the free camera: nobody plays the robot then);
  `setMode('walk', true)` brings back the camera that follows the robot, and the keys held with Playwright
  (`page.keyboard.down`) move the robot as time runs — the way the keys go is where that camera looks (`rig.yaw`).
- In a shot where the robot is played, the picture's own camera is put after the game's (`window.__filmCam`, read by a
  small hook on the camera that follows): the robot runs where the game's camera looks, the film looks from where it likes.
- The colour of the robot is the game's own setting (`mmf.color` in the storage of the browser, set before the page
  loads): setting it on the robot alone does not last — the game puts its own back at every picture.
- About 2–4 s a picture at 1280×720 (more when something else runs): the whole film takes some 25 minutes — 15 when
  its shots are shared between two commands run side by side (`--only=` on each, the same folder). A command in the
  background stops after 30 minutes unless it is given a longer time limit.
- The page is not told when a file of the game changes while a film is made (no reload in the middle of a shot).
- Rehearse small first: `--size=480x270` is some eight times faster, and `--frames=1` gives the first picture of each
  shot. A camera dolly along the beach once went straight through the beach huts; a jump on Mostly Up without a
  run-up fell fifty metres.
- The first video (15 s: `wheel`, `arrive`, `beach`, `valley`) is still there: the same tool without `--cut`.

# The blockbuster (the third video)

What the owner asked for (2026-12-07): "the best film in the world" — it opens slowly, the picture pulling back until
one sees how huge the world is one is going to play in; then fast, like a blockbuster: plenty of things that show it
is played by many, that there are many games, that it is fun — with very "brutal" words that hit the screen like
bullets. "Your last video was not great."

And of the film that came of it (2026-12-08, in the evening): "the beginning does not catch the eye enough: give me
three different beginnings; the intro should take five seconds less and hit harder"; "the ships should take one
second less". So there are **three films now, one for each opening** — seven seconds instead of twelve —, and the
two shots of the ships take five beats where they took eight.

## The cut (25.2 s, 756 pictures — three films, by their opening)
Everything falls on a beat of 12 pictures (0.4 s at 30 a second: 150 beats a minute); the music has the same beat.
The plan is one file, read by the three tools: `tools/lib/film3-plan.mjs` (the openings, the shots and their
beats, when a word hits, when a ship fires; `planOf(opening)` is the plan of one film).

**The opening** — one of these (`--opening=` says which to the music and to the cut):

| Beats | Shot (`tools/film3.mjs`) | The word | What one sees |
|---|---|---|---|
| 17 | `plunge` | DROP IN, on the first picture | the whole oasis from high over the sea, and the lens falls: round and down — over the valley, the beach, under the big wheel — onto a robot in the open of the pier's deck, who waves as it arrives. The spiral of `world`, the other way and nearly twice as fast |
| 17 | `broadside` | ONE WORLD · open to all, three beats before the end | under the guns of a galleon, between two that sail abreast: she fires at the lens, which is thrown back — out astern of the two as they hammer each other, the volcano ahead of them —, then up and away until the whole world is in the picture |
| 17 | `liftoff` | ONE WORLD · open to all, three beats before the end | low on the boards of the pier, between two rows of robots: one, in gold, runs at the lens — the big wheel behind it —, somersaults over it, and the lens goes up after it like a rocket: the wheel, the pier, the bay fall away, rockets bursting on the way, until the whole world is in the picture |
| 30 | `world` (the long one, of the first cut: its film is 30.4 s) | (a quiet line at the end: ONE WORLD · OPEN TO ALL) | a robot waves in the open of the pier's deck, in the sun; the lens goes round it once and a little more, out and up at once — over the rails and the boards of the deck before it is as far out as they stand, under the big wheel, out over the sea, round by the north over the beach and the valley, and back to the sea south of east, twelve seconds for the whole turn — until the bay, the valley and the mountains are all in the picture, the galleons firing out at sea |

**Then, whatever the opening:**

| Beats | Shot (`tools/film3.mjs`) | The word | What one sees |
|---|---|---|---|
| 3 | `crowd` | UP TO 200 — live players | seventy robots run down the pier between the stalls, at the lens |
| 2 | `wheel` | RIDE | the big wheel from under it |
| 3 | `race` | RACE | sixteen sprint along the water's edge, the lens running beside them in the shallows |
| 3 | `fish` | FISH — 75 things to catch | a golden shark three metres long held up at the rail, the others cheering, the sea and the island behind |
| 4 | `fight` | FIGHT | the arena as it is dressed — its floor of sand, its fires, its benches full — from over its gallery, fire raining on the ring; then from inside, by the wall, low: fire, lightning, ice and a dome between four robots |
| 2 | `sail` | SAIL | one of the fleet under all her sail, from the water off her bow |
| 3 | `fire` | FIRE! | two galleons abreast out at sea, a third of the shot each: the one fires (the fair behind her), the other answers (the open sea behind her), then both from above as the second begins to go down |
| 2 | `climb` | JUMP | seven robots hop from stone to stone high on Mostly Up, the beach far below |
| 3 | `dance` | DANCE | forty dance on the pier under the wheel, rockets bursting over them |
| 6 | `games` | GAMES · AND GAMES · AND MORE | the gate of a game every half beat, five robots running in under each |
| 3 | `together` | TOGETHER | eighty-four robots in the shape of a heart on the planks of the pier, waving, the lens lifting away |
| 2 | `free` | FREE · NOW | from the air out at sea — the galleons at anchor below, the bay beyond —, a word a beat |
| 10 | `title` | ATOMIC OASIS · a whole world, free, in your browser · atomicoasis.io | the name over the mountains, the fair under it |

**The words** are part of the page while it is filmed (an overlay of the tool, nothing of the game): Inter Display,
black italic. A word comes in huge, is its size two pictures later — a white flash, a shake that dies away —, holds
a third of a second and is thrown at the lens: what it named is left to be seen.

**The robots** of the crowd are the game's own (`CharacterFactory`, src/player/Character.js), made by the tool and put
where each shot wants them, picture after picture: nobody plays them, and the page is in its picture mode (`?shot=1`:
no interface, no presence, no regulars). The fight is the arena's own (`app.arena.brawl`: rivals given to its link,
casts made for them); the galleons that fire are ships added to the game's own view (`app.galleons.view`); the catch
is the fishing view's (`app.fishing.view.hold`). Every extra is switched on for the film (`loadExtras`).

**The music** (`tools/film3-music.mjs`) is made from arithmetic alone — oscillators, noise and filters written sample
by sample, no sample file, nothing borrowed, a few seconds of work: a slow wide chord, bells and a far pulse for the
world, a rise and a held breath; then a kick on every beat, a galloping bass, a tune, and under every word a shot (a
crack, a thud, a brass chord); cannon where the ships fire; two words alone, and a last chord left to ring. Under a
short opening it is one rise of seven seconds — a blow on the first picture (the word of the plunge, the guns of the
broadside, the feet of the one who runs), a chord that opens, bells that climb, a pulse that quickens. It prints
how loud each second is. Nobody has heard it but through figures (levels by band) and a picture of its spectrum: **the
owner's ears are its first**.

## Making it again
```
node tools/film3.mjs <frames>                          # every shot but `world`, a folder each: the three openings and what follows
node tools/film3.mjs <frames> --only=plunge            # one shot again (several commands side by side share the work)
node tools/film3.mjs <frames> --size=640x360 --q=low --every=6   # a rehearsal: small, light, one picture in six
node tools/film3-music.mjs <frames>/music-plunge.wav --opening=plunge      # the music of the film that opens so
node tools/film3-cut.mjs <frames> <frames>/music-plunge.wav plunge.mp4 --opening=plunge
```
(`broadside`, `liftoff` and `world` likewise. A rehearsal is looked at as a sheet:
`ffmpeg -pattern_type glob -i '<frames>/plunge/f*.png' -vf "scale=320:180,tile=5x7" -frames:v 1 sheet.png`.)

## What was learned making it
- **Look from above before putting anything anywhere.** The first rehearsal ran its race through a wood, held its
  catch up behind a word, and fought its sea battle against a sand castle. A scratch script that photographs a place
  from straight above with balls at known coordinates (the game exposes `app.THREE` and `app.setCam`) settled each
  place in one go: where the planks of the pier are free (`STANDS` in the tool), where the sand is clear of parasols
  (x 43–49, z −84…−52), where the sea is open (east of x 250).
- **The lens of the picture mode is wide.** A robot five metres away is a sixth of the picture's height: a subject
  wants the lens two or three metres from it.
- **The sun is in the south-east.** The opening first pulled back north of the volcano and looked at its dark side;
  going south of it the crater glows in the picture. From due east the volcano, the tower and the pier stand in one
  line: the last viewpoint is south of east (`AZ`, `END` in the tool), where they stand side by side.
- **A word that stays hides what it names**: it strikes, holds eleven pictures, and goes.
- **A rocket takes a second and a half to climb** (`world.sparks.firework`): the fireworks of a shot of a second leave
  before its first picture (`pre`: pictures run and not kept). The same for a model that is fetched (the fish).
- The fleet of the galleons is where the clock says: the film takes it as it finds it (`sail`, `free`).
- A `//` note at the end of a line that goes on swallows the rest of the line. Twice.
- **Nothing between the lens and the robot — and say how it turns.** The owner, of the first film's opening
  (2026-12-08): "much faster, and somewhat circular, so that one sees the whole oasis and the cove while it zooms
  out — your first eleven seconds lack WOW". It became one spiral (`SPIRAL` in the tool): the angle runs a turn and a
  seventh at an even pace, the distance grows from two metres to four hundred and seventy (fast at first), what it
  looks at slides from the robot to the heart of the oasis. Its first version stood the robot at the rail of the far
  end: the lens went out over the sea and looked back at it **through the rail** — "the robot must not be hidden by
  rails". The robot stands in the open of the deck now, nine metres from anything, and the lens climbs at once
  (`up`): before it is as far out as a rail, a board or an arch stands, it is over them. And out of the shadow of
  the wheel's leg, which a rehearsal in small pictures showed lying across the first spot tried.
- "Up to 200 live players", not "100 robots" (the owner): what the fair holds, said as what one will meet. And the
  jump is the one of Mostly Up (`climb`: `world.games.course`, the stones of the climb), not the stones of the
  volcano.
- **Three openings, one end** (2026-12-09). All three meet the spiral at its far end (`WIDE` in the tool: the
  whole world in the picture): the plunge begins there, the two others end there, under a word. The plunge is the
  spiral of `world` asked backwards (`spiralAt`): a way that was already clear of every rail. The broadside is a
  curve by three points — under the guns, astern of the two ships, the far end —, with a kick back in its first
  second; the ships sail west abreast, so that the lens leaves between their wakes and nothing is in its way. The
  lift-off looks at the runner from a little to one side of its way, and never straight up (a lens that looks
  straight up turns round in one picture): the robot leaves by the top of the picture, and the lens goes.
- **The arena is filmed from over its gallery first**: from inside the ring a rain of fire hides everything that
  was built round it. And the lens that is in the ring, for the second half, is put where the cover of that minute
  leaves room, and never before a fighter (their four places are on the same circle as it was).
- The film was first made on 2026-12-07, with the galleons along the head of the pier and the arena in the bay.
  The next day both had moved (the galleons out to sea, the arena before the wall of thanks): `world`, `fish`,
  `fight`, `sail`, `free` and `title` were made again — the other shots are the first day's. **When something the
  film shows moves, make its shots again**: a folder a shot is there for that. On 2026-12-08, the third film: `world`,
  `crowd`, `climb` (in the place of `stones`) and `title` again, and the music (its plan had changed).
