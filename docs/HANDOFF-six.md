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
| 1 | The switch `sponsors` | **done** — see below |
| 2 | The lane-crossing game | not begun |
| 3 | The stampede in a canyon | not begun |
| 4 | The ascent | not begun |
| 5 | The life-size board game | not begun |
| 6 | Paintball in teams | not begun |
| 7 | The conquest game | not begun (the largest: last, in steps) |

The order above is the order of work: the shortest first, so that something ships early.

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

**Tested**: `node tools/sponsors-switch-test.mjs` (17 checks, in the real game: on, off, on again; pictures in
`tools/preview/sponsors-switch-*.png`); see *Where the last session stopped* for what was run on the commit.

## Where the last session stopped

(Written at each shipment: what is online, what was tested where, what waits.)
