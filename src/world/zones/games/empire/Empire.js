// Robot Empire, as it stands in the world and is played: in the west meadow, an arch and a round table with the
// map of the world laid on it — one asks there, and the map opens over the whole screen (./Screen.js): flat, the
// real continents, 130 lands, seven empires of robots. One stays at the table while one plays: those who stand
// there with one are the ones a table is made up with. The game is the rules' (./rules.js); alone or with others,
// every page plays the whole of it (./table.js): a season is played by all the empires at once — one gives one's
// orders, says OK, and when everybody has, everything moves together; the orders of those who play are told from
// page to page, the empires nobody took are given theirs by each page, alike. A conquest played alone is kept in
// the browser, as it stood when its season began.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { worldClock, nextStart, STARTS as ROUNDS, gateArch } from '../gates.js';
import { canvasBoard } from '../Boards.js';
import { SIZE, LANDS } from './map.js';
import { OUTLINES, landColor } from './board.js';
import * as rules from './rules.js';
import { TABLE, newTable, stamp, unwrap } from './table.js';
import { EmpireScreen, money } from './Screen.js';

const { EMPIRE, EMPIRES, LEVELS, N, HOMES, newGame, landsOf, incomeOf, empireOrders, roundOf } = rules;
const SAVE = 'mmf.empire.save', KEPT = 2; // (what is kept of a conquest played alone, and the number of the shape it is kept in)
const LEVEL = 'mmf.empire.level'; // (how hard one last chose to play: remembered)
const seasonsOf = (g) => (g.year - 1) * 4 + g.season + 1;
const seedOf = (run) => 1 + (run % 9973);
// (how hard a game is, is in the number of its run: everybody at a table reads it there)
const levelOf = (run) => run % LEVELS.length, withLevel = (run, level) => run - (run % LEVELS.length) + level;

export class Empire {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'empire';
    this.session = null;
    this.best = 0;
    this.app = null; // (given by the extra: the screen is laid over the game's interface)
    this.screen = null;
    /** The clock everybody shares (ms). */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, g = EMPIRE.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw), rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw);
    // ---- the arch, and beyond it the table: round, a green cloth, the map of the world spread on it
    const tx = g.x + fx * 3, tz = g.z + fz * 3, ty = this.data.heightAt(tx, tz);
    this.table = { x: tx, y: ty, z: tz };
    const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
    gateArch(this.group, paint, g.x, gy, g.z, g.yaw, EMPIRE.name.toUpperCase(), 'the world, 130 lands · seven empires of robots', { tone: [0.2, 0.42, 0.62] });
    wood.tint(0.95, 0.85, 0.75, 1).cylinder(tx, ty - 0.4, tz, 0.62, 0.5, 0.52, 10).cylinder(tx, ty + 0.1, tz, 0.2, 0.2, 0.72, 10).cylinder(tx, ty + 0.8, tz, 1.86, 1.86, 0.1, 28);
    paint.tint(0.16, 0.36, 0.26, 1).cylinder(tx, ty + 0.9, tz, 1.78, 1.78, 0.012, 28);
    const W = 3.2, H = (W * SIZE.h) / SIZE.w, top = ty + 0.93;
    const sheet = canvasBoard(1024, Math.round((1024 * SIZE.h) / SIZE.w), (ctx, w, h) => {
      ctx.fillStyle = '#3a7b9c'; ctx.fillRect(0, 0, w, h);
      const k = w / SIZE.w;
      ctx.lineJoin = 'round';
      LANDS.forEach((L, i) => {
        ctx.beginPath();
        for (const r of OUTLINES[i]) { ctx.moveTo(r[0] * k, r[1] * k); for (let q = 2; q < r.length; q += 2) ctx.lineTo(r[q] * k, r[q + 1] * k); ctx.closePath(); }
        const c = landColor(L.ground, L.city && L.city.home >= 0 ? EMPIRES[L.city.home].tone : null, i);
        ctx.fillStyle = `rgb(${c.map((v) => Math.round(v * 255)).join(',')})`; ctx.fill('evenodd');
        ctx.strokeStyle = 'rgba(50, 36, 20, 0.45)'; ctx.lineWidth = 0.7; ctx.stroke();
      });
      ctx.strokeStyle = '#f2c14e'; ctx.lineWidth = 8; ctx.strokeRect(4, 4, w - 8, h - 8);
    }, W, H);
    const lay = new THREE.Group();
    lay.position.set(tx, top, tz); lay.rotation.y = g.yaw + Math.PI; // (north away from whoever comes through the arch)
    sheet.mesh.rotation.x = -Math.PI / 2; sheet.mesh.name = 'empire-map';
    lay.add(sheet.mesh);
    this.group.add(lay);
    // (a pawn on each capital, in the colour of its empire)
    HOMES.forEach((h, e) => {
      const at = LANDS[h].city.at, lx = (at[0] / SIZE.w - 0.5) * W, lz = (at[1] / SIZE.h - 0.5) * H, px = tx + rx * lx - fx * lz, pz = tz + rz * lx - fz * lz;
      paint.tint(...EMPIRES[e].tone.map((c) => c * 1.25), 1).place(px, top, pz).lathe([[0.001, 0], [0.055, 0.012], [0.036, 0.07], [0.052, 0.12], [0.04, 0.165], [0.001, 0.19]], 8).pop();
    });
    this.group.add(parts.toMeshes(mats, { name: 'empire-gate', layers: staticCaster(world.engine.tier) }));
    for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
    world.collision.addCircle(tx, tz, 1.9);
    world.scatter?.keepClear?.(g.x + fx * 1.6, g.z + fz * 1.6, 5.2);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(seasons) { this.best = seasons || 0; }
  /** Near enough to ask: by the arch, or anywhere round the table. */
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2 || (x - this.table.x) ** 2 + (z - this.table.z) ** 2 < 3.6 * 3.6; }
  nextStart() { return nextStart(this.clock(), 600, ROUNDS); }
  update() { /* nothing of it moves in the world: the game is on its screen */ }

  /**
   * A game is asked for: the map opens over the screen. One takes up the conquest one left, begins one alone, opens
   * a table that others may join, or joins a table that is being made up; then one chooses an empire and plays it —
   * the empires nobody took are played by the game, the same on every page. `S.game` is what one sees: the game
   * with one's own orders of the season in it (the table's view); the game itself is the table's (`S.t.g`). Returns the session — the driver of the
   * player (see src/extras/plug.js): step, camera, line, over (`score`: the seasons the conquest took), ended, drop,
   * close, auto, tell.
   */
  open(player, io) {
    const app = this.app, presence = app?.presence;
    const screen = (this.screen ||= app && typeof document !== 'undefined' ? new EmpireScreen(app) : null);
    const now = () => this.clock() / 1000;
    const own = () => 1 + Math.floor(Math.random() * 1e9); // (a world of one's own: the number of its run, and what its seed is drawn from)
    let level0 = 1; try { const v = localStorage.getItem(LEVEL); if (v !== null && LEVELS[Number(v)]) level0 = Number(v); } catch { /* no storage */ }
    const S = { phase: 'front', kind: '', want: '', level: level0, hist: [], game: newGame(1), t: null, me: -1, empire: -1, ticket: 1 + Math.floor(Math.random() * 9e6), mask: 0, startAt: 0, host: null, hostSeen: 0, names: {}, ids: new Map(), heardAt: new Map(), early: [], sentAt: 0, round: -2, wait: 0, after: 0, arrived: now(), saidOver: false, heard: { won: 0, beaten: false, lost: 0 } };
    const store = { get: () => { try { return JSON.parse(localStorage.getItem(SAVE) || 'null'); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(SAVE, JSON.stringify(v)); else localStorage.removeItem(SAVE); } catch { /* no storage: nothing is kept */ } } };
    const say = (text, kind = '') => { if (screen?.isOpen) screen.say(text, kind); else io.note(text, 3600); };
    /** Who plays empire `e`, as it is said: 'you', a player's name with the empire's, or the empire's alone. */
    const who = (e) => (e < 0 ? 'nobody' : e === S.me ? 'you' : S.names[e] && S.t?.seats[e].human && !S.t.seats[e].gone ? `${S.names[e]} (${EMPIRES[e].short})` : EMPIRES[e].name);
    const Who = (e) => (e === S.me ? 'You' : who(e));
    /** Is one at a table that is being made up (an empire taken there, or not yet)? */
    const atTable = () => S.phase === 'lobby' || (S.phase === 'pick' && S.want === 'guest');
    /** Those who play this game now in the run asked — one's own unless said —, with what their pages tell (see `tell`). */
    const others = (run = session.instance) => (this.crowd?.of() || []).filter((m) => m.run === run && Array.isArray(m.d));
    /** The tables being made up: [{ run, id, name, n (how many are there) }]. */
    const gathering = () => { const all = (this.crowd?.of() || []).filter((m) => Array.isArray(m.d) && m.d[0] === 0); return all.filter((m) => m.d[3] === 1).map((m) => ({ run: m.run, id: m.id, name: m.peer.name, n: all.filter((o) => o.run === m.run).length })); };
    /** The conquest that waits in the browser, if it can be taken up: { g, me }. */
    const saved = () => {
      const k = store.get(), g = k?.g;
      if (!(k && (k.v === KEPT || k.v === 1) && g && g.winner < 0 && Array.isArray(g.own) && g.own.length === N && Array.isArray(g.idle) && Array.isArray(g.docked) && Number.isInteger(k.me) && g.alive?.[k.me])) return null;
      if (!LEVELS[g.level]) { g.level = 1; g.mask = 1 << k.me; }
      // (kept when the empires still played one after the other: it is taken up as its season begins — everything rested)
      if (k.v === 1) { for (let i = 0; i < N; i++) { g.idle[i] = g.own[i] >= 0 ? g.arm[i] : 0; g.docked[i] = g.own[i] >= 0 ? g.ships[i] : 0; } k.v = KEPT; }
      return k;
    };
    /** A conquest played alone is kept in the browser, as it stood when its season began (the orders one has not said yet are not). */
    const keep = () => { const g = S.t?.g; if (g && S.kind === 'alone' && !S.t.out && g.winner < 0 && S.me >= 0 && g.alive[S.me] && !session.auto) store.set({ v: KEPT, g, me: S.me, hist: S.hist.slice(-80) }); };
    /** The game begins: the empires of `mask` are somebody's — `me` one's own —, from the moment `startAt` (`game`: one that was kept). */
    const begin = (me, mask, startAt, game, hist) => {
      game ||= newGame(seedOf(session.instance), undefined, session.auto ? 1 : levelOf(session.instance), mask);
      S.t = newTable({ rules, seed: seedOf(session.instance), me, mask, startAt, game, bold: session.auto ? -3 : LEVELS[game.level].bold });
      S.game = S.t.v; S.me = me; S.empire = me; S.mask = mask; S.startAt = startAt; S.phase = 'play'; S.round = -2;
      S.hist = Array.isArray(hist) && hist.length ? hist : [[S.game.year, ...EMPIRES.map((_, e) => landsOf(S.game, e))]];
      if (!session.auto) io.play('start', { volume: 0.5 });
      for (const d of S.early.splice(0)) S.t.heard(d, now());
      if (screen?.isOpen) { screen.select(-1); const at = screen.homeLand(); if (at >= 0) screen.board.focus(at); screen.dirty = true; }
    };
    const alone = (me, game, hist) => { S.kind = 'alone'; session.instance = withLevel(own(), S.level); begin(me, 1 << me, now(), game, hist); };
    /** Back to the first page: no table, no empire. */
    const home = () => { S.kind = ''; S.want = ''; S.empire = -1; S.me = -1; S.t = null; S.game = newGame(1); S.host = null; S.early.length = 0; session.instance = own(); S.phase = 'front'; if (screen?.isOpen) { screen.select(-1); screen.board.fitAll(); screen.dirty = true; } };
    /** A table being made up, every frame: has it begun, is it still there, does somebody else want one's empire. */
    const lobby = (t0) => {
      const mine = others();
      for (const m of mine) { const e = m.d[1] | 0; if ((m.d[0] === 0 || m.d[0] === 1) && e >= 0 && e < EMPIRES.length) { S.names[e] = m.peer.name; S.ids.set(m.id, e); } }
      if (S.kind === 'guest') {
        const begun = mine.find((m) => m.d[0] === 1);
        if (begun) {
          // (what whoever opened it says: which empires are somebody's, and the moment it begins)
          const x = begun.d[5] | 0, mask = x % 128, startAt = unwrap(Math.floor(x / 128), t0);
          const lost = S.empire < 0 || !((mask >> S.empire) & 1) || mine.some((m) => (m.d[1] | 0) === S.empire && (m.id === S.host.id || m.d[2] < S.ticket));
          if (lost) { say('That table has begun without you.', 'bad'); home(); } else begin(S.empire, mask, startAt);
          return;
        }
        if (mine.some((m) => m.id === S.host.id && m.d[0] === 0)) S.hostSeen = t0;
        else if (t0 - S.hostSeen > 6) { say(`${S.host.name} has left: the table is gone.`, 'bad'); home(); return; }
      }
      // (two want the same empire: whoever opened the table has it, else whoever drew the lower ticket)
      const rival = S.empire >= 0 ? mine.find((m) => m.d[0] === 0 && (m.d[1] | 0) === S.empire && (m.d[3] === 1 || (S.kind !== 'host' && m.d[2] < S.ticket))) : null;
      if (rival) { say(`${rival.peer.name} has taken ${EMPIRES[S.empire].name}: choose another.`, 'bad'); S.empire = -1; S.me = -1; S.want = 'guest'; S.phase = 'pick'; }
    };
    /** One order of one's own for the season: taken if the rules allow it, said if they do not. What it buys is there at once; what it sends waits for everybody's. */
    const order = (o) => {
      if (!S.t || S.phase !== 'play') return null;
      const r = S.t.order(o, now());
      S.game = S.t.v;
      if (!r) { say(`That cannot be done: ${S.t.why}.`, 'bad'); io.play('hit', { volume: 0.3 }); return null; }
      io.play(r.planned ? 'pick' : 'coin', r.planned ? undefined : { volume: 0.45 });
      return r;
    };
    /** One's orders are said: the season is played when everybody's are. */
    const done = () => {
      if (!S.t || S.phase !== 'play') return false;
      if (!S.t.done(now())) { if (S.t.why) say(`That cannot be done: ${S.t.why}.`, 'bad'); return false; }
      io.play('start', { volume: 0.35 });
      return true;
    };
    /** What the table says happened (see table.js: `events`): shown on the map, and said when it concerns one. */
    const happened = (ev) => {
      if (ev.r) {
        const r = ev.r, mine = ev.by === S.me && !session.auto;
        if (screen?.isOpen) screen.played(r, ev.by, mine);
        if (r.fought && !r.met && r.against === S.me && r.won) S.heard.lost = r.to === HOMES[S.me] ? 2 : Math.max(S.heard.lost, 1);
        if (r.fought && mine) { if (r.won) { S.heard.won = Math.max(S.heard.won, r.region !== undefined || r.fallen !== undefined ? 3 : LANDS[r.to].city ? 2 : 1); } else S.heard.beaten = true; }
        return;
      }
      if (ev.season !== undefined) {
        // (the season has been played: one sound for all of it — the best news, or the worst)
        const h = S.heard;
        if (!session.auto) { if (h.won) io.play('whack', { volume: 0.6 }); else if (h.beaten) io.play('fail', { volume: 0.6 }); if (h.won === 3) io.play('cheer', { volume: 0.5 }); else if (h.won === 2) io.play('checkpoint', { volume: 0.5 }); if (h.lost) io.play(h.lost === 2 ? 'rage' : 'hit', { volume: 0.5 }); }
        S.heard = { won: 0, beaten: false, lost: 0 };
        if (screen?.isOpen && !session.auto) { const was = ev.season - 1; screen.seasonPlayed(`${EMPIRE.seasons[((was % 4) + 4) % 4]} of the year ${Math.floor(was / 4) + 1}`, ev.spring && S.t.g.winner < 0); }
        // (a year has gone by: who held what is written down — the sheet of the standings draws it)
        if (ev.spring) { const g = S.t.g; S.hist.push([g.year, ...EMPIRES.map((_, e) => landsOf(g, e))]); if (S.hist.length > 80) S.hist.splice(1, 1); }
        keep();
        return;
      }
      if (ev.gone !== undefined) { const n = S.names[ev.gone] || 'A player', E = EMPIRES[ev.gone].name; say(ev.why === 'left' ? `${n} has left: the game plays ${E} from here.` : ev.why === 'away' ? `${n} let two seasons pass: the game plays ${E} from here.` : `${n}'s world and yours have come apart: here, the game plays ${E} from now on.`); return; }
      if (ev.missed !== undefined) { say(ev.missed === S.me ? 'The time of the season ran out: the game gave your orders.' : `${S.names[ev.missed] || EMPIRES[ev.missed].name} let the time pass: the game gave their orders.`); return; }
      if (ev.out) say(ev.out === 'away' ? 'Two seasons went by without you: the game plays your empire from here.' : 'The table has gone on without you.', 'bad');
    };
    // what the screen may read and do
    const ctl = {
      S, who, Who, order, done, saved, tables: gathering,
      /** One's orders of the season, as they stand: [{ t, at | from, to, n }] — and one of them taken back (its number in that list). */
      orders: () => S.t?.mine || [],
      cancel: (k) => { if (!S.t?.cancel(k)) return false; S.game = S.t.v; io.play('pick'); return true; },
      /** Are one's orders said (the season waits for the others')? And whose are still awaited: their names. */
      ready: () => !!S.t?.ready,
      waiting: () => (S.t ? S.t.waiting().filter((e) => e !== S.me).map((e) => S.names[e] || EMPIRES[e].short) : []),
      /** How hard one plays (LEVELS): chosen before one's empire, for a conquest of one's own or a table one opens. */
      setLevel: (k) => { if (!LEVELS[k] || S.phase !== 'pick' || S.want === 'guest') return; S.level = k; try { localStorage.setItem(LEVEL, String(k)); } catch { /* no storage */ } },
      started: () => !S.t || now() >= S.startAt,
      countdown: () => Math.max(1, Math.ceil(S.startAt - now())),
      remaining: () => (S.t ? S.t.remaining(now()) : Infinity),
      limit: () => TABLE.limit,
      looking: () => now() - S.arrived < 1.6, // (one hears of the tables others have open only a moment after one has asked)
      /** The empires taken at the table one is at: empire → who has it. */
      taken: () => { const t = new Map(); if (S.kind === 'guest') for (const m of others()) if ((m.d[0] === 0 || m.d[0] === 1) && (m.d[1] | 0) >= 0) t.set(m.d[1] | 0, m.peer.name); return t; },
      /** Who else is at the table being made up: [{ name, empire, host }]. */
      there: () => others().filter((m) => m.d[0] === 0).map((m) => ({ name: m.peer.name, empire: m.d[1] | 0, host: m.d[3] === 1 })),
      resume: () => { const k = saved(); if (k && S.phase === 'front') alone(k.me, k.g, k.hist); },
      choose: (kind) => { if (kind === 'guest') { if (S.kind !== 'guest') return; S.empire = -1; S.me = -1; S.want = 'guest'; S.phase = 'pick'; } else if (S.phase === 'front') { S.want = kind; S.phase = 'pick'; } },
      join: (run) => {
        const tb = gathering().find((q) => q.run === run);
        if (!tb || S.phase !== 'front') { say('That table is gone.', 'bad'); return; }
        session.instance = tb.run; S.kind = 'guest'; S.host = tb; S.hostSeen = now(); S.empire = -1; S.me = -1; S.game = newGame(seedOf(tb.run), undefined, levelOf(tb.run)); S.want = 'guest'; S.phase = 'pick';
      },
      pick: (k) => {
        if (S.phase !== 'pick' || !(k >= 0 && k < EMPIRES.length)) return;
        if (S.want === 'alone') { alone(k); io.play('pick'); return; }
        if (S.want === 'host') { session.instance = withLevel(own(), S.level); S.kind = 'host'; S.game = newGame(seedOf(session.instance), undefined, S.level); }
        else if (ctl.taken().has(k)) { say(`${EMPIRES[k].name} is taken: choose another.`, 'bad'); return; }
        S.empire = k; S.me = k; S.phase = 'lobby'; io.play('pick');
        if (screen?.isOpen) { screen.board.focus(HOMES[k]); screen.dirty = true; }
      },
      back: () => home(),
      /** One's own table begins: with those who have taken an empire there — alone if nobody has. */
      begin: () => {
        if (S.phase !== 'lobby' || S.kind !== 'host') return;
        let mask = 1 << S.empire;
        for (const m of others()) if (m.d[0] === 0 && (m.d[1] | 0) >= 0) mask |= 1 << (m.d[1] | 0);
        if (mask === 1 << S.empire) { S.kind = 'alone'; begin(S.empire, mask, now()); } else begin(S.empire, mask, Math.floor(now()) + 4);
      },
      quit: () => { session.ended = true; },
    };
    // what the others' pages send: their orders, kept even while this page is not looked at; and who is gone
    const onThing = (e) => { if (e.kind !== EMPIRE.kind || e.run !== session.instance) return; if (S.t) S.t.heard(e.d, now()); else if (atTable() && S.early.length < 200) S.early.push(e.d); };
    const onLeave = (peer) => { const e = S.ids.get(peer.id); if (e === undefined) return; S.ids.delete(peer.id); S.t?.left(e); };
    presence?.on?.('thing', onThing); presence?.on?.('leave', onLeave);
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start: this.nextStart(), riding: false, anim: ANIM.idle, state: S, table: S, ctl, auto: false,
      instance: own(), // (a world is one's own until one joins a table: its run is then the table's)
      // what the others are told of this page: [0, one's empire, one's ticket, 1 if the table is one's own] while a table
      // is made up; [1, one's empire, one's ticket, how far, what the world adds up to, whose the empires are and when
      // it began] while it is played; [2] while one chooses; [3] in a world of one's own
      tell: () => (S.t ? (S.kind === 'alone' ? [3, S.me, 0, 0, 0, 0] : [1, S.me, S.ticket, ...S.t.tell(), S.mask + 128 * stamp(S.startAt)]) : atTable() ? [0, S.empire, S.ticket, S.kind === 'host' ? 1 : 0, 0, 0] : [2, -1, 0, 0, 0, 0]),
      step: (dt, pl) => {
        const t0 = now();
        // (the player that plays by itself, in the checks, takes an empire at once)
        if (S.phase === 'front' && session.auto) alone(EMPIRE.auto);
        if (atTable()) lobby(t0);
        const t = S.t;
        if (t && S.phase === 'play') {
          // what the others' pages say of themselves: who they are, how far they have come
          for (const m of others()) {
            const e = m.d[1] | 0;
            if (m.d[0] !== 1 || e < 0 || e >= EMPIRES.length || e === S.me) continue;
            S.names[e] = m.peer.name; S.ids.set(m.id, e);
            if (S.heardAt.get(m.id) !== m.at) { S.heardAt.set(m.id, m.at); t.told(e, m.d[3] | 0, m.d[4] | 0, t0); }
          }
          if (t0 >= S.startAt) {
            // (one's own orders, in the checks: bold, against empires that never attack — a season every second or so)
            if (session.auto && !t.ready && t.g.winner < 0 && !t.out && t.g.alive[S.me]) { S.wait -= dt; if (S.wait <= 0) { S.wait = 1.2; for (const o of empireOrders(t.g, S.me, 1)) t.order(o, t0); t.done(t0); } }
            t.step(t0);
          }
          for (const ev of t.events.splice(0)) happened(ev);
          S.game = t.v;
          // (one's orders are handed on: a few messages a second at the most)
          if (presence && t0 - S.sentAt >= 0.26) { const m = t.take(); if (m) { S.sentAt = t0; presence.sendThing?.(EMPIRE.kind, session.instance, m); } }
          const G = t.g;
          if (roundOf(G) !== S.round && t0 >= S.startAt) {
            // (a season begins: one gives one's orders)
            S.round = roundOf(G);
            if (G.winner < 0 && G.alive[S.me] && !session.auto && !t.out) { io.play(G.season === EMPIRE.buys && G.year > 1 ? 'coin' : 'tick'); if (screen?.isOpen) screen.myTurnBegins(); else if (G.season === 0 && G.year > 1) say(`Spring of the year ${G.year}: ${money(incomeOf(G, S.me))} came in.`, 'good'); }
          }
          if (G.winner >= 0) { S.phase = 'over'; const won = G.winner === S.me; io.play(won ? 'bell' : 'fail'); if (S.kind === 'alone') store.set(null); }
          else if (!G.alive[S.me]) { S.phase = 'over'; io.play('fail'); if (S.kind === 'alone') store.set(null); }
          else if (t.out) { S.phase = 'over'; io.play('fail'); }
        }
        const g = S.game;
        if (S.phase === 'over') {
          if (!session.over) { session.over = true; session.score = g && g.winner === S.me && g.level >= 1 ? seasonsOf(g) : 0; } // (a conquest of the first level is not for the board)
          // (one reads how it ended for as long as one likes: the button of its sheet leaves; the player of the checks leaves by itself)
          if (session.auto || !screen) { S.after += dt; if (S.after > 3) session.ended = true; }
        }
        // (one's robot stays where it asked, turned to the table)
        pl.yaw = Math.atan2(this.table.x - pl.pos.x, this.table.z - pl.pos.z); pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        // ---- the line of the run (under the screen: what the checks, and a reader of the screen, are told)
        const L = EMPIRE.name;
        if (S.phase === 'front' || (S.phase === 'pick' && S.want !== 'guest')) session.line = `${L} · the world, 130 lands`;
        else if (atTable()) session.line = S.kind === 'host' ? `${L} · your table · you are ${EMPIRES[S.empire]?.name || '…'}` : `${L} · ${S.host?.name || 'a'}'s table · ${S.empire >= 0 ? `you are ${EMPIRES[S.empire].name}` : 'choose your empire'}`;
        else if (S.phase === 'over') session.line = `${L} · ${g.winner === S.me ? `the world is yours in ${seasonsOf(g)} seasons` : 'your conquest is over'}`;
        else if (t0 < S.startAt) session.line = `${L} · you are ${EMPIRES[S.me].name} · it begins in ${Math.max(1, Math.ceil(S.startAt - t0))}…`;
        else session.line = `Year ${g.year} · ${EMPIRE.seasons[g.season]} · ${S.t?.ready ? 'your orders are given' : 'your orders'} · ${money(g.gold[S.me])} · ${landsOf(g, S.me)} of ${EMPIRE.win} lands`;
        screen?.frame(dt);
      },
      /** The camera stays where the walk left it: the map is on its screen. */
      camera: () => null,
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; session.close(); },
      close: () => {
        keep();
        // (the others at the table are told at once: the game plays one's empire from here)
        if (S.t && S.kind !== 'alone' && S.phase === 'play') { S.t.leave(); const m = S.t.take(); if (m && m[0] === -1) presence?.sendThing?.(EMPIRE.kind, session.instance, m); }
        presence?.off?.('thing', onThing); presence?.off?.('leave', onLeave);
        if (this.session === session) { this.session = null; screen?.close(); }
      },
    };
    this.session = session;
    screen?.open(ctl);
    session.step(0, player);
    return session;
  }
}
