// The Dash (an extra, behind the owner's switch `dash`): a race on foot against the clock. An arch stands where the
// course of the moment starts — every ten minutes it is another course, and the arch is somewhere else (the star
// of the map says where). Under it the action key starts one's run: one is on the line, the clock runs, and one
// runs to the mark that is lit — ten of them, two hundred and fifty metres in all —; the last one stops the
// clock. On foot: a quad, a seat, another game, a cheat or a leap of the robot ends the run with nothing on the
// board. Its courses are ways the world already has, and nothing travels: who runs is seen running.
//
// The place is world/zones/games/dash/Dash.js; the courses and how a run goes, rules.js beside it. Its board of
// scores: main.js (LAB_GAMES, LAB_BOARD) and server/scores.js.
import { Dash } from '../world/zones/games/dash/Dash.js';
import { DASH, COURSES, courseAt, newRun, stepRun } from '../world/zones/games/dash/rules.js';
import { sharedNow } from '../net/api.js';
import { keysHelp } from './help.js';

const KEY = 'mmf.dash.best';

export function attach(app) {
  const { world, player, hud } = app;
  const dash = new Dash(world).build();
  const read = () => { try { return parseInt(localStorage.getItem(KEY), 10) || 0; } catch { return 0; } };
  const secs = () => performance.now() / 1000, play = (name, options) => app.audio?.play(name, options);
  let run = null, shownUntil = 0, last = null;
  /** The course that is on: where the clock everybody shares says — or `dash.only`, for the checks (that one, whatever the clock). */
  const current = () => (Number.isInteger(dash.only) ? dash.only : courseAt(sharedNow()).n);
  // (what makes a run no run on foot — or no run at all)
  const busy = () => !!app.fair?.session || player.dead || !!player.driver || !!player.seat || player.riding || player.swimming || Object.entries(app.labGames || {}).some(([id, g]) => id !== 'dash' && g.run?.()) || !!app.busyNow?.();
  const end = (words) => {
    run = null; last = null;
    dash.show(null);
    keysHelp(app).clear();
    if (words) hud.note(words, 4200);
    shownUntil = performance.now() + 3200; // (the line of the run stays a moment: the time is read)
  };
  function start() {
    if (run || busy() || !dash.near(player.pos.x, player.pos.y, player.pos.z)) return false;
    const n = current(), course = COURSES[n];
    // on the line, looking down the course
    player.teleport(course.start[0], course.start[1], course.yaw, dash.gate.y);
    player.grounded = true; player.vel.set(0, 0, 0);
    app.rig.snap(player.pos, course.yaw + Math.PI);
    run = newRun(n, secs());
    last = [player.pos.x, player.pos.z];
    keysHelp(app).set(app.input?.isTouch ? `${course.name}: run to the mark that is lit — ${course.marks.length} of them, the arrow points the way · on foot` : `${course.name}: run to the mark that is lit — ${course.marks.length} of them, the arrow points the way · on foot: no quad · E: give up`);
    play('start', { volume: 0.7 });
    return true;
  }
  world.actionSources.unshift((p) => {
    if (run) return run.over ? null : { label: 'Give up the run', run: () => end('Run left.') };
    if (dash.n < 0 || busy() || !dash.near(p.pos.x, p.pos.y, p.pos.z)) return null;
    const C = COURSES[dash.n];
    return { label: `Run ${DASH.name} — ${C.name}: ${DASH.length} m on foot, ${C.marks.length} marks`, run: start };
  });
  /** A moment of it: every frame (and by the checks, in a time of their own). */
  const step = () => {
    // the course of the moment: its arch — and the star of the map — where it starts
    const on = current();
    if (on !== dash.n) { dash.place(on); app.extrasBuilt?.(); }
    if (!run) { if (shownUntil && performance.now() > shownUntil) { shownUntil = 0; hud.setRun(null); } return; }
    const p = player.pos, C = COURSES[run.n], t = secs();
    // (on foot, and by one's own legs)
    const leapt = last && Math.hypot(p.x - last[0], p.z - last[1]) > DASH.jump;
    last = [p.x, p.z];
    if (player.dead || player.riding || player.driver || player.seat || app.fair?.session || player.cheat || leapt) { end(player.riding ? 'On foot! The run is off.' : 'The run is off.'); hud.setRun(null); return; }
    const what = stepRun(run, t, p.x, p.y, p.z, (x, z) => dash.groundAt(x, z));
    dash.show(run, p.x, p.y, p.z);
    const m = C.marks[Math.min(run.next, C.marks.length - 1)];
    hud.setRun(run.over && !run.off ? `${DASH.name} — ${C.name} · ${(run.time / 1000).toFixed(2)} s` : `${DASH.name} — ${C.name} · mark ${run.next + 1} of ${C.marks.length}, ${Math.round(Math.hypot(m[0] - p.x, m[1] - p.z))} m · ${(t - run.t0).toFixed(1)} s`);
    if (what === 'mark') play('checkpoint', { volume: 0.7, rate: 1 + run.next * 0.05 });
    else if (what === 'off') end('Too long: the run is called off.');
    else if (what === 'done') {
      const ms = run.time, best = read(), better = !best || ms < best;
      if (better) { try { localStorage.setItem(KEY, String(ms)); } catch { /* no storage */ } }
      play('victory', { volume: 0.7 });
      app.dashDone?.(ms); // (for whoever keeps a board of the best times)
      end(`${DASH.name}: ${(ms / 1000).toFixed(2)} s${better ? (best ? ' — your best yet!' : ' — a first time on the board.') : ''}`);
    }
  };
  world.zones.push({ update: step });
  dash.place(current()); // (the arch is somewhere from the start: the star of the map, the board of the scores)
  Object.assign(dash, { start, step, leave: () => end('Run left.'), run: () => run, best: read });
  Object.assign(app, { dash, dashRun: () => (run && !run.over ? run : null) });
  (app.labGames ||= {}).dash = { run: () => (run && !run.over ? run : null), leave: () => end('') };
  return dash;
}
