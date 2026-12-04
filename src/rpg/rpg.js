// The RPG, laid over the game (docs/rpg): machines to fight west of the valley, components to find, a shell to
// build. An extra like the fair's own (src/extras): none of it is fetched unless it is wanted — the game asks for
// this file only then (rpgChoice, in src/main.js) — and it plugs itself into the running game through what the
// game exposes, as the extras do: the walker, the camera and the world are each wrapped by a few lines, so that
// the fight has its say before the robot moves, on where the camera looks, and once a frame. Out of a territory —
// in the town — it does nothing at all: the fair is the fair, its keys and its games as they are.
import './ui/rpg.css';
import { WORLD_DIR } from '../world/layout/layout.js';
import { readGround } from './core/ground.js';
import { Fight } from './play/Fight.js';
import { Bench, tuneFromBrowser } from './ui/Bench.js';

/** Lays the RPG over the running game. → what it built ({ fight, link, bench }), or null where it cannot be (no map of the ground). */
export async function attach(app) {
  if (app.rpg) return app.rpg;
  const { world, player, rig, hud } = app, admin = () => !!app.who?.admin || import.meta.env.DEV;
  // the ground as the rules know it: the map of where one can go, made with the world (core/ground.js)
  const res = await fetch(`${import.meta.env.BASE_URL}assets/${WORLD_DIR}/nav.bin`).catch(() => null);
  const ground = res && res.ok ? await readGround(new Uint8Array(await res.arrayBuffer())) : null;
  if (!ground) { console.warn('[rpg] no map of the ground (nav.bin): no fight'); return null; }
  // (an administrator's own tuning of the numbers, kept in this browser, is laid over the tables before anything reads them)
  if (admin()) tuneFromBrowser();
  // what the RPG shows over the picture: under the fair's own HUD and panels, which stay on top
  const layer = document.createElement('div');
  layer.className = 'rpg-layer';
  hud.root.prepend(layer);
  const fight = new Fight(app, { ground, layer });
  const rpg = (app.rpg = { fight, link: fight.link, bench: null, layer });
  // plugged into the frame: before the robot moves, where the camera looks, once the world has turned
  const walk = player.update.bind(player);
  player.update = (dt, yaw, control = true) => { fight.before(dt, control); return walk(dt, yaw, control); };
  const follow = rig.update.bind(rig);
  rig.update = (dt, target, walker) => follow(dt, fight.focus(target), walker);
  const turn = world.update.bind(world);
  world.update = (dt, camera) => {
    turn(dt, camera);
    fight.update(dt);
    // (the owner's bench: an administrator's — made the first time one is seen)
    if (!rpg.bench && admin()) rpg.bench = new Bench(layer, app);
    rpg.bench?.update(dt);
  };
  document.documentElement.classList.add('rpg-on');
  return rpg;
}
