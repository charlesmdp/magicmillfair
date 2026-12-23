// Higher Ground as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { High } from '../world/zones/games/high/High.js';
import * as rules from '../world/zones/games/high/rules.js';

const { HIGH } = rules;

/** Builds the terrace and its board in the valley of `app` (the game, once it runs), the arch at its edge, and seats the player at it. Returns it. */
export function attach(app) {
  const high = new High(app.world);
  high.app = app; // (its pieces are robots made as the game's own are; what is to be done is written over the picture)
  high.build();
  app.world.bakeShadows(); // (the terrace and its arch were not there when the shadows of what never moves were drawn)
  return plug(app, high, {
    id: 'high', rules,
    // (the score is the turns one took to win: the fewer the better)
    // (a table is made up every few seconds: who asks together plays together — three at the most; alone, against a robot)
    label: (game) => {
      const next = game.nextStart(), names = game.crowd?.of().filter((m) => m.run === next.n).map((m) => m.peer.name) || [];
      return names.length ? `Play ${HIGH.name} with ${names.length > 2 ? `${names.length} others` : names.join(' and ')} — the table is made up in ${Math.max(1, Math.ceil(next.wait))} s`
        : `Play ${HIGH.name} — alone against a robot, or with whoever asks in the next ${Math.max(1, Math.ceil(next.wait))} s`;
    },
    leave: 'Leave the table', left: 'Table left.',
    quietKeys: true, // (what is to be done is said on the screen at every step, and its button "How to play" says the rest)
    keys: () => 'You have two robots, in a toga and your colour · a turn: tap one of your robots, tap a green square — it steps there: a square beside it, one storey up at the most, any way down —, then tap an orange square: it builds a storey there, beside where it now stands; on a third storey it sets a glowing core that nobody climbs · before you click, the pointer shows what you would do: your robot where it would stand, the storey where it would be built · a square framed in red: somebody else could step up onto it next turn — seal it · step UP onto a third storey and you win · whoever cannot make a turn is out · drag to look round the board · E: leave the table · H: these rules again',
  });
}
