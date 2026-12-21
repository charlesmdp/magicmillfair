// Higher Ground as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { High } from '../world/zones/games/high/High.js';
import * as rules from '../world/zones/games/high/rules.js';

const { HIGH } = rules;

/** Plants the arch on the grass of `app` (the game, once it runs), sets the board on its platform out at sea and seats the player at it. Returns it. */
export function attach(app) {
  const high = new High(app.world).build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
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
    quietKeys: false,
    keys: (touch) => (touch
      ? 'Two builders each · a turn: one builder steps to a square beside it — one storey up at the most, any way down —, then builds a storey on a square beside where it now stands; on a third storey it builds a lid · step UP onto a third storey and you win · once a game, your spring: a step two storeys up (the violet squares) · no turn left, and you are out · stick: move the cursor · the arrow: choose'
      : 'Two builders each · a turn: one builder steps to a square beside it — one storey up at the most, any way down —, then builds a storey on a square beside where it now stands; on a third storey it builds a lid · step UP onto a third storey and you win · once a game, your spring: a step two storeys up (the violet squares) · no turn left, and you are out · W A S D or the arrows: move the cursor · Space: choose · E: leave · H: these rules again'),
  });
}
