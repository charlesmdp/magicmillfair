// Checks of Still Humming, the cave under the oasis (src/extras/under.js; its rules, rooms and wire in
// src/world/zones/games/under/). Without a browser (§16.1 of its spec): the 28 rooms hold together — each 32 × 18,
// every exit open on both sides at the same rows or columns, a hundred things (20 tins, 20 bulbs, 20 cogs, 30
// pages, the opener, the eight, the switch), seven of them buried, no room with more than ten objects; the rules —
// a full jump rises 27.8 px, 43.8 with the spring legs, a step of four tiles cannot be climbed without them and one
// of five can with them, the coyote time and the jump kept a moment; climbing; a hazard sends one back to the last
// safe spot and what one touched goes back to its place; the save is read back as it was written, and one that
// cannot be read starts the cave anew; the cave's own player goes down to the spring legs and back out of the cave.
// The eight abilities, each in numbers and each gate with the line it says (§5, §16.1.2): the umbrella's glide and
// the warm grating, the lamp's dark zones and photocells, the crank's shutter, valve and lift, hanging from iron,
// swimming, a vine, the counter's ticks and digging; what moves on the clock, and the windows the jets and the
// crusher leave. The search of §16.1.3 (search.js: the game's own step, places × programs, in rounds): check A — the
// cave can be finished —, check B — each ability is needed, the things lost the judge's —, check C — no order of play
// traps anyone. The cave's own bot plays a fresh cave to the switch (its time, its pace), and a clumsy one shows that
// hazards end nothing and that no gate opens without its key. With --full, the ten runs of the search again without
// its memo (every program played anew), which must give the very same rounds (some ten minutes more).
// Then in the running game (a headless browser): with its switch off nothing of it is in the world; switched on,
// the headframe stands by the valley path, its cage says "Take the lift down", a run starts, the bot plays the
// first stretch, what it found is kept when it comes back up and down again, and the world is left as it was.
// usage: node tools/under-test.mjs [--no-browser] [--no-duo] [--duo-only] [--full] [--skew=4000] [--shots=<folder>] [--pictures=<folder>]
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { check, done } from './lib/check.mjs';
import { stubOutside } from './lib/outside.mjs';
import * as R from '../src/world/zones/games/under/rules.js';
import * as W from '../src/world/zones/games/under/wire.js';
import * as SR from '../src/world/zones/games/under/search.js';
import * as SC from '../src/world/zones/games/under/score.js';
import { BOARDS as SERVER_BOARDS, beyondBots, cleanScore } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { PAGES, SIGNS, ABILITIES, REGIONS, SCREEN, MAP, lineWidth, LINE_PX } from '../src/world/zones/games/under/rooms.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const { UNDER: U, ROOMS, ROOM, OBJECTS, THINGS, RW, RH } = R;
const TS = U.tile, BH = U.body.h;

// ------------------------------------------------------------------------------------------------- the rooms
{
  check('28 rooms, each 32 × 18 tiles, each in its own cell of the 6 × 6 grid', ROOMS.length === 28 && ROOMS.every((r) => r.rows.length === RH && r.rows.every((row) => row.length === RW)) && new Set(ROOMS.map((r) => `${r.cell.c},${r.cell.r}`)).size === 28);
  // every exit open on both sides: a side opening meets the same rows of the neighbour; a floor opening the same
  // columns of the ceiling below — ladder to ladder, water to water; an edge with rock beyond it is shut
  const shut = (k) => '#=I*vsSL'.includes(k), wrong = []; // (what is solid for good: a hatch, rubble, a photocell door open)
  for (const A of ROOMS) {
    const east = R.roomAtCell(A.cell.c + 1, A.cell.r), south = R.roomAtCell(A.cell.c, A.cell.r + 1);
    for (let r = 0; r < RH; r++) {
      const a = A.rows[r][RW - 1], b = east >= 0 ? ROOMS[east].rows[r][0] : '#';
      if (shut(a) !== shut(b)) wrong.push(`${A.id}|${east >= 0 ? ROOMS[east].id : 'rock'} r${r}`);
      const w = A.rows[r][0], west = R.roomAtCell(A.cell.c - 1, A.cell.r);
      if (west < 0 && !shut(w)) wrong.push(`${A.id} west r${r} into rock`);
    }
    for (let c = 0; c < RW; c++) {
      const a = A.rows[RH - 1][c], b = south >= 0 ? ROOMS[south].rows[0][c] : '#';
      if (shut(a) !== shut(b) || (a === 'H') !== (b === 'H') || ('~TBGP'.includes(a) && !'~TBGP'.includes(b))) wrong.push(`${A.id}/${south >= 0 ? ROOMS[south].id : 'rock'} c${c}`);
      const n = A.rows[0][c], north = R.roomAtCell(A.cell.c, A.cell.r - 1);
      if (north < 0 && !shut(n) && !(A.id === 'A1' && c === 15)) wrong.push(`${A.id} north c${c} into rock`);
    }
  }
  check('every exit is open on both sides at the same rows or columns (ladder to ladder, water to water); no edge opens into rock but the ladder out of A1', wrong.length === 0, wrong.slice(0, 8).join(', '));
  const count = {};
  for (const t of THINGS) count[t.kind] = (count[t.kind] || 0) + 1;
  const abilities = THINGS.filter((t) => t.kind >= '1' && t.kind <= '8').map((t) => t.kind).sort().join('');
  check('a hundred things: 20 tins, 20 bulbs, 20 cogs, 30 pages, the tin opener, the eight, the switch — seven of them buried', THINGS.length === 100 && count.t === 20 && count.b === 20 && count.g === 20 && count.p === 30 && count.o === 1 && abilities === '12345678' && count.E === 1 && THINGS.filter((t) => t.buried).length === 7, JSON.stringify(count));
  const most = Math.max(...OBJECTS.map((o) => o.length));
  check('no room has more than ten objects (the wire carries ten bits a room); the most are B3 and G1, with seven', most <= 10 && OBJECTS[ROOM.B3.n].length === 7 && OBJECTS[ROOM.G1.n].length === 7, `${most} at the most`);
  check('every room has at least one thing to find', ROOMS.every((r) => THINGS.some((t) => t.room === r.n)));
  const pagesAt = THINGS.filter((t) => t.kind === 'p').map((t) => `${ROOMS[t.room].id},${t.c},${t.r}`);
  check('each of the thirty pages has its line, where the maps put it; each sign its words; each of the eight its card', PAGES.length === 30 && PAGES.every((p) => pagesAt.includes(`${p.at},${p.c},${p.r}`)) && ROOMS.filter((r) => r.rows.some((row) => row.includes('!'))).every((r) => SIGNS[r.id]) && ABILITIES.slice(1).every((a) => a.name && a.card && a.how));
}

// ------------------------------------------------------------------------------------------------- the rules
const withGear = (...kinds) => { const p = R.freshProgress(); for (const k of kinds) { const t = THINGS.find((q) => q.kind === k); R.setObject(p, t.room, t.k); } return p; };
/** A body put at room px (x, y) of a room, and stepped with `drive(i, b) → input` for at most `n` steps, or until `stop`. */
const play = (room, x, y, p, drive, n = 600, stop = null) => {
  const o = R.originOf(ROOM[room].n), env = R.envOf(p), b = R.bodyAt(o.x + x, o.y + y);
  let top = b.y, hurt = 0;
  for (let i = 0; i < n; i++) { const h = R.step(b, { dir: 0, jump: false, up: false, down: false, ...drive(i, b) }, env); top = Math.min(top, b.y); if (h) { hurt = h; break; } if (stop?.(b, i)) break; }
  return { b, rise: o.y + y - top, x: b.x - o.x, y: b.y - o.y, hurt };
};
{
  const plain = play('A1', 8 * 8 + 4, 120, R.freshProgress(), () => ({ jump: true }), 300, (b, i) => i > 3 && b.ground);
  const spring = play('A1', 8 * 8 + 4, 120, withGear('1'), () => ({ jump: true }), 300, (b, i) => i > 3 && b.ground);
  check('a full jump rises 27.8 px (3.47 tiles); with the spring legs, 43.8 (5.48 tiles)', Math.abs(plain.rise - 27.8) <= 0.2 && Math.abs(spring.rise - 43.8) <= 0.2, `${plain.rise.toFixed(2)} px, ${spring.rise.toFixed(2)} px`);
  const tap = play('A1', 8 * 8 + 4, 120, withGear('1'), (i) => ({ jump: i === 0 }), 300, (b, i) => i > 3 && b.ground);
  check('a tap, with the springs: a hop of about a tile and a half', tap.rise > 10 && tap.rise < 14, `${tap.rise.toFixed(2)} px`);
  // a step of four tiles: A1's west wall (c0–5, its top on r11) from the floor of r15, with a running start
  const up = (p) => { let best = 999; for (let x = 52; x <= 76; x += 1.5) for (const hold of [60, 200]) { const r = play('A1', x, 120, p, (i) => ({ dir: -1, jump: i >= 6 && i < 6 + hold }), 260, (b, i) => i > 12 && b.ground); best = Math.min(best, r.y); } return best; };
  const plainBest = up(R.freshProgress()), springBest = up(withGear('1'));
  check('a step of four tiles cannot be climbed without the springs, and can with them (A1\'s west doorway)', plainBest === 120 && springBest === 88, `the highest floor reached: ${plainBest} without, ${springBest} with (the step's top: 88)`);
  // a step of five tiles with the springs: B2's top shelf, from the bunks? — A1's shelf over its west wall (r6) from the wall's top (r11)
  const five = (() => { let best = 999; for (let x = 28; x <= 46; x += 1) { const r = play('A1', x, 88, withGear('1'), (i) => ({ dir: -1, jump: i < 200 }), 260, (b, i) => i > 12 && b.ground); best = Math.min(best, r.y); } return best; })();
  check('a step of five tiles can be climbed with the springs (A1\'s shelf, 3.8 px to spare)', five === 48, `the highest floor reached: ${five} (the shelf: 48)`);
  // the coyote time: a jump pressed 11 steps after walking off an edge still jumps; 13 steps after, it does not
  const coyote = (late) => { let off = -1; const r = play('A1', 232, 88, R.freshProgress(), (i, b) => { if (off < 0 && !b.ground) off = i; return { dir: -1, jump: off >= 0 && i - off >= late }; }, 120, (b, i) => off >= 0 && i - off > late + 2); return r.b.vy < -100; };
  check('the coyote time: for 12 steps after walking off an edge one can still jump (the 12th: yes; the 13th: no)', coyote(11) && !coyote(12), `${coyote(11)} / ${coyote(12)}`);
  // the buffer: a jump pressed 14 steps before landing jumps on landing; 17 before, it does not
  const buffer = (early) => { let landed = -1, jumped = false; const o = R.originOf(ROOM.A1.n), env = R.envOf(R.freshProgress()), b = R.bodyAt(o.x + 68, o.y + 100, 'free'); b.ground = false; let land = -1; { const c = { ...b }; for (let i = 0; i < 200; i++) { R.step(c, { dir: 0, jump: false, up: false, down: false }, env); if (c.ground) { land = i; break; } } } for (let i = 0; i < 200; i++) { const press = i === land - early; R.step(b, { dir: 0, jump: press, up: false, down: false }, env); if (b.ground && landed < 0) landed = i; if (landed >= 0 && b.vy < -50) { jumped = true; break; } if (landed >= 0 && i > landed + 4) break; } return jumped; };
  check('a press of jump is kept 15 steps: pressed 13 steps before the step that lands, it jumps as the feet touch (a hop: it was let go); 14 before, not', buffer(13) && !buffer(14), `${buffer(13)} / ${buffer(14)}`);
  // a head that meets a ceiling: met as it crosses into the tile, not a step late — a running jump under every dry
  // 3-tile ceiling of the cave (with and without the springs) keeps its speed across (80 px/s until a wall is right
  // ahead), never moves backwards, and never has its body inside a solid tile
  const ceilings = (() => {
    const out = { jumps: 0, bumped: 0, back: [], inside: [], slowed: [] };
    for (const kinds of [[], ['1']]) {
      const env = R.envOf(withGear(...kinds)), solid = env.solid;
      for (const room of ROOMS) for (let r = 4; r < RH; r++) for (let c = 2; c < RW - 2; c++) {
        const tx = room.cell.c * RW + c, ty = room.cell.r * RH + r, row = (y, dx = 0) => [-1, 0, 1].every((e) => solid(tx + e + dx, y));
        if (!row(ty) || !row(ty - 4) || [1, 2, 3].some((d) => [-1, 0, 1].some((e) => solid(tx + e, ty - d) || env.water(tx + e, ty - d)))) continue;
        for (const dir of [1, -1]) {
          const b = R.bodyAt(tx * TS + 4, ty * TS, 'free'), at = `${room.id} ${c},${r} ${dir > 0 ? '→' : '←'}${kinds.length ? ' springs' : ''}`;
          b.vx = dir * U.run; b.face = dir; out.jumps++;
          let hit = false;
          for (let i = 0; i < 60; i++) {
            const x0 = b.x, vy0 = b.vy;
            R.step(b, { dir, jump: true, up: false, down: false }, env);
            if (vy0 < 0 && b.vy === 0 && !b.ground) hit = true;
            if ((b.x - x0) * dir < -1e-9) out.back.push(at);
            const rows = [Math.floor((b.y - BH) / TS), Math.floor((b.y - 1e-6) / TS)], cols = [Math.floor((b.x - 3) / TS), Math.floor((b.x + 3 - 1e-6) / TS)];
            if (rows.some((ry) => cols.some((cx) => solid(cx, ry)))) out.inside.push(at);
            if (Math.abs(b.vx) < U.run - 1e-9 && !rows.some((ry) => solid(Math.floor((b.x + dir * 3.01) / TS), ry))) out.slowed.push(at);
            if (b.ground && i > 3) break;
          }
          if (hit) out.bumped++;
        }
      }
    }
    return out;
  })();
  check(`a head meets a ceiling as it crosses into it: ${ceilings.jumps} running jumps under the cave's dry 3-tile ceilings (with and without the springs) bump it, keep 80 px/s across until a wall is right ahead, never move backwards, never have the body inside a solid tile`, ceilings.jumps >= 100 && ceilings.bumped === ceilings.jumps && !ceilings.back.length && !ceilings.inside.length && !ceilings.slowed.length, { jumps: ceilings.jumps, bumped: ceilings.bumped, back: ceilings.back.slice(0, 4), inside: ceilings.inside.slice(0, 4), slowed: ceilings.slowed.slice(0, 4) });
  // climbing: 48 px/s
  const climb = (() => { const o = R.originOf(ROOM.A2.n), env = R.envOf(R.freshProgress()), b = R.bodyAt(o.x + 164, o.y + 80, 'ladder'); for (let i = 0; i < 120; i++) R.step(b, { dir: 0, jump: false, up: true, down: false }, env); return o.y + 80 - b.y; })();
  check('a ladder is climbed at 48 px/s', Math.abs(climb - 48) < 0.1, `${climb.toFixed(2)} px in a second`);
}
{
  // a hazard: A4's acid sends one back to the last safe spot, in 0.7 s, and what was touched goes back to its place
  const save = R.freshSave(), a4 = R.originOf(ROOM.A4.n);
  save.at = { room: 'A4', x: 15 * 8 + 4, y: 120 };
  const page = THINGS.find((t) => t.kind === 'p' && ROOMS[t.room].id === 'A4'); save.rooms[page.room] |= 1 << page.k; // (the page by the wreck already read)
  const run = R.newRun(save, 100);
  let t = 100, hurt = null, back = null;
  const evs = [];
  for (let i = 0; i < 400 && !back; i++) { t += 1 / 120; for (const e of R.advance(run, t, () => ({ dir: -1, jump: false, up: false, down: false }))) { evs.push(e.type); if (e.type === 'hurt') hurt = t; if (e.type === 'back') back = t; } }
  const fresh = R.newRun(save, 100);
  check('acid sends the robot back to its last safe spot, frozen 0.35 s, faded out, put back at 0.5 s; a slip is counted', hurt && back && Math.abs(back - hurt - 0.5) < 0.02 && run.slips === 1 && Math.abs(run.b.x - (a4.x + fresh.safe.x - R.originOf(ROOM.A4.n).x)) < 30 && run.b.ground, { hurt: hurt && (hurt - 100).toFixed(2), back: back && (back - 100).toFixed(2), at: [(run.b.x - a4.x).toFixed(1), (run.b.y - a4.y).toFixed(1)] });
  const safeOk = run.safe.x - a4.x >= 13 * 8 + 3 + 8;
  check('the safe spot is never within a tile of the acid', safeOk, `${(run.safe.x - a4.x).toFixed(1)} px (the acid ends at ${13 * 8})`);
}
{
  // the save: written and read back identical; an unreadable one starts anew
  const run = R.newRun(null, 50), bot = R.routeBot();
  let t = 50;
  for (let i = 0; i < 120 * 16; i++) { t += 1 / 120; R.advance(run, t, (r) => bot.input(r)); }
  const s = R.saveOf(run), back = R.readSave(JSON.stringify(s));
  check('the save is read back as it was written (what was found, the rooms seen, where one was, the time)', back.ok && JSON.stringify(back.save) === JSON.stringify({ ...s, rooms: s.rooms.map((v) => v >>> 0) }) && R.foundOf({ rooms: back.save.rooms, seen: 0 }) === R.foundOf(run.p) && R.foundOf(run.p) >= 2, `${R.foundOf(run.p)} found, in ${s.at.room}`);
  const bad = ['{', '{"v":2}', JSON.stringify({ ...s, rooms: [1, 2] }), ...['Z9', 'constructor', '__proto__', 'toString'].map((room) => JSON.stringify({ ...s, at: { room, x: 1, y: 1 } }))].map((text) => R.readSave(text));
  check('a save that cannot be read starts the cave anew (and says so) — a room that is none of its own ("constructor", "__proto__"…) too; none at all starts it too', bad.every((r) => !r.ok && R.foundOf({ rooms: r.save.rooms }) === 0 && r.save.at === null && R.newRun(r.save, 1).room === ROOM.A1.n) && R.readSave(null).ok);
  const again = R.newRun(back.save, 900);
  check('coming back, one starts at one\'s last safe spot', Math.abs(again.b.x - run.safe.x) < 0.01 && Math.abs(again.b.y - run.safe.y) < 0.01 && !again.first);
}
{
  // the cave's own player: the first stretch — down to the spring legs and back out by the ladder of A1
  const run = R.newRun(null, 1000), bot = R.routeBot(), found = [];
  let t = 1000;
  for (let i = 0; i < 120 * 90 && !run.up; i++) { t += 1 / 120; for (const e of R.advance(run, t, (r) => bot.input(r))) if (e.type === 'take') found.push(e.kind); }
  const rooms = ROOMS.filter((r) => (run.p.seen >> r.n) & 1).map((r) => r.id).join(' ');
  check('the bot goes down A1 to A4, takes the spring legs, climbs the Sinkhole\'s three steps and its hole, and leaves by the ladder of A1 — without a slip', run.up && found.includes('1') && run.slips === 0 && rooms === 'A1 A2 A3 A4', { seconds: (t - 1000).toFixed(1), found: found.join(''), rooms, slips: run.slips });
}

// ------------------------------------------------------------------------------------------- the eight abilities
// (§5 and §16.1.2: each in numbers, each with the line its gate says without it)
const NOI = () => ({ dir: 0, jump: false, up: false, down: false });
/** A run whose robot stands at room px (x, y) of a room, with some of the eight (their digits). */
const runAt = (room, x, y, kinds = [], extra = null) => {
  const save = R.freshSave();
  for (const k of kinds) { const t = THINGS.find((q) => q.kind === k); save.rooms[t.room] |= 1 << t.k; }
  extra?.(save);
  save.at = { room, x, y };
  return R.newRun(save, 3000);
};
/** Steps a run `n` times with an input (↑ used on the first, as the game does on a press): the events of these steps. */
const stepRun = (run, inp, n = 1, useIt = false) => { const evs = []; for (let i = 0; i < n; i++) { R.advance(run, (run.k + 1.5) * U.step, (r) => { if (useIt && i === 0) r.used = R.use(r); return inp; }); evs.push(...run.events); } return evs; };
const lines = (evs) => evs.filter((e) => e.type === 'gate').map((e) => e.line);
const at = (room, c, r) => ({ x: R.originOf(ROOM[room].n).x + c * TS, y: R.originOf(ROOM[room].n).y + r * TS });
{
  // the umbrella: held while falling, a glide of 28 px/s; over a warm grating, a rise of 110 px/s
  const fall = (kinds) => { const o = at('A4', 12, 4), b = R.bodyAt(o.x + 4, o.y, 'free'), env = R.envOf(withGear(...kinds)); b.ground = false; for (let i = 0; i < 60; i++) R.step(b, { ...NOI(), jump: true }, env); return b; }; // (half a second: in the air yet)
  const glide = fall(['1', '2']), plain = fall(['1']);
  const vent = (kinds) => { const o = at('C2', 26, 14), b = R.bodyAt(o.x + 4, o.y, 'free'), env = R.envOf(withGear(...kinds)); b.ground = false; b.vy = 10; let low = 0; for (let i = 0; i < 80; i++) { R.step(b, { ...NOI(), jump: true }, env); low = Math.min(low, b.vy); } return low; };
  check('the umbrella: held while falling it opens and brakes the fall to 28 px/s (without it: 200 px/s); over a warm grating (C2) it rises at 110 px/s', Math.abs(glide.vy - U.glide) < 1e-9 && glide.umb && plain.vy === U.maxFall && Math.abs(vent(['1', '2']) + U.ventRise) < 1e-9 && vent(['1']) >= 0, { glide: glide.vy, without: plain.vy, rise: vent(['1', '2']) });
}
{
  // the head lamp: a dark zone turns one back without it ("Too dark…"), not with it; a photocell door opens for good within 40 px of it
  const dark = (kinds) => { // (from its lit east end into the dark over its floor — the live coils start at column 22)
    const run = runAt('B4', 26 * TS + 4, 14 * TS, kinds), o = R.originOf(ROOM.B4.n), evs = [];
    for (let i = 0; i < 150; i++) evs.push(...stepRun(run, { ...NOI(), dir: run.b.x - o.x > 23 * TS + 4 ? -1 : 0 }));
    return { hurt: evs.filter((e) => e.type === 'hurt').map((e) => e.kind), lines: lines(evs), x: run.b.x - o.x, dark: R.darkAtRoom(ROOM.B4.n, run.b.x - o.x, run.b.y - o.y) };
  };
  const no = dark(['1']), yes = dark(['1', '3']);
  const door = (() => { const run = runAt('C1', 9 * TS + 4, 11 * TS, ['1', '3']), k = R.objectOfKind(ROOM.C1.n, 'D'); let opened = null; for (let i = 0; i < 200 && opened === null; i++) { const before = R.has(run.p, ROOM.C1.n, k); stepRun(run, { ...NOI(), dir: 1 }); if (!before && R.has(run.p, ROOM.C1.n, k)) opened = run.b.x - R.originOf(ROOM.C1.n).x; } return { opened, gap: opened === null ? null : 15 * TS - opened, solid: run.env.solid(R.originOf(ROOM.C1.n).x / TS + 15, R.originOf(ROOM.C1.n).y / TS + 9) }; })();
  check('the head lamp: B4\'s dark half turns the robot back without it ("Too dark to go on…"), and lets it in with it; C1\'s photocell door opens for good as the lamp comes within 40 px of it', no.hurt[0] === R.HAZARD.dark && no.lines.includes('dark') && !yes.hurt.length && yes.dark && door.gap !== null && door.gap <= U.lamp.door && door.gap > U.lamp.door - 1 && !door.solid, { without: no, with: yes, door });
}
{
  // the crank: A2's shutter (and its wheel), the valve of D2's steam wall, the lift — 18 tiles in 3 s, the rider carried
  const shutter = (kinds) => { const run = runAt('A2', 29 * TS + 4, 14 * TS, kinds); const evs = stepRun(run, NOI(), 1, true); stepRun(run, NOI(), 70); return { used: run.used, lines: lines(evs), open: R.has(run.p, ROOM.A2.n, R.objectOfKind(ROOM.A2.n, 'h')) }; };
  const s0 = shutter(['1']), s1 = shutter(['1', '4']);
  const valve = (() => { const run = runAt('D2', 18 * TS + 4, 14 * TS, ['1', '3', '4']), o = R.originOf(ROOM.D2.n); const before = run.env.hazardAt(o.x / TS + 25, o.y / TS + 13); stepRun(run, NOI(), 1, true); stepRun(run, NOI(), 70); return { used: run.used, before, after: run.env.hazardAt(o.x / TS + 25, o.y / TS + 13) }; })();
  const lift = (() => { const run = runAt('C3', 13 * TS + 4, 14 * TS, ['1', '4']); stepRun(run, NOI(), 2); const used = R.use(run); let n = 0; while (run.lift.v && n < 1000) { stepRun(run, NOI()); n++; } return { used, steps: n, y: run.lift.y, rider: run.b.y, ground: run.b.ground, room: ROOMS[run.room].id }; })();
  check('the crank: without it A2\'s shutter says "A socket for a crank…"; with it ↑ opens its group for good; D2\'s wheel turns the valve and its steam wall stops', s0.used === 'need' && s0.lines.includes('crank') && !s0.open && s1.used === 'open' && s1.open && valve.used === 'valve' && valve.before === R.HAZARD.steam && valve.after === 0, { without: s0, with: s1, valve });
  check('…and ↑ standing on the lift sends it to its other stop: 18 tiles in 3 s (360 steps), the rider carried down into the Service Shaft', lift.used === 'ride' && Math.abs(lift.steps - 360) <= 1 && lift.y === R.LIFT.bottom && Math.abs(lift.rider - R.LIFT.bottom) < 1e-6 && lift.ground && lift.room === 'C5' && R.LIFT.bottom - R.LIFT.top === 18 * TS, lift);
}
{
  // the magnet hands: a head that hits riveted iron while rising hangs there (without them: "Riveted iron…"); along it at 48 px/s
  const hit = (kinds) => { const run = runAt('E2', 9 * TS + 4, 14 * TS, kinds); const evs = stepRun(run, { ...NOI(), jump: true }, 30); return { mode: run.b.mode, lines: lines(evs) }; };
  const m0 = hit(['1']), m1 = hit(['1', '5']);
  const along = (() => { const o = at('E4', 10, 9), env = R.envOf(withGear('1', '5')), b = R.bodyAt(o.x + 4, o.y + BH, 'hang'); const x0 = b.x; for (let i = 0; i < 120; i++) R.step(b, { ...NOI(), dir: 1 }, env); return { moved: b.x - x0, mode: b.mode }; })();
  check('the magnet hands: a jump into E2\'s test iron hangs from it with them, and bumps without ("Riveted iron. If only I could stick to it."); hanging, ← → go along it at 48 px/s (E4)', m1.mode === 'hang' && m0.mode !== 'hang' && m0.lines.includes('iron') && Math.abs(along.moved - U.hang) < 1e-6 && along.mode === 'hang', { without: m0, with: m1, along });
}
{
  // the sealed casing: water shorts the robot without it ("Water and robots do not mix…"); with it, 56 px/s, a stroke −120
  const dip = (kinds) => { const run = runAt('E4', 2 * TS + 4, 12 * TS, kinds); const evs = stepRun(run, { ...NOI(), dir: 1 }, 90); return { hurt: evs.filter((e) => e.type === 'hurt').map((e) => e.kind), lines: lines(evs), mode: run.b.mode }; };
  const w0 = dip(['1']), w1 = dip(['1', '6']);
  const o = at('E4', 12, 17), env = R.envOf(withGear('1', '6'));
  const across = R.bodyAt(o.x + 4, o.y, 'swim'); across.ground = false; across.y -= 2;
  for (let i = 0; i < 60; i++) R.step(across, { ...NOI(), dir: 1 }, env);
  const up = R.bodyAt(o.x + 4, o.y - 2, 'swim'); up.ground = false;
  for (let i = 0; i < 20; i++) R.step(up, { ...NOI(), up: true }, env);
  const stroke = R.bodyAt(o.x + 4, o.y - 2, 'swim'); stroke.ground = false; R.step(stroke, { ...NOI(), jump: true }, env);
  check('the sealed casing: E4\'s water shorts the robot without it ("Water and robots do not mix…"); with it one swims — 56 px/s across and up, a stroke of 120 px/s', w0.hurt[0] === R.HAZARD.water && w0.lines.includes('water') && !w1.hurt.length && w1.mode === 'swim' && Math.abs(across.vx - U.swim.speed) < 1e-9 && Math.abs(up.vy + U.swim.speed) < 1e-9 && Math.abs(stroke.vy + U.swim.stroke) < 1e-9, { without: w0, with: w1.mode, across: across.vx, up: up.vy, stroke: stroke.vy });
}
{
  // the bean seeds: ↑ by soft soil — without them "Soft soil…"; with them a vine grows in 1 s, a ladder, 16 tiles at the most
  const plant = (kinds) => { const run = runAt('A3', 10 * TS + 4, 17 * TS, kinds), o = R.originOf(ROOM.A3.n); const evs = stepRun(run, NOI(), 1, true); const at1 = run.env.ladder(o.x / TS + 10, o.y / TS + 16); stepRun(run, NOI(), 125); return { used: run.used, lines: lines(evs), before: at1, after: run.env.ladder(o.x / TS + 10, o.y / TS + 16), vine: run.env.vines.map((v) => v.ty - v.top) }; };
  const v0 = plant(['1']), v1 = plant(['1', '7']);
  const g2 = withGear('1', '7', '8'); R.setObject(g2, ROOM.G1.n, R.objectOfKind(ROOM.G1.n, 'x')); R.setObject(g2, ROOM.G2.n, R.objectOfKind(ROOM.G2.n, '*'));
  const into = R.envOf(g2).vines.find((v) => v.room === ROOM.G2.n), top = into && { room: ROOMS[R.roomOfTile(into.tx, into.top)].id, row: into.top % RH, free: !R.envOf(g2).solid(into.tx, into.top - 1) };
  check('the bean seeds: without them A3\'s soil says "Soft soil. Something could grow here."; with them ↑ grows a vine in 1 s, a ladder up to the roots\' crown — 16 tiles; G2\'s grows up into G1 and stops at 16 tiles though the shaft goes on', v0.used === 'need' && v0.lines.includes('soil') && v1.used === 'plant' && !v1.before && v1.after && v1.vine[0] === 16 && into && into.ty - into.top === U.vine.max && top.room === 'G1' && top.free, { without: v0, with: v1, g2: top });
}
{
  // the Geiger counter: it ticks 1 + 15·(1 − d/96)² a second for what is buried within 96 px; ↑ digs it — without it "It sounds hollow."
  const dig = (kinds) => { const run = runAt('A1', 9 * TS + 4, 15 * TS, kinds); const n0 = R.foundOf(run.p), evs = stepRun(run, NOI(), 1, true); stepRun(run, NOI(), 70); return { used: run.used, lines: lines(evs), found: R.foundOf(run.p) - n0 }; };
  const d0 = dig(['1']), d1 = dig(['1', '8']);
  const far = R.geigerAt(R.bodyAt(at('A1', 15, 15).x + 4, at('A1', 15, 15).y), withGear('8')), d = Math.hypot(6 * TS, 2), want = 1 + 15 * (1 - d / U.geiger.range) ** 2;
  const none = R.geigerAt(R.bodyAt(at('A1', 26, 15).x + 4, at('A1', 26, 15).y - 30), withGear('8'));
  check('the Geiger counter: within 96 px of A1\'s buried cog it ticks 1 + 15·(1 − d/96)² a second, silent beyond; ↑ by it digs it up in 0.5 s and it is taken — without it "It sounds hollow."', d0.used === 'need' && d0.lines.includes('hollow') && d0.found === 0 && d1.used === 'dig' && d1.found === 1 && far && Math.abs(far.d - d) < 1e-9 && Math.abs(far.rate - want) < 1e-9 && !far.dig && none === null, { without: d0, with: d1, ticks: far && +far.rate.toFixed(3) });
}
{
  // "↑ Dig" says what ↑ does: at every place one can stand on, in every room, at every half pixel across — with the
  // eight, before the end and after it (the express cages lit) — wherever the counter says "↑ Dig", ↑ digs there and
  // what was buried is dug (A1 by the cage and A2 by the well's sign said it while ↑ rode the cage or read the sign)
  const ALL8 = (save, done) => { for (const k of '12345678') { const t = THINGS.find((q) => q.kind === k); save.rooms[t.room] |= 1 << t.k; } if (done) { const t = THINGS.find((q) => q.kind === 'E'); save.rooms[t.room] |= 1 << t.k; save.ended = true; } };
  let shown = 0, other = 0;
  const wrong = [], rooms = new Set();
  for (const done of [false, true]) {
    const p = R.freshProgress(); ALL8(p, done);
    const env = R.envOf(p);
    for (const Rm of ROOMS) for (let r = 1; r < RH; r++) for (let x = 3; x <= 253; x += 0.5) {
      const wx = Rm.cell.c * RW * TS + x, wy = Rm.cell.r * RH * TS + r * TS, c0 = Math.floor((wx - 3) / TS), c1 = Math.floor((wx + 3 - 1e-6) / TS), ty = Math.floor(wy / TS);
      if (![c0, c1].some((c) => env.solid(c, ty) || env.oneWay(c, ty))) continue; // (something under the feet)
      let free = true;
      for (let yy = Math.floor((wy - BH) / TS); yy <= Math.floor((wy - 1e-6) / TS); yy++) for (const c of [c0, c1]) if (env.solid(c, yy)) free = false;
      if (!free) continue;
      const b = R.bodyAt(wx, wy), g = R.geigerAt(b, p);
      if (!g?.dig) { if (R.usable(b, p, R.gearOf(p)).some((a) => a.what === 'dig')) other++; continue; }
      shown++; rooms.add(Rm.id);
      const run = runAt(Rm.id, x, r * TS, [], (s) => ALL8(s, done));
      stepRun(run, NOI(), 2);
      const k = R.usable(run.b, run.p, R.gearOf(run.p))[0]?.k, before = run.p.rooms[Rm.n];
      stepRun(run, NOI(), 1, true);
      const used = run.used;
      stepRun(run, NOI(), 75);
      if (used !== 'dig' || run.p.rooms[Rm.n] === before || !R.has(run.p, Rm.n, k)) wrong.push(`${done ? 'after' : 'before'} the end, ${Rm.id} x ${x} r${r}: ↑ did ${used}`);
    }
  }
  check(`"↑ Dig" says what ↑ does: at each of the ${shown} places where one stands and the counter says it (${[...rooms].sort().join(' ')}, before and after the end), ↑ digs there and what was buried is dug; nowhere is a dig within reach that the counter keeps quiet about`, shown > 100 && rooms.size >= 7 && wrong.length === 0 && other === 0, { shown, other, wrong: wrong.slice(0, 4) });
}
{
  // the clock (§16.1.8): what moves by itself, twice, gives the same; a period later, the same; the jets' phases by their rank
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let ok = true;
  for (let t = 1000; t < 1060; t += 0.37) { const D2 = ROOM.D2.n, D4 = ROOM.D4.n, B1 = ROOM.B1.n; if (!same(R.movingAt(D2, t), R.movingAt(D2, t)) || !same(R.movingAt(D2, t).map((m) => m.on), R.movingAt(D2, t + 2.8).map((m) => m.on)) || Math.abs(R.movingAt(D4, t).find((m) => m.kind === 'crusher').y - R.movingAt(D4, t + 3).find((m) => m.kind === 'crusher').y) > 1e-6 || !same(R.movingAt(B1, t).map((m) => m.on), R.movingAt(B1, t + 2.8).map((m) => m.on))) ok = false; }
  const phases = R.JETS.map((j) => `${ROOMS[j.room].id}:${+j.phase.toFixed(2)}`).join(' ');
  check('the clock: movingAt(room, t) twice gives the same, and the same a period later (the jets 2.8 s, the crusher 3 s); the jets\' phases are their rank × 0.9 s, B1\'s two then D2\'s three', ok && phases === 'B1:0 B1:0.9 D2:1.8 D2:2.7 D2:3.6', phases);
  // the hazards on the clock (§16.1.3): every jet and the crusher leave a window of at least 1.2 s, and a safe tile within 3 tiles on each side
  const all = withGear('1', '2', '3', '4', '5', '6', '7', '8'), env = R.envOf(all);
  const standing = (tx, ty) => { if (!(env.solid(tx, ty) || env.oneWay(tx, ty))) return false; const x = tx * TS + 4, y = ty * TS; for (let r = Math.floor((y - 12) / TS); r <= Math.floor((y - 1e-6) / TS); r++) if (env.solid(tx, r)) return false; return !env.hurts(x - 3, y - 12, x + 3, y) && !SR.inSweep(x - 3, y - 12, x + 3, y); };
  const windows = [];
  const longest = (hurtAt, period) => { let best = 0, run = 0; const n = Math.round(period / U.step) * 2; for (let i = 0; i < n; i++) { if (hurtAt(i * U.step)) run = 0; else { run++; best = Math.max(best, run); } } return Math.min(best, n / 2) * U.step; };
  for (const j of R.JETS) {
    const x = j.tx * TS + 4, y = j.ty * TS;
    const w = longest((t) => { env.t = t; return env.hurts(x - 3, y - 12, x + 3, y) !== 0; }, U.jets.on + U.jets.off);
    const sides = [-1, 1].map((s) => [1, 2, 3].some((d) => standing(j.tx + s * d, j.ty)));
    windows.push({ at: `${ROOMS[j.room].id} ${j.c},${j.r}`, window: +w.toFixed(3), safe: sides.every(Boolean) });
  }
  { const C = R.CRUSHER, f = C.top1 / TS + 2; for (const tx of [C.tx, C.tx + 1]) { const x = tx * TS + 4, y = f * TS; const w = longest((t) => { env.t = t; return env.hurts(x - 3, y - 12, x + 3, y) !== 0; }, U.crusher.period); const sides = [-1, 1].map((s) => [1, 2, 3].some((d) => standing((s < 0 ? C.tx : C.tx + 1) + s * d, f))); windows.push({ at: `${ROOMS[C.room].id} crusher ${tx % RW}`, window: +w.toFixed(3), safe: sides.every(Boolean) }); } }
  env.t = null;
  check('the hazards on the clock: each steam jet and the crusher leave a window of at least 1.2 s to pass, and a safe tile to wait on within 3 tiles on each side', windows.length === 7 && windows.every((w) => w.window >= 1.2 && w.safe), windows);
}
{
  // the decor that speaks (§7): ↑ before the Ticket Hall's vending machine and news stand opens their words as a card
  // (a read, closed by ↑ or Space); a step aside, nothing
  const speak = (c) => { const run = runAt('C1', c * TS + 4, 11 * TS, ['1']); const evs = stepRun(run, NOI(), 1, true); return { used: run.used, said: evs.filter((e) => e.type === 'speak').map((e) => e.id).join(''), read: run.hold.read > 0 }; };
  const v = speak(12), n = speak(8), none = speak(11);
  check('the decor that speaks: ↑ before the Ticket Hall\'s vending machine, or its news stand, opens its words as a card; a step aside, nothing', v.used === 'speak' && v.said === 'vending' && v.read && n.said === 'news' && none.used === null && !none.said, { vending: v, news: n, aside: none });
}
{
  // a hazard's burst says what it was (§9), for whoever watches too — the wire says only HURT: at each of a run's HURT
  // samples, what hurtKindAt reads from where the robot is, the room's tiles and the clock is what hurt it — acid, the
  // live rail, live coils, glass, water, the steam wall, the dark (backing out of it), a jet, the crusher
  const CASES = [['A4', 15, 15, ['1'], -1], ['C3', 20, 16, ['1'], 1], ['B4', 7, 14, ['1', '3'], 1], ['C4', 19, 14, ['1'], 1], ['E4', 2, 12, ['1'], 1], ['D2', 24, 14, ['1', '3'], 1], ['B4', 26, 14, ['1'], -1], ['B1', 13, 11, ['1'], 0], ['D4', 16, 15, ['1', '3'], 0]];
  const got = [], wrong = [];
  for (const [room, c, r, kinds, dir] of CASES) {
    const run = runAt(room, c * TS + 4, r * TS, kinds);
    let kind = 0, read = 0;
    for (let i = 0; i < 120 * 8 && !(kind && !run.hurt); i++) {
      R.advance(run, (run.k + 1.5) * U.step, () => ({ dir: kind ? 0 : dir, jump: false, up: false, down: false }));
      for (const e of run.events) if (e.type === 'hurt' && !kind) kind = e.kind;
      if (run.hurt && run.pose === W.POSE.HURT && run.k % R.STEPS_PER_TICK === 0) { const s = R.sampleOf(run, 0), k = R.hurtKindAt(s.room, s.x, s.y, R.gearOf(run.p), R.bitsOf(run.p, s.room), run.k * U.step); read++; if (k !== kind) wrong.push(`${room} ${c},${r}: ${k} for ${kind}`); }
    }
    got.push(`${room}:${kind}×${read}`);
  }
  check('a hazard\'s burst says what it was, for whoever watches too (the wire says only HURT): at every HURT sample of a robot caught in acid, on the live rail, on live coils, in glass, in water, in the steam wall, backing out of the dark, in a jet and under the crusher, what is read from where it is, the tiles and the clock is what hurt it', wrong.length === 0 && got.every((g) => !/:0×|×0$/.test(g)) && new Set(got.map((g) => g.split(':')[1].split('×')[0])).size === 7, { got: got.join(' '), wrong: wrong.slice(0, 4) });
}

// ------------------------------------------------------------------------------------------------------- the end
{
  // §12: ↑ at the switch, from either side — the robot walks up to the red handle, reaches for it and stops a pixel
  // short of it (pose USE: its hand, 3 px from its middle, one empty pixel from the handle, which spans 118 … 121 of the
  // Atom's room), steps back, stands: 8 s, whatever the keys say; then Mo's last note is read (a card, shut by ↑ or
  // Space), then the way up holds the robot until "Back down" — after which the switch speaks
  const all = '12345678'.split(''), o = R.originOf(ROOM.G4.n), out = [];
  for (const [c, side] of [[14, -1], [16, 1]]) {
    const run = runAt('G4', c * TS + 4, 15 * TS, all), seen = new Set(), xs = [];
    const go = (inp, n = 1) => { for (let i = 0; i < n; i++) { R.advance(run, (run.k + 1.5) * U.step, () => ({ ...NOI(), ...inp })); for (const e of run.events) seen.add(e.type); } };
    go({}, 2);
    const used = R.use(run), k0 = run.k;
    while (run.hold.end) { go({ dir: side, jump: run.k % 40 < 2, up: run.k % 50 < 2 }); if (run.pose === W.POSE.USE) xs.push(run.b.x - o.x); }
    const held = (run.k - k0) * U.step, hand = side < 0 ? Math.round(xs[xs.length - 1]) + 3 : Math.round(xs[xs.length - 1]) - 4, back = Math.abs(run.b.x - o.x - xs[xs.length - 1]);
    go({});
    const note = run.pose === W.POSE.READ && run.hold.mo && seen.has('mo');
    go({}, 30); go({ jump: true }); go({}, 2);
    const night = run.hold.night && seen.has('night'), x0 = run.b.x;
    go({ dir: -side, jump: true, up: true }, 240);
    const stays = Math.abs(run.b.x - x0) < 1e-6 && R.use(run) === null;
    R.backDown(run); go({}, 4);
    const speaks = R.usable(run.b, run.p, run.env.gear).find((a) => a.what === 'speak')?.id;
    out.push({ side, used, ended: run.save.ended && R.ended(run.p), held: +held.toFixed(2), reach: xs.length ? +xs[xs.length - 1].toFixed(2) : null, hand, back: +back.toFixed(1), note, night, stays, speaks, found: R.foundOf(run.p) });
  }
  check('the end (§12): ↑ at the switch, from either side, and the robot walks up to the red handle, reaches for it and stops a pixel short (its hand one empty pixel from it), steps back and stands — 8 s, whatever the keys say; then Mo\'s last note is read, shut by Space; then the way up holds it, the keys doing nothing, until "Back down" — after which ↑ by the switch reads its words', out.every((q) => q.used === 'end' && q.ended && q.found === 9 && Math.abs(q.held - 8) < 0.02 && q.back >= 6 && q.note && q.night && q.stays && q.speaks === 'switch') && out[0].hand === 116 && out[1].hand === 123, out);
}
{
  // the end cut short: the page shut 2 s into the reach — its save says the switch is reached, not that its night was
  // seen —; back down, ↑ at the switch plays it all again (the reach, Mo's note, the night), nothing counted anew; once
  // the night is seen, the save says so, and ↑ there reads the switch's words
  const run = runAt('G4', 14 * TS + 4, 15 * TS, '12345678'.split(''));
  stepRun(run, NOI(), 2);
  const first = R.use(run);
  stepRun(run, NOI(), 240);
  const cut = JSON.parse(JSON.stringify(R.saveOf(run))), back = R.newRun(R.readSave(JSON.stringify(cut)).save, 5000);
  stepRun(back, NOI(), 2);
  const again = R.use(back), reach = !!back.hold.end;
  let n = 0, mo = false;
  while (!back.hold.night && n++ < 120 * 30) { if (back.hold.mo) mo = true; stepRun(back, { ...NOI(), jump: back.hold.mo && n % 30 === 0 }); }
  const seen = JSON.parse(JSON.stringify(R.saveOf(back))), later = R.newRun(R.readSave(JSON.stringify(seen)).save, 9000);
  stepRun(later, NOI(), 2);
  const after = R.use(later), old = R.readSave(JSON.stringify({ ...seen, night: undefined })).save.night; // (a save written before it was kept: its night counted as seen)
  check('the end cut short (the page shut 2 s into the reach): the save says the switch is reached, not its night; back down, ↑ at the switch plays it all again — the reach, Mo\'s note, the night —, nothing counted anew; once the night is seen the save says so, and ↑ there reads the switch\'s words', first === 'end' && cut.ended && cut.night === false && again === 'end' && reach && mo && back.hold.night && R.foundOf(back.p) === 9 && back.save.endTime === cut.endTime && seen.night === true && after === 'speak' && old === true, { first, cut: { ended: cut.ended, night: cut.night, endTime: cut.endTime }, again, reach, mo, night: back.hold.night, found: R.foundOf(back.p), endTime: back.save.endTime, seen: seen.night, after, old });
}
{
  // the express cages (§12): once the end is reached, ↑ at the Atom's cage is a ride of 4 s in the dark to the Lift
  // Foot's, and back; before it, the cage is dark and ↑ there does nothing
  const sw = THINGS.find((t) => t.kind === 'E'), ended = (s) => { s.rooms[sw.room] |= 1 << sw.k; s.ended = true; };
  const ride = (room, c, end) => {
    const run = runAt(room, c * TS + 4, 15 * TS, '12345678'.split(''), end ? ended : null);
    stepRun(run, NOI(), 2);
    const used = R.use(run);
    let n = 0;
    while (n < 120 * 6 && ROOMS[run.room].id === room) { stepRun(run, NOI(), 1); n++; }
    const to = R.CAGES.find((q) => ROOMS[q.room].id !== room);
    return { used, secs: +(n * U.step).toFixed(2), to: ROOMS[run.room].id, at: +(run.b.x - R.originOf(run.room).x).toFixed(1), standing: run.b.ground, rightCage: to && Math.abs(run.b.x - (to.tx * TS + TS / 2)) < 1 };
  };
  const up = ride('G4', 3, true), down = ride('A1', 11, true), shut = ride('G4', 3, false);
  check('the express cages: once the end is reached, ↑ at the Atom\'s cage rides 4 s in the dark to the Lift Foot\'s, and back — out standing before the other cage; before the end, ↑ at the cage does nothing', up.used === 'cage' && down.used === 'cage' && Math.abs(up.secs - 4) < 0.05 && Math.abs(down.secs - 4) < 0.05 && up.to === 'A1' && down.to === 'G4' && up.rightCage && down.rightCage && up.standing && shut.used === null && shut.to === 'G4', { up, down, before: shut });
}
{
  // "ALICE LEFT IT ON!" for a minute (§12): a player who reaches the switch, told as the game tells it (every 320 ms,
  // the films played once a frame as the page plays them, so that old headers are let go) — who left it on is known
  // within a second of the gesture, kept the whole minute though the ear has let go of the headers that brought it,
  // and gone after it
  const run = runAt('G4', 14 * TS + 4, 15 * TS, '12345678'.split('')), ear = new W.Ear();
  let now = run.k * U.step * 1000, next = now, L = null, used = false;
  const seen = [];
  for (let f = 0; f < 75 * 60; f++) {
    now += 1000 / 60;
    if (!used && f === 60) { R.use(run); used = now; }
    R.advance(run, now / 1000, () => (run.hold.night ? (R.backDown(run), NOI()) : run.hold.read > 0 ? { ...NOI(), jump: f % 20 === 0 } : NOI()));
    if (now >= next) { next += 320; const strip = R.stripOf(run); ear.hear(7, W.tellOf(strip, R.bitsOf(run.p, strip.room), R.gearOf(run.p), R.foundOf(run.p), !!run.save.ended), now); }
    for (const p of ear.players(now)) p.film.at(now, 1 / 60);
    L = W.leftOnOf(L, ear.events(), now);
    if (used && f % 60 === 0) seen.push({ s: Math.round((now - used) / 1000), left: !!L, inEar: ear.events().some((e) => e.what === 'switch') });
  }
  const first = seen.find((q) => q.left), lost = seen.find((q) => q.s > 2 && !q.inEar), kept = seen.filter((q) => q.s >= 2 && q.s <= 58).every((q) => q.left), gone = seen.filter((q) => q.s >= 62).every((q) => !q.left);
  check('"ALICE LEFT IT ON!" for a minute: who reaches the switch, told as the game tells it, is known as having left it on within a second or two of the gesture, kept the whole minute — though the ear has let go of the headers that brought it after a few seconds — and forgotten after it', first && first.s <= 2 && lost && kept && gone, { first: first?.s, earLetGoAt: lost?.s, kept, gone });
}

// ------------------------------------------------------------------------------------------------ the search
// §16.1.3: places × programs played through the game's own step, in rounds, from A1 with nothing (search.js). The keys
// of §7 (what a thing needs beyond entering its room), and what each room takes to enter, as the spec's table has them.
const KEYS7 = { 'A1 2,5': 'S', 'A1 9,14': 'G', 'A2 29,5': 'S', 'A2 2,7': 'U', 'A2 8,13': 'G', 'A2 18,16': 'W', 'A3 8,3': 'V', 'A3 16,11': 'S', 'A3 1,16': 'L', 'A4 8,6': 'S', 'B1 3,10': 'G', 'B2 23,13': 'L', 'B3 13,2': 'V', 'B3 18,13': 'G', 'B4 12,3': 'L', 'B4 16,10': 'L+M', 'B4 6,13': 'L', 'C1 8,3': 'M', 'C1 18,10': 'L', 'C2 29,2': 'U', 'C3 3,13': 'G', 'C4 13,2': 'U', 'C4 25,13': 'M', 'C4 30,15': 'G', 'D1 22,2': 'V', 'D2 14,13': 'G', 'D2 29,13': 'K', 'D3 5,16': 'W', 'E1 29,13': 'G', 'E1 24,16': 'W', 'E2 17,12': 'M', 'E4 14,9': 'M or W', 'E4 30,14': 'W', 'E4 14,16': 'W', 'F3 28,5': 'U', 'F3 3,14': 'L', 'G1 21,2': 'V', 'G1 23,2': 'V', 'G1 10,9': 'S', 'G2 8,4': 'U+L', 'G2 28,11': 'L', 'G2 2,14': 'L+U', 'G3 24,4': 'M', 'G3 11,14': 'W' }; // (every other thing: —)
const ENTER = { B1: 'S', B2: 'S', B3: 'S', B4: 'S', C1: 'S', C2: 'S', C3: 'S', C4: 'S', C5: 'K', D1: 'L', D2: 'S', D3: 'S', D4: 'S', E1: 'K', E2: 'K', E3: 'K', E4: 'K', F1: 'W', F2: 'W', F3: 'W+K', G2: 'G', G3: 'L+U', G4: 'M' }; // (D2–D4: S + (L or U))
const LETTER = { S: 1, U: 2, L: 3, K: 4, M: 5, W: 6, V: 7, G: 8 };
const needs = (key) => (!key || / or /.test(key) ? [] : key.split('+').map((k) => LETTER[k.trim()]));
const JUDGE = { 1: 95, 2: 13, 3: 20, 4: 54, 5: 9, 6: 37, 7: 23, 8: 18 };
const memo = new SR.Memo();
const searchT0 = Date.now();
const runs = [[], [1], [2], [3], [4], [5], [6], [7], [8], [3, 2]].map((without) => ({ without, res: SR.campaign({ without, memo }) }));
const searchSecs = (Date.now() - searchT0) / 1000;
{
  const A = runs[0].res, last = A.rounds[A.rounds.length - 1], found = new Set(A.found);
  const small = THINGS.filter((t) => 'tbgpo'.includes(t.kind)), eight = THINGS.filter((t) => t.kind >= '1' && t.kind <= '8');
  for (const r of A.rounds) console.log(`      round ${String(r.round).padStart(2)}: ${String(r.places).padStart(4)} places, ${String(r.rooms).padStart(2)} rooms, holding [${r.abilities.join('')}] — then ${r.gained.join(', ') || 'nothing'}`);
  check(`check A — the cave can be finished: from A1 with nothing, the search takes all eight abilities, all 91 small things (7 dug) and the switch, in all 28 rooms (${A.rounds.length} rounds, ${last.places} places; the ten runs of A, B and C in ${searchSecs.toFixed(0)} s on one core)`, A.ended && eight.every((t) => found.has(t.n)) && small.every((t) => found.has(t.n)) && small.length === 91 && A.rooms.size === 28 && found.size === 100, { found: found.size, rooms: A.rooms.size, places: A.rounds.map((r) => r.places).join(' ') });
  // (the rounds held, against a regression of the search: each round's places within 3 % of its own figures, the rooms
  // of each, the round each of the eight and the switch come in — they differ from the judge's of §16.1.3 by design:
  // what a round gains is used from the next, eleven rounds, the switch in the tenth)
  const PLACES = [164, 506, 732, 953, 1437, 1497, 1497, 1570, 1570, 1745, 1779], IN_ROOMS = [5, 13, 17, 22, 24, 25, 25, 25, 25, 28, 28];
  const WHEN = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4, 6: 4, 7: 6, 8: 8, E: 10 }, came = {};
  for (const r of A.rounds) for (const g of r.gained) { const m = /^ability (\d)$/.exec(g); if (m) came[m[1]] = r.round; else if (/^end /.test(g)) came.E = r.round; }
  check('…its rounds as they were: each round\'s places within 3 % of 164 506 732 953 1437 1497 1497 1570 1570 1745 1779, its rooms 5 13 17 22 24 25 25 25 25 28 28, the springs in round 1, the lamp and the umbrella in 2, the crank in 3, the magnets and the casing in 4, the seeds in 6, the counter in 8, the switch in 10', A.rounds.length === PLACES.length && A.rounds.every((r, i) => Math.abs(r.places - PLACES[i]) <= 0.03 * PLACES[i] && r.rooms === IN_ROOMS[i]) && Object.entries(WHEN).every(([k, v]) => came[k] === v), { places: A.rounds.map((r) => r.places).join(' '), rooms: A.rounds.map((r) => r.rooms).join(' '), came });
  const lost = {}, wrong = [];
  for (const { without, res } of runs.slice(1, 9)) {
    const n = without[0], got = new Set(res.found);
    lost[n] = 100 - got.size;
    for (const t of THINGS) { const key = KEYS7[`${ROOMS[t.room].id} ${t.c},${t.r}`], enter = ENTER[ROOMS[t.room].id]; if ((needs(key).includes(n) || needs(enter).includes(n)) && got.has(t.n)) wrong.push(`${n}: ${ROOMS[t.room].id} ${t.c},${t.r}`); }
  }
  const double = runs[9].res, crank = THINGS.find((t) => t.kind === '4');
  check('check B — each ability is needed: with any one of the eight never picked up the switch is out of reach, and with the lamp and the umbrella withheld the crank is; the things lost are the judge\'s to the thing (springs 95, umbrella 13, lamp 20, crank 54, magnets 9, casing 37, seeds 23, Geiger 18), and among them every thing whose key (§7) — or whose room — needs that ability', runs.slice(1).every(({ res }) => !res.ended) && !double.found.includes(crank.n) && Object.entries(JUDGE).every(([n, v]) => lost[n] === v) && wrong.length === 0, { lost, wrong: wrong.slice(0, 6) });
  const traps = [];
  for (const { without, res } of runs) for (const r of res.rounds) for (const k of r.trapped) { const room = SR.nameOf(k).split(' ')[1]; if (!(without.length === 1 && without[0] === 1 && (room === 'A4' || room === 'G1'))) traps.push(`[${without.join(',')}] round ${r.round}: ${SR.nameOf(k)}`); }
  const sink = runs[1].res.rounds[0].trapped.length;
  check(`check C — no order of play traps anyone: in every round of these ten runs, every place reached can still reach the start or some progress by the moves of that round (counted before the round's gains) — but, without the springs, the ${sink} places of the sinkhole and of G1 beyond it, where they lie`, traps.length === 0 && sink > 0, traps.slice(0, 6));
  // (the view's hysteresis at a room's edge, from the search's evidence: the places whose middle lies within 2 px of an edge)
  let near = 0;
  for (const k of A.graph.keys()) { const pl = SR.placeOf(k), b = SR.bodyOf(pl, SR.liftRowOf(pl, A.st.crank)); if (R.insideCell(b.x, b.y - BH / 2) <= U.edge + 1e-9) near++; }
  console.log(`      (the view's hysteresis: ${near} of ${A.graph.size} places have their middle within ${U.edge} px of a room's edge — the top rungs of the ladders that cross one, the water column of F1, the lift's track)`);
}
if (opt.full) {
  // --full: the same ten runs again without the memo, every program played anew: the very same rounds
  const t0 = Date.now(), diff = [];
  for (const { without, res } of runs) {
    const again = SR.campaign({ without });
    const a = res.rounds.map((r) => `${r.places}:${r.gained.join('|')}:${r.trapped.length}`).join(' '), b = again.rounds.map((r) => `${r.places}:${r.gained.join('|')}:${r.trapped.length}`).join(' ');
    if (a !== b || again.found.join() !== res.found.join()) diff.push(without.join(','));
  }
  check(`--full: the ten runs played again without the memo, every program anew, give the very same rounds (${((Date.now() - t0) / 1000).toFixed(0)} s)`, diff.length === 0, diff);
}

// --------------------------------------------------------------------------------------------------- the bots
{
  // the cave's own bot (§16.1.4): a fresh cave from A1 to the switch, on the real rules and the real clock
  const bot = SR.playCave({ memo });
  const hms = (s) => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  let fastest = { pace: Infinity, k: 0, time: 0 };
  bot.finds.forEach((f, i) => { if (f.time / (i + 1) < fastest.pace) fastest = { pace: f.time / (i + 1), k: i + 1, time: f.time }; });
  const last = bot.finds[bot.finds.length - 1], score = SC.scoreOf(bot.finds.length, last.time), B = SERVER_BOARDS.under;
  check(`the cave's own bot plays a fresh cave from A1 to the switch on the real rules — ${bot.finds.length} found, the switch at ${hms(bot.endTime ?? 0)} of the cave's clock, ${bot.slips} slips, ${bot.waits} waits for a jet's or the crusher's window; its fastest pace ${fastest.pace.toFixed(2)} s a find (find no. ${fastest.k} at ${fastest.time.toFixed(1)} s), its score (${SC.formatScore(score)}) within the bounds of the board, as server/scores.js has it, and believed there as it is (the pace of its finds)`, bot.ended && bot.endTime !== null && bot.finds.length >= 98 && B && score >= B.min && score <= B.max && !!cleanScore({ board: 'under', name: 'Bot', score }) && beyondBots(null, 'under', 'Bot', score) === '' && B.pace?.least <= (fastest.pace / 2) * 1000, { found: bot.finds.length, switchAt: bot.endTime && hms(bot.endTime), lastFind: hms(last.time), slips: bot.slips, waits: bot.waits, missed: bot.missed, score, stopped: bot.stuck });
  console.log(`      the bot's pace, for the server's line (spec §13; server/scores.js, \`pace\`): refuse secs < found × ${(fastest.pace / 2).toFixed(2)} (half its fastest pace, as §13 has it); over its whole route it took ${(last.time / bot.finds.length).toFixed(2)} s a find (quicker than that: for the owner to look at)`);
}
{
  // the score (§13, §16.1.10): packed and read back; the board's line as the server has it; its name in the catalog
  const B = SERVER_BOARDS.under, s = SC.scoreOf(87, 2 * 3600 + 14 * 60 + 5), back = SC.readScore(s);
  const round = [[1, 0], [100, 0], [100, 999_999], [100, 5_000_000], [42, 4352.7]].every(([f, secs]) => { const q = SC.readScore(SC.scoreOf(f, secs)); return q.found === f && q.secs === Math.min(999_999, Math.floor(secs)); });
  check('the score: 87 found, the last at 2:14:05, is 87 991 954, read back as it was and written "87 of 100 · 2:14:05"; the board as the server has it — things found × 1,000,000, then 999,999 less the seconds; from one found to a hundred; the back office\'s unit "found"; behind the switch under —, its name "Still Humming"', s === 87_991_954 && back.found === 87 && back.secs === 8045 && SC.formatScore(s) === '87 of 100 · 2:14:05' && round && B && B.order === 'desc' && B.min === 1_000_000 && B.max === 100_999_999 && B.unit === 'found' && B.release === 'under' && SC.scoreOf(1, 999_999) >= B.min && SC.scoreOf(100, 0) <= B.max && NAMES.under === 'Still Humming', { s, back, board: B });
}
{
  // a clumsy bot: random programs, a long while, from five starts with more or less of the eight — the hazards send it back
  // and end nothing; and however long it plays, it never stands in a room it lacks the key of (ENTER, with what it holds then)
  const allowed = (room, gear) => { const id = ROOMS[room].id, need = ENTER[id]; if (!need) return true; if (['D2', 'D3', 'D4'].includes(id)) return (gear & 1) && (gear & (4 | 2)); return needs(need).every((n) => (gear >> (n - 1)) & 1); };
  let seed = 99;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const starts = [[null, []], ['A4', ['1'], 15, 15], ['C2', ['1', '2', '3'], 20, 16], ['D3', ['1', '2', '3', '4', '5', '7', '8'], 12, 15], ['G3', ['1', '2', '3', '4', '6', '7', '8'], 3, 5]];
  let slips = 0, backs = 0, badBacks = 0, ends = 0, outs = 0, minutes = 0;
  const bad = [], rooms = new Set();
  for (const [room, kinds, c, r] of starts) {
    let run = room ? runAt(room, c * TS + 4, r * TS, kinds) : R.newRun(null, 3000);
    let inp = NOI(), until = 0;
    const steps = 10 * 60 * 120;
    for (let i = 0; i < steps; i++) {
      if (i >= until) { inp = { dir: [-1, 0, 1][Math.floor(rand() * 3)], jump: rand() < 0.45, up: rand() < 0.25, down: rand() < 0.12 }; until = i + 4 + Math.floor(rand() * 100); if (rand() < 0.2) R.use(run); }
      R.advance(run, (run.k + 1.5) * U.step, () => inp);
      for (const e of run.events) if (e.type === 'back') { backs++; if (Math.abs(run.b.x - run.safe.x) > 1e-6 || Math.abs(run.b.y - run.safe.y) > 1e-6 || !run.b.ground) badBacks++; }
      if (run.save.ended) ends++;
      if (run.up) { outs++; run = R.newRun(R.readSave(JSON.stringify(R.saveOf(run))).save, (run.k + 1) * U.step); } // (up A1's ladder and out: it comes back down where it was safe)
      rooms.add(ROOMS[run.room].id);
      if (!allowed(run.room, run.env.gear) && bad.length < 5) bad.push(`${ROOMS[run.room].id} with [${[...Array(8)].map((_, n) => ((run.env.gear >> n) & 1 ? n + 1 : '')).join('')}]`);
    }
    slips += run.slips; minutes += 10;
  }
  check(`a clumsy bot (random programs, ${minutes} minutes from five starts): ${slips} slips, each sending the robot back to its last safe spot in 0.7 s and ending nothing; however long it plays, it never stands in a room it lacks the key of`, slips > 20 && backs === slips && badBacks === 0 && ends === 0 && bad.length === 0, { slips, backs, badBacks, outs, rooms: [...rooms].sort().join(' '), bad });
}

// ------------------------------------------------------------------------------------------------- the wire
{
  // 10,000 random states, edges included, packed, rounded as sendThing and the relay round them, through JSON and back
  let seed = 11, bad = 0, out = 0;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = (a) => a[Math.floor(rand() * a.length)];
  for (let i = 0; i < 10000; i++) {
    const edge = i < 64;
    const samples = Array.from({ length: 4 }, (_, j) => ({ x: edge ? pick([0, 255.5]) : Math.floor(rand() * 512) / 2, y: edge ? pick([0, 149.5]) : Math.floor(rand() * 300) / 2, pose: (i + j) % 16, face: rand() < 0.5 ? -1 : 1 }));
    const room = edge ? 27 : Math.floor(rand() * 28), bits = edge ? 1023 : Math.floor(rand() * 1024), gear = edge ? 255 : Math.floor(rand() * 256), found = edge ? 100 : Math.floor(rand() * 101), tick = edge ? 4095 : Math.floor(rand() * 4096), split = Math.floor(rand() * 4), done = rand() < 0.5;
    const d = W.tellOf({ samples: samples.map((s) => ({ ...s, tick })), room, split }, bits, gear, found, done);
    if (!d.every((v) => Number.isInteger(v) && v >= 0 && v <= 8388607)) out++;
    const relayed = JSON.parse(JSON.stringify([19, ...d].map((v) => Math.round(v * 100) / 100))).slice(1), m = W.readTold(relayed);
    if (!m || m.room !== room || m.bits !== bits || m.gear !== gear || m.found !== found || m.tick !== tick || m.split !== split || m.done !== (done ? 1 : 0) || m.samples.some((s, j) => s.x !== samples[j].x || s.y !== samples[j].y || s.pose !== samples[j].pose || s.face !== samples[j].face)) bad++;
  }
  check('the wire: 10,000 states (x 0 / 255.5, y 0 / 149.5, every pose, both faces, room 27, ten bits, eight bits, 100 found, tick 4095…), rounded as the relay rounds them, through JSON and back: identical; every number whole, in [0, 8 388 607]', bad === 0 && out === 0, { wrong: bad, outside: out });
  check('a watcher\'s beacon is read as a beacon, never as a player', W.readBeacon([37]) === 37 && W.readTold([37]) === null && W.readBeacon([0]) === null);
}
{
  // a message is anybody's to forge, and every browser near draws what it says: every room the bits allow (0–31) with
  // every count they allow (0–127) — what the cave has not (a room over 27, more than 100 found) is not heard, by the
  // wire nor by the ear (no film, nobody on the screen), what it has is; the edges of every other field are heard; nor
  // is a message whose tick lies far behind the shared clock (it would be forgotten as it came, nothing left to draw)
  const lim = { rooms: ROOMS.length, all: R.TOTALS.all }, s = (x, y) => W.packSample({ x, y, pose: 1, face: 1 }), now = (4096 * 1000 + 2000) * W.TICK;
  const msg = (room, found, tick, { x = 120, y = 120, bits = 0, gear = 0 } = {}) => [s(x, y), s(x, y), s(x, y), s(x, y), W.packA(room, bits, gear), W.packB(tick, 0, found, true)];
  let wrong = 0;
  for (let room = 0; room < 32; room++) for (let found = 0; found < 128; found++) { const m = W.readTold(msg(room, found, 7), lim); if (!!m !== (room < 28 && found <= 100) || (m && (m.room !== room || m.found !== found))) wrong++; }
  const ear = new W.Ear({ darkAt: R.darkAtRoom, ...lim }), tick = Math.floor(now / W.TICK) & 4095;
  ear.hear(1, msg(30, 5, tick), now); ear.hear(2, msg(3, 127, tick), now); ear.hear(3, msg(31, 101, tick), now);
  ear.hear(4, msg(27, 100, tick, { x: 255.5, y: 255.5, bits: 1023, gear: 255 }), now); // (every other field at its edge: heard)
  ear.hear(5, [0, 0, 0, 0, 0, 0], now); // (all zeros: room 0, tick 0 — 2,000 ticks, 200 s, behind the shared clock)
  for (const p of ear.players(now)) p.film.at(now, 0.1); // (played back, as the screen does every frame)
  const list = ear.players(now).map((p) => [p.id, p.state, p.room, p.found]), live = list.filter((p) => p[1] === 'live').map((p) => p[0]);
  check('a forged message is not heard when it names a room the cave has not (28–31) or more found than it holds (101–127) — every one of the 4,096 rooms × counts, by the wire and by the ear —, nor when its tick lies 200 s behind the shared clock; every other field at its edge is heard', wrong === 0 && list.map((p) => p[0]).join() === '4' && live.join() === '4' && W.featured(ear.players(now), now, ear.events()) === 4, { wrong, players: list });
}

// ------------------------------------------------------------------------------------------------- the film
/** The bot's run from shared time t0 (ms), recorded at 120 Hz, told every 320–400 ms (+ 0–200 ms on the way, a stall of 1.5 s at `stall`): { rec, deliveries }. */
const record = (t0, secs, { seed = 7, stall = null, until = null } = {}) => {
  let s = seed;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const run = R.newRun(null, t0 / 1000), bot = R.routeBot(), rec = [{ ms: t0, x: run.b.x, y: run.b.y, room: run.room, pose: run.pose }], deliveries = [];
  let next = t0 + 300 + rand() * 80;
  for (let i = 0; i < 120 * secs; i++) {
    R.advance(run, (run.k + 1) * U.step, (r) => (until && r.k * U.step * 1000 >= until ? R.noInput() : bot.input(r)));
    const ms = Math.round(run.k * U.step * 1000 * 1000) / 1000;
    rec.push({ ms, x: run.b.x, y: run.b.y, room: run.room, pose: run.pose });
    if (ms >= next) {
      const strip = R.stripOf(run), d = W.tellOf(strip, R.bitsOf(run.p, strip.room), R.gearOf(run.p), R.foundOf(run.p), false);
      let at = ms + rand() * 200;
      if (stall && ms >= stall[0] && ms < stall[1]) at = stall[1] + rand() * 200;
      deliveries.push({ at, d: JSON.parse(JSON.stringify(d)), sent: ms });
      next = ms + 320 + rand() * 80;
    }
    if (run.up) break;
  }
  return { rec, deliveries: deliveries.sort((a, b) => a.at - b.at), run };
};
{
  const T0 = (4096 * 100 + 4090) * 100, STALL = [T0 + 15000, T0 + 16500]; // (its tick starts at 4090: it wraps in its first second)
  const { rec, deliveries } = record(T0, 60, { stall: STALL });
  const byTick = new Map();
  for (const r of rec) if (Math.abs(r.ms / 100 - Math.round(r.ms / 100)) < 1e-6) byTick.set(Math.round(r.ms / 100), r);
  const film = new W.Film(), at = (ms) => { const i = Math.max(0, Math.min(rec.length - 2, Math.floor((ms - rec[0].ms) * 0.12))); const a = rec[i], b = rec[i + 1], f = Math.max(0, Math.min(1, (ms - a.ms) / (b.ms - a.ms))); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; };
  let di = 0, lastT = -Infinity, back = 0, worst = 0, path = 0, frames = 0, wrongRoom = 0, wrongTick = 0, twoRooms = 0;
  const last = deliveries[deliveries.length - 1].at;
  for (let ms = T0 + 200; ms < last; ms += 1000 / 60) {
    while (di < deliveries.length && deliveries[di].at <= ms) {
      const m = W.readTold(deliveries[di].d);
      if (m.split > 0) twoRooms++;
      film.push(m, ms); di++;
    }
    const s = film.at(ms, 1 / 60);
    if (!s) continue;
    if (s.t < lastT - 1e-9) back++;
    lastT = s.t;
    const k = Math.floor(s.t / 100), a = film.samples.get(k), b = film.samples.get(k + 1);
    if (!a || !b || a.room !== b.room || Math.hypot(b.x - a.x, b.y - a.y) > 40 || (a.pose === W.POSE.HURT && b.pose === W.POSE.BACK)) continue; // (a room changed, or a hole: no glide)
    if (s.t > STALL[0] - 1000 && s.t < STALL[1] + 3000) continue; // (the stall)
    const ra = byTick.get(k), rb = byTick.get(k + 1);
    if (!ra || !rb) continue;
    const f = s.t / 100 - k, o = R.originOf(s.room), wx = o.x + s.x, wy = o.y + s.y;
    worst = Math.max(worst, Math.hypot(wx - (ra.x + (rb.x - ra.x) * f), wy - (ra.y + (rb.y - ra.y) * f)));
    const tp = at(s.t);
    path = Math.max(path, Math.hypot(wx - tp.x, wy - tp.y));
    frames++;
  }
  for (const [k, q] of film.samples) { const r = byTick.get(k); if (!r) { wrongTick++; continue; } const o = R.originOf(q.room); if (q.room !== r.room) wrongRoom++; else if (Math.hypot(o.x + q.x - r.x, o.y + q.y - r.y) > 0.5) wrongTick++; }
  const all = new W.Film();
  for (const d of deliveries) all.push(W.readTold(d.d), d.at);
  for (const [k, q] of all.samples) { const r = byTick.get(k); if (!r || q.room !== r.room) wrongRoom++; }
  // (against the path itself, recorded at 120 Hz, the straight line between two samples strays where the robot lands or
  // stops between them: at most a fall at full speed, 200 px/s, stopped half-way through a tenth of a second — 5 px)
  const bound = (U.maxFall * W.TICK) / 1000 / 4;
  check('the film: the bot\'s run told every 320–400 ms with 0–200 ms on the way and a stall of 1.5 s — outside the stall the drawn robot is within 1 px of the recorded one at the same shared time as it was sampled (straight between two samples, §15.4), and within 5 px of its path recorded at 120 Hz (a fall at 200 px/s stopped half-way between two samples)', frames > 1000 && worst <= 1 && path <= bound, { frames, 'from the samples': +worst.toFixed(3), 'from the 120 Hz path': +path.toFixed(2), bound });
  check('…its playback clock never goes back; each sample is in its room, at its tick — a tick that wraps (from 4090) rebuilt right, a message carrying two rooms put in both', back === 0 && wrongRoom === 0 && wrongTick === 0 && twoRooms > 0 && film.newest > (4096 * 100 + 4090), { back, wrongRoom, wrongTick, twoRooms, delay: Math.round(film.delay) });
  // the same messages played back at 5 frames a second and at 60: the playback clock keeps to the shared clock less
  // its delay, within 150 ms, outside the stall — it runs on real time, and never leaps
  const keeps = (fps) => {
    const f = new W.Film();
    let di = 0, off = 0, leaps = 0, lastT = null;
    for (let ms = T0 + 200; ms < last; ms += 1000 / fps) {
      while (di < deliveries.length && deliveries[di].at <= ms) f.push(W.readTold(deliveries[di++].d), ms);
      const s = f.at(ms, 1 / fps);
      if (!s) continue;
      if (lastT !== null && (s.t - lastT > 1500 / fps || s.t < lastT)) leaps++;
      lastT = s.t;
      if (ms > T0 + 3000 && !(ms > STALL[0] - 1000 && ms < STALL[1] + 3000)) off = Math.max(off, Math.abs(s.t - (ms - f.delay)));
    }
    return { off: Math.round(off), leaps };
  };
  const slow = keeps(5), fast = keeps(60);
  check('…played back at 5 frames a second as at 60, its clock keeps within 150 ms of the shared clock less its delay, and never leaps', slow.off <= 150 && fast.off <= 150 && slow.leaps === 0 && fast.leaps === 0, { '5 fps': slow, '60 fps': fast });
}
{
  // whoever watches sees the lift where the player has it (§15.6, "as they see it"): a ride down from C3, with a jump
  // off the platform half-way, told as the game tells it — the watcher's lift, from its film's headers (where its bit
  // says it rests, on its way since the gesture that sent it), within half a tick of the player's at the same shared
  // time; and in the Service Shaft the bits say where it rests (C3's bit mirrored), so that a shaft whose lift is up
  // shows no platform
  let s = 5;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
  const run = runAt('C3', 13 * TS + 4, 14 * TS, ['1', '4']), T0 = run.k * U.step * 1000, rec = [], deliveries = [];
  let next = T0 + 300 + rand() * 80, airborne = 0;
  for (let i = 0; i < 120 * 7; i++) {
    const t = i * U.step;
    R.advance(run, (run.k + 1.5) * U.step, (r) => { if (i === 60) R.use(r); return { dir: 0, jump: t > 1.8 && t < 2.1, up: false, down: false }; });
    const ms = run.k * U.step * 1000;
    rec.push({ ms, lift: run.lift.y });
    if (!run.b.ground) airborne++;
    if (ms >= next) { const strip = R.stripOf(run); deliveries.push({ at: ms + rand() * 200, d: JSON.parse(JSON.stringify(W.tellOf(strip, R.bitsOf(run.p, strip.room), R.gearOf(run.p), R.foundOf(run.p), false))) }); next = ms + 320 + rand() * 80; }
  }
  deliveries.sort((a, b) => a.at - b.at);
  const real = (ms) => { const i = Math.max(0, Math.min(rec.length - 2, Math.floor((ms - rec[0].ms) * 0.12))), a = rec[i], b = rec[i + 1]; return a.lift + (b.lift - a.lift) * Math.max(0, Math.min(1, (ms - a.ms) / (b.ms - a.ms))); };
  const film = new W.Film();
  let di = 0, worst = 0, frames = 0, rooms = new Set();
  for (let ms = T0 + 200; ms < deliveries[deliveries.length - 1].at; ms += 1000 / 60) {
    while (di < deliveries.length && deliveries[di].at <= ms) film.push(W.readTold(deliveries[di++].d), ms);
    const st = film.at(ms, 1 / 60);
    if (!st || st.t < rec[0].ms) continue;
    frames++; rooms.add(ROOMS[st.room].id);
    worst = Math.max(worst, Math.abs(R.liftOfHeads(film.heads, st.t) - real(st.t)));
  }
  const shaft = (bottom) => { const r = runAt('C5', 16 * TS + 4, 15 * TS, ['1', '4']); if (bottom) R.setObject(r.p, R.LIFT.room, R.LIFT.k); const f = new W.Film(), strip = R.stripOf(r); f.push(W.readTold(W.tellOf(strip, R.bitsOf(r.p, strip.room), R.gearOf(r.p), 0, false)), r.k * U.step * 1000); return R.liftOfHeads(f.heads, f.at(r.k * U.step * 1000 + 1000, 0).t); };
  const up = shaft(false), down = shaft(true);
  check(`whoever watches sees the lift where the player has it: a ride down from C3 with a jump off the platform half-way (${airborne} steps in the air), told as the game tells it — the watcher's lift within ${(U.crank.lift * W.TICK / 2000).toFixed(1)} px (half a tick) of the player's at the same shared time; the Service Shaft's bits say where it rests (up in C3: no platform in the shaft; down: at its bottom stop)`, frames > 300 && rooms.has('C3') && rooms.has('C5') && airborne > 30 && worst <= (U.crank.lift * W.TICK) / 2000 + 1e-6 && up === R.LIFT.top && down === R.LIFT.bottom, { frames, rooms: [...rooms].join(' '), worst: +worst.toFixed(2), shaftUp: up - R.LIFT.top, shaftDown: down - R.LIFT.top });
}

// ------------------------------------------------------------------------------------------------- the director
{
  // three players down there at once (5, 9, 12), heard by two browsers in two orders, every second of two minutes
  const T0 = 5_000_000_000 + 37;
  const streams = [[5, record(T0, 75, { seed: 3 })], [9, record(T0 + 10000, 75, { seed: 4, until: T0 + 10000 + 24000 })], [12, record(T0 + 30000, 75, { seed: 5 })]];
  const msgs = [];
  for (const [id, s] of streams) for (const d of s.deliveries) msgs.push({ id, at: d.at, d: d.d });
  msgs.sort((a, b) => a.at - b.at);
  const ears = [new W.Ear({ darkAt: R.darkAtRoom }), new W.Ear({ darkAt: R.darkAtRoom })];
  const picks = [[], []];
  let mi = 0, same = 0, seconds = 0, who = new Set();
  const heard = [];
  for (let ms = T0; ms < T0 + 120000; ms += 100) {
    const batch = [];
    while (mi < msgs.length && msgs[mi].at <= ms) batch.push(msgs[mi++]);
    for (const m of batch) ears[0].hear(m.id, m.d, ms);
    for (const m of batch.reverse()) ears[1].hear(m.id, m.d, ms);
    for (const e of ears) for (const p of e.players(ms)) p.film.at(ms, 0.1); // (every film played back as the screen plays it, every frame: it forgets what is 5 s behind)
    if ((ms - T0) % 1000 === 0) {
      const f = ears.map((e) => W.featured(e.players(ms), ms, e.events()));
      picks[0].push([ms, f[0]]); picks[1].push([ms, f[1]]);
      for (const e of ears[0].events()) if (!heard.some((q) => q.id === e.id && q.what === e.what)) heard.push(e);
      seconds++; if (f[0] === f[1]) same++;
      if (f[0] !== null) who.add(f[0]);
    }
  }
  check('the director: the same messages heard in two orders give the same featured player every second of two minutes (and each player has a turn)', same === seconds && who.size === 3, { seconds, same, featured: [...who] });
  const found = heard.find((e) => e.what === 1 && e.id === 12), during = picks[0].filter(([ms]) => found && ms >= found.at + 1000 && ms < found.at + 15000);
  check('…and who has just found one of the eight (12, the spring legs) is featured for 15 s, while still down there — the films played back meanwhile, as the screen plays them',!!found && during.length >= 12 && during.every(([, id]) => id === found.id), { found, seconds: during.length, featured: [...new Set(during.map(([, id]) => id))] });
}

// ------------------------------------------------------------------------------------------------- the words
{
  // every line the pictures write (256 px wide, 5 × 7 letters) fits — a name of 16 letters (the game's own limit)
  // wherever a name goes in, the most of every number; and in the band under a live picture nothing passes over anything
  const N = 'ABCDEFGHIJKLMNOP', S = SCREEN, wide = [];
  const fits = (s, k = 1) => { if (lineWidth(s, k) > LINE_PX) wide.push(s); };
  for (const touch of [false, true]) for (const you of [null, { found: 100, of8: 8 }]) S.idle(you, touch).forEach((s) => fits(s));
  S.demo.forEach((s) => fits(s));
  fits(S.board.title, 2); fits(S.board.none); fits(S.board.foot);
  { const [who, found] = S.board.row(3, N, 100); if (40 + lineWidth(who) > 256 - 40 - lineWidth(found) - 4) wide.push(`${who} | ${found}`); }
  for (const A of ABILITIES.slice(1)) S.found(N, A.name).forEach((s) => fits(s));
  [...S.leftOn(N), ...S.wentUp(N), S.reading(N), S.away(N), S.cheer(N), S.said(N, 'LEFT! '.repeat(30)), MAP.foot(100, '99:59:59', false), MAP.foot(100, '99:59:59', true)].forEach((s) => fits(s));
  for (const R of ROOMS) fits(R.name.toUpperCase());
  for (const G of Object.values(REGIONS)) { fits(G.name); fits(G.sub.toUpperCase()); }
  for (const R of ROOMS) for (const watchers of [0, 12]) for (const near of ['', 'E: WATCH', 'TAP: WATCH']) for (const also of [[], [N], [N, N, N]]) {
    const b = S.band({ name: N, room: R.name, found: 100, also, watchers, near });
    if (10 + lineWidth(b.live) > 254 - lineWidth(b.count) - 4 || (b.more && 54 + lineWidth(b.more) > 254 - (b.right ? lineWidth(b.right) + 4 : 0)) || 54 + lineWidth(b.right) > 254) wide.push(JSON.stringify(b));
  }
  check('every line the pictures write fits their 256 px — the screen\'s invitation, its band, the banners, "went back up", the board, the rooms\' and regions\' names — with a name of 16 letters wherever one goes in; in the band nothing passes over anything', wide.length === 0, wide.slice(0, 4));
}

// ------------------------------------------------------------------------------------------------- in the game
if (!opt['no-browser'] && !opt['duo-only']) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const { createServer } = await import('vite');
  const server = await createServer({ root: ROOT, logLevel: 'error', server: { port: 5252, strictPort: false, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
  const context = await browser.newContext({ viewport: { width: 1000, height: 640 } });
  await stubOutside(context);
  const page = await context.newPage(), errors = [], asked = [];
  page.on('request', (r) => asked.push(r.url())); // (what the page fetches: nothing of the extra while its switch is off)
  const ours = () => asked.filter((u) => /\/extras\/under\.js|\/games\/under\//.test(u));
  page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/?q=low`);
    await page.waitForSelector('.card.ready', { timeout: 240000 });
    await page.mouse.click(5, 5);
    await page.fill('#mmf-name', 'Player', { timeout: 180000 });
    await page.click('.go', { timeout: 180000 });
    await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled, null, { timeout: 60000 });
    const frames = (n) => page.evaluate((n) => new Promise((res) => { const app = window.__mmf, t = app.frames + n; const tick = () => (app.frames >= t ? res() : requestAnimationFrame(tick)); tick(); }), n);
    const sent = () => page.evaluate(() => (window.__sentUnder || []).length);
    await page.evaluate(() => { const p = window.__mmf.presence; if (p && !p.__spied) { p.__spied = true; const send = p.sendThing.bind(p); p.sendThing = (k, n, d) => { if (k === 15 || k === 11) (window.__sentUnder ||= []).push([k, n, d]); return send(k, n, d); }; } });

    const off = await page.evaluate(() => { const a = window.__mmf; return { group: !!a.world.scene.getObjectByName('under'), overlay: !!document.querySelector('.under-cave'), run: !!a.underRun, board: !!a.fair?.stands?.under, star: (a.hud.attractions || []).some((q) => q.id === 'under'), plank: (a.labSigns || []).some((q) => q.arms.some((r) => r.to === 'under')) }; });
    await frames(30);
    const fetchedOff = ours();
    check('with its switch off — as the game is delivered — nothing of it is fetched, nothing is in the world (no board, no star, no plank), and nothing is sent', fetchedOff.length === 0 && !off.group && !off.overlay && !off.run && !off.board && !off.star && !off.plank && (await sent()) === 0, { ...off, fetched: fetchedOff.slice(0, 3) });

    await page.evaluate(() => import('/src/extras/index.js').then(({ loadExtras }) => loadExtras(window.__mmf, { under: true })).then(() => window.__mmf.extrasBuilt()));
    await frames(6);
    const on = await page.evaluate(() => { const a = window.__mmf, g = a.world.scene.getObjectByName('under'); let tris = 0, meshes = 0; g?.traverse((o) => { if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } }); return { group: !!g, meshes, tris: Math.round(tris), gate: a.under?.gate, pad: a.under?.padY }; });
    check('switched on, the headframe and its cage stand by the valley path, the screen, the marquee and the winch house by them: one group, its still parts merged (about twenty meshes), a few thousand triangles', ours().length > 0 && on.group && on.meshes <= 24 && on.tris < 30000 && Math.abs(on.gate.x + 47) < 0.01 && on.gate.z > -20 && on.gate.z < -18, { ...on, fetched: ours().length });
    const stand = await page.evaluate(() => { const a = window.__mmf; return { board: !!a.fair?.stands?.under, star: (a.hud.attractions || []).some((q) => q.id === 'under'), planks: (a.labSigns || []).filter((q) => q.arms.some((r) => r.to === 'under')).map((q) => q.id).sort() }; });
    check('…its board of scores stands by them ("STILL HUMMING — MOST FOUND"), its star is on the map, and the signposts of the arrival and of the plaza have its plank', stand.board && stand.star && stand.planks.join() === 'games-arrival,games-plaza', stand);
    // ---- the cage: walked to by the game's own controller, up the steps from the path
    const walk = (from, points) => page.evaluate(([from, points]) => {
      const a = window.__mmf, { player, input } = a, dt = 1 / 60;
      if (from) player.teleport(from[0], from[1], from[2]);
      for (const [tx, tz] of points) for (let f = 0; f < 900; f++) { const dx = tx - player.pos.x, dz = tz - player.pos.z, d = Math.hypot(dx, dz); if (d < 0.3) break; input.move.x = dx / d; input.move.y = -dz / d; input.run = false; input.jump = false; player.update(dt, 0, true); }
      input.move.x = 0; input.move.y = 0;
      return { x: player.pos.x, y: player.pos.y, z: player.pos.z };
    }, [from, points]);
    let p = await walk([-47, -24, Math.PI], [[-47, -21], [on.gate.x, on.gate.z]]);
    await frames(4);
    const asked = await page.evaluate(() => document.querySelector('.prompt[data-prompt="0"] span')?.textContent || '');
    check('from the path one walks up the steps onto the collar, before the cage: "Take the lift down"', Math.abs(p.y - on.pad) < 0.12 && asked === 'Take the lift down', { at: [p.x, p.y, p.z].map((v) => +v.toFixed(2)), collar: +on.pad.toFixed(2), asked });
    // ---- down: the cave opens, the robot is held in the shaft; the bot plays the first stretch
    await page.evaluate(() => { localStorage.removeItem('mmf.under.save'); window.__mmf.labGames.under.start(); window.__mmf.labGames.under.run().auto = true; });
    await frames(10);
    const down = await page.evaluate(() => { const a = window.__mmf, r = a.underRun(), q = a.player.pos; return { run: !!r, overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), stick: getComputedStyle(document.querySelector('.stick-zone')).display, covered: a.covered, at: [q.x, q.y, q.z], line: r?.line, room: r?.state.room }; });
    check('down the lift: the cave\'s screen is open, the robot held in the shaft under the cage, the run\'s line said', down.run && down.overlay && down.body && down.covered && Math.abs(down.at[0] + 47) < 0.01 && down.at[1] < on.pad - 2 && /^Still Humming · The Lift Foot · 0 of 100/.test(down.line), down);
    // (the keys: not laid over the picture — the line under it says them —, in full with H; a note of the game
    // meanwhile stays under the cave's screen)
    const helpBox = () => page.evaluate(() => { const box = [...document.body.children].find((e) => e.style.top === '84px' && e.style.zIndex === '30'), pill = document.querySelector('button[title="Show the keys of this game again"]'); return { box: box && box.style.display === 'block' ? box.textContent : '', pill: pill ? pill.style.display : '' }; });
    const keysAt = await helpBox();
    await page.keyboard.press('KeyH');
    await frames(2);
    const keysH = await helpBox();
    const noteZ = await page.evaluate(() => { window.__mmf.hud.note('A note of the game, said meanwhile', 2000); return getComputedStyle(document.querySelector('#ui .note')).zIndex; });
    check('down the lift, the keys are not laid over the picture (the line under it says them), H shows them in full; a note of the game stays under the cave\'s screen', !keysAt.box && keysAt.pill === 'block' && /A D or ← →: run/.test(keysH.box) && (noteZ === 'auto' || +noteZ < 15), { first: keysAt, withH: keysH.box.slice(0, 32), noteZ });
    // (what a forged message would have the pictures draw — a room the cave has not —: drawn dark, left off the map)
    const guarded = await page.evaluate(() => import('/src/world/zones/games/under/draw.js').then((D) => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const ctx = c.getContext('2d'); try { for (const room of [28, 29, 30, 31, -1, 99]) D.drawScene(ctx, { room, bits: 1023, t: 1, robots: [{ x: 10, y: 10, pose: 1, face: 1, color: 0, hat: 0, gear: 255 }], lamps: [{ x: 10, y: 1 }] }); D.drawMap(ctx, 0, 0, { rooms: new Array(28).fill(0), seen: -1 >>> 4, heard: -1 >>> 4 }, [{ room: 29, x: 5, y: 5, color: 0, steady: true }, { room: -1, x: 0, y: 0, steady: true }, { room: 99, x: 0, y: 0, steady: true }], 1); return 'ok'; } catch (e) { return String(e); } }));
    check('the cave\'s pictures, asked for a room it has not (28–31, −1, 99) — what a forged message would say —: the scene drawn dark, the robot left off the map, nothing thrown', guarded === 'ok', guarded);
    const tell = await page.evaluate(() => window.__mmf.underRun().tell());
    check('what the others are told: six whole numbers under 2²³ (four samples, the room, the tick)', tell.length === 6 && tell.every((v) => Number.isInteger(v) && v >= 0 && v < 1 << 23), tell);
    const deadline = Date.now() + 120000;
    let state = null;
    while (Date.now() < deadline) { state = await page.evaluate(() => { const a = window.__mmf, r = a.underRun(); return r ? { room: r.state.room, found: r.state.p.rooms.reduce((n, v) => n + v.toString(2).split('1').length - 1, 0), up: r.state.up } : { left: true }; }); if (state.left) break; await page.waitForTimeout(1000); }
    const save = await page.evaluate(() => JSON.parse(localStorage.getItem('mmf.under.save') || 'null'));
    const kept = save ? R.foundOf({ rooms: save.rooms }) : 0, gear = save ? R.gearOf({ rooms: save.rooms }) : 0;
    const out = await page.evaluate(() => { const a = window.__mmf, q = a.player.pos, c = a.engine.camera.position; return { run: !!a.underRun(), overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), covered: !!a.covered, driver: !!a.player.driver, at: [q.x, q.y, q.z], visible: a.me.root.visible, camera: [c.x, c.z].map((v) => +v.toFixed(2)) }; });
    check('the bot plays down to the spring legs in A4 and back up, and leaves by the ladder of A1: everything it found is kept in the browser', state?.left && kept >= 4 && gear === 1 && save.at?.room === 'A1', { found: kept, gear, at: save?.at, time: save?.time });
    const board = await page.evaluate(() => JSON.parse(localStorage.getItem('mmf.scores.under') || '[]'));
    check(`…and coming up it tells its score — ${SC.formatScore(SC.scoreOf(kept, save.lastFind))}, what it found and the time below at its last find — to the board (no server here: kept in this browser), and the save says what was told`, board.some((e) => e.name === 'Player' && e.score === SC.scoreOf(kept, save.lastFind)) && save.told === kept, { board: board.slice(-2), told: save.told, want: SC.scoreOf(kept, save.lastFind) });
    check('…and the robot steps out of the cage onto the collar: the screen gone, the game\'s buttons back, the robot seen — from the path side, the camera out of the cage', !out.run && !out.overlay && !out.body && !out.covered && !out.driver && out.visible && Math.abs(out.at[1] - on.pad) < 0.2 && Math.hypot(out.at[0] + 47, out.at[2] - on.gate.z) < 1.5 && out.camera[1] < out.at[2] - 2, out);
    const msgs = await page.evaluate(() => (window.__sentUnder || []).map(([k, n, d]) => [k, n, d.length, d[0]]));
    const idx = await page.evaluate(() => import('/src/extras/mates.js').then((m) => m.GAMES.indexOf('under')));
    const last = await page.evaluate(() => { const l = window.__sentUnder || []; return l.length ? l[l.length - 1] : null; });
    const lastPose = last ? (last[2][4] >> 18) & 15 : -1;
    check('while it played, the others were told a few times a second (kind 15, its own number, six numbers); the last word is the robot pulled up', msgs.length > 40 && msgs.every((m) => m[0] === 15 && m[1] === 0 && m[2] === 7 && m[3] === idx) && lastPose === 14, { messages: msgs.length, index: idx, lastPose });
    // ---- back down: everything kept, the robot where it was safe; then up again by E
    await page.evaluate(() => window.__mmf.player.teleport(window.__mmf.under.gate.x, window.__mmf.under.gate.z, 0, window.__mmf.under.padY));
    await frames(4);
    const asked2 = await page.evaluate(() => document.querySelector('.prompt[data-prompt="0"] span')?.textContent || '');
    await page.evaluate(() => window.__mmf.labGames.under.start());
    await frames(10);
    const again = await page.evaluate(() => { const r = window.__mmf.underRun(), b = r.state.b, o = { x: 3 * 256, y: 0 }; return { room: r.state.room, x: b.x - o.x, y: b.y - o.y, found: r.line }; });
    check('coming back ("Back down the lift"), the cave is as it was left: what was found, and the robot at its last safe spot', asked2 === 'Back down the lift' && again.room === 0 && Math.abs(again.x - save.at.x) < 0.01 && Math.abs(again.y - save.at.y) < 0.01 && again.found.includes(`${kept} of 100`), { asked2, again });
    await page.keyboard.press('KeyE');
    await frames(10);
    const left = await page.evaluate(() => ({ run: !!window.__mmf.underRun(), overlay: document.querySelector('.under-cave')?.classList.contains('on'), body: document.body.classList.contains('under-open'), note: document.querySelector('.note')?.textContent || '' }));
    check('E: back up the lift, "Back in the oasis. The cave keeps your place." — the world left as it was', !left.run && !left.overlay && !left.body && /keeps your place/.test(left.note), left);
    await frames(4);
    // ---- each of the eight in the running game, with the keys and then with a phone's pads — real key and pointer
    // events through the cave's own listeners; a save puts the robot where the ability is wanted, holding it (and the
    // rooms seen, so that no region's card covers the picture). With --pictures=<folder>, the cave's picture is kept at
    // the moment of each use.
    const PICS = opt.pictures ? path.resolve(String(opt.pictures)) : null;
    if (PICS) fs.mkdirSync(PICS, { recursive: true });
    const saveWith = (room, c, r, kinds) => { const s = R.freshSave(); for (const k of kinds) { const t = THINGS.find((q) => q.kind === k); s.rooms[t.room] |= 1 << t.k; } s.at = { room, x: c * TS + 4, y: r * TS }; s.seen = (1 << 28) - 1; return s; };
    const KEY = { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown', jump: 'Space' };
    const press = async (how, k, down) => {
      if (how === 'keys') await (down ? page.keyboard.down(KEY[k]) : page.keyboard.up(KEY[k]));
      else await page.dispatchEvent(`.under-cave .uc-pad.${k}`, down ? 'pointerdown' : 'pointerup', { pointerId: 11 + Object.keys(KEY).indexOf(k), pointerType: 'touch', isPrimary: false });
    };
    const now = () => page.evaluate(() => { const r = window.__mmf.underRun(); if (!r) return null; const s = r.state, b = s.b; return { mode: b.mode, umb: b.umb, x: b.x, y: b.y, vx: b.vx, vy: b.vy, ground: b.ground, pose: s.pose, room: s.room, k: s.k, lift: s.lift.y, rooms: s.p.rooms.slice() }; });
    const shoot = async (name, full = false) => { if (!PICS) return; const clip = full ? undefined : await page.evaluate(() => { const b = document.querySelector('.under-cave .uc-stage').getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; }); await page.screenshot({ path: path.join(PICS, `${name}.png`), clip }); };
    /** Plays a stretch: steps are [key, down] pairs, waits (ms), and ['shot', name, test(state)] (kept when the test first holds, within 4 s). → the states seen, a frame each. */
    const scene = async (save, how, steps) => {
      await page.evaluate((save) => { const a = window.__mmf; a.labGames.under.leave(false); localStorage.setItem('mmf.under.save', JSON.stringify(save)); a.labGames.under.start(); window.__ucLog = []; const tick = () => { const r = a.underRun(); if (!r) return; const s = r.state, b = s.b; window.__ucLog.push({ mode: b.mode, umb: b.umb, x: b.x, y: b.y, vx: b.vx, pose: s.pose, room: s.room, lift: s.lift.y, rooms: s.p.rooms.slice() }); requestAnimationFrame(tick); }; tick(); }, save);
      await frames(8);
      if (how === 'pads') await page.dispatchEvent('.under-cave', 'pointerdown', { pointerId: 99, pointerType: 'touch' }); // (a finger seen: the pads show)
      for (const s of steps) {
        if (typeof s === 'number') await page.waitForTimeout(s);
        else if (s[0] === 'shot') { if (PICS) { const t0 = Date.now(); for (;;) { const q = await now(); if ((q && s[2](q)) || Date.now() - t0 > 4000) break; } await shoot(`${s[1]}${how === 'pads' ? '-pads' : ''}`, how === 'pads'); } }
        else await press(how, s[0], s[1]);
      }
      for (const k of Object.keys(KEY)) await press(how, k, false);
      return page.evaluate(() => window.__ucLog);
    };
    const bit = (rooms, room, kind) => R.has({ rooms }, ROOM[room].n, R.objectOfKind(ROOM[room].n, kind));
    const lastOf = (L) => L[L.length - 1] || {};
    const SCENES = {
      'spring legs': [saveWith('A1', 8, 15, ['1']), [['jump', true], ['shot', 'u1-springs', (q) => !q.ground && q.vy > -30], 700, ['jump', false], 400], (L) => { const rise = L[0].y - Math.min(...L.map((q) => q.y)); return { ok: rise > 40, rise: +rise.toFixed(1) }; }],
      'umbrella over the warm grating': [saveWith('C2', 26, 16, ['1', '2']), [['jump', true], ['shot', 'u2-umbrella-grating', (q) => q.umb && q.vy < -60], 1600, ['jump', false], 300], (L) => { const rise = L[0].y - Math.min(...L.map((q) => q.y)); return { ok: L.some((q) => q.umb) && rise > 80, rise: +rise.toFixed(1) }; }],
      'head lamp: the photocell door': [saveWith('C1', 9, 11, ['1', '3']), [['right', true], 900, ['right', false], 200], (L) => ({ ok: bit(lastOf(L).rooms, 'C1', 'D'), x: +(lastOf(L).x % 256).toFixed(1) })],
      'crank: the shutter': [saveWith('A2', 29, 14, ['1', '4']), [['up', true], ['shot', 'u4-crank-shutter', (q) => q.pose === W.POSE.USE], 150, ['up', false], 700], (L) => ({ ok: bit(lastOf(L).rooms, 'A2', 'h') && L.some((q) => q.pose === W.POSE.USE) })],
      'crank: the lift': [saveWith('C3', 13, 14, ['1', '4']), [['up', true], 120, ['up', false], ['shot', 'u4-crank-lift', (q) => q.lift > R.LIFT.top + 60], 3400], (L) => ({ ok: lastOf(L).lift === R.LIFT.bottom && ROOMS[lastOf(L).room].id === 'C5', lift: lastOf(L).lift, room: ROOMS[lastOf(L).room]?.id })],
      'magnet hands': [saveWith('E2', 9, 14, ['1', '5']), [['jump', true], 250, ['jump', false], 120, ['right', true], ['shot', 'u5-magnets', (q) => q.mode === 'hang' && q.vx > 0], 700, ['right', false]], (L) => { const h = L.filter((q) => q.mode === 'hang'); return { ok: h.length > 10 && h[h.length - 1].x - h[0].x > 20, along: h.length ? +(h[h.length - 1].x - h[0].x).toFixed(1) : 0 }; }],
      'sealed casing': [saveWith('E4', 2, 12, ['1', '6']), [['right', true], 450, ['right', false], ['shot', 'u6-casing', (q) => q.mode === 'swim'], ['up', true], 400, ['up', false], 200], (L) => ({ ok: L.some((q) => q.mode === 'swim') && !L.some((q) => q.pose === W.POSE.HURT) })],
      'bean seeds': [saveWith('A3', 10, 17, ['1', '7']), [['up', true], 100, ['up', false], 1300, ['up', true], ['shot', 'u7-seeds', (q) => q.mode === 'ladder' && q.y < (R.originOf(ROOM.A3.n).y + 17 * TS) - 30], 900, ['up', false]], (L) => ({ ok: bit(lastOf(L).rooms, 'A3', '*') && L.some((q) => q.mode === 'ladder') })],
      'Geiger counter': [saveWith('A1', 9, 15, ['1', '8']), [['up', true], ['shot', 'u8-geiger', (q) => q.pose === W.POSE.USE], 120, ['up', false], 800], (L) => ({ ok: bit(lastOf(L).rooms, 'A1', '?') })],
    };
    for (const how of ['keys', 'pads']) {
      const got = {};
      for (const [name, [save, steps, judge]] of Object.entries(SCENES)) got[name] = judge(await scene(save, how, steps));
      const bad = Object.entries(got).filter(([, v]) => !v.ok).map(([k, v]) => `${k} ${JSON.stringify(v)}`);
      check(how === 'keys' ? 'in the running game, each of the eight works with the keys: Space for a spring jump and, held, the umbrella rising over C2\'s grating; walking up to C1\'s photocell with the lamp; ↑ to crank A2\'s shutter and to ride the lift down; a jump into E2\'s iron and → along it; → into E4\'s water and ↑ to swim; ↑ to plant A3\'s soil and climb the vine; ↑ to dig A1\'s cog' : '…and the same with a phone\'s pads (the cross, JUMP)', bad.length === 0, bad.length ? bad : got);
    }
    // ---- the map (M) and its count page (→, §10): what one found counted, the pages found read again, "Back to the
    // lift" and "Start over" each asked twice — with the keys; with --pictures, both pages kept
    {
      const some = saveWith('C1', 20, 11, ['1', '2', '3']), mine = THINGS.filter((t) => (t.kind === 'p' && t.room < 12) || (t.kind === 't' && t.room < 9));
      for (const t of mine) some.rooms[t.room] |= 1 << t.k;
      some.time = 4352.4; some.lastFind = 4300;
      const pages = mine.filter((t) => t.kind === 'p'), tins = mine.filter((t) => t.kind === 't').length;
      const key = async (k) => { await page.keyboard.down(k); await page.waitForTimeout(80); await page.keyboard.up(k); await frames(2); };
      const look = () => page.evaluate(() => { const r = window.__mmf.underRun()?.state, b = document.querySelector('.under-cave .uc-book'); return r ? { map: r.hold.map, room: r.room, x: +(r.b.x % 256).toFixed(1), y: +(r.b.y % 144).toFixed(1), ground: r.b.ground, intro: r.hold.intro, tab: document.querySelector('.under-cave .uc-tabs.on button.on')?.textContent || '', book: b.classList.contains('on') ? b.querySelector('.uc-tally').textContent : '', pages: b.querySelectorAll('.uc-pages button').length, acts: [...b.querySelectorAll('.uc-do button')].map((q) => q.textContent), card: document.querySelector('.under-cave .uc-card.on b')?.textContent || '' } : null; });
      const begin = async (save) => { await page.evaluate((save) => { const a = window.__mmf; a.labGames.under.leave(false); localStorage.setItem('mmf.under.save', JSON.stringify(save)); a.labGames.under.start(); }, save); await frames(8); };
      await begin(some);
      await key('KeyM');
      const map = await look();
      if (PICS) await shoot('s8-map-page');
      await key('ArrowRight');
      const count = await look();
      if (PICS) await shoot('s8-count-page');
      await key('ArrowDown'); await key('Space');
      const read = await look();
      await key('Space');
      for (let i = 0; i < pages.length + 2; i++) await key('ArrowDown');
      await key('ArrowUp'); await key('Space');
      const asked = await look();
      await key('Space'); await frames(30);
      const lifted = await look();
      await begin(some); // (leaving as E and Esc do — plug's own way out: the score is told by the session itself)
      const viaE = await page.evaluate(() => JSON.parse(localStorage.getItem('mmf.scores.under') || '[]'));
      await key('KeyM'); await key('ArrowRight');
      for (let i = 0; i < pages.length + 2; i++) await key('ArrowDown');
      await key('Space'); await key('Space'); await frames(6);
      const over = { ...(await look()), save: await page.evaluate(() => JSON.parse(localStorage.getItem('mmf.under.save') || 'null')) };
      const second = PAGES.find((q) => q.at === ROOMS[pages[1].room].id && q.c === pages[1].c && q.r === pages[1].r)?.kind; // (↓ once: the second page found)
      check(`the map (M): the valley over the cave; → its count page — "TINS ${tins}/20 · … · PAGES ${pages.length}/30", the ${pages.length} pages found, each read again with Space, and "Back to the lift", "Start over"; each of the two asked twice ("…? Press again"), then done: the robot at the foot of A1's ladder, everything kept — or the cave anew, the robot coming down the ladder`, map?.map && map.tab === 'MAP' && !map.book && count.tab === 'COUNT' && count.book.includes(`TINS ${tins}/20`) && count.book.includes(`PAGES ${pages.length}/30`) && count.pages === pages.length && count.acts.join() === 'Back to the lift,Start over' && read.card === second && asked.acts[0] === 'Back to the lift? Press again' && lifted && !lifted.map && lifted.room === 0 && lifted.x === 124 && lifted.y === 120 && lifted.ground && over.room === 0 && over.intro && over.save?.rooms.every((v) => v === 0) && over.save.told === 0, { map, count: { ...count, book: count.book.slice(0, 60) }, read: read.card, asked: asked.acts, lifted, over: { room: over.room, intro: over.intro, empty: over.save?.rooms.every((v) => v === 0) } });
      const want = SC.scoreOf(R.foundOf({ rooms: some.rooms }), 4300);
      check(`leaving by E or Esc (plug's own way out), the session tells its score itself: ${SC.formatScore(want)} on the board`, viaE.some((e) => e.name === 'Player' && e.score === want), { want, board: viaE.slice(-3) });
    }
    // ---- what lies over the picture: on the count page the MAP and COUNT tabs stand clear of its tally; the game's
    // button of the keys is never over the cave's picture — on a computer there is none (the line under the picture and
    // H say the keys), on a phone (a finger seen) it stands above the picture held upright, beside it held sideways
    {
      const key = async (k) => { await page.keyboard.down(k); await page.waitForTimeout(80); await page.keyboard.up(k); await frames(2); };
      const laid = () => page.evaluate(() => {
        const r = (s) => document.querySelector(s)?.getBoundingClientRect(), apart = (a, b) => !!a && !!b && (a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        const pill = document.querySelector('button[title="Show the keys of this game again"]'), shown = !!pill && getComputedStyle(pill).display !== 'none';
        return { pill: shown, pillClear: !shown || apart(pill.getBoundingClientRect(), r('.under-cave .uc-stage')), tabsClear: apart(r('.under-cave .uc-tabs.on'), r('.under-cave .uc-book.on .uc-tally')) };
      });
      const look = {};
      for (const [tag, size] of [['computer', { width: 1000, height: 640 }], ['upright', { width: 390, height: 844 }], ['sideways', { width: 844, height: 390 }]]) {
        await page.setViewportSize(size);
        await page.evaluate((computer) => { const a = window.__mmf; a.labGames.under.leave(false); if (computer) document.querySelector('.under-cave')?.classList.remove('touch'); }, tag === 'computer'); // (the pads' scenes showed this page a finger: a computer never has)
        await page.evaluate((save) => { const a = window.__mmf; localStorage.setItem('mmf.under.save', JSON.stringify(save)); a.labGames.under.start(); }, saveWith('C1', 20, 11, ['1', '2', '3']));
        await frames(8);
        if (tag !== 'computer') await page.dispatchEvent('.under-cave', 'pointerdown', { pointerId: 98, pointerType: 'touch' }); // (a finger seen: a phone's cave)
        await frames(4);
        const play = await laid();
        await key('KeyM'); await key('ArrowRight');
        look[tag] = { ...play, tabsClear: (await laid()).tabsClear };
        await key('KeyM');
      }
      await page.setViewportSize({ width: 1000, height: 640 });
      await page.evaluate(() => window.__mmf.labGames.under.leave(false));
      await frames(4);
      check('what lies over the picture: on the count page the MAP and COUNT tabs stand clear of its tally, on a computer and on a phone upright and sideways; the game\'s button of the keys is never over the picture — none on a computer (the line under the picture and H say the keys), clear of it on a phone', Object.values(look).every((q) => q.tabsClear && q.pillClear) && !look.computer.pill && look.upright.pill && look.sideways.pill, look);
    }
    // ---- the end (§12), played with the keys and the card's buttons: a save beside the main switch, the eight held —
    // ↑, and the rules walk the robot up to the red handle, a pixel short, and back ("You haven't the heart" in the
    // middle of the picture); Mo's last note opens as a card; Space shuts it; the way up climbs into the night, then its
    // card says what was found, with "Back down" and "Up the lift". "Back down": on with the cave, and ↑ at the express
    // cage rides to the Lift Foot. From a fresh end, "Up the lift": back up the lift, the end kept
    {
      const ALL = '12345678'.split(''), waitFor = async (fn, ms) => { const t0 = Date.now(); for (;;) { const v = await page.evaluate(fn); if (v) return v; if (Date.now() - t0 > ms) return null; await page.waitForTimeout(150); } };
      const card = () => page.evaluate(() => { const c = document.querySelector('.under-cave .uc-card'); return c && c.classList.contains('on') ? { kind: c.querySelector('b').textContent, text: c.querySelector('p').textContent, acts: [...c.querySelectorAll('.uc-acts button')].map((b) => b.textContent), low: c.classList.contains('low') } : null; });
      const tap = async (k) => { await page.keyboard.down(k); await page.waitForTimeout(100); await page.keyboard.up(k); };
      const begin = async (save) => { await page.evaluate((save) => { const a = window.__mmf; a.labGames.under.leave(false); localStorage.setItem('mmf.under.save', JSON.stringify(save)); a.labGames.under.start(); }, save); await frames(8); };
      // (still there, in the middle of the end: the run on, its reach or Mo's note going on, no action offered)
      const there = () => page.evaluate(() => { const r = window.__mmf.underRun()?.state; return { run: !!r, end: !!r?.hold.end, mo: !!r?.hold.mo, prompts: [...document.querySelectorAll('.prompt.on')].map((q) => q.textContent).join(), out: !!document.querySelector('.under-cave .uc-out')?.disabled }; });
      const toNight = async (pics, out = false) => {
        const asked = await waitFor(() => /Switch the fair off\?/.test(document.querySelector('.under-cave .uc-line.on')?.textContent || '') || null, 3000);
        await tap('ArrowUp');
        const reach = await waitFor(() => { const r = window.__mmf.underRun()?.state; return r?.hold.end && r.pose === 9 ? { x: +(r.b.x % 256).toFixed(1), t: r.hold.end.t } : null; }, 4000);
        // (the keys do nothing meanwhile — not even the way up the lift: Esc, E, L, ✕ —, during the reach and Mo's note)
        let stayed = null;
        if (out) { await tap('Escape'); await tap('KeyE'); await tap('KeyL'); await page.click('.under-cave .uc-out', { force: true }); await frames(4); stayed = [await there()]; } // (✕ dimmed then: clicked all the same)
        if (pics) { await waitFor(() => (window.__mmf.underRun()?.state.hold.end?.t > 3.4 ? true : null), 5000); await shoot('e1-end-words'); }
        const mo = await waitFor(() => { const c = document.querySelector('.under-cave .uc-card.on'); return c && /Back in 5 minutes/.test(c.textContent) ? c.querySelector('b').textContent : null; }, 12000);
        if (pics) await shoot('e2-end-mo');
        if (out) { await tap('Escape'); await tap('KeyE'); await page.click('.under-cave .uc-out', { force: true }); await frames(4); stayed.push(await there()); }
        await tap('Space');
        if (pics) { await page.waitForTimeout(2400); await shoot('e3-end-climb'); }
        const last = await waitFor(() => { const c = document.querySelector('.under-cave .uc-card.on.acts'); return c ? c.querySelector('p').textContent : null; }, 12000);
        if (pics) { await page.waitForTimeout(400); await shoot('e4-end-night'); }
        return { asked: !!asked, reach, mo, last, card: await card(), stayed };
      };
      await begin(saveWith('G4', 14, 15, ALL));
      const one = await toNight(!!PICS, true);
      await page.click('.under-cave .uc-card .uc-acts button:first-child');
      await frames(6);
      const down = await page.evaluate(() => { const r = window.__mmf.underRun()?.state; return r ? { night: r.hold.night, card: document.querySelector('.under-cave .uc-card')?.classList.contains('on'), ended: r.save.ended, room: r.room } : null; });
      // (on to the express cage, lit now, and ↑ there)
      const cage = saveWith('G4', 3, 15, ALL), sw = THINGS.find((q) => q.kind === 'E');
      cage.rooms[sw.room] |= 1 << sw.k; cage.ended = true;
      await begin(cage);
      await tap('ArrowUp');
      if (PICS) { await page.waitForTimeout(1600); await shoot('e5-cage-ride'); }
      const rode = await waitFor(() => { const r = window.__mmf.underRun()?.state; return r && r.room === 0 ? { x: +(r.b.x % 256).toFixed(1), ground: r.b.ground } : null; }, 7000);
      if (PICS) { await page.waitForTimeout(500); await shoot('e6-cage-a1'); }
      // (again from a fresh end: "Up the lift")
      await begin(saveWith('G4', 16, 15, ALL));
      const two = await toNight(false);
      await page.click('.under-cave .uc-card .uc-acts button:last-child');
      const gone = await waitFor(() => (!window.__mmf.underRun() && !document.querySelector('.under-cave.on') ? true : null), 4000);
      const kept = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('mmf.under.save') || 'null'); return s ? { ended: s.ended, at: s.at?.room } : null; });
      check('the end, played: by the switch "↑ Switch the fair off?"; ↑ — the robot stops a pixel short of the red handle and steps back (Esc, E, L and ✕ doing nothing meanwhile, nor during Mo\'s note: no action offered, ✕ dimmed), Mo\'s last note opens as a card, Space shuts it, the way up climbs into the night and its card says what was found ("You found 9 of 100 things…") with "Back down" and "Up the lift"; "Back down" goes on with the cave, the express cage then rides 4 s to the Lift Foot; "Up the lift" goes back up, the end kept in the save', one.asked && one.reach && one.stayed?.length === 2 && one.stayed[0].run && one.stayed[0].end && one.stayed[1].run && one.stayed[1].mo && one.stayed.every((q) => q.prompts === '' && q.out) && one.mo === 'MO\'S LAST NOTE' && /^You found 9 of 100 things, in \d+ min, with 0 slips\. Mo's chair is empty/.test(one.last || '') && one.card?.acts.join() === 'Back down,Up the lift' && one.card.low && down && !down.night && !down.card && down.ended && rode && rode.ground && Math.abs(rode.x - 92) < 1 && two.reach && !!gone && kept?.ended === true && kept.at === 'G4', { one: { ...one, last: one.last?.slice(0, 44) }, down, rode, two: { reach: two.reach, mo: two.mo }, gone, kept });
    }
    if (PICS) {
      // (pictures only: the lamp's disc in B4's dark, the jets of B1 and the crusher of D4 on the shared clock)
      await scene(saveWith('B4', 26, 14, ['1', '3']), 'keys', [['left', true], 260, ['left', false], 400, ['shot', 'u3-lamp-dark', () => true]]);
      await scene(saveWith('B1', 17, 11, ['1']), 'keys', [400, ['shot', 'h-jets', (q) => R.JETS.filter((j) => ROOMS[j.room].id === 'B1').some((j) => R.jetOn(j, q.k * U.step + 0.1))]]);
      await scene(saveWith('D4', 13, 15, ['1', '3']), 'keys', [300, ['shot', 'h-crusher', (q) => R.crusherTop(q.k * U.step + 0.1) > R.CRUSHER.top1 - 4]]);
    }
    await page.evaluate(() => { window.__mmf.labGames.under.leave(false); localStorage.removeItem('mmf.under.save'); });
    await frames(4);
    check('nothing complained', errors.length === 0, errors.slice(0, 3).join(' | '));
  } finally {
    await browser.close();
    await server.close();
  }
}
// ---------------------------------------------------------------------------------- two browsers, on the game's server
// (as lab/tools/duo-games.mjs: the site built, the game's own server — rooms, relay —, the switch thrown as the owner
// does it; Alice plays — the bot —, Bob stands at the screen. Bob's computer clock is four seconds ahead: --skew)
if (!opt['no-browser'] && !opt['no-duo']) {
  const { spawn } = await import('node:child_process');
  const fs = await import('node:fs');
  const { build } = await import('vite');
  const SKEW = +(opt.skew ?? 4000), SHOTS = path.resolve(opt.shots || path.join(ROOT, 'tools/preview/under-duo')), PORT = 8840 + Math.floor(Math.random() * 40), KEY = 'under-duo-key';
  fs.mkdirSync(SHOTS, { recursive: true });
  await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } });
  const store = path.join(SHOTS, 'store.json');
  fs.rmSync(store, { force: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY: KEY, SCORES_FILE: store, FREE_ROOMS: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 300; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
  const set = await fetch(`http://127.0.0.1:${PORT}/api/release`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${KEY}` }, body: JSON.stringify({ set: { under: true } }) });
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
  const logs = [];
  const visitor = async (name, swatch, skew = 0) => {
    const context = await browser.newContext({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 });
    await stubOutside(context);
    if (skew) await context.addInitScript((ms) => { const o = performance.timeOrigin; Object.defineProperty(performance, 'timeOrigin', { get: () => o + ms }); const D = Date.now.bind(Date); Date.now = () => D() + ms; }, skew);
    const page = await context.newPage();
    page.on('console', (m) => { if (m.type() === 'error' && !/api\/|404|Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
    page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
    await page.goto(`http://127.0.0.1:${PORT}/?q=low`);
    await page.waitForSelector('.card.ready', { timeout: 300000 });
    await page.mouse.click(5, 5);
    await page.fill('#mmf-name', name, { timeout: 180000 });
    await page.click(`.swatches button:nth-child(${swatch})`);
    await page.click('.go');
    await page.waitForFunction(() => window.__mmf && window.__mmf.input.enabled && window.__mmf.under && window.__mmf.presence?.mode === 'online', null, { timeout: 180000 });
    return page;
  };
  const until = async (fn, ms) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(200); } };
  try {
    check('two browsers on the game\'s own server, the switch thrown as the owner does it', set.ok);
    const [A, B] = await Promise.all([visitor('Alice', 2), visitor('Bob', 3, SKEW)]);
    const ids = await Promise.all([A, B].map((p) => p.evaluate(() => window.__mmf.presence.id)));
    // Bob stands at the screen, looking at it; Alice at the cage
    await B.evaluate(() => { const a = window.__mmf, s = a.under.screen.watch; a.player.teleport(s.x, s.z - 1, 0); a.rig.snap(a.player.pos, Math.PI); });
    await A.evaluate(() => { const a = window.__mmf, g = a.under.gate; a.player.teleport(g.x, g.z - 0.5, 0, a.under.padY); });
    await until(() => Promise.all([A, B].map((p) => p.evaluate(() => window.__mmf.presence.peers.size))).then(([a, b]) => a >= 1 && b >= 1), 30000);
    // ---- Alice goes down with the bot; within 3 s Bob's screen features her, in her room, where her rules had her
    await A.evaluate(() => { localStorage.removeItem('mmf.under.save'); const g = window.__mmf.labGames.under; g.start(); g.run().auto = true; });
    const t0 = Date.now();
    const on = await until(() => B.evaluate((id) => window.__mmf.under.watching.screen.featured === id, ids[0]), 8000);
    const took = (Date.now() - t0) / 1000;
    await sleep(1500);
    // (what Bob's screen draws, against what Alice's rules told, at the same tick of the shared clock: at(t + delay)
    // asks the film where it draws the robot at its own clock without moving it; and how far that clock is from where it
    // should be — the shared time it last ran to (watching.clock), less the delay. Five readings, 300 ms apart, each held
    // against Alice's own samples at the same tick — straight between two of one room, and from half-way the second of
    // two rooms, as the film draws it)
    const offs = [], lags = [];
    let seen = null;
    for (let i = 0; i < 5; i++) {
      seen = await B.evaluate((id) => { const a = window.__mmf, w = a.under.watching, p = w.players().find((q) => q.id === id); if (!p) return null; const r = p.film.at(p.film.t + p.film.delay, 0); return { room: r.room, x: r.x, y: r.y, t: r.t, lag: w.clock - p.film.delay - p.film.t, drawnAt: a.under.screen.drawnAt > 0 }; }, ids[0]);
      const log = await A.evaluate(() => window.__mmf.underRun().log.map((q) => [q.tick, q.room, q.x, q.y]));
      if (!seen) { offs.push(null); lags.push(null); continue; }
      lags.push(Math.round(seen.lag));
      const k = Math.floor(seen.t / 100), f = seen.t / 100 - k, a0 = log.find((q) => q[0] === k), a1 = log.find((q) => q[0] === k + 1);
      const want = !a0 || !a1 ? null : a0[1] === a1[1] ? [a0[1], a0[2] + (a1[2] - a0[2]) * f, a0[3] + (a1[3] - a0[3]) * f] : f < 0.5 ? a0.slice(1) : a1.slice(1);
      offs.push(want && want[0] === seen.room ? Math.hypot(want[1] - seen.x, want[2] - seen.y) : null);
      await sleep(300);
    }
    const worst = offs.some((o) => o === null) ? null : Math.max(...offs), late = lags.some((o) => o === null) ? null : Math.max(...lags.map(Math.abs));
    check(`within 3 s Bob's screen features Alice, in her room, her robot within 3 px of where her rules had it at the same tick, its playback within 150 ms of the shared clock less its delay (Bob's clock ${SKEW / 1000} s ahead)`, on && took <= 3 && worst !== null && worst <= 3 && late !== null && late <= 150 && seen?.drawnAt, { seconds: took.toFixed(1), room: ROOMS[seen?.room]?.id, offPx: offs.map((o) => (o === null ? null : +o.toFixed(2))), lateMs: lags });
    await B.screenshot({ path: path.join(SHOTS, 'b-screen.png') });
    // ---- by the lift while Alice is below, the cage is for going down: E "Take the lift down", and no "Watch" there —
    // with one below, and with two (a second one heard by Bob's ear only: a copy of Alice named Kim, as the ear would
    // list a real one); before the screen, both are offered
    const prompts = (want) => until(() => B.evaluate(() => [0, 1].map((i) => document.querySelector(`.prompt.on[data-prompt="${i}"] span`)?.textContent || '')).then((p) => (want(p) ? p : null)), 4000).then((p) => p || B.evaluate(() => [0, 1].map((i) => document.querySelector(`.prompt.on[data-prompt="${i}"] span`)?.textContent || '')));
    const toDoor = () => B.evaluate(() => { const a = window.__mmf, g = a.under.gate; a.player.teleport(g.x, g.z - 0.3, 0, a.under.padY); });
    const toScreen = () => B.evaluate(() => { const a = window.__mmf, s = a.under.screen.watch; a.player.teleport(s.x, s.z - 1, 0); a.rig.snap(a.player.pos, Math.PI); });
    await toDoor();
    const door1 = await prompts((p) => p[0] === 'Take the lift down');
    await B.evaluate(() => { const w = window.__mmf.under.watching, orig = w.players.bind(w); w.__players = orig; w.players = () => { const l = orig(); if (l[0]) { const f = l[0].film; l.push({ ...l[0], id: 999999, film: { at: (now) => f.at(now, 0), heads: f.heads }, peer: { ...l[0].peer, name: 'Kim' }, name: 'KIM' }); } return l; }; }); // (Kim's film only reads Alice's — her clock runs once a frame, as before — and her headers)
    await sleep(600);
    const door2 = await prompts((p) => p[0] === 'Take the lift down');
    await toScreen();
    const screen2 = await prompts((p) => p.filter(Boolean).length === 2);
    await B.evaluate(() => { const w = window.__mmf.under.watching; w.players = w.__players; delete w.__players; });
    check('by the lift while one is below, and while two are: E "Take the lift down" and no "Watch" — the cage is for going down; before the screen, "Watch Alice" and "Watch Kim"', door1[0] === 'Take the lift down' && !door1[1] && door2[0] === 'Take the lift down' && !door2[1] && [...screen2].sort().join() === 'Watch Alice,Watch Kim', { door1, door2, screen2 });
    await toScreen();
    await prompts((p) => p[0] === 'Watch Alice');
    // ---- Bob: E "Watch Alice" — full screen; Alice's frame says Bob watches; Bob cheers, Alice sees it
    const label = await B.evaluate(() => document.querySelector('.prompt[data-prompt="0"] span')?.textContent || '');
    await B.keyboard.press('KeyE');
    const watching = await until(() => B.evaluate((id) => { const w = window.__mmf.under.watching; return w.watching?.id === id && document.querySelector('.under-cave.watch.on') ? true : null; }, ids[0]), 3000);
    const told = await until(() => A.evaluate(() => document.querySelector('.under-cave .uc-watch')?.textContent || null), 4000);
    check('Bob: E "Watch Alice" — her room, full screen; Alice\'s frame says Bob is watching', label === 'Watch Alice' && !!watching && /BOB IS WATCHING/.test(told || ''), { label, told });
    await sleep(1200);
    await B.screenshot({ path: path.join(SHOTS, 'b-watch.png') });
    await A.screenshot({ path: path.join(SHOTS, 'a-watched.png') });
    // (watching on a computer: its keys under the band, in full with H; the small map in a column of its own, clear of
    // the picture and of the band)
    const look = await B.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect(), apart = (a, b) => a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom;
      const stage = r('.under-cave .uc-stage'), mini = r('.under-cave .uc-mini'), keys = document.querySelector('.under-cave .uc-keys');
      const buttons = [...document.querySelectorAll('.under-cave .uc-band button')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect());
      return { keys: getComputedStyle(keys).display !== 'none' ? keys.textContent : '', mapClear: apart(mini, stage) && buttons.every((b) => apart(mini, b)) && apart(r('.under-cave .uc-keys'), mini), pill: document.querySelector('button[title="Show the keys of this game again"]')?.style.display };
    });
    await B.keyboard.press('KeyH');
    await sleep(500);
    const watchH = await B.evaluate(() => { const box = [...document.body.children].find((e) => e.style.top === '84px' && e.style.zIndex === '30'); return box && box.style.display === 'block' ? box.textContent : ''; });
    check('watching on a computer, its keys are said under the band and in full with H; the small map has a column of its own, clear of the picture and the band', /Space cheer/.test(look.keys) && look.pill === 'block' && /the previous \/ next player/.test(watchH) && look.mapClear, { ...look, withH: watchH.slice(0, 40) });
    await B.keyboard.press('Space');
    const cheered = await until(() => A.evaluate(() => window.__mmf.under.watching.cheers.map((c) => c.name).join() || null), 4000);
    check('Bob cheers: his robot cheers by the screen, and "BOB 👏" rises in Alice\'s picture', /BOB/.test(cheered || ''), { cheered });
    const stood = await B.evaluate(() => { const p = window.__mmf.player.pos; return [p.x, p.z]; });
    await B.keyboard.press('KeyE');
    await sleep(600);
    const after = await B.evaluate(() => { const a = window.__mmf, p = a.player.pos; return { at: [p.x, p.z], watching: !!a.under.watching.watching, overlay: !!document.querySelector('.under-cave.on'), driver: !!a.player.driver }; });
    check('Bob: E again — he stops watching, and stands where he stood', !after.watching && !after.overlay && !after.driver && Math.hypot(after.at[0] - stood[0], after.at[1] - stood[1]) < 0.05, after);
    // ---- Alice leaves (the bot ends its stretch up the ladder of A1): Bob, watching her again, sees her go back up
    await B.keyboard.press('KeyE');
    await until(() => B.evaluate(() => !!window.__mmf.under.watching.watching), 3000);
    // (the moments, each read in its own page at its frames, on the one clock of this machine: when Alice's run ends;
    // when Bob's view has her pulled up; when his screen shows the map — his own clock runs SKEW ahead)
    await A.evaluate(() => { window.__leftAt = null; const tick = () => { if (!window.__mmf.underRun()) window.__leftAt = Date.now(); else requestAnimationFrame(tick); }; tick(); });
    await B.evaluate((skew) => { window.__upAt = null; window.__mapAt = null; const tick = () => { const w = window.__mmf.under.watching; if (window.__upAt === null && w.watching && w.watching.upAt !== null) window.__upAt = Date.now() - skew; if (!w.watching && w.screen.featured === null && /^map:/.test(w.screen.panel || '')) window.__mapAt = Date.now() - skew; else requestAnimationFrame(tick); }; tick(); }, SKEW);
    const left = await until(() => A.evaluate(() => window.__leftAt), 90000);
    const upAt = await until(() => B.evaluate(() => window.__upAt), 3000);
    const upIn = left && upAt ? (upAt - left) / 1000 : null;
    check('Alice leaves by the ladder of A1: within a second Bob sees her pulled up, "ALICE WENT BACK UP TO THE OASIS."', upIn !== null && upIn <= 1, { seconds: upIn === null ? null : +upIn.toFixed(2) });
    // (her score, told as she came up, on the cave's board of the game's own server — and on Bob's, from it)
    const aliceTold = await A.evaluate(() => JSON.parse(localStorage.getItem('mmf.under.save') || 'null'));
    const onBoard = await until(async () => { try { const r = await (await fetch(`http://127.0.0.1:${PORT}/api/scores?board=under`)).json(); return Object.values(r.tops || {}).flat().find((e) => e.name === 'Alice') || null; } catch { return null; } }, 8000);
    const bobSees = await B.evaluate(() => window.__mmf.fair.boards.under.tops().then((t) => Object.values(t.tops || t || {}).flat().find((e) => e?.name === 'Alice')?.score ?? null)).catch(() => null);
    const wantA = aliceTold ? SC.scoreOf(R.foundOf({ rooms: aliceTold.rooms }), aliceTold.lastFind) : -1;
    check(`…her score — ${SC.formatScore(Math.max(wantA, 0))}: what she found, and the time below at her last find — is on the cave's board, on the game's own server, and Bob's game reads it from there`, !!onBoard && onBoard.score === wantA && aliceTold.told === R.foundOf({ rooms: aliceTold.rooms }) && bobSees === wantA, { onBoard, want: wantA, bobSees, told: aliceTold?.told });
    await B.screenshot({ path: path.join(SHOTS, 'b-wentup.png') });
    const closed = await until(() => B.evaluate(() => !window.__mmf.under.watching.watching && !document.querySelector('.under-cave.on')), 6000);
    const mapAt = await until(() => B.evaluate(() => window.__mapAt), 8000);
    const mapIn = left && mapAt ? (mapAt - left) / 1000 : null;
    check('…a few seconds later Bob\'s view closes (nobody else down there), and within 5 s of her leaving his screen shows the map', !!closed && mapIn !== null && mapIn <= 5, { seconds: mapIn === null ? null : +mapIn.toFixed(2) });
    // ---- both below: in one room each draws the other, and plug's line says "with"; in two rooms, neither
    await B.evaluate(() => { const a = window.__mmf, g = a.under.gate; a.player.teleport(g.x, g.z - 0.5, 0, a.under.padY); localStorage.removeItem('mmf.under.save'); });
    await A.evaluate(() => { const a = window.__mmf, g = a.under.gate; a.player.teleport(g.x + 0.8, g.z - 0.5, 0, a.under.padY); });
    await sleep(1500);
    await Promise.all([A, B].map((p) => p.evaluate(() => window.__mmf.labGames.under.start())));
    const both = await until(async () => { const r = await Promise.all([A, B].map((p) => p.evaluate(() => { const u = window.__mmf.under, run = window.__mmf.underRun(); if (!run) return null; const o = u.watching.othersIn(run.state.room).robots; return { room: run.state.room, others: o.map((q) => q.name), line: document.querySelector('.under-cave .uc-also')?.textContent || '' }; }))); return r[0] && r[1] && r[0].others.includes('BOB') && r[1].others.includes('ALICE') ? r : null; }, 12000);
    check('both below in the Lift Foot: each draws the other (see-through, named), and the frame says "with"', !!both && both[0].room === 0 && both[1].room === 0 && /with Bob/.test(both[0].line) && /with Alice/.test(both[1].line), both);
    await sleep(800);
    await Promise.all([A.screenshot({ path: path.join(SHOTS, 'a-together.png') }), B.screenshot({ path: path.join(SHOTS, 'b-together.png') })]);
    await A.evaluate(() => { window.__mmf.underRun().auto = true; }); // (Alice's bot takes her down the ladder to the Wishing Well)
    const apart = await until(async () => { const r = await Promise.all([A, B].map((p) => p.evaluate(() => { const run = window.__mmf.underRun(), u = window.__mmf.under; return { room: run.state.room, others: u.watching.othersIn(run.state.room).robots.length }; }))); return r[0].room === 1 && r[1].room === 0 && r[0].others === 0 && r[1].others === 0 ? r : null; }, 15000);
    check('…in two rooms, neither draws the other', !!apart, apart);
    // ---- the robots held in the shaft are hidden from the world: the robot and its name
    const hid = await A.evaluate((id) => { const p = window.__mmf.presence.peers.get(id); return p ? { hidden: !!p.hidden, y: p.y } : null; }, ids[1]);
    check('a robot held in the shaft under the cage is hidden in the others\' world (robot and name)', hid && hid.hidden, hid);
    // ---- Alice reaches the main switch (a save beside it, the eight held; ↑): for a minute, for everyone near, the
    // marquee says ALICE LEFT IT ON! and the headframe's bulbs chase — Bob's, though he is below himself; 20 s on, still
    const endSave = R.freshSave();
    for (const k of '12345678') { const t = THINGS.find((q) => q.kind === k); endSave.rooms[t.room] |= 1 << t.k; }
    endSave.at = { room: 'G4', x: 14 * TS + 4, y: 15 * TS }; endSave.seen = (1 << 28) - 1;
    await A.evaluate((save) => { const a = window.__mmf; a.labGames.under.leave(false); localStorage.setItem('mmf.under.save', JSON.stringify(save)); a.labGames.under.start(); }, endSave);
    await sleep(800);
    await A.keyboard.down('ArrowUp'); await sleep(120); await A.keyboard.up('ArrowUp');
    const t1 = Date.now(), leftOn = await until(() => B.evaluate(() => (/ALICE LEFT IT ON!/.test(window.__mmf.under.marquee.text || '') ? window.__mmf.under.watching.leftOn?.name : null)), 6000), knownIn = (Date.now() - t1) / 1000;
    const chase1 = await B.evaluate(() => window.__mmf.under._chase);
    await sleep(20000);
    const still = await B.evaluate(() => ({ marquee: /ALICE LEFT IT ON!/.test(window.__mmf.under.marquee.text || ''), chase: window.__mmf.under._chase }));
    const ended = await A.evaluate(() => !!window.__mmf.underRun()?.state.save.ended);
    check('Alice reaches the main switch: within a few seconds Bob\'s marquee says "ALICE LEFT IT ON!" and the headframe\'s bulbs chase — still 20 s later', ended && leftOn === 'ALICE' && knownIn <= 4 && chase1 >= 0 && still.marquee && still.chase >= 0, { ended, leftOn, seconds: +knownIn.toFixed(1), chase1, still });
    await Promise.all([A, B].map((p) => p.keyboard.press('KeyE')));
    await sleep(800);
    // ---- a forged message — anybody can send one, and every browser near draws what it says —: Bob at the screen,
    // Alice tells by hand, through the relay, a room the cave has not (30) with 127 found, a room it has with 127 found,
    // and a tick 200 s behind the shared clock: Bob hears nobody live, and his frames go on as before
    const { GAMES } = await import('../src/extras/mates.js');
    await toScreen();
    await sleep(1500);
    const framesIn = async (ms) => { const f0 = await B.evaluate(() => window.__mmf.frames); await sleep(ms); return (await B.evaluate(() => window.__mmf.frames)) - f0; };
    const calm = await framesIn(1500);
    const forging = A.evaluate(async (idx) => {
      const a = window.__mmf, s = (x, y) => (x * 2) | ((y * 2) << 9) | (1 << 18);
      const told = (room, found, back) => { const tick = (Math.floor(a.worldClock() / 100) - back) & 4095; return [idx, s(120, 120), s(121, 120), s(122, 120), s(123, 120), room | (1 << 15), tick | (found << 14)]; };
      for (let i = 0; i < 12; i++) { a.presence.sendThing(15, 0, [told(30, 127, 0), told(3, 127, 0), told(0, 5, 2000)][i % 3]); await new Promise((r) => setTimeout(r, 330)); }
    }, GAMES.indexOf('under'));
    await sleep(1000);
    const forged = await framesIn(1500);
    const heard = await B.evaluate(() => window.__mmf.under.watching.players().map((p) => ({ state: p.state, room: p.room, found: p.found })));
    await forging;
    check('a forged message sent through the relay by Alice — a room the cave has not (30) and 127 found, 127 found in a room it has, a tick 200 s behind the shared clock —: Bob, at the screen, hears nobody live, no room or count out of the cave, and his frames go on as before', heard.every((p) => p.state !== 'live' && p.room < 28 && p.found <= 100) && forged >= calm * 0.5 && forged > 0, { calm, forged, heard });
    check('nothing complained in either browser', logs.length === 0, logs.slice(0, 4).join(' | '));
  } finally {
    await browser.close();
    try { server.kill(); } catch { /* gone */ }
  }
}
console.log("      for the board of scores: under: { order: 'desc', min: 1_000_000, max: 100_999_999, unit: 'found', release: 'under' }");
done();
