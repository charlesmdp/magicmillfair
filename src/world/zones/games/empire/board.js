// Robot Empire's map as it is painted — flat, like a page of an old atlas: a sea with its names, its shallows in
// bands round every shore, a compass rose and a galleon or two; each land in the colour of who holds it over the
// tone and the small signs of its ground (trees, dunes, ice…), a darker band of that colour inside its border; the
// mountains as rows of peaks ON the borders they shut — and nowhere else —, each range under its name; the cities,
// a flag flying over every capital; and over each land a plate that says what stands there. One looks at any part
// of it, from near or from far; what does not change from one picture to the next — all of that but the plates —
// is painted once, a little wider than the screen, and kept: dragging the map only slides that picture, and it is
// painted again when one has gone past its edge, or has stopped bringing it nearer.
//
// The first part needs no screen: the outline of each land as points, and the land under a point (`landAt`) — the
// checks read it too.
import { SIZE, FRAME, LANDS, ARCS, BESIDE, RIDGES, REGIONS } from './map.js';

const N = LANDS.length;
/** The outline of each land: rings of points (x, y, x, y…) — islands are rings of their own, lakes are rings inside. */
export const OUTLINES = LANDS.map((l) => l.rings.map((ring) => {
  const pts = [];
  for (const a of ring) {
    const arc = ARCS[a < 0 ? ~a : a], n = arc.length / 2;
    for (let k = 0; k < n; k++) { const q = a < 0 ? n - 1 - k : k, x = arc[q * 2], y = arc[q * 2 + 1]; if (pts.length && pts[pts.length - 2] === x && pts[pts.length - 1] === y) continue; pts.push(x, y); }
  }
  return pts;
}));
/** The box each land fits in: [x0, y0, x1, y1]. */
export const BOXES = OUTLINES.map((rings) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const r of rings) for (let k = 0; k < r.length; k += 2) { x0 = Math.min(x0, r[k]); x1 = Math.max(x1, r[k]); y0 = Math.min(y0, r[k + 1]); y1 = Math.max(y1, r[k + 1]); } return [x0, y0, x1, y1]; });
/** The land at a point of the map (-1: water). */
export function landAt(x, y) {
  for (let i = 0; i < N; i++) {
    const b = BOXES[i];
    if (x < b[0] || x > b[2] || y < b[1] || y > b[3]) continue;
    let inside = false;
    for (const r of OUTLINES[i]) for (let k = 0, n = r.length, j = n - 2; k < n; j = k, k += 2) { const xi = r[k], yi = r[k + 1], xj = r[j], yj = r[j + 1]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; }
    if (inside) return i;
  }
  return -1;
}
/** The land at a point, or — in the water — the one nearest within `r` (a finger is wider than a small island). */
export function landNear(x, y, r) {
  const at = landAt(x, y);
  if (at >= 0 || !(r > 0)) return at;
  const votes = new Map();
  for (const q of [0.5, 1]) for (let a = 0; a < 8; a++) { const i = landAt(x + Math.cos((a * Math.PI) / 4) * r * q, y + Math.sin((a * Math.PI) / 4) * r * q); if (i >= 0) votes.set(i, (votes.get(i) || 0) + (q < 1 ? 2 : 1)); }
  let best = -1, bv = 0;
  for (const [i, v] of votes) if (v > bv) { bv = v; best = i; }
  return best;
}
/** Where a latitude falls on the map (the projection the map was traced with: tools/empire-make.mjs). */
const miller = (lat) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * ((lat * Math.PI) / 180)));
export const yOf = (lat) => ((miller(FRAME.north) - miller(lat)) / (miller(FRAME.north) - miller(FRAME.south))) * SIZE.h;
export const xOf = (lon) => ((((lon < FRAME.west ? lon + 360 : lon) - FRAME.west) / 360) * SIZE.w);

// ------------------------------------------------------------------------------------------ colours, and small pictures
const css = (c, a = 1) => `rgba(${Math.round(Math.min(1, Math.max(0, c[0])) * 255)}, ${Math.round(Math.min(1, Math.max(0, c[1])) * 255)}, ${Math.round(Math.min(1, Math.max(0, c[2])) * 255)}, ${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** The paper of a land nobody holds, by its ground (plains, forest, hills, mountains, desert, —, ice). */
const PAPER = [[0.92, 0.88, 0.75], [0.79, 0.84, 0.66], [0.87, 0.8, 0.64], [0.8, 0.76, 0.71], [0.96, 0.88, 0.66], [0.8, 0.8, 0.7], [0.95, 0.96, 0.97]];
/** The pale washes an atlas gives its countries so that no two neighbours look alike: a land nobody holds wears one over its paper. */
const WASHES = [[1, 0.92, 0.82], [0.88, 0.96, 0.82], [0.99, 0.96, 0.76], [0.86, 0.93, 0.98], [0.99, 0.88, 0.91], [0.93, 0.89, 0.99]];
export const WASH_OF = (() => { const out = new Array(N).fill(-1); for (let i = 0; i < N; i++) { const used = new Set(LANDS[i].next.map((q) => out[q])); let c = (i * 7) % WASHES.length; for (let k = 0; k < WASHES.length && used.has(c); k++) c = (c + 1) % WASHES.length; out[i] = c; } return out; })();
/** The colour of a land held by an empire of colour `tone` — nobody's: its paper, under the wash of land `land` if it is said. */
export const landColor = (ground, tone, land = -1) => (tone ? mix(tone, PAPER[ground], ground === 6 ? 0.42 : 0.24) : land >= 0 ? mix(PAPER[ground], WASHES[WASH_OF[land]], 0.42) : PAPER[ground]);

/** A robot's head, a galleon, a wall… as small pictures (`c`: their colour, `e`: the colour of what is cut out of them). */
export const ICONS = {
  robot: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2.4v3.4" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="2.5" r="1.5" fill="${c}"/><rect x="4" y="5.6" width="16" height="11.8" rx="3.2" fill="${c}"/><rect x="1.6" y="9" width="2.4" height="5" rx="1.1" fill="${c}"/><rect x="20" y="9" width="2.4" height="5" rx="1.1" fill="${c}"/><circle cx="9" cy="10.8" r="2" fill="${e}"/><circle cx="15" cy="10.8" r="2" fill="${e}"/><rect x="8.4" y="14.2" width="7.2" height="1.5" rx="0.75" fill="${e}"/><rect x="7.4" y="18.5" width="9.2" height="3.7" rx="1.5" fill="${c}"/></svg>`,
  galleon: (c = '#fff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1.6 15.4h20.8l-2.7 5.3a1.7 1.7 0 0 1-1.5.9H5.9a1.7 1.7 0 0 1-1.5-.9z" fill="${c}"/><path d="M1.6 15.4v-3.2h4.2v3.2z" fill="${c}"/><path d="M11.3 1.8v13.6M17.4 6.4v9" stroke="${c}" stroke-width="1.5"/><path d="M12.4 3.3c3.7.7 5.4 2.6 5.7 5.2h-5.7zM10.2 4.3C7.2 5.2 5.6 7.4 5.3 10.4h4.9zM12.4 9.6h5.9c.3 1.6.2 3-.2 4.3h-5.7zM10.2 11.5H5.3c-.1.9 0 1.7.2 2.4h4.7z" fill="${c}"/><path d="M11.3 1.8l3.3.9-3.3.9z" fill="${c}"/></svg>`,
  fort: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2.5 21.5V7.5h3.4v2.7h3.2V7.5h5.8v2.7h3.2V7.5h3.4v14z" fill="${c}"/><path d="M9.8 21.5v-4.8a2.2 2.2 0 0 1 4.4 0v4.8z" fill="${e}"/></svg>`,
  coin: (c = '#f2c14e', e = '#5a3d05') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${c}"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="${e}" stroke-width="1.2" opacity="0.55"/><path d="M14.9 9.3c-.5-1-1.5-1.6-2.9-1.6-1.7 0-2.9.9-2.9 2.2 0 3 6 1.4 6 4.4 0 1.3-1.3 2.2-3.1 2.2-1.5 0-2.7-.7-3.2-1.8M12 5.8v12.4" fill="none" stroke="${e}" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  spy: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="${c}"/><circle cx="12" cy="12" r="4" fill="${e}"/><circle cx="13.3" cy="10.7" r="1.3" fill="${c}"/></svg>`,
  city: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M3 22V10l4.5-4.5L12 10V6.5l4.5-4.5L21 6.5V22z" fill="${c}" stroke="${e}" stroke-width="1.8" stroke-linejoin="round"/><path d="M6 22v-5h3v5zM14.5 12.5h3v3h-3zM14.5 7.5h3v2.5h-3z" fill="${e}"/></svg>`,
};
const banner = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" preserveAspectRatio="none">${inner}</svg>`;
/** The flag of each empire, in the order they play (30 by 20): the Russian, the French, the English, the Japanese, the American, the Brazilian, the African. */
export const FLAGS = [
  banner('<rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#2450ad"/><rect y="13.33" width="30" height="6.67" fill="#d7301f"/>'),
  banner('<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#2353a8"/><rect x="20" width="10" height="20" fill="#e53d33"/>'),
  banner('<rect width="30" height="20" fill="#fff"/><rect x="12.4" width="5.2" height="20" fill="#cf1f2e"/><rect y="7.4" width="30" height="5.2" fill="#cf1f2e"/>'),
  banner('<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#c3072f"/>'),
  banner(`<rect width="30" height="20" fill="#fff"/>${[0, 2, 4, 6, 8, 10, 12].map((k) => `<rect y="${((k * 20) / 13).toFixed(2)}" width="30" height="${(20 / 13).toFixed(2)}" fill="#c8242f"/>`).join('')}<rect width="13" height="10.77" fill="#24377a"/>${[[2.4, 2.2], [6.5, 2.2], [10.6, 2.2], [4.45, 5.4], [8.55, 5.4], [2.4, 8.6], [6.5, 8.6], [10.6, 8.6]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0.85" fill="#fff"/>`).join('')}`),
  banner('<rect width="30" height="20" fill="#1f9c4b"/><path d="M15 2.6 27 10 15 17.4 3 10z" fill="#f7d417"/><circle cx="15" cy="10" r="4.5" fill="#213f93"/><path d="M10.8 9.1c3-.600 6 .2 8.3 2" fill="none" stroke="#fff" stroke-width="0.9"/>'),
  banner('<rect width="30" height="20" fill="#f7d417"/><rect width="30" height="6.67" fill="#1f9c4b"/><rect y="13.33" width="30" height="6.67" fill="#d7301f"/>'),
];
const pictureOf = (svg) => { const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; return img; };

/** Numbers that look drawn by chance and are the same every time: the grain of the paper, the peaks of a range. */
const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const tileOf = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.lineCap = 'round'; x.lineJoin = 'round'; draw(x, dice(size * 7 + draw.length)); return c; };

/** A square of small signs laid over a land, again and again, by its ground: grass, trees, humps, rock, dunes, ice. (Nothing of it crosses its edge: no seam shows.) */
function groundTiles() {
  const spots = (R, n, m = 10) => Array.from({ length: n }, () => [m + R() * (96 - 2 * m), m + R() * (96 - 2 * m), R()]);
  return [
    tileOf(96, (x, R) => { x.strokeStyle = 'rgba(104, 122, 56, 0.2)'; x.lineWidth = 1; for (const [a, b] of spots(R, 9)) { x.beginPath(); x.moveTo(a, b); x.lineTo(a - 1.5, b - 4); x.moveTo(a + 2.2, b); x.lineTo(a + 2.6, b - 4.8); x.moveTo(a + 4.4, b); x.lineTo(a + 6, b - 3.6); x.stroke(); } }),
    tileOf(96, (x, R) => { for (const [a, b, q] of spots(R, 12)) { const r = 3 + q * 1.9; x.fillStyle = 'rgba(74, 56, 32, 0.4)'; x.fillRect(a - 0.6, b + r * 0.5, 1.2, r); x.fillStyle = 'rgba(40, 98, 50, 0.46)'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.fillStyle = 'rgba(150, 196, 110, 0.4)'; x.beginPath(); x.arc(a - r * 0.3, b - r * 0.32, r * 0.48, 0, 7); x.fill(); } }),
    tileOf(96, (x, R) => { x.lineWidth = 1.3; for (const [a, b, q] of spots(R, 7, 14)) { const w = 6 + q * 4; x.strokeStyle = 'rgba(112, 78, 40, 0.34)'; x.beginPath(); x.arc(a, b, w, Math.PI * 1.12, Math.PI * 1.88); x.stroke(); x.strokeStyle = 'rgba(255, 250, 232, 0.4)'; x.beginPath(); x.arc(a, b + 1.5, w, Math.PI * 1.22, Math.PI * 1.78); x.stroke(); } }),
    tileOf(96, (x, R) => { x.lineWidth = 1.2; for (const [a, b, q] of spots(R, 8, 12)) { const s = 3.5 + q * 2.6; x.fillStyle = 'rgba(86, 72, 62, 0.14)'; x.beginPath(); x.moveTo(a, b - s * 0.6); x.lineTo(a + s, b + s * 0.6); x.lineTo(a + s * 0.15, b + s * 0.6); x.closePath(); x.fill(); x.strokeStyle = 'rgba(86, 72, 62, 0.3)'; x.beginPath(); x.moveTo(a - s, b + s * 0.6); x.lineTo(a, b - s * 0.6); x.lineTo(a + s, b + s * 0.6); x.stroke(); } }),
    tileOf(96, (x, R) => { x.strokeStyle = 'rgba(156, 108, 44, 0.3)'; x.lineWidth = 1.1; for (const [a, b] of spots(R, 6, 14)) { x.beginPath(); x.moveTo(a - 8, b); x.quadraticCurveTo(a - 3, b - 4, a + 1, b); x.quadraticCurveTo(a + 5, b + 3, a + 9, b - 1); x.stroke(); } x.fillStyle = 'rgba(156, 108, 44, 0.3)'; for (const [a, b] of spots(R, 16, 4)) x.fillRect(a, b, 1.3, 1.3); }),
    null,
    tileOf(96, (x, R) => { x.lineWidth = 1; for (const [a, b] of spots(R, 6, 10)) { x.strokeStyle = 'rgba(110, 162, 204, 0.42)'; x.beginPath(); x.moveTo(a - 5, b + 2); x.lineTo(a, b - 1); x.lineTo(a + 5, b + 1.5); x.stroke(); } x.fillStyle = 'rgba(255, 255, 255, 0.75)'; for (const [a, b] of spots(R, 14, 4)) x.fillRect(a, b, 1.6, 1.6); }),
  ];
}
/** The swell of the sea: small waves, hardly seen. */
const seaTile = () => tileOf(96, (x, R) => { x.strokeStyle = 'rgba(255, 255, 255, 0.07)'; x.lineWidth = 1.2; for (let k = 0; k < 7; k++) { const a = 10 + R() * 76, b = 8 + R() * 80; x.beginPath(); x.moveTo(a - 6, b); x.quadraticCurveTo(a - 3, b - 3, a, b); x.quadraticCurveTo(a + 3, b + 3, a + 6, b); x.stroke(); } });
/** The grain of the paper the map is printed on: specks and a few fibres, laid over all of it. */
const paperTile = () => tileOf(256, (x, R) => {
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2400; k++) { const q = R(); x.fillStyle = `rgba(112, 92, 62, ${0.02 + q * 0.055})`; x.fillRect(R() * 256, R() * 256, 1 + R() * 1.6, 1 + R() * 1.6); }
  x.lineWidth = 0.8;
  for (let k = 0; k < 46; k++) { const a = 12 + R() * 232, b = 12 + R() * 232, t = R() * 7, l = 3 + R() * 7; x.strokeStyle = `rgba(112, 92, 62, ${0.04 + R() * 0.05})`; x.beginPath(); x.moveTo(a, b); x.lineTo(a + Math.cos(t) * l, b + Math.sin(t) * l); x.stroke(); }
});

/** What is written on the sea: [name, lat, lon, 1 an ocean (seen from far) | 0 a sea (seen from near)]. */
const WATERS = [
  ['Atlantic Ocean', 31, -44, 1], ['South Atlantic', -27, -16, 1], ['Pacific Ocean', 6, -134, 1], ['Pacific Ocean', 24, 163, 1], ['Indian Ocean', -27, 80, 1], ['Arctic Ocean', 75.4, -6, 1], ['Southern Ocean', -53.5, 62, 1],
  ['Mediterranean Sea', 34.4, 18.6, 0], ['Caribbean Sea', 15, -75.5, 0], ['Gulf of Mexico', 25, -90.5, 0], ['Hudson Bay', 59.8, -85.6, 0], ['North Sea', 56.2, 3.2, 0], ['Black Sea', 43.3, 34.4, 0], ['Norwegian Sea', 67.5, 3, 0],
  ['Arabian Sea', 15, 63.5, 0], ['Bay of Bengal', 14, 88.6, 0], ['South China Sea', 13.5, 114.6, 0], ['Sea of Japan', 40, 134.6, 0], ['Coral Sea', -16.5, 153.5, 0], ['Tasman Sea', -39, 160.6, 0], ['Gulf of Guinea', 1.2, 3, 0],
];

// ------------------------------------------------------------------------------------------ the painter
/**
 * The painter of the map on `canvas`. `tones`: the colour of each empire ([r, g, b], 0 to 1).
 *   b.resize(w, h, dpr)        the size of the picture (CSS pixels), and how fine it is
 *   b.k, b.cx, b.cy            the view: pixels a length of the map, and the point of the map in the middle
 *   b.fitAll() · b.focus(i, k) · b.pan(dx, dy) · b.zoomAt(sx, sy, factor) · b.toMap(sx, sy) · b.toScreen(x, y)
 *   b.pad = { l, r, t, b }     what of the picture lies under the bars and the card (pixels): what one looks at is
 *                              kept clear of it; b.reveal(x, y) brings a point of the map out from under them
 *   b.paint(model, time)       paints: model = { plans ([{ a, b, sea, tone, n, ships, foe }]: one's orders, which wait),
 *                              owner(i) → empire or -1, plate(i) → { n, ships, fort, dim, mine } |
 *                              null, sel, hover, targets (Map land → 'own' | 'foe': a few lands, a line runs round
 *                              each), coasts (a Set of lands, or null: the shores galleons may sail to), rings (a
 *                              Set of lands: the cities where one's money may be spent now), pops ([{ i, at, text,
 *                              tone, burst, big, dy }]: what rises from a land where something just happened), flashes
 *                              ([{ i, at, tone }]), arrows ([{ a, b, at, sea, tone }]) } — and says whether something
 *                              still moves
 *   b.stale = true             the lands have changed hands: what was kept of them is painted again
 */
export function makeBoard(canvas, tones) {
  const ctx = canvas.getContext('2d'), base = document.createElement('canvas'), landCtx = base.getContext('2d'), sea = document.createElement('canvas'), seaCtx = sea.getContext('2d');
  let bx = landCtx, seaKey = ''; // (what the map's painter paints on: the kept picture — or, first, its sea; the view the sea was painted for)
  const paths = OUTLINES.map((rings) => { const p = new Path2D(); for (const r of rings) { p.moveTo(r[0], r[1]); for (let k = 2; k < r.length; k += 2) p.lineTo(r[k], r[k + 1]); p.closePath(); } return p; });
  // the arcs, sorted once: the shores, the borders within a region, those between two regions — and those a range
  // shuts, each kept as a line one may walk along: the peaks are set on it
  const pair = (a, c) => (a < c ? a * 1000 + c : c * 1000 + a), named = new Map(RIDGES.map((r) => [pair(r.a, r.b), r.name]));
  const lines = [], ridges = []; // (each arc with what it is — 0 a shore, 1 a border within a region, 2 between two regions, 3 one a range shuts — and the box it lies in)
  ARCS.forEach((arc, a) => {
    const l = BESIDE[a * 2], r = BESIDE[a * 2 + 1], name = l >= 0 && r >= 0 ? named.get(pair(l, r)) : undefined;
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < arc.length; k += 2) { if (arc[k] < box[0]) box[0] = arc[k]; if (arc[k] > box[2]) box[2] = arc[k]; if (arc[k + 1] < box[1]) box[1] = arc[k + 1]; if (arc[k + 1] > box[3]) box[3] = arc[k + 1]; }
    lines.push({ arc, box, kind: l < 0 || r < 0 ? 0 : name ? 3 : LANDS[l].region !== LANDS[r].region ? 2 : 1 });
    if (name) { const far = [0]; for (let k = 2; k < arc.length; k += 2) far.push(far[far.length - 1] + Math.hypot(arc[k] - arc[k - 2], arc[k + 1] - arc[k - 1])); ridges.push({ arc, far, total: far[far.length - 1], name, id: a }); }
  });
  // What is painted along the arcs is the dearest thing of the map, and a line is paid for whole even when one sees a
  // corner of it: so the lines are made of the arcs one sees, for the view they are asked for (kept while it lasts —
  // lands change hands far more often than one moves). The shallows and the shadow of the lands, wide and soft, are
  // painted at half the size on a canvas of their own, along a shore that leaves out the points too near one another
  // to tell from where one looks; so is the band that runs inside every border. And all of that, with the rest of
  // the sea, does not change when a land changes hands: it is painted when the view changes, and laid over the
  // lands (the band) or slid under them (the sea) each time they are painted again.
  const soft = document.createElement('canvas'), sx = soft.getContext('2d'), rim = document.createElement('canvas'), rx = rim.getContext('2d');
  let seenLines = null, seenKey = '';
  /** The arcs within (x0, y0)–(x1, y1), `px` the length of a pixel there: [shore, inner, outer, ridge, the shore for the shallows, the shore for the shadow, all of them as one line for the band inside the borders]. */
  const linesFor = (x0, y0, x1, y1, px) => {
    const key = `${x0} ${y0} ${x1} ${y1} ${px}`;
    if (seenLines && seenKey === key) return seenLines;
    const out = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()], m = 44 * px, light = [[out[4], (2.4 * px) ** 2, true], [out[5], (0.9 * px) ** 2, true], [out[6], (0.9 * px) ** 2, false]];
    for (const { arc, box, kind } of lines) {
      if (box[2] < x0 - m || box[0] > x1 + m || box[3] < y0 - m || box[1] > y1 + m) continue;
      const n = arc.length, path = out[kind];
      path.moveTo(arc[0], arc[1]);
      for (let k = 2; k < n; k += 2) path.lineTo(arc[k], arc[k + 1]);
      for (const [q, t2, shores] of light) {
        if (shores && kind) continue;
        let lx = arc[0], ly = arc[1];
        q.moveTo(lx, ly);
        for (let k = 2; k < n - 2; k += 2) { const dx = arc[k] - lx, dy = arc[k + 1] - ly; if (dx * dx + dy * dy < t2) continue; lx = arc[k]; ly = arc[k + 1]; q.lineTo(lx, ly); }
        q.lineTo(arc[n - 2], arc[n - 1]); // (each arc still ends where the next begins)
      }
    }
    seenLines = out; seenKey = key;
    return out;
  };
  /** The point at distance `d` along a ridge, and the way the ridge runs there: [x, y, dx, dy] (`from`: where to look from — the distances asked only grow). */
  const along = (rg, d, from) => { let k = from.k; while (k + 2 < rg.far.length && rg.far[k + 1] < d) k++; from.k = k; const a = rg.arc, l = rg.far[k + 1] - rg.far[k] || 1, t = (d - rg.far[k]) / l, dx = (a[k * 2 + 2] - a[k * 2]) / l, dy = (a[k * 2 + 3] - a[k * 2 + 1]) / l; return [a[k * 2] + dx * l * t, a[k * 2 + 1] + dy * l * t, dx, dy]; };
  // the name of each range is written once, along the longest border it shuts
  const rangeNames = [...new Set(ridges.map((r) => r.name))].map((name) => { const rg = ridges.filter((r) => r.name === name).sort((p, q) => q.total - p.total)[0], [x, y] = along(rg, rg.total * 0.5, { k: 0 }), [ax, ay] = along(rg, rg.total * 0.3, { k: 0 }), [cx, cy] = along(rg, rg.total * 0.7, { k: 0 }); let turn = Math.atan2(cy - ay, cx - ax); if (turn > Math.PI / 2) turn -= Math.PI; else if (turn < -Math.PI / 2) turn += Math.PI; return { name, x, y, turn, total: rg.total }; });
  // where the name of each region is written when one looks from far: over the middle of its lands (the larger weigh more)
  const hearts = REGIONS.map((_, r) => { let x = 0, y = 0, w = 0; for (const l of LANDS) { if (l.region !== r) continue; const q = l.room * l.room; x += l.at[0] * q; y += l.at[1] * q; w += q; } return [x / w, y / w]; });
  const waters = WATERS.map(([name, lat, lon, ocean]) => ({ name, x: xOf(lon), y: yOf(lat), ocean })).filter((w) => landAt(w.x, w.y) < 0);
  const pattern = (tile) => (tile ? bx.createPattern(tile, 'repeat') : null);
  const grounds = groundTiles().map(pattern), swell = pattern(seaTile()), grain = pattern(paperTile());
  const icons = { robot: pictureOf(ICONS.robot('#ffffff', '#1b2430')), galleon: pictureOf(ICONS.galleon('#bfe6ff')), fort: pictureOf(ICONS.fort('#f2c14e', '#3a2a08')), city: pictureOf(ICONS.city('#fdf8ea', '#2a2016')), ship: pictureOf(ICONS.galleon('#f3ead2')) };
  const flags = FLAGS.map(pictureOf);
  const b = { k: 0.1, cx: SIZE.w / 2, cy: SIZE.h / 2, w: 1, h: 1, dpr: 1, kMin: 0.01, kMax: 0.5, stale: true, pad: { l: 0, r: 0, t: 0, b: 0 }, took: 0 };
  const MARGIN = 0.22; // (how much wider than the screen the kept picture is, on each side)
  let kept = null, mxp = 0, myp = 0, zoomK = 0, zoomAt = 0; // (the view the kept picture was painted for; its margins; the zoom that is going on)

  b.toScreen = (x, y) => [(x - b.cx) * b.k + b.w / 2, (y - b.cy) * b.k + b.h / 2];
  b.toMap = (sx, sy) => [(sx - b.w / 2) / b.k + b.cx, (sy - b.h / 2) / b.k + b.cy];
  /**
   * The view is kept on the map: one never looks at the sea beyond its edges alone — but the edge of the map may
   * always be brought out from under the bars and the card.
   */
  const hold = () => {
    b.k = Math.min(b.kMax, Math.max(b.kMin, b.k));
    const P = b.pad, hw = b.w / 2 / b.k, hh = b.h / 2 / b.k, mx = 0.3 * hw, my = 0.3 * hh;
    const x0 = hw - mx - P.l / b.k, x1 = SIZE.w - hw + mx + P.r / b.k, y0 = hh - my - P.t / b.k, y1 = SIZE.h - hh + my + P.b / b.k;
    b.cx = x0 >= x1 ? SIZE.w / 2 - (P.l - P.r) / 2 / b.k : Math.min(x1, Math.max(x0, b.cx));
    b.cy = y0 >= y1 ? SIZE.h / 2 - (P.t - P.b) / 2 / b.k : Math.min(y1, Math.max(y0, b.cy));
  };
  b.resize = (w, h, dpr = 1) => {
    b.w = Math.max(1, w); b.h = Math.max(1, h); b.dpr = dpr;
    canvas.width = Math.round(b.w * dpr); canvas.height = Math.round(b.h * dpr);
    mxp = Math.round(b.w * MARGIN); myp = Math.round(b.h * MARGIN);
    base.width = Math.round((b.w + 2 * mxp) * dpr); base.height = Math.round((b.h + 2 * myp) * dpr);
    sea.width = base.width; sea.height = base.height; seaKey = '';
    soft.width = rim.width = Math.ceil(base.width / 2); soft.height = rim.height = Math.ceil(base.height / 2);
    b.kMin = Math.min(b.w / SIZE.w, b.h / SIZE.h) * 0.97; b.kMax = Math.max(0.5, b.kMin * 4);
    hold(); kept = null;
  };
  b.fitAll = () => { b.k = b.kMin; b.cx = SIZE.w / 2 - (b.pad.l - b.pad.r) / 2 / b.k; b.cy = SIZE.h / 2 - (b.pad.t - b.pad.b) / 2 / b.k; hold(); };
  /** Looks at land `i` — from as near as `k` says (none: near enough to see its neighbours) —, in the middle of what the bars and the card leave clear. */
  b.focus = (i, k) => { b.k = Math.min(b.kMax, Math.max(b.kMin, k || Math.max(b.kMin * 1.6, Math.min(b.w - b.pad.l - b.pad.r, b.h - b.pad.t - b.pad.b) / 4600))); b.cx = LANDS[i].at[0] - (b.pad.l - b.pad.r) / 2 / b.k; b.cy = LANDS[i].at[1] - (b.pad.t - b.pad.b) / 2 / b.k; hold(); };
  /** Brings the point (x, y) of the map out from under the bars and the card, if it lies there (`m`: how far in, pixels). */
  b.reveal = (x, y, m = 46) => {
    const [sx, sy] = b.toScreen(x, y), l = b.pad.l + m, r = b.w - b.pad.r - m, t = b.pad.t + m, q = b.h - b.pad.b - m;
    const dx = l > r ? (l + r) / 2 - sx : sx < l ? l - sx : sx > r ? r - sx : 0, dy = t > q ? (t + q) / 2 - sy : sy < t ? t - sy : sy > q ? q - sy : 0;
    if (dx || dy) { b.cx -= dx / b.k; b.cy -= dy / b.k; hold(); }
    return !!(dx || dy);
  };
  b.pan = (dx, dy) => { b.cx -= dx / b.k; b.cy -= dy / b.k; hold(); };
  b.zoomAt = (sx, sy, f) => { const [mx, my] = b.toMap(sx, sy); b.k = Math.min(b.kMax, Math.max(b.kMin, b.k * f)); b.cx = mx - (sx - b.w / 2) / b.k; b.cy = my - (sy - b.h / 2) / b.k; hold(); };
  /** Is land `i` (some of it) in the picture? */
  const seen = (i) => { const q = BOXES[i], [x0, y0] = b.toMap(0, 0), [x1, y1] = b.toMap(b.w, b.h); return q[2] >= x0 && q[0] <= x1 && q[3] >= y0 && q[1] <= y1; };
  // where the galleons of a land lie at anchor: a point of its shore with open sea before it, and the way out to sea
  // from there ([x, y, ux, uy] — null: none found). Looked for once, the first time galleons are to be drawn there.
  const harbours = new Array(N);
  const harbour = (i) => {
    if (harbours[i] !== undefined) return harbours[i];
    const [cx, cy] = LANDS[i].at;
    let best = null, bv = -1;
    for (const ring of OUTLINES[i]) {
      const step = Math.max(2, Math.floor(ring.length / 80) * 2);
      for (let k = 0; k + 1 < ring.length; k += step) {
        const x = ring[k], y = ring[k + 1], d = Math.hypot(x - cx, y - cy) || 1, ux = (x - cx) / d, uy = (y - cy) / d;
        if (x + ux * 300 < 0 || x + ux * 300 > SIZE.w || y + uy * 300 < 0 || y + uy * 300 > SIZE.h) continue;
        let run = 0;
        for (const far of [60, 140, 240, 360, 500]) { if (landAt(x + ux * far, y + uy * far) >= 0) break; run++; }
        // (the most open water first; then the shore nearest the middle of the land, and the south rather than the north)
        const v = run * 10 - d / 400 + (uy > 0 ? 0.5 : 0);
        if (run >= 2 && v > bv) { bv = v; best = [x, y, ux, uy]; }
      }
    }
    return (harbours[i] = best);
  };
  const FONT = "'Avenir Next', 'Segoe UI', system-ui, sans-serif", SERIF = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
  const spaced = (text, gap = '\u200a') => text.split('').join(gap);

  /** How large the peaks are drawn (pixels): never too small to see, larger from near. */
  const peakSize = () => Math.min(23, Math.max(6.4, 122 * b.k));
  /** A peak of a range, at (x, y) on its border: `q` its size; `h`: what makes it itself (0 to 1). */
  const peak = (x, y, q, h, px) => {
    const w = q * 0.64, top = y - q * 0.8, foot = y + q * 0.34, tip = x + (h - 0.5) * q * 0.28, fold = x + q * 0.1 + (h - 0.5) * q * 0.1;
    bx.fillStyle = 'rgba(44, 30, 16, 0.2)'; bx.beginPath(); bx.ellipse(x + q * 0.2, foot, w * 1.05, q * 0.15, 0, 0, 7); bx.fill();
    bx.fillStyle = '#d5b78c'; bx.beginPath(); bx.moveTo(x - w, foot); bx.lineTo(tip, top); bx.lineTo(fold, foot); bx.closePath(); bx.fill();
    bx.fillStyle = '#8b6a48'; bx.beginPath(); bx.moveTo(tip, top); bx.lineTo(x + w, foot); bx.lineTo(fold, foot); bx.closePath(); bx.fill();
    if (q > 6.5 * px) {
      // (snow on its head: white where the sun is, blue-grey in its shade, its edge torn)
      const sl = (t) => [tip + (x - w - tip) * t, top + (foot - top) * t], sr = (t) => [tip + (x + w - tip) * t, top + (foot - top) * t], mid = (t) => [tip + (fold - tip) * t, top + (foot - top) * t];
      bx.fillStyle = '#ffffff'; bx.beginPath(); bx.moveTo(tip, top); bx.lineTo(...sl(0.4)); bx.lineTo(...mid(0.27).map((v, k) => v + (k ? 0 : -q * 0.1))); bx.lineTo(...mid(0.44)); bx.closePath(); bx.fill();
      bx.fillStyle = '#cfd9e2'; bx.beginPath(); bx.moveTo(tip, top); bx.lineTo(...mid(0.44)); bx.lineTo(...mid(0.3).map((v, k) => v + (k ? 0 : q * 0.1))); bx.lineTo(...sr(0.36)); bx.closePath(); bx.fill();
    }
    bx.strokeStyle = 'rgba(52, 34, 18, 0.8)'; bx.lineWidth = Math.max(0.8 * px, q * 0.05); bx.beginPath(); bx.moveTo(x - w, foot); bx.lineTo(tip, top); bx.lineTo(x + w, foot); bx.stroke();
    bx.strokeStyle = 'rgba(52, 34, 18, 0.35)'; bx.beginPath(); bx.moveTo(tip, top); bx.lineTo(fold, foot); bx.stroke();
  };
  /** A compass rose, of radius `r`, at (x, y). */
  const rose = (x, y, r) => {
    bx.save(); bx.translate(x, y);
    bx.strokeStyle = 'rgba(240, 232, 208, 0.5)'; bx.lineWidth = r * 0.02;
    for (const q of [1, 0.78]) { bx.beginPath(); bx.arc(0, 0, r * q, 0, 7); bx.stroke(); }
    for (let k = 0; k < 32; k++) { const a = (k * Math.PI) / 16; bx.beginPath(); bx.moveTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78); bx.lineTo(Math.cos(a) * r * (k % 2 ? 0.84 : 0.9), Math.sin(a) * r * (k % 2 ? 0.84 : 0.9)); bx.stroke(); }
    for (const [turn, len, wide] of [[Math.PI / 8, 0.5, 0.09], [Math.PI / 4, 0.66, 0.12], [0, 0.98, 0.15]]) {
      for (let k = 0; k < (turn === Math.PI / 8 ? 8 : 4); k++) {
        const a = turn + (k * Math.PI) / (turn === Math.PI / 8 ? 4 : 2) - Math.PI / 2, c = Math.cos(a), s2 = Math.sin(a), tx = c * r * len, ty = s2 * r * len, sx = -s2 * r * wide, sy = c * r * wide;
        bx.fillStyle = 'rgba(244, 236, 214, 0.8)'; bx.beginPath(); bx.moveTo(0, 0); bx.lineTo(sx, sy); bx.lineTo(tx, ty); bx.closePath(); bx.fill();
        bx.fillStyle = 'rgba(26, 48, 70, 0.72)'; bx.beginPath(); bx.moveTo(0, 0); bx.lineTo(-sx, -sy); bx.lineTo(tx, ty); bx.closePath(); bx.fill();
      }
    }
    bx.fillStyle = 'rgba(242, 193, 78, 0.95)'; bx.beginPath(); bx.arc(0, 0, r * 0.07, 0, 7); bx.fill();
    bx.fillStyle = 'rgba(244, 236, 214, 0.85)'; bx.font = `700 ${r * 0.24}px ${SERIF}`; bx.textAlign = 'center'; bx.textBaseline = 'middle'; bx.fillText('N', 0, -r * 1.17);
    bx.restore();
  };

  /** What does not move: the sea, the lands in their colours, the borders, the peaks on them — painted wider than the screen. */
  const paintBase = (model) => {
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    const s = b.k * b.dpr, W = base.width, H = base.height, px = b.dpr / s, d = b.dpr; // (px: a pixel of the screen, as a length of the map)
    const x0 = b.cx - W / 2 / s - 40, x1 = b.cx + W / 2 / s + 40, y0 = b.cy - H / 2 / s - 40, y1 = b.cy + H / 2 / s + 40; // (what of the map it shows)
    const within = (i) => { const q = BOXES[i]; return q[2] >= x0 && q[0] <= x1 && q[3] >= y0 && q[1] <= y1; };
    const toBase = (x, y) => [(x - b.cx) * s + W / 2, (y - b.cy) * s + H / 2];
    const mapSpace = () => bx.setTransform(s, 0, 0, s, W / 2 - b.cx * s, H / 2 - b.cy * s), screenSpace = () => bx.setTransform(1, 0, 0, 1, 0, 0);
    let scaled = null; try { scaled = new DOMMatrix([1 / s, 0, 0, 1 / s, 0, 0]); } catch { /* an old browser: no small signs, no grain */ }
    const lay = (pat, path) => { if (!pat || !scaled) return; pat.setTransform(scaled); bx.fillStyle = pat; if (path) bx.fill(path, 'evenodd'); else bx.fillRect(x0, y0, x1 - x0, y1 - y0); };
    const near = b.k / b.kMin; // (how near one looks: 1 the whole world)
    const [shore, inner, outer, ridge, shoal, shade, edge] = linesFor(x0, y0, x1, y1, px);
    const view = `${b.k} ${b.cx} ${b.cy} ${W} ${H} ${icons.ship.complete ? 1 : 0}`;
    if (seaKey !== view) {
      bx = seaCtx;
      // ---- the sea: deeper to the south, its swell, the lines of the atlas
      screenSpace();
      const deep = bx.createLinearGradient(0, 0, 0, H); deep.addColorStop(0, '#3d86aa'); deep.addColorStop(0.5, '#2f7099'); deep.addColorStop(1, '#255a85');
      bx.fillStyle = deep; bx.fillRect(0, 0, W, H);
      mapSpace();
      bx.lineJoin = 'round'; bx.lineCap = 'round';
      lay(swell);
      bx.strokeStyle = 'rgba(255, 255, 255, 0.08)'; bx.lineWidth = px; bx.beginPath();
      for (let lon = -150; lon <= 180; lon += 30) { const x = xOf(lon); bx.moveTo(x, 0); bx.lineTo(x, SIZE.h); }
      for (const lat of [60, 30, -30]) { const y = yOf(lat); bx.moveTo(0, y); bx.lineTo(SIZE.w, y); }
      bx.stroke();
      bx.setLineDash([6 * px, 5 * px]); bx.strokeStyle = 'rgba(255, 255, 255, 0.15)'; bx.beginPath();
      for (const lat of [23.44, 0, -23.44]) { const y = yOf(lat); bx.moveTo(0, y); bx.lineTo(SIZE.w, y); }
      bx.stroke(); bx.setLineDash([]);
      // ---- a rose of the winds in the southern ocean, and a galleon or two under sail
      rose(xOf(-124), yOf(-37), 760);
      { const size = Math.min(34, Math.max(13, 190 * b.k)) * px;
        for (const [lat, lon, flip] of [[40, -36, 1], [-9, 71, -1], [-17, -98, 1], [27, 152, -1]]) {
          const x = xOf(lon), y = yOf(lat);
          if (x < x0 || x > x1 || y < y0 || y > y1 || !icons.ship.complete) continue;
          bx.save(); bx.translate(x, y); bx.scale(flip, 1); bx.globalAlpha = 0.72; bx.drawImage(icons.ship, -size / 2, -size / 2, size, size); bx.globalAlpha = 1;
          bx.strokeStyle = 'rgba(243, 234, 210, 0.5)'; bx.lineWidth = Math.max(px, size * 0.045);
          for (const q of [0.62, 0.86]) { bx.beginPath(); bx.moveTo(-size * q, size * 0.46); bx.quadraticCurveTo(-size * q * 0.5, size * 0.38, 0, size * 0.48); bx.quadraticCurveTo(size * q * 0.5, size * 0.58, size * q, size * 0.46); bx.stroke(); }
          bx.restore();
        } }
      // ---- its names: the oceans seen from far, the seas from near
      screenSpace();
      bx.textAlign = 'center'; bx.textBaseline = 'middle';
      for (const w of waters) {
        if (w.x < x0 || w.x > x1 || w.y < y0 || w.y > y1 || (!w.ocean && near < 2.1)) continue;
        const [tx, ty] = toBase(w.x, w.y), size = w.ocean ? Math.min(34, Math.max(11, 300 * b.k)) * d : Math.min(15, Math.max(10, 86 * b.k)) * d;
        bx.font = `italic ${w.ocean ? 600 : 500} ${size}px ${SERIF}`; bx.fillStyle = w.ocean ? 'rgba(226, 240, 247, 0.42)' : 'rgba(226, 240, 247, 0.6)';
        bx.fillText(w.ocean ? spaced(w.name.toUpperCase(), '\u2009') : w.name, tx, ty);
      }
      // ---- the shallows: bands of paler water round every shore, as the old charts have them — and, the lands standing
      // a little over the water, their shadow on it, to the south-east (both on the small canvas, laid here in one go)
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, soft.width, soft.height);
      sx.setTransform(s / 2, 0, 0, s / 2, (W / 2 - b.cx * s) / 2, (H / 2 - b.cy * s) / 2);
      sx.lineJoin = 'round'; sx.lineCap = 'round';
      for (const [wide, tone] of [[36, 'rgba(126, 198, 216, 0.15)'], [26, 'rgba(142, 210, 224, 0.19)'], [17, 'rgba(166, 224, 232, 0.25)'], [8.5, 'rgba(204, 240, 243, 0.36)']]) { sx.strokeStyle = tone; sx.lineWidth = wide * px; sx.stroke(shoal); }
      sx.translate(2.6 * px, 3.4 * px); sx.strokeStyle = 'rgba(8, 26, 48, 0.36)'; sx.lineWidth = 4.4 * px; sx.stroke(shade);
      bx.drawImage(soft, 0, 0, soft.width * 2, soft.height * 2);
      // ---- kept with it, as small: a darker band inside the border of every land — what an atlas does to tell
      // countries apart. A wide, faint line and a narrower one along every border and every shore; laid over the
      // lands only where there is land, it darkens each side in that side's own colour
      rx.setTransform(1, 0, 0, 1, 0, 0); rx.clearRect(0, 0, rim.width, rim.height);
      rx.setTransform(s / 2, 0, 0, s / 2, (W / 2 - b.cx * s) / 2, (H / 2 - b.cy * s) / 2);
      rx.lineJoin = 'round'; rx.lineCap = 'round';
      { const band = Math.min(6.5, Math.max(2, 58 * b.k)) * 2 * px;
        for (const [wide, tone] of [[band, 'rgba(58, 34, 20, 0.2)'], [band * 0.45, 'rgba(58, 34, 20, 0.17)']]) { rx.strokeStyle = tone; rx.lineWidth = wide; rx.stroke(edge); } }
      bx = landCtx; seaKey = view;
    }
    // ---- the lands, on nothing yet: the colour of who holds each over the tone of its ground, the small signs of that ground
    screenSpace(); bx.globalCompositeOperation = 'source-over'; bx.clearRect(0, 0, W, H);
    mapSpace();
    bx.lineJoin = 'round'; bx.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      if (!within(i)) continue;
      const e = model.owner(i), g = LANDS[i].ground;
      bx.fillStyle = css(landColor(g, e >= 0 ? tones[e] : null, i)); bx.fill(paths[i], 'evenodd');
      lay(grounds[g], paths[i]);
    }
    // ---- the band inside their borders, where there is land; and the sea, slid under them
    screenSpace();
    bx.globalCompositeOperation = 'source-atop'; bx.drawImage(rim, 0, 0, rim.width * 2, rim.height * 2);
    bx.globalCompositeOperation = 'destination-over'; bx.drawImage(sea, 0, 0);
    bx.globalCompositeOperation = 'source-over'; mapSpace();
    // (galleons are choosing a shore: the lands they may sail to lighten, and every shore is drawn bright)
    if (model.coasts) { bx.fillStyle = 'rgba(160, 222, 255, 0.24)'; for (const i of model.coasts) if (within(i)) bx.fill(paths[i], 'evenodd'); }
    // ---- the borders, in ink: thin within a region, heavier between two; the shore
    bx.strokeStyle = 'rgba(58, 40, 22, 0.5)'; bx.lineWidth = 1 * px; bx.stroke(inner);
    bx.strokeStyle = 'rgba(58, 40, 22, 0.72)'; bx.lineWidth = 1.8 * px; bx.stroke(outer);
    bx.strokeStyle = 'rgba(24, 46, 66, 0.9)'; bx.lineWidth = 1.3 * px; bx.stroke(shore);
    if (model.coasts) { bx.strokeStyle = 'rgba(200, 240, 255, 0.95)'; bx.lineWidth = 2.2 * px; bx.stroke(shore); }
    // ---- the mountains: on the borders they shut, and nowhere else — a dark foot along the border, a row of peaks on it
    bx.strokeStyle = 'rgba(92, 62, 34, 0.35)'; bx.lineWidth = 7 * px; bx.stroke(ridge);
    bx.strokeStyle = 'rgba(64, 42, 22, 0.9)'; bx.lineWidth = 2.2 * px; bx.stroke(ridge);
    {
      const q = peakSize() * px, step = q * 0.9, list = [];
      for (const rg of ridges) {
        const from = { k: 0 }, n = Math.max(1, Math.round(rg.total / step)), gap = rg.total / n;
        for (let m = 0; m < n; m++) {
          const [x, y, dx, dy] = along(rg, gap * (m + 0.5), from), h = hash(rg.id, m);
          if (x < x0 || x > x1 || y < y0 || y > y1) continue;
          list.push([x, y, q * (0.84 + h * 0.36), h]);
          // (a lower one beside every other, now on one side of the border, now on the other: a range, not a fence)
          if (m % 2 === 0 && q > 9 * px) { const side = m % 4 === 0 ? 1 : -1, h2 = hash(rg.id, m + 500); list.push([x - dy * q * 0.46 * side + dx * gap * 0.5, y + dx * q * 0.46 * side + dy * gap * 0.5, q * (0.5 + h2 * 0.14), h2]); }
        }
      }
      list.sort((p, r) => p[1] - r[1]);
      for (const [x, y, size, h] of list) peak(x, y, size, h, px);
    }
    // ---- the frame of the map: a double line, and the degrees ticked along it
    bx.strokeStyle = 'rgba(244, 236, 214, 0.8)'; bx.lineWidth = 3 * px; bx.strokeRect(0, 0, SIZE.w, SIZE.h);
    bx.strokeStyle = 'rgba(20, 36, 54, 0.8)'; bx.lineWidth = 1 * px; bx.strokeRect(-4 * px, -4 * px, SIZE.w + 8 * px, SIZE.h + 8 * px);
    bx.strokeStyle = 'rgba(244, 236, 214, 0.7)'; bx.lineWidth = 1 * px; bx.beginPath();
    for (let lon = -165; lon <= 190; lon += 5) { const x = xOf(lon > 180 ? lon - 360 : lon), l = (lon % 15 ? 7 : 13) * px; bx.moveTo(x, 0); bx.lineTo(x, l); bx.moveTo(x, SIZE.h); bx.lineTo(x, SIZE.h - l); }
    for (let lat = -55; lat <= 75; lat += 5) { const y = yOf(lat), l = (lat % 15 ? 7 : 13) * px; bx.moveTo(0, y); bx.lineTo(l, y); bx.moveTo(SIZE.w, y); bx.lineTo(SIZE.w - l, y); }
    bx.stroke();
    // ---- the grain of the paper, over all of it
    if (grain && scaled) { mapSpace(); bx.globalCompositeOperation = 'multiply'; lay(grain); bx.globalCompositeOperation = 'source-over'; }
    screenSpace();
    b.took = typeof performance !== 'undefined' ? performance.now() - t0 : 0; // (how long it took, ms: the checks look at it)
  };

  const round = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const cloth = []; // (each flag as a small picture of a known size, made when its drawing has come: it is cut in strips to fly)
  const clothOf = (e) => { if (!cloth[e] && flags[e]?.complete && flags[e].naturalWidth !== 0) { const c = document.createElement('canvas'); c.width = 60; c.height = 40; try { c.getContext('2d').drawImage(flags[e], 0, 0, 60, 40); cloth[e] = c; } catch { /* not drawn yet */ } } return cloth[e] || null; };
  /** A flag on the picture: `w` wide, its top-left corner at (x, y). `wind` (a moment of time, or nothing): it flies — strips that rise and fall, the far end the most. */
  const flag = (e, x, y, w, wind) => {
    const h = w * 0.66, c = clothOf(e);
    if (!c) { ctx.fillStyle = css(tones[e]); ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(16, 20, 28, 0.85)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); return; }
    if (wind === undefined) { ctx.drawImage(c, x, y, w, h); ctx.strokeStyle = 'rgba(16, 20, 28, 0.85)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); return; }
    const n = 6, sw = w / n;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < n; k++) {
      const dy = Math.sin(wind * 3.1 - k * 0.95) * h * 0.085 * (k / (n - 1));
      if (!pass) { ctx.fillStyle = 'rgba(16, 20, 28, 0.9)'; ctx.fillRect(x + sw * k - (k ? 0 : 1), y + dy - 1, sw + (k === n - 1 ? 1 : 0.4) + (k ? 0 : 1), h + 2); }
      else ctx.drawImage(c, (60 / n) * k, 0, 60 / n, 40, x + sw * k, y + dy, sw + 0.4, h);
    }
  };

  b.paint = (model, time) => {
    const s = b.k * b.dpr, W = canvas.width, H = canvas.height, px = b.dpr / s, d = b.dpr;
    let moving = false, flying = false;
    // ---- the kept picture: painted again when the lands have changed, when one has dragged past its edge, or a
    // moment after one has stopped bringing the map nearer (meanwhile the old one is stretched: quick, a little soft)
    let again = !kept || b.stale;
    if (!again && kept.k !== b.k) { if (zoomK !== b.k) { zoomK = b.k; zoomAt = time; } if (time - zoomAt > 0.13 || time < zoomAt) again = true; else moving = true; }
    else if (!again && (Math.abs((b.cx - kept.cx) * b.k) > mxp - 2 || Math.abs((b.cy - kept.cy) * b.k) > myp - 2)) again = true;
    if (again) { paintBase(model); kept = { k: b.k, cx: b.cx, cy: b.cy }; b.stale = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const r = b.k / kept.k, bw = base.width * r, bh = base.height * r;
    if (r !== 1) { ctx.fillStyle = '#2f7099'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(base, W / 2 + (kept.cx - b.cx) * s - bw / 2, H / 2 + (kept.cy - b.cy) * s - bh / 2, bw, bh);
    // (the edges of the picture fall into shade)
    const shade = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.6); shade.addColorStop(0, 'rgba(8, 20, 40, 0)'); shade.addColorStop(1, 'rgba(8, 20, 40, 0.34)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2 - b.cx * s, H / 2 - b.cy * s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // ---- what has just changed hands flashes; what one points at lightens
    for (const f of model.flashes || []) { const a = 1 - (time - f.at) / 1.1; if (a <= 0 || !seen(f.i)) continue; moving = true; ctx.fillStyle = css(f.tone || [1, 1, 1], 0.6 * a * a); ctx.fill(paths[f.i], 'evenodd'); }
    if (model.hover >= 0 && model.hover !== model.sel) { ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'; ctx.fill(paths[model.hover], 'evenodd'); ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)'; ctx.lineWidth = 1.4 * px; ctx.stroke(paths[model.hover]); }
    // ---- where the land one has chosen may send its robots: a line that runs round each
    if (model.targets && model.targets.size) {
      moving = true;
      const beat = 0.5 + 0.5 * Math.sin(time * 5);
      for (const [i, kind] of model.targets) {
        if (!seen(i)) continue;
        ctx.fillStyle = kind === 'own' ? `rgba(120, 255, 150, ${0.08 + 0.06 * beat})` : `rgba(255, 86, 60, ${0.12 + 0.1 * beat})`; ctx.fill(paths[i], 'evenodd');
        ctx.setLineDash([]); ctx.strokeStyle = 'rgba(20, 24, 30, 0.6)'; ctx.lineWidth = 4.6 * px; ctx.stroke(paths[i]);
        ctx.setLineDash([8 * px, 5 * px]); ctx.lineDashOffset = -time * 16 * px;
        ctx.strokeStyle = kind === 'own' ? '#8dffa6' : '#ff8266'; ctx.lineWidth = 2.4 * px; ctx.stroke(paths[i]);
      }
      ctx.setLineDash([]);
    }
    if (model.sel >= 0) {
      const glow = 0.5 + 0.5 * Math.sin(time * 4.2); moving = true;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.1 + 0.08 * glow})`; ctx.fill(paths[model.sel], 'evenodd');
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.25 + 0.2 * glow})`; ctx.lineWidth = 9 * px; ctx.stroke(paths[model.sel]);
      ctx.strokeStyle = 'rgba(16, 20, 28, 0.85)'; ctx.lineWidth = 5.4 * px; ctx.stroke(paths[model.sel]);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6 * px; ctx.stroke(paths[model.sel]);
    }
    // ---- from here on, in pixels of the screen: names, cities, plates, arrows
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (b.k < b.kMin * 2.4) {
      // (seen from far: the names of the regions, written across their lands)
      const a = Math.min(1, (b.kMin * 2.4 - b.k) / (b.kMin * 0.8));
      ctx.font = `italic 700 ${Math.round(Math.max(10, Math.min(21, b.w / 66)))}px ${SERIF}`; ctx.lineWidth = 3; ctx.strokeStyle = `rgba(252, 248, 236, ${0.5 * a})`; ctx.fillStyle = `rgba(58, 40, 22, ${0.7 * a})`;
      REGIONS.forEach((reg, k) => { const [x, y] = b.toScreen(hearts[k][0], hearts[k][1]), text = spaced(reg.name.toUpperCase()); ctx.strokeText(text, x, y); ctx.fillText(text, x, y); });
    }
    // ---- the cities: a small tower; over a capital, a star — and the flag of whoever holds it
    const taken = []; // (what is already written on the picture: nothing is written over it)
    const free = (x0, y0, x1, y1) => !taken.some((q) => x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]);
    for (let i = 0; i < N; i++) {
      const L = LANDS[i];
      if (!L.city || !seen(i)) continue;
      const room = L.room * b.k, home = L.city.home >= 0, [x, y] = b.toScreen(L.city.at[0], L.city.at[1]), e = model.owner(i);
      // (a city where one's money may be spent now: a ring of gold that breathes round it)
      if (model.rings?.has(i)) { const q = 0.5 + 0.5 * Math.sin(time * 4.2 + i); ctx.beginPath(); ctx.arc(x, y, 11 + q * 5, 0, 7); ctx.strokeStyle = `rgba(247, 207, 58, ${0.9 - q * 0.5})`; ctx.lineWidth = 2.8; ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 11 + q * 5, 0, 7); ctx.strokeStyle = 'rgba(60, 40, 5, 0.35)'; ctx.lineWidth = 0.8; ctx.stroke(); moving = true; }
      if (room < 5 && !home) continue;
      if (home) {
        const rad = Math.min(8, Math.max(3.6, room * 0.2));
        ctx.beginPath(); ctx.arc(x, y, rad + 1.6, 0, 7); ctx.fillStyle = 'rgba(20, 22, 28, 0.9)'; ctx.fill();
        ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fillStyle = '#f7cf3a'; ctx.fill();
        if (rad > 4.6) { ctx.fillStyle = '#5a3d05'; ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, q = k % 2 ? rad * 0.36 : rad * 0.82; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
        if (e >= 0 && room > 9) {
          // (its flag, on a pole planted in the city)
          const fw = Math.min(21, Math.max(11, room * 0.34)), pole = fw * 1.12;
          ctx.strokeStyle = 'rgba(16, 20, 28, 0.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y - rad); ctx.lineTo(x, y - rad - pole); ctx.stroke();
          flag(e, x + 0.8, y - rad - pole, fw, time + i);
          flying = true;
          taken.push([x - 2, y - rad - pole - 2, x + fw + 2, y + rad + 2]);
        } else taken.push([x - rad - 2, y - rad - 2, x + rad + 2, y + rad + 2]);
      } else {
        const sz = Math.min(13, Math.max(7, room * 0.2));
        if (icons.city.complete) ctx.drawImage(icons.city, x - sz / 2, y - sz / 2, sz, sz);
        else { ctx.beginPath(); ctx.arc(x, y, sz * 0.36, 0, 7); ctx.fillStyle = '#fdf8ea'; ctx.fill(); }
        taken.push([x - sz / 2 - 1, y - sz / 2 - 1, x + sz / 2 + 1, y + sz / 2 + 1]);
      }
    }
    // ---- the galleons one knows of, at anchor off the coast of their land: a small token on the sea, seen from
    // however far (the plate of a land says its robots; from far it has no room for more)
    ctx.font = `800 10.5px ${FONT}`;
    for (let i = 0; i < N; i++) {
      if (!LANDS[i].coast || !seen(i)) continue;
      const P = model.plate(i), H = P && P.ships ? harbour(i) : null;
      if (!H) continue;
      const [sx, sy] = b.toScreen(H[0], H[1]), e = model.owner(i), ic = 13, w = 5 + ic + 2 + ctx.measureText(P.ships).width + 6, h = 17;
      const x0 = sx + H[2] * (w / 2 + 5) - w / 2, y0 = sy + H[3] * (h / 2 + 5) - h / 2;
      round(ctx, x0, y0 + 1.5, w, h, 8.5); ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; ctx.fill();
      round(ctx, x0, y0, w, h, 8.5); ctx.fillStyle = P.mine ? 'rgba(20, 44, 78, 0.96)' : 'rgba(22, 30, 44, 0.9)'; ctx.fill();
      ctx.strokeStyle = P.mine ? '#ffffff' : e >= 0 ? css(mix(tones[e], [1, 1, 1], 0.25)) : 'rgba(255, 255, 255, 0.4)'; ctx.lineWidth = P.mine ? 1.5 : 1.2; ctx.stroke();
      if (icons.galleon.complete) ctx.drawImage(icons.galleon, x0 + 5, y0 + h / 2 - ic / 2, ic, ic);
      ctx.textAlign = 'left'; ctx.fillStyle = '#dff2ff'; ctx.fillText(P.ships, x0 + 5 + ic + 2, y0 + h / 2 + 0.5); ctx.textAlign = 'center';
      taken.push([x0 - 1, y0 - 1, x0 + w + 1, y0 + h + 2]);
    }
    // ---- the lands, the more telling first: their plates — what stands there, as far as one knows — and their names
    const order = [];
    for (let i = 0; i < N; i++) { if (!seen(i)) continue; const room = LANDS[i].room * b.k, P = model.plate(i); if (room < 6.5 && !(P && (P.mine || i === model.sel || model.targets?.has(i)))) continue; /* (a land too small to write on from so far — unless it is one's own, or the one one means) */ order.push([i, room, P, (i === model.sel ? 4e6 : 0) + (model.targets?.has(i) ? 2e6 : 0) + (P?.mine ? 1e6 : 0) + (P ? 5e5 : 0) + room]); }
    order.sort((p, q) => q[3] - p[3]);
    const names = [], badges = [];
    for (const [i, room, P] of order) {
      const L = LANDS[i], [x, y] = b.toScreen(L.at[0], L.at[1]);
      let top = y, bottom = y, drawn = false, mid = x;
      if (P && room < 12.5 && !P.mine && i !== model.sel) {
        // (a small land seen from far: its number alone)
        const fs = room < 9 ? 9 : 10;
        ctx.font = `800 ${fs}px ${FONT}`;
        const w = ctx.measureText(P.n).width + 4;
        if (i === model.sel || free(x - w / 2, y - fs / 2 - 1, x + w / 2, y + fs / 2 + 1)) { ctx.lineWidth = 2.8; ctx.strokeStyle = 'rgba(16, 20, 28, 0.85)'; ctx.fillStyle = P.dim ? '#d6dce4' : '#ffffff'; ctx.strokeText(P.n, x, y); ctx.fillText(P.n, x, y); taken.push([x - w / 2, y - fs / 2 - 1, x + w / 2, y + fs / 2 + 1]); top = y - fs / 2; bottom = y + fs / 2; drawn = true; }
      } else if (P) {
        const e = model.owner(i), fs = room > 30 ? 13 : room > 18 ? 12 : 11, ic = fs + 2, ships = !!P.ships && room > 18, banner2 = e >= 0 && room > 24, fw = banner2 ? fs * 1.3 : 0;
        ctx.font = `800 ${fs}px ${FONT}`;
        const wn = ctx.measureText(P.n).width, ws = ships ? ctx.measureText(P.ships).width : 0;
        const w = 6 + (banner2 ? fw + 5 : 0) + (P.fort ? ic + 1 : 0) + ic + 2 + wn + (ships ? 9 + ic + 2 + ws : 0) + 7, h = fs + 9;
        // (where it fits: on its land — or just over it, just under it, to one side, a line to where it belongs)
        let px0 = x - w / 2, py0 = y - h / 2, fits = i === model.sel || free(px0 - 1, py0 - 1, px0 + w + 1, py0 + h + 2);
        if (!fits && (P.mine || model.targets?.has(i))) for (const [ox, oy] of [[0, -(h + 5)], [0, h + 5], [-(w * 0.62), -(h + 4)], [w * 0.62, -(h + 4)], [-(w * 0.62), h + 4], [w * 0.62, h + 4]]) {
          if (!free(px0 + ox - 1, py0 + oy - 1, px0 + ox + w + 1, py0 + oy + h + 2)) continue;
          ctx.strokeStyle = 'rgba(16, 20, 28, 0.85)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + ox, y + oy); ctx.stroke();
          ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.stroke();
          px0 += ox; py0 += oy; fits = true; break;
        }
        const yc = py0 + h / 2; // (the middle of the plate, wherever it was set)
        if (fits) {
          // (a token: dark, edged in the colour of who holds the land — white when it is one's own)
          round(ctx, px0, py0 + 1.8, w, h, 7); ctx.fillStyle = 'rgba(0, 0, 0, 0.34)'; ctx.fill();
          const body = ctx.createLinearGradient(0, py0, 0, py0 + h); body.addColorStop(0, P.mine ? '#39465c' : '#303a4b'); body.addColorStop(1, '#151b27');
          round(ctx, px0, py0, w, h, 7); ctx.fillStyle = body; ctx.globalAlpha = P.mine ? 0.97 : 0.88; ctx.fill(); ctx.globalAlpha = 1;
          ctx.strokeStyle = P.mine ? '#ffffff' : e >= 0 ? css(mix(tones[e], [1, 1, 1], 0.25)) : 'rgba(255, 255, 255, 0.32)'; ctx.lineWidth = P.mine ? 1.7 : 1.3; ctx.stroke();
          let cx2 = px0 + 6;
          if (banner2) { flag(e, cx2, yc - (fw * 0.66) / 2, fw); cx2 += fw + 5; }
          if (P.fort) { if (icons.fort.complete) ctx.drawImage(icons.fort, cx2, yc - ic / 2, ic, ic); cx2 += ic + 1; }
          if (icons.robot.complete) ctx.drawImage(icons.robot, cx2, yc - ic / 2 - 0.5, ic, ic);
          cx2 += ic + 2;
          ctx.textAlign = 'left'; ctx.fillStyle = P.dim ? '#c9d2dc' : '#ffffff'; ctx.fillText(P.n, cx2, yc + 0.5); cx2 += wn;
          if (ships) { cx2 += 4.5; ctx.fillStyle = 'rgba(255, 255, 255, 0.22)'; ctx.fillRect(cx2, py0 + 4, 1, h - 8); cx2 += 4.5; if (icons.galleon.complete) ctx.drawImage(icons.galleon, cx2, yc - ic / 2, ic, ic); cx2 += ic + 2; ctx.fillStyle = '#bfe6ff'; ctx.fillText(P.ships, cx2, yc + 0.5); }
          ctx.textAlign = 'center';
          taken.push([px0 - 1, py0 - 1, px0 + w + 1, py0 + h + 2]); top = py0; bottom = py0 + h; drawn = true; mid = px0 + w / 2;
        }
      }
      if (room > 26) names.push([i, x, y, room, drawn, top, bottom]);
      if (model.targets?.has(i)) {
        // (its badge: over its plate, or on the land itself — and beside that when something is written there already)
        let qx = mid, qy = drawn ? top - 13 : y;
        if (!free(qx - 11, qy - 11, qx + 11, qy + 11)) for (const [ox, oy] of [[0, -22], [22, 0], [-22, 0], [0, 22], [20, -20], [-20, -20], [20, 20], [-20, 20], [0, -44], [44, 0], [-44, 0]]) if (free(qx + ox - 11, qy + oy - 11, qx + ox + 11, qy + oy + 11)) { qx += ox; qy += oy; break; }
        taken.push([qx - 11, qy - 11, qx + 11, qy + 11]);
        badges.push([qx, qy, model.targets.get(i)]);
      }
    }
    // (their names, where nothing is written yet: over the plate — under it when a city stands over it)
    for (const [i, x, y, room, drawn, top, bottom] of names) {
      const L = LANDS[i], size = Math.min(15.5, Math.max(10, room * 0.26));
      ctx.font = `italic 700 ${size}px ${SERIF}`;
      const w = ctx.measureText(L.name).width, under = L.city && L.city.at[1] < L.at[1];
      for (const ny of drawn ? (under ? [bottom + size * 0.72 + 2, top - size * 0.62 - 2] : [top - size * 0.62 - 2, bottom + size * 0.72 + 2]) : [y, y - size * 1.3, y + size * 1.3]) {
        if (!free(x - w / 2 - 2, ny - size * 0.55, x + w / 2 + 2, ny + size * 0.55)) continue;
        ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(252, 248, 236, 0.82)'; ctx.fillStyle = '#2a2016'; ctx.strokeText(L.name, x, ny); ctx.fillText(L.name, x, ny);
        taken.push([x - w / 2 - 2, ny - size * 0.55, x + w / 2 + 2, ny + size * 0.55]);
        break;
      }
    }
    // (the names of the cities, where there is room left)
    for (let i = 0; i < N; i++) {
      const L = LANDS[i], room = L.room * b.k;
      if (!L.city || room < 40 || !seen(i)) continue;
      const [x, y] = b.toScreen(L.city.at[0], L.city.at[1]), size = room > 60 ? 11 : 10;
      ctx.font = `600 ${size}px ${FONT}`;
      const w = ctx.measureText(L.city.name).width, ny = y + (L.city.home >= 0 ? Math.min(8, room * 0.2) : 6) + size * 0.9;
      if (!free(x - w / 2 - 2, ny - size * 0.6, x + w / 2 + 2, ny + size * 0.6)) continue;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(252, 248, 236, 0.85)'; ctx.fillStyle = '#2a2016'; ctx.strokeText(L.city.name, x, ny); ctx.fillText(L.city.name, x, ny);
      taken.push([x - w / 2 - 2, ny - size * 0.6, x + w / 2 + 2, ny + size * 0.6]);
    }
    // (the names of the ranges, along the borders they shut — seen from near enough, where nothing is written yet)
    if (b.k > b.kMin * 2.3) {
      const size = Math.min(12.5, Math.max(9.5, 70 * b.k));
      ctx.font = `italic 700 ${size}px ${SERIF}`;
      for (const r of rangeNames) {
        const [x, y] = b.toScreen(r.x, r.y);
        if (x < -80 || x > b.w + 80 || y < -40 || y > b.h + 40) continue;
        const text = spaced(r.name.toUpperCase(), '\u2009'), w = ctx.measureText(text).width;
        if (w > r.total * b.k * 1.2) continue; // (longer than its border: left unsaid)
        const c = Math.abs(Math.cos(r.turn)), q = Math.abs(Math.sin(r.turn)), off = peakSize() * 0.9 + size * 0.75;
        for (const side of [1, -1]) {
          const ox = -Math.sin(r.turn) * off * side, oy = Math.cos(r.turn) * off * side, hw = (w * c + size * q) / 2 + 2, hh = (w * q + size * c) / 2 + 2;
          if (!free(x + ox - hw, y + oy - hh, x + ox + hw, y + oy + hh)) continue;
          ctx.save(); ctx.translate(x + ox, y + oy); ctx.rotate(r.turn);
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(252, 248, 236, 0.78)'; ctx.strokeText(text, 0, 0); ctx.fillStyle = 'rgba(86, 52, 22, 0.95)'; ctx.fillText(text, 0, 0);
          ctx.restore();
          taken.push([x + ox - hw, y + oy - hh, x + ox + hw, y + oy + hh]);
          break;
        }
      }
    }
    // (over each land its robots may go to: crossed swords where they would have to fight, an arrow where they would walk in)
    for (const [x, y0, kind] of badges) {
      const y = y0 + Math.sin(time * 5 + x) * 1.6, foe = kind !== 'own';
      ctx.beginPath(); ctx.arc(x, y + 1.5, 10, 0, 7); ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fillStyle = foe ? '#e2422f' : '#2fae62'; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath();
      if (foe) { ctx.moveTo(x - 4.5, y - 4.5); ctx.lineTo(x + 4.5, y + 4.5); ctx.moveTo(x + 4.5, y - 4.5); ctx.lineTo(x - 4.5, y + 4.5); ctx.moveTo(x - 5.5, y + 1.5); ctx.lineTo(x - 1.5, y + 5.5); ctx.moveTo(x + 5.5, y + 1.5); ctx.lineTo(x + 1.5, y + 5.5); }
      else { ctx.moveTo(x - 5, y); ctx.lineTo(x + 4.5, y); ctx.moveTo(x + 1, y - 4); ctx.lineTo(x + 5, y); ctx.lineTo(x + 1, y + 4); }
      ctx.stroke();
    }
    // ---- arrows: one's orders, which wait until the season is played — and what has just marched or sailed, a moment
    const arrow = (a, alpha, grow, text) => {
      const [x0, y0] = b.toScreen(LANDS[a.a].at[0], LANDS[a.a].at[1]), [x1, y1] = b.toScreen(LANDS[a.b].at[0], LANDS[a.b].at[1]), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const bend = a.sea ? Math.min(90, len * 0.28) : Math.min(26, len * 0.16), mx = (x0 + x1) / 2 - (dy / len) * bend, my = (y0 + y1) / 2 + (dx / len) * bend;
      const qx = (u) => (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, qy = (u) => (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
      ctx.beginPath(); ctx.moveTo(x0, y0); for (let u = 0.05; u <= grow + 1e-6; u += 0.05) ctx.lineTo(qx(u), qy(u));
      if (a.sea) ctx.setLineDash([6, 5]);
      ctx.strokeStyle = `rgba(16, 20, 28, ${0.7 * alpha})`; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = css(a.tone || [1, 1, 1], alpha); ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      const hx = qx(grow), hy = qy(grow), ang = Math.atan2(hy - qy(Math.max(0, grow - 0.08)), hx - qx(Math.max(0, grow - 0.08)));
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * 9, hy + Math.sin(ang) * 9); ctx.lineTo(hx + Math.cos(ang + 2.5) * 8, hy + Math.sin(ang + 2.5) * 8); ctx.lineTo(hx + Math.cos(ang - 2.5) * 8, hy + Math.sin(ang - 2.5) * 8); ctx.closePath();
      ctx.fillStyle = css(a.tone || [1, 1, 1], alpha); ctx.fill(); ctx.strokeStyle = `rgba(16, 20, 28, ${0.8 * alpha})`; ctx.lineWidth = 1.2; ctx.stroke();
      // (how many go, when it is told: a small plate that rides behind the head of the arrow — on an order that waits, at its middle)
      if (!text) return;
      ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const w = ctx.measureText(text).width + 11, px = a.wait ? qx(0.5) : hx - Math.cos(ang) * 17, py = a.wait ? qy(0.5) : hy - Math.sin(ang) * 17 - 12;
      ctx.globalAlpha = alpha;
      round(ctx, px - w / 2, py - 8.5, w, 17, 8.5); ctx.fillStyle = a.wait ? (a.foe ? 'rgba(150, 34, 22, 0.96)' : 'rgba(22, 104, 58, 0.96)') : 'rgba(16, 20, 28, 0.92)'; ctx.fill(); ctx.strokeStyle = a.wait ? '#ffffff' : css(a.tone || [1, 1, 1]); ctx.lineWidth = 1.3; ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillText(text, px, py + 0.5);
      ctx.globalAlpha = 1;
    };
    for (const a of model.plans || []) { a.wait = true; arrow(a, 0.96, 1, a.n ? String(a.n) : `${a.ships} ⛵`); }
    for (const a of model.arrows || []) {
      const t = (time - a.at) / 1.5;
      if (t >= 1 || t < 0) continue;
      moving = true;
      arrow(a, t < 0.7 ? 1 : (1 - t) / 0.3, Math.min(1, t / 0.35), a.n ? String(a.n) : '');
    }
    // ---- where something has just happened: a burst where robots fought, and figures that rise — those fallen, those raised
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const p of model.pops || []) {
      const t = (time - p.at) / 1.8;
      if (t >= 1 || t < 0) continue;
      moving = true;
      const [x, y0] = b.toScreen(LANDS[p.i].at[0], LANDS[p.i].at[1]);
      if (p.burst) {
        const u = Math.min(1, t * 2.6);
        if (u < 1) {
          ctx.beginPath(); ctx.arc(x, y0, 7 + u * 30, 0, 7); ctx.strokeStyle = css(p.tone || [1, 1, 1], (1 - u) * 0.95); ctx.lineWidth = 1 + 3 * (1 - u); ctx.stroke();
          ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + p.i, r0 = 6 + u * 18, r1 = 12 + u * 34; ctx.moveTo(x + Math.cos(a) * r0, y0 + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y0 + Math.sin(a) * r1); }
          ctx.strokeStyle = `rgba(255, 236, 170, ${(1 - u) * 0.9})`; ctx.lineWidth = 2; ctx.stroke();
        }
      }
      if (!p.text) continue;
      const y = y0 - 18 - t * 30 + (p.dy || 0), alpha = t < 0.6 ? 1 : (1 - t) / 0.4;
      ctx.font = `900 ${p.big ? 17 : 14}px ${FONT}`; ctx.globalAlpha = alpha;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(16, 20, 28, 0.92)'; ctx.strokeText(p.text, x, y); ctx.fillStyle = css(p.tone || [1, 1, 1]); ctx.fillText(p.text, x, y);
      ctx.globalAlpha = 1;
    }
    b.flying = flying; // (a flag flies in the picture: it is worth painting again now and then, even when nothing else moves)
    return moving;
  };
  return b;
}
