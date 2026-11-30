// The preview of a fair gone viral, in the game — the administrator's, with ?crowd=100 in the address (main.js): the
// imaginary sponsors of app/crowd.js on every place a sponsor can hold, in this browser alone. This makes them into
// what the shop of the game holds (net/Shop.js: preview): the places as the server would tell them, each logo drawn
// here on a canvas — a shape, a colour, initials, as app/crowd.js describes it — and the pictures of the companions
// of the plaques, a paw on a soft colour. What paints the panels, the wall, the villages and the plates is handed the
// canvas itself (net/Shop.js: drawnPictures, loadImage); the lists of the interface, which show a picture by its
// address, are given the same logo written in SVG (markSvg, as on the page of the sponsors), under an address of
// this browser's own (a blob: nothing is fetched).
//
// Loaded only when the preview is asked for. What it costs, once: some 105 canvases of 128 × 128 (about 7 MB of
// memory) and as many small SVGs, a few milliseconds; then each place is painted again once, as when a sponsor
// changes — no mesh, no draw call more, the same textures.
import { crowd, markSvg, markText, MARK_BAR, MARK_FONTS } from '../app/crowd.js';
import { drawnPictures } from '../net/Shop.js';

const SIDE = 128; // px: the side of a picture (a panel paints a logo some 100 px across at the most)

/** A canvas of its own with `draw(ctx)` on it, kept under the address `url` (what paints a sign tells one picture from another by it). */
function picture(url, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIDE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  draw(ctx);
  canvas.src = url;
  drawnPictures.set(url, canvas);
  return url;
}

/** A logo of app/crowd.js (markOf): its shape in its colour, a bar under the letters for some, its initials. */
function drawMark(ctx, mark) {
  ctx.save();
  ctx.scale(SIDE / 100, SIDE / 100);
  ctx.fillStyle = mark.bg;
  ctx.fill(new Path2D(mark.d));
  ctx.fillStyle = mark.fg;
  if (mark.bar) { const [x, y, w, h] = MARK_BAR; ctx.globalAlpha = 0.75; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 2); else ctx.rect(x, y, w, h); ctx.fill(); ctx.globalAlpha = 1; }
  const t = markText(mark);
  ctx.font = `800 ${t.size}px ${mark.serif ? MARK_FONTS.serif : MARK_FONTS.sans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(mark.letters, t.x, t.y, 88);
  ctx.restore();
}

/** The picture of a companion of the plaques (petOf): a paw on a soft colour. */
function drawPet(ctx, pet) {
  ctx.fillStyle = pet.bg;
  ctx.fillRect(0, 0, SIDE, SIDE);
  ctx.save();
  ctx.translate(SIDE / 2, SIDE / 2 + 4);
  ctx.rotate((pet.tilt * Math.PI) / 180);
  ctx.fillStyle = pet.fg;
  const r = SIDE * 0.3;
  ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.62, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
  for (const [ox, oy] of [[-0.66, -0.18], [-0.24, -0.62], [0.24, -0.62], [0.66, -0.18]]) { ctx.beginPath(); ctx.ellipse(ox * r, oy * r, r * 0.21, r * 0.27, ox * 0.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

/**
 * The fair with `n` imaginary sponsors, ready for the shop (Shop.preview): { n, slots, sponsors (how many), places
 * (how many dressed, the plaques aside) } — every logo drawn, and named by its address in `slots`.
 */
export async function crowdPreview(n) {
  const made = crowd(n), urls = new Map();
  // (a logo: under the address of its SVG, which the lists show; a picture of the plates, which only the plates show: under its name)
  for (const [key, mark] of Object.entries(made.marks)) urls.set(key, picture(URL.createObjectURL(new Blob([markSvg(mark, SIDE)], { type: 'image/svg+xml' })), (ctx) => drawMark(ctx, mark)));
  for (const [key, pet] of Object.entries(made.pets)) urls.set(key, picture(key, (ctx) => drawPet(ctx, pet)));
  const slots = {};
  for (const [id, s] of Object.entries(made.slots)) slots[id] = { ...s, logo: (s.logo && urls.get(s.logo)) || null };
  return { n: made.n, slots, sponsors: made.sponsors.length, places: Object.keys(slots).filter((id) => !id.startsWith('plaque:')).length };
}
