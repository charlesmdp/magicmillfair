// The stepping stones as an extra: a stair down from the far end of the pier and a causeway of basalt to the foot of
// the volcano, where one asks to play No Touch Lava! — with them the game's arch and its boards stand there, not on
// the pier (zones/places/Stones.js). Its switch: RELEASE in src/app/config.js, off as it is delivered. They lead to
// the volcano: nothing of them is built until the volcano is there (the switch `lava`) — at once when it is, later
// when its switch goes on later.
import { Stones } from '../world/zones/places/Stones.js';
import { LAVA, CONE } from '../world/zones/games/lava/rules.js';

/** Builds the stair, the stones and the shelf in the world of `app`, once its volcano stands. Returns what says so. */
export function attach(app) {
  const { world } = app, out = { built: null };
  const build = () => {
    const lava = app.extras?.lava;
    if (!lava || lava === true || !lava.gates) return false;
    const stones = new Stones(world, { x: LAVA.at.x, z: LAVA.at.z, rim: CONE.rim, name: LAVA.name }).build();
    // the wicket opens: its rails are taken away, and what held one behind them
    if (world.wicketRail) world.wicketRail[6] = 1e9;
    if (world.pier?.wicket) world.pier.wicket.visible = false;
    // The game is asked for at the foot of the cone from now on, and there only: its arch on the pier is taken
    // away, and its board and the board of its sponsors are stood on the shelf, beside the arch that is there —
    // the far end of the pier is left to who walks to the stair, and to the quay of the great ships. The boards
    // are stood by the game once the extras are built (main.js: extrasBuilt): that is so when this is switched on
    // as the page opens, with the volcano. Switched on later, the boards already stand on the pier: everything of
    // the game stays there with them until the next visit, and the shelf is one more place to ask at.
    if (world.games.stands?.lava) lava.gates.push(stones.gate);
    else {
      lava.gates.length = 0;
      lava.gates.push(stones.gate);
      lava.gate = stones.gate;
      lava.boardSpot = stones.boardSpot;
      lava.rollSpot = stones.rollSpot;
      if (lava.pierArch) lava.pierArch.visible = false;
      out.moved = true;
    }
    world.bakeShadows();
    out.built = stones;
    return true;
  };
  // (the volcano is another extra, attached before this one when both are on: if it is not there yet, it is looked
  // for now and then)
  if (!build()) {
    let wait = 0;
    world.zones.push({ update: (dt) => { if (out.built || (wait -= dt) > 0) return; wait = 1; build(); } });
  }
  return out;
}
