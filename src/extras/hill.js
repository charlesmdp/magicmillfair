// Jump the Logs as an extra: plugged into the running game from outside, through what the game exposes
// (window.__mmf), so that no file of the game is changed and the game without it is exactly the game as it was.
// See index.js (the switches) and lab/INTEGRATION.md (its board of scores).
import { Hill } from '../world/zones/games/hill/Hill.js';
import { HILL } from '../world/zones/games/hill/slope.js';
import { keysHelp } from './help.js';

const KEY = 'mmf.hill.best';

/** Lays the slope out in the world of `app` (the game, once it runs) and lets the player climb it. Returns it. */
export function attach(app) {
  const { world, player, hud } = app;
  const hill = new Hill(world).build();
  world.bakeShadows();
  const read = () => { try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch { return 0; } };
  hill.setBest(read());
  let climb = null, saved = false, keys = '';
  const io = { play: (name, options) => app.audio?.play(name, options), note: (text) => hud.note(text, 2600) };
  const leave = (rang) => {
    if (!climb) return;
    const s = climb;
    climb = null; saved = false; keys = '';
    app.fair.fov = null;
    hud.setRun(null);
    keysHelp(app).clear();
    s.drop(player, rang);
    if (!rang) hud.note('Climb left.', 2500);
    player.vel.set(0, 0, 0);
    app.rig.snap(player.pos, player.yaw + Math.PI);
  };
  const start = () => {
    if (climb || app.fair.session || player.dead || player.driver) return;
    climb = hill.open(player, io);
    player.driver = climb;
    app.audio?.play('teleport');
    // (few words: they are read on the line, waiting for the start. What is new to who knew the slope comes right
    // after the keys — the ranks, and that keeping to a rope is no way up any more)
    const met = 'a rank of barrels, from rope to rope: be in its gap — never where the last one was · no rope is a shelter: read what comes, and cross · what rolls stops at the line of its colour; what hits you carries you back';
    keys = app.input.isTouch ? `You leave with the ${climb.start.name} start · stick: up the slope, and aside — faster than you climb · the arrow jumps the logs (not the barrels, not the boulders) · ${met}`
      : `You leave with the ${climb.start.name} start · W: up the slope · A / D: aside — faster than you climb · Space jumps the logs (not the barrels, not the boulders) · ${met} · E: leave · H: these keys again`;
    keysHelp(app).set(keys);
  };
  world.actionSources.push((p) => {
    if (climb) return climb.over ? null : { label: 'Leave the climb', run: () => leave(false) };
    if (!hill.near(p.pos.x, p.pos.z)) return null;
    const next = hill.nextStart();
    return { label: `Play ${HILL.name} — ${next.name} start in ${Math.max(1, Math.ceil(next.wait))} s`, run: start };
  });
  world.zones.push({
    update: (dt, time, camera) => {
      hill.update();
      if (!climb) return;
      if (player.dead || player.driver !== climb) { leave(false); return; }
      // (once gone, the panel of the keys is taken off the slope — it lay where what comes down is first seen —: the
      // button and H still show them)
      if (keys && climb.state.clock > 0) { keysHelp(app).set(keys, { quiet: true }); keys = ''; }
      app.fair.fov = climb.camera(camera, dt);
      camera.updateMatrixWorld();
      hud.setRun(climb.line);
      if (climb.over && !saved) {
        saved = true;
        const ms = climb.time, best = read();
        if (ms && (!best || ms < best)) { try { localStorage.setItem(KEY, String(ms)); } catch { /* no storage */ } hill.setBest(ms); hud.note(best ? 'Your best climb yet!' : 'A first time on the board.', 5000); }
        if (ms) app.hillDone?.(ms); // (for whoever keeps a board of the best times)
      }
      if (climb.ended) leave(true);
    },
  });
  Object.assign(app, { hill, climbHill: start, leaveHill: leave, hillClimb: () => climb, hillLength: HILL.length }); // (hillLength: the music of the climb rises to the bell — main.js)
  return hill;
}
