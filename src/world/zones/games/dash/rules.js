// The Dash: a race on foot against the clock, on a course that is another one every ten minutes. These are its
// rules, as plain JavaScript with nothing of the page in them, so that a test can read them (tools/dash-test.mjs):
// the ten courses, which of them is on at a moment of the clock everybody shares, and how a run goes.
//
// The owner, 2026-12-08: "a timed race on foot: each time a different course — they must pass at given places,
// but it changes; some ten courses that rotate"; "reuse what we have as much as possible, so as not to make the
// game heavier"; "the start must change place every ten minutes". So: nothing is built for it but an arch — where
// the course of the moment starts — and the mark one runs to next. A course is a stretch of a way the world
// already has — the lane, the path round the pond, the track of the race, the seafront, the pier —: one runs from
// mark to mark, ten of them, each twenty-five metres from the last as the crow flies, so that every course is as
// long as every other: two hundred and fifty metres from mark to mark. (Near enough to each other for the way
// to be plain — the next one is always in sight — and for a course round a pond not to be a swim across it.) One
// time on the board, whichever the course.
import { PATHS, PROMENADE, pierToWorld } from '../../../layout/layout.js';

export const DASH = {
  name: 'The Dash',
  every: 600, // s: so long a course is on — then the start is somewhere else
  leg: 25, // m from one mark to the next, as the crow flies
  marks: 10, // so many of them: the last one is the end
  length: 250, // m: every course, from mark to mark
  reach: 2.8, // m: how near a mark one passes for it to count
  high: 5, // m: …and no further over or under it (a mark on the pier is not passed from the beach)
  arch: 3.2, // m from the arch: where one asks to run
  limit: 150, // s: a run that lasts longer is called off
  pace: 8.2, // m/s: how fast a robot runs (player/PlayerController.js) — no run is faster than its course at that pace
  jump: 30, // m in one frame: who moves so is not running (a cheat, a seat, a game that takes one away): the run is off
};
const way = (id) => PATHS.find((p) => p.id === id).points;
const back = (pts) => pts.slice().reverse();
const sea = PROMENADE.points;
/**
 * The pier: from the plaza before its gate, up the middle of its walk, round the big wheel on its head — by the
 * lane between the wheel and the booths of the corners —, and back down the walk.
 */
const pier = [[-9, 0], [74, 0], [80, -12], [124, -12], [124, 12], [80, 12], [74, 0], [2, 0]].map(([along, side]) => pierToWorld(along, side));

/**
 * The ten courses, in the order they come: a name, where it starts in words (as the butler says where a game is:
 * extras/guide.js), and the way it follows (the points of a way of the world, from where one starts — `skip` m
 * along it). No two that follow each other start at the same place.
 */
const WAYS = [
  { name: 'Round the Big Wheel', from: 'on the plaza, before the gate of the pier', line: pier },
  { name: 'Down the Lane', from: 'on the lane, north of the fields', line: [...way('lane'), ...way('valley'), [PROMENADE.plaza.x, PROMENADE.plaza.z], pierToWorld(2, 0)], skip: 34 },
  { name: 'Round the Pond', from: 'south of the mill, on the path to the Great Pond', line: way('pondloop') },
  { name: 'The Seafront', from: 'at the south end of the seafront', line: [...back(sea.slice(1)), ...back(way('fields'))] },
  { name: 'The Race Track', from: 'on the race track, between the fields', line: way('race') },
  { name: 'Up the Valley', from: 'on the plaza, by the way up the valley', line: back([...way('lane'), ...way('valley')]) },
  { name: 'The Shore', from: 'at the west end of the shore path, south of the plaza', line: [...way('shore'), ...back(sea.slice(1, 6)), ...back(way('fields'))] },
  { name: 'Across the Fields', from: 'on the lane, where the path across the fields leaves it', line: [...way('fields'), ...sea.slice(1)] },
  { name: 'Round the Pond, the Other Way', from: 'by the mill, on the path to the Great Pond', line: back(way('pondloop')) },
  { name: 'The Race Track, Backwards', from: 'on the race track, between the fields', line: back(way('race')) },
];

/** Walks a line from `skip` m along it: → its start, then a mark each time the crow's flight from the last one reaches `leg`. */
function lay(line, skip = 0) {
  const pts = [];
  let [x, z] = line[0], k = 1, left = skip;
  // (to where it starts)
  while (left > 0 && k < line.length) { const d = Math.hypot(line[k][0] - x, line[k][1] - z); if (d > left) { x += ((line[k][0] - x) * left) / d; z += ((line[k][1] - z) * left) / d; left = 0; } else { left -= d; [x, z] = line[k++]; } }
  pts.push([x, z]);
  // (then on, in small steps, until the last mark is far enough behind)
  while (pts.length <= DASH.marks && k < line.length) {
    const d = Math.hypot(line[k][0] - x, line[k][1] - z), step = Math.min(0.05, d);
    if (d < 1e-9) { k++; continue; }
    x += ((line[k][0] - x) * step) / d; z += ((line[k][1] - z) * step) / d;
    const last = pts[pts.length - 1];
    if (Math.hypot(x - last[0], z - last[1]) >= DASH.leg) pts.push([x, z]);
  }
  return pts;
}
/** The courses: { name, from: where it starts, in words, start: [x, z], yaw: the way one leaves (0 looks south), marks: [[x, z] × 10] }. */
export const COURSES = WAYS.map(({ name, from, line, skip }) => {
  const pts = lay(line, skip), [sx, sz] = pts[0];
  return { name, from, start: [sx, sz], yaw: Math.atan2(pts[1][0] - sx, pts[1][1] - sz), marks: pts.slice(1) };
});

/**
 * The shortest way there is through a course: from its start into the reach of each mark in turn, as the crow
 * flies, with nothing in the way. → { length (m), points: where it passes each mark }. Nobody is through a course
 * in less than that length takes at a run — the board believes no time under it (`board()`), and the walker of
 * the checks runs it. (Each point in its turn is put where the way from the one before to the one after is the
 * shortest — on the straight line between them where that passes within the mark's reach, else on the edge of
 * the reach —, until nothing moves any more: the marks are too far apart for that to settle anywhere else.)
 */
export function shortest(course, reach = DASH.reach) {
  const marks = course.marks, pts = marks.map((m) => m.slice()), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const total = () => pts.reduce((sum, p, i) => sum + far(i ? pts[i - 1] : course.start, p), 0);
  for (let sweep = 0, was = Infinity; sweep < 400; sweep++) {
    for (let i = 0; i < pts.length; i++) {
      const a = i ? pts[i - 1] : course.start, b = pts[i + 1] || a, [cx, cz] = marks[i];
      // (the point of the line from a to b that is nearest the mark…)
      const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, k = l2 > 1e-12 ? Math.min(1, Math.max(0, ((cx - a[0]) * dx + (cz - a[1]) * dz) / l2)) : 0;
      const q = [a[0] + dx * k, a[1] + dz * k], off = far(q, marks[i]);
      if (off <= reach) { pts[i] = q; continue; }
      // (…or, on the edge of its reach, the one that makes the two legs the shortest: looked for round the circle, then closer)
      const at = (t) => [cx + Math.cos(t) * reach, cz + Math.sin(t) * reach], cost = (t) => { const p = at(t); return far(a, p) + far(p, b); };
      let best = Math.atan2(q[1] - cz, q[0] - cx), span = Math.PI / 2;
      for (let pass = 0; pass < 9; pass++, span /= 6) {
        let t0 = best;
        for (let j = -6; j <= 6; j++) { const t = t0 + (j / 6) * span; if (cost(t) < cost(best)) best = t; }
      }
      pts[i] = at(best);
    }
    const now = total();
    if (was - now < 1e-9) break;
    was = now;
  }
  return { length: total(), points: pts };
}
/**
 * The board of scores: a time in ms, the lower the better. Nobody is under the shortest of the ten courses run
 * flat out; a run that lasts longer than the limit is called off. (server/scores.js holds what the server believes.)
 */
export const board = () => ({ order: 'asc', min: Math.floor((Math.min(...COURSES.map((c) => shortest(c).length)) / DASH.pace) * 1000), max: DASH.limit * 1000 });

/** Which course is on at `now` (ms of the clock everybody shares) — and how long it still is (s). → { n, course, left } */
export function courseAt(now) {
  const slot = Math.floor(now / (DASH.every * 1000)), n = ((slot % COURSES.length) + COURSES.length) % COURSES.length;
  return { n, course: COURSES[n], left: DASH.every - (now / 1000 - slot * DASH.every) };
}

/** A run: on that course, begun at `t0` (s). `next`: the mark one runs to (0 … marks: over). */
export function newRun(n, t0) { return { n, t0, next: 0, time: 0, over: false, off: '' }; }
/**
 * A moment of a run: the runner is at (x, y, z) at `t` (s), and each mark stands on ground `y` high there
 * (`groundAt(x, z)`). → '' , 'mark' (one more passed), 'done' (the last: `run.time`, ms) or 'off' (`run.off` says why).
 */
export function stepRun(run, t, x, y, z, groundAt) {
  if (run.over) return '';
  const C = COURSES[run.n], m = C.marks[run.next];
  if (t - run.t0 > DASH.limit) { run.over = true; run.off = 'time'; return 'off'; }
  if (Math.hypot(x - m[0], z - m[1]) > DASH.reach || Math.abs(y - groundAt(m[0], m[1])) > DASH.high) return '';
  if (++run.next < C.marks.length) return 'mark';
  run.over = true; run.time = Math.max(1, Math.round((t - run.t0) * 1000));
  return 'done';
}
