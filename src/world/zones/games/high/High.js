// Higher Ground, as it is seen and played: an arch on the grass south-west of The Nuclear Cave where one asks, and —
// on an old platform far out at sea, where nothing of the fair is — a board played life-size: squares three metres
// wide, storeys a robot could stand on, builders as tall as oneself. One plays from one's own side of the board, the
// camera above one's shoulder: a cursor goes from square to square, a key chooses. Who sits at a table is settled
// as its start leaves (those who asked together, three at the most; alone, a robot plays the other side); each
// page plays the same game from the turns the players tell each other (./rules.js), and nothing is kept anywhere.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { surfaceMaterial } from '../../../../render/SurfaceMaterial.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS as ROUNDS, gateArch, stakeSign } from '../gates.js';
import { HIGH, TOP, SQUARES, BESIDE, SEAT_NAMES, onBoard, newGame, turnsOf, play, findTurn, robotTurn } from './rules.js';

const S3 = HIGH.side, ST = HIGH.storey;
const TONES = [[1.25, 0.3, 0.24], [0.28, 0.55, 1.25], [1.3, 1.0, 0.2]]; // the paint of the builders, by seat
// where each seat stands, as a direction from the middle of the board (x, z): south, north, east
const SIDES = [[0, 1], [0, -1], [1, 0]];
const HOP = 0.42, DROP = 0.36; // s: a builder's step, a storey coming down
const sqX = (i) => HIGH.at.x + ((i % 5) - 2) * S3, sqZ = (i) => HIGH.at.z + (Math.floor(i / 5) - 2) * S3;

export class High {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'high';
    this.session = null;
    this.best = 0;
    /** The clock everybody shares (ms): the tables are made up on it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = HIGH, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the grass: the arch, and a word about where it leads
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'a board game, life-size · alone, two or three', { tone: [0.2, 0.5, 0.95] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'OUT AT SEA');
      // (three storeys and a lid by the arch, as on the board)
      const tx = g.x - rx * 2.7, tz = g.z - rz * 2.7, ty = this.data.heightAt(tx, tz);
      [[0.95, 0.86, 0.66], [0.86, 0.5, 0.3], [0.3, 0.6, 0.62]].forEach((tone, k) => paint.tint(...tone, 1).box(tx - 0.45 + k * 0.07, ty + k * 0.4, tz - 0.45 + k * 0.07, tx + 0.45 - k * 0.07, ty + (k + 1) * 0.4, tz + 0.45 - k * 0.07));
      paint.tint(0.25, 0.4, 0.95, 1).place(tx, ty + 1.2, tz).lathe([[0.3, 0], [0.26, 0.14], [0.12, 0.24], [0.001, 0.27]], 10).pop();
      this.group.add(parts.toMeshes(mats, { name: 'high-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.collision.addCircle(tx, tz, 0.6);
      world.scatter?.keepClear?.(g.x, g.z, 3.6);
    }
    // ---- the platform and the board — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'high-stage';
    stage.visible = false;
    {
      const parts = new Parts(), p = parts.get('paint'), x = L.at.x, z = L.at.z, D = L.deck, half = 12.5;
      // the deck: steel, a yellow rim, four legs that go down into the sea, braces between them
      p.tint(0.34, 0.37, 0.42, 1).box(x - half, D - 0.7, z - half, x + half, D - 0.06, z + half);
      for (const [x0, z0, x1, z1] of [[-half, -half, half, -half + 0.4], [-half, half - 0.4, half, half], [-half, -half, -half + 0.4, half], [half - 0.4, -half, half, half]]) p.tint(1.25, 0.95, 0.1, 1).box(x + x0, D - 0.06, z + z0, x + x1, D + 0.02, z + z1);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { p.tint(0.5, 0.2, 0.14, 1).cylinder(x + sx * 10, -6, z + sz * 10, 0.7, 0.7, D + 5.3, 10); p.tint(0.42, 0.17, 0.12, 1).beam(V(x + sx * 10, D - 1, z + sz * 10), V(x + sx * 10, 1, z - sz * 10), 0.3, 0.3); }
      // the squares: slabs of two stones, a hand apart; the four corners are no squares — a lamp stands on each
      for (const i of SQUARES) { const dark = ((i % 5) + Math.floor(i / 5)) % 2; p.tint(...(dark ? [0.62, 0.6, 0.56] : [0.84, 0.8, 0.72]), 1).box(sqX(i) - S3 / 2 + 0.06, D - 0.06, sqZ(i) - S3 / 2 + 0.06, sqX(i) + S3 / 2 - 0.06, D, sqZ(i) + S3 / 2 - 0.06); }
      for (const i of [0, 4, 20, 24]) { p.tint(0.2, 0.2, 0.22, 1).cylinder(sqX(i), D, sqZ(i), 0.12, 0.09, 3.2, 8); parts.get('glow').tint(1, 1, 1, 1).place(sqX(i), D + 3.2, sqZ(i)).lathe([[0.001, -0.25], [0.22, -0.16], [0.28, 0], [0.22, 0.16], [0.001, 0.25]], 8).pop(); }
      // where the players stand: a step at each side of the board, in the paint of its seat
      SIDES.forEach(([dx, dz], s) => p.tint(...TONES[s].map((c) => c * 0.8), 1).box(x + dx * 9.6 - 1.1, D, z + dz * 9.6 - 1.1, x + dx * 9.6 + 1.1, D + 0.35, z + dz * 9.6 + 1.1));
      stage.add(parts.toMeshes(mats, { name: 'high-deck' }));
    }
    const pool = (build, n, material = 'paint', tones = false) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), typeof material === 'string' ? mats[material] : material, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tones) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      stage.add(mesh);
      return mesh;
    };
    // a storey (a copy is given the tone of its level, and is a little narrower the higher it is): walls, a window each side
    this.storeys = pool((p) => {
      p.tint(1, 1, 1, 1).box(-1.2, 0, -1.2, 1.2, ST - 0.1, 1.2);
      p.tint(0.7, 0.7, 0.7, 1).box(-1.28, ST - 0.1, -1.28, 1.28, ST, 1.28);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p.tint(0.16, 0.22, 0.3, 1).box(dx * 1.2 - (dx ? 0.01 : 0.3), 0.3, dz * 1.2 - (dz ? 0.01 : 0.3), dx * 1.2 + (dx ? 0.01 : 0.3), ST - 0.3, dz * 1.2 + (dz ? 0.01 : 0.3));
    }, 64, 'paint', true);
    // a lid: a dome of blue enamel, a knob on it
    this.lids = pool((p) => { p.tint(0.22, 0.38, 0.95, 1).place(0, 0, 0).lathe([[1.0, 0], [0.92, 0.3], [0.62, 0.62], [0.2, 0.8], [0.001, 0.84]], 12).pop(); p.tint(1.3, 1.1, 0.4, 1).place(0, 0.84, 0).lathe([[0.1, 0], [0.13, 0.1], [0.001, 0.22]], 8).pop(); }, 22);
    // a builder: a small robot, white under the paint of its seat
    this.builders = pool((p) => {
      p.tint(1, 1, 1, 1).box(-0.34, 0.42, -0.26, 0.34, 1.12, 0.26).box(-0.27, 1.18, -0.24, 0.27, 1.62, 0.24);
      p.tint(0.12, 0.16, 0.22, 1).box(-0.2, 1.3, 0.24, 0.2, 1.5, 0.25);
      p.tint(1.8, 1.7, 1.2, 1).box(-0.14, 1.36, 0.25, -0.05, 1.45, 0.26).box(0.05, 1.36, 0.25, 0.14, 1.45, 0.26);
      p.tint(0.3, 0.3, 0.33, 1).box(-0.28, 0, -0.16, -0.06, 0.42, 0.16).box(0.06, 0, -0.16, 0.28, 0.42, 0.16).box(-0.5, 0.5, -0.1, -0.34, 1.05, 0.1).box(0.34, 0.5, -0.1, 0.5, 1.05, 0.1);
      p.tint(0.3, 0.3, 0.33, 1).cylinder(0, 1.62, 0, 0.025, 0.025, 0.3, 5); p.tint(1.6, 1.3, 0.3, 1).place(0, 1.95, 0).lathe([[0.001, -0.07], [0.07, 0], [0.001, 0.07]], 6).pop();
    }, 6, 'paint', true);
    // what lights up a square: a frame of light on it (one mesh a colour: where a builder may be chosen, step, spring, build) and the cursor
    const frame = (w, t) => (p) => { for (const [x0, z0, x1, z1] of [[-w, -w, w, -w + t], [-w, w - t, w, w], [-w, -w, -w + t, w], [w - t, -w, w, w]]) p.tint(1, 1, 1, 1).box(x0, 0, z0, x1, 0.05, z1); };
    const light = (name, tone) => surfaceMaterial({ name: `high-${name}`, rough: 0.5, spec: 0.1, emissive: tone });
    this.marks = { pick: pool(frame(1.32, 0.16), 6, light('pick', [2.2, 2.2, 2.2])), step: pool(frame(1.32, 0.16), 10, light('step', [0.4, 2.4, 0.7])), spring: pool(frame(1.32, 0.16), 10, light('spring', [1.8, 0.5, 2.6])), build: pool(frame(1.32, 0.16), 10, light('build', [2.6, 1.3, 0.2])), cursor: pool(frame(1.46, 0.1), 1, light('cursor', [2.8, 2.6, 1.2])) };
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(turns) { this.best = turns || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The table one who asks now would sit at: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), HIGH.every, ROUNDS); }

  /**
   * Puts the board of the session where its game has it. `S`: what the page shows on top of the game — the cursor,
   * the squares that may be chosen (S.marks: { pick, step, spring, build }: lists of squares), the step that is
   * being made (S.anim), a builder shown where it would stand (S.ghost: { seat, r, sq }).
   */
  _draw(S, time) {
    const L = HIGH, g = S.game, m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, D = L.deck;
    const put = (mesh, i, x, y, z, yaw = 0, sx = 1, sy = 1) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0, 'YXZ')), sc.set(sx, sy, sx)); mesh.setMatrixAt(i, m); return true; };
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    const LEVEL = [[0.95, 0.86, 0.66], [0.86, 0.5, 0.3], [0.3, 0.6, 0.62]];
    let ns = 0, nl = 0, nb = 0;
    const a = S.anim, k = a ? clamp((time - a.t0) / HOP, 0, 1) : 1, kd = a && a.build >= 0 ? clamp((time - a.t0 - HOP) / DROP, 0, 1) : 1;
    if (g) {
      for (const i of SQUARES) {
        const x = sqX(i), z = sqZ(i);
        for (let lv = 0; lv < g.h[i]; lv++) {
          // (the storey that is being built comes down from above)
          const fresh = a && a.build === i && !a.lid && lv === g.h[i] - 1, up = fresh ? (1 - kd) * (1 - kd) * 7 : 0;
          if (fresh && kd <= 0) continue;
          if (put(this.storeys, ns, x, D + lv * ST + up, z, 0, 1 - lv * 0.07)) { this.storeys.instanceColor.setXYZ(ns, ...LEVEL[lv]); ns++; }
        }
        if (g.lid[i]) { const fresh = a && a.build === i && a.lid, up = fresh ? (1 - kd) * (1 - kd) * 7 : 0; if (!(fresh && kd <= 0) && put(this.lids, nl, x, D + TOP * ST + up, z)) nl++; }
      }
      for (let s = 0; s < g.n; s++) {
        if (g.out[s]) continue;
        for (let r = 0; r < 2; r++) {
          let sq = g.at[s][r], x = sqX(sq), z = sqZ(sq), y = D + g.h[sq] * ST, yaw = Math.atan2(L.at.x - x, L.at.z - z);
          if (S.ghost && S.ghost.seat === s && S.ghost.r === r) { sq = S.ghost.sq; x = sqX(sq); z = sqZ(sq); y = D + g.h[sq] * ST; }
          if (a && a.seat === s && a.r === r && k < 1) {
            // (the step: from where it stood to where it stands, in an arc — higher for a spring)
            const fx = sqX(a.from), fz = sqZ(a.from), fy = D + a.h0 * ST;
            x = fx + (x - fx) * k; z = fz + (z - fz) * k; y = fy + (y - fy) * k + Math.sin(Math.PI * k) * (a.spring ? 2.6 : 1.1);
            yaw = Math.atan2(sqX(a.to) - fx, sqZ(a.to) - fz);
          }
          const win = g.winner === s ? 0.25 * Math.abs(Math.sin(time * 6 + r)) : 0;
          if (put(this.builders, nb, x, y + win, z, yaw)) { this.builders.instanceColor.setXYZ(nb, ...TONES[s]); nb++; }
        }
      }
    }
    flush(this.storeys, ns); flush(this.lids, nl); flush(this.builders, nb);
    for (const kind of ['pick', 'step', 'spring', 'build']) {
      const mesh = this.marks[kind], list = S.marks?.[kind] || [];
      list.forEach((sq, i) => put(mesh, i, sqX(sq), D + (g ? g.h[sq] * ST + (g.lid[sq] ? 0.9 : 0) : 0) + 0.02 + 0.03 * Math.sin(time * 5), sqZ(sq)));
      flush(mesh, Math.min(list.length, mesh.instanceMatrix.count));
    }
    if (S.cursor >= 0 && S.mine) { put(this.marks.cursor, 0, sqX(S.cursor), D + (g ? g.h[S.cursor] * ST + (g.lid[S.cursor] ? 0.9 : 0) : 0) + 0.09, sqZ(S.cursor), time * 0.6); flush(this.marks.cursor, 1); } else flush(this.marks.cursor, 0);
  }

  update() {
    const s = this.session;
    this.stage.visible = !!s;
    if (s) this._draw(s.table, this.clock() / 1000);
  }

  /**
   * A game is asked for: the player is taken to the platform and waits by the board until the table is made up.
   * `io`: { play, note, mates }. Returns the session — the driver of the player (see src/extras/plug.js): step,
   * camera, line, over (`score`: the turns one took to win — nothing for who did not), ended, drop, close, auto.
   */
  open(player, io) {
    const L = HIGH, start = this.nextStart(), back = this.gate;
    // (when one sat down, in whole ms from the start of the table — before it, as a rule: who sits where is settled by it)
    const joined = Math.round(this.clock() - start.at);
    const S = { game: null, me: -1, seats: [], cursor: 12, marks: {}, anim: null, ghost: null, mine: false, phase: 'wait', sel: -1, to: -1, k: 0, last: { from: 0, to: 0, b: 0 }, known: [0, 0, 0], seen: [0, 0, 0], thinkAt: 0, held: 0, again: 0, after: 0, said: -1, side: SIDES[0], spot: 0 };
    /** Makes a turn on this page's game, and shows it. */
    const make = (t, now) => {
      const g = S.game, seat = g.turn, h0 = g.h[t.from], lid = t.build >= 0 && g.h[t.build] >= TOP;
      play(g, t);
      S.anim = { seat, r: t.r, from: t.from, to: t.to, build: t.build, lid, spring: t.spring, h0, t0: now };
      S.known[seat]++;
      S.phase = 'show'; S.marks = {}; S.ghost = null; S.sel = -1; S.to = -1;
      io.play(t.spring ? 'jump' : 'land', { volume: t.spring ? 0.8 : 0.4 });
      if (t.spring) io.note(`${S.seats[seat].name} uses the spring: two storeys up.`, 2600);
    };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.idle, state: S, table: S, auto: false,
      // (what the others are told: that one is at this table and when one sat down; how many turns one has made, and the last of them)
      tell: () => [1, joined, S.k, S.last.from, S.last.to, S.last.b],
      step: (dt, pl, control) => {
        const inp = pl.input, now = this.clock() / 1000, real = (this.clock() - start.at) / 1000, mates = io.mates?.() || [];
        // ---- the table is made up as its start leaves (and a moment after: everybody must have been heard)
        if (!S.game && real >= L.grace) {
          const all = [{ id: '', name: 'You', joined, me: true }, ...mates.filter((o) => o.d?.[0]).map((o) => ({ id: o.id, name: o.peer.name, joined: o.d[1] | 0 }))].sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1));
          const sat = all.slice(0, L.seats);
          if (!sat.some((p) => p.me)) { io.note('That table is full: another is made up in a moment.', 4000); session.ended = true; return; }
          if (sat.length === 1) sat.push({ id: '', name: 'The robot', robot: true });
          S.seats = sat.map((p, s) => ({ ...p, name: p.me ? 'You' : p.name, colour: SEAT_NAMES[s] }));
          S.me = sat.findIndex((p) => p.me); S.side = SIDES[S.me];
          S.game = newGame(sat.length); S.phase = 'turn'; S.thinkAt = now + L.think;
          S.seen = S.seats.map(() => now);
          S.cursor = S.game.at[S.me][0];
          io.play('start');
          io.note(sat.length === 2 && sat[1].robot ? 'You play Red against the robot: step, then build — step up onto a third storey to win.' : `${sat.length} at the table: you are ${SEAT_NAMES[S.me]}. Step, then build — step up onto a third storey to win.`, 5200);
        }
        const g = S.game;
        if (g) {
          // ---- a step shown to its end before anything else happens
          if (S.phase === 'show' && now - S.anim.t0 > HOP + (S.anim.build >= 0 ? DROP : 0) + 0.12) {
            if (S.anim.build >= 0) io.play('whack', { volume: 0.35 });
            S.phase = g.winner >= 0 ? 'done' : 'turn'; S.thinkAt = now + L.think;
            if (g.winner >= 0) { const w = g.winner === S.me; io.play(w ? 'bell' : 'fail'); io.note(w ? `You win, in ${g.made[S.me]} turn${g.made[S.me] === 1 ? '' : 's'}!` : `${S.seats[g.winner].name} (${SEAT_NAMES[g.winner]}) wins.`, 5200); }
            for (let s = 0; s < g.n; s++) if (g.out[s] && !S.seats[s].gone) { S.seats[s].gone = true; io.note(`${S.seats[s].name} (${SEAT_NAMES[s]}) has no turn left, and is out.`, 3600); }
          }
          if (S.phase === 'turn' || S.phase === 'pick' || S.phase === 'step' || S.phase === 'build') {
            const seat = g.turn, who = S.seats[seat];
            S.mine = seat === S.me && !session.auto;
            if (seat === S.me && !session.auto) {
              // ---- one's own turn: the cursor goes from square to square; a key chooses — a builder, its step, its storey
              if (S.phase === 'turn') { S.phase = 'pick'; if (!g.at[S.me].includes(S.cursor)) S.cursor = g.at[S.me][0]; if (S.said !== g.count) { S.said = g.count; io.play('tick'); } }
              const turns = turnsOf(g, seat, []);
              const mx = control ? inp.move.x : 0, my = control ? inp.move.y : 0, ax = Math.abs(mx), ay = Math.abs(my), dir = Math.max(ax, ay) < 0.45 ? 0 : ay >= ax ? (my > 0 ? 1 : 2) : mx > 0 ? 4 : 3;
              S.again = Math.max(0, S.again - dt);
              if (!dir) S.held = 0;
              if (dir && (dir !== S.held || S.again <= 0)) {
                S.held = dir; S.again = 0.2;
                // (forward is towards the middle of the board from one's own side; right is to one's right)
                const [sx, sz] = S.side, fx = -sx, fz = -sz, rx = -fz, rz = fx, ux = dir === 1 ? fx : dir === 2 ? -fx : dir === 4 ? rx : -rx, uz = dir === 1 ? fz : dir === 2 ? -fz : dir === 4 ? rz : -rz;
                const nx = (S.cursor % 5) + ux, nz = Math.floor(S.cursor / 5) + uz;
                if (nx >= 0 && nx < 5 && nz >= 0 && nz < 5 && onBoard(nx + 5 * nz)) { S.cursor = nx + 5 * nz; io.play('tick', { volume: 0.25 }); }
              }
              const r = g.at[S.me].indexOf(S.cursor), chosen = control && !!inp.jump;
              if (S.phase === 'pick') {
                S.marks = { pick: g.at[S.me].filter((sq, i) => turns.some((t) => t.r === i)) };
                if (chosen && r >= 0 && turns.some((t) => t.r === r)) { S.sel = r; S.phase = 'step'; io.play('pick'); }
              } else if (S.phase === 'step') {
                const mine = turns.filter((t) => t.r === S.sel);
                S.marks = { step: [...new Set(mine.filter((t) => !t.spring).map((t) => t.to))], spring: [...new Set(mine.filter((t) => t.spring).map((t) => t.to))], pick: g.at[S.me].filter((sq, i) => i !== S.sel && turns.some((t) => t.r === i)) };
                if (chosen) {
                  const win = mine.find((t) => t.to === S.cursor && t.build < 0);
                  if (win) { S.k++; S.last = { from: win.from, to: win.to, b: 0 }; make(win, now); }
                  else if (mine.some((t) => t.to === S.cursor)) { S.to = S.cursor; S.phase = 'build'; S.ghost = { seat: S.me, r: S.sel, sq: S.to }; io.play('pick'); }
                  else if (r >= 0 && r !== S.sel && turns.some((t) => t.r === r)) { S.sel = r; io.play('pick'); }
                }
              } else {
                const mine = turns.filter((t) => t.r === S.sel && t.to === S.to);
                S.marks = { build: mine.map((t) => t.build), [mine[0]?.spring ? 'spring' : 'step']: [S.to] };
                if (chosen) {
                  const t = mine.find((q) => q.build === S.cursor);
                  if (t) { S.k++; S.last = { from: t.from, to: t.to, b: t.build + 1 + (t.spring ? 32 : 0) }; make(t, now); }
                  else if (S.cursor === S.to || S.cursor === g.at[S.me][S.sel]) { S.phase = 'step'; S.ghost = null; S.to = -1; io.play('tick'); } // (the step is taken back)
                }
              }
            } else {
              S.marks = {}; S.ghost = null;
              const mate = who.robot || who.me ? null : mates.find((o) => o.id === who.id);
              if (mate) S.seen[seat] = now;
              // (a player who has not been heard for a while has left the table: a robot plays on for them)
              if (!who.robot && !who.me && !mate && now - S.seen[seat] > 6) { who.robot = true; io.note(`${who.name} has left the table: a robot plays ${SEAT_NAMES[seat]} from here.`, 3600); }
              if (who.robot || (who.me && session.auto)) {
                // (the robot that plays against one alone is careless now and then; one that stands in for a player is not)
                // (…and hardly looks ahead at all against the player that plays by itself, in the checks)
                if (now >= S.thinkAt) { const t = robotTurn(g, who.me || who.id ? 1 : session.auto ? 0 : 0.85); if (t) { if (who.me) { S.k++; S.last = { from: t.from, to: t.to, b: t.build + 1 + (t.spring ? 32 : 0) }; } make(t, now); } }
              } else if (mate && (mate.d[2] | 0) === S.known[seat] + 1) {
                // the turn that player tells: played only if it is one
                const b = mate.d[5] | 0, t = findTurn(g, mate.d[3] | 0, mate.d[4] | 0, (b % 32) - 1);
                if (t) make(t, now);
              }
            }
          }
          if (S.phase === 'done') {
            S.after += dt; S.mine = false; S.marks = {};
            if (!session.over) { session.over = true; session.score = g.winner === S.me ? g.made[S.me] : 0; }
            if (S.after > 5) session.ended = true;
          }
        }
        // ---- where one stands: on the step at one's side of the board, looking at it
        const [sx, sz] = S.side;
        pl.pos.set(L.at.x + sx * 9.6, L.deck + 0.35, L.at.z + sz * 9.6);
        pl.yaw = Math.atan2(-sx, -sz); pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        session.anim = ANIM.idle;
        const names = (s) => `${S.seats[s].name}${S.seats[s].me ? '' : ` (${SEAT_NAMES[s]})`}`;
        session.line = !g ? `${L.name} · the table is made up in ${Math.max(1, Math.ceil(L.grace - real))}…${mates.length ? ` · ${mates.length + 1} here` : ''}`
          : g.winner >= 0 ? `${L.name} · ${g.winner === S.me ? `you win in ${g.made[S.me]} turn${g.made[S.me] === 1 ? '' : 's'}` : `${names(g.winner)} wins`}`
            : g.turn === S.me && !session.auto ? (S.phase === 'pick' ? 'Your turn · choose a builder' : S.phase === 'step' ? `Your turn · step to a square beside it${g.spring[S.me] ? ' — violet: two storeys up, with your spring' : ''}` : S.phase === 'build' ? 'Your turn · now build on a square beside it (choose the builder again to take the step back)' : 'Your turn')
              : `${g.turn === S.me ? 'You are' : `${names(g.turn)} is`} thinking…${g.spring[S.me] ? '' : ' · your spring is spent'}`;
      },
      /** The camera: behind one's own side of the board and above it, the whole board in the picture. */
      camera: (cam) => {
        const tall = cam.aspect < 1, [sx, sz] = S.side, far = tall ? 21 : 17.5, up = tall ? 25 : 16.5;
        cam.position.set(L.at.x + sx * far, L.deck + up, L.at.z + sz * far);
        cam.up.set(0, 1, 0); cam.lookAt(L.at.x - sx * 1.2, L.deck + 1.2, L.at.z - sz * 1.2);
        return tall ? 64 : 46;
      },
      unseen: false,
      /** The game is over (or left): the player is put back before the arch, on the grass. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    session.step(0, player, false);
    this.stage.visible = true;
    this._draw(S, this.clock() / 1000);
    return session;
  }
}
