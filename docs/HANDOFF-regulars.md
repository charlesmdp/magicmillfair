# The regulars made to ring true, and a quad in the Game Pass — where it stands

Work on the branch `claude/optimistic-ritchie-xi2mys`. **Nothing of it is online**: it changes the main game and
what is sold, so it goes to production only once tested, and with the owner's word. It is written, the test of the
regulars is rewritten for the new rules and passes, the words are written (README, `/faq`, the legal page). **Left:
the other tests the change touches, a look in a browser, publishing** — see *What is left*.

## What the owner asked (2026-12-06)

1. The regulars are too plainly robots: their number should go **between 10 and 110**, and be set from `/admin`.
2. **Names that change**, so that nobody thinks "I have seen this one for ten days".
3. They **play the games and make scores** — nothing incredible.
4. Now and then **one of them follows a player** to a game (never a band of three): somebody goes to Quadmania, one
   goes too.
5. **The quad in the Game Pass** — the quad a secret chat word gives (that word is written nowhere: keep it so).

## What is written

| | Where | How |
|---|---|---|
| 1 | `src/net/RegularCast.js` (new), `src/net/Regulars.js` | 190 places a room; `tide(t)` says how full the valley is at an hour (UTC: few before dawn, most of an evening, some days more); `isThere()` lets a visit in while its number is under the hour's share, decided at the turn of a chapter. Counted over ten days: 5 to 117 with the delivered 10 and 110 (give or take a few is expected) |
| 1 | `src/app/config.js`, `public/admin/admin.js`, `admin.css`, `src/main.js` | two numbers among the switches — `regularsLeast`, `regularsMost` (`RELEASE_NUMBERS`: whole, 0 to 120) —, a number field for each on `/admin`, `regulars.tune()` |
| 2 | `RegularCast.js`: `personOf`, `nameOf` | who has a place changes with every visit; four visits in ten are of somebody who comes back, for four days at the most; the words of the names change places every four days and a plain one is worn one era in four. No two alike at once (but "Visitor NN"), all pass `nameOk`. Ten days: about 5,600 names, 4,500 of them seen one day only, none more than six |
| 3 | `src/net/RegularScores.js` (new), `src/net/Scores.js` (`setMixer`, `boardsAgain`), `src/main.js` (`retellBoards`) | switch `regularScores`, **off as delivered**. Lines worked out by each page, never sent to the server; six of a list's ten at the most; a guest name on the list of the day only; never within a tenth of a game's best bot. A player's place is counted with them. A line in the chat when whoever scored is in the room |
| 4 | `Regulars.js`: `_leads`, `_atWhat`, `_send`, `_on`, `planChapter(…, lead, span)` | switch `regularsFollow`, **off as delivered**. One follower a visitor, 45 % of the time, eight minutes apart, two errands a page at the most; taken up three seconds on from where the robot stands |
| 5 | `server/items.js`, `src/main.js` (`rideQuad`), `src/core/Input.js`, `src/ui/Hud.js`, `src/ui/styles.css` | a sixth line of the pass ("A quad of your own"); the `K` key, a button in the emotes, `/quad`; the banner of the pass is taller for the seventh tile |

## What was done after it was written

1. **`tools/regulars-test.mjs` is rewritten** (59 checks; `--rules` runs the first thirteen alone, without a
   browser, in a second). The rules are checked over ten days from a day set once — so nothing depends on the day
   the test is run —: the count as delivered and by the hour, two numbers set alike, a visitor more is one of them
   fewer, nobody comes or goes inside a chapter, the names, who comes back, what is worn, the scores, the owner's
   numbers. In the real game the test sets `regularsLeast` and `regularsMost` to 60 and compares each page with the
   rule for that very minute; it moves a page's clock to a morning, an evening and five days on; a visitor plays at
   a booth with the follow off, then on (`regulars.often = 100` so that every beginning is followed; the errand's
   plan is given the page's time at once: `errand()` — nothing hangs on how fast the machine draws); the boards
   are compared with `RegularScores.blend()` for a moment of the last three minutes.
2. **What the test found, and what was changed for it** (`src/net/Regulars.js`):
   - `_send` gave up when the nearest regular could not go (about to leave, on a seat…): it now tries the next
     nearest, within the same 150 m.
   - `this.often` (as delivered `FOLLOWS`, 45): how often a beginning is followed — a field, so that a tool can say
     otherwise.
   - **The middle of a counter is the visitor's.** One regular in three stood on the very spot a visitor plays a
     booth from — in the booths seen in first person, half a metre in front of the camera. They now stand two on
     either side of it (`[-2.1, -1.1, 1.1, 2.1][who.i % 4]`, from the middle itself), on their own rounds as when
     one follows somebody. The test holds it (*at a counter they stand on either side of its middle*).
   - Whether a visitor is followed (the draw of 45 in a hundred) and what the follower does there are now drawn
     from the visitor's number in the room and the ten minutes — the same in every page; before, a page drew for
     itself under its own "0". Which one goes, and at what second, is still each page's.
3. **The words**: the README (*The regulars* rewritten for the new rules, the row of the test in *Tools*, the Game
   Pass with its quad, *Controls*: `K`), `src/app/faq.js` (*Who are the other robots?*: some of the scores on the
   boards may be theirs; one fewer for each visitor) and `src/app/legal.js` (the same in a few words; `updated`
   moved to the day it was written — set it to the day it goes online).

## What is left, in this order

1. **Run the other tests the change touches** — one browser test at a time, in a fresh clone of the commit (below):
   `node tools/shop-test.mjs` (updated for seven tiles, **not run yet**: the banner's new height is a guess — it
   keeps `tools/preview/shop-pass-banner.png` and `shop-pass-banner-phone.png`), `node tools/smoke.mjs`,
   `npm run test:cf`, `npm run test:update` (the back office: it keeps `tools/preview/admin-releases.png`, where
   the two numbers and the two new switches are to be seen).
   Passed in the working folder on 2026-12-06, on the code as it is committed: `node tools/regulars-test.mjs`
   (59/59), `npm test` (357/357), `node tools/scores-test.mjs` (17/17), `node tools/offers-test.mjs` (16/16).
2. **Look at the pictures** those tests keep (`tools/preview/`, ignored by git): the two numbers and the two new
   switches on `/admin`; the pass in the shop on a computer and on a phone; `tools/preview/regulars/board.png` (a
   booth's board with the scores switch on) and `follow.png` (the one who followed a visitor, beside her at the
   counter). A follow to the quads is checked by its plan (it runs to the paddock and rides one to three whole
   laps), not by a picture.
3. **Publish**: a fresh clone of the commit, the tests there, then the owner's word — this is not covered by the
   standing word on the RPG. Then merge into the production branch and look at the outcome of the deploy.

   ```
   git clone -q . /tmp/fresh && ln -s "$PWD/node_modules" /tmp/fresh/node_modules
   cd /tmp/fresh && npx vite build && npm test && node tools/regulars-test.mjs
   ```

## To know

- **Give or take a few.** With the delivered 10 and 110 the count went from 3 to 127 over ten days, and was between
  10 and 110 nine times in ten (under 10: 4 % of the time; over 110: 3 %). A visit is in the room while its number
  is under the hour's share of the places: that is what lets everybody come and go at the turn of a chapter. Should
  the owner want the two numbers held to the unit, the rule to change is `isThere` (`src/net/RegularCast.js`).
- Scores of theirs begin on `FIRST_DAY` (`RegularScores.js`: 1 December 2026); the figures per board (`PLAY`) are a
  first guess from each game's rules. **A board at a booth shows the first five lines of each list**: with the
  switch on and few visitors' scores, all five may be theirs — a visitor's score is on it once it beats them
  (theirs are modest: see `PLAY`). When a score of theirs comes onto the list of the day and whoever made it is in
  the room, the chat says so as it does of a visitor's, and a visitor it has just passed is told (*… just beat your
  score at …!*) — the one who made it is somewhere in the valley then, not always at that game.
- A remote visitor's game is read from how it stands (`_atWhat`); one's own is said by the page (`regulars.self`).
  Two pages may not agree to the second on who follows; a page that draws few of them (a telephone) may see nobody
  go. A page that has not worked the errand's plan out within three seconds gives it up, and does not follow that
  visitor for eight minutes (on the test's machine a plan takes 15 to 40 ms of the page's time).
- **The quad of the pass has no owner's switch**: it is a line of what is sold, and comes with the publication. On
  the other pages, whoever rides one within 170 m of the paddock is read as racing (`_atWhat`), and may be followed
  to the race.
- Peer ids are still one a place (`FIRST_ID + i`): a place's next visitor has the same id and another name.
