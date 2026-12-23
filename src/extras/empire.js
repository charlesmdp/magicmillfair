// Robot Empire as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Empire } from '../world/zones/games/empire/Empire.js';
import * as rules from '../world/zones/games/empire/rules.js';

const { EMPIRE } = rules;

/** Plants the arch and the map table on the grass of `app` (the game, once it runs). Returns the game. */
export function attach(app) {
  const empire = new Empire(app.world);
  empire.app = app; // (its screen is laid over the game's interface)
  empire.build();
  app.world.bakeShadows(); // (the arch and the table were not there when the shadows of what never moves were drawn)
  return plug(app, empire, {
    id: 'empire', rules,
    // (the score is the seasons a conquest took: the fewer the better)
    label: () => `Play ${EMPIRE.name} — the map of the world, 130 lands to conquer, alone or at a table with others`,
    leave: 'Leave the table', left: 'You have left the table. A conquest played alone is kept: ask again to take it up.',
    quietKeys: true, // (it says its rules on its own screen: the button "How to play")
    keys: () => 'The map of the world, 130 lands, seven empires of robots: hold 66 lands and the world is yours · every empire plays at once: give your orders, press OK, and everything moves together · tap a land of yours, then the land its robots should go to — a neighbour by land, any other coast by galleon: a slider says how many go, and what your chances are; the order is an arrow on the map, and waits · raise robots in your cities, build galleons in those on a coast (a galleon carries robots to any coast, and fights nobody), fortify, send spies · money comes every spring, and is spent then — on the militia of a free land beside yours, too · mountain ranges shut borders · alone, your conquest is kept when you leave; at a table, each who joins takes an empire and the game plays the rest · the button "How to play" on its screen says all of it',
  });
}
