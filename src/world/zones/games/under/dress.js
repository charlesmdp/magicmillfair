// Still Humming: the dress of the regions (steps 4 and 5 of the spec: §6) — what each room holds besides its tiles,
// drawn with rectangles, seeded by (room, tile), never by chance, so that every browser draws the same room:
//
//   wall(ctx, R)          the far wall, darker and duller than what one stands on: Shelter No. 4's cream concrete over
//                         its green dado, Pier Road's white glazed tiles and teal band, the Glow Grotto's wet rock —
//                         the dado and the band follow each floor
//   back(ctx, R)          the room's still decor behind its tiles: the bunks, the 500 tins, the bolted door, the
//                         pedal generator; the station clock, the board, the posters, the stalled train, the lost
//                         umbrellas; the toadstools and the glowing fungi, Pump 2, the pipes of the steam
//   front(ctx, R)         what lies on the tiles: mattresses on the bunks, the platform's yellow edge, the track bed
//   live(ctx, R, s, at)   what lives by the shared clock (at: 'back' under the robots, 'front' over them): the falls,
//                         drips, the fungi's glow, moths round a lamp, pigeons with three eyes, pale crabs, a blind
//                         salamander, sparks on the live rail and the coils, a fan — the creatures flee a robot that
//                         comes near (from where it is drawn: whoever watches sees the same)
//   glowsOf(R)            what glows in the dark (a hole in the black of a dark zone): fungi, a caged bulb
//
// Everything still is drawn once into the room's canvas (draw.js keeps the last six); what lives is drawn each frame.
import { text } from './draw.js';
import { SPEAKERS_AT } from './rules.js';

const TS = 8, W = 256, H = 144;
const f = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
/** A number in [0, 1) from whole numbers (the same in every browser). */
const rnd = (a, b = 0, c = 0) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B) ^ Math.imul((c | 0) + 0x165667B1, 0xC2B2AE35)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const SOLID = '#=I*vsSxhDL';
const solidIn = (R, c, r) => c < 0 || r < 0 || c >= 32 || r >= 18 || SOLID.includes(R.rows[r][c]);
/** The floors the dado (the Shelter) and the band (the station) run over, by room: [c0, c1, the floor's row]. */
const FLOORS = {
  B1: [[0, 31, 11]], B2: [[0, 24, 14], [25, 31, 11]], B3: [[0, 31, 14]], B4: [[0, 31, 14]],
  C1: [[0, 31, 11]], C2: [[0, 10, 6], [1, 30, 16]], C3: [[0, 31, 14]],
};
/** How many tiles over a floor of its room (c, r) is — 1 for the tile just over it —, or 0. */
const overFloor = (R, c, r) => { for (const [c0, c1, F] of FLOORS[R.id] || []) if (c >= c0 && c <= c1 && r < F && F - r <= 4) return F - r; return 0; };

// ------------------------------------------------------------------------------------------------------ the walls
const WALL = {
  B: { wall: '#7e755d', seam: '#6d654f', dado: '#46664f', line: '#2f4a39', dadoHi: '#527459' },
  C: { tile: '#9d998b', grout: '#7f7b6f', band: '#1f6f71', bandHi: '#2b8a8c', dark: '#3b3832', tunnel: '#2a2622', tunnelJoint: '#211e1a' },
  D: { rock: '#1b2424', rock2: '#222d2d', wet: '#2c3a3a', glint: '#4f6a68' },
};
/** The far wall of a room of Shelter No. 4, Pier Road or the Glow Grotto; false for the others (draw.js draws theirs). */
export function wall(ctx, R) {
  const n = R.n;
  if (R.region === 'B') {
    const P = WALL.B;
    f(ctx, P.wall, 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue; // (behind a gate too: opened, it shows)
      const x = c * TS, y = r * TS, d = overFloor(R, c, r);
      // cream concrete cast in panels (a joint every 4 tiles across, every 3 up), a stain now and then
      if (c % 4 === 0) f(ctx, P.seam, x, y, 1, TS);
      if (r % 3 === 0) f(ctx, P.seam, x, y, TS, 1);
      if (rnd(n, c, r) < 0.03) f(ctx, 'rgba(60, 50, 30, 0.14)', x + 3, y + 2, 1, 3); // (a rust run)
      // the green dado: the tile over the floor, and half the one over it, a dark line on its top
      if (d === 1) f(ctx, P.dado, x, y, TS, TS);
      if (d === 2) { f(ctx, P.dado, x, y + 4, TS, 4); f(ctx, P.line, x, y + 4, TS, 1); f(ctx, P.dadoHi, x, y + 5, TS, 1); }
    }
    return true;
  }
  if (R.region === 'C') {
    const P = WALL.C, tunnel = R.id === 'C4' || R.id === 'C5';
    f(ctx, tunnel ? P.tunnel : P.tile, 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue;
      const x = c * TS, y = r * TS;
      if (tunnel) { // the tunnel and the shaft: sooty brick, its joints offset
        f(ctx, P.tunnelJoint, x, y + 3, TS, 1); f(ctx, P.tunnelJoint, x, y + 7, TS, 1);
        f(ctx, P.tunnelJoint, x + (r % 2 ? 2 : 6), y, 1, 3); f(ctx, P.tunnelJoint, x + (r % 2 ? 6 : 2), y + 4, 1, 3);
        if (rnd(n, c, r) < 0.05) f(ctx, '#3a342d', x + 1, y + 1, 5, 2);
        continue;
      }
      // white glazed tiles in a square grid, a little dull (it is the far wall); the teal band over every floor,
      // its top line lighter
      f(ctx, P.grout, x, y + 3, TS, 1); f(ctx, P.grout, x, y + 7, TS, 1); f(ctx, P.grout, x + 3, y, 1, TS); f(ctx, P.grout, x + 7, y, 1, TS);
      if (rnd(n, c, r) < 0.04) f(ctx, '#8a8578', x + 4, y, 3, 3); // (a tile gone grey)
      const d = overFloor(R, c, r);
      if (d === 3) { f(ctx, P.band, x, y + 4, TS, 4); f(ctx, P.bandHi, x, y + 4, TS, 1); }
    }
    return true;
  }
  if (R.region === 'D') {
    const P = WALL.D;
    f(ctx, P.rock, 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue;
      const x = c * TS, y = r * TS, q = rnd(n, c, r);
      // wet rock in slabs: a darker cleft, a wet streak under a drip, now and then a glint
      if (q < 0.35) f(ctx, P.rock2, x + Math.floor(q * 21) % 6, y + Math.floor(q * 43) % 6, 3, 2);
      if (q > 0.95) f(ctx, P.wet, x + 3, y + 1, 1, 3);
      if (q > 0.6 && q < 0.63) f(ctx, P.glint, x + Math.floor(q * 97) % 7, y + Math.floor(q * 131) % 7, 1, 1);
    }
    return true;
  }
  return false;
}

// ----------------------------------------------------------------------------------------- the rooms' still decor
// (a caged bulb on a ceiling: its base, the bulb, the cage, a warm cone of light under it)
function cagedBulb(ctx, x, y) {
  f(ctx, 'rgba(255, 216, 138, 0.16)', x - 4, y + 1, 9, 8); f(ctx, 'rgba(255, 216, 138, 0.12)', x - 6, y + 3, 13, 5);
  f(ctx, '#3a3d48', x - 1, y, 3, 2); f(ctx, '#ffd88a', x - 1, y + 2, 3, 3); f(ctx, '#fff6d6', x, y + 3, 1, 1);
  f(ctx, '#5a5d66', x - 2, y + 2, 1, 4); f(ctx, '#5a5d66', x + 2, y + 2, 1, 4); f(ctx, '#5a5d66', x - 1, y + 5, 3, 1);
}
// (a poster of the Grand Pier: a sea, the pier, the big wheel, a title band)
function poster(ctx, x, y) {
  f(ctx, '#1f2b4d', x, y, 14, 18); f(ctx, '#f3ead2', x + 1, y + 1, 12, 16);
  f(ctx, '#7fc0e6', x + 2, y + 2, 10, 7); f(ctx, '#3a7cc8', x + 2, y + 9, 10, 3); f(ctx, '#8a6a44', x + 2, y + 9, 10, 1);
  f(ctx, '#c8322b', x + 8, y + 3, 1, 1); f(ctx, '#c8322b', x + 10, y + 5, 1, 1); f(ctx, '#c8322b', x + 8, y + 7, 1, 1); f(ctx, '#c8322b', x + 6, y + 5, 1, 1); f(ctx, '#c8322b', x + 8, y + 5, 1, 1);
  f(ctx, '#c8322b', x + 2, y + 13, 10, 3); f(ctx, '#f3ead2', x + 3, y + 14, 8, 1);
}
// (a clock face: white, its rim, its hands at 4:17)
function clock(ctx, cx, cy, r = 5) {
  f(ctx, '#2a2623', cx - r, cy - r + 1, 2 * r + 1, 2 * r - 1); f(ctx, '#2a2623', cx - r + 1, cy - r, 2 * r - 1, 2 * r + 1);
  f(ctx, '#f3ead2', cx - r + 1, cy - r + 2, 2 * r - 1, 2 * r - 3); f(ctx, '#f3ead2', cx - r + 2, cy - r + 1, 2 * r - 3, 2 * r - 1);
  f(ctx, '#1a1414', cx, cy - r + 2, 1, 1); f(ctx, '#1a1414', cx + r - 2, cy, 1, 1); f(ctx, '#1a1414', cx, cy + r - 2, 1, 1); f(ctx, '#1a1414', cx - r + 2, cy, 1, 1);
  f(ctx, '#1a1414', cx, cy, 1, 1); f(ctx, '#1a1414', cx + 1, cy + 1, 1, 1); f(ctx, '#1a1414', cx + 2, cy + 1, 1, 1); // the hour hand, past four
  f(ctx, '#1a1414', cx + 1, cy, 1, 1); f(ctx, '#1a1414', cx + 2, cy, 1, 1); f(ctx, '#1a1414', cx + 3, cy, 1, 1); // the minute hand at seventeen past
}
// (a toadstool: a pale stem, a red cap with white spots; `w` its cap's width)
function toadstool(ctx, x, foot, w, n) {
  const h = Math.round(w * 0.8), sx = x + Math.floor(w / 2) - 2;
  f(ctx, '#e8dcc4', sx, foot - h, 4, h); f(ctx, '#b8a888', sx + 3, foot - h, 1, h); f(ctx, '#f4efe6', sx - 1, foot - Math.round(h * 0.45), 6, 1);
  const top = foot - h - Math.round(w * 0.42);
  f(ctx, '#8a1f1a', x, foot - h - 2, w, 3); f(ctx, '#c8322b', x + 1, top + 1, w - 2, foot - h - 2 - top); f(ctx, '#c8322b', x + 3, top, w - 6, 2);
  for (let i = 0; i < Math.max(2, Math.floor(w / 4)); i++) { const q = rnd(n, x, i); f(ctx, '#f4efe6', x + 2 + Math.floor(q * (w - 5)), top + 1 + Math.floor(rnd(n, i, x) * (foot - h - 3 - top)), 2, 1); }
}
// (a cluster of glowing fungi on a wall or a floor: cyan caps on thin stems)
function fungi(ctx, x, y, n, k = 3) {
  for (let i = 0; i < k; i++) { const q = rnd(n, x + i, y), dx = i * 3 - 3 + Math.floor(q * 2), hy = 2 + Math.floor(q * 3); f(ctx, '#3a7a70', x + dx + 1, y - hy, 1, hy); f(ctx, '#7fe6d2', x + dx, y - hy - 1, 3, 1); f(ctx, '#c8fff4', x + dx + 1, y - hy - 1, 1, 1); }
}
/** Where a room's fungi grow — [x, y (their foot), k] — and its other glows: what draws them and what lights the dark. */
const FUNGI = {
  D1: [[18, 48, 3], [242, 50, 3], [70, 80, 2], [120, 112, 3], [196, 96, 2], [40, 136, 3], [150, 136, 2], [182, 24, 2], [161, 24, 3], [176, 24, 3]],
  D2: [[48, 40, 2], [214, 96, 3], [140, 112, 2]],
  D3: [[30, 96, 3], [180, 40, 2], [100, 120, 2], [236, 120, 3]],
  D4: [[18, 72, 2], [244, 40, 2]],
};
export function glowsOf(R) {
  void R;
  return []; // (fungi and sparks shine over the black themselves: live(…, 'glow'))
}

// ----------------------------------------------------------------------------------------------- the tiles' dress
// (the 4:12's body: its floors and its ends are tiles, drawn as the train's — red under cream, its underframe dark)
const TRAIN = { C4: [[2, 12], [18, 26]] };
const inTrain = (R, c, r) => (TRAIN[R.id] || []).some(([a, b]) => c >= a && c <= b && ((r >= 14 && r <= 15) || ((c === a || c === b) && r >= 12 && r <= 13 && R.rows[r][c] === '#')));
/** A tile in its room's dress, if it has one (true: drawn): the Shelter's cast concrete, the Grotto's wet rock, the 4:12's body and roof. */
export function tileDress(ctx, R, k, c, r, x, y) {
  const q = rnd(R.n, c, r);
  if (k === '#' && inTrain(R, c, r)) {
    if (r === 14) { f(ctx, '#b3352d', x, y, TS, TS); f(ctx, '#efe2c0', x, y + 5, TS, 1); f(ctx, '#7a2a24', x, y + 7, TS, 1); }
    else if (r === 15) { f(ctx, '#2a2623', x, y, TS, TS); f(ctx, '#1a1414', x, y + 6, TS, 2); }
    else { f(ctx, '#b3352d', x, y, TS, TS); f(ctx, '#efe2c0', x, y, TS, 4); f(ctx, '#1f2b4d', x + 2, y + 1, 4, 2); } // (an end of the carriage: its window)
    return true;
  }
  if (k === '=' && R.id === 'C4') { f(ctx, '#8a8d90', x, y, TS, TS); f(ctx, '#c9cbcc', x, y, TS, 2); f(ctx, '#56616b', x, y + 6, TS, 2); if (c % 3 === 0) f(ctx, '#6b7178', x + 3, y + 2, 2, 4); return true; } // (carriage 1's roof, its vents)
  if (k === '#' && R.region === 'B') { // cast concrete: a joint every 2 tiles, flecks
    f(ctx, '#8c8577', x, y, TS, TS);
    if (r % 2 === 1) f(ctx, '#77705f', x, y + 7, TS, 1);
    if ((c + (r >> 1) * 2) % 4 === 3) f(ctx, '#77705f', x + 7, y, 1, TS);
    f(ctx, '#7e7768', x + Math.floor(q * 7), y + Math.floor(q * 31) % 7, 1, 1); f(ctx, '#9a9384', x + Math.floor(q * 53) % 7, y + Math.floor(q * 97) % 7, 1, 1);
    return true;
  }
  if (k === '#' && R.region === 'D') { // wet rock: specks, a wet glint now and then
    f(ctx, '#465454', x, y, TS, TS);
    f(ctx, '#3a4747', x + Math.floor(q * 6), y + Math.floor(q * 29) % 6, 2, 1); f(ctx, '#3a4747', x + Math.floor(q * 41) % 6, y + Math.floor(q * 83) % 6, 1, 2);
    if (q > 0.82) f(ctx, '#7f9a96', x + Math.floor(q * 113) % 7, y + Math.floor(q * 61) % 7, 1, 1);
    return true;
  }
  return false;
}

const BACK = {
  // ---------------------------------------------------------------------------------------------- Shelter No. 4
  B1(ctx) {
    // the inside of the bolted door (the relic up top: "Back in 5 minutes"), c5–9: riveted steel, a hand wheel, its bolts shot
    f(ctx, '#3f4348', 38, 46, 44, 42); f(ctx, '#6b7178', 40, 48, 40, 40); f(ctx, '#7f868d', 40, 48, 40, 2);
    for (let i = 0; i < 5; i++) { f(ctx, '#9aa3ab', 42 + i * 9, 51, 1, 1); f(ctx, '#9aa3ab', 42 + i * 9, 84, 1, 1); }
    f(ctx, '#2a2f35', 54, 58, 13, 13); f(ctx, '#9aa3ab', 55, 59, 11, 11); f(ctx, '#6b7178', 57, 61, 7, 7); f(ctx, '#2a2f35', 60, 59, 1, 11); f(ctx, '#2a2f35', 55, 64, 11, 1); // the wheel
    f(ctx, '#c99a3a', 78, 60, 6, 3); f(ctx, '#c99a3a', 78, 72, 6, 3); // the bolts, shot home
    text(ctx, 'No.4', 48, 51, '#2a2f35');
    // an intercom by the door: its grille, a red button
    f(ctx, '#2a2f35', 90, 60, 8, 11); f(ctx, '#8c8577', 91, 61, 6, 9); for (let i = 0; i < 3; i++) f(ctx, '#3a3d48', 92, 62 + i * 2, 4, 1); f(ctx, '#e3342c', 93, 68, 2, 1);
    // DECONTAMINATION, stencilled on the cream wall; the jets' plates striped yellow and black
    text(ctx, 'DECONTAMINATION', 132, 42, '#4a5a4a', { align: 'center' });
    cagedBulb(ctx, 36, 32); cagedBulb(ctx, 220, 32);
  },
  B2(ctx, R) {
    // the triple bunks (c9–14): grey posts from the floor to the top bunk, a ladder of rungs at their foot
    for (const x of [72, 117]) { f(ctx, '#7f878d', x, 60, 3, 52); f(ctx, '#9aa1a6', x, 60, 1, 52); }
    for (let y = 66; y < 112; y += 6) f(ctx, '#666d72', 73, y, 2, 1);
    // the top shelf's brackets (r3), a lockers' row (c4–7), the closet behind its photocell (c21–24) darker inside
    f(ctx, '#5a5d66', 74, 32, 1, 5); f(ctx, '#5a5d66', 99, 32, 1, 5);
    for (let i = 0; i < 3; i++) { const x = 34 + i * 9; f(ctx, '#5f676d', x, 80, 8, 32); f(ctx, '#7f878d', x + 1, 81, 6, 30); f(ctx, '#4a5157', x + 2, 84, 4, 1); f(ctx, '#4a5157', x + 2, 86, 4, 1); f(ctx, '#c9d0d6', x + 5, 95, 1, 2); }
    f(ctx, '#3d382b', 168, 88, 32, 24); f(ctx, '#4c4535', 168, 88, 32, 1); f(ctx, '#8a6a44', 178, 92, 6, 1); f(ctx, '#9a4038', 179, 93, 4, 9); // (a coat on its hook)
    // a calendar on the wall: a picture, a grid of days, the last day ringed
    f(ctx, '#f3ead2', 196, 40, 12, 15); f(ctx, '#7fc0e6', 197, 41, 10, 5); for (let i = 0; i < 3; i++) f(ctx, '#b8ad90', 197, 48 + i * 2, 10, 1); f(ctx, '#c8322b', 204, 51, 2, 2);
    cagedBulb(ctx, 52, 8); cagedBulb(ctx, 168, 8); cagedBulb(ctx, 236, 8);
    void R;
  },
  B3(ctx) {
    // the duct up into the duct room (c14): its steel frame
    f(ctx, '#5a5d66', 110, 32, 1, 8); f(ctx, '#5a5d66', 117, 32, 1, 8); for (let y = 34; y < 40; y += 2) f(ctx, '#3a3d48', 111, y, 6, 1);
    // the tables' legs (c7–10 and c17–20), benches either side
    for (const [a, b] of [[56, 87], [136, 167]]) { f(ctx, '#5a4128', a + 1, 91, 2, 21); f(ctx, '#5a4128', b - 2, 91, 2, 21); f(ctx, '#7a5a3a', a - 6, 104, 5, 2); f(ctx, '#5a4128', a - 5, 106, 1, 6); f(ctx, '#7a5a3a', b + 2, 104, 5, 2); f(ctx, '#5a4128', b + 5, 106, 1, 6); }
    // the serving counter (c27–31) and on it, to the ceiling, the 500 tins of peaches
    f(ctx, '#b7c3c7', 216, 96, 40, 2);
    for (let y = 40; y < 96; y += 5) for (let x = 216 + ((y / 5) % 2) * 2; x < 254; x += 4) { f(ctx, '#c9d0d6', x, y, 3, 4); f(ctx, '#8a949c', x, y, 3, 1); f(ctx, '#f0a050', x + 1, y + 2, 1, 1); }
    // the planter (14,14): a wooden rim round its soil
    f(ctx, '#7a5a3a', 110, 108, 1, 4); f(ctx, '#7a5a3a', 117, 108, 1, 4); f(ctx, '#6bb04a', 112, 109, 1, 3); f(ctx, '#6bb04a', 115, 108, 1, 4);
    cagedBulb(ctx, 76, 40); cagedBulb(ctx, 180, 40);
  },
  B4(ctx) {
    // the pedal generator in the lit east end: a bicycle on a stand, its back wheel on a dynamo, a wire up to the bulb
    f(ctx, '#3a3d48', 216, 100, 1, 12); f(ctx, '#3a3d48', 240, 100, 1, 12);
    for (const cx of [222, 238]) { f(ctx, '#2a2623', cx - 4, 101, 9, 1); f(ctx, '#2a2623', cx - 4, 109, 9, 1); f(ctx, '#2a2623', cx - 5, 102, 1, 7); f(ctx, '#2a2623', cx + 5, 102, 1, 7); f(ctx, '#56616b', cx, 105, 1, 1); }
    f(ctx, '#c8322b', 222, 104, 16, 1); f(ctx, '#c8322b', 229, 99, 1, 6); f(ctx, '#c8322b', 225, 99, 9, 1); f(ctx, '#2a2623', 228, 97, 4, 2); // its frame, its saddle
    f(ctx, '#c99a3a', 241, 104, 4, 5); f(ctx, '#2a2623', 245, 40, 1, 66); f(ctx, '#2a2623', 228, 40, 18, 1); // the dynamo, its wire
    cagedBulb(ctx, 228, 32);
    // the generator's coils run under the girder: a cable from them, along the ceiling, into the dark
    f(ctx, '#2a2623', 8, 30, 200, 1);
  },
  // -------------------------------------------------------------------------------------------------- Pier Road
  C1(ctx) {
    // the station clock, hung from the iron ceiling (r2) by two rods: 4:17 for forty years
    f(ctx, '#2a2623', 92, 24, 1, 6); f(ctx, '#2a2623', 102, 24, 1, 6); clock(ctx, 97, 36, 6);
    // the ticket counter (r7, c15–20): its wooden front, a window over the staff room's door, TICKETS
    f(ctx, '#6b4a2a', 120, 56, 48, 2); f(ctx, '#1f2b4d', 121, 42, 46, 11); text(ctx, 'TICKETS', 144, 44, '#f3ead2', { align: 'center' });
    // the vending machine and the news stand (SPEAKERS_AT: ↑ by them, they speak)
    { const v = SPEAKERS_AT.vending, x = v.c0 * TS, y = v.r * TS; f(ctx, '#7a2a24', x, y - 26, 16, 26); f(ctx, '#b3352d', x + 1, y - 25, 14, 24); f(ctx, '#1b1d2a', x + 3, y - 22, 8, 12); for (let i = 0; i < 3; i++) { f(ctx, '#ffd88a', x + 4, y - 21 + i * 4, 2, 2); f(ctx, '#7fc0e6', x + 7, y - 21 + i * 4, 2, 2); } f(ctx, '#c99a3a', x + 12, y - 18, 2, 4); f(ctx, '#2a2623', x + 3, y - 7, 8, 3); }
    { const v = SPEAKERS_AT.news, x = v.c0 * TS, y = v.r * TS, w = (v.c1 - v.c0 + 1) * TS;
      for (let i = 0; i < w; i += 4) f(ctx, (i / 4) % 2 ? '#f3ead2' : '#c8322b', x + i, y - 26, 4, 4); f(ctx, '#8a1f1a', x, y - 22, w, 1); // (its awning)
      f(ctx, '#5a4128', x + 1, y - 21, 1, 21); f(ctx, '#5a4128', x + w - 2, y - 21, 1, 21); f(ctx, '#3a2f22', x, y - 10, w, 10); f(ctx, '#5a4128', x, y - 10, w, 1);
      for (let i = 0; i < 3; i++) { const px = x + 2 + i * 7; f(ctx, '#f3ead2', px, y - 18, 6, 7); f(ctx, '#1a1414', px + 1, y - 17, 4, 1); f(ctx, '#b8ad90', px + 1, y - 15, 4, 1); f(ctx, '#b8ad90', px + 1, y - 13, 3, 1); } }
    // PIER ROAD in cream on navy enamel, posters of the Grand Pier
    f(ctx, '#1f2b4d', 12, 30, 58, 11); text(ctx, 'PIER ROAD', 41, 32, '#f3ead2', { align: 'center' });
    poster(ctx, 186, 64); poster(ctx, 30, 62);
  },
  C2(ctx) {
    // LOST PROPERTY; shelves to the ceiling of umbrellas, gloves and hats, kept for forty years
    f(ctx, '#1f2b4d', 106, 22, 82, 11); text(ctx, 'LOST PROPERTY', 147, 24, '#f3ead2', { align: 'center' }); // (under the room's name, which the top of the picture shows a moment)
    for (const y of [48, 70, 92, 114]) {
      f(ctx, '#6b4a2a', 104, y, 112, 2); f(ctx, '#4a3420', 104, y + 2, 112, 1);
      for (let i = 0; i < 13; i++) {
        const x = 106 + i * 8 + Math.floor(rnd(y, i) * 3), q = rnd(i, y, 7);
        if (q < 0.4) { f(ctx, '#1a1a22', x, y - 9, 4, 1); f(ctx, '#1a1a22', x + 1, y - 8, 2, 7); f(ctx, '#c9d0d6', x + 3, y - 2, 1, 2); } // an umbrella, furled
        else if (q < 0.7) { const c = ['#c8322b', '#3a7cc8', '#e0b84a', '#6bb04a'][Math.floor(q * 40) % 4]; f(ctx, c, x, y - 4, 3, 4); f(ctx, c, x + 3, y - 3, 2, 3); } // a glove
        else { const c = ['#8a6a44', '#3a3d48', '#c8322b'][Math.floor(q * 30) % 3]; f(ctx, c, x, y - 2, 6, 2); f(ctx, c, x + 1, y - 5, 4, 3); } // a hat
      }
    }
    // the little hall's counter (c2–7), a bell on it
    f(ctx, '#6b4a2a', 14, 100, 46, 3); f(ctx, '#4a3420', 16, 103, 42, 17); f(ctx, '#c99a3a', 50, 97, 3, 3);
  },
  C3(ctx) {
    // the board, hung from the ceiling: NEXT TRAIN — 4 MIN (for forty years); the clock at 4:17
    f(ctx, '#2a2623', 196, 24, 1, 6); f(ctx, '#2a2623', 236, 24, 1, 6);
    f(ctx, '#1a1414', 180, 30, 72, 21); f(ctx, '#3a3632', 180, 30, 72, 1);
    text(ctx, 'NEXT TRAIN', 216, 32, '#ffb84a', { align: 'center' }); text(ctx, '4 MIN', 216, 42, '#ffb84a', { align: 'center' });
    f(ctx, '#2a2623', 140, 24, 1, 6); clock(ctx, 140, 36, 5);
    // PIER ROAD on the wall over the platform, a poster of the Grand Pier; the tunnel's mouth east
    f(ctx, '#1f2b4d', 58, 60, 58, 11); text(ctx, 'PIER ROAD', 87, 62, '#f3ead2', { align: 'center' });
    poster(ctx, 128, 76);
    f(ctx, '#1a1714', 232, 96, 24, 32); f(ctx, '#121010', 236, 100, 20, 28);
  },
  C4(ctx) {
    // the 4:12 to the City, stalled at the end of the line: carriage 1 (c2–12) and carriage 2 (c18–26) seen from
    // inside — their far side, cream over red, windows on the dark tunnel, seats; the cab's lamp at the front
    for (const [a, b] of [[24, 104], [144, 208]]) {
      f(ctx, '#8a7d62', a, 96, b - a, 9); f(ctx, '#7a2a24', a, 105, b - a, 7); f(ctx, '#5a1f1a', a, 104, b - a, 1);
      for (let x = a + 3; x < b - 6; x += 12) { f(ctx, '#0e1216', x, 97, 8, 6); f(ctx, '#20303a', x + 1, 98, 2, 2); }
      for (let x = a + 2; x < b - 5; x += 12) { f(ctx, '#4a2a26', x, 106, 7, 4); f(ctx, '#6b3a34', x, 106, 7, 1); }
    }
    f(ctx, '#f3ead2', 17, 101, 2, 3); f(ctx, '#ffe9a6', 16, 102, 1, 1); // the cab's lamp, out
    // the niche in the tunnel's roof (r1–2): a frame
    f(ctx, '#3a342d', 104, 8, 1, 16); f(ctx, '#3a342d', 151, 8, 1, 16);
  },
  C5(ctx) {
    // the shaft (c12–14): its guide rails; the niche's frame (r5–7); the landing's tiles (r12–14)
    f(ctx, '#56616b', 96, 0, 1, 120); f(ctx, '#56616b', 119, 0, 1, 120); f(ctx, '#7f8a93', 97, 0, 1, 120); f(ctx, '#7f8a93', 118, 0, 1, 120);
    f(ctx, '#56616b', 120, 40, 32, 1); f(ctx, '#56616b', 120, 96, 32, 1);
    f(ctx, '#1f6f71', 120, 104, 32, 3); f(ctx, '#2b8a8c', 120, 104, 32, 1); // (the landing: the station's band, the last of it)
  },
  // ---------------------------------------------------------------------------------------------- the Glow Grotto
  D1(ctx, R) {
    // giant red toadstools on the floor, the glow crown's fungi (r3), fungi on the walls and the shelves
    toadstool(ctx, 20, 136, 16, R.n); toadstool(ctx, 96, 136, 11, R.n); toadstool(ctx, 136, 136, 8, R.n); toadstool(ctx, 212, 96, 9, R.n);
    for (const [x, y, k] of FUNGI.D1) fungi(ctx, x, y, R.n, k);
  },
  D2(ctx, R) {
    // the steam's pipes: a main along the wall (r11), a drop to each jet, the valve's pipe (18,13) to the steam wall (c25)
    f(ctx, '#56616b', 92, 86, 116, 4); f(ctx, '#7f8a93', 92, 86, 116, 1); f(ctx, '#3a3f45', 92, 89, 116, 1);
    for (const x of [99, 131, 163]) { f(ctx, '#56616b', x, 90, 3, 22); f(ctx, '#7f8a93', x, 90, 1, 22); f(ctx, '#c99a3a', x - 1, 96, 5, 2); }
    f(ctx, '#56616b', 150, 108, 52, 4); f(ctx, '#7f8a93', 150, 108, 52, 1); f(ctx, '#56616b', 202, 92, 4, 20); f(ctx, '#7f8a93', 202, 92, 1, 20);
    text(ctx, 'PUMP 2 · STEAM', 72, 40, '#3e4a4c', { align: 'center' });
    for (const [x, y, k] of FUNGI.D2) fungi(ctx, x, y, R.n, k);
    toadstool(ctx, 40, 96, 9, R.n);
  },
  D3(ctx, R) {
    // the falls pour down the east wall (c25–29), behind them the ledge; the rock dark and wet where they run
    f(ctx, '#162020', 198, 8, 44, 112);
    for (const [x, y, k] of FUNGI.D3) fungi(ctx, x, y, R.n, k);
    toadstool(ctx, 130, 120, 10, R.n); toadstool(ctx, 150, 120, 7, R.n);
  },
  D4(ctx, R) {
    // Pump 2: a great iron cylinder, its flywheel, its pipes up through the roof and down into the floor
    f(ctx, '#3a3f45', 186, 30, 36, 82); f(ctx, '#56616b', 188, 32, 32, 78); f(ctx, '#7f8a93', 189, 32, 2, 78);
    for (let y = 40; y < 108; y += 12) f(ctx, '#3a3f45', 188, y, 32, 1);
    f(ctx, '#56616b', 196, 0, 6, 32); f(ctx, '#7f8a93', 197, 0, 1, 32); f(ctx, '#56616b', 208, 0, 6, 32);
    text(ctx, 'PUMP 2', 204, 52, '#c99a3a', { align: 'center' });
    // its flywheel: the rim (its spokes turn: live), its axle on a bracket from the cylinder
    for (let i = 0; i < 48; i++) { const t = (i / 48) * Math.PI * 2; f(ctx, '#3a3f45', Math.round(167 + Math.cos(t) * 13), Math.round(75 + Math.sin(t) * 13), 2, 2); f(ctx, '#7f8a93', Math.round(167 + Math.cos(t) * 12), Math.round(75 + Math.sin(t) * 12), 1, 1); }
    f(ctx, '#3a3f45', 167, 74, 20, 3);
    // its desk (c26–30): gauges, their needles
    f(ctx, '#3a3f45', 210, 96, 40, 2); f(ctx, '#56616b', 212, 98, 36, 14); for (let i = 0; i < 3; i++) { f(ctx, '#f3ead2', 216 + i * 10, 100, 6, 5); f(ctx, '#c8322b', 218 + i * 10, 102, 2, 1); }
    // the crusher's guides (c16–17), down to the floor; the floor under it striped: what moves and hurts
    f(ctx, '#3a3f45', 126, 8, 2, 112); f(ctx, '#3a3f45', 144, 8, 2, 112);
    for (const [x, y, k] of FUNGI.D4) fungi(ctx, x, y, R.n, k);
  },
};
/** A room's still decor, behind its tiles. */
export function back(ctx, R) { const d = BACK[R.id]; if (d) d(ctx, R); }

const FRONT = {
  B2(ctx) { // mattresses on the bunks (r8, r11) and on the floor: ticking, a pillow
    for (const y of [64, 88, 109]) { f(ctx, '#d8cfb4', 73, y - 3, 46, 3); for (let x = 75; x < 118; x += 4) f(ctx, '#9a4038', x, y - 3, 1, 3); f(ctx, '#f3ead2', 74, y - 5, 7, 2); }
  },
  B4(ctx) { // a caged lamp's wire over the girder
    void ctx;
  },
  C3(ctx) {
    // the platform's yellow edge (r14, c15–19); the track bed (r15): sleepers, rails, the live rail on its insulators
    f(ctx, '#f2c14e', 120, 112, 40, 1);
    f(ctx, '#2a241f', 160, 120, 96, 8);
    for (let x = 160; x < 256; x += 6) f(ctx, '#4a3a2e', x, 125, 4, 3);
    f(ctx, '#a2a8ae', 160, 124, 96, 1);
  },
  C4(ctx) {
    // the carriages' wheels under their floors (r15)
    for (const cx of [32, 48, 80, 96, 160, 176, 196]) { f(ctx, '#1a1414', cx - 3, 121, 7, 6); f(ctx, '#1a1414', cx - 2, 120, 5, 8); f(ctx, '#56616b', cx - 1, 123, 3, 2); }
  },
  D4(ctx) { // the floor under the crusher, striped yellow and black: what moves and hurts
    for (let x = 128; x < 144; x += 4) { f(ctx, '#f2c14e', x, 120, 2, 2); f(ctx, '#1a1414', x + 2, 120, 2, 2); }
  },
};
/** What lies on a room's tiles, drawn over them. */
export function front(ctx, R) { const d = FRONT[R.id]; if (d) d(ctx, R); }

// ----------------------------------------------------------------------------------------- what lives by the clock
/** The robots near a point (room px), within `d` px: the creatures flee them. */
const near = (robots, x, y, d) => (robots || []).some((r) => Math.abs(r.x - x) < d && Math.abs(r.y - 6 - y) < d);

const LIVE = {
  B2(ctx, s) { // a slow fan on the ceiling (c13): two blades turning
    const a = Math.floor(s.t * 6) % 4, cx = 108, cy = 10;
    f(ctx, '#3a3d48', cx - 1, 8, 3, 3);
    if (a % 2) { f(ctx, '#5a5d66', cx - 8, cy, 7, 1); f(ctx, '#5a5d66', cx + 2, cy, 7, 1); } else { f(ctx, '#5a5d66', cx - 4, cy, 3, 1); f(ctx, '#5a5d66', cx + 2, cy, 3, 1); }
  },
  B4(ctx, s, at) { // sparks crackling over the live coils (r14, c9–22) — over the black too: they show the coils in the dark
    if (at !== 'glow') return;
    for (let i = 0; i < 6; i++) { const k = Math.floor(s.t * 9) + i * 7, x = 72 + ((k * 37) % 112); f(ctx, 'rgba(255, 228, 92, 0.25)', x - 1, 111 + ((k * 13) % 4), 3, 3); f(ctx, i % 2 ? '#ffffff' : '#ffe45c', x, 112 + ((k * 13) % 4), 1, 1); }
  },
  C3(ctx, s, at) {
    if (at !== 'back') return;
    // sparks leaping off the live rail (r15, c21–26)
    for (let i = 0; i < 6; i++) { const k = Math.floor(s.t * 10) + i * 5, x = 168 + ((k * 29) % 48), h = (k * 7) % 4; f(ctx, 'rgba(255, 228, 92, 0.3)', x - 1, 118 - h, 3, 2); f(ctx, i % 2 ? '#ffffff' : '#ffe45c', x, 118 - h, 1, 1); }
    // pigeons with three eyes on the board — they flutter off when a robot comes near, and come back
    for (let i = 0; i < 3; i++) {
      const x = 192 + i * 18, gone = near(s.robots, x, 28, 40);
      if (gone) { const k = (s.t * 3 + i) % 1; f(ctx, '#8a949c', x + Math.round(k * 20) * (i % 2 ? 1 : -1), 24 - Math.round(k * 20), 3, 1); continue; }
      const bob = Math.floor(s.t * 2 + i) % 3 === 0 ? 1 : 0;
      f(ctx, '#8a949c', x, 26, 5, 4); f(ctx, '#b8c2c8', x + 1, 24 + bob, 3, 2); f(ctx, '#e8952f', x + 4, 25 + bob, 1, 1);
      f(ctx, '#1a1414', x + 1, 24 + bob, 1, 1); f(ctx, '#1a1414', x + 2, 24 + bob, 1, 1); f(ctx, '#1a1414', x + 3, 24 + bob, 1, 1); // three eyes
    }
  },
  C5(ctx, s, at) { // the lift's cables, from the top of the shaft down to its platform
    if (at !== 'back' || s.plat === null || s.plat === undefined) return;
    f(ctx, '#2a2623', 101, 0, 1, Math.max(0, Math.round(s.plat) - 10)); f(ctx, '#2a2623', 114, 0, 1, Math.max(0, Math.round(s.plat) - 10));
  },
  D1(ctx, s, at, R) {
    if (at === 'back') { drips(ctx, s, [30, 88, 150, 230], 136); crab(ctx, s, 60, 180, 136); }
    else if (at === 'front') moths(ctx, s);
    else glowFungi(ctx, s, FUNGI.D1, R.n);
  },
  D2(ctx, s, at, R) { if (at === 'back') drips(ctx, s, [60, 120, 230], 112); else if (at === 'glow') glowFungi(ctx, s, FUNGI.D2, R.n); },
  D3(ctx, s, at, R) {
    if (at === 'back') { drips(ctx, s, [40, 90, 150], 120); crab(ctx, s, 96, 176, 120); salamander(ctx, s); return; }
    if (at === 'glow') { glowFungi(ctx, s, FUNGI.D3, R.n); return; }
    // the falls, over everything: a curtain of falling water (c25–29), its mist at the foot, a stream to the pool
    for (let x = 200; x < 240; x++) {
      const q = rnd(x, 3), sp = 1.6 + q * 0.8, a = 0.18 + 0.14 * q;
      f(ctx, `rgba(159, 208, 255, ${a})`, x, 8, 1, 112);
      for (let k = 0; k < 3; k++) { const y = 8 + Math.floor(((s.t * sp * 60 + q * 400 + k * 37) % 112)); f(ctx, 'rgba(230, 244, 255, 0.55)', x, y, 1, 4 + Math.floor(q * 4)); }
    }
    for (let i = 0; i < 10; i++) { const k = (s.t * 0.9 + i / 10) % 1, x = 198 + ((i * 17) % 44) + Math.round(Math.sin(s.t * 2 + i) * 3); f(ctx, `rgba(230, 244, 255, ${0.5 * (1 - k)})`, x, 118 - Math.round(k * 14), 3, 2); }
    f(ctx, 'rgba(159, 208, 255, 0.5)', 88, 119, 110, 1);
  },
  D4(ctx, s, at, R) {
    if (at === 'glow') { glowFungi(ctx, s, FUNGI.D4, R.n); return; }
    if (at !== 'back') return;
    // Pump 2's flywheel turning, slowly (on the clock): its spokes, its hub
    const cx = 167, cy = 75, a = s.t * 1.2;
    for (let i = 0; i < 4; i++) { const t = a + (i / 4) * Math.PI * 2; for (let d = 2; d < 12; d++) f(ctx, '#7f8a93', Math.round(cx + Math.cos(t) * d), Math.round(cy + Math.sin(t) * d), 1, 1); }
    f(ctx, '#c99a3a', cx - 1, cy - 1, 3, 3);
  },
};
// (the fungi's caps shine, over the black of a dark room too — brighter and dimmer by the clock, each at its own pace)
function glowFungi(ctx, s, list, n) {
  for (const [x, y, k] of list || []) {
    const g = 0.5 + 0.35 * Math.sin(s.t * 1.3 + x * 0.1);
    for (let i = 0; i < k; i++) { const q = rnd(n, x + i, y), dx = i * 3 - 3 + Math.floor(q * 2), hy = 2 + Math.floor(q * 3), cx = x + dx, cy = y - hy - 1; f(ctx, `rgba(127, 230, 210, ${0.22 * g})`, cx - 1, cy - 1, 5, 3); f(ctx, `rgba(159, 245, 228, ${0.55 + 0.45 * g})`, cx, cy, 3, 1); f(ctx, `rgba(58, 122, 112, ${0.5 + 0.4 * g})`, cx + 1, cy + 1, 1, hy); }
  }
}
// (drops from the ceiling: each column falls on its own clock, a splash on the floor)
function drips(ctx, s, xs, floor) {
  for (const x of xs) { const p = 2.3 + (x % 7) * 0.31, u = (s.t + x * 0.13) % p; if (u < 0.6) { const y = 8 + (u / 0.6) ** 2 * (floor - 8); f(ctx, '#9fd0ff', x, Math.round(y), 1, 2); } else if (u < 0.75) { f(ctx, '#9fd0ff', x - 2, floor - 1, 1, 1); f(ctx, '#9fd0ff', x + 2, floor - 1, 1, 1); } }
}
// (a pale crab that walks along a floor between two cracks on the clock, and hides when a robot comes near)
function crab(ctx, s, x0, x1, floor) {
  const span = x1 - x0, u = (s.t * 9) % (2 * span), x = Math.round(u < span ? x0 + u : x1 - (u - span));
  if (near(s.robots, x, floor - 2, 28)) { f(ctx, '#0e1414', x0 - 2, floor - 2, 4, 2); return; } // (into its crack)
  f(ctx, '#e8dcc4', x - 2, floor - 3, 5, 2); f(ctx, '#e8dcc4', x - 3, floor - 4, 1, 1); f(ctx, '#e8dcc4', x + 3, floor - 4, 1, 1);
  f(ctx, '#b8a888', x - 2, floor - 1, 1, 1); f(ctx, '#b8a888', x + 2, floor - 1, 1, 1); f(ctx, '#1a1414', x - 1, floor - 3, 1, 1); f(ctx, '#1a1414', x + 1, floor - 3, 1, 1);
}
// (a blind salamander drifting in the plunge pool of the Falls)
function salamander(ctx, s) {
  const x = 44 + Math.round((Math.sin(s.t * 0.4) + 1) * 14), y = 128 + Math.round(Math.sin(s.t * 0.9) * 2);
  f(ctx, '#f0d8d0', x, y, 6, 2); f(ctx, '#f0d8d0', x + 6, y + 1, 3, 1); f(ctx, '#e8a8a0', x - 1, y - 1, 1, 1); f(ctx, '#e8a8a0', x - 1, y + 2, 1, 1);
}
// (moths circling every head lamp in the room)
function moths(ctx, s) {
  for (const l of s.lamps || []) for (let i = 0; i < 3; i++) { const a = s.t * (2 + i * 0.7) + i * 2.1, d = 10 + i * 4; f(ctx, '#e9e2c8', Math.round(l.x + Math.cos(a) * d), Math.round(l.y - 4 + Math.sin(a * 1.3) * d * 0.6), 1 + (Math.floor(s.t * 12 + i) & 1), 1); }
}
/** What lives in a room by the shared clock: `s` the scene ({ t, robots, lamps, plat (room px of the lift's top, or null) }), `at` 'back' (under the robots), 'front' (over them) or 'glow' (over the black of a dark zone: what shines). */
export function live(ctx, R, s, at) { const d = LIVE[R.id]; if (d) d(ctx, s, at, R); }
