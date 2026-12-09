// The RPG, laid over the game (docs/rpg): machines to fight — in lands of their own, each reached through its rift
// in the town: none is in the Oasis —, components to find, a shell to build. An extra like the fair's own
// (src/extras): none of it is fetched unless it is wanted — the game asks for
// this file only then (rpgChoice, in src/main.js) — and it plugs itself into the running game through what the
// game exposes, as the extras do: the walker, the camera and the world are each wrapped by a few lines, so that
// the fight has its say before the robot moves, on where the camera looks, and once a frame. Out of a territory —
// in the town — it does nothing at all: the fair is the fair, its keys and its games as they are.
import './ui/rpg.css';
import { Fight } from './play/Fight.js';
import { Bench, tuneFromBrowser } from './ui/Bench.js';

// What the arena of the fair asks of the RPG (src/extras/arena.js: robots that fight each other with these powers —
// it asks for this file when somebody walks into its ring, and never calls `attach`): the fight between heroes, the
// tables, and what a power's tile and card are made with.
export { Brawl } from './play/Brawl.js';
export { DuelLink } from './play/DuelLink.js';
export { POWERS, CLASSES } from './tables/powers.js';
export { iconOf } from './ui/Icons.js';
export { powerCard } from './ui/facts.js';

/** What the RPG shows over the picture is put in a layer of its own: under the fair's own HUD and panels, which stay on top. */
export function layerOf(app) {
  const layer = document.createElement('div');
  layer.className = 'rpg-layer';
  app.hud.root.prepend(layer);
  return layer;
}
/** A fight is plugged into the frame of the game: before the robot moves, where the camera looks, once the world has turned (`each(dt)`: what else is done then). */
export function mount(app, fight, each = null) {
  const { world, player, rig } = app;
  const walk = player.update.bind(player);
  player.update = (dt, yaw, control = true) => { fight.before(dt, control); return walk(dt, yaw, control); };
  const follow = rig.update.bind(rig);
  rig.update = (dt, target, walker) => follow(dt, fight.focus(target), walker);
  const turn = world.update.bind(world);
  world.update = (dt, camera) => { turn(dt, camera); fight.update(dt); each?.(dt); };
}

/** Lays the RPG over the running game. → what it built ({ fight, link, bench, layer }). */
export async function attach(app) {
  if (app.rpg) return app.rpg;
  const admin = () => !!app.who?.admin || import.meta.env.DEV;
  // (an administrator's own tuning of the numbers, kept in this browser, is laid over the tables before anything reads them)
  if (admin()) tuneFromBrowser();
  const layer = layerOf(app);
  // (the fight makes the lands where the machines are — play/Zone.js: each from its seed, the first time one goes there)
  const fight = new Fight(app, { layer });
  const rpg = (app.rpg = { fight, link: fight.link, bench: null, layer });
  mount(app, fight, (dt) => {
    // (the owner's bench: an administrator's — made the first time one is seen)
    if (!rpg.bench && admin()) rpg.bench = new Bench(layer, app);
    rpg.bench?.update(dt);
  });
  document.documentElement.classList.add('rpg-on');
  return rpg;
}
