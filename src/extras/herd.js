// The Rusty Herd as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Herd } from '../world/zones/games/herd/Herd.js';
import * as rules from '../world/zones/games/herd/rules.js';

const { HERD } = rules;

/** Plants the arch on the west meadow of `app` (the game, once it runs), opens the canyon far out west and puts the player on the first ox. Returns it. */
export function attach(app) {
  const herd = new Herd(app.world).build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
  return plug(app, herd, {
    id: 'herd', rules,
    more: true, // (the score is how far one rode)
    // (a start leaves every few seconds: who asks together rides the same herd down the same canyon)
    label: (game) => {
      const next = game.nextStart(), names = game.crowd?.of().filter((m) => m.run === next.n).map((m) => m.peer.name) || [];
      const who = names.length ? ` with ${names.length > 2 ? `${names.length} others` : names.join(' and ')}` : '';
      return `Ride ${HERD.name}${who} — ${next.name} start in ${Math.max(1, Math.ceil(next.wait))} s`;
    },
    leave: 'Leave the canyon', left: 'Ride left.',
    keys: (touch, run) => (touch
      ? `You leave with the ${run.start.name} start · stick left and right: steer your beast between the walls, the rocks and the herd · the arrow (or the stick pushed up): leap — steer in the air · a green ring marks the back you would land on, a white one where you come down · every beast has enough of its rider after a while (the bar fills, it goes red): leap, or it throws you · six kinds, each its own to ride: a hare leaps further, a mammoth goes through the rocks, a tortoise is a rest · a wall slows you, a rock ends the ride · miss every back and the herd runs over you`
      : `You leave with the ${run.start.name} start · A D or the arrows: steer your beast between the walls, the rocks and the herd · Space or W: leap — steer in the air · a green ring marks the back you would land on, a white one where you come down · every beast has enough of its rider after a while (the bar fills, it goes red): leap, or it throws you · six kinds, each its own to ride: a hare leaps further, a mammoth goes through the rocks, a tortoise is a rest · a wall slows you, a rock ends the ride · miss every back and the herd runs over you · E: leave · H: these keys again`),
  });
}
