# Five things asked on 2026-12-07 — where each stands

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
| 3 | The stepping stones to the volcano | `stones` | **written and tested; see below** |
| 2 | Fishing | — | not begun |
| 1 | The arena | — | not begun (read `docs/rpg/ARCHITECTURE.md` and `docs/rpg/HANDOFF.md` first) |
| 4 | The galleons | — | not begun |
| 5 | The film | (none: a file) | not begun (`tools/TRAILER.md`, `tools/film.mjs` are the last one's) |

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
`node tools/regulars-test.mjs` (61) in a fresh clone of the commit after it, which differs by that test alone.

**Not verified.** How it feels: a test that passes says that one gets across, not that it is a pleasure — the
owner is to try it. The pictures are of the game drawn light (`?q=low`).

## To know (for all five)

- The lab's documents are under `lab/` (`GAMES.md`, `NEWGAMES.md`, `INTEGRATION.md`), and **`lab/` is changed only
  when the owner asks**: what is written about these five is in the README and here.
- An extra is `src/extras/<id>.js` with `attach(app)`; its switch goes in `RELEASE` (`src/app/config.js`), in
  `EXTRAS` (`src/extras/index.js`), in `EXTRA` (`src/main.js`) and in `SWITCH` (`public/admin/admin.js`).
- Free models: the RPG's handoff says where its own came from and how they were fetched (Quaternius, CC0: a
  mirror on GitHub, a sparse checkout) — the README's *Credits* names every one.
