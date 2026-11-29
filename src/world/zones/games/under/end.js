// Still Humming: the end's pictures (§12 of the spec), drawn with rectangles as the cave is. For the one who reached
// the switch: the words in the middle of the picture, Mo's last note fluttering down from the lever, and the way up —
// the view climbs out of the cave through the rooms over the Atom (they lie one over the other, up to the Lift Foot
// under the valley path) into the night over the valley: the mountains, the Old Tree, the mill's wheel turning, the
// Iris Pond full of stars, the headframe one came down, the plaza, the pier and the big wheel, with over it a string
// of twenty bulbs, one lit for every bulb found. And for whoever rides an express cage after the end — oneself, or
// the one watched —, its ride of 4 s in the dark, the rock sliding by.
import { ROOMS, POSE, END } from './rules.js';
import { text, drawScene, drawRobot, rnd } from './draw.js';
import { disc } from './dress.js';

const W = 256, H = 144, TS = 8;
const f = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/** The column of the grid the end climbs: the rooms over the Atom, from the Lift Foot (row 0) down to it (row 5). */
const COLUMN = ROOMS.filter((R) => R.cell.c === 3).sort((a, b) => a.cell.r - b.cell.r);

/**
 * The night over the valley, its top at y0: `lit` bulbs of twenty lit over the big wheel; `t` the clock (s) — the
 * mill's wheel and the big wheel turn, the stars twinkle in the sky and in the pond.
 */
export function drawNight(ctx, t, lit, y0 = 0) {
  ctx.save();
  ctx.translate(0, Math.round(y0));
  const sky = ctx.createLinearGradient(0, 0, 0, 104);
  sky.addColorStop(0, '#060919'); sky.addColorStop(1, '#22305e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 104);
  for (let i = 0; i < 80; i++) f(ctx, `rgba(255, 248, 225, ${0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + rnd(i, 3)) + i))})`, Math.floor(rnd(i, 1) * W), Math.floor(rnd(i, 2) * 78), 1, 1);
  disc(ctx, 44, 34, 10, 'rgba(243, 234, 210, 0.1)'); disc(ctx, 44, 34, 6, '#f3ead2'); f(ctx, '#d8cfb4', 41, 32, 2, 2); f(ctx, '#d8cfb4', 45, 36, 2, 1); // (the moon)
  // the mountains, far and near; the valley's floor; the sea to the east
  for (let x = 0; x < W; x++) { const h = Math.round(30 + 11 * Math.sin(x * 0.031 + 1) + 6 * Math.sin(x * 0.093)); f(ctx, '#19223e', x, 98 - h, 1, h + 6); }
  for (let x = 0; x < W; x++) { const h = Math.round(13 + 6 * Math.sin(x * 0.052 + 3) + 3 * Math.sin(x * 0.17)); f(ctx, '#121a31', x, 102 - h, 1, h + 4); }
  f(ctx, '#0c1611', 0, 102, W, 42); f(ctx, '#0a1328', 192, 108, 64, 36); f(ctx, '#16244a', 192, 108, 64, 1);
  // the Old Tree on its knoll
  f(ctx, '#0c1611', 2, 96, 40, 8); f(ctx, '#1a1410', 19, 70, 4, 28); f(ctx, '#1a1410', 22, 80, 7, 2); disc(ctx, 21, 64, 13, '#0f2018'); disc(ctx, 11, 70, 8, '#0f2018'); disc(ctx, 31, 70, 9, '#0f2018');
  // the mill, its window lit, its wheel turning
  f(ctx, '#2a1e18', 52, 84, 18, 18); f(ctx, '#3a2a20', 50, 80, 22, 4); f(ctx, '#ffd88a', 58, 90, 3, 4);
  for (let i = 0; i < 6; i++) { const a = t * 0.8 + (i * Math.PI) / 3; for (let d = 0; d < 10; d++) f(ctx, '#5a4128', Math.round(78 + Math.cos(a) * d), Math.round(92 + Math.sin(a) * d), 1, 1); }
  // the Iris Pond, full of stars
  for (let y = -4; y <= 4; y++) { const w = Math.round(20 * Math.sqrt(1 - (y * y) / 20)); f(ctx, '#101c3a', 98 - w, 112 + y, 2 * w, 1); }
  for (let i = 0; i < 14; i++) if (Math.sin(t * 2 + i * 1.7) > -0.2) f(ctx, '#d8e4ff', 82 + Math.floor(rnd(i, 9) * 32), 109 + Math.floor(rnd(i, 8) * 7), 1, 1);
  // the headframe of Service Lift No. 3 — right over the Lift Foot's ladder, where the view came up —, its wheel, its bulbs, its cage
  for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) f(ctx, i % 4 === 3 ? '#efe2c0' : '#c8322b', 124 + s * Math.round(9 - i * 0.6), 102 - i * 2, 1, 2);
  for (const y of [94, 87]) f(ctx, '#c8322b', 124 - Math.round(9 - (102 - y) * 0.3), y, 2 * Math.round(9 - (102 - y) * 0.3) + 1, 1);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; f(ctx, '#d9a441', Math.round(124 + Math.cos(a) * 3), Math.round(79 + Math.sin(a) * 3), 1, 1); }
  f(ctx, '#efe2c0', 122, 97, 5, 5); f(ctx, '#2a2018', 123, 98, 3, 4);
  for (let i = 0; i < 5; i++) f(ctx, Math.floor(t * 3 + i) % 2 ? '#ffe9a6' : '#a88a50', 124 + (i % 2 ? 1 : -1) * Math.round(8 - i * 1.2), 99 - i * 4, 1, 1);
  // the plaza, its windows lit
  for (const [x, w, h] of [[160, 10, 12], [172, 8, 9], [182, 9, 14]]) { f(ctx, '#1e1a22', x, 102 - h, w, h); f(ctx, '#ffd88a', x + 2, 102 - h + 3, 2, 2); if (h > 10) f(ctx, '#ffd88a', x + w - 4, 102 - h + 7, 2, 2); }
  // the pier over the sea, the big wheel turning with its cabins lit, and over it the string of twenty bulbs
  f(ctx, '#2a2018', 192, 104, 64, 2); for (let x = 196; x < W; x += 9) f(ctx, '#2a2018', x, 106, 1, 6);
  const cx = 224, cy = 76, r = 22;
  f(ctx, '#2a2a36', cx - 8, cy, 2, 28); f(ctx, '#2a2a36', cx + 6, cy, 2, 28);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; f(ctx, '#4a4a5e', Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1); }
  for (let i = 0; i < 8; i++) {
    const a = t * 0.15 + (i * Math.PI) / 4;
    for (let d = 2; d < r; d += 2) f(ctx, '#3a3a4c', Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), 1, 1);
    f(ctx, i % 2 ? '#ff8a6a' : '#7fd0ff', Math.round(cx + Math.cos(a) * r) - 1, Math.round(cy + Math.sin(a) * r), 3, 2);
  }
  f(ctx, '#2a2a36', 178, 30, 1, 74); f(ctx, '#2a2a36', 252, 30, 1, 74);
  for (let i = 0; i < 20; i++) {
    const k = (i + 0.5) / 20, x = Math.round(180 + k * 70), y = Math.round(31 + 16 * k * (1 - k) * 4 * 0.7);
    f(ctx, '#3a3a48', x, y - 1, 1, 1);
    if (i < lit) { f(ctx, 'rgba(255, 233, 166, 0.25)', x - 2, y - 1, 5, 5); f(ctx, '#ffe9a6', x - 1, y, 2, 2); } else f(ctx, '#4a4a58', x - 1, y, 2, 2);
  }
  for (let x = 179; x < 252; x++) { const k = (x - 179) / 73; f(ctx, '#3a3a48', x, Math.round(30 + 16 * k * (1 - k) * 4 * 0.7), 1, 1); }
  ctx.restore();
}

/**
 * The way up (§12): `k` 0 → 1, the view climbs from the Atom up the column of rooms over it and out into the night
 * (`bits(room)`: the room as one has it); then the night holds. `t` the clock (s), `lit` the bulbs found.
 */
export function drawClimb(ctx, k, bits, t, lit) {
  const top = (1 - ease(Math.min(1, Math.max(0, k)))) * COLUMN.length * H - H; // (the view's top, px from the Lift Foot's top)
  // (each room passed as it is — its water, its dark, what moves in it on the clock —, with nobody in it)
  for (const R of COLUMN) { const y = R.cell.r * H - top; if (y > -H && y < H) drawScene(ctx, { room: R.n, bits: bits(R.n), t, robots: [], oy: y }); }
  if (top < 0) drawNight(ctx, t, lit, -H - top);
}

/** The words of the end in the middle of the picture, and Mo's note fluttering down from the lever — `E` the rules' hold.end, `lever` its handle (room px), `at` the robot (room px). */
export function drawEndWords(ctx, E, lever, at, lines) {
  if (E.t >= 2.6) {
    const a = Math.min(1, (E.t - 2.6) / 0.8);
    ctx.save(); ctx.globalAlpha = a;
    f(ctx, 'rgba(8, 6, 12, 0.78)', 0, 50, W, 26); f(ctx, '#f2c14e', 0, 50, W, 1); f(ctx, '#f2c14e', 0, 75, W, 1);
    lines.forEach((s, i) => text(ctx, s, W / 2, 55 + i * 10, '#fff3c4', { align: 'center', shadow: '#000000' }));
    ctx.restore();
  }
  const k = (E.t - 4.6) / 3;
  if (k > 0 && k < 1.2) {
    const q = Math.min(1, k), x = Math.round(lever.x + (at.x - lever.x) * q + Math.sin(E.t * 5) * 5 * (1 - q)), y = Math.round(lever.y - 4 + (at.y - 10 - lever.y + 4) * q), tilt = Math.floor(E.t * 6) & 1;
    f(ctx, '#f3ead2', x, y, tilt ? 5 : 4, tilt ? 4 : 5); f(ctx, '#b8ad90', x + 1, y + 1, 2, 1);
  }
}

/** Is a robot (its room, x room px, pose, the end reached) riding an express cage? — standing at one, its hands busy, once the end is reached: { up } (from the Atom, up; from the Lift Foot, down), or null. */
export function rideOf(room, x, pose, done) {
  if (!done || pose !== POSE.USE || !ROOMS[room]) return null;
  const R = ROOMS[room], row = R.rows.findIndex((s) => s.includes('C'));
  if (row < 0 || Math.abs(R.rows[row].indexOf('C') * TS + TS / 2 - x) > TS) return null;
  return { up: R.id === 'G4' };
}

/** The express cage's ride: 4 s in the dark, the rock of the shaft sliding by, its lamps passing; the robot in its lit cage. */
export function drawRide(ctx, t, up, robot) {
  f(ctx, '#080706', 0, 0, W, H);
  const v = (up ? 1 : -1) * t * 150;
  for (let i = 0; i < 26; i++) for (const side of [0, 1]) {
    const q = rnd(i, side, 4), y = ((((q * 400 + v) % 180) + 180) % 180) - 18, x = side ? 152 + Math.floor(q * 40) : 64 + Math.floor(rnd(i, side, 6) * 40);
    f(ctx, q > 0.5 ? '#2a221c' : '#1c1713', x, Math.round(y), 6 + Math.floor(q * 10), 3 + Math.floor(q * 4));
  }
  f(ctx, '#14100d', 104, 0, 4, H); f(ctx, '#14100d', 148, 0, 4, H); // (the shaft's guides)
  const lamp = ((((v * 0.6) % 220) + 220) % 220) - 40; // (a lamp on the shaft's wall, passing)
  f(ctx, 'rgba(232, 149, 47, 0.25)', 150, Math.round(lamp) - 6, 14, 14); f(ctx, '#ffc070', 154, Math.round(lamp), 4, 3);
  // the cage: brass bars, a roof, its lamp lit; the robot in it
  f(ctx, 'rgba(255, 216, 138, 0.12)', 108, 36, 40, 72);
  drawRobot(ctx, { ...robot, x: 128, y: 104, pose: POSE.STAND });
  for (let x = 108; x <= 148; x += 5) f(ctx, '#d9b860', x, 38, 1, 68);
  f(ctx, '#d9b860', 106, 34, 44, 4); f(ctx, '#d9b860', 106, 104, 44, 3); f(ctx, '#ffe9a6', 126, 30, 4, 4);
  f(ctx, '#2a2623', 127, 0, 1, 30); // (its cable)
  text(ctx, up ? '↑' : '↓', 200, 66, '#ffd88a', { k: 2 });
}

/** How long the way up takes (s) before the night holds, and when its words and its card come (the night is let alone a while first: the card, at its foot, covers the valley's floor). */
export const WAY_UP = { climb: 4.5, words: 5.2, card: 10 };
export { END };
