// The arena, as it stands in the world: a round timber deck on piles on the slope of the north-western meadow,
// before the wall of thanks — its floor a metre over the terrace of the games, the ground falling away under it:
// eight metres of piles on the side of the valley. In its middle the ring — the floor one fights on, inside a parapet
// nobody gets over —; round it a gallery, for who watches; a walkway from the terrace. An arch on the gallery,
// against the parapet: one asks to come in there (rules.js says how a round goes; src/extras/arena.js is the game).
//
// It stands where nothing else does — over the slope, a few strides from the karts' table —, so the world as it is
// delivered is not touched: nothing of it is built while its switch is off. (It was built for the shallows of the
// bay, and stood there first: a deck on piles is at home on a hillside too.)
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { gateArch, stakeSign } from '../gates.js';
import { ARENA } from './rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;

export const RING = {
  walk: 3.2, // m: how wide the walkway is
  ramp: [-226, -217.5], // the ramp, from the grass of the terrace to the height of the deck: where it begins and ends (x, along the walkway)
  posts: 24, // of the parapet, and of the railing of the gallery
  rail: 1.12, // m: how high they stand
  wall: 2.7, // m over the deck: nobody jumps, or is thrown, over the parapet
  gate: 12.9, // m from the middle: the arch, on the gallery, on the side of the terrace
  masts: [0xff7a2e, 0x6fd3ff, 0xffd54a, 0xc8f4ff, 0x35e0b0], // a pennant for each class of the RPG, round the gallery
};

export class Ring {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'arena';
  }

  build() {
    const world = this.world, data = world.data, col = world.collision, A = ARENA, R = RING, cx = A.x, cz = A.z, Y = A.floor;
    const parts = new Parts();
    const deck = parts.get('woodDeck'), wet = parts.get('woodWet'), paint = parts.get('woodPaint'), flat = parts.get('paint');
    const bed = (x, z) => { const h = data.heightAt(x, z); return h > 0.3 ? h - 0.8 : Math.min(h - 1, -1.2); }; // (how far down a pile goes: into the ground — or, over water, into its bed)
    const pile = (x, z, top, r = 0.24) => { const b = bed(x, z); wet.tint(0.78, 0.7, 0.6, 1).cylinder(x, b, z, r * 1.08, r, top - b, 8, { tile: 1.4, capTop: false }); };

    // ---- the deck: planks laid north to south, cut to the round, a fascia round its edge, piles under it
    const strip = 0.8;
    for (let x = -A.deck; x < A.deck - 1e-6; x += strip) {
      const xa = x, xb = Math.min(A.deck, x + strip), reach = Math.sqrt(Math.max(0, A.deck * A.deck - Math.min(Math.abs(xa), Math.abs(xb)) ** 2)), k = 0.94 + 0.06 * Math.sin(x * 7.3);
      deck.tint(k, k * 0.96, k * 0.9, 1).quad(V(cx + xa, Y, cz - reach), V(cx + xa, Y, cz + reach), V(cx + xb, Y, cz + reach), V(cx + xb, Y, cz - reach), { tile: 2, u0: 0, v0: xa });
    }
    wet.tint(0.62, 0.55, 0.46, 1).cylinder(cx, Y - 0.42, cz, A.deck + 0.04, A.deck + 0.04, 0.42, 48, { tile: 1.6, capTop: false });
    deck.tint(0.5, 0.46, 0.4, 0.8).cylinder(cx, Y - 0.43, cz, A.deck, A.deck, 0.01, 48, { tile: 2 }); // (its underside, for who walks under it)
    for (let k = 0; k < 14; k++) { const a = (k / 14) * TAU; pile(cx + Math.cos(a) * (A.deck - 0.5), cz + Math.sin(a) * (A.deck - 0.5), Y - 0.3); }
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU + 0.2; pile(cx + Math.cos(a) * A.ring * 0.62, cz + Math.sin(a) * A.ring * 0.62, Y - 0.3); }
    pile(cx, cz, Y - 0.3, 0.3);

    // ---- the ring: its floor, painted — a red rim, pale boards, a gold mark in the middle
    const disc = (r, lift, c) => flat.tint(c[0], c[1], c[2], 1).cylinder(cx, Y + lift - 0.012, cz, r, r, 0.012, 56, { tile: 3 });
    disc(A.ring, 0.012, [0.62, 0.1, 0.08]);
    disc(A.ring - 0.45, 0.018, [0.86, 0.8, 0.66]);
    disc(A.ring * 0.52, 0.024, [0.62, 0.1, 0.08]);
    disc(A.ring * 0.52 - 0.18, 0.03, [0.86, 0.8, 0.66]);
    disc(1.9, 0.036, [0.95, 0.72, 0.2]);
    disc(1.5, 0.042, [0.2, 0.16, 0.3]);

    // ---- the parapet of the ring and the railing of the gallery: posts and three rails, painted as the pier's
    const white = () => paint.tint(0.97, 0.96, 0.93, 1), red = () => paint.tint(0.74, 0.14, 0.1, 1);
    const fence = (r, from, to, tone) => {
      // (from one angle to another, a post every so often — both ends have theirs)
      const n = Math.max(1, Math.round(((to - from) / TAU) * R.posts));
      for (let k = 0; k <= n; k++) {
        const a = from + ((to - from) * k) / n, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
        tone(); paint.box(x - 0.07, Y - 0.05, z - 0.07, x + 0.07, Y + R.rail + 0.06, z + 0.07, { tile: 1 });
        if (!k) continue;
        const b = from + ((to - from) * (k - 1)) / n, px = cx + Math.cos(b) * r, pz = cz + Math.sin(b) * r;
        for (const h of [R.rail, 0.74, 0.38]) paint.beam(V(px, Y + h, pz), V(x, Y + h, z), h === R.rail ? 0.13 : 0.06, h === R.rail ? 0.08 : 0.09, { tile: 1 });
        // …and what holds one behind it (who walks down the slope passes under the deck)
        col.addBox((px + x) / 2, (pz + z) / 2, Math.hypot(x - px, z - pz) / 2 + 0.03, 0.09, -Math.atan2(z - pz, x - px), Y - 0.4, Y + (r < A.deck - 1 ? R.wall : 1.5));
      }
    };
    fence(A.ring, 0, TAU, red);
    const gap = Math.asin((R.walk / 2 + 0.05) / A.deck); // (the walkway comes in on the side of the terrace: −x)
    fence(A.deck - 0.12, Math.PI + gap, Math.PI * 3 - gap, white);

    // ---- pennants round the gallery, one for each class
    const cloth = parts.get('doubleSided');
    R.masts.forEach((hex, k) => {
      const a = Math.PI + ((k + 0.5) / R.masts.length) * TAU, x = cx + Math.cos(a) * (A.deck - 0.12), z = cz + Math.sin(a) * (A.deck - 0.12), top = Y + 6.4;
      white(); paint.cylinder(x, Y, z, 0.07, 0.05, top - Y, 6, { tile: 1 });
      const c = [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255], tx = -Math.sin(a), tz = Math.cos(a);
      cloth.tint(c[0], c[1], c[2], 1).tri(V(x, top - 0.1, z), V(x, top - 1.3, z), V(x + tx * 2.1, top - 0.7, z + tz * 2.1));
    });

    // ---- the walkway from the terrace: a ramp from the grass, then level to the deck
    const hw = R.walk / 2, x0 = R.ramp[0], x1 = R.ramp[1], x2 = cx - A.deck + 0.3, zc = A.shore[1], y0 = data.heightAt(x0, zc) + 0.04;
    const wayY = (x) => (x <= x0 ? y0 : x >= x1 ? Y : y0 + ((Y - y0) * (x - x0)) / (x1 - x0));
    deck.tint(1, 0.96, 0.9, 1).quad(V(x0, y0, zc - hw), V(x0, y0, zc + hw), V(x1, Y, zc + hw), V(x1, Y, zc - hw), { tile: 2, u0: 0, v0: x0 });
    deck.quad(V(x1, Y, zc - hw), V(x1, Y, zc + hw), V(x2, Y, zc + hw), V(x2, Y, zc - hw), { tile: 2, u0: 0, v0: x1 });
    wet.tint(0.62, 0.55, 0.46, 1);
    for (const s of [-1, 1]) { wet.beam(V(x0, y0 - 0.2, zc + s * (hw - 0.1)), V(x1, Y - 0.2, zc + s * (hw - 0.1)), 0.16, 0.36, { tile: 1.4 }); wet.beam(V(x1, Y - 0.2, zc + s * (hw - 0.1)), V(x2, Y - 0.2, zc + s * (hw - 0.1)), 0.16, 0.36, { tile: 1.4 }); }
    for (let x = x0 + 3; x < x2 - 1; x += 3.4) for (const s of [-1, 1]) pile(x, zc + s * (hw - 0.1), wayY(x) - 0.3, 0.19);
    for (const s of [-1, 1]) {
      const z = zc + s * hw;
      for (let x = x0, last = null; ; x = Math.min(x2, x + 2.4)) {
        const y = wayY(x);
        white(); paint.box(x - 0.06, y - 0.05, z - 0.06, x + 0.06, y + R.rail + 0.05, z + 0.06, { tile: 1 });
        if (last) for (const h of [R.rail, 0.74, 0.38]) paint.beam(V(last[0], last[1] + h, z), V(x, y + h, z), h === R.rail ? 0.12 : 0.05, h === R.rail ? 0.07 : 0.08, { tile: 1 });
        last = [x, y];
        if (x >= x2) break;
      }
      col.addBox((x0 + x2) / 2, z, (x2 - x0) / 2, 0.08, 0, y0 - 0.5, Y + 1.5);
    }
    // what one stands on: the walkway, then the whole deck (who is on the slope goes under both)
    col.addPlatform({ clearance: 1.0, bounds: [x0 - 0.3, zc - hw, x2 + 0.6, zc + hw], heightAt: (x, z) => (x >= x0 - 0.3 && x <= x2 + 0.6 && Math.abs(z - zc) <= hw ? wayY(x) : null) });
    col.addPlatform({ clearance: 1.0, bounds: [cx - A.deck, cz - A.deck, cx + A.deck, cz + A.deck], heightAt: (x, z) => ((x - cx) ** 2 + (z - cz) ** 2 <= A.deck * A.deck ? Y : null) });

    // ---- the arch on the gallery, against the parapet: one asks to come in under it, looking at the ring
    const gx = cx - R.gate, yaw = Math.PI / 2; // (one goes through it towards +x: the ring)
    gateArch(this.group, flat, gx, Y, cz, yaw, 'THE ARENA', 'ROBOT AGAINST ROBOT · ASK HERE', { tone: [0.74, 0.14, 0.1], ink: '#2a1410', width: 3.2, height: 3.1 });
    this.gate = { x: gx - 0.9, y: Y, z: cz, yaw, r: 2.4 };
    // a board at the foot of the ramp, on the grass
    stakeSign(this.group, parts.get('woodDark'), x0 - 0.8, data.heightAt(x0 - 0.8, zc + hw + 0.9), zc + hw + 0.9, -Math.PI / 2, 'THE ARENA', { w: 1.5, h: 0.42, up: 1.6 });

    this.group.add(parts.toMeshes(world.materials, { name: 'arena', layers: staticCaster(world.engine.tier) }));
    world.scene.add(this.group);
    // (for who checks it: the way in, from the grass to the gate)
    this.way = { foot: [x0 + 0.4, zc], top: [x1, zc], on: [x2 + 1, zc], y0, wayY };
    return this;
  }

  /** Where one stands on the gallery after a round (or when one walks out): by the arch, a step from the parapet. → [x, z, yaw] */
  out(k = 0) { const a = Math.PI + (k % 2 ? 1 : -1) * 0.16 * (1 + Math.floor(k / 2)); return [ARENA.x + Math.cos(a) * (ARENA.ring + 2.2), ARENA.z + Math.sin(a) * (ARENA.ring + 2.2), Math.PI / 2]; }
  /** Is (x, z) on the floor of the ring? */
  inside(x, z) { return (x - ARENA.x) ** 2 + (z - ARENA.z) ** 2 < (ARENA.ring - 0.3) ** 2; }
}
