// The extras: what can be switched on over the game as it stands, each on its own — a ride, a rule, a page of
// figures. Nothing of an extra is loaded unless it is switched on, and none changes a file of the game: each
// plugs itself into the running game through what the game exposes (window.__mmf). With every switch off,
// the game is the game as it was.
//
//   import('./extras/index.js').then(({ loadExtras }) => loadExtras(app, { slide: false, caves: true, stats: true }));
//
// An extra is a module with `attach(app)`, which returns what it built (kept in app.extras[id]).
export const EXTRAS = {
  slide: { name: 'Mostly Down — the water slide', load: () => import('./slide.js') },
  pond: { name: 'The Endless Pond — three ponds: fifteen seconds, twenty, then as long as one can', load: () => import('./pond.js') },
  boats: { name: 'Harbor Heaven — radio-controlled boats on the pond', load: () => import('./boats.js') },
  hill: { name: 'Jump the Logs — up the slope while logs roll down it', load: () => import('./hill.js') },
  crack: { name: 'Bouncy Rock — up a cleft between two needles of rock, from wall to wall', load: () => import('./crack.js') },
  hollow: { name: 'The Nuclear Cave — a race flown under the ground, one lap against the clock', load: () => import('./hollow.js') },
  waves: { name: 'Big Tsunami — the sea comes in over a bank of sand: jump what comes', load: () => import('./waves.js') },
  lava: { name: 'No Touch Lava! — basalt columns in a crater, and lava that only rises', load: () => import('./lava.js') },
  stones: { name: 'The stepping stones — a stair down from the far end of the pier, and stones to walk on to the foot of the volcano, where the arch and the boards of No Touch Lava! then stand (it needs No Touch Lava!)', load: () => import('./stones.js') },
  hive: { name: "Bee Fly — four combs over a net in the wood south of the Great Pond: the cell one stands on gives way", load: () => import('./hive.js') },
  flip: { name: 'Mostly Up & Down — one runs by oneself, and turns gravity over', load: () => import('./flip.js') },
  spiral: { name: 'Spiral of Death — a track wound round a tower, up to its bell', load: () => import('./spiral.js') },
  cars: { name: 'Karting Simulator — radio-controlled cars raced on a table, seen from above', load: () => import('./cars.js') },
  golf: { name: 'Balthazar Golf — nine holes of crazy golf round the acid pond', load: () => import('./golf.js') },
  ages: { name: 'War Through the Ages — two armies on one road, from the stone age to the atom: units, turrets, and an age to reach before the other does', load: () => import('./ages.js') },
  raft: { name: 'Wild River — a raft down a river in its own canyon to the sea: rapids, rocks, falls', load: () => import('./raft.js') },
  walls: { name: 'Run the Walls — a ruin one crosses by running along its walls, from wall to wall, and winding time back after a fall', load: () => import('./walls.js') },
  sneak: { name: 'Robots Can See You — alleys patrolled by robots that see: one slips through unseen', load: () => import('./sneak.js') },
  mine: { name: 'Little Mine Train — a mine cart through the mountains: lean, brake, jump the gaps', load: () => import('./mine.js') },
  coaster: { name: 'Hold the Rails! — a roller coaster one drives oneself through every mountain: stray from the rails and one falls', load: () => import('./coaster.js') },
  sanctuary: { name: 'The Sanctuary — a great hall of stone: a church, a mosque and a synagogue under one roof', load: () => import('./sanctuary.js') },
  guide: { name: 'Barnaby the butler — a robot by the carport of the mill who sends whoever arrives to the games', load: () => import('./guide.js') },
  plane: { name: 'A plane in the sky — it crosses every few minutes, and whoever looks at it is told what their robot thinks of it', load: () => import('./plane.js') },
  caves: { name: 'The caves are safe places: nearby chat only', load: () => import('./caves.js') },
  stats: { name: 'The game in figures: counters, the page /opendata', load: () => import('./stats.js') },
  dive: { name: 'Diving — one goes under where the water is deep, and somewhere under the sea a cave is to be found', load: () => import('./dive.js') },
  weapons: { name: 'Toy weapons — a cork gun and a spark zapper: a robot that is hit falls for a moment, and stands again', load: () => import('./weapons.js') },
  bar: { name: 'The Velvet Gasket — a hidden cabaret of robots in a cave of its own: the cover is flowers, the drinks are oil', load: () => import('./bar.js') },
  fish: { name: 'Fishing — a line cast into any water: the sea from the pier, the beach or the stones, the ponds, the pool of acid; seventy-five things to catch, a book to fill, a better rod as it fills', load: () => import('./fish.js') },
  arena: { name: 'The arena — a ring on piles on the slope before the wall of thanks, where robots fight each other with the powers of the RPG: a class and four of its powers, thirty seconds to choose (less once everybody is ready), the last one standing wins the round', load: () => import('./arena.js') },
  dash: { name: 'The Dash — a race on foot against the clock: ten courses along the ways of the world, another one every ten minutes; an arch where the course of the moment starts, marks to run to', load: () => import('./dash.js') },
  galleons: { name: 'The galleons — four great ships lie at anchor out at sea: at its board on the quay of the far end of the pier (an arch, a mast and its pennant) one takes the helm of one, sails it on the open sea and fires its broadsides; two more sail a round of that sea by themselves, and fire back', load: () => import('./galleons.js') },
  cross: { name: 'Look Both Ways — an old causeway far out over the sea: one hops from lane to lane among the wrecks, the mine trains, the pontoons and the belts, as far as one can, a sweeper behind', load: () => import('./cross.js') },
  herd: { name: 'The Rusty Herd — a canyon that never ends, far out west, and a herd of machines thundering down it: one rides one, steers it round the rocks, and leaps from back to back as far as one can', load: () => import('./herd.js') },
  tree: { name: 'Up the Tall Tree — a tree as tall as a tower on an islet far out at sea: one climbs round its trunk from back to back and from branch to branch — a giraffe, toucans, sloths, monkeys, snakes — to the nest at the top', load: () => import('./tree.js') },
  high: { name: 'Higher Ground — a board game played life-size on an old platform out at sea, alone against a robot, two or three: robots in togas step and build reactor drums, and whoever steps up onto a third storey wins', load: () => import('./high.js') },
  lands: { name: 'World in Pieces — a planet of 130 lands seen from above, and seven empires that differ: one conquers it season after season, with armies, ships, forts and spies — alone against the six others, or at a table with other visitors', load: () => import('./lands.js') },
  empire: { name: 'Robot Empire — the map of the world, 130 lands, and seven empires of robots that differ: one conquers it season after season, with robots, galleons, forts and spies, on a flat map one plays with the pointer — alone against the six others, or at a table with other visitors', load: () => import('./empire.js') },
  paint: { name: 'Wet Paint — paintball in two or three teams: a match every three minutes in a round yard of its own, cover to hide behind, bots that make up the teams', load: () => import('./paint.js') },
  under: { name: 'Still Humming — a cave under the oasis in two dimensions: what one finds opens new ways, and the others watch it live on a big screen', load: () => import('./under.js') },
};

/**
 * Switches on what `on` says ({ id: true }); returns what was built, by id. One that fails leaves the others alone
 * (and is tried again the next time it is asked for). The switches are heard more than once as a page opens — when
 * it starts, and again when the relay is reached — and whenever the owner changes one: so this may be asked again
 * while it is still at it. An extra that is being built is then waited for, never built a second time. Their files
 * are asked for all at once (one after the other, it was a trip to the server and back for each: seconds, on a slow
 * line, with twenty of them on); each is then built in its turn, in the order of the list. (`table`: the extras
 * there are — the tests give their own.)
 */
export async function loadExtras(app, on = {}, table = EXTRAS) {
  const built = (app.extras ||= {}), going = (app.extrasGoing ||= {}), asked = (app.extrasAsked ||= {});
  const ids = Object.keys(table).filter((id) => on[id] && !built[id]);
  const fetched = (id) => (asked[id] ||= Promise.resolve().then(() => table[id].load()).then((made) => ({ made }), (err) => ({ err })));
  ids.forEach(fetched);
  for (const id of ids) {
    if (built[id]) continue;
    await (going[id] ||= (async () => {
      try {
        const { made, err } = await fetched(id);
        if (err) throw err;
        built[id] = (await made.attach(app)) || true;
      } catch (err) { console.error(`[extras] ${id}:`, err); } finally { delete going[id]; delete asked[id]; }
    })());
  }
  return built;
}
