// Still Humming — the cave under the oasis — as an extra: plugged into the running game from outside, through what
// the game exposes (plug.js), so that the game without it is exactly the game as it was. Its switch: `under`
// (RELEASE in src/app/config.js), off as it is delivered; with it off nothing of it is loaded, built or shown.
//
// A side-view game of exploration in a great cave, one screen at a time, where the things one finds are the keys:
// spring legs, an umbrella, a head lamp… each opens ways that were shut. Its gate: Service Lift No. 3, an old red
// headframe on the bank by the valley path (−47, −17). Its rules, its rooms and its drawing:
// src/world/zones/games/under/ (rules.js, rooms.js, draw.js, dress.js, end.js, wire.js, overlay.js, Under.js, Watching.js,
// sound.js, score.js); its checks: tools/under-test.mjs. Built from the spec "Still Humming", step by step (its §17),
// all nine steps: the engine and the first rooms (A1 to A4, the spring legs); the watching — a drive-in screen by the
// lift that shows, live, whoever is down there; E at it: "Watch Alice", full screen; those down there at once see each
// other —; all eight abilities with the hazards on the shared clock, the search that proves the cave can be finished
// (search.js, run by the checks alone) and the cave's own bot; every region in its dress; the end — the switch one
// has not the heart to throw, the way up into the night over the valley, the express cages, ALICE LEFT IT ON! by the
// lift —; the map and its count page; the board of scores; the cave's own sounds and its tune.
import { plug } from './plug.js';
import { Under } from '../world/zones/games/under/Under.js';
import { SAVE_KEY, heatOf } from '../world/zones/games/under/rules.js';
import { WORDS, KEYS } from '../world/zones/games/under/rooms.js';

/** Builds the headframe and its cage by the valley path, and lets the robot go down. Returns the game. */
export function attach(app) {
  const under = new Under(app).build();
  app.world.bakeShadows?.(); // (the headframe was not there when the shadows of what never moves were drawn)
  const game = plug(app, under, {
    id: 'under', rules: { heatOf }, more: true, // (what its tune reads of a run: not the whole of the rules, which the build then trims)
    label: () => (hasSave() ? WORDS.back : WORDS.down),
    leave: WORDS.leave,
    left: WORDS.left,
    // (a phone by the game's judgement or the cave's own — its interface wears the class `touch` before any finger
    // has touched the view; the cave says its keys on its own screen: the line under the picture, the pads)
    keys: (touch) => (touch || under.overlay?.touch ? KEYS.phone : KEYS.computer),
    quietKeys: true,
  });
  // (at the screen — before the world's own actions, as plug's are: E "Watch Alice", L "Watch Bob"; while watching, E stops)
  app.world.actionSources.unshift(...under.watching.sources());
  app.under = under;
  return game;
}

/** Has this browser been down before (a save kept)? */
function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
