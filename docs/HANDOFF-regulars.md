# The regulars made to ring true, and a quad in the Game Pass — where it stands

Work of the branch `claude/optimistic-ritchie-xi2mys`, **sent to production on 2026-12-07 with the owner's word**
("go, publie") — commit `0347a1d`, which Cloudflare built and deployed within the minute (its check *Workers
Builds*: success; the site itself cannot be looked at from a sandbox). It is written, the words are written (README, `/faq`, the legal page), and every test the change
touches passed in fresh clones of its commits (*What was done after it was written*, 9) — they found five things
first, which were put right (4 to 8). **Left: what is the owner's** — two switches on `/admin` to try, three
questions asked — see *What is left*.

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
| 1 | `src/net/RegularCast.js` (new), `src/net/Regulars.js` | 190 places a room; `tide(t)` says how full the valley is at an hour (UTC: few before dawn, most of an evening, some days more); `isThere()` lets a visit in while its number is under the hour's share, decided at the turn of a chapter. Counted over ten days: 3 to 127 with the delivered 10 and 110 (give or take a few is expected: see *To know*) |
| 1 | `src/app/config.js`, `public/admin/admin.js`, `admin.css`, `src/main.js` | two numbers among the switches — `regularsLeast`, `regularsMost` (`RELEASE_NUMBERS`: whole, 0 to 120) —, a number field for each on `/admin`, `regulars.tune()` |
| 2 | `RegularCast.js`: `personOf`, `nameOf` | who has a place changes with every visit; four visits in ten are of somebody who comes back, for four days at the most; the words of the names change places every four days and a plain one is worn one era in four. No two alike at once (but "Visitor NN"), all pass `nameOk`. Ten days (`--rules` prints it): about 8,300 names, four in five of them seen on one day only, none on more than six |
| 3 | `src/net/RegularScores.js` (new), `src/net/Scores.js` (`setMixer`, `boardsAgain`), `src/main.js` (`retellBoards`) | switch `regularScores`, **off as delivered**. Lines worked out by each page, never sent to the server; six of a list's ten at the most; a guest name on the list of the day only; never within a tenth of a game's best bot. A player's place is counted with them. A line in the chat when whoever scored is in the room |
| 4 | `Regulars.js`: `_leads`, `_atWhat`, `_send`, `_on`, `planChapter(…, lead, span)` | switch `regularsFollow`, **off as delivered**. One follower a visitor, 45 % of the time, eight minutes apart, two errands a page at the most; taken up three seconds on from where the robot stands |
| 5 | `server/items.js`, `src/main.js` (`rideQuad`), `src/core/Input.js`, `src/ui/Hud.js`, `src/ui/styles.css` | a sixth line of the pass ("A quad of your own"); the `K` key, a button in the emotes, `/quad`; the banner of the pass is taller for the seventh tile; the card that offers the pass holds six tiles and the plea in a small window |

## What was done after it was written

1. **`tools/regulars-test.mjs` is rewritten** (61 checks; `--rules` runs the first thirteen alone, without a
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
   boards may be theirs; one fewer for each visitor) and `src/app/legal.js` (the same in a few words; `updated`:
   7 December 2026, the day it went online).
4. **The card that offers the Game Pass** (`src/ui/styles.css`). `node tools/shop-test.mjs`, run for the first time
   on this work, failed one check of 44: with a sixth line the card no longer fitted a window 560 pixels high (the
   button under the fold). The plea is now said in one line under the six tiles, a phone held sideways has the
   tiles three by three, and a small window (or a small telephone held upright) gets the card a little tighter.
   Measured with the game's stylesheet on sixteen sizes of screen against the card that was online before, which
   had a line fewer: it fits wherever that one fitted, and where neither fits it has less to scroll (a phone held
   sideways, 844 by 390: 31 pixels, 47 before).
5. **One place in five on the line of the race could not be walked to** (`src/net/Regulars.js`, `planChapter`). The
   regulars' test, run in a fresh clone, failed where one of them is sent to the quads: it ran to the paddock and
   did not ride. Each has one of five places on the line; the straight walk from the mat to the fourth goes into a
   post of the arch, with its tyres beside it, and stops there — so the ride was left out, on their own rounds too
   (it was so in the version online before this one, where it did not show: whoever did not ride went on to
   something else; and the test had passed four times, the nearest regular having had another place each time).
   Measured in the game:
   of 295 sent there after a visitor, 61 did not ride, 59 of them of that place. They now walk from the middle of
   the mat onto the track, abreast of it, then along the track to their place; and **one who is sent after a
   visitor and cannot play — no way to where the game is played from, or no time left for it once there — does not
   go** (its plan is `null`, as when there is no time to get there). The test asks every free regular near the
   paddock, without sending it, and holds that each place rides (*whichever of the five places on the line…*: the
   sixtieth check).
6. **A check of the regulars' test that was wrong one run in seven.** *The tab looked at again after a quarter of
   an hour* held the head count against what it was before the clock was moved: another draw — worked out from
   the rule, more than eight off 14 % of the time with the two numbers alike (21 at the most). Each count recorded
   is now held against what the rule says for its own minute (two off at the most). The other checks that read the
   hour of the run were worked out from the rule over 1,500 days: they hold on every one of them.
7. **A way asked of the map in one go spoiled the plan in hand** (`src/net/Regulars.js`, `Nav.search`). About one
   run of the regulars' test in seven ended with an error said by a page: `[regulars] RangeError: Invalid array
   length`. The plans are worked out a little at a time (`search`, a generator: it gives the hand back every 2,500
   cells); the test asks the map for two ways in one go (`route`) to hold one against the other; both write in the
   same tables of the map. A plan that had given the hand back in the middle of a search found the other's steps
   in them, followed them back round and round, and threw two seconds later (that plan was then counted as one
   without a way). Brought about again with the game's own map: of two searches so interrupted, two threw that
   very error. **The game never does it** — its plans are worked out one at a time, and nothing but the test calls
   `route()` —: nothing of it ever showed online. A search that takes the hand again after another was made now
   begins again (188 of 188 so interrupted came out as they do alone), and the test holds it (*a way asked of the
   map in one go while another is being found…*: the sixty-first check — it throws without the change).
8. **The quad of the pass has its checks — and was anybody's for a moment** (`tools/shop-test.mjs`: 46 checks;
   `src/main.js`, `rideQuad`). Nothing held it. With the pass: `K` puts one on a quad where one stands and says how
   to get off, `K` again takes one off, `/quad` in the chat and the button in the emotes do the same; once the
   subscription has ended there is no button, and `K` says that a quad of one's own comes with the Game Pass.
   Writing them showed a hole: until the server has said what is theirs — the first moment of a visit —
   `shop.hasPass` is true of everybody (nothing is known to be sold yet), and `K` gave a quad to whoever pressed
   it then. `rideQuad` now waits for `shopKnown`, as the sizes and the weather of the pass do; the test opens the
   page with the shop's answer held back, presses `K`, and lets the answer through (*in the first moment of a
   visit…*). It keeps a picture of the quad too (`tools/preview/shop-pass-quad.png`).

9. **The tests, in fresh clones of the commits** (2026-12-07, one browser test at a time). Of `3d93f5c`: the build,
   `node tools/regulars-test.mjs` (61 of 61), `node tools/smoke.mjs`, `npm run test:update` (16), `npm test` (357),
   `npm run test:cf` (270), `node tools/scores-test.mjs` (17), `node tools/offers-test.mjs` (16). Of `a510541`,
   which differs from it by the shop's test alone: the build and `node tools/shop-test.mjs` (46 of 46). Of
   `9bd1f3e`, which adds to it the date of the legal page and words (this file, `CLAUDE.md`, a figure in the
   README): the build, `node tools/smoke.mjs`, `npm test` (357), `npm run test:cf` (270), the scores (17), the
   offers (16). What went to production is that commit and these lines about it.

## What is left

It is online; what is left is the owner's.

1. **To try it in the game.** Published, the regulars follow the new rules at once where the owner's switch has them
   on (their number by the hour, their names), the pass has its quad and its card six tiles. Their scores on the
   boards and their following a visitor wait for the two new switches on `/admin` (`regularScores`,
   `regularsFollow`), off as delivered. A test that passes says that it works, not that it rings true: that is the
   owner's to say. The pictures the tests keep (`tools/preview/`, ignored by git) were sent to the owner on
   2026-12-07: `admin-releases.png`, `shop-pass-banner.png`, `shop-pass-banner-phone.png`, `shop-pass-card.png`,
   `shop-pass-quad.png`, `regulars/board.png`, `regulars/follow.png`. A follow to the quads is checked by its plan
   (it runs to the paddock and rides one to three whole laps), not by a picture.
2. **Three questions asked of the owner on 2026-12-07, not answered when it was published** — propose, do not
   assume:
   - the count is "between 10 and 110, give or take a few" (3 to 127 over ten days): held to the unit? (`isThere`);
   - with the scores switch on, the five lines of a booth's board may all be theirs while few visitors have scored:
     is that wanted? (`RegularScores.js`);
   - three robots at a counter — the visitor, the one who followed, one who was there on its own round —: should
     nobody follow where one of them already plays? (`_send`).

To test it again — one browser test at a time, in a fresh clone of the commit:

```
git clone -q . /tmp/fresh && ln -s "$PWD/node_modules" /tmp/fresh/node_modules
cd /tmp/fresh && npx vite build && npm test && npm run test:cf && node tools/scores-test.mjs && node tools/offers-test.mjs
node tools/regulars-test.mjs   # twelve minutes without a graphics card
node tools/shop-test.mjs       # fourteen
node tools/smoke.mjs && npm run test:update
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
- **The quad of the pass has no owner's switch**: it is a line of what is sold, and came with the publication. On
  the other pages, whoever rides one within 170 m of the paddock is read as racing (`_atWhat`), and may be followed
  to the race.
- Peer ids are still one a place (`FIRST_ID + i`): a place's next visitor has the same id and another name.
- **A follower is one; those at the counter may be more.** The regulars play at the booths on their own rounds: a
  visitor who is followed there may find another of them at that counter already — three robots, one of them a
  follower (seen in a run of the test). Should the owner call that a band, `_send` is where to look: it could let
  nobody go where one of them already plays.
- **At a counter, the step to one's side of it is not looked at** (`planChapter`: what `walkOn` answers there is
  not read, as it is for the line of the race). Measured free at the ten booths and the four places of each; a
  booth added with something standing beside its counter would have one of them walk into it and play from there.
- `route()` — a way of the map found in one go — is called by the test alone; the game finds its ways a little at
  a time, one plan after the other (`_work`). Two searches given the hand in turn would each begin again for ever
  (point 7): whatever comes to ask the map for ways beside the plans is to ask in one go, or to wait its turn.
