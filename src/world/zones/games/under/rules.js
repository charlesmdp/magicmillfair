// Still Humming: its rules, without a renderer — the game, its checks, the search and the bot read them, and Node
// with them (tools/under-test.mjs). The rooms of rooms.js laid on one world grid; what a tile is; the objects of a
// room (what the wire carries of it: §15.2 of the spec); one step of the robot's movement (§4); a run on the clock
// everybody shares, with its hazards, its things, its rooms and the strip of samples the others are told; the save.
//
// The world: 6 × 6 cells of 32 × 18 tiles of 8 px (192 × 108 tiles); a cell without a room is solid rock. The rules
// run in world pixels, y downwards; the body's position is the middle of its feet (x) and its feet (y). One step is
// 1/120 s of the shared clock (`worldClock()` of gates.js); a run is stepped to the clock, never ahead of it.
//
// What is here and what is not yet (the order of building, §17 of the spec): the movement of §4 with the spring
// legs; ladders and planks; the hazards that do not move (acid, shards, water without the casing, dark zones
// without the lamp, a steam wall before its valve); things taken; the safe spot; rooms; samples; the save. The
// other seven abilities (the umbrella and the gratings, the lamp's doors, the crank, the magnets, the casing, the
// seeds, the counter), what moves on the clock (`movingAt`: jets, the crusher) and the search come next — each
// has its place marked below ("step 3").
import { ROOM_TEXT, BURIED } from './rooms.js';
import { POSE } from './wire.js';

export const UNDER = {
  tile: 8, room: { w: 32, h: 18 }, grid: { cols: 6, rows: 6 }, step: 1 / 120,
  body: { w: 6, h: 12 },
  run: 80, accG: 900, decG: 1200, turnG: 2000, accA: 600, decA: 250, turnA: 900, // px/s, px/s²
  gUp: 480, gDown: 800, apex: 24, maxFall: 200, jumpV: 164, springV: 206, cut: 0.5,
  coyote: 12, buffer: 15, corner: 3, climb: 48, // steps, steps, px, px/s
  glide: 28, glideBrake: 1200, ventAcc: 900, ventRise: 110, // umbrella, warm gratings
  lamp: { radius: 48, door: 40 }, // head lamp, photocells (px)
  crank: { lift: 48 }, hang: 48, // lift px/s, magnets px/s
  swim: { g: 200, sink: 56, speed: 56, accel: 400, stroke: 120, every: 0.25 }, // casing
  vine: { max: 16, grow: 1 }, // seeds: tiles, s
  geiger: { range: 96, dig: 0.5, near: 8 }, // px, s, px
  jets: { on: 1.2, off: 1.6, warn: 0.4, phase: 0.9, height: 4 }, // s, tiles
  crusher: { period: 3, up: 1.4, fall: 0.2, down: 0.6, rise: 0.8 }, // s
  hurt: { freeze: 0.35, out: 0.15, in: 0.2 }, slide: 0.3,
};
const U = UNDER, TS = U.tile, BW = U.body.w, BH = U.body.h, DT = U.step;
export const RW = U.room.w, RH = U.room.h, GC = U.grid.cols, GR = U.grid.rows, WX = GC * RW, WY = GR * RH;
/** A room in pixels; ticks of the strip (ms of the shared clock between two samples: the wire's TICK). */
export const ROOM_PX = { w: RW * TS, h: RH * TS }, TICK_MS = 100, STEPS_PER_TICK = 12;
/** The abilities, by their bit in the gear (bit n − 1 for the digit n of the maps). */
export const GEAR = { springs: 1, umbrella: 2, lamp: 4, crank: 8, magnets: 16, casing: 32, seeds: 64, geiger: 128 };

// ---------------------------------------------------------------------------------------------------- the rooms
/** The 28 rooms in the order of the wire: { id, n, name, region (its letter), cell: { c, r }, dark: [[c0, r0, c1, r1]], rows }. */
export const ROOMS = ROOM_TEXT.trim().split(/\n\s*\n/).map((block, n) => {
  const [head, ...rows] = block.split('\n');
  const m = /^([A-G][1-5]) \| (.+?) \| cell (\d),(\d)(?: \| dark (\d+),(\d+),(\d+),(\d+))?$/.exec(head);
  if (!m || rows.length !== RH || rows.some((row) => row.length !== RW)) throw new Error(`rooms.js: room ${n + 1} is not 32 × 18 (${head})`);
  return { id: m[1], n, name: m[2], region: m[1][0], cell: { c: +m[3], r: +m[4] }, dark: m[5] ? [[+m[5], +m[6], +m[7], +m[8]]] : [], rows };
});
export const ORDER = ROOMS.map((r) => r.id);
export const ROOM = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
const CELL = new Int8Array(GC * GR).fill(-1);
for (const r of ROOMS) CELL[r.cell.r * GC + r.cell.c] = r.n;
/** The room of a cell, or −1 (rock). */
export const roomAtCell = (c, r) => (c < 0 || r < 0 || c >= GC || r >= GR ? -1 : CELL[r * GC + c]);
/** The room whose cell holds the world point (x, y), or −1. */
export const roomAt = (x, y) => roomAtCell(Math.floor(x / ROOM_PX.w), Math.floor(y / ROOM_PX.h));
/** The world px of a room's top-left corner. */
export const originOf = (n) => ({ x: ROOMS[n].cell.c * ROOM_PX.w, y: ROOMS[n].cell.r * ROOM_PX.h });

/** The world grid: one character code per tile; '#' where no room is. */
export const GRID = new Uint8Array(WX * WY).fill(35);
const DARK = new Uint8Array(WX * WY);
for (const r of ROOMS) {
  const x0 = r.cell.c * RW, y0 = r.cell.r * RH;
  for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) GRID[(y0 + y) * WX + x0 + x] = r.rows[y].charCodeAt(x);
  for (const [c0, r0, c1, r1] of r.dark) for (let y = r0; y <= r1; y++) for (let x = c0; x <= c1; x++) DARK[(y0 + y) * WX + x0 + x] = 1;
}
/** Where one leaves the cave by climbing: A1's ladder (column 15), over the top of the world. */
export const EXIT = { tx: ROOM.A1.cell.c * RW + 15, room: 'A1', c: 15 };
/** The character of a world tile (over the top of the world, A1's ladder goes on: one climbs out there). */
export const ch = (tx, ty) => (tx < 0 || ty < 0 || tx >= WX || ty >= WY ? (ty < 0 && tx === EXIT.tx ? 'H' : '#') : String.fromCharCode(GRID[ty * WX + tx]));
/** Is the world tile in a dark zone? */
export const darkAt = (tx, ty) => tx >= 0 && ty >= 0 && tx < WX && ty < WY && DARK[ty * WX + tx] === 1;
/** Is a robot whose feet are at room px (x, y) of a room in its dark zone (its middle, that is)? */
export const darkAtRoom = (room, x, y) => { const R = ROOMS[room]; if (!R) return false; const c = Math.floor(x / TS), r = Math.floor((y - BH / 2) / TS); return R.dark.some(([c0, r0, c1, r1]) => c >= c0 && c <= c1 && r >= r0 && r <= r1); };

const SOLID = '#=I*vsSxhDL', WATER = '~TBGP', TAKEN = 'tbgpTBGP12345678';
/** What one takes by touching it (the buried `?` is dug, the switch `E` is reached: step 3). */
export const isTouchThing = (c) => TAKEN.includes(c);

// ---------------------------------------------------------------------------------------------- the objects
/**
 * The objects of a room, in the order of the wire (§15.2): its text scanned top to bottom, left to right — each
 * `t b g p T B G P ? 1–8 E *` one object; each 4-connected group of `h`, of `x`, of `D` one object (at its first
 * cell); `S` (its valve) and `L` (where the lift rests: set = at the bottom) one each; then the soil of another
 * room whose vine grows up into this one (G1: G2's soil (22,8); G2: G3's soil (4,5)). A bit set: taken, dug,
 * open, grown, turned. [{ kind, c, r, cells, of (the room whose soil it is, for a vine from below) }]
 */
export function objectsOf(room) {
  const R = typeof room === 'string' ? ROOM[room] : ROOMS[room], list = [], seen = new Set();
  for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) {
    const k = R.rows[r][c];
    if ('tbgpTBGP?12345678E*'.includes(k)) list.push({ kind: k, c, r, cells: [[c, r]] });
    else if ('hxD'.includes(k) && !seen.has(`${c},${r}`)) {
      const cells = [], todo = [[c, r]];
      seen.add(`${c},${r}`);
      while (todo.length) {
        const [x, y] = todo.pop();
        cells.push([x, y]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < RW && ny < RH && R.rows[ny][nx] === k && !seen.has(`${nx},${ny}`)) { seen.add(`${nx},${ny}`); todo.push([nx, ny]); } }
      }
      list.push({ kind: k, c, r, cells });
    } else if (k === 'S' || (k === 'L' && !list.some((o) => o.kind === 'L'))) list.push({ kind: k, c, r, cells: [[c, r]] });
  }
  for (const [into, from, c, r] of VINES_INTO) if (into === R.id) list.push({ kind: '*', c, r, cells: [[c, r]], of: from });
  return list;
}
/** The vines that grow out of a room into the one above: [into, from, soil c, soil r]. */
const VINES_INTO = [['G1', 'G2', 22, 8], ['G2', 'G3', 4, 5]];
/** The objects of every room, by its number. */
export const OBJECTS = ROOMS.map((r) => objectsOf(r.n));

/**
 * The hundred things to find, in the order of the rooms and of reading: the objects among `t b g p T B G P ? 1–8 E`
 * — { n, room, k (its place among the room's objects), kind ('t' tin, 'b' bulb, 'g' cog, 'p' page, 'o' the opener,
 * '1'…'8', 'E' the switch), c, r, wet (lying in water), buried }.
 */
export const THINGS = [];
for (const R of ROOMS) OBJECTS[R.n].forEach((o, k) => {
  if (!'tbgpTBGP?12345678E'.includes(o.kind) || o.of) return;
  const buried = o.kind === '?', kind = buried ? BURIED[R.id] : o.kind === 'E' ? 'E' : o.kind.toLowerCase();
  THINGS.push({ n: THINGS.length, room: R.n, k, kind, c: o.c, r: o.r, wet: 'TBGP'.includes(o.kind), buried });
});
/** The thing at a world tile, or undefined. */
const THING_AT = new Map(THINGS.map((t) => { const o = originOf(t.room); return [(o.y / TS + t.r) * WX + o.x / TS + t.c, t]; }));
export const thingAt = (tx, ty) => THING_AT.get(ty * WX + tx);
/** The object a world tile belongs to (a cell of a group included): { room, k } or undefined. */
const OBJECT_AT = new Map();
for (const R of ROOMS) OBJECTS[R.n].forEach((o, k) => { if (!o.of) for (const [c, r] of o.cells) OBJECT_AT.set((R.cell.r * RH + r) * WX + R.cell.c * RW + c, { room: R.n, k }); });
export const objectAt = (tx, ty) => OBJECT_AT.get(ty * WX + tx);

// --------------------------------------------------------------------------------------------- what one has
/** The cave as one has it: the bits of every room (in the order of its objects), and the rooms seen. */
export const freshProgress = () => ({ rooms: new Array(ROOMS.length).fill(0), seen: 0 });
export const has = (p, room, k) => ((p.rooms[room] >>> k) & 1) === 1;
/** Sets an object of a room (and its mirror: a vine is told in the room it grows from and in the one it grows into). */
export function setObject(p, room, k) {
  p.rooms[room] = (p.rooms[room] | (1 << k)) >>> 0;
  const o = OBJECTS[room][k];
  if (o.kind === '*') {
    const id = ROOMS[room].id;
    for (const [into, from, c, r] of VINES_INTO) {
      if (o.of === from && into === id) { const j = OBJECTS[ROOM[from].n].findIndex((q) => q.kind === '*' && q.c === c && q.r === r && !q.of); if (j >= 0) p.rooms[ROOM[from].n] |= 1 << j; }
      if (!o.of && from === id && o.c === c && o.r === r) { const j = OBJECTS[ROOM[into].n].findIndex((q) => q.of === from); if (j >= 0) p.rooms[ROOM[into].n] |= 1 << j; }
    }
  }
}
export const hasThing = (p, t) => has(p, t.room, t.k);
/** How many of the hundred are found. */
export const foundOf = (p) => THINGS.reduce((n, t) => n + (hasThing(p, t) ? 1 : 0), 0);
/** The eight abilities held, as bits (GEAR). */
export function gearOf(p) {
  let g = 0;
  for (const t of THINGS) if (t.kind >= '1' && t.kind <= '8' && hasThing(p, t)) g |= 1 << (+t.kind - 1);
  return g;
}
/** The bits of a room as the wire carries them (10 at the most). */
export const bitsOf = (p, room) => p.rooms[room] & 1023;
/** How many of a kind are found ('t', 'b', 'g', 'p'). */
export const countOf = (p, kind) => THINGS.reduce((n, t) => n + (t.kind === kind && hasThing(p, t) ? 1 : 0), 0);
export const TOTALS = { t: 20, b: 20, g: 20, p: 30, o: 1, abilities: 8, E: 1, all: 100 };

// ------------------------------------------------------------------------------------------------ the tiles
// A hazard's box in a tile (px from its corner), by its kind: 1 acid, 2 shards, 3 water without the casing,
// 4 a steam wall's column, 5 a dark zone without the lamp. (6 the jets and 7 the crusher go by the clock: step 3.)
export const HAZARD = { acid: 1, shards: 2, water: 3, steam: 4, dark: 5 };
const BOX = [null, [0, 2, 8, 8], [1, 3, 7, 8], [0, 1, 8, 8], [1, 0, 7, 8], [0, 0, 8, 8]];
const N = WX * WY;
// (what never changes: the tiles as written)
const BASE_SOLID = new Uint8Array(N), BASE_LADDER = new Uint8Array(N), BASE_WATER = new Uint8Array(N), BASE_PLANK = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const k = String.fromCharCode(GRID[i]);
  BASE_SOLID[i] = SOLID.includes(k) ? 1 : 0;
  BASE_LADDER[i] = k === 'H' ? 1 : 0;
  BASE_WATER[i] = WATER.includes(k) ? 1 : 0;
  BASE_PLANK[i] = k === '-' ? 1 : 0;
}

/**
 * What every tile is for one who has `p` (a progress: gates opened, vines grown; the gear read from it):
 * { solid, ladder, oneWay, water, hurts, unsafe, gear }. Rebuilt when the progress changes (it is cheap).
 */
export function envOf(p) {
  const gear = gearOf(p), solid = BASE_SOLID.slice(), ladder = BASE_LADDER.slice(), haz = new Uint8Array(N), vent = new Uint8Array(N);
  // (gates opened: a hatch, rubble dug, a photocell door — their whole group; the valve of a steam wall)
  let valve = false;
  for (const R of ROOMS) OBJECTS[R.n].forEach((o, k) => {
    if (!has(p, R.n, k)) return;
    const ox = R.cell.c * RW, oy = R.cell.r * RH;
    if ('hxD'.includes(o.kind)) for (const [c, r] of o.cells) solid[(oy + r) * WX + ox + c] = 0;
    if (o.kind === 'S') valve = true;
    // (a vine grown: step 3 lays its ladder here, from the tile over the soil up to the first solid, 16 at the most)
  });
  const at = (tx, ty) => tx >= 0 && ty >= 0 && tx < WX && ty < WY;
  for (let ty = 0; ty < WY; ty++) for (let tx = 0; tx < WX; tx++) {
    const i = ty * WX + tx, k = GRID[i];
    if (k === 97) haz[i] = 1; // a
    else if (k === 94) haz[i] = 2; // ^
    else if (BASE_WATER[i] && !(gear & GEAR.casing)) haz[i] = 3;
    else if (DARK[i] && !(gear & GEAR.lamp)) haz[i] = 5;
    if (k === 83 && !valve) for (let y = ty - 1; y >= 0 && !solid[y * WX + tx]; y--) haz[y * WX + tx] = 4; // S: its column of steam
    if (k === 118) for (let y = ty - 1; y >= 0 && !solid[y * WX + tx]; y--) vent[y * WX + tx] = 1; // v: its updraft (the umbrella: step 3)
  }
  // a ground tile is unsafe within a tile of a hazard (the safe spot is never put there)
  const near = new Uint8Array(N);
  for (let ty = 0; ty < WY; ty++) for (let tx = 0; tx < WX; tx++) if (haz[ty * WX + tx]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(tx + dx, ty + dy)) near[(ty + dy) * WX + tx + dx] = 1;
  const isSolid = (tx, ty) => (at(tx, ty) ? solid[ty * WX + tx] === 1 : !(ty < 0 && tx === EXIT.tx));
  const isLadder = (tx, ty) => (at(tx, ty) ? ladder[ty * WX + tx] === 1 : ty < 0 && tx === EXIT.tx);
  const env = {
    p, gear,
    solid: isSolid,
    ladder: isLadder,
    /** A one-way floor: a plank, or the top tile of a ladder (or of a vine). */
    oneWay: (tx, ty) => at(tx, ty) && !solid[ty * WX + tx] && (BASE_PLANK[ty * WX + tx] === 1 || (ladder[ty * WX + tx] === 1 && !isLadder(tx, ty - 1))),
    water: (tx, ty) => at(tx, ty) && BASE_WATER[ty * WX + tx] === 1,
    inVent: (tx, ty) => at(tx, ty) && vent[ty * WX + tx] === 1,
    hazardAt: (tx, ty) => (at(tx, ty) ? haz[ty * WX + tx] : 0),
    /** The hazard the box [x0, x1) × [y0, y1) touches (its kind), or 0. */
    hurts(x0, y0, x1, y1) {
      const tx0 = Math.floor(x0 / TS), tx1 = Math.floor((x1 - 1e-6) / TS), ty0 = Math.floor(y0 / TS), ty1 = Math.floor((y1 - 1e-6) / TS);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (!at(tx, ty)) continue;
        const h = haz[ty * WX + tx];
        if (!h) continue;
        const b = BOX[h], bx0 = tx * TS + b[0], by0 = ty * TS + b[1], bx1 = tx * TS + b[2], by1 = ty * TS + b[3];
        if (x0 < bx1 && x1 > bx0 && y0 < by1 && y1 > by0) return h;
      }
      return 0;
    },
    /** Is a ground tile, or what the body stands in, too near a hazard to come back to? */
    unsafe: (tx, ty) => !at(tx, ty) || near[ty * WX + tx] === 1,
  };
  return env;
}

// ---------------------------------------------------------------------------------------------- the movement
/** A body standing (or climbing, 'ladder') at the world point (x, y): the middle of its feet, its feet. */
export const bodyAt = (x, y, mode = 'free') => ({ x, y, vx: 0, vy: 0, mode, ground: mode === 'free', coyote: 0, buffer: 0, cut: true, held: false, drop: -1, face: 1, apexed: true });
const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
const colsOf = (x) => [Math.floor((x - BW / 2) / TS), Math.floor((x + BW / 2 - 1e-6) / TS)];

/**
 * One step (1/120 s) of the movement of §4, in its order. `inp`: { dir (−1, 0, 1), jump (held), up, down };
 * `env`: envOf(…). Returns the hazard the body touches after it (0: none). The same in the game, the search and the bot.
 */
export function step(b, inp, env) {
  const { solid, ladder, oneWay } = env, spring = (env.gear & GEAR.springs) !== 0;
  const edge = inp.jump && !b.held;
  b.held = !!inp.jump;
  if (inp.dir) b.face = inp.dir;
  const cx = Math.floor(b.x / TS), cyc = Math.floor((b.y - BH / 2) / TS);
  // ---- on a ladder (or a vine): ↑ ↓ climb; Space jumps off; ← or → alone steps off
  if (b.mode === 'ladder') {
    if (edge) { b.mode = 'free'; b.vy = -(spring ? U.springV : U.jumpV); b.vx = inp.dir * U.run; b.ground = false; b.cut = false; b.coyote = 0; b.buffer = 0; b.apexed = false; }
    else if (inp.dir && !inp.up && !inp.down) { b.mode = 'free'; b.ground = false; b.vx = 0; b.vy = 0; b.coyote = 0; }
    else {
      let ny = b.y + (inp.up ? -U.climb : inp.down ? U.climb : 0) * DT;
      if (inp.up) {
        const head = Math.floor((ny - BH) / TS);
        if (solid(cx, head) && !ladder(cx, head)) ny = (head + 1) * TS + BH;
        const top = Math.ceil(ny / TS - 1e-9);
        // (the feet have come over the top tile of the ladder: one stands on it)
        if (!ladder(cx, Math.floor((ny - 1e-6) / TS)) && ladder(cx, top) && !solid(cx, top)) { b.y = top * TS; b.mode = 'free'; b.ground = true; b.vx = 0; b.vy = 0; return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y); }
      } else if (inp.down) {
        const feet = Math.floor((ny - 1e-6) / TS);
        if (solid(cx, feet)) { b.y = feet * TS; b.mode = 'free'; b.ground = true; b.vx = 0; b.vy = 0; return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y); }
        if (!ladder(cx, feet) && !ladder(cx, Math.floor((ny - BH / 2) / TS))) { b.mode = 'free'; b.ground = false; b.vy = 0; }
      }
      b.y = ny;
      if (b.mode === 'ladder') return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y);
    }
  }
  // (hanging under iron with the magnets, and swimming with the casing, come here: step 3)
  // ---- 1: a press of jump is kept a moment
  if (edge) b.buffer = U.buffer;
  // ---- 2: the speed across, towards dir × run: dec with no direction, turn against the speed, acc otherwise
  const g = b.ground, rate = inp.dir === 0 ? (g ? U.decG : U.decA) : b.vx !== 0 && Math.sign(b.vx) !== inp.dir ? (g ? U.turnG : U.turnA) : g ? U.accG : U.accA;
  b.vx = approach(b.vx, inp.dir * U.run, rate * DT);
  // ---- 3: standing on a plank with ↓ held, a press drops through it; else a jump, from the ground or within the coyote time
  if (g && inp.down && edge) {
    const row = Math.round(b.y / TS), [a, c] = colsOf(b.x);
    let plank = true;
    for (let tx = a; tx <= c; tx++) if (solid(tx, row)) plank = false;
    if (plank) { b.drop = row; b.ground = false; b.buffer = 0; b.y += 0.01; }
  }
  if (b.buffer > 0 && (b.ground || b.coyote > 0)) {
    b.vy = -(spring ? U.springV : U.jumpV); b.ground = false; b.coyote = 0; b.buffer = 0; b.cut = false; b.apexed = false;
    if (!inp.jump) { b.vy *= U.cut; b.cut = true; } // (already let go: a hop)
  }
  if (b.buffer > 0) b.buffer--;
  // ---- 4: in the air: let go while rising — cut once; gravity, halved about the apex while jump is held
  if (!b.ground) {
    if (b.coyote > 0) b.coyote--;
    if (b.vy < 0 && !inp.jump && !b.cut) { b.vy *= U.cut; b.cut = true; }
    let grav = b.vy < 0 ? U.gUp : U.gDown;
    if (Math.abs(b.vy) < U.apex && inp.jump) grav *= 0.5;
    // (the umbrella, and the updraft of a warm grating, come here: step 3)
    b.vy = Math.min(b.vy + grav * DT, U.maxFall);
  }
  // ---- 5: move across, out of what is solid; then up or down: land on solid tops and on the planks one was over
  let nx = b.x + b.vx * DT;
  {
    const r0 = Math.floor((b.y - BH) / TS), r1 = Math.floor((b.y - 1e-6) / TS);
    if (b.vx > 0) { const c = Math.floor((nx + BW / 2 - 1e-6) / TS); for (let ty = r0; ty <= r1; ty++) if (solid(c, ty)) { nx = c * TS - BW / 2; b.vx = 0; break; } }
    else if (b.vx < 0) { const c = Math.floor((nx - BW / 2) / TS); for (let ty = r0; ty <= r1; ty++) if (solid(c, ty)) { nx = (c + 1) * TS + BW / 2; b.vx = 0; break; } }
  }
  b.x = nx;
  let ny = b.y + b.vy * DT;
  const [a, c] = colsOf(b.x);
  if (b.vy > 0) {
    const r = Math.ceil(b.y / TS - 1e-9);
    if (ny >= r * TS) {
      let block = false;
      for (let tx = a; tx <= c; tx++) if (solid(tx, r) || (oneWay(tx, r) && r !== b.drop)) block = true;
      if (block) { ny = r * TS; b.vy = 0; b.ground = true; b.drop = -1; }
    }
  } else if (b.vy < 0) {
    const k = Math.ceil((b.y - BH) / TS - 1e-9) - 1; // (the row over the head)
    if (ny - BH < (k + 1) * TS) {
      const hit = [];
      for (let tx = a; tx <= c; tx++) if (solid(tx, k)) hit.push(tx);
      if (hit.length) {
        // (a head that clips a ceiling's corner by 3 px or less is slid past it)
        let slid = false;
        if (hit.length === 1) {
          const t = hit[0], left = b.x - BW / 2, right = b.x + BW / 2;
          if (t === a && (t + 1) * TS - left <= U.corner && !solid(c, k)) { b.x += (t + 1) * TS - left; slid = true; }
          else if (t === c && right - t * TS <= U.corner && !solid(a, k)) { b.x -= right - t * TS; slid = true; }
        }
        if (!slid) { ny = (k + 1) * TS + BH; b.vy = 0; } // (and with the magnets, a head on iron hangs: step 3)
      }
    }
  }
  b.y = ny;
  if (b.drop >= 0 && b.y - BH > b.drop * TS + TS) b.drop = -1;
  // ---- 6: on the ground if a solid or plank top is just under the feet; leaving it without a jump: the coyote time
  if (b.mode === 'free') {
    const was = b.ground, r = Math.round(b.y / TS), [a2, c2] = colsOf(b.x);
    let on = false;
    if (Math.abs(b.y - r * TS) < 1e-6 && b.vy >= 0) for (let tx = a2; tx <= c2; tx++) if (solid(tx, r) || (oneWay(tx, r) && r !== b.drop)) on = true;
    b.ground = on;
    if (on) { b.y = r * TS; b.vy = 0; }
    if (was && !on && b.vy >= 0) b.coyote = U.coyote;
  }
  // ---- ladders: ↑ with the centre in a ladder's column, or ↓ standing on a ladder's top tile, grabs it (x snaps to it)
  const ccx = Math.floor(b.x / TS);
  if (b.mode === 'free' && inp.up && !inp.jump && ladder(ccx, Math.floor((b.y - BH / 2) / TS))) { b.mode = 'ladder'; b.x = ccx * TS + TS / 2; b.vx = 0; b.vy = 0; b.ground = false; }
  else if (b.mode === 'free' && b.ground && inp.down && !inp.jump) {
    const r = Math.round(b.y / TS);
    if (ladder(ccx, r) && !solid(ccx, r)) { b.mode = 'ladder'; b.x = ccx * TS + TS / 2; b.y += 1; b.ground = false; b.vx = 0; }
  }
  return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y);
}

// ------------------------------------------------------------------------------------------- what moves by itself
/**
 * Where everything that moves by itself is at shared time `t` (s) in a room, given its bits — pure: the player
 * and whoever watches see the same. [{ kind, x, y, … }]. The jets, the crusher, drips, the falls' spray and the
 * creatures on their rails come with their regions (step 3 on); A1 … A4 have nothing that moves.
 */
export function movingAt(room, t, bits = 0) { void room; void t; void bits; return []; }

// ------------------------------------------------------------------------------------------------- the poses
/** What the robot is doing, as the wire carries it (wire.js). */
export { POSE };

// ---------------------------------------------------------------------------------------------------- a run
/** Where one starts the very first time: A1, at the foot of the ladder (c15, standing on r15), climbing down into view. */
export const START = { room: 'A1', c: 15, r: 15 };
const startPoint = () => { const o = originOf(ROOM.A1.n); return { x: o.x + START.c * TS + TS / 2, y: o.y + START.r * TS }; };

/**
 * A run of the cave: the body, what one has, the clock. `save`: what the browser kept (see readSave), or null;
 * `now`: the shared clock (s). The first time, the robot comes down A1's ladder into view.
 */
export function newRun(save, now = 0) {
  const s = save || freshSave(), p = { rooms: s.rooms.slice(), seen: s.seen >>> 0 };
  const first = !s.at;
  const o = s.at ? originOf(ROOM[s.at.room].n) : null, st = startPoint();
  const b = first ? bodyAt(st.x, st.y - 10 * TS, 'ladder') : bodyAt(o.x + s.at.x, o.y + s.at.y);
  const k = Math.floor(now / DT);
  const run = {
    b, p, env: envOf(p), save: s, first,
    k, // the step of the shared clock the run is at: its time is k / 120 s
    room: roomAt(b.x, b.y - BH / 2), safe: first ? { x: st.x, y: st.y } : { x: b.x, y: b.y },
    hold: { slide: 0, pause: 0, read: 0, map: false, intro: first, take: 0, use: 0 }, hurt: null,
    touched: [], strip: [], said: new Set(), events: [], up: false, bumped: null,
    time: s.time || 0, lastFind: s.lastFind || 0, slips: s.slips || 0, sinceSave: 0, pose: POSE.STAND,
  };
  run.p.seen |= 1 << run.room;
  for (let i = 0; i < 4; i++) pushSample(run, Math.floor(k / STEPS_PER_TICK) - 3 + i);
  return run;
}

/** The input of one step: { dir, jump, up, down }; `press` latches what was pressed between two steps (a tap is never lost). */
export const noInput = () => ({ dir: 0, jump: false, up: false, down: false });

/**
 * Brings a run to the shared clock `now` (s), one step at a time with `input(run)` → the input of the step (the
 * keys, or the bot). More than 0.25 s due at once (a hidden tab, a hitch): the run jumps to the clock without
 * moving the robot through the gap. Returns the events of these steps ({ type, … }), as the session tells them.
 */
export function advance(run, now, input) {
  const target = Math.floor(now / DT);
  run.events.length = 0;
  if (target - run.k > 30) {
    const skipped = (target - run.k) * DT;
    run.k = target; run.time += Math.min(skipped, 0.25);
    const tick = Math.floor(run.k / STEPS_PER_TICK);
    for (let i = 3; i >= 0; i--) pushSample(run, tick - i);
    return run.events;
  }
  while (run.k < target) {
    run.k++;
    tick1(run, input(run));
    if (run.k % STEPS_PER_TICK === 0) pushSample(run, run.k / STEPS_PER_TICK);
    if (run.up) break;
  }
  return run.events;
}

/** One step of a run: the holds (a room's slide, a pause, a hazard's return, a card), the body, what it touches. */
function tick1(run, inp) {
  const h = run.hold, b = run.b, ev = run.events;
  run.time += DT; run.sinceSave += DT;
  if (run.sinceSave >= 10) { run.sinceSave = 0; ev.push({ type: 'save' }); }
  if (h.take > 0) h.take -= DT;
  if (h.use > 0) h.use -= DT;
  // ---- a hazard's return: frozen, faded out, put back at the safe spot, faded in (0.7 s; the clock goes on)
  if (run.hurt) {
    const H = run.hurt;
    H.t += DT;
    const back = U.hurt.freeze + U.hurt.out;
    if (H.kind === HAZARD.dark && H.t < 0.4) { b.x -= H.face * 6 * DT; } // (out of the dark it backs, the way it came)
    if (!H.moved && H.t >= back) {
      H.moved = true;
      Object.assign(b, bodyAt(run.safe.x, run.safe.y), { face: b.face, held: b.held });
      const r = roomAt(b.x, b.y - BH / 2);
      if (r !== run.room && r >= 0) { run.room = r; ev.push({ type: 'room', room: r, back: true }); }
      ev.push({ type: 'back' });
    }
    run.pose = H.t < back ? POSE.HURT : POSE.BACK;
    if (H.t >= back + U.hurt.in) run.hurt = null;
    return;
  }
  if (h.slide > 0) { h.slide -= DT; return; } // (the view slides to the next room: the robot waits, its speed kept)
  if (h.pause > 0) { h.pause -= DT; run.pose = POSE.TAKE; return; } // (one of the eight, held up over the head)
  if (h.read > 0) {
    h.read -= DT;
    run.pose = POSE.READ;
    if ((inp.jump && !b.held) || (inp.up && !h.readUp)) h.read = 0; // (closed by ↑ or Space, or after 6 s)
    h.readUp = inp.up; b.held = inp.jump;
    return;
  }
  if (h.map) { run.pose = POSE.MAP; b.held = inp.jump; return; }
  if (h.intro) inp = { dir: 0, jump: false, up: false, down: true }; // (the first time: down the ladder into view)
  // ---- the body
  const vyWas = b.vy;
  const hit = step(b, inp, run.env);
  if (h.intro && b.mode === 'free' && b.ground) h.intro = false;
  // ---- out by the top of A1's ladder
  if (b.y - BH / 2 < 0) { run.up = true; run.pose = POSE.UP; ev.push({ type: 'up', by: 'ladder' }); return; }
  // ---- what the body touches: taken once it stands, climbs (hangs, swims) safely; lost with it in a hazard
  const x0 = Math.floor((b.x - BW / 2 + 1) / TS), x1 = Math.floor((b.x + BW / 2 - 1) / TS), y0 = Math.floor((b.y - BH + 1) / TS), y1 = Math.floor((b.y - 1) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = thingAt(tx, ty);
    if (t && !t.buried && isTouchThing(ch(tx, ty)) && !hasThing(run.p, t) && !run.touched.includes(t)) run.touched.push(t);
  }
  if (hit) { hurt(run, hit); return; }
  const settled = (b.mode === 'free' && b.ground) || b.mode === 'ladder';
  if (settled && run.touched.length) { for (const t of run.touched) take(run, t); run.touched.length = 0; }
  // ---- the safe spot: the last place one stood on safe ground
  if (b.mode === 'free' && b.ground) {
    const r = Math.round(b.y / TS), [a, c] = colsOf(b.x), rt = Math.floor((b.y - BH) / TS);
    let ok = true;
    for (let tx = a; tx <= c && ok; tx++) for (let ty = rt; ty <= r; ty++) if (run.env.unsafe(tx, ty)) { ok = false; break; }
    if (ok) { run.safe.x = b.x; run.safe.y = b.y; }
  }
  // ---- "Too high for these legs": a jump whose apex came within a tile under a ledge it could not reach
  if (!b.apexed && vyWas < 0 && b.vy >= 0 && b.mode === 'free') {
    b.apexed = true;
    if (!(run.env.gear & GEAR.springs)) {
      const ahead = Math.floor((b.x + b.face * (BW / 2 + 2)) / TS), feet = b.y;
      for (let ty = Math.floor((feet - 2 * TS) / TS); ty <= Math.floor(feet / TS); ty++) {
        const top = ty * TS;
        if (run.env.solid(ahead, ty) && !run.env.solid(ahead, ty - 1) && top < feet && feet - top <= TS) { gate(run, 'high', `${ahead},${ty}`); break; }
      }
    }
  }
  // ---- the room the centre is in
  const r = roomAt(b.x, b.y - BH / 2);
  if (r >= 0 && r !== run.room) {
    const first = !((run.p.seen >>> r) & 1), region = ROOMS[r].region, newRegion = first && !ROOMS.some((q) => q.region === region && (run.p.seen >>> q.n) & 1);
    run.room = r; run.p.seen |= 1 << r;
    h.slide = U.slide;
    run.said.clear(); // (a gate says its line once per visit of its room)
    ev.push({ type: 'room', room: r, first, region: newRegion ? region : null }, { type: 'save' });
  }
  run.pose = b.mode === 'ladder' ? POSE.CLIMB : !b.ground ? (b.vy < 0 ? POSE.RISE : POSE.FALL) : Math.abs(b.vx) > 4 ? POSE.RUN : POSE.STAND;
  if (h.take > 0 && run.pose === POSE.STAND) run.pose = POSE.TAKE;
  if (h.use > 0) run.pose = POSE.USE;
}

/** A hazard is touched: back to the safe spot in 0.7 s; what was touched goes back to its place; a slip is counted. */
function hurt(run, kind) {
  const b = run.b, room = ROOMS[run.room]?.id;
  run.hurt = { kind, t: 0, moved: false, face: b.face, x: b.x, y: b.y };
  run.touched.length = 0;
  run.slips++;
  run.pose = POSE.HURT;
  b.vx = 0; b.vy = 0;
  run.events.push({ type: 'hurt', kind });
  if (kind === HAZARD.dark) gate(run, 'dark', `dark:${room}`);
  else if (kind === HAZARD.water) gate(run, 'water', `water:${room}`);
  else if (kind === HAZARD.acid && (room === 'A4' || room === 'G2') && !(run.env.gear & GEAR.umbrella)) gate(run, 'far', `far:${room}`);
}
/** A gate says what it wants, once per gate and visit of its room. */
function gate(run, line, key) {
  if (run.said.has(key)) return;
  run.said.add(key);
  run.events.push({ type: 'gate', line });
}
/** A thing is taken: its bit, its event; one of the eight is held up (1.2 s), a page is read (its card, 6 s at most). */
function take(run, t) {
  setObject(run.p, t.room, t.k);
  run.lastFind = run.time;
  const kind = t.kind;
  if (kind >= '1' && kind <= '8') { run.hold.pause = 1.2; run.env = envOf(run.p); }
  else if (kind === 'p') { run.hold.read = 6; run.hold.readUp = true; }
  else run.hold.take = 0.4;
  const nth = countOf(run.p, kind) - 1; // (tins, bulbs and cogs say the next line of their list)
  run.events.push({ type: 'take', thing: t, kind, nth, found: foundOf(run.p) }, { type: 'save' });
}

/** ↑ by something: read a sign; and what the next abilities will work (a hatch, a wheel, soil, what is buried: step 3). */
export function use(run) {
  if (run.hurt || run.hold.slide > 0 || run.hold.pause > 0 || run.hold.read > 0) return null;
  const b = run.b, room = ROOMS[run.room], gear = run.env.gear;
  if (!room) return null;
  // (what is within a tile of the body — the floor under it included — and still there: not opened, dug or grown)
  const c0 = Math.floor((b.x - BW / 2) / TS) - 1, c1 = Math.floor((b.x + BW / 2 - 1e-6) / TS) + 1, r0 = Math.floor((b.y - BH) / TS) - 1, r1 = Math.floor((b.y - 1e-6) / TS) + 1;
  const near = (set) => {
    for (let ty = r0; ty <= r1; ty++) for (let tx = c0; tx <= c1; tx++) {
      const k = ch(tx, ty);
      if (!set.includes(k)) continue;
      const o = objectAt(tx, ty);
      if (!o || !has(run.p, o.room, o.k)) return true;
    }
    return false;
  };
  if (near('!')) { run.events.push({ type: 'sign', room: room.id }); run.hold.read = 6; run.hold.readUp = true; return 'sign'; }
  // (the crank, the seeds and the counter work these: step 3. Without them, the gate says what it wants)
  if (!(gear & GEAR.crank) && near('hw')) { gate(run, 'crank', `crank:${room.id}`); return 'crank'; }
  if (!(gear & GEAR.seeds) && near('*')) { gate(run, 'soil', `soil:${room.id}`); return 'soil'; }
  if (!(gear & GEAR.geiger) && near('?x')) { gate(run, 'hollow', `hollow:${room.id}`); return 'hollow'; }
  return null;
}

// ------------------------------------------------------------------------------------------ the strip of samples
/** The robot as the others are told it: { tick, room, x, y (room px), pose, face }. */
export function sampleOf(run, tick) {
  const b = run.b, room = run.room >= 0 ? run.room : 0, o = originOf(room);
  return { tick, room, x: b.x - o.x, y: b.y - o.y, pose: run.up ? POSE.UP : run.pose, face: b.face };
}
function pushSample(run, tick) {
  const s = sampleOf(run, tick);
  const last = run.strip[run.strip.length - 1];
  if (last && last.tick === tick) run.strip[run.strip.length - 1] = s; else run.strip.push(s);
  while (run.strip.length > 4) run.strip.shift();
}
/**
 * The four newest samples, oldest first, made consecutive and ready for the wire: { samples, room, split } —
 * `split`: the first of them in the newest one's room (those before it are in the room the robot was in just
 * before; if it crossed two edges within the four, they are copies of sample `split`).
 */
export function stripOf(run) {
  const list = run.strip.slice(-4);
  while (list.length < 4) list.unshift({ ...list[0], tick: list[0].tick - 1 });
  const room = list[3].room;
  let split = 3;
  while (split > 0 && list[split - 1].room === room) split--;
  if (split > 1 && list.slice(0, split).some((s) => s.room !== list[split - 1].room)) for (let i = 0; i < split; i++) list[i] = { ...list[split], tick: list[i].tick };
  return { samples: list, room, split };
}

// ---------------------------------------------------------------------------------------------------- the save
/** The key the browser keeps the cave under (localStorage). */
export const SAVE_KEY = 'mmf.under.save';
export const freshSave = (today = '') => ({ v: 1, rooms: new Array(ROOMS.length).fill(0), seen: 0, at: null, time: 0, lastFind: 0, slips: 0, ended: false, endTime: 0, told: 0, started: today });
/** What the run has, as the browser keeps it: { v: 1, rooms, seen, at: { room, x, y } (the safe spot, room px), time, … }. */
export function saveOf(run) {
  const s = run.save, r = roomAt(run.safe.x, run.safe.y - BH / 2), o = originOf(r >= 0 ? r : 0);
  return { ...s, v: 1, rooms: run.p.rooms.slice(), seen: run.p.seen >>> 0, at: { room: ROOMS[r >= 0 ? r : 0].id, x: +(run.safe.x - o.x).toFixed(2), y: +(run.safe.y - o.y).toFixed(2) }, time: +run.time.toFixed(2), lastFind: +run.lastFind.toFixed(2), slips: run.slips };
}
/** A save read back: { save, ok } — `ok` false when it could not be read (the cave starts anew, and says so). Null text: a fresh one. */
export function readSave(text, today = '') {
  if (text === null || text === undefined || text === '') return { save: freshSave(today), ok: true };
  try {
    const s = JSON.parse(text);
    const num = (v) => Number.isFinite(v) && v >= 0;
    if (!s || s.v !== 1 || !Array.isArray(s.rooms) || s.rooms.length !== ROOMS.length || !s.rooms.every((v) => Number.isInteger(v) && v >= 0 && v < 2 ** 31)) throw new Error('rooms');
    if (!Number.isInteger(s.seen) || s.seen < 0 || !num(s.time) || !num(s.lastFind) || !num(s.slips)) throw new Error('numbers');
    let at = null;
    if (s.at) {
      const R = ROOM[s.at.room];
      if (!R || !num(s.at.x) || !num(s.at.y) || s.at.x >= ROOM_PX.w || s.at.y > ROOM_PX.h + BH) throw new Error('at');
      at = { room: R.id, x: s.at.x, y: s.at.y };
    }
    return { save: { v: 1, rooms: s.rooms.map((v) => v >>> 0), seen: s.seen >>> 0, at, time: s.time, lastFind: s.lastFind, slips: Math.floor(s.slips), ended: !!s.ended, endTime: num(s.endTime) ? s.endTime : 0, told: Number.isInteger(s.told) && s.told >= 0 ? s.told : 0, started: typeof s.started === 'string' ? s.started.slice(0, 10) : today }, ok: true };
  } catch { return { save: freshSave(today), ok: false }; }
}

// ---------------------------------------------------------------------------------------------------- the bot
// The cave's own player, for the first stretch (A1 → A4, the spring legs, and back up to A1): a list of legs, each
// a goal it steers to from wherever the robot is, step by step — so it plays the same on any device, at any frame
// rate. It plays the demo of the big screen and the checks. (The bot that goes everywhere follows the search's
// edges: step 3.) A leg:
//   ['walk', room, c]            to column c of the room (a whole c: the middle of the tile), on the ground
//   ['down' | 'up', room]        down (up) the ladder one stands by, until one stands in that room ('out': out of the cave)
//   ['fall', room, dir]          on in that direction until one stands in that room
//   ['jump', room, c, dir, hold, steer, until]   from column c of the room, a jump: `dir` held from the start (or
//                                only once over the floor `steer` px higher, for a jump up a hole), the button held
//                                `hold` steps; done once one stands in `until` = [room, row] (else again from c)
const at = (room, c) => originOf(ROOM[room].n).x + c * TS + (Number.isInteger(c) ? TS / 2 : 0);
export const ROUTE = [
  ['walk', 'A1', 20], ['down', 'A2'], // the ladder of c20, down to the Wishing Well
  ['walk', 'A2', 17.6], ['jump', 'A2', 17.6, -1, 22, 0, ['A2', 14]], // the well, hopped over westwards
  ['fall', 'A4', -1], // west into the Roots, off its east ledge and down the hole into the Sinkhole
  ['walk', 'A4', 14], ['walk', 'A4', 20], // the page by the wreck, the spring legs
  ['jump', 'A4', 23.8, 1, 50, 0, ['A4', 11]], ['jump', 'A4', 27.4, 1, 50, 0, ['A4', 7]], ['jump', 'A4', 28.6, -1, 50, 0, ['A4', 3]], // three 4-tile steps
  ['jump', 'A4', 23.775, -1, 60, 32, ['A3', 17]], // a spring jump up the hole, onto the floor of the Roots beside it
  ['jump', 'A3', 22.5, 1, 80, 0, ['A3', 14]], // over the hole eastwards, up onto the ledge of the east door
  ['walk', 'A2', 12.2], ['jump', 'A2', 12.2, 1, 40, 0, ['A2', 14]], // the well again
  ['walk', 'A2', 20], ['up', 'A1'], // up the ladder
  ['walk', 'A1', 24], ['walk', 'A1', 15], ['up', 'out'], // the page and the tin of the Lift Foot, then out by the ladder
];

/** A bot that plays a route: { input(run) → the input of the next step, leg (its index), done }. */
export function routeBot(route = ROUTE) {
  const bot = { leg: 0, done: false, t: 0, phase: 0, read: 0 };
  const next = () => { bot.leg++; bot.t = 0; bot.phase = 0; if (bot.leg >= route.length) bot.done = true; };
  // (towards x; let go once it would stop there — on the ground it brakes at decG, in the air at decA)
  const steer = (b, x, tight) => { const d = x - b.x, stop = (b.vx * b.vx) / (2 * (b.ground ? U.decG : U.decA)) + 0.2; return Math.abs(d) < tight ? 0 : Math.sign(d) === Math.sign(b.vx) && Math.abs(d) <= stop ? 0 : Math.sign(d); };
  const still = (b) => b.mode === 'free' && b.ground && Math.abs(b.vx) < 0.5;
  bot.input = (run) => {
    const b = run.b, inp = noInput();
    if (bot.done || run.hurt || run.hold.slide > 0 || run.hold.pause > 0 || run.hold.intro) return inp;
    if (run.hold.read > 0) { inp.up = ++bot.read % 40 > 30; return inp; } // (a card: read a moment, then shut)
    const [what, room, ...arg] = route[bot.leg], R = ROOM[room] ? ROOM[room].n : -1;
    bot.t++;
    if (what === 'walk') {
      const x = at(room, arg[0]);
      if (b.mode === 'ladder') inp.dir = Math.sign(x - b.x) || 1;
      else inp.dir = steer(b, x, 0.4);
      if (inp.dir === 0 && still(b) && Math.abs(x - b.x) < 1.5) next();
    } else if (what === 'down' || what === 'up') {
      inp[what] = true;
      if (room === 'out' ? run.up : still(b) && run.room === R && bot.t > 4) next();
    } else if (what === 'fall') {
      inp.dir = arg[0];
      if (b.ground && run.room === R) next();
    } else if (what === 'jump') {
      const [c, dir, hold, steerUp, [inRoom, row]] = arg;
      if (bot.phase === 0) {
        inp.dir = steer(b, at(room, c), 0.25);
        if (inp.dir === 0 && still(b)) { bot.phase = 1; bot.t = 0; bot.floor = b.y; }
      } else {
        inp.jump = bot.t <= hold;
        inp.dir = steerUp ? (b.y < bot.floor - steerUp - 1 ? dir : 0) : dir;
        if (bot.t > 6 && b.ground) {
          if (run.room === ROOM[inRoom].n && Math.abs(b.y - (originOf(ROOM[inRoom].n).y + row * TS)) < 0.5) next();
          else { bot.phase = 0; bot.t = 0; }
        }
      }
    }
    return inp;
  };
  return bot;
}
