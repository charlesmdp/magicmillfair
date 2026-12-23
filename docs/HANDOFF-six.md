# Six games and a switch for the sponsors — handoff

What the owner asked on 2026-12-21, where each thing stands, and how to go on. Read `CLAUDE.md` first (the rules
that are not to be bent), then this. The handoff before it, `docs/HANDOFF-five.md`, is finished: everything it
lists is online (`0f7c2a0`, 2026-12-09); its *To know* still says how an extra is wired and how a commit is tested.

## What was asked

The owner's message, in short (it was written in French; the games it names as models are not named here — each
of ours is an original in its genre, with its own name, look, levels and rules: `CLAUDE.md`, *no remake of an
existing game*):

1. **A switch to disable everything that is sponsor.**
2. **Six games** (the message says five and lists six), each playable by several:
   - a **large conquest game** on a planet, alone or with others, "a real big game, not a small one", perhaps played
     from high up for a wide view of the planet — "the BEST game of that kind", one or two good ideas of ours welcome;
   - an **ascent**: jumping from animal to animal and from tree to tree to the top — for several players;
   - a **life-size board game** of moving and building, "our own version and our own design", for 1, 2 or 3;
   - a **stampede** in a canyon, in real 3D — "you can surely dig a canyon in our mountains";
   - a **lane-crossing** game;
   - **paintball**, in 2 or 3 teams.
3. "Break nothing of what we have." Two places were suggested for more room (two screenshots): the wooded mountains
   west of the plain, between the meadow of the golf, the arena, the karts and the camp and The Lost Temple; and the
   wooded slope south of The Nuclear Cave. "Any idea is good."
4. **"Ship things as you go."** Each thing goes to production when it is done and tested, each game behind a switch
   of its own, off as delivered (the owner switches it on in `/admin`).

**The conquest game, as the owner detailed it later the same day** (keep to it):

- **The map**: 130 countries in 7 great regions. Holding a whole region pays a yearly bonus. The relief counts: some
  land borders are shut by mountains or lakes, which channels the moves or sends them by sea.
- **Empires that differ**: each has its own way to play, its strengths and weaknesses in battle; what troops are
  worth in attack and in defence depends on the nation and on the ground defended; where one starts (land-locked or
  on a coast, how many borders to hold) dictates how one grows.
- **Two kinds of forces**, bought with the budget conquests bring: **armies** (they hold and take countries, move
  from a country to a neighbour — never across a shut border —, and are raised in the capitals one holds) and
  **ships**. **Ships do not attack: they only carry troops** from a coast to any coast they can reach. **Armies and
  ships cost differently and are worth differently according to one's home country.**
- **The year has four seasons** (four turns); **the budget is paid every spring**. It also pays for **spying** (the
  exact forces of a country, before attacking it) and for **fortifying** (a fortified country takes many more troops
  to fall).
- No real-world place name, ever (`CLAUDE.md`): the planet, its regions and its 130 countries are invented.

## Where each thing stands

| # | Thing | Stands |
|---|---|---|
| 1 | The switch `sponsors` | **done, online** (`07f690f`) — see below |
| 2 | The lane-crossing game: **Look Both Ways** (`cross`) | **done, online** (`75376e0`), off as delivered — see below |
| 3 | The stampede in a canyon: **The Rusty Herd** (`herd`) | **done, online** (`75376e0`), off as delivered — see below — **done again on 2026-12-22** (`docs/HANDOFF-redo.md`, section 3): what is said of it below is of the first one |
| 4 | The ascent: **Up the Tall Tree** (`tree`) | **done, online** (`bc41a82`), off as delivered — see below |
| 5 | The life-size board game: **Higher Ground** (`high`) | **done, online** (`bc41a82`), off as delivered — see below |
| 6 | The conquest game: **World in Pieces** (`lands`) | **taken out on 2026-12-22 at the owner's word** (Robot Empire replaces it: `docs/HANDOFF-redo.md`) — it was done and online, off as delivered, alone (`bc41a82`) and at a table with others (`51258ed`, online with `394c652`); what follows of it is history |
| 7 | Paintball in teams: **Wet Paint** (`paint`) | **done, online** (`394c652`), off as delivered — see below |

The order above is the order of work: the shortest first, so that something ships early — and the conquest game
before the paintball: it is the one the owner wrote the most about.

## Decisions taken (and why)

- **The mountains are not reshaped, no canyon is dug in the baked ground.** The terrain is baked from `tools/data`,
  which git ignores and no sandbox has: nothing can be re-baked here. A game's stage is therefore **its own
  geometry** — as the arena's ring on piles, the raft's canyon on its headland, The Nuclear Cave under the ground,
  the lands of the RPG far out over the sea — and costs the valley nothing while nobody plays. Its **gate** (an
  arch, the board of scores) stands on ground that exists and can be walked, near where the owner pointed. This was
  said to the owner.
- **Each game is an extra with a gate** (`src/extras/plug.js`; `src/world/zones/games/gates.js` says the four files
  of a game): rules without a renderer and a player that plays by itself (`<id>/rules.js`), the view, `attach(app)`,
  a test without a browser (`tools/<id>-test.mjs`). Its switch goes in four places: `RELEASE`
  (`src/app/config.js`), `EXTRAS` (`src/extras/index.js`), `EXTRA` (`src/main.js`), `SWITCH`
  (`public/admin/admin.js`); its board in `server/scores.js` (`BOARDS`) and `src/main.js` (`LAB_GAMES`,
  `LAB_BOARD`, `GAME_NAMES`); its number on the wire at the **end** of `GAMES` in `src/extras/mates.js`.
- **Several players**: through `mates` — each browser tells its run and up to six numbers about three times a
  second to those within 160 m; those who share a run see each other's robots where they really are. A game with
  turns tells its last move with a number that only grows; nothing is kept by the server (no new Durable Object).
- **A stage stands within two kilometres of the middle of the island, each way.** The relay bounds where it says
  a visitor is (`cleanState` in `server/protocol.js`: x and z between -2000 and 2000). The first stages were six
  to nine kilometres out — as the lands of the RPG are —, and there every page put the others' robots at the edge
  of that bound, four kilometres from where they were: nobody saw anybody. Only two browsers show it
  (`node tools/games-two-test.mjs` did); the six stages now stand within the bound — the causeway and the canyon
  run north either side of the island, the tree and the platform to its north-west and north-east, the planet to
  its north, the yard to its south, 350 m and more between any two (the relay tells of those within 220 m) — and
  each game's own test checks it (`carried`, in `tools/lib/check.mjs`). From out there the island is a line on the
  horizon. **The lands of the RPG are further out than the bound** (`src/rpg/tables/territories.js`): two
  visitors in one of them are not seen where they are. Not touched here — it is the RPG's to decide.
- **The page the owner linked for the conquest game could not be read** (its host is outside what this sandbox may
  reach); the owner then wrote the rules out (above). Design from those.

## 1. The switch `sponsors` — done

`sponsors` in `RELEASE`, **on as delivered** (what exists does not vanish by itself); in `/admin`, *The sponsors*.
Off — at once, in every browser, without a refresh:

- **In the world** every drawing of a sponsor's place reads `sponsorBoards.on` (`Boards.js`): a panel is stripes and
  no word, whoever holds it; the board of five carries the fair's name; the board of the Trading Post lists the
  games (`Notices.js`: `drawAds`); the wall of thanks is bare rock (`ThanksWall.js`: `info.off`); the sign of the
  stand of the wheel names the wheel (`PierZone.js`: `sponsorSign`); the plank to the Trading Post loses its small
  word (`Signposts.js`: `under`).
- **In the page** (`src/main.js`): `sponsorsOn`, `sponsorsShut(id)` (never a plaque nor a village),
  `sponsorsRelease(on)` — called by `applyRelease` — marks every place to be painted again; `applySponsors` feeds
  them nobody; `placeActions` gives nothing; the Trading Post, the wall of thanks, the stand of the wheel, the roll
  of five offer nothing; `sponsorPitch` shows no card; the shop has no card for a panel; the link *Our sponsors* of
  the welcome is hidden (`[data-sponsors]`, `index.html`).
- **On the server**: `/api/checkout` refuses a sponsor's place (`server/shop.js`: "Sponsoring is closed for now.");
  `server/pages.js`: `/sponsors` is 404, the sitemap leaves out `/sponsors` and `/rules`, `/faq` leaves out its part
  about sponsors and the links; `/rules` stays (those who hold a place agreed to it). Those pages are kept an hour.
- **Nothing is lost**: what sponsors hold is kept and is back with the switch. **Not touched**: the plaques of the
  companions (`plaqueWall`), the sky villages (`sky`), the back office's lists. The booth of the Trading Post stays,
  with nothing to trade.

**Tested** in a fresh clone of `07f690f` (2026-12-21): the build, `node tools/sponsors-switch-test.mjs` (17 checks,
in the real game: on, off, on again; pictures in `tools/preview/sponsors-switch-*.png`), `npm test` (358),
`npm run test:cf` (271), `npm run test:update` (16), `node tools/smoke.mjs`, `node tools/sponsors-page-test.mjs`
(12), `node tools/extras-test.mjs` (15), `npm run test:shop` (46), `npm run test:walk` (70). `07f690f` is what went
to production; *Deploy to Cloudflare* and the check *Workers Builds* succeeded.

`node tools/crowd-test.mjs` failed one check of eleven there, twice — "the same one first" on the page of the
sponsors —, and not because of the switch: the test read the first name *on the face of the wall of thanks that
was showing*, and on a machine this slow the wall had turned to its second face (it turns every twelve seconds:
the name it read is the 29th of the hundred, the first of that face). The test now reads the first of the wall's
whole list (`thanks.list`); it has not been run again since.

## 2. Look Both Ways (`cross`) — done, online

The README has it in full (*Look Both Ways*, after *The Dash*). In short: an arch in the south-west corner of the
west meadow (`CROSS.gate`), and an endless causeway out at sea, east of the island (`CROSS.at`); five kinds of lanes
made from the seed of the start (`rules.js`: `makeCourse`, `rowAt`), everything on them a function of the clock
everybody shares; a sweeper behind; a spare battery. Files: `src/world/zones/games/cross/rules.js` (the rules, a
bot), `Cross.js` (the view: forty-six lanes drawn, pools of copies), `src/extras/cross.js`, `tools/cross-test.mjs`.
Registered in `RELEASE`, `EXTRAS`, `EXTRA`, `LAB_GAMES`, `LAB_BOARD`, `MAJOR_GAMES`/`MAJOR_BOARDS` (five sponsors'
places, as every game of the lab), `BOARDS` (scores and catalogue), `GAMES` of `mates.js`, `SWITCH` and
`GAME_SWITCHES` of `/admin`, `PLAY` of the regulars' scores, `SPECS` of `tools/play-test.mjs`.

## 3. The Rusty Herd (`herd`) — done, online

The README has it in full (*The Rusty Herd*). In short: an arch twelve metres from the other one (`HERD.gate`), a
canyon of its own far out west (`HERD.at`) that winds and never ends, rocks, a herd of four kinds of beasts made
from the seed of the start and the clock (`rules.js`: `makeCanyon`, `beastOf`, `beastAt`); one rides, steers,
leaps from back to back. Files: `src/world/zones/games/herd/rules.js`, `Herd.js`, `src/extras/herd.js`,
`tools/herd-test.mjs`; registered in the same places as `cross`.

**Both tested** in a fresh clone of `75376e0` (2026-12-21): the build, `node tools/cross-test.mjs` (30),
`node tools/herd-test.mjs` (20), `npm test` (358), `npm run test:cf` (271), `npm run test:update` (16),
`node tools/smoke.mjs`, `node tools/extras-test.mjs` (15), `node tools/play-test.mjs cross herd` (23: built with
their boards, played by their own players in the running game, their scores on their boards),
`node tools/crowd-test.mjs` (11: its one fragile check now reads the wall's whole list), `node tools/regulars-test.mjs`
(61), `npm run test:shop` (46). `75376e0` is what went to production; *Deploy to Cloudflare* and *Workers Builds*
succeeded. Two browsers in one run were tried later (`node tools/games-two-test.mjs`, fifth shipment) — and
showed that the stages stood too far out for the relay: see *Decisions taken*.

## 4. Up the Tall Tree (`tree`) — done, online

The README has it in full (*Up the Tall Tree*). In short: the third arch of the row (`TREE.gate`), a tree fifty-four
metres tall on an islet far out at sea (`TREE.at`); one climbs on a ring round its trunk (`u` along the ring, `y`
up), helped by a giraffe, toucans, sloths, monkeys and snakes, to the nest; a race to the top. Files:
`src/world/zones/games/tree/rules.js` (`makeTree`, `perchAt`, the climb, and a bot that tries each jump out before
it makes it: `lands`), `Tree.js`, `src/extras/tree.js`, `tools/tree-test.mjs`; registered in the same places as
`cross`.

## 5. Higher Ground (`high`) — done, online

The README has it in full (*Higher Ground*). In short: an arch on the grass south-west of the mouth of The Nuclear
Cave (`HIGH.gate` — the slope the owner pointed at is outside `BOUNDS`: the arch stands at its foot, where one may
walk), a board of twenty-one squares on a platform far out at sea (`HIGH.at`) — **both moved on 2026-12-23: the
board stands in the valley, its arch at its edge: `docs/HANDOFF-redo.md`, section 2** —; two builders each, a step then a
storey, a lid on a third storey, the spring once a game; one, two or three. Files:
`src/world/zones/games/high/rules.js` (the rules, `robotTurn`), `High.js` (the view, the cursor, who sits where, the
turns told between pages), `src/extras/high.js`, `tools/high-test.mjs`; registered in the same places as `cross`.
Played by two browsers since (`node tools/games-two-test.mjs`): one table, a whole game of turns told from page to
page, the same board and the same winner on both.

## 6. World in Pieces (`lands`) — alone and at a table

**Taken out on 2026-12-22** (the owner: "take the old conquest game on the globe out"). This section is kept as it
was written, for what it says of the table of orders, which Robot Empire kept (`empire/table.js`): the files it
names are in the history of the repository only (`f754c0d` is the last commit that has them).

The README has it in full (*World in Pieces*), and the owner's own rules are at the top of this file. In short:
`tools/lands-make.mjs` writes `planet.js` (a tracked file: 130 lands, seven regions, borders, shut borders, fords,
coasts, cities — from one seed; `--check` in the test); `globe.js` is the ball and which land each triangle is of;
`rules.js` is the game — `newGame`, `refuses` / `costOf` / `give` (the orders: raise, ship, fort, spy, march, sail,
end), `forecast`, `knows`, and `empireTurn`, the empire that plays by itself —; `Lands.js` is the planet seen from
above, its plates, the lists of what may be done (the interface's `hud.choose`), the conquest kept in the browser
(`mmf.lands.save`). Registered in the same places as `cross`; its arch at `WORLD.gate`, beside Higher Ground's.
Its lists are the interface's list to choose from, given two options for it (`hud.choose(title, lead, items,
{ rows, close })`: one row under the other, each saying all it has to say; what the closing button says) — the
lists that were there before are as they were. Nobody's lands wear a little of the colour of their region.

**Several at one planet** (step 2): `table.js` is the whole of it, without a renderer and without a network —
read its head first. In short: no server keeps a game; every page has the whole of it and plays the same orders
in the same order. An order of somebody who plays is two numbers and its place in the game (the count of orders
played before it), sent as a small message of a kind of its own (`presence.sendThing`, kind 6 — taken: 1 boats,
2 fishing, 3 arena, 4 galleons, 6 this, 9 toys, 15 mates; eight messages a second from one visitor at the most,
all kinds together: the game sends four at the most); the empires nobody plays are played by every page
(`empireTurn` is the same everywhere). What `mates` tells of a page (six numbers) says where it is: `[0, empire,
ticket, 1 if the table is one's own]` while a table is made up, `[1, empire, ticket, how far, what the world adds
up to, whose the empires are and when it began]` while it is played. From those: a table is offered to who asks
at the arch, the empires taken are not offered, whoever stays behind is told again what is missing, two worlds
that differ at the same place know it. **Time**: a turn lasts `TABLE.limit` seconds from the moment the last one
ended — the moment its player says, on the clock everybody shares, never the moment a page heard of it —; one's
own page gives no order after it; the others wait `TABLE.grace` more, then the game plays the turn; two in a row
and the empire is the game's. A page that is not looked at does not step, but its listener keeps what comes
(`onThing`): it catches up when it is looked at again. Checked by `node tools/lands-table-test.mjs` (pages on a
line that loses, delays and repeats) and `node tools/lands-two-test.mjs` (two browsers, the game's own server).

**What is left of it**:

1. Nobody joins a table that has begun. One could: take over an empire the game plays — it needs the whole world
   sent to the newcomer (some 650 numbers) and a moment every page agrees on (a spring).
2. Ideas of ours the owner said were welcome. Done: **winter** (an attack on ice or on mountains is worth a fifth
   less, but the Frost Guard's: `WORLD.winter` — the list of a march says so), one's own lands whose armies are
   rested glow a little on one's turn, and the list of a land says how much of its region one holds and what it
   yields whole. Not begun: a truce offered between two players; a capital that falls takes the empire's gold; a
   chronicle of what happened in the last years.
3. The planet's look: coasts are round (the ragged edge of `globe.js` is slight); terrain is only a shade.

## 7. Wet Paint (`paint`) — done, online

**(Moved on 2026-12-23, at the owner's word, from its deck out at sea to a meadow of the valley, among things of
the oasis — and its bots now fight each other: `docs/HANDOFF-redo.md`, section 4, says what stands. What follows
is the first one.)**

The README has it in full (*Wet Paint*). In short: an arch on the grass south-west of the mouth of The Nuclear
Cave, before the two others there (`PAINT.gate`: the spot first kept for it, further west, is on too steep a
bank); a round yard on a deck far out at sea (`PAINT.at`). `rules.js`: a match every three minutes on the shared
clock (`matchAt`), two teams in the even ones and three in the odd ones; the yard of a match from its number
(`makeYard`: round pieces of cover, the same for every team, turned round the middle; where each team comes back;
where its bots walk); `stepWalk`, `keepOut`; a ball (`launch`, `stepBall`, `aimAt`); `sees`; the bots (`botAt`: a
function of the match and of the clock, the same on every page; `botsOf`: they make up a team of three); and
`botInput`, the player that plays by itself. `Paint.js`: the yard, its pools of copies (cover, pads, rings, balls,
puddles, blobs, bots), the session — on foot, the camera over the shoulder from the camera of the walk
(`app.rig.yaw` / `pitch`), a click or the jump key fires. **Who decides what**: a ball is one small message
(`presence.sendThing`, kind 7: its number, where it left from, which way — a hundred times its direction, so that
the hundredth the relay keeps is enough —, its team); every page flies it; the page of who is hit says so in what
it tells of itself (`tell`: one's team and match, one's hits, how many times each team has painted one, the ball
that last did), and whoever fired that ball counts it. A bot one paints oneself is said in a message of the same
kind (`[-2, which, until when]`), and is out on every page. A team's count is read from what every page tells.
One session is one match: the score is told when it ends, and one is taken back to the arch. Registered in the
same places as `cross`.

**What could come next**: the bots fire only at the player of the page that draws them (the others see them turn,
not fire, at somebody else); bots never paint bots; a marker in the robots' hands (the toys of
`src/extras/weapons.js` bend an arm onto a grip: the same could be done here).

## Where the last session stopped

(Written at each shipment: what is online, what was tested where, what waits.)

**2026-12-21, third shipment** — Up the Tall Tree, Higher Ground and the first step of World in Pieces, each
behind its switch, off. Before the commit: their rules' tests (21, 22 and 33 checks), and each seen in the running
game, played by its own player (`session.auto`), with no error on the page: the tree climbed to its nest in under
a minute; the board game's turns going round between the player and the robot; the planet turning under the
camera, its lands changing hands, its plates saying what is known. Two things that only a browser showed were put
right there: the board game stayed at "the table is made up" (its phase was never set to the first turn), and the
plates of the planet were sized from the camera as the walk had left it, not as the game places it (they are now
placed by the session's own `camera`). **Tested** in a fresh clone of `bc41a82`: `node tools/tree-test.mjs` (21),
`node tools/high-test.mjs` (22), `node tools/lands-test.mjs` (33), `npm test` (358), `npm run test:cf` (271),
`npm run test:update` (16), the build, `node tools/smoke.mjs`, `node tools/extras-test.mjs` (15),
`node tools/play-test.mjs tree high lands` (33: each built with its board, played by its own player in the running
game, its score on its board), `node tools/regulars-test.mjs` (61), `npm run test:shop` (46),
`node tools/village-test.mjs` (10: the list to choose from, which the planet's lists share, is as it was).
`bc41a82` is what went to production; *Deploy to Cloudflare* and *Workers Builds* succeeded.

**2026-12-21, fourth shipment** — World in Pieces at a table (section 6). Before the commit:
`node tools/lands-table-test.mjs` (24 checks, without a browser) and `node tools/lands-two-test.mjs` — two browsers
in one room of the game as built, on the game's own server, the lists clicked and the key pressed as a visitor
does: a table opened and joined, the same planet begun at the same moment, a turn timed alike on both pages, an
army raised and a battle fought on one page and found on the other, the turn passed, the empires of the game
played by each page with the two planets adding up alike, and one who leaves told to the other (21 checks). One
thing only two browsers showed, and it is put right: **from the arch one hears nothing of the planet** — the relay
hands a game's messages on to those within 160 m of who sends them —, so the tables others have open are known
only once one is up there: the first list comes a moment after one arrives, and is shown anew if a table is
opened or is gone while it is up.

**2026-12-21, fifth shipment** — Wet Paint (section 7), and the five games other than the planet played by two
browsers. Before the commit: `node tools/paint-test.mjs` (23 checks), the yard seen in the running game played by
its own player (a match joined while it was on, bots painted, painted by a bot and back at the base, the match
over and the player back at the arch — no error on the page), `node tools/play-test.mjs paint`, and
`node tools/games-two-test.mjs`: Alice and Bob, two browsers in one room on the game's own server, each game
played by its own player on both pages — the three races (the same start, each in the other's run, each seen
where the other's page has them), the board game (one table, the turns of one page played by the other to the
end: the same board, the same winner, no robot standing in), the paintball (one match, two teams, balls, bots and
hits from page to page). It is that test which showed that the stages stood too far out for the relay (*Decisions
taken*): they were moved, and it passed.

**Tested** in a fresh clone of `394c652`, which carries the fourth and the fifth shipments: the seven tests without
a browser (`cross` 31, `herd` 21, `tree` 21, `high` 22, `lands` 34, `lands-table` 24, `paint` 23), `npm test` (358),
`npm run test:cf` (271), `npm run test:update` (16), the build, `node tools/smoke.mjs`,
`node tools/extras-test.mjs` (15), `node tools/play-test.mjs cross herd tree high lands paint` (63),
`node tools/lands-two-test.mjs` (21), `node tools/games-two-test.mjs` (12), `npm run test:shop` (46),
`node tools/crowd-test.mjs` (11), `node tools/village-test.mjs` (10). `node tools/regulars-test.mjs` failed one
check of sixty-one in that chain — "one of them follows her there — one, never a band": two had been led by the
second try — and passed (61) when run again alone in the same clone: after an hour of browsers on this machine,
the one asked at the first try had not yet set off when the test tried again. Nothing of the regulars was touched.
`394c652` is what went to production; *Deploy to Cloudflare* and *Workers Builds* succeeded.

**2026-12-21, sixth shipment** — small things for whoever plays with their own hands; nothing of the rules
changes. On the planet: the chances of a battle are said as a range when what stands in a land is only known
roughly (`chances`, in the lists of `Lands.js`: between the least and the most the word allows), the forts of a
land beside one's own are on its plate, and a word says how to play the first time one's turn comes. In the yard:
one comes in looking level, across it, not down at one's feet as the camera of the walk does. Before the commit,
on the working folder: the three tests without a browser (34, 24, 23), `node tools/play-test.mjs lands paint`
(23), `node tools/lands-two-test.mjs` (21), `node tools/games-two-test.mjs paint` (6), `node tools/smoke.mjs`.
In a fresh clone of that commit (`d27c3fc`) everything passed but the paintball of the two browsers (two checks
of nine): Alice and Bob had walked into a match that was nearly over, and it ended before they met — matches go
by the clock, and the test did not mind the time. The commit after it puts that right: the test has them come as
a match ends, so that they play the whole of the next; and whoever comes with less than thirty seconds of a match
left waits for the next (`PAINT.short`; it was twenty: half a minute is hardly a match, and the game's own player
could have come out of one with nothing painted — no score, and a check of `play-test` that depends on the time).
**Tested** in a fresh clone — of `d27c3fc`: `node tools/lands-test.mjs` (34), `node tools/lands-table-test.mjs`
(24), `node tools/paint-test.mjs` (23), `npm test` (358), `npm run test:update` (16), the build,
`node tools/smoke.mjs`, `node tools/extras-test.mjs` (15), `node tools/play-test.mjs lands paint` (23),
`node tools/lands-two-test.mjs` (21); of `7ff2c49`, which touches the paintball alone: `node tools/paint-test.mjs`
(23), the build, `node tools/smoke.mjs`, `node tools/play-test.mjs paint lands` (23),
`node tools/games-two-test.mjs paint high` (9: a whole match this time). `7ff2c49` is what went to production;
*Deploy to Cloudflare* and *Workers Builds* succeeded.

**Not tried**: a person's hands on the keys (the games' own players and their rules' tests did the playing) —
above all the aim of the paintball with a real mouse or a finger, and the lists of the planet under a real
thumb —, and the live site (only whether the deploy succeeded can be read from here).

**What waits**: nothing of what was asked on 2026-12-21. The owner switches each game on in `/admin` when it is
time (`cross`, `herd`, `tree`, `high`, `lands`, `paint`; `sponsors` is on as delivered). What could come next is
said at the end of sections 6 and 7.
