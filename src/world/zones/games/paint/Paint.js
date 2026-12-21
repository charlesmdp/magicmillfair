// Wet Paint, as it is seen and played: an arch on the grass south-west of The Nuclear Cave where one asks, and — on
// a round deck far out at sea — the yard: a fence, cover laid out anew for every match, a pad in each team's colour.
// One runs on foot, the camera over one's shoulder, and fires where one looks; a ball of paint leaves a splash
// where it lands. Who shares the match is seen where their own page puts them, a ring in their team's colour at
// their feet; the paint-bots that make up the teams walk where the rules say (./rules.js: the same on every page).
// A ball tells the others where it left from and which way; whether it hit is said by the page of who was hit.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS as ROUNDS, gateArch, stakeSign } from '../gates.js';
import { PAINT, TEAMS, matchAt, makeYard, stepWalk, botAt, sees, launch, aimAt, stepBall, botsOf, botInput } from './rules.js';

const P = PAINT, F = PAINT.floor;
// what a piece of cover is painted like, by its look: a rusty barrel, tyres, a cable drum, a tank, a bale, the tower
const LOOKS = [[0.8, 0.3, 0.18], [0.2, 0.21, 0.24], [0.72, 0.56, 0.32], [0.46, 0.6, 0.66], [0.92, 0.76, 0.34], [0.58, 0.6, 0.66]];
const MUZZLE = 1.35; // m above the ground: where a ball leaves from
const SHORT = 20; // s: with less of a match left than that, whoever comes waits for the next

export class Paint {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'paint';
    this.session = null;
    this.best = 0;
    this.app = null; // (given by the extra: the sight is the interface's, the aim the camera's of the walk)
    /** The clock everybody shares (ms): the matches are on it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, g = P.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the grass: the arch, a word about where it leads, three pots of paint
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, P.name.toUpperCase(), 'paintball · two teams, or three', { tone: [0.95, 0.2, 0.6] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'OUT AT SEA');
      TEAMS.forEach((team, k) => { const tx = g.x - rx * (2.4 + k * 0.55), tz = g.z - rz * (2.4 + k * 0.55) + (k % 2) * 0.3, ty = this.data.heightAt(tx, tz); paint.tint(0.7, 0.72, 0.76, 1).cylinder(tx, ty, tz, 0.2, 0.2, 0.36, 10); paint.tint(...team.tone, 1).cylinder(tx, ty + 0.36, tz, 0.18, 0.18, 0.03, 10); });
      this.group.add(parts.toMeshes(mats, { name: 'paint-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.collision.addCircle(g.x - rx * 2.9, g.z - rz * 2.9, 0.7);
      world.scatter?.keepClear?.(g.x, g.z, 3.6);
    }
    // ---- the yard — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'paint-stage';
    stage.visible = false;
    stage.position.set(P.at.x, F, P.at.z); // (everything on it is told in metres from its middle, above its ground)
    {
      const parts = new Parts(), p = parts.get('paint'), R = P.radius;
      // the deck: concrete, a paler round in its middle, legs that go down into the sea
      p.tint(0.5, 0.5, 0.48, 1).cylinder(0, -1.4, 0, R + 1.6, R + 1.6, 1.4, 48);
      p.tint(0.58, 0.58, 0.55, 1).cylinder(0, 0, 0, 12, 12, 0.02, 40);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; p.tint(0.32, 0.3, 0.3, 1).cylinder(Math.cos(a) * (R - 4), -F - 6, Math.sin(a) * (R - 4), 1.1, 1.1, F + 4.7, 10); }
      // the fence: a board to the knee, posts, three rails
      for (let k = 0; k < 48; k++) {
        const a = (k / 48) * Math.PI * 2, b = ((k + 1) / 48) * Math.PI * 2, x0 = Math.cos(a) * R, z0 = Math.sin(a) * R, x1 = Math.cos(b) * R, z1 = Math.sin(b) * R;
        p.tint(0.24, 0.25, 0.28, 1).cylinder(x0, 0, z0, 0.09, 0.09, 3.4, 6);
        p.tint(...(k % 2 ? [0.86, 0.84, 0.78] : [0.3, 0.32, 0.36]), 1).beam(V(x0, 0.3, z0), V(x1, 0.3, z1), 0.08, 0.6);
        for (const y of [1.4, 2.4, 3.35]) p.tint(0.24, 0.25, 0.28, 1).beam(V(x0, y, z0), V(x1, y, z1), 0.05, 0.06);
      }
      stage.add(parts.toMeshes(mats, { name: 'paint-deck' }));
    }
    const pool = (build, n) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), mats.paint, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      stage.add(mesh);
      return mesh;
    };
    // a piece of cover: a drum a metre wide and a metre tall — made as wide and as tall as the piece —, two hoops round it
    this.covers = pool((p) => { p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1, 1, 1, 14); p.tint(0.62, 0.62, 0.62, 1).cylinder(0, 0.2, 0, 1.03, 1.03, 0.07, 14).cylinder(0, 0.72, 0, 1.03, 1.03, 0.07, 14); p.tint(0.8, 0.8, 0.8, 1).cylinder(0, 1, 0, 0.86, 0.86, 0.02, 14); }, 40);
    // a team's pad, a ring at somebody's feet, a ball, a splash on the ground, a splash on cover
    this.pads = pool((p) => { p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1, 1, 0.03, 28); p.tint(1.5, 1.5, 1.5, 1).place(0, 0.03, 0).lathe([[0.86, 0], [0.94, 0], [0.94, 0.03], [0.86, 0.03]], 28).pop(); }, 3);
    this.rings = pool((p) => p.tint(1.5, 1.5, 1.5, 1).lathe([[0.5, 0], [0.64, 0], [0.64, 0.05], [0.5, 0.05], [0.5, 0]], 18), 24);
    this.balls = pool((p) => p.tint(1.3, 1.3, 1.3, 1).lathe([[0.001, -0.1], [0.07, -0.07], [0.1, 0], [0.07, 0.07], [0.001, 0.1]], 8), 80);
    this.puddles = pool((p) => { p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1, 1, 0.015, 9); for (let k = 0; k < 5; k++) { const a = k * 1.9; p.cylinder(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, 0.3, 0.3, 0.015, 6); } }, 200);
    this.blobs = pool((p) => p.tint(1, 1, 1, 1).lathe([[0.001, -0.55], [0.7, -0.4], [1, 0], [0.7, 0.4], [0.001, 0.55]], 8), 160);
    // a paint-bot: a robot as tall as oneself, in its team's paint, its marker before it
    this.bots = pool((p) => {
      p.tint(1, 1, 1, 1).box(-0.36, 0.5, -0.27, 0.36, 1.25, 0.27).box(-0.28, 1.31, -0.25, 0.28, 1.78, 0.25);
      p.tint(0.1, 0.13, 0.18, 1).box(-0.21, 1.44, 0.25, 0.21, 1.66, 0.26);
      p.tint(1.8, 1.7, 1.2, 1).box(-0.15, 1.5, 0.26, -0.05, 1.6, 0.27).box(0.05, 1.5, 0.26, 0.15, 1.6, 0.27);
      p.tint(0.28, 0.28, 0.31, 1).box(-0.3, 0, -0.17, -0.06, 0.5, 0.17).box(0.06, 0, -0.17, 0.3, 0.5, 0.17).box(-0.53, 0.6, -0.1, -0.36, 1.18, 0.1).box(0.36, 0.95, -0.1, 0.5, 1.18, 0.5);
      p.tint(0.16, 0.16, 0.18, 1).box(0.2, 1.02, 0.3, 0.34, 1.16, 0.95).box(0.22, 1.16, 0.4, 0.32, 1.36, 0.56);
    }, 9);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(hits) { this.best = hits || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  nextStart() { return nextStart(this.clock(), P.round, ROUNDS); }

  /** Puts the yard as the session has it: its cover, the pads, the bots, the rings, the balls in flight, the paint that has landed. */
  _draw(S) {
    const m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p;
    const put = (mesh, i, x, y, z, yaw = 0, sx = 1, sy = 1, tone = null) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0, 'YXZ')), sc.set(sx, sy, sx)); mesh.setMatrixAt(i, m); if (tone) mesh.instanceColor.setXYZ(i, tone[0], tone[1], tone[2]); return true; };
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; };
    const y = S.yard;
    if (this._yard !== y) {
      this._yard = y;
      y.covers.forEach((c, i) => put(this.covers, i, c.x, 0, c.z, i * 1.3, c.r, c.h, LOOKS[c.look]));
      flush(this.covers, Math.min(y.covers.length, 40));
      y.bases.forEach((b, k) => put(this.pads, k, b.x, 0.01, b.z, 0, 3.4, 1, TEAMS[k].tone.map((c) => c * 0.75)));
      flush(this.pads, y.teams);
    }
    let n = 0;
    for (const b of S.bots) if (!b.out) { put(this.bots, n, b.x, 0, b.z, b.yaw, 1, 1, TEAMS[b.team].tone); n++; }
    flush(this.bots, Math.min(n, 9));
    n = 0;
    for (const r of S.rings) { if (put(this.rings, n, r.x, 0.02, r.z, 0, 1, 1, TEAMS[r.team].tone.map((c) => c * (r.out ? 0.35 : 1.3)))) n++; }
    flush(this.rings, n);
    n = 0;
    for (const b of S.balls) { if (put(this.balls, n, b.x, b.y, b.z, 0, 1, 1, TEAMS[b.team].tone)) n++; }
    flush(this.balls, n);
    if (S.fresh) {
      // (the paint that has landed is only put again when some more has: a puddle on the ground, a blob on what stood in the way)
      S.fresh = false;
      S.puddles.forEach((s, i) => put(this.puddles, i, s.x, 0.012 + (i % 7) * 0.0012, s.z, s.turn, s.size, 1, TEAMS[s.team].tone));
      flush(this.puddles, Math.min(S.puddles.length, 200));
      S.blobs.forEach((s, i) => put(this.blobs, i, s.x, s.y, s.z, s.turn, s.size, s.size, TEAMS[s.team].tone));
      flush(this.blobs, Math.min(S.blobs.length, 160));
    }
  }

  update() { const s = this.session; this.stage.visible = !!s; if (s) this._draw(s.table); }

  /**
   * A game is asked for: the player is taken to the yard, into the match that is on — or, if it is nearly over, the
   * next. Returns the session — the driver of the player (see src/extras/plug.js): step, camera, line, over
   * (`score`: one's hits in the match), ended, drop, close, auto, tell.
   */
  open(player, io) {
    const back = this.gate, hud = this.app?.hud, rig = this.app?.rig, presence = this.app?.presence, engine = this.app?.engine, input = this.app?.input;
    const now = () => this.clock() / 1000;
    const first = matchAt(now());
    // (one aims with the mouse: it is held while one plays — if the browser allows it now —, and given back after)
    const held = !!input && !input.isTouch && !input.locked;
    if (held) input.requestLock?.();
    // (the match one plays: the one that is on, unless little of it is left — then the next)
    const mine = first.playing && first.left > SHORT ? first.n : first.n + 1;
    const S = {
      n: mine, yard: makeYard(mine), team: -1, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, out: 0, shield: 0, hits: 0, botHits: 0, outs: [0, 0, 0], lastHit: 0, ready: 0, next: 1 + Math.floor(Math.random() * 9e5),
      balls: [], puddles: [], blobs: [], fresh: true, bots: [], rings: [], botOut: new Map(), botAim: new Map(), memo: new Map(), mineIds: new Map(), counted: new Set(), phase: 'wait', after: 0, cam: null, picked: -1, scores: [0, 0, 0], arrived: now(), heard: 0,
    };
    const say = (text, ms = 3200) => io.note(text, ms);
    /** Those who share one's match, with what their pages tell (see `tell`): [{ id, name, x, z (from the middle of the yard), team, out, d }]. */
    const others = () => (this.crowd?.of() || []).filter((m) => Array.isArray(m.d) && m.d[0] > 0 && (m.d[0] - 1) >> 4 === S.n % 4096 && (m.d[0] - 1) % 8 < S.yard.teams).map((m) => ({ id: m.id, name: m.peer.name, x: m.peer.x - P.at.x, z: m.peer.z - P.at.z, team: (m.d[0] - 1) % 8, out: !!(((m.d[0] - 1) >> 3) & 1), d: m.d }));
    /** The team with the fewest players (the lowest of them), among those of this match. */
    const fewest = (mates) => { const count = Array.from({ length: S.yard.teams }, (_, k) => mates.filter((m) => m.team === k).length); return count.indexOf(Math.min(...count)); };
    const home = (slot = Math.floor(Math.random() * P.size)) => { const [x, z] = S.yard.spots[S.team][slot]; S.x = x; S.z = z; S.vx = 0; S.vz = 0; S.yaw = Math.atan2(-x, -z); if (rig) rig.yaw = S.yaw + Math.PI; };
    // (one comes in looking level, across the yard — not down at one's feet, as the camera of the walk does)
    const join = (team) => { S.team = team; home(); if (rig) rig.pitch = -0.07; say(`You play for the ${TEAMS[team].name}s.`, 3600); };
    const splash = (end, team) => {
      const size = 0.22 + Math.random() * 0.2, turn = Math.random() * 6.28;
      if (end.what === 'ground') { if (S.puddles.length >= 200) S.puddles.shift(); S.puddles.push({ x: end.x, z: end.z, size: size * 1.6, turn, team }); }
      else if (end.what === 'cover' || end.what === 'fence') { if (S.blobs.length >= 160) S.blobs.shift(); S.blobs.push({ x: end.x, y: end.y, z: end.z, size, turn, team }); }
      S.fresh = true;
    };
    /** A ball of one's own leaves, the way one looks — and the others are told where from and which way. */
    const fire = (dir, t0) => {
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), r2 = (n) => Math.round(n * 100) / 100;
      // (told to the hundredth, as the relay carries it: one's own page flies the very ball the others fly)
      const from = [r2(S.x + fx * 0.6 + fz * 0.3), MUZZLE, r2(S.z + fz * 0.6 - fx * 0.3)], l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = dir.map((c) => r2((c / l) * 100));
      const id = S.next++;
      S.balls.push({ ...launch(from, d, S.team, id), own: true });
      S.mineIds.set(id, t0);
      S.ready = t0 + P.ball.every;
      presence?.sendThing?.(P.kind, S.n, [id, from[0], from[1], from[2], d[0], d[1], d[2], S.team]);
      io.play('pick', { volume: 0.25 });
    };
    // what the others' pages send: a ball (where from, which way, whose), or a bot that one of them has painted
    const onThing = (e) => {
      if (e.kind !== P.kind || e.run !== S.n || !Array.isArray(e.d)) return;
      const d = e.d;
      if (d[0] === -2 && d.length >= 3) { S.botOut.set(d[1] | 0, d[2]); return; }
      if (d.length < 8 || !(d[0] > 0) || !(d[7] >= 0 && d[7] < S.yard.teams) || S.balls.length > 70) return;
      S.balls.push({ ...launch([d[1], d[2], d[3]], [d[4], d[5], d[6]], d[7] | 0, d[0]), by: e.id });
      S.heard++;
    };
    presence?.on?.('thing', onThing);
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start: this.nextStart(), riding: false, anim: ANIM.idle, state: S, table: S, auto: false, unseen: false,
      instance: 0, // (the yard is one place: whoever is there is seen)
      // what the others are told of this page: [1 + one's team (+ 8 while one is out, + 16 times the number of one's
      // match), one's hits — those on players, a thousand for each on a bot —, how many times each team has painted
      // one (three numbers), the ball that last did]
      tell: () => (S.team < 0 ? [0, 0, 0, 0, 0, 0] : [1 + S.team + (S.out > now() ? 8 : 0) + 16 * (S.n % 4096), S.hits + 1000 * S.botHits, S.outs[0], S.outs[1], S.outs[2], S.lastHit]),
      step: (dt, pl, control) => {
        const inp = pl.input, t0 = now(), match = matchAt(t0), mates = others(), yard = S.yard;
        const t = t0 - S.n * P.round; // (s into one's own match: negative while one waits for it)
        // ---- the match one waits for begins; the one one plays ends
        if (S.phase === 'wait') {
          // (one hears who is there only once one is in the yard: a moment is given for that before a team is taken)
          if (S.team < 0 && (session.auto || t0 - S.arrived > 1.6)) join(fewest(mates));
          if (S.team < 0) { S.x = 0; S.z = 26; }
          // (before a match one may stand on another colour, and play for it)
          for (let k = 0; k < yard.teams; k++) if (k !== S.team && Math.hypot(S.x - yard.bases[k].x, S.z - yard.bases[k].z) < 3.2) { S.team = k; S.picked = k; say(`You play for the ${TEAMS[k].name}s.`, 2600); io.play('pick'); }
          if (t >= 0 && S.team >= 0) { S.phase = 'play'; if (first.n !== S.n || t < 2) home(); S.shield = t0 + P.shield; io.play('bell', { volume: 0.5 }); say(`${yard.teams === 2 ? 'Two teams' : 'Three teams'}: paint the others! ${Math.round(P.play - Math.max(0, t))} s.`, 4200); }
        } else if (S.phase === 'play' && t >= P.play) {
          S.phase = 'over';
          const best = Math.max(...S.scores.slice(0, yard.teams)), won = S.scores.filter((s, k) => k < yard.teams && s === best).length === 1 ? S.scores.indexOf(best) : -1, own = S.hits + S.botHits;
          io.play(won === S.team ? 'bell' : 'tick');
          say(`${won < 0 ? 'A draw' : `The ${TEAMS[won].name}s win`}: ${S.scores.slice(0, yard.teams).map((s, k) => `${TEAMS[k].name} ${s}`).join(' · ')}. You painted ${own}.`, 8000);
        }
        // ---- on foot: the way one looks is the way one faces; out, one does not move
        const live = S.phase !== 'over' && !(S.out > t0);
        if (S.out && S.out <= t0 && S.phase === 'play') { S.out = 0; home(); S.shield = t0 + P.shield; }
        let mx = 0, mz = 0, aim = null;
        if (rig) S.yaw = rig.yaw + Math.PI;
        const foes = S.bots.filter((b) => b.team !== S.team && !b.out);
        if (session.auto && S.phase === 'play') { const want = botInput(yard, { x: S.x, z: S.z, team: S.team }, [...foes, ...mates.filter((m) => m.team !== S.team && !m.out)], t0); mx = want.mx; mz = want.mz; aim = want.aim; if (aim) { S.yaw = Math.atan2(aim[0] - S.x, aim[2] - S.z); if (rig) rig.yaw = S.yaw + Math.PI; } }
        else if (control) { const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw); mx = fx * inp.move.y - fz * inp.move.x; mz = fz * inp.move.y + fx * inp.move.x; }
        if (live) stepWalk(S, dt, mx, mz, yard); else { S.vx = 0; S.vz = 0; }
        // ---- a ball of one's own: where the sight is, a little above for the fall
        const clicks = inp.consumeClicks?.() || 0, pull = session.auto ? !!aim : control && (inp.isTouch ? inp.jump : clicks > 0 || inp.pointer?.down || inp.jump);
        if (pull && live && S.phase === 'play' && t0 >= S.ready) {
          if (session.auto) fire(aimAt([S.x, MUZZLE, S.z], aim), t0);
          else if (S.cam) { const c = S.cam, far = 22, drop = 0.5 * P.ball.gravity * (far / P.ball.speed) ** 2, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw); fire([c.x + c.dx * far - (S.x + fx * 0.6 + fz * 0.3), c.y + c.dy * far + drop - MUZZLE, c.z + c.dz * far - (S.z + fz * 0.6 - fx * 0.3)], t0); }
        }
        // ---- the bots of this match: where the rules put them; out for a while when painted; they fire at who they see
        S.bots.length = 0;
        if (S.phase !== 'wait') {
          for (let k = 0; k < yard.teams; k++) {
            const humans = mates.filter((m) => m.team === k).length + (S.team === k ? 1 : 0);
            for (let b = 0; b < botsOf(humans); b++) {
              const key = k * 8 + b, at = botAt(yard, k, b, Math.max(0, t)), bot = { ...at, team: k, key, out: S.botOut.get(key) > t };
              if (S.bots.length >= 9) break;
              if (!bot.out && k !== S.team && live && S.phase === 'play') {
                const d = Math.hypot(S.x - bot.x, S.z - bot.z), a = S.botAim.get(key) || { since: 0, next: 0 };
                if (d < P.bot.sight && sees(yard, bot.x, bot.z, S.x, S.z)) {
                  bot.yaw = Math.atan2(S.x - bot.x, S.z - bot.z);
                  if (!a.since) { a.since = t0; a.next = t0 + 0.7 + Math.random() * 0.6; }
                  if (t0 >= a.next) {
                    // (it aims at one's chest, not quite well — and not at all at where one will be)
                    a.next = t0 + P.bot.every * (0.75 + Math.random() * 0.5);
                    const from = [bot.x + Math.sin(bot.yaw) * 0.7, MUZZLE, bot.z + Math.cos(bot.yaw) * 0.7], dir = aimAt(from, [S.x, P.chest, S.z]), l = Math.hypot(dir[0], dir[2]), off = (Math.random() - 0.5) * 2 * P.bot.miss * 1.7;
                    S.balls.push({ ...launch(from, [dir[0] + (-dir[2] / l) * off * l, dir[1] + (Math.random() - 0.5) * P.bot.miss * l, dir[2] + (dir[0] / l) * off * l], k, 0), bot: true });
                  }
                } else a.since = 0;
                S.botAim.set(key, a);
              }
              S.bots.push(bot);
            }
          }
        }
        // ---- the balls in flight: each ends where it lands — on the ground, on cover, on the fence, on somebody
        const me = live && t0 >= S.shield ? [{ x: S.x, z: S.z, key: 'me' }] : [];
        for (let i = S.balls.length - 1; i >= 0; i--) {
          const b = S.balls[i];
          // (who a ball may end on: of one's own, the bots and the players of the other teams; of another's, oneself — if it is not one's own team's)
          const bodies = b.own ? [...foes.map((f) => ({ x: f.x, z: f.z, key: `b${f.key}` })), ...mates.filter((m) => m.team !== S.team && !m.out).map((m) => ({ x: m.x, z: m.z, key: `p${m.id}` }))] : b.team !== S.team ? me : [];
          const end = stepBall(b, dt, yard, bodies);
          if (!end) continue;
          S.balls.splice(i, 1);
          splash(end, b.team);
          if (end.what !== 'body') continue;
          if (end.who === 'me') {
            // (one's own page says that one is hit — and by which ball, so that whoever fired it counts it)
            S.out = t0 + P.out; S.outs[b.team]++; if (!b.bot) S.lastHit = b.id;
            const by = b.bot ? `a ${TEAMS[b.team].name} bot` : mates.find((m) => m.id === b.by)?.name || `the ${TEAMS[b.team].name}s`;
            io.play('hit', { volume: 0.7 }); say(`Painted by ${by}! Back at your base in ${P.out} s.`, 3600);
          } else if (end.who[0] === 'b') {
            // (a bot one has painted oneself: said to the others, so that it is out on their pages too)
            const key = Number(end.who.slice(1));
            S.botHits++; S.botOut.set(key, t + P.out);
            presence?.sendThing?.(P.kind, S.n, [-2, key, Math.round((t + P.out) * 100) / 100]);
            io.play('whack', { volume: 0.5 });
          }
        }
        // ---- what the others tell: who was hit by a ball of one's own; what each team has painted
        for (const m of mates) {
          S.memo.set(m.id, m);
          const ball = m.d[5] | 0;
          if (ball > 0 && S.mineIds.has(ball) && !S.counted.has(`${m.id}:${ball}`)) { S.counted.add(`${m.id}:${ball}`); S.hits++; io.play('whack', { volume: 0.6 }); say(`You painted ${m.name}!`, 2600); }
        }
        if (S.phase !== 'over') {
          // (a team's count: every time somebody of another team was painted by it, and every bot its players painted)
          const all = [...S.memo.values(), { team: S.team, d: session.tell() }];
          for (let k = 0; k < 3; k++) S.scores[k] = all.reduce((sum, m) => sum + (m.team !== k ? m.d[2 + k] | 0 : Math.floor((m.d[1] | 0) / 1000)), 0);
        }
        S.rings.length = 0;
        if (S.team >= 0) S.rings.push({ x: S.x, z: S.z, team: S.team, out: S.out > t0 });
        for (const m of mates) if (m.team < yard.teams) S.rings.push({ x: m.x, z: m.z, team: m.team, out: m.out });
        // ---- one's robot, where the walk has it
        pl.pos.set(P.at.x + S.x, F, P.at.z + S.z); pl.yaw = S.yaw; pl.pitch = 0; pl.roll = 0; pl.speed = Math.hypot(S.vx, S.vz); pl.grounded = true;
        session.anim = S.out > t0 ? ANIM.dead : pl.speed > 0.4 ? ANIM.run : ANIM.idle;
        if (hud && engine) { if (live && S.phase === 'play' && !session.auto) hud.setSight(engine.width / 2, engine.height / 2); else hud.setSight(null); }
        if (S.phase === 'over') { S.after += dt; if (!session.over) { session.over = true; session.score = S.hits + S.botHits; } if (S.after > 9) session.ended = true; }
        // ---- the line of the run
        const count = S.scores.slice(0, yard.teams).map((s, k) => `${TEAMS[k].name} ${s}`).join(' · '), own = S.hits + S.botHits;
        session.line = S.team < 0 ? `${P.name} · looking who is there…` : S.phase === 'wait' ? `${P.name} · ${yard.teams === 2 ? 'two teams' : 'three teams'} · you play for the ${TEAMS[Math.max(0, S.team)].name}s — stand on another colour to change · the match begins in ${Math.max(1, Math.ceil(-t))} s`
          : S.phase === 'over' ? `${P.name} · ${count} · you painted ${own}`
            : `${P.name} · ${count} · you (${TEAMS[S.team].name}): ${own} · ${S.out > t0 ? `out — back in ${Math.max(1, Math.ceil(S.out - t0))}` : `${Math.floor(Math.max(0, P.play - t) / 60)}:${String(Math.floor(Math.max(0, P.play - t) % 60)).padStart(2, '0')} left`}`;
        // (a match one came into while it was on, and that the clock says is long over: nothing is left to wait for)
        if (match.n > S.n + 1) session.ended = true;
      },
      /** The camera: over one's shoulder, looking the way one aims; nearer when cover stands behind one. */
      camera: (cam) => {
        const yaw = rig ? rig.yaw : S.yaw + Math.PI, pitch = clamp(rig ? rig.pitch : -0.2, -0.95, 0.45), cp = Math.cos(pitch), sp = Math.sin(pitch);
        // (from one's shoulder to the camera, as the camera of the walk has it)
        const dx = Math.sin(yaw) * cp, dy = -sp, dz = Math.cos(yaw) * cp, side = 0.55, fx = S.x + Math.cos(yaw) * -side, fz = S.z - Math.sin(yaw) * -side, fy = 1.6;
        let dist = cam.aspect < 1 ? 4.6 : 3.7;
        // (a piece of cover, or the fence, behind one: the camera comes in front of it)
        for (let s = 0.5; s <= dist; s += 0.25) {
          const px = fx + dx * s, py = fy + dy * s, pz = fz + dz * s;
          if (Math.hypot(px, pz) > P.radius - 0.4 || S.yard.covers.some((c) => py < c.h + 0.3 && Math.hypot(px - c.x, pz - c.z) < c.r + 0.25)) { dist = Math.max(0.5, s - 0.3); break; }
        }
        const cx = fx + dx * dist, cy = Math.max(0.35, fy + dy * dist), cz = fz + dz * dist;
        cam.position.set(P.at.x + cx, F + cy, P.at.z + cz);
        cam.up.set(0, 1, 0); cam.lookAt(P.at.x + cx - dx * 10, F + cy - dy * 10, P.at.z + cz - dz * 10);
        S.cam = { x: cx, y: cy, z: cz, dx: -dx, dy: -dy, dz: -dz };
        return cam.aspect < 1 ? 66 : 58;
      },
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { presence?.off?.('thing', onThing); hud?.setSight?.(null); if (held && input.locked) input.exitLock?.(); if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    this._yard = null;
    session.step(0, player, false);
    this.stage.visible = true;
    return session;
  }
}
