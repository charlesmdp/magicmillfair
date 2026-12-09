// The arena, as it stands in the world: a round timber deck on piles before the wall of thanks, where the terrace
// of the north-western meadow ends — its floor a metre over the terrace, the ground falling away under its far
// half: five metres of piles on the side of the valley. In its middle the ring — a floor of sand one fights on,
// inside a wall of stone nobody gets over, ten pillars on it with a fire on each and a banner on both their
// faces —; round it a gallery, for who watches, with two rows of benches one sits on, on the side of the valley; a
// ramp up from the terrace, and a gate of stone where it reaches the deck. An arch on the gallery, against the
// wall: one asks to come in there (rules.js says how a round goes; src/extras/arena.js is the game). On the floor
// of the ring, the cover: stones, trees and mounds that rise out of it and sink again, all the time (rules.js:
// COVER) — drawn here where the clock says, and solid for who walks.
//
// The world as it is delivered is not touched: nothing of it is built while its switch is off. (It was built for the
// shallows of the bay, and stood there first: a deck on piles is at home on a hillside too.)
import * as THREE from 'three';
import { Parts, MeshBuilder } from '../../../props/MeshBuilder.js';
import { boulder } from '../../../props/Rocks.js';
import { staticCaster, LAYER } from '../../../../render/Shadows.js';
import { gateArch, stakeSign } from '../gates.js';
import { canvasBoard } from '../Boards.js';
import { seatAt } from '../../../../player/PlayerController.js';
import { ARENA, COVER, coverHeight } from './rules.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2;
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0), _c = new THREE.Color();

export const RING = {
  walk: 3.2, // m: how wide the walkway is
  ramp: [-241.5, -236.5], // the ramp, from the grass of the terrace to the height of the deck: where it begins and ends (x, along the walkway)
  posts: 28, // of the parapet, and of the railing of the gallery
  rail: 1.12, // m: how high they stand
  wall: 2.7, // m over the deck: nobody jumps, or is thrown, over the parapet
  gate: ARENA.ring + 1.4, // m from the middle: the arch, on the gallery, on the side of the terrace
  masts: [0xff7a2e, 0x6fd3ff, 0xffd54a, 0xc8f4ff, 0x35e0b0], // a flag for each class of the RPG, round the gallery — and the colours of the banners
  pillars: 10, // round the ring, on its wall: a fire on each
  stands: 1.9, // rad either side of the valley's side (+x): where the benches are
  aisles: [0, 0.95, -0.95], // …and the ways through them (rad)
  rows: [15.5, 17.3], // m from the middle: the two rows of benches — the second on a step
  step: [16.35, 0.5], // …that step: where it begins (m from the middle), how high it is
  portal: 2.45, // m either side of the walkway: the two towers of the gate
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
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; pile(cx + Math.cos(a) * (A.deck - 0.5), cz + Math.sin(a) * (A.deck - 0.5), Y - 0.3); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; pile(cx + Math.cos(a) * A.ring * 0.62, cz + Math.sin(a) * A.ring * 0.62, Y - 0.3); }
    pile(cx, cz, Y - 0.3, 0.3);

    // ---- the ring: its floor, of sand — a red rim, a red circle half-way, and in the middle a star of gold on a
    // dark round
    const sand = parts.get('matte');
    const disc = (b, r, lift, c) => b.tint(c[0], c[1], c[2], 1).cylinder(cx, Y + lift - 0.012, cz, r, r, 0.012, 56, { tile: 3 });
    disc(flat, A.ring, 0.012, [0.62, 0.1, 0.08]);
    disc(sand, A.ring - 0.45, 0.018, [0.7, 0.52, 0.3]);
    disc(flat, A.ring * 0.52, 0.024, [0.62, 0.1, 0.08]);
    disc(sand, A.ring * 0.52 - 0.18, 0.03, [0.75, 0.57, 0.33]);
    disc(flat, 3.9, 0.036, [0.95, 0.72, 0.2]);
    disc(flat, 3.6, 0.042, [0.34, 0.07, 0.06]);
    flat.tint(0.98, 0.76, 0.2, 1);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * TAU, long = k % 2 ? 2.1 : 3.3, P = (r, t) => V(cx + Math.cos(t) * r, Y + 0.05, cz + Math.sin(t) * r);
      flat.tri(P(long, a), P(0.75, a - 0.39), P(0.75, a + 0.39));
    }
    disc(flat, 0.8, 0.052, [0.98, 0.76, 0.2]);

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
    // the wall of the ring: stone to the waist, a red rail on it (and what holds one behind it, as high as nobody jumps)
    const stone = parts.get('stone');
    for (let k = 0, n = 56; k < n; k++) {
      const a = (k / n) * TAU, b = ((k + 1) / n) * TAU, r = A.ring + 0.1, px = cx + Math.cos(a) * r, pz = cz + Math.sin(a) * r, x = cx + Math.cos(b) * r, z = cz + Math.sin(b) * r;
      stone.tint(1.5, 1.4, 1.25, 1).beam(V(px, Y + 0.5, pz), V(x, Y + 0.5, z), 0.46, 1.0, { tile: 1.5 });
      red(); paint.beam(V(px, Y + 1.07, pz), V(x, Y + 1.07, z), 0.6, 0.14, { tile: 1 });
      col.addBox((px + x) / 2, (pz + z) / 2, Math.hypot(x - px, z - pz) / 2 + 0.03, 0.23, -Math.atan2(z - pz, x - px), Y - 0.4, Y + R.wall);
    }
    const gap = Math.asin((R.walk / 2 + 0.05) / A.deck); // (the walkway comes in on the side of the terrace: −x)
    fence(A.deck - 0.12, Math.PI + gap, Math.PI * 3 - gap, white);

    // ---- flags round the gallery, one for each class: tall masts, long flags cut in a swallow's tail
    const cloth = parts.get('doubleSided'), tone = (hex) => [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
    R.masts.forEach((hex, k) => {
      const a = Math.PI + ((k + 0.5) / R.masts.length) * TAU, x = cx + Math.cos(a) * (A.deck - 0.12), z = cz + Math.sin(a) * (A.deck - 0.12), top = Y + 9.2;
      white(); paint.cylinder(x, Y, z, 0.09, 0.06, top - Y, 6, { tile: 1 });
      flat.tint(0.95, 0.72, 0.2, 1).cylinder(x, top, z, 0.13, 0.02, 0.22, 6);
      const c = tone(hex), tx = -Math.sin(a), tz = Math.cos(a), F = (u, v) => V(x + tx * u, top - 0.15 - v, z + tz * u);
      cloth.tint(c[0], c[1], c[2], 1).quad(F(0, 0), F(0, 1.5), F(2.5, 1.38), F(2.5, 0.12));
      cloth.tri(F(2.5, 0.12), F(2.5, 0.75), F(3.5, 0.02)); cloth.tri(F(2.5, 0.75), F(2.5, 1.38), F(3.5, 1.48));
      cloth.tint(0.97, 0.95, 0.88, 1).quad(F(0.5, 0.56), F(0.5, 0.94), F(2.5, 0.9), F(2.5, 0.6));
    });
    this._dress(parts, col, { stone, paint, flat, cloth, deck, wet, white, red, tone });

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
    gateArch(this.group, flat, gx, Y, cz, yaw, 'ENTER THE RING', 'ROBOT AGAINST ROBOT · ASK HERE', { tone: [0.74, 0.14, 0.1], ink: '#2a1410', width: 3.2, height: 3.1 });
    this.gate = { x: gx - 0.9, y: Y, z: cz, yaw, r: 2.4 };
    // a board at the foot of the ramp, on the grass
    stakeSign(this.group, parts.get('woodDark'), x0 - 0.8, data.heightAt(x0 - 0.8, zc + hw + 0.9), zc + hw + 0.9, -Math.PI / 2, 'THE ARENA', { w: 1.5, h: 0.42, up: 1.6 });

    this.group.add(parts.toMeshes(world.materials, { name: 'arena', layers: staticCaster(world.engine.tier) }));
    this._cover();
    world.scene.add(this.group);
    // (for who checks it: the way in, from the grass to the gate)
    this.way = { foot: [x0 + 0.4, zc], top: [x1, zc], on: [x2 + 1, zc], y0, wayY };
    return this;
  }

  /**
   * What makes an arena of the deck: ten pillars on the wall of the ring, a fire on each and a banner on both its
   * faces; two rows of benches on the gallery, on the side of the valley, the second on a step — one sits on them
   * —; a gate of stone where the walkway reaches the deck, its name over it, a fire on each tower. The fires are one
   * mesh drawn twelve times, which `flicker()` keeps alive.
   */
  _dress(parts, col, { stone, paint, flat, cloth, deck, wet, white, red, tone }) {
    const world = this.world, A = ARENA, R = RING, cx = A.x, cz = A.z, Y = A.floor, fires = [];
    const slate = parts.get('slate');
    /** A bowl of iron for a fire, its rim `y` high: where its flame goes. */
    const bowl = (x, y, z) => {
      flat.tint(0.1, 0.1, 0.12, 1).place(x, y - 0.34, z).lathe([[0.1, 0], [0.16, 0.06], [0.44, 0.26], [0.5, 0.34], [0.44, 0.34]], 10).pop();
      parts.get('glow').tint(1, 0.42, 0.08, 1).cylinder(x, y - 0.04, z, 0.42, 0.42, 0.02, 10); // (the embers)
      fires.push([x, y - 0.02, z]);
    };
    // ---- the pillars, on the wall — none before the arch
    for (let k = 0; k < R.pillars; k++) {
      const a = Math.PI + ((k + 0.5) / R.pillars) * TAU, r = A.ring + 0.1, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, yaw = Math.PI / 2 - a; // (its own +z looks away from the ring)
      stone.tint(1.6, 1.5, 1.32, 1).place(x, Y, z, yaw).box(-0.42, 0, -0.42, 0.42, 3.3, 0.42, { tile: 1.5, faces: 'xXzZ' }).pop();
      slate.tint(0.5, 0.5, 0.56, 1).place(x, Y, z, yaw).box(-0.56, 3.3, -0.56, 0.56, 3.46, 0.56, { tile: 1 }).box(-0.52, 0, -0.52, 0.52, 0.22, 0.52, { tile: 1, faces: 'xXzZY' }).pop();
      bowl(x, Y + 3.86, z);
      col.addCircle(x, z, 0.5, Y - 0.4, Y + 3.5);
      // a banner on the face that looks at the gallery, another on the one that looks at the ring: the colour of a
      // class, a pale band, a diamond of gold — cut in two points
      const c = tone(R.masts[k % R.masts.length]);
      for (const s of [1, -1]) {
        const B = (u, v) => V(u * s, v, 0.44 * s); // (in the pillar's own frame)
        cloth.place(x, Y, z, yaw);
        cloth.tint(c[0], c[1], c[2], 1).quad(B(-0.3, 1.2), B(0.3, 1.2), B(0.3, 3.05), B(-0.3, 3.05));
        cloth.tri(B(-0.3, 1.2), B(-0.3, 0.75), B(0, 1.2)); cloth.tri(B(0, 1.2), B(0.3, 0.75), B(0.3, 1.2));
        cloth.tint(0.97, 0.95, 0.88, 1).quad(B(-0.3, 2.62), B(0.3, 2.62), B(0.3, 2.8), B(-0.3, 2.8));
        cloth.tint(0.98, 0.76, 0.2, 1).quad(B(0, 1.55), B(0.2, 1.95), B(0, 2.35), B(-0.2, 1.95));
        cloth.pop();
        flat.tint(0.95, 0.72, 0.2, 1).place(x, Y, z, yaw).box(-0.36, 3.05, 0.42 * s - 0.03, 0.36, 3.11, 0.42 * s + 0.03).pop();
      }
    }
    // ---- the benches: two rows on the gallery, on the side of the valley, the second on a step; ways through
    const inAisle = (a, r) => R.aisles.some((m) => Math.abs(a - m) * r < 0.75);
    const step = 0.12, [r0, high] = R.step, r1 = A.deck - 0.2;
    for (let a = -R.stands; a < R.stands - 1e-6; a += step) {
      const b = Math.min(R.stands, a + step), mid = (a + b) / 2, P = (r, t, y) => V(cx + Math.cos(t) * r, y, cz + Math.sin(t) * r);
      // the step, under the second row: its boards, its front
      deck.tint(0.9, 0.84, 0.76, 1).quad(P(r0, a, Y + high), P(r1, a, Y + high), P(r1, b, Y + high), P(r0, b, Y + high), { tile: 2 });
      wet.tint(0.6, 0.52, 0.44, 1).quad(P(r0, b, Y), P(r0, a, Y), P(r0, a, Y + high), P(r0, b, Y + high), { tile: 1.4 });
      R.rows.forEach((r, row) => {
        if (inAisle(mid, r)) return;
        const y = Y + (row ? high : 0), p = P(r, a + 0.012, y + 0.43), q = P(r, b - 0.012, y + 0.43), m = P(r, mid, y);
        deck.tint(0.98, 0.9, 0.78, 1).beam(p, q, 0.44, 0.07, { tile: 1.2 });
        wet.tint(0.5, 0.42, 0.36, 1).beam(P(r, a + 0.03, y + 0.2), P(r, a + 0.045, y + 0.2), 0.36, 0.4, { tile: 1 });
        wet.beam(P(r, b - 0.045, y + 0.2), P(r, b - 0.03, y + 0.2), 0.36, 0.4, { tile: 1 });
        col.addBox(m.x, m.z, (r * (b - a)) / 2 - 0.05, 0.2, -(mid + Math.PI / 2), y - 0.2, y + 0.42); // (walked round — or jumped over)
        world.seats.push(seatAt(m.x, y + 0.47, m.z, Math.atan2(cx - m.x, cz - m.z), { reach: 1.3 })); // (one sits looking at the ring)
      });
    }
    // (the ends of the step, and what one stands on there)
    for (const a of [-R.stands, R.stands]) { const s = Math.sign(a), P = (r, y) => V(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); wet.tint(0.6, 0.52, 0.44, 1).quad(...(s > 0 ? [P(r0, Y), P(r1, Y), P(r1, Y + high), P(r0, Y + high)] : [P(r1, Y), P(r0, Y), P(r0, Y + high), P(r1, Y + high)]), { tile: 1.4 }); }
    col.addPlatform({ clearance: 1.0, bounds: [cx - r1, cz - r1, cx + r1, cz + r1], heightAt: (x, z) => { const r = Math.hypot(x - cx, z - cz); return r >= r0 && r <= r1 && Math.abs(Math.atan2(z - cz, x - cx)) <= R.stands ? Y + high : null; } });
    // ---- the gate: two towers of stone where the walkway reaches the deck, a beam across, the name over it
    const gx = cx - A.deck + 0.9, zc = A.shore[1], tall = 5.3;
    for (const s of [-1, 1]) {
      const z = zc + s * R.portal;
      stone.tint(1.6, 1.5, 1.32, 1).box(gx - 0.55, Y, z - 0.55, gx + 0.55, Y + tall, z + 0.55, { tile: 1.5, faces: 'xXzZ' });
      slate.tint(0.5, 0.5, 0.56, 1).box(gx - 0.7, Y + tall, z - 0.7, gx + 0.7, Y + tall + 0.18, z + 0.7, { tile: 1 }).box(gx - 0.64, Y, z - 0.64, gx + 0.64, Y + 0.25, z + 0.64, { tile: 1, faces: 'xXzZY' });
      bowl(gx, Y + tall + 0.58, z);
      col.addCircle(gx, z, 0.62, Y - 0.4, Y + tall);
    }
    stone.tint(1.5, 1.4, 1.25, 1).box(gx - 0.42, Y + 3.9, zc - R.portal, gx + 0.42, Y + 4.75, zc + R.portal, { tile: 1.5 });
    red(); paint.box(gx - 0.5, Y + 4.75, zc - R.portal - 0.1, gx + 0.5, Y + 4.87, zc + R.portal + 0.1, { tile: 1 });
    const name = canvasBoard(1024, 220, (ctx, w, h) => {
      ctx.fillStyle = '#3a1210'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 9; ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.fillStyle = '#f6d98a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = "700 118px Georgia, 'Times New Roman', serif"; ctx.fillText('THE ARENA', w / 2, 96, w - 80);
      ctx.fillStyle = '#f2c14e'; ctx.font = '600 34px system-ui, sans-serif'; ctx.fillText('ROBOT AGAINST ROBOT  ·  THE LAST ONE STANDING WINS', w / 2, 178, w - 80);
    }, 4.0, 0.86, { both: true });
    name.mesh.position.set(gx - 0.45, Y + 4.33, zc); name.mesh.rotation.y = -Math.PI / 2; name.mesh.name = 'arena-name';
    this.group.add(name.mesh);
    // ---- the fires: one flame, drawn on every bowl
    const flame = new MeshBuilder();
    flame.tint(1, 0.3, 0.04, 1).cylinder(0, 0, 0, 0.4, 0.3, 0.42, 7, { capBottom: false, capTop: false });
    flame.tint(1, 0.6, 0.1, 1).cylinder(0, 0.4, 0, 0.3, 0.03, 0.85, 7, { capBottom: false });
    const mesh = (this.fires = new THREE.InstancedMesh(flame.build(), world.materials.glow, fires.length));
    mesh.name = 'arena-fires'; mesh.frustumCulled = false;
    this._fires = fires;
    this.group.add(mesh);
    this.flicker(0);
  }
  /** The fires burn: each flame a little taller, a little thinner, turning — at its own pace; higher for a while after `flare()`. */
  flicker(time) {
    const F = this._fires, mesh = this.fires;
    if (!mesh) return;
    this._time = time;
    const up = this._flare > time ? 1 + 1.1 * Math.min(1, (this._flare - time) / 1.2) : 1;
    for (let k = 0; k < F.length; k++) {
      const [x, y, z] = F[k], a = Math.sin(time * 9.1 + k * 1.7) * Math.sin(time * 5.3 + k * 0.6), b = Math.sin(time * 13.7 + k * 2.9);
      mesh.setMatrixAt(k, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_y, time * 2.3 + k), _s.set((1 - 0.12 * a + 0.05 * b) * (0.8 + 0.2 * up), (1 + 0.3 * a + 0.1 * b) * up, (1 - 0.12 * a - 0.05 * b) * (0.8 + 0.2 * up))));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  /** The fires leap for so long: a round begins, a round is won. */
  flare(secs = 2.4) { this._flare = (this._time || 0) + secs; }

  /**
   * The cover of the ring (rules.js: COVER): a stone, a mound, a trunk and its head for each place — four meshes
   * drawn so many times, each where `show(list)` puts it —, and what it is to who walks: a mound is a floor like
   * another; a stone and a trunk are solid (one walks round them — and whoever stands where one rises is lifted
   * with it).
   */
  _cover() {
    const world = this.world, mats = world.materials, n = COVER.slots, Y = ARENA.floor, phone = world.engine.tier.phone;
    const mound = new MeshBuilder(), trunk = new MeshBuilder(), head = new MeshBuilder();
    mound.tint(1, 1, 1, 1).lathe(Array.from({ length: 9 }, (_, i) => { const f = 1 - i / 8; return [Math.max(0.001, f), (1 - f * f) ** 2]; }), 14, { tile: 2.5 });
    trunk.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1.15, 0.8, 1, 9, { tile: 0.6 });
    const lump = boulder(57);
    for (const [x, y, z, k] of [[0, 0.1, 0, 1], [0.55, -0.15, 0.3, 0.72], [-0.5, -0.1, -0.35, 0.78], [0.1, 0.5, -0.1, 0.7]]) head.add(lump, new THREE.Matrix4().makeScale(k, k * 0.9, k).setPosition(x, y, z), [1, 1, 1, 1]);
    const make = (geo, mat, name) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.name = name; m.frustumCulled = false; m.count = n;
      if (!phone) m.layers.enable(LAYER.DYNAMIC_CASTER);
      m.layers.enable(LAYER.REFLECT);
      for (let k = 0; k < n; k++) m.setColorAt(k, new THREE.Color(1, 1, 1));
      this.group.add(m);
      return m;
    };
    this.cover = { rock: make(boulder(31), mats.rock, 'arena-rocks'), mound: make(mound.build(), mats.matte, 'arena-mounds'), trunk: make(trunk.build(), mats.woodDark, 'arena-trunks'), head: make(head.build(), mats.matte, 'arena-heads'), list: [] };
    const tones = { mound: [[0.3, 0.52, 0.16], [0.36, 0.54, 0.18], [0.44, 0.5, 0.2]], head: [[0.16, 0.42, 0.14], [0.22, 0.46, 0.12], [0.3, 0.44, 0.1]], trunk: [[0.62, 0.44, 0.3]], rock: [[0.9, 0.88, 0.84], [0.8, 0.78, 0.76], [0.96, 0.9, 0.82]] };
    this._tone = (mesh, kind, k, nth) => { const c = tones[kind][((nth % tones[kind].length) + tones[kind].length) % tones[kind].length]; mesh.setColorAt(k, _c.setRGB(c[0], c[1], c[2])); mesh.instanceColor.needsUpdate = true; };
    this.show([]);
    const col = world.collision, R = ARENA.ring, box = [ARENA.x - R, ARENA.z - R, ARENA.x + R, ARENA.z + R], at = (solid) => (x, z) => { const h = coverHeight(this.cover.list, x, z, solid, solid ? 0.3 : 0); return h > 0.02 ? Y + h : null; };
    col.addPlatform({ bounds: box, heightAt: at(false) }); // (the mounds — and the tops of the stones, for who is lifted there)
    col.addPlatform({ bounds: box, thick: 9, heightAt: at(true) }); // (the stones and the trunks: one does not walk into their sides)
  }
  /** The cover drawn as `list` has it (rules.js: coverAt) — each thing as far out of the floor as it is. */
  show(list) {
    const C = this.cover, Y = ARENA.floor;
    C.list = list;
    for (let k = 0; k < COVER.slots; k++) {
      const c = list[k], up = c && c.up > 0.001 ? c.up : 0;
      const put = (mesh, on, x, y, z, sx, sy, sz, yaw) => { if (on) _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(_y, yaw), _s.set(sx, sy, sz)); else _m.makeScale(0, 0, 0); mesh.setMatrixAt(k, _m); mesh.instanceMatrix.needsUpdate = true; };
      // (a lump of the game's rocks is about 0.6 high and 0.8 wide; a stone grows out of the floor, half of it under it)
      put(C.rock, up && c.kind === 'rock', c?.x, Y - 0.1, c?.z, c?.r * 1.22, (c?.h || 0) * up * 1.75, c?.r * 1.22, c?.yaw);
      put(C.mound, up && c.kind === 'mound', c?.x, Y, c?.z, c?.r, (c?.h || 0) * up, c?.r, c?.yaw);
      put(C.trunk, up && c.kind === 'tree', c?.x, Y, c?.z, c?.r, (c?.h || 0) * up, c?.r, c?.yaw);
      put(C.head, up && c.kind === 'tree', c?.x, Y + (c?.h || 0) * up, c?.z, COVER.crown * up, COVER.crown * up, COVER.crown * up, c?.yaw);
      if (c && c.n !== C[`n${k}`]) { C[`n${k}`] = c.n; this._tone(C.rock, 'rock', k, c.n); this._tone(C.mound, 'mound', k, c.n); this._tone(C.trunk, 'trunk', k, c.n); this._tone(C.head, 'head', k, c.n); }
    }
  }

  /** Where one stands on the gallery after a round (or when one walks out): by the arch, a step from the parapet. → [x, z, yaw] */
  out(k = 0) { const a = Math.PI + (k % 2 ? 1 : -1) * 0.16 * (1 + Math.floor(k / 2)); return [ARENA.x + Math.cos(a) * (ARENA.ring + 2.2), ARENA.z + Math.sin(a) * (ARENA.ring + 2.2), Math.PI / 2]; }
  /** Is (x, z) on the floor of the ring? */
  inside(x, z) { return (x - ARENA.x) ** 2 + (z - ARENA.z) ** 2 < (ARENA.ring - 0.3) ** 2; }
}
