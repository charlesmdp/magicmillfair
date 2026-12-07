// A galleon, as it is drawn: a hull lofted from its sections — a dark bottom, a wale, a painted gun strake with its
// ports, gilded rails —, a forecastle and a high stern castle with a lit gallery, three masts with their yards, set
// sails that belly forward, shrouds and stays, pennants, a lantern. Built once for each livery from the game's own
// materials, as everything in this world is; a ship is that, in a group one moves.
//
// The ship's own frame: +z towards the bow, +x to starboard, y up, the waterline at y = 0.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { LAYER } from '../../../../render/Shadows.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, t) => a + (b - a) * t, smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

/** The measures of a galleon (m). */
export const GALLEON = {
  length: 27, beam: 7.6, draft: 2.3,
  deck: 2.5, // the main deck, over the water
  fore: [0.73, 0.965, 4.35], // the forecastle: from where to where along the hull (0 the stern, 1 the bow), its deck
  quarter: [0, 0.3, 4.7], // the quarterdeck
  poop: [0, 0.14, 6.5], // the poop
  helm: [0, 4.7, -5.6], // where who steers stands (the ship's frame)
  brace: 0.44, // radians: how far the yards are swung round the masts — the sails take the wind on the quarter
  guns: 6, // a side
  masts: [[7.6, 20.5, 0.3], [-0.4, 25, 0.34], [-8.6, 17, 0.26]], // fore, main, mizzen: [z, how high over the deck it stands on, how thick at the foot]
};

/** The liveries: a name, the paint of the gun strake, the gilding, the cloth and what is painted on the sails. */
export const LIVERIES = [
  { id: 'scarlet', name: 'The Scarlet Gull', hull: [0.47, 0.05, 0.04], trim: [0.98, 0.72, 0.18], sail: [0.97, 0.94, 0.85], mark: [0.72, 0.1, 0.08] },
  { id: 'azure', name: 'The Azure Wake', hull: [0.05, 0.14, 0.44], trim: [0.98, 0.78, 0.26], sail: [0.96, 0.95, 0.9], mark: [0.1, 0.26, 0.62] },
  { id: 'jade', name: 'The Jade Tide', hull: [0.04, 0.27, 0.19], trim: [0.96, 0.8, 0.34], sail: [0.95, 0.94, 0.86], mark: [0.07, 0.42, 0.3] },
  { id: 'onyx', name: 'The Black Comet', hull: [0.1, 0.1, 0.12], trim: [0.9, 0.9, 0.94], sail: [0.2, 0.19, 0.22], mark: [0.86, 0.86, 0.9] },
  // (the two that sail by themselves — see rules.js: the fleet)
  { id: 'gold', name: 'The Golden Goose', hull: [0.38, 0.23, 0.07], trim: [1.0, 0.82, 0.24], sail: [0.98, 0.95, 0.8], mark: [0.95, 0.66, 0.12] },
  { id: 'plum', name: 'The Plum Duchess', hull: [0.22, 0.05, 0.25], trim: [0.98, 0.76, 0.3], sail: [0.95, 0.9, 0.94], mark: [0.46, 0.12, 0.46] },
];

// ---- the hull, as numbers: at `t` along it (0 the stern, 1 the bow)
/** Half its breadth where it is widest (just over the water). */
export function halfBeam(t) {
  const B = GALLEON.beam / 2;
  if (t < 0.42) return B * mix(0.7, 1, smooth(t / 0.42));
  const u = (t - 0.42) / 0.58;
  return B * Math.max(0.035, 1 - 0.965 * u ** 2.15);
}
/** How deep its keel goes: it rises to the stem at the bow, a little at the stern. */
const keel = (t) => GALLEON.draft * (t > 0.84 ? 1 - smooth((t - 0.84) / 0.16) * 0.96 : t < 0.1 ? mix(0.72, 1, t / 0.1) : 1);
/** The top of its side: the bulwark of the main deck, with a little sheer towards both ends. */
const sheer = (t) => GALLEON.deck + 0.95 + 0.95 * Math.abs(2 * t - 1) ** 2.2;
const zAt = (t) => (t - 0.5) * GALLEON.length;
/** A section, on the starboard side, from the keel up: [x, y] × 6. */
function section(t) {
  const b = halfBeam(t), d = keel(t), h = sheer(t);
  return [[0.0, -d], [b * 0.56, -d * 0.93], [b * 0.93, -d * 0.36], [b, 0.42], [b * 0.955, 1.72], [b * 0.87, h]];
}
/** Half the breadth of the hull at height `y`, at `t` (for what is hung on its side). */
export function sideAt(t, y) {
  const s = section(t);
  for (let k = 1; k < s.length; k++) if (y <= s[k][1]) { const a = s[k - 1], c = s[k]; return mix(a[0], c[0], (y - a[1]) / Math.max(1e-6, c[1] - a[1])); }
  return s[s.length - 1][0];
}

/** A galleon in that livery: a group, to be put where the ship is (its `hull`, its `sails`: the meshes). */
export function buildGalleon(world, livery) {
  const G = GALLEON, L = livery, parts = new Parts();
  const dark = parts.get('woodDark'), painted = parts.get('woodPaint'), deck = parts.get('woodDeck'), flat = parts.get('paint'), matte = parts.get('matte'), cloth = parts.get('doubleSided'), glow = parts.get('glow');
  const tar = [0.2, 0.16, 0.13], oak = [0.5, 0.36, 0.22], [hr, hg, hb] = L.hull, [tr, tg, tb] = L.trim;
  const N = 30, S = Array.from({ length: N + 1 }, (_, i) => section(i / N));
  // ---- the hull: strakes from section to section, on both sides
  const strakes = [[dark, tar], [dark, tar.map((c) => c * 1.25)], [dark, oak], [painted, [hr, hg, hb]], [painted, [hr * 0.8, hg * 0.8, hb * 0.8]]];
  for (let i = 0; i < N; i++) {
    const z0 = zAt(i / N), z1 = zAt((i + 1) / N);
    for (let j = 0; j < 5; j++) {
      const [b, c] = strakes[j], a0 = S[i][j], a1 = S[i + 1][j], b0 = S[i][j + 1], b1 = S[i + 1][j + 1], k = 0.94 + 0.06 * Math.sin(i * 2.1 + j);
      b.tint(c[0] * k, c[1] * k, c[2] * k, 1);
      b.quad(V(a0[0], a0[1], z0), V(b0[0], b0[1], z0), V(b1[0], b1[1], z1), V(a1[0], a1[1], z1), { tile: 1.6 }); // starboard
      b.quad(V(-a0[0], a0[1], z0), V(-a1[0], a1[1], z1), V(-b1[0], b1[1], z1), V(-b0[0], b0[1], z0), { tile: 1.6 }); // port
    }
  }
  // (the wale: a gilded line along the widest of it, and another under the rail)
  const along = (y, r, c, from = 0, to = N) => {
    flat.tint(c[0], c[1], c[2], 1);
    for (let i = from; i < to; i++) for (const s of [1, -1]) {
      const t0 = i / N, t1 = (i + 1) / N, y0 = typeof y === 'function' ? y(t0) : y, y1 = typeof y === 'function' ? y(t1) : y;
      flat.rod(V(s * (sideAt(t0, y0) + 0.03), y0, zAt(t0)), V(s * (sideAt(t1, y1) + 0.03), y1, zAt(t1)), r, 4);
    }
  };
  along(0.48, 0.085, L.trim); along(1.74, 0.06, L.trim); along((t) => sheer(t) + 0.02, 0.09, L.trim);
  // the transom: the stern, closed — its lower part dark, its upper painted
  for (let j = 0; j < 5; j++) {
    const [b, c] = strakes[j], a = S[0][j], c2 = S[0][j + 1], z = zAt(0);
    b.tint(c[0], c[1], c[2], 1).quad(V(a[0], a[1], z), V(-a[0], a[1], z), V(-c2[0], c2[1], z), V(c2[0], c2[1], z), { tile: 1.6 });
  }
  // the stem and the keel: a dark timber up the bow, the beak under the bowsprit
  dark.tint(tar[0], tar[1], tar[2], 1);
  for (let i = Math.round(N * 0.8); i < N; i++) dark.beam(V(0, -keel(i / N) - 0.05, zAt(i / N)), V(0, -keel((i + 1) / N) - 0.05, zAt((i + 1) / N)), 0.3, 0.34, { tile: 1.4 });
  dark.beam(V(0, -0.2, zAt(1) - 0.1), V(0, sheer(1) + 0.9, zAt(1) + 1.2), 0.3, 0.36, { tile: 1.4 });
  dark.beam(V(0, -G.draft - 0.12, zAt(0.08)), V(0, -G.draft - 0.12, zAt(0.84)), 0.3, 0.3, { tile: 1.4 });
  // the rudder
  dark.tint(oak[0] * 0.8, oak[1] * 0.8, oak[2] * 0.8, 1).box(-0.09, -G.draft * 0.9, zAt(0) - 0.85, 0.09, 1.6, zAt(0) + 0.02, { tile: 1.4 });

  // ---- the decks
  const plank = (t0, t1, y, shrink = 0.9) => {
    const n0 = Math.round(t0 * N), n1 = Math.round(t1 * N);
    for (let i = n0; i < n1; i++) {
      const a = i / N, b = (i + 1) / N, wa = sideAt(a, Math.min(y, sheer(a))) * shrink, wb = sideAt(b, Math.min(y, sheer(b))) * shrink, k = 0.96 + 0.04 * Math.sin(i * 1.7);
      deck.tint(k, k * 0.95, k * 0.88, 1).quad(V(-wa, y, zAt(a)), V(-wb, y, zAt(b)), V(wb, y, zAt(b)), V(wa, y, zAt(a)), { tile: 2.2, u0: 0, v0: zAt(a) });
    }
  };
  plank(0.02, 0.985, G.deck, 0.93);
  // the castles: their sides rise from the bulwark, a deck on top, a bulkhead where each ends, a rail round it
  const castle = ([t0, t1, y], wallTop, face) => {
    const n0 = Math.round(t0 * N), n1 = Math.round(t1 * N), w = (t) => sideAt(t, sheer(t)) * mix(1, 0.93, (wallTop - sheer(t)) / 3);
    for (let i = n0; i < n1; i++) for (const s of [1, -1]) {
      const a = i / N, b = (i + 1) / N, p = [V(s * sideAt(a, sheer(a)), sheer(a), zAt(a)), V(s * w(a), wallTop, zAt(a)), V(s * w(b), wallTop, zAt(b)), V(s * sideAt(b, sheer(b)), sheer(b), zAt(b))];
      painted.tint(hr * 1.1 + 0.03, hg * 1.1 + 0.03, hb * 1.1 + 0.03, 1);
      if (s > 0) painted.quad(p[0], p[1], p[2], p[3], { tile: 1.6 }); else painted.quad(p[0], p[3], p[2], p[1], { tile: 1.6 });
    }
    plank(t0, t1, y, 1);
    // (plank() lays it as wide as the hull at that height: the castle is as wide as its own walls there)
    along(() => wallTop + 0.02, 0.085, L.trim, n0, n1);
    // the bulkhead across, towards the waist: painted, with a door and two small windows
    const tb = face > 0 ? t0 : t1, zb = zAt(tb), wb = w(tb);
    painted.tint(hr * 0.9 + 0.05, hg * 0.9 + 0.05, hb * 0.9 + 0.05, 1);
    const q = [V(-wb, G.deck, zb), V(wb, G.deck, zb), V(wb, wallTop, zb), V(-wb, wallTop, zb)];
    if (face > 0) painted.quad(q[0], q[1], q[2], q[3], { tile: 1.6 }); else painted.quad(q[1], q[0], q[3], q[2], { tile: 1.6 });
    dark.tint(0.16, 0.12, 0.1, 1).box(-0.42, G.deck, zb + face * 0.01 - 0.03, 0.42, G.deck + 1.5, zb + face * 0.01 + 0.03);
    for (const s of [-1, 1]) glow.tint(1, 0.82, 0.45, 1).box(s * wb * 0.55 - 0.26, G.deck + 0.85, zb + face * 0.02 - 0.03, s * wb * 0.55 + 0.26, G.deck + 1.3, zb + face * 0.02 + 0.03);
    return { w, n0, n1, wallTop };
  };
  const foreC = castle(G.fore, G.fore[2] + 0.02, -1), quarterC = castle(G.quarter, G.quarter[2] + 0.02, 1);
  // the poop, on the quarterdeck: lower walls of its own
  {
    const [t0, t1, y] = G.poop, n1 = Math.round(t1 * N), w = (t) => quarterC.w(t) * 0.93;
    for (let i = 0; i < n1; i++) for (const s of [1, -1]) {
      const a = i / N, b = (i + 1) / N, p = [V(s * quarterC.w(a), G.quarter[2], zAt(a)), V(s * w(a), y, zAt(a)), V(s * w(b), y, zAt(b)), V(s * quarterC.w(b), G.quarter[2], zAt(b))];
      painted.tint(hr * 1.2 + 0.04, hg * 1.2 + 0.04, hb * 1.2 + 0.04, 1);
      if (s > 0) painted.quad(p[0], p[1], p[2], p[3], { tile: 1.6 }); else painted.quad(p[0], p[3], p[2], p[1], { tile: 1.6 });
    }
    for (let i = 0; i < n1; i++) { const a = i / N, b = (i + 1) / N; deck.tint(0.98, 0.93, 0.86, 1).quad(V(-w(a), y, zAt(a)), V(-w(b), y, zAt(b)), V(w(b), y, zAt(b)), V(w(a), y, zAt(a)), { tile: 2.2, u0: 0, v0: zAt(a) }); }
    const zb = zAt(t1), wb = w(t1);
    painted.tint(hr * 0.9 + 0.05, hg * 0.9 + 0.05, hb * 0.9 + 0.05, 1).quad(V(-wb, G.quarter[2], zb), V(wb, G.quarter[2], zb), V(wb, y, zb), V(-wb, y, zb), { tile: 1.6 });
    // (the stern above the transom: painted, with the gallery — a row of lit windows in a gilded frame)
    const z = zAt(0), w0 = quarterC.w(0), top = y + 0.9;
    painted.tint(hr, hg, hb, 1).quad(V(w0, sheer(0), z), V(-w0, sheer(0), z), V(-w(0), top, z), V(w(0), top, z), { tile: 1.6 });
    // (two rows of them: the great cabin, and the one over it)
    for (const [y0, y1, n, wide] of [[sheer(0) + 0.25, sheer(0) + 1.1, 2, 0.9], [G.quarter[2] + 0.35, G.quarter[2] + 1.25, 2, 0.84]]) {
      const ww = w0 * wide;
      flat.tint(tr, tg, tb, 1).box(-ww, y0 - 0.14, z - 0.1, ww, y0 - 0.02, z + 0.02).box(-ww, y1 + 0.02, z - 0.1, ww, y1 + 0.14, z + 0.02);
      for (let k = -n; k <= n; k++) { const x = (k * ww * 0.8) / n; glow.tint(1, 0.84, 0.5, 1).box(x - ww * 0.14, y0, z - 0.06, x + ww * 0.14, y1, z); }
      for (let k = -n; k <= n + 1; k++) { const x = ((k - 0.5) * ww * 0.8) / n; flat.tint(tr, tg, tb, 1).box(x - 0.035, y0 - 0.02, z - 0.08, x + 0.035, y1 + 0.02, z + 0.01); }
    }
    // the rails of the poop and the taffrail, the lantern over the stern
    rail(flat, L.trim, (t) => w(t), y, 0, t1, N, true);
    flat.tint(tr, tg, tb, 1).cylinder(0, y + 0.9, z + 0.25, 0.05, 0.05, 1.3, 6);
    glow.tint(1, 0.8, 0.4, 1).cylinder(0, y + 2.2, z + 0.25, 0.2, 0.26, 0.5, 6);
    flat.tint(tr, tg, tb, 1).cylinder(0, y + 2.7, z + 0.25, 0.3, 0.02, 0.3, 6);
  }
  rail(flat, L.trim, quarterC.w, G.quarter[2], G.poop[1], G.quarter[1], N, false, 1);
  rail(flat, L.trim, foreC.w, G.fore[2], G.fore[0], G.fore[1], N, false, -1);
  // stairs from the waist up to both castles
  for (const [zb, dir, y1] of [[zAt(G.quarter[1]), 1, G.quarter[2]], [zAt(G.fore[0]), -1, G.fore[2]]]) for (const s of [-1, 1]) {
    const n = 7, x = s * 2.1;
    for (let k = 0; k < n; k++) deck.tint(0.9, 0.84, 0.74, 1).box(x - 0.5, G.deck + ((y1 - G.deck) * k) / n, zb + dir * (n - k) * 0.27 - 0.14, x + 0.5, G.deck + ((y1 - G.deck) * (k + 1)) / n, zb + dir * (n - k) * 0.27 + 0.14, { tile: 2 });
  }
  // the gratings of the hatches, the capstan, the wheel
  matte.tint(0.13, 0.1, 0.08, 1).box(-1.1, G.deck, 1.6, 1.1, G.deck + 0.12, 3.9).box(-0.9, G.deck, -3.4, 0.9, G.deck + 0.12, -1.9);
  dark.tint(oak[0], oak[1], oak[2], 1).cylinder(0, G.deck, 5.2, 0.42, 0.3, 0.9, 8).cylinder(0, G.deck + 0.9, 5.2, 0.5, 0.5, 0.12, 8);
  {
    const [x, y, z] = G.helm, zw = z + 0.75, yw = y + 1.02;
    dark.tint(oak[0], oak[1], oak[2], 1).box(x - 0.12, y, zw - 0.16, x + 0.12, yw, zw + 0.16);
    flat.tint(tr * 0.8, tg * 0.6, tb * 0.3, 1);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2; flat.rod(V(x + Math.cos(a) * 0.52, yw + 0.1 + Math.sin(a) * 0.52, zw - 0.2), V(x + Math.cos(b) * 0.52, yw + 0.1 + Math.sin(b) * 0.52, zw - 0.2), 0.04, 5); flat.rod(V(x, yw + 0.1, zw - 0.2), V(x + Math.cos(a) * 0.66, yw + 0.1 + Math.sin(a) * 0.66, zw - 0.2), 0.025, 4); }
  }
  // ---- the guns: a port and a muzzle for each, on both sides — where each is, for who fires them
  const guns = [];
  for (let k = 0; k < G.guns; k++) {
    const z = -7.2 + k * 2.55, t = z / G.length + 0.5, y = 1.12;
    for (const s of [1, -1]) {
      const x = s * (sideAt(t, y) + 0.02);
      matte.tint(0.07, 0.06, 0.06, 1).box(Math.min(x, x - s * 0.06), y - 0.3, z - 0.36, Math.max(x, x - s * 0.06), y + 0.3, z + 0.36);
      flat.tint(tr, tg, tb, 1).box(Math.min(x + s * 0.02, x), y + 0.3, z - 0.42, Math.max(x + s * 0.02, x), y + 0.37, z + 0.42);
      matte.tint(0.1, 0.1, 0.11, 1).rod(V(x - s * 0.5, y, z), V(x + s * 0.62, y + 0.02, z), 0.15, 7);
      guns.push({ side: s, x: x + s * 0.62, y, z });
    }
  }

  // ---- the masts, their tops and yards, the sails
  // (the yards are swung round their mast, all the same way: `turn` puts a point of a sail, given square to the keel, where it is)
  const cb = Math.cos(G.brace), sb = Math.sin(G.brace), turn = (x, y, z, zm) => V(x * cb + (z - zm) * sb, y, zm + (z - zm) * cb - x * sb);
  const yard = (z, y, half, r = 0.11) => { dark.tint(oak[0] * 0.9, oak[1] * 0.9, oak[2] * 0.9, 1).rod(turn(-half, y, z, z), turn(half, y, z, z), r, 6); };
  const sail = (z, y0, y1, w0, w1, belly, marked) => {
    const nu = 8, nv = 5, P = (u, v) => { const y = mix(y0, y1, v), w = mix(w0, w1, v); return turn((u - 0.5) * 2 * w, y - 0.25 * Math.sin(Math.PI * u) * (1 - v) * 0.6, z + 0.14 + belly * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.08)), z); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      // (its cloths show: one a little darker than the next; lighter towards the head; darker where it bellies away from the light)
      const cross = marked && ((i === 3 || i === 4) || j === 2), k = (i % 2 ? 0.93 : 1) * (0.86 + 0.14 * ((j + 1) / nv)) * (0.9 + 0.1 * Math.cos(Math.PI * (i + 0.5) / nu)), c = cross ? L.mark : L.sail;
      cloth.tint(c[0] * k, c[1] * k, c[2] * k, 1).quad(P(i / nu, j / nv), P((i + 1) / nu, j / nv), P((i + 1) / nu, (j + 1) / nv), P(i / nu, (j + 1) / nv), { tile: 3 });
    }
  };
  // a sail cut in a triangle, between three points: bellied to one side, its cloths running from the first point
  const jib = (a, b, c, belly, n = 7) => {
    const P = (u, v) => { const p = a.clone().multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v); p.x += belly * Math.sin(Math.PI * Math.min(1, u + v)) * Math.sin(Math.PI * (0.15 + 0.7 * (v / Math.max(1e-6, u + v || 1)))); return p; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      const k = (j % 2 ? 0.92 : 1) * (0.84 + 0.16 * (1 - (i + j) / n));
      cloth.tint(L.sail[0] * k, L.sail[1] * k, L.sail[2] * k, 1).tri(P(i / n, j / n), P((i + 1) / n, j / n), P(i / n, (j + 1) / n));
      if (i + j < n - 1) cloth.tri(P((i + 1) / n, j / n), P((i + 1) / n, (j + 1) / n), P(i / n, (j + 1) / n));
    }
  };
  const pennant = (x, y, z, long, c) => cloth.tint(c[0], c[1], c[2], 1).tri(V(x, y, z), V(x, y - 0.55, z), V(x - 0.3, y - 0.3, z - long));
  G.masts.forEach(([z, tall, r], m) => {
    const foot = m === 0 ? G.fore[2] : m === 2 ? G.quarter[2] : G.deck, top = foot + tall, tops = foot + tall * 0.56;
    dark.tint(oak[0], oak[1], oak[2], 1).cylinder(0, foot - (m === 1 ? 2.5 : 1.2), z, r, r * 0.72, tops - foot + (m === 1 ? 2.5 : 1.2), 8, { tile: 1.4 });
    dark.cylinder(0, tops, z, r * 0.62, r * 0.36, top - tops, 7, { tile: 1.4 });
    // the top: a round platform with a low rail
    deck.tint(0.86, 0.8, 0.7, 1).cylinder(0, tops - 0.1, z, 0.95, 1.1, 0.1, 10);
    flat.tint(tr, tg, tb, 1).cylinder(0, tops, z, 1.12, 1.12, 0.42, 10, { capTop: false });
    pennant(0, top + 0.1, z, 3.2 - m * 0.5, L.mark);
    flat.tint(tr, tg, tb, 1).cylinder(0, top, z, 0.07, 0.01, 0.32, 5);
    if (m < 2) {
      // three square sails: the course, the topsail, the topgallant
      const base = foot + 2.4, wide = m === 1 ? 6.6 : 5.6;
      const ys = [base, tops - 0.4, tops + (top - tops) * 0.5, top - 0.9], ws = [wide, wide * 0.86, wide * 0.62, wide * 0.42];
      for (let k = 0; k < 4; k++) yard(z, ys[k] + (k ? 0 : 0.25), ws[k] + 0.35, k === 0 ? 0.13 : 0.1);
      sail(z, ys[0] + 0.3, ys[1] - 0.15, ws[0], ws[1], 1.5, true);
      sail(z, ys[1] + 0.15, ys[2] - 0.15, ws[1], ws[2], 1.15, false);
      sail(z, ys[2] + 0.15, ys[3] - 0.1, ws[2], ws[3], 0.8, false);
    } else {
      // the mizzen: a lateen sail on its long slanting yard, and a small square topsail
      const a = V(0.25, foot + 2.2, z + 3.6), b = V(0.25, tops + 2.4, z - 3.9), c = V(0.25, foot + 2.4, z - 4.3);
      dark.tint(oak[0] * 0.9, oak[1] * 0.9, oak[2] * 0.9, 1).rod(a, b, 0.09, 6);
      jib(a, b, c, 0.9);
      yard(z, tops + 0.3, 3.3, 0.08); yard(z, top - 0.8, 2.3, 0.07);
      sail(z, tops + 0.5, top - 0.9, 3.0, 2.1, 0.7, false);
    }
    // the shrouds: from under the top down to the sides, a little aft of the mast
    matte.tint(0.16, 0.14, 0.12, 1);
    const t = z / G.length + 0.5;
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const zz = z - 0.5 - k * 0.6, tt = Math.min(0.97, Math.max(0.02, zz / G.length + 0.5)), side = m === 0 ? foreC.w(tt) : m === 2 ? quarterC.w(tt) : sideAt(tt, sheer(tt)); matte.rod(V(s * 0.5, tops - 0.2, z), V(s * (side + 0.05), (m === 1 ? sheer(t) : foot + 1), zz), 0.028, 4); }
  });
  // the bowsprit, its spritsail yard, two jibs to the foremast, the stays between the masts
  {
    const b0 = V(0, G.fore[2] + 0.4, zAt(0.93)), b1 = V(0, G.fore[2] + 3.6, zAt(1) + 6.2), fm = G.masts[0], foreTop = G.fore[2] + fm[1];
    dark.tint(oak[0], oak[1], oak[2], 1).rod(b0, b1, 0.17, 7);
    yard(b0.z + (b1.z - b0.z) * 0.62, b0.y + (b1.y - b0.y) * 0.62 - 0.1, 2.6, 0.08);
    for (const [up, out, k] of [[0.9, 0.98, 1], [0.62, 0.6, 0.93]]) {
      const head = V(0, G.fore[2] + fm[1] * up, fm[0] + 0.2), tack = b0.clone().lerp(b1, out), clew = V(0, G.fore[2] + 2.6, fm[0] + 1.6 + (1 - up) * 3);
      jib(head, tack, clew, 0.7 * k, 6);
    }
    matte.tint(0.16, 0.14, 0.12, 1).rod(V(0, foreTop, fm[0]), b1, 0.03, 4);
    const mm = G.masts[1], mz = G.masts[2];
    matte.rod(V(0, G.deck + mm[1], mm[0]), V(0, G.fore[2] + fm[1] * 0.58, fm[0]), 0.03, 4).rod(V(0, G.quarter[2] + mz[1], mz[0]), V(0, G.deck + mm[1] * 0.58, mm[0]), 0.03, 4);
    // the figurehead: a gilded robot's head under the bowsprit, looking ahead
    flat.tint(tr, tg, tb, 1).cylinder(0, sheer(1) + 0.15, zAt(1) + 1.5, 0.34, 0.42, 0.7, 8).cylinder(0, sheer(1) + 0.85, zAt(1) + 1.5, 0.42, 0.3, 0.3, 8);
    glow.tint(0.5, 1, 0.9, 1).box(-0.26, sheer(1) + 0.42, zAt(1) + 1.86, -0.08, sheer(1) + 0.6, zAt(1) + 1.93).box(0.08, sheer(1) + 0.42, zAt(1) + 1.86, 0.26, sheer(1) + 0.6, zAt(1) + 1.93);
  }
  // the ensign, over the stern
  {
    const z = zAt(0) - 0.1, y = G.poop[2] + 0.9;
    flat.tint(tr, tg, tb, 1).rod(V(0.9, y, z), V(0.9, y + 3.4, z - 0.9), 0.045, 5);
    const P = (u, v) => V(0.9 + 0.25 * Math.sin(u * 5), y + 3.3 - v * 1.7 - u * 0.25, z - 0.9 - u * 2.9 + v * 0.45);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const c = j === 1 ? L.trim : L.mark; cloth.tint(c[0], c[1], c[2], 1).quad(P(i / 5, j / 3), P((i + 1) / 5, j / 3), P((i + 1) / 5, (j + 1) / 3), P(i / 5, (j + 1) / 3)); }
  }

  const group = parts.toMeshes(world.materials, { name: `galleon-${L.id}`, layers: world.engine.tier.phone ? [LAYER.REFLECT] : [LAYER.DYNAMIC_CASTER, LAYER.REFLECT] });
  group.userData = { livery: L, guns };
  return group;
}

/** A rail along the edge of a deck: posts and a gilded top, from `t0` to `t1`; `across`: and across the stern; `open`: left open at that end (+1 the forward one, −1 the after one), where the stairs come up. */
function rail(flat, trim, w, y, t0, t1, N, across = false, open = 0) {
  const n0 = Math.round(t0 * N), n1 = Math.round(t1 * N), z = (i) => (i / N - 0.5) * GALLEON.length;
  flat.tint(trim[0], trim[1], trim[2], 1);
  for (let i = n0; i <= n1; i++) for (const s of [1, -1]) {
    flat.box(s * w(i / N) - 0.04, y, z(i) - 0.04, s * w(i / N) + 0.04, y + 0.85, z(i) + 0.04);
    if (i < n1) flat.rod(V(s * w(i / N), y + 0.85, z(i)), V(s * w((i + 1) / N), y + 0.85, z(i + 1)), 0.05, 5);
  }
  const cross = (i, gap) => { const ww = w(i / N); if (gap) { flat.rod(V(-ww, y + 0.85, z(i)), V(-2.7, y + 0.85, z(i)), 0.05, 5).rod(V(2.7, y + 0.85, z(i)), V(ww, y + 0.85, z(i)), 0.05, 5).rod(V(-1.5, y + 0.85, z(i)), V(1.5, y + 0.85, z(i)), 0.05, 5); for (const x of [-2.7, -1.5, 0, 1.5, 2.7]) flat.box(x - 0.04, y, z(i) - 0.04, x + 0.04, y + 0.85, z(i) + 0.04); } else { flat.rod(V(-ww, y + 0.85, z(i)), V(ww, y + 0.85, z(i)), 0.05, 5); for (let x = -ww + 0.6; x < ww - 0.3; x += 0.7) flat.box(x - 0.04, y, z(i) - 0.04, x + 0.04, y + 0.85, z(i) + 0.04); } };
  if (across) { cross(n0, false); cross(n1, false); }
  if (open > 0) cross(n1, true);
  if (open < 0) cross(n0, true);
}
