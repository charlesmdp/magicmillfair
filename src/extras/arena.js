// The arena (an extra, behind the owner's switch `arena`): a ring on piles before the wall of thanks where robots fight each other
// with the powers of the RPG — two to five of them, each for itself, a round at a time. One walks out along the
// walkway and asks under the arch: one is in the ring, and chooses a class and four of its powers; thirty seconds
// once there are two (three once everybody has said "ready"), then the round: the last one standing wins it. Alone,
// one may spar with machines meanwhile — or fight the champions of the fair, five robots one after the other, each
// better than the last (champion.js beside the rules: the page plays them, and nobody else sees them). Who watches
// from the gallery sees the powers too. On the floor of the ring stones, trees and mounds rise and sink all the
// time (rules.js: COVER — where the clock everybody shares says): what flies stops on them, and who stands behind
// one is not seen from the other side.
//
// The place is world/zones/games/arena/Ring.js; how a round goes and what travels, rules.js beside it; the fight
// itself is the RPG's (src/rpg/play/Brawl.js), and nothing of the RPG is fetched until somebody needs it: this file
// asks for it (src/rpg/rpg.js: a file of its own in what is built) when one walks in — or stands near a round.
// Nothing changes on the server: the relay's small message (Presence.sendThing, kind 3) carries it all.
import { Ring } from '../world/zones/games/arena/Ring.js';
import { ARENA, PHASE, AT, OP, KIND, Round, corner, packHere, readHere, packBuild, readBuild, coverAt, coverHeight, clearSpot } from '../world/zones/games/arena/rules.js';
import { CHAMPION, LADDER, Champion } from '../world/zones/games/arena/champion.js';
import { ANIM, emoteIndex } from '../player/Character.js';
import { PAINTS } from '../../server/items.js';
import { sharedNow } from '../net/api.js';
import { keysHelp } from './help.js';

const KEYS = ['Left button', 'Right button', '1', '2', '3', 'F'];
const RUNG = 'mmf.arena.rung'; // (how many of the champions this browser has beaten)
const WAVES = [['spider', 4], ['spider', 3, 'drone', 2], ['golem', 1, 'spider', 3], ['drone', 3, 'golem', 1], ['golem', 2, 'spider', 4]]; // the machines one spars with, wave after wave: [family, how many, …]
const css = `
.arena{position:fixed;inset:0;z-index:27;pointer-events:none;font:500 14px/1.4 system-ui,sans-serif;color:#f6efdc}
.arena-lobby{position:absolute;left:50%;bottom:max(18px,3vh);transform:translateX(-50%);width:min(96vw,640px);padding:14px 16px 14px;border-radius:18px;background:rgba(16,14,30,.93);border:2px solid rgba(246,239,220,.3);box-shadow:0 14px 44px rgba(0,0,0,.55);display:none;pointer-events:auto}
.arena-lobby.on{display:block}
.arena-lobby header{display:flex;align-items:baseline;gap:12px;margin-bottom:10px}
.arena-lobby header b{font:700 21px/1 Georgia,'Times New Roman',serif;color:#fff6dd}
.arena-lobby header span{flex:1;color:#ffd98a;font-weight:600}
.arena-classes{display:flex;gap:6px;flex-wrap:wrap}
.arena-classes button{flex:1 1 0;min-width:96px;padding:8px 6px;border-radius:10px;border:2px solid transparent;background:rgba(255,255,255,.07);color:#f6efdc;font:600 13px/1.1 system-ui,sans-serif;cursor:pointer}
.arena-classes button i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;background:var(--tone)}
.arena-classes button.on{border-color:var(--tone);background:rgba(255,255,255,.14)}
.arena-says{margin:8px 2px 8px;min-height:2.8em;color:#cfc9e6;font-size:13px}
.arena-powers{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end}
.arena-tile{position:relative;width:52px;height:52px;padding:0;border-radius:12px;border:2px solid rgba(246,239,220,.22);background:#1c1836;cursor:pointer;opacity:.5}
.arena-tile img{width:100%;height:100%;border-radius:10px;display:block;pointer-events:none}
.arena-tile kbd{position:absolute;left:3px;bottom:3px;font:700 10px/1 system-ui,sans-serif;padding:2px 4px;border-radius:5px;background:rgba(0,0,0,.72);color:#fff}
.arena-tile.on{opacity:1;border-color:#ffd98a}
.arena-tile.fixed{opacity:1;border-color:rgba(246,239,220,.6);cursor:default}
.arena-tile.great{width:58px;height:58px;margin-left:4px}
.arena-card{position:absolute;left:50%;bottom:calc(100% + 10px);transform:translateX(-50%);width:min(92vw,310px);display:none;pointer-events:none}
.arena-card.on{display:block}
.arena-who{display:flex;gap:6px;flex-wrap:wrap;margin:11px 0 10px}
.arena-who span{padding:5px 9px;border-radius:999px;background:rgba(255,255,255,.08);font-size:12.5px}
.arena-who span.ready{background:#2d8a5a;color:#fff}
.arena-who span i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px;background:var(--tone)}
.arena-ladder{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font-size:12.5px;color:#cfc9e6}
.arena-ladder[hidden]{display:none}
.arena-ladder button{padding:5px 10px;border-radius:999px;border:2px solid transparent;background:rgba(255,255,255,.08);color:#f6efdc;font:600 12.5px/1 system-ui,sans-serif;cursor:pointer}
.arena-ladder button.done{background:#2d8a5a;color:#fff}
.arena-ladder button.on{border-color:#ffd98a}
.arena-ladder button:disabled{opacity:.4;cursor:default}
.arena-lobby footer{display:flex;gap:8px;flex-wrap:wrap}
.arena-lobby footer .arena-champ{background:#ffd98a;color:#2a1c05}
.arena-lobby footer button{padding:10px 16px;border-radius:999px;border:0;font:700 14px/1 system-ui,sans-serif;cursor:pointer;background:rgba(255,255,255,.12);color:#f6efdc}
.arena-lobby footer .arena-ready{background:#e2562f;color:#fff;flex:1}
.arena-lobby footer .arena-ready.on{background:#2d8a5a}
.arena-lobby footer .arena-ready:disabled{opacity:.45;cursor:default}
.arena-lobby footer button[hidden]{display:none}
html.arena-choosing .arena-layer .rpg-fight{display:none}
.arena-layer .rpg-xp,.arena-layer .rpg-target small{display:none}
html.arena-frozen .arena-layer .rpg-vignette{opacity:1;box-shadow:inset 0 0 120px 30px rgba(170,230,255,.55)}
@media (max-width:560px){.arena-tile{width:46px;height:46px}.arena-tile.great{width:50px;height:50px}.arena-classes button{min-width:30%}}
@media (max-height:520px){.arena-lobby{max-height:calc(100vh - 16px);overflow-y:auto;bottom:8px;padding:10px 12px}.arena-says{min-height:0;margin:6px 2px}.arena-who{margin:8px 0}.arena-ladder{margin-bottom:8px}}
`;

export function attach(app) {
  const { world, player, hud } = app;
  const ring = new Ring(world).build();
  world.bakeShadows?.();
  const style = document.createElement('style');
  style.id = 'arena-style'; style.textContent = css;
  document.head.append(style);
  const ui = document.createElement('div');
  ui.className = 'arena';
  ui.innerHTML = '<div class="arena-lobby"><div class="arena-card rpg-card"></div><header><b>The Arena</b><span></span></header><div class="arena-classes"></div><p class="arena-says"></p><div class="arena-powers"></div><div class="arena-who"></div><div class="arena-ladder"></div>'
    + '<footer><button type="button" class="arena-ready">Ready</button><button type="button" class="arena-champ">Fight a champion</button><button type="button" class="arena-spar">Spar with machines</button><button type="button" class="arena-leave">Leave the ring</button></footer></div>';
  document.body.append(ui);
  const q = (sel) => ui.querySelector(sel), lobby = q('.arena-lobby'), card = q('.arena-card'), root = document.documentElement;

  const round = new Round(), now = () => sharedNow() / 1000;
  let rpg = null, brawl = null, loading = null; // (the RPG's own files: asked for when somebody needs them)
  let sparring = false, wave = 0, waveAt = 0, picked = [], beatAt = 0, wasIn = 0, panelAt = 0;
  // (the champions of the fair: the bout that is on — { k, def, champ, robot, tag, at, me, t0, over, won } —, how many
  // of them this browser has beaten, and which one the panel offers: the next, or one of those before it again)
  const climbed = () => { try { return Math.max(0, Math.min(LADDER.length, parseInt(localStorage.getItem(RUNG), 10) || 0)); } catch { return 0; } };
  let bout = null, beaten = climbed(), rung = Math.min(beaten, LADDER.length - 1);
  const me = () => app.presence?.id || 0;
  const nameOf = (id) => (id === CHAMPION ? bout?.def.name || 'A champion' : id === me() ? app.me?.name || 'You' : app.presence?.peers?.get(id)?.name || 'A robot');
  const ids = () => Object.keys(rpg.CLASSES);
  // (where the robot of one of the others is drawn: an object each, written again at every asking)
  const spots = new Map();
  const where = (id) => {
    if (id === CHAMPION) return bout ? bout.at : null;
    const r = app.avatars?.items?.get(id)?.character?.root;
    if (!r) return null;
    let o = spots.get(id);
    if (!o) spots.set(id, (o = { x: 0, y: 0, z: 0, yaw: 0 }));
    o.x = r.position.x; o.y = r.position.y; o.z = r.position.z; o.yaw = r.rotation.y;
    return o;
  };
  const need = () => (loading ||= import('../rpg/rpg.js').then((m) => {
    rpg = m;
    const layer = m.layerOf(app);
    layer.classList.add('arena-layer');
    brawl = new m.Brawl(app, { layer, where });
    m.mount(app, brawl);
    brawl.link.onCast = cast;
    brawl.onDown = fell;
    api.brawl = brawl;
    return brawl;
  }).catch((err) => { loading = null; console.error('[arena]', err); throw err; }));

  // ---- what travels: little, and no more than the relay takes from one visitor (eight a second) — what was struck
  // first, then what one is, then what one cast (which is only seen)
  const wire = { tokens: 6, at: performance.now(), hits: new Map(), dazes: [], casts: [], here: null, hitAt: 0, basicAt: 0 };
  const tell = (run, d) => app.presence?.sendThing?.(KIND, run, d);
  const pump = () => {
    const t = performance.now();
    wire.tokens = Math.min(6, wire.tokens + ((t - wire.at) * 6.5) / 1000); wire.at = t;
    while (wire.casts.length && t - wire.casts[0].t > 400) wire.casts.shift(); // (a cast told too late is not worth telling)
    while (wire.tokens >= 1) {
      let m = wire.dazes.shift();
      if (!m && wire.hits.size && t - wire.hitAt > 240) {
        const d = [];
        for (const [id, n] of wire.hits) { if (d.length >= 8) break; d.push(id, n); wire.hits.delete(id); }
        m = { run: OP.hit, d }; wire.hitAt = t;
      }
      if (!m && wire.here) { m = wire.here; wire.here = null; }
      if (!m) m = wire.casts.shift();
      if (!m) break;
      tell(m.run, m.d);
      wire.tokens -= 1;
    }
  };
  /** One's own cast was taken by the rules: the others are told, so that they see it. */
  function cast(slot, aim) {
    if (!me()) return;
    const t = performance.now(), p = player.pos;
    if (slot === 0) { if (t - wire.basicAt < 380) return; wire.basicAt = t; } // (what is cast all the time: not every time)
    wire.casts.push({ t, run: OP.cast + 16 * slot, d: [p.x, p.y, p.z, aim.dx, aim.dy, aim.dz, Number.isFinite(aim.px) ? aim.px : p.x, Number.isFinite(aim.pz) ? aim.pz : p.z] });
  }
  /** What one is, said to the others: now (`at once`), and every half second while one is in. */
  const beat = (atOnce = false) => {
    const t = performance.now();
    if (!atOnce && t - beatAt < ARENA.beat * 1000) return;
    beatAt = t;
    if (!brawl || !me()) return;
    const h = brawl.link.hero, mine = round.mine, cls = ids().indexOf(h.cls);
    mine.cls = cls; mine.build = packBuild(h.slots, rpg.CLASSES[h.cls].powers); mine.flags = brawl.flags; mine.integrity = h.integrity; mine.shield = h.shield;
    wire.here = { run: OP.here, d: packHere(mine, round.word()) };
  };

  // ---- the others: what they say they are, what they cast, what their casts did to one's own hero
  let wired = null;
  const hear = () => {
    const p = app.presence;
    if (!p || wired === p) return;
    wired = p;
    p.on('thing', (e) => {
      if (e.kind !== KIND || !Array.isArray(e.d) || !e.id) return;
      const op = e.run & 15, about = Math.floor(e.run / 16);
      if (op === OP.here) {
        const here = readHere(e.d, now());
        if (!here) return;
        if (here.at === AT.out) { round.forget(e.id); brawl?.link.drop(e.id); return; }
        round.hear(e.id, here, now());
        if (!brawl) return;
        const cls = ids()[here.cls];
        if (!cls) return;
        brawl.link.rival(e.id, { name: nameOf(e.id), cls, slots: readBuild(here.build[0], here.build[1], rpg.CLASSES[cls].powers), flags: here.at === AT.fighting ? here.flags : 0, left: here.integrity + here.shield, at: () => where(e.id) });
      } else if (!brawl) {
        // (somebody casts in the ring, and one stands near enough to watch: the RPG is asked for — its powers are shown from the next cast on)
        if (op === OP.cast && !loading && Math.hypot(player.pos.x - ARENA.x, player.pos.z - ARENA.z) < ARENA.watch) need().catch(() => {});
      } else if (op === OP.cast) {
        const [x, y, z, dx, dy, dz, px, pz] = e.d;
        if (e.d.length >= 8) brawl.link.ghostCast(e.id, about, { x, y, z, dx, dy, dz, px, pz });
      } else if (op === OP.hit) {
        for (let k = 0; k + 1 < e.d.length; k += 2) if (e.d[k] === me() && round.mine.at === AT.fighting && fights(e.id)) brawl.struck(e.id, Math.max(0, Math.min(2000, e.d[k + 1])));
      } else if (op === OP.daze && about === me() && round.mine.at === AT.fighting && fights(e.id)) {
        const [freeze, slow, shock, dx, dz] = e.d;
        brawl.struck(e.id, 0, { freeze: +freeze || 0, slow: +slow || 0, shock: +shock || 0, dx: +dx || 0, dz: +dz || 0 });
      }
    });
    p.on('leave', (peer) => { round.forget(peer.id); brawl?.link.drop(peer.id); spots.delete(peer.id); });
  };
  /** Is that visitor in the round that is on? (only they strike one's hero) */
  const fights = (id) => round.phase === PHASE.fight && round.seen.get(id)?.at === AT.fighting;

  // ---- the panel of the lobby: a class, four of its powers, "ready"
  const others = (cls) => rpg.CLASSES[cls].powers.filter((id) => !rpg.POWERS[id].basic && !rpg.POWERS[id].great);
  const wear = () => {
    // (the four chosen, in the order of the class's table, between its first power and its greatest)
    const h = brawl.link.hero, c = rpg.CLASSES[h.cls], all = c.powers;
    if (picked.length !== 4) return false;
    const slots = [all.find((id) => rpg.POWERS[id].basic), ...all.filter((id) => picked.includes(id)), all.find((id) => rpg.POWERS[id].great)];
    return brawl.link.setBuild(slots).ok;
  };
  const draw = () => {
    if (!brawl) return;
    const h = brawl.link.hero, C = rpg.CLASSES, P = brawl.link.tables.POWERS, tone = (c) => `#${(c.color >>> 0).toString(16).padStart(6, '0')}`;
    q('.arena-classes').replaceChildren(...ids().map((id) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = id === h.cls ? 'on' : ''; b.style.setProperty('--tone', tone(C[id])); b.dataset.cls = id;
      b.innerHTML = '<i></i>'; b.append(C[id].name);
      b.onclick = () => { if (id === brawl.link.hero.cls || round.mine.at === AT.fighting) return; brawl.link.setClass(id); picked = brawl.link.hero.slots.slice(1, 5); unready(); app.audio?.play('click', { volume: 0.5 }); draw(); beat(true); };
      return b;
    }));
    q('.arena-says').textContent = C[h.cls].says;
    const chosen = C[h.cls].powers.filter((id) => picked.includes(id));
    q('.arena-powers').replaceChildren(...C[h.cls].powers.slice().sort((a, b) => (P[a].basic ? -1 : P[a].great ? 1 : 0) - (P[b].basic ? -1 : P[b].great ? 1 : 0)).map((id) => {
      const p = { id, ...P[id] }, fixed = !!(p.basic || p.great), on = fixed || picked.includes(id), key = p.basic ? KEYS[0] : p.great ? KEYS[5] : on ? KEYS[1 + chosen.indexOf(id)] : '';
      const b = document.createElement('button');
      b.type = 'button'; b.className = `arena-tile${on ? ' on' : ''}${fixed ? ' fixed' : ''}${p.great ? ' great' : ''}`; b.dataset.power = id; b.title = p.name;
      b.innerHTML = `<img alt="" draggable="false" src="${rpg.iconOf(p)}">${key ? `<kbd>${key === 'Left button' ? 'LMB' : key === 'Right button' ? 'RMB' : key}</kbd>` : ''}`;
      b.onmouseenter = () => { card.innerHTML = rpg.powerCard(p, h, { on: key, cls: C[h.cls].name }); card.classList.add('on'); };
      b.onmouseleave = () => card.classList.remove('on');
      if (!fixed) b.onclick = () => {
        if (picked.includes(id)) picked = picked.filter((k) => k !== id);
        else { if (picked.length >= 4) picked.shift(); picked.push(id); }
        unready(); wear(); app.audio?.play('click', { volume: 0.5 }); draw(); beat(true);
      };
      return b;
    }));
    const ready = q('.arena-ready');
    ready.disabled = picked.length !== 4;
    ready.classList.toggle('on', round.mine.at === AT.ready);
    ready.textContent = picked.length !== 4 ? 'Choose four powers' : round.mine.at === AT.ready ? 'Ready ✓' : 'Ready';
    // the champions: those one has beaten, the next one — and the others, not yet
    q('.arena-ladder').replaceChildren('Champions of the fair:', ...LADDER.map((d, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = `${k < beaten ? 'done' : ''}${k === rung ? ' on' : ''}`; b.disabled = k > beaten; b.dataset.rung = k;
      b.title = k > beaten ? `Beat ${LADDER[k - 1].name} first` : `${d.name} — ${C[d.cls].name}`;
      b.textContent = `${d.name}${k < beaten ? ' ✓' : ''}`;
      b.onclick = () => { rung = k; app.audio?.play('click', { volume: 0.5 }); draw(); };
      return b;
    }));
    const champ = q('.arena-champ');
    champ.disabled = picked.length !== 4;
    champ.textContent = `Fight ${LADDER[rung].name}`;
  };
  const unready = () => { if (round.mine.at === AT.ready) round.mine.at = AT.lobby; };
  const show = (on) => { lobby.classList.toggle('on', on); root.classList.toggle('arena-choosing', on); card.classList.remove('on'); if (on) { app.input?.exitLock?.(); draw(); } };
  q('.arena-ready').onclick = () => { if (picked.length !== 4 || !wear()) return; round.mine.at = round.mine.at === AT.ready ? AT.lobby : AT.ready; app.audio?.play('press', { volume: 0.6 }); draw(); beat(true); };
  q('.arena-leave').onclick = () => leave();
  q('.arena-spar').onclick = () => spar(true);
  q('.arena-champ').onclick = () => duel();

  // ---- in and out of the ring
  const busy = () => !!app.fair?.session || player.dead || !!player.driver || !!player.seat || player.riding || player.swimming || Object.entries(app.labGames || {}).some(([id, g]) => id !== 'arena' && g.run?.());
  let cover = []; // (what stands on the floor of the ring now: rules.js, coverAt)
  // (one is put on the floor of the ring where no cover is — a step from the spot asked, if a stone stands on it)
  const stand = (x, z, yaw, onRing = true) => { if (onRing) [x, z] = clearSpot(cover, x, z); player.teleport(x, z, yaw, ARENA.floor + (onRing ? coverHeight(cover, x, z) : 0)); player.grounded = true; player.vel.set(0, 0, 0); app.rig.snap(player.pos, yaw + Math.PI); };
  async function enter() {
    if (round.mine.at !== AT.out || busy()) return false;
    const shut = round.shut();
    if (shut) { hud.note(shut === 'fight' ? 'A round is on — watch from here: the next one is called when it ends.' : 'The ring is full: five at the most.', 3600); return false; }
    await need();
    if (round.mine.at !== AT.out || round.shut() || busy()) return false;
    round.me = me();
    const n = round.list().length, [x, z, yaw] = corner(n, Math.max(4, n + 1));
    stand(x, z, yaw);
    round.mine.at = AT.lobby;
    brawl.here = true; brawl.live = false; brawl.begin();
    picked = brawl.link.hero.slots.slice(1, 5);
    sparring = false;
    show(true);
    beat(true);
    app.audio?.play('teleport', { volume: 0.5 });
    return true;
  }
  /** One is out of the round: told at once; `walk`: put back on the gallery, by the arch. */
  function leave(walk = true) {
    if (round.mine.at === AT.out) return;
    round.mine.at = AT.out;
    wire.here = null; wire.casts.length = 0; wire.hits.clear(); wire.dazes.length = 0;
    if (me()) tell(OP.here, packHere(round.mine, null));
    sparring = false;
    endBout();
    if (brawl) { brawl.live = false; brawl.here = false; brawl.begin(); }
    show(false);
    hud.setRun(null);
    keysHelp(app).clear();
    if (walk && !player.dead) { const [x, z, yaw] = ring.out(0); stand(x, z, yaw, false); }
  }
  /** One's hero has fallen (`by`: whose cast it was): the robot goes down as the fair has it, and stands again on the gallery, out of the round. */
  function fell(by) {
    if (round.mine.at !== AT.fighting && !sparring && !bout) return;
    const was = sparring, words = bout ? `Knocked out by ${bout.def.name}` : was ? 'Taken apart by the machines' : by ? `Knocked out by ${nameOf(by)}` : 'Knocked out';
    sparring = false;
    // (a champion that won: it cheers over what is left, and goes)
    if (bout && !bout.over) { bout.over = performance.now() + 3200; bout.robot?.setAnim(ANIM.idle, 0); bout.robot?.emote(emoteIndex('cheer')); }
    round.mine.at = AT.down;
    brawl.live = false;
    beat(true);
    const [x, z, yaw] = ring.out(1);
    player.die(words, [x, z, yaw]);
  }
  /** Alone in the ring: machines to try one's powers on, wave after wave — until somebody comes. */
  function spar(on) {
    if (!brawl || round.mine.at === AT.out || round.mine.at === AT.fighting) return;
    if (on && (picked.length !== 4 || !wear() || round.list().length > 1)) return;
    if (on) endBout();
    sparring = on;
    brawl.begin();
    brawl.live = on;
    wave = 0; waveAt = on ? brawl.link.now + 1.2 : 0;
    round.mine.at = AT.lobby;
    show(!on);
    if (on) { hands(); brawl.bars.banner('Sparring', 'Machines, wave after wave — until somebody walks in'); }
    else keysHelp(app).clear();
    beat(true);
  }
  /** What the hands do in a fight, said at the foot of the picture. */
  const hands = () => keysHelp(app).set(app.input?.isTouch ? 'Tap a power to cast it · look where you aim' : 'Left button: your first power (hold it) · right button, 1, 2, 3: the others · F: the greatest · Shift: dash · the middle of the screen aims');
  /** Rockets from the edge of the ring: somebody won. */
  const rockets = (n) => { for (let k = 0; k < n; k++) setTimeout(() => { const a = Math.random() * Math.PI * 2; world.sparks?.firework(ARENA.x + Math.cos(a) * (ARENA.ring + 1.5), ARENA.floor + 3, ARENA.z + Math.sin(a) * (ARENA.ring + 1.5)); }, k * 380); };

  // ---- the champions of the fair: alone in the ring, one fights them one after the other (champion.js: what a
  // champion is, and how the page plays it). Its hero has a link of its own; what its powers take from one's hero
  // is taken as a visitor's blows are (brawl.struck), what it casts is seen as a visitor's casts are (a ghost), and
  // what one's own powers take from it is handed to it. Its robot is drawn here, with its name over it: it is in
  // no room, nobody else sees it — and it goes when a visitor walks in.
  function duel(k = rung) {
    if (!brawl || bout || round.mine.at === AT.out || round.mine.at === AT.fighting || round.mine.at === AT.down || player.dead) return false;
    if (picked.length !== 4 || !wear() || round.list().length > 1 || round.phase !== PHASE.lobby) return false;
    if (sparring) spar(false);
    k = Math.max(0, Math.min(k, beaten, LADDER.length - 1));
    const def = LADDER[k], [x, z, yaw] = corner(0, 2), [cx, cz] = corner(1, 2), [fx, fz] = clearSpot(cover, cx, cz);
    stand(x, z, yaw);
    round.mine.at = AT.lobby; // (as when one spars: whoever walks in finds somebody choosing)
    brawl.begin(ARENA.great);
    brawl.live = true;
    const champ = new Champion(def, new rpg.DuelLink({ x: fx, y: ARENA.floor, z: fz }), { seed: (Math.random() * 0x7fffffff) | 0 });
    champ.begin(fx, fz, ARENA.great);
    const robot = app.me?.factory?.create(def.color) || null;
    if (robot) { robot.setPaint(Math.max(0, PAINTS.indexOf(def.paint))); robot.root.position.set(fx, ARENA.floor, fz); world.scene.add(robot.root); }
    const tag = hud.tag(CHAMPION, def.name, def.color);
    tag.style.display = 'none';
    bout = { k, def, champ, robot, tag, shown: false, at: { x: fx, y: ARENA.floor, z: fz, yaw: 0 }, me: { x, y: ARENA.floor, z, yaw, cls: '', slots: null, flags: 0, left: 0 }, t0: brawl.link.now, over: 0, won: false };
    brawl.link.rival(CHAMPION, { name: def.name, cls: def.cls, slots: champ.hero.slots, at: () => (bout ? bout.at : null) });
    show(false);
    brawl.bars.banner(`${def.name} steps into the ring`, k + 1 < LADDER.length ? `Champion ${k + 1} of ${LADDER.length} — take it apart to meet the next` : 'The last of them, and the best');
    hands();
    ring.flare(); app.audio?.play('gong', { volume: 0.8 });
    beat(true);
    return true;
  }
  /** The bout is over, or broken off: the champion goes. `panel`: one is back to choosing. */
  function endBout(panel = false) {
    const b = bout;
    if (!b) return;
    bout = null;
    b.robot?.dispose(); b.tag.remove();
    brawl?.link.drop(CHAMPION);
    if (panel && brawl && (round.mine.at === AT.lobby || round.mine.at === AT.ready) && !player.dead) { brawl.live = false; brawl.begin(); keysHelp(app).clear(); show(true); beat(true); }
  }
  /** The champion is down (or the time is up, and one is the more whole): the next one is offered. */
  const felled = () => {
    const b = bout, last = b.k + 1 >= LADDER.length;
    b.over = performance.now() + 3400; b.won = true;
    if (b.k + 1 > beaten) { beaten = b.k + 1; try { localStorage.setItem(RUNG, String(beaten)); } catch { /* no storage: the ladder lasts as long as the page */ } }
    rung = Math.min(b.k + 1, LADDER.length - 1);
    brawl.live = false;
    keysHelp(app).clear();
    brawl.bars.banner(last ? 'You are the champion of the arena!' : b.champ.dead ? `${b.def.name} is down!` : `Time — the bout is yours`, last ? `All ${LADDER.length} of them, taken apart` : `Next: ${LADDER[b.k + 1].name}`);
    app.audio?.play('victory', { volume: 0.8 }); app.me?.emote?.(2); app.presence?.sendEmote?.(2);
    ring.flare(3.2); rockets(last ? 7 : 3);
    api.beat = b.k + 1;
  };
  const _at = new app.THREE.Vector3();
  /** A moment of the bout: the champion and one's hero exchange what they did; its robot is where it stands. */
  const stepBout = (dt) => {
    const b = bout, c = b.champ, h = brawl.link.hero, p = player.pos, m = b.me, at = b.at;
    if (!b.over) {
      m.x = p.x; m.y = p.y; m.z = p.z; m.yaw = player.yaw; m.cls = h.cls; m.slots = h.slots; m.flags = brawl.flags; m.left = h.dead ? 0 : h.integrity + h.shield;
      for (const w of c.update(dt, m, cover)) brawl.struck(CHAMPION, w.n, w.daze);
      for (const k of c.casts) brawl.link.ghostCast(CHAMPION, k.slot, k);
      c.casts.length = 0;
      for (const w of brawl.link.tell()) c.struck(w.n, w.daze, cover);
      brawl.link.rival(CHAMPION, { name: b.def.name, cls: b.def.cls, slots: c.hero.slots, flags: c.flags, left: c.left, at: () => (bout ? bout.at : null) });
      const late = brawl.link.now - b.t0 > ARENA.limit;
      if (c.dead || (late && m.left / (h.integrityMax + h.shieldMax) >= c.left / c.whole)) felled();
      else if (late) { hud.note(`Time! ${b.def.name} is the more whole of the two — try again.`, 4200); endBout(true); return; }
    } else if (performance.now() > b.over) { endBout(true); return; }
    at.x = c.x; at.y = c.y; at.z = c.z; at.yaw = c.yaw;
    const r = b.robot, cam = world.engine.camera;
    if (r) {
      r.root.position.set(c.x, c.y, c.z); r.root.rotation.y = c.yaw;
      if (!b.over) r.setAnim(c.speed > 5.6 ? ANIM.run : c.speed > 0.5 ? ANIM.walk : ANIM.idle, Math.min(9, c.speed));
      else if (b.won) r.setAnim(c.dead ? ANIM.dead : ANIM.idle, 0); // (down — or still up when the time ran out; when it won, it cheers: fell())
      r.update(dt);
    }
    // (its name over it, as over a visitor)
    let on = false;
    if (cam && !c.dead) {
      _at.set(c.x, c.y + 2.05, c.z).project(cam);
      if (_at.z > -1 && _at.z < 1 && Math.abs(_at.x) < 1.1 && Math.abs(_at.y) < 1.1) { on = true; b.tag.style.transform = `translate(${((_at.x * 0.5 + 0.5) * world.engine.width).toFixed(1)}px, ${((-_at.y * 0.5 + 0.5) * world.engine.height).toFixed(1)}px) translate(-50%, -100%)`; }
    }
    if (on !== b.shown) { b.shown = on; b.tag.style.display = on ? '' : 'none'; }
  };

  // (asked before the world's own actions: at the arch one comes in; in the ring the key lets one out of what one is at)
  world.actionSources.unshift((p) => {
    if (round.mine.at === AT.fighting || round.mine.at === AT.down) return null;
    if (bout) return bout.over ? null : { label: 'Give up the bout', run: () => endBout(true) };
    if (sparring) return { label: 'Stop sparring', run: () => spar(false) };
    if (round.mine.at !== AT.out) return null;
    const g = ring.gate;
    if (busy() || (p.pos.x - g.x) ** 2 + (p.pos.z - g.z) ** 2 > g.r * g.r || Math.abs(p.pos.y - g.y) > 1.5) return null;
    return { label: round.phase === PHASE.fight ? 'The Arena — a round is on' : 'Enter the arena', run: () => { enter(); } };
  });

  // ---- every frame
  world.zones.push({
    update: (dt) => {
      hear();
      const t = now(), mine = round.mine, p = player.pos, far = Math.hypot(p.x - ARENA.x, p.z - ARENA.z);
      // the cover of the ring, where the clock says: drawn for who is near enough to see it, solid for who walks
      // there, and — for the rules of the fight — part of the ground
      // (`arena.bare`, for the checks: nothing stands on the floor — a fight between two browsers is then no matter
      // of what the clock had raised between them)
      if (far < 220) { cover = api.bare ? [] : coverAt(t, cover); ring.show(cover); ring.flicker(world.engine.time); if (brawl) brawl.link.ground.cover = cover; }
      round.me = me();
      // (one that was put out of the ring by something else — a new version of the game, a seat — is out of the round)
      if (mine.at !== AT.out && mine.at !== AT.down && !player.dead && !ring.inside(p.x, p.z) && ++wasIn > 20) leave(false);
      else if (ring.inside(p.x, p.z)) wasIn = 0;
      if (mine.at === AT.down && !player.dead) leave(false); // (up again, on the gallery)
      const what = round.tick(t), list = round.list().filter((c) => c.at !== AT.down), n = list.length; // (who lies where the last round left it is on its way out)
      if (brawl) for (const id of [...brawl.link.rivals.keys()]) if (!round.seen.has(id) && id !== CHAMPION) brawl.link.drop(id);
      // (a champion is for who is alone: it goes when a visitor walks in)
      if (bout && n > 1) { endBout(!bout.over); hud.note('A challenger! Choose your powers.', 3600); }
      if (bout) stepBout(dt);
      if (what === 'go') {
        if (mine.at === AT.lobby || mine.at === AT.ready) {
          if (sparring) { sparring = false; }
          endBout();
          wear();
          const [x, z, yaw] = corner(Math.max(0, list.findIndex((c) => c.id === round.me)), n);
          stand(x, z, yaw);
          mine.at = AT.fighting;
          brawl.begin(ARENA.great);
          brawl.live = true;
          show(false);
          brawl.bars.banner(`Round ${round.round} — fight!`, 'The last one standing wins it');
          hands();
          app.audio?.play('start', { volume: 0.8 });
          beat(true);
        } else if (far < ARENA.watch) hud.note(`The Arena: round ${round.round} begins!`, 3200);
        // (the gong, and the fires leap — for whoever is near enough to see them)
        if (far < 220) { ring.flare(); app.audio?.play('gong', { volume: far < ARENA.watch ? 0.8 : 0.35 }); }
      } else if (what === 'over') {
        const won = round.winner, words = won ? `${nameOf(won)} wins the round!` : 'Nobody is left standing';
        if (mine.at === AT.fighting) {
          brawl.live = false; mine.at = AT.lobby;
          brawl.begin();
          brawl.bars.banner(won === round.me ? 'You win the round!' : words, won === round.me ? 'The ring is yours' : '');
          if (won === round.me) { app.audio?.play('victory', { volume: 0.8 }); app.me?.emote?.(2); app.presence?.sendEmote?.(2); }
          keysHelp(app).clear();
          panelAt = performance.now() + 3200; // (the panel of the lobby comes back once the words have been read)
          beat(true);
        } else if (far < ARENA.watch) { hud.note(words, 4200); if (won) app.audio?.play('cheer', { volume: 0.6 }); }
        // (a round that somebody won: the fires leap, and three rockets go up from the edge of the ring)
        if (won && far < 220) { ring.flare(3.2); rockets(3); }
        api.won = won;
      }
      if (panelAt && performance.now() > panelAt) { panelAt = 0; if ((mine.at === AT.lobby || mine.at === AT.ready) && !sparring && !bout) show(true); }
      // (alone: sparring stops when somebody walks in; its waves come one after the other)
      if (sparring) {
        if (n > 1) { spar(false); hud.note('A challenger! Choose your powers.', 3600); }
        else if (brawl.link.sparring === 0 && brawl.link.now >= waveAt) {
          if (waveAt < 0) waveAt = brawl.link.now + 2.4; // (the wave is down: a breath before the next)
          else { const w = WAVES[wave % WAVES.length], more = Math.floor(wave / WAVES.length); for (let k = 0; k < w.length; k += 2) brawl.link.spar(w[k], w[k + 1] + more); wave++; waveAt = -1; brawl.bars.say(`Wave ${wave}`, 'xp'); }
        }
      }
      if (mine.at !== AT.out) {
        if (lobby.classList.contains('on')) {
          const left = round.t0 ? Math.max(0, Math.ceil(round.t0 - t)) : 0, all = n > 1 && list.every((c) => c.at === AT.ready);
          q('.arena-lobby header span').textContent = round.phase === PHASE.over ? 'The next round is called in a moment…' : n < 2 ? 'Waiting for an opponent — fight a champion of the fair meanwhile' : all ? `Everybody is ready — the round begins in ${left}` : `The round begins in ${left} s — or as soon as everybody is ready`;
          const who = list.map((c) => `${c.id}:${c.at}:${c.cls}`).join();
          if (who !== lobby.dataset.who) {
            lobby.dataset.who = who;
            q('.arena-who').replaceChildren(...list.map((c) => { const s = document.createElement('span'), cls = rpg.CLASSES[ids()[c.cls]]; s.className = c.at === AT.ready ? 'ready' : ''; s.style.setProperty('--tone', `#${((cls?.color || 0xffffff) >>> 0).toString(16).padStart(6, '0')}`); s.innerHTML = '<i></i>'; s.append(`${c.id === round.me ? 'You' : nameOf(c.id)} · ${cls?.name || ''}${c.at === AT.ready ? ' ✓' : ''}`); return s; }));
          }
          const alone = n < 2 && round.phase === PHASE.lobby;
          q('.arena-spar').hidden = !alone; q('.arena-champ').hidden = !alone; q('.arena-ladder').hidden = !alone;
        }
        hud.setRun(mine.at === AT.fighting ? `The Arena — round ${round.round} · ${list.filter((c) => c.at === AT.fighting).length} standing` : bout ? `The Arena — against ${bout.def.name}` : sparring ? `The Arena — sparring · wave ${wave}` : 'The Arena — choose a class and four powers');
        if (brawl && mine.at === AT.fighting) for (const w of brawl.link.tell()) {
          if (w.n > 0) wire.hits.set(w.id, (wire.hits.get(w.id) || 0) + w.n);
          if (w.daze) wire.dazes.push({ run: OP.daze + 16 * w.id, d: [w.daze.freeze, w.daze.slow, w.daze.shock, w.daze.dx, w.daze.dz] });
        } else brawl?.link.tell();
        beat();
      } else brawl?.link.tell();
      pump();
    },
  });

  const api = { ring, round, enter, leave, spar, duel, brawl: null, won: 0, beat: 0, need, cover: () => cover, sparring: () => sparring, picked: () => picked.slice(), contender: () => round.mine.at !== AT.out,
    /** The bout that is on with a champion of the fair — or null; `ladder()`: how many of them were beaten, and which one is offered. */
    bout: () => bout, ladder: () => ({ beaten, offered: rung }) };
  app.arena = api;
  app.arenaRun = () => (round.mine.at !== AT.out ? round : null); // (for the game: a round one is in is a game that is on)
  (app.labGames ||= {}).arena = { run: () => (round.mine.at !== AT.out ? round : null), leave };
  return api;
}
