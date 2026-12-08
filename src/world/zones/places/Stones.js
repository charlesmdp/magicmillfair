// The stepping stones: from the head of the pier to the volcano of No Touch Lava!, on foot. A wicket in the railing
// at the far end of the pier, behind the big wheel; a timber stair down the outside of that end, on piles, to a
// landing just over the sea; from it a causeway of basalt — six-sided columns standing in the water, like those of
// the crater — a stride apart, to a shelf of the same columns at the foot of the cone, where an arch says the name
// of the game and one asks to play: with the stones, that is where the game's arch, its board of scores and the
// board of its sponsors stand, and no longer on the pier (src/extras/stones.js).
//
// Who misses a stone is in the sea, and climbs out on the next: the stones, the shelf and the landing stand low
// enough over the water for a swimmer to get onto them. The cone itself becomes a thing one cannot walk or swim
// through. Nothing of this is built while its switch is off (an extra: src/extras/stones.js), and the volcano must
// be there.
import * as THREE from 'three';
import { Parts } from '../../props/MeshBuilder.js';
import { staticCaster } from '../../../render/Shadows.js';
import { PIER, WICKET, pierToWorld } from '../../layout/layout.js';
import { gateArch, stakeSign } from '../games/gates.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
// (numbers drawn from whole numbers: what is built is the same on every device)
const rnd = (a, b = 0) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; h = Math.imul(h, 0x297A2D39); h ^= h >>> 15; return (h >>> 0) / 4294967296; };

export const STONES = {
  // the stair, in the frame of the pier (pierToWorld): it leaves by the wicket and goes down along the outside of
  // the far end, southwards
  deep: 2.2, // m: how far the top landing and the flight stand out from the end of the pier
  steps: 25, tread: 0.33, // so many risers from the deck to the low landing; each tread so long
  low: 0.38, // m over the sea: the low landing — a swimmer gets onto what stands lower than 0.4 m
  landing: [2.7, 2.9], // the low landing: so long (along the end of the pier), so far out
  // the stones: a column's top from its middle to a corner (m), between so much and so much; so much water shows
  // between two of them, flat side to flat side; they stand so high over the sea
  r: [0.66, 0.9], gap: 0.26, top: [0.27, 0.33],
  grace: 0.08, // m: one stands that much beyond the edge of a top
  // From one stone to the next the way is carried — a strip so wide (half of it) from middle to middle, for who walks
  // or runs: a stride takes one over the water without a jump, at any pace. Off it, to either side, is the sea.
  carry: 0.3,
  sway: 1.3, // m: how far the causeway leaves the straight line, once to each side
  // the shelf at the foot of the cone: so wide along the cone, so deep; so high over the sea; and the cone itself,
  // from its middle: nobody goes nearer than `wall`. (Wide: the arch of the game stands on it, and beside the arch
  // the board of its scores and the board of its sponsors — `boards`: how far along the shelf from the arch each
  // stands, the board of scores then the sponsors')
  shelf: [12.6, 3.7], shelfTop: 0.36, wall: 24.9, boards: [3.85, -3.2],
};

export class Stones {
  /** `cone`: the volcano of No Touch Lava! — { x, z (its middle), rim (how high its crest stands), name (of the game) }. */
  constructor(world, cone) {
    this.world = world;
    this.cone = cone;
    this.group = new THREE.Group();
    this.group.name = 'stones';
  }

  build() {
    const world = this.world, data = world.data, col = world.collision, S = STONES, C = this.cone;
    const L = PIER.length, deckY = PIER.deckY, sea = (x, z) => { const w = data.waterAt(x, z); return w > -500 ? w : 0; };
    const parts = new Parts();
    const deck = parts.get('woodDeck'), wet = parts.get('woodWet'), paint = parts.get('woodPaint'), rock = parts.get('rock');
    // ---- the stair, built in the frame of the pier: u along it, v across (the far end is u = L)
    const frame = new THREE.Matrix4().makeRotationY(-PIER.heading).setPosition(PIER.rootX, 0, PIER.rootZ);
    const u0 = L, u1 = L + S.deep, v0 = WICKET.v0, v1 = WICKET.v1, run = S.steps * S.tread, v2 = v1 + run, v3 = v2 + S.landing[0], u2 = L + S.landing[1];
    const [wx, wz] = pierToWorld((u0 + u2) / 2, (v2 + v3) / 2), water = sea(wx, wz), lowY = water + S.low, rise = (deckY - lowY) / S.steps;
    const groundLocal = (u, v) => { const [x, z] = pierToWorld(u, v); return data.heightAt(x, z); };
    const stepY = (v) => deckY - Math.min(S.steps, Math.max(0, Math.ceil((v - v1) / S.tread - 1e-6))) * rise; // (the tread one stands on at v)
    for (const b of [deck, wet, paint]) b.push(frame);
    deck.tint(1, 0.96, 0.9, 1);
    // the top landing, level with the deck, and the low one
    const slab = (ua, va, ub, vb, y) => {
      deck.tint(1, 0.96, 0.9, 1).quad(V(ua, y, va), V(ua, y, vb), V(ub, y, vb), V(ub, y, va), { tile: 2, u0: 0, v0: ua });
      deck.tint(0.7, 0.66, 0.6, 0.85).box(ua, y - 0.3, va, ub, y - 0.001, vb, { tile: 2, faces: 'xXzZy' });
    };
    slab(u0, v0, u1, v1, deckY);
    slab(u0 + 0.05, v2 - S.tread, u2, v3, lowY); // (it begins under the last riser)
    // the treads (open risers) on two stringers
    for (let k = 1; k < S.steps; k++) {
      const y = deckY - k * rise, va = v1 + (k - 1) * S.tread, vb = va + S.tread + 0.03;
      deck.tint(1, 0.96, 0.9, 1).box(u0 + 0.08, y - 0.06, va, u1, y, vb, { tile: 2 });
    }
    wet.tint(0.8, 0.72, 0.62, 1);
    for (const u of [u0 + 0.22, u1 - 0.14]) wet.beam(V(u, deckY - 0.22, v1 - 0.1), V(u, lowY - 0.2, v2 + 0.05), 0.12, 0.3, { tile: 1.2 });
    // piles: under the corners of the two landings and under the flight
    const pile = (u, v, top) => { const g = groundLocal(u, v), bottom = Math.min(g - 1.2, -1); wet.cylinder(u, bottom, v, 0.2, 0.17, top - bottom, 7, { tile: 1.2, capTop: false }); };
    for (const [u, v] of [[u1 - 0.15, v0 + 0.15], [u1 - 0.15, v1 - 0.15]]) pile(u, v, deckY - 0.3);
    for (const f of [0.34, 0.67]) for (const u of [u0 + 0.22, u1 - 0.14]) pile(u, v1 + run * f, deckY - run * f / S.tread * rise - 0.3);
    for (const [u, v] of [[u0 + 0.3, v2 + 0.2], [u2 - 0.2, v2 + 0.2], [u0 + 0.3, v3 - 0.2], [u2 - 0.2, v3 - 0.2]]) pile(u, v, lowY - 0.3);
    // the handrails, painted as the pier's: round the top landing, down both sides of the flight
    paint.tint(0.97, 0.96, 0.93, 1);
    const post = (u, v, y) => paint.box(u - 0.055, y - 0.3, v - 0.055, u + 0.055, y + 1.1, v + 0.055, { tile: 1 });
    const rail = (ua, va, ya, ub, vb, yb) => { for (const h of [1.08, 0.72, 0.38]) paint.beam(V(ua, ya + h, va), V(ub, yb + h, vb), h > 1 ? 0.12 : 0.05, h > 1 ? 0.07 : 0.08, { tile: 1 }); };
    rail(u0, v0, deckY, u1, v0, deckY); rail(u1, v0, deckY, u1, v1, deckY);
    for (const [u, v] of [[u1, v0], [u1, v1]]) post(u, v, deckY);
    rail(u1, v1, deckY, u1, v2, lowY);
    // (on the side of the piles the railing of the pier holds the first steps: the stair's own begins below it)
    rail(u0 + 0.05, v1 + 6 * S.tread, deckY - 6 * rise, u0 + 0.05, v2, lowY);
    for (const u of [u0 + 0.05, u1]) for (let k = u === u1 ? 5 : 6; k <= S.steps; k += u === u1 ? 5 : 19 / 3) post(u, v1 + k * S.tread, deckY - k * rise);
    rail(u0 + 0.05, v2, lowY, u0 + 0.05, v3, lowY); post(u0 + 0.05, v3, lowY);
    for (const b of [deck, wet, paint]) b.pop();

    // ---- what one stands on there: the top landing, the treads, the low landing
    const inv = { c: Math.cos(PIER.heading), s: Math.sin(PIER.heading) };
    const local = (x, z) => { const dx = x - PIER.rootX, dz = z - PIER.rootZ; return [dx * inv.c + dz * inv.s, -dx * inv.s + dz * inv.c]; };
    const box = (ua, va, ub, vb) => { const pts = [pierToWorld(ua, va), pierToWorld(ua, vb), pierToWorld(ub, va), pierToWorld(ub, vb)]; return [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]; };
    col.addPlatform({ clearance: 1.7, bounds: box(u0, v0, u1, v2), heightAt: (x, z) => { const [u, v] = local(x, z); return u >= u0 - 0.02 && u <= u1 && v >= v0 && v <= v2 ? (v <= v1 ? deckY : stepY(v)) : null; } });
    col.addPlatform({ clearance: 1.7, bounds: box(u0, v2 - S.tread, u2, v3), heightAt: (x, z) => { const [u, v] = local(x, z); return u >= u0 + 0.05 && u <= u2 && v > v2 - S.tread && v <= v3 ? lowY : null; } });
    // …and what holds one on it: the rails (thin walls, each over the heights it stands at; who swims passes under)
    const wall = (ua, va, ub, vb, y0, y1) => { const [x, z] = pierToWorld((ua + ub) / 2, (va + vb) / 2), along = Math.abs(ub - ua) > Math.abs(vb - va); col.addBox(x, z, along ? Math.abs(ub - ua) / 2 : 0.05, along ? 0.05 : Math.abs(vb - va) / 2, -PIER.heading, y0, y1); };
    wall(u0, v0 - 0.05, u1, v0 - 0.05, deckY - 0.6, deckY + 2.5); // the end of the top landing
    wall(u1 + 0.05, v0, u1 + 0.05, v2, lowY + 0.3, deckY + 2.5); // the sea side, from the top to the low landing
    wall(u0, v1, u0, v2, lowY + 0.3, deckY - 0.6); // the side of the piles, below the railing of the pier
    wall(u0, v2, u0, v3, lowY + 0.3, lowY + 2.5); // …and behind the low landing

    // ---- the causeway: from the low landing to the foot of the cone
    const [ax, az] = pierToWorld(u2 + 0.05, (v2 + v3) / 2); // (where one steps off the landing)
    const ux = (ax - C.x) / Math.hypot(ax - C.x, az - C.z), uz = (az - C.z) / Math.hypot(ax - C.x, az - C.z); // from the cone towards the pier
    const shelfIn = S.wall, shelfOut = S.wall + S.shelf[1], bx = C.x + ux * shelfOut, bz = C.z + uz * shelfOut; // (where one steps onto the shelf)
    const len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    const at = (d) => { const t = d / len, o = S.sway * Math.sin(Math.PI * 2 * t) * Math.min(1, 4 * t, 4 * (1 - t)); return [ax + dx * d - dz * o, az + dz * d + dx * o]; };
    const column = (x, z, r, top, turn, shade) => {
      const bottom = Math.min(data.heightAt(x, z) - 0.6, -1.5), k = 0.3 + 0.07 * shade;
      rock.place(x, 0, z, turn).tint(k, k * 0.97, k * 1.02, 1).cylinder(0, bottom, 0, r * 1.04, r, top - bottom, 6, { tile: 1.4, capTop: false });
      rock.tint(k * 1.22, k * 1.18, k * 1.2, 1).cylinder(0, top - 0.001, 0, r, r * 0.97, 0.001, 6, { tile: 1.4 }).pop(); // (its top, worn paler)
    };
    // The stones one walks on: [x, z, r (to a corner), y]. Each is put a stride from the last along the curve — its
    // flat side `gap` from the other's —; of the sizes tried, the one that leaves the same water before the shelf.
    const march = (scale) => {
      const tops = [];
      let d = 0, px = ax, pz = az, last = 0;
      for (let k = 0; k < 40; k++) {
        const r = (S.r[0] + (S.r[1] - S.r[0]) * rnd(k, 1)) * scale, flat = r * 0.866, want = last + flat + (k ? S.gap : S.gap * 0.7);
        let lo = d, hi = Math.min(len, d + want * 1.6);
        if (Math.hypot(at(hi)[0] - px, at(hi)[1] - pz) < want) break; // (no room for one more)
        for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2, q = at(mid); if (Math.hypot(q[0] - px, q[1] - pz) < want) lo = mid; else hi = mid; }
        const [x, z] = at(hi);
        if (Math.hypot(bx - x, bz - z) < flat + S.gap * 0.5) break; // (it would stand against the shelf)
        tops.push([x, z, r, sea(x, z) + S.top[0] + (S.top[1] - S.top[0]) * rnd(k, 2)]);
        d = hi; px = x; pz = z; last = flat;
      }
      const end = tops[tops.length - 1];
      return { tops, left: end ? Math.hypot(bx - end[0], bz - end[1]) - end[2] * 0.866 : len };
    };
    let best = null;
    for (let scale = 1; scale > 0.78; scale -= 0.01) { const m = march(scale), off = Math.abs(m.left - S.gap * 0.7); if (!best || off < best.off) best = { ...m, off }; }
    this.tops = best.tops;
    this.tops.forEach(([x, z, r, y], k) => {
      // (a flat side towards the stone before and the one after: the water between two is a strip, not a wedge)
      const a0 = this.tops[k - 1] || [ax, az], a1 = this.tops[k + 1] || [bx, bz];
      column(x, z, r, y, Math.PI / 6 - Math.atan2(a1[1] - a0[1], a1[0] - a0[0]), rnd(k, 4));
      // (lower columns against it, one or two — broken basalt, not a row of posts —, never where one steps)
      for (let j = 0, n = 1 + Math.floor(rnd(k, 5) * 2); j < n; j++) {
        const a = rnd(k, 6 + j) * Math.PI * 2, rr = r * (0.5 + 0.25 * rnd(k, 9 + j)), far = (r + rr) * 0.9, sx = x + Math.cos(a) * far, sz = z + Math.sin(a) * far;
        if (this.tops.some((t, i) => i !== k && Math.hypot(sx - t[0], sz - t[1]) < t[2] + rr + 0.1) || Math.hypot(sx - ax, sz - az) < rr + 0.8 || Math.hypot(sx - bx, sz - bz) < rr + 0.8) continue;
        if (Math.abs((sx - x) * (a1[1] - a0[1]) - (sz - z) * (a1[0] - a0[0])) / Math.hypot(a1[0] - a0[0], a1[1] - a0[1]) < r * 0.6) continue; // (not on the way)
        column(sx, sz, rr, sea(sx, sz) + 0.14 - 0.4 * rnd(k, 12 + j), rnd(k, 15 + j) * Math.PI / 3, rnd(k, 18 + j)); // (awash, or just out of the water)
      }
    });
    // what one stands on: the tops (a swimmer gets onto them)…
    {
      const reach = this.tops.map((t) => t[2] * 0.866 + S.grace), xs = this.tops.map((t) => t[0]), zs = this.tops.map((t) => t[1]), far = Math.max(...reach);
      col.addPlatform({ clearance: 1.7, bounds: [Math.min(...xs) - far, Math.min(...zs) - far, Math.max(...xs) + far, Math.max(...zs) + far],
        heightAt: (px, pz) => { for (let k = 0; k < this.tops.length; k++) { const t = this.tops[k]; if ((px - t[0]) ** 2 + (pz - t[1]) ** 2 <= reach[k] * reach[k]) return t[3]; } return null; } });
    }
    // …and the way carried from each to the next, for who is on foot (not for who swims: it is water)
    const shelfTop = sea(bx, bz) + S.shelfTop;
    {
      const pts = [[ax - dx * 0.3, az - dz * 0.3, lowY], ...this.tops.map((t) => [t[0], t[1], t[3]]), [bx + dx * 0.4, bz + dz * 0.4, shelfTop]]; // (from on the landing to on the shelf)
      const segs = pts.slice(1).map((q, k) => { const o = pts[k], l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [o[0], o[1], (q[0] - o[0]) / l, (q[1] - o[1]) / l, l, o[2], q[2]]; });
      col.addPlatform({ clearance: 0.6, bounds: [Math.min(...pts.map((q) => q[0])) - S.carry, Math.min(...pts.map((q) => q[1])) - S.carry, Math.max(...pts.map((q) => q[0])) + S.carry, Math.max(...pts.map((q) => q[1])) + S.carry],
        heightAt: (px, pz) => { for (const [ox, oz, ex, ez, l, y0, y1] of segs) { const t = (px - ox) * ex + (pz - oz) * ez; if (t >= 0 && t <= l && Math.abs((px - ox) * -ez + (pz - oz) * ex) <= S.carry) return y0 + (y1 - y0) * (t / l); } return null; } });
    }

    // ---- the shelf at the foot of the cone: columns packed side by side, an arch against the rock
    const tx = -uz, tz = ux, shelfY = shelfTop, R = 0.62, half = S.shelf[0] / 2, turn = Math.atan2(-uz, ux); // (a corner of each towards the sea: they pack)
    {
      let n = 0;
      for (let row = -1; row * R * 1.5 < S.shelf[1] + R * 1.6; row++) {
        for (let q = -Math.ceil(half / (R * 1.732)) - 1; q <= Math.ceil(half / (R * 1.732)) + 1; q++, n++) {
          const along = (q + (row & 1) * 0.5) * R * 1.732, out = shelfIn + row * R * 1.5 + R * 0.4;
          const edge = Math.abs(along) > half + 0.1 || out > shelfOut + R * 0.2;
          if (Math.abs(along) > half + R * 1.2 || out > shelfOut + R * 1.4) continue;
          const x = C.x + ux * out + tx * along, z = C.z + uz * out + tz * along;
          // (the columns of the rim of the shelf stand lower, some of them under the water: its edge is broken)
          column(x, z, R * 1.02, edge ? sea(x, z) - 0.1 - 0.6 * rnd(n, 21) : shelfY + (rnd(n, 22) - 0.5) * 0.05, turn, rnd(n, 23));
        }
      }
    }
    const within = (x, z) => { const ox = x - C.x, oz = z - C.z, out = ox * ux + oz * uz, along = ox * tx + oz * tz; return out >= shelfIn - 0.6 && out <= shelfOut + S.grace && Math.abs(along) <= half + S.grace; };
    {
      const cs = [[shelfIn - 0.6, -half], [shelfIn - 0.6, half], [shelfOut, -half], [shelfOut, half]].map(([o, a]) => [C.x + ux * o + tx * a, C.z + uz * o + tz * a]);
      col.addPlatform({ clearance: 1.7, bounds: [Math.min(...cs.map((p) => p[0])) - 0.2, Math.min(...cs.map((p) => p[1])) - 0.2, Math.max(...cs.map((p) => p[0])) + 0.2, Math.max(...cs.map((p) => p[1])) + 0.2], heightAt: (x, z) => (within(x, z) ? shelfY : null) });
    }
    // the cone: nobody walks or swims into it (below its rim: who flies over the crater is left alone)
    col.addCircle(C.x, C.z, S.wall, -1e9, C.rim);
    // the arch against the rock, looking at who comes over the stones; one asks to play in front of it
    const gateOut = shelfIn + 1.0, gx = C.x + ux * gateOut, gz = C.z + uz * gateOut, yaw = Math.atan2(-ux, -uz); // (one goes through it towards the cone)
    gateArch(this.group, parts.get('paint'), gx, shelfY, gz, yaw, C.name.toUpperCase(), 'ASK HERE · THE LAVA ONLY RISES', { tone: [0.85, 0.3, 0.06], ink: '#2a1410', width: 3.0, height: 2.9 });
    this.gate = { x: C.x + ux * (shelfIn + 2.0), y: shelfY, z: C.z + uz * (shelfIn + 2.0), yaw, r: 2.3 };
    // (the boards of the game stand beside the arch, against the rock, and look the way it does at who comes: the
    // game puts them there — { x, z, yaw: the way its face looks })
    const out = yaw + Math.PI, spot = (along) => ({ x: gx + tx * along, z: gz + tz * along, yaw: out });
    this.boardSpot = spot(S.boards[0]);
    this.rollSpot = spot(S.boards[1]);
    // a board at the wicket, on the deck: where the stair leads
    const [sx, sz] = pierToWorld(L - 0.7, v1 + 0.5);
    stakeSign(this.group, parts.get('woodDark'), sx, deckY, sz, Math.PI / 2 - PIER.heading, `${C.name.toUpperCase()} · DOWN THE STAIR`, { w: 2.5, h: 0.44, up: 1.55 });

    this.group.add(parts.toMeshes(world.materials, { name: 'stones', layers: staticCaster(world.engine.tier) }));
    world.scene.add(this.group);
    // (for who checks it, and for the game: where the way begins and ends, what it is made of)
    this.way = { top: pierToWorld((u0 + u1) / 2, (v0 + v1) / 2), foot: pierToWorld((u0 + u1) / 2, v2 - S.tread / 2), low: [wx, wz], lowY, off: [ax, az], on: [bx, bz], shelfY, rise, left: best.left };
    return this;
  }
}
