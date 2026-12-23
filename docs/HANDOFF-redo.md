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

6. Having seen Robot Empire (the same day, with a picture of its map — rows of peaks running across the middle of
   lands, beside the borders): **"the relief must be ON the borders, not floating loose. Improve the game so that
   it is five times more beautiful. Add flags if need be. Really make the game more beautiful."**

7. Having seen that (the same day): **"Take the old conquest game on the globe out. Improve the new one again, it
   must be ten times better — look at everything you find on the internet about [its model]. Improve [the
   stampede], because as it is it is catastrophic beside the real game. The same for [the board game]: improve
   it!!"**

8. Having played them (still the same day, with a picture of Robot Empire's map seen from far — a plate on
   England with its robots, and no galleon in sight): **"Even zoomed out I must see the ships. I must click once
   on my territory, then once on another territory, to say how many troops I send. When I have finished buying I
   must be able to move my troops, then when I click OK the troops are moved (at the same time as everybody's).
   [The paintball] must be played on our terrain and have many more things of our world (overturned quads, trees,
   bushes, sheets of corrugated iron, etc.); and improve the game ten times. [The stampede]: we are MUCH too far
   from the real game, make something more similar, 1:1. Improve [the board game] so that it is really visible in
   the game too, not on a map elsewhere; and I want to see, on the mouse before I click, the building I am going to
   put; and improve it ten times."**

Nothing was said yet of how the two others (the lane-crossing, the ascent) are to be done again — ask before
touching them.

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
- **World in Pieces (`lands`) was taken out on 2026-12-22, at the owner's word** (7 above) — the one thing of the
  fair that was ever removed, against "nothing that exists may be lost": it is the owner's to say, and it is in the
  history (`f754c0d` is the last commit that has it: `src/world/zones/games/lands/`, `src/extras/lands.js`, its three
  tests and `tools/lands-make.mjs`). What Robot Empire had of it is its own now: the table of orders is
  `empire/table.js`, its test `tools/empire-table-test.mjs` (played with Robot Empire's rules: 24 checks). Its
  place in `GAMES` of `mates.js` stays empty (the numbers of the other games on the wire must not move), the
  relay's kind 6 is free, its board and its switch are gone from the server's lists — scores it may have had, and
  a sponsor's place over its board if one was ever sold (it was only for sale while its switch was on), stay in
  the Worker's storage, unread.
- **A screen of its own, not a place far away.** Robot Empire is a flat map laid over the whole screen; one's
  robot stays at the map table. So nothing of it needs a stage beyond the island, and those who stand at the table
  hear each other (the relay's small messages reach 160 m).
- **One plays with the pointer alone.** The old game was played by turning a ball under the middle of the picture
  and pressing a key for a list: that is what "one understands nothing" was about. Here every act is a click on
  the map or on a button that says what it does, and a coach leads the first turn.
- **What one knows.** One's own lands and those one had spied on show their number; the lands beside one's own a
  bound ("≤40"); the others show nothing — a spy is worth its $200.
- **Mountains are drawn on the borders they shut, and nowhere else** (the owner's word, 6 above). The first map
  drew each range as a line of its own, where the range is in the world: it ran beside the borders, across the
  lands, and a few ranges that shut nothing were drawn all the same. Now the tool writes which borders are shut and
  under what name (`RIDGES`), the painter sets the peaks along those borders, and the ranges that shut nothing are
  gone from the tool's table. Seven borders that real ranges shut were added by hand (`SHUT` in the tool: the
  Zagros, the Tian Shan, the Arakan…) — thirty in all, of 227.
- **The flags are the real ones, drawn plain** (the Russian, the French, the English cross, the Japanese disc, the
  American stripes, the Brazilian lozenge; for the African Empire the green, yellow and red of its capital's
  colours): the owner asked for flags, and lifted the rule on real names for games. The colours of the lands are
  the empires' own, as before — a flag has too many colours to be one.
- **The numbers were set by letting the seven empires play each other** (a scratch script, a few hundred games):
  no neutral land too strong to take in the first year, no empire out before the fifth. An empire played by the
  game is weaker in Europe (three capitals, the sea all round) than alone on its continent (America, Brazil): a
  person makes up for it, and it is what the first year's truce, the forts of the capitals and the stronger
  militia of the Americas are for. It is not finely balanced — say so if the owner asks.

## Where each thing stands

| # | Thing | State |
|---|---|---|
| 1 | **Robot Empire** (`empire`) | **done, online** (`8bf6e81`), off as delivered — see below |
| 2 | The board game done again: **Higher Ground** (`high`) — robots in togas, reactor drums, played with the pointer | **done** — see below, and *Where the last session stopped* for what is online |
| 3 | Robot Empire's map again: the mountains on the borders, "five times more beautiful", flags | **done** (`94fdbef`) — see *Where the last session stopped* for what is online |
| 4 | World in Pieces (`lands`) taken out | **done** — see *Decisions* and *Where the last session stopped* |
| 5 | Robot Empire "ten times better" | **a first step done** (spring, militias, levels, dispatches, next army, figures on the map, a tune) — see section 1 and *Where the last session stopped*; what is left of the model is the owner's to ask (allies) |
| 6 | The stampede (`herd`) done again | **done** — section 3, and *Where the last session stopped* for what is online |
| 7 | Higher Ground improved again | **done** — the end of section 2, and *Where the last session stopped* for what is online |
| 8 | The lane-crossing, the ascent | **waiting for the owner's word** on how |
| 9 | Robot Empire: galleons seen from far, a land then a land, a season played by all at once (word 8) | **done** — section 1, *All at once*, and *Where the last session stopped* for what is online |
| 10 | The paintball on our terrain, with the things of our world (word 8) | **done** — section 4, and *Where the last session stopped* for what is online |
| 11 | The stampede far nearer its model (word 8) | **done, as far as a game of our own goes** — the end of section 3, and *Where the last session stopped* for what is online |
| 12 | The board game in the world, the building under the pointer (word 8) | **done** — the end of section 2, and *Where the last session stopped* for what is online |

## 1. Robot Empire (`empire`)

The README has its section (*Robot Empire*): the map, the rules, the screen, the table. What a session needs
beyond it:

- **Files.** `src/world/zones/games/empire/`: `map.js` (written by `tools/empire-make.mjs` — never by hand),
  `rules.js` (the game, without a renderer), `board.js` (the outlines as points, `landAt`; the painter of the
  map), `Screen.js` (the screen: its styles, its panels, the pointer), `Empire.js` (the arch and the table; the
  session: first page, table, turns). `src/extras/empire.js`. `tools/geo/` (the outlines and their licence).
  `table.js` (the orders told from page to page: it came from World in Pieces, and takes the `rules` of the game it
  keeps).
- **Registered** as every game with a board: `RELEASE` (off), `EXTRAS`, `EXTRA`, `LAB_GAMES`, `LAB_BOARD`,
  `MAJOR_GAMES` / `MAJOR_BOARDS`, `BOARDS` (names and rules: seasons, the fewer the better, 12 to 240), `GAMES`
  of `mates.js` (appended: the numbers of the others do not move), `PLAY` of `RegularScores.js`, `SPECS` of
  `play-test.mjs`, the switch and its words in `public/admin/admin.js`. The relay's kind of its orders: 8.
- **To change the map**: edit the tables at the top of `tools/empire-make.mjs` (`LANDS`: name, region, ground,
  yield, what it is made of — `C(...)` whole countries, `S(country, lat, lon)` a seed inside a country that is cut,
  `B(country, …)` a box taken from one —; `RANGES`: the lines lands do not grow across, and that shut the borders
  they run along; `SHUT` / `OPEN`: borders shut, or left open, by hand; `LAKES`; `APART`), run it (`--dry` lists every land and its
  neighbours, `^` after one a range shuts; `--picture=x.png` paints it), look at `git status`. **The numbers of the
  lands are their order in that table**: a conquest kept in a browser is thrown away when its shape changes
  (`KEPT` in `Empire.js`) — raise it if lands are added, taken out or moved.
- **How the map is painted** (`board.js`, `paintBase`). *When the view changes* (one has moved or zoomed): the
  sea — its swell, the lines of the atlas, the rose and the galleons, the names of the waters, the shallows and
  the shadow of the lands — as a picture of its own, and the band that runs inside every border as another. *Each
  time a land changes hands*: the lands and the signs of their ground on nothing, that band laid over them where
  there is land, the sea slid under them; then the borders, the foot of the ranges and their peaks, the frame, the
  grain. That picture is kept; over it, every frame: what flashes, the land chosen and where its robots may go,
  the cities and the flags that fly, the plates and the names — each written only where nothing is written yet
  (`taken`) —, the names of the ranges, the badges, the arrows. **Wide lines along the shores are what costs**
  (measured part by part in a browser without a graphics card, 1280 × 720: the shallows alone took 130 to 280 ms
  of the 270 to 450 a painting took): hence the lines made of the arcs one sees only, the shallows and the band
  painted at half the size along a lighter line, and the sea kept apart — 70 to 85 ms a painting now. Before
  adding a wide line along every shore or border, measure.
- **What the web says of the model** (read on 2026-12-22 at the owner's word, "look at everything you find": the
  pages of the shops that listed it and of those who reviewed it and its sequel — through a search engine alone,
  the session's network reaches none of those sites; the game is not named here). Of how it plays: a year is four
  seasons; **everything is bought in spring, once a year, at the capitals one holds** — armies, ships,
  fortifications, and spies for a small sum —, the three other seasons are for moving; armies move from a land to
  a neighbour, mountains cannot be crossed, ships carry them from a coast to a coast; each nation has strengths
  and weaknesses in battle, the ground counts; **one may have allies among the other powers, give them money when
  they are in trouble, or turn against them**; **rival lands can be corrupted**; the battles are reported; the
  game shows how each power does over time; up to six play, each on their own device or passing one. What its
  reviewers held against it: no music, an interface that explains too little to a beginner, a strategy that comes
  down to attacking until one wins. **Taken from it on 2026-12-22**: money is spent in spring only; the militia
  of a free land can be bought over (our reading of "corrupt": only lands that are nobody's, beside one's own);
  the dispatches and the line of each empire year after year; three levels; a tune. **Not taken, and worth the
  owner's word**: allies — a pact with another empire, money given to it, and breaking it (it asks for orders of
  its own on the wire, and empires of the game that know when to accept and when to betray); corrupting the land
  of a rival; ships that fight ships (the owner's own rules say they only carry).
- **To change the pace**: `EMPIRE` and `EMPIRES` at the top of `rules.js`; then let them play (a loop over
  `empireOrders` and `resolve`, as the test's `season`) and look at who holds what after ten years.
- **What could be better**: the empires the game plays use the sea timidly — the English one holds three lands
  after ten years when nobody plays it — and, left to themselves, the two American ones win nearly every game
  (forty games of the seven by themselves: Brazil 26, America 13, France 1; twenty-one years a game — it was so
  before the rules of spring, too): alone on a continent, they are whole and rich before anybody reaches them. A
  player meets them late, across the sea. The chat of the game is under the screen while one plays; nobody may
  watch a table without sitting at it.

### All at once (the owner's word 8: "when I click OK the troops are moved, at the same time as everybody's")

Until then the empires played one after the other, and an order was carried out as it was given. Now **a season is
played by all the empires at once**, and that went through everything:

- **`rules.js`**. `give(g, o)` still plays one order at once, for the empire `g.turn` — it is what a purchase
  does, what an empire that plans tries out on a game of its own, and what the checks fight battles with. New:
  `viewOf(g, e, orders)` (what an empire sees while it gives its orders: its purchases are in it, the robots it
  sends have left their land and wait in `v.plans`), `resolve(g, lists)` (the season played: the orders of every
  empire, all at once), `empireOrders(g, e, bold)` (was `empireTurn`: the orders of an empire the game plays, for a
  season — it does not see what the others order), `roundOf(g)`. `g.turn` says nothing in the game itself any more:
  only in a view, or a plan. The order `end` is gone.
- **What `resolve` decides, and why** (each is a check of `tools/empire-test.mjs`): what each bought comes first
  (two empires that buy the same militia: whoever is served first has it — the order turns, a place a season);
  everything that moves leaves together, so **what one leaves behind is all that defends a land**; galleons alone,
  and robots bound for a land of their own, are there before anything is fought (reinforcements are in time); two
  columns that march at each other across a border **meet on it** — robot against robot, no ground, and the one
  that is left goes on (without this, two armies would swap lands without a look at each other); the robots an
  empire sends to a land from several of its own **fight as one**; of two empires that want the same land **the
  stronger is there first**, and the other then fights it for the land — or goes home, galleons and all, in the
  year the empires leave each other alone. Who has no land left after all that is no more; an army on the march
  that takes a land keeps its empire alive.
- **`table.js`** was written again: no order travels as it is given any more. Each page keeps the game as it
  stood when the season began (`t.g`) and a view of its own (`t.v`, with `t.mine`: one's orders, which one may take
  back); OK (`t.done`) says the whole list — three orders a message, with the season and how many there are —, and
  a page plays the season when it has everybody's. What a page tells of itself is the season it is at, whose
  orders of it are there, and what its world added up to as the season began: whoever lacks a list is told it
  again (by another page, if its own is gone). The clock of a season runs from the moment the last orders of the
  one before were said — or from the moment everybody went on, when somebody's time ran out (the first version
  forgot that, and a season after a late one began with its time already spent: the test of the absent player
  caught it).
- **`Screen.js`**: a land of one's own, then **any** land (a neighbour: by land; another coast: by galleon — the
  button *By galleon* is still on the card); the sheet asks how many; **the order is an arrow that stays on the
  map** (`model.plans` of `board.js`), listed on the card of its land with a cross that takes it back; the button
  is **OK**; when the season has been played, **one report** says what it did to one (in spring it is in the
  sheet of the treasury). **The galleons one knows of are a token on the sea**, off the coast of their land, at
  every zoom (`harbour` in `board.js` finds a point of the shore with open water before it, once).
- **A conquest kept in the browser** is kept as it stood when its season began (`KEPT = 2`; one kept by the older
  game is taken up with everything rested). Orders given and not said are not kept.
- **Seen in twenty games of the seven by themselves** (the scratch loop): 106 seasons a game, 167 at the most;
  Brazil 14, America 5, Russia 1 — the two American empires still win, as before. The empires of the game do not
  reckon with what moves at the same time as they do: they lose columns to a land somebody stronger took a moment
  before. A player can use that.
- **Not done**: nobody sees the arrows of the others before the season is played (that is the point); there is no
  list of all one's orders on one sheet (each is on the card of its land, and on the map); a retreat (robots that
  lose a battle are lost, as before).

## 2. Higher Ground (`high`), done again

The README has its section (*Higher Ground*). What changed, and what a session needs beyond it:

- **The rules are the same** (`high/rules.js`) but for the spring, which the game now leaves out
  (`newGame(n, false)`): the first version was not understood, and it was one thing more to explain. The rules
  and the robot that plays still know it; `tools/high-test.mjs` checks both.
- **`High.js` was written again.** The pieces are the game's own character (`app.me.factory.create`, as the
  butler and the arena do), a third taller (`TALL`), dressed by `dress()`: a robe and a drape hung from the chest
  bone, a wreath on the head mount — plain meshes of the cosmetics' material. Each robot of the board walks from
  where it is shown to where the game, or a step one is trying, has it (`_draw`), so a step, a step taken back and
  somebody else's turn all look alike. The drums, their bands of light and the cores are pools of instances.
- **The pointer** is the session's own (listeners on the game's canvas while one plays): a tap is a press that did
  not move; a drag turns the camera round the board; the wheel and two fingers bring it nearer. `under()` says
  what a point of the screen is on — when it is on one of one's robots and on a square that may be chosen at
  once, whichever has its middle nearer: a robot stands in front of the squares behind it, and its head is large.
- **What is written on the screen** (`Hud`, in the same file, its styles with it): the line that says what to do
  now, the seats, the goal, the button that takes a step back, the sheet of rules. The game's own line of the run
  and its small button of the keys are still there, above it.
- **What the others are told did not change** (a number that only grows, the three squares of the turn): a page
  of the first version and a page of this one would play together — but for the spring, which one of them could
  use and the other would refuse; every page is of one version once the site is built.
- **What could be better** (nothing of it was asked): the robots do not carry what they build; no sound of its
  own; on a phone the top of the screen is crowded (the game's line, its button, the line that says what to do).

### Higher Ground, improved again (the owner's word 7: "the same for [the board game]: improve it!!")

Nothing of how it is played changed: what it looks like did, and what one is given to play against. The platform
of steel is an islet (rock, grass, a terrace of marble, olive trees, stumps of columns — all of it low: nothing
stands between one and the board); the board is a mosaic of sand and of sea in a frieze of blue; a storey is a
reactor tower of white stone, narrower than the one under it (`WIDE`) and ringed in the colour of its height
(`BAND`: blue, gold, red — the old ones were drums of three metals, which said less); the robots are half as tall
again as a visitor and stand on a disc of their player's colour; a storey gives a little as it lands; paper falls
on whoever has won. The robot one plays alone against has **three levels** (`LEVELS` in `rules.js`: how often it
looks ahead at all; a button says and changes it, the browser remembers it; a win against the first is not for
the board). A tune (`tunes.js`). **Out at sea the sun is hard**: what was painted white came out blank in the
first pictures — nothing there is painted above 0.9 now. **Not done**: powers that change the rules for a player
(what gives its model its variety), a larger board, anything to watch a game one does not play.

### Higher Ground, in the valley (the owner's word 8: "really seen in the game too, not on a map elsewhere; on the mouse, before I click, the building I am going to put; ten times better")

- **Where.** The board stood on an islet 1.9 km out at sea: nobody saw it but who played. It stands now on the
  grass inside the loop of the quads' track, under Lookout Hill (`HIGH.at`: -18, -130) — chosen by a scratch survey
  of the valley's ground for a square of 26 m with nothing on it (no tree: the trees of the valley cannot be taken
  out, only what the scatter grows), nearly level (1.3 m from its low side to its high one), by a road. The first
  place tried, between the mill and the sea, had five trees in it. The middle of the track is 10.7 m from its
  stone at the nearest (`tools/high-test.mjs` measures it on both layouts).
- **How it stands.** `deckOf(ground)`: the terrace is a hand over the highest grass under it (6.7 m there); a plinth
  of stone goes down below the lowest; steps lead up from the arch, at its south edge (`HIGH.gate`). **One walks
  on it**: the terrace is a floor of the world (`collision.addPlatform`, as the pier is — its steps a slope under
  the feet), a box keeps the mosaic clear (towers go up there, robots walk), circles stand for the stumps of
  columns and the tubs; where the stone is too high over the grass to step up (three quarters of a metre), a ring
  of circles that reach no higher than that stops whoever comes from below, and nobody who stands on it. (A
  scratch walk checked it: up the steps to the edge of the mosaic, stopped at the low side from below, along the
  border, off the north edge down to the grass.)
- **Seen by who walks by** (`High.update`). The relay carries six numbers a game, none over ten million: `tellOf`
  packs the whole board into them (with the turn the pages of a table play each other), `heard` unpacks and
  refuses what is no board. Within `HIGH.watch` (150 m) a page that does not play makes the six robots and draws
  the table most are at — and asks the relay's helper to show its players (`crowd.watch`). No table: `showAt`,
  the game the board plays by itself, by the shared clock (a `salt` in the game makes each differ; whoever arrives
  catches up two turns a frame).
- **Under the pointer** (`S.preview`, the pools `ghosts`): a mouse over a square that may be chosen shows what the
  click would do — one's robot of glass on a step, the storey (its tone, its ring) or the core on a build. Touch
  has no pointer to hover with: a tap is the choice, as before.
- **Read better**: squares somebody else could win on next turn are framed in red and said (`threats`); the square
  another last built on wears a thin frame as one's turn begins; the towers throw shadows.
- **Not done**: walking among the towers themselves (the mosaic is kept clear: a visitor would stand in a tower as
  it comes down); a preview on touch (a first tap that shows, a second that does); the board's own game played by the robots'
  best level (it is the careless one: quick to play to its end for whoever arrives).

## 3. The Rusty Herd (`herd`), done again

The owner: "improve [the stampede], because as it is it is catastrophic beside the real game". What was wrong, seen
in its own pictures: a canyon nearly empty (a beast every thirteen metres), beasts made of boxes, nothing that says
where a leap comes down nor which back would catch one, the temper of one's beast as five small squares in a line
of text, nothing that goes by. The README has it as it is now (*The Rusty Herd*). What a session needs beyond it:

- **The rules are the same game, with more in it** (`rules.js`): a wider canyon, a herd two and a half times as
  dense whose beasts take their place across the canyon by the golden ratio (those abreast do not rub), more
  rocks, six kinds (`spring`: a leap from a hare's back is longer and higher; the tortoise is a rest), the leaps
  landed in a row (`row`) and the kinds ridden (`kinds`) kept in the run, and **`aimOf`**: the back one is heading
  for, which the picture marks and the player of the checks aims with. The pace (9 to 14 m/s, a strider ×1.8)
  keeps under what the server's board allows (`each: 35` ms a metre: 28 m/s) — raise both or neither.
- **The picture is new** (`Herd.js`): the beasts are balls, rods and plates put together by hand in the builder
  (`ball` adds a small icosahedron, stretched), one mesh a kind with a copy a beast, their legs apart so that they
  gallop; `LOOK` says where one sits, where the hips are and the stride. A beast's copy is tinted red as it has
  enough. Dust is the one thing with a paint of its own (it is seen through); everything else is the game's
  `paint`. The marks (`rings`, `arrows`) are drawn from `session.aim`. The display is a small `Hud` of the module's
  own (styles `hd-…`, injected with it), as the board game's.
- **Not done**: beasts one tames and keeps, missions, a place to see those one has ridden — what its model has
  around the ride itself; several canyons; anything for one finger alone on a phone (it is the stick and the
  arrow, as before).

### The Rusty Herd, nearer its model (the owner's word 8: "we are MUCH too far from the real game, make something more similar, 1:1")

**What "1:1" may be, and may not.** A game of the same kind, played the same way, is ours to make; a copy of a
game that exists — its name, its animals as they are drawn, its pictures, its zoo — is not (the rule of this
repository, and of whoever writes its code). So the way it is PLAYED went nearer, and the owner is told so plainly:

- **One finger** (`Herd.js`, the session: a pointer on the view). Held, it is one's grip; its slide steers; let go,
  and one leaps; down again, it steers the fall. The stick and the pads of the game are put away while one rides.
  The keys are as they were; the mouse alone does what the finger does.
- **A lasso**: a loop of rope turns over the rider's head, and flies ahead, in a leap, to the back one comes down on
  (two small pools, `lasso` and `rope`: drawn where the rules' `aimOf` says).
- **Taming** (`rules.js`: `HERD.tame`, `HERD.tamed`, `st.tamed`, `st.tame`, `st.gentle`): on a beast of a sort one
  has not, a heart fills — six tenths of its patience —, then it is tamed (the event `tamed`), joins the stable
  (`STABLE`: twelve sorts; a bit each, kept in the browser under `mmf.herd.stable`), and a sort one has bears one
  a quarter longer — from the next beast of it one gets on (changing a beast's patience under its rider moved the
  moment it bucks: the check on bucking caught it).
- **Gilded beasts** (`beastOf`: `rare`, from a hash — the herd's own dice are not thrown once more, so every
  canyon is the herd it was): none in the first 250 m, then about one in fourteen; gold, and a sort of their own
  in the stable.
- **Not done, of its model's kind**: a place to walk among one's tamed beasts; beasts with an errand each
  (missions), coins, things to buy; riding in the air or in the water; a tall phone picture with the camera high
  over the herd (it is behind the rider's shoulder here, as the owner's first complaint asked). The canyon is the
  owner's own word, and stays.

## 4. Wet Paint (`paint`), on our terrain (the owner's word 8)

It was a round deck far out at sea, its cover made anew from the number of each match, hidden until one played.
It is now **a field roped off on a meadow of the valley** — `PAINT.at`: the sloping meadow north of the golf, 27 m
to its rope, the arch on its south side —, **there for everybody once its switch is on**.

- **How the place was found**: a scratch survey in a browser (every extra built, so that what stands in the world
  is known) over the walkable ground, for a round of thirty metres: gentle, clear of the collision the world
  already has, of ponds (`depthAt` — the first place it found was the Great Pond: the bed of a pond is ground too,
  to `heightAt`), of streams and of paths. Its north-west edge runs a few metres past the bounds a visitor walks
  in, up the foot of the mountain: those who play are inside the rope, and are set back at the arch when they
  leave. One tree of the world stands a metre outside the rope on the east side.
- **`rules.js`**: `coverOf()` lays the cover once (a fixed seed): the container in the middle, then six parts
  alike a sixth of a turn apart, eight pieces each (`KINDS`: tree ×2, sheet, quad, drums, bush, crates, tyres —
  a sheet and the container are three circles in a row). Bases at a sixth of a turn, then shared between the
  teams: two teams stand across the slope (as high as each other), three cannot. `makeYard(n, ground)` is given
  the ground and keeps it (`yard.h`); balls, bodies and cover all stand on it. There is no fence any more: a ball
  that flies over the rope is spent. `wayRound` takes a bot round what stands between two ends of a leg (the
  first version slid them along the cover: they jumped three metres at a time round the container — the check on
  their pace caught it). `duelsOf(yard, slot)` is the bots' own fight: who fires at whom, when, and whether it
  hits, from the match, the slot and the two bots alone.
- **`Paint.js`**: the field (rope, cover, flags) is built once and always shown; `fieldOf(n)` keeps what a match
  adds (who of the bots is out, the balls, the paint) and is washed when the match changes; `update` runs the
  bots and their fight for whoever is within 170 m, played or not — a passer-by sees the match; the bots are
  `Character`s of the game's own maker (made when first seen). The session reads the same field. A page that
  plays tells the bots it painted itself (`told`); the bots' own fight is played by every page from the clock,
  and counted for its team (`F.duel`) — two pages can differ by a point for a moment when somebody joins.
- **What is written over the picture** (`wp-…`, its styles in the module): the count of each team and the clock,
  one's twelve balls and the reload, the word in the middle (the wait, "Painted! Back in 3", who won), who
  painted whom, a cross on the sight for a hit, the edge of the screen in the paint one wears.
- **Not done**: crouching behind the low pieces; a flag to capture, or a place to hold (the count is still who
  painted whom); the trees of the world outside the rope are not cover for a ball; a marker in the robots' hands;
  the splashes are flat rounds that do not lie along the slope.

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

**2026-12-22, first shipment — Robot Empire.** `8bf6e81` on the work branch and on production; *Deploy to
Cloudflare* and *Workers Builds* succeeded (the second *Workers Builds* check of the commit, which fails within
seconds, is the work branch's: `CLAUDE.md`). Its switch is off as delivered: the owner switches it on in
`/admin` (*Robot Empire*). **Tested** before the commit, on the working folder: the game opened in a browser and
its first turns played with the pointer by a scratch script that takes pictures — a computer (1280 × 720), a
phone held upright (390 × 780, touch) —: the first page, the rules, the seven empires, one's home chosen, robots
raised, a neighbour attacked (the sheet, its slider, the report), a land one cannot reach, a turn ended, the
others playing, galleons choosing a shore, a landing, the whole world, a dozen turns on, leaving and the conquest
kept. **In a fresh clone of the commit**: `node tools/empire-test.mjs` (49), `lands-test` (34), `lands-table-test`
(24), `paint-test` (23), `npm test` (358), `npm run test:cf` (271), `npm run test:update` (16), the build,
`node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs empire lands` (23:
the game's own player takes the world in fifty seasons, and its score is on its board), `empire-two-test` (20),
`lands-two-test` (21), `npm run test:shop` (46), `crowd-test` (11), `sponsors-switch-test` (17) — all passed.

**2026-12-22, second shipment — Higher Ground done again** (and two small touches to Robot Empire's screen: the
map is painted less finely on very large screens, and a key pressed later no longer presses the last button
again). `7a50679`. Its switch is off as delivered (`/admin`, *Higher Ground*). **Tested** before the commit, on
the working folder: a scratch script that plays it with the pointer and takes pictures — a computer, a phone
held upright with touch —: the table made up, a robot chosen, a green square, an orange square, the step taken
back, the robot's answer, a game to its end, the sheet of rules, a robot seen from near (the robe, the drape, the
wreath). It is that script which showed that a robot's head took the tap meant for the square behind it — hence
"the nearest thing that may be chosen". **In a fresh clone of the commit**: `node tools/high-test.mjs` (23),
`empire-test` (49), `npm test` (358), the build, `node tools/smoke.mjs`, `extras-test` (15), `extras-once-test`
(10), `node tools/play-test.mjs high empire` (23), `node tools/games-two-test.mjs high` (6: two browsers at one
table, the turns of one page played by the other to the end), `empire-two-test` (20) — all passed.

**2026-12-22, third shipment — Robot Empire's map again** (the owner's word 6: the mountains on the borders,
"five times more beautiful", flags). `94fdbef`. Nothing of the rules changed, nor the numbers of the lands: a
conquest kept in a browser goes on. **Tested** before the commit, on the working folder: the scratch script that
plays the first turns with the pointer and takes pictures — a computer (1280 × 720), a phone held upright
(390 × 780, touch) —, its pictures looked at one by one: the first page and its seven flags, the seven empires
to choose from, one's home (the peaks along the borders that are shut and nowhere else, the names of the ranges,
the flags over the capitals, the plates, the badges), a neighbour attacked (the sheet, the report), galleons
choosing a shore, the whole world, the sheet that says who holds what, a dozen turns on; and the arch and the
table in the meadow. It is those pictures that showed a badge over the number of a plate (badges now go where
nothing is written) and one's own small lands without a plate (it is set beside them, on a line). The same script
measured what painting the map costs (see *How the map is painted*). **In a fresh clone of the commit**:
`node tools/empire-test.mjs` (51: two more — the mountains on the borders they shut, each under its name; a flag
for each empire and a wash no neighbour shares), `npm test` (358), the build, `node tools/smoke.mjs`,
`extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs empire` (13), `empire-two-test` (20) — all
passed. **Not tested**: what was not before (a person's hands, the live site, a real phone, a table of more than
two) — and how smooth the new map is on a real, slow phone: only its cost in a browser without a graphics card
was measured.

**2026-12-22, fourth shipment — World in Pieces taken out** (the owner's word 7). `fac503a`, online (*Deploy to
Cloudflare* and *Workers Builds* succeeded). **In a fresh clone of the commit**: `node tools/empire-test.mjs` (51),
`empire-table-test` (24: the table's checks, played with Robot Empire's rules), `paint-test` (23), `npm test`
(358), `npm run test:cf` (271), the build, `node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10),
`node tools/play-test.mjs empire` (13), `empire-two-test` (20), `npm run test:shop` (46), `crowd-test` (11),
`sponsors-switch-test` (17), `node tools/games-two-test.mjs paint` (6: the numbers of the games on the wire have
not moved) — all passed. **Not checked**: whether a score or a sponsor's place of the old game sits in the
Worker's storage (it would stay there, unread; the game was off as delivered).

**2026-12-22, fifth shipment — Robot Empire, a first step towards "ten times better"** (the owner's word 7; what
the web says of the model, and what was taken from it: section 1). `a177c27`. Money is spent in spring only; the
militia of a free land beside one's own is bought over; three levels; the treasury's sheet in spring and the
rings of gold; "Next army"; the dispatches; the regions and a line a year for each empire in the sheet of who
holds what; the number that rides an arrow, bursts and figures on the map; sounds, a tune. **A conquest kept in
a browser before this goes on** (it is of the second level; what it spends, it now spends in spring). **Tested**
before the commit, on the working folder: the scratch script that plays with the pointer and takes pictures (a
computer) — the levels and the empires' "easy / fair / hard start", a militia bought over, "Next army" in
summer, the treasury's sheet, the dispatches, the sheet of who holds what after fourteen turns. It showed the
level one had not chosen yet taken for the first (a number read from nothing), a sheet of the treasury that
outlived its turn, and a graph flat at the foot of its frame: all three mended. Forty games of the seven empires
by themselves, before and after the rules of spring: the same winners (the two American ones), twenty-one years
a game. **In a fresh clone of the commit**: `node tools/empire-test.mjs` (55), `empire-table-test` (24),
`tunes-test` (191), `npm test` (358), the build, `node tools/smoke.mjs`, `extras-test` (15), `extras-once-test`
(10), `node tools/play-test.mjs empire` (13), `empire-two-test` (20: a level is chosen at the table, and both
pages play at it) — all passed. **Not tested**: the new screens on a phone-sized page; the tune by ear (only
that it is read and played by the checks' pretend sound engine); a person's hands.

**2026-12-22, sixth shipment — The Rusty Herd done again** (section 3). `2b4105f`, online (*Deploy to Cloudflare*
and *Workers Builds* succeeded). **Tested** before the commit, on the working folder: the scratch script that
rides it in a browser (its own rider at the reins, then nobody: a beast that bucks and throws) and takes pictures
(a computer). It showed dust that hid one's beast from behind (it is seen through now, low, and thrown to the
sides) and a camera too far back. **In a fresh clone of the commit**: `node tools/herd-test.mjs` (24),
`tunes-test` (192), `npm test` (358), the build, `node tools/smoke.mjs`, `extras-test` (15), `extras-once-test`
(10), `node tools/play-test.mjs herd` (13), `node tools/games-two-test.mjs herd` (4: two browsers in one herd) —
all passed. **Not tested**: a phone-sized page (the display moves up over the pads there: by its styles only); how
smooth so many beasts are on a slow phone (some 60 in sight, each kind one mesh); the tune by ear; a person's
hands.

**2026-12-22, seventh shipment — Higher Ground improved again** (the end of section 2). `30f71c3`. **Tested**
before the commit, on the working folder: the scratch script that plays it with the pointer and takes pictures (a
computer): the islet and the mosaic, the towers and their rings, the robots on their discs, the button of the
robot's level, a game to its end and the paper that falls. Its first pictures came out blank with white — the
paints were brought down — and cut the near row of the board off — the camera went back to where it was. **In a
fresh clone of the commit**: `node tools/high-test.mjs` (24), `tunes-test` (193), `npm test` (358), the build,
`node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs high` (13),
`node tools/games-two-test.mjs high` (6: two browsers at one table) — all passed. **Not tested**: a phone-sized
page with the new button; the tune by ear; a person's hands.

**2026-12-22, eighth shipment — Robot Empire's top bar on a phone.** `9b03ca9`, online (*Deploy to Cloudflare* and
*Workers Builds* succeeded). The scratch scenario, run on a phone-sized page with touch (390 by 780) for the first
time since the News button came, showed "Your turn" cut short beside it: on a narrow screen the season and the
year are now said in two words ("Spring 1") and the pips of the seasons are left out. The other new screens — the
spring sheet, the news, the standing with its graph, the card with the militia to buy — were looked at on that
page too, and fit. **In a fresh clone of the commit**: `node tools/empire-test.mjs` (55), `npm test` (358), the
build, `node tools/smoke.mjs`, `node tools/play-test.mjs empire` (13), `node tools/empire-two-test.mjs` (20) — all
passed. **Not tested**: a real phone.

**2026-12-22, ninth shipment — the rocks of The Rusty Herd.** The last pictures taken of it for the owner showed
a rock filling the middle of the picture as one rode by it: they were pillars four to six metres tall, and the
camera sits under four. A rock is now a boulder no taller than a beast and its rider, with a thin needle on it
that one sees from far over the backs (`Herd.js`: `this.rocks`); the rules did not change (a rock is as wide as
it was). `7b58927`, online (*Deploy to Cloudflare* and *Workers Builds* succeeded). **Tested**: the scratch script
that rides it and takes pictures (the herd ahead is seen over a rock one rides by); **in a fresh clone of the
commit**, `node tools/herd-test.mjs` (24), `npm test` (358), the build, `node tools/smoke.mjs`,
`node tools/play-test.mjs herd` (13), `node tools/games-two-test.mjs herd` (4) — all passed.

**2026-12-23, tenth shipment — Robot Empire: a season played by all at once, a land then a land, galleons seen
from far** (the owner's word 8; section 1, *All at once*). `9e07993`. **Tested** before the commit, on the working
folder: twenty games of the seven empires by themselves (a scratch loop: they all end); the scratch scenario that
plays it with the pointer and takes pictures, on a computer and on a phone-sized page with touch (a land, then a
neighbour: the sheet; then a land across the sea: the sheet, by galleon; two arrows; an order taken back from the
card; OK; the report; the sheet of spring with what winter did; the galleons' token at every zoom) — it showed the
flag of a report's line on a line of its own, put right. **In a fresh clone of the commit**:
`node tools/empire-test.mjs` (64), `node tools/empire-table-test.mjs` (26), `npm test` (358), the build,
`node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs empire` (13),
`node tools/empire-two-test.mjs` (21: two browsers at one table) — all passed. **Not tested**: a real phone; a
table of more than two browsers (three and four are in the table's test, without a browser); a person's hands —
above all whether the pace of a season, and what the empires of the game do at the same time as one, feel right.

**2026-12-23, eleventh shipment — Wet Paint on our terrain** (the owner's word 8; section 4). `b18cdb2`.
**Tested** before the commit, on the working folder: the scratch look at a round played by itself (pictures: the
meadow, the things of the oasis for cover, the robots, the display, "Painted! Back in 3"), a scratch look at the
field from where a visitor walks (the arch, the stand of the board, the rope, the cover), a scratch survey of the
ground that chose the place (it left out pond beds, paths and what stands there). **In a fresh clone of the
commit**: `node tools/paint-test.mjs` (27), `node tools/tunes-test.mjs` (194), `npm test` (358), the build,
`node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs paint` (13),
`node tools/games-two-test.mjs paint` (6: two browsers in one round) — all passed (the machine was restarted in
the middle: the last five were run again in the same clone). **Not tested**: a person's hands — the feel of the
aim with a real mouse and its lock, the key that reloads, a phone —, the tune by ear, more than two browsers.

**2026-12-23, twelfth shipment — The Rusty Herd, nearer its model in the way it is played** (the owner's word 8;
the end of section 3). `3d0e52e`. **Tested** before the commit, on the working folder: a scratch ride with the
mouse alone (held, slid, let go: 665 m, six leaps, five sorts tamed and kept in the browser) and one on a
phone-sized page with one finger (549 m, ten leaps; the stick and the pads put away), with pictures (the loop of
the lasso over the rider and flying to a back, the heart that fills, the stable, "Tamed") — they showed the stable
standing on the small map, and the keys' text filling a phone's screen: both put right. **In a fresh clone of the
commit**: `node tools/herd-test.mjs` (28), `npm test` (358), the build, `node tools/smoke.mjs`, `extras-test`
(15), `extras-once-test` (10), `node tools/play-test.mjs herd` (13), `node tools/games-two-test.mjs herd` (4: two
browsers in one herd) — all passed. **Not tested**: a real finger on a real phone (the hold and the let-go were
played by a script), whether letting go by mistake costs too many rides, a gilded beast met and tamed in the
running game (the rules' check tames none: it counts them), the eye of the owner on how near "nearer" is.

**2026-12-23, thirteenth shipment — Higher Ground in the valley** (the owner's word 8; the end of section 2).
`ca0ab91`. **Tested** before the commit, on the working folder: a scratch survey of the valley's ground, and
pictures of three places, that chose where it stands; a scratch look as one who walks by (the board's own game going
on, seen from the road, from the field, from the track's ramp) and then playing with the mouse, hovering before each
click (the robot of glass on a step, the storey of glass on a build, the line that says "storey 1 of 3", a square
somebody else could win on found and framed); a scratch walk (up the steps, against the mosaic, at the low side
from below, along the border, off the north edge). The play test found the player put back too far from the arch:
put right. **In a fresh clone of the commit**: `node tools/high-test.mjs` (32), `npm test` (358), the build,
`node tools/smoke.mjs`, `extras-test` (15), `extras-once-test` (10), `node tools/play-test.mjs high` (13),
`node tools/games-two-test.mjs high` (8: two browsers at one table to the end, then one of them standing by the
board — it sees the game the board plays by itself, then the other's table and the other at their side of it) — all
passed. **Not tested**: a person's hands and eyes on it; a phone (touch has no pointer to hover with: no preview
there); three browsers at a table and a fourth watching; a quad driven at the terrace, the fair's own robots walking
by it (their map is made again when the world changes: not looked at here); the core of glass on a tower of three
(the scratch game never came to seal one with the pointer over it — the rules' side of it is the storey's).

**All four things of the owner's word 8 are done and online.** **What waits for the owner's word**: whether Robot Empire is now what was meant — and whether allies are wanted
(section 1: the one large thing of the model that is not there); how the two other games are to be done again
(the lane-crossing, the ascent); and their own hands on all of it: nothing here was played by a person.

