// The stepping stones as an extra: a stair down from the far end of the pier and a causeway of basalt to the foot of
// the volcano, where one may ask to play No Touch Lava! as under the arch of the pier (zones/places/Stones.js). Its
// switch: RELEASE in src/app/config.js, off as it is delivered. They lead to the volcano: nothing of them is built
// until the volcano is there (the switch `lava`) — at once when it is, later when its switch goes on later.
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
    lava.gates.push(stones.gate); // (one asks at the foot of the cone too, and is put back there)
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
