// Still Humming: watched live (§15 of the spec). Every browser with the switch on keeps an ear on what those down
// there tell (wire.js: the films, the beacons) and draws, by itself, from the same code as the player: the big
// screen by the lift (whom the director features, or, when nobody is down there, the map, the demo, the board), the
// marquee, the full-screen "Watch" view, and — for who is down there too — the others in one's own room. Nothing
// but a few numbers travels; no picture is ever sent.
//
//   E at the screen (within 9 m of it, while somebody is down there): "Watch Alice" — the one on the screen; L:
//   "Watch Bob" — the next. Watching: ← → the others, Space or a tap cheers, E or Esc stops. One's robot stays
//   where it stood, turned to the screen (a small driver holds it), and says once a second whom it watches (the
//   beacon, kind 11 of the relay), so that the player knows who watches.
import * as THREE from 'three';
import { ANIM, EMOTE_LIST, AVATAR_COLORS } from '../../../../player/Character.js';
import { hatOf } from '../../../../../server/items.js';
import { worldClock } from '../gates.js';
import { GAMES } from '../../../../extras/mates.js';
import { keysHelp } from '../../../../extras/help.js';
import { ROOMS, ROOM_PX, POSE, GEAR, newRun, advance, routeBot, darkAtRoom, readSave, SAVE_KEY, foundOf, gearOf, TOTALS, UNDER, liftOfHeads, hurtKindAt } from './rules.js';
import { Ear, BEACON, featured, SLOT, TICK, leftOnOf } from './wire.js';
import { drawScene, drawMap, drawSkyline, text, bubble, textWidth, burstOf, INK } from './draw.js';
import { REGIONS, ABILITIES, WORDS, KEYS, SCREEN } from './rooms.js';
import { drawRide, rideOf } from './end.js';

const W = ROOM_PX.w, H = ROOM_PX.h;
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
const CHEER = EMOTE_LIST.findIndex((e) => e.id === 'cheer');
const nameOf = (peer, id) => (peer?.name || `Robot ${id}`).toUpperCase();
/** A watched player's room as it sees it (robotOf's r), the others in it — or, riding an express cage after the end, its ride in the dark. */
function scene(ctx, r, others, lamps) {
  const ride = rideOf(r.s.room, r.s.x, r.s.pose, r.s.done);
  if (ride) drawRide(ctx, r.s.t / 1000, ride.up, r.robot);
  else drawScene(ctx, { room: r.s.room, bits: r.s.bits, t: r.s.t / 1000, robots: [...others, r.robot], lamps, lift: r.lift, riders: [r.robot], done: !!r.s.done });
}

export class Watching {
  constructor(app, under) {
    this.app = app;
    this.under = under;
    this.ear = new Ear({ darkAt: darkAtRoom, rooms: ROOMS.length, all: TOTALS.all }); // (a message that names a room the cave has not, or more found than it holds, is not heard)
    this.said = new Map(); // visitor → { text, at (ms, performance) }: a chat line or an emote, over its robot 4 s
    this.cheers = []; // [{ name, at }]: watchers who cheered me (performance ms)
    this.lines = []; // [{ text, at }]: what a watcher of mine said
    this.wired = null;
    this.screen = { featured: null, cut: -1e9, slot: -1, banner: null, last: 0, panel: null, demo: null, board: null, boardAt: -1e9, drawnAt: 0 };
    this.watching = null; // { id, since, upAt, awayAt, left }
    this.liveAt = null; // (shared ms) the last frame somebody was live down there: the idle loop of the screen starts from it
    this.leftOn = null; // { key, name, at (shared ms) }: who reached the switch lately — for a minute, "ALICE LEFT IT ON!" (§12)
    this.lastCheer = -1e9;
    this.beaconAt = 0;
  }

  // ------------------------------------------------------------------------------------------------ the ear
  /** Listens to the presence (again, when it changes: a new room, a reconnection). */
  wire() {
    const p = this.app.presence;
    if (!p || this.wired === p) return;
    this.wired = p;
    const k = GAMES.indexOf('under');
    p.on('thing', (e) => {
      if (!Array.isArray(e.d)) return;
      const now = worldClock();
      if (e.kind === 15 && e.d[0] === k) this.ear.hear(e.id, e.d.slice(1), now);
      else if (e.kind === BEACON) this.ear.beacon(e.id, e.d, now);
    });
    p.on('leave', (peer) => { this.ear.leave(peer.id); this.said.delete(peer.id); });
    p.on('emote', (e) => {
      const label = EMOTE_LIST[e.emote]?.label || '';
      this.said.set(e.id, { text: label === 'Cheer' ? '👏' : label, at: performance.now() });
      if (e.emote === CHEER && this.watchesMe(e.id)) { this.cheers.push({ name: nameOf(p.peers.get(e.id), e.id), at: performance.now() }); this.app.audio?.play('tick', { volume: 0.35 }); }
    });
    p.on('chat', (e) => {
      this.said.set(e.id, { text: e.text, at: performance.now() });
      if (this.watchesMe(e.id)) this.lines.push({ text: SCREEN.said(nameOf(e.peer, e.id), e.text), at: performance.now() });
    });
  }

  /** Does visitor `id` watch me (its beacon names me)? */
  watchesMe(id) { const me = this.app.presence?.id; return !!me && this.ear.watchers(me, worldClock()).includes(id); }
  /** The names of who watch the visitor `id`. */
  watchersOf(id) { const peers = this.app.presence?.peers; return this.ear.watchers(id, worldClock()).map((w) => nameOf(peers?.get(w), w)); }
  /** Those down there, with their visitor: [{ id, peer, name, film, room, found, gear, done, state, … }]. */
  players() {
    const peers = this.app.presence?.peers, list = [];
    for (const p of this.ear.players(worldClock())) { const peer = peers?.get(p.id); if (peer) list.push({ ...p, peer, name: nameOf(peer, p.id) }); }
    return list;
  }

  /** A player's robot as drawn at shared time `now` (ms): { s (its film's state), robot (for drawScene), lamp } or null. */
  robotOf(p, now, { mark = null, alpha = 1, name = true } = {}) {
    const s = p.film.at(now, 0); // (its clock runs once a frame, in frame())
    if (!s) return null;
    const said = this.said.get(p.id), peer = p.peer;
    const robot = { id: p.id, x: s.x, y: s.y, pose: s.pose, face: s.face, color: peer.color | 0, hat: hatOf(peer.flags | 0), gear: s.gear, name: name ? p.name : null, nameColor: hex(AVATAR_COLORS[peer.color | 0] ?? 0xffffff), alpha, t: s.t / 1000, mark, dots: s.dry > 300, seed: p.id * 0.37 };
    if (said && performance.now() - said.at < 4000) robot.say = said.text;
    if (s.pose === POSE.HURT) robot.burst = burstOf(hurtKindAt(s.room, s.x, s.y, s.gear, s.bits, s.t / 1000), s.room); // (the wire says only HURT: what hurt it, from where it is)
    // (its lift, where its film's headers have it — at rest, or on its way since the gesture that sent it)
    return { s, robot, lamp: s.gear & GEAR.lamp ? { x: s.x, y: s.y - 9 } : null, lift: liftOfHeads(p.film.heads, s.t) };
  }

  /** The others in a room of one's own cave, as drawn now (about half a second behind): robots, their lamps. */
  othersIn(room) {
    const now = worldClock(), robots = [], lamps = [];
    for (const p of this.players()) {
      if (p.state !== 'live' && p.state !== 'away') continue;
      const r = this.robotOf(p, now, { alpha: 0.6 });
      if (!r || r.s.room !== room || r.s.pose === POSE.UP) continue;
      robots.push(r.robot);
      if (r.lamp) lamps.push(r.lamp);
    }
    return { robots, lamps };
  }

  // ------------------------------------------------------------------------------------------- every frame
  /** Every frame: the ear wired, the robots in the shaft hidden, the screen and the marquee, the watching. */
  frame(dt, camera) {
    this.wire();
    const app = this.app, peers = app.presence?.peers, U = this.under;
    // (every browser hides a robot that stands in the shaft — its robot and its name —, by where it is: a player
    // whose tab sleeps stays hidden)
    if (peers) for (const peer of peers.values()) if (Number.isFinite(peer.y) && (peer.x - U.gate.x) ** 2 + (peer.z - (U.gate.z + 1.7)) ** 2 < 1.6 * 1.6 && peer.y < U.padY - 1) peer.ghostAt = performance.now();
    const players = this.players(), live = players.filter((p) => p.state === 'live'), now = worldClock();
    // (each film's playback clock runs once a frame, on the real time since the last frame — not on the frame's dt,
    // which the engine holds to 0.1 s: on a slow device the playback fell behind and leapt to catch up)
    const at = performance.now(), real = this._frameAt === undefined ? dt : Math.min(10, Math.max(0, (at - this._frameAt) / 1000));
    this._frameAt = at;
    this.clock = now; // (the shared time the films last ran to)
    for (const p of players) p.film.at(now, real);
    U.below = live.length;
    // somebody reached the switch: for a minute, for everyone near, the marquee says so, the screen too, the headframe's
    // bulbs chase (the ear knows it from the headers that brought it; it is kept here a minute, whatever is heard since)
    const L = leftOnOf(this.leftOn, this.ear.events(), now);
    if (L && L.key !== this.leftOn?.key) L.name = players.find((q) => q.id === L.id)?.name || nameOf(peers?.get(L.id), L.id); else if (L) L.name = this.leftOn.name;
    this.leftOn = L;
    if (live.length || U.session) this.liveAt = now; // (one's own run too: back up, one's own screen starts on the map)
    if (this.watching) this._watchFrame(players);
    else if (camera) this._screenFrame(camera, players);
    this._marquee(players);
    // the beacon: whom one watches, once a second
    if (this.watching && performance.now() - this.beaconAt > 1000) { this.beaconAt = performance.now(); app.presence?.sendThing?.(BEACON, 0, [this.watching.id]); }
    const t = performance.now();
    this.cheers = this.cheers.filter((c) => t - c.at < 2200);
    this.lines = this.lines.filter((l) => t - l.at < 4000);
  }

  // ------------------------------------------------------------------------------------------------ the screen
  _screenFrame(camera, players) {
    const U = this.under, S = U.screen;
    if (!S || U.session) return; // (never while one is oneself in the cave)
    const d = camera.position.distanceTo(S.centre);
    // (only while it is in view: 20 times a second within 40 m, 10 within 90 m, 3 beyond; at most 10 on a phone)
    const touch = !!document.getElementById('ui')?.classList.contains('touch');
    const every = 1000 / Math.min(touch ? 10 : 20, d < 40 ? 20 : d < 90 ? 10 : 3);
    const t = performance.now();
    if (t - S.drawnAt < every) return;
    const frustum = (this._frustum ||= new THREE.Frustum()), m = (this._m ||= new THREE.Matrix4());
    m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(m);
    if (!frustum.intersectsSphere(S.sphere)) return;
    S.drawnAt = t;
    if (this._drawScreen(S.ctx, players, d)) S.tex.needsUpdate = true; // (sent to the card only when its picture changed)
    // the bulbs chase a moment when something was found
    const chase = (this.screen.banner && t - this.screen.banner.at < 3000) || this.leftOn;
    S.bulbs[0].color.setRGB(...(chase && Math.floor(t / 150) % 2 ? [0.4, 0.3, 0.2] : [2.2, 1.8, 1.0]));
    S.bulbs[1].color.setRGB(...(chase && Math.floor(t / 150) % 2 === 0 ? [0.4, 0.3, 0.2] : [2.2, 1.8, 1.0]));
  }

  /** The picture of the big screen (256 × 160): whom the director features, live; or, nobody down there, the loop. → whether it was drawn anew. */
  _drawScreen(ctx, players, distance) {
    const now = worldClock(), t = performance.now(), D = this.screen, live = players.filter((p) => p.state === 'live');
    // the director: who found one of the eight lately, else each in turn — kept to the end of its slot
    const events = this.ear.events(), fresh = featured(live.map((p) => ({ id: p.id, state: p.state, onMap: p.onMap, still: p.still, dark: p.dark })), now, events);
    const slot = Math.floor(now / SLOT);
    let pick = D.featured;
    const recent = events.some((e) => e.id === fresh && now - e.at < 15000);
    if (slot !== D.slot || !live.some((p) => p.id === pick) || (recent && fresh !== pick)) { pick = fresh; D.slot = slot; }
    if (pick !== D.featured) { D.featured = pick; D.cut = t; }
    // (one of the eight found by whom is featured: a banner for 3 s; the switch: "BOB LEFT IT ON!")
    for (const e of events) if (e.what !== 'switch' && now - e.at < 3000 && (!D.banner || D.banner.key !== `${e.id}:${e.what}`)) { const p = players.find((q) => q.id === e.id); if (p) D.banner = { key: `${e.id}:${e.what}`, at: t, lines: SCREEN.found(p.name, ABILITIES[e.what].name) }; }
    const drawn = this._picture(ctx, players, live, distance, now, t, D);
    // (somebody left it on: for a minute, whatever the screen shows — a banner the first 8 s, then a strip at its top)
    const L = this.leftOn;
    if (L) { D.panel = null; if (now - L.at < 8000) this._banner(ctx, SCREEN.leftOn(L.name)); else { ctx.fillStyle = 'rgba(10, 8, 14, 0.85)'; ctx.fillRect(0, 0, W, 11); text(ctx, `${L.name} LEFT IT ON!`, W / 2, 2, '#ffe45c', { align: 'center' }); } return true; }
    return drawn;
  }

  /** The screen's picture under any banner: whom the director features, live — or, nobody down there, the loop. → whether it was drawn anew. */
  _picture(ctx, players, live, distance, now, t, D) {
    const p = live.find((q) => q.id === D.featured);
    if (p) {
      D.panel = null; // (the canvas holds a live picture: an idle panel is drawn anew when it comes back)
      const r = this.robotOf(p, now, { mark: `▼ ${p.name}`, name: false });
      if (!r) { this._snow(ctx); return true; }
      const others = [], lamps = r.lamp ? [r.lamp] : [];
      for (const q of players) if (q !== p && q.state === 'live') { const o = this.robotOf(q, now, { alpha: 0.7 }); if (o && o.s.room === r.s.room) { others.push(o.robot); if (o.lamp) lamps.push(o.lamp); } }
      scene(ctx, r, others, lamps);
      for (const o of [...others, r.robot]) if (o.say) bubble(ctx, o.say, o.x, o.y - 26);
      if (r.s.pose === POSE.READ) text(ctx, SCREEN.reading(p.name), W / 2, 6, INK.text, { align: 'center', shadow: '#000' });
      if (D.banner && t - D.banner.at < 3000) this._banner(ctx, D.banner.lines);
      this._band(ctx, p, live, r.s, distance);
      // (a cut to another player, or a signal that stalls: a quarter of a second of snow)
      if (r.s.dry > 900 && !D.stalled) { D.stalled = true; D.cut = t; } else if (r.s.dry === 0) D.stalled = false;
      if (t - D.cut < 250) this._snow(ctx);
      return true;
    }
    // nobody down there: a loop of 40 s — the map (20 s), the demo (14 s), the board (6 s) —, from the moment the last
    // one stopped being live (their last word, pose UP, or 2.5 s of silence: heard alike by everybody), so that the
    // screen is back on the map at once; if nobody was heard since this page opened, on the shared clock alone
    const from = this.liveAt ?? 0, k = ((((now - from) % 40000) + 40000) % 40000) / 1000, loop = now - k * 1000;
    if (k < 20) return this._idleMap(ctx, now);
    if (k < 34) return this._demo(ctx, now, loop + 20000);
    return this._board(ctx, distance);
  }

  /** This browser's own save of the cave ({ rooms, seen, … } or null), read and parsed at most every 2 s. */
  _save() {
    const t = performance.now();
    if (!this._saved || t - this._saved.at > 2000) { let save = null; try { save = readSave(localStorage.getItem(SAVE_KEY)).save; } catch { save = null; } this._saved = { at: t, save }; }
    return this._saved.save;
  }

  /** The band under the room: ● LIVE, who, where, how much found, the eight, who watches; the line towards the next cut. */
  _band(ctx, p, live, s, distance) {
    ctx.fillStyle = '#0b0910'; ctx.fillRect(0, H, W, 16);
    const room = ROOMS[s.room], blink = Math.floor(performance.now() / 600) % 2;
    const near = distance < 14 ? (document.getElementById('ui')?.classList.contains('touch') ? 'TAP: WATCH' : 'E: WATCH') : '';
    const b = SCREEN.band({ name: p.name, room: room ? room.name : '', found: s.found, also: live.filter((q) => q.id !== p.id).map((q) => q.name), watchers: this.ear.watchers(p.id, worldClock()).length, near });
    text(ctx, '●', 2, H + 1, blink ? '#ff4a3c' : '#7a2a24');
    text(ctx, b.live, 10, H + 1, INK.text);
    text(ctx, b.count, W - 2, H + 1, INK.stripe, { align: 'right' });
    for (let i = 0; i < 8; i++) { ctx.fillStyle = (s.gear >> i) & 1 ? INK.stripe : '#3a3328'; ctx.fillRect(2 + i * 6, H + 10, 5, 5); }
    if (b.more) text(ctx, b.more, 54, H + 9, '#cbbfa8');
    if (b.right) text(ctx, b.right, W - 2, H + 9, '#ffd76a', { align: 'right' });
    const f = (worldClock() % SLOT) / SLOT;
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(0, H, Math.round(W * f), 1);
  }
  /** A banner across the picture: a line or two (`lines`). */
  _banner(ctx, lines) {
    const h = 16 + lines.length * 9, y = Math.round(65 - h / 2);
    ctx.fillStyle = 'rgba(10, 8, 14, 0.85)'; ctx.fillRect(0, y, W, h); ctx.fillStyle = INK.stripe; ctx.fillRect(0, y, W, 1); ctx.fillRect(0, y + h - 1, W, 1);
    lines.forEach((s, i) => text(ctx, s, W / 2, y + 9 + i * 9, '#ffe45c', { align: 'center', shadow: '#000' }));
  }
  _snow(ctx, a = 1) {
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255; d[i] = d[i] * (1 - a) + v * a; d[i + 1] = d[i + 1] * (1 - a) + v * a; d[i + 2] = d[i + 2] * (1 - a) + v * a; }
    ctx.putImageData(img, 0, 0);
  }

  /**
   * Nobody down there — the map of the cave as the one who looks knows it, under the valley's skyline, and under the
   * map the invitation, a line each (SCREEN.idle: they fit). Drawn only when it changes: what is to be found blinks
   * on a map; a newcomer's panel stands still.
   */
  _idleMap(ctx, now) {
    const save = this._save(), touch = !!document.getElementById('ui')?.classList.contains('touch'), known = !!(save && save.seen);
    const key = `map:${known ? Math.floor(now / 333) : 0}:${known ? `${save.rooms.join()}:${save.seen}:${save.heard}` : ''}:${touch}`;
    if (this.screen.panel === key) return false;
    this.screen.panel = key;
    const you = known ? { found: foundOf({ rooms: save.rooms }), of8: bitsCount(gearOf({ rooms: save.rooms })) } : null;
    const lines = SCREEN.idle(you, touch), ink = [INK.text, '#cbbfa8', ...(you ? [INK.stripe] : []), '#ffe45c'], my = 15;
    ctx.fillStyle = '#0b0910'; ctx.fillRect(0, 0, W, 160);
    drawSkyline(ctx, 30, my - 18, 197, now / 1000); // (its three top rows, plain sky, above the picture)
    if (known) drawMap(ctx, 30, my, { rooms: save.rooms, seen: save.seen, heard: save.heard }, [], now / 1000);
    else {
      // (a newcomer sees only the shaft going down into the dark, and a question mark)
      const x = 30 + 3 * 33 + 14;
      ctx.fillStyle = '#2a2420'; ctx.fillRect(x, my + 2, 4, 60);
      ctx.fillStyle = '#c8322b'; ctx.fillRect(x - 3, my, 10, 2);
      text(ctx, '?', x, my + 68, '#f6e7b8', { k: 2 });
    }
    // (the lines under the cave, the last against the bottom: 129 … 159 with a map's four; a newcomer's three, wider apart)
    const step = lines.length > 3 ? 8 : 9;
    lines.forEach((s, i) => text(ctx, s, W / 2, 160 - 7 - step * (lines.length - 1 - i), ink[i], { align: 'center' }));
    return true;
  }

  /** The demo: the cave's own player plays A1 → A4, in the looker's own colour and hat — "THAT COULD BE YOU". */
  _demo(ctx, now, from) {
    let D = this.screen.demo;
    if (!D || D.from !== from) {
      D = this.screen.demo = { from, run: newRun(null, from / 1000), bot: routeBot() };
      const target = Math.floor(now / 1000 / UNDER.step);
      while (D.run.k < target - 1 && !D.run.up) advance(D.run, (D.run.k + 1) * UNDER.step, (r) => D.bot.input(r));
    }
    advance(D.run, now / 1000, (r) => D.bot.input(r));
    const run = D.run, room = run.view, o = { x: ROOMS[room].cell.c * W, y: ROOMS[room].cell.r * H };
    const robot = { x: run.b.x - o.x, y: run.b.y - o.y, pose: run.pose, face: run.b.face, color: this.app.me?.colorIndex ?? 0, hat: this.app.look?.hat ?? 0, gear: gearOf(run.p), t: now / 1000, me: true };
    drawScene(ctx, { room, bits: run.p.rooms[room] & 1023, t: now / 1000, robots: [robot] });
    this.screen.panel = null;
    ctx.fillStyle = '#0b0910'; ctx.fillRect(0, H, W, 16);
    text(ctx, SCREEN.demo[0], W / 2, H + 1, INK.stripe, { align: 'center' });
    text(ctx, SCREEN.demo[1], W / 2, H + 9, '#cbbfa8', { align: 'center' });
    return true;
  }

  /** The board: "MOST FOUND THIS WEEK", the first three (asked of the server at most once a minute, from close by). */
  _board(ctx, distance) {
    const B = this.app.fair?.boards?.under, t = performance.now();
    if (B && t - this.screen.boardAt > 60000 && distance < 60) {
      this.screen.boardAt = t;
      B.tops?.().then((tops) => { this.screen.board = (tops?.week || []).slice(0, 3); this.screen.panel = null; }).catch(() => {});
    }
    const key = `board:${JSON.stringify(this.screen.board)}`;
    if (this.screen.panel === key) return false;
    this.screen.panel = key;
    ctx.fillStyle = '#120e1c'; ctx.fillRect(0, 0, W, 160);
    const B2 = SCREEN.board;
    text(ctx, B2.title, W / 2, 18, INK.stripe, { align: 'center', k: 2 });
    const list = this.screen.board || [];
    if (!list.length) text(ctx, B2.none, W / 2, 70, INK.text, { align: 'center' });
    list.forEach((e, i) => { const [who, found] = B2.row(i + 1, e.name, Math.floor(e.score / 1e6)); text(ctx, who, 40, 56 + i * 22, i ? INK.text : '#ffe45c'); text(ctx, found, W - 40, 56 + i * 22, INK.text, { align: 'right' }); });
    text(ctx, B2.foot, W / 2, 146, '#cbbfa8', { align: 'center' });
    return true;
  }

  /** The marquee: NOW SHOWING / ALICE / PIER ROAD · 23 FOUND — or nobody, and the invitation. Redrawn when its words change. */
  _marquee(players) {
    const M = this.under.marquee;
    if (!M) return;
    const p = players.find((q) => q.id === this.screen.featured && q.state === 'live') || players.find((q) => q.state === 'live');
    const done = this.leftOn;
    const lines = done ? ['NOW SHOWING', `${done.name} LEFT IT ON!`, 'THE FAIR IS STILL ON'] : p ? ['NOW SHOWING', p.name, `${REGIONS[ROOMS[p.room]?.region]?.name || ''} · ${p.found} FOUND`] : ['NOW SHOWING: NOBODY', WORDS.marquee, 'TAKE THE LIFT'];
    const key = lines.join('|');
    if (M.text === key) return;
    M.text = key;
    const c = M.board.canvas, ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.fillStyle = '#1a1414'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(10, 10, w - 20, h - 20);
    for (let i = 0; i < 24; i++) { ctx.fillStyle = i % 2 ? '#ffd25c' : '#fff6d6'; ctx.beginPath(); ctx.arc(14 + (i * (w - 28)) / 23, 6, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(14 + (i * (w - 28)) / 23, h - 6, 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#1a1414'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = "800 24px 'Courier New', monospace"; ctx.fillText(lines[0], w / 2, 34, w - 40);
    ctx.fillStyle = '#c8322b'; ctx.font = "900 34px 'Courier New', monospace"; ctx.fillText(lines[1], w / 2, 66, w - 40);
    ctx.fillStyle = '#1a1414'; ctx.font = "800 20px 'Courier New', monospace"; ctx.fillText(lines[2], w / 2, 98, w - 40);
    M.board.mesh.material.map.needsUpdate = true;
  }

  // ---------------------------------------------------------------------------------------------- "Watch"
  /**
   * The two actions at the screen: E — the one on the screen; L — the next. While watching: E stops. (Asked before
   * the lift's own action: never by the lift — on its collar, its steps, within 4 m of its door —, where the cage is
   * for going down, whoever is below.)
   */
  sources() {
    const near = (p) => { const A = this.under.screen.watch; return (p.pos.x - A.x) ** 2 + (p.pos.z - A.z) ** 2 < A.r * A.r && !this.under.byLift(p.pos.x, p.pos.z); };
    const order = () => { const live = this.players().filter((p) => p.state === 'live'); const f = live.findIndex((p) => p.id === this.screen.featured); return f > 0 ? [...live.slice(f), ...live.slice(0, f)] : live; };
    // (the end's 8 s and Mo's last note, down there: the keys do nothing — these two come before plug's "Back up the
    // lift" and say nothing then, so that neither E nor L takes one up the lift in the middle of it)
    const held = () => !!this.under.session?.stay?.(), HUSH = { label: '', run: () => {} };
    const first = (pl) => {
      if (held()) return HUSH;
      if (this.watching) return { label: 'Stop watching', run: () => this.stop() };
      if (this.under.session || pl.driver || !near(pl)) return null;
      const list = order();
      return list.length ? { label: `Watch ${list[0].peer.name}`, run: () => this.watch(list[0].id) } : null;
    };
    const second = (pl) => {
      if (held()) return HUSH;
      if (this.watching || this.under.session || pl.driver || !near(pl)) return null;
      const list = order();
      return list.length > 1 ? { label: `Watch ${list[1].peer.name}`, run: () => this.watch(list[1].id) } : null;
    };
    return [first, second];
  }

  /** Watch the player `id` full screen: one's robot held where it stood, turned to the screen. */
  watch(id) {
    const app = this.app, player = app.player, U = this.under, S = U.screen;
    if (this.watching || U.session || player.driver) return;
    const yaw = Math.atan2(S.centre.x - player.pos.x, S.centre.z - player.pos.z), pos = player.pos.clone();
    const driver = { riding: false, anim: ANIM.idle, step: (dt, pl) => { pl.pos.copy(pos); pl.vel?.set(0, 0, 0); pl.yaw = yaw; pl.speed = 0; pl.grounded = true; } };
    player.driver = driver;
    this.watching = { id, since: performance.now(), upAt: null, gone: null, driver, dt: 0 };
    const ov = U.overlayOf();
    ov.open('watch', KEYS.watchHint);
    ov.on = { stop: () => this.stop(), prev: () => this.next(-1), next: () => this.next(1), cheer: () => this.cheer(), map: () => {}, leave: () => this.stop() };
    // (the keys of watching: the line under the band on a computer; in full with H or the small button, as a game's)
    keysHelp(app).set(ov.touch ? KEYS.watchPhone : KEYS.watch, { quiet: true });
    this.beaconAt = 0;
    app.audio?.play('click');
  }
  stop() {
    const w = this.watching, app = this.app;
    if (!w) return;
    this.watching = null;
    if (app.player.driver === w.driver) app.player.driver = null;
    keysHelp(app).clear(); // (no game can be on meanwhile: watching holds the robot, as a game would)
    this.under.overlay?.close();
    app.rig?.snap(app.player.pos, app.player.yaw + Math.PI);
  }
  /** The previous (−1) or next (1) player down there. */
  next(dir) {
    const live = this.players().filter((p) => p.state === 'live' || p.id === this.watching?.id);
    if (!this.watching || live.length < 2) return;
    const i = live.findIndex((p) => p.id === this.watching.id), q = live[(i + dir + live.length) % live.length];
    this.watching.id = q.id; this.watching.upAt = null; this.watching.gone = null; this.beaconAt = 0;
  }
  /** A cheer: the game's own emote (one every 2 s at the most) — the robot cheers in the world, the player hears it below. */
  cheer() {
    const app = this.app, t = performance.now();
    if (t - this.lastCheer < 2000 || CHEER < 0) return;
    this.lastCheer = t;
    app.me?.emote(CHEER);
    app.presence?.sendEmote(CHEER);
    app.audio?.play('cheer');
  }

  /** Watching: that player's room, full screen, as they see it, about 0.65 s behind; the band; one's own map in a corner. */
  _watchFrame(players) {
    const w = this.watching, ov = this.under.overlay, now = worldClock(), t = performance.now();
    if (!ov || ov.mode !== 'watch') { this.stop(); return; }
    const p = players.find((q) => q.id === w.id);
    const ctx = ov.ctx;
    if (!p) {
      // (gone — silent for 15 s, or out of the room: the next one down there, or the end of it)
      w.gone ??= t;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.06)'; ctx.fillRect(0, 0, W, H);
      if (t - w.gone > 1500) { const live = players.filter((q) => q.state === 'live'); if (live.length) { w.id = live[0].id; w.gone = null; w.upAt = null; } else this.stop(); }
      return;
    }
    const r = this.robotOf(p, now);
    if (!r) return;
    // (pulled up out of the top of the picture: "BOB WENT BACK UP TO THE OASIS." — 3 s later the next, or the end)
    if (r.s.pose === POSE.UP || p.state === 'up') { w.upAt ??= t; r.robot.pose = POSE.UP; r.robot.up = Math.min(1, (t - w.upAt) / 800); r.robot.rope = true; }
    const others = [], lamps = r.lamp ? [r.lamp] : [];
    for (const q of players) if (q !== p && q.state === 'live') { const o = this.robotOf(q, now, { alpha: 0.6 }); if (o && o.s.room === r.s.room) { others.push(o.robot); if (o.lamp) lamps.push(o.lamp); } }
    scene(ctx, r, others, lamps);
    for (const o of [...others, r.robot]) if (o.say) bubble(ctx, o.say, o.x, o.y - 26);
    if (w.upAt !== null) {
      const up = SCREEN.wentUp(p.name);
      up.forEach((s, i) => text(ctx, s, W / 2, H / 2 - 4 * up.length + 9 * i, INK.text, { align: 'center', shadow: '#000' }));
      if (t - w.upAt > 3800) { const live = players.filter((q) => q.state === 'live' && q.id !== p.id); if (live.length) { w.id = live[0].id; w.upAt = null; } else this.stop(); }
    } else if (p.state === 'away') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'; ctx.fillRect(0, 0, W, H);
      text(ctx, SCREEN.away(p.name), W / 2, H / 2 - 4, INK.text, { align: 'center', shadow: '#000' });
    }
    if (r.s.pose === POSE.READ) text(ctx, SCREEN.reading(p.name), W / 2, 6, INK.text, { align: 'center', shadow: '#000' });
    // the band; who else is down there; one's own map, the watched one's room lit
    const live = players.filter((q) => q.state === 'live'), i = live.findIndex((q) => q.id === p.id), prev = live.length > 1 ? live[(i - 1 + live.length) % live.length] : null, nxt = live.length > 1 ? live[(i + 1) % live.length] : null;
    const room = ROOMS[r.s.room], gear = Array.from({ length: 8 }, (_, k) => ((r.s.gear >> k) & 1 ? '▣' : '□')).join('');
    const watchers = this.ear.watchers(p.id, now).length;
    ov.frame({ room: `● LIVE · WATCHING ${p.name}`, also: `${room ? room.name : ''} · ${r.s.found} OF ${TOTALS.all} ${gear}`, watch: watchers ? `${watchers} WATCHING` : '', gear: 0, count: '' });
    const prevB = ov.q('.uc-prev'), nextB = ov.q('.uc-next');
    prevB.hidden = !prev; nextB.hidden = !nxt;
    if (prev) prevB.textContent = `◀ ${prev.name}`;
    if (nxt) nextB.textContent = `${nxt.name} ▶`;
    if (!this._mini || t - this._mini > 333) {
      this._mini = t;
      const m = ov.mini.getContext('2d'), save = this._save();
      m.fillStyle = '#0b0910'; m.fillRect(0, 0, 197, 113);
      drawMap(m, 0, 0, save ? { rooms: save.rooms, seen: save.seen | (1 << r.s.room), heard: save.heard } : { rooms: new Array(28).fill(0), seen: 1 << r.s.room }, [{ room: r.s.room, x: r.s.x, y: r.s.y, color: p.peer.color | 0, steady: true }], now / 1000, { lit: r.s.room });
    }
  }

  // ------------------------------------------------------------------------------------- for one's own picture
  /** What one's own frame and picture say of those who watch: "KIM IS WATCHING", "KIM 👏", "KIM (WATCHING): …". */
  watchedOverlay(ctx) {
    const me = this.app.presence?.id, t = performance.now();
    if (!me) return '';
    const names = this.watchersOf(me);
    this.cheers.forEach((c, i) => { const k = (t - c.at) / 2200; text(ctx, SCREEN.cheer(c.name), W / 2 + (i % 3 - 1) * 60, Math.round(28 - k * 20), '#ffe45c', { align: 'center', shadow: '#000' }); });
    this.lines.slice(-2).forEach((l, i) => { const s = l.text; ctx.fillStyle = 'rgba(10, 8, 14, 0.75)'; ctx.fillRect(Math.round(W / 2 - textWidth(s) / 2) - 3, 2 + i * 10, textWidth(s) + 6, 10); text(ctx, s, W / 2, 4 + i * 10, '#ffd76a', { align: 'center' }); });
    return names.length === 0 ? '' : names.length === 1 ? `${names[0]} IS WATCHING` : `${names.length} WATCHING`;
  }
}

const bitsCount = (g) => { let n = 0; for (let i = 0; i < 8; i++) n += (g >> i) & 1; return n; };
void TICK;
