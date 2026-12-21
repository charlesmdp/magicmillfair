// World in Pieces as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Lands } from '../world/zones/games/lands/Lands.js';
import * as rules from '../world/zones/games/lands/rules.js';

const { WORLD } = rules;

/** Plants the arch on the grass of `app` (the game, once it runs) and hangs the planet far away, high over the sea. Returns it. */
export function attach(app) {
  const lands = new Lands(app.world);
  lands.app = app; // (its menus are the interface's lists; the mouse that turns the camera of the walk turns the planet)
  lands.build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
  return plug(app, lands, {
    id: 'lands', rules,
    // (the score is the seasons a conquest took: the fewer the better)
    label: () => `Play ${WORLD.name} — a planet of 130 lands to conquer, alone or at a table with others`,
    leave: 'Leave the planet', left: 'You have left the planet. A conquest played alone is kept: ask again to take it up.',
    quietKeys: true, // (a list opens as one arrives: its rules would lie over it — the small button and the H key show them)
    keys: (touch) => (touch
      ? 'Seven empires, 130 lands: hold 66 and the planet is yours · alone against the six others, or at a table: each who joins takes an empire, the game plays the rest · a year is four seasons, a turn each; gold comes in spring — lands, cities, whole regions · stick (or a finger dragged): turn the planet — the land in the middle of the picture is the one you mean · the arrow: what may be done there — raise armies in a city, build ships, fortify, march, sail, attack, spy, end the turn · armies march once a turn, never across a ridge; in winter, ice and mountains are harder to take · ships carry, and fight nobody · a plate says what stands in a land: a number you know, a word you guess, a question mark you do not · at a table a turn is timed: let two pass and the game plays your empire'
      : 'Seven empires, 130 lands: hold 66 and the planet is yours · alone against the six others, or at a table: each who joins takes an empire, the game plays the rest · a year is four seasons, a turn each; gold comes in spring — lands, cities, whole regions · W A S D, the arrows or the mouse: turn the planet — the land in the middle of the picture is the one you mean; the wheel: nearer, further · Space: what may be done there — raise armies in a city, build ships, fortify, march, sail, attack, spy, end the turn · armies march once a turn, never across a ridge; in winter, ice and mountains are harder to take · ships carry, and fight nobody · a plate says what stands in a land: a number you know, a word you guess, a question mark you do not · at a table a turn is timed: let two pass and the game plays your empire · E: leave (a conquest played alone is kept) · H: these rules again'),
  });
}
