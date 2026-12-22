// Robot Empire's map as it is painted — flat, like a page of an atlas: the sea and its shallows, each land in the
// colour of who holds it over the tone of its ground (forest, hills, desert, ice…), the borders, the ranges of
// mountains as rows of peaks (a border they shut is a brown ridge), the cities, and over each land a plate that
// says what stands there. One looks at any part of it, from near or from far; what does not change from one
// picture to the next — the lands, the borders, the peaks — is painted once, a little wider than the screen, and
// kept: dragging the map only slides that picture, and it is painted again when one has gone past its edge, or
// has stopped bringing it nearer.
//
// The first part needs no screen: the outline of each land as points, and the land under a point (`landAt`) — the
// checks read it too.
import { SIZE, FRAME, LANDS, ARCS, BESIDE, RANGES, REGIONS } from './map.js';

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
const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)}, ${Math.round(c[1] * 255)}, ${Math.round(c[2] * 255)}, ${a})`;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** The paper of a land nobody holds, by its ground (plains, forest, hills, mountains, desert, —, ice). */
const PAPER = [[0.88, 0.84, 0.71], [0.81, 0.81, 0.67], [0.85, 0.79, 0.65], [0.8, 0.75, 0.67], [0.92, 0.85, 0.66], [0.8, 0.8, 0.7], [0.94, 0.95, 0.94]];
/** The colour of a land held by an empire of colour `tone` — nobody's: its paper. */
export const landColor = (ground, tone) => (tone ? mix(tone, PAPER[ground], ground === 6 ? 0.42 : 0.24) : PAPER[ground]);

/** A robot's head, a galleon, a wall, as small pictures (`c`: their colour, `e`: the colour of what is cut out of them). */
export const ICONS = {
  robot: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2.4v3.4" stroke="${c}" stroke-width="1.7" stroke-linecap="round"/><circle cx="12" cy="2.5" r="1.5" fill="${c}"/><rect x="4" y="5.6" width="16" height="11.8" rx="3.2" fill="${c}"/><rect x="1.6" y="9" width="2.4" height="5" rx="1.1" fill="${c}"/><rect x="20" y="9" width="2.4" height="5" rx="1.1" fill="${c}"/><circle cx="9" cy="10.8" r="2" fill="${e}"/><circle cx="15" cy="10.8" r="2" fill="${e}"/><rect x="8.4" y="14.2" width="7.2" height="1.5" rx="0.75" fill="${e}"/><rect x="7.4" y="18.5" width="9.2" height="3.7" rx="1.5" fill="${c}"/></svg>`,
  galleon: (c = '#fff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1.6 15.4h20.8l-2.7 5.3a1.7 1.7 0 0 1-1.5.9H5.9a1.7 1.7 0 0 1-1.5-.9z" fill="${c}"/><path d="M1.6 15.4v-3.2h4.2v3.2z" fill="${c}"/><path d="M11.3 1.8v13.6M17.4 6.4v9" stroke="${c}" stroke-width="1.5"/><path d="M12.4 3.3c3.7.7 5.4 2.6 5.7 5.2h-5.7zM10.2 4.3C7.2 5.2 5.6 7.4 5.3 10.4h4.9zM12.4 9.6h5.9c.3 1.6.2 3-.2 4.300h-5.700zM10.2 11.500H5.300c-.1.9 0 1.7.2 2.400h4.700z" fill="${c}"/><path d="M11.3 1.800l3.3.900-3.3.900z" fill="${c}"/></svg>`,
  fort: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M2.5 21.500V7.500h3.400v2.700h3.200V7.500h5.800v2.700h3.200V7.500h3.400v14z" fill="${c}"/><path d="M9.8 21.500v-4.800a2.2 2.2 0 0 1 4.4 0v4.800z" fill="${e}"/></svg>`,
  coin: (c = '#f2c14e', e = '#5a3d05') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="${c}"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="${e}" stroke-width="1.2" opacity="0.55"/><path d="M14.9 9.300c-.5-1-1.5-1.6-2.9-1.6-1.7 0-2.9.9-2.9 2.2 0 3 6 1.4 6 4.4 0 1.3-1.3 2.2-3.1 2.2-1.5 0-2.7-.7-3.2-1.800M12 5.800v12.4" fill="none" stroke="${e}" stroke-width="1.7" stroke-linecap="round"/></svg>`,
  spy: (c = '#fff', e = '#1b2430') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z" fill="${c}"/><circle cx="12" cy="12" r="4" fill="${e}"/><circle cx="13.3" cy="10.7" r="1.3" fill="${c}"/></svg>`,
};
const pictureOf = (svg) => { const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`; return img; };

/** A small square of signs laid over a land, again and again, by its ground: trees, humps, peaks, sand, snow. */
function groundTiles() {
  const tile = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); draw(x); return c; };
  return [
    null,
    tile((x) => { x.fillStyle = 'rgba(34, 78, 38, 0.3)'; for (const [a, b, r] of [[8, 10, 3.2], [30, 6, 2.6], [19, 24, 3.4], [40, 28, 2.8], [7, 36, 2.6], [29, 41, 3.2]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.beginPath(); x.arc(a + r * 0.7, b + r * 0.5, r * 0.75, 0, 7); x.fill(); } }),
    tile((x) => { x.strokeStyle = 'rgba(96, 64, 30, 0.3)'; x.lineWidth = 1.3; x.lineCap = 'round'; for (const [a, b] of [[10, 14], [33, 9], [22, 32], [42, 38], [5, 42]]) { x.beginPath(); x.arc(a, b, 5, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } }),
    tile((x) => { x.strokeStyle = 'rgba(70, 48, 28, 0.36)'; x.lineWidth = 1.4; x.lineJoin = 'round'; x.lineCap = 'round'; for (const [a, b, s] of [[10, 16, 6], [32, 10, 5], [24, 34, 6.5], [42, 40, 5]]) { x.beginPath(); x.moveTo(a - s, b + s * 0.7); x.lineTo(a, b - s * 0.7); x.lineTo(a + s, b + s * 0.7); x.stroke(); } }),
    tile((x) => { x.fillStyle = 'rgba(128, 84, 30, 0.36)'; for (const [a, b] of [[5, 7], [17, 4], [29, 11], [41, 6], [10, 20], [23, 23], [37, 21], [45, 31], [5, 33], [18, 37], [31, 35], [12, 45], [39, 44], [26, 46]]) x.fillRect(a, b, 1.5, 1.5); }),
    null,
    tile((x) => { x.strokeStyle = 'rgba(120, 160, 190, 0.4)'; x.lineWidth = 1.1; x.lineCap = 'round'; for (const [a, b] of [[8, 12], [30, 8], [20, 28], [40, 34], [8, 40]]) { x.beginPath(); x.moveTo(a - 4, b + 2); x.lineTo(a + 4, b - 2); x.stroke(); } }),
  ];
}

// ------------------------------------------------------------------------------------------ the painter
/**
 * The painter of the map on `canvas`. `tones`: the colour of each empire ([r, g, b], 0 to 1).
 *   b.resize(w, h, dpr)        the size of the picture (CSS pixels), and how fine it is
 *   b.k, b.cx, b.cy            the view: pixels a length of the map, and the point of the map in the middle
 *   b.fitAll() · b.focus(i, k) · b.pan(dx, dy) · b.zoomAt(sx, sy, factor) · b.toMap(sx, sy) · b.toScreen(x, y)
 *   b.pad = { l, r, t, b }     what of the picture lies under the bars and the card (pixels): what one looks at is
 *                              kept clear of it; b.reveal(x, y) brings a point of the map out from under them
 *   b.paint(model, time)       paints: model = { owner(i) → empire or -1, plate(i) → { n, ships, fort, dim } | null,
 *                              sel, hover, targets (Map land → 'own' | 'foe': a few lands, a line runs round each),
 *                              coasts (a Set of lands, or null: the shores galleons may sail to), flashes ([{ i, at,
 *                              tone }]), arrows ([{ a, b, at, sea, tone }]) } — and says whether something still moves
 *   b.stale = true             the lands have changed hands: what was kept of them is painted again
 */
export function makeBoard(canvas, tones) {
  const ctx = canvas.getContext('2d'), base = document.createElement('canvas'), bx = base.getContext('2d');
  const paths = OUTLINES.map((rings) => { const p = new Path2D(); for (const r of rings) { p.moveTo(r[0], r[1]); for (let k = 2; k < r.length; k += 2) p.lineTo(r[k], r[k + 1]); p.closePath(); } return p; });
  // the arcs, sorted once: the shores, the borders within a region, those between two regions, those a range shuts
  const shore = new Path2D(), inner = new Path2D(), outer = new Path2D(), ridge = new Path2D();
  ARCS.forEach((arc, a) => {
    const l = BESIDE[a * 2], r = BESIDE[a * 2 + 1];
    const p = l < 0 || r < 0 ? shore : LANDS[l].shut.includes(r) ? ridge : LANDS[l].region !== LANDS[r].region ? outer : inner;
    p.moveTo(arc[0], arc[1]);
    for (let k = 2; k < arc.length; k += 2) p.lineTo(arc[k], arc[k + 1]);
  });
  // the peaks of each range: one every so often along it, a little off the line, of a size of its own
  const peaks = [];
  RANGES.forEach((r, ri) => {
    const step = r.quiet ? 86 : 62;
    let carry = step * 0.3, n = 0;
    for (let k = 0; k + 3 < r.pts.length; k += 2) {
      const ax = r.pts[k], ay = r.pts[k + 1], dx = r.pts[k + 2] - ax, dy = r.pts[k + 3] - ay, len = Math.hypot(dx, dy);
      for (let d = carry; d < len; d += step) { const h = Math.sin((ri * 37 + n) * 12.9898) * 43758.5453, q = h - Math.floor(h); peaks.push({ x: ax + (dx * d) / len + (q - 0.5) * 26, y: ay + (dy * d) / len + (q - 0.5) * 18, s: (r.quiet ? 0.72 : 1) * (0.8 + q * 0.5), quiet: r.quiet }); n++; }
      carry = (carry - len) % step; if (carry < 0) carry += step;
    }
  });
  peaks.sort((a, b) => a.y - b.y);
  // where the name of each region is written when one looks from far: over the middle of its lands (the larger weigh more)
  const hearts = REGIONS.map((_, r) => { let x = 0, y = 0, w = 0; for (const l of LANDS) { if (l.region !== r) continue; const q = l.room * l.room; x += l.at[0] * q; y += l.at[1] * q; w += q; } return [x / w, y / w]; });
  const tiles = groundTiles(), patterns = tiles.map((t) => (t ? bx.createPattern(t, 'repeat') : null));
  const icons = { robot: pictureOf(ICONS.robot('#ffffff', '#1b2430')), galleon: pictureOf(ICONS.galleon('#bfe6ff')), fort: pictureOf(ICONS.fort('#f2c14e', '#3a2a08')) };
  const b = { k: 0.1, cx: SIZE.w / 2, cy: SIZE.h / 2, w: 1, h: 1, dpr: 1, kMin: 0.01, kMax: 0.5, stale: true, pad: { l: 0, r: 0, t: 0, b: 0 } };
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

  /** What does not move: the sea, the lands in their colours, the borders, the peaks — painted wider than the screen. */
  const paintBase = (model) => {
    const s = b.k * b.dpr, W = base.width, H = base.height, px = b.dpr / s; // (px: a pixel of the screen, as a length of the map)
    const x0 = b.cx - W / 2 / s - 40, x1 = b.cx + W / 2 / s + 40, y0 = b.cy - H / 2 / s - 40, y1 = b.cy + H / 2 / s + 40; // (what of the map it shows)
    const within = (i) => { const q = BOXES[i]; return q[2] >= x0 && q[0] <= x1 && q[3] >= y0 && q[1] <= y1; };
    bx.setTransform(1, 0, 0, 1, 0, 0);
    const sea = bx.createLinearGradient(0, 0, 0, H); sea.addColorStop(0, '#3f86a6'); sea.addColorStop(0.55, '#35769a'); sea.addColorStop(1, '#2c6388');
    bx.fillStyle = sea; bx.fillRect(0, 0, W, H);
    bx.setTransform(s, 0, 0, s, W / 2 - b.cx * s, H / 2 - b.cy * s);
    // (the lines of an atlas: a meridian every thirty degrees, the equator and the two tropics)
    bx.strokeStyle = 'rgba(255, 255, 255, 0.09)'; bx.lineWidth = px; bx.beginPath();
    for (let lon = -150; lon <= 180; lon += 30) { const x = xOf(lon); bx.moveTo(x, 0); bx.lineTo(x, SIZE.h); }
    for (const lat of [60, 30, -30]) { const y = yOf(lat); bx.moveTo(0, y); bx.lineTo(SIZE.w, y); }
    bx.stroke();
    bx.setLineDash([6 * px, 5 * px]); bx.strokeStyle = 'rgba(255, 255, 255, 0.16)'; bx.beginPath();
    for (const lat of [23.44, 0, -23.44]) { const y = yOf(lat); bx.moveTo(0, y); bx.lineTo(SIZE.w, y); }
    bx.stroke(); bx.setLineDash([]);
    // (the shallows: a pale rim round every shore)
    bx.lineJoin = 'round'; bx.lineCap = 'round';
    bx.strokeStyle = 'rgba(150, 214, 226, 0.2)'; bx.lineWidth = 22 * px; bx.stroke(shore);
    bx.strokeStyle = 'rgba(176, 228, 234, 0.3)'; bx.lineWidth = 11 * px; bx.stroke(shore);
    for (let i = 0; i < N; i++) {
      if (!within(i)) continue;
      const e = model.owner(i), g = LANDS[i].ground;
      bx.fillStyle = css(landColor(g, e >= 0 ? tones[e] : null)); bx.fill(paths[i], 'evenodd');
      const pat = patterns[g];
      if (pat) { try { pat.setTransform(new DOMMatrix([1 / s, 0, 0, 1 / s, 0, 0])); bx.fillStyle = pat; bx.fill(paths[i], 'evenodd'); } catch { /* an old browser: the ground is plain */ } }
    }
    // (galleons are choosing a shore: the lands they may sail to lighten, and every shore is drawn bright)
    if (model.coasts) { bx.fillStyle = 'rgba(160, 222, 255, 0.24)'; for (const i of model.coasts) if (within(i)) bx.fill(paths[i], 'evenodd'); }
    bx.strokeStyle = 'rgba(52, 38, 22, 0.42)'; bx.lineWidth = 1 * px; bx.stroke(inner);
    bx.strokeStyle = 'rgba(52, 38, 22, 0.62)'; bx.lineWidth = 1.7 * px; bx.stroke(outer);
    bx.strokeStyle = 'rgba(28, 52, 70, 0.85)'; bx.lineWidth = 1.2 * px; bx.stroke(shore);
    if (model.coasts) { bx.strokeStyle = 'rgba(200, 240, 255, 0.95)'; bx.lineWidth = 2.2 * px; bx.stroke(shore); }
    bx.strokeStyle = 'rgba(86, 52, 24, 0.9)'; bx.lineWidth = 3.4 * px; bx.stroke(ridge);
    // (the peaks: never smaller than a few pixels, never huge)
    const size = Math.min(15, Math.max(4.2, 72 * b.k)) * px;
    for (const p of peaks) {
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) continue;
      const q = size * p.s, lx = p.x - q * 0.62, rx = p.x + q * 0.62, by = p.y + q * 0.38, ty = p.y - q * 0.62;
      bx.fillStyle = p.quiet ? 'rgba(166, 140, 104, 0.9)' : '#a8845c'; bx.beginPath(); bx.moveTo(lx, by); bx.lineTo(p.x, ty); bx.lineTo(rx, by); bx.closePath(); bx.fill();
      bx.fillStyle = p.quiet ? 'rgba(112, 88, 60, 0.75)' : '#6f5134'; bx.beginPath(); bx.moveTo(p.x, ty); bx.lineTo(rx, by); bx.lineTo(p.x + q * 0.12, by); bx.closePath(); bx.fill();
      if (q > 7 * px) { bx.fillStyle = 'rgba(255, 255, 255, 0.92)'; bx.beginPath(); bx.moveTo(p.x, ty); bx.lineTo(p.x - q * 0.2, ty + q * 0.33); bx.lineTo(p.x - q * 0.04, ty + q * 0.24); bx.lineTo(p.x + q * 0.1, ty + q * 0.36); bx.lineTo(p.x + q * 0.2, ty + q * 0.32); bx.closePath(); bx.fill(); }
      bx.strokeStyle = 'rgba(48, 32, 18, 0.7)'; bx.lineWidth = 0.9 * px; bx.beginPath(); bx.moveTo(lx, by); bx.lineTo(p.x, ty); bx.lineTo(rx, by); bx.stroke();
    }
    bx.setTransform(1, 0, 0, 1, 0, 0);
  };

  const pill = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const FONT = "'Avenir Next', 'Segoe UI', system-ui, sans-serif", SERIF = "Georgia, 'Times New Roman', serif";

  b.paint = (model, time) => {
    const s = b.k * b.dpr, W = canvas.width, H = canvas.height, px = b.dpr / s, d = b.dpr;
    let moving = false;
    // ---- the kept picture: painted again when the lands have changed, when one has dragged past its edge, or a
    // moment after one has stopped bringing the map nearer (meanwhile the old one is stretched: quick, a little soft)
    let again = !kept || b.stale;
    if (!again && kept.k !== b.k) { if (zoomK !== b.k) { zoomK = b.k; zoomAt = time; } if (time - zoomAt > 0.13 || time < zoomAt) again = true; else moving = true; }
    else if (!again && (Math.abs((b.cx - kept.cx) * b.k) > mxp - 2 || Math.abs((b.cy - kept.cy) * b.k) > myp - 2)) again = true;
    if (again) { paintBase(model); kept = { k: b.k, cx: b.cx, cy: b.cy }; b.stale = false; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const r = b.k / kept.k, bw = base.width * r, bh = base.height * r;
    if (r !== 1) { ctx.fillStyle = '#35769a'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(base, W / 2 + (kept.cx - b.cx) * s - bw / 2, H / 2 + (kept.cy - b.cy) * s - bh / 2, bw, bh);
    // (the edges of the picture fall into shade)
    const shade = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.6); shade.addColorStop(0, 'rgba(8, 20, 40, 0)'); shade.addColorStop(1, 'rgba(8, 20, 40, 0.3)');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(s, 0, 0, s, W / 2 - b.cx * s, H / 2 - b.cy * s);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // ---- what has just changed hands flashes; what one points at lightens
    for (const f of model.flashes || []) { const a = 1 - (time - f.at) / 1.1; if (a <= 0 || !seen(f.i)) continue; moving = true; ctx.fillStyle = css(f.tone || [1, 1, 1], 0.6 * a * a); ctx.fill(paths[f.i], 'evenodd'); }
    if (model.hover >= 0 && model.hover !== model.sel) { ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'; ctx.fill(paths[model.hover], 'evenodd'); }
    // ---- where the land one has chosen may send its robots: a line that runs round each
    if (model.targets && model.targets.size) {
      moving = true;
      ctx.setLineDash([7 * px, 5 * px]); ctx.lineDashOffset = -time * 14 * px;
      for (const [i, kind] of model.targets) {
        if (!seen(i)) continue;
        ctx.fillStyle = kind === 'own' ? 'rgba(120, 255, 150, 0.1)' : 'rgba(255, 96, 72, 0.14)'; ctx.fill(paths[i], 'evenodd');
        ctx.strokeStyle = 'rgba(20, 24, 30, 0.55)'; ctx.lineWidth = 4.2 * px; ctx.stroke(paths[i]);
        ctx.strokeStyle = kind === 'own' ? '#8dffa6' : '#ff8266'; ctx.lineWidth = 2.2 * px; ctx.stroke(paths[i]);
      }
      ctx.setLineDash([]);
    }
    if (model.sel >= 0) {
      const glow = 0.5 + 0.5 * Math.sin(time * 4.2); moving = true;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.1 + 0.08 * glow})`; ctx.fill(paths[model.sel], 'evenodd');
      ctx.strokeStyle = 'rgba(16, 20, 28, 0.8)'; ctx.lineWidth = 5.4 * px; ctx.stroke(paths[model.sel]);
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.6 * px; ctx.stroke(paths[model.sel]);
    }
    // ---- from here on, in pixels of the screen: names, cities, plates, arrows
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (b.k < b.kMin * 2.4) {
      // (seen from far: the names of the regions, written across their lands)
      const a = Math.min(1, (b.kMin * 2.4 - b.k) / (b.kMin * 0.8));
      ctx.font = `italic 700 ${Math.round(Math.max(10, Math.min(21, b.w / 66)))}px ${SERIF}`; ctx.lineWidth = 3; ctx.strokeStyle = `rgba(252, 248, 236, ${0.5 * a})`; ctx.fillStyle = `rgba(58, 40, 22, ${0.7 * a})`;
      REGIONS.forEach((r, k) => { const [x, y] = b.toScreen(hearts[k][0], hearts[k][1]), text = r.name.toUpperCase().split('').join('\u200a'); ctx.strokeText(text, x, y); ctx.fillText(text, x, y); });
    }
    for (let i = 0; i < N; i++) {
      const L = LANDS[i];
      if (!L.city || !seen(i)) continue;
      const room = L.room * b.k;
      if (room < 5 && L.city.home < 0) continue;
      const [x, y] = b.toScreen(L.city.at[0], L.city.at[1]), home = L.city.home >= 0, r = home ? Math.min(7.5, Math.max(3.4, room * 0.2)) : Math.min(4.6, Math.max(2.4, room * 0.13));
      ctx.beginPath(); ctx.arc(x, y, r + 1.4, 0, 7); ctx.fillStyle = 'rgba(20, 22, 28, 0.85)'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = home ? '#f7cf3a' : '#fbf6e6'; ctx.fill();
      if (home && r > 5) { ctx.strokeStyle = 'rgba(70, 46, 4, 0.9)'; ctx.lineWidth = 1; for (const a of [0.5, -0.5]) { ctx.beginPath(); ctx.ellipse(x, y, r * 0.78, r * 0.3, a * 1.2, 0, 7); ctx.stroke(); } ctx.beginPath(); ctx.arc(x, y, 1.2, 0, 7); ctx.fillStyle = 'rgba(70, 46, 4, 0.95)'; ctx.fill(); }
      // (its name, on the side away from the plate of its land — when the two are far enough apart to be read)
      const [, py] = b.toScreen(L.at[0], L.at[1]);
      if (room > 40 && Math.abs(py - y) > 30) { ctx.font = `600 ${room > 60 ? 11 : 10}px ${FONT}`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(252, 248, 236, 0.85)'; ctx.fillStyle = '#2a2016'; const ty = y < py ? y - r - 8 : y + r + 9; ctx.strokeText(L.city.name, x, ty); ctx.fillText(L.city.name, x, ty); }
    }
    for (let i = 0; i < N; i++) {
      if (!seen(i)) continue;
      const L = LANDS[i], room = L.room * b.k, P = model.plate(i);
      if (room < 6.5) continue;
      const [x, y] = b.toScreen(L.at[0], L.at[1]);
      if (room > 26) {
        // (its name, over its plate)
        const size = Math.min(15, Math.max(10, room * 0.26));
        ctx.font = `italic 600 ${size}px ${SERIF}`; ctx.lineWidth = 3.2; ctx.strokeStyle = 'rgba(252, 248, 236, 0.8)'; ctx.fillStyle = '#2a2016';
        const ny = L.city && L.city.at[1] < L.at[1] ? y + size * 1.15 + 4 : y - size * 1.15 - 3; // (a city over the plate: the name goes under it)
        ctx.strokeText(L.name, x, P ? ny : y); ctx.fillText(L.name, x, P ? ny : y);
      }
      if (!P) continue; // (nothing is known of what stands there: its name alone)
      if (room < 12.5) {
        // (a small land seen from far: its number alone)
        ctx.font = `800 ${room < 9 ? 9 : 10}px ${FONT}`; ctx.lineWidth = 2.6; ctx.strokeStyle = 'rgba(16, 20, 28, 0.82)'; ctx.fillStyle = P.dim ? '#d6dce4' : '#ffffff';
        ctx.strokeText(P.n, x, y); ctx.fillText(P.n, x, y);
        continue;
      }
      const fs = room > 30 ? 13 : room > 18 ? 12 : 11, ic = fs + 2, showShips = !!P.ships && room > 18;
      ctx.font = `800 ${fs}px ${FONT}`;
      const wn = ctx.measureText(P.n).width, ws = showShips ? ctx.measureText(P.ships).width : 0;
      const w = 5 + (P.fort ? ic + 1 : 0) + ic + 2 + wn + (showShips ? 7 + ic + 2 + ws : 0) + 6, h = fs + 7, x0 = x - w / 2, y0 = y - h / 2;
      pill(x0, y0, w, h, h / 2); ctx.fillStyle = P.mine ? 'rgba(18, 24, 34, 0.9)' : 'rgba(18, 24, 34, 0.72)'; ctx.fill();
      if (P.mine) { ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'; ctx.lineWidth = 1.2; ctx.stroke(); } else if (P.fort) { ctx.strokeStyle = 'rgba(242, 193, 78, 0.9)'; ctx.lineWidth = 1.2; ctx.stroke(); }
      let cx2 = x0 + 5;
      if (P.fort) { if (icons.fort.complete) ctx.drawImage(icons.fort, cx2, y - ic / 2, ic, ic); cx2 += ic + 1; }
      if (icons.robot.complete) ctx.drawImage(icons.robot, cx2, y - ic / 2 - 0.5, ic, ic);
      cx2 += ic + 2;
      ctx.textAlign = 'left'; ctx.fillStyle = P.dim ? '#c9d2dc' : '#ffffff'; ctx.fillText(P.n, cx2, y + 0.5); cx2 += wn;
      if (showShips) { cx2 += 7; if (icons.galleon.complete) ctx.drawImage(icons.galleon, cx2, y - ic / 2, ic, ic); cx2 += ic + 2; ctx.fillStyle = '#bfe6ff'; ctx.fillText(P.ships, cx2, y + 0.5); }
      ctx.textAlign = 'center';
    }
    // ---- what has just marched or sailed: an arrow, a moment
    for (const a of model.arrows || []) {
      const t = (time - a.at) / 1.5;
      if (t >= 1 || t < 0) continue;
      moving = true;
      const [x0, y0] = b.toScreen(LANDS[a.a].at[0], LANDS[a.a].at[1]), [x1, y1] = b.toScreen(LANDS[a.b].at[0], LANDS[a.b].at[1]), dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      const bend = a.sea ? Math.min(90, len * 0.28) : Math.min(26, len * 0.16), mx = (x0 + x1) / 2 - (dy / len) * bend, my = (y0 + y1) / 2 + (dx / len) * bend, alpha = t < 0.7 ? 1 : (1 - t) / 0.3, grow = Math.min(1, t / 0.35);
      const qx = (u) => (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1, qy = (u) => (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
      ctx.beginPath(); ctx.moveTo(x0, y0); for (let u = 0.05; u <= grow + 1e-6; u += 0.05) ctx.lineTo(qx(u), qy(u));
      if (a.sea) ctx.setLineDash([6, 5]);
      ctx.strokeStyle = `rgba(16, 20, 28, ${0.7 * alpha})`; ctx.lineWidth = 6; ctx.stroke();
      ctx.strokeStyle = css(a.tone || [1, 1, 1], alpha); ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      const hx = qx(grow), hy = qy(grow), ang = Math.atan2(hy - qy(Math.max(0, grow - 0.08)), hx - qx(Math.max(0, grow - 0.08)));
      ctx.beginPath(); ctx.moveTo(hx + Math.cos(ang) * 9, hy + Math.sin(ang) * 9); ctx.lineTo(hx + Math.cos(ang + 2.5) * 8, hy + Math.sin(ang + 2.5) * 8); ctx.lineTo(hx + Math.cos(ang - 2.5) * 8, hy + Math.sin(ang - 2.5) * 8); ctx.closePath();
      ctx.fillStyle = css(a.tone || [1, 1, 1], alpha); ctx.fill(); ctx.strokeStyle = `rgba(16, 20, 28, ${0.8 * alpha})`; ctx.lineWidth = 1.2; ctx.stroke();
    }
    return moving;
  };
  return b;
}
