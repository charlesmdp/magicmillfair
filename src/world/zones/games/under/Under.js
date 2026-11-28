// Still Humming: what is seen of it in the world, and how it is played. By the valley path, on the bank across
// from the relic shelter door, stands the old red headframe of Service Lift No. 3 on a concrete collar; its cage
// takes one's robot down (§14 of the spec). The cave itself is played on a screen laid over the game (overlay.js),
// drawn by draw.js from the rules (rules.js); the robot is held meanwhile in the shaft, three metres under the
// cage, unseen. What the others are told of it, a few times a second, is the strip of samples (wire.js).
//
// game.build() · game.gate · game.near(x, z) · game.update(dt, time, cam) · game.open(player, io) → the session
// (the shape of src/extras/plug.js).
import * as THREE from 'three';
import { Parts, MeshBuilder } from '../../../props/MeshBuilder.js';
import { LAYER } from '../../../../render/Shadows.js';
import { canvasBoard } from '../Boards.js';
import { ANIM } from '../../../../player/Character.js';
import { worldClock } from '../gates.js';
import { ROOMS, ROOM_PX, originOf, newRun, advance, use, stripOf, bitsOf, gearOf, foundOf, saveOf, readSave, SAVE_KEY, routeBot, POSE, GEAR, UNDER, TOTALS } from './rules.js';
import { tellOf } from './wire.js';
import { drawScene, drawMap, drawSkyline, text, bubble, ability, INK } from './draw.js';
import { Overlay } from './overlay.js';
import { TITLE, LINE, REGIONS, ABILITIES, PAGES, SIGNS, TINS, BULBS, COGS, GATE_LINES, WORDS, KEYS } from './rooms.js';
import { GAMES } from '../../../../extras/mates.js';

/** Where it stands (§14): the cage's middle on the bank south of the valley path; one goes in heading south. */
export const LIFT = { x: -47, z: -17, pad: 4.5, cage: 2.4, shaft: 3 };

const W = ROOM_PX.w, H = ROOM_PX.h;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export class Under {
  constructor(app) {
    this.app = app;
    this.world = app.world;
    this.group = new THREE.Group();
    this.group.name = 'under';
    this.session = null;
    this.below = 0; // how many are down there, as far as this browser knows (oneself included): the lamp, the wheel
  }

  // ----------------------------------------------------------------------------------------------- the gate
  build() {
    const { world } = this, data = world.data, mats = world.materials, L = LIFT, half = L.pad / 2;
    // the collar: levelled into the foot of the bank at the cage's own ground — its back goes into the bank, held
    // by a low wall behind the cage —, a few steps down to the path in front
    let low = 1e9;
    for (let x = -half; x <= half; x += 0.5) for (let z = -half; z <= half; z += 0.5) low = Math.min(low, data.heightAt(L.x + x, L.z + z));
    const padY = (this.padY = data.heightAt(L.x, L.z) + 0.05), front = L.z - half;
    const run = 0.34, ground = (z) => data.heightAt(L.x, z);
    let steps = 1;
    while (steps < 12 && padY - ground(front - steps * run) > (steps + 0.5) * 0.24) steps++;
    const foot = ground(front - steps * run), rise = (padY - foot) / steps;
    this.stairs = { x0: L.x - 1.0, x1: L.x + 1.0, z0: front - (steps - 1) * run, z1: front, y0: foot, y1: padY, n: steps, rise, run };
    this.gate = { x: L.x, y: padY, z: front + 0.55, yaw: 0 };
    const parts = new Parts(), matte = parts.get('matte'), paint = parts.get('paint'), wood = parts.get('woodDark'), glow = parts.get('glow');
    matte.tint(0.55, 0.53, 0.5, 1).box(L.x - half, low - 0.6, L.z - half, L.x + half, padY - 0.1, L.z + half);
    matte.tint(0.74, 0.72, 0.67, 1).box(L.x - half - 0.05, padY - 0.1, L.z - half - 0.05, L.x + half + 0.05, padY, L.z + half + 0.05);
    for (let i = 1; i < steps; i++) { // (each step a block, its tread lighter than its riser)
      const top = padY - rise * i, zFar = front - i * run, zNear = front - (i - 1) * run;
      matte.tint(0.5, 0.48, 0.45, 1).box(L.x - 1.0, Math.min(foot, low) - 0.4, zFar, L.x + 1.0, top - 0.05, zNear);
      matte.tint(0.74, 0.72, 0.67, 1).box(L.x - 1.0, top - 0.05, zFar, L.x + 1.0, top, zNear);
    }
    for (const s of [-1, 1]) { // (a rail each side of the steps)
      const z0 = this.stairs.z0 + 0.08;
      paint.tint(0.18, 0.18, 0.2, 1).beam(V(L.x + s * 1.05, foot + rise + 0.9, z0), V(L.x + s * 1.05, padY + 0.9, front), 0.05, 0.05);
      for (const t of [0, 1]) { const z = z0 + (front - z0) * t, y = foot + rise + (padY - foot - rise) * t; paint.tint(0.18, 0.18, 0.2, 1).box(L.x + s * 1.05 - 0.03, y - 0.3, z - 0.03, L.x + s * 1.05 + 0.03, y + 0.9, z + 0.03); }
    }
    // (the wall that holds the bank back, behind the cage and along its sides where the bank stands over the collar)
    for (let x = -half; x < half - 1e-6; x += 0.5) { const top = Math.max(padY + 0.35, data.heightAt(L.x + x + 0.25, L.z + 1.45) + 0.18); matte.tint(0.6, 0.58, 0.54, 1).box(L.x + x, padY - 0.1, L.z + 1.3, L.x + x + 0.5, top, L.z + 1.6); }
    for (const s of [-1, 1]) for (let z = -0.2; z < 1.3; z += 0.5) { const h = data.heightAt(L.x + s * (half - 0.15), L.z + z + 0.25); if (h > padY + 0.05) matte.tint(0.6, 0.58, 0.54, 1).box(L.x + s * half - (s > 0 ? 0.3 : 0), padY - 0.1, L.z + z, L.x + s * half + (s > 0 ? 0 : 0.3), h + 0.15, L.z + z + 0.5); }
    // the shaft: a black square inside the cage's footprint (no hole in the ground), a grille round the gap
    const c = L.cage / 2;
    matte.tint(0.01, 0.01, 0.012, 1).box(L.x - c + 0.05, padY + 0.02, L.z - c + 0.05, L.x + c - 0.05, padY + 0.04, L.z + c - 0.05);
    for (let k = -c - 0.25; k <= c + 0.25 + 1e-6; k += 0.25) { paint.tint(0.25, 0.25, 0.27, 1).box(L.x + k - 0.015, padY, L.z - c - 0.3, L.x + k + 0.015, padY + 0.05, L.z + c + 0.3); }
    // the headframe: two A-frames of riveted girders, fair red with cream bands, 8 m tall, the sheave wheel on top
    const red = [0.78, 0.2, 0.17], cream = [1.25, 1.12, 0.9], legs = [];
    for (const z of [L.z - 1.45, L.z + 1.45]) for (const s of [-1, 1]) legs.push([V(L.x + s * 2.05, padY, z), V(L.x + s * 0.28, padY + 7.85, z)]);
    for (const [a, b] of legs) {
      const n = 8;
      for (let i = 0; i < n; i++) { const p0 = a.clone().lerp(b, i / n), p1 = a.clone().lerp(b, (i + 1) / n); paint.tint(...(i % 3 === 2 ? cream : red), 1).beam(p0, p1, 0.2, 0.2); }
      for (let i = 1; i < 10; i++) { const p = a.clone().lerp(b, i / 10); glow.tint(2.6, 2.1, 1.2, 1).box(p.x - 0.05, p.y - 0.05, p.z - 0.16, p.x + 0.05, p.y + 0.05, p.z - 0.1); }
    }
    for (const z of [L.z - 1.45, L.z + 1.45]) for (const t of [0.32, 0.6, 0.86]) { const xl = L.x - 2.05 + (2.05 - 0.28) * t, y = padY + 7.85 * t; paint.tint(...red, 1).beam(V(xl, y, z), V(2 * L.x - xl, y, z), 0.12, 0.14); }
    for (const s of [-1, 1]) for (const t of [0.3, 0.62]) { const x = L.x + s * (2.05 - (2.05 - 0.28) * t), y = padY + 7.85 * t; paint.tint(...red, 1).beam(V(x, y, L.z - 1.45), V(x, y + 1.6, L.z + 1.45), 0.08, 0.08); }
    paint.tint(0.3, 0.3, 0.32, 1).beam(V(L.x, padY + 8.05, L.z - 1.6), V(L.x, padY + 8.05, L.z + 1.6), 0.14, 0.14); // the axle
    // the cage: cream bars, a plank roof, a brass scissor gate on its north face, a lever inside
    const bars = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 0.2); for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; paint.tint(...cream, 1).box(x - 0.025, padY, z - 0.025, x + 0.025, padY + 2.6, z + 0.025); } };
    bars(L.x - c, L.z + c, L.x + c, L.z + c); bars(L.x - c, L.z - c, L.x - c, L.z + c); bars(L.x + c, L.z - c, L.x + c, L.z + c);
    for (const y of [0.05, 1.1, 2.55]) for (const [x0, z0, x1, z1] of [[-c, -c, c, -c], [-c, c, c, c], [-c, -c, -c, c], [c, -c, c, c]]) paint.tint(...cream, 1).box(L.x + Math.min(x0, x1) - 0.04, padY + y, L.z + Math.min(z0, z1) - 0.04, L.x + Math.max(x0, x1) + 0.04, padY + y + 0.07, L.z + Math.max(z0, z1) + 0.04);
    for (let i = 0; i < 6; i++) { const x0 = L.x - c + (i * L.cage) / 6, x1 = x0 + L.cage / 6; paint.tint(1.6, 1.15, 0.35, 1).beam(V(x0, padY + 0.1, L.z - c - 0.04), V(x1, padY + 2.5, L.z - c - 0.04), 0.03, 0.03).beam(V(x1, padY + 0.1, L.z - c - 0.04), V(x0, padY + 2.5, L.z - c - 0.04), 0.03, 0.03); }
    for (let i = 0; i < 8; i++) { const z0 = L.z - c + (i * L.cage) / 8; wood.tint(0.75 + 0.1 * (i % 2), 0.55, 0.35, 1).box(L.x - c - 0.08, padY + 2.62, z0 + 0.01, L.x + c + 0.08, padY + 2.72, z0 + L.cage / 8 - 0.01); }
    paint.tint(0.3, 0.3, 0.32, 1).box(L.x + 0.7, padY, L.z + 0.6, L.x + 0.82, padY + 1.0, L.z + 0.72); paint.tint(1.0, 0.25, 0.2, 1).box(L.x + 0.66, padY + 0.98, L.z + 0.56, L.x + 0.86, padY + 1.1, L.z + 0.76);
    const mesh = parts.toMeshes(mats, { name: 'under-lift', layers: [LAYER.STATIC_CASTER] });
    this.group.add(mesh);
    // the sheave wheel (it turns while anybody is down there), its cable down to the cage and over to the winch
    const wb = new MeshBuilder(), R = 1.1;
    for (let i = 0; i < 24; i++) { const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2; wb.tint(1.7, 1.25, 0.3, 1).beam(V(Math.cos(a0) * R, Math.sin(a0) * R, 0), V(Math.cos(a1) * R, Math.sin(a1) * R, 0), 0.1, 0.12); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; wb.tint(1.5, 1.1, 0.25, 1).beam(V(0, 0, 0), V(Math.cos(a) * R, Math.sin(a) * R, 0), 0.05, 0.05); }
    wb.tint(0.3, 0.3, 0.32, 1).box(-0.14, -0.14, -0.12, 0.14, 0.14, 0.12);
    this.wheel = new THREE.Mesh(wb.build(), mats.paint);
    this.wheel.name = 'under-wheel';
    this.wheel.position.set(L.x, padY + 8.05, L.z);
    this.group.add(this.wheel);
    const cable = new MeshBuilder();
    cable.tint(0.12, 0.12, 0.13, 1).beam(V(L.x - R, padY + 8.05, L.z), V(L.x - R + 0.02, padY + 2.72, L.z), 0.035, 0.035);
    cable.tint(0.12, 0.12, 0.13, 1).beam(V(L.x + 0.05, padY + 8.05 + R, L.z), V(-43.5, data.heightAt(-43.5, -14) + 2.2, -14), 0.035, 0.035);
    const cm = new THREE.Mesh(cable.build(), mats.paint); cm.name = 'under-cable'; this.group.add(cm);
    // the lamp on the cage's roof: red while anybody is below, warm white otherwise
    this.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.4, 1.0), toneMapped: false }));
    this.lamp.name = 'under-lamp'; this.lamp.position.set(L.x, padY + 2.88, L.z); this.group.add(this.lamp);
    // the sign across the headframe at 4.5 m, read from both sides
    const sign = canvasBoard(1024, 220, (ctx, w, h) => {
      ctx.fillStyle = '#c8322b'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#efe2c0'; ctx.lineWidth = 10; ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = "900 96px Georgia, 'Times New Roman', serif"; ctx.fillText(TITLE.toUpperCase(), w / 2, 88, w - 60);
      ctx.fillStyle = '#ffd76a'; ctx.font = 'italic 600 44px Georgia, serif'; ctx.fillText(LINE, w / 2, 168, w - 80);
    }, 3.3, 0.71, { both: true });
    sign.mesh.position.set(L.x, padY + 4.5, L.z - 1.6); sign.mesh.rotation.y = Math.PI; sign.mesh.name = 'under-sign';
    this.group.add(sign.mesh);
    // (what one walks on and into: the collar and its steps; the cage; the collar's sides from below)
    const col = world.collision, S = this.stairs;
    col.addPlatform({ clearance: 1.25, heightAt: (x, z) => {
      if (Math.abs(x - L.x) <= half && Math.abs(z - L.z) <= half) return padY;
      if (x >= S.x0 && x <= S.x1 && z >= S.z0 - S.run && z < S.z1) return S.y1 - S.rise * Math.min(S.n - 1, Math.max(1, Math.ceil((S.z1 - z) / S.run - 1e-9)));
      return null;
    } });
    col.addBox(L.x, L.z, c + 0.05, c + 0.05, 0, padY - 1, padY + 2.8);
    for (const [x, z, hw, hl] of [[L.x - half + 0.15, L.z, 0.15, half], [L.x + half - 0.15, L.z, 0.15, half], [L.x, L.z + half - 0.15, half, 0.15], [L.x - 1.6, front + 0.15, 0.6, 0.15], [L.x + 1.6, front + 0.15, 0.6, 0.15]]) col.addBox(x, z, hw, hl, 0, -1e9, padY - 0.5);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest() { /* the board of the cave is its own (step 8 of the spec) */ }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 2.5 * 2.5; }

  /** Every frame: the wheel turns while anybody is down there; the lamp on the cage is red then. */
  update(dt = 0) {
    const busy = this.session ? 1 : this.below;
    if (busy) this.wheel.rotation.z -= dt * 0.6;
    const want = busy ? 'red' : 'white';
    if (this._lamp !== want) { this._lamp = want; this.lamp.material.color.setRGB(...(busy ? [2.2, 0.25, 0.15] : [1.6, 1.4, 1.0])); }
  }

  // ---------------------------------------------------------------------------------------------- the session
  /** The robot is taken down: the cave's screen opens on one's own cave, where one left it. io: { play, note }. */
  open(player, io) {
    const app = this.app, L = LIFT, ov = (this.overlay ||= new Overlay(app));
    let stored = null;
    try { stored = localStorage.getItem(SAVE_KEY); } catch { /* no storage: it plays all the same, and keeps nothing */ }
    const today = new Date().toISOString().slice(0, 10), { save, ok } = readSave(stored, today);
    const run = newRun(save, worldClock() / 1000);
    const touch = ov.touch;
    let bot = null, lastSave = 0, leaving = false;
    const said = { room: 0, first: run.first, region: null, regionAt: 0, gate: null, gateAt: 0, took: null, tookAt: 0, card: null };
    const view = { room: run.room, from: -1, at: -1, dx: 0, dy: 0 };
    const write = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveOf(run))); } catch { /* no storage */ } };
    const onHide = () => write();
    addEventListener('pagehide', onHide);
    ov.open('play', touch ? '' : KEYS.hint);
    if (!ok) io.note(WORDS.lost, 5000);
    if (run.first) { ov.card({ kind: 'SERVICE LIFT No. 3', text: WORDS.arrive.replace(/^SERVICE LIFT No\. 3\. /, ''), dark: true }, 6500); said.room = performance.now() + 1000; }
    else said.room = performance.now();
    try { if (touch && innerHeight > innerWidth && !localStorage.getItem('mmf.under.sideways')) { localStorage.setItem('mmf.under.sideways', '1'); io.note(WORDS.sideways, 4500); } } catch { /* no storage */ }
    const lineOf = (e) => {
      if (e.kind === 't') return TINS[e.nth % TINS.length];
      if (e.kind === 'b') return BULBS[e.nth % BULBS.length];
      if (e.kind === 'g') return COGS[e.nth % COGS.length];
      return '';
    };
    const on = touch ? '▲ or JUMP: go on' : '↑ or Space: go on';
    const handle = (e) => {
      if (e.type === 'save') { const t = performance.now(); if (t - lastSave > 400) { lastSave = t; write(); } }
      else if (e.type === 'room') { said.room = performance.now(); said.first = !!e.first; if (e.region) { said.region = e.region; said.regionAt = performance.now(); } }
      else if (e.type === 'gate') { said.gate = GATE_LINES[e.line]; said.gateAt = performance.now(); }
      else if (e.type === 'hurt') io.play(e.kind === 1 ? 'splash' : 'fail', { volume: 0.45 });
      else if (e.type === 'sign') { said.card = 'read'; ov.card({ kind: 'A SIGN', text: SIGNS[e.room] || '', foot: on }); }
      else if (e.type === 'take') {
        said.took = e.kind; said.tookAt = performance.now();
        if (e.kind >= '1' && e.kind <= '8') {
          const A = ABILITIES[+e.kind];
          said.card = 'ability';
          ov.card({ kind: `YOU FOUND THE ${A.name}`, text: A.card, foot: touch ? A.tap : A.how, dark: true }, 6500);
          io.play('victory');
        } else if (e.kind === 'p') {
          const page = PAGES.find((q) => q.at === ROOMS[e.thing.room].id && q.c === e.thing.c && q.r === e.thing.r);
          said.card = 'read';
          ov.card({ kind: page ? page.kind : 'A PAGE', text: page ? page.line : '', foot: on });
          io.play('pick');
        } else { ov.line(lineOf(e), 2400); io.play('pick', { volume: 0.7 }); }
      }
    };
    // (✕ and the ladder out of A1: the session is over — plug lets the robot go; E and Esc: plug's own way out.
    // Either way everything found is kept. The score told on leaving is step 8 of the spec.)
    const leaveNow = () => { if (!session.over) { session.over = true; session.score = 0; session.ended = true; } };
    ov.on = {
      leave: () => leaveNow(),
      esc: () => app.labGames?.under?.leave(false),
      map: () => { if (!run.hurt) run.hold.map = !run.hold.map; },
    };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', riding: false, anim: ANIM.idle, state: run, auto: false,
      instance: 0, // (the cave is one place for everybody: who is down there too is told "· with Ana")
      unseen: true, // (one's own robot is held in the shaft, out of one's own picture)
      /** What the others are told: six numbers (wire.js). */
      tell: () => {
        const strip = stripOf(run);
        return tellOf(strip, bitsOf(run.p, strip.room), gearOf(run.p), foundOf(run.p), !!run.save.ended);
      },
      step: (dt, pl) => {
        const now = worldClock() / 1000;
        if (session.auto && !bot) bot = routeBot();
        const wasGround = run.b.ground, wasVy = run.b.vy;
        const inputOf = (r) => {
          if (session.auto) return bot.input(r);
          const inp = ov.input();
          if (inp.pressUp && r.b.mode !== 'ladder' && r.hold.read <= 0) use(r); // (↑ by something: read it, crank it, dig it…)
          return inp;
        };
        const events = advance(run, now, inputOf);
        for (const e of events) handle(e);
        // (a page or a sign is read until ↑ or Space, or 6 s: then its card goes)
        if (said.card === 'read' && run.hold.read <= 0) { said.card = null; ov.card(null); }
        if (run.b.ground && !wasGround && wasVy > 120) io.play('land', { volume: 0.25 });
        else if (!run.b.ground && wasGround && run.b.vy < -100) io.play('jump', { volume: 0.3 });
        if (run.up) leaveNow();
        // the robot, held in the shaft under the cage
        pl.pos.set(L.x, this.padY - L.shaft, L.z); pl.vel?.set(0, 0, 0);
        pl.yaw = Math.PI; pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        const R = ROOMS[run.room];
        session.line = `${TITLE} · ${R ? R.name : ''} · ${foundOf(run.p)} of ${TOTALS.all}`;
        if (ov.mode === 'play') this._draw(run, view, said, now);
      },
      /** The camera looks straight down the shaft, narrowly: little to draw behind the screen of the cave. */
      camera: (cam) => {
        cam.position.set(L.x, this.padY + 2.2, L.z); cam.up.set(0, 0, -1); cam.lookAt(L.x, this.padY - 20, L.z);
        return 30;
      },
      /** Back up the lift: the last word (pulled up), everything kept, the robot steps out of the cage. */
      drop: (pl, done) => {
        if (leaving) return;
        leaving = true;
        // (the last word, sent at once — plug has already gone quiet: the others see the rope pull the robot up)
        try {
          const strip = stripOf(run), k = GAMES.indexOf('under');
          strip.samples[3] = { ...strip.samples[3], pose: POSE.UP }; // (its newest sample: pose UP)
          if (k >= 0) app.presence?.sendThing?.(15, 0, [k, ...tellOf(strip, bitsOf(run.p, strip.room), gearOf(run.p), foundOf(run.p), !!run.save.ended)]);
        } catch { /* nobody to tell */ }
        write();
        removeEventListener('pagehide', onHide);
        pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0;
        pl.teleport(this.gate.x, this.gate.z - 0.4, Math.PI, this.padY);
        if (done) io.note(WORDS.left, 2600);
        session.close();
      },
      close: () => { if (this.session === session) this.session = null; ov.close(); },
    };
    this.session = session;
    session.step(0, player);
    return session;
  }

  /** One's own picture: the room (sliding to the next), the robot, what it says, the cards. */
  _draw(run, view, said, now) {
    const ctx = this.overlay.ctx, app = this.app, t = performance.now();
    if (run.room !== view.room && run.room >= 0) {
      const a = ROOMS[view.room]?.cell, b = ROOMS[run.room].cell;
      view.from = view.room; view.room = run.room; view.at = t;
      view.dx = a ? Math.sign(b.c - a.c) : 0; view.dy = a ? Math.sign(b.r - a.r) : 0;
      if (Math.abs(b.c - (a?.c ?? b.c)) + Math.abs(b.r - (a?.r ?? b.r)) !== 1) view.at = -1; // (put back in another room: no slide)
    }
    const k = view.at < 0 ? 1 : Math.min(1, (t - view.at) / (UNDER.slide * 1000)), e = easeInOut(k);
    const o = originOf(view.room), b = run.b, gear = gearOf(run.p);
    const me = { x: b.x - o.x, y: b.y - o.y, pose: run.pose, face: b.face, color: app.me?.colorIndex ?? 0, hat: app.look?.hat ?? 0, gear, me: true, t: now, held: run.hold.take > 0 ? said.took : null };
    if (run.hurt && run.hurt.t < UNDER.hurt.freeze + UNDER.hurt.out) { me.x = run.hurt.x - o.x; me.y = run.hurt.y - o.y; }
    const lamps = gear & GEAR.lamp ? [{ x: me.x, y: me.y - 9 }] : [];
    if (k < 1 && view.from >= 0) {
      drawScene(ctx, { room: view.from, bits: bitsOf(run.p, view.from), t: now, robots: [], ox: -view.dx * e * W, oy: -view.dy * e * H });
      drawScene(ctx, { room: view.room, bits: bitsOf(run.p, view.room), t: now, robots: [me], lamps, ox: view.dx * (1 - e) * W, oy: view.dy * (1 - e) * H });
    } else drawScene(ctx, { room: view.room, bits: bitsOf(run.p, view.room), t: now, robots: [me], lamps });
    // one of the eight, held up over the head
    if (run.hold.pause > 0 && said.took >= '1' && said.took <= '8') ability(ctx, +said.took, Math.round(me.x) - 4, Math.round(me.y) - 26);
    // the room's name at the top (1.5 s; 2.5 s the first time); a region's card the first time (3 s)
    const R = ROOMS[view.room], since = (t - said.room) / 1000;
    if (said.region && (t - said.regionAt) / 1000 < 3) {
      const G = REGIONS[said.region];
      ctx.fillStyle = 'rgba(8, 6, 12, 0.82)'; ctx.fillRect(0, 6, W, 28); ctx.fillStyle = INK.stripe; ctx.fillRect(0, 6, W, 1); ctx.fillRect(0, 33, W, 1);
      text(ctx, G.name, W / 2, 10, INK.stripe, { align: 'center', shadow: '#000' });
      text(ctx, G.sub.toUpperCase(), W / 2, 22, INK.text, { align: 'center' });
    } else if (since >= 0 && since < (said.first ? 2.5 : 1.5)) {
      const w = Math.min(W - 8, R.name.length * 6 + 12);
      ctx.fillStyle = 'rgba(8, 6, 12, 0.75)'; ctx.fillRect((W - w) / 2, 6, w, 13);
      text(ctx, R.name.toUpperCase(), W / 2, 9, INK.text, { align: 'center' });
    }
    // what a gate says, over the head (2.5 s)
    if (said.gate && (t - said.gateAt) / 1000 < 2.5) bubble(ctx, said.gate, me.x, me.y - 16);
    // the return from a hazard: faded out, put back, faded in; the map
    if (run.hurt) {
      const h = run.hurt.t, F = UNDER.hurt, a = h < F.freeze ? 0 : h < F.freeze + F.out ? (h - F.freeze) / F.out : 1 - (h - F.freeze - F.out) / F.in;
      if (a > 0) { ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, Math.min(1, a))})`; ctx.fillRect(0, 0, W, H); }
    }
    if (run.hold.map) this._map(ctx, run, now);
    // the frame
    const names = app.mates ? app.mates.names('under') : [];
    this.overlay.frame({ room: R.name, also: names.length ? `with ${names.join(', ')}` : '', gear, count: `${foundOf(run.p)} OF ${TOTALS.all}` });
  }

  /** The map page (M): the valley over the cave, the cave as one knows it, where one is. (Its count page and its buttons: step 8.) */
  _map(ctx, run, now) {
    ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, H);
    drawSkyline(ctx, 30, 4, 197, now);
    const o = originOf(run.room);
    drawMap(ctx, 30, 25, run.p, [{ room: run.room, x: run.b.x - o.x, y: run.b.y - o.y, color: this.app.me?.colorIndex ?? 0 }], now);
    text(ctx, `FOUND ${foundOf(run.p)} OF ${TOTALS.all} · M: BACK`, W / 2, H - 7, INK.text, { align: 'center' });
  }
}
