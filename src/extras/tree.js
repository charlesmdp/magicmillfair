// Up the Tall Tree as an extra: plugged into the running game from outside, through what the game exposes (plug.js), so
// that the game without it is exactly the game as it was. Its switch: RELEASE in src/app/config.js (off as it is
// delivered); its board of scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { plug } from './plug.js';
import { Tree } from '../world/zones/games/tree/Tree.js';
import * as rules from '../world/zones/games/tree/rules.js';

const { TREE } = rules;

/** Plants the arch on the west meadow of `app` (the game, once it runs), raises the tree on its islet and puts the player at its foot. Returns it. */
export function attach(app) {
  const tree = new Tree(app.world).build();
  app.world.bakeShadows(); // (the arch was not there when the shadows of what never moves were drawn)
  return plug(app, tree, {
    id: 'tree', rules,
    // (the score is the time to the nest: the less the better)
    // (a start leaves every few seconds: who asks together climbs the same tree, and races up it)
    label: (game) => {
      const next = game.nextStart(), names = game.crowd?.of().filter((m) => m.run === next.n).map((m) => m.peer.name) || [];
      const who = names.length ? ` with ${names.length > 2 ? `${names.length} others` : names.join(' and ')}` : '';
      return `Climb ${TREE.name}${who} — ${next.name} start in ${Math.max(1, Math.ceil(next.wait))} s`;
    },
    leave: 'Leave the tree', left: 'Climb left.',
    keys: (touch, run) => (touch
      ? `You leave with the ${run.start.name} start · stick left and right: run round the trunk · the arrow (or the stick pushed up): jump — hold it to jump higher · a giraffe lifts you on its head to the first branches · toucans carry you across, a sloth takes you up its vine, a monkey throws you higher, a snake is a step only while it is stretched out · mind the bees · a fall stops on the shelf below · the nest is at the top`
      : `You leave with the ${run.start.name} start · A D or the arrows: run round the trunk · Space or W: jump — hold it to jump higher · a giraffe lifts you on its head to the first branches · toucans carry you across, a sloth takes you up its vine, a monkey throws you higher, a snake is a step only while it is stretched out · mind the bees · a fall stops on the shelf below · the nest is at the top · E: leave · H: these keys again`),
  });
}
