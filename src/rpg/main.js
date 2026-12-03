// The RPG in the page (see docs/rpg/ARCHITECTURE.md). Fetched by the door (./gate.js) once the visitor is let in.
//
// It composes the same building blocks as the fair — the engine, the island, the collisions, the robot, the
// walker, the camera — without the fair's own entry (src/main.js), which it never imports: nothing here runs on
// the fair's page, and nothing of the fair's HUD, shop or games is wired in. What belongs to the RPG alone is in
// this folder; its browser storage keys begin with `rpg.` (the robot's colour and name are read from the fair's,
// so that a visitor's robot is the same on both pages — read, never written).
//
// As it stands (step M2): the robot runs about the island, and west of the valley corrupted machines wait — the
// fight is in ./play (what is seen and done) over ./core (the rules) and ./tables (the numbers). No server yet:
// the rules run in this page (./play/Link.js); see docs/rpg/HANDOFF.md for what comes next.
import { Engine } from '../core/Engine.js';
import { Input } from '../core/Input.js';
import { TIERS } from '../core/Quality.js';
import { World } from '../world/World.js';
import { CharacterFactory } from '../player/Character.js';
import { PlayerController } from '../player/PlayerController.js';
import { CameraRig } from '../player/CameraRig.js';
import { Sparks } from '../world/effects/Sparks.js';
import { Soundscape } from '../audio/Soundscape.js';
import { SPAWN, WORLD_DIR } from '../world/layout/layout.js';
import { Shell } from './ui/Shell.js';
import { readGround } from './core/ground.js';
import { Fight } from './play/Fight.js';
import { Bench, tuneFromBrowser } from './ui/Bench.js';

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

/**
 * Starts the game on `canvas`, its HUD in `ui`. `admin`: an administrator is at the keys (let in before the RPG is
 * released); `progress(share, text)`: told as the world loads. Resolves once the first picture can be drawn.
 */
export async function start({ canvas, ui, admin = false, progress = () => {} }) {
  const app = { ready: false, frames: 0, admin };
  // (as the fair does: the tools, and nobody else, find the game on the page)
  if (import.meta.env.DEV || typeof __TEST__ !== 'undefined') window.__rpg = app;

  const input = new Input(canvas);
  input.enabled = false;
  const engine = new Engine(canvas);
  const world = new World(engine);
  const camera = engine.camera, scene = engine.scene, data = world.data;
  Object.assign(app, { engine, world, input });

  const label = (p) => (p < 0.5 ? 'Raising the mountains…' : p < 0.7 ? 'Filling the ponds and the sea…' : p < 0.9 ? 'Planting the forest…' : 'Waking the machines…');
  const factoryLoading = new CharacterFactory({ blobShadow: !engine.tier.shadowDynamic }).load();
  // the ground as the rules know it: the map of where one can go, made with the world (core/ground.js)
  const groundLoading = fetch(`${import.meta.env.BASE_URL}assets/${WORLD_DIR}/nav.bin`).then(async (res) => (res.ok ? readGround(new Uint8Array(await res.arrayBuffer())) : null)).catch(() => null);
  await world.load((p) => progress(p * 0.94, label(p)));
  const factory = await factoryLoading;
  progress(0.97, 'Charging the shell…');
  await new Promise((r) => requestAnimationFrame(r));
  world.buildCollision();
  world.bakeShadows();
  world.sparks = new Sparks();
  scene.add(world.sparks.mesh);

  // the sounds of the island (its music is the fair's: not played here)
  const audio = new Soundscape({ data });
  audio.setLevels({ sound: 0.8, music: 0 });
  for (const ev of ['pointerdown', 'keydown', 'touchend']) window.addEventListener(ev, () => audio.unlock(), { passive: true });
  app.audio = audio;

  // the robot: the visitor's own colour, as at the fair
  let color = parseInt(read('mmf.color'), 10);
  if (!(color >= 0 && color < 16)) color = Math.floor(Math.random() * 16);
  const me = factory.create(color);
  scene.add(me.root);
  const player = new PlayerController(me, world.collision, data, input);
  player.autoRun = true; // (in the RPG one runs)
  const rig = new CameraRig(camera, input, world.collision, data);
  player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw + Math.PI);
  rig.snap(player.pos, SPAWN.yaw);
  world.playerPos = player.pos;
  Object.assign(app, { player, rig, me, factory });

  const shell = new Shell(ui, { admin });
  app.shell = shell;
  // (an administrator's own tuning of the numbers, kept in this browser, is laid over the tables before anything reads them)
  if (admin || import.meta.env.DEV) tuneFromBrowser();
  // the fight (none without the map of the ground: one then only walks about)
  const ground = await groundLoading;
  const fight = ground ? new Fight({ engine, world, input, player, rig, me, audio, ui, canvas, ground, shell }) : null;
  app.fight = fight;
  if (!fight) console.warn('[rpg] no map of the ground (nav.bin): no fight');
  // the owner's stress test: an administrator's only (and on a development page)
  const bench = fight && (admin || import.meta.env.DEV) ? new Bench(ui, app) : null;
  app.bench = bench;
  input.on('perf', () => shell.toggleStats());
  // (one click takes the pointer: the camera aims)
  canvas.addEventListener('click', () => { if (!input.isTouch && !input.locked) input.requestLock(); });

  // what the island's sounds are told of whoever listens (audio/Soundscape.js)
  const ear = { x: 0, y: 0, z: 0, speed: 0, grounded: true, swimming: false, wading: false, riding: false, dead: false, cave: false, surface: 'grass', climb: null, game: null };
  const surf = new Float32Array(8), was = { grounded: true, fall: 0 };
  let slow = 0;
  engine.start((dt) => {
    input.update();
    fight?.before(dt);
    player.update(dt, rig.heading, true);
    rig.update(dt, fight ? fight.focus() : player.pos, player);
    fight?.update(dt);
    const p = player.pos;
    me.setAmbient(player.cave ? player.cave.light(p.x, p.z) : 1); // dim in the caves
    // (a phone held upright sees wider)
    const fov = engine.width < engine.height ? 68 : 55;
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
    world.sparks.update(dt, camera, engine.height);
    {
      // rings on the water round a swimmer, a splash when dropping in
      const level = data.waterAt(p.x, p.z);
      if (player.splashed) {
        if (level > -500) world.ripples.splash(engine.time, p.x, level, p.z, player.splashed);
        audio.play(player.dived ? 'dive' : 'splash', { volume: Math.min(1, 0.4 + player.splashed / 12) });
        player.splashed = 0; player.dived = false;
      }
      if ((player.swimming || player.wading) && level > -500) world.ripples.trail(0, engine.time, dt, p.x, level, p.z, player.speed, player.swimming);
    }
    {
      // what is heard: where one is, what one walks on
      ear.x = p.x; ear.y = p.y; ear.z = p.z; ear.speed = player.speed;
      ear.grounded = player.grounded; ear.swimming = player.swimming; ear.wading = !!player.wading; ear.cave = !!player.cave;
      if (app.frames % 6 === 0) {
        if (player.wading) ear.surface = 'water';
        else if (player.cave || p.y - data.heightAt(p.x, p.z) > 0.12) ear.surface = player.cave ? 'stone' : p.x > -25 && p.y < 12 ? 'wood' : 'stone';
        else { data.surfaceAt(p.x, p.z, surf); ear.surface = surf[5] > 0.45 ? 'sand' : surf[4] + surf[6] > 0.5 ? 'stone' : 'grass'; }
      }
      if (was.grounded && !player.grounded && !player.swimming && player.vel.y > 2) audio.play('jump');
      else if (!was.grounded && player.grounded && was.fall < -4) audio.play('land', { volume: Math.min(1, -was.fall / 14) });
      was.grounded = player.grounded || player.swimming; was.fall = player.vel.y;
      audio.update(dt, ear);
    }
    world.update(dt, camera);
    engine.renderer.render(scene, camera);
    bench?.update(dt);
    app.frames++;
    if ((slow += dt) > 0.5) {
      slow = 0;
      const pf = engine.perf;
      shell.setStats(`${pf.fps.toFixed(0)} fps · ${pf.ms.toFixed(1)} ms (script ${pf.cpuMs.toFixed(1)})\nDraw calls ${pf.calls} · Triangles ${Math.round(pf.triangles / 1000)}k\n${TIERS[engine.tierId].label} · resolution ${Math.round(engine.scale * 100)} %`);
    }
  });
  input.enabled = true;
  app.ready = true;
  return app;
}
