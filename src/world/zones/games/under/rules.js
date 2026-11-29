// Still Humming: its rules, without a renderer — the game, its checks, the search and the bot read them, and Node
// with them (tools/under-test.mjs, search.js). The rooms of rooms.js laid on one world grid; what a tile is; the
// objects of a room (what the wire carries of it: §15.2 of the spec); one step of the robot's movement (§4) with
// the eight abilities (§5); what moves by itself on the clock everybody shares (§9); a run on that clock, with its
// hazards, its things, its rooms and the strip of samples the others are told; the save.
//
// The world: 6 × 6 cells of 32 × 18 tiles of 8 px (192 × 108 tiles); a cell without a room is solid rock. The rules
// run in world pixels, y downwards; the body's position is the middle of its feet (x) and its feet (y). One step is
// 1/120 s of the shared clock (`worldClock()` of gates.js); a run is stepped to the clock, never ahead of it.
//
// The eight abilities, as the step and ↑ work them: the spring legs (a higher jump); the umbrella (held while
// falling it brakes the fall to a glide, and over a warm grating it lifts); the head lamp (dark zones no longer
// turn one back; a photocell door opens for good when it comes within 40 px); the crank (↑ by a hatch, a wheel or on
// the lift); the magnet hands (a head that hits riveted iron while rising hangs there); the sealed casing (water is
// for swimming); the bean seeds (↑ by soft soil: a vine, which is a ladder); the Geiger counter (it ticks for what is
// buried, and ↑ digs it). What ↑ reaches is one function, `usable`, which the game and the search both read: the
// search (search.js) plays this very `step`, so that what it proves of the cave holds for the game.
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
  hurt: { freeze: 0.35, out: 0.15, in: 0.2 }, slide: 0.3, edge: 2, // s; edge: the view's hysteresis at a room's edge (px)
};
const U = UNDER, TS = U.tile, BW = U.body.w, BH = U.body.h, DT = U.step;
export const RW = U.room.w, RH = U.room.h, GC = U.grid.cols, GR = U.grid.rows, WX = GC * RW, WY = GR * RH;
/** A room in pixels; ticks of the strip (ms of the shared clock between two samples: the wire's TICK). */
export const ROOM_PX = { w: RW * TS, h: RH * TS }, TICK_MS = 100, STEPS_PER_TICK = 12;
/** The abilities, by their bit in the gear (bit n − 1 for the digit n of the maps). */
export const GEAR = { springs: 1, umbrella: 2, lamp: 4, crank: 8, magnets: 16, casing: 32, seeds: 64, geiger: 128 };
/** How long ↑ keeps the hands busy (s): a crank turned, a dig (the spec's 0.5 s), a vine (1 s to grow). */
export const BUSY = { crank: 0.5, dig: U.geiger.dig, plant: U.vine.grow, ride: 0.3, call: 0.5, cage: 4 };
const mod = (a, n) => ((a % n) + n) % n;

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
/** How far the world point (x, y) is inside its room's cell (px to the nearest edge). */
export const insideCell = (x, y) => { const c = Math.floor(x / ROOM_PX.w), r = Math.floor(y / ROOM_PX.h); return Math.min(x - c * ROOM_PX.w, (c + 1) * ROOM_PX.w - x, y - r * ROOM_PX.h, (r + 1) * ROOM_PX.h - y); };
/** The room of a world tile, or −1. */
export const roomOfTile = (tx, ty) => roomAtCell(Math.floor(tx / RW), Math.floor(ty / RH));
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

// (`L`, the lift's platform at its top stop, is not among what is solid: the platform is a box of its own that rides
// its shaft — LIFT below)
const SOLID = '#=I*vsSxhD', WATER = '~TBGP', TAKEN = 'tbgpTBGP12345678';
/** What one takes by touching it (the buried `?` is dug, the switch `E` is reached with ↑). */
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
  if (R.id === LIFT_INTO[0]) list.push({ kind: 'L', c: LIFT_INTO[2], r: LIFT_INTO[3], cells: [[LIFT_INTO[2], LIFT_INTO[3]]], of: LIFT_INTO[1] });
  return list;
}
/** The vines that grow out of a room into the one above: [into, from, soil c, soil r]. */
const VINES_INTO = [['G1', 'G2', 22, 8], ['G2', 'G3', 4, 5]];
/**
 * The lift of the Platform rides down into the Service Shaft: its bit (where it rests) is told in C5 too, as an object
 * of C5 that mirrors C3's (bitsOf sets it) — whoever watches a robot in the shaft sees where its lift is. [into, from,
 * c, r (its bottom stop)].
 */
const LIFT_INTO = ['C5', 'C3', 12, 14];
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
/** The things a body at (x, y) (its feet, world px) touches — its box less a pixel all round —: `each(thing)` for each (the buried are dug, not touched). */
export function touching(b, each) {
  const x0 = Math.floor((b.x - BW / 2 + 1) / TS), x1 = Math.floor((b.x + BW / 2 - 1) / TS), y0 = Math.floor((b.y - BH + 1) / TS), y1 = Math.floor((b.y - 1) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const t = THING_AT.get(ty * WX + tx); if (t && !t.buried && t.kind !== 'E') each(t); }
}
/** The object of a kind in a room (its first): its place k among the room's objects, or −1. */
export const objectOfKind = (room, kind) => OBJECTS[room].findIndex((o) => o.kind === kind && !o.of);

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
/** Clears an object of a room (the lift called back up: its bit says where it rests). */
export const clearObject = (p, room, k) => { p.rooms[room] = (p.rooms[room] & ~(1 << k)) >>> 0; };
export const hasThing = (p, t) => has(p, t.room, t.k);
/** How many of the hundred are found. */
export const foundOf = (p) => THINGS.reduce((n, t) => n + (hasThing(p, t) ? 1 : 0), 0);
/** The eight abilities held, as bits (GEAR). */
export function gearOf(p) {
  let g = 0;
  for (const t of ABILITY_THINGS) if (hasThing(p, t)) g |= 1 << (+t.kind - 1);
  return g;
}
const ABILITY_THINGS = THINGS.filter((t) => t.kind >= '1' && t.kind <= '8');
/** The bits of a room as the wire carries them (10 at the most) — in the Service Shaft, with the lift's bit mirrored from the Platform's. */
export const bitsOf = (p, room) => (p.rooms[room] & 1023) | (room === LIFT_MIRROR.room && LIFT.k >= 0 && has(p, LIFT.room, LIFT.k) ? 1 << LIFT_MIRROR.k : 0);
/** How many of a kind are found ('t', 'b', 'g', 'p'). */
export const countOf = (p, kind) => THINGS.reduce((n, t) => n + (t.kind === kind && hasThing(p, t) ? 1 : 0), 0);
export const TOTALS = { t: 20, b: 20, g: 20, p: 30, o: 1, abilities: 8, E: 1, all: 100 };
/** How far a run has come, 0 … 1, for its tune (tunes.js): the eight held ÷ 8 (it only grows) — at the switch and on the way up, 1: every part plays. */
export const heatOf = (run) => { if (!run?.p) return 0; if (run.hold?.end || run.hold?.night) return 1; let n = 0; for (let g = gearOf(run.p); g; g >>= 1) n += g & 1; return n / 8; };
/** The sets one has completed (§8: said once, shown on the count page): 'tins' (the twenty and the opener), 'bulbs', 'cogs', 'pages', 'all'. */
export const setsOf = (p) => [['tins', countOf(p, 't') === TOTALS.t && countOf(p, 'o') === TOTALS.o], ['bulbs', countOf(p, 'b') === TOTALS.b], ['cogs', countOf(p, 'g') === TOTALS.g], ['pages', countOf(p, 'p') === TOTALS.p], ['all', foundOf(p) === TOTALS.all]].filter(([, ok]) => ok).map(([k]) => k);

// ------------------------------------------------------------------------------- the lift, the jets, the crusher
/**
 * The lift of the Platform (C3) and the Service Shaft (C5): a platform three tiles wide that rides its shaft
 * between its top stop (C3, where its `L` tiles are written) and its bottom stop (C5, the last row of its track over
 * the floor), 18 tiles at 48 px/s; it waits at both. { x0, x1 (world px), top, bottom (world px of its top), room, k
 * (its object: set = it rests at the bottom), cols: [c0, c1] (world tiles) }.
 */
export const LIFT = (() => {
  const R = ROOM.C3, r = R.rows.findIndex((row) => row.includes('L')), c0 = R.rows[r].indexOf('L'), c1 = R.rows[r].lastIndexOf('L');
  const tx0 = R.cell.c * RW + c0, tx1 = R.cell.c * RW + c1, ty = R.cell.r * RH + r;
  let bot = ty + 1;
  while (ch(tx0, bot + 1) === '|') bot++;
  return { x0: tx0 * TS, x1: (tx1 + 1) * TS, top: ty * TS, bottom: bot * TS, cols: [tx0, tx1], rows: [ty, bot], room: R.n, k: objectOfKind(R.n, 'L') };
})();
/**
 * The express cages (`C`: A1 (11,14), G4 (3,14)): once the switch is reached, ↑ by one is a ride of 4 s in the dark to
 * the other — G4 has no other way out (§12). [{ room, tx, ty }]
 */
export const CAGES = [];
for (const R of ROOMS) for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) if (R.rows[r][c] === 'C') CAGES.push({ room: R.n, c, r, tx: R.cell.c * RW + c, ty: R.cell.r * RH + r });
/** The lift's bit as the Service Shaft tells it: { room, k } (its object mirroring C3's). */
const LIFT_MIRROR = { room: ROOM[LIFT_INTO[0]].n, k: OBJECTS[ROOM[LIFT_INTO[0]].n].findIndex((o) => o.kind === 'L' && o.of === LIFT_INTO[1]) };
/** Where the lift rests by the bits a room is told with (1 at the bottom, 0 at the top), or null for a room that does not see it (C3's own bit, C5's mirror). */
export const liftBitOf = (room, bits) => (room === LIFT.room ? (bits >>> LIFT.k) & 1 : room === LIFT_MIRROR.room ? (bits >>> LIFT_MIRROR.k) & 1 : null);
/**
 * Where a watched player's lift is (world px of its top) at `t` (ms of the shared clock), from the headers of its film
 * ([{ tick, room, bits }] in the order of their ticks): where its bit says it rests and, when the film saw that bit
 * change, on its way there at 48 px/s since the header that changed it (the gesture that sent it: pose USE); before
 * the first header, as the first has it (as the film's headAt). Null when no header was told in C3 or C5.
 */
export function liftOfHeads(heads, t) {
  let v = null, at = null;
  for (const h of heads) {
    const b = liftBitOf(h.room, h.bits);
    if (b === null) continue;
    const from = (h.tick - 0.5) * TICK_MS; // (the press lies within the tick before the sample of its gesture: from half a tick earlier, the error halved)
    if (from > t) { if (v === null) v = b; break; }
    if (v !== null && b !== v) at = from;
    v = b;
  }
  if (v === null) return null;
  const to = v ? LIFT.bottom : LIFT.top;
  if (at === null) return to;
  const d = (U.crank.lift * (t - at)) / 1000;
  return v ? Math.min(to, LIFT.top + d) : Math.max(to, LIFT.bottom - d);
}
const SWITCH = THINGS.find((t) => t.kind === 'E');
/** Has one reached the switch (the end)? */
export const ended = (p) => has(p, SWITCH.room, SWITCH.k);
/** Where the lift rests for one who has `p` (world px of its top). */
export const liftRest = (p) => (LIFT.k >= 0 && has(p, LIFT.room, LIFT.k) ? LIFT.bottom : LIFT.top);
/** Is the world point within the lift's columns? */
const inLift = (x0, x1) => x1 > LIFT.x0 && x0 < LIFT.x1;

/**
 * The steam jets (`s`), in the reading order of the rooms A1 … G4: each on 1.2 s, off 1.6 s, puffing 0.4 s before,
 * its phase its rank × 0.9 s on the shared clock; its column 4 tiles high over it, x 1–7 of its tile. { room, c, r,
 * tx, ty, phase }.
 */
export const JETS = [];
for (const R of ROOMS) for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) if (R.rows[r][c] === 's') JETS.push({ room: R.n, c, r, tx: R.cell.c * RW + c, ty: R.cell.r * RH + r, phase: JETS.length * U.jets.phase });
const JET_T = U.jets.on + U.jets.off;
/** Is a jet on at shared time t (s)? Its puffs of warning: 0.4 s before. */
export const jetOn = (j, t) => mod(t - j.phase, JET_T) < U.jets.on;
export const jetWarn = (j, t) => mod(t - j.phase, JET_T) >= JET_T - U.jets.warn;
/**
 * The crusher of the Pump House (D4): its head 2 × 2 tiles at its `c`, from its rest down to the floor and back,
 * every 3 s on the shared clock — up 1.4 s, falls in 0.2, down 0.6, rises in 0.8. { room, tx, ty, x (world px of its
 * left), top0, top1 (world px of its head's top, at rest and down) }.
 */
export const CRUSHER = (() => {
  for (const R of ROOMS) for (let r = 0; r < RH; r++) { const c = R.rows[r].indexOf('c'); if (c < 0) continue; const tx = R.cell.c * RW + c, ty = R.cell.r * RH + r; let f = ty + 2; while (!SOLID.includes(ch(tx, f))) f++; return { room: R.n, c, r, tx, ty, x: tx * TS, top0: ty * TS, top1: (f - 2) * TS }; }
  return null;
})();
/** The world px of the crusher's head's top at shared time t (s). */
export function crusherTop(t) {
  const K = U.crusher, C = CRUSHER, u = mod(t, K.period);
  if (u < K.up) return C.top0;
  if (u < K.up + K.fall) return C.top0 + ((u - K.up) / K.fall) * (C.top1 - C.top0);
  if (u < K.up + K.fall + K.down) return C.top1;
  return C.top1 - ((u - K.up - K.fall - K.down) / K.rise) * (C.top1 - C.top0);
}
/** Does the box [x0, x1) × [y0, y1) (world px) touch a jet that is on, or the crusher's head, at shared time t? Its hazard's kind, or 0. */
function clockHurts(x0, y0, x1, y1, t) {
  for (const j of JETS) {
    const bx0 = j.tx * TS + 1, bx1 = j.tx * TS + 7, by1 = j.ty * TS, by0 = by1 - U.jets.height * TS;
    if (x0 < bx1 && x1 > bx0 && y0 < by1 && y1 > by0 && jetOn(j, t)) return HAZARD.jet;
  }
  if (CRUSHER) { const top = crusherTop(t); if (x0 < CRUSHER.x + 2 * TS && x1 > CRUSHER.x && y0 < top + 2 * TS && y1 > top) return HAZARD.crusher; }
  return 0;
}

// ------------------------------------------------------------------------------------------------ the tiles
// A hazard's box in a tile (px from its corner), by its kind: 1 acid, 2 shards, 3 water without the casing,
// 4 a steam wall's column, 5 a dark zone without the lamp; 6 a jet and 7 the crusher go by the clock.
export const HAZARD = { acid: 1, shards: 2, water: 3, steam: 4, dark: 5, jet: 6, crusher: 7 };
const BOX = [null, [0, 2, 8, 8], [1, 3, 7, 8], [0, 1, 8, 8], [1, 0, 7, 8], [0, 0, 8, 8]];
const N = WX * WY;
// (what never changes: the tiles as written)
const BASE_SOLID = new Uint8Array(N), BASE_LADDER = new Uint8Array(N), BASE_WATER = new Uint8Array(N), BASE_PLANK = new Uint8Array(N), IRON = new Uint8Array(N), SWEEP = new Uint8Array(N);
for (let i = 0; i < N; i++) {
  const k = String.fromCharCode(GRID[i]);
  BASE_SOLID[i] = SOLID.includes(k) ? 1 : 0;
  BASE_LADDER[i] = k === 'H' ? 1 : 0;
  BASE_WATER[i] = WATER.includes(k) ? 1 : 0;
  BASE_PLANK[i] = k === '-' ? 1 : 0;
  IRON[i] = k === 'I' ? 1 : 0;
}
// (what the jets and the crusher sweep, and the lift's track: never a safe spot)
for (const j of JETS) for (let y = j.ty - U.jets.height; y <= j.ty; y++) SWEEP[y * WX + j.tx] = 1;
if (CRUSHER) for (let y = CRUSHER.ty; y < CRUSHER.top1 / TS + 2; y++) for (let x = CRUSHER.tx; x <= CRUSHER.tx + 1; x++) SWEEP[y * WX + x] = 1;
for (let y = LIFT.rows[0]; y <= LIFT.rows[1]; y++) for (let x = LIFT.cols[0]; x <= LIFT.cols[1]; x++) SWEEP[y * WX + x] = 2;
/** Is a world tile riveted iron (one hangs under it with the magnets)? */
export const ironAt = (tx, ty) => tx >= 0 && ty >= 0 && tx < WX && ty < WY && IRON[ty * WX + tx] === 1;

/**
 * The vines grown for one who has `p`: for each soil grown, from the tile over it up to the first solid tile, 16 at
 * the most — [{ room, k, tx, ty (the soil), top (the highest tile of the vine) }]. `solid`: what is solid then.
 */
export function vinesOf(p, solid) {
  const out = [];
  for (const R of ROOMS) OBJECTS[R.n].forEach((o, k) => {
    if (o.kind !== '*' || o.of || !has(p, R.n, k)) return;
    const tx = R.cell.c * RW + o.c, ty = R.cell.r * RH + o.r;
    let top = ty;
    for (let y = ty - 1, n = 0; y >= 0 && n < U.vine.max && !solid(tx, y); y--, n++) top = y;
    out.push({ room: R.n, k, tx, ty, top });
  });
  return out;
}

/**
 * The tiles of the vines grown in a room, from its bits alone (whoever watches draws them too): its own soils' and
 * that of the room below whose vine grows up into it — [[c, r, n (the tile's rank up the vine)]] room-local.
 */
export function vineTilesIn(room, bits) {
  const R = ROOMS[room], out = [], ox = R.cell.c * RW, oy = R.cell.r * RH;
  const solidAt = (tx, ty) => {
    const k = ch(tx, ty);
    if (!SOLID.includes(k)) return false;
    const o = objectAt(tx, ty);
    return !(o && o.room === room && 'hxD'.includes(k) && ((bits >>> o.k) & 1)); // (a gate of this room, opened)
  };
  OBJECTS[room].forEach((o, k) => {
    if (o.kind !== '*' || !((bits >>> k) & 1)) return;
    const from = o.of ? ROOM[o.of] : R, tx = from.cell.c * RW + o.c, ty = from.cell.r * RH + o.r;
    for (let y = ty - 1, n = 0; y >= 0 && n < U.vine.max && !solidAt(tx, y); y--, n++) if (roomOfTile(tx, y) === room) out.push([tx - ox, y - oy, n]);
  });
  return out;
}

/**
 * What every tile is for one who has `p` (a progress: gates opened, vines grown; the gear read from it):
 * { solid, ladder, oneWay, water, inVent, hazardAt, hurts, unsafe, gear, lift: { y } (the platform's top, world px),
 * t (the shared time the moving hazards are at: null in the search, which crosses them in their windows) }.
 * Rebuilt when the progress changes (it is cheap).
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
  });
  const at = (tx, ty) => tx >= 0 && ty >= 0 && tx < WX && ty < WY;
  const isSolid = (tx, ty) => (at(tx, ty) ? solid[ty * WX + tx] === 1 : !(ty < 0 && tx === EXIT.tx));
  // (a vine grown: a ladder from the tile over its soil up to the first solid, 16 at the most)
  const vines = vinesOf(p, isSolid);
  for (const v of vines) for (let y = v.top; y < v.ty; y++) ladder[y * WX + v.tx] = 1;
  for (let ty = 0; ty < WY; ty++) for (let tx = 0; tx < WX; tx++) {
    const i = ty * WX + tx, k = GRID[i];
    if (k === 97) haz[i] = 1; // a
    else if (k === 94) haz[i] = 2; // ^
    else if (BASE_WATER[i] && !(gear & GEAR.casing)) haz[i] = 3;
    else if (DARK[i] && !(gear & GEAR.lamp)) haz[i] = 5;
    if (k === 83 && !valve) for (let y = ty - 1; y >= 0 && !solid[y * WX + tx]; y--) haz[y * WX + tx] = 4; // S: its column of steam
    if (k === 118) for (let y = ty - 1; y >= 0 && !solid[y * WX + tx]; y--) vent[y * WX + tx] = 1; // v: its updraft
  }
  // a ground tile is unsafe within a tile of a hazard (the jets' and the crusher's sweeps count), and on the lift
  const near = new Uint8Array(N);
  for (let ty = 0; ty < WY; ty++) for (let tx = 0; tx < WX; tx++) {
    const i = ty * WX + tx;
    if (SWEEP[i] === 2) near[i] = 1;
    if (haz[i] || SWEEP[i] === 1) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (at(tx + dx, ty + dy)) near[(ty + dy) * WX + tx + dx] = 1;
  }
  const isLadder = (tx, ty) => (at(tx, ty) ? ladder[ty * WX + tx] === 1 : ty < 0 && tx === EXIT.tx);
  const env = {
    p, gear, vines, valve,
    lift: { y: liftRest(p), v: 0 },
    t: null,
    solid: isSolid,
    ladder: isLadder,
    /** A one-way floor: a plank, or the top tile of a ladder (or of a vine). */
    oneWay: (tx, ty) => at(tx, ty) && !solid[ty * WX + tx] && (BASE_PLANK[ty * WX + tx] === 1 || (ladder[ty * WX + tx] === 1 && !isLadder(tx, ty - 1))),
    water: (tx, ty) => at(tx, ty) && BASE_WATER[ty * WX + tx] === 1,
    inVent: (tx, ty) => at(tx, ty) && vent[ty * WX + tx] === 1,
    hazardAt: (tx, ty) => (at(tx, ty) ? haz[ty * WX + tx] : 0),
    /** The hazard the box [x0, x1) × [y0, y1) touches (its kind), or 0 — the jets and the crusher at env.t, unless it is null. */
    hurts(x0, y0, x1, y1) {
      const tx0 = Math.floor(x0 / TS), tx1 = Math.floor((x1 - 1e-6) / TS), ty0 = Math.floor(y0 / TS), ty1 = Math.floor((y1 - 1e-6) / TS);
      for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
        if (!at(tx, ty)) continue;
        const h = haz[ty * WX + tx];
        if (!h) continue;
        const b = BOX[h], bx0 = tx * TS + b[0], by0 = ty * TS + b[1], bx1 = tx * TS + b[2], by1 = ty * TS + b[3];
        if (x0 < bx1 && x1 > bx0 && y0 < by1 && y1 > by0) return h;
      }
      return this.t === null ? 0 : clockHurts(x0, y0, x1, y1, this.t);
    },
    /** Is a ground tile, or what the body stands in, too near a hazard to come back to? */
    unsafe: (tx, ty) => !at(tx, ty) || near[ty * WX + tx] === 1,
    /** (for the search: all that the step reads of a tile, as one small number — solid, ladder, its hazard, iron one hangs under) */
    stateAt: (tx, ty) => { if (!at(tx, ty)) return 0; const i = ty * WX + tx; return solid[i] | ladder[i] << 1 | haz[i] << 2 | (gear & GEAR.magnets ? IRON[i] : 0) << 5 | vent[i] << 6; },
  };
  return env;
}

// ---------------------------------------------------------------------------------------------- the movement
/** A body standing (or climbing 'ladder', hanging 'hang', swimming 'swim') at the world point (x, y): the middle of its feet, its feet. */
export const bodyAt = (x, y, mode = 'free') => ({ x, y, vx: 0, vy: 0, mode, ground: mode === 'free', coyote: 0, buffer: 0, cut: true, held: false, drop: -1, face: 1, apexed: true, umb: false, stroke: 0, lift: false, bump: null });
const approach = (v, t, d) => (v < t ? Math.min(t, v + d) : Math.max(t, v - d));
const colsOf = (x) => [Math.floor((x - BW / 2) / TS), Math.floor((x + BW / 2 - 1e-6) / TS)];
/** Does the body fit at (x, y): no solid tile in its box? */
const fits = (env, x, y) => { const [a, c] = colsOf(x); for (let ty = Math.floor((y - BH) / TS); ty <= Math.floor((y - 1e-6) / TS); ty++) for (let tx = a; tx <= c; tx++) if (env.solid(tx, ty)) return false; return true; };

/**
 * One step (1/120 s) of the movement of §4, in its order, with the abilities of §5. `inp`: { dir (−1, 0, 1), jump
 * (held), up, down }; `env`: envOf(…), with env.lift.y where the lift's platform is. Returns the hazard the body
 * touches after it (0: none). The same in the game, the search and the bot.
 */
export function step(b, inp, env) {
  const { solid, ladder, oneWay } = env, gear = env.gear, spring = (gear & GEAR.springs) !== 0, P = env.lift;
  const edge = inp.jump && !b.held;
  let pressUsed = false;
  b.held = !!inp.jump;
  b.bump = null;
  if (inp.dir) b.face = inp.dir;
  // (on the lift's platform: carried with it — unless a wall is in the way: then it is left behind)
  if (b.lift && b.mode === 'free' && b.ground && P && b.y !== P.y) { if (fits(env, b.x, P.y)) b.y = P.y; else { b.lift = false; b.ground = false; } }
  const cx = Math.floor(b.x / TS), cyc = Math.floor((b.y - BH / 2) / TS);
  // ---- on a ladder (or a vine): ↑ ↓ climb; Space jumps off; ← or → alone steps off
  if (b.mode === 'ladder') {
    if (edge) { b.mode = 'free'; b.vy = -(spring ? U.springV : U.jumpV); b.vx = inp.dir * U.run; b.ground = false; b.cut = false; b.coyote = 0; b.buffer = 0; b.apexed = false; pressUsed = true; }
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
  // ---- hanging under riveted iron (the magnets): ← → along it at 48 px/s while there is iron over the middle and
  // room for the body; ↓ or Space lets go (the press is spent letting go); ↑ next to a ladder grabs it
  if (b.mode === 'hang') {
    if (inp.down || edge) { b.mode = 'free'; b.ground = false; b.vy = 0; b.vx = 0; b.cut = true; b.coyote = 0; b.buffer = 0; pressUsed = edge; }
    else if (inp.up && ladder(cx, cyc)) { b.mode = 'ladder'; b.x = cx * TS + TS / 2; b.vx = 0; b.vy = 0; return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y); }
    else {
      b.vx = 0;
      if (inp.dir) {
        const nx = b.x + inp.dir * U.hang * DT, row = Math.floor((b.y - BH - 1) / TS);
        if (ironAt(Math.floor(nx / TS), row) && fits(env, nx, b.y)) { b.x = nx; b.vx = inp.dir * U.hang; }
      }
      return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y);
    }
  }
  // ---- in water with the sealed casing (its middle in water): swimming
  const wet = (gear & GEAR.casing) !== 0 && env.water(cx, cyc);
  if (wet && b.mode !== 'swim') { b.mode = 'swim'; b.umb = false; b.ground = false; b.lift = false; }
  else if (!wet && b.mode === 'swim') b.mode = 'free';
  if (b.mode === 'swim') {
    const S = U.swim;
    b.vx = approach(b.vx, inp.dir * S.speed, S.accel * DT);
    if (inp.up) b.vy = approach(b.vy, -S.speed, S.accel * DT);
    else if (inp.down) b.vy = approach(b.vy, S.speed, S.accel * DT);
    else b.vy = Math.min(S.sink, b.vy + S.g * DT);
    if (b.stroke > 0) b.stroke--;
    if (edge) {
      // (the head out of the water: a jump out, as from the ground; under water, a stroke — one each 0.25 s)
      if (!env.water(cx, Math.floor((b.y - BH) / TS))) { b.vy = -(spring ? U.springV : U.jumpV); b.mode = 'free'; b.cut = false; b.ground = false; b.apexed = false; }
      else if (b.stroke <= 0) { b.vy = -S.stroke; b.stroke = Math.round(S.every / DT); }
    }
  } else {
    // ---- 1: a press of jump is kept a moment
    if (edge && !pressUsed) b.buffer = U.buffer;
    // ---- 2: the speed across, towards dir × run: dec with no direction, turn against the speed, acc otherwise
    const g = b.ground, rate = inp.dir === 0 ? (g ? U.decG : U.decA) : b.vx !== 0 && Math.sign(b.vx) !== inp.dir ? (g ? U.turnG : U.turnA) : g ? U.accG : U.accA;
    b.vx = approach(b.vx, inp.dir * U.run, rate * DT);
    // ---- 3: standing on a plank with ↓ held, a press drops through it; else a jump, from the ground or within the coyote time
    if (g && inp.down && edge && !b.lift) {
      const row = Math.round(b.y / TS), [a, c] = colsOf(b.x);
      let plank = true;
      for (let tx = a; tx <= c; tx++) if (solid(tx, row)) plank = false;
      if (plank) { b.drop = row; b.ground = false; b.buffer = 0; b.y += 0.01; }
    }
    if (b.buffer > 0 && (b.ground || b.coyote > 0)) {
      b.vy = -(spring ? U.springV : U.jumpV); b.ground = false; b.coyote = 0; b.buffer = 0; b.cut = false; b.apexed = false; b.lift = false;
      if (!inp.jump) { b.vy *= U.cut; b.cut = true; } // (already let go: a hop)
    }
    if (b.buffer > 0) b.buffer--;
    // ---- 4: in the air: let go while rising — cut once; gravity, halved about the apex while jump is held; the
    // umbrella (falling with jump held it opens: the fall braked to a glide; over a warm grating, lifted); vy ≤ 200
    if (!b.ground) {
      if (b.coyote > 0) b.coyote--;
      if (b.vy < 0 && !inp.jump && !b.cut) { b.vy *= U.cut; b.cut = true; }
      let grav = b.vy < 0 ? U.gUp : U.gDown;
      if (Math.abs(b.vy) < U.apex && inp.jump) grav *= 0.5;
      if (gear & GEAR.umbrella) { if (inp.jump && (b.vy >= 0 || b.umb)) b.umb = true; else if (!inp.jump) b.umb = false; }
      if (b.umb && env.inVent(cx, cyc)) b.vy = approach(b.vy, -U.ventRise, U.ventAcc * DT);
      else if (b.umb && b.vy > U.glide) b.vy = Math.max(U.glide, b.vy - U.glideBrake * DT);
      else if (b.umb) b.vy = Math.min(U.glide, b.vy + grav * DT);
      else b.vy += grav * DT;
      b.vy = Math.min(b.vy, U.maxFall);
    }
  }
  // ---- 5: move across, out of what is solid (the lift's platform too); then up or down: land on solid tops, on the
  // planks one was over and on the platform; rising, a head on a solid tile stops — slid past a corner it clips by
  // 3 px or less —, and with the magnets a head on iron hangs there
  let nx = b.x + b.vx * DT;
  {
    const r0 = Math.floor((b.y - BH) / TS), r1 = Math.floor((b.y - 1e-6) / TS);
    if (b.vx > 0) { const c = Math.floor((nx + BW / 2 - 1e-6) / TS); for (let ty = r0; ty <= r1; ty++) if (solid(c, ty)) { nx = c * TS - BW / 2; b.vx = 0; break; } }
    else if (b.vx < 0) { const c = Math.floor((nx - BW / 2) / TS); for (let ty = r0; ty <= r1; ty++) if (solid(c, ty)) { nx = (c + 1) * TS + BW / 2; b.vx = 0; break; } }
    if (P && b.y > P.y + 1e-6 && b.y - BH < P.y + TS) { // (the platform level with the body: its sides are walls)
      if (nx + BW / 2 > LIFT.x0 && b.x + BW / 2 <= LIFT.x0 + 1e-6) { nx = LIFT.x0 - BW / 2; b.vx = 0; }
      else if (nx - BW / 2 < LIFT.x1 && b.x - BW / 2 >= LIFT.x1 - 1e-6) { nx = LIFT.x1 + BW / 2; b.vx = 0; }
    }
  }
  b.x = nx;
  let ny = b.y + b.vy * DT;
  const [a, c] = colsOf(b.x), onP = P && inLift(b.x - BW / 2, b.x + BW / 2);
  if (b.vy > 0) {
    const r = Math.ceil(b.y / TS - 1e-9);
    let land = Infinity;
    if (ny >= r * TS) for (let tx = a; tx <= c; tx++) if (solid(tx, r) || (oneWay(tx, r) && r !== b.drop)) land = r * TS;
    if (onP && b.y <= P.y + 0.5 && ny >= P.y && P.y < land) land = P.y;
    if (land < Infinity) { ny = land; b.vy = 0; b.ground = true; b.drop = -1; b.umb = false; if (b.mode === 'swim') b.mode = 'free'; }
  } else if (b.vy < 0) {
    const k = Math.floor((b.y - BH) / TS + 1e-9) - 1; // (the row over the head's own row, wherever the head lies in it: met as the head crosses into it, not a step late)
    if (ny - BH < (k + 1) * TS) {
      const hit = [];
      for (let tx = a; tx <= c; tx++) if (solid(tx, k)) hit.push(tx);
      if (hit.length) {
        let slid = false;
        if (hit.length === 1) {
          const t = hit[0], left = b.x - BW / 2, right = b.x + BW / 2;
          if (t === a && (t + 1) * TS - left <= U.corner && !solid(c, k)) { b.x += (t + 1) * TS - left; slid = true; }
          else if (t === c && right - t * TS <= U.corner && !solid(a, k)) { b.x -= right - t * TS; slid = true; }
        }
        if (!slid) {
          ny = (k + 1) * TS + BH; b.vy = 0;
          if (ironAt(Math.floor(b.x / TS), k)) {
            if (gear & GEAR.magnets) { b.mode = 'hang'; b.vx = 0; b.umb = false; b.ground = false; b.lift = false; }
            else b.bump = 'iron';
          }
        }
      }
    }
    if (onP && b.y - BH >= P.y + TS - 0.5 && ny - BH < P.y + TS) { ny = P.y + TS + BH; b.vy = 0; } // (a head on the platform's underside)
  }
  b.y = ny;
  if (b.drop >= 0 && b.y - BH > b.drop * TS + TS) b.drop = -1;
  // ---- 6: on the ground if a solid, plank or platform top is just under the feet; leaving it without a jump: the coyote time
  if (b.mode === 'free' || b.mode === 'swim') {
    const was = b.ground, r = Math.round(b.y / TS), [a2, c2] = colsOf(b.x);
    let on = false, lift = false;
    if (b.vy >= 0) {
      if (Math.abs(b.y - r * TS) < 1e-6) for (let tx = a2; tx <= c2; tx++) if (solid(tx, r) || (oneWay(tx, r) && r !== b.drop)) on = true;
      // (on the platform — and on it alone: one half on a floor stays on the floor when the lift goes)
      if (!on && P && inLift(b.x - BW / 2, b.x + BW / 2) && Math.abs(b.y - P.y) < 1e-6) { on = true; lift = true; }
    }
    b.ground = on; b.lift = lift;
    if (on) { if (!lift) b.y = r * TS; b.vy = 0; b.umb = false; if (b.mode === 'swim') b.mode = 'free'; }
    if (was && !on && b.vy >= 0) b.coyote = U.coyote;
  } else b.lift = false;
  // ---- ladders: ↑ with the centre in a ladder's column, or ↓ standing on a ladder's top tile, grabs it (x snaps to it)
  const ccx = Math.floor(b.x / TS);
  if ((b.mode === 'free' || b.mode === 'swim') && inp.up && !inp.jump && ladder(ccx, Math.floor((b.y - BH / 2) / TS))) { b.mode = 'ladder'; b.x = ccx * TS + TS / 2; b.vx = 0; b.vy = 0; b.ground = false; b.umb = false; b.lift = false; }
  else if (b.mode === 'free' && b.ground && inp.down && !inp.jump) {
    const r = Math.round(b.y / TS);
    if (ladder(ccx, r) && !solid(ccx, r)) { b.mode = 'ladder'; b.x = ccx * TS + TS / 2; b.y += 1; b.ground = false; b.vx = 0; b.lift = false; }
  }
  return env.hurts(b.x - BW / 2, b.y - BH, b.x + BW / 2, b.y);
}

// ------------------------------------------------------------------------------------------- what moves by itself
/**
 * Where everything that moves by itself is at shared time `t` (s) in a room, given its bits — pure: the player and
 * whoever watches see the same (room px). The jets ({ kind: 'jet', x, y (its column's top), w, h, on, warn, u (s
 * into its cycle) }), the steam wall until its valve ({ kind: 'wall', x, y, w, h }), the crusher ({ kind: 'crusher',
 * x, y (its head's top), w, h, rod (the top of its rod) }). The drips, the falls' spray and the creatures come with
 * their regions' drawing.
 */
export function movingAt(room, t, bits = 0) {
  const out = [], R = ROOMS[room];
  if (!R) return out;
  const ox = R.cell.c * RW, oy = R.cell.r * RH;
  for (const j of JETS) if (j.room === room) out.push({ kind: 'jet', c: j.c, r: j.r, x: j.c * TS, y: (j.r - U.jets.height) * TS, w: TS, h: U.jets.height * TS, on: jetOn(j, t), warn: jetWarn(j, t), u: mod(t - j.phase, JET_T) });
  OBJECTS[room].forEach((o, k) => {
    if (o.kind !== 'S' || ((bits >>> k) & 1)) return;
    let y = o.r - 1;
    while (y >= 0 && !SOLID.includes(ch(ox + o.c, oy + y))) y--;
    out.push({ kind: 'wall', c: o.c, r: o.r, x: o.c * TS, y: (y + 1) * TS, w: TS, h: (o.r - y - 1) * TS });
  });
  if (CRUSHER && CRUSHER.room === room) out.push({ kind: 'crusher', x: CRUSHER.c * TS, y: crusherTop(t) - oy * TS, w: 2 * TS, h: 2 * TS, rod: CRUSHER.r * TS });
  return out;
}

/**
 * What hurt a robot seen hurt (pose HURT) with its feet at room px (x, y) of a room, for whoever watches it — the wire
 * says only HURT: its hazard's kind (HAZARD), from the room's tiles under its body (grown by a pixel), what moves at
 * shared time t (s), its gear and its room's bits; 0 if nothing is found there.
 */
export function hurtKindAt(room, x, y, gear, bits, t) {
  const R = ROOMS[room];
  if (!R) return 0;
  const x0 = x - BW / 2 - 1, x1 = x + BW / 2 + 1, y0 = y - BH - 1, y1 = y + 1;
  for (let r = Math.floor(y0 / TS); r <= Math.floor(y1 / TS); r++) for (let c = Math.floor(x0 / TS); c <= Math.floor(x1 / TS); c++) {
    const k = R.rows[r]?.[c], h = k === 'a' ? HAZARD.acid : k === '^' ? HAZARD.shards : WATER.includes(k) && k && !(gear & GEAR.casing) ? HAZARD.water : 0;
    if (!h) continue;
    const b = BOX[h];
    if (x0 < c * TS + b[2] && x1 > c * TS + b[0] && y0 < r * TS + b[3] && y1 > r * TS + b[1]) return h;
  }
  for (const m of movingAt(room, t, bits)) {
    if (!(x0 < m.x + m.w && x1 > m.x && y0 < m.y + m.h + (m.kind === 'crusher' ? 2 * TS : 0) && y1 > m.y)) continue;
    if (m.kind === 'wall') return HAZARD.steam;
    if (m.kind === 'crusher') return HAZARD.crusher;
    if (m.kind === 'jet' && m.u < U.jets.on + U.hurt.freeze + 0.1) return HAZARD.jet; // (on, or off since the robot was caught in it)
  }
  if (!(gear & GEAR.lamp) && R.dark.some(([c0, r0, c1, r1]) => x1 + 4 > c0 * TS && x0 - 4 < (c1 + 1) * TS && y1 + 4 > r0 * TS && y0 - 4 < (r1 + 1) * TS)) return HAZARD.dark; // (out of the dark it backs: within 4 px of it)
  return 0;
}

// --------------------------------------------------------------------------------------------- what ↑ reaches
/**
 * What ↑ reaches from a body (its feet at world (x, y), its mode, standing or not, on the lift or not), for one who
 * has `p` — the game (use) and the search (its interactions) both read it. Within a tile of the body (its box grown
 * by a tile on every side, the floor under it included): a sign; the switch; a hatch or a shutter (the crank opens
 * its group), a wheel (it works its room's: A2 the shutter, F2 the vault door, D2 the valve, C3 / C5 the lift, called
 * to this stop); what is buried, rubble (the counter digs it); and, standing on or beside it, soft soil (the seeds:
 * a vine); standing on the lift, the lift (the crank sends it to the other stop). ↑ does the first: the switch, then a
 * dig, then a sign, decor that speaks or a cage, the lift, a hatch or a wheel, soil; without what it takes, the line the
 * gate says, last. [{ what, room, k, … }]
 */
export function usable(b, p, gear) {
  const out = [], seen = new Set(), standing = b.mode === 'free' && b.ground;
  const add = (a) => { const key = `${a.what}:${a.room}:${a.k}`; if (!seen.has(key)) { seen.add(key); out.push(a); } };
  const c0 = Math.floor((b.x - BW / 2) / TS) - 1, c1 = Math.floor((b.x + BW / 2 - 1e-6) / TS) + 1, r0 = Math.floor((b.y - BH) / TS) - 1, r1 = Math.floor((b.y - 1e-6) / TS) + 1;
  if (standing && b.lift && b.x - BW / 2 >= LIFT.x0 && b.x + BW / 2 <= LIFT.x1) add(gear & GEAR.crank ? { what: 'ride', room: LIFT.room, k: LIFT.k } : { what: 'need', line: 'crank', room: LIFT.room, k: -1 });
  for (let ty = r0; ty <= r1; ty++) for (let tx = c0; tx <= c1; tx++) {
    const k = ch(tx, ty), room = roomOfTile(tx, ty);
    if (room < 0) continue;
    if (k === '!' && standing) add({ what: 'sign', room, k: -1 });
    else if (k === 'C' && standing && ended(p)) { const to = CAGES.find((q) => q.tx !== tx || q.ty !== ty); if (to) add({ what: 'cage', room, k: -3, to }); }
    else if (k === 'E') { const o = objectAt(tx, ty); if (o && !has(p, o.room, o.k)) add({ what: 'end', room: o.room, k: o.k }); }
    else if (k === 'h') { const o = objectAt(tx, ty); if (o && !has(p, o.room, o.k)) add(gear & GEAR.crank ? { what: 'open', room: o.room, k: o.k } : { what: 'need', line: 'crank', room: o.room, k: o.k }); }
    else if (k === 'w') {
      if (!(gear & GEAR.crank)) { add({ what: 'need', line: 'crank', room, k: -2 }); continue; }
      const id = ROOMS[room].id;
      if (room === LIFT.room || id === 'C5') add({ what: 'call', room, k: LIFT.k, to: room === LIFT.room ? 'top' : 'bottom' });
      else {
        // (the wheel works its room's gate: its hatch, its steam wall's valve)
        const j = OBJECTS[room].findIndex((o) => (o.kind === 'h' || o.kind === 'S') && !o.of);
        if (j >= 0 && !has(p, room, j)) add({ what: OBJECTS[room][j].kind === 'S' ? 'valve' : 'open', room, k: j, wheel: true });
      }
    } else if (k === '?' || k === 'x') { const o = objectAt(tx, ty); if (o && !has(p, o.room, o.k)) add(gear & GEAR.geiger ? { what: 'dig', room: o.room, k: o.k } : { what: 'need', line: 'hollow', room: o.room, k: o.k }); }
  }
  // decor that speaks: standing before it, on its floor
  if (standing) for (const [id, q] of Object.entries(SPEAKERS_AT)) {
    if (id === 'switch' && !ended(p)) continue;
    const R = ROOM[q.room], ox = R.cell.c * RW * TS, oy = R.cell.r * RH * TS;
    if (Math.abs(b.y - (oy + q.r * TS)) < 1e-6 && b.x + BW / 2 > ox + q.c0 * TS && b.x - BW / 2 < ox + (q.c1 + 1) * TS) add({ what: 'speak', id, room: R.n, k: -4 });
  }
  // soft soil: standing on it or beside it (in the row under the feet, a column either side of the body)
  if (standing && !b.lift) {
    const rf = Math.round(b.y / TS), [a, c] = colsOf(b.x);
    for (let tx = a - 1; tx <= c + 1; tx++) if (ch(tx, rf) === '*') { const o = objectAt(tx, rf); if (o && !has(p, o.room, o.k)) add(gear & GEAR.seeds ? { what: 'plant', room: o.room, k: o.k } : { what: 'need', line: 'soil', room: o.room, k: o.k }); }
  }
  // (a dig comes first but for the switch: what the counter hears within reach is what ↑ does — "↑ Dig" was shown in
  // A1 by the express cage, after the end, and in A2 by the well's sign, while ↑ rode the cage or read the sign)
  const rank = { end: 0, dig: 1, sign: 2, speak: 2, cage: 2, ride: 3, open: 4, valve: 4, call: 4, plant: 5, need: 9 };
  return out.sort((x, y) => rank[x.what] - rank[y.what]);
}

/**
 * The decor that speaks when one stands by it (↑; rooms.js has what it says): its room, its columns, the row of the
 * floor one stands on before it (dress.js draws it there). The vending machine and the news stand of the Ticket Hall.
 */
export const SPEAKERS_AT = { vending: { room: 'C1', c0: 12, c1: 13, r: 11 }, news: { room: 'C1', c0: 7, c1: 9, r: 11 }, switch: { room: 'G4', c0: 12, c1: 17, r: 15 } }; // (the switch speaks once the end is reached)
/** The photocell doors a lamp at (x, y) (world px: the robot's head, 9 px over its feet) opens: [{ room, k }] — within 40 px of a cell of the door. */
export function doorsLit(x, y, p) {
  const out = [], r0 = roomAt(x, y);
  for (const room of [r0]) {
    if (room < 0) continue;
    const R = ROOMS[room], ox = R.cell.c * RW * TS, oy = R.cell.r * RH * TS;
    OBJECTS[room].forEach((o, k) => {
      if (o.kind !== 'D' || has(p, room, k)) return;
      for (const [c, r] of o.cells) {
        const x0 = ox + c * TS, y0 = oy + r * TS, dx = Math.max(x0 - x, 0, x - x0 - TS), dy = Math.max(y0 - y, 0, y - y0 - TS);
        if (dx * dx + dy * dy <= U.lamp.door * U.lamp.door) { out.push({ room, k }); break; }
      }
    });
  }
  return out;
}

/**
 * The counter (§5): the nearest thing buried, or rubble, within 96 px of the robot's middle — { d (px), rate (ticks a
 * second: 1 + 15·(1 − d/96)²), dig (↑ would dig it now) } — or null (silent).
 */
export function geigerAt(b, p) {
  const x = b.x, y = b.y - BH / 2;
  let best = null;
  const r = roomAt(x, y);
  for (const room of [r]) {
    if (room < 0) continue;
    const R = ROOMS[room], ox = R.cell.c * RW * TS, oy = R.cell.r * RH * TS;
    OBJECTS[room].forEach((o, k) => {
      if ((o.kind !== '?' && o.kind !== 'x') || has(p, room, k)) return;
      for (const [c, rr] of o.cells) { const d = Math.hypot(ox + c * TS + TS / 2 - x, oy + rr * TS + TS / 2 - y); if (d <= U.geiger.range && (!best || d < best.d)) best = { d, room, k }; }
    });
  }
  if (!best) return null;
  const dig = usable(b, p, gearOf(p) | GEAR.geiger)[0]?.what === 'dig'; // (what ↑ would do now: use() does the first)
  return { d: best.d, rate: 1 + 15 * (1 - best.d / U.geiger.range) ** 2, dig };
}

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
  const s = save || freshSave(), p = { rooms: s.rooms.slice(), seen: s.seen >>> 0, heard: s.heard >>> 0 };
  const first = !s.at;
  const o = s.at ? originOf(ROOM[s.at.room].n) : null, st = startPoint();
  const b = first ? bodyAt(st.x, st.y - 10 * TS, 'ladder') : bodyAt(o.x + s.at.x, o.y + s.at.y);
  const k = Math.floor(now / DT);
  const env = envOf(p);
  const run = {
    b, p, env, save: s, first,
    k, // the step of the shared clock the run is at: its time is k / 120 s
    lift: env.lift, // (where the lift's platform is and how it goes: { y, v } — the env reads the same)
    room: roomAt(b.x, b.y - BH / 2), view: roomAt(b.x, b.y - BH / 2), safe: first ? { x: st.x, y: st.y } : { x: b.x, y: b.y },
    hold: { slide: 0, pause: 0, read: 0, map: false, intro: first, take: 0, use: 0, end: null, mo: false, night: false }, hurt: null, act: null,
    touched: [], strip: [], said: new Set(), events: [], up: false, bumped: null,
    time: s.time || 0, lastFind: s.lastFind || 0, slips: s.slips || 0, sinceSave: 0, pose: POSE.STAND,
  };
  run.p.seen |= 1 << run.room;
  for (let i = 0; i < 4; i++) pushSample(run, Math.floor(k / STEPS_PER_TICK) - 3 + i);
  return run;
}
/** The progress changed (a gate, a vine, an ability): what every tile is, anew — the lift where it is. */
function renew(run) { const lift = run.lift; run.env = envOf(run.p); run.env.lift = lift; }
/**
 * A copy of a run that can be played on without touching the run (the bot tries a stretch ahead, on the real clock,
 * before it plays it: a jet's window, the crusher's).
 */
export function forkRun(run) {
  const lift = { ...run.lift }, env = Object.assign(Object.create(Object.getPrototypeOf(run.env)), run.env, { lift });
  return {
    ...run, b: { ...run.b }, p: { rooms: run.p.rooms.slice(), seen: run.p.seen, heard: run.p.heard }, env, lift, safe: { ...run.safe },
    hold: { ...run.hold, end: run.hold.end ? { ...run.hold.end } : null }, hurt: run.hurt ? { ...run.hurt } : null, act: run.act ? { ...run.act } : null,
    touched: run.touched.slice(), strip: run.strip.slice(), said: new Set(run.said), events: [], save: { ...run.save },
  };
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

/** The lift moves on (48 px/s), and carries who stands on it; a robot under it, not on it, holds it up. */
function liftStep(run) {
  const L = run.lift, b = run.b;
  if (!L.v) return;
  let ny = L.y + L.v * DT;
  const goal = L.v > 0 ? LIFT.bottom : LIFT.top;
  if (L.v > 0 ? ny >= goal : ny <= goal) ny = goal;
  // (going down onto a robot that is under it — not on it —, it waits)
  if (L.v > 0 && !(b.lift && b.ground) && inLift(b.x - BW / 2, b.x + BW / 2) && b.y - BH < ny + TS && b.y > ny + 1e-6) ny = L.y;
  L.y = ny;
  if (L.y === goal) { L.v = 0; run.events.push({ type: 'lift', moving: false }); }
  if (b.lift && b.ground && b.mode === 'free' && b.y !== L.y) { if (fits(run.env, b.x, L.y)) b.y = L.y; else { b.lift = false; b.ground = false; } }
}

/** One step of a run: the holds (a room's slide, a pause, a hazard's return, a card), the body, what it touches. */
function tick1(run, inp) {
  const h = run.hold, b = run.b, ev = run.events;
  run.time += DT; run.sinceSave += DT;
  run.env.t = run.k * DT;
  if (run.sinceSave >= 10) { run.sinceSave = 0; ev.push({ type: 'save' }); }
  if (h.take > 0) h.take -= DT;
  liftStep(run);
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
      if (r >= 0) run.room = r;
      if (r !== run.view && r >= 0) { run.view = r; ev.push({ type: 'room', room: r, back: true }); }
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
    if (h.read <= 0 && h.mo) { h.mo = false; h.night = true; run.save.night = true; ev.push({ type: 'night' }, { type: 'save' }); } // (Mo's last note read: the way up — seen, as the save keeps it)
    return;
  }
  if (h.end) { endStep(run, h.end); return; }
  if (h.night) { run.pose = POSE.STAND; b.held = inp.jump; return; } // (the way up: the night over the valley, until "Back down" — the session's)
  if (h.map) { run.pose = POSE.MAP; b.held = inp.jump; return; }
  if (h.intro) inp = { dir: 0, jump: false, up: false, down: true }; // (the first time: down the ladder into view)
  // ---- the hands busy (a crank turned, a dig, a vine growing): no running, no jumping — what it does is done at the end
  if (h.use > 0) {
    h.use -= DT;
    inp = { dir: 0, jump: b.held, up: false, down: false };
    if (h.use <= 0 && run.act) { const a = run.act; run.act = null; act(run, a); }
  }
  // ---- the body
  const vyWas = b.vy;
  const hit = step(b, inp, run.env);
  if (h.intro && b.mode === 'free' && b.ground) h.intro = false;
  if (b.bump === 'iron') gate(run, 'iron', `iron:${run.room}`);
  // ---- out by the top of A1's ladder
  if (b.y - BH / 2 < 0) { run.up = true; run.pose = POSE.UP; ev.push({ type: 'up', by: 'ladder' }); return; }
  // ---- what the body touches: taken once it stands, climbs, hangs or swims safely; lost with it in a hazard
  touching(b, (t) => { if (!hasThing(run.p, t) && !run.touched.includes(t)) run.touched.push(t); });
  if (hit) { hurt(run, hit); return; }
  // ---- a photocell door opens for good when one's own lamp comes within 40 px of it
  if (run.env.gear & GEAR.lamp) for (const d of doorsLit(b.x, b.y - 9, run.p)) { setObject(run.p, d.room, d.k); renew(run); ev.push({ type: 'open', what: 'door', room: d.room, k: d.k }, { type: 'save' }); }
  const settled = (b.mode === 'free' && b.ground) || b.mode === 'ladder' || b.mode === 'hang' || b.mode === 'swim';
  if (settled && run.touched.length) { for (const t of run.touched) take(run, t); run.touched.length = 0; }
  // ---- the safe spot: the last place one stood on safe ground (not on the lift, not on the floor of a pool)
  const wet = run.env.water(Math.floor(b.x / TS), Math.floor((b.y - BH / 2) / TS)) && (run.env.gear & GEAR.casing) !== 0;
  if (b.mode === 'free' && b.ground && !b.lift && !wet) {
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
  // ---- the room the centre is in (what the others are told: the wire's room), and the room shown, which follows it
  // once the middle is 2 px inside (§4's hysteresis: a robot on an edge does not flick the view to and fro — the
  // search found 20 places of 1,779 within 2 px of an edge, and the view's back-and-forths within 0.3 s fall from 895
  // to 225 over its 192,902 programs)
  const cx = b.x, cy = b.y - BH / 2, r = roomAt(cx, cy);
  if (r >= 0) run.room = r;
  if (r >= 0 && r !== run.view && insideCell(cx, cy) >= U.edge) {
    const first = !((run.p.seen >>> r) & 1), region = ROOMS[r].region, newRegion = first && !ROOMS.some((q) => q.region === region && (run.p.seen >>> q.n) & 1);
    run.view = r; run.p.seen |= 1 << r;
    h.slide = U.slide;
    run.said.clear(); // (a gate says its line once per visit of its room)
    ev.push({ type: 'room', room: r, first, region: newRegion ? region : null }, { type: 'save' });
  }
  // ---- the rooms visited holding the counter (the map marks those that still hide something buried: §10)
  if (run.env.gear & GEAR.geiger && !((run.p.heard >>> run.room) & 1)) run.p.heard = (run.p.heard | (1 << run.room)) >>> 0;
  run.pose = b.mode === 'ladder' ? POSE.CLIMB : b.mode === 'hang' ? (b.vx ? POSE.HANG_MOVE : POSE.HANG) : b.mode === 'swim' || wet ? POSE.SWIM : !b.ground ? (b.umb ? POSE.GLIDE : b.vy < 0 ? POSE.RISE : POSE.FALL) : Math.abs(b.vx) > 4 ? POSE.RUN : POSE.STAND;
  if (h.take > 0 && run.pose === POSE.STAND) run.pose = POSE.TAKE;
  if (h.use > 0) run.pose = POSE.USE;
}

/**
 * The end (§12), played by the rules on the shared clock, so that whoever watches sees it too: ↑ at the switch — the
 * robot walks up to the red handle (`spot` px from its tile's edge, on its own side), reaches for it (pose USE:
 * drawn reaching) and stops a pixel short, steps back (`back` s), and stands; `all` s in all, its input locked. Then
 * Mo's last note is read (a card, as a page: ↑ or Space, or `note` s), then the way up — the night over the valley,
 * the robot held — until "Back down" (backDown) or the lift. Times in s from the ↑.
 */
export const END = { spot: 7, walk: 1.2, reach: 3.4, step: 0.15, all: 8, note: 10 };
/** One step of the end: walk to the spot, reach, step back — never turning its back on the switch. */
function endStep(run, E) {
  const b = run.b;
  E.t += DT;
  let dir = 0;
  if (E.t < END.walk) { const d = E.x - b.x; dir = Math.abs(d) < 0.4 || (Math.sign(d) === Math.sign(b.vx) && Math.abs(d) <= (b.vx * b.vx) / (2 * U.decG) + 0.2) ? 0 : Math.sign(d); } // (braking in time)
  else if (E.t >= END.reach && E.t < END.reach + END.step) dir = -E.face;
  step(b, { dir, jump: false, up: false, down: false }, run.env);
  b.face = E.face;
  run.pose = E.t >= END.walk * 0.6 && E.t < END.reach && Math.abs(b.vx) < 4 ? POSE.USE : Math.abs(b.vx) > 4 ? POSE.RUN : POSE.STAND;
  if (E.t >= END.all) { run.hold.end = null; run.hold.read = END.note; run.hold.readUp = true; run.hold.mo = true; run.events.push({ type: 'mo' }); }
}
/** The way up is over: "Back down" — on with the cave, where it ended (the express cages are lit). */
export function backDown(run) { run.hold.night = false; }
/**
 * "Back to the lift" (the map's count page, asked twice): the robot stands at the foot of A1's ladder, where it first
 * came down — the search proves it is never needed; it is there for a bug nobody found (§9).
 */
export function toLift(run) {
  const st = startPoint(), b = run.b;
  Object.assign(b, bodyAt(st.x, st.y), { face: b.face, held: b.held });
  run.safe = { x: st.x, y: st.y }; run.hurt = null; run.act = null; run.touched.length = 0;
  Object.assign(run.hold, { map: false, use: 0, read: 0, take: 0, pause: 0, slide: 0, intro: false });
  run.room = ROOM.A1.n;
  if (run.view !== run.room) { run.view = run.room; run.said.clear(); run.events.push({ type: 'room', room: run.room, back: true }); }
  run.events.push({ type: 'save' });
}

/** A hazard is touched: back to the safe spot in 0.7 s; what was touched goes back to its place; a slip is counted. */
function hurt(run, kind) {
  const b = run.b, room = ROOMS[run.room]?.id;
  run.hurt = { kind, t: 0, moved: false, face: b.face, x: b.x, y: b.y };
  run.touched.length = 0;
  run.act = null; run.hold.use = 0;
  run.slips++;
  run.pose = POSE.HURT;
  b.vx = 0; b.vy = 0; b.umb = false;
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
/** A thing is taken: its bit, its event; one of the eight is held up (1.2 s), a page or the tin opener is read (its card, 6 s at most). */
function take(run, t) {
  setObject(run.p, t.room, t.k);
  run.lastFind = run.time;
  const kind = t.kind;
  if (kind >= '1' && kind <= '8') { run.hold.pause = 1.2; renew(run); }
  else if (kind === 'p' || kind === 'o') { run.hold.read = 6; run.hold.readUp = true; } // (a page, the tin opener: read, as a card)
  else if (kind !== 'E') run.hold.take = 0.4;
  const nth = countOf(run.p, kind) - 1; // (tins, bulbs and cogs say the next line of their list)
  run.events.push({ type: 'take', thing: t, kind, nth, found: foundOf(run.p) }, { type: 'save' });
}
/** What ↑ set going is done (the crank's turn ended, the dig, the vine grown). */
function act(run, a) {
  const ev = run.events;
  if (a.what === 'open' || a.what === 'valve') { setObject(run.p, a.room, a.k); renew(run); ev.push({ type: 'open', what: a.what === 'valve' ? 'valve' : OBJECTS[a.room][a.k].kind === 'h' ? 'hatch' : 'gate', room: a.room, k: a.k }, { type: 'save' }); }
  else if (a.what === 'dig') {
    const o = OBJECTS[a.room][a.k];
    if (o.kind === '?') { const t = THINGS.find((q) => q.room === a.room && q.k === a.k); if (t && !hasThing(run.p, t)) take(run, t); ev.push({ type: 'dug', room: a.room, k: a.k, thing: true }); }
    else { setObject(run.p, a.room, a.k); renew(run); ev.push({ type: 'dug', room: a.room, k: a.k, thing: false }, { type: 'save' }); }
  } else if (a.what === 'plant') { setObject(run.p, a.room, a.k); renew(run); ev.push({ type: 'grown', room: a.room, k: a.k }, { type: 'save' }); }
  else if (a.what === 'cage') {
    // (out of the other cage, standing before it)
    const b = run.b;
    Object.assign(b, bodyAt(a.to.tx * TS + TS / 2, (a.to.ty + 1) * TS), { face: b.face, held: b.held });
    run.safe.x = b.x; run.safe.y = b.y;
    const r = roomAt(b.x, b.y - BH / 2);
    if (r >= 0) run.room = r;
    if (r >= 0 && r !== run.view) { run.view = r; run.p.seen |= 1 << r; run.said.clear(); ev.push({ type: 'room', room: r, cage: true }); }
    ev.push({ type: 'cage', room: a.to.room }, { type: 'save' });
  }
}

/**
 * ↑ by something: read a sign, hear what decor says; reach the switch (and after it, ride an express cage); with the crank, open a hatch, turn a wheel (a gate, the valve, the
 * lift called), send the lift one stands on; with the counter, dig; with the seeds, plant. Without what it takes,
 * the gate says so. Returns what was done ('sign', 'end', 'open', 'valve', 'call', 'ride', 'dig', 'plant', 'need'), or null.
 */
export function use(run) {
  if (run.hurt || run.hold.slide > 0 || run.hold.pause > 0 || run.hold.read > 0 || run.hold.use > 0 || run.hold.end || run.hold.night) return null;
  const b = run.b, room = ROOMS[run.room], gear = run.env.gear;
  if (!room) return null;
  // (the end reached but its night never seen — the page shut meanwhile —: ↑ at the switch plays it again, nothing
  // counted anew; once seen, the switch only speaks)
  const list = usable(b, run.p, gear), again = run.save.ended && !run.save.night ? list.find((q) => q.id === 'switch') : null, a = again || list[0];
  if (!a) return null;
  const ev = run.events;
  if (a.what === 'sign') { ev.push({ type: 'sign', room: ROOMS[a.room].id }); run.hold.read = 6; run.hold.readUp = true; return 'sign'; }
  if (a.what === 'speak' && !again) { ev.push({ type: 'speak', id: a.id }); run.hold.read = 6; run.hold.readUp = true; return 'speak'; }
  if (a.what === 'end' || again) {
    if (!again) { take(run, SWITCH); run.save.ended = true; run.save.endTime = run.time; }
    // (the robot steps up to the red handle from the side it stands, reaches for it, stops a pixel short, and steps back: §12)
    const o = originOf(SWITCH.room), side = b.x < o.x + SWITCH.c * TS ? -1 : 1;
    run.hold.end = { t: 0, x: o.x + SWITCH.c * TS + side * END.spot, face: -side };
    ev.push({ type: 'end' });
    return 'end';
  }
  if (a.what === 'need') { gate(run, a.line, `${a.line}:${a.room}:${a.k}`); return 'need'; }
  if (a.what === 'ride' || a.what === 'call') {
    const L = run.lift, here = a.what === 'ride' ? (L.y === LIFT.top ? 'bottom' : 'top') : a.to;
    if (L.v || (here === 'bottom' ? L.y === LIFT.bottom : L.y === LIFT.top)) { run.hold.use = BUSY.call; return a.what; } // (moving, or already here: the crank turns in vain)
    L.v = here === 'bottom' ? U.crank.lift : -U.crank.lift;
    if (here === 'bottom') setObject(run.p, LIFT.room, LIFT.k); else clearObject(run.p, LIFT.room, LIFT.k);
    run.hold.use = a.what === 'ride' ? BUSY.ride : BUSY.call;
    ev.push({ type: 'lift', moving: true, to: here }, { type: 'save' });
    return a.what;
  }
  run.act = a;
  run.hold.use = a.what === 'dig' ? BUSY.dig : a.what === 'plant' ? BUSY.plant : a.what === 'cage' ? BUSY.cage : BUSY.crank;
  ev.push({ type: 'use', what: a.what, room: a.room, k: a.k });
  return a.what;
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
export const freshSave = (today = '') => ({ v: 1, rooms: new Array(ROOMS.length).fill(0), seen: 0, heard: 0, at: null, time: 0, lastFind: 0, slips: 0, ended: false, endTime: 0, night: false, told: 0, started: today });
/** What the run has, as the browser keeps it: { v: 1, rooms, seen, heard (the rooms visited holding the counter), at: { room, x, y } (the safe spot, room px), time, … }. */
export function saveOf(run) {
  const s = run.save, r = roomAt(run.safe.x, run.safe.y - BH / 2), o = originOf(r >= 0 ? r : 0);
  return { ...s, v: 1, rooms: run.p.rooms.slice(), seen: run.p.seen >>> 0, heard: run.p.heard >>> 0, at: { room: ROOMS[r >= 0 ? r : 0].id, x: +(run.safe.x - o.x).toFixed(2), y: +(run.safe.y - o.y).toFixed(2) }, time: +run.time.toFixed(2), lastFind: +run.lastFind.toFixed(2), slips: run.slips };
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
      const R = Object.hasOwn(ROOM, s.at.room) ? ROOM[s.at.room] : null; // (its own rooms only: "constructor" or "__proto__" is none of them)
      if (!R || !num(s.at.x) || !num(s.at.y) || s.at.x >= ROOM_PX.w || s.at.y > ROOM_PX.h + BH) throw new Error('at');
      at = { room: R.id, x: s.at.x, y: s.at.y };
    }
    return { save: { v: 1, rooms: s.rooms.map((v) => v >>> 0), seen: s.seen >>> 0, heard: Number.isInteger(s.heard) && s.heard >= 0 ? s.heard >>> 0 : 0, at, time: s.time, lastFind: s.lastFind, slips: Math.floor(s.slips), ended: !!s.ended, endTime: num(s.endTime) ? s.endTime : 0, night: s.night === undefined ? !!s.ended : !!s.night, told: Number.isInteger(s.told) && s.told >= 0 ? s.told : 0, started: typeof s.started === 'string' ? s.started.slice(0, 10) : today }, ok: true };
  } catch { return { save: freshSave(today), ok: false }; }
}

// ---------------------------------------------------------------------------------------------------- the bot
// The cave's own player, for the first stretch (A1 → A4, the spring legs, and back up to A1): a list of legs, each
// a goal it steers to from wherever the robot is, step by step — so it plays the same on any device, at any frame
// rate. It plays the demo of the big screen and the checks in the browser. (The bot that goes everywhere follows
// the search's edges: search.js.) A leg:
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
