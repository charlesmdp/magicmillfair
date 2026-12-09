// The galleons (an extra, behind the owner's switch `galleons`): four great ships lie at anchor out at sea, beyond
// the volcano. On the pier, at the rail of its far end, by the board that says its name, the action key gives one
// the helm of a ship — one is aboard at once —: one sails it on the open sea — more sail, less sail, the rudder —,
// looks to one side or the other, and fires that side's guns where the marks lie on the sea. A hull takes what it
// takes; with nothing left the ship goes down, and its captain is back on the pier. Two more galleons sail a round
// of that sea for ever, and fire back at who fires on them. The bay is not theirs: the owner found that they took
// too much room in it.
//
// One is not only at the helm (the owner, 2026-12-08): the action key leaves the wheel, and one walks her decks as
// on land — down to the waist, up on the forecastle, up on the poop, by the stairs —, while she sails on as she
// was set; by the shrouds of the main mast it climbs, to the top and on to the nest at the head of the topmast;
// at the wheel again it takes it. The walk is the ship's own (plan.js: her decks, her stairs, what stands on them
// — a walk in her frame, which this carries with her); the others see the robot where it is on board (its place
// travels with the ship's word).
//
// What is drawn is world/zones/games/galleons/Galleons.js (and Galleon.js: a ship); how they sail and fight, and
// what travels, rules.js beside them. A captain's page says where its ship is (the relay's small message,
// Presence.sendThing, kind 4 — handed on further than the others: server/protocol.js, THING_FAR), a broadside is
// told once and every page flies its balls, and a page says what struck its own ship.
import { Galleons } from '../world/zones/games/galleons/Galleons.js';
import { LIVERIES } from '../world/zones/games/galleons/Galleon.js';
import { GALLEON, CLIMB, PACE, aboard, floorAt } from '../world/zones/games/galleons/plan.js';
import { SHIP, FLEET, BERTHS, KIND, OP, newShip, sail, fleetAt, hullPoints, layFor, fall, packShip, readShip, packCrew, readCrew, reefAt, SEA, BOARD_YAW } from '../world/zones/games/galleons/rules.js';
import { PIER } from '../world/layout/layout.js';
import { ANIM } from '../player/Character.js';
import { sharedNow } from '../net/api.js';
import { keysHelp } from './help.js';

const css = `
.ships{position:fixed;left:50%;bottom:max(18px,3vh);transform:translateX(-50%);z-index:27;display:none;gap:14px;align-items:center;padding:10px 16px;border-radius:16px;background:rgba(14,22,34,.82);border:2px solid rgba(246,239,220,.3);font:600 13px/1.2 system-ui,sans-serif;color:#f6efdc;pointer-events:none}
.ships.on{display:flex}
.ships b{font:700 15px/1 Georgia,'Times New Roman',serif;color:#fff6dd}
.ships-hull{width:150px;height:12px;border-radius:6px;background:rgba(255,255,255,.14);overflow:hidden}
.ships-hull i{display:block;height:100%;background:linear-gradient(90deg,#e2562f,#f6b93b 45%,#57c27a);transform-origin:left}
.ships-sails{display:flex;gap:3px}
.ships-sails i{width:9px;height:16px;border-radius:2px;background:rgba(255,255,255,.18)}
.ships-sails i.on{background:#f6efdc}
.ships-guns{display:flex;gap:10px}
.ships-guns span{padding:4px 8px;border-radius:999px;background:rgba(255,255,255,.12)}
.ships-guns span.ready{background:#2d8a5a}
.ships-guns span.now{outline:2px solid #ffe08a}
@media (max-width:620px){.ships{gap:8px;padding:8px 10px;font-size:12px}.ships-hull{width:90px}}
`;

export function attach(app) {
  const { world, player, hud } = app, data = world.data, col = world.collision;
  const play = (name, options) => app.audio?.play(name, options);
  const view = new Galleons(world, play).build();
  world.bakeShadows?.();
  const style = document.createElement('style');
  style.id = 'ships-style'; style.textContent = css;
  document.head.append(style);
  const ui = document.createElement('div');
  ui.className = 'ships';
  ui.innerHTML = '<b></b><div class="ships-hull"><i></i></div><div class="ships-sails"><i></i><i></i><i></i></div><div class="ships-guns"><span class="port">Left guns</span><span class="star">Right guns</span></div><span class="ships-sunk"></span>';
  document.body.append(ui);
  const q = (sel) => ui.querySelector(sel);

  const now = () => sharedNow() / 1000, me = () => app.presence?.id || 0;
  const nameOf = (id) => app.presence?.peers?.get(id)?.name || 'A captain';
  /** Is that the sea of the great ships? The open water east of the bay, as far as the map knows the bed. */
  const atSea = (x, z) => x >= SEA.x[0] && x <= SEA.x[1] && z >= SEA.z[0] && z <= SEA.z[1];
  /** Is there water for a hull there? At sea, off the reefs, deep enough, and nothing standing in it. */
  const free = (x, z) => {
    if (!atSea(x, z) || reefAt(x, z)) return false;
    const w = data.waterAt(x, z);
    if (!(w > -500) || w > 0.6 || w - data.heightAt(x, z) < SHIP.water) return false;
    return col.groundAt(x, z, 1e4) <= 0.25;
  };

  // ---- the ships: those at their berths, the two of the fleet, the others' — and one's own
  const berth = BERTHS.map((b) => ({ ...b, ship: null, taken: 0, backAt: 0 })); // taken: whose it is (a visitor), or 0; backAt: when it lies there again (after it went down)
  const fleet = Array.from({ length: FLEET.n }, (_, k) => ({ k, hull: FLEET.hull, downAt: 0, firedAt: 0, ship: null }));
  const others = new Map(); // visitor → { ship (as drawn), state (as last told), at }
  let mine = null; // { s (rules' ship), b (its berth), ship (as drawn), sunk, down: 0 or when it began to go down, by: who struck it last }
  const lay = (b) => { if (!b.ship) { b.ship = view.add(`berth${b.k}`, b.k, b.x, b.z, b.heading); b.ship.berthed = true; } };
  const lift = (b) => { if (b.ship) { view.remove(b.ship.key); b.ship = null; } };

  // ---- what travels
  const tell = (run, d) => app.presence?.sendThing?.(KIND, run, d);
  const newSeed = () => 1 + ((Math.random() * 9e6) | 0); // (the number a broadside's spread is drawn from: small enough for the relay, which carries nothing over ten million)
  let toldAt = 0, fleetToldAt = 0, wired = null;
  const owed = { struck: 0, by: 0, fleet: Array(FLEET.n).fill(0) }; // what struck since it was last told: one's own hull (and whose ball), each ship of the fleet
  const hear = () => {
    const p = app.presence;
    if (!p || wired === p) return;
    wired = p;
    p.on('thing', (e) => {
      if (e.kind !== KIND || !Array.isArray(e.d) || !e.id) return;
      const op = e.run & 15, which = Math.floor(e.run / 16);
      if (op === OP.ship) {
        const st = readShip(e.d);
        if (!st || !berth[st.berth]) return;
        let o = others.get(e.id);
        if (!o) { others.set(e.id, (o = { ship: view.add(`peer${e.id}`, st.berth, st.x, st.z, st.heading), state: st, at: 0, sunk: 0, crew: null, spot: [...GALLEON.helm] })); o.ship.name = `${LIVERIES[st.berth].name} — ${nameOf(e.id)}`; }
        o.crew = readCrew(which); // (where its captain is on board: null at the wheel)
        if (st.left) { drop(e.id); return; } // (its captain is ashore: it lies at its berth again)
        if (st.down && o.ship.down < 0) { o.ship.down = 0; play('fail', { volume: 0.5 }); }
        o.state = st; o.at = performance.now(); o.ship.hull = st.hull / SHIP.hull; o.sunk = st.sunk;
        berth[st.berth].taken = e.id;
      } else if (op === OP.fire && e.d.length >= 6) {
        const [x, z, heading, side, up, seed] = e.d;
        view.fire(x, z, heading, side < 0 ? -1 : 1, up, seed >>> 0, { by: which >= 100 ? which : e.id });
      } else if (op === OP.hit && e.d.length >= 5) {
        // (a hull was struck: one of the fleet's, by that page's balls — or that page's own ship, by `by`)
        if (which >= 100 && fleet[which - 100]) harmFleet(fleet[which - 100], +e.d[0] || 0);
        else if (e.d[4] === me() && mine) { hud.note(`A hit on ${nameOf(e.id)}'s ship!`, 1800); play('hit', { volume: 0.6 }); }
      } else if (op === OP.fleet) {
        // (what another captain's page knows of the fleet: the worse of the two is so)
        for (let k = 0; k < FLEET.n && k * 2 + 1 < e.d.length; k++) {
          const f = fleet[k], hull = +e.d[k * 2], ago = +e.d[k * 2 + 1];
          if (ago > 0 && !f.downAt) { f.downAt = now() - ago; f.hull = 0; } else if (!f.downAt && hull < f.hull) f.hull = hull;
        }
      }
    });
    p.on('leave', (peer) => drop(peer.id));
  };
  const drop = (id) => { const o = others.get(id); if (!o) return; view.remove(o.ship.key); others.delete(id); for (const b of berth) if (b.taken === id) b.taken = 0; };
  function harmFleet(f, n) {
    if (f.downAt || n <= 0) return;
    f.hull -= n;
    if (f.hull <= 0) { f.hull = 0; f.downAt = now(); if (f.ship) f.ship.down = 0; play('fail', { volume: 0.5 }); }
  }

  // ---- taking a ship, and leaving it
  const busy = () => !!app.fair?.session || player.dead || !!player.driver || !!player.seat || player.riding || player.swimming || !!app.busyNow?.();
  // (back on the pier: before one's board, a step from it, looking out to sea)
  const ashore = (b) => { const yaw = BOARD_YAW + Math.PI; player.teleport(b.quay[0] - Math.sin(yaw) * 1.4, b.quay[1] - Math.cos(yaw) * 1.4, yaw, PIER.deckY); player.vel.set(0, 0, 0); app.rig.snap(player.pos, player.yaw + Math.PI); };
  const keys = () => (app.input?.isTouch
    ? 'Stick up, down: more sail, less sail · stick left, right: the rudder · look to one side and press the round button: that side fires · the action button: leave the wheel, and walk her decks'
    : 'W, S: more sail, less sail · A, D: the rudder · look to one side: the marks on the sea are where that side would hit — click (or Space): fire · the mouse wheel: nearer, further · E: leave the wheel, and walk her decks · L: back to the pier');
  const deckKeys = () => (app.input?.isTouch
    ? 'Walk her decks as on land: she sails on as she was set · at the wheel, the action button takes it · by the shrouds of the main mast, it climbs'
    : 'Walk her decks as on land (Space jumps): she sails on as she was set · at the wheel, E takes it · by the shrouds of the main mast, E climbs to the top · back to the pier: the key shown');
  const climbKeys = () => (app.input?.isTouch ? 'Stick up: climb · stick down: come down — to the top, then to the nest at the head of the mast' : 'W: climb · S: come down — to the top, then to the nest at the head of the mast');
  let was = { up: false, down: false };
  // ---- on board: at the wheel, on deck, or up the mast (`mine.mode`). Where the robot is, in the ship's own frame:
  const spot = (m) => (m.mode === 'climb' ? CLIMB.at(m.climb.side, m.climb.s) : m.mode === 'deck' ? [m.at.x, m.at.y, m.at.z] : GALLEON.helm);
  /** The robot, put where it is on board — on the ship as she is drawn now. */
  const stand = (pl) => { const [x, y, z] = spot(mine); view.where(mine.ship, x, y, z, pl.pos); pl.yaw = mine.s.heading + mine.yaw; };
  const session = {
    riding: false, anim: ANIM.idle, ended: false, line: '',
    step: (dt, pl, control) => {
      if (!mine) return;
      const inp = app.input, fast = control && inp.run !== pl.autoRun;
      pl.speed = 0; pl.pitch = 0; pl.grounded = true;
      session.anim = ANIM.idle;
      if (mine.mode === 'deck' && !mine.down) {
        // a walk in the ship's own frame: the keys are read from where the camera looks, as on land
        const f = control ? inp.move.y : 0, r = control ? inp.move.x : 0, yaw = app.rig.heading, sn = Math.sin(yaw), cs = Math.cos(yaw);
        let wx = -sn * f + cs * r, wz = -cs * f - sn * r;
        const l = Math.hypot(wx, wz), pace = fast ? PACE.run : PACE.walk;
        if (l > 1e-3) { wx = (wx / Math.max(l, 1)) * pace; wz = (wz / Math.max(l, 1)) * pace; } else { wx = 0; wz = 0; }
        const sh = Math.sin(mine.s.heading), ch = Math.cos(mine.s.heading), vx = ch * wx - sh * wz, vz = sh * wx + ch * wz, a = mine.at, x0 = a.x, z0 = a.z, want = Math.hypot(vx, vz);
        aboard(a, dt, vx, vz, control && inp.jump && !hud.chatOpen);
        if (want > 0.4) { let d = Math.atan2(vx, vz) - mine.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); mine.yaw += d * Math.min(1, dt * 12); }
        pl.speed = Math.min(want, Math.hypot(a.x - x0, a.z - z0) / Math.max(dt, 1e-4) + 0.4);
        pl.grounded = a.on;
        session.anim = !a.on ? ANIM.jump : pl.speed > 5.6 ? ANIM.run : pl.speed > 0.5 ? ANIM.walk : ANIM.idle;
      } else if (mine.mode === 'climb' && !mine.down) {
        // the shrouds: up and down a way that only goes up (the stick, or W and S)
        const c = mine.climb, want = control ? inp.move.y : 0, before = c.s;
        if (Math.abs(want) > 0.3) c.s = Math.max(0, Math.min(CLIMB.length, c.s + Math.sign(want) * (fast ? PACE.climbFast : PACE.climb) * dt));
        if (before > 0 && c.s <= 0) { ashoreOnDeck(); stand(pl); return; }
        const moving = Math.abs(c.s - before) > 1e-6, onRopes = c.s > 0.9 && Math.abs(c.s - CLIMB.top) > 0.5 && c.s < CLIMB.nest - 0.4;
        if (moving) { pl.speed = 1.6; session.anim = ANIM.walk; }
        if (onRopes) pl.pitch = 0.3;
        mine.yaw = c.side > 0 ? -Math.PI / 2 : Math.PI / 2; // (it faces the mast)
        // (said once at each: where one is, and what there is to do)
        if (!c.top && c.s >= CLIMB.top - 0.05 && c.s < CLIMB.top + 0.6) { c.top = true; hud.note(`The main top of ${mine.ship.name}. ${app.input?.isTouch ? 'Stick up' : 'W'}: on up, to the nest.`, 4200); play('tick', { volume: 0.5 }); }
        if (!c.nest && c.s >= CLIMB.nest - 0.02) { c.nest = true; hud.note('The nest, at the head of the mast: the whole sea is yours.', 4600); play('victory', { volume: 0.45 }); }
      } else if (mine.mode === 'wheel') mine.yaw = 0;
      stand(pl);
    },
  };
  /** The wheel is left: one stands behind it, on the quarterdeck, and walks. */
  function leaveWheel() {
    if (!mine || mine.down || mine.mode !== 'wheel') return false;
    mine.mode = 'deck';
    mine.at = { x: GALLEON.aside[0], y: GALLEON.aside[1], z: GALLEON.aside[2], vy: 0, on: true }; // (beside the wheel: straight ahead is the stair down to the waist)
    mine.yaw = 0;
    view.aim(null);
    keysHelp(app).set(deckKeys());
    app.rig.yaw = mine.s.heading + Math.PI; app.rig.pitch = -0.22; // (the camera behind the robot, looking forward over her decks)
    play('click', { volume: 0.4 });
    return true;
  }
  /** …and taken again, by who stands at it. */
  function takeWheel() {
    if (!mine || mine.down || mine.mode !== 'deck') return false;
    mine.mode = 'wheel'; mine.at = null; mine.yaw = 0;
    was = { up: app.input.move.y > 0.55, down: app.input.move.y < -0.55 }; // (a key held on the way to it sets no sail)
    keysHelp(app).set(keys());
    app.rig.yaw = mine.s.heading + Math.PI; app.rig.pitch = -0.32;
    play('bell', { volume: 0.4 });
    return true;
  }
  /** Up the shrouds of the main mast, on that side (1: her left, −1: her right). */
  function climb(side) {
    if (!mine || mine.down || mine.mode !== 'deck') return false;
    mine.mode = 'climb'; mine.climb = { side: side < 0 ? -1 : 1, s: 0.01, top: false, nest: false }; mine.at = null;
    keysHelp(app).set(climbKeys());
    play('click', { volume: 0.4 });
    return true;
  }
  /** Down from the shrouds: on the deck again, at their foot. */
  function ashoreOnDeck() {
    const [x, y, z] = CLIMB.at(mine.climb.side, 0);
    mine.mode = 'deck'; mine.at = { x, y, z, vy: 0, on: true }; mine.climb = null;
    keysHelp(app).set(deckKeys());
  }
  /** What there is to do where one stands on deck: the wheel, the shrouds — or nothing. */
  function deckAction() {
    const a = mine.at;
    if (!a || !a.on) return null;
    if (Math.abs(a.y - GALLEON.helm[1]) < 0.4 && Math.hypot(a.x - GALLEON.helm[0], a.z - GALLEON.helm[2]) < 2) return { label: 'Take the wheel', run: takeWheel };
    if (Math.abs(a.y - GALLEON.deck) < 0.4 && Math.hypot(Math.abs(a.x) - CLIMB.ask[0], a.z - CLIMB.ask[1]) < CLIMB.reach) return { label: 'Climb the shrouds — to the top of the mast', run: () => climb(a.x < 0 ? -1 : 1) };
    return null;
  }
  function take(b) {
    if (mine || busy() || b.taken || !b.ship || now() < b.backAt) return false;
    lift(b);
    const ship = view.add('mine', b.k, b.x, b.z, b.heading);
    mine = { s: newShip(b.x, b.z, b.heading), b, ship, sunk: 0, down: 0, by: 0, foe: -1e9, mode: 'wheel', at: null, climb: null, yaw: 0 }; // (foe: when one's balls last struck a ship of the fleet; mode: at the wheel, on deck — `at`: where, in her frame —, or up the mast — `climb`)
    player.driver = session;
    session.ended = false;
    ui.classList.add('on');
    q('.ships b').textContent = ship.name;
    keysHelp(app).set(keys());
    play('bell', { volume: 0.6 });
    app.rig.yaw = b.heading + Math.PI; app.rig.pitch = -0.32;
    toldAt = 0;
    return true;
  }
  /** One is off one's ship: back on the quay; the ship lies at its berth again (`after` s later, if it went down). */
  function leave(after = 0) {
    if (!mine) return;
    const b = mine.b;
    view.remove('mine'); view.aim(null);
    if (me()) tell(OP.ship, packShip(mine.s, b.k, mine.sunk, !!mine.down, true)); // (the others stop drawing it)
    mine = null;
    b.backAt = now() + after;
    if (player.driver === session) player.driver = null;
    player.pitch = 0; player.grounded = true;
    ui.classList.remove('on');
    hud.setRun(null);
    keysHelp(app).clear();
    if (!player.dead) ashore(b);
  }
  // (on board there are two things to do at the most, which the two action keys offer: what the place offers — to
  // leave the wheel, to take it, to climb —, and to go back to the pier)
  world.actionSources.unshift((p) => {
    if (mine) return mine.down ? null : mine.mode === 'wheel' ? { label: 'Leave the wheel — walk her decks', run: leaveWheel } : mine.mode === 'deck' ? deckAction() : null;
    if (busy() || Math.abs(p.pos.y - PIER.deckY) > 1.2) return null;
    // (the boards stand a few steps apart: the nearest one within reach is the one asked)
    let b = null, near = 2.6 * 2.6;
    for (const o of berth) { const d = (p.pos.x - o.quay[0]) ** 2 + (p.pos.z - o.quay[1]) ** 2; if (d < near) { near = d; b = o; } }
    if (!b) return null;
    return b.ship && !b.taken ? { label: `Take the helm of ${LIVERIES[b.k].name} — she lies at anchor out at sea`, run: () => take(b) } : { label: `${LIVERIES[b.k].name} is at sea`, run: () => hud.note('That ship is at sea. Another one, perhaps?', 2600) };
  });
  world.actionSources.splice(1, 0, () => (mine && !mine.down && !(mine.mode === 'deck' && !mine.at.on) ? { label: 'Leave the ship — back to the pier', run: () => leave() } : null));
  // (the guns: a click, or Space — while one has the helm)
  const canvas = app.engine.renderer.domElement;
  let trigger = false;
  canvas.addEventListener('mousedown', (e) => { if (mine && e.button === 0) trigger = true; });

  // ---- every frame
  const eye = { yaw: 0, side: 0, up: SHIP.aim[0] };
  let lifted = 0, near = 7; // (on board: how much a deck in the way lifts the camera, and how near the robot it is)
  world.zones.push({
    update: (dt, time, camera) => {
      hear();
      const t = now(), stamp = performance.now();
      // the ships at their berths: there unless somebody has taken them, or they went down a moment ago
      for (const b of berth) { if (b.taken && !others.has(b.taken)) b.taken = 0; if (!b.taken && !(mine && mine.b === b) && t >= b.backAt) lay(b); else lift(b); }
      // the fleet: where the clock says, unless it went down (back a while later, whole)
      api.fleetT = t; // (the moment it is placed for, for the checks: two pages are compared at their own)
      for (const f of fleet) {
        if (f.downAt && t - f.downAt > FLEET.back) { f.downAt = 0; f.hull = FLEET.hull; if (f.ship) { view.remove(f.ship.key); f.ship = null; } }
        if (!f.ship && !f.downAt) f.ship = view.add(`fleet${f.k}`, 4 + f.k, 0, 0, 0);
        if (!f.ship) continue;
        if (!f.downAt) { const [x, z, heading] = fleetAt(f.k, t); f.ship.x = x; f.ship.z = z; f.ship.heading = heading; f.ship.v = FLEET.speed; }
        else f.ship.v = 0;
        f.ship.hull = f.hull / FLEET.hull;
      }
      // the others' ships: on from where they were last told, eased
      for (const [id, o] of others) {
        if (stamp - o.at > 4000) { drop(id); continue; }
        const st = o.state, ago = Math.min(0.6, (stamp - o.at) / 1000), tx = st.x + Math.sin(st.heading) * st.v * ago, tz = st.z + Math.cos(st.heading) * st.v * ago, k = Math.min(1, dt * 7);
        o.ship.x += (tx - o.ship.x) * k; o.ship.z += (tz - o.ship.z) * k;
        let d = st.heading - o.ship.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
        o.ship.heading += d * k; o.ship.v = st.v; o.ship.heel += (-st.rudder * Math.min(1, Math.abs(st.v) / SHIP.speeds[3]) * 0.11 - o.ship.heel) * Math.min(1, dt * 2);
      }
      // one's own
      if (mine) {
        const s = mine.s, input = app.input;
        if (player.dead || player.driver !== session) { leave(); return; }
        if (!mine.down) {
          // the hands, at the wheel: more sail and less sail at each push of the stick, the rudder while it is held
          // (away from the wheel she sails on as she was set, her rudder amidships)
          const helm = mine.mode === 'wheel', up = helm && input.move.y > 0.55, down = helm && input.move.y < -0.55;
          if (up && !was.up) { s.sails = Math.min(3, s.sails + 1); play('click', { volume: 0.4 }); }
          if (down && !was.down) { s.sails = Math.max(0, s.sails - 1); play('click', { volume: 0.4, rate: 0.8 }); }
          was = { up, down };
          if (sail(s, dt, s.sails, helm ? -input.move.x : 0, free)) {
            // (what stopped her: the bottom — or the edge of her sea, which is the bay on one side and the end of the map on the others)
            const sn = Math.sin(s.heading), cs = Math.cos(s.heading), ahead = [s.x + sn * (SHIP.length / 2 + 2), s.z + cs * (SHIP.length / 2 + 2)];
            play('whack', { volume: 0.5, rate: 0.6 });
            hud.note(reefAt(ahead[0], ahead[1], 4) ? 'A reef! Less sail, and turn away.' : atSea(ahead[0], ahead[1]) ? 'Aground! Less sail, and turn away.' : ahead[0] < SEA.x[0] ? 'The bay is not for great ships: less sail, and turn away.' : 'The charts end here: less sail, and turn away.', 2400);
          }
          // (two ships do not sail through each other: the nearer one comes, the harder it is pushed off)
          for (const o of view.ships.values()) {
            if (o.key === 'mine' || o.down >= 0) continue;
            const dx = s.x - o.x, dz = s.z - o.z, d = Math.hypot(dx, dz), min = SHIP.reach * 2;
            if (d < min && d > 0.01) { const px = s.x + (dx / d) * (min - d) * 0.5, pz = s.z + (dz / d) * (min - d) * 0.5; if (hullPoints(px, pz, s.heading).every(([x, z]) => free(x, z))) { s.x = px; s.z = pz; } if (Math.abs(s.v) > 4.5) { s.hull -= SHIP.ram; s.v *= 0.3; play('whack', { volume: 0.7, rate: 0.5 }); hud.note('Mind the other ships!', 2000); } }
          }
          s.loaded[0] = Math.max(0, s.loaded[0] - dt); s.loaded[1] = Math.max(0, s.loaded[1] - dt);
        } else s.v *= Math.max(0, 1 - dt * 0.8);
        Object.assign(mine.ship, { x: s.x, z: s.z, heading: s.heading, v: s.v, heel: s.heel, hull: s.hull / SHIP.hull });
        // the camera, at the wheel (and as she goes down): round the ship, where the rig's own yaw and pitch say —
        // further off than round a robot. (On deck and up the mast it is round the robot: below, once she is placed.)
        const yaw = app.rig.yaw, pitch = Math.max(-1.1, Math.min(-0.06, app.rig.pitch)), dist = 44 * Math.max(0.55, Math.min(1.8, app.rig.distance / 7)), cp = Math.cos(pitch), sp = Math.sin(pitch), fy = 7.5;
        if (mine.mode === 'wheel' || mine.down) {
          camera.position.set(s.x + Math.sin(yaw) * cp * dist, Math.max(2.2, fy - sp * dist), s.z + Math.cos(yaw) * cp * dist);
          camera.lookAt(s.x, fy, s.z);
          camera.updateMatrixWorld();
        }
        // which side one looks at, and how far: the guns of that side are laid for it
        const rel = Math.atan2(Math.sin(yaw + Math.PI - s.heading), Math.cos(yaw + Math.PI - s.heading)), abeam = mine.mode === 'wheel' && Math.abs(Math.sin(rel)) > 0.42 && !mine.down;
        eye.side = Math.sin(rel) > 0 ? 1 : -1;
        const far = fy / Math.max(0.05, Math.tan(-pitch)) - dist * cp; // (where the middle of the picture meets the sea, from the ship)
        eye.up = layFor(Math.max(20, Math.min(150, far)));
        const k = eye.side > 0 ? 0 : 1, ready = 1 - s.loaded[k] / SHIP.reload;
        view.aim(abeam ? mine.ship : null, eye.side, eye.up, ready);
        if ((trigger || input.jump) && abeam && s.loaded[k] <= 0 && !hud.chatOpen) {
          const seed = newSeed();
          s.loaded[k] = SHIP.reload;
          view.fire(s.x, s.z, s.heading, eye.side, eye.up, seed, { mine: true, by: me() });
          if (me()) tell(OP.fire, [s.x, s.z, s.heading, eye.side, eye.up, seed]);
        }
        trigger = false;
        // going down: a few seconds, and one is back on the pier
        if (!mine.down && s.hull <= 0) { mine.down = t; mine.ship.down = 0; view.aim(null); play('fail', { volume: 0.7 }); hud.note(mine.by ? `Your ship is going down — ${mine.by >= 100 ? LIVERIES[4 + mine.by - 100].name : nameOf(mine.by)} has sunk her.` : 'Your ship is going down!', 4200); }
        if (mine.down && t - mine.down > SHIP.sink) { leave(SHIP.back); return; }
        // the others are told, four times a second — what struck since the last time with it —, and, now and then, what one knows of the fleet
        if (me() && stamp - toldAt > 250) {
          toldAt = stamp;
          tell(OP.ship + 16 * (mine.mode === 'wheel' ? 0 : packCrew(...spot(mine))), packShip(s, mine.b.k, mine.sunk, !!mine.down)); // (…and where one is on board)
          if (owed.struck) { tell(OP.hit, [owed.struck, s.x, 2, s.z, owed.by]); owed.struck = 0; }
          for (const f of fleet) if (owed.fleet[f.k]) { tell(OP.hit + 16 * (100 + f.k), [owed.fleet[f.k], f.ship ? f.ship.x : 0, 2, f.ship ? f.ship.z : 0, me()]); owed.fleet[f.k] = 0; }
        }
        if (me() && stamp - fleetToldAt > 3000) { fleetToldAt = stamp; tell(OP.fleet, fleet.flatMap((f) => [Math.round(f.hull), f.downAt ? Math.max(0.01, t - f.downAt) : 0])); }
        // the fleet fires back: at who has struck one of its ships of late, is within its reach, and abeam of it
        for (const f of fleet) {
          if (!f.ship || f.downAt || mine.down || t - mine.foe > FLEET.grudge || t - f.firedAt < FLEET.every) continue;
          // (its gunners train their guns: on where one's ship will be — most of the way there: who turns in time is missed)
          const lead = 0.7 * fall(layFor(Math.hypot(s.x - f.ship.x, s.z - f.ship.z)))[1], dx = s.x + Math.sin(s.heading) * s.v * lead - f.ship.x, dz = s.z + Math.cos(s.heading) * s.v * lead - f.ship.z, d = Math.hypot(dx, dz), bear = Math.atan2(dx, dz) - f.ship.heading;
          if (d > FLEET.range || d < 14 || Math.abs(Math.sin(bear)) < 0.5) continue;
          f.firedAt = t;
          const side = Math.sin(bear) > 0 ? 1 : -1, seed = newSeed(), up = layFor(d - SHIP.beam / 2), aimed = Math.atan2(dx, dz) - (side * Math.PI) / 2; // (`aimed`: the heading its guns fire across)
          view.fire(f.ship.x, f.ship.z, aimed, side, up, seed, { by: 100 + f.k });
          if (me()) tell(OP.fire + 16 * (100 + f.k), [f.ship.x, f.ship.z, aimed, side, up, seed]);
        }
        // what one's ship has left, and what its guns are at
        q('.ships-hull i').style.transform = `scaleX(${Math.max(0, s.hull / SHIP.hull).toFixed(3)})`;
        [...ui.querySelectorAll('.ships-sails i')].forEach((e, i) => e.classList.toggle('on', i < s.sails));
        q('.port').className = `port${s.loaded[0] <= 0 ? ' ready' : ''}${abeam && eye.side > 0 ? ' now' : ''}`;
        q('.star').className = `star${s.loaded[1] <= 0 ? ' ready' : ''}${abeam && eye.side < 0 ? ' now' : ''}`;
        q('.ships-sunk').textContent = mine.sunk ? `${mine.sunk} sunk` : '';
        hud.setRun(`${mine.ship.name} — ${['no sail', 'a third of her sail', 'two thirds of her sail', 'full sail'][s.sails]}${mine.mode === 'deck' ? ' · on deck' : mine.mode === 'climb' ? ' · aloft' : ''}`);
      }
      // the balls, the ships — and what the balls did
      for (const ev of view.update(dt, mine ? 'mine' : null)) {
        if (ev.what === 'struck' && mine && !mine.down) {
          const afloat = mine.s.hull > 0;
          mine.s.hull -= SHIP.harm; mine.by = ev.by;
          owed.struck += SHIP.harm; owed.by = ev.by;
          if (afloat && mine.s.hull <= 0 && ev.by && ev.by < 100 && me()) tell(OP.hit + 16 * 99, [0, ev.x, ev.y, ev.z, ev.by]); // (…and who sent her down)
        } else if (ev.what === 'hit' && ev.key.startsWith('fleet')) {
          const f = fleet[+ev.key.slice(5)];
          if (f && !f.downAt) { harmFleet(f, SHIP.harm); owed.fleet[f.k] += SHIP.harm; if (mine) mine.foe = now(); if (f.downAt && mine) { mine.sunk++; hud.note(`${LIVERIES[4 + f.k].name} goes down — yours!`, 4200); play('victory', { volume: 0.7 }); } }
        }
      }
      // who is on board is where the ship is, now that she is placed: one's own robot — and, on deck and up the
      // mast, the camera round it —, and the others' captains on their ships as this page draws them
      if (mine) {
        stand(player);
        player._sync();
        if (mine.mode !== 'wheel' && !mine.down) {
          const p = player.pos, yaw = app.rig.yaw, pitch = Math.max(-1.25, Math.min(0.5, app.rig.pitch)), cp = Math.cos(pitch), fy = p.y + 1.45;
          const dx = Math.sin(yaw) * cp, dy = -Math.sin(pitch), dz = Math.cos(yaw) * cp, s = mine.s, sh = Math.sin(s.heading), ch = Math.cos(s.heading), bob = mine.ship.group.position.y;
          // (what it must stay over: the sea — and, over the ship, her decks)
          const over = (t) => { const x = p.x + dx * t - s.x, z = p.z + dz * t - s.z, f = floorAt(ch * x - sh * z, sh * x + ch * z); return f === null ? 0.4 : f + bob + 0.45; };
          let dist = Math.max(2.2, Math.min(16, app.rig.distance)), lift = 0;
          if (mine.mode === 'deck') {
            // a deck that stands higher than the one the robot is on, between it and the camera: the camera comes
            // nearer, and stays on the robot's side of it; a lower rise lifts it, as the ground does on land
            for (let i = 1; i <= 12; i++) { const t = (i / 12) * dist; if (over(t) > p.y + 1.3) { dist = Math.max(2.2, t - dist / 12 - 0.2); break; } }
            for (let i = 1; i <= 8; i++) { const t = (i / 8) * dist, g = over(t), y = fy + dy * t; if (y < g) lift = Math.max(lift, ((g - y) * dist) / t); }
          }
          lifted += (Math.min(lift, dist * 0.9) - lifted) * Math.min(1, dt * (lift > lifted ? 14 : 4));
          near += (dist - near) * (dist < near ? 1 : Math.min(1, dt * 5));
          camera.position.set(p.x + dx * near, Math.max(fy + dy * near + lifted, over(near)), p.z + dz * near);
          camera.lookAt(p.x, fy + 0.1, p.z);
          camera.updateMatrixWorld();
        }
      }
      for (const [id, o] of others) {
        const peer = app.presence?.peers?.get(id);
        if (!peer) continue;
        const to = o.crew || GALLEON.helm, k = Math.min(1, dt * 9);
        for (let i = 0; i < 3; i++) o.spot[i] += (to[i] - o.spot[i]) * k;
        const w = view.where(o.ship, o.spot[0], o.spot[1], o.spot[2]);
        peer.x = w.x; peer.y = w.y; peer.z = w.z;
      }
    },
  });
  // (who sent another captain's ship down is told by that captain's page: `run` 99)
  const credit = () => { const p = app.presence; if (!p || credit.on === p) return; credit.on = p; p.on('thing', (e) => { if (e.kind === KIND && (e.run & 15) === OP.hit && Math.floor(e.run / 16) === 99 && e.d[4] === me() && mine) { mine.sunk++; hud.note(`${nameOf(e.id)}'s ship goes down — yours!`, 4200); play('victory', { volume: 0.7 }); } }); };
  world.zones.push({ update: credit });

  const api = { view, berth, fleet, others, take: (k) => take(berth[k]), leave, leaveWheel, takeWheel, climb, mine: () => mine, spot: () => (mine ? spot(mine) : null), free, eye, gate: view.gate };
  app.galleons = api;
  app.galleonsRun = () => (mine ? mine : null);
  (app.labGames ||= {}).galleons = { run: () => mine, leave };
  return api;
}
