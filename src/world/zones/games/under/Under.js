// Still Humming: what is seen of it in the world, and how it is played. By the valley path, on the bank across
// from the relic shelter door, stands the old red headframe of Service Lift No. 3 on a concrete collar; its cage
// takes one's robot down (§14 of the spec). The cave itself is played on a screen laid over the game (overlay.js),
// drawn by draw.js from the rules (rules.js); the robot is held meanwhile in the shaft, three metres under the
// cage, unseen. What the others are told of it, a few times a second, is the strip of samples (wire.js); what this
// browser hears of those down there — the big screen beside the lift, "Watch", the others in one's own room — is
// Watching.js.
//
// game.build() · game.gate · game.near(x, z) · game.update(dt, time, cam) · game.open(player, io) → the session
// (the shape of src/extras/plug.js).
import * as THREE from 'three';
import { Parts, MeshBuilder } from '../../../props/MeshBuilder.js';
import { LAYER } from '../../../../render/Shadows.js';
import { canvasBoard } from '../Boards.js';
import { ANIM } from '../../../../player/Character.js';
import { worldClock } from '../gates.js';
import { ROOMS, ROOM_PX, THINGS, originOf, movingAt, newRun, advance, use, usable, backDown, toLift, stripOf, bitsOf, gearOf, foundOf, countOf, hasThing, saveOf, readSave, freshSave, SAVE_KEY, routeBot, POSE, GEAR, UNDER, TOTALS, HAZARD, geigerAt, setsOf } from './rules.js';
import { tellOf } from './wire.js';
import { scoreOf, hms } from './score.js';
import { drawScene, drawMap, drawSkyline, text, bubble, ability, geigerDial, burstOf, INK } from './draw.js';
import { Overlay } from './overlay.js';
import { drawClimb, drawEndWords, drawRide, WAY_UP } from './end.js';
import { Watching } from './Watching.js';
import { CaveSound } from './sound.js';
import { TITLE, LINE, REGIONS, ABILITIES, PAGES, SIGNS, SPEAKERS, TINS, BULBS, COGS, OPENER, SETS, GATE_LINES, WORDS, KEYS, MAP as MAP_WORDS, fitLine } from './rooms.js';
import { GAMES } from '../../../../extras/mates.js';

/** Where it stands (§14): the cage's middle on the bank south of the valley path; one goes in heading south. */
export const LIFT = { x: -47, z: -17, pad: 4.5, cage: 2.4, shaft: 3 };
/**
 * The drive-in screen's middle on the top of the bank, facing north to the path, turned 6° towards the mill. (The
 * spec had it at (−58, −10.5), turned 14°: seen from the path before it, the valley signpost at (−61.4, −24.9) stood
 * in the middle of its picture — moved 2.5 m east and turned less, the signpost is off its axis.)
 */
const TURN = (6 * Math.PI) / 180;
export const SCREEN = { x: -55.5, z: -10.5, yaw: Math.atan2(-Math.sin(TURN), -Math.cos(TURN)), watch: { x: -55.5, z: -17, r: 9 } };
export const SEATS = [[-59.5, -18.5], [-55.5, -19], [-51.5, -18.6]];
/**
 * The marquee: east of the collar, by its steps, before the winch house, facing north-north-west — to whoever stands at
 * the cage's door and to the path from the arrival; read from the plaza's side too (both faces). (The spec had it at
 * (−49.5, −13), behind the cage: from its door only a corner showed past the headframe's leg.)
 */
export const MARQUEE = { x: -42.3, z: -18.2, yaw: Math.atan2(-Math.sin(Math.PI / 8), -Math.cos(Math.PI / 8)) };
export const WINCH = { x: -43.5, z: -14 };
/** Its board of scores (§14: main.js stands it where the game says), its face to the path, west of the seats. */
export const BOARD = { x: -67, z: -17.5, yaw: Math.PI };

const W = ROOM_PX.w, H = ROOM_PX.h;
/** What a hazard sounds like (its burst: draw.js's burstOf): acid fizzes, a live rail and water spark, glass shatters, steam puffs, the crusher bangs; out of the dark one backs. */
const HURT_SOUND = { fizz: 'fizz', sparks: 'zap', shards: 'glass', puff: 'puff', flat: 'bang', dark: 'back' };
/** What a thing taken sounds like: a tin's tonk, a bulb's ting, a cog's clink, a page's rustle (the opener: a clink). */
const TAKE_SOUND = { t: 'tonk', b: 'ting', g: 'clink', p: 'rustle', o: 'clink' };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** The thirty pages' things, in the order of PAGES (the map's count page lists those found, to be read again). */
const PAGE_THINGS = PAGES.map((q) => THINGS.find((t) => t.kind === 'p' && ROOMS[t.room].id === q.at && t.c === q.c && t.r === q.r));
const bitCount = (g) => { let n = 0; for (; g; g >>= 1) n += g & 1; return n; };
const easeInOut = (k) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export class Under {
  constructor(app) {
    this.app = app;
    this.world = app.world;
    this.group = new THREE.Group();
    this.group.name = 'under';
    this.session = null;
    this.below = 0; // how many are down there, as far as this browser knows (oneself included): the lamp, the wheel
    this.boardSpot = BOARD; // (main.js stands the board of scores there: "STILL HUMMING — MOST FOUND")
    this.sound = new CaveSound(app); // (its nodes are made the first time something is to be heard)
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
    const parts = new Parts(), matte = parts.get('matte'), paint = parts.get('paint'), wood = parts.get('woodDark'), legBulbs = [new MeshBuilder(), new MeshBuilder()]; // (the legs' bulbs: two sets, that chase when somebody left it on)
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
      for (let i = 1; i < 10; i++) { const p = a.clone().lerp(b, i / 10); legBulbs[i % 2].box(p.x - 0.05, p.y - 0.05, p.z - 0.16, p.x + 0.05, p.y + 0.05, p.z - 0.1); }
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
    this.legBulbs = legBulbs.map((b) => { const m = new THREE.Mesh(b.build(), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.1, 1.2), toneMapped: false })); m.name = 'under-bulbs'; this.group.add(m); return m.material; });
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
    this._buildScreen();
    this.watching = new Watching(this.app, this);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  /**
   * The drive-in screen on the top of the bank (§14, §15.5): its picture 256 × 160 px at 4 cm a pixel, its foot
   * 0.8 m over the grass, a frame of grey-green timber with a cream border and a row of bulbs, two lattice towers,
   * its back plain boards; three benches out of old cars before it, a speaker post; the marquee; the winch house.
   */
  _buildScreen() {
    const { world } = this, data = world.data, mats = world.materials, S = SCREEN;
    const ground = data.heightAt(S.x, S.z), foot = ground + 0.8, w = 10.24, h = 6.4, cy = foot + h / 2;
    const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), rx = Math.cos(S.yaw), rz = -Math.sin(S.yaw); // (its face looks (fx, fz); its right is (rx, rz))
    const at = (u, y, v = 0) => V(S.x + rx * u + fx * v, y, S.z + rz * u + fz * v);
    const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark'), matte = parts.get('matte');
    const timber = [0.44, 0.49, 0.42], cream = [1.25, 1.12, 0.9];
    // the frame: grey-green timber, a cream border round the picture
    const frame = (u0, y0, u1, y1, tone, depth = 0.25) => { paint.place(S.x, 0, S.z, S.yaw).tint(...tone, 1).box(u0, y0, -depth, u1, y1, 0.02).pop(); };
    frame(-w / 2 - 0.45, foot - 0.45, w / 2 + 0.45, foot, timber); frame(-w / 2 - 0.45, foot + h, w / 2 + 0.45, foot + h + 0.45, timber);
    frame(-w / 2 - 0.45, foot, -w / 2, foot + h, timber); frame(w / 2, foot, w / 2 + 0.45, foot + h, timber);
    for (const [u0, y0, u1, y1] of [[-w / 2 - 0.08, foot - 0.08, w / 2 + 0.08, foot], [-w / 2 - 0.08, foot + h, w / 2 + 0.08, foot + h + 0.08], [-w / 2 - 0.08, foot, -w / 2, foot + h], [w / 2, foot, w / 2 + 0.08, foot + h]]) paint.place(S.x, 0, S.z, S.yaw).tint(...cream, 1).box(u0, y0, -0.05, u1, y1, 0.04).pop();
    // its back: plain boards
    for (let i = 0; i < 14; i++) { const u0 = -w / 2 - 0.45 + (i * (w + 0.9)) / 14; wood.place(S.x, 0, S.z, S.yaw).tint(0.62 + 0.06 * (i % 2), 0.5, 0.38, 1).box(u0 + 0.01, foot - 0.45, -0.32, u0 + (w + 0.9) / 14 - 0.01, foot + h + 0.45, -0.25).pop(); }
    // two lattice towers, from the ground to over the frame
    for (const s of [-1, 1]) {
      const u = s * (w / 2 - 1.2), top = foot + h + 0.3, g0 = data.heightAt(at(u, 0, -0.6).x, at(u, 0, -0.6).z) - 0.3;
      for (const [du, dv] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, -0.95], [0.35, -0.95]]) paint.tint(0.32, 0.34, 0.33, 1).beam(at(u + du, g0, dv), at(u + du, top, dv), 0.07, 0.07);
      for (let y = g0 + 0.6, k = 0; y < foot; y += 0.8, k++) { paint.tint(0.32, 0.34, 0.33, 1).beam(at(u - 0.35, y, -0.35), at(u + 0.35, y + 0.8, -0.35), 0.04, 0.04).beam(at(u - 0.35, y, -0.95), at(u + 0.35, y + 0.8, -0.95), 0.04, 0.04).beam(at(u - 0.35, y, -0.35), at(u - 0.35, y + 0.8, -0.95), 0.04, 0.04).beam(at(u + 0.35, y, -0.95), at(u + 0.35, y + 0.8, -0.35), 0.04, 0.04); void k; }
    }
    // three benches out of old cars, facing the screen, and a speaker post
    for (const [x, z] of SEATS) {
      const gy = data.heightAt(x, z), yaw = Math.atan2(S.x - x, S.z - z);
      paint.place(x, gy, z, yaw);
      paint.tint(0.75, 0.78, 0.8, 1).box(-0.7, 0, -0.25, -0.62, 0.42, 0.25).box(0.62, 0, -0.25, 0.7, 0.42, 0.25); // (chrome legs)
      paint.tint(0.62, 0.08, 0.07, 1).box(-0.72, 0.38, -0.3, 0.72, 0.52, 0.3); // (the red leather seat)
      paint.tint(0.55, 0.07, 0.06, 1).box(-0.72, 0.5, -0.36, 0.72, 1.05, -0.22); // (its back, away from the screen)
      paint.tint(0.85, 0.88, 0.9, 1).box(-0.74, 0.52, -0.31, 0.74, 0.56, 0.31).box(-0.74, 1.03, -0.38, 0.74, 1.08, -0.2);
      paint.pop();
    }
    { const [x, z] = SEATS[1], gy = data.heightAt(x + 1.2, z); paint.tint(0.3, 0.3, 0.32, 1).cylinder(x + 1.2, gy, z, 0.05, 0.05, 1.2, 6); paint.tint(0.75, 0.78, 0.8, 1).box(x + 1.05, gy + 1.15, z - 0.12, x + 1.35, gy + 1.38, z + 0.12); }
    // the marquee's posts (at the ends of its board, 3.4 m: in front of its letters they hid the first and the last),
    // and the winch house: red brick, a green corrugated roof, a round window, a tin chimney
    { const M = MARQUEE, gy = data.heightAt(M.x, M.z), mx = Math.cos(M.yaw), mz = -Math.sin(M.yaw); for (const s of [-1, 1]) paint.tint(0.25, 0.25, 0.27, 1).cylinder(M.x + mx * s * 1.75, gy - 0.3, M.z + mz * s * 1.75, 0.07, 0.07, 2.6, 8); }
    {
      const H = WINCH, gmin = Math.min(...[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([a, b]) => data.heightAt(H.x + a, H.z + b))), gmax = Math.max(...[[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]].map(([a, b]) => data.heightAt(H.x + a, H.z + b)));
      const wall = gmax + 2.4;
      for (let y = gmin - 0.5, k = 0; y < wall; y += 0.3, k++) matte.tint(0.55 + 0.05 * (k % 2), 0.2, 0.14, 1).box(H.x - 1.5, y, H.z - 1.5, H.x + 1.5, Math.min(wall, y + 0.3) - 0.02, H.z + 1.5);
      for (let i = 0; i < 8; i++) { const x0 = H.x - 1.75 + (i * 3.5) / 8; paint.tint(0.2 + 0.04 * (i % 2), 0.45, 0.25, 1).beam(V(x0 + 0.22, wall - 0.1, H.z - 1.8), V(x0 + 0.22, wall + 0.9, H.z), 0.42, 0.05).beam(V(x0 + 0.22, wall - 0.1, H.z + 1.8), V(x0 + 0.22, wall + 0.9, H.z), 0.42, 0.05); }
      paint.tint(0.7, 0.72, 0.74, 1).cylinder(H.x + 0.8, wall + 0.4, H.z + 0.6, 0.14, 0.14, 1.3, 8);
      paint.tint(0.1, 0.12, 0.14, 1).place(H.x - 1.52, wall - 1.2, H.z, Math.PI / 2).lathe([[0.001, 0], [0.4, 0], [0.4, 0.02], [0.001, 0.02]], 14).pop();
      paint.tint(1.6, 1.2, 0.4, 1).box(H.x - 0.4, wall - 0.9, H.z - 1.53, H.x + 0.4, wall - 0.6, H.z - 1.5);
      world.collision.addBox(H.x, H.z, 1.5, 1.5, 0, -1e9, wall);
    }
    for (const s of [-1, 1]) { const p = at(s * (w / 2 - 1.2), 0, -0.65); world.collision.addBox(p.x, p.z, 0.45, 0.4, S.yaw, -1e9, foot); }
    const mesh = parts.toMeshes(mats, { name: 'under-screen-frame', layers: [LAYER.STATIC_CASTER] });
    this.group.add(mesh);
    // the picture: a canvas drawn by the scene module, square pixels, glowing as the boards of the fair do at night
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 160;
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    pic.name = 'under-screen'; pic.position.copy(at(0, cy, 0.03)); pic.rotation.y = S.yaw;
    this.group.add(pic);
    this.screen = { canvas, ctx: canvas.getContext('2d'), tex, mesh: pic, centre: at(0, cy, 0), sphere: new THREE.Sphere(at(0, cy, 0), 6.2), watch: S.watch, drawnAt: 0 };
    // the bulbs along its top: two sets, lit in turn when they chase (something was found, somebody left it on)
    const bulbs = [new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.0), toneMapped: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.8, 1.0), toneMapped: false })];
    const sets = [new MeshBuilder(), new MeshBuilder()];
    for (let i = 0; i <= 24; i++) { const c = at(-w / 2 - 0.2 + (i * (w + 0.4)) / 24, foot + h + 0.24, 0.08); sets[i % 2].place(c.x, c.y, c.z, S.yaw).box(-0.08, -0.08, -0.08, 0.08, 0.08, 0.08).pop(); }
    sets.forEach((b, i) => { const m = new THREE.Mesh(b.build(), bulbs[i]); m.name = 'under-screen-bulbs'; this.group.add(m); });
    this.screen.bulbs = bulbs;
    // its back: "SERVICE LIFT No. 3 ↓" painted large
    const back = canvasBoard(512, 160, (ctx, cw, ch) => { ctx.clearRect(0, 0, cw, ch); ctx.fillStyle = 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, cw, ch); ctx.fillStyle = '#efe2c0'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = "900 58px Georgia, 'Times New Roman', serif"; ctx.fillText('SERVICE LIFT No. 3 ↓', cw / 2, ch / 2 + 4, cw - 30); }, 8, 2.5);
    back.mesh.material.transparent = true;
    back.mesh.position.copy(at(0, cy + 0.8, -0.34)); back.mesh.rotation.y = S.yaw + Math.PI; back.mesh.name = 'under-screen-back';
    this.group.add(back.mesh);
    // the marquee: a lit letter board, its own small canvas, redrawn only when its words change
    const M = MARQUEE, gy = data.heightAt(M.x, M.z);
    const board = canvasBoard(512, 128, () => {}, 3.4, 0.85, { both: true });
    board.mesh.position.set(M.x, gy + 2.0, M.z); board.mesh.rotation.y = M.yaw; board.mesh.name = 'under-marquee';
    this.group.add(board.mesh);
    this.marquee = { board, text: null };
  }

  setBest() { /* (the cave keeps its own count: its save; its score is told to the board on leaving and at the end) */ }
  /** The cave's screen over the game (one for the page). */
  overlayOf() { return (this.overlay ||= new Overlay(this.app)); }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 2.5 * 2.5; }
  /** Is (x, z) by the lift — on its collar, up its steps, within 4 m of its door? There the cage is for going down, and nothing else is offered. */
  byLift(x, z) {
    const half = LIFT.pad / 2 + 0.3;
    return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 4 * 4 || (Math.abs(x - LIFT.x) <= half && Math.abs(z - LIFT.z) <= half);
  }

  /** Every frame: what is watched (the screen, the marquee, the others); the wheel turns while anybody is down there; the lamp on the cage is red then. */
  update(dt = 0, time = 0, camera = null) {
    // (what is watched is drawn from what the others tell — anybody's to forge: whatever comes, the world's own frame
    // goes on; a fault there is said once)
    try { this.watching?.frame(dt, camera); } catch (e) { if (!this._fault) { this._fault = true; console.error('Still Humming: the screen', e); } }
    // (somebody left it on: for a minute the headframe's bulbs chase, one set then the other)
    const chase = this.watching?.leftOn ? Math.floor(performance.now() / 150) % 2 : -1;
    if (this.legBulbs && this._chase !== chase) { this._chase = chase; this.legBulbs.forEach((m, i) => m.color.setRGB(...(i === chase ? [0.4, 0.3, 0.2] : [2.6, 2.1, 1.2]))); }
    const busy = this.session ? 1 : this.below;
    if (busy) this.wheel.rotation.z -= dt * 0.6;
    const want = busy ? 'red' : 'white';
    if (this._lamp !== want) { this._lamp = want; this.lamp.material.color.setRGB(...(busy ? [2.2, 0.25, 0.15] : [1.6, 1.4, 1.0])); }
    // (by the headframe, within 12 m, while anybody is below: the hum, faintly — out of the shaft, the thread one follows down)
    if (!this.session) { const p = this.app.player?.pos, d = p ? Math.hypot(p.x - LIFT.x, p.z - LIFT.z) : 99, level = this.below && d < 12 ? 1 - d / 12 : 0; if (level || this._humd) { this.sound.world(level); this._humd = level > 0; } }
  }

  // ---------------------------------------------------------------------------------------------- the session
  /** The robot is taken down: the cave's screen opens on one's own cave, where one left it. io: { play, note }. */
  open(player, io) {
    const app = this.app, L = LIFT, ov = this.overlayOf();
    let stored = null;
    try { stored = localStorage.getItem(SAVE_KEY); } catch { /* no storage: it plays all the same, and keeps nothing */ }
    const today = new Date().toISOString().slice(0, 10), { save, ok } = readSave(stored, today);
    const run = newRun(save, worldClock() / 1000);
    const touch = ov.touch, snd = this.sound; // (the cave's own sounds: sound.js)
    let bot = null, lastSave = 0, leaving = false;
    const said = { room: 0, first: run.first, region: null, regionAt: 0, gate: null, gateAt: 0, took: null, tookAt: 0, card: null, sets: setsOf(run.p), queue: [], queueAt: 0 };
    const view = { room: run.view, from: -1, at: -1, dx: 0, dy: 0 }; // (the room shown: the rules' view, which follows the robot's middle with 2 px of hysteresis)
    const write = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(saveOf(run))); } catch { /* no storage */ } };
    const onHide = () => write();
    addEventListener('pagehide', onHide);
    ov.open('play', touch ? '' : KEYS.hint);
    // (what the cave says on opening is said on its own picture: the game's notes stay under the cave's screen)
    if (!ok) ov.line(WORDS.lost, 5000);
    // (the first time: the card of the lift, then — as it shuts — the card of the region one stands in, THE WAY DOWN:
    // under the valley path; the room one starts in counts as seen from the start, so that no room's entry shows it)
    const arrive = () => { ov.card({ kind: 'SERVICE LIFT No. 3', text: WORDS.arrive.replace(/^SERVICE LIFT No\. 3\. /, ''), dark: true }, 6500); said.room = performance.now() + 1000; said.region = ROOMS[run.view].region; said.regionAt = performance.now() + 6500; };
    if (run.first) arrive();
    else said.room = performance.now();
    try { if (touch && innerHeight > innerWidth && !localStorage.getItem('mmf.under.sideways')) { localStorage.setItem('mmf.under.sideways', '1'); ov.line(WORDS.sideways, 4500); } } catch { /* no storage */ }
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
      else if (e.type === 'hurt') { snd.play(HURT_SOUND[burstOf(e.kind, run.room)] || 'zap', 0.9); if (e.kind === HAZARD.water) ov.line(WORDS.short, 1500); } // (water, without the casing: "Short circuit!" with the sparks)
      else if (e.type === 'use') snd.play(e.what === 'dig' ? 'dig' : e.what === 'plant' ? 'grow' : e.what === 'cage' ? 'cage' : 'ratchet'); // (the crank's ratchet, a dig, a seed, the cage's ride)
      else if (e.type === 'open') snd.play(e.what === 'door' ? 'click' : 'clunk');
      else if (e.type === 'grown') snd.play('grow', 0.7);
      else if (e.type === 'lift') snd.play(e.moving ? 'ratchet' : 'clunk', 0.8);
      else if (e.type === 'end') { // (the end: the rules walk the robot up to the handle — its words are drawn, _draw; the hum swells, the tune plays every part; the score is told at once, and a run note asked anew for a better one later)
        said.card = null; ov.card(null); ov.line('');
        const s = told(scoreNow());
        if (s) { app.underDone?.(s, run); app.fair?.boards?.under?.start?.(); }
      }
      else if (e.type === 'mo') { said.card = 'read'; ov.card({ kind: WORDS.moKind, text: WORDS.mo, foot: on, dark: true }); snd.play('rustle'); }
      else if (e.type === 'night') { said.night = performance.now(); said.endCard = false; ov.card(null); }
      else if (e.type === 'sign') { said.card = 'read'; ov.card({ kind: 'A SIGN', text: SIGNS[e.room] || '', foot: on }); }
      else if (e.type === 'speak') { said.card = 'read'; ov.card({ kind: SPEAKERS[e.id]?.name || '', text: SPEAKERS[e.id]?.text || '', foot: on }); }
      else if (e.type === 'take') {
        said.took = e.kind; said.tookAt = performance.now();
        if (e.kind >= '1' && e.kind <= '8') {
          const A = ABILITIES[+e.kind];
          said.card = 'ability';
          ov.card({ kind: `YOU FOUND THE ${A.name}`, text: A.card, foot: touch ? A.tap : A.how, dark: true }, 6500);
          snd.play('phrase', 1, +e.kind); // (its own four notes)
        } else if (e.kind === 'p') {
          const page = PAGES.find((q) => q.at === ROOMS[e.thing.room].id && q.c === e.thing.c && q.r === e.thing.r);
          said.card = 'read';
          ov.card({ kind: page ? page.kind : 'A PAGE', text: page ? page.line : '', foot: on });
        } else if (e.kind === 'o') { // (the tin opener, dug up in the canteen: its card, read as a page's)
          said.card = 'read';
          ov.card({ kind: WORDS.openerKind, text: OPENER.replace(/^THE TIN OPENER\. /, ''), foot: on });
        } else if (e.kind !== 'E') ov.line(lineOf(e), 2400);
        if (TAKE_SOUND[e.kind]) snd.play(TAKE_SOUND[e.kind]);
        // a set completed (§8): said once, after the thing's own line — the end's card says "Everything" itself
        const sets = setsOf(run.p), fresh = sets.filter((k) => !said.sets.includes(k) && !(k === 'all' && e.kind === 'E'));
        said.sets = sets;
        if (fresh.length) { said.queue.push(...fresh.map((k) => SETS[k])); said.queueAt = performance.now() + ('tbg'.includes(e.kind) ? 2400 : 0); }
      }
    };
    // The score (§13: score.js) is told to the board when one comes back up having found more than was told last
    // (`told`, in the save), and at the end. ✕ and the ladder out of A1 (and the end's "Up the lift"): the session is
    // over, with its score — plug tells it, then lets the robot go; E and Esc, plug's own way out: drop tells it.
    // Either way everything found is kept.
    const scoreNow = () => { const found = foundOf(run.p); return found > (run.save.told || 0) ? scoreOf(found, run.lastFind) : 0; };
    const told = (score) => { if (score) { run.save.told = Math.floor(score / 1e6); write(); } return score; };
    const leaveNow = () => { if (!session.over && !held()) { session.score = told(scoreNow()); session.over = true; session.ended = true; } };
    /** The end's 8 s, and Mo's last note after them: the keys do nothing meanwhile — no way up the lift either (✕, Esc, E). */
    const held = () => !!(run.hold.end || run.hold.mo);
    /** "Back down", after the end: the night shut, on with the cave (the express cages are lit). */
    const goDown = () => { backDown(run); run.b.held = true; said.endCard = false; ov.card(null); }; // (the press that said so is not a jump as play goes on)
    said.goDown = goDown; said.leave = () => leaveNow();
    // the map (M, Tab or ▦) and its count page (§10): ← → from one to the other — or their tabs —; on the count page
    // ↑ ↓ choose, Space reads a page found again or presses a button: "Back to the lift", "Start over", each asked twice
    const book = (said.book = { page: 'map', sel: 0, ask: null, askAt: 0, reading: -1 });
    const pagesFound = () => PAGE_THINGS.map((t, i) => (t && hasThing(run.p, t) ? i : -1)).filter((i) => i >= 0);
    const unread = () => { if (book.reading >= 0) { book.reading = -1; ov.card(null); } };
    const shut = () => { unread(); Object.assign(book, { page: 'map', sel: 0, ask: null }); ov.tabs(null); ov.count(null); ov.hint(touch ? '' : KEYS.hint); };
    const asked = () => (book.ask && performance.now() - book.askAt < 4000 ? book.ask : null);
    const startOver = () => {
      const fresh = newRun(freshSave(today), worldClock() / 1000);
      for (const k of Object.keys(run)) delete run[k];
      Object.assign(run, fresh); // (the same run, anew: the session, the wire and the tune all read it)
      Object.assign(said, { sets: [], queue: [], first: true, card: null, took: null, endCard: false });
      Object.assign(view, { room: run.view, from: -1, at: -1, juice: null });
      write();
      arrive();
      ov.line(MAP_WORDS.started, 4500);
    };
    const press = (i) => {
      const found = pagesFound();
      if (i < found.length) { const q = PAGES[found[i]]; book.reading = i; ov.card({ kind: q.kind, text: q.line, foot: on }); return; }
      const what = i === found.length ? 'lift' : 'over';
      if (asked() !== what) { book.ask = what; book.askAt = performance.now(); return; } // (asked once: the button says "…? Press again")
      run.hold.map = false; shut();
      if (what === 'lift') { toLift(run); run.b.held = true; ov.line(MAP_WORDS.lifted, 3500); } else startOver(); // (the press that said so is spent: no jump at the foot of the lift)
    };
    const mapKeys = (inp) => {
      if (book.reading >= 0) { if (inp.pressUp || inp.pressJump || inp.pressDown || inp.pressLeft || inp.pressRight) unread(); return; }
      if (inp.pressLeft) book.page = 'map'; else if (inp.pressRight) book.page = 'count';
      if (book.page !== 'count') return;
      const n = pagesFound().length + 2;
      if (inp.pressDown) book.sel = Math.min(n - 1, book.sel + 1); else if (inp.pressUp) book.sel = Math.max(0, book.sel - 1);
      if (inp.pressJump) press(book.sel);
    };
    /** What the count page shows now. */
    const countPage = () => {
      const p = run.p, n = { t: countOf(p, 't'), b: countOf(p, 'b'), g: countOf(p, 'g'), p: countOf(p, 'p'), a: bitCount(gearOf(p)), o: countOf(p, 'o'), found: foundOf(p), time: hms(run.time) };
      return { title: MAP_WORDS.title, tally: MAP_WORDS.tally(n), sets: setsOf(p).map((k) => SETS[k]), pages: pagesFound().map((i) => PAGES[i].kind), none: MAP_WORDS.none, acts: [asked() === 'lift' ? MAP_WORDS.sure(MAP_WORDS.lift) : MAP_WORDS.lift, asked() === 'over' ? MAP_WORDS.sure(MAP_WORDS.over) : MAP_WORDS.over], sel: touch ? -1 : book.sel };
    };
    said.countPage = countPage;
    ov.on = {
      leave: () => leaveNow(),
      esc: () => { if (!held()) app.labGames?.under?.leave(false); },
      map: () => { if (!run.hurt && !held() && !run.hold.night) { run.hold.map = !run.hold.map; if (!run.hold.map) shut(); } },
      tab: (which) => { if (run.hold.map) { unread(); book.page = which; book.ask = null; } },
      read: (i) => { if (run.hold.map && book.reading < 0) press(i); },
      act: (i) => { if (run.hold.map) { unread(); press(pagesFound().length + i); } },
      tap: () => unread(),
    };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', riding: false, anim: ANIM.idle, state: run, auto: false,
      instance: 0, // (the cave is one place for everybody: who is down there too is told "· with Ana")
      log: [],
      unseen: true, // (one's own robot is held in the shaft, out of one's own picture)
      stay: held, // (true while the end holds the robot: the actions at hand say nothing then — Watching.sources)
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
          // (the way up, its card shown: ↑ or Space — back down into the cave)
          if (r.hold.night) { if (said.endCard && (inp.pressUp || inp.pressJump)) goDown(); return inp; }
          // (the map open: its keys are the map's — nothing is used, read or dug meanwhile)
          if (r.hold.map) { mapKeys(inp); return inp; }
          // (one of the eight just found, its card still up: ↑ or Space shuts it, as a page's — the press is spent there)
          if (said.card === 'ability' && ov.cardOn && r.hold.pause <= 0 && (inp.pressUp || inp.pressJump)) { said.card = null; ov.card(null); if (inp.pressJump) r.b.held = true; return { ...inp, up: false }; }
          // (↑ by something: read it, crank it, dig it, plant it… — on a ladder too: B3's floor hatch is cranked from D2's ladder under it)
          if (inp.pressUp && r.hold.read <= 0) use(r);
          return inp;
        };
        const events = advance(run, now, inputOf);
        for (const e of events) handle(e);
        // (the samples told, the last minute of them: what the checks hold the others' pictures against)
        for (const q of run.strip) if (q.tick > (session.log.at(-1)?.tick ?? -1)) { session.log.push(q); if (session.log.length > 600) session.log.shift(); }
        // (a page or a sign is read until ↑ or Space, or 6 s: then its card goes)
        if (said.card === 'read' && run.hold.read <= 0) { said.card = null; ov.card(null); }
        // (a set completed: its line, once, after the thing's own)
        if (said.queue.length && performance.now() >= said.queueAt && !run.hold.end && !run.hold.night) { ov.line(said.queue.shift(), 3400); said.queueAt = performance.now() + 3600; snd.play('set'); }
        // (what the robot does, in the cave's own sounds: a landing, a jump — a boing with the springs —, the umbrella
        // opening, the magnets on the iron, a splash in and out)
        if (run.b.ground && !wasGround && wasVy > 120) snd.play('land', 0.8);
        else if (!run.b.ground && wasGround && run.b.vy < -100) snd.play(gearOf(run.p) & GEAR.springs ? 'boing' : 'jump', 0.8);
        if (run.b.umb && !said.umb) snd.play('umbrella', 0.8);
        if (run.b.mode === 'hang' && said.mode !== 'hang') snd.play('clank');
        if ((run.b.mode === 'swim') !== (said.mode === 'swim') && said.mode) snd.play('splash', 0.7);
        said.umb = run.b.umb; said.mode = run.b.mode;
        // (the hum by the depth, the region's bed, a jet that comes on hissing; muffled under water; at the end the hum in full)
        snd.below(ROOMS[run.view], run.b.mode === 'swim', now, movingAt(run.view, now, bitsOf(run.p, run.view)).filter((m) => m.kind === 'jet'), !!(run.hold.end || run.hold.night));
        // the counter: it ticks 1 + 15·(1 − d/96)² a second for the nearest thing buried; within reach, "↑ Dig"
        if (gearOf(run.p) & GEAR.geiger) {
          const g = (said.geiger = geigerAt(run.b, run.p));
          if (g) { said.tick = (said.tick || 0) + g.rate * Math.min(0.1, dt); if (said.tick >= 1) { said.tick -= Math.floor(said.tick); snd.play('tick', g.dig ? 1 : 0.55); } }
          if (g?.dig && !said.digShown) { said.digShown = true; ov.line(touch ? '▲ Dig' : '↑ Dig', 1800); } else if (!g?.dig) said.digShown = false;
        } else said.geiger = null;
        // by the switch, before the end — or after it, its night never seen (the page shut meanwhile: ↑ plays it again): "↑ Switch the fair off?"
        const ask = !held() && !run.hold.night && usable(run.b, run.p, gearOf(run.p)).some((a) => a.what === 'end' || (a.id === 'switch' && !run.save.night));
        if (ask && !said.asked) { said.asked = true; ov.line(`${touch ? '▲' : '↑'} ${WORDS.ask}`, 2600); } else if (!ask) said.asked = false;
        if (run.up) leaveNow();
        if (said.held !== held()) { said.held = held(); ov.q('.uc-out').disabled = said.held; } // (✕ dimmed while the end holds the robot: it does nothing then)
        // the robot, held in the shaft under the cage
        pl.pos.set(L.x, this.padY - L.shaft, L.z); pl.vel?.set(0, 0, 0);
        pl.yaw = Math.PI; pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        const R = ROOMS[run.view];
        session.line = `${TITLE} · ${R ? R.name : ''} · ${foundOf(run.p)} of ${TOTALS.all}`;
        // (the map's pages: its tabs, the count page over the picture, the keys said under it)
        if (run.hold.map && ov.mode === 'play') { ov.tabs(book.page); ov.count(book.page === 'count' ? countPage() : null); ov.hint(touch ? '' : book.page === 'count' ? MAP_WORDS.keys : KEYS.hint); }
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
        if (!session.over) { const s = told(scoreNow()); if (s) app.underDone?.(s, run); } // (E or Esc: the score told here — the visit's run note is still held)
        write();
        removeEventListener('pagehide', onHide);
        snd.stop();
        pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0;
        // (out of the cage's door, turned to the cage: the camera, put behind the robot, is then on the path side and
        // sees it before the lift — turned to the path, the camera fell inside the cage's bars)
        pl.teleport(this.gate.x, this.gate.z - 0.4, 0, this.padY);
        if (done) io.note(WORDS.left, 2600);
        session.close();
      },
      close: () => { if (this.session === session) this.session = null; ov.close(); },
    };
    this.session = session;
    session.step(0, player);
    return session;
  }

  /** One's own picture: the room (sliding to the next), the robot, what it says, the cards; the end's way up; a cage's ride. */
  _draw(run, view, said, now) {
    const ctx = this.overlay.ctx, app = this.app, t = performance.now(), ov = this.overlay;
    const frame = () => { const R = ROOMS[run.view], names = app.mates ? app.mates.names('under') : []; ov.frame({ room: R.name, also: names.length ? `with ${names.join(', ')}` : '', watch: this.watching ? this.watching.watchedOverlay(ctx) : '', gear: gearOf(run.p), count: `${foundOf(run.p)} OF ${TOTALS.all}` }); };
    // the way up (§12): the view climbs out of the cave into the night over the valley; its words; then its card
    if (run.hold.night) {
      const k = (t - (said.night ?? t)) / 1000;
      drawClimb(ctx, k / WAY_UP.climb, (n) => bitsOf(run.p, n), now, countOf(run.p, 'b'));
      if (k > WAY_UP.words) text(ctx, WORDS.still, W / 2, 5, '#fff3c4', { align: 'center', k: 2, shadow: '#000000' });
      if (k > WAY_UP.card && !said.endCard) {
        said.endCard = true;
        const found = foundOf(run.p);
        ov.card({ kind: WORDS.endKind, text: `${WORDS.endCard(found, run.save.endTime || run.time, run.slips)}${found >= TOTALS.all ? ` ${SETS.all}` : ''}`, foot: this.overlay.touch ? '' : `↑ or Space: ${WORDS.backDown.toLowerCase()} · E: ${WORDS.upLift.toLowerCase()}`, dark: true, low: true, strip: true, acts: [{ label: WORDS.backDown, on: () => said.goDown() }, { label: WORDS.upLift, on: () => said.leave() }] });
      }
      frame();
      return;
    }
    // an express cage's ride: 4 s in the dark, the rock sliding by
    if (run.act?.what === 'cage' && run.hold.use > 0) { drawRide(ctx, now, ROOMS[run.room]?.id === 'G4', { color: app.me?.colorIndex ?? 0, hat: app.look?.hat ?? 0, gear: gearOf(run.p), face: run.b.face, t: now, me: true }); frame(); return; }
    if (run.view !== view.room && run.view >= 0) {
      const a = ROOMS[view.room]?.cell, b = ROOMS[run.view].cell;
      view.from = view.room; view.room = run.view; view.at = t;
      view.dx = a ? Math.sign(b.c - a.c) : 0; view.dy = a ? Math.sign(b.r - a.r) : 0;
      if (Math.abs(b.c - (a?.c ?? b.c)) + Math.abs(b.r - (a?.r ?? b.r)) !== 1) view.at = -1; // (put back in another room: no slide)
    }
    const k = view.at < 0 ? 1 : Math.min(1, (t - view.at) / (UNDER.slide * 1000)), e = easeInOut(k);
    const o = originOf(view.room), b = run.b, gear = gearOf(run.p);
    const me = { x: b.x - o.x, y: b.y - o.y, pose: run.pose, face: b.face, color: app.me?.colorIndex ?? 0, hat: app.look?.hat ?? 0, gear, me: true, t: now, held: run.hold.take > 0 || (run.hold.read > 0 && said.took === 'o' && t - said.tookAt < 6500) ? said.took : null };
    // the juice (§4, drawn only): a squash on landing, a stretch on taking off, three grains of dust as it lands, two
    // as it skids into a turn, a shake of a pixel when it lands hard
    const J = (view.juice ||= { ground: true, vy: 0, dust: [], shake: 0, squash: 0 }), dt = Math.min(0.1, (t - (J.at ?? t)) / 1000);
    J.at = t;
    if (b.ground && !J.ground && b.mode === 'free') { J.squash = 1; if (J.vy > 60) for (let i = 0; i < 3; i++) J.dust.push({ x: me.x + (i - 1) * 3, y: me.y - 1, vx: (i - 1) * 14, life: 0.3 }); if (J.vy > 180) J.shake = 0.12; }
    else if (!b.ground && J.ground && b.vy < -60) J.squash = -1;
    else if (b.ground && Math.abs(b.vx) > 30 && Math.sign(b.vx) !== b.face && !J.skid) { J.skid = true; for (let i = 0; i < 2; i++) J.dust.push({ x: me.x - b.face * 2, y: me.y - 1, vx: Math.sign(b.vx) * (8 + i * 6), life: 0.25 }); }
    if (Math.sign(b.vx) === b.face || Math.abs(b.vx) < 5) J.skid = false;
    me.squash = J.squash; if (J.squash) J.squash = 0;
    J.ground = b.ground; J.vy = b.vy;
    for (const d of J.dust) { d.life -= dt; d.x += d.vx * dt; d.y -= 10 * dt; }
    J.dust = J.dust.filter((d) => d.life > 0);
    const shook = J.shake > 0;
    if (shook) { J.shake -= dt; ctx.save(); ctx.translate(Math.floor(t / 40) % 2 ? 1 : -1, 0); }
    // (hurt: frozen where it was caught, in a burst that says what it was; out of the dark it backs, in its own pose)
    if (run.hurt) { me.burst = burstOf(run.hurt.kind, run.room); me.hurtT = run.hurt.t; if (run.hurt.kind !== HAZARD.dark && run.hurt.t < UNDER.hurt.freeze + UNDER.hurt.out) { me.x = run.hurt.x - o.x; me.y = run.hurt.y - o.y; } }
    // (the others down there in this room, about half a second behind: see-through, their names; their lamps light it too)
    const others = this.watching ? this.watching.othersIn(view.room) : { robots: [], lamps: [] };
    // (somebody comes into one's room: a soft chime, and its name blinks once)
    const met = new Map();
    for (const r of others.robots) { const was = view.met?.get(r.id); met.set(r.id, was ?? t); if (was === undefined) this.sound.play('ting', 0.45); const since = t - met.get(r.id); if (since < 900 && Math.floor(since / 150) % 2) r.name = null; }
    view.met = met;
    const lamps = [...(gear & GEAR.lamp ? [{ x: me.x, y: me.y - 9 }] : []), ...others.lamps];
    if (k < 1 && view.from >= 0) {
      drawScene(ctx, { room: view.from, bits: bitsOf(run.p, view.from), t: now, robots: [], ox: -view.dx * e * W, oy: -view.dy * e * H, lift: run.lift.y, done: !!run.save.ended });
      drawScene(ctx, { room: view.room, bits: bitsOf(run.p, view.room), t: now, robots: [...others.robots, me], lamps, ox: view.dx * (1 - e) * W, oy: view.dy * (1 - e) * H, lift: run.lift.y, done: !!run.save.ended });
    } else drawScene(ctx, { room: view.room, bits: bitsOf(run.p, view.room), t: now, robots: [...others.robots, me], lamps, lift: run.lift.y, done: !!run.save.ended });
    // the end (§12): the words in the middle of the picture, Mo's note fluttering down from the lever
    if (run.hold.end) drawEndWords(ctx, run.hold.end, { x: 119, y: 110 }, me, WORDS.heartLines);
    // the counter's needle, top right, while it is held (§5: a needle in the frame shows its ticks too)
    if (gear & GEAR.geiger) geigerDial(ctx, W - 22, 3, said.geiger);
    for (const d of J.dust) { ctx.fillStyle = `rgba(196, 160, 120, ${Math.min(1, d.life * 4)})`; ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 1); }
    if (shook) ctx.restore();
    for (const o of others.robots) if (o.say) bubble(ctx, o.say, o.x, o.y - 26);
    // one of the eight, held up over the head
    if (run.hold.pause > 0 && said.took >= '1' && said.took <= '8') ability(ctx, +said.took, Math.round(me.x) - 4, Math.round(me.y) - 26);
    // the room's name at the top (1.5 s; 2.5 s the first time); a region's card the first time (3 s)
    const R = ROOMS[view.room], since = (t - said.room) / 1000;
    const rk = (t - said.regionAt) / 1000;
    if (said.region && rk >= 0 && rk < 3) {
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
    // who watches: "KIM IS WATCHING"; their cheers and their words at the top of the picture
    const watch = this.watching ? this.watching.watchedOverlay(ctx) : '';
    // the frame
    const names = app.mates ? app.mates.names('under') : [];
    this.overlay.frame({ room: R.name, also: names.length ? `with ${names.join(', ')}` : '', watch, gear, count: `${foundOf(run.p)} OF ${TOTALS.all}` });
  }

  /**
   * The map page (M, §10): the valley's skyline over the cave, the cave as one knows it, where one is and where the
   * others down there are (blinking pixels in their colours), a line of who is where, and what is found in how long.
   */
  _map(ctx, run, now) {
    ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, H);
    drawSkyline(ctx, 30, -3, 197, now); // (its three top rows, plain sky, above the picture)
    const o = originOf(run.room), robots = [{ room: run.room, x: run.b.x - o.x, y: run.b.y - o.y, color: this.app.me?.colorIndex ?? 0, steady: true }], down = [];
    if (this.watching) for (const p of this.watching.players()) {
      const s = p.state !== 'up' && p.film.at(now * 1000, 0);
      if (!s) continue;
      robots.push({ room: s.room, x: s.x, y: s.y, color: p.peer.color | 0 });
      down.push(`${p.name} — ${s.room === run.room ? MAP_WORDS.here : (ROOMS[s.room]?.name || '').toUpperCase()}`);
    }
    drawMap(ctx, 30, 16, run.p, robots, now);
    if (down.length) text(ctx, fitLine(MAP_WORDS.down(down), 252), W / 2, 130, '#ffd76a', { align: 'center' });
    text(ctx, MAP_WORDS.foot(foundOf(run.p), hms(run.time), this.overlay.touch), W / 2, down.length ? 137 : 133, INK.text, { align: 'center' });
  }
}
