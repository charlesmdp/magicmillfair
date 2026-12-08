// Checks of the arena (src/extras/arena.js), without a browser: its rules (src/world/zones/games/arena/rules.js) and
// the fight between heroes as the RPG's own rules play it (src/rpg/play/DuelLink.js) — two pages' worth of it, each
// with its own instance, telling each other what a relay would carry. How a round goes: alone one waits; with two,
// thirty seconds — three once both are ready —; the round; the last one standing; the next round. Who keeps the
// time, and who carries on when it leaves. What travels, there and back. What the RPG's numbers become between
// heroes. Then the fight: every power of every class does something to another hero; what stops a hero stops it
// for a short while; a ghost casts what its page says; rounds between bots end, in a time one can watch. And the
// cover of the ring — stones, trees, mounds that rise and sink by the clock: the same for everybody, always on the
// floor, smoothly; what flies stops on it, who stands behind it is not seen; where one is put is clear of it.
// usage: node tools/arena-test.mjs
import { ARENA, DUEL, PHASE, AT, FLAG, COVER, Round, corner, packHere, readHere, packBuild, readBuild, unwrap, duelTables, ringGround, coverAt, coverHeight, coverHome, clearSpot } from '../src/world/zones/games/arena/rules.js';
import { DuelLink, GHOST } from '../src/rpg/play/DuelLink.js';
import { Ground, LAND } from '../src/rpg/core/ground.js';
import { TUNING } from '../src/rpg/tables/tuning.js';
import { POWERS, CLASSES } from '../src/rpg/tables/powers.js';
import { MONSTERS } from '../src/rpg/tables/monsters.js';

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const IDS = Object.keys(CLASSES);

// ---------------------------------------------------------------- a round, as several pages know it
// (each page has its Round; what one says of itself reaches the others half a second later, as a relay would hand it on)
function room(n) {
  const pages = Array.from({ length: n }, (_, k) => { const r = new Round(); r.me = k + 1; return r; });
  let t = 1000;
  const step = (secs, each = null) => {
    const said = [];
    for (let end = t + secs; t < end - 1e-9; t = Math.round((t + 0.5) * 100) / 100) {
      for (const p of pages) if (p.mine.at !== AT.out) for (const o of pages) if (o !== p) o.hear(p.me, readHere(packHere(p.mine, p.word()), t), t);
      for (const p of pages) { const what = p.tick(t); if (what) said.push(`${p.me}:${what}`); if (what === 'go' && (p.mine.at === AT.lobby || p.mine.at === AT.ready)) p.mine.at = AT.fighting; if (what === 'over' && p.mine.at === AT.fighting) p.mine.at = AT.lobby; }
      each?.(t);
    }
    return said;
  };
  return { pages, step, now: () => t };
}
{
  const { pages: [a, b, c], step, now } = room(3);
  a.mine.at = AT.lobby;
  step(40);
  check('alone in the ring, one waits: no round is called', a.phase === PHASE.lobby && a.t0 === 0 && a.round === 0 && a.host() === 1);
  b.mine.at = AT.lobby;
  step(1);
  const left = a.t0 - now();
  check('a second one walks in: thirty seconds to choose — and both know when they end', left > 28 && left <= 30 && Math.abs(b.t0 - a.t0) < 0.02 && b.phase === PHASE.lobby, { left: +left.toFixed(1) });
  step(10);
  a.mine.at = AT.ready;
  step(2);
  check('one of them is ready: the time runs on', a.t0 - now() > 15 && a.phase === PHASE.lobby);
  b.mine.at = AT.ready;
  step(1);
  const soon = a.t0 - now();
  check('both are ready: the round begins three seconds later, not thirty', soon > 1.5 && soon <= 3, { left: +soon.toFixed(1) });
  const said = step(4);
  check('the round begins for both at once, and each is fighting — and who only watches knows it is on', said.join() === '1:go,2:go,3:go' && a.phase === PHASE.fight && b.phase === PHASE.fight && a.round === 1 && b.round === 1 && a.mine.at === AT.fighting && b.mine.at === AT.fighting && c.mine.at === AT.out && c.phase === PHASE.fight, said.join(' '));
  c.mine.at = AT.out;
  check('nobody walks into a round that is on', a.shut() === 'fight' && c.shut() === 'fight');
  step(20);
  check('…which lasts while two stand', a.phase === PHASE.fight);
  b.mine.at = AT.down;
  const end = step(2);
  check('one falls: the round is over, and the other has won it — both know', end.includes('1:over') && end.includes('2:over') && a.winner === 1 && b.winner === 1 && a.mine.at === AT.lobby, end.join(' '));
  b.mine.at = AT.out; // (up again, on the gallery: out of the round)
  const next = step(ARENA.over + 2);
  check('the winner is cheered a moment, then the ring waits for the next round', next.includes('1:lobby') && a.phase === PHASE.lobby && a.t0 === 0, next.join(' '));
}
{
  // who keeps the time leaves in the middle of the count
  const { pages: [a, b, c], step, now } = room(3);
  a.mine.at = b.mine.at = c.mine.at = AT.lobby;
  step(12);
  const t0 = b.t0;
  a.mine.at = AT.out; b.forget(1); c.forget(1);
  step(3);
  check('who keeps the time leaves: the next lowest carries on from where it was — the count is not begun again', b.host() === 2 && c.host() === 2 && Math.abs(b.t0 - t0) < 0.02 && Math.abs(c.t0 - t0) < 0.02 && t0 - now() < 16, { left: +(b.t0 - now()).toFixed(1) });
  // …or goes without a word, in the middle of a round
  b.mine.at = c.mine.at = AT.ready;
  step(5);
  const fighting = b.phase === PHASE.fight && c.phase === PHASE.fight;
  b.mine.at = AT.out; // (its page is closed: nothing is said)
  const said = step(ARENA.silent + 2);
  check('one goes without a word in the middle of a round: a few seconds later it is counted out, and the round is over', fighting && said.includes('3:over') && c.winner === 3, said.join(' '));
}
{
  const { pages, step } = room(6);
  for (const p of pages.slice(0, 5)) p.mine.at = AT.ready;
  step(1);
  check('five at the most: the sixth is told the ring is full', pages[5].shut() === 'full' && pages[0].list().length === 5);
  step(4);
  const spots = pages.slice(0, 5).map((p, k) => corner(k, 5));
  const apart = Math.min(...spots.flatMap((s, i) => spots.slice(i + 1).map((o) => Math.hypot(s[0] - o[0], s[1] - o[1]))));
  check('they begin spread round the ring, inside it, each facing its middle', pages[0].phase === PHASE.fight && apart > 7 && spots.every(([x, z, yaw]) => Math.hypot(x - ARENA.x, z - ARENA.z) < ARENA.ring - 2 && Math.hypot(x + Math.sin(yaw) * 3 - ARENA.x, z + Math.cos(yaw) * 3 - ARENA.z) < Math.hypot(x - ARENA.x, z - ARENA.z)), { apart: +apart.toFixed(1) });
  // a round nobody wins in time
  pages.slice(0, 5).forEach((p, k) => { p.mine.integrity = 100 + k * 50; p.mine.shield = 10; });
  const said = step(ARENA.limit + 3);
  check('a round that lasts too long goes to who is most whole', said.includes('1:over') && pages[0].winner === 5, `winner ${pages[0].winner}`);
}

// ---------------------------------------------------------------- what travels
{
  const mine = { at: AT.ready, cls: 3, flags: FLAG.frozen | FLAG.shocked, build: packBuild(['shard', 'spike', 'coldsnap', 'blizzard', 'icearmor', 'zero'], CLASSES.cryo.powers), integrity: 733.4, shield: 12.2 };
  const t = 1.7e9 + 123.45, d = packHere(mine, { phase: PHASE.over, round: 41, t0: t + 6.5, winner: 77 }), back = readHere(d.map((v) => Math.round(v * 100) / 100), t + 0.3);
  check('what a contender says of itself comes back as it was said: eight numbers the relay carries', d.length === 8 && d.every((v) => Number.isFinite(v) && Math.abs(v) <= 1e7) && back.at === AT.ready && back.cls === 3 && back.flags === (FLAG.frozen | FLAG.shocked) && back.integrity === 733 && back.shield === 12
    && back.host.phase === PHASE.over && back.host.round === 41 && back.host.winner === 77 && Math.abs(back.host.t0 - (t + 6.5)) < 0.02, d);
  check('…and its six powers, as two numbers', readBuild(back.build[0], back.build[1], CLASSES.cryo.powers).join() === 'shard,spike,coldsnap,blizzard,icearmor,zero');
  check('…and nothing about the round from who does not keep its time', readHere(packHere(mine, null), t).host === null);
  const near = 1e6 * 7 - 0.4; // (a time just before the clock that travels turns over)
  check('a time is told right across the turn of the clock that carries it', Math.abs(unwrap(packHere(mine, { phase: 0, round: 1, t0: near + 2, winner: 0 })[4], near) - (near + 2)) < 0.02 && unwrap(0, near) === 0);
}

// ---------------------------------------------------------------- the RPG's numbers, between heroes
const D = duelTables({ TUNING, POWERS, CLASSES, MONSTERS });
{
  const long = Object.values(D.POWERS).filter((p) => p.cooldown > DUEL.greatWait).length, stops = Object.values(D.POWERS).filter((p) => (p.freeze || 0) > DUEL.freeze[1] + 1e-9 || (p.slow || 0) > DUEL.slow[1] + 1e-9).length;
  check('between heroes a hero is more whole, nothing stops one for long, and no power waits a minute', D.TUNING.hero.integrity === TUNING.hero.integrity * DUEL.integrity && D.TUNING.hero.shield === TUNING.hero.shield * DUEL.shield && long === 0 && stops === 0 && D.POWERS.zero.freeze <= 1.6 && D.POWERS.zero.freeze > 0.5,
    { integrity: D.TUNING.hero.integrity, shield: D.TUNING.hero.shield, zeroFreezes: D.POWERS.zero.freeze });
  check('…and the RPG\'s own tables are as they were', TUNING.hero.integrity === 100 && POWERS.zero.freeze === 4.5 && POWERS.firestorm.cooldown === 50 && !MONSTERS.rival && POWERS.bulwark.shield === 60);
  const g = ringGround(Ground, LAND), edge = ARENA.ring - 1.5;
  check('the floor of the ring is a ground the rules can walk and see across: flat, round, and nothing beyond it',
    Math.abs(g.heightAt(ARENA.x, ARENA.z) - ARENA.floor) < 1e-6 && Math.abs(g.heightAt(ARENA.x + edge, ARENA.z) - ARENA.floor) < 1e-6 && g.walks(ARENA.x - edge, ARENA.z, ARENA.x + edge, ARENA.z) && g.walks(ARENA.x, ARENA.z - edge, ARENA.x + edge * 0.7, ARENA.z + edge * 0.7)
    && g.sees(ARENA.x - edge, ARENA.floor + 1, ARENA.z, ARENA.x + edge, ARENA.floor + 1, ARENA.z) && !g.walkable(g.cellAt(ARENA.x + ARENA.ring + 5, ARENA.z)));
}

// ---------------------------------------------------------------- the fight: two pages, each with its own rules
globalThis.performance ??= { now: () => Date.now() };
const Y = ARENA.floor;
/** Two pages in a round: `a` and `b` are their classes, `far` m apart. → { L (their links), P (where they stand), run(secs, hands) } */
function duel(a, b, far = 8) {
  const P = [{ x: ARENA.x - far / 2, z: ARENA.z }, { x: ARENA.x + far / 2, z: ARENA.z }], L = P.map((p) => new DuelLink({ x: p.x, y: Y, z: p.z }));
  L[0].setClass(a); L[1].setClass(b);
  for (const k of [0, 1]) { const o = 1 - k; L[k].rival(2 + o, { cls: L[o].hero.cls, slots: L[o].hero.slots, at: () => ({ x: P[o].x, y: Y, z: P[o].z, yaw: 0 }) }); }
  const aim = (k) => { const o = 1 - k, dx = P[o].x - P[k].x, dz = P[o].z - P[k].z, d = Math.hypot(dx, dz); return { dx: dx / d, dy: 0, dz: dz / d, px: P[o].x, pz: P[o].z }; };
  const told = [[], []], events = [[], []];
  let t = 0;
  /** `hands(k, t)`: what page k does this tenth of a second. What each tells is taken by the other at once, and its `left` said. */
  const run = (secs, hands = null) => {
    for (const end = t + secs; t < end - 1e-9; t += 0.1) {
      for (const k of [0, 1]) hands?.(k, t);
      for (const k of [0, 1]) events[k].push(...L[k].update(0.1, P[k].x, Y, P[k].z, 0));
      for (const k of [0, 1]) for (const w of L[k].tell()) { told[k].push(w); if (w.n > 0) L[1 - k].take(2 + k, w.n); }
      for (const k of [0, 1]) { const o = 1 - k, h = L[o].hero; L[k].rival(2 + o, { cls: h.cls, slots: h.slots, left: h.integrity + h.shield, at: () => ({ x: P[o].x, y: Y, z: P[o].z, yaw: 0 }) }); }
    }
  };
  return { L, P, aim, run, told, events, time: () => t };
}
{
  const { L, aim, run, told } = duel('pyro', 'guard');
  const whole = L[1].hero.integrity + L[1].hero.shield, was = L[1].hero.shield;
  L[0].cast(0, aim(0));
  run(1);
  const n = told[0].reduce((s, w) => s + w.n, 0);
  check('a dart thrown at another hero strikes it: its page is told how much, and takes it — from its shield first',
    n >= 10 && n <= 14 * 1.6 && told[0].every((w) => w.id === 3) && Math.abs(whole - (L[1].hero.integrity + L[1].hero.shield) - n) < 1e-6 && L[1].hero.shield < was && L[1].hero.integrity === L[1].hero.integrityMax, { told: n, shield: [was, L[1].hero.shield] });
  check('…and the one who threw it is as whole as it was: nothing of the other\'s is in its own rules but a ghost and a rival', L[0].hero.integrity === L[0].hero.integrityMax && L[0].hero.shield === L[0].hero.shieldMax && L[0].inst.heroes.size === 2 && L[0].inst.monsters.length === 1 && L[0].inst.monsters[0].fam === 'rival');
}
{
  // every power of every class, cast at a hero a few steps away (the melee ones from close by)
  const idle = [], seen = {};
  for (const cls of IDS) {
    for (const id of CLASSES[cls].powers) {
      const p = POWERS[id], far = p.kind === 'melee' || p.kind === 'nova' || p.kind === 'cone' || p.kind === 'storm' && !p.plant || p.kind === 'charge' || p.kind === 'blink' ? 3 : 8;
      const { L, aim, run, told, events } = duel(cls, 'guard', far), h = L[0].hero;
      // (worn where its sort goes: first button, a key, or F)
      const slots = h.slots.slice(), at = p.basic ? 0 : p.great ? 5 : slots.includes(id) ? slots.indexOf(id) : 1;
      if (slots[at] !== id) { slots[at] = id; if (!L[0].setBuild(slots).ok) { idle.push(`${id}: not worn`); continue; } }
      if (p.kind === 'detonate') { L[0].cast(h.slots.findIndex((s) => POWERS[s].burn === 1 && POWERS[s].kind === 'bolt'), aim(0)); run(1.2); } // (it wants a hero on fire)
      h.shield = h.shieldMax * 0.3; h.energy = h.energyMax;
      const shield = h.shield, before = told[0].length;
      const ok = L[0].cast(at, aim(0)).ok;
      run(p.kind === 'strike' ? 3.5 : p.kind === 'storm' || p.kind === 'orb' || p.kind === 'wall' ? 5 : 1.5);
      const n = told[0].slice(before).reduce((s, w) => s + w.n, 0), did = n > 0 || h.shield > shield + 1 || L[0].inst.now < h.guardUntil + 9 && (p.kind === 'ward') || (p.kind === 'surge' && events[0].some((e) => e.e === 'cast' && e.power === id)) || (p.kind === 'dome' && h.shield > shield);
      seen[p.kind] = (seen[p.kind] || 0) + 1;
      if (!ok || !did) idle.push(`${id} (${p.kind})${ok ? '' : ': refused'}`);
    }
  }
  check(`every power of every class does something between heroes — it strikes the other, or mends its own (${Object.values(seen).reduce((a, b) => a + b, 0)} powers, ${Object.keys(seen).length} kinds)`, idle.length === 0, idle.join(', ') || Object.entries(seen).map(([k, n]) => `${k} ${n}`).join(' · '));
}
{
  const { L, aim, run, told } = duel('cryo', 'pyro', 4);
  L[0].cast(L[0].hero.slots.indexOf('frostnova'), aim(0));
  run(0.4);
  const daze = told[0].find((w) => w.daze)?.daze;
  check('what freezes a machine for seconds stops a hero for a short while — and its page is told for how long', !!daze && daze.freeze > 0.5 && daze.freeze <= DUEL.freeze[1] + 1e-6 && POWERS.frostnova.freeze > daze.freeze, daze || 'nothing told');
  const far = duel('cryo', 'pyro', 14);
  far.L[0].cast(far.L[0].hero.slots.indexOf('spike'), far.aim(0));
  far.run(1.2);
  const iced = far.told[0].find((w) => w.daze)?.daze;
  check('…and a spear of ice thrown from across the ring freezes the hero it strikes', !!iced && iced.freeze > 0.3 && iced.freeze <= DUEL.freeze[1] + 1e-6, iced || 'nothing told');
  const g = duel('guard', 'pyro', 3);
  g.L[0].cast(g.L[0].hero.slots.indexOf('charge'), g.aim(0));
  g.run(0.6);
  const shove = g.told[0].find((w) => w.daze && (w.daze.dx || w.daze.dz))?.daze;
  check('what throws a machine back throws a hero: its page is told which way and how far — away from who struck', !!shove && shove.dx > 0.5 && Math.abs(shove.dz) < Math.abs(shove.dx) && Math.hypot(shove.dx, shove.dz) < 9 && shove.shock > 0, shove || 'nothing told');
  // …and the rival itself has not moved: where it stands is its own page's word
  check('…and nothing here moves the other, or takes it down: where it is and what it has left are its own page\'s word', Math.abs(g.L[0].rivals.get(3).dummy.x - g.P[1].x) < 1e-6 && g.L[0].rivals.get(3).dummy.hp === 1e9 && !g.L[0].rivals.get(3).dummy.dead);
}
{
  // a ghost: what the other page says it cast is cast here, by its ghost — seen, and worth nothing
  const { L, P, run, events, told } = duel('storm', 'pyro');
  const before = L[0].hero.integrity + L[0].hero.shield;
  const ok = L[0].ghostCast(3, 1, { x: P[1].x, y: Y, z: P[1].z, dx: -1, dy: 0, dz: 0, px: P[0].x, pz: P[0].z });
  run(2);
  const cast = events[0].find((e) => e.e === 'cast' && e.who === GHOST + 3);
  check('what another page says it cast is cast here by its ghost: seen — and it takes nothing from anybody', ok && !!cast && cast.power === 'fireball' && !!cast.shots && L[0].hero.integrity + L[0].hero.shield === before && told[0].length === 0, cast ? { power: cast.power, from: [cast.x, cast.z] } : 'no cast');
  for (let k = 0; k < 8; k++) L[0].ghostCast(3, 1, { x: P[1].x, y: Y, z: P[1].z, dx: -1, dy: 0, dz: 0, px: P[0].x, pz: P[0].z });
  check('…as often as that page says: its own rules allowed it, nothing here refuses it', events[0].length >= 0 && L[0].inst.drain().filter((e) => e.e === 'cast' && e.who === GHOST + 3).length === 8);
  L[0].rival(3, { cls: 'cryo', slots: ['shard', 'spike', 'coldsnap', 'frostnova', 'icearmor', 'zero'], at: () => ({ x: P[1].x, y: Y, z: P[1].z, yaw: 0 }) });
  L[0].ghostCast(3, 5, { x: P[1].x, y: Y, z: P[1].z, dx: -1, dy: 0, dz: 0, px: P[0].x, pz: P[0].z });
  const zero = L[0].inst.drain().find((e) => e.e === 'cast' && e.who === GHOST + 3);
  check('the other changes its class and its powers: its ghost wears them', zero?.power === 'zero', zero?.power || 'no cast');
  L[0].drop(3); L[0].update(0.2, P[0].x, Y, P[0].z, 0);
  check('the other leaves: nothing of it is left in one\'s rules', L[0].inst.heroes.size === 1 && L[0].inst.monsters.length === 0 && L[0].rivals.size === 0);
}
{
  // rounds between bots that cast whatever may be cast, at each other: who falls, and when
  const melee = { guard: 1, void: 1 }, times = [], rows = [];
  for (const a of IDS) {
    const row = [];
    for (const b of IDS) {
      const { L, aim, run, time } = duel(a, b, melee[a] || melee[b] ? 3 : 10);
      for (const l of L) l.hero.ready[5] = ARENA.great;
      let over = 0;
      for (let k = 0; k < 2400 && !over; k++) { run(0.1, (who) => { const h = L[who].hero; if (!h.dead) for (let slot = 5; slot >= 0; slot--) if (L[who].cast(slot, aim(who)).ok) break; }); if (L[0].hero.dead || L[1].hero.dead) over = time(); }
      times.push(over); row.push(over ? `${over.toFixed(0)} s` : 'never');
    }
    rows.push(`${a}: ${row.join(' ')}`);
  }
  const ended = times.filter((t) => t > 0), short = Math.min(...ended), long = Math.max(...ended);
  check('a round between two bots that never miss ends — never in a blink, and before anybody is bored: the shortest takes ten seconds and more, the longest under two minutes',
    ended.length === times.length && short >= 9 && long <= ARENA.limit, { shortest: +short.toFixed(1), longest: +long.toFixed(1) });
  console.log(`      (${rows.join(' | ')})`);
}
{
  // alone: machines to spar with
  const l = new DuelLink({ x: ARENA.x, y: Y, z: ARENA.z });
  l.spar('spider', 3);
  let hurt = 0, killed = 0, casts = 0;
  for (let t = 0; t < 60 && l.sparring; t += 0.1) {
    const m = l.inst.monsters.find((o) => !o.dead);
    if (m && t > 4) { /* (it lets them come first) */ const dx = m.x - ARENA.x, dz = m.z - ARENA.z, d = Math.hypot(dx, dz) || 1; for (let slot = 4; slot >= 0; slot--) if (l.cast(slot, { dx: dx / d, dy: 0, dz: dz / d, px: m.x, pz: m.z }).ok) { casts++; break; } }
    for (const e of l.update(0.1, ARENA.x, Y, ARENA.z, 0)) { if (e.e === 'hurt') hurt++; if (e.e === 'die') killed++; }
  }
  check('alone, one spars with machines: they come, they hurt, they fall — and nothing is earned by it', hurt > 0 && killed === 3 && l.sparring === 0 && l.hero.level === 1 && l.hero.xp === 0 && l.hero.bag.length === 0 && l.inst.drops.length === 0, { hurt, killed, casts, left: Math.round(l.hero.integrity + l.hero.shield) });
}

// ---------------------------------------------------------------- the cover of the ring
{
  // (an hour of it, four times a second)
  const C = COVER, a = [], b = [], kinds = {}, standing = [];
  let same = true, onFloor = true, smooth = true, still = true, sized = true, last = null;
  for (let t = 5000; t < 5000 + 3600; t += 0.25) {
    coverAt(t, a);
    if (JSON.stringify(a) !== JSON.stringify(coverAt(t, []))) same = false; // (kept from one moment to the next, or worked out afresh: the same)
    let up = 0;
    a.forEach((c, k) => {
      const K = C.kinds[c.kind];
      if (!K || c.r < K.r[0] || c.r > K.r[1] || c.h < K.h[0] || c.h > K.h[1]) sized = false;
      if (c.up > 0) {
        up += c.up > 0.5 ? 1 : 0; kinds[c.kind] = (kinds[c.kind] || 0) + 1;
        if (Math.hypot(c.x - ARENA.x, c.z - ARENA.z) + (c.kind === 'tree' ? C.crown / 2 : c.r) > ARENA.ring - 0.3) onFloor = false;
        if (Math.hypot(c.x - coverHome(k)[0], c.z - coverHome(k)[1]) > C.roam + 1.2) onFloor = false;
      }
      if (last) {
        if (Math.abs(c.up - last[k].up) > (0.25 / C.rise) * 1.6) smooth = false;
        if (c.up > 0 && last[k].up > 0 && (c.x !== last[k].x || c.z !== last[k].z || c.kind !== last[k].kind)) still = false; // (what stands does not move, nor become something else)
      }
    });
    standing.push(up);
    last = a.map((c) => ({ ...c }));
  }
  coverAt(123456.5, b);
  const mean = standing.reduce((x, y) => x + y, 0) / standing.length, share = Object.fromEntries(Object.entries(kinds).map(([k, n]) => [k, +(n / Object.values(kinds).reduce((x, y) => x + y, 0)).toFixed(2)]));
  check('the cover of the ring is told by the clock everybody shares — the same list for the same moment, on every page —: nine places, a stone, a mound or a tree in each, that rises out of the floor, stands where it is, and sinks again, smoothly; always on the floor of the ring, clear of its parapet; seven of them standing, give or take, at any moment',
    same && sized && onFloor && smooth && still && a.length === C.slots && b.length === C.slots && mean > 6 && mean < 8.5 && Math.min(...standing) >= 1 && share.rock > 0.25 && share.mound > 0.2 && share.tree > 0.15,
    { standing: { least: Math.min(...standing), most: Math.max(...standing), mean: +mean.toFixed(1) }, share });
  // what it is to who walks and to what flies
  const rock = { k: 0, n: 1, kind: 'rock', x: ARENA.x, z: ARENA.z, r: 1.5, h: 2.5, up: 1 }, mound = { ...rock, kind: 'mound', r: 2.6, h: 1.8 }, tree = { ...rock, kind: 'tree', r: 0.46, h: 5.6 }, near = (a, b) => Math.abs(a - b) < 1e-4;
  const hOf = (c, d, solid = false, pad = 0) => coverHeight([c], ARENA.x + d, ARENA.z, solid, pad);
  // (a mound is walked over: nowhere steeper than a step of the game's walker — 0.62 m in the 0.22 m it advances at a time)
  let steep = 0;
  for (let d = 0; d < mound.r; d += 0.01) steep = Math.max(steep, Math.abs(hOf(mound, d + 0.22) - hOf(mound, d)));
  check('a stone is as high as it says over most of its breadth, and steep at its edge; the trunk of a tree is a post; a mound is a dome one walks over — never a step too high —; half out of the floor, each is half as high; and what stops a walker is the stone and the trunk, a little wider than they are, not the mound',
    hOf(rock, 0) === 2.5 && hOf(rock, 1.0) === 2.5 && hOf(rock, 1.45) < 0.7 && hOf(rock, 1.5) === 0 && hOf(tree, 0.4, true) === 5.6 && hOf(tree, 0.5, true) === 0 && hOf(tree, 0.7) === 5.6 && hOf(tree, 0.8) === 0 && hOf(mound, 0) === 1.8 && hOf(mound, 1.3) > 0.9 && hOf(mound, 2.6) < 1e-6 && hOf(mound, 2.7) === 0 && steep < 0.45
    && Math.abs(hOf({ ...rock, up: 0.5 }, 0) - 1.25) < 1e-9 && hOf({ ...rock, up: 0 }, 0) === 0 && hOf(mound, 0, true) === 0 && hOf(rock, 1.7, true, 0.3) > 0 && hOf(rock, 1.7, true) === 0 && hOf(tree, 0.7, true, 0.3) === 5.6, { steepestStepOnAMound: +steep.toFixed(2) });
  // the ground of the fight: sight
  const g = ringGround(Ground, LAND), eye = Y + 1.2, sees = (list, z = 0) => { g.cover = list; return g.sees(ARENA.x - 5, eye, ARENA.z + z, ARENA.x + 5, eye, ARENA.z + z); };
  check('to the rules of the fight the cover is ground: across the open floor one sees the other; not through a stone, nor through a trunk, nor over a mound — and one sees past each, a step to the side, and over what has sunk',
    sees([]) && !sees([rock]) && !sees([tree]) && !sees([mound]) && sees([rock], 2) && sees([tree], 1.1) && sees([mound], 3) && sees([{ ...rock, up: 0 }]) && near(g.heightAt(ARENA.x, ARENA.z), Y) && (g.cover = [rock], near(g.heightAt(ARENA.x, ARENA.z), Y + 2.5)) && near(g.heightAt(ARENA.x + 4, ARENA.z), Y));
  // …and what flies: a dart thrown at a hero twelve metres away
  const thrown = (cls, list, slot = 0, secs = 1.4) => { const { L, aim, run, told } = duel(cls, 'guard', 12); L[0].ground.cover = L[1].ground.cover = list; L[0].cast(slot, aim(0)); run(secs, (k) => { if (k === 0 && slot === 0) L[0].cast(0, aim(0)); }); return told[0].reduce((x, w) => x + w.n, 0); };
  const open = IDS.map((cls) => thrown(cls, [])), behind = { rock: IDS.map((cls) => thrown(cls, [rock])), tree: IDS.map((cls) => thrown(cls, [tree])), mound: IDS.map((cls) => thrown(cls, [mound])) }, sunk = thrown(IDS[0], [{ ...rock, up: 0 }]);
  const far = IDS.map((cls, i) => (open[i] > 0 ? cls : null)).filter(Boolean); // (the classes whose first power reaches twelve metres)
  // (a dart is fast — five metres in a step of the rules —: thrown from a hundred places, across each kind of cover, none slips through)
  let through = 0, thrownAt = 0;
  for (const c of [rock, tree, mound]) for (let i = 0; i < 34; i++) {
    const l = new DuelLink({ x: ARENA.x - 4 - i * 0.13, y: Y, z: ARENA.z + (i % 5) * 0.05 });
    l.setClass('pyro'); l.ground.cover = [c];
    l.rival(2, { cls: 'guard', slots: null, at: () => ({ x: ARENA.x + 3 + (i % 7) * 0.4, y: Y, z: ARENA.z, yaw: 0 }) });
    l.cast(0, { dx: 1, dy: 0, dz: 0, px: ARENA.x + 6, pz: ARENA.z });
    for (let t = 0; t < 1; t += 0.1) l.update(0.1, ARENA.x - 4 - i * 0.13, Y, ARENA.z + (i % 5) * 0.05, 0);
    thrownAt++; through += l.tell().reduce((x, w) => x + w.n, 0) > 0 ? 1 : 0;
  }
  check('what a hero throws at another across the open floor strikes it; with a stone between the two, a trunk or a mound, nothing does: it stops there — and strikes again once the stone has sunk',
    far.length >= 2 && IDS.every((cls, i) => open[i] === 0 || (behind.rock[i] === 0 && behind.tree[i] === 0 && behind.mound[i] === 0)) && sunk > 0 && thrownAt === 102 && through === 0, { dartsThrough: `${through} of ${thrownAt}`, open: Object.fromEntries(IDS.map((c, i) => [c, Math.round(open[i])])), behindAStone: behind.rock, aTrunk: behind.tree, aMound: behind.mound, sunk: Math.round(sunk) });
  // where one is put
  const spots = [];
  let clear = true;
  for (let t = 9000; t < 9600; t += 7) { const list = coverAt(t, []); for (const n of [2, 3, 4, 5]) for (let i = 0; i < n; i++) { const [x, z] = corner(i, n), [px, pz] = clearSpot(list, x, z); spots.push(Math.hypot(px - x, pz - z)); if (coverHeight(list, px, pz, false, 0.5) >= 0.15 || Math.hypot(px - ARENA.x, pz - ARENA.z) > ARENA.ring - 1.2) clear = false; } }
  check('who comes into the ring, or begins a round, is put on its floor where no cover is: at its corner — or a step or two from it, when something stands there', clear && spots.filter((d) => d === 0).length > spots.length * 0.5 && Math.max(...spots) <= 7.3, { moved: spots.filter((d) => d > 0).length, of: spots.length, furthest: +Math.max(...spots).toFixed(1) });
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
