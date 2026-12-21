// Look Both Ways as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Cross } from '../world/zones/games/cross/Cross.js';
import * as rules from '../world/zones/games/cross/rules.js';

const { CROSS } = rules;

/** Plants the arch on the west meadow of `app` (the game, once it runs), lays the causeway out at sea and lets the player onto it. Returns it. */
export function attach(app) {
  const cross = new Cross(app.world).build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
  return plug(app, cross, {
    id: 'cross', rules,
    more: true, // (the score is how many lanes one crossed)
    // (a start leaves every few seconds: who asks together leaves together, and crosses the same traffic)
    label: (game) => {
      const next = game.nextStart(), names = game.crowd?.of().filter((m) => m.run === next.n).map((m) => m.peer.name) || [];
      const who = names.length ? ` with ${names.length > 2 ? `${names.length} others` : names.join(' and ')}` : '';
      return `Play ${CROSS.name}${who} — ${next.name} start in ${Math.max(1, Math.ceil(next.wait))} s`;
    },
    leave: 'Leave the causeway', left: 'Run left.',
    keys: (touch, run) => (touch
      ? `You leave with the ${run.start.name} start · stick: hop — forward, back, left, right, a lane or a column at a time · the arrow hops forward · wrecks and mine trains end the run: look both ways · where the deck is gone, cross on the pontoons — they carry you along · a belt carries you too · a glowing battery saves you once · the sweeper comes up behind: do not dawdle`
      : `You leave with the ${run.start.name} start · W A S D or the arrows: hop — forward, back, left, right, a lane or a column at a time · Space hops forward · wrecks and mine trains end the run: look both ways · where the deck is gone, cross on the pontoons — they carry you along · a belt carries you too · a glowing battery saves you once · the sweeper comes up behind: do not dawdle · E: leave · H: these keys again`),
  });
}
