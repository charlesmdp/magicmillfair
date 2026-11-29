// Still Humming: how the cave is drawn — one way for everything (§15.1 of the spec): a scene { room, bits, t,
// robots, … } is drawn on a 256 × 144 canvas the same way for one's own picture, for who watches it full screen
// and for the big screen by the lift, in every browser alike. Pixel art without a single image file: tiles and
// sprites made of rectangles and a small palette; the decoration seeded by (room, tile), never by chance, so that
// every browser draws the same room; text in 5 × 7 letters.
//
// What is here: the tiles of every room, plainly, each region in its colours (its full dress comes with its
// region: steps 4 to 7 of the spec); the things; what the eight work — vines, gates opened, the photocells' eyes, the
// lift's platform where it is —; what moves on the shared clock (the steam jets, the steam wall, the crusher); the
// robot — its body in its owner's colour, its hat, what it wears of the eight, its umbrella open, hanging, swimming,
// cranking —; the others, see-through, with their names; dark zones; the map of the cave.
import { AVATAR_COLORS } from '../../../../player/Character.js';
import { ROOMS, ROOM, RW, RH, OBJECTS, ROOM_PX, POSE, GEAR, movingAt, roomAtCell, THINGS, has, GC, GR, LIFT, vineTilesIn, liftBitOf, ch } from './rules.js';
import { lineWidth, wrap } from './rooms.js';
import { wall, back, front, live, glowsOf, tileDress } from './dress.js';

const TS = 8, W = ROOM_PX.w, H = ROOM_PX.h;
/** A number in [0, 1) from whole numbers: the seed of what decorates a tile (the same in every browser). */
export const rnd = (a, b = 0, c = 0) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B) ^ Math.imul((c | 0) + 0x165667B1, 0xC2B2AE35)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const mix = (a, b, t) => { const p = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)], x = p(a), y = p(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };

// ------------------------------------------------------------------------------------------------- the palettes
// Each region: its solid (rock, wall) with a light edge on top and a shadow; the far wall behind, darker and duller.
const PAL = {
  A: { solid: '#3d2a1c', hi: '#5e4129', lo: '#24180f', speck: '#5e4129', back: '#1c140e', back2: '#241a12', root: '#9c7650', rootHi: '#c49a6a', moss: '#5b8a3c', slab: '#6b4a3a' },
  A1: { solid: '#4d2f26', hi: '#7a5040', lo: '#2b1914', speck: '#6b4a3a', back: '#22150f', back2: '#2c1c14', mortar: '#6b4a3a', slab: '#6b4a3a' },
  B: { solid: '#8c8577', hi: '#b3ab98', lo: '#5a554b', speck: '#7a7466', back: '#6d6650', back2: '#3f5a4a', dado: '#3c5a48', slab: '#a8823f' },
  C: { solid: '#c9c3b0', hi: '#ece8da', lo: '#8f8a79', speck: '#b5af9b', back: '#77736a', back2: '#1f5f62', slab: '#f2c14e' },
  D: { solid: '#465454', hi: '#62746f', lo: '#2f3a3a', speck: '#3a4747', back: '#182020', back2: '#1f2a2a', slab: '#56616b' },
  E: { solid: '#b7c3c7', hi: '#e5eceb', lo: '#7d898d', speck: '#9fadb2', back: '#5f6c6d', back2: '#4f7f74', slab: '#2f3d40' },
  F: { solid: '#6fa3c4', hi: '#bfe5f4', lo: '#456b85', speck: '#8cc0dd', back: '#1b2838', back2: '#22344a', slab: '#6b7d8a' },
  G: { solid: '#56616b', hi: '#7f8a93', lo: '#363d44', speck: '#4a545d', back: '#1a1d22', back2: '#22262c', slab: '#7a7468' },
};
const paletteOf = (room) => (room.id === 'A1' ? PAL.A1 : room.id === 'G1' ? PAL.A : PAL[room.region]); // (the root shaft is earth)
/** The colours that mean one thing in every room. */
export const INK = {
  acid: '#8fe03a', bubble: '#d4ff7a', steam: '#eef4f7', spark: '#ffe45c', stripe: '#f2c14e', stripe2: '#1a1414',
  water: 'rgba(58, 124, 200, 0.55)', surface: '#9fd0ff', iron: '#5d7186', rivet: '#b8c7d6', wheel: '#a9b3bb', socket: '#c99a3a',
  eye: '#e3342c', eyeOpen: '#46d86a', soil: '#3b2a1a', rubble: '#7a7468', text: '#f6e7b8', dark: '#14101c',
};

// ------------------------------------------------------------------------------------------------- the letters
// 5 × 7, upper case: each glyph seven rows of five bits (the leftmost is 16).
const G = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], ';': [0, 12, 12, 0, 12, 4, 8],
  '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], "'": [12, 4, 8, 0, 0, 0, 0], '"': [10, 10, 10, 0, 0, 0, 0],
  '-': [0, 0, 0, 14, 0, 0, 0], '—': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '=': [0, 0, 31, 0, 31, 0, 0],
  '/': [0, 1, 2, 4, 8, 16, 0], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '&': [12, 18, 20, 8, 21, 18, 13],
  '%': [24, 25, 2, 4, 8, 19, 3], '#': [10, 10, 31, 10, 31, 10, 10], '·': [0, 0, 0, 4, 0, 0, 0], '▼': [0, 31, 31, 14, 14, 4, 0],
  '●': [0, 14, 31, 31, 31, 14, 0], '▣': [31, 17, 21, 21, 21, 17, 31], '□': [31, 17, 17, 17, 17, 17, 31], '✕': [0, 17, 10, 4, 10, 17, 0],
  '◀': [2, 6, 14, 30, 14, 6, 2], '▶': [8, 12, 14, 15, 14, 12, 8], '↑': [4, 14, 21, 4, 4, 4, 4], '↓': [4, 4, 4, 4, 21, 14, 4],
  '←': [0, 4, 8, 31, 8, 4, 0], '→': [0, 4, 2, 31, 2, 4, 0], '…': [0, 0, 0, 0, 0, 0, 21], '👏': [10, 21, 21, 31, 31, 14, 4],
  '♪': [6, 5, 5, 4, 12, 28, 8], '★': [4, 4, 31, 14, 14, 27, 17],
};
const glyph = (c) => G[c] || G[c.toUpperCase?.()] || (c === ' ' ? null : G['?']);
/** How wide a text is in 5 × 7 letters (px), at a scale (rooms.js: the screens' words are laid out with it). */
export const textWidth = lineWidth;
export { wrap };
/** Writes `s` in 5 × 7 letters, upper case, its top-left at (x, y); `align` 'left' | 'center' | 'right'; `k` its scale; `shadow` a colour drawn 1 px under. */
export function text(ctx, s, x, y, color = INK.text, { align = 'left', k = 1, shadow = null } = {}) {
  const chars = [...String(s)];
  let x0 = Math.round(align === 'center' ? x - textWidth(s, k) / 2 : align === 'right' ? x - textWidth(s, k) : x);
  const y0 = Math.round(y);
  for (const pass of shadow ? [shadow, color] : [color]) {
    ctx.fillStyle = pass;
    const dy = pass === shadow && shadow ? k : 0;
    let cx = x0;
    for (const c of chars) {
      const g = glyph(c);
      if (g) for (let r = 0; r < 7; r++) { const row = g[r]; if (!row) continue; let run = -1; for (let b = 0; b <= 5; b++) { const on = b < 5 && (row >> (4 - b)) & 1; if (on && run < 0) run = b; else if (!on && run >= 0) { ctx.fillRect(cx + run * k, y0 + dy + r * k, (b - run) * k, k); run = -1; } } }
      cx += 6 * k;
    }
  }
  return textWidth(s, k);
}
// ------------------------------------------------------------------------------------------------- the tiles
const solidAt = (rows, c, r) => { if (c < 0 || r < 0 || c >= RW || r >= RH) return true; return '#=I*vsSxhDL'.includes(rows[r][c]); };
/** Draws the still part of a room — its walls, its tiles, its things not taken — into `ctx` at (0, 0). */
function drawStill(ctx, room, bits) {
  const R = ROOMS[room], P = paletteOf(R), rows = R.rows, n = R.n;
  // the far wall: dark and dull, a little texture seeded by the tile (Shelter No. 4, Pier Road and the Glow Grotto
  // in their dress: dress.js)
  if (!wall(ctx, R)) ctx.fillStyle = P.back, ctx.fillRect(0, 0, W, H);
  if (!['B', 'C', 'D'].includes(R.region)) for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) {
    if (solidAt(rows, c, r)) continue;
    const x = c * TS, y = r * TS, q = rnd(n, c, r);
    if (R.region === 'A') {
      if (R.id === 'A1') { ctx.fillStyle = P.back2; for (let k = 0; k < 2; k++) ctx.fillRect(x + ((r + k) % 2) * 4, y + k * 4, 4, 1); ctx.fillRect(x + (r % 2) * 4, y, 1, 4); }
      else if (q < 0.35) { ctx.fillStyle = P.back2; ctx.fillRect(x + Math.floor(q * 20) % 7, y + Math.floor(q * 47) % 7, 2, 1); }
    } else if (R.region === 'B') {
      // cream concrete over a green dado (its line at the height of a robot's chest, from the floor of each storey)
      ctx.fillStyle = r % 6 >= 4 ? P.back2 : P.back; ctx.fillRect(x, y, TS, TS);
      if (r % 6 === 4) { ctx.fillStyle = P.dado; ctx.fillRect(x, y, TS, 1); }
      if (c % 4 === 0 && r % 2 === 0) { ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x, y, 1, TS); }
    } else if (R.region === 'C') {
      ctx.fillStyle = r % 9 === 3 ? P.back2 : P.back; ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(x, y + 7, TS, 1); ctx.fillRect(x + 7, y, 1, TS);
    } else if (R.region === 'E') {
      ctx.fillStyle = r % 8 === 2 ? P.back2 : P.back; ctx.fillRect(x, y, TS, TS);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, TS, 1);
    } else if (q < 0.3) { ctx.fillStyle = P.back2; ctx.fillRect(x + Math.floor(q * 33) % 6, y + Math.floor(q * 71) % 6, 2, 2); }
  }
  // the room's still decor behind its tiles (dress.js), then the tiles
  back(ctx, R, bits);
  const opened = new Set(); // (the cells of a gate opened — a hatch, a photocell door, rubble dug: its wall shows through)
  OBJECTS[room].forEach((o, k) => { if (!o.of && 'hxD'.includes(o.kind) && ((bits >>> k) & 1)) for (const [c, r] of o.cells) opened.add(r * RW + c); });
  for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) if (!opened.has(r * RW + c)) tile(ctx, R, P, rows, c, r, bits);
  // a 1 px light on what one stands on, where air is over it; a 1 px shadow to its right and under it
  for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) {
    const k = rows[r][c];
    if (!'#=*'.includes(k)) continue;
    const x = c * TS, y = r * TS;
    if (!solidAt(rows, c, r - 1)) { ctx.fillStyle = P.hi; ctx.fillRect(x, y, TS, 1); }
    if (!solidAt(rows, c + 1, r)) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x + TS, y, 1, TS); }
    if (!solidAt(rows, c, r + 1)) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x, y + TS, TS, 1); }
  }
  // what lies on the tiles (dress.js); what is still to be found (and what of the room is open, dug, grown — its bits)
  front(ctx, R, bits);
  OBJECTS[room].forEach((o, k) => { if (!o.of) object(ctx, R, o, ((bits >>> k) & 1) === 1); });
  // the vines grown (a ladder: a stem, leaves either side, seeded by the tile)
  for (const [c, r, nth] of vineTilesIn(room, bits)) {
    const x = c * TS, y = r * TS, q = rnd(n, c, r + 300);
    ctx.fillStyle = '#3f6b2a'; ctx.fillRect(x + 3 + (nth & 1), y, 2, TS);
    ctx.fillStyle = '#6bb04a'; ctx.fillRect(x + 1, y + 1 + Math.floor(q * 3), 3, 2); ctx.fillRect(x + 5, y + 5 - Math.floor(q * 3), 3, 2);
    if (q > 0.6) { ctx.fillStyle = '#e0b84a'; ctx.fillRect(x + (nth & 1 ? 6 : 1), y + 3, 1, 1); } // (a bean flower, now and then)
  }
}
/** One tile of a room, by its character. */
function tile(ctx, R, P, rows, c, r, bits) {
  const k = rows[r][c], x = c * TS, y = r * TS, n = R.n, q = rnd(n, c, r);
  void bits;
  if (tileDress(ctx, R, k, c, r, x, y)) return; // (a tile in its room's dress: dress.js)
  switch (k) {
    case '#': {
      ctx.fillStyle = P.solid; ctx.fillRect(x, y, TS, TS);
      if (R.id === 'A1') { // soot brick: mortar every 4 px, the joints offset
        ctx.fillStyle = P.mortar; ctx.fillRect(x, y + 3, TS, 1); ctx.fillRect(x, y + 7, TS, 1);
        ctx.fillRect(x + (r % 2 ? 2 : 6), y, 1, 3); ctx.fillRect(x + (r % 2 ? 6 : 2), y + 4, 1, 3);
      } else if (R.region === 'A') { // earth: specks, now and then a root
        ctx.fillStyle = P.speck; ctx.fillRect(x + Math.floor(q * 7), y + Math.floor(q * 31) % 7, 1, 1); ctx.fillRect(x + Math.floor(q * 53) % 7, y + Math.floor(q * 97) % 7, 1, 1);
        if (q > 0.9) { ctx.fillStyle = P.root; ctx.fillRect(x, y + 3, TS, 1); ctx.fillRect(x + 3, y + 4, 1, 2); }
      } else if (R.region === 'B') { ctx.fillStyle = P.lo; if ((c + r * 3) % 2 === 0) ctx.fillRect(x, y + 7, TS, 1); if (c % 2 === 0) ctx.fillRect(x + 7, y, 1, TS); } // concrete: a seam every 2 tiles
      else if (R.region === 'C' || R.region === 'E') { ctx.fillStyle = P.lo; ctx.fillRect(x, y + 7, TS, 1); ctx.fillRect(x + 7, y, 1, TS); } // glazed tile: a grout grid
      else if (R.region === 'F') { ctx.fillStyle = P.hi; ctx.fillRect(x + 1 + Math.floor(q * 4), y + 5, 1, 1); ctx.fillRect(x + 2 + Math.floor(q * 4), y + 4, 1, 1); } // ice: a glint
      else { ctx.fillStyle = P.speck; ctx.fillRect(x + Math.floor(q * 6), y + Math.floor(q * 29) % 6, 2, 1); }
      break;
    }
    case '=': ctx.fillStyle = P.slab; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x, y + 5, TS, 3); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x, y + 1, TS, 1); break;
    case '-': ctx.fillStyle = '#8a6a44'; ctx.fillRect(x, y, TS, 3); ctx.fillStyle = '#b08a5a'; ctx.fillRect(x, y, TS, 1); ctx.fillStyle = '#5a4128'; ctx.fillRect(x + (c % 2 ? 1 : 5), y + 3, 1, 2); break;
    case 'H': { // a ladder: two rails and rungs (seen through: the wall behind it first)
      ctx.fillStyle = '#9a7a4e'; ctx.fillRect(x + 1, y, 1, TS); ctx.fillRect(x + 6, y, 1, TS);
      ctx.fillStyle = '#c49a6a'; ctx.fillRect(x + 1, y + 2, 6, 1); ctx.fillRect(x + 1, y + 6, 6, 1);
      break;
    }
    case 'I': // riveted iron: blue-grey girders, rivets
      ctx.fillStyle = INK.iron; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#44566a'; ctx.fillRect(x, y + 6, TS, 2);
      ctx.fillStyle = INK.rivet; ctx.fillRect(x + 1, y + 2, 1, 1); ctx.fillRect(x + 5, y + 2, 1, 1); break;
    case '*': ctx.fillStyle = INK.soil; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#5a4128'; ctx.fillRect(x + 1, y + 2, 2, 1); ctx.fillRect(x + 5, y + 5, 2, 1); ctx.fillStyle = '#6bb04a'; ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x + 6, y + 1, 1, 1); break;
    case 'x': ctx.fillStyle = INK.rubble; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#5a554b'; ctx.fillRect(x + 1, y + 1, 3, 2); ctx.fillRect(x + 4, y + 4, 3, 3); ctx.fillStyle = '#9a948a'; ctx.fillRect(x + 4, y + 1, 2, 1); break;
    case 'h': ctx.fillStyle = '#6b7178'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = INK.stripe; ctx.fillRect(x + 1, y + 1, 6, 1); ctx.fillStyle = '#3a3f45'; ctx.fillRect(x + 1, y + 4, 6, 1); ctx.fillRect(x + 3, y + 2, 2, 5); break;
    case 'D': ctx.fillStyle = '#7d868e'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#4a5157'; ctx.fillRect(x + 1, y, 1, TS); ctx.fillRect(x + 6, y, 1, TS); break;
    case '|': case 'L': ctx.fillStyle = '#3a3f45'; ctx.fillRect(x + (c % 3 === 0 ? 1 : c % 3 === 2 ? 6 : 3), y, 1, TS); break; // (the lift's track: its platform is drawn where it is, drawScene)
    case 'v': ctx.fillStyle = '#5a554b'; ctx.fillRect(x, y, TS, TS); ctx.fillStyle = '#2a2623'; for (let i = 1; i < 8; i += 2) ctx.fillRect(x + i, y + 1, 1, 6); break;
    case 's': case 'S': // a steam vent in the floor: a dark mouth in a plate striped yellow and black (what moves and hurts)
      ctx.fillStyle = '#6b7178'; ctx.fillRect(x, y, TS, TS);
      for (let i = 0; i < 8; i += 2) { ctx.fillStyle = (i / 2 + c) % 2 ? INK.stripe2 : INK.stripe; ctx.fillRect(x + i, y, 2, 2); }
      ctx.fillStyle = '#1a1414'; ctx.fillRect(x + 2, y, 4, 2); ctx.fillStyle = '#9aa3ab'; ctx.fillRect(x + 1, y + 3, 6, 1);
      break;
    case '~': case 'T': case 'B': case 'G': case 'P': break; // (water is drawn over the robots: drawScene)
    case 'a': {
      ctx.fillStyle = INK.acid; ctx.fillRect(x, y + (rows[r - 1] && rows[r - 1][c] === 'a' ? 0 : 2), TS, TS);
      ctx.fillStyle = INK.bubble; if (q < 0.5) ctx.fillRect(x + Math.floor(q * 12), y + 3 + Math.floor(q * 9) % 4, 1, 1);
      break;
    }
    case '^':
      if (R.id === 'B4') { // live coils: copper turns in a trough, crackling yellow at their tops
        ctx.fillStyle = '#2a2623'; ctx.fillRect(x, y + 6, TS, 2);
        ctx.fillStyle = '#c87a3a'; for (let i = 0; i < 8; i += 2) ctx.fillRect(x + i, y + 3, 1, 4);
        ctx.fillStyle = '#e8a860'; for (let i = 0; i < 8; i += 2) ctx.fillRect(x + i, y + 3, 1, 1);
        ctx.fillStyle = INK.spark; ctx.fillRect(x + 1 + (c % 3) * 2, y + 2, 1, 1);
      } else if (R.id === 'C3') { // the live rail on its white insulators, in the track bed
        ctx.fillStyle = '#2a241f'; ctx.fillRect(x, y, TS, TS);
        ctx.fillStyle = '#4a3a2e'; ctx.fillRect(x + 1, y + 5, 4, 3);
        ctx.fillStyle = '#efe2c0'; ctx.fillRect(x + 3, y + 5, 2, 2);
        ctx.fillStyle = '#c87a3a'; ctx.fillRect(x, y + 3, TS, 2); ctx.fillStyle = INK.spark; ctx.fillRect(x, y + 3, TS, 1);
      } else { // broken glass
        ctx.fillStyle = '#9fc6d8'; ctx.fillRect(x + 1, y + 7, 6, 1); ctx.fillStyle = '#dff4ff'; ctx.fillRect(x + 1, y + 4, 1, 3); ctx.fillRect(x + 3, y + 3, 1, 4); ctx.fillRect(x + 5, y + 5, 1, 2); ctx.fillRect(x + 6, y + 4, 1, 3);
        ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 3, y + 3, 1, 1);
      }
      break;
    case 'w': { // a wheel for the crank: a steel rim on a post, its spokes, a brass socket in its hub (not gold: a cog is a thing to take, a wheel is not)
      ctx.fillStyle = '#56616b'; ctx.fillRect(x + 3, y + 4, 2, 4);
      ctx.fillStyle = INK.wheel; ctx.fillRect(x + 2, y - 2, 4, 1); ctx.fillRect(x + 2, y + 5, 4, 1); ctx.fillRect(x, y, 1, 4); ctx.fillRect(x + 7, y, 1, 4);
      ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x + 6, y - 1, 1, 1); ctx.fillRect(x + 1, y + 4, 1, 1); ctx.fillRect(x + 6, y + 4, 1, 1);
      ctx.fillStyle = '#6b7178'; ctx.fillRect(x + 3, y - 1, 2, 6); ctx.fillRect(x + 1, y + 1, 6, 2);
      ctx.fillStyle = INK.socket; ctx.fillRect(x + 2, y, 4, 4);
      ctx.fillStyle = '#1a1414'; ctx.fillRect(x + 3, y + 1, 2, 2);
      break;
    }
    case 'c': break; // (the crusher's head moves on the shared clock: drawScene draws it where it is)
    case '!': ctx.fillStyle = '#5a4128'; ctx.fillRect(x + 3, y + 5, 1, 3); ctx.fillStyle = '#1f2b4d'; ctx.fillRect(x, y, TS, 5); ctx.fillStyle = '#f3ead2'; ctx.fillRect(x + 1, y + 1, 5, 1); ctx.fillRect(x + 1, y + 3, 4, 1); break;
    case 'C': break; // (an express cage: lit once the end is reached — drawScene draws it, from the scene's `done`)
    case 'E': // the main switch's lever: its box, its arm, its red handle up — on (one stops a pixel short of it: rules' END)
      ctx.fillStyle = '#3a3f45'; ctx.fillRect(x + 1, y + 3, 10, 5); ctx.fillStyle = '#c99a3a'; ctx.fillRect(x + 2, y + 4, 8, 1);
      ctx.fillStyle = '#9aa3ab'; ctx.fillRect(x + 4, y + 1, 1, 2); ctx.fillRect(x + 3, y - 1, 1, 2); ctx.fillRect(x + 2, y - 3, 1, 2);
      ctx.fillStyle = '#c8322b'; ctx.fillRect(x - 2, y - 2, 4, 3); ctx.fillStyle = '#ff7a6a'; ctx.fillRect(x - 2, y - 2, 2, 1);
      break;
    default: break;
  }
}
/** An object of a room, by its kind: a thing still there (or a gate shut, soil bare…) — `set`: taken, open, grown. */
function object(ctx, R, o, set) {
  const x = o.c * TS, y = o.r * TS;
  switch (o.kind) {
    case 't': case 'T': if (!set) thing(ctx, 't', x, y); break;
    case 'b': case 'B': if (!set) thing(ctx, 'b', x, y); break;
    case 'g': case 'G': if (!set) thing(ctx, 'g', x, y); break;
    case 'p': case 'P': if (!set) thing(ctx, 'p', x, y); break;
    case '?': if (!set) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 1, y + 7, 6, 1); } break; // (a hint of disturbed ground: what is buried is heard, not seen)
    case 'h': case 'x': case 'D':
      if (set) gateOpen(ctx, o);
      if (o.kind === 'D') { ctx.fillStyle = '#2a2f35'; ctx.fillRect(x + 2, y + 1, 4, 4); ctx.fillStyle = set ? INK.eyeOpen : INK.eye; ctx.fillRect(x + 3, y + 2, 2, 2); } // (the photocell's eye, in its top cell: red, green once open)
      break;
    default: if (o.kind >= '1' && o.kind <= '8' && !set) ability(ctx, +o.kind, x, y); break;
  }
}
/** What remains of a gate opened: a door or a shutter slid up into its lintel (its jambs, its lip), a floor hatch's hinges, rubble's last pebbles. */
function gateOpen(ctx, o) {
  const cs = o.cells, top = Math.min(...cs.map(([, r]) => r)), bottom = Math.max(...cs.map(([, r]) => r)), left = Math.min(...cs.map(([c]) => c)), right = Math.max(...cs.map(([c]) => c));
  if (o.kind === 'x') { ctx.fillStyle = '#5a554b'; for (const [c] of cs.filter(([, r]) => r === bottom)) { ctx.fillRect(c * TS + 1, bottom * TS + 6, 2, 2); ctx.fillRect(c * TS + 5, bottom * TS + 7, 2, 1); } return; }
  if (top === bottom && right > left || (o.kind === 'h' && top === bottom)) { // (in a floor: its hinges, the plate swung down out of sight)
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(left * TS, top * TS, 2, 3); ctx.fillRect((right + 1) * TS - 2, top * TS, 2, 3);
    ctx.fillStyle = INK.stripe; ctx.fillRect(left * TS, top * TS, 1, 1); ctx.fillRect((right + 1) * TS - 1, top * TS, 1, 1);
    return;
  }
  ctx.fillStyle = '#4a5157'; for (let r = top; r <= bottom; r++) { ctx.fillRect(left * TS, r * TS, 1, TS); ctx.fillRect((right + 1) * TS - 1, r * TS, 1, TS); } // (its jambs)
  ctx.fillStyle = '#7d868e'; ctx.fillRect(left * TS, top * TS, (right - left + 1) * TS, 2); ctx.fillStyle = '#4a5157'; ctx.fillRect(left * TS, top * TS + 2, (right - left + 1) * TS, 1); // (its lip: the door slid up into the lintel)
}
/** A small thing, in its 8 × 8 tile: a tin, a bulb, a cog, a page. */
export function thing(ctx, kind, x, y) {
  if (kind === 't') { // silver, a peach on its label
    ctx.fillStyle = '#c9d0d6'; ctx.fillRect(x + 2, y + 2, 4, 6); ctx.fillStyle = '#8a949c'; ctx.fillRect(x + 2, y + 2, 4, 1); ctx.fillRect(x + 2, y + 7, 4, 1);
    ctx.fillStyle = '#f0a050'; ctx.fillRect(x + 3, y + 4, 2, 2);
  } else if (kind === 'b') { // warm glass on a brass base
    ctx.fillStyle = 'rgba(255, 216, 138, 0.35)'; ctx.fillRect(x + 1, y, 6, 6);
    ctx.fillStyle = '#ffd88a'; ctx.fillRect(x + 2, y + 1, 4, 4); ctx.fillStyle = '#fff6d6'; ctx.fillRect(x + 3, y + 2, 1, 1);
    ctx.fillStyle = '#c99a3a'; ctx.fillRect(x + 3, y + 5, 2, 2);
  } else if (kind === 'g') { // brass, a dark hole
    ctx.fillStyle = '#c99a3a'; ctx.fillRect(x + 2, y + 2, 4, 4); ctx.fillRect(x + 3, y + 1, 2, 6); ctx.fillRect(x + 1, y + 3, 6, 2);
    ctx.fillStyle = '#3a2a10'; ctx.fillRect(x + 3, y + 3, 2, 2);
  } else if (kind === 'p') { // a page of the world before
    ctx.fillStyle = '#f3ead2'; ctx.fillRect(x + 2, y + 1, 5, 6); ctx.fillStyle = '#b8ad90'; ctx.fillRect(x + 3, y + 3, 3, 1); ctx.fillRect(x + 3, y + 5, 2, 1);
    ctx.fillStyle = '#d8cfb4'; ctx.fillRect(x + 6, y + 1, 1, 1);
  } else if (kind === 'o') { // the tin opener: a red grip, its steel shank bent up, the blade and its point
    ctx.fillStyle = '#c8322b'; ctx.fillRect(x + 1, y + 5, 3, 2); ctx.fillStyle = '#e8705a'; ctx.fillRect(x + 1, y + 5, 3, 1);
    ctx.fillStyle = '#9aa3ab'; ctx.fillRect(x + 4, y + 5, 2, 1); ctx.fillRect(x + 5, y + 3, 1, 2);
    ctx.fillStyle = '#e6ecf0'; ctx.fillRect(x + 5, y + 1, 2, 2); ctx.fillRect(x + 7, y + 2, 1, 1);
  }
}
/** One of the eight, lying where it is found (a little larger than a thing, and it shines). */
export function ability(ctx, n, x, y) {
  ctx.fillStyle = 'rgba(255, 236, 150, 0.28)'; ctx.fillRect(x - 1, y - 1, 10, 10);
  const f = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  switch (n) {
    case 1: for (let i = 0; i < 3; i++) { f('#d9a441', 1, 1 + i * 2, 6, 1); f('#7a5a1a', 1, 2 + i * 2, 6, 1); } f('#3a3d48', 2, 7, 4, 1); break; // spring legs: coils
    case 2: f('#1a1a22', 1, 1, 6, 2); f('#1a1a22', 0, 2, 8, 1); f('#c9d0d6', 4, 3, 1, 4); f('#c9d0d6', 3, 6, 1, 1); break; // the umbrella
    case 3: f('#3a3d48', 1, 3, 6, 3); f('#ffe9a6', 5, 3, 2, 3); f('#fff6d6', 6, 4, 1, 1); f('#5a4128', 0, 4, 1, 1); break; // the head lamp
    case 4: f('#8a949c', 1, 1, 2, 6); f('#8a949c', 1, 1, 5, 2); f('#c99a3a', 5, 3, 2, 2); break; // the crank
    case 5: f('#c8322b', 1, 1, 2, 6); f('#c8322b', 5, 1, 2, 6); f('#c8322b', 1, 5, 6, 2); f('#c9d0d6', 1, 1, 2, 1); f('#c9d0d6', 5, 1, 2, 1); break; // magnet hands
    case 6: f('#22262c', 1, 1, 6, 7); f('#4a545d', 2, 2, 4, 2); f('#9fd0ff', 3, 2, 2, 1); break; // the sealed casing
    case 7: f('#b08a5a', 2, 2, 4, 5); f('#8a6a44', 3, 1, 2, 1); f('#6bb04a', 3, 4, 1, 1); f('#e0b84a', 4, 5, 1, 1); break; // bean seeds
    case 8: f('#d9b84a', 1, 2, 6, 5); f('#3a3d48', 2, 3, 3, 2); f('#46d86a', 5, 3, 1, 1); f('#3a3d48', 6, 0, 1, 2); break; // the Geiger counter
    default: break;
  }
}

// ------------------------------------------------------------------------------------------- the robot, and its hat
// 8 × 12 facing right, the feet at the bottom: a round head with a dark visor and two cyan eyes, a body in its
// owner's colour, dark legs and hands; outlined in cream round a dark body, in ink round a light one, so that a black
// robot shows in the dark and a white one on the station's tiles. Letters: B body, S its shade, L its light, V the
// visor, E an eye, D legs and hands, A the antenna, and, for what it wears, K a coil, U the umbrella, M a magnet hand.
const FRAMES = {
  head: ['..LBBB..', '.LBBBBS.', '.BVVVVV.', '.BVEVEV.', '.BBBBBS.'],
  stand: ['..SBBS..', '.BBBBBS.', 'D.LBBS.D', '..BBBS..', '..D..D..', '.DD..DD.'],
  blink: null,
  run0: ['..SBBS..', '.BBBBBS.', 'D.LBBS..', '..BBBSD.', '.D...D..', 'DD....D.'],
  run1: ['..SBBS..', '.BBBBBS.', '.DLBBS..', '..BBBS..', '...DD...', '...DDD..'],
  run2: ['..SBBS..', '.BBBBBS.', '..LBBS.D', '.DBBBS..', '..D..D..', '.D....DD'],
  run3: ['..SBBS..', '.BBBBBS.', '..LBBSD.', '..BBBS..', '...DD...', '..DDD...'],
  rise: ['D.SBBS.D', '.BBBBBS.', '..LBBS..', '..BBBS..', '..DD.D..', '..D...D.'],
  fall: ['..SBBS..', 'DBBBBBSD', '..LBBS..', '..BBBS..', '.D....D.', 'D......D'],
  climb0: ['D.SBBS..', '.BBBBBSD', '..LBBS..', '..BBBS..', '..D..D..', '..D..DD.'],
  climb1: ['..SBBS.D', 'DBBBBBS.', '..LBBS..', '..BBBS..', '..D..D..', '.DD..D..'],
  swim0: ['..SBBS.D', '.BBBBBSD', '..LBBS..', '..BBBS..', '.D....D.', 'D......D'],
  swim1: ['..SBBS..', '.BBBBBS.', '.DLBBSD.', '..BBBS..', '...DD...', '...DD...'],
  reach: ['..SBBS.D', '.BBBBBSD', 'D.LBBS..', '..BBBS..', '..D..D..', '.DD..DD.'], // (a hand out to the main switch's handle, at its height)
  take: ['D.SBBS.D', 'DBBBBBSD', '..LBBS..', '..BBBS..', '..D..D..', '.DD..DD.'],
  hurt0: ['..SBBS..', 'DBBBBBS.', '..LBBS.D', '.DBBBS..', '..D..D..', '.D....D.'],
  hurt1: ['.DSBBS..', '.BBBBBSD', '..LBBS..', '..BBBS..', '.D....D.', 'D......D'],
};
const POSE_FRAMES = (pose, x, t) => {
  switch (pose) {
    case POSE.RUN: return `run${Math.floor(x / 5) & 3}`; // (its frame from x: the same on every screen)
    case POSE.RISE: return 'rise';
    case POSE.FALL: case POSE.GLIDE: return 'fall'; // (gliding: the legs hang under the umbrella)
    case POSE.CLIMB: return `climb${Math.floor(t * 6) & 1}`;
    case POSE.HANG: return 'take'; // (both hands up on the iron)
    case POSE.HANG_MOVE: return Math.floor(t * 6) & 1 ? 'take' : `climb${Math.floor(t * 3) & 1}`; // (hand over hand)
    case POSE.SWIM: return `swim${Math.floor(t * 3) & 1}`; // (a stroke: the legs kick, the hands sweep)
    case POSE.USE: return Math.floor(t * 6) & 1 ? 'take' : 'stand'; // (the crank turned, the dig, the seed)
    case POSE.TAKE: case POSE.READ: return 'take';
    case POSE.HURT: return `hurt${Math.floor(t * 12) & 1}`;
    default: return 'stand';
  }
};
/** Hats: an 8 × 5 box over the head (a brim may pass it), facing right; their letters and colours. */
const HAT = {
  1: { rows: ['........', '..RRRR..', '.RRRRRR.', '.RRRRRRPP'], c: { R: '#d8343c', P: '#a8222a' } }, // cap: a dome, a peak
  2: { rows: ['........', '...YYY..', '..YYYYY.', 'YYYYYYYY', '..rrrr..'], c: { Y: '#f2d24b', r: '#c8322b' }, y: 1 }, // straw: a yellow brim 8 wide
  3: { rows: ['....W...', '..BBBB..', '.BBBBBB.', '.WWWWWW.'], c: { B: '#3a7cc8', W: '#efe2c0' } }, // beanie: a dome, a bobble
  4: { rows: ['..KKKK..', '..KKKK..', '..KKKK..', '..rrrr..', 'KKKKKKKK'], c: { K: '#1a1a22', r: '#c8322b' }, y: 1 }, // top hat: 4 tall, a brim
  5: { rows: ['........', '...BBB..', '..BBBBB.', 'B.BBBBB.B', '.BBBBBBB.'], c: { B: '#9a6a3a' }, y: 1, w: 9 }, // cowboy: the brim turned up
  6: { rows: ['.Y..Y..Y', '.YY.Y.YY', '.YYYYYYY', '.YrYYbYY'], c: { Y: '#ffd25c', r: '#c8322b', b: '#3a7cc8' } }, // crown: gold, 3 points
  7: { rows: ['....B...', '...BB*..', '..BBBB..', '.BBBBBB.', 'BBBBBBBB'], c: { B: '#3b4fc8', '*': '#ffe45c' }, y: 1 }, // wizard: a blue cone, a star
  8: { rows: ['........', '.KK..KK.', 'KKKKWKKK', '.KKKKKK.'], c: { K: '#1a1a22', W: '#f6f2e8' } }, // pirate: a black tricorn, a white dot
  9: { rows: ['W......W', 'W.GGGG.W', '.GGGGGG.', '.GrrrrG.'], c: { G: '#8a949c', W: '#efe2c0', r: '#b08a5a' } }, // viking: a helmet, two horns
  10: { rows: ['.WWWWWW.', 'WWWWWWWW', '.WWWWWW.', '..WWWW..', '..wwww..'], c: { W: '#ffffff', w: '#d8d8d8' }, y: 1 }, // chef: a white puff
  11: { rows: ['.PP.PP..', '...Y....', '..RYGB..', '.RRGGBB.'], c: { P: '#c9d0d6', Y: '#ffd25c', R: '#d8343c', G: '#4caf50', B: '#3a7cc8' } }, // propeller: a cap, its blades
  12: { rows: ['....Y...', '...RR...', '..YYYY..', '.RRRRRR.'], c: { Y: '#ffe45c', R: '#ff5fa0' } }, // party: a striped cone
  13: { rows: ['.YYYYYY.', 'Y......Y', '.YYYYYY.', '........'], c: { Y: '#ffe45c' } }, // halo: a yellow ring over the head
  14: { rows: ['Y......Y', 'RR....GG', '.RRRGGG.', '.RRRGGG.'], c: { R: '#c8322b', G: '#4caf50', Y: '#ffd25c' } }, // jester: two points, two bells
  15: { rows: ['B.B..B.B', '.BB..BB.', '..B..B..', '........'], c: { B: '#9a6a3a' } }, // antlers
  16: { rows: ['....R....', '...RRR...', '..RYYYR..', 'RRRRRRRRRR', '.R.R.R.R.'], c: { R: '#e8952f', Y: '#c8322b' }, y: 1, w: 10 }, // sombrero: a brim 10 wide
  17: { rows: ['KKKKKKKK', '...KK..Y', '..KKKK.Y', '..KKKK..'], c: { K: '#1a1a22', Y: '#ffd25c' } }, // mortarboard: flat, a tassel
  18: { rows: ['....O...', '...WW...', '...OO...', '..WWWW..', '.OOOOOO.'], c: { O: '#ff7a1a', W: '#ffffff' }, y: 1 }, // cone: orange and white
};
/** A hat by itself (HATS: 1…18), its brim's bottom row at y, its box from x (a hat stand of the Suit Locker has one of each). */
export function hatAt(ctx, n, x, y) {
  const h = HAT[n];
  if (h) h.rows.forEach((row, j) => [...row].forEach((k, i) => { if (h.c[k]) { ctx.fillStyle = h.c[k]; ctx.fillRect(x + i - ((h.w || 8) > 8 ? 1 : 0), y - h.rows.length + 1 + j, 1, 1); } }));
}
const sprites = new Map();
/**
 * The robot drawn into a canvas of its own (cached): 14 × 22 px, the middle of its feet at (7, 19). `look`:
 * { color (a number of AVATAR_COLORS), hat (of HATS), gear (bits), frame (a key of FRAMES), face, blink }.
 */
function robotSprite(look) {
  const key = `${look.color}|${look.hat}|${look.gear}|${look.frame}|${look.face}|${look.blink ? 1 : 0}`;
  let cv = sprites.get(key);
  if (cv) return cv;
  if (sprites.size > 400) sprites.clear();
  cv = (typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(16, 24) : Object.assign(document.createElement('canvas'), { width: 16, height: 24 }));
  const c = cv.getContext('2d'), body = hex(AVATAR_COLORS[look.color] ?? AVATAR_COLORS[0]), shade = mix(body, '#000000', 0.3), light = mix(body, '#ffffff', 0.35);
  const lum = (() => { const v = AVATAR_COLORS[look.color] ?? 0, r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255; return 0.299 * r + 0.587 * g + 0.114 * b; })();
  const outline = lum < 90 ? '#f6e7b8' : '#14101c';
  const colour = { B: body, S: shade, L: light, V: '#1b1d2a', E: look.blink ? '#1b1d2a' : '#9ff3ff', D: '#3a3d48', A: '#3a3d48', K: '#d9a441', M: '#c8322b' };
  const rows = [...FRAMES.head, ...(FRAMES[look.frame] || FRAMES.stand)];
  // what it wears of the eight (§5): coils on the legs, a lamp on the head, the umbrella on the back, a crank at the
  // belt, a rubber rim, horseshoe hands, a seed pouch, a box with a green dot on the chest
  const g = look.gear || 0, px = [];
  rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') px.push([x, y, (g & GEAR.magnets) && k === 'D' && y >= 6 && y <= 8 ? 'M' : (g & GEAR.springs) && k === 'D' && y >= 9 ? 'K' : k]); }));
  const extra = [];
  extra.push([3, -2, 'A'], [3, -1, 'A']); // the antenna
  if (g & GEAR.lamp) extra.push([6, 1, '#ffe9a6']);
  if (g & GEAR.umbrella) extra.push([0, 5, '#1a1a22'], [0, 6, '#1a1a22'], [0, 7, '#1a1a22']);
  if (g & GEAR.crank) extra.push([5, 8, '#8a949c']);
  if (g & GEAR.seeds) extra.push([1, 8, '#b08a5a']);
  if (g & GEAR.geiger) extra.push([4, 6, '#d9b84a'], [5, 6, '#46d86a']);
  // the hat, on the head (its box from 5 px over the top of the head)
  const hat = HAT[look.hat];
  if (hat) hat.rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.' && hat.c[k]) extra.push([x - ((hat.w || 8) > 8 ? 1 : 0), y - hat.rows.length + 1 + (hat.y || 0) - 1, hat.c[k]]); }));
  const all = [...px.map(([x, y, k]) => [x, y, colour[k] || k]), ...extra.map(([x, y, k]) => [x, y, colour[k] || k])];
  if (g & GEAR.casing) for (const [x, y] of px) if ((x === 1 || x === 6) && y >= 5 && y <= 8) all.push([x, y, '#22262c']);
  const ox = 4, oy = 7, X = (x) => (look.face < 0 ? 7 - x : x);
  // its outline: the silhouette, one pixel out, first
  c.fillStyle = outline;
  for (const [x, y] of all) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) c.fillRect(ox + X(x) + dx, oy + y + dy, 1, 1);
  for (const [x, y, col] of all) { c.fillStyle = col; c.fillRect(ox + X(x), oy + y, 1, 1); }
  sprites.set(key, cv);
  return cv;
}

/** The burst a hazard's kind (rules' HAZARD) makes in a room (§9): 'sparks' (water, a live rail, live coils), 'fizz' (acid), 'shards' (broken glass), 'puff' (steam — and a kind not known), 'flat' (the crusher), 'dark' (no zap: the robot backs out). */
export function burstOf(kind, room) {
  if (kind === 1) return 'fizz';
  if (kind === 2) return ['C4', 'G3'].includes(ROOMS[room]?.id) ? 'shards' : 'sparks';
  if (kind === 3) return 'sparks';
  if (kind === 5) return 'dark';
  if (kind === 7) return 'flat';
  return 'puff';
}
/** A hazard's burst round a robot frozen in it — its sprite's top-left at (x, y), the feet at (x + 8, y + 19); `k` 0 → 1 over the freeze. */
function burst(ctx, kind, x, y, k, t) {
  const cx = x + 8, cy = y + 13;
  if (kind === 'sparks') { // yellow and white sparks leaping off it, flickering
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + Math.floor(t * 20) * 0.37, d = 4 + ((i * 5 + Math.floor(t * 30)) % 7);
      ctx.fillStyle = i % 3 ? INK.spark : '#ffffff';
      ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.8), i % 2 ? 2 : 1, 1);
    }
    if (Math.floor(t * 24) & 1) { ctx.fillStyle = 'rgba(255, 228, 92, 0.35)'; ctx.fillRect(x + 3, y + 6, 10, 14); }
  } else if (kind === 'fizz') { // green bubbles fizzing up off it, its feet in the green
    ctx.fillStyle = 'rgba(143, 224, 58, 0.45)'; ctx.fillRect(x + 4, y + 13, 8, 7);
    for (let i = 0; i < 6; i++) { const q = (k * 1.4 + i / 6 + t * 0.8) % 1; ctx.fillStyle = i % 2 ? INK.bubble : INK.acid; ctx.fillRect(Math.round(cx - 5 + ((i * 7) % 11)), Math.round(y + 19 - q * 18), i % 3 ? 1 : 2, i % 3 ? 1 : 2); }
  } else if (kind === 'shards') { // slivers of glass flung out
    for (let i = 0; i < 6; i++) { const a = -0.3 - i * 0.5, d = 3 + k * 9 + (i % 3); ctx.fillStyle = i % 2 ? '#dff4ff' : '#9fc6d8'; ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(y + 17 + Math.sin(a) * d), 2, 1); ctx.fillRect(Math.round(cx - Math.cos(a) * d), Math.round(y + 17 + Math.sin(a) * d), 1, 2); }
  } else if (kind === 'puff') { // a puff of steam swelling round it
    for (let i = 0; i < 6; i++) { const a = i * 1.05, d = 3 + k * 6, r = 2 + Math.round(k * 2); ctx.fillStyle = `rgba(238, 244, 247, ${0.85 - k * 0.4})`; ctx.fillRect(Math.round(cx + Math.cos(a) * d) - r, Math.round(cy + Math.sin(a) * d * 0.8) - r, r * 2, r * 2); }
  } else if (kind === 'flat') { // flattened: three stars turn over it
    for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.fillStyle = i % 2 ? '#ffffff' : INK.spark; ctx.fillRect(Math.round(cx + Math.cos(a) * 6), Math.round(y + 12 + Math.sin(a) * 2), 1, 1); }
  }
}
/**
 * A robot in a scene: { x, y (room px: the middle of its feet, its feet), pose, face, color, hat, gear, name?,
 * alpha?, t (s, for what blinks and turns), mark? (a line over it: "▼ BOB"), say? (a line over its head), burst? (hurt:
 * what hurt it, burstOf), hurtT? (s since it was hurt) }.
 */
export function drawRobot(ctx, r) {
  const t = r.t || 0, hurt = r.pose === POSE.HURT, dark = hurt && r.burst === 'dark', flat = hurt && r.burst === 'flat';
  const frame = dark ? `run${Math.floor(r.x / 5) & 3}` : flat ? 'stand' : r.frame || POSE_FRAMES(r.pose, r.x, t), blink = r.pose === POSE.STAND && (t + (r.seed || 0)) % 3.1 < 0.12;
  if (r.pose === POSE.UP && r.up !== undefined && r.up >= 1) return;
  const cv = robotSprite({ color: r.color | 0, hat: r.hat | 0, gear: r.gear | 0, frame, face: r.face < 0 ? -1 : 1, blink });
  // (hanging, it is drawn where the rules hold it, its head against the iron's underside: what is over that line — its
  // hat, its antenna — is pressed against the girder, out of sight; its arms up beside its head, the hands on the iron)
  const hang = r.pose === POSE.HANG || r.pose === POSE.HANG_MOVE, a = r.alpha ?? 1, x = Math.round(r.x) - 8, y = Math.round(r.y) - 19 - (r.pose === POSE.UP ? Math.round((r.up || 0) * 40) : 0);
  ctx.save();
  if (hang) { ctx.beginPath(); ctx.rect(x - 4, y + 7, 24, 20); ctx.clip(); }
  ctx.globalAlpha = a * (r.pose === POSE.BACK ? 0.45 + 0.55 * (Math.floor(t * 16) & 1) : 1);
  // (the juice, drawn only: a squash for the frame it lands, a stretch for the frame it leaves the ground — about its
  // feet; under the crusher, flattened)
  const squash = flat ? 2 : r.squash;
  if (squash) { const sx = squash === 2 ? 1.5 : squash > 0 ? 1.25 : 0.8, sy = squash === 2 ? 0.34 : squash > 0 ? 0.78 : 1.2, fx = Math.round(r.x), fy = Math.round(r.y); ctx.drawImage(cv, Math.round(fx - 8 * sx), Math.round(fy - 19 * sy), Math.round(16 * sx), Math.round(24 * sy)); }
  else ctx.drawImage(cv, x, y);
  if (hurt && !dark) burst(ctx, r.burst || 'sparks', x, y, r.hurtT !== undefined ? Math.min(1, r.hurtT / 0.35) : (t * 2.5) % 1, t);
  if (r.pose === POSE.GLIDE) { // the umbrella, open over the hat, a little to the front; its handle beside the head, down to the front hand
    const f = r.face < 0 ? -1 : 1, cx = x + 8 + 2 * f, top = y - 1, hx = x + (f > 0 ? 12 : 3);
    ctx.fillStyle = '#1a1a22'; ctx.fillRect(cx - 6, top + 1, 12, 2); ctx.fillRect(cx - 4, top, 8, 1); ctx.fillRect(cx - 2, top - 1, 4, 1);
    ctx.fillStyle = '#3a3a48'; ctx.fillRect(cx - 6, top + 3, 1, 1); ctx.fillRect(cx - 2, top + 3, 1, 1); ctx.fillRect(cx + 1, top + 3, 1, 1); ctx.fillRect(cx + 5, top + 3, 1, 1);
    ctx.fillStyle = '#c9d0d6'; ctx.fillRect(hx, top + 3, 1, 10); ctx.fillStyle = '#8a949c'; ctx.fillRect(hx - f, top + 13, 1, 1); // (the shaft, its crook in the hand)
  }
  if (hang) { // both arms up beside the head to the iron (its underside: the sprite's y + 7), the horseshoe hands on it — hand over hand as it goes
    const la = r.pose === POSE.HANG_MOVE && (Math.floor(t * 6) & 1) ? 2 : 0, ra = r.pose === POSE.HANG_MOVE ? 2 - la : 0, L = r.face < 0 ? 12 : 3, Rr = r.face < 0 ? 3 : 12;
    ctx.fillStyle = '#3a3d48'; ctx.fillRect(x + L, y + 9 + la, 1, 4 - la); ctx.fillRect(x + Rr, y + 9 + ra, 1, 4 - ra);
    ctx.fillStyle = '#c8322b'; ctx.fillRect(x + L - 1, y + 7 + la, 3, 2); ctx.fillRect(x + Rr - 1, y + 7 + ra, 3, 2);
    ctx.fillStyle = '#e8e2d0'; ctx.fillRect(x + L - 1, y + 7 + la, 1, 1); ctx.fillRect(x + Rr + 1, y + 7 + ra, 1, 1);
  }
  if (r.pose === POSE.SWIM) { ctx.fillStyle = 'rgba(216, 244, 255, 0.85)'; for (let i = 0; i < 2; i++) { const k = (t * 1.3 + i * 0.5) % 1; ctx.fillRect(x + 9 + i * 2 + Math.round(Math.sin(t * 4 + i) * 1), y + 6 - Math.round(k * 10), 1, 1); } } // (bubbles)
  if (r.pose === POSE.USE) { ctx.fillStyle = INK.spark; if (Math.floor(t * 8) & 1) ctx.fillRect(x + (r.face < 0 ? 3 : 12), y + 14, 1, 1); }
  if (r.pose === POSE.READ && !r.held) { ctx.fillStyle = '#f3ead2'; ctx.fillRect(x + (r.face < 0 ? 2 : 9), y + 3, 5, 6); ctx.fillStyle = '#b8ad90'; ctx.fillRect(x + (r.face < 0 ? 3 : 10), y + 5, 3, 1); }
  if ((r.pose === POSE.TAKE || r.pose === POSE.READ) && r.held) thing(ctx, r.held, x + 4, y - 6); // (what was taken, held up: the tin opener while its card is read)
  if (r.pose === POSE.MAP) { ctx.fillStyle = '#efe2c0'; ctx.fillRect(x + 5, y - 6, 6, 4); ctx.fillStyle = '#2b8a8c'; ctx.fillRect(x + 6, y - 5, 2, 2); }
  if (r.rope) { ctx.fillStyle = '#c49a6a'; ctx.fillRect(x + 8, 0, 1, Math.max(0, y + 6)); }
  ctx.restore();
  // (a name or a mark over a robot by an edge of the room stays whole in the picture)
  const over = (s) => Math.max(1 + Math.ceil(textWidth(s) / 2), Math.min(W - 1 - Math.ceil(textWidth(s) / 2), Math.round(r.x)));
  const name = r.name ? r.name.toUpperCase().slice(0, 14) : '';
  if (name) text(ctx, name, over(name), y - 9, r.nameColor || INK.text, { align: 'center', shadow: '#000000' });
  if (r.mark) text(ctx, r.mark, over(r.mark), y - (r.name ? 18 : 9), '#ffe45c', { align: 'center', shadow: '#000000' });
  if (r.dots) text(ctx, '…', Math.round(r.x), y - 8, INK.text, { align: 'center' });
}

/** The counter's needle (§5), its top-left at (x, y): 19 × 10 px — the needle swings with its ticks, a green light where ↑ digs. `g`: rules' geigerAt, or null (silent). */
export function geigerDial(ctx, x, y, g) {
  ctx.fillStyle = 'rgba(20, 16, 12, 0.85)'; ctx.fillRect(x, y, 19, 10);
  ctx.fillStyle = '#d9b84a'; ctx.fillRect(x, y, 19, 1); ctx.fillRect(x, y + 9, 19, 1); ctx.fillRect(x, y, 1, 10); ctx.fillRect(x + 18, y, 1, 10);
  ctx.fillStyle = '#7a6a3a'; for (let i = -3; i <= 3; i++) ctx.fillRect(x + 9 + i * 2, y + 2 + Math.abs(i) * (Math.abs(i) > 2 ? 1 : 0), 1, 1);
  const a = -1.1 + 2.2 * Math.min(1, (g ? g.rate - 1 : 0) / 15), cx = x + 9, cy = y + 8;
  ctx.fillStyle = '#f6e7b8'; for (let i = 1; i <= 6; i++) ctx.fillRect(Math.round(cx + Math.sin(a) * i), Math.round(cy - Math.cos(a) * i), 1, 1);
  ctx.fillStyle = g && g.dig ? '#46d86a' : '#24382a'; ctx.fillRect(x + 15, y + 6, 2, 2);
}

/** A line over a robot's head, in a small bubble (what a gate says; a chat line; an emote). */
export function bubble(ctx, s, x, yTop, { color = '#14101c', back = '#f6e7b8', width = 34 } = {}) {
  const lines = wrap(String(s).toUpperCase(), width).slice(0, 3), w = Math.max(...lines.map((l) => textWidth(l))) + 6, h = lines.length * 8 + 4;
  let bx = Math.round(x - w / 2);
  bx = Math.max(1, Math.min(W - w - 1, bx));
  const by = Math.max(1, Math.round(yTop - h - 3));
  ctx.fillStyle = back; ctx.fillRect(bx, by, w, h); ctx.fillRect(Math.round(x) - 1, by + h, 3, 2);
  ctx.fillStyle = color; lines.forEach((l, i) => text(ctx, l, bx + 3, by + 2 + i * 8, color));
}

// ---------------------------------------------------------------------------------------------------- the scene
const still = new Map(); // `${room}:${bits}` → its canvas (the last six kept)
function stillOf(room, bits) {
  const key = `${room}:${bits}`;
  let cv = still.get(key);
  if (cv) { still.delete(key); still.set(key, cv); return cv; }
  cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
  drawStill(cv.getContext('2d'), room, bits);
  still.set(key, cv);
  while (still.size > 6) still.delete(still.keys().next().value);
  return cv;
}
let dark = null;
const C3 = ROOM.C3.n, C5 = ROOM.C5.n;
/**
 * Where the lift's platform is drawn in a room (room px of its top), or null: `lift` the world px of its top — one's
 * own run knows it; whoever watches has it from the film's headers (rules' liftOfHeads: where its bit says it rests,
 * on its way since the bit changed) —, else where its bit says it rests (C3's, mirrored in C5). `riders`: the robots
 * whose lift it is (the one watched): standing on it, its platform is under their feet, as their samples have it.
 */
function platformAt(room, bits, lift, riders) {
  if (room !== C3 && room !== C5) return null;
  const oy = ROOMS[room].cell.r * RH * TS, x0 = LIFT.x0 - ROOMS[room].cell.c * RW * TS;
  let y = lift ?? (liftBitOf(room, bits) ? LIFT.bottom : LIFT.top);
  for (const r of riders || []) if (r.x - 3 >= x0 && r.x + 3 <= x0 + LIFT.x1 - LIFT.x0 && r.y + oy > LIFT.top && r.y + oy < LIFT.bottom && (r.pose === POSE.STAND || r.pose === POSE.RUN || r.pose === POSE.USE)) y = r.y + oy;
  const ry = y - oy;
  return ry > -TS && ry < ROOM_PX.h ? { x: x0, y: ry, w: LIFT.x1 - LIFT.x0 } : null;
}
/** What moves by itself, at the shared time of the scene: a jet's steam, the steam wall, the crusher (room px). */
function moving(ctx, m, t) {
  if (m.kind === 'jet' || m.kind === 'wall') {
    const on = m.kind === 'wall' || m.on, base = m.y + m.h;
    if (!on && !m.warn) return;
    const puffs = on ? 9 : 3;
    for (let i = 0; i < puffs; i++) {
      const k = (t * (on ? 2.2 : 1.2) + i / puffs) % 1, py = base - k * (on ? m.h : 10), r = on ? 2 + Math.round(k * 2) : 1;
      const px = m.x + 4 + Math.round(Math.sin((t * 5 + i) * 1.7) * (1 + k * 2));
      ctx.fillStyle = `rgba(238, 244, 247, ${on ? 0.9 - k * 0.5 : 0.6 - k * 0.4})`;
      ctx.fillRect(px - r, Math.round(py) - r, r * 2, r * 2);
    }
    if (on) { ctx.fillStyle = 'rgba(238, 244, 247, 0.35)'; ctx.fillRect(m.x + 1, m.y, 6, m.h); }
  } else if (m.kind === 'crusher') {
    // its rod from the ceiling, its head striped yellow and black
    ctx.fillStyle = '#56616b'; ctx.fillRect(m.x + 6, 0, 4, Math.max(0, Math.round(m.y)));
    ctx.fillStyle = '#7f8a93'; ctx.fillRect(m.x + 7, 0, 1, Math.max(0, Math.round(m.y)));
    const y = Math.round(m.y);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { ctx.fillStyle = (i + j) % 2 ? INK.stripe2 : INK.stripe; ctx.fillRect(m.x + i * 4, y + j * 8, 4, 8); }
    ctx.fillStyle = '#2a2623'; ctx.fillRect(m.x, y + 14, 16, 2);
  }
}
// ------------------------------------------------------------------------------------------------- the water
// Water is drawn over the robots — one who swims is seen in it —: 55 % blue, a veil that darkens with the depth, light
// rays slanting down from the surface, bubbles rising, a surface of 1 px that ripples by the clock. By room: its runs
// of water [r, c0, c1, depth (rows of water over it, the room above's included)], its surface tiles [c, r] (air over them), its
// columns of water [c, top, bottom] (bubbles rise in them).
const WET = '~TBGP';
const POOLS = ROOMS.map((R) => {
  const ox = R.cell.c * RW, oy = R.cell.r * RH, wet = (c, r) => WET.includes(ch(ox + c, oy + r)), runs = [], tops = [], cols = [];
  for (let r = 0; r < RH; r++) for (let c = 0, c0 = -1; c <= RW; c++) {
    const w = c < RW && wet(c, r);
    if (w && c0 < 0) c0 = c;
    if (!w && c0 >= 0) { let d = 0; while (d < 9 && wet(c0, r - d - 1)) d++; runs.push([r, c0, c - 1, d]); c0 = -1; }
  }
  for (let c = 0; c < RW; c++) for (let r = 0; r < RH; r++) if (wet(c, r)) { let b = r; while (b + 1 < RH && wet(c, b + 1)) b++; if (!wet(c, r - 1) && !solidAt(R.rows, c, r - 1)) tops.push([c, r]); cols.push([c, r, b]); r = b; } // (a surface where air is over the water: a flooded passage has none)
  return { runs, tops, cols };
});
function water(ctx, R, t) {
  const P = POOLS[R.n];
  if (!P.runs.length) return;
  for (const [r, c0, c1, d] of P.runs) {
    const x = c0 * TS, w = (c1 - c0 + 1) * TS;
    ctx.fillStyle = INK.water; ctx.fillRect(x, r * TS, w, TS);
    if (d) { ctx.fillStyle = `rgba(31, 76, 116, ${Math.min(0.55, d * 0.08)})`; ctx.fillRect(x, r * TS, w, TS); } // (the veil, deeper down)
  }
  // light rays, in the four rows under a surface
  ctx.save(); ctx.beginPath();
  for (const [r, c0, c1, d] of P.runs) if (d < 4 && P.tops.some(([c, q]) => c >= c0 && c <= c1 && q <= r)) ctx.rect(c0 * TS, r * TS, (c1 - c0 + 1) * TS, TS);
  ctx.clip();
  for (let i = 0; i < 8; i++) { const x = ((i * 41 + t * 4) % 330) - 60; ctx.fillStyle = `rgba(111, 181, 230, ${0.1 + 0.08 * Math.sin(t * 0.7 + i)})`; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 5, 0); ctx.lineTo(x + 69, H); ctx.lineTo(x + 64, H); ctx.fill(); }
  ctx.restore();
  // bubbles, rising in one column of water in three, each on its own clock
  P.cols.forEach(([c, a, b], i) => {
    if ((i + c) % 3) return;
    const q = rnd(R.n, c, a), n = b - a + 1, k = (t * (0.25 + q * 0.3) + q) % 1;
    ctx.fillStyle = 'rgba(216, 244, 255, 0.8)'; ctx.fillRect(c * TS + 2 + Math.floor(q * 4) + Math.round(Math.sin(t * 3 + i)), Math.round((b + 1) * TS - 2 - k * (n * TS - 3)), q > 0.6 ? 2 : 1, q > 0.6 ? 2 : 1);
  });
  // the surface: a line of light, a glint running along it, a wavelet over it
  for (const [c, r] of P.tops) {
    const x = c * TS, y = r * TS, k = Math.floor(t * 5 + c * 2.7) % 9;
    ctx.fillStyle = INK.surface; ctx.fillRect(x, y, TS, 1);
    if (k < 7) { ctx.fillStyle = '#e8f8ff'; ctx.fillRect(x + k, y, 2, 1); ctx.fillStyle = 'rgba(159, 208, 255, 0.55)'; ctx.fillRect(x + ((k + 4) % 8), y - 1, 2, 1); }
  }
}
// (acid, live: a bubble swells and pops on each top tile, each on its own clock — and in a dark zone the acid glows,
// so that it shows before it hurts)
const ACID = ROOMS.map((R) => { const out = []; R.rows.forEach((row, r) => [...row].forEach((k, c) => { if (k === 'a' && R.rows[r - 1]?.[c] !== 'a') out.push([c, r]); })); return out; });
function acid(ctx, R, t, glow) {
  for (const [c, r] of ACID[R.n]) {
    const q = rnd(R.n, c, r + 50), k = (t * (0.6 + q * 0.5) + q) % 1, x = c * TS + 1 + Math.floor(q * 5), y = r * TS + 2;
    if (glow) { ctx.fillStyle = `rgba(143, 224, 58, ${0.3 + 0.15 * Math.sin(t * 2 + c)})`; ctx.fillRect(c * TS, y, TS, 2); }
    if (k < 0.8) { ctx.fillStyle = INK.bubble; ctx.fillRect(x, y - Math.round(k * 2), k > 0.5 ? 2 : 1, k > 0.5 ? 2 : 1); }
  }
}
/** The express cages of a room (`C`): a small cage of brass bars under its shaft, its lamp lit once the end is reached (`done`). */
function cages(ctx, R, done, t) {
  R.rows.forEach((row, r) => [...row].forEach((k, c) => {
    if (k !== 'C') return;
    const x = c * TS - 1, y = r * TS - 10;
    ctx.fillStyle = '#120f0c'; ctx.fillRect(x + 2, 0, 6, y); ctx.fillStyle = '#3a2f22'; ctx.fillRect(x + 1, 0, 1, y); ctx.fillRect(x + 8, 0, 1, y); // (its shaft, up into the rock)
    ctx.fillStyle = done ? 'rgba(255, 216, 138, 0.22)' : 'rgba(0, 0, 0, 0.35)'; ctx.fillRect(x, y, 10, 18);
    ctx.fillStyle = done ? '#e0b860' : '#7a6a4a'; for (let i = 0; i <= 9; i += 3) ctx.fillRect(x + i, y + 1, 1, 17);
    ctx.fillRect(x, y, 10, 2); ctx.fillRect(x, y + 17, 10, 1);
    ctx.fillStyle = done ? (Math.floor(t * 2) & 1 ? '#fff3c4' : '#ffd88a') : '#4a4030'; ctx.fillRect(x + 4, y - 2, 2, 2); // (its lamp)
    if (done) { ctx.fillStyle = 'rgba(255, 216, 138, 0.18)'; ctx.fillRect(x - 3, y - 4, 16, 6); }
  }));
}
/** What a robot's hands do (pose USE), read from where it stands — a wheel's spokes turning, earth or rubble thrown up by a dig, a shoot rising from soil: the same for whoever watches. */
function useFx(ctx, R, r, t) {
  const c = Math.floor(r.x / TS), rf = Math.round(r.y / TS);
  for (let ty = rf - 3; ty <= rf; ty++) for (let tx = c - 1; tx <= c + 1; tx++) {
    const k = R.rows[ty]?.[tx], cx = tx * TS + 4, cy = ty * TS + 4;
    if (k === 'w') { for (let i = 0; i < 2; i++) { const a = t * 7 + i * Math.PI / 2; ctx.fillStyle = '#d8dde2'; for (let d = -3; d <= 3; d++) ctx.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy - 2 + Math.sin(a) * d), 1, 1); } return; }
    if (k === '?' || k === 'x') { for (let i = 0; i < 6; i++) { const q = (t * 2.4 + i / 6) % 1, sx = (i - 2.5) * 6; ctx.fillStyle = k === 'x' ? (i % 2 ? '#b5afa4' : '#7a7468') : i % 2 ? '#9c7650' : '#6b4a2a'; ctx.fillRect(Math.round(cx + sx * q), Math.round(cy - 4 - 34 * q + 30 * q * q), 2, 2); } return; } // (earth, or rubble, thrown up in arcs)
    if (k === '*') { const h = Math.floor((t * 6) % 7); ctx.fillStyle = '#6bb04a'; ctx.fillRect(cx, cy - 4 - h, 1, h + 1); ctx.fillRect(cx - 2, cy - 4 - h, 2, 1); ctx.fillRect(cx + 1, cy - 2 - h, 2, 1); return; }
  }
}
/**
 * Draws a scene: { room, bits, t (shared s), robots: [as drawRobot], ox, oy (where the room is drawn: a slide),
 * lamps: [{ x, y }] (room px: the head lamps in the room — one's own and the others', §15.7), lift (world px of the
 * platform's top, when one knows it), riders (whoever watches: the robot whose lift it is — standing on it, the
 * platform is under its feet), done (the end reached: the express cages lit) }.
 */
export function drawScene(ctx, s) {
  const ox = Math.round(s.ox || 0), oy = Math.round(s.oy || 0);
  if (!ROOMS[s.room]) { ctx.fillStyle = INK.dark; ctx.fillRect(ox, oy, W, H); return; } // (a room the cave has not — what a forged message would say —: the dark)
  ctx.drawImage(stillOf(s.room, s.bits >>> 0), ox, oy);
  ctx.save();
  ctx.translate(ox, oy);
  // the lift's platform where it is
  const plat = platformAt(s.room, s.bits >>> 0, s.lift, s.riders);
  if (plat) {
    const y = Math.round(plat.y);
    ctx.fillStyle = '#56616b'; ctx.fillRect(plat.x, y, plat.w, TS);
    for (let i = 0; i < plat.w; i += 4) { ctx.fillStyle = (i / 4) % 2 ? INK.stripe2 : INK.stripe; ctx.fillRect(plat.x + i, y, 4, 2); }
    ctx.fillStyle = '#3a3f45'; ctx.fillRect(plat.x, y + TS - 1, plat.w, 1);
    ctx.fillStyle = '#2a2623'; ctx.fillRect(plat.x + 3, y - 10, 1, 10); ctx.fillRect(plat.x + plat.w - 4, y - 10, 1, 10); ctx.fillRect(plat.x + 3, y - 10, plat.w - 6, 1); // (its rails, a bar to hold)
  }
  // what moves by itself, by the shared clock
  for (const m of movingAt(s.room, s.t, s.bits)) moving(ctx, m, s.t);
  // a warm grating breathes: white wisps rising over its slats (its updraft lifts an open umbrella)
  const rows = ROOMS[s.room].rows;
  for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) {
    if (rows[r][c] !== 'v') continue;
    for (let i = 0; i < 3; i++) { const k = (s.t * 0.7 + i / 3 + rnd(c, r, i) * 0.3) % 1, wy = r * TS - Math.round(k * 5 * TS), wx = c * TS + 2 + Math.round(Math.sin(s.t * 3 + i * 2 + c) * 2) + i; ctx.fillStyle = `rgba(246, 251, 255, ${0.55 * (1 - k)})`; ctx.fillRect(wx, wy, 1, 3); }
  }
  // what lives in the room by the shared clock, under the robots (dress.js); the acid's bubbles; the express cages
  const R = ROOMS[s.room], life = { t: s.t, robots: s.robots, lamps: s.lamps, plat: plat ? plat.y : null, bits: s.bits >>> 0, done: !!s.done };
  live(ctx, R, life, 'back');
  acid(ctx, R, s.t, false);
  cages(ctx, R, !!s.done, s.t);
  // rubble shimmers for a robot with the counter within 6 tiles of it
  const counters = (s.robots || []).filter((r) => r.gear & GEAR.geiger);
  if (counters.length) OBJECTS[s.room].forEach((o, k) => {
    if (o.kind !== 'x' || ((s.bits >>> k) & 1)) return;
    for (const [c, r] of o.cells) if (counters.some((q) => Math.hypot(q.x - c * TS - 4, q.y - 6 - r * TS - 4) <= 6 * TS)) for (let i = 0; i < 3; i++) { const q = rnd(c, r, Math.floor(s.t * 6) + i); ctx.fillStyle = 'rgba(214, 255, 160, 0.8)'; ctx.fillRect(c * TS + Math.floor(q * 7), r * TS + Math.floor(q * 53) % 7, 1, 1); }
  });
  ctx.restore();
  ctx.save();
  ctx.translate(ox, oy);
  // the others first, see-through; one's own last
  if (R.id === 'G4') for (const r of s.robots || []) if (r.pose === POSE.USE && Math.abs(r.x - 120) < 12) r.frame = 'reach'; // (a hand out to the main switch)
  for (const r of s.robots || []) if (!r.me) drawRobot(ctx, r);
  for (const r of s.robots || []) if (r.me) drawRobot(ctx, r);
  for (const r of s.robots || []) if (r.pose === POSE.USE) useFx(ctx, R, r, s.t);
  live(ctx, R, life, 'front'); // (and over them: the falls, moths)
  water(ctx, R, s.t); // (over the robots too: one who swims is in it)
  ctx.restore();
  // dark zones: black at 92 %, but for a disc round every head lamp in the room and what glows
  if (R.dark.length) {
    dark ||= typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(W, H) : Object.assign(document.createElement('canvas'), { width: W, height: H });
    const d = dark.getContext('2d');
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = 'rgba(4, 3, 8, 0.92)';
    for (const [c0, r0, c1, r1] of R.dark) d.fillRect(c0 * TS, r0 * TS, (c1 - c0 + 1) * TS, (r1 - r0 + 1) * TS);
    d.globalCompositeOperation = 'destination-out';
    for (const l of s.lamps || []) { const g = d.createRadialGradient(l.x, l.y, 4, l.x, l.y, 48); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.7, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(l.x, l.y, 48, 0, 7); d.fill(); }
    OBJECTS[s.room].forEach((o, k) => { if (((o.kind === 'b' || o.kind === 'B') && !((s.bits >>> k) & 1)) || o.kind === 'D') { d.fillStyle = 'rgba(0,0,0,0.85)'; d.beginPath(); d.arc(o.c * TS + 4, o.r * TS + 4, o.kind === 'D' ? 4 : 6, 0, 7); d.fill(); } }); // (what glows: bulbs, a photocell's eye)
    for (const g of glowsOf(R)) { d.fillStyle = 'rgba(0,0,0,0.7)'; d.beginPath(); d.arc(g.x, g.y, g.r, 0, 7); d.fill(); } // (and fungi, a caged bulb)
    ctx.drawImage(dark, ox, oy);
  }
  // what shines, over the black too (dress.js): fungi, sparks, pipe lights — and acid in the dark
  ctx.save();
  ctx.translate(ox, oy);
  live(ctx, R, life, 'glow');
  if (R.dark.length && ACID[R.n].length) acid(ctx, R, s.t, true);
  ctx.restore();
}

// ------------------------------------------------------------------------------------------------------ the map
const REGION_INK = { A: '#9c7650', B: '#cbbd96', C: '#ece8da', D: '#7fe6d2', E: '#8fd3c1', F: '#bfe5f4', G: '#e8952f' };
const THING_INK = { t: '#c9d0d6', b: '#ffd88a', g: '#c99a3a', p: '#ffffff' };
/**
 * The gates of each room as the map shows them (§10): a hatch or a shutter, rubble, a photocell door, a steam wall (its
 * valve and the steam over it, up to the rock) — [{ k, kind, cells }], and the set of their cells (r · 32 + c).
 */
const GATES = ROOMS.map((R) => OBJECTS[R.n].flatMap((o, k) => {
  if (o.of || !'hxDS'.includes(o.kind)) return [];
  const cells = o.cells.slice();
  if (o.kind === 'S') for (let r = o.r - 1; r >= 0 && !solidAt(R.rows, o.c, r); r--) cells.push([o.c, r]);
  return [{ k, kind: o.kind, cells }];
}));
const GATE_CELLS = GATES.map((list) => new Set(list.flatMap((g) => g.cells.map(([c, r]) => r * RW + c))));
/** What each room hides, buried (the counter digs it). */
const HIDDEN = ROOMS.map((R) => THINGS.filter((t) => t.room === R.n && t.buried));
/**
 * The cave as one knows it, at one pixel per tile (its top-left at (x, y): 197 × 113 px): the rooms entered in their
 * region's colours, a room behind an exit one has seen as a dotted outline; the things seen and not taken blinking;
 * its gates red while shut — opened, a hatch, rubble or a door is gone, a steam wall's valve takes the region's colour;
 * a room visited holding the counter that still hides something buried, a small green cross in its corner, on its own
 * dark (the counter heard it); the robots blinking in their colours ({ room, x, y, color }). `p`: { rooms, seen, heard } — what one has.
 */
export function drawMap(ctx, x0, y0, p, robots = [], t = 0, { lit = -1 } = {}) {
  const seen = (n) => ((p.seen >>> n) & 1) === 1, blink = Math.floor(t * 3) & 1;
  for (let cr = 0; cr < GR; cr++) for (let cc = 0; cc < GC; cc++) {
    const n = roomAtCell(cc, cr), x = x0 + cc * (RW + 1), y = y0 + cr * (RH + 1);
    if (n < 0) continue;
    const R = ROOMS[n];
    if (seen(n)) {
      const bg = n === lit ? '#3a3220' : '#15121a';
      ctx.fillStyle = bg; ctx.fillRect(x, y, RW, RH);
      ctx.fillStyle = REGION_INK[R.region];
      for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) if ('#=I*vsSxhDL'.includes(R.rows[r][c]) && !GATE_CELLS[n].has(r * RW + c)) ctx.fillRect(x + c, y + r, 1, 1);
      for (const g of GATES[n]) {
        const open = has(p, n, g.k);
        if (open && g.kind !== 'S') continue;
        ctx.fillStyle = open ? REGION_INK[R.region] : INK.eye;
        for (const [c, r] of open ? g.cells.slice(0, 1) : g.cells) ctx.fillRect(x + c, y + r, 1, 1);
      }
      ctx.fillStyle = 'rgba(58, 124, 200, 0.8)';
      for (let r = 0; r < RH; r++) for (let c = 0; c < RW; c++) if ('~TBGP'.includes(R.rows[r][c])) ctx.fillRect(x + c, y + r, 1, 1);
      if (blink) for (const th of THINGS) if (th.room === n && !th.buried && !has(p, n, th.k) && THING_INK[th.kind]) { ctx.fillStyle = THING_INK[th.kind]; ctx.fillRect(x + th.c, y + th.r, 1, 1); }
      if ((p.heard >>> n) & 1 && HIDDEN[n].some((th) => !has(p, n, th.k))) { ctx.fillStyle = bg; ctx.fillRect(x + RW - 6, y + 1, 5, 5); ctx.fillStyle = INK.eyeOpen; ctx.fillRect(x + RW - 5, y + 3, 3, 1); ctx.fillRect(x + RW - 4, y + 2, 1, 3); }
    } else if (neighbourSeen(n, seen)) {
      ctx.fillStyle = 'rgba(246, 231, 184, 0.35)';
      for (let i = 0; i < RW; i += 2) { ctx.fillRect(x + i, y, 1, 1); ctx.fillRect(x + i, y + RH - 1, 1, 1); }
      for (let i = 0; i < RH; i += 2) { ctx.fillRect(x, y + i, 1, 1); ctx.fillRect(x + RW - 1, y + i, 1, 1); }
    }
  }
  for (const r of robots) {
    const R = ROOMS[r.room];
    if (!R || (!blink && !r.steady)) continue;
    const x = x0 + R.cell.c * (RW + 1) + Math.floor(r.x / TS), y = y0 + R.cell.r * (RH + 1) + Math.floor((r.y - 6) / TS);
    ctx.fillStyle = hex(AVATAR_COLORS[r.color] ?? 0xffffff); ctx.fillRect(x - 1, y - 1, 3, 3);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1);
  }
}
const neighbourSeen = (n, seen) => {
  const { c, r } = ROOMS[n].cell;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const m = roomAtCell(c + dx, r + dy); return m >= 0 && seen(m); });
};
/** The valley over the cave, in a strip of pixels: the mountains, the mill and its wheel, the Iris Pond, the red headframe, the plaza, the pier and its big wheel. */
export function drawSkyline(ctx, x0, y0, w, t = 0) {
  ctx.fillStyle = '#1b2440'; ctx.fillRect(x0, y0, w, 18);
  ctx.fillStyle = '#2c3a5e';
  for (let i = 0; i < w; i++) { const h = 7 + Math.round(5 * Math.sin(i * 0.07) + 3 * Math.sin(i * 0.19 + 1)); ctx.fillRect(x0 + i, y0 + 18 - h, 1, h); }
  ctx.fillStyle = '#3e5a3a'; ctx.fillRect(x0, y0 + 14, w, 4);
  const at = (f) => x0 + Math.round(f * w);
  ctx.fillStyle = '#6b4a3a'; ctx.fillRect(at(0.12), y0 + 8, 6, 6); ctx.fillStyle = '#c49a6a'; ctx.fillRect(at(0.12) + 6, y0 + 7 + (Math.floor(t * 2) & 1), 3, 3); // the mill
  ctx.fillStyle = '#3a7cc8'; ctx.fillRect(at(0.3), y0 + 14, 14, 2); // the Iris Pond
  ctx.fillStyle = '#c8322b'; ctx.fillRect(at(0.5), y0 + 6, 1, 8); ctx.fillRect(at(0.5) + 4, y0 + 6, 1, 8); ctx.fillRect(at(0.5), y0 + 6, 5, 1); ctx.fillStyle = '#ffd25c'; ctx.fillRect(at(0.5) + 2, y0 + 5, 1, 1); // the headframe
  ctx.fillStyle = '#cbbd96'; ctx.fillRect(at(0.66), y0 + 11, 10, 3); // the plaza
  ctx.fillStyle = '#8a6a44'; ctx.fillRect(at(0.8), y0 + 13, 30, 1); // the pier
  ctx.strokeStyle = '#ffd25c'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(at(0.92) + 0.5, y0 + 8.5, 5, 0, 7); ctx.stroke(); // the big wheel
}
