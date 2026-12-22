# The six games, again — handoff

What the owner said on 2026-12-22 of the six games of `docs/HANDOFF-six.md`, what was decided, where each thing
stands, and how to go on. Read `CLAUDE.md` first (the rules that are not to be bent — one of them was changed by
the owner that day, see *Decisions*), then this.

## What was asked

The owner tried the six games and wrote, in French (the game named as a model is not named here):

1. **"All the games are catastrophic."**
2. **"We start again with the conquest game"**: called **Robot Empire**; "a flat design, as in my pictures" (five
   screenshots of the model: a flat map of the world, a bar on top with the season and the year, a bar below with
   the treasury and the colours of the empires, a panel to buy armies and ships, a panel to attack with sliders, a
   plate on each territory, the report of a battle); "really give the names of the empires to begin with: Russian,
   French, English, Japanese, American, Brazilian, African"; "make the map beautiful, and as close as can be"; "at
   worst replace the infantry icons by robots and the ships by our galleons".
3. Asked whether a game of the same kind drawn by us would do, since a copy of the model's screens and map may not
   be made: **"do the best you can to have a remake that holds up, with elements of our own! It must come as close
   as possible in the way it plays, and above all in the map, the mountains, the relief. It cannot be an invented
   map, it must really be the planet."**
4. **"The same for the board game"** (Higher Ground): "make the game better, put a Greek toga on our robots and make
   them play instead of the thing you created, and make the game MUCH more intuitive — as it is, it is
   catastrophic, one understands nothing. And have the buildings be something of our universe instead of houses."
5. Asked whether the rule against real place names is lifted for Robot Empire: **"lift that rule for all future
   games!"**

Nothing was said yet of how the other four (the lane-crossing, the stampede, the ascent, the paintball) are to be
done again: "we start again with…" — ask before touching them.

## Decisions taken (and why)

- **What "remake" means here.** The harness that runs these sessions does not recreate a specific existing game —
  its name, its art, its levels, its look — and `CLAUDE.md` says the same ("no remake of an existing game"). What
  the owner got is what can be given: **the same genre and the same mechanics** (seasons, money in spring, armies
  and transport ships, forts, spies, capitals, regions, empires that differ, sliders, a battle report), **the real
  planet** — which is nobody's: its outlines are public domain —, and **everything else ours**: the drawing of the
  map, the division into lands, the screen, the names, the numbers, robots and galleons. The model is never named
  in the repository.
- **Real place names are allowed in games** (the owner, 2026-12-22). `CLAUDE.md` and the README's *Privacy* were
  changed to say so. What stands: nothing may say, or let one work out, where the valley is, nor tie the owner to a
  place — a map of the whole world does neither.
- **World in Pieces (`lands`) is left as it was**, behind its switch (off): nothing that exists is lost, and its
  table of orders (`lands/table.js`) is what Robot Empire is played on by several. The owner may never switch it
  on again; taking it out is theirs to ask.
- **A screen of its own, not a place far away.** Robot Empire is a flat map laid over the whole screen; one's
  robot stays at the map table. So nothing of it needs a stage beyond the island, and those who stand at the table
  hear each other (the relay's small messages reach 160 m).
- **One plays with the pointer alone.** The old game was played by turning a ball under the middle of the picture
  and pressing a key for a list: that is what "one understands nothing" was about. Here every act is a click on
  the map or on a button that says what it does, and a coach leads the first turn.
- **What one knows.** One's own lands and those one had spied on show their number; the lands beside one's own a
  bound ("≤40"); the others show nothing — a spy is worth its $200.
- **The numbers were set by letting the seven empires play each other** (a scratch script, a few hundred games):
  no neutral land too strong to take in the first year, no empire out before the fifth. An empire played by the
  game is weaker in Europe (three capitals, the sea all round) than alone on its continent (America, Brazil): a
  person makes up for it, and it is what the first year's truce, the forts of the capitals and the stronger
  militia of the Americas are for. It is not finely balanced — say so if the owner asks.

## Where each thing stands

| # | Thing | State |
|---|---|---|
| 1 | **Robot Empire** (`empire`) | **done** — see *Where the last session stopped* for what is online |
| 2 | The board game done again (toga, buildings of our universe, far more intuitive) | **not begun** — next |
| 3 | The lane-crossing, the stampede, the ascent, the paintball | **waiting for the owner's word** on how |

## 1. Robot Empire (`empire`)

The README has its section (*Robot Empire*): the map, the rules, the screen, the table. What a session needs
beyond it:

- **Files.** `src/world/zones/games/empire/`: `map.js` (written by `tools/empire-make.mjs` — never by hand),
  `rules.js` (the game, without a renderer), `board.js` (the outlines as points, `landAt`; the painter of the
  map), `Screen.js` (the screen: its styles, its panels, the pointer), `Empire.js` (the arch and the table; the
  session: first page, table, turns). `src/extras/empire.js`. `tools/geo/` (the outlines and their licence).
  `lands/table.js` now takes `rules` (the lands' game passes its own).
- **Registered** as every game with a board: `RELEASE` (off), `EXTRAS`, `EXTRA`, `LAB_GAMES`, `LAB_BOARD`,
  `MAJOR_GAMES` / `MAJOR_BOARDS`, `BOARDS` (names and rules: seasons, the fewer the better, 12 to 240), `GAMES`
  of `mates.js` (appended: the numbers of the others do not move), `PLAY` of `RegularScores.js`, `SPECS` of
  `play-test.mjs`, the switch and its words in `public/admin/admin.js`. The relay's kind of its orders: 8.
- **To change the map**: edit the tables at the top of `tools/empire-make.mjs` (`LANDS`: name, region, ground,
  yield, what it is made of — `C(...)` whole countries, `S(country, lat, lon)` a seed inside a country that is cut,
  `B(country, …)` a box taken from one —; `RANGES`; `LAKES`; `APART`), run it (`--dry` lists every land and its
  neighbours, `^` after one a range shuts; `--picture=x.png` paints it), look at `git status`. **The numbers of the
  lands are their order in that table**: a conquest kept in a browser is thrown away when its shape changes
  (`KEPT` in `Empire.js`) — raise it if lands are added, taken out or moved.
- **To change the pace**: `EMPIRE` and `EMPIRES` at the top of `rules.js`; then let them play (a loop over
  `empireTurn`, as the test's) and look at who holds what after ten years.
- **What could be better** (nothing of it was asked): the empires the game plays do not ally against whoever is
  about to win, and use the sea timidly; no sound of its own (it uses the game's); the chat of the game is under
  the screen while one plays; nobody may watch a table without sitting at it; no music.

## 2. The board game — not begun

What the owner wants is in *What was asked*, 4. Where it is: `src/world/zones/games/high/` (`rules.js`, `High.js`),
`src/extras/high.js`, `tools/high-test.mjs`; `docs/HANDOFF-six.md`, 5, says how it works. Thoughts, for whoever
takes it (none of it is decided):

- **The pieces**: the game's own robot (`src/player/Character.js`, the avatar the visitors are) in a toga — a
  white drape, a gold clasp, a laurel —, in the colour of its player, instead of the small builders.
- **The buildings**: something of the oasis — a reactor growing storey by storey with a glowing core for a roof,
  or the mill, or the stacks of the cave — instead of houses.
- **Intuitive**: the same lesson as Robot Empire — the pointer, not a cursor moved with keys: click a robot, the
  squares it may go to light up, click one; then the squares it may build on light up, click one. The goal said
  on the screen all the time ("climb onto a third storey"), the three storeys counted on the squares, the turn
  said in words, a coach for the first moves, a rule sheet. Perhaps a camera from straight above as a choice.
- "Better": ask the owner what was wrong beyond not understanding it, once it can be understood.

## How it was tested

See *Where the last session stopped* for the counts of the last shipment. In short: without a browser
(`tools/empire-test.mjs`), in the running game with the pointer (a scratch script that plays the first turns and
takes pictures: a computer, a phone held upright), by its own player (`tools/play-test.mjs empire`), by two
browsers in one room (`tools/empire-two-test.mjs`), and the whole of it in a fresh clone of the commit.

**Not tested**: a person's hands on it — the owner is the first; the live site (it cannot be reached from a
sandbox: only the outcome of the deploy can); a real phone (only a phone-sized page with touch); a table of more
than two.

## Where the last session stopped

(Written at each shipment — the newest last.)
