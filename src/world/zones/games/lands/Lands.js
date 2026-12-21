// World in Pieces, as it is seen and played: an arch on the grass south-west of The Nuclear Cave where one asks, and
// — high over the sea, far from the island — the planet itself, thirty metres through, seen from above: one turns
// it under one's eyes; the land in the middle of the picture is the one one means, and a key opens what may be
// done there. Each land wears the colour of who holds it, a plate over it says what stands there — as far as one
// knows —, cities are towers, the borders mountains shut are ridges, the fords stepping stones. The game is the
// rules' (./rules.js); the empires nobody here plays are played by them, on this page.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS as ROUNDS, gateArch, stakeSign } from '../gates.js';
import { LANDS, REGIONS, REACH } from './planet.js';
import { fromLatLon, icosphere, landOf, edgesOf } from './globe.js';
import { WORLD, TERRAIN, EMPIRES, N, HOMES, newGame, landsOf, incomeOf, wayBetween, attackOf, defenceOf, forecast, refuses, costOf, give, knows, roughly, empireTurn } from './rules.js';

const R = WORLD.radius, SAVE = 'mmf.lands.save';
const SEA = [0.09, 0.2, 0.36], NOBODY = [0.62, 0.6, 0.55];
const SHADE = [1.0, 0.86, 0.92, 0.78, 1.08, 0.84, 1.14]; // how light the ground of a land is, by its terrain
const CELL = { w: 96, h: 56, cols: 16 }; // a plate of the sheet the numbers are painted on
const pct = (v) => `${Math.round(v * 100)} %`;
const seasonsOf = (g) => (g.year - 1) * 4 + g.season + 1;
const armies = (n) => `${n} arm${n === 1 ? 'y' : 'ies'}`;

export class Lands {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'lands';
    this.session = null;
    this.best = 0;
    this.app = null; // (given by the extra: the menus are the interface's, the turning of the picture the camera's)
    /** The clock everybody shares (ms). */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = WORLD, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the grass: the arch, and a small planet on a stake
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), '130 lands, seven empires · one planet', { tone: [0.5, 0.35, 0.8] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'FAR ABOVE');
      const tx = g.x - rx * 2.7, tz = g.z - rz * 2.7, ty = this.data.heightAt(tx, tz);
      wood.tint(0.9, 0.85, 0.8, 1).cylinder(tx, ty - 0.3, tz, 0.06, 0.05, 1.5, 6);
      paint.tint(...SEA.map((c) => c * 2.2), 1).place(tx, ty + 1.2, tz).lathe([[0.001, 0], [0.3, 0.1], [0.45, 0.4], [0.3, 0.7], [0.001, 0.8]], 12).pop();
      for (const [a, y, tone] of [[0.5, 0.45, EMPIRES[2].tone], [2.4, 0.3, EMPIRES[3].tone], [4.2, 0.55, EMPIRES[6].tone]]) paint.tint(...tone, 1).place(tx + Math.cos(a) * 0.36, ty + 1.2 + y - 0.1, tz + Math.sin(a) * 0.36).lathe([[0.001, 0], [0.16, 0.08], [0.001, 0.2]], 6).pop();
      this.group.add(parts.toMeshes(mats, { name: 'lands-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.collision.addCircle(tx, tz, 0.5);
      world.scatter?.keepClear?.(g.x, g.z, 3.6);
    }
    // ---- the planet — made the first time somebody here plays, hidden while nobody does
    const stage = (this.stage = new THREE.Group());
    stage.name = 'lands-stage';
    stage.visible = false;
    stage.position.set(L.at.x, L.at.y, L.at.z);
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  /** The ball, its borders, its cities and the plates of its lands: made once. */
  _planet() {
    if (this.ball) return;
    const mats = this.world.materials, stage = this.stage, ball = icosphere(5), hearts = (this.hearts = LANDS.map((l) => fromLatLon(l.at[0], l.at[1]))), of = landOf(ball, hearts, REACH), F = ball.faces, P = ball.verts, n = F.length / 3;
    // the ball: three points a triangle, each triangle one colour — its land's holder's, or the sea
    const pos = new Float32Array(n * 9), nor = new Float32Array(n * 9), col = new Float32Array(n * 12), uv = new Float32Array(n * 6);
    this.facesOf = LANDS.map(() => []);
    for (let f = 0; f < n; f++) {
      for (let k = 0; k < 3; k++) { const v = F[f * 3 + k] * 3; for (let c = 0; c < 3; c++) { pos[f * 9 + k * 3 + c] = P[v + c] * R; nor[f * 9 + k * 3 + c] = P[v + c]; } }
      if (of[f] >= 0) this.facesOf[of[f]].push(f);
      const deep = 0.85 + 0.3 * (((f * 2654435761) >>> 0) % 100) / 100;
      for (let k = 0; k < 3; k++) { col[f * 12 + k * 4] = SEA[0] * deep; col[f * 12 + k * 4 + 1] = SEA[1] * deep; col[f * 12 + k * 4 + 2] = SEA[2] * deep; col[f * 12 + k * 4 + 3] = 1; }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
    geo.computeBoundingSphere();
    this.ball = new THREE.Mesh(geo, mats.paint);
    this.ball.name = 'lands-ball'; this.ball.frustumCulled = false;
    stage.add(this.ball);
    // the borders: a dark line between two lands, a paler one along a coast; a ridge of small peaks where mountains shut one
    const lines = [], coast = [], peaks = new Parts(), pk = peaks.get('paint'), at = (i, k = 1.004) => [P[i * 3] * R * k, P[i * 3 + 1] * R * k, P[i * 3 + 2] * R * k];
    for (const [key, [f1, f2]] of edgesOf(ball)) {
      const a = of[f1], b = of[f2];
      if (a === b) continue;
      const i = Math.floor(key / 65536), j = key % 65536;
      if (a < 0 || b < 0) { coast.push(...at(i), ...at(j)); continue; }
      lines.push(...at(i), ...at(j));
      if (LANDS[a].shut.includes(b)) { const m = [(P[i * 3] + P[j * 3]) / 2, (P[i * 3 + 1] + P[j * 3 + 1]) / 2, (P[i * 3 + 2] + P[j * 3 + 2]) / 2], l = Math.hypot(...m), u = m.map((c) => c / l); pk.tint(0.36, 0.3, 0.28, 1).rod(V(u[0] * R * 0.998, u[1] * R * 0.998, u[2] * R * 0.998), V(u[0] * (R + 0.7), u[1] * (R + 0.7), u[2] * (R + 0.7)), 0.34, 5); pk.tint(1.1, 1.1, 1.15, 1).rod(V(u[0] * (R + 0.7), u[1] * (R + 0.7), u[2] * (R + 0.7)), V(u[0] * (R + 1.05), u[1] * (R + 1.05), u[2] * (R + 1.05)), 0.14, 5); }
    }
    const line = (list, color, opacity) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, toneMapped: false })); m.frustumCulled = false; stage.add(m); };
    line(lines, 0x14100c, 0.85); line(coast, 0xd8e6f0, 0.5);
    // the cities: a tower at the heart of the land — the home of an empire taller, a gold ball on it; the fords: stepping stones across the water
    hearts.forEach((h, i) => {
      const c = LANDS[i].city;
      if (!c) return;
      const a = V(h[0] * R, h[1] * R, h[2] * R), b = V(h[0] * (R + (c === 2 ? 1.5 : 1.0)), h[1] * (R + (c === 2 ? 1.5 : 1.0)), h[2] * (R + (c === 2 ? 1.5 : 1.0)));
      pk.tint(0.92, 0.9, 0.84, 1).rod(a, b, c === 2 ? 0.42 : 0.32, 6);
      if (c === 2) pk.tint(1.7, 1.3, 0.25, 1).rod(b, V(h[0] * (R + 1.95), h[1] * (R + 1.95), h[2] * (R + 1.95)), 0.26, 6);
    });
    LANDS.forEach((l, a) => l.over.forEach((b) => { if (a > b) return; const ha = hearts[a], hb = hearts[b]; for (let k = 1; k < 14; k++) { const t = k / 14, p = [ha[0] + (hb[0] - ha[0]) * t, ha[1] + (hb[1] - ha[1]) * t, ha[2] + (hb[2] - ha[2]) * t], len = Math.hypot(...p), u = p.map((c) => c / len); if (hearts.some((h) => h[0] * u[0] + h[1] * u[1] + h[2] * u[2] > Math.cos(REACH * 0.8))) continue; pk.tint(1.25, 1.15, 0.8, 1).rod(V(u[0] * R * 0.999, u[1] * R * 0.999, u[2] * R * 0.999), V(u[0] * (R + 0.12), u[1] * (R + 0.12), u[2] * (R + 0.12)), 0.3, 6); } }));
    stage.add(peaks.toMeshes(mats, { name: 'lands-marks' }));
    // the plates: one sheet for the 130, a small square over each land that faces whoever looks
    const sheet = document.createElement('canvas'); sheet.width = CELL.w * CELL.cols; sheet.height = CELL.h * Math.ceil(N / CELL.cols);
    this.sheet = sheet; this.ink = sheet.getContext('2d');
    this.tex = new THREE.CanvasTexture(sheet); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4;
    const lp = new Float32Array(N * 12), lu = new Float32Array(N * 8), li = [];
    for (let i = 0; i < N; i++) { const u0 = (i % CELL.cols) / CELL.cols, v1 = 1 - Math.floor(i / CELL.cols) / (sheet.height / CELL.h), u1 = u0 + 1 / CELL.cols, v0 = v1 - CELL.h / sheet.height; lu.set([u0, v0, u1, v0, u1, v1, u0, v1], i * 8); li.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3).setUsage(THREE.DynamicDrawUsage)); lg.setAttribute('uv', new THREE.BufferAttribute(lu, 2)); lg.setIndex(li);
    this.plates = new THREE.Mesh(lg, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false }));
    this.plates.frustumCulled = false; this.plates.renderOrder = 30;
    stage.add(this.plates);
    this.said = new Array(N).fill('');
    this.shown = new Array(N).fill('');
    stage.updateMatrixWorld(true);
  }

  /** Paints the plate of land `i`: what stands there, as `text` says it ('' : nothing is known), with small signs for a fort, ships, a city. */
  _plate(i, text, tone, fort, ships) {
    const key = `${text}|${tone}|${fort}|${ships}`;
    if (this.said[i] === key) return;
    this.said[i] = key;
    const c = this.ink, x = (i % CELL.cols) * CELL.w, y = Math.floor(i / CELL.cols) * CELL.h;
    c.clearRect(x, y, CELL.w, CELL.h);
    c.fillStyle = 'rgba(12, 14, 24, 0.82)'; c.beginPath(); if (c.roundRect) c.roundRect(x + 6, y + 6, CELL.w - 12, CELL.h - 12, 12); else c.rect(x + 6, y + 6, CELL.w - 12, CELL.h - 12); c.fill();
    c.strokeStyle = tone; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 ${text.length > 3 ? 20 : 30}px system-ui, sans-serif`;
    c.fillText(text || '?', x + CELL.w / 2 - (fort || ships ? 10 : 0), y + CELL.h / 2 + 1);
    // (forts: so many small squares; ships: a hull and their number)
    for (let k = 0; k < fort; k++) { c.fillStyle = '#f2c14e'; c.fillRect(x + CELL.w - 24, y + 12 + k * 9, 8, 7); }
    if (ships) { c.fillStyle = '#7fd3ff'; c.beginPath(); c.moveTo(x + CELL.w - 30, y + CELL.h - 20); c.lineTo(x + CELL.w - 10, y + CELL.h - 20); c.lineTo(x + CELL.w - 14, y + CELL.h - 12); c.lineTo(x + CELL.w - 26, y + CELL.h - 12); c.closePath(); c.fill(); c.font = '700 12px system-ui, sans-serif'; c.fillText(String(ships), x + CELL.w - 37, y + CELL.h - 16); }
    this.tex.needsUpdate = true;
  }

  /** Puts the planet as the session has it: the colour of each land, its plate — as far as the player knows —, what is aimed at and what may be reached. */
  _draw(S) {
    const g = S.game, col = this.ball.geometry.attributes.color, C = col.array;
    if (!g) return;
    let dirty = false;
    for (let i = 0; i < N; i++) {
      const o = g.own[i], lit = i === S.aim ? 1.45 : S.reach?.includes(i) ? 1.25 : i === S.from ? 1.35 : 1, key = `${o}|${lit}`;
      if (this.shown[i] !== key) {
        this.shown[i] = key; dirty = true;
        // (nobody's: grey, with a little of the colour of its region — the seven regions are seen at a glance)
        const tone = o >= 0 ? EMPIRES[o].tone : NOBODY.map((c, q) => c * 0.74 + EMPIRES[LANDS[i].region].tone[q] * 0.26), k = SHADE[LANDS[i].terrain] * lit * (o >= 0 ? 1 : 0.9);
        for (const f of this.facesOf[i]) { const q = 0.94 + 0.12 * (((f * 40503) >>> 0) % 100) / 100; for (let v = 0; v < 3; v++) { C[f * 12 + v * 4] = tone[0] * k * q; C[f * 12 + v * 4 + 1] = tone[1] * k * q; C[f * 12 + v * 4 + 2] = tone[2] * k * q; } }
      }
      // (its plate: one's own numbers, a word for what stands beside one's lands, a question mark for the rest)
      const know = S.me >= 0 ? knows(g, S.me, i) : 2, tone = o >= 0 ? `rgb(${EMPIRES[o].tone.map((c) => Math.min(255, Math.round(c * 255))).join()})` : '#b8b2a4';
      this._plate(i, know === 2 ? String(g.arm[i]) : know === 1 ? roughly(g.arm[i]) : '', tone, know === 2 ? g.fort[i] : 0, know === 2 ? g.ships[i] : 0);
    }
    if (dirty) col.needsUpdate = true;
  }

  /** The plates face the camera — as the session has just placed it —; those round the back of the ball are folded away. */
  _face(camera) {
    if (!this.plates) return;
    const P = this.plates.geometry.attributes.position, A = P.array, e = camera.matrixWorld.elements, rx = e[0], ry = e[1], rz = e[2], ux = e[4], uy = e[5], uz = e[6];
    const cx = camera.position.x - WORLD.at.x, cy = camera.position.y - WORLD.at.y, cz = camera.position.z - WORLD.at.z, cl = Math.hypot(cx, cy, cz), w = 1.45 * (cl / 70), h = w * (CELL.h / CELL.w), rim = Math.min(0.9, R / cl + 0.14); // (rim: nearer the edge of the ball than that, a plate would hang over the sea)
    for (let i = 0; i < N; i++) {
      const hh = this.hearts[i], facing = (hh[0] * cx + hh[1] * cy + hh[2] * cz) / cl, k = facing > rim ? 1 : 0, px = hh[0] * (R + 1.5), py = hh[1] * (R + 1.5), pz = hh[2] * (R + 1.5);
      A.set([px - rx * w * k - ux * h * k, py - ry * w * k - uy * h * k, pz - rz * w * k - uz * h * k, px + rx * w * k - ux * h * k, py + ry * w * k - uy * h * k, pz + rz * w * k - uz * h * k, px + rx * w * k + ux * h * k, py + ry * w * k + uy * h * k, pz + rz * w * k + uz * h * k, px - rx * w * k + ux * h * k, py - ry * w * k + uy * h * k, pz - rz * w * k + uz * h * k], i * 12);
    }
    P.needsUpdate = true;
  }

  setBest(seasons) { this.best = seasons || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  nextStart() { return nextStart(this.clock(), WORLD.every, ROUNDS); }
  update() { const s = this.session; this.stage.visible = !!s; if (s && this.ball) this._draw(s.table); }

  /**
   * A game is asked for: the player is taken up to the planet. One chooses an empire (or takes up the conquest one
   * left), and plays it against the six others. Returns the session — the driver of the player (see
   * src/extras/plug.js): step, camera, line, over (`score`: the seasons the conquest took), ended, drop, close, auto.
   */
  open(player, io) {
    const L = WORLD, back = this.gate, hud = this.app?.hud, rig = this.app?.rig;
    this._planet();
    this.shown.fill(''); this.said.fill('');
    const S = { game: null, me: -1, aim: -1, from: -1, mode: '', reach: null, menu: false, phase: 'choose', lat: 0.35, lon: 0, far: 74, wait: 0, after: 0, yaw: rig?.yaw ?? 0, pitch: rig?.pitch ?? 0, news: [], pace: 0 };
    const store = { get: () => { try { return JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(SAVE, JSON.stringify(v)); else localStorage.removeItem(SAVE); } catch { /* no storage: nothing is kept */ } } };
    const say = (text, ms = 3600) => io.note(text, ms);
    const name = (e) => (e < 0 ? 'nobody' : e === S.me ? 'you' : EMPIRES[e].name);
    /** Turns the planet so that land `i` is under one's eyes. */
    const look = (i) => { const [lat, lon] = LANDS[i].at; S.lat = (lat * Math.PI) / 180; S.lon = (lon * Math.PI) / 180; };
    const begin = (g, me) => { S.game = g; S.me = me; S.phase = 'play'; look(HOMES[me]); this.shown.fill(''); say(`You are ${EMPIRES[me].name}. ${EMPIRES[me].way}`, 7000); };
    /** One order of one's own: given if the rules allow it, said if they do not; what a battle did is said. */
    const order = (o) => {
      const g = S.game, why = refuses(g, o);
      if (why) { say(`That cannot be done: ${why}.`); io.play('hit', { volume: 0.3 }); return null; }
      const r = give(g, o);
      if (r.fought) { io.play(r.won ? 'whack' : 'fail', { volume: 0.6 }); say(r.won ? `${LANDS[r.to].name} is yours: ${r.left} of your armies hold it${r.taken ? `, and ${r.taken} ship${r.taken === 1 ? '' : 's'} in its harbour` : ''}.${r.fallen !== undefined ? ` ${EMPIRES[r.fallen].name} is no more.` : ''}` : `Beaten back at ${LANDS[r.to].name}: ${r.lost} armies lost, ${r.fell} of theirs.`, 4600); }
      else if (o.t !== 'end') io.play('pick');
      return r;
    };
    /** What may be done at the land one aims at: a list to choose from. */
    const menu = async (at) => {
      const g = S.game, e = S.me, E = EMPIRES[e];
      if (!hud || S.menu || g.turn !== e || g.winner >= 0) return;
      S.menu = true;
      const pick = async (title, lead, items) => { const i = await hud.choose(title, lead, items.map((it) => ({ label: it.label, note: it.note || '', color: it.color || [0.5, 0.55, 0.6] })), { rows: true, close: 'Close' }); return i === null || i === undefined ? null : items[i]; };
      try {
        const standing = () => g.playing.filter((p) => g.alive[p]).sort((a, b) => landsOf(g, b) - landsOf(g, a)).map((p) => `${p === e ? 'You' : EMPIRES[p].name}: ${landsOf(g, p)} lands`).join(' · ');
        const end = { label: 'End the turn', note: 'The other empires play, then it is yours again', run: () => { order({ t: 'end' }); S.from = -1; S.mode = ''; S.reach = null; store.set({ g, me: e }); } };
        // ---- a march or a sail one has begun: here is where it goes
        if (S.mode && S.from >= 0 && at >= 0 && at !== S.from) {
          const from = S.from, way = S.mode === 'sail' ? 'sail' : wayBetween(e, from, at), most = S.mode === 'sail' ? Math.min(g.idle[from], g.docked[from] * E.carry) : g.idle[from];
          const why = refuses(g, { t: S.mode, from, to: at, n: 1 });
          if (why) { say(`Not there: ${why}.`); return; }
          const foe = g.own[at] !== e, know = knows(g, e, at), fc = (n) => (foe && know === 2 ? forecast(attackOf(g, e, at, way), defenceOf(g, at), n, g.arm[at]) : null);
          const counts = [...new Set([most, Math.ceil(most / 2), 1])].filter((n) => n >= 1);
          const got = await pick(`${S.mode === 'sail' ? 'Sail' : 'March'} from ${LANDS[from].name} to ${LANDS[at].name}`, foe ? `${LANDS[at].name} is ${name(g.own[at])}'s: ${know === 2 ? `${g.arm[at]} armies, fort ${g.fort[at]}` : know === 1 ? `${roughly(g.arm[at])} armies — a spy would say how many` : 'nothing is known of what stands there — a spy would say'}, ${TERRAIN[LANDS[at].terrain].name}.${way === 'sail' && e !== 1 ? ' A landing is worth three quarters of a march.' : way === 'ford' ? ' Across a ford: a little less.' : ''}` : 'It is yours: they move in, and march again next turn.',
            [...counts.map((n) => { const f = fc(n); return { label: `${n === most ? 'All ' : ''}${n} arm${n === 1 ? 'y' : 'ies'}`, note: f ? `${pct(f.win)} to take it · about ${Math.round(f.left)} left` : foe ? 'the chances are not known' : '', color: f ? (f.win > 0.7 ? [0.3, 0.8, 0.4] : f.win > 0.45 ? [0.9, 0.7, 0.2] : [0.9, 0.3, 0.25]) : undefined, run: () => { order({ t: S.mode, from, to: at, n }); if (!(g.idle[from] > 0)) { S.from = -1; S.mode = ''; S.reach = null; } } }; }), { label: 'Not now', note: 'Choose another land', run: () => { S.from = -1; S.mode = ''; S.reach = null; } }]);
          got?.run();
          return;
        }
        if (at < 0) { const got = await pick(`Year ${g.year} · ${L.seasons[g.season]}`, standing(), [end]); got?.run?.(); return; }
        const l = LANDS[at], T = TERRAIN[l.terrain];
        if (g.own[at] === e) {
          // ---- a land of one's own
          const items = [];
          if (g.idle[at] > 0) items.push({ label: 'March from here…', note: `${g.idle[at]} rested arm${g.idle[at] === 1 ? 'y' : 'ies'} · then aim at a neighbour`, color: [0.3, 0.8, 0.4], run: () => { S.from = at; S.mode = 'march'; S.reach = [...l.next.filter((b) => wayBetween(e, at, b)), ...l.over]; say('Now aim at a land beside it, and choose.', 2600); } });
          if (g.idle[at] > 0 && g.docked[at] > 0) items.push({ label: 'Sail from here…', note: `${g.docked[at]} ship${g.docked[at] === 1 ? '' : 's'}: up to ${Math.min(g.idle[at], g.docked[at] * E.carry)} armies, to any coast`, color: [0.3, 0.7, 0.95], run: () => { S.from = at; S.mode = 'sail'; S.reach = LANDS.map((q, i) => (q.coast && i !== at ? i : -1)).filter((i) => i >= 0); say('Now aim at any coast, and choose.', 2600); } });
          if (l.city) { const most = Math.floor(g.gold[e] / E.army); for (const n of [...new Set([1, 3, most])].filter((q) => q >= 1 && q <= most)) items.push({ label: `Raise ${n} arm${n === 1 ? 'y' : 'ies'}`, note: `${n * E.army} gold · they march next turn`, color: [0.9, 0.7, 0.2], run: () => order({ t: 'raise', at, n }) }); }
          if (l.city && l.coast && g.gold[e] >= E.ship) items.push({ label: 'Build a ship', note: `${E.ship} gold · it carries ${E.carry} armies to any coast, and fights nobody`, color: [0.3, 0.7, 0.95], run: () => order({ t: 'ship', at }) });
          if (g.fort[at] < L.forts && g.gold[e] >= costOf(g, { t: 'fort', at })) items.push({ label: 'Fortify', note: `${costOf(g, { t: 'fort', at })} gold · fort ${g.fort[at]} → ${g.fort[at] + 1}: half as hard again to take`, run: () => order({ t: 'fort', at }) });
          const got = await pick(`${l.name} — yours`, `${T.name}${l.city ? (l.city === 2 ? ', the home of an empire' : ', a city') : ''} · ${g.arm[at]} armies (${g.idle[at]} rested) · fort ${g.fort[at]} · ${g.ships[at]} ship${g.ships[at] === 1 ? '' : 's'} · yields ${l.gold} · you have ${g.gold[e]} gold`, [...items, end]);
          got?.run?.();
          return;
        }
        // ---- somebody else's, or nobody's: attack it from a land beside it, or have it spied on
        const know = knows(g, e, at), items = [];
        for (const a of [...l.next, ...l.over]) {
          if (g.own[a] !== e || !(g.idle[a] > 0)) continue;
          const way = wayBetween(e, a, at);
          if (!way) continue;
          const n = g.idle[a], f = know === 2 ? forecast(attackOf(g, e, at, way), defenceOf(g, at), n, g.arm[at]) : null;
          items.push({ label: `Attack from ${LANDS[a].name} · ${n} arm${n === 1 ? 'y' : 'ies'}`, note: f ? `${pct(f.win)} to take it · about ${Math.round(f.left)} left` : 'the chances are not known: have it spied on', color: f ? (f.win > 0.7 ? [0.3, 0.8, 0.4] : f.win > 0.45 ? [0.9, 0.7, 0.2] : [0.9, 0.3, 0.25]) : [0.6, 0.6, 0.6], run: () => order({ t: 'march', from: a, to: at, n }) });
        }
        if (know < 2 && !refuses(g, { t: 'spy', at })) items.push({ label: 'Have it spied on', note: `${costOf(g, { t: 'spy', at })} gold · its armies, its forts and its ships, known until spring`, color: [0.5, 0.35, 0.8], run: () => { if (order({ t: 'spy', at })) say(`${l.name}: ${g.arm[at]} armies, fort ${g.fort[at]}, ${g.ships[at]} ship${g.ships[at] === 1 ? '' : 's'}.`, 4200); } });
        const got = await pick(`${l.name} — ${g.own[at] < 0 ? 'nobody\'s' : EMPIRES[g.own[at]].name}`, `${T.name}${l.city ? (l.city === 2 ? ', the home of an empire' : ', a city') : ''} · ${know === 2 ? `${g.arm[at]} armies, fort ${g.fort[at]}, ${g.ships[at]} ships` : know === 1 ? `${roughly(g.arm[at])} armies` : 'nothing is known of what stands there'} · yields ${l.gold}${g.own[at] >= 0 ? ` · ${EMPIRES[g.own[at]].name}: ${landsOf(g, g.own[at])} lands` : ''}`, [...items, end]);
        got?.run?.();
      } finally { S.menu = false; }
    };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start: this.nextStart(), riding: false, anim: ANIM.idle, state: S, table: S, auto: false, unseen: true,
      instance: 1 + Math.floor(Math.random() * 1e9), // (each conquest is one's own: nobody shares it)
      tell: () => [S.game ? 1 : 0, S.me, S.game ? landsOf(S.game, S.me) : 0],
      step: (dt, pl, control) => {
        const inp = pl.input, g = S.game;
        // ---- before the game: an empire to choose — or the conquest one left, to take up again
        // (the player that plays by itself, in the checks, takes an empire at once — whatever list is open)
        if (S.phase === 'choose' && session.auto && !S.game) { begin(newGame(1 + Math.floor(this.clock() / 1000) % 9973), 2); S.menu = false; hud?.closeChoice?.(); }
        if (S.phase === 'choose' && !S.menu) {
          if (session.auto || !hud) begin(newGame(1 + Math.floor(this.clock() / 1000) % 9973), 2);
          else {
            S.menu = true;
            (async () => {
              const kept = store.get();
              if (kept?.g && kept.g.winner < 0 && Array.isArray(kept.g.own) && kept.g.own.length === N) {
                const i = await hud.choose(L.name, `A conquest of yours is waiting: ${EMPIRES[kept.me].name}, year ${kept.g.year}, ${landsOf(kept.g, kept.me)} lands.`, [{ label: 'Take it up again', note: 'From where you left it', color: [0.3, 0.8, 0.4] }, { label: 'A new conquest', note: 'The one that waits is given up', color: [0.9, 0.5, 0.2] }], { rows: true, close: 'Not now' });
                if (S.game) return;
                if (i === 0) { S.menu = false; begin(kept.g, kept.me); return; }
                if (i === null) { S.menu = false; session.ended = true; return; }
              }
              const i = await hud.choose(`${L.name} — choose your empire`, 'Seven empires, one planet of 130 lands. Each has its region, its prices and a way of its own; the six you do not choose play against you. Hold 66 lands and the planet is yours.', EMPIRES.map((E, k) => ({ label: `${E.name} · ${REGIONS[k].name}`, note: `army ${E.army} gold, ship ${E.ship} · ${E.way}`, color: E.tone })), { rows: true, close: 'Not now' });
              if (S.game) return;
              S.menu = false;
              if (i === null || i === undefined) { session.ended = true; return; }
              begin(newGame(1 + Math.floor(this.clock() / 1000) % 9973), i);
            })();
          }
        }
        if (g && S.phase === 'play') {
          if (g.winner >= 0) { S.phase = 'over'; const won = g.winner === S.me; io.play(won ? 'bell' : 'fail'); say(won ? `The planet is yours, in ${seasonsOf(g)} seasons — ${landsOf(g, S.me)} lands.` : `${EMPIRES[g.winner].name} holds the planet. Your conquest ends in the year ${g.year}.`, 8000); store.set(null); }
          else if (!g.alive[S.me]) { S.phase = 'over'; io.play('fail'); say('Your last land is taken: your empire is no more.', 7000); store.set(null); }
          else if (g.turn !== S.me || session.auto) {
            // ---- an empire nobody here plays: its whole turn, a moment after the last (one's own, in the checks: bold, against empires that never attack)
            S.wait -= dt;
            if (S.wait <= 0) {
              const e = g.turn, mine = e === S.me, before = landsOf(g, S.me);
              for (const o of empireTurn(g, mine ? 1 : session.auto ? -3 : 0.5)) { if (refuses(g, o)) continue; const r = give(g, o); if (r.fought && r.won && r.against === S.me) say(`${EMPIRES[e].name} takes ${LANDS[r.to].name} from you.`, 3600); if (g.winner >= 0) break; }
              if (!mine && landsOf(g, S.me) < before) io.play('hit', { volume: 0.5 });
              S.wait = mine ? 1.2 : session.auto ? 0 : 0.35;
              if (g.turn === S.me && !session.auto && g.winner < 0) { io.play('tick'); if (g.season === 0) say(`Spring of the year ${g.year}: ${incomeOf(g, S.me)} gold comes in. You have ${g.gold[S.me]}.`, 4200); }
            }
          } else if (control && !S.menu) {
            // ---- one's own turn: the planet turns under one's eyes; a key opens what may be done where one aims
            S.lon -= inp.move.x * dt * 0.9; S.lat = clamp(S.lat + inp.move.y * dt * 0.8, -1.45, 1.45);
            if (inp.jump) menu(S.aim);
          }
        }
        if (S.phase === 'over') { S.after += dt; if (!session.over) { session.over = true; session.score = g && g.winner === S.me ? seasonsOf(g) : 0; } if (S.after > 7) session.ended = true; }
        // (the mouse turns the planet too: what the camera of the walk would have turned by)
        if (rig) { let dy = rig.yaw - S.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (control && !S.menu) { S.lon += dy * 0.6; S.lat = clamp(S.lat - (rig.pitch - S.pitch) * 0.6, -1.45, 1.45); } S.yaw = rig.yaw; S.pitch = rig.pitch; S.far = 52 + clamp(rig.distance ?? 7, 2.2, 16) * 4.2; }
        // ---- what one aims at: the land under the middle of the picture
        const c = [Math.cos(S.lat) * Math.cos(S.lon), Math.sin(S.lat), Math.cos(S.lat) * Math.sin(S.lon)];
        let best = -1, bd = Math.cos(REACH);
        for (let i = 0; i < N; i++) { const h = this.hearts[i], d = h[0] * c[0] + h[1] * c[1] + h[2] * c[2]; if (d > bd) { bd = d; best = i; } }
        S.aim = best; S.eye = c;
        // (one's robot waits under the planet, out of the picture)
        pl.pos.set(L.at.x, L.at.y - R - 14, L.at.z); pl.yaw = 0; pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        const a = S.aim, here = g && a >= 0 ? `${LANDS[a].name} (${g.own[a] === S.me ? `yours, ${armies(g.arm[a])}` : `${g.own[a] < 0 ? 'nobody\'s' : EMPIRES[g.own[a]].name}${knows(g, S.me, a) === 2 ? `, ${armies(g.arm[a])}` : knows(g, S.me, a) === 1 ? `, ${roughly(g.arm[a])} armies` : ''}`})` : 'the sea';
        session.line = !g ? `${L.name} · choose your empire` : S.phase === 'over' ? `${L.name} · ${g.winner === S.me ? `the planet is yours in ${seasonsOf(g)} seasons` : 'your conquest is over'}`
          : `Year ${g.year} · ${L.seasons[g.season]} · ${g.turn === S.me ? (S.mode ? `${S.mode === 'sail' ? 'sailing' : 'marching'} from ${LANDS[S.from].name}: aim, and choose` : 'your turn') : `${EMPIRES[g.turn].name} plays`} · ${g.gold[S.me]} gold · ${landsOf(g, S.me)} of ${L.win} lands · ${here}`;
      },
      /** The camera: over the land one aims at, looking down at the planet. */
      camera: (cam) => {
        const c = S.eye || [1, 0, 0], tall = cam.aspect < 1, far = S.far * (tall ? 1.35 : 1);
        cam.position.set(L.at.x + c[0] * far, L.at.y + c[1] * far, L.at.z + c[2] * far);
        cam.up.set(0, 1, 0); cam.lookAt(L.at.x, L.at.y, L.at.z);
        cam.updateMatrixWorld();
        this._face(cam);
        return tall ? 60 : 50;
      },
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { if (S.game && S.game.winner < 0 && S.me >= 0 && S.game.alive[S.me] && !session.auto) store.set({ g: S.game, me: S.me }); if (this.session === session) { this.session = null; this.stage.visible = false; } },
    };
    this.session = session;
    session.step(0, player, false);
    this.stage.visible = true;
    return session;
  }
}
