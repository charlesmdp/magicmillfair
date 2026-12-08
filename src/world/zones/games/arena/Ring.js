// The arena, as it stands in the world: a round timber deck on piles before the wall of thanks, where the terrace
// of the north-western meadow ends — its floor a metre over the terrace, the ground falling away under its far
// half: five metres of piles on the side of the valley. In its middle the ring — the floor one fights on, inside a
// parapet nobody gets over —; round it a gallery, for who watches; a ramp up from the terrace. An arch on the
// gallery, against the parapet: one asks to come in there (rules.js says how a round goes; src/extras/arena.js is
// the game). On the floor of the ring, the cover: stones, trees and mounds that rise out of it and sink again, all
// the time (rules.js: COVER) — drawn here where the clock says, and solid for who walks.
//
// The world as it is delivered is not touched: nothing of it is built while its switch is off. (It was built for the
// shallows of the bay, and stood there first: a deck on piles is at home on a hillside too.)
import * as THREE from 'three';
import { Parts, MeshBuilder } from '../../../props/MeshBuilder.js';
import { boulder } from '../../../props/Rocks.js';
import { staticCaster, LAYER } from '../../../../render/Shadows.js';
import { gateArch, stakeSign } from '../gates.js';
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
    for (let k = 0; k < 16; k++) { const a = (k / 16) * TAU; pile(cx + Math.cos(a) * (A.deck - 0.5), cz + Math.sin(a) * (A.deck - 0.5), Y - 0.3); }
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.2; pile(cx + Math.cos(a) * A.ring * 0.62, cz + Math.sin(a) * A.ring * 0.62, Y - 0.3); }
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
    this._cover();
    world.scene.add(this.group);
    // (for who checks it: the way in, from the grass to the gate)
    this.way = { foot: [x0 + 0.4, zc], top: [x1, zc], on: [x2 + 1, zc], y0, wayY };
    return this;
  }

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
