### Robots Can See You (`sneak`)

*Asked for on 26 November 2026: "a game in which one has to hide because robots see us (one goes between
alleys, etc.)".*

A yard on a shelf cut for it out of the northern mountains, over the race and west of the lane (x -166…-94,
z -230…-182; its floor 45 m over the sea). *Moved there on 1 December 2026* ("mets robots can see you qqpart dans la
montagne, sans que ça fasse de collision avec les autres jeux"): it stood on a quay in the south of the bay before.
No ledge of these mountains is flat enough for a yard of 31 × 65 m — wherever it was measured near the valley, the
ground rises 25 to 30 m across its width, and the gentler shoulders carry the coaster — so it is quarried in: the
terrain is cut over its floor while the game is on (a hole of the terrain, as the caves, the hidden bar and The
Sanctuary have theirs, kept if another extra writes its own; the cut ground casts no shadow), the rock behind it a
quarry face of up to 19 m, its front held by a wall of up to 9 m down to the slope; the trees, boulders and grass
that stood there go with it. In plan it keeps 20 m from the shelves of the sky villages, 40 m from The Sanctuary,
53 m from the mine train, 57 m from the caves, 102 m from the coaster, and hundreds of metres from the rest (the
check prints each). One asks to play at the foot of the mountain, at (-100, -171.5), between the track of the race
and the lane; a stair of stone climbs the slope from the arch (109 steps, 33 m up over 27 m) to a landing against
the front of the shelf, in the bay past the near end of the yard, where the parapet is open. Every tread is over
the ground across its width — where the slope bulges over the line of the flight, the tread sits on it, and the
next ones no lower — and none is on the shelf, under its floor (*1 December 2026*: before, most of the stair ran
under the slope and its top under the shelf; `stairOf` in rules.js makes it, for the picture and for its check
alike); the boulders that reached over its way are taken away with it, by their size. One is put at the near end
of the yard and let go at the arch again.

**The yard is 30 × 64 m, five rooms in a row** between walls, and one goes through it westwards along the
mountainside, "up" the screen. Containers are drawn cut low (1.5 m) so that every alley reads as on a map; crates, sandbags and
planters of tall grass are lower still. **Four cores** glow in it; the first two open a gate each (the bars
sink), the last two — both in the last alley — the door out. **A save at the door of each room.**

1. **The first alley** — one robot walks an alley between two rows of containers; one waits in a gap, crosses
   behind it to the gap on the other side.
2. **Round the block** — two robots go round a block of containers, one after the other; alcoves to let them
   pass; core 1 in a notch of the block.
3. **The camera and the beam** — a camera sweeps a square that one crosses crouched behind a wall of sandbags
   (or at a run while it looks away); a beam of light blinks across an alley (it flickers before it comes on);
   a second camera watches the way to the door, a crate half-way.
4. **The open yard** — the searchlight: a pool of light that goes to and fro, seen from its tower (what stands
   in its way casts a shadow in it); a robot that turns on the spot, all the way round in nine seconds, and
   hears; core 2 behind its sandbags.
5. **The last alley** — a guard that stands with its back turned, and listens; a second beam; a patrol along the
   last alley, alcoves on the way to core 3 at its far end and back to the door — and core 4 in its far corner,
   where the patrol turns round (*added on 1 December 2026*: "un poil plus long"): one slips in as it walks away
   and gets out before it comes back, or makes it look the other way with a bolt. The run of its player is a fifth
   longer for it (2 min 32 to 3 min 03 instead of 2 min 05 to 2 min 37).

**Seeing is drawn.** Each robot and camera has its cone on the ground, cast against what hides: it stops at
containers and walls — and at crates, sandbags and grass *while one crouches*: what is drawn is exactly where
one would be seen as one stands at that moment. Blue: calm. Amber: it has heard something, or begins to see
one. Red: caught. A meter over one's head fills while one is in a cone: full after half a second in plain
sight, after more than a second at the far end of a cone, at once at arm's length; it empties in under a
second out of sight. **Caught: one falls, is put back at the last save, and ten seconds are added** — never the
run.

**The moves.** The stick walks; pushed all the way while standing, one runs (5.2 m/s) — and **a run is heard
5 m around**: a ring on the ground shows how far, and a robot inside it pricks up (its cone turns amber), then
turns its head to where the noise was, for a second and a half. **One button toggles crouching**: slow
(1.9 m/s), silent, hidden behind anything low. On a keyboard the stick is all or nothing: one runs, or one
crouches. No fighting, and the robots never chase.

**Bolts** (*added on 1 December 2026*: "rends le jeu plus fun"). What the yard asked of a player was mostly to
wait in an alcove for a round to come by; now the waits can be played. A second button (Shift — the same key on
every keyboard, French ones too, and no letter: a letter would be where another layout walks; on a telephone
each touch of the small button beside the arrow, the thumb on the stick or not) throws a bolt over the nearest robot within 12 m — of one's room (behind a container or not: it flies high), or of
another that one sees through its door; never one behind a wall, which would look for nobody (with none, nothing is
thrown and the bolt is kept, and a note says so): it flies half a
second and clanks 2.2 m past the robot, on the far side from who threw it (short of a wall); every robot within
5.5 m of it pricks up (amber), turns to look at it and keeps looking for two seconds and a half, its back to who
threw — then turns back to its round. A patrol walking at one is made to look over its shoulder, the guard of
the last alley to turn its back, the robot of the open yard to stop its turn. Cameras, beams and the searchlight
hear nothing. **Two bolts a room**: each save gives two back (so does being put back after being caught). A ring
on the ground shows how far the clank was heard. **A close call** — seen until the meter is well up (60 %) and
out of sight before it is full — is felt (a sound, "Close call!") and counted at the door.

**The rounds go by the shared clock** (`worldClock()`): the same for everybody, whenever one arrived, learnt run
after run; only where a robot *looks* is turned for a moment by a noise, in the browser of who made it. Several
slip through at once and see each other (a robot that sees a friend catches the friend: each browser keeps its
own meter). Score: the time from the first step to the door, ten seconds added for each time caught
(`sneak: { order: 'asc', min: 26_000, max: 1800_000 }`: under the shortest way, at a run — 30 s; a run quicker
than 2:05 waits for the owner — its player, who throws no bolt, takes 2:32 at best now).
Scores made before the fourth core are on the same board and in the same unit, but on a shorter way: they do not
compare with the new ones.

**The view.** From high behind (17.5 m up, 61° down), looking along the yard, following softly, never turning:
on a wide screen the whole width of the yard is in the picture; on a telephone held upright the camera is
higher and one sees further ahead. Stick up is the way one goes.

**The player that plays by itself** goes from hiding place to hiding place along a way of 72 points (249 m); at
each it watches the rounds — it knows them, as one who has played — and leaves a quarter of a second after it
has seen a moment that stays good for a quarter of a second more: at a run if no robot would hear it, crouched
if not. It never needs anything a stick and one button cannot do, and it throws no bolt (what a bolt is worth
to a run is not measured: it is the player's to find). From twelve different moments of the rounds it gets
through in 2 min 32 to 3 min 03, never caught. A clumsy one — it runs everywhere, never crouches, looks only ten
metres ahead and leaves as soon as nothing looks there — is caught 7 to 63 times in eleven runs of twelve and
still ends at the door, in 5 to 28 minutes; the twelfth gets through by luck, never caught, in 2 min 15.
Standing still, no time runs and nothing is reached.

`node tools/sneak-test.mjs`: 41 checks (where it stands and what it keeps clear of, each distance printed; the
stair, tread by tread, against the ground; the bolts — the keys of the real Input of the game, the robot they go
to — and the close call among them). `node tools/play-test.mjs sneak`: 13 of 13, in the mountains (its bot's run
2:23).

**What it does not do, and what nobody has seen.**

- Nobody has played it by hand: the checks prove that it can be done with a person's limits, not that it is a
  pleasure, nor that the rooms are in the right order of difficulty for a newcomer — nor how much the bolts make
  of it: the throw is proved (the robot turns, the alley it watched is free), its worth to a player is not.
- The others' meters, their crouching and their noise are not shown: a friend is seen walking (leaning when
  crouched is one's own picture only), and a friend's run does not turn the robots in one's own browser.
- The shelf is not ground: it is beyond where one walks (the stair too), seen from the race and the fields; one
  who flies over it with a jetpack is not stopped by it, and the slope cut away is still the ground for the
  collision there.
- There is no crouching pose in the game's avatar: crouched, one's robot leans forward and sinks a little.
- The yard is painted for the night (dark paving, warm pools under the lamps) but lit by the day of the world:
  no new kind of light was made.
- It is plain still: boxes for containers, crates and sandbags, a planter of green sticks for the grass, no
  sheds, no signs, no sound of its own (the game's ticks and bells). The robots are one shape, and turn whole
  when they hear (no head of their own).
- The cut is a box of the terrain: where the slope meets the face of the quarry, the rock drawn and the terrain
  meet on a straight line, not on a broken edge.
