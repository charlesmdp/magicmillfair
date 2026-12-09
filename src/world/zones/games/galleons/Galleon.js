// A galleon, as she is drawn — from her plan (plan.js: her measures, the lines of her hull, her decks, the way up her
// mast). A hull lofted from its sections: a dark bottom, two black wales that sweep up with the sheer, a strake of
// varnished wood with the gun ports and their lids, upper works in her colours with a band of teeth under the
// rails; her sides have an inside, for who walks her decks. A waist between a forecastle and a stern castle of two
// decks — stairs from each to the next, a wheel and its binnacle, a capstan, gratings, a few guns, a bell —; a
// beakhead with its figure before the stem; a stern that rakes aft, with two rows of lit windows, a balcony, a
// carved crest and three lanterns, and a gallery on each quarter. Three masts: tops on the fore and the main, a
// nest at the head of the main topmast, shrouds with their ratlines, stays; courses and topsails of canvas that
// the light goes through — the mark of her livery on the courses —, a lateen on the mizzen, a spritsail under the
// bowsprit; pennants, an ensign. Built once for each livery from the game's own materials, as everything in this
// world is; a ship is that, in a group one moves.
//
// The ship's own frame: +z towards the bow, +x to port (her left, for who looks forward), y up, the waterline at y = 0.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { LAYER } from '../../../../render/Shadows.js';
import { surfaceMaterial } from '../../../../render/SurfaceMaterial.js';
import { GALLEON, STAIRS, section, sideAt, sheer, wales, keel, zAt, tAt, zOf, partAt, deckOf, topOf, topmastZ } from './plan.js';

export { GALLEON };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t;

/**
 * The liveries: a name, the paint of the upper works, the gilding, the cloth, the colour of what is painted on the
 * sails — and what that is (`emblem`: a cross, two bars, a pale, a band, stripes, quarters).
 */
export const LIVERIES = [
  { id: 'scarlet', name: 'The Scarlet Gull', hull: [0.47, 0.05, 0.04], trim: [0.98, 0.72, 0.18], sail: [0.97, 0.94, 0.85], mark: [0.72, 0.1, 0.08], emblem: 'cross' },
  { id: 'azure', name: 'The Azure Wake', hull: [0.05, 0.14, 0.44], trim: [0.98, 0.78, 0.26], sail: [0.96, 0.95, 0.9], mark: [0.1, 0.26, 0.62], emblem: 'bars' },
  { id: 'jade', name: 'The Jade Tide', hull: [0.04, 0.27, 0.19], trim: [0.96, 0.8, 0.34], sail: [0.95, 0.94, 0.86], mark: [0.07, 0.42, 0.3], emblem: 'pale' },
  { id: 'onyx', name: 'The Black Comet', hull: [0.1, 0.1, 0.12], trim: [0.9, 0.9, 0.94], sail: [0.2, 0.19, 0.22], mark: [0.86, 0.86, 0.9], emblem: 'band' },
  // (the two that sail by themselves — see rules.js: the fleet)
  { id: 'gold', name: 'The Golden Goose', hull: [0.38, 0.23, 0.07], trim: [1.0, 0.82, 0.24], sail: [0.98, 0.95, 0.8], mark: [0.95, 0.66, 0.12], emblem: 'stripes' },
  { id: 'plum', name: 'The Plum Duchess', hull: [0.22, 0.05, 0.25], trim: [0.98, 0.76, 0.3], sail: [0.95, 0.9, 0.94], mark: [0.46, 0.12, 0.46], emblem: 'quarters' },
];
/** Where the mark of a livery lies on a course (u across it, v up it: 0 to 1). */
const EMBLEMS = {
  cross: (u, v) => Math.abs(u - 0.5) < 0.1 || Math.abs(v - 0.5) < 0.125,
  bars: (u, v) => Math.abs(v - 0.3125) < 0.0625 || Math.abs(v - 0.6875) < 0.0625,
  pale: (u) => Math.abs(u - 0.5) < 0.2,
  band: (u, v) => Math.abs(v - 0.5) < 0.125,
  stripes: (u) => Math.floor(u * 10) % 2 === 1,
  quarters: (u, v) => (u < 0.5) !== (v < 0.5),
};

let canvas = null;
/** The stuff of the sails: canvas, lit from both sides — and the sun goes through it (one material for every ship). */
export const canvasMaterial = () => (canvas ||= surfaceMaterial({ name: 'canvas', rough: 0.95, spec: 0.03, side: THREE.DoubleSide, cloth: true }));

/** A galleon in that livery: a group, to be put where the ship is. */
export function buildGalleon(world, livery) {
  const G = GALLEON, L = livery, N = G.stations, parts = new Parts(), fine = new Parts(); // (fine: what is too small to throw a shadow or to show in the water)
  const dark = parts.get('woodDark'), painted = parts.get('woodPaint'), deck = parts.get('woodDeck'), flat = parts.get('paint'), cloth = parts.get('doubleSided'), sailcloth = parts.get('canvas'), glow = parts.get('glow');
  const rope = fine.get('matte'), gilt = fine.get('paint'), timber = fine.get('woodDark');
  const tar = [0.15, 0.125, 0.11], oak = [0.5, 0.36, 0.22], pine = [0.8, 0.5, 0.22], pale = [0.86, 0.66, 0.4], spar = [0.95, 0.66, 0.36], cream = [0.93, 0.88, 0.74], iron = [0.09, 0.09, 0.1], cord = [0.2, 0.17, 0.14];
  const [hr, hg, hb] = L.hull, [tr, tg, tb] = L.trim, [mr, mg, mb] = L.mark;
  const col = (b, c, k = 1) => b.tint(c[0] * k, c[1] * k, c[2] * k, 1);
  /** A face of her side, given as it is on her +x side (low aft, high aft, high forward, low forward): drawn on that side, looking out — or in. */
  const face = (b, s, p, o, inward = false) => { const q = p.map(([x, y, z]) => V(s * x, y, z)); return (s > 0) !== inward ? b.quad(q[0], q[1], q[2], q[3], o) : b.quad(q[0], q[3], q[2], q[1], o); };
  const X = sideAt, Z = zOf, T = (i) => i / N;

  // ---- the hull: strakes from section to section, on both sides
  const S = Array.from({ length: N + 1 }, (_, i) => section(T(i)));
  const strakes = [[dark, tar, 1], [dark, tar, 1.2], [dark, tar, 1.4], [dark, oak, 0.7], [painted, pine, 1], [painted, L.hull, 1]];
  for (let i = 0; i < N; i++) for (let j = 0; j < 6; j++) for (const s of [1, -1]) {
    const [b, c, k] = strakes[j], a0 = S[i][j], a1 = S[i + 1][j], b0 = S[i][j + 1], b1 = S[i + 1][j + 1];
    col(b, c, k * (0.95 + 0.05 * Math.sin(i * 2.1 + j * 1.3)));
    face(b, s, [[a0[0], a0[1], Z(T(i), a0[1])], [b0[0], b0[1], Z(T(i), b0[1])], [b1[0], b1[1], Z(T(i + 1), b1[1])], [a1[0], a1[1], Z(T(i + 1), a1[1])]], { tile: 1.6 });
  }
  // (a line along her side at a height that changes along her: her wales, the gilding of her sheer)
  const along = (b, y, r, c, sides = 4, from = 0, to = N, out = 0.03) => {
    col(b, c);
    for (let i = from; i < to; i++) for (const s of [1, -1]) {
      const y0 = y(T(i)), y1 = y(T(i + 1));
      b.rod(V(s * (X(T(i), y0) + out), y0, Z(T(i), y0)), V(s * (X(T(i + 1), y1) + out), y1, Z(T(i + 1), y1)), r, sides, { caps: false });
    }
  };
  along(dark, (t) => wales(t)[0], 0.11, tar); along(dark, (t) => wales(t)[1], 0.085, tar);
  along(flat, (t) => sheer(t) + 0.01, 0.06, L.trim, 4, 0, N - 1);
  // her upper works: over the sheer, the sides of the castles — a band of teeth under their rails —; everywhere
  // an inside to her sides, from the deck up, and a rail on top
  const levels = Array.from({ length: N }, (_, i) => { const part = partAt(T(i + 0.5)); return { part, y: deckOf(part), top: [topOf(part, T(i)), topOf(part, T(i + 1))] }; });
  for (let i = 0; i < N; i++) for (const s of [1, -1]) {
    const { y, top } = levels[i], t0 = T(i), t1 = T(i + 1), h0 = sheer(t0), h1 = sheer(t1);
    const at = (t, yy, inset = 0) => [X(t, yy) - inset, yy, Z(t, yy)];
    if (top[0] > h0 + 0.05) {
      const m0 = Math.max(h0, top[0] - 0.5), m1 = Math.max(h1, top[1] - 0.5);
      col(painted, L.hull, 1.25);
      face(painted, s, [at(t0, h0), at(t0, m0), at(t1, m1), at(t1, h1)], { tile: 1.6 });
      // (the teeth: each stretch of the band is cut corner to corner, a colour on each side)
      const q = [at(t0, m0), at(t0, top[0]), at(t1, top[1]), at(t1, m1)].map(([x, yy, z]) => V(s * x, yy, z)), odd = i % 2 === 0;
      col(painted, odd ? L.mark : cream, odd ? 1.2 : 1);
      if (s > 0) painted.tri(q[0], q[1], q[2]); else painted.tri(q[0], q[2], q[1]);
      col(painted, odd ? cream : L.mark, odd ? 1 : 1.2);
      if (s > 0) painted.tri(q[0], q[2], q[3]); else painted.tri(q[0], q[3], q[2]);
    }
    // the inside, and the rail that caps it
    col(painted, pale, 0.95);
    face(painted, s, [at(t0, y, G.side), at(t0, top[0], G.side), at(t1, top[1], G.side), at(t1, y, G.side)], { tile: 1.6 }, true);
    const c0 = at(t0, top[0]), c1 = at(t1, top[1]), d0 = at(t0, top[0], G.side + 0.04), d1 = at(t1, top[1], G.side + 0.04);
    col(flat, L.trim);
    const cap = [V(s * d0[0], d0[1], d0[2]), V(s * c0[0], c0[1], c0[2]), V(s * c1[0], c1[1], c1[2]), V(s * d1[0], d1[1], d1[2])];
    if (s > 0) flat.quad(cap[0], cap[3], cap[2], cap[1]); else flat.quad(cap[0], cap[1], cap[2], cap[3]);
    // (where a castle begins: the end of its side, over the lower one)
    const next = levels[i + 1];
    if (next && Math.abs(next.top[0] - top[1]) > 0.1) {
      const lo = Math.min(next.top[0], top[1]), hi = Math.max(next.top[0], top[1]), up = next.top[0] > top[1];
      const e = [V(s * (X(t1, lo) - G.side), lo, Z(t1, lo)), V(s * X(t1, lo), lo, Z(t1, lo)), V(s * X(t1, hi), hi, Z(t1, hi)), V(s * (X(t1, hi) - G.side), hi, Z(t1, hi))];
      col(painted, L.hull, 1.1);
      if ((s > 0) === up) painted.quad(e[0], e[3], e[2], e[1]); else painted.quad(e[0], e[1], e[2], e[3]);
    }
  }

  // ---- the decks, from side to side
  const plank = (i0, i1, y, k = 1) => {
    for (let i = i0; i < i1; i++) {
      const wa = X(T(i), y) - G.side, wb = X(T(i + 1), y) - G.side, za = Z(T(i), y), zb = Z(T(i + 1), y), c = k * (0.96 + 0.04 * Math.sin(i * 1.7));
      deck.tint(c, c * 0.95, c * 0.88, 1).quad(V(-wa, y, za), V(-wb, y, zb), V(wb, y, zb), V(wa, y, za), { tile: 2.2, u0: 0, v0: za });
    }
  };
  const iP = Math.round(G.poop[1] * N), iQ = Math.round(G.quarter[1] * N), iF = Math.round(G.fore[0] * N);
  plank(0, iP, G.poop[2]); plank(iP, iQ, G.quarter[2]); plank(iQ, iF, G.deck, 0.97); plank(iF, N, G.fore[2]);
  // the bulkheads, where one deck ends over the next: painted, a door and two lit windows; a rail on top, open
  // where the stairs come up
  const bulkhead = (i, y0, y1, dir) => {
    const t = T(i), z = zAt(t), w0 = X(t, y0) - G.side, w1 = X(t, y1) - G.side;
    col(painted, L.hull, 1.35);
    const q = [V(-w0, y0, z), V(w0, y0, z), V(w1, y1, z), V(-w1, y1, z)];
    if (dir > 0) painted.quad(q[0], q[1], q[2], q[3], { tile: 1.6 }); else painted.quad(q[1], q[0], q[3], q[2], { tile: 1.6 });
    const zf = z + dir * 0.02, h = y1 - y0;
    col(dark, oak, 0.5).box(-0.42, y0, Math.min(zf, zf + dir * 0.04), 0.42, y0 + Math.min(1.75, h - 0.15), Math.max(zf, zf + dir * 0.04));
    col(flat, L.trim).box(0.28, y0 + 0.8, Math.min(zf, zf + dir * 0.07), 0.34, y0 + 0.92, Math.max(zf, zf + dir * 0.07));
    for (const s of [-1, 1]) {
      glow.tint(1, 0.82, 0.45, 1).box(s * 0.9 - 0.2, y0 + h * 0.48, Math.min(zf, zf + dir * 0.03), s * 0.9 + 0.2, y0 + h * 0.48 + 0.42, Math.max(zf, zf + dir * 0.03));
      col(flat, L.trim).box(s * 0.9 - 0.25, y0 + h * 0.48 - 0.06, Math.min(zf, zf + dir * 0.05), s * 0.9 + 0.25, y0 + h * 0.48, Math.max(zf, zf + dir * 0.05));
    }
    col(flat, L.trim).box(-w1, y1 - 0.09, Math.min(zf, zf + dir * 0.06), w1, y1 + 0.02, Math.max(zf, zf + dir * 0.06));
    // the rail: posts and a top, from each side to the stairs and between them
    const st = STAIRS.find((o) => Math.abs(o.head - z) < 0.01), in0 = st ? st.x - st.half - 0.06 : w1, out0 = st ? st.x + st.half + 0.06 : w1;
    col(gilt, L.trim);
    const run = (xa, xb) => { if (xb - xa < 0.25) return; gilt.rod(V(xa, y1 + 0.9, z), V(xb, y1 + 0.9, z), 0.045, 5); for (let k = 0, n = Math.max(1, Math.round((xb - xa) / 0.5)); k <= n; k++) gilt.box(mix(xa, xb, k / n) - 0.035, y1, z - 0.035, mix(xa, xb, k / n) + 0.035, y1 + 0.9, z + 0.035, { faces: 'xXzZ' }); };
    run(-in0, in0);
    if (st) { run(out0, w1); run(-w1, -out0); }
  };
  bulkhead(iQ, G.deck, G.quarter[2], 1); bulkhead(iF, G.deck, G.fore[2], -1); bulkhead(iP, G.quarter[2], G.poop[2], 1);
  // the stairs: seven steps each, between two strings
  for (const st of STAIRS) for (const s of [-1, 1]) {
    const n = 7, x = s * st.x;
    for (let k = 0; k < n; k++) {
      const z0 = mix(st.foot, st.head, k / n), z1 = mix(st.foot, st.head, (k + 1) / n), y1 = mix(st.low, st.high, (k + 1) / n);
      deck.tint(0.9, 0.84, 0.74, 1).box(x - st.half, st.low, Math.min(z0, z1), x + st.half, y1, Math.max(z0, z1), { tile: 2, faces: st.head > st.foot ? 'xXYz' : 'xXYZ' });
    }
    for (const e of [-1, 1]) col(timber, oak, 0.8).beam(V(x + e * (st.half + 0.04), st.low + 0.1, st.foot), V(x + e * (st.half + 0.04), st.high + 0.1, st.head), 0.07, 0.3);
  }

  // ---- the stern: closed, raking aft — the counter, the great cabin and the cabin over it, a balcony between the
  // two, a crest and three lanterns; a gallery on each quarter
  {
    const top = topOf('poop', 0), hs = sheer(0), ys = [...S[0].map((p) => p[1]), top], tone = [[dark, tar, 1], [dark, tar, 1.2], [dark, tar, 1.4], [dark, oak, 0.7], [painted, pine, 0.92], [painted, L.hull, 1], [painted, L.hull, 1.3]];
    for (let j = 0; j < ys.length - 1; j++) {
      const y0 = ys[j], y1 = ys[j + 1], x0 = j < 7 ? X(0, y0) : 0, x1 = X(0, y1), [b, c, k] = tone[j];
      col(b, c, k).quad(V(x0, y0, Z(0, y0)), V(-x0, y0, Z(0, y0)), V(-x1, y1, Z(0, y1)), V(x1, y1, Z(0, y1)), { tile: 1.6 });
    }
    // (what is drawn on it lies on its slope: a panel between two heights, so far from the middle to each side)
    const panel = (b, x0, x1, y0, y1, out = 0.03) => b.quad(V(x1, y0, Z(0, y0) - out), V(x0, y0, Z(0, y0) - out), V(x0, y1, Z(0, y1) - out), V(x1, y1, Z(0, y1) - out));
    const windows = (y0, y1, n, wide) => {
      const half = X(0, (y0 + y1) / 2) * wide, w = (2 * half) / n;
      col(flat, L.trim); panel(flat, -half - 0.1, half + 0.1, y0 - 0.14, y1 + 0.14, 0.03);
      glow.tint(1, 0.84, 0.5, 1);
      for (let k = 0; k < n; k++) panel(glow, -half + k * w + 0.07, -half + (k + 1) * w - 0.07, y0, y1, 0.05);
    };
    windows(3.0, 3.9, 5, 0.84);
    windows(hs + 0.75, hs + 1.6, 4, 0.8);
    // the balcony: a walk across the stern at the sheer, on brackets, with its rail
    const by = hs + 0.05, bw = X(0, by) + 0.08, bz = Z(0, by);
    col(dark, oak, 0.9).box(-bw, by - 0.1, bz - 0.7, bw, by, bz + 0.1);
    for (const x of [-bw * 0.7, 0, bw * 0.7]) col(timber, oak, 0.7).beam(V(x, by - 0.75, bz + 0.12), V(x, by - 0.1, bz - 0.55), 0.12, 0.12);
    col(gilt, L.trim).rod(V(-bw, by + 0.85, bz - 0.66), V(bw, by + 0.85, bz - 0.66), 0.045, 5);
    for (let k = 0; k <= 10; k++) gilt.box(mix(-bw, bw, k / 10) - 0.035, by, bz - 0.7, mix(-bw, bw, k / 10) + 0.035, by + 0.85, bz - 0.63, { faces: 'xXzZ' });
    for (const s of [-1, 1]) gilt.rod(V(s * bw, by + 0.85, bz - 0.66), V(s * bw, by + 0.85, bz + 0.05), 0.045, 5);
    // a painted band under the rail of the poop, and the crest over it: an arch, a boss in its middle
    col(painted, L.mark, 1.2); panel(painted, -X(0, 7.0) * 0.9, X(0, 7.0) * 0.9, hs + 1.95, top - 0.35, 0.03);
    const tz = Z(0, top), tw = X(0, top);
    col(flat, L.trim);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI, b = ((k + 1) / 8) * Math.PI; flat.beam(V(-Math.cos(a) * tw, top + Math.sin(a) * 0.85, tz - 0.02), V(-Math.cos(b) * tw, top + Math.sin(b) * 0.85, tz - 0.02), 0.2, 0.16); }
    col(flat, L.mark, 1.3).place(0, top + 0.32, tz - 0.06, 0, Math.PI / 2).cylinder(0, 0, 0, 0.3, 0.3, 0.1, 10, { capBottom: true }).pop();
    // the lanterns
    for (const [x, k] of [[0, 1], [-tw * 0.72, 0.7], [tw * 0.72, 0.7]]) {
      const y = top + (x ? 0.55 : 0.85);
      col(flat, L.trim).cylinder(x, y, tz - 0.25, 0.05 * k, 0.05 * k, 0.5 * k, 6);
      glow.tint(1, 0.8, 0.4, 1).cylinder(x, y + 0.5 * k, tz - 0.25, 0.2 * k, 0.27 * k, 0.55 * k, 6);
      col(flat, L.trim).cylinder(x, y + 1.05 * k, tz - 0.25, 0.32 * k, 0.03 * k, 0.32 * k, 6);
    }
    // the galleries of the quarters: a bay on each side, under a little roof, two lit windows
    for (const s of [1, -1]) {
      const t1 = 0.09, y0 = 2.95, y1 = 4.55, out = 0.42, a = [X(0, y0) + out, y0, Z(0, y0)], b = [X(0, y1) + out, y1, Z(0, y1)], c = [X(t1, y1) + out, y1, zAt(t1)], d = [X(t1, y0) + out, y0, zAt(t1)];
      col(painted, L.hull, 1.3); face(painted, s, [a, b, c, d], { tile: 1.6 });
      face(painted, s, [d, c, [X(t1 + 0.012, y1), y1, zAt(t1 + 0.012)], [X(t1 + 0.012, y0), y0, zAt(t1 + 0.012)]], { tile: 1.6 }); // (its forward end)
      col(painted, L.hull, 1.3).quad(V(s * a[0], a[1], a[2]), V(s * X(0, y0), y0, Z(0, y0)), V(s * X(0, y1), y1, Z(0, y1)), V(s * b[0], b[1], b[2]), { normal: V(0, 0, -1) }); // (…and its after one)
      col(dark, tar, 1.6); face(dark, s, [b, [X(0, y1 + 0.55), y1 + 0.55, Z(0, y1 + 0.55)], [X(t1, y1 + 0.55), y1 + 0.55, zAt(t1)], c]); // the roof
      col(dark, oak, 0.6); face(dark, s, [[X(0, y0 - 0.5), y0 - 0.5, Z(0, y0 - 0.5)], a, d, [X(t1, y0 - 0.5), y0 - 0.5, zAt(t1)]]); // its underside
      for (const f of [0.14, 0.57]) {
        const p = (ff, yy) => [mix(a[0], d[0], ff) + 0.03, yy, mix(Z(0, yy), zAt(t1), ff)];
        glow.tint(1, 0.84, 0.5, 1); face(glow, s, [p(f, 3.5), p(f, 4.2), p(f + 0.29, 4.2), p(f + 0.29, 3.5)]);
      }
      col(flat, L.trim).rod(V(s * (b[0] + 0.02), y1, b[2]), V(s * (c[0] + 0.02), y1, c[2]), 0.05, 4).rod(V(s * (a[0] + 0.02), y0, a[2]), V(s * (d[0] + 0.02), y0, d[2]), 0.05, 4);
    }
    // the sternpost and the rudder
    col(dark, tar, 1.3).box(-0.12, -keel(0), zAt(0) - 0.12, 0.12, 1.2, zAt(0) + 0.05, { tile: 1.4 });
    col(dark, oak, 0.75).box(-0.08, -keel(0) * 0.95, zAt(0) - 1.0, 0.08, 1.5, zAt(0) - 0.1, { tile: 1.4 });
  }

  // ---- the bow: the stem, the keel, the beakhead and its figure, the anchors
  {
    col(dark, tar, 1.2);
    for (let i = Math.round(N * 0.8); i < N; i++) dark.beam(V(0, -keel(T(i)) - 0.05, zAt(T(i))), V(0, -keel(T(i + 1)) - 0.05, zAt(T(i + 1))), 0.3, 0.34, { tile: 1.4 });
    dark.beam(V(0, -0.4, Z(1, -0.4) - 0.08), V(0, 6.1, Z(1, 6.1) + 0.02), 0.3, 0.4, { tile: 1.4 });
    dark.beam(V(0, -G.draft - 0.12, zAt(0.08)), V(0, -G.draft - 0.12, zAt(0.84)), 0.3, 0.3, { tile: 1.4 });
    // the beakhead: two rails a side that sweep up to the figure, timbers between them, a grating for a floor
    const tip = 18.1, low = (f, s) => V(s * mix(0.95, 0.14, f), 3.3 + 1.25 * f * f, mix(12.5, tip - 0.25, f)), up = (f, s) => V(s * mix(1.1, 0.2, f), 4.55 + 0.75 * f * f, mix(12.3, tip - 0.5, f));
    for (const s of [1, -1]) {
      for (let k = 0; k < 4; k++) { col(painted, L.hull, 1.3).beam(low(k / 4, s), low((k + 1) / 4, s), 0.14, 0.2); col(flat, L.trim).rod(up(k / 4, s), up((k + 1) / 4, s), 0.06, 5); }
      for (let k = 1; k <= 3; k++) col(timber, L.hull, 1.2).beam(low(k / 4, s), up(k / 4, s), 0.07, 0.07);
    }
    for (let k = 0; k < 4; k++) col(rope, tar, 0.9).quad(low(k / 4, -1), low((k + 1) / 4, -1), low((k + 1) / 4, 1), low(k / 4, 1));
    // the figurehead: a gilded robot, looking ahead
    col(flat, L.trim).cylinder(0, 4.25, tip, 0.2, 0.34, 0.75, 8).cylinder(0, 5.0, tip + 0.05, 0.42, 0.36, 0.62, 8).cylinder(0, 5.62, tip + 0.05, 0.03, 0.03, 0.4, 5);
    glow.tint(0.5, 1, 0.9, 1).box(-0.27, 5.22, tip + 0.4, -0.08, 5.42, tip + 0.47).box(0.08, 5.22, tip + 0.4, 0.27, 5.42, tip + 0.47);
    glow.tint(1, 0.6, 0.3, 1).cylinder(0, 6.0, tip + 0.05, 0.07, 0.07, 0.1, 6);
    // the anchors, hung from their catheads
    for (const s of [1, -1]) {
      const z = 11.2, x = X(tAt(z), 5.4) + 0.75, y = topOf('fore', tAt(z)) + 0.05;
      col(timber, oak, 0.8).beam(V(s * (x - 1.1), y, z - 0.05), V(s * x, y + 0.1, z), 0.2, 0.2);
      col(rope, iron).rod(V(s * x, y - 0.1, z), V(s * x, y - 2.1, z), 0.055, 5).rod(V(s * x, y - 0.35, z - 0.55), V(s * x, y - 0.35, z + 0.55), 0.05, 5);
      for (const e of [-1, 1]) rope.rod(V(s * x, y - 2.1, z), V(s * x, y - 1.6, z + e * 0.6), 0.055, 5);
    }
  }

  // ---- on deck: gratings, the capstan, the wheel and its binnacle, the bell, the guns of the waist, a skylight
  {
    const yd = G.deck;
    for (const [z0, z1, w] of [[1.2, 3.6, 1.0], [-4.1, -3.3, 0.75]]) { col(rope, [0.11, 0.09, 0.07]).box(-w, yd, z0, w, yd + 0.09, z1, { faces: 'xXYzZ' }); col(timber, oak, 0.9).box(-w - 0.1, yd, z0 - 0.1, w + 0.1, yd + 0.06, z1 + 0.1, { faces: 'xXYzZ' }); }
    col(dark, oak).place(0, yd, -2.45).lathe([[0.4, 0], [0.26, 0.25], [0.26, 0.75], [0.42, 0.85], [0.42, 1.0], [0.001, 1.02]], 10).pop();
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI; col(timber, pale).rod(V(-Math.cos(a) * 1.05, yd + 0.92, -2.45 - Math.sin(a) * 1.05), V(Math.cos(a) * 1.05, yd + 0.92, -2.45 + Math.sin(a) * 1.05), 0.035, 5); }
    // the wheel, before who steers; the binnacle before it
    const [wx, wy, wz] = G.wheel, yw = wy + 1.0;
    col(dark, oak).box(wx - 0.13, wy, wz - 0.14, wx + 0.13, yw + 0.05, wz + 0.14);
    col(gilt, [tr * 0.8, tg * 0.6, tb * 0.3]);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2; gilt.rod(V(wx + Math.cos(a) * 0.5, yw + Math.sin(a) * 0.5, wz - 0.2), V(wx + Math.cos(b) * 0.5, yw + Math.sin(b) * 0.5, wz - 0.2), 0.04, 5); gilt.rod(V(wx, yw, wz - 0.2), V(wx + Math.cos(a) * 0.66, yw + Math.sin(a) * 0.66, wz - 0.2), 0.025, 4); }
    col(dark, oak, 0.85).box(-0.26, wy, -5.4, 0.26, wy + 0.95, -5.0);
    glow.tint(1, 0.86, 0.5, 1).box(-0.16, wy + 0.62, -5.42, 0.16, wy + 0.86, -5.4);
    col(flat, L.trim).box(-0.3, wy + 0.95, -5.44, 0.3, wy + 1.0, -4.96);
    // the bell, over the break of the forecastle
    const zb = zAt(G.fore[0]), yb = G.fore[2];
    for (const x of [-0.32, 0.32]) col(timber, oak, 0.9).box(x - 0.05, yb, zb - 0.05, x + 0.05, yb + 1.25, zb + 0.05);
    timber.box(-0.42, yb + 1.25, zb - 0.07, 0.42, yb + 1.37, zb + 0.07);
    col(gilt, L.trim).place(0, yb + 0.8, zb).lathe([[0.2, 0], [0.17, 0.12], [0.1, 0.3], [0.03, 0.4], [0.001, 0.45]], 8).pop();
    // the bitts of the bowsprit, across the forecastle: one walks as far as them
    for (const x of [-0.5, 0.5]) col(timber, oak, 0.9).box(x - 0.08, yb, 10.5, x + 0.08, yb + 0.9, 10.66);
    timber.box(-0.8, yb + 0.6, 10.5, 0.8, yb + 0.74, 10.66);
    // the guns of the waist: a carriage, a barrel run out over the side
    for (const s of [1, -1]) for (const z of [0.6, 2.8]) {
      const x = (z < 1 ? 2.6 : 2.5) * s, side = X(tAt(z), yd + 0.6);
      col(timber, oak, 0.8).box(Math.min(x - 0.5, x + 0.5), yd, z - 0.3, Math.max(x - 0.5, x + 0.5), yd + 0.38, z + 0.3);
      col(rope, iron).rod(V(x - s * 0.55, yd + 0.55, z), V(s * (side + 0.5), yd + 0.6, z), 0.13, 7);
      col(dark, [0.05, 0.045, 0.04]).box(Math.min(s * (side + 0.01), s * (side + 0.04)), yd + 0.38, z - 0.28, Math.max(s * (side + 0.01), s * (side + 0.04)), yd + 0.85, z + 0.28);
    }
    // a skylight on the poop
    const ys = G.poop[2];
    col(dark, oak, 0.9).box(-0.5, ys, -11.95, 0.5, ys + 0.3, -11.25);
    glow.tint(0.75, 0.6, 0.34, 1).box(-0.42, ys + 0.3, -11.88, 0.42, ys + 0.34, -11.32, { faces: 'Y' });
  }

  // ---- the guns: a port, its lid lifted, a muzzle — on both sides; where each is, for who fires them
  const guns = [];
  for (let k = 0; k < G.guns; k++) {
    const z = -7.2 + k * 2.55, t = tAt(z), y = 1.12;
    for (const s of [1, -1]) {
      const x = s * (X(t, y) + 0.02), top = s * (X(t, y + 0.32) + 0.03);
      col(rope, [0.06, 0.05, 0.05]).box(Math.min(x, x - s * 0.06), y - 0.3, z - 0.36, Math.max(x, x - s * 0.06), y + 0.3, z + 0.36);
      col(cloth, L.mark, 1.15).quad(V(top, y + 0.32, z - 0.38), V(top + s * 0.5, y + 0.66, z - 0.38), V(top + s * 0.5, y + 0.66, z + 0.38), V(top, y + 0.32, z + 0.38)); // (the lid, lifted)
      col(rope, iron).rod(V(x - s * 0.5, y, z), V(x + s * 0.62, y + 0.02, z), 0.15, 7);
      guns.push({ side: s, x: x + s * 0.62, y, z });
    }
  }

  // ---- the masts, their tops, the yards and the sails
  // (the yards are swung round their mast, all the same way: `turn` puts a point of a sail, given square to the keel, where it is)
  const cb = Math.cos(G.brace), sb = Math.sin(G.brace), turn = (x, y, z, zm) => V(x * cb + (z - zm) * sb, y, zm + (z - zm) * cb - x * sb);
  const yard = (z, y, half, r = 0.11) => { col(dark, spar, 0.85).rod(turn(-half, y, z, z), turn(half, y, z, z), r, 6); };
  /**
   * A sheet of cloth through P(u, v) (0 to 1 each way), `nu` cloths by `nv`, each of the colour `tone(i, j)` says:
   * its light is as smooth as the cloth is (every corner has the sheet's own normal there — cloths lit one by one
   * make a sail of facets).
   */
  const sheet = (nu, nv, P, tone) => {
    const e = 2e-3, at = (u, v) => P(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v)));
    const pts = [], nrm = [];
    for (let i = 0; i <= nu; i++) {
      pts.push([]); nrm.push([]);
      for (let j = 0; j <= nv; j++) {
        const u = i / nu, v = Math.min(j / nv, 0.995);
        pts[i].push(P(u, j / nv));
        nrm[i].push(at(u + e, v).sub(at(u - e, v)).cross(at(u, v + e).sub(at(u, v - e))).normalize());
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const c = tone(i, j), rgb = [c[0], c[1], c[2], 1], id = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => sailcloth.vert(pts[a][b], nrm[a][b], 0, 0, rgb));
      sailcloth.idx.push(id[0], id[1], id[2], id[0], id[2], id[3]);
    }
  };
  const shade = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
  /** A square sail between its foot (y0, half as wide as w0) and its head (y1, w1): it bellies forward, its foot arches up; `mark`: what is painted on it. */
  const sail = (z, y0, y1, w0, w1, belly, mark = null) => {
    const nu = 10, nv = mark ? 8 : 5;
    const P = (u, v) => { const y = mix(y0, y1, v), w = mix(w0, w1, v); return turn((u - 0.5) * 2 * w, y + 0.55 * Math.sin(Math.PI * u) * (1 - v) ** 2, z + 0.14 + belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)), z); };
    // (its cloths show: one a little darker than the next; lighter towards the head)
    sheet(nu, nv, P, (i, j) => shade(mark && mark((i + 0.5) / nu, (j + 0.5) / nv) ? L.mark : L.sail, (i % 2 ? 0.94 : 1) * (0.9 + 0.1 * ((j + 1) / nv))));
  };
  // a sail cut in a triangle, between three points — the two ends of its yard, then its clew: bellied to one side
  const lateen = (a, b, c, belly, n = 7) => {
    const P = (u, v) => { const p = a.clone().lerp(b, u).lerp(c, v); p.x += belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.1 + 0.8 * v)) * (1 - v * 0.6); return p; };
    sheet(n, n - 2, P, (i, j) => shade(L.sail, (i % 2 ? 0.94 : 1) * (0.9 + 0.1 * (1 - j / n))));
  };
  /** A long pennant from a masthead: two colours, a forked tail, streaming aft. */
  const pennant = (x, y, z, long, tall) => {
    const at = (u, v) => V(x - 0.22 * u * long + 0.18 * Math.sin(u * 5.5), y - tall * (0.5 + (v - 0.5) * (1 - 0.55 * u)) - 0.12 * u * long, z - u * long);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
      const u0 = i / 5, u1 = (i + 1) / 5, c = j ? L.trim : L.mark;
      col(cloth, c, j ? 1 : 1.2);
      if (i < 4) cloth.quad(at(u0, j / 2), at(u1, j / 2), at(u1, (j + 1) / 2), at(u0, (j + 1) / 2)); else cloth.tri(at(u0, j / 2), at(1, j ? 0.9 : 0.1), at(u0, (j + 1) / 2));
    }
  };
  /** A round top: a floor, a basket round it (in her colours, a gilded rim) — `r` wide at its floor. */
  const top = (y, z, r, tall) => {
    deck.tint(0.86, 0.8, 0.7, 1).cylinder(0, y - 0.1, z, r * 0.92, r, 0.1, 10, { capBottom: true });
    col(cloth, L.hull, 1.3).place(0, y, z).lathe([[r, 0], [r * 1.28, tall]], 10).pop();
    col(flat, L.trim).place(0, y + tall - 0.05, z).lathe([[r * 1.27, 0], [r * 1.33, 0.05], [r * 1.27, 0.1]], 10).pop();
    col(cloth, L.mark, 1.2).place(0, y + tall * 0.42, z).lathe([[r * 1.125, 0], [r * 1.185, tall * 0.2]], 10).pop();
  };
  /** The shrouds of a mast on both sides, from `feet(k, side)` up to `head(k, side)`: `n` of them a side, with their ratlines. */
  const shrouds = (n, feet, head, rungs = 0.5) => {
    col(rope, cord);
    for (const s of [1, -1]) {
      const a = Array.from({ length: n }, (_, k) => feet(k, s)), b = Array.from({ length: n }, (_, k) => head(k, s));
      for (let k = 0; k < n; k++) rope.rod(a[k], b[k], 0.028, 4, { caps: false });
      if (!rungs) continue;
      const tall = b[0].y - a[0].y;
      for (let h = rungs; h < tall - 0.2; h += rungs) rope.rod(a[0].clone().lerp(b[0], h / tall), a[n - 1].clone().lerp(b[n - 1], h / tall), 0.016, 3, { caps: false });
    }
  };
  const M = G.masts;
  for (const [name, m] of Object.entries(M)) {
    const tall = name !== 'mizzen';
    col(painted, spar).cylinder(0, m.foot - 0.4, m.z, m.r, m.r * 0.78, (tall ? m.top + 1.1 : m.head) - m.foot + 0.4, 8, { tile: 1.2 });
    const zt = tall ? topmastZ(m) : m.z;
    if (tall) painted.cylinder(0, m.top - 0.5, zt, m.r * 0.62, m.r * 0.42, m.head + 0.6 - m.top + 0.5, 7, { tile: 1.2 });
    painted.cylinder(0, tall ? m.head + 0.3 : m.head, zt, m.r * 0.32, m.r * 0.14, m.pole - m.head - (tall ? 0.3 : 0), 6, { tile: 1.2 });
    for (let y = m.foot + 2.4; y < (tall ? m.top : m.head) - 1; y += 2.6) col(flat, tar, 1.6).cylinder(0, y, m.z, m.r * 0.97 + 0.012, m.r * 0.96 + 0.012, 0.14, 8, { capTop: false }); // (its hoops)
    col(flat, L.trim).cylinder(0, m.pole, zt, 0.09, 0.01, 0.28, 5);
    pennant(0, m.pole - 0.05, zt, name === 'main' ? 5.2 : name === 'fore' ? 3.8 : 3.0, name === 'main' ? 0.85 : 0.65);
    if (tall) top(m.top, m.z, 1.0, 0.78);
    if (name === 'main') top(m.head, zt, 0.5, 0.8);
    // the shrouds: from the channels on her side to under the top; of the topmast: from the rim of the top to its head
    const t0 = tAt(m.z - 0.5);
    const foot = (k, s) => { const z = m.z - 0.5 - k * 0.62, t = tAt(z), y = topOf(partAt(t), t) + 0.03; return V(s * (X(t, y) + 0.3), y, z); };
    shrouds(4, foot, (k, s) => V(s * 0.32, (tall ? m.top : m.head) - 0.35, m.z - 0.1 - k * 0.05), tall ? 0.5 : 0);
    for (const s of [1, -1]) { const a = foot(0, s), b = foot(3, s); col(timber, tar, 1.4).box(Math.min(s * (X(t0, a.y) - 0.02), a.x + s * 0.06), Math.min(a.y, b.y) - 0.1, b.z - 0.2, Math.max(s * (X(t0, a.y) - 0.02), a.x + s * 0.06), Math.min(a.y, b.y) - 0.02, a.z + 0.2); }
    if (tall) shrouds(3, (k, s) => V(s * 1.26, m.top + 0.76, m.z - 0.1 - k * 0.3), (k, s) => V(s * 0.2, m.head - (name === 'main' ? 0.45 : 0.3), zt - 0.02 - k * 0.03), name === 'main' ? 0.5 : 0);
  }
  // the sails of the fore and of the main: a course — the mark of her livery on it — and a topsail
  for (const [m, wide] of [[M.fore, 5.7], [M.main, 6.9]]) {
    const y0 = m.foot + (m === M.main ? 3.7 : 2.3), y1 = m.top - 1.2, y2 = m.top + 0.95, y3 = m.head - 1.2;
    yard(m.z, y1 + 0.15, wide + 0.35, 0.13); yard(topmastZ(m), y3 + 0.12, wide * 0.66 + 0.3, 0.1);
    sail(m.z, y0, y1, wide * 0.93, wide, 1.5, EMBLEMS[L.emblem]);
    sail(m.z + m.r * 0.6, y2, y3, wide * 0.9, wide * 0.66, 1.1);
  }
  // the mizzen: a lateen sail on its long slanting yard
  {
    const m = M.mizzen, a = V(0.25, m.foot + 3.2, m.z + 3.4), b = V(0.25, m.head - 0.4, m.z - 4.6), c = V(0.25, G.poop[2] + 2.7, m.z - 5.3); // (its foot: over the heads of who walks the quarterdeck and the poop)
    col(dark, oak, 0.85).rod(a, b, 0.09, 6);
    lateen(a, b, c, 1.0);
  }
  // the bowsprit and its spritsail, the stays between the masts
  {
    const b0 = V(0, G.fore[2] + 0.45, 10.4), b1 = V(0, 9.4, 20.8), fm = M.fore, mm = M.main, mz = M.mizzen;
    col(dark, spar).rod(b0, b1, 0.18, 7, { r1: 0.1 });
    const at = b0.clone().lerp(b1, 0.58);
    col(dark, oak, 0.85).rod(V(-2.7, at.y - 0.25, at.z), V(2.7, at.y - 0.25, at.z), 0.08, 6);
    sheet(6, 3, (u, v) => V((u - 0.5) * 2 * mix(2.5, 2.2, v), at.y - 0.4 - v * 2.6, at.z - 0.25 * v + 0.6 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (0.15 + 0.8 * v))), (i, j) => shade(L.sail, (i % 2 ? 0.94 : 1) * (0.92 + 0.08 * (1 - j / 3))));
    col(rope, cord).rod(V(0, fm.top + 0.4, fm.z), b0.clone().lerp(b1, 0.85), 0.03, 4, { caps: false }).rod(V(0, fm.head, fm.z + 0.4), b1, 0.025, 4, { caps: false })
      .rod(V(0, mm.top + 0.4, mm.z), V(0, fm.foot + 1.6, fm.z - 0.25), 0.03, 4, { caps: false }).rod(V(0, mm.head, mm.z + 0.45), V(0, fm.top + 0.9, fm.z), 0.025, 4, { caps: false })
      .rod(V(0, mz.head - 0.6, mz.z), V(0, mm.foot + 2.2, mm.z - 0.3), 0.025, 4, { caps: false });
  }
  // the ensign, over the stern: three stripes that stream aft
  {
    const top = topOf('poop', 0), z = zOf(0, top) - 0.2, y = top + 0.1, x = sideAt(0, top) * 0.5;
    col(flat, L.trim).rod(V(x, y, z), V(x, y + 3.6, z - 1.0), 0.05, 5);
    const P = (u, v) => V(x + 0.28 * Math.sin(u * 5), y + 3.5 - v * 1.9 - u * 0.3, z - 1.0 - u * 3.2 + v * 0.5);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { col(cloth, j === 1 ? L.trim : L.mark, j === 1 ? 1 : 1.2).quad(P(i / 6, j / 3), P((i + 1) / 6, j / 3), P((i + 1) / 6, (j + 1) / 3), P(i / 6, (j + 1) / 3)); }
  }

  const phone = world.engine.tier.phone, materials = { ...world.materials, canvas: canvasMaterial() };
  const group = parts.toMeshes(materials, { name: `galleon-${L.id}`, layers: phone ? [LAYER.REFLECT] : [LAYER.DYNAMIC_CASTER, LAYER.REFLECT] });
  for (const mesh of [...fine.toMeshes(materials, { name: `galleon-${L.id}-fine` }).children]) group.add(mesh);
  // From afar she is three meshes instead of ten (Galleons._place shows the ones or the others): her timber and
  // her paint in one — a plain material, the mean colour of each texture in the colour of its vertices —, her
  // canvas and her flags in another, her lit windows and her lanterns in the third. Her ropes are not drawn there:
  // they are thinner than a pixel long before. (FAR: the mean of each texture over that of the plain one, in
  // linear light.)
  const far = new Parts(), hull = far.get('matte'), sails = far.get('canvas'), lights = far.get('glow');
  const FAR = { woodDark: [0.143, 0.075, 0.037], woodDeck: [0.411, 0.301, 0.198], woodPaint: [1.316, 1.302, 1.208], plain: [1, 1, 1], flag: [0.572, 0.572, 0.572] };
  const pour = (into, from, k) => {
    const base = into.count;
    for (const v of from.pos) into.pos.push(v);
    for (const v of from.nrm) into.nrm.push(v);
    for (const v of from.uv) into.uv.push(v);
    for (let i = 0; i < from.col.length; i += 4) into.col.push(from.col[i] * k[0], from.col[i + 1] * k[1], from.col[i + 2] * k[2], from.col[i + 3]);
    for (const j of from.idx) into.idx.push(base + j);
    into.count += from.count;
  };
  pour(hull, dark, FAR.woodDark); pour(hull, timber, FAR.woodDark); pour(hull, deck, FAR.woodDeck); pour(hull, painted, FAR.woodPaint);
  pour(hull, flat, FAR.plain); pour(hull, gilt, FAR.plain); pour(lights, glow, FAR.plain);
  pour(sails, sailcloth, FAR.plain); pour(sails, cloth, FAR.flag);
  for (const mesh of [...far.toMeshes(materials, { name: `galleon-${L.id}-far`, layers: [LAYER.REFLECT] }).children]) { mesh.visible = false; group.add(mesh); }
  group.userData = { livery: L, guns };
  return group;
}

/** How far from the lens a ship is drawn in full (m) — and, once she is not, how near she must come to be again. */
export const NEAR_SHIP = [75, 62];
