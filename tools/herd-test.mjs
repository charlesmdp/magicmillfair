// Checks of The Rusty Herd, without a browser: the canyon stands far from the island and its arch on the west
// meadow; a canyon is the same for everybody who leaves with one start; it winds gently, narrows and opens, and
// every rock in it leaves room to pass; the herd starts with an ox under its rider, has six kinds of beasts — a
// great many of them, which keep apart side by side —, goes faster for a while, and a beast nobody rides keeps
// inside the walls and round the rocks; a beast steers as its kind does, a wall slows it, a rock ends the run — but
// for a mammoth, which goes through it —; a beast that has had enough bucks, then throws its rider; a leap lands on
// a back within reach, or under the herd — the back one is heading for is known before one leaps —, and goes
// further from the back of a hare; a beast of a sort one has not tamed is tamed by staying on it — it joins the
// stable, and a sort one has bears one longer —, and of each kind there is a gilded one, rare, further down;
// a rider that knows the herd goes far, the same on every device; the line of its board of scores.
// usage: node tools/herd-test.mjs
import { check, done, ground, carried } from './lib/check.mjs';
import { BOARDS as SERVER } from '../server/scores.js';
import { BOARDS as NAMES } from '../server/catalog.js';
import { BOUNDS } from '../src/world/layout/layout.js';
import { CROSS } from '../src/world/zones/games/cross/rules.js';
import { HERD, KINDS, STABLE, sortOf, OX, STRIDER, MAMMOTH, HARE, TORTOISE, aimOf, makeCanyon, middleAt, halfAt, rocksBetween, runAt, paceAt, beastOf, beastAt, herdBetween, startRun, stepRun, placeOfBeast, botInput } from '../src/world/zones/games/herd/rules.js';

const H = HERD, height = await ground();
const play = (st, secs, drive, stop) => { const input = { x: 0, jump: false }, events = []; for (let t = 0; t < secs && !st.over; t += H.step) { input.x = 0; input.jump = false; drive?.(st, input, t); stepRun(st, H.step, input, events); if (stop?.(st, events)) break; } return events; };
const mean = (a) => a.reduce((s, v) => s + v, 0) / (a.length || 1);
/** A run already left, on a beast of the kind asked (the first of that kind in the herd), with no rock near. */
const riding = (kind, seed = 4) => { const st = startRun(seed, 0); let i = 0; while (beastOf(st.canyon, i).kind !== kind) i++; st.on = i; const c = st.canyon; c.rocks.length = 0; c.rockS = 1e9; return st; };

{
  // ---- where it stands
  const inside = (x, z) => { let c = false; for (let i = 0, j = BOUNDS.length - 1; i < BOUNDS.length; j = i++) if ((BOUNDS[j][1] > z) !== (BOUNDS[i][1] > z) && x < ((BOUNDS[i][0] - BOUNDS[j][0]) * (z - BOUNDS[j][1])) / (BOUNDS[i][1] - BOUNDS[j][1]) + BOUNDS[i][0]) c = !c; return c; };
  const g = H.gate, hs = [];
  for (let dx = -3; dx <= 3; dx += 1.5) for (let dz = -3; dz <= 3; dz += 1.5) hs.push(height(g.x + dx, g.z + dz));
  const apart = Math.hypot(g.x - CROSS.gate.x, g.z - CROSS.gate.z), fromCauseway = Math.hypot(H.at.x - CROSS.at.x, H.at.z - CROSS.at.z);
  check('the canyon is far from the island and from the causeway: nothing of the fair is there', Math.hypot(H.at.x, H.at.z) > 1500 && Math.abs(H.at.x) > 1000 && fromCauseway > 2000 && H.floor > 2, `${Math.round(Math.hypot(H.at.x, H.at.z))} m from the valley, ${Math.round(fromCauseway)} m from the causeway`);
  check('its arch stands on the west meadow, on ground one can walk — nearly flat, a dozen metres from the arch of the causeway', inside(g.x, g.z) && Math.max(...hs) - Math.min(...hs) < 1.6 && apart > 9 && apart < 30, `at ${g.x}, ${g.z}: the ground between ${Math.min(...hs).toFixed(1)} and ${Math.max(...hs).toFixed(1)} m, ${apart.toFixed(1)} m from the other arch`);
}
{
  // ---- the canyon, its rocks
  const a = makeCanyon(9), b = makeCanyon(9), c = makeCanyon(10);
  check('…and where the relay still says where a visitor is: those who share a run are seen in it — at its mouth as three and a half kilometres down', carried(H.at.x, H.floor, H.at.z) && carried(H.at.x - 60, H.floor, H.at.z - 3500) && carried(H.at.x + 60, H.floor, H.at.z - 3500), `to z = ${H.at.z - 3500}`);
  const sig = (q) => [0, 100, 555, 3000].map((s) => `${middleAt(q, s).toFixed(3)}/${halfAt(q, s).toFixed(3)}`).join() + rocksBetween(q, 0, 2000).map((r) => `${r.s.toFixed(2)}:${r.l.toFixed(2)}`).join();
  check('a canyon is the same for everybody who leaves with one start, and not the next one\'s', sig(a) === sig(b) && sig(a) !== sig(c));
  let narrow = Infinity, wide = 0, bend = 0, tight = Infinity, close = Infinity, first = Infinity, n = 0;
  for (const seed of [1, 2, 3, 4, 5]) {
    const q = makeCanyon(seed);
    for (let s = 0; s < 20000; s += 2) { const h = halfAt(q, s); narrow = Math.min(narrow, h); wide = Math.max(wide, h); bend = Math.max(bend, Math.abs(middleAt(q, s + 1) - middleAt(q, s))); }
    const rocks = rocksBetween(q, 0, 20000).slice();
    rocks.forEach((r, i) => { n++; first = Math.min(first, r.s); const half = halfAt(q, r.s); tight = Math.min(tight, Math.max(half - r.l - r.r, half + r.l - r.r)); if (i) close = Math.min(close, r.s - rocks[i - 1].s); });
  }
  check('it starts at its mouth, winds gently, narrows and opens: nine to seventeen metres from its middle to a wall', Math.abs(middleAt(a, 0)) < 1e-9 && narrow > 8.7 && wide < 17.3 && bend < 0.45, `half its width from ${narrow.toFixed(1)} to ${wide.toFixed(1)} m; it turns ${(bend * 100).toFixed(0)} cm aside in a metre at the most`);
  check('rocks stand in it, none before seventy metres, never two close together, and every one leaves room to pass on a side', first > 70 && close > 14 && tight > 2.6 && n > 1500, `${n} rocks on five canyons of twenty kilometres; ${close.toFixed(0)} m apart at the least, ${tight.toFixed(1)} m of room at the least`);
}
{
  // ---- the herd
  const c = makeCanyon(21), kinds = KINDS.map(() => 0);
  for (let i = 0; i < 4000; i++) kinds[beastOf(c, i).kind]++;
  const early = Array.from({ length: 6 }, (_, i) => beastOf(c, i).kind), gap = beastOf(c, 4000).s0 / 4000;
  // (those that run within four metres of one another along the canyon: how far apart they are across it)
  let pairs = 0, tight = 0;
  for (let i = 1; i < 3000; i++) for (let j = i + 1; j < i + 4; j++) { const p = beastOf(c, i), q = beastOf(c, j); if (q.s0 - p.s0 > 4) break; pairs++; if (Math.abs(p.side - q.side) * (halfAt(c, p.s0) - 2.2) < 1.7) tight++; }
  check('the herd is dense — a beast every five metres or so — and side by side its beasts keep apart', gap > 4 && gap < 6 && pairs > 300 && tight < pairs * 0.04 && KINDS.length === 6 && KINDS.every((k) => typeof k.trait === 'string' && k.trait.length > 8), `a beast every ${gap.toFixed(1)} m; of ${pairs} pairs that run abreast, ${tight} would rub`);
  check('the herd: an ox under its rider at the start, then the six kinds — oxen the most, a mammoth and a tortoise now and then, no mammoth among the first', beastOf(c, 0).kind === OX && beastOf(c, 0).s0 === 0 && kinds.every((k) => k > 200) && kinds[OX] > kinds[STRIDER] && kinds[MAMMOTH] < kinds[STRIDER] && kinds[TORTOISE] < kinds[HARE] && !early.includes(MAMMOTH), KINDS.map((k, i) => `${k.id} ${kinds[i]}`).join(', ') + `; a beast every ${gap.toFixed(1)} m`);
  let mono = true, last = 0;
  for (let t = 0; t < 400; t += 0.5) { const r = runAt(t); if (r < last) mono = false; last = r; }
  check('it goes faster and faster for two minutes and a half, then holds its pace', mono && paceAt(0) === H.pace.from && paceAt(H.pace.over) === H.pace.to && paceAt(999) === H.pace.to && Math.abs((runAt(100.01) - runAt(100)) / 0.01 - paceAt(100)) < 0.01 && runAt(-5) === 0, `${H.pace.from} to ${H.pace.to} m/s; ${Math.round(runAt(60))} m in the first minute`);
  let out = 0, hit = 0, seen = 0;
  const p = {};
  for (let t = 0; t < 300; t += 0.25) {
    const [a, b] = herdBetween(c, runAt(t) * 1.5, runAt(t) * 1.5 + 120, t);
    for (let i = a; i <= b; i++) {
      const q = beastAt(c, beastOf(c, i), t, p), half = halfAt(c, q.s); seen++;
      if (Math.abs(q.l) > half - 1.1) out++;
      for (const rock of rocksBetween(c, q.s - 3, q.s + 3)) if (Math.hypot(rock.s - q.s, rock.l - q.l) < rock.r + 0.5) hit++;
    }
  }
  check('a beast nobody rides keeps inside the walls, and goes round the rocks', out === 0 && hit < seen * 0.004 && seen > 5000, `${seen} places looked at: ${out} against a wall, ${hit} brushing a rock`);
}
{
  // ---- riding
  const st = riding(OX); play(st, 1, (s, i) => { i.x = 1; });
  check('a beast is steered: an ox goes aside at the pace of an ox, and runs faster with a rider than the herd does', Math.abs(st.l - KINDS[OX].turn) < 0.2 && Math.abs(st.v - paceAt(st.clock) * KINDS[OX].ride) < 0.01, `${st.l.toFixed(2)} m aside in a second, ${st.v.toFixed(1)} m/s`);
  const quick = riding(STRIDER); play(quick, 1, (s, i) => { i.x = -1; });
  check('a strider is quicker on its feet and faster — and has enough sooner', quick.l < -8.4 && quick.v > st.v && KINDS[STRIDER].calm < KINDS[OX].calm && KINDS[MAMMOTH].calm > KINDS[OX].calm);
  const wall = riding(OX), we = play(wall, 4, (s, i) => { i.x = 1; }), half = halfAt(wall.canyon, wall.s) - KINDS[OX].r;
  check('a wall stops it and slows it for a moment: it does not end the run', !wall.over && wall.l <= half + 0.05 && wall.l > half - 0.6 && we.some((e) => e.type === 'scrape') && wall.v < paceAt(wall.clock) * KINDS[OX].ride * 0.7);
  const rock = riding(OX); rock.canyon.rocks.push({ i: 0, s: 30, l: 0, r: 1.5 }); rock.canyon.rockS = 1e9; const re = play(rock, 5, null);
  check('a rock ends the run', rock.over && rock.why === 'crash' && rock.s < 30 && rock.s > 26 && re.some((e) => e.type === 'out' && e.why === 'crash'), `at ${rock.s.toFixed(1)} m, before a rock at 30`);
  const mam = riding(MAMMOTH); mam.canyon.rocks.push({ i: 0, s: 30, l: 0, r: 1.5 }); mam.canyon.rockS = 1e9; const me = play(mam, 3.5, null);
  check('…but for a mammoth, which goes through it', !mam.over && mam.s > 34 && mam.smashed.has(0) && me.some((e) => e.type === 'smash'));
  const calm = riding(OX), ce = play(calm, 30, null, (s) => s.mode === 'air');
  const bucks = ce.findIndex((e) => e.type === 'bucks'), thrown = ce.findIndex((e) => e.type === 'thrown');
  check('a beast that has had enough bucks, then throws its rider — an ox after six seconds and a half, and two more', bucks >= 0 && thrown > bucks && Math.abs(calm.time / 1000 - KINDS[OX].calm - H.buck) < 0.1 && calm.mode === 'air' && calm.airT === H.leap.thrown, `thrown after ${(calm.time / 1000).toFixed(2)} s`);
  {
    // ---- taming, and the stable
    const wild = riding(OX), we = play(wild, 6, null), first = we.findIndex((e) => e.type === 'tamed'), when = we.filter((e) => e.type === 'tamed');
    check('ridden for six tenths of its patience, a beast of a sort one has not tamed is tamed: said once, its sort in the stable — an ox after four seconds', first >= 0 && when.length === 1 && when[0].kind === 'ox' && when[0].sort === OX && !when[0].rare && (wild.tamed & 1) === 1 && wild.won === 1 && wild.tame === 0 && H.tame > 0.3 && H.tame < 0.9, `${(KINDS[OX].calm * H.tame).toFixed(1)} s on an ox`);
    const mine = startRun(4, 0, 1 << OX); mine.canyon.rocks.length = 0; mine.canyon.rockS = 1e9;
    const me = play(mine, 30, null, (q) => q.mode === 'air');
    check('a sort one came with is not tamed again, and bears one longer: an ox of one\'s stable bucks a quarter later', !me.some((e) => e.type === 'tamed') && mine.gentle === true && Math.abs(mine.time / 1000 - KINDS[OX].calm * H.tamed - H.buck) < 0.1 && mine.won === 0 && H.tamed > 1, `thrown after ${(mine.time / 1000).toFixed(2)} s`);
    const names = new Set(STABLE.map((q) => q.name));
    check('the stable: twelve sorts to tame — the six kinds, and a gilded one of each', STABLE.length === 12 && names.size === 12 && STABLE.every((q, k) => q.id === k && q.kind === k % 6 && q.rare === k >= 6 && sortOf({ kind: q.kind, rare: q.rare }) === k) && STABLE.slice(6).every((q) => /gilded/.test(q.name)), STABLE.slice(6, 8).map((q) => q.name).join(', '));
    const a = makeCanyon(31), b = makeCanyon(31);
    let gilded = 0, early = 0, same = true; const of = new Set();
    for (let i = 0; i < 1500; i++) { const p = beastOf(a, i), q = beastOf(b, i); if (p.rare !== q.rare) same = false; if (p.rare) { gilded++; of.add(p.kind); if (p.s0 <= H.rare.from) early++; } }
    check('gilded beasts are rare: none in the first stretch of a canyon, then about one in fourteen, of every kind — the same for everybody who rides that canyon', same && early === 0 && gilded > 1500 * 0.03 && gilded < 1500 * 0.12 && of.size >= 5 && !beastOf(a, 0).rare, `${gilded} of 1500 beasts, of ${of.size} kinds`);
  }
}
{
  // ---- leaping
  const st = riding(OX);
  // (a beast put right where the leap comes down: it runs at the pace of the herd, the leap is faster)
  const far = (KINDS[OX].ride * paceAt(0.5) + H.leap.more) * H.leap.time, c = st.canyon;
  const ahead = st.on + 1, b = beastOf(c, ahead);
  play(st, 0.5, null);
  const land = st.s + far, when = st.clock + H.leap.time;
  b.s0 = land - b.f * runAt(when); b.side = 0; b.ph = 0;
  let top = 0;
  const aim = aimOf(st), aimed = aim ? { ...aim } : null;
  const ev = play(st, 2, (s, i, t) => { i.jump = t < 0.05; i.x = 0; }, (s) => { top = Math.max(top, s.up); return s.mode === 'ride' && s.on === ahead; });
  check('a leap goes up and forward, and the back of a beast within reach is a landing: one rides it, and it is calm', st.on === ahead && st.mode === 'ride' && st.mood < 0.05 && st.rode === 2 && top > H.leap.high * 0.8 && ev.some((e) => e.type === 'leap') && ev.some((e) => e.type === 'mount'), `${top.toFixed(1)} m high`);
  const miss = riding(OX); const mc = miss.canyon; for (let i = 0; i < 40; i++) beastOf(mc, i); for (let i = 1; i < 40; i++) mc.beasts[i].s0 += 5000;
  const lost = aimOf(miss);
  const xe = play(miss, 3, (s, i, t) => { i.jump = t < 0.05; });
  check('with no back to land on, one comes down under the herd: that ends the run', miss.over && miss.why === 'trampled' && xe.some((e) => e.type === 'out' && e.why === 'trampled') && Math.abs(miss.time / 1000 - H.leap.time) < 0.05);
  const mount = ev.find((e) => e.type === 'mount');
  check('the back one is heading for is known before one leaps — and when there is none; a leap landed counts in a row, a kind ridden for the first time is said', !!aimed && aimed.i === ahead && aimed.d < 0.8 && Math.abs(aimed.after - H.leap.time) < 1e-9 && (!lost || lost.d > 1) && !!mount && mount.row === 1 && mount.fresh === (KINDS[beastOf(c, ahead).kind].id !== 'ox') && st.row === 1 && st.kinds.has(beastOf(c, ahead).kind), aimed ? `heading for beast ${aimed.i}, ${aimed.d.toFixed(2)} of its reach from its middle` : 'no aim');
  // (a spring hare: a leap from its back is longer, and higher)
  const hare = riding(HARE); for (let i = 0; i < 60; i++) beastOf(hare.canyon, i); hare.canyon.beasts.forEach((q, i) => { if (i !== hare.on) q.s0 += 5000; });
  let peak = 0;
  play(hare, 3, (s, i, t) => { i.jump = t < 0.05; }, (s) => { peak = Math.max(peak, s.up); return false; });
  check('a leap from the back of a spring hare is half as long again, and higher; a tortoise is the slowest and the most patient', Math.abs(hare.time / 1000 - H.leap.time * KINDS[HARE].spring) < 0.05 && KINDS[HARE].spring > 1.3 && peak > H.leap.high * 1.3 && KINDS[TORTOISE].calm > KINDS[MAMMOTH].calm && KINDS.every((k, i) => i === TORTOISE || k.ride > KINDS[TORTOISE].ride), `${(hare.time / 1000).toFixed(2)} s in the air, ${peak.toFixed(1)} m high`);
  const early = startRun(3, 4); play(early, 2, (s, i) => { i.x = 1; i.jump = true; });
  check('before the start the herd waits, and its rider with it', early.s === 0 && early.l === 0 && early.mode === 'ride' && early.time === 0);
}
{
  // ---- a rider that knows the herd
  const runs = [], whys = {};
  for (let seed = 1; seed <= 30; seed++) {
    const st = startRun(seed, 0), input = { x: 0, jump: false };
    for (let t = 0; t < 420 && !st.over; t += H.step) { botInput(st, input); stepRun(st, H.step, input); }
    runs.push(st); whys[st.why || 'still riding'] = (whys[st.why || 'still riding'] || 0) + 1;
  }
  const far = runs.map((s) => Math.floor(s.s)).sort((a, b) => a - b);
  check('a rider that knows the herd goes far: over thirty canyons, six hundred metres on average and more', mean(far) > 600 && far[far.length - 1] > 1500, `${Math.round(mean(far))} m on average (from ${far[0]} to ${far[far.length - 1]}), ${mean(runs.map((s) => s.rode)).toFixed(0)} beasts ridden; ended by: ${Object.entries(whys).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const again = (seed) => { const st = startRun(seed, 0), input = { x: 0, jump: false }; for (let t = 0; t < 420 && !st.over; t += H.step) { botInput(st, input); stepRun(st, H.step, input); } return `${st.s.toFixed(3)}|${st.why}|${st.rode}`; };
  check('the same run on every device: played twice, the same beasts are ridden to the same place', [5, 6, 7].every((seed) => again(seed) === again(seed)));
  // ---- its board
  const B = SERVER.herd, fastest = H.pace.to * Math.max(...KINDS.map((k) => k.ride)) + H.leap.more;
  check('its board counts metres, the more the better; no metre is covered faster than the fastest beast leaps', !!B && B.order === 'desc' && B.release === 'herd' && B.each <= 1000 / fastest && runs.every((s) => Math.floor(s.s) * B.each <= s.time + 1) && far[far.length - 1] < B.max && NAMES.herd === H.name,
    B ? `${fastest.toFixed(1)} m/s at the very most: ${(1000 / fastest).toFixed(1)} ms a metre, ${B.each} at the least` : 'no board');
}
done();
