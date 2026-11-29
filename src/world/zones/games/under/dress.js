// Still Humming: the dress of the regions (steps 4 to 7 of the spec: §6) — what each room holds besides its tiles,
// drawn with rectangles, seeded by (room, tile), never by chance, so that every browser draws the same room:
//
//   wall(ctx, R)          the far wall, darker and duller than what one stands on: Shelter No. 4's cream concrete over
//                         its green dado, Pier Road's white glazed tiles and teal band, the Glow Grotto's wet rock, the
//                         lab's dull tiles and mint band, the vault's cold dark and its frost, the root shaft's earth,
//                         the Hum's cast concrete — the dado and the bands follow each floor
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
import { text, hatAt, rnd } from './draw.js';
import { SPEAKERS_AT, objectOfKind } from './rules.js';
import { AVATAR_COLORS } from '../../../../player/Character.js';

const TS = 8, W = 256, H = 144;
const f = (ctx, color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const SOLID = '#=I*vsSxhDL';
const solidIn = (R, c, r) => c < 0 || r < 0 || c >= 32 || r >= 18 || SOLID.includes(R.rows[r][c]);
/** The floors the dado (the Shelter) and the band (the station) run over, by room: [c0, c1, the floor's row]. */
const FLOORS = {
  B1: [[0, 31, 11]], B2: [[0, 24, 14], [25, 31, 11]], B3: [[0, 31, 14]], B4: [[0, 31, 14]],
  C1: [[0, 31, 11]], C2: [[0, 10, 6], [1, 30, 16]], C3: [[0, 31, 14]],
  E1: [[0, 31, 14]], E2: [[0, 31, 14]], E3: [[0, 31, 12]], E4: [[0, 31, 12]],
};
/** How many tiles over a floor of its room (c, r) is — 1 for the tile just over it —, or 0. */
const overFloor = (R, c, r) => { for (const [c0, c1, F] of FLOORS[R.id] || []) if (c >= c0 && c <= c1 && r < F && F - r <= 4) return F - r; return 0; };

// ------------------------------------------------------------------------------------------------------ the walls
const WALL = {
  B: { wall: '#7e755d', seam: '#6d654f', dado: '#46664f', line: '#2f4a39', dadoHi: '#527459' },
  C: { tile: '#9d998b', grout: '#7f7b6f', band: '#1f6f71', bandHi: '#2b8a8c', dark: '#3b3832', tunnel: '#2a2622', tunnelJoint: '#211e1a' },
  D: { rock: '#1b2424', rock2: '#222d2d', wet: '#2c3a3a', glint: '#4f6a68' },
  E: { tile: '#7f8d8c', grout: '#6c7a79', band: '#4f8f82', bandHi: '#8fd3c1', trim: '#2f3d40', rust: 'rgba(138, 75, 42, 0.45)' },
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
  if (R.region === 'E') {
    const P = WALL.E, wet = R.id === 'E4';
    f(ctx, P.tile, 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue;
      const x = c * TS, y = r * TS, d = overFloor(R, c, r), q = rnd(n, c, r);
      // large glazed tiles, dull (the far wall); the mint band over every floor and a dark skirting under it; rust run
      // down from the ceiling; in the Flooded Wing, stained where the sea stood, weed under the water
      f(ctx, P.grout, x, y + 7, TS, 1); f(ctx, P.grout, x + 7, y, 1, TS);
      if (q < 0.05) f(ctx, '#768483', x, y, 7, 7);
      if (d === 2) { f(ctx, P.band, x, y + 2, TS, 3); f(ctx, P.bandHi, x, y + 2, TS, 1); }
      if (d === 1) f(ctx, P.trim, x, y + 6, TS, 2);
      if (solidIn(R, c, r - 1) && q > 0.7) f(ctx, P.rust, x + 1 + (Math.floor(q * 50) % 6), y, 1, 2 + (Math.floor(q * 37) % 7));
      if (wet && r >= 10) f(ctx, r >= 12 ? 'rgba(40, 90, 60, 0.35)' : 'rgba(90, 80, 50, 0.18)', x, y, TS, TS);
    }
    return true;
  }
  if (R.region === 'F') {
    f(ctx, '#1b2838', 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue;
      const x = c * TS, y = r * TS, q = rnd(n, c, r);
      // the cold dark of the vault: blocks of ice in the rock, a glint; frost creeping out from what is solid
      if (q < 0.3) f(ctx, '#22344a', x + (Math.floor(q * 31) % 5), y + (Math.floor(q * 57) % 5), 4, 3);
      if (q > 0.93) f(ctx, '#3a5670', x + (Math.floor(q * 91) % 7), y + (Math.floor(q * 37) % 7), 1, 1);
      for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0]]) if (solidIn(R, c + dx, r + dy) && rnd(n, c + dx * 3, r + dy * 5) > 0.45) f(ctx, '#2f4a63', dx < 0 ? x : dx > 0 ? x + 6 : x + (Math.floor(q * 13) % 6), dy < 0 ? y : y + (Math.floor(q * 19) % 6), dx ? 2 : 3, dy ? 2 : 3);
    }
    return true;
  }
  if (R.region === 'G') {
    const earth = R.id === 'G1';
    f(ctx, earth ? '#1f160f' : '#25272a', 0, 0, W, H);
    for (let r = 0; r < 18; r++) for (let c = 0; c < 32; c++) {
      if (solidIn(R, c, r) && !'hxD'.includes(R.rows[r][c])) continue;
      const x = c * TS, y = r * TS, q = rnd(n, c, r);
      if (earth) { // the root shaft: earth, specks, roots hanging from its roof
        if (q < 0.4) f(ctx, '#2a1e14', x + (Math.floor(q * 23) % 6), y + (Math.floor(q * 47) % 6), 2, 1);
        if (solidIn(R, c, r - 1) && q > 0.45) { const l = 3 + (Math.floor(q * 41) % 9), rx = x + (Math.floor(q * 17) % 6); f(ctx, '#5e4129', rx, y, 1, l); f(ctx, '#5e4129', rx + 1, y + l - 1, 1, 2); }
        continue;
      }
      // cast concrete in panels (a seam every 4 tiles across, every 3 up), stains, a drip of rust
      if (c % 4 === 0) f(ctx, '#2e3033', x, y, 1, TS);
      if (r % 3 === 0) f(ctx, '#2e3033', x, y, TS, 1);
      if (q < 0.06) f(ctx, '#2c2a26', x + 1, y + 2, 5, 4);
      if (q > 0.97) f(ctx, 'rgba(138, 75, 42, 0.4)', x + 3, y, 1, 6);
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
// (the glass of a case on a wall: a cold tint and slanting glints — what stands behind it is behind glass, not a floor)
function glass(ctx, x, y, w, h) {
  f(ctx, 'rgba(190, 220, 230, 0.07)', x, y, w, h);
  for (const [dx, len] of [[5, 16], [10, 9], [Math.round(w * 0.55), 20], [Math.round(w * 0.55) + 5, 8]]) for (let i = 0; i < len && i < h - 3 && dx + i < w; i++) f(ctx, 'rgba(255, 255, 255, 0.18)', x + dx + i, y + 2 + i, 1, 1);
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
  if (k === '=' && R.id === 'A3') { f(ctx, '#7a5a32', x, y + 1, TS, 6); f(ctx, '#c49a6a', x, y + 1, TS, 1); f(ctx, '#9c7650', x, y + 2, TS, 2); f(ctx, '#5e4129', x + Math.floor(q * 6), y + 5, 2, 2); return true; } // (the root ledge: a great root, lit on top — one stands on it)
  if (k === '=' && R.id === 'C4') { f(ctx, '#8a8d90', x, y, TS, TS); f(ctx, '#c9cbcc', x, y, TS, 2); f(ctx, '#56616b', x, y + 6, TS, 2); if (c % 3 === 0) f(ctx, '#6b7178', x + 3, y + 2, 2, 4); return true; } // (carriage 1's roof, its vents)
  if (k === '#' && R.region === 'B') { // cast concrete: a joint every 2 tiles, flecks
    f(ctx, '#8c8577', x, y, TS, TS);
    if (r % 2 === 1) f(ctx, '#77705f', x, y + 7, TS, 1);
    if ((c + (r >> 1) * 2) % 4 === 3) f(ctx, '#77705f', x + 7, y, 1, TS);
    f(ctx, '#7e7768', x + Math.floor(q * 7), y + Math.floor(q * 31) % 7, 1, 1); f(ctx, '#9a9384', x + Math.floor(q * 53) % 7, y + Math.floor(q * 97) % 7, 1, 1);
    return true;
  }
  if (k === '#' && R.region === 'E') { // white glazed tile, a grout grid, a rust stain now and then
    f(ctx, '#c3cecd', x, y, TS, TS); f(ctx, '#98a5a5', x, y + 7, TS, 1); f(ctx, '#98a5a5', x + 7, y, 1, TS);
    if (q > 0.9) f(ctx, 'rgba(138, 75, 42, 0.3)', x + 2, y + 1, 2, 5);
    return true;
  }
  if (R.region === 'G' && (k === '#' || k === '=')) {
    if (R.id === 'G1') {
      if (k === '=' && r < 6) { f(ctx, '#8a6a44', x, y, TS, 3); f(ctx, '#b08a5a', x, y, TS, 1); f(ctx, '#5a4128', x, y + 3, TS, 1); f(ctx, '#5a4128', x + (c % 2 ? 1 : 5), y + 4, 1, 3); return true; } // (the survey desk's planks)
      if (k === '=') { f(ctx, '#7a5a32', x, y + 1, TS, 6); f(ctx, '#9c7650', x, y + 1, TS, 2); f(ctx, '#5e4129', x + Math.floor(q * 6), y + 5, 2, 2); return true; } // (a great root)
      f(ctx, '#3d2a1c', x, y, TS, TS); f(ctx, '#5e4129', x + Math.floor(q * 7), y + (Math.floor(q * 31) % 7), 1, 1); f(ctx, '#5e4129', x + (Math.floor(q * 53) % 7), y + (Math.floor(q * 97) % 7), 1, 1);
      if (q > 0.88) { f(ctx, '#9c7650', x, y + 3, TS, 1); f(ctx, '#9c7650', x + 3, y + 4, 1, 2); }
      return true;
    }
    if (k === '=') { f(ctx, '#56616b', x, y, TS, TS); for (let i = 1; i < 8; i += 2) f(ctx, '#2a2f35', x + i, y + 2, 1, 4); f(ctx, '#3a3f45', x, y + 7, TS, 1); return true; } // (a steel grating)
    f(ctx, '#6b665c', x, y, TS, TS); if (r % 2) f(ctx, '#58534a', x, y + 7, TS, 1); if ((c + (r >> 1)) % 3 === 0) f(ctx, '#58534a', x + 7, y, 1, TS); f(ctx, '#7a7468', x + Math.floor(q * 7), y + (Math.floor(q * 29) % 7), 1, 1);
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

// (roots hanging from a roof at y: [x, length] each, a pale tip; moss: a patch along a ledge or a wall)
function roots(ctx, list, y) { for (const [x, l] of list) { f(ctx, '#5e4129', x, y, 1, l); f(ctx, '#9c7650', x + 1, y + l - 3, 1, 3); if (l > 9) f(ctx, '#5e4129', x - 1, y + (l >> 1), 1, 3); } }
function moss(ctx, list) { for (const [x, y, w] of list) { f(ctx, '#3f6b2a', x, y, w, 2); for (let i = 0; i < w; i += 3) f(ctx, '#5b8a3c', x + i, y - (i % 2), 2, 1); } }
const BACK = {
  // ----------------------------------------------------------------------------------------------- the Way Down
  A1(ctx) { cagedBulb(ctx, 60, 24); cagedBulb(ctx, 196, 24); roots(ctx, [[22, 9], [30, 5], [214, 12], [236, 7]], 24); }, // (the shaft's lamps; roots through the brick)
  A2(ctx) {
    // the wishing well: its little roof on two posts over the pool, the rope and the jar on it down in the water, coins
    f(ctx, '#3a2a1c', 100, 66, 2, 46); f(ctx, '#3a2a1c', 136, 66, 2, 46); f(ctx, '#4a3420', 100, 72, 38, 2);
    for (let i = 0; i < 5; i++) f(ctx, i % 2 ? '#6b3a2a' : '#5a3020', 96 + i * 3, 66 - i * 2, 46 - i * 6, 2);
    f(ctx, '#c9b48a', 124, 74, 1, 46); f(ctx, '#dfeeee', 122, 120, 4, 5); f(ctx, '#9fc0d4', 123, 122, 2, 2);
    for (const [x, y] of [[108, 134], [117, 133], [129, 135], [140, 132], [112, 131]]) f(ctx, '#e0b84a', x, y, 2, 1);
    moss(ctx, [[40, 110, 14], [176, 110, 10], [8, 62, 6]]); roots(ctx, [[60, 6], [180, 10], [204, 5]], 8);
  },
  A3(ctx) {
    // the roots: roots hanging from the roof, a crack of daylight in the root crown and its beam, moss
    f(ctx, 'rgba(255, 228, 150, 0.12)', 80, 8, 10, 32); for (let y = 40; y < 136; y += 4) f(ctx, `rgba(255, 228, 150, ${0.12 - (y - 40) / 1400})`, 78 + ((y - 40) >> 3), y, 12, 4);
    roots(ctx, [[14, 8], [36, 13], [58, 6], [104, 11], [118, 7], [150, 14], [172, 9], [188, 5], [222, 12], [244, 8]], 40);
    moss(ctx, [[40, 134, 18], [150, 134, 22], [196, 110, 12], [1, 72, 5]]);
  },
  A4(ctx) {
    // the Sinkhole: the wreck of the Hopping Cars — a car tipped over, its wheels up, its great spring broken; the ride's sign fallen
    // (in the dull colours of what lies behind — they are not to be stood on)
    f(ctx, '#3a1a16', 170, 106, 30, 14); f(ctx, '#6e2420', 171, 108, 28, 8); f(ctx, '#8a7a62', 171, 111, 28, 1); f(ctx, '#2a2623', 175, 117, 20, 3);
    for (const x of [174, 192]) { f(ctx, '#151212', x, 100, 6, 6); f(ctx, '#3a3f45', x + 2, 102, 2, 2); }
    for (let i = 0; i < 4; i++) { f(ctx, '#8a6a32', 196 + i * 2, 96 - i * 3, 6, 1); f(ctx, '#4a3a1a', 196 + i * 2, 97 - i * 3, 6, 1); }
    f(ctx, '#2a1e16', 106, 100, 2, 20); f(ctx, '#2a1e16', 150, 104, 2, 16); f(ctx, '#3a1a16', 106, 98, 46, 11); f(ctx, '#6e2420', 107, 99, 44, 9); text(ctx, 'HOPPING', 129, 100, '#b8a888', { align: 'center' });
    for (let i = 0; i < 6; i++) f(ctx, i % 2 ? '#5a4a2a' : '#8a7a4a', 108 + i * 8, 97, 2, 1);
    roots(ctx, [[40, 10], [96, 7], [140, 12]], 8);
  },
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
    // the serving counter (c27–31) — the way out east runs over it (r9–11) — and over the way, from the counter's
    // hatch to the ceiling (r5–8), the 500 tins of peaches stacked in the wall's store, its frame dark and flat
    f(ctx, '#b7c3c7', 216, 96, 40, 2);
    f(ctx, '#3d382b', 214, 38, 34, 34); f(ctx, '#2a2620', 216, 40, 30, 30);
    for (let y = 41; y < 69; y += 5) for (let x = 217 + ((y - 41) / 5 % 2) * 2; x < 244; x += 4) { f(ctx, '#c9d0d6', x, y, 3, 4); f(ctx, '#8a949c', x, y, 3, 1); f(ctx, '#f0a050', x + 1, y + 2, 1, 1); }
    f(ctx, '#4c4535', 214, 70, 34, 2); text(ctx, '500', 231, 74, '#5a5440', { align: 'center' });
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
    // (the shelves stand in a tall case against the wall, behind its glass: a dark frame and back, the shelves thin —
    // one stands on nothing here; open boards read as floors)
    f(ctx, '#2a1f16', 100, 36, 120, 84); f(ctx, '#211912', 103, 38, 114, 80);
    for (const y of [48, 70, 92, 114]) {
      f(ctx, '#3a2a1c', 103, y, 114, 1);
      for (let i = 0; i < 13; i++) {
        const x = 106 + i * 8 + Math.floor(rnd(y, i) * 3), q = rnd(i, y, 7);
        if (q < 0.4) { f(ctx, '#1a1a22', x, y - 9, 4, 1); f(ctx, '#1a1a22', x + 1, y - 8, 2, 7); f(ctx, '#c9d0d6', x + 3, y - 2, 1, 2); } // an umbrella, furled
        else if (q < 0.7) { const c = ['#c8322b', '#3a7cc8', '#e0b84a', '#6bb04a'][Math.floor(q * 40) % 4]; f(ctx, c, x, y - 4, 3, 4); f(ctx, c, x + 3, y - 3, 2, 3); } // a glove
        else { const c = ['#8a6a44', '#3a3d48', '#c8322b'][Math.floor(q * 30) % 3]; f(ctx, c, x, y - 2, 6, 2); f(ctx, c, x + 1, y - 5, 4, 3); } // a hat
      }
    }
    glass(ctx, 103, 38, 114, 80);
    f(ctx, '#3a2a1c', 100, 36, 120, 2); f(ctx, '#3a2a1c', 100, 36, 3, 84); f(ctx, '#3a2a1c', 217, 36, 3, 84); f(ctx, '#3a2a1c', 158, 38, 2, 80); // (its frame, its middle post)
    // the little hall's counter window (c2–7): a hatch into the wall, its frame flat, a bell inside it
    f(ctx, '#3a2a1c', 12, 78, 50, 30); f(ctx, '#161210', 15, 81, 44, 24); f(ctx, '#2a2118', 15, 81, 44, 2); f(ctx, '#c99a3a', 50, 101, 3, 3); f(ctx, '#e0b860', 51, 100, 1, 1);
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
  // ------------------------------------------------------------------------------------------- the Flooded Laboratory
  E1(ctx) {
    tube(ctx, 36, 24); tube(ctx, 160, 24); tube(ctx, 208, 24);
    // PROJECT LIFEBOAT on a mint plate; the blueprint of Robot No. 1 — one mind, one body, one hat
    f(ctx, '#2f3d40', 14, 33, 101, 13); f(ctx, '#8fd3c1', 15, 34, 99, 11); text(ctx, 'PROJECT LIFEBOAT', 64, 36, '#2f3d40', { align: 'center' });
    f(ctx, '#e5eceb', 21, 55, 32, 36); f(ctx, '#2c4f7c', 22, 56, 30, 34);
    const B = '#cfe3ff';
    f(ctx, B, 31, 63, 12, 1); f(ctx, B, 31, 63, 1, 8); f(ctx, B, 42, 63, 1, 8); f(ctx, B, 31, 70, 12, 1); f(ctx, B, 33, 65, 8, 3); // (its head, its visor)
    f(ctx, B, 30, 59, 13, 1); f(ctx, B, 32, 60, 9, 3); f(ctx, B, 42, 62, 3, 1); // (its hat)
    f(ctx, B, 32, 72, 10, 1); f(ctx, B, 32, 72, 1, 9); f(ctx, B, 41, 72, 1, 9); f(ctx, B, 32, 80, 10, 1); f(ctx, B, 29, 74, 3, 1); f(ctx, B, 42, 74, 3, 1); f(ctx, B, 34, 81, 1, 5); f(ctx, B, 39, 81, 1, 5);
    f(ctx, '#7fa8d8', 24, 86, 26, 1); f(ctx, '#7fa8d8', 46, 58, 4, 1); f(ctx, '#7fa8d8', 46, 60, 3, 1);
    // robot shells, one in each of the thirty-two colours (no legs yet, no eyes), on the shelves of a case on the wall, behind glass
    f(ctx, '#2f3d40', 147, 32, 104, 56); f(ctx, '#3b4748', 149, 34, 100, 52);
    for (let s = 0; s < 3; s++) { const y = 49 + s * 17; f(ctx, '#56616b', 149, y, 100, 1); for (let i = 0; i < 11 && s * 11 + i < 32; i++) shell(ctx, 154 + i * 8, y, AVATAR_COLORS[s * 11 + i]); }
    glass(ctx, 149, 34, 100, 52); f(ctx, '#2f3d40', 147, 32, 104, 2);
    // the bench's legs, its glassware; TEST TANK over the tank
    f(ctx, '#56616b', 65, 91, 2, 21); f(ctx, '#56616b', 101, 91, 2, 21); f(ctx, '#56616b', 65, 103, 38, 1);
    flask(ctx, 68, 88, '#8fd3c1'); flask(ctx, 96, 88, '#8fe03a'); f(ctx, '#b7c3c7', 89, 84, 1, 4); f(ctx, '#2f3d40', 87, 83, 5, 1);
    f(ctx, '#2f3d40', 171, 92, 58, 11); text(ctx, 'TEST TANK', 200, 94, '#8fd3c1', { align: 'center' });
  },
  E2(ctx) {
    tube(ctx, 28, 24); tube(ctx, 206, 24);
    // the great electromagnet over the test iron: its cables, its housing, the horseshoe in red wound with copper, its poles
    f(ctx, '#1a1414', 132, 24, 2, 8); f(ctx, '#1a1414', 146, 24, 2, 8); f(ctx, '#56616b', 118, 30, 44, 7); f(ctx, '#7f8a93', 118, 30, 44, 1);
    f(ctx, '#8a1f1a', 122, 37, 36, 6); f(ctx, '#c8322b', 122, 37, 36, 4); f(ctx, '#8a1f1a', 122, 37, 9, 29); f(ctx, '#8a1f1a', 149, 37, 9, 29); f(ctx, '#c8322b', 122, 37, 7, 29); f(ctx, '#c8322b', 149, 37, 7, 29);
    for (let y = 45; y < 60; y += 3) { f(ctx, '#c87a3a', 121, y, 11, 2); f(ctx, '#c87a3a', 148, y, 11, 2); f(ctx, '#e8a860', 121, y, 11, 1); f(ctx, '#e8a860', 148, y, 11, 1); }
    f(ctx, '#c9d0d6', 122, 66, 9, 3); f(ctx, '#c9d0d6', 149, 66, 9, 3);
    // the rods the test iron hangs from; DANGER — MAGNETS; the pegboard of the magnet hands' spares, flat on the wall; a desk of dials
    f(ctx, '#3a3f45', 74, 24, 1, 64); f(ctx, '#3a3f45', 205, 24, 1, 64);
    f(ctx, '#1a1414', 30, 46, 52, 20); f(ctx, '#f2c14e', 31, 47, 50, 18); text(ctx, 'DANGER', 56, 48, '#1a1414', { align: 'center' }); text(ctx, 'MAGNETS', 56, 57, '#1a1414', { align: 'center' });
    f(ctx, '#2f3d40', 10, 72, 52, 26); f(ctx, '#46504f', 12, 74, 48, 22);
    for (let i = 0; i < 12; i++) for (let j = 0; j < 5; j++) f(ctx, '#353e3e', 14 + i * 4, 76 + j * 4, 1, 1);
    for (const x of [16, 28, 40, 50]) { f(ctx, '#2a2f35', x + 2, 77, 1, 2); f(ctx, '#7a2a24', x, 79, 2, 6); f(ctx, '#7a2a24', x + 4, 79, 2, 6); f(ctx, '#7a2a24', x, 83, 6, 2); f(ctx, '#9aa3ab', x, 79, 2, 1); f(ctx, '#9aa3ab', x + 4, 79, 2, 1); }
    f(ctx, '#3a3f45', 220, 72, 28, 40); f(ctx, '#56616b', 222, 74, 24, 36); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { f(ctx, '#f3ead2', 225 + i * 11, 78 + j * 12, 7, 7); f(ctx, '#c8322b', 228 + i * 11, 80 + j * 12, 1, 3); }
  },
  E3(ctx) {
    tube(ctx, 92, 24); tube(ctx, 190, 24);
    // the hat stand of the works: one of each hat, on the pegs of two rails along a dark board on the wall
    f(ctx, '#2a2118', 61, 25, 140, 26); f(ctx, '#33291e', 63, 27, 136, 22);
    for (const y of [36, 48]) f(ctx, '#4a3826', 63, y, 136, 1);
    for (let i = 0; i < 18; i++) { const x = 67 + (i % 9) * 15, y = i < 9 ? 36 : 48; f(ctx, '#2a2118', x + 3, y - 1, 2, 2); hatAt(ctx, i + 1, x, y - 2); }
    // the lockers (c8–25): mint doors, vents, handles; one stands open — MODEL W, its hook empty
    for (let i = 0; i < 13; i++) {
      const x = 60 + i * 11;
      f(ctx, '#2f3d40', x - 1, 54, 11, 42);
      if (i === 9) { f(ctx, '#141c1e', x, 55, 9, 41); f(ctx, '#c9d0d6', x + 4, 59, 1, 3); f(ctx, '#c9d0d6', x + 4, 61, 2, 1); f(ctx, '#7cc0ae', x + 9, 55, 3, 41); f(ctx, '#5aa08f', x + 11, 57, 1, 37); text(ctx, 'W', x + 2, 75, '#8fd3c1'); continue; }
      f(ctx, '#7cc0ae', x, 55, 9, 41); f(ctx, '#9fdccb', x, 55, 9, 1);
      for (let v = 0; v < 3; v++) f(ctx, '#3c6e63', x + 2, 59 + v * 2, 5, 1);
      f(ctx, '#e5eceb', x + 3, 66, 3, 2); f(ctx, '#2f3d40', x + 7, 74, 1, 4);
    }
    // the tin of the west wall, hung from a nail in a string bag; the high shelf's brackets
    f(ctx, '#c9b48a', 20, 25, 1, 17); f(ctx, '#c9b48a', 18, 41, 5, 1);
    f(ctx, '#5a5d66', 210, 64, 1, 5); f(ctx, '#5a5d66', 229, 64, 1, 5); f(ctx, '#5a5d66', 210, 68, 3, 1); f(ctx, '#5a5d66', 227, 68, 3, 1);
  },
  E4(ctx) {
    // the high-water mark the sea left; drowned in the pool: a door to the wing, a filing cabinet, a bench on its side, a robot shell
    f(ctx, 'rgba(70, 52, 30, 0.55)', 0, 80, 216, 1);
    f(ctx, '#2f3d40', 92, 98, 26, 38); f(ctx, '#56616b', 94, 100, 22, 36); f(ctx, '#3a3f45', 104, 100, 1, 36); text(ctx, 'B', 102, 104, '#8fd3c1');
    f(ctx, '#3a3f45', 50, 112, 14, 24); f(ctx, '#56616b', 51, 113, 12, 22); for (let y = 118; y < 136; y += 6) f(ctx, '#2a2f35', 54, y, 6, 1);
    f(ctx, '#5a4128', 150, 128, 30, 3); f(ctx, '#5a4128', 152, 120, 2, 8); f(ctx, '#5a4128', 176, 124, 2, 6);
    shell(ctx, 204, 136, AVATAR_COLORS[9]);
  },
  // ------------------------------------------------------------------------------------------------- the Long Larder
  F1(ctx) {
    // the vault's first hall: steel shelves of jars, one of everything that grows
    jars(ctx, 102, 16, 40, 3, 1); jars(ctx, 180, 16, 64, 3, 2);
  },
  F2(ctx, R, bits) {
    // KEEP CLOSED · KEEP COOL · KEEP CALM; a thermostat at −18; the vault door's hinge, and when its wheel is cranked
    // the round door stands up on it, its face to the hall, the shaft open under it
    ['KEEP CLOSED', 'KEEP COOL', 'KEEP CALM'].forEach((w, i) => text(ctx, w, 16, 28 + i * 10, '#4a6a88'));
    f(ctx, '#56616b', 92, 38, 13, 13); f(ctx, '#dff4ff', 93, 39, 11, 11); f(ctx, '#1b2838', 98, 40, 1, 5); f(ctx, '#c8322b', 95, 42, 4, 1); text(ctx, '-18', 99, 53, '#6f8fa8', { align: 'center' });
    f(ctx, '#3a3f45', 137, 64, 9, 8); f(ctx, '#7f8a93', 138, 65, 7, 2);
    if ((bits >>> objectOfKind(R.n, 'h')) & 1) {
      const cx = 165, cy = 45;
      disc(ctx, cx, cy, 25, '#3a3f45'); disc(ctx, cx, cy, 23, '#8a9aa6'); disc(ctx, cx, cy, 17, '#6b7d8a');
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; f(ctx, '#c99a3a', Math.round(cx + Math.cos(a) * 20) - 1, Math.round(cy + Math.sin(a) * 20) - 1, 2, 2); }
      for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; for (let d = 3; d < 15; d++) f(ctx, '#3a3f45', Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 2, 2); }
      f(ctx, '#c99a3a', cx - 3, cy - 3, 7, 7); f(ctx, '#1a1414', cx - 1, cy - 1, 3, 3);
      f(ctx, '#3a3f45', 136, 66, 6, 6); f(ctx, '#3a3f45', 138, 62, 6, 8); // (its hinge arm, down to the rim of the shaft)
    }
  },
  F3(ctx) {
    // drawers of seeds to the ceiling — every third row a shelf of jars; the sunflower's jar, opened; the beans' jar;
    // in the dark side room a card index; a thermostat by the ladder
    for (let y = 16; y < 112; y += 8) {
      if ((y / 8) % 3 === 1) { jars(ctx, 72, y - 2, 176, 1, 3 + y); continue; }
      for (let x = 72; x < 248; x += 8) { f(ctx, '#3a4a58', x, y, 8, 8); f(ctx, '#6b7d8a', x + 1, y + 1, 6, 6); f(ctx, '#dff4ff', x + 2, y + 2, 4, 1); f(ctx, '#c99a3a', x + 3, y + 5, 2, 1); }
    }
    f(ctx, '#dff4ff', 236, 30, 9, 11); f(ctx, '#bfe5f4', 237, 31, 7, 9); f(ctx, '#e0b84a', 238, 33, 5, 5); f(ctx, '#7a5a32', 240, 35, 1, 1); f(ctx, '#6b7d8a', 246, 38, 6, 2); // (opened; its lid beside it)
    f(ctx, '#dff4ff', 174, 98, 10, 14); f(ctx, '#56616b', 174, 97, 10, 2); for (let i = 0; i < 8; i++) f(ctx, i % 2 ? '#6bb04a' : '#e0b84a', 176 + (i * 3) % 7, 101 + Math.floor(i / 2) * 3, 2, 1);
    f(ctx, '#3a4a58', 30, 92, 28, 20); for (let y = 94; y < 110; y += 5) for (let x = 32; x < 56; x += 8) { f(ctx, '#6b7d8a', x, y, 7, 4); f(ctx, '#dff4ff', x + 2, y + 1, 3, 1); }
    f(ctx, '#56616b', 132, 60, 10, 10); f(ctx, '#dff4ff', 133, 61, 8, 8); f(ctx, '#c8322b', 136, 63, 3, 1); f(ctx, '#1b2838', 137, 63, 1, 4);
  },
  // ------------------------------------------------------------------------------------------------------- the Hum
  G1(ctx) {
    // survey lines stretched across the shaft, flags on them; the survey desk's braces into the east wall; on the desk
    // a theodolite on its tripod, a coil of rope, a lantern; stakes with tags along the floor
    line(ctx, 58, 36, 144, 26); line(ctx, 58, 74, 206, 60);
    // (the braces: thin struts, unbroken and dark — in dots they read as a stair up to the counter)
    for (const a of [176, 198]) for (let y = 32; y < 52; y++) f(ctx, '#3f2c1c', a + Math.round(((y - 32) * (207 - a)) / 20), y, 2, 1);
    f(ctx, '#8a6a44', 148, 17, 1, 7); f(ctx, '#8a6a44', 156, 17, 1, 7); f(ctx, '#8a6a44', 152, 17, 1, 7); f(ctx, '#c99a3a', 149, 12, 7, 5); f(ctx, '#3a3d48', 155, 13, 3, 2);
    f(ctx, '#c9b48a', 185, 20, 7, 4); f(ctx, '#8a7650', 186, 21, 5, 2);
    f(ctx, '#3a3d48', 195, 16, 5, 8); f(ctx, '#ffd88a', 196, 18, 3, 4); f(ctx, 'rgba(255, 216, 138, 0.15)', 190, 12, 15, 12);
    for (const x of [72, 104, 132, 196]) { f(ctx, '#8a6a44', x, 112, 1, 8); f(ctx, '#e8952f', x + 1, 112, 3, 2); }
  },
  G2(ctx) {
    // the drop's pipes down its walls (their amber lamps shine in the dark: live); the survey line's frayed end, forty
    // metres of rope and the hole was longer; a work lamp hung over the landing
    for (const [x, y1] of [[12, 120], [238, 120]]) { f(ctx, '#3a3f45', x, 8, 4, y1 - 8); f(ctx, '#56616b', x + 1, 8, 1, y1 - 8); for (let y = 20; y < y1; y += 24) f(ctx, '#2a2f35', x - 1, y, 6, 2); }
    f(ctx, '#c9b48a', 180, 0, 1, 15); f(ctx, '#c9b48a', 179, 15, 1, 2); f(ctx, '#c9b48a', 181, 15, 1, 3);
    f(ctx, '#2a2623', 196, 8, 1, 34); f(ctx, '#3a3d48', 192, 42, 9, 3); f(ctx, '#ffd88a', 194, 45, 5, 2);
    f(ctx, 'rgba(255, 216, 138, 0.07)', 186, 47, 21, 17);
  },
  G3(ctx) {
    // the empty frame of the great window the glass fell from, its last shards; a pipe with a lamp
    f(ctx, '#3a3f45', 158, 25, 52, 2); f(ctx, '#3a3f45', 158, 25, 2, 21); f(ctx, '#3a3f45', 208, 25, 2, 21); f(ctx, '#3a3f45', 183, 25, 2, 21);
    for (const [x, y, h] of [[161, 27, 5], [165, 27, 3], [186, 27, 4], [200, 27, 6], [205, 27, 2]]) f(ctx, '#9fc6d8', x, y, 1, h);
    f(ctx, '#3a3f45', 8, 8, 4, 32); f(ctx, '#56616b', 9, 8, 1, 32);
  },
  G4(ctx) {
    // THE FRIENDLY ATOM: a small, tired reactor painted like a carousel — its pipe up through the roof to the fair, a
    // striped canopy with gold bulbs round its rim, a drum striped red and cream with a round window on its heart, a
    // plinth; before it the panel of the main supply (THE FAIR · MAIN SUPPLY · ON / the OFF painted over with a daisy)
    f(ctx, '#3a3f45', 122, 0, 12, 24); f(ctx, '#56616b', 124, 0, 3, 24); f(ctx, '#c99a3a', 122, 6, 12, 2); f(ctx, '#c99a3a', 122, 16, 12, 2);
    f(ctx, '#2a2623', 104, 0, 1, 34); f(ctx, '#2a2623', 152, 0, 1, 34);
    for (let y = 22; y < 46; y++) { const w = 8 + Math.round(((y - 22) * 36) / 24); for (let x = -w; x < w; x++) f(ctx, Math.floor(((x + w) / (2 * w)) * 10) % 2 ? '#f1e4c3' : '#c8322b', 128 + x, y, 1, 1); }
    for (let x = 84; x < 172; x += 8) { const red = ((x - 84) / 8) % 2; f(ctx, red ? '#c8322b' : '#f1e4c3', x, 46, 8, 3); f(ctx, red ? '#c8322b' : '#f1e4c3', x + 1, 49, 6, 1); f(ctx, red ? '#c8322b' : '#f1e4c3', x + 2, 50, 4, 1); }
    f(ctx, '#ffd25c', 126, 17, 4, 4); f(ctx, '#c8322b', 129, 12, 1, 6); f(ctx, '#c8322b', 130, 12, 3, 2);
    for (let x = 100; x < 156; x += 8) { f(ctx, ((x - 100) / 8) % 2 ? '#f1e4c3' : '#c8322b', x, 52, 8, 44); f(ctx, 'rgba(0, 0, 0, 0.15)', x + 6, 52, 2, 44); }
    f(ctx, '#c99a3a', 98, 51, 60, 2); f(ctx, '#c99a3a', 98, 94, 60, 2);
    disc(ctx, 128, 70, 12, '#c99a3a'); disc(ctx, 128, 70, 10, '#16323a');
    f(ctx, '#56616b', 92, 96, 72, 24); f(ctx, '#7f8a93', 92, 96, 72, 1); for (let x = 96; x < 164; x += 8) f(ctx, '#3a3f45', x, 100, 1, 1);
    f(ctx, '#3a3f45', 94, 79, 68, 27); f(ctx, '#1f2b4d', 95, 80, 66, 25);
    text(ctx, 'THE FAIR', 128, 82, '#f3ead2', { align: 'center' }); text(ctx, 'MAIN SUPPLY', 128, 90, '#f3ead2', { align: 'center' }); text(ctx, 'ON /', 120, 98, '#46d86a', { align: 'center' });
    for (const [dx, dy] of [[0, -2], [0, 2], [-2, 0], [2, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]) f(ctx, '#ffffff', 140 + dx, 101 + dy, 1, 1);
    f(ctx, '#f2c14e', 140, 101, 1, 1);
    // Mo's corner: an armchair under a blanket, a radio on a crate, the kettle on a pipe of the Atom (warm forty years)
    f(ctx, '#56616b', 156, 86, 92, 3); f(ctx, '#7f8a93', 156, 86, 92, 1); f(ctx, '#56616b', 244, 86, 3, 34);
    f(ctx, '#3a3d48', 234, 79, 10, 7); f(ctx, '#56616b', 235, 80, 8, 5); f(ctx, '#3a3d48', 231, 81, 3, 1); f(ctx, '#3a3d48', 236, 77, 6, 2);
    f(ctx, '#6b3a34', 194, 98, 22, 22); f(ctx, '#8a4a40', 196, 100, 18, 10); f(ctx, '#6b3a34', 192, 104, 4, 12); f(ctx, '#6b3a34', 214, 104, 4, 12);
    for (let i = 0; i < 4; i++) { f(ctx, i % 2 ? '#3f6b2a' : '#c8322b', 197 + i * 4, 106, 4, 10); f(ctx, '#e0b84a', 197 + i * 4, 110, 4, 1); }
    f(ctx, '#7a5a3a', 220, 108, 14, 12); f(ctx, '#5a4128', 220, 108, 14, 1); f(ctx, '#3a2f22', 221, 100, 12, 8); f(ctx, '#c9b48a', 223, 102, 5, 4); f(ctx, '#ffd88a', 230, 103, 2, 2); f(ctx, '#56616b', 230, 94, 1, 6);
  },
};
/** A room's still decor, behind its tiles (`bits`: what of the room is open — a vault door swung up). */
export function back(ctx, R, bits = 0) { const d = BACK[R.id]; if (d) d(ctx, R, bits); }

const FRONT = {
  A3(ctx) { f(ctx, 'rgba(255, 241, 196, 0.35)', 82, 4, 5, 5); f(ctx, '#fff1c4', 84, 0, 1, 8); }, // (the crack of daylight, in the rock over the root crown)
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
  E1(ctx) { // the test tank's rims, striped: one falls in there
    for (const x of [168, 224]) for (let i = 0; i < 8; i += 4) { f(ctx, '#f2c14e', x + i, 112, 2, 2); f(ctx, '#1a1414', x + i + 2, 112, 2, 2); }
  },
  G3(ctx) { // ATOM ↓ painted on the concrete by the shaft down to it
    f(ctx, '#1f2b4d', 197, 64, 30, 18); text(ctx, 'ATOM', 212, 66, '#f3ead2', { align: 'center' }); text(ctx, '→', 212, 74, '#62f0ff', { align: 'center' });
  },
  F2(ctx, R, bits) { // the round vault door, shut, lying flush in the floor: its rim, its bolts, its hinge
    if ((bits >>> objectOfKind(R.n, 'h')) & 1) return;
    f(ctx, '#3a3f45', 106, 72, 44, 6); f(ctx, '#8a9aa6', 107, 72, 42, 2); f(ctx, '#6b7d8a', 107, 74, 42, 3);
    for (let x = 110; x < 148; x += 6) f(ctx, '#c99a3a', x, 72, 2, 1);
    f(ctx, '#3a3f45', 146, 68, 6, 8); f(ctx, '#7f8a93', 147, 69, 4, 2);
  },
};
/** What lies on a room's tiles, drawn over them (in the Long Larder, frost and icicles first). */
export function front(ctx, R, bits = 0) { if (R.region === 'F') frost(ctx, R); const d = FRONT[R.id]; if (d) d(ctx, R, bits); }

// ----------------------------------------------------------------------------------------- what lives by the clock
/** The robots near a point (room px), within `d` px: the creatures flee them. */
const near = (robots, x, y, d) => (robots || []).some((r) => Math.abs(r.x - x) < d && Math.abs(r.y - 6 - y) < d);

const LIVE = {
  A3(ctx, s, at) { // bats under the roof, wrapped in their wings — they scatter when a robot comes near, and come back
    if (at !== 'back') return;
    for (let i = 0; i < 3; i++) {
      const x = 70 + i * 62, y = 41;
      if (near(s.robots, x, y + 6, 46)) { const k = (s.t * 1.7 + i * 0.37) % 1, fx = x + Math.round(k * 56) * (i % 2 ? 1 : -1), fy = y + 2 - Math.round(k * 26), up = Math.floor(s.t * 14 + i) & 1; f(ctx, '#1a1414', fx - 3, fy + up, 2, 1); f(ctx, '#1a1414', fx + 2, fy + up, 2, 1); f(ctx, '#1a1414', fx - 1, fy, 3, 2); continue; }
      f(ctx, '#1a1414', x, y, 3, 5); f(ctx, '#2a2223', x - 1, y + 1, 5, 3); f(ctx, '#e3342c', x + 1, y + 4, 1, 1);
    }
  },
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
  E2(ctx, s, at) {
    if (at !== 'back') return;
    // an arc between the magnet's poles now and then; a tube that flickers
    const u = s.t % 2.7;
    if (u < 0.5) { let y = 69; for (let x = 127; x <= 153; x += 2) { const dy = Math.round(Math.sin(x * 1.7 + Math.floor(s.t * 20) * 2.3) * 2); f(ctx, 'rgba(159, 220, 255, 0.35)', x - 1, y + dy - 1, 3, 3); f(ctx, x % 4 ? '#ffffff' : '#9fdcff', x, y + dy, 2, 1); } }
    if ((s.t % 5.3) < 0.25 && Math.floor(s.t * 30) & 1) f(ctx, '#7f8d8c', 207, 26, 22, 1);
  },
  E4(ctx, s, at) {
    if (at !== 'back') return;
    // weed swaying on the floor of the pool; fish that turn away from a robot
    for (const x of [30, 74, 138, 186, 236]) for (let i = 0; i < 9; i++) f(ctx, i % 3 ? '#3f6b2a' : '#5b8a3c', x + Math.round(Math.sin(s.t * 1.3 + i * 0.5 + x) * i * 0.35), 135 - i * 2, 1, 2);
    fish(ctx, s, [[30, 220, 104, 14, '#e8952f'], [60, 240, 118, 10, '#c9d0d6'], [40, 200, 128, 8, '#e8952f'], [100, 230, 110, 18, '#f2c14e']]);
  },
  F1(ctx, s, at) { if (at === 'front') mist(ctx, s, 72, 96, 256); },
  F2(ctx, s, at) { if (at === 'front') mist(ctx, s, 72, 0, 256); },
  F3(ctx, s, at) { if (at === 'front') mist(ctx, s, 120, 64, 256); },
  G1(ctx, s, at, R) { // the counter on the survey desk ticks, out of reach, from the very first visit
    if (at !== 'back' || ((s.bits >>> objectOfKind(R.n, '8')) & 1)) return;
    const k = Math.floor(s.t * 9);
    if (rnd(k, 5) < 0.45) { f(ctx, '#9dffb0', 173, 19, 1, 1); f(ctx, '#f6e7b8', 170 + (k % 3), 11 - (k % 2), 1, 2); f(ctx, '#f6e7b8', 176 - (k % 2), 12, 1, 2); }
  },
  G2(ctx, s, at) { if (at === 'glow') lamps(ctx, s, [[14, 32], [14, 80], [14, 104], [240, 56], [240, 100]]); },
  G3(ctx, s, at) {
    if (at === 'back') { const k = hum(s.t); for (let y = 48; y < 144; y += 4) f(ctx, `rgba(98, 240, 255, ${(0.03 + ((y - 48) / 96) * 0.13) * (0.7 + 0.3 * k)})`, 232, y, 16, 4); } // (the Atom's glow, up its shaft)
    else if (at === 'glow') lamps(ctx, s, [[10, 24]]);
  },
  G4(ctx, s, at) {
    const k = hum(s.t);
    if (at === 'back') {
      // its heart behind the round window, beating slowly; the bulbs round the canopy chasing; the kettle's steam
      disc(ctx, 128, 70, 9, `rgb(${Math.round(40 + 90 * k)}, ${Math.round(150 + 100 * k)}, ${Math.round(170 + 85 * k)})`);
      disc(ctx, 128, 70, 3 + Math.round(2 * k), '#e8ffff'); f(ctx, 'rgba(255, 255, 255, 0.55)', 122, 64, 3, 1);
      for (let i = 0; i < 11; i++) f(ctx, (i + Math.floor(s.t * 2)) % 3 ? '#e8a830' : '#fff3c4', 87 + i * 8, 47, 2, 2);
      for (let i = 0; i < 3; i++) { const q = (s.t * 0.6 + i / 3) % 1; f(ctx, `rgba(238, 244, 247, ${0.5 * (1 - q)})`, 230 - Math.round(q * 4 + Math.sin(s.t * 2 + i)), 77 - Math.round(q * 14), 2, 2); }
    } else if (at === 'front') { // (it hums: a cold glow round it, a little brighter on each beat)
      const g = ctx.createRadialGradient(128, 70, 4, 128, 74, 76);
      g.addColorStop(0, `rgba(98, 240, 255, ${0.16 + 0.1 * k})`); g.addColorStop(1, 'rgba(98, 240, 255, 0)');
      ctx.fillStyle = g; ctx.fillRect(50, 0, 156, 144);
    }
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
// (a fluorescent tube under a ceiling: its fitting, the tube, a cold glow under it)
function tube(ctx, x, y) { f(ctx, '#2f3d40', x, y, 24, 2); f(ctx, '#eafff7', x + 1, y + 2, 22, 1); for (let i = 0; i < 5; i++) f(ctx, `rgba(234, 255, 247, ${0.07 - i * 0.012})`, x - i * 2, y + 3 + i * 2, 24 + i * 4, 2); }
// (a robot's shell, as the works made them — no legs, no eyes —, standing at (x, y): `col` its colour, a number)
function shell(ctx, x, y, col) {
  const c = `#${(col >>> 0).toString(16).padStart(6, '0')}`;
  f(ctx, c, x + 2, y - 10, 3, 1); f(ctx, c, x + 1, y - 9, 5, 4); f(ctx, '#1b1d2a', x + 2, y - 8, 3, 1); // (a dome, its visor dark)
  f(ctx, 'rgba(0, 0, 0, 0.35)', x + 2, y - 5, 3, 1); f(ctx, c, x + 1, y - 4, 5, 3); f(ctx, 'rgba(0, 0, 0, 0.35)', x + 2, y - 1, 1, 1); f(ctx, 'rgba(0, 0, 0, 0.35)', x + 4, y - 1, 1, 1);
  f(ctx, 'rgba(0, 0, 0, 0.25)', x + 5, y - 9, 1, 8); f(ctx, 'rgba(255, 255, 255, 0.35)', x + 1, y - 9, 1, 2);
}
// (a flask on a bench, its foot at (x, y))
function flask(ctx, x, y, col) { f(ctx, '#dfeeee', x + 1, y - 7, 2, 3); f(ctx, '#dfeeee', x, y - 4, 4, 4); f(ctx, col, x, y - 2, 4, 2); }
// (fish swimming to and fro on their rails by the clock — a robot near, they dart away): [x0, x1, y, speed, colour]
function fish(ctx, s, list) {
  for (const [x0, x1, y0, sp, col] of list) {
    const span = x1 - x0, u = (s.t * sp) % (2 * span);
    let x = u < span ? x0 + u : x1 - (u - span), dir = u < span ? 1 : -1;
    const y = y0 + Math.round(Math.sin(s.t + x0) * 2);
    for (const r of s.robots || []) if (Math.abs(r.x - x) < 20 && Math.abs(r.y - 6 - y) < 14) { dir = r.x < x ? 1 : -1; x += dir * (20 - Math.abs(r.x - x)); }
    x = Math.round(x);
    f(ctx, col, x - 2, y, 5, 2); f(ctx, col, x - 3 * dir, y - 1, 1, 4); f(ctx, '#1a1414', x + dir, y, 1, 1);
  }
}
// (steel shelves of glass jars, each with its seeds as coloured dots: `rows` shelves `h` apart from (x, y), `w` wide)
function jars(ctx, x, y, w, rows, seed, h = 18) {
  if (h > 8) { f(ctx, '#56616b', x - 2, y, 2, rows * h); f(ctx, '#56616b', x + w, y, 2, rows * h); }
  for (let j = 0; j < rows; j++) {
    const sy = y + (j + 1) * h - 2, jh = Math.min(h - 3, 9);
    f(ctx, '#6b7d8a', x, sy, w, 2); f(ctx, '#3a4a58', x, sy + 2, w, 1);
    for (let i = 0; i + 5 <= w; i += 6) {
      const q = rnd(seed, i, j), hh = jh - Math.floor(q * 3);
      f(ctx, '#9fc0d4', x + i, sy - hh, 5, hh); f(ctx, '#dff4ff', x + i + 1, sy - hh + 1, 3, hh - 1); f(ctx, '#56616b', x + i, sy - hh - 1, 5, 1);
      for (let d = 0; d < 3; d++) f(ctx, SEEDS[Math.floor(rnd(seed, i, j + d * 7) * 4)], x + i + 1 + d, sy - 2 - Math.floor((d * hh) / 4), 1, 1);
    }
  }
}
const SEEDS = ['#e0b84a', '#7a5a32', '#6bb04a', '#c8322b'];
// (frost on what one stands on in the cold, icicles under the ceilings — not over water)
function frost(ctx, R) {
  for (let r = 1; r < 17; r++) for (let c = 0; c < 32; c++) {
    if (!solidIn(R, c, r)) continue;
    const x = c * TS, y = r * TS, q = rnd(R.n, c, r + 70), below = R.rows[r + 1][c];
    if (!solidIn(R, c, r - 1)) { f(ctx, '#f6fbff', x + Math.floor(q * 6), y, 2, 1); if (q > 0.5) f(ctx, '#dff4ff', x + (Math.floor(q * 37) % 7), y, 1, 1); }
    if (!solidIn(R, c, r + 1) && !'~TBGP'.includes(below) && q > 0.45) { const l = 2 + (Math.floor(q * 9) % 4), ix = x + (Math.floor(q * 53) % 6); f(ctx, '#bfe5f4', ix, y + TS, 1, l); f(ctx, '#f6fbff', ix, y + TS, 1, 1); }
  }
}
// (a cold mist drifting along a floor, by the clock: wisps over the feet)
function mist(ctx, s, y0, x0, x1) {
  for (let i = 0; i < 6; i++) { const q = rnd(i, y0, 3), x = x0 + ((s.t * (4 + q * 5) + q * 300) % (x1 - x0 + 40)) - 20; f(ctx, 'rgba(246, 251, 255, 0.1)', Math.round(x), y0 - 3 - Math.round(q * 4), 14 + Math.round(q * 10), 3); }
}
// (a survey line stretched from (x0, y0) to (x1, y1), sagging a little, red and white flags along it)
function line(ctx, x0, y0, x1, y1) {
  const n = x1 - x0;
  for (let i = 0; i <= n; i++) {
    const k = i / n, y = Math.round(y0 + (y1 - y0) * k + 8 * k * (1 - k));
    f(ctx, '#c9b48a', x0 + i, y, 1, 1);
    if (i % 14 === 7) { const c = Math.floor(i / 14) % 2 ? '#f3ead2' : '#c8322b'; f(ctx, c, x0 + i, y + 1, 3, 2); f(ctx, c, x0 + i, y + 3, 1, 1); }
  }
}
// (a disc of radius r round (cx, cy))
export function disc(ctx, cx, cy, r, col) { for (let y = -r; y <= r; y++) { const w = Math.round(Math.sqrt(r * r - y * y)); f(ctx, col, cx - w, cy + y, 2 * w + 1, 1); } }
// (amber lamps on the pipes, shining over the dark too)
function lamps(ctx, s, list) { for (const [x, y] of list) { const g = 0.75 + 0.25 * Math.sin(s.t * 1.7 + x); f(ctx, `rgba(232, 149, 47, ${0.16 * g})`, x - 5, y - 5, 11, 11); f(ctx, `rgba(232, 149, 47, ${0.32 * g})`, x - 2, y - 2, 5, 5); f(ctx, '#ffc070', x - 1, y - 1, 2, 2); } }
/** The Friendly Atom's slow thrum, like a heartbeat: 0 … 1 on the shared clock — two beats, then a rest (its glow beats so; the hum's sound is still to come). */
export const hum = (t) => { const u = (((t % 1.6) + 1.6) % 1.6) / 1.6; return Math.max(Math.exp(-((u - 0.1) ** 2) / 0.004), 0.7 * Math.exp(-((u - 0.32) ** 2) / 0.004)); };
/** What lives in a room by the shared clock: `s` the scene ({ t, robots, lamps, plat (room px of the lift's top, or null) }), `at` 'back' (under the robots), 'front' (over them) or 'glow' (over the black of a dark zone: what shines). */
export function live(ctx, R, s, at) { const d = LIVE[R.id]; if (d) d(ctx, s, at, R); }
