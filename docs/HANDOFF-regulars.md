# The regulars made to ring true, and a quad in the Game Pass — where it stands

Work in progress on the branch `claude/optimistic-ritchie-xi2mys`. **Nothing of it is online**: it changes the main
game and what is sold, so it goes to production only once tested, and with the owner's word. The session that wrote
it ran out of usage before the tests: **the code is written and builds; no browser test has been run on it.**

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

## What is left, in this order

1. **`tools/regulars-test.mjs` must be rewritten where it holds the old rules** (about sixty, `TARGET`, the paid one
   in ten by number, `r.cast` as a fixed list — it is now a getter of who is in the room; the places are
   `r.slots`). Set `regularsLeast` and `regularsMost` to the same number through `/api/release` to have a count to
   hold. Add: the count follows the hour, names change, two pages agree, a follow, the scores on a board.
2. Run what the change touches: `npm test`, `node tools/scores-test.mjs`, `node tools/offers-test.mjs` (passes:
   16/16), `node tools/shop-test.mjs` (updated for seven tiles, **not run**: the banner's new height is a guess),
   `node tools/net-test.mjs`, `node tools/smoke.mjs`, `npm run test:cf`.
3. Look at it in a browser: `/admin` → Releases (the two numbers, the two new switches), a booth's board with the
   scores switch on, a follow to the quads, the pass in the shop on a computer and on a phone.
4. The words: the README (*The regulars*, the pass, *Controls*: `K`), `src/app/faq.js` and `src/app/legal.js` —
   they say the regulars "write nothing"; once their scores can be on the boards the game must still not say of a
   robot that it is a person: say there that some scores on the boards may be theirs.
5. Publish: fresh clone, the tests there, then the owner's word — this is not covered by the standing word on
   the RPG.

## To know

- Scores of theirs begin on `FIRST_DAY` (`RegularScores.js`: 1 December 2026); the figures per board (`PLAY`) are a
  first guess from each game's rules.
- A remote visitor's game is read from how it stands (`_atWhat`); one's own is said by the page (`regulars.self`).
  Two pages may not agree to the second on who follows.
- Peer ids are still one a place (`FIRST_ID + i`): a place's next visitor has the same id and another name.
