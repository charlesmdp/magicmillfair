// Dev tool: the rules of the RPG (src/rpg/core, src/rpg/tables) without a browser — the same files the page runs,
// and that the server's rooms will. On the real ground of the island (public/assets/world/nav.bin):
//   · the ground: read from the file; heights, links between cells, a way round what is in the way;
//   · the camps of a territory: drawn from the seed, inside its box, on open land — the same seed, the same camps;
//   · a pack wakes when a hero comes near, comes at it, hurts it — its shield first; the shield comes back;
//   · powers: a dart hits what it is aimed at; a power on cooldown, or that costs more than what is left, is
//     refused and nothing happens; a blast hits what is round it; fire goes on burning; a strike falls after its
//     delay where it was pointed, no further than it reaches; a dash lets nothing hit for a moment;
//   · a machine that reaches zero falls, gives its experience; enough of it is a level;
//   · the same seed and the same doings give the same fight, event for event; another seed, another one;
//   · a hero that leaves is let go of; a cleared camp left alone fills again, with another pack;
//   · components: drawn from a seed — a base, a rarity, words before and after its name, each a stat within its
//     range; the better ones rarer, less so with luck; a machine leaves some when it falls, for who was near, and
//     walking over one picks it up — unless the bag is full; put on, a component changes what the shell is worth;
//     taken off, it goes back; what a page claims to own is looked at, and what the tables do not know is left out;
//     each unique does what it says;
//   · classes: each wears its own six powers and is made its own way; one changes class in the town, never in a
//     territory, and keeps its level and what it wears; lightning leaps from machine to machine, each hit weaker,
//     and shocks — a shocked machine loses the blow it was winding up and takes more; a lash, held, strikes at
//     once and harder each time it stays on the same machine; a ball of lightning rolls on through everything;
//     a flash step puts the hero elsewhere, no further than the ground lets it; a hammer strikes what is in front,
//     and every third swing all round, twice as hard; a charge strikes what stands in its way; a ward weakens
//     every blow; a dome stops what the machines throw; a quake drags the machines in and slows them; the sixth
//     power of each (the key F): a firestorm is a rain of meteors, one after the other, round where one points;
//     a tempest rides over the hero and follows it, lightning falling on the machines round it, and ends with
//     its time or with the hero; a colossus makes every swing of the hammer its third, and every blow harder;
//   · heavy machines: a slam is told before it lands, with where — who has left the ring by then is not struck;
//   · the Guardian of the territory holds the camp furthest from the way in, alone; it throws a volley at who keeps
//     away and slams who comes near; at shares of its health it calls other machines to it, and rages at the end;
//     it is not thrown back, and shock does not stop it; left alone it is whole again; fallen, it yields its core
//     — once — and a Legendary component the first time; the core is kept with the hero;
//   · ranks and modifiers: a Rare machine has one modifier, an Elite two, a Legendary three, all different, drawn
//     from the seed; a Guardian has none; each does what it says — faster, plated, mending, bursting when it falls
//     (a ring says where first), splitting into smaller ones that do not split again;
//   · sixty machines awake: what a step costs.
// usage: node tools/rpg-sim-test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readGround, LAND, NONE } from '../src/rpg/core/ground.js';
import { makeZone, landOf, HOP, SPRING } from '../src/rpg/core/zone.js';
import { Instance, STATE } from '../src/rpg/core/instance.js';
import { TERRITORIES, CORES, ABILITIES } from '../src/rpg/tables/territories.js';
import { TUNING, xpFor } from '../src/rpg/tables/tuning.js';
import { POWERS, CLASSES } from '../src/rpg/tables/powers.js';
import { MONSTERS } from '../src/rpg/tables/monsters.js';
import { SLOTS, SLOT_NAMES, SLOT_SAYS, RARITIES, BASES, AFFIXES, UNIQUES, DROPS } from '../src/rpg/tables/items.js';
import { rollItem, validItem, itemName, itemLines, itemStats, slotOf, gearTotals, dropsFor } from '../src/rpg/core/loot.js';
import { rngOf } from '../src/rpg/core/rng.js';
import { applyTuning, diffTuning } from '../src/rpg/core/tune.js';
import { MODIFIERS } from '../src/rpg/tables/modifiers.js';
import { powerFacts } from '../src/rpg/ui/facts.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' && !ok ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

const ground = await readGround(new Uint8Array(fs.readFileSync(path.join(ROOT, 'public/assets/world/nav.bin'))));
// (the island's far shore: the ground the rules were first made on — kept here to test them on a real map, with its
// walls, its water and its slopes. No machine is there in the game: the territories are lands of their own — below.)
const ASH = TERRITORIES.ash;
const WEST = { name: 'The West Wilds', level: [1, 3], box: [-252, -165, -186, 165], entry: { x: -176, z: -52, yaw: 1.57 }, camps: { apart: 36, max: 14, inside: 6 }, packs: ASH.packs, boss: ASH.boss };

// ---- the ground
{
  check('the ground is read from the map made with the world', !!ground && ground.N === ground.W * ground.H && ground.cell === 2.5);
  const spawn = ground.cellAt(-121.8, -60), far = ground.cellAt(WEST.entry.x, WEST.entry.z);
  check('where everybody arrives is land, and so is the way into the West Wilds', ground.type[spawn] === LAND && ground.type[far] === LAND, { spawn: ground.type[spawn], far: ground.type[far] });
  const way = ground.path(spawn, far, 4000);
  check(`a walker finds its way from one to the other (${way ? way.length : 0} cells)`, !!way && way.length > 15 && way[way.length - 1] === far && way.every((c) => ground.walkable(c)));
  let linked = true;
  if (way) for (let k = 0, at = spawn; k < way.length; at = way[k++]) { const d = ground.step.indexOf(way[k] - at); if (d < 0 || !ground.linked(at, d)) linked = false; }
  check('…every step of it a link of the map', linked);
  const h0 = ground.heightAt(-121.8, -60), h1 = ground.heightAt(-121.8 + 1.2, -60 + 0.7);
  check('heights are told smoothly between cells', Math.abs(h0 - ground.hgt[spawn]) < 1.5 && Math.abs(h1 - h0) < 1.2, { h0, h1, cell: ground.hgt[spawn] });
  check('the middle of the Great Pond is not for walkers, and off the map there is nothing', !ground.walkable(ground.cellAt(-160, 60)) && ground.cellAt(9999, 0) === -1 && ground.heightAt(9999, 0, -77) === -77);
}

// ---- the camps
const make = (seed, tables) => new Instance({ ground, seed, territory: WEST, tables });
{
  const a = make(7), b = make(7), c = make(8), box = WEST.box;
  check(`a territory has its camps (${a.camps.length}), inside its box, on land, apart`, a.camps.length >= 8 && a.camps.every((s) => s.x >= box[0] && s.x <= box[2] && s.z >= box[1] && s.z <= box[3] && ground.type[s.cell] === LAND)
    && a.camps.every((s, i) => a.camps.every((o, j) => i === j || Math.hypot(s.x - o.x, s.z - o.z) >= WEST.camps.apart)), a.camps.length);
  check('the same seed gives the same camps; another seed, others', JSON.stringify(a.camps) === JSON.stringify(b.camps) && JSON.stringify(a.camps) !== JSON.stringify(c.camps));
  // (whatever the seed — a page draws one at each visit: a fight on the very edge of a territory has no room behind it)
  const far = WEST.camps.inside, many = Array.from({ length: 120 }, (_, k) => make(((k + 1) * 2654435761) >>> 1).camps);
  const least = Math.min(...many.map((cs) => cs.length)), edge = Math.min(...many.flatMap((cs) => cs.map((s) => Math.min(s.x - box[0], box[2] - s.x, s.z - box[1], box[3] - s.z))));
  check(`whatever the seed, a territory has camps enough (at least ${least}), none nearer than ${far} m to its edge (${edge.toFixed(1)} m)`, least >= 8 && edge >= far, { least, edge });
}

/** Steps an instance `n` times, keeping what happened. */
const run = (inst, n, log = []) => { for (let i = 0; i < n; i++) { inst.step(); log.push(...inst.drain()); } return log; };

// ---- a land of its own: where the machines are in the game — none is in the Oasis
{
  const zone = makeZone(ASH.zone), again = makeZone(ASH.zone), other = makeZone({ ...ASH.zone, seed: ASH.zone.seed + 1 }), g = zone.ground, N = zone.N;
  check('a territory is a land of its own, far from the island, made from its seed: the same seed, the same land — another seed, another',
    zone.heights.every((v, i) => v === again.heights[i]) && g.type.every((v, i) => v === again.ground.type[i]) && g.link.every((v, i) => v === again.ground.link[i]) && JSON.stringify(zone.rocks) === JSON.stringify(again.rocks)
    && other.heights.some((v, i) => v !== zone.heights[i]) && Math.hypot(...ASH.zone.at) > 3000);
  let land = 0, lo = 1e9, hi = -1e9, rim = true, peaks = 1e9;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const c = j * N + i, edge = i === 0 || j === 0 || i === N - 1 || j === N - 1;
    if (g.type[c] === LAND) { land++; lo = Math.min(lo, g.hgt[c]); hi = Math.max(hi, g.hgt[c]); if (edge) rim = false; }
    if (edge) peaks = Math.min(peaks, g.hgt[c]);
  }
  const floor = ASH.zone.floor;
  check(`…a hollow one walks in (${(100 * land / g.N).toFixed(0)} % of it: from ${lo.toFixed(1)} to ${hi.toFixed(1)} m high), ringed by mountains (${peaks.toFixed(0)} m at the lowest): nobody walks out`,
    land > g.N * 0.35 && land < g.N * 0.75 && rim && peaks > hi + 15 && lo > floor - 6 && hi < floor + 20 && zone.outline.every(([x, z]) => zone.inside(x, z)), { land: land / g.N, lo, hi, peaks });
  const e = zone.entry, b = zone.box;
  check('…one comes in by its east side, on land — the territory stops short of the way in: the gate\'s own ground is not the machines\'',
    g.kindAt(e.x, e.z) === LAND && zone.inside(e.x + 7.5, e.z, 2) && e.x > b[2] + TUNING.monster.edge + 8 && e.x > zone.cx + 100 && Math.abs(e.y - zone.heightAt(e.x, e.z)) < 1e-6, { e, b });
  check('…rocks stand on it in clusters: nobody walks through one, and none is on the way in',
    zone.rocks.length >= 30 && zone.rocks.every((r) => g.kindAt(r.x, r.z) === NONE && zone.inside(r.x, r.z, r.r) && Math.hypot(r.x - e.x, r.z - e.z) >= 22), zone.rocks.length);
  // (what the page stands the robot on is what the rules stand the machines on: the same height, to the centimetre)
  let off = 0;
  for (let c = 0; c < g.N; c += 37) if (g.type[c] === LAND) off = Math.max(off, Math.abs(g.hgt[c] - zone.heightAt(g.cx(c), g.cz(c))));
  check('…and the land the page draws is the ground the rules know: the same height at every cell', off < 0.01, off);
  // the rules on it: camps, the Guardian's the furthest from the way in; a way from the gate to each of them
  const territory = { ...ASH, box: zone.box, entry: zone.entry }, mk = (seed) => new Instance({ ground: g, seed, territory });
  const many = Array.from({ length: 40 }, (_, k) => mk(((k + 3) * 2654435761) >>> 1)), first = many[0];
  const least = Math.min(...many.map((i) => i.camps.length)), start = g.cellAt(e.x - 10, e.z);
  // (a camp may stand on a table rock only stronger legs reach: where a hero walks, the machines' own ways lead too)
  const reach = many.slice(0, 6).every((i) => i.camps.every((c) => (zone.reach[c.cell] === 1 ? (g.path(start, g.cellAt(c.x, c.z), 30000) || []).length > 0 : zone.reach[c.cell] > 1)));
  const bossFar = many.every((i) => { const boss = i.camps.filter((c) => c.boss); return boss.length === 1 && i.camps.every((c) => Math.hypot(c.x - e.x, c.z - e.z) <= Math.hypot(boss[0].x - e.x, boss[0].z - e.z) + 1e-6); });
  check(`…whatever the seed of the visit it has camps enough (at least ${least}), on land, in its box; its Guardian holds the one furthest from the way in (unless the land says where); and every camp is where a hero gets to`,
    least >= 10 && many.every((i) => i.camps.every((c) => g.type[c.cell] === LAND && c.x >= b[0] && c.x <= b[2] && c.z >= b[1] && c.z <= b[3])) && bossFar && reach, { least, bossFar, reach });
  // …and a fight: a hero by the gate is in no danger; near a camp, the pack wakes and comes
  const camp = first.camps.filter((c) => !c.boss).sort((p, q) => Math.hypot(p.x - e.x, p.z - e.z) - Math.hypot(q.x - e.x, q.z - e.z))[0];
  const h = first.join(1, { x: e.x, y: e.y, z: e.z });
  run(first, 30);
  const quiet = first.monsters.every((m) => !m.target) && first._town(h.x, h.z);
  const sx = camp.x + 12, sz = camp.z, sy = g.heightAt(sx, sz, e.y);
  first.move(1, sx, sy, sz);
  const born = run(first, 2).filter((ev) => ev.e === 'spawn').length, d0 = Math.min(...first.monsters.map((m) => Math.hypot(m.x - sx, m.z - sz))), hunts = first.monsters.some((m) => m.target === 1);
  // (how near they come — at any moment: some machines are no more once they have come)
  let d1 = d0;
  for (let k = 0; k < 25; k++) { run(first, 1); for (const m of first.monsters) if (!m.dead) d1 = Math.min(d1, Math.hypot(m.x - sx, m.z - sz)); }
  check(`…by the gate nothing hunts; near a camp its pack wakes (${born} machines) and comes over that ground`, quiet && born >= 2 && hunts && d1 < d0 - 2 && !first._town(sx, sz), { quiet, born, d0, d1 });
}

// ---- the lands: one after the other in the table, each its own place, its own shape, its own machines
{
  const keys = Object.keys(TERRITORIES), zones = keys.map((k) => makeZone(TERRITORIES[k].zone)), apart = [], gates = [];
  for (let a = 0; a < keys.length; a++) for (let b = a + 1; b < keys.length; b++) {
    apart.push(Math.hypot(zones[a].cx - zones[b].cx, zones[a].cz - zones[b].cz));
    gates.push(Math.hypot(TERRITORIES[keys[a]].look.gate.x - TERRITORIES[keys[b]].look.gate.x, TERRITORIES[keys[a]].look.gate.z - TERRITORIES[keys[b]].look.gate.z));
  }
  // (a land is not reached by being strong enough: its rift opens to who holds the cores it asks for — the Guardians'
  // of other lands. Whoever starts with none must be able to open them all, one after the other.)
  const coreOf = Object.fromEntries(keys.map((k) => [TERRITORIES[k].boss.core, k])), opened = new Set(), order = [];
  for (let turn = 0; turn < keys.length; turn++) for (const k of keys) if (!opened.has(k) && (TERRITORIES[k].needs || []).every((c) => opened.has(coreOf[c]))) { opened.add(k); order.push(k); }
  check(`there are ${keys.length} lands (${keys.map((k) => TERRITORIES[k].name).join(', ')}): each far from the island and from the others, its rift at its own place in the town; no level opens one — ${keys.filter((k) => !TERRITORIES[k].needs?.length).length} are open from the start, the others ask for the cores of Guardians one can reach (${order.join(' → ')})`,
    keys.length >= 2 && zones.every((z) => Math.hypot(z.cx, z.cz) > 3000) && Math.min(...apart) > 1500 && Math.min(...gates) > 6 && !TERRITORIES[keys[0]].needs?.length && opened.size === keys.length
    && keys.every((k) => (TERRITORIES[k].needs || []).every((c) => coreOf[c] && coreOf[c] !== k && typeof CORES[c] === 'string') && typeof TERRITORIES[k].says === 'string')
    && keys.every((k, i) => !i || TERRITORIES[k].boss.level >= TERRITORIES[keys[i - 1]].boss.level) && new Set(keys.map((k) => TERRITORIES[k].name)).size === keys.length, { apart, gates, order });
  const sound = keys.map((k, i) => {
    const T = TERRITORIES[k], z = zones[i], g = z.ground, e = z.entry, again = makeZone(T.zone), boss = MONSTERS[T.boss.family];
    const same = z.heights.every((v, n) => v === again.heights[n]) && g.type.every((v, n) => v === again.ground.type[n]) && JSON.stringify([z.rocks, z.trees, z.decor]) === JSON.stringify([again.rocks, again.trees, again.decor]);
    const start = g.cellAt(e.x - 10, e.z), territory = landOf(T, z, k); // (on the way in: nothing of the land stands within twenty metres of it)
    const visits = [11, 12, 13].map((seed) => new Instance({ ground: g, seed, territory }));
    // (every camp is where a hero gets to — and those one walks to, the machines' own ways lead to as well)
    const camps = visits.every((v) => v.camps.length >= 10 && v.camps.filter((c) => c.boss).length === 1 && v.camps.every((c) => g.type[c.cell] === LAND && (z.reach[c.cell] === 1 ? (g.path(start, g.cellAt(c.x, c.z), 40000) || []).length > 0 : z.reach[c.cell] > 1)));
    const families = T.packs.every(([w, pack]) => w > 0 && pack.every(([fam, a, b]) => MONSTERS[fam] && !MONSTERS[fam].boss && a >= 1 && b >= a));
    return { k, same, camps, families, way: g.kindAt(e.x, e.z) === LAND && e.x > z.box[2] + TUNING.monster.edge + 8, boss: !!boss?.boss && boss.hp > 1000 && typeof CORES[T.boss.core] === 'string' };
  });
  check('…each made from its seed — the same seed, the same land —, with its way in on land and out of the territory, camps enough whatever the visit — each where a hero gets to —, machines the table knows, a Guardian and the core it yields',
    sound.every((s) => s.same && s.camps && s.families && s.way && s.boss) && new Set(keys.map((k) => TERRITORIES[k].boss.core)).size === keys.length, sound);
  // what the second has of its own: a frozen lake, trees
  const fi = keys.indexOf('frost'), F = TERRITORIES.frost, z = zones[fi], g = z.ground, lake = z.lake;
  let flat = 0, ice = 0, open = true;
  for (let c = 0; c < g.N; c++) { const d = Math.hypot(g.cx(c) - lake.x, g.cz(c) - lake.z); if (d < lake.r * 0.9) { ice++; flat = Math.max(flat, Math.abs(g.hgt[c] - lake.y)); if (g.type[c] !== LAND) open = false; } }
  check(`the Frost Hollow has a frozen lake (${ice} cells of it): flat, open — nothing stands on it`, !!lake && ice > 300 && flat < 0.02 && open
    && z.rocks.every((r) => Math.hypot(r.x - lake.x, r.z - lake.z) > lake.r) && z.trees.every((t) => Math.hypot(t.x - lake.x, t.z - lake.z) > lake.r), { ice, flat, open });
  const cellOf = (t) => g.cellAt(t.x, t.z), trunks = new Set(z.trees.map(cellOf));
  check(`…and trees (${z.trees.length}), each in the middle of a cell that is nobody's — no two side by side, none on the way in: a machine walks round a trunk, never through a row of them`,
    z.trees.length >= 40 && trunks.size === z.trees.length && z.trees.every((t) => { const c = cellOf(t); return g.type[c] === NONE && Math.abs(g.cx(c) - t.x) < 1e-6 && Math.abs(g.cz(c) - t.z) < 1e-6 && Math.hypot(t.x - z.entry.x, t.z - z.entry.z) >= 20
      && [-1, 1, -g.W, g.W, -g.W - 1, -g.W + 1, g.W - 1, g.W + 1].every((d) => !trunks.has(c + d)) && t.v >= 0 && t.v < F.zone.trees.kinds; }), z.trees.length);
  const bare = makeZone({ ...F.zone, decor: null });
  check(`…and what is only looked at (${z.decor.length} small things) changes nothing of the land: the rules know the same ground with or without`,
    z.decor.length >= 60 && bare.decor.length === 0 && bare.heights.every((v, n) => v === z.heights[n]) && bare.ground.type.every((v, n) => v === g.type[n]) && JSON.stringify(bare.trees) === JSON.stringify(z.trees)
    && z.decor.every((d) => d.v >= 0 && d.v < F.zone.decor.kinds && z.inside(d.x, d.z)), z.decor.length);
  // the three others: a jungle, mountains, a city
  const W = zones[keys.indexOf('wilds')], P = zones[keys.indexOf('peaks')], Ci = zones[keys.indexOf('city')], top = (zz) => { let m = -1e9; for (let c = 0; c < zz.ground.N; c++) if (zz.ground.type[c] === LAND) m = Math.max(m, zz.ground.hgt[c]); return m - (zz.def.floor ?? 12); };
  check(`the Overgrowth is dense (${W.trees.length} trees: one does not see far), the Shattered Peaks stand ${top(P).toFixed(0)} m over their floor (the Ash Flats ${top(zones[0]).toFixed(0)} m)`,
    W.trees.length >= 200 && W.trees.length > z.trees.length * 1.5 && top(P) > top(zones[0]) + 3, { trees: W.trees.length, peaks: top(P), ash: top(zones[0]) });
  // ---- the relief one climbs: ledges, ramps, what the legs can do — and what is found up there
  {
    const A = zones[0], ag = A.ground, pg = P.ground, N = P.N, PT = TERRITORIES.peaks, AT = TERRITORIES.ash;
    // every side two cells of land share: level, or a ledge of one of the heights the land builds with
    const sides = (zz) => { const out = { level: 0, hop: 0, spring: 0, cliff: 0, step: 0, odd: 0, linked: 0 }, gg = zz.ground; for (let c = 0; c < gg.N - zz.N; c++) for (const d of [1, zz.N]) { if (gg.type[c] !== LAND || gg.type[c + d] !== LAND || (d === 1 && c % zz.N === zz.N - 1)) continue; const l = Math.max(Math.abs(zz.ledge(c, c + d)), Math.abs(zz.ledge(c + d, c))); const kind = l < 0.01 ? 'level' : Math.abs(l - HOP) < 0.01 ? 'hop' : Math.abs(l - SPRING) < 0.01 ? 'spring' : l > SPRING + 0.5 ? 'cliff' : Math.abs(l - HOP * 2) < 0.01 ? 'step' : 'odd'; out[kind]++; if (kind !== 'level' && gg.linked(c, d === 1 ? 0 : 2)) out.linked++; } return out; };
    const sp = sides(P), sa = sides(A);
    check(`a land may stand in steps: on the Peaks ${sp.hop} sides are ledges one hops (${HOP} m), ${sp.spring} want stronger legs (${SPRING} m), ${sp.cliff} are cliffs, ${sp.step} the steps of a tower (${HOP * 2} m: one takes the shelf beside) — and no machine takes any of them`,
      P.tiered && A.tiered && sp.hop >= 10 && sp.spring >= 6 && sp.cliff > 200 && sp.step > 40 && sp.odd === 0 && sp.linked === 0 && sa.hop >= 10 && sa.spring >= 3 && sa.odd === 0 && sa.linked === 0 && HOP > 0.62 && HOP < 0.9 && SPRING > 1.3 && SPRING < 2.9, { sp, sa });
    // the mountain: four terraces, a way up each — a ramp, shelves one hops, then shelves for the Spring Legs
    const levelAt = (zz, x, zq) => zz.lift[zz.ground.cellAt(x, zq) * 4], rise = PT.zone.relief.rise, onSite = (zz, c) => zz.sites.some((o) => Math.abs(zz.ground.cx(c) - o.x) < o.span + 4 && Math.abs(zz.ground.cz(c) - o.z) < o.span + 4), terr = (k) => { const n = [0, 0, 0, 0]; for (let c = 0; c < pg.N; c++) if (pg.type[c] === LAND && !onSite(P, c) && Math.abs(P.lift[c * 4] - k * rise) < 0.01 && P.lift[c * 4] === P.lift[c * 4 + 3]) n[P.reach[c]]++; return n; };
    const t1 = terr(1), t2 = terr(2), t3 = terr(3), t4 = terr(4);
    check(`the Shattered Peaks are terraces, one inside the other: the first is walked to by a ramp (${t1[1]} cells), the second wants a hop (${t2[2]}), the third and the summit want the Spring Legs (${t3[3]}, ${t4[3]}) — and nowhere is out of reach`,
      P.ways.map((w) => w.kind).join() === 'ramp,hop,spring,spring' && t1[1] > 500 && t1[2] + t1[3] === 0 && t2[2] > 400 && t2[1] + t2[3] === 0 && t3[3] > 300 && t3[1] + t3[2] === 0 && t4[3] > 200 && t4[1] + t4[2] === 0
      && Math.abs(levelAt(P, P.bossAt.x, P.bossAt.z) - 4 * rise) < 0.01 && [...P.reach].filter((r, c) => pg.type[c] === LAND && !r).length < 12, { t1, t2, t3, t4, ways: P.ways });
    // its Guardian holds the summit; the higher a camp, the stronger its machines; a chest on every terrace
    const pv = [21, 22, 23, 24].map((seed) => new Instance({ ground: pg, seed, territory: landOf(PT, P, 'peaks') })), bossCamp = pv.map((v) => v.camps.find((c) => c.boss));
    const lone = pv.every((v, i) => v.camps.every((c) => c.boss || Math.hypot(c.x - bossCamp[i].x, c.z - bossCamp[i].z) >= PT.camps.apart * 0.8));
    const lv = (v, c) => { const h = v.join(9, { x: c.x + 6, y: c.y, z: c.z }); v.move(9, c.x + 6, pg.heightAt(c.x + 6, c.z, c.y), c.z); run(v, 2); const ls = v.monsters.filter((m) => m.camp === c.i).map((m) => m.level); v.leave(9); return ls.length ? Math.max(...ls) : 0; };
    const low = pv[0].camps.filter((c) => !c.boss && P.lift[c.cell * 4] === 0)[0], high = pv[0].camps.filter((c) => !c.boss && P.lift[c.cell * 4] >= 2 * rise - 0.01)[0];
    const lowLv = low ? lv(pv[0], low) : 0, highLv = high ? lv(pv[0], high) : 0;
    check(`its Guardian holds the summit (where the Spring Legs lead), alone; the higher a camp the stronger its machines (level ${lowLv} in the valley, ${highLv} two terraces up); a chest on every terrace, each asking what its terrace asks`,
      bossCamp.every((c) => c && Math.hypot(c.x - P.bossAt.x, c.z - P.bossAt.z) < 3 && P.reach[c.cell] === 3) && lone && pv.every((v) => v.camps.length >= 10) && lowLv >= PT.level[0] && highLv > lowLv && highLv <= PT.level[1]
      && P.chests.filter((c) => c.kind === 'chest' && c.site === undefined).map((c) => c.needs).join() === '1,2,3,3' && P.chests.every((c) => pg.kindAt(c.x, c.z) === LAND && Math.abs(c.y - P.heightAt(c.x, c.z)) < 1e-6), { boss: bossCamp.map((c) => c && [c.x - P.cx, c.z - P.cz, P.reach[c.cell]]), lone, lowLv, highLv, chests: P.chests });
    // the desert: table rocks, a chest on each — and the vault by its Guardian
    const mesaTops = A.chests.filter((c) => c.kind === 'chest' && c.site === undefined), vault = A.chests.find((c) => c.kind === 'vault'), kinds = A.ways.map((w) => w.kind);
    check(`the Ash Flats have table rocks (${mesaTops.length}), each with one way up (${kinds.join(', ')}) and a chest on top that asks what its way asks; its Guardian has ground of its own, far from the way in, and a vault behind it: the ${ABILITIES[vault?.gift]?.name}`,
      mesaTops.length >= 4 && new Set(kinds).size === 3 && mesaTops.every((c, i) => c.needs === { ramp: 1, hop: 2, spring: 3 }[kinds[i]] && Math.abs(levelAt(A, c.x, c.z) - AT.zone.relief.rise) < 0.01) && !!A.bossAt && A.reach[ag.cellAt(A.bossAt.x, A.bossAt.z)] === 1
      && Math.hypot(A.bossAt.x - A.entry.x, A.bossAt.z - A.entry.z) > 200 && !!vault && vault.gift === 'spring' && vault.needs === 1 && Math.hypot(vault.x - A.bossAt.x, vault.z - A.bossAt.z) < 22 && ABILITIES.spring.hop > 1.5, { mesaTops, kinds, bossAt: A.bossAt, vault });
    // a hero comes to a chest: it opens, once; to the vault: sealed while the Guardian stands, then it gives the Spring Legs — kept
    const inst = new Instance({ ground: ag, seed: 31, territory: landOf(AT, A, 'ash') }), h = inst.join(1, { x: A.entry.x, y: A.entry.y, z: A.entry.z });
    const chest = inst.chests.find((c) => c.kind === 'chest' && c.needs === 1 && c.site === undefined), vc = inst.chests.find((c) => c.kind === 'vault');
    inst.camps.forEach((c) => { if (!c.boss) c.state = 2; }); // (the camps put away: this is about what is found)
    const stand = (c, dx = 1) => { inst.move(1, c.x + dx, c.y, c.z); return run(inst, 2); };
    const far0 = run(inst, 3).filter((ev) => ev.e === 'chest').length, got = stand(chest), again = stand(chest);
    const sealed = stand(vc), guard = inst.camps.find((c) => c.boss);
    const before = h.abilities.slice();
    guard.state = 2; // (as if its Guardian had fallen)
    for (const m of inst.monsters) { m.dead = true; }
    inst.move(1, vc.x + 30, vc.y, vc.z); run(inst, 2);
    const given = stand(vc), kept = inst.character(1);
    const next = new Instance({ ground: ag, seed: 32, territory: landOf(AT, A, 'ash') }), h2 = next.join(1, { ...kept, abilities: [...kept.abilities, 'wings of wax'], x: A.entry.x, y: A.entry.y, z: A.entry.z });
    next.camps.forEach((c) => { c.state = 2; });
    const v2 = next.chests.find((c) => c.kind === 'vault');
    next.move(1, v2.x + 1, v2.y, v2.z);
    const second = run(next, 2);
    check('a hero that comes to a chest opens it — two components fall out, once —; the vault is sealed while its Guardian stands, then gives the Spring Legs, which are kept from visit to visit (and nothing twice)',
      far0 === 0 && got.filter((ev) => ev.e === 'chest' && ev.who === 1).length === 1 && got.filter((ev) => ev.e === 'drop' && ev.who === 1).length === 2 && again.filter((ev) => ev.e === 'chest' || ev.e === 'drop').length === 0
      && sealed.some((ev) => ev.e === 'sealed') && !sealed.some((ev) => ev.e === 'vault') && before.length === 0 && given.some((ev) => ev.e === 'vault' && ev.gift === 'spring') && given.filter((ev) => ev.e === 'drop').length === 3
      && h.abilities.join() === 'spring' && kept.abilities.join() === 'spring' && h2.abilities.join() === 'spring' && second.some((ev) => ev.e === 'vault' && ev.gift === null) && second.filter((ev) => ev.e === 'drop').length === 0,
      { far0, got: got.map((ev) => ev.e), again: again.map((ev) => ev.e), sealed: sealed.map((ev) => ev.e), given: given.map((ev) => ev.e), abilities: h.abilities, h2: h2.abilities, second: second.map((ev) => ev.e) });
  }
  const cg = Ci.ground, cells = (o) => { const out = []; for (let x = o.x - o.hw + 1.25; x < o.x + o.hw; x += 2.5) for (let zz = o.z - o.hl + 1.25; zz < o.z + o.hl; zz += 2.5) out.push(cg.cellAt(x, zz)); return out; };
  // (its buildings — and the walls of its places, which are boxes like them, lower)
  const walls = Ci.houses.every((o) => cells(o).every((c) => cg.type[c] === NONE) && Math.abs((o.x - o.hw - Ci.x0) / 2.5 - Math.round((o.x - o.hw - Ci.x0) / 2.5)) < 1e-6 && Math.abs((o.z - o.hl - Ci.z0) / 2.5 - Math.round((o.z - o.hl - Ci.z0) / 2.5)) < 1e-6 && (o.wall ? o.h < 6 : o.h >= 8) && o.y < Ci.heightAt(o.x, o.z));
  let street = 0;
  for (let x = Ci.entry.x; x > Ci.cx; x -= 2.5) { if (cg.kindAt(x, Ci.cz) !== LAND) break; street += 2.5; }
  const pavement = Ci.decor.every((d) => !Ci.houses.some((o) => Math.abs(d.x - o.x) < o.hw && Math.abs(d.z - o.z) < o.hl) && Ci.houses.some((o) => Math.abs(d.x - o.x) < o.hw + 2 && Math.abs(d.z - o.z) < o.hl + 2));
  check(`the Silent City has buildings (${Ci.houses.length}), each on whole cells that are nobody's, and streets between them: one runs from the way in to the middle (${street.toFixed(0)} m of it); what stands on its pavements (${Ci.decor.length}) is against a wall, never in one`,
    Ci.houses.filter((o) => !o.wall).length >= 60 && walls && street > 140 && Ci.decor.length >= 60 && pavement && Ci.rocks.length === 0 && Ci.trees.length === 0, { houses: Ci.houses.length, walls, street, pavement });
  // the later lands' own machines: a walker that shoots, a flier with a gun — on the open ice, alone with a hero
  {
    const duel = (fam) => {
      const inst = new Instance({ ground: g, seed: 21, territory: { ...F, box: z.box, entry: z.entry } });
      inst.camps.splice(0);
      const hx = lake.x + 10, hz = lake.z, h = inst.join(1, { cls: 'pyro', level: 4, x: hx, y: g.heightAt(hx, hz, 12), z: hz }), m = inst.spawn(fam, lake.x - 12, lake.z, { level: 4 });
      const full = h.shield + h.integrity, log = run(inst, 90), shots = log.filter((ev) => ev.e === 'shot' && ev.m === m.id).length;
      return { fly: m.fly, shots, lost: full - (h.shield + h.integrity), apart: Math.hypot(m.x - h.x, m.z - h.z), min: m.def.attack.min, max: m.def.attack.max, hunts: m.target === 1 };
    };
    const st = duel('gunner'), ra = duel('raider');
    check(`the later lands have machines of their own: the Stalker walks and shoots (${st.shots} shots in nine seconds, from ${st.apart.toFixed(0)} m), the Raider flies and shoots faster (${ra.shots})`,
      st.fly === 0 && st.hunts && st.shots >= 2 && st.lost > 0 && st.apart > st.min - 3 && st.apart < st.max + 6 && ra.fly > 0 && ra.hunts && ra.shots > st.shots && ra.lost > 0
      && TERRITORIES.ash.packs.every(([, pack]) => pack.every(([fam]) => fam !== 'gunner' && fam !== 'raider')) && keys.slice(1).every((k) => TERRITORIES[k].packs.some(([, pack]) => pack.some(([fam]) => fam === 'gunner' || fam === 'raider'))), { st, ra });
  }
  // ---- the places of a land: named sites, each with its own ground and something to do there — an outpost to take,
  // a beacon to climb and light, a ruin to search —, and trails from the way in to each of them
  {
    const all = keys.map((k, i) => ({ k, T: TERRITORIES[k], z: zones[i], g: zones[i].ground }));
    const told = (o) => `${o.kind}:${o.name}`;
    // every land has the places its table names, each on ground a hero walks or hops to, apart from the others, the way in and the Guardian's ground
    const placed = all.map(({ k, T, z, g }) => {
      const S = z.sites, want = T.zone.sites, again = makeZone(T.zone);
      const apart = S.every((a, i) => S.every((b, j) => i >= j || Math.hypot(a.x - b.x, a.z - b.z) > 45) && Math.hypot(a.x - z.entry.x, a.z - z.entry.z) > (a.kind === 'camp' ? 50 : 60) && (!z.bossAt || Math.hypot(a.x - z.bossAt.x, a.z - z.bossAt.z) > 25));
      const clean = S.every((o) => !z.rocks.some((r) => Math.abs(r.x - o.x) < o.span + r.r && Math.abs(r.z - o.z) < o.span + r.r) && !z.trees.some((t) => Math.abs(t.x - o.x) < o.span && Math.abs(t.z - o.z) < o.span) && !z.houses.some((h) => !h.wall && Math.abs(h.x - o.x) < o.span + h.hw && Math.abs(h.z - o.z) < o.span + h.hl));
      return { k, n: S.length, all: S.length === want.length && S.every((o, i) => o.kind === want[i].kind && o.name === want[i].name && o.id === i), apart, clean, reach: S.every((o) => o.needs === 1 || o.needs === 2), same: JSON.stringify(S) === JSON.stringify(again.sites) && again.trail.every((v, c) => v === z.trail[c]),
        kinds: new Set(S.map((o) => o.kind)).size, names: new Set(S.map((o) => o.name)).size === S.length && S.every((o) => o.name.length >= 3) };
    });
    check(`every land has places of its own (${placed.map((p) => `${p.k}: ${p.n}`).join(', ')}): those its table names, of six kinds — an outpost, a beacon, a ruin, a cage, a root, a camp of survivors —, each on level ground a hero walks or hops to, well apart, away from the way in — and nothing of the land stands on them; the same seed, the same places`,
      placed.every((p) => p.n >= 10 && p.all && p.apart && p.clean && p.reach && p.same && p.kinds === 6 && p.names) && new Set(all.flatMap(({ z }) => z.sites.map((o) => o.name))).size === all.reduce((n, { z }) => n + z.sites.length, 0), placed);
    // trails: from the way in to every place the machines' ways lead to
    const trails = all.map(({ k, z, g }) => {
      const N = z.N, seen = new Uint8Array(N * N), start = g.cellAt(z.entry.x - 4, z.entry.z), todo = [start];
      seen[start] = 1;
      while (todo.length) { const a = todo.pop(); for (const d of [1, -1, N, -N, N + 1, N - 1, -N + 1, -N - 1]) { const b = a + d; if (b >= 0 && b < N * N && !seen[b] && z.trail[b]) { seen[b] = 1; todo.push(b); } } }
      const led = z.sites.filter((o) => { const c = g.cellAt(o.gate.x, o.gate.z); return seen[c] || [1, -1, N, -N].some((d) => seen[c + d]); }).length;
      let cells = 0; for (const v of z.trail) cells += v;
      return { k, led, of: z.sites.length, cells, onLand: z.trail.every((v, c) => !v || g.type[c] === LAND) };
    });
    check(`trails lead from the way in to the places, one after the other (${trails.map((t) => `${t.k}: ${t.led}/${t.of}`).join(', ')}): trodden ground, on land, that no ledge cuts`,
      trails.every((t) => t.led >= t.of - 1 && t.cells > 100 && t.onLand) && trails.filter((t) => t.led === t.of).length >= 4, trails);
    // an outpost: walls with one gate, a garrison that holds it, a cache sealed while the garrison stands
    {
      const { T, z, g } = all[0], post = z.sites.find((o) => o.kind === 'outpost'), land = landOf(T, z, 'ash'), N = z.N;
      const ring = [], yard = [];
      for (let dj = -post.half; dj <= post.half; dj++) for (let di = -post.half; di <= post.half; di++) { const c = (post.j + dj) * N + post.i + di; (Math.max(Math.abs(di), Math.abs(dj)) === post.half ? ring : yard).push(c); }
      const gates = ring.filter((c) => g.type[c] === LAND), [gi, gj] = [[1, 0], [0, -1], [-1, 0], [0, 1]][post.gate.f];
      const through = g.path(g.cellAt(post.gate.x, post.gate.z), g.cellAt(post.x, post.z), 20000) || [], cache = z.chests.find((c) => c.site === post.id);
      const walls = z.houses.filter((h) => h.wall && Math.abs(h.x - post.x) <= post.span && Math.abs(h.z - post.z) <= post.span);
      const visits = [41, 42, 43].map((seed) => new Instance({ ground: g, seed, territory: land })), inst = visits[0], camp = inst.camps.find((c) => c.site === post.id);
      const held = visits.every((v) => v.camps.filter((c) => c.site !== undefined).length === z.sites.filter((o) => o.camp).length && v.camps.every((c) => c.site !== undefined || c.boss || z.sites.every((o) => Math.hypot(c.x - o.x, c.z - o.z) >= o.r)));
      const h = inst.join(1, { level: 3, x: post.gate.x, y: g.heightAt(post.gate.x, post.gate.z, 0), z: post.gate.z });
      h.integrityMax = h.integrity = 1e6;
      const woke = run(inst, 3).filter((e) => e.e === 'spawn').map((e) => e.m.fam), garrison = inst.monsters.filter((m) => m.camp === camp.i);
      const inYard = garrison.every((m) => Math.abs(m.x - post.x) < post.span && Math.abs(m.z - post.z) < post.span && g.walkable(g.cellAt(m.x, m.z)));
      inst.move(1, cache.x + 1, cache.y, cache.z);
      const shut = run(inst, 3), was = inst.chests[cache ? z.chests.indexOf(cache) : 0].open;
      for (const m of garrison) inst._hurt(m, 1e9, 1);
      const fell = run(inst, 3), got = run(inst, 3);
      check(`an outpost (${post.name}) is a walled yard: ${walls.length} runs of wall, a gate ${gates.length} cells wide and no other way in — a watchtower, a console and a cooler stand in it, the rest is open; a garrison holds it (${woke.join(', ')}) — and its cache is sealed while the garrison stands, open once it has fallen`,
        ring.length === post.half * 8 && gates.length === 3 && gates.every((c) => Math.abs((c % N) - post.i - gi * post.half) + Math.abs(Math.floor(c / N) - post.j - gj * post.half) <= 1) && yard.filter((c) => g.type[c] !== LAND).length === 11 && through.length > 3 && through.some((c) => gates.includes(c))
        && walls.length >= 8 && walls.every((w) => w.h > 2 && w.h < 6) && !!cache && cache.sealed === 1 && held && !!camp && woke.includes('sentry') && woke.length >= 4 && inYard
        && shut.some((e) => e.e === 'sealed' && e.chest === z.chests.indexOf(cache)) && !shut.some((e) => e.e === 'chest') && !was && [...fell, ...got].some((e) => e.e === 'chest' && e.chest === z.chests.indexOf(cache)) && [...fell, ...got].filter((e) => e.e === 'drop').length >= 2,
        { ring: ring.length, gates: gates.length, through: through.length, walls: walls.length, held, woke, inYard, shut: shut.map((e) => e.e), after: [...fell, ...got].map((e) => e.e) });
    }
    // a beacon: five steps one hops up by their shelves, lit by who stands at its top — kept, and worth something once
    {
      const { T, z, g } = all[0], tower = z.sites.find((o) => o.kind === 'beacon'), land = landOf(T, z, 'ash'), N = z.N, top = z.chests.find((c) => c.site === tower.id), ti = z.chests.indexOf(top);
      // (how high its cells stand: five steps, and between two of them a shelf half a step up)
      const c0 = tower.j * N + tower.i, heights = new Set();
      for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) heights.add(Math.round(z.lift[(c0 + dj * N + di) * 4] * 10) / 10);
      const lifts = [...heights].sort((a, b) => a - b);
      const inst = new Instance({ ground: g, seed: 51, territory: land });
      inst.camps.splice(0);
      const h = inst.join(1, { level: 2, x: tower.gate.x, y: g.heightAt(tower.gate.x, tower.gate.z, 0), z: tower.gate.z }), xp0 = h.xp;
      const foot = run(inst, 3), crawler = inst.spawn('spider', tower.gate.x, tower.gate.z, {});
      const up = g.path(g.cellAt(tower.gate.x, tower.gate.z), c0, 20000);
      // (the step below its top is not its top; any place on its top is — its edge as well as its middle)
      inst.move(1, top.x + z.cell * 2, g.heightAt(top.x + z.cell * 2, top.z, 99), top.z);
      const below = run(inst, 3);
      inst.move(1, top.x + 3.3, top.y, top.z - 3.3);
      const lit = run(inst, 3), kept = inst.character(1);
      inst.move(1, top.x + 30, 0, top.z); run(inst, 2); inst.move(1, top.x + 0.5, top.y, top.z);
      const twice = run(inst, 3);
      const next = new Instance({ ground: g, seed: 52, territory: land }), h2 = next.join(1, { ...kept, lit: [...kept.lit, 'ash:99x', 7], x: top.x + 0.5, y: top.y, z: top.z });
      next.camps.splice(0);
      const later = run(next, 3);
      check(`a beacon (${tower.name}) is a tower of five steps, ${tower.top} m in all, one hops up by their shelves (${lifts.join(', ')} m), going round it — no machine follows; who stands on its top — anywhere on it, not on the step below — lights it: experience, a component, and it is kept — lit for good, worth something once`,
        lifts.join() === '0,0.8,1.6,2.4,3.2,4,4.8,5.6,6.4,7.2,8' && Math.abs(z.lift[c0 * 4] - 8) < 1e-5 && Math.abs(tower.top - 8) < 1e-5 && top.kind === 'beacon' && top.needs === 2 && z.reach[c0] === 2 && up === null && !!crawler
        && !foot.some((e) => e.e === 'beacon') && !below.some((e) => e.e === 'beacon') && Math.abs(g.heightAt(top.x + z.cell * 2, top.z, 99) - top.y + 1.6) < 1e-5 && lit.some((e) => e.e === 'beacon' && e.first === 1 && e.site === tower.id && e.chest === ti) && lit.filter((e) => e.e === 'drop').length === 1 && lit.some((e) => e.e === 'xp') && h.xp + (h.level - 2) * 1e6 > xp0
        && kept.lit.join() === `ash:${tower.id}` && !twice.some((e) => e.e === 'beacon') && h2.lit.join() === `ash:${tower.id}` && next.chests[ti].open && !later.some((e) => e.e === 'beacon' || e.e === 'drop'),
        { lifts, needs: top.needs, up: up && up.length, lit: lit.map((e) => e.e), kept: kept.lit, twice: twice.map((e) => e.e), h2: h2.lit, later: later.map((e) => e.e) });
    }
    // a survivor in its cage: its guards hold it; freed by who opens the cage once they have fallen — kept, and thanked for once
    {
      const { T, z, g } = all[0], cage = z.sites.find((o) => o.kind === 'cage'), find = z.chests.find((c) => c.site === cage.id), fi = z.chests.indexOf(find), land = landOf(T, z, 'ash');
      const inst = new Instance({ ground: g, seed: 71, territory: land }), camp = inst.camps.find((c) => c.site === cage.id);
      const h = inst.join(1, { level: 2, x: find.x + 1, y: find.y, z: find.z });
      h.integrityMax = h.integrity = 1e6;
      const held = run(inst, 4), guards = inst.monsters.filter((m) => m.camp === camp.i);
      // (they fall — and what one of them leaves standing where it fell, or made, falls too)
      const fell = (I, c, log = []) => { for (let k = 0; k < 4; k++) { for (const m of I.monsters.filter((q) => !q.dead && q.camp === c.i)) I._hurt(m, 1e9, 1); run(I, 2, log); } return log; };
      const freed = run(inst, 4, fell(inst, camp)), kept = inst.character(1);
      const next = new Instance({ ground: g, seed: 72, territory: land }), h2 = next.join(1, { ...kept, x: find.x + 1, y: find.y, z: find.z });
      h2.integrityMax = h2.integrity = 1e6;
      const camp2 = next.camps.find((c) => c.site === cage.id);
      run(next, 3);
      const later = run(next, 4, fell(next, camp2));
      check(`a survivor (${cage.name}) is held in a cage, with machines to guard it (${guards.length}): the cage does not open while they stand; once they have fallen, who comes to it sets the survivor free — experience, components, and it is kept: freed for good, thanked once`,
        find.kind === 'survivor' && find.sealed === 1 && guards.length >= 2 && held.some((e) => e.e === 'sealed' && e.chest === fi) && !held.some((e) => e.e === 'freed')
        && freed.some((e) => e.e === 'freed' && e.first === 1 && e.site === cage.id) && freed.filter((e) => e.e === 'drop' && e.who === 1).length >= 2 && kept.rescued.join() === `ash:${cage.id}`
        && h2.rescued.join() === `ash:${cage.id}` && next.chests[fi].open && !later.some((e) => e.e === 'freed'), { guards: guards.length, held: held.map((e) => e.e), freed: freed.map((e) => e.e), kept: kept.rescued, later: later.map((e) => e.e) });
    }
    // a root of the corruption: a machine that stands at its place, a pack round it; destroyed, the Guardian is the weaker — the one to come, and the one that stands
    {
      const { T, z, g } = all[0], root = z.sites.find((o) => o.kind === 'node'), land = landOf(T, z, 'ash'), W = TUNING.node;
      const inst = new Instance({ ground: g, seed: 81, territory: land }), camp = inst.camps.find((c) => c.site === root.id), guard = inst.camps.find((c) => c.boss);
      const h = inst.join(1, { level: 3, x: root.gate.x, y: g.heightAt(root.gate.x, root.gate.z, 0), z: root.gate.z });
      h.integrityMax = h.integrity = 1e6;
      run(inst, 3);
      const pack = inst.monsters.filter((m) => m.camp === camp.i), node = pack.find((m) => m.def.node), at = [node.x, node.z];
      inst._push(node, node.x + 1, node.z, 40); run(inst, 20);
      const brood = inst.monsters.filter((m) => m.maker === node.id).length;
      inst._hurt(node, 1e9, 1);
      const fell = run(inst, 2);
      // (the Guardian wakes after: it comes with less health; another, on a visit where no root fell, comes whole)
      inst.move(1, guard.x + 8, g.heightAt(guard.x + 8, guard.z, 0), guard.z); run(inst, 3);
      const boss = inst.monsters.find((m) => m.def.boss);
      const whole = new Instance({ ground: g, seed: 82, territory: land }), w = whole.join(1, { level: 3, x: guard.x + 8, y: 0, z: guard.z });
      whole.move(1, guard.x + 8, g.heightAt(guard.x + 8, guard.z, 0), guard.z); run(whole, 3);
      const boss2 = whole.monsters.find((m) => m.def.boss);
      // (…and one that already stands loses it at once)
      const camp2 = whole.camps.find((c) => c.site === root.id), node2 = whole.spawn('node', camp2.x, camp2.z, { level: 2, camp: camp2.i });
      boss2.hp = boss2.hpMax; whole._hurt(node2, 1e9, 1);
      check(`a root of the corruption (${root.name}) is a machine that stands at its place, a pack round it (${pack.length - 1}), making Skitters (${brood}); destroyed, the land's Guardian has ${Math.round(W.weak * 100)} % less health — the one that wakes afterwards (${boss?.hpMax} for ${boss2?.hpFull}) and the one that already stands`,
        !!node && node.def.fixed && pack.length >= 3 && node.x === at[0] && node.z === at[1] && brood >= 2 && fell.some((e) => e.e === 'node' && Math.abs(e.weak - W.weak) < 1e-9) && inst.monsters.every((m) => m.dead || m.maker !== node.id)
        && !!boss && !!boss2 && boss.hpMax === Math.round(boss2.hpFull * (1 - W.weak)) && boss.hp === boss.hpMax && boss2.hpMax === Math.round(boss2.hpFull * (1 - W.weak)) && boss2.hp === boss2.hpMax && W.most >= W.weak * 2,
        { pack: pack.map((m) => m.fam), brood, fell: fell.map((e) => e.e), boss: boss && [boss.hp, boss.hpMax], boss2: boss2 && [boss2.hp, boss2.hpMax, boss2.hpFull] });
    }
    // a ruin: what is left of walls, a cache among them one walks to
    {
      const { T, z, g } = all[0], ruin = z.sites.find((o) => o.kind === 'ruin'), cache = z.chests.find((c) => c.site === ruin.id), walls = z.houses.filter((h) => h.wall && Math.abs(h.x - ruin.x) <= ruin.span + 2 && Math.abs(h.z - ruin.z) <= ruin.span + 2);
      const inst = new Instance({ ground: g, seed: 61, territory: landOf(T, z, 'ash') });
      inst.camps.splice(0);
      inst.join(1, { x: cache.x + 1, y: cache.y, z: cache.z });
      const got = run(inst, 3);
      check(`a ruin (${ruin.name}) is what is left of walls (${walls.length} runs, from ${Math.min(...walls.map((w) => w.h)).toFixed(1)} to ${Math.max(...walls.map((w) => w.h)).toFixed(1)} m) with a cache among them: one walks in, and it opens`,
        walls.length >= 4 && new Set(walls.map((w) => w.h.toFixed(1))).size >= 3 && !!cache && !cache.sealed && cache.needs === 1 && g.kindAt(cache.x, cache.z) === LAND && got.some((e) => e.e === 'chest') && got.filter((e) => e.e === 'drop').length === 2, { walls: walls.length, got: got.map((e) => e.e) });
    }
    // a camp of survivors: not far from the way in, nothing of the machines' within sight of its fire — and by that
    // fire a hero is whole again in a few seconds, unless something has just hurt it
    {
      const camps = all.map(({ k, T, z, g }) => {
        const o = z.sites.find((q) => q.kind === 'camp'), land = landOf(T, z, k);
        const quiet = [81, 82, 83].every((seed) => new Instance({ ground: g, seed, territory: land }).camps.every((c) => c.boss || Math.hypot(c.x - o.x, c.z - o.z) >= o.r + TUNING.monster.wake));
        return { k, name: o.name, far: Math.round(Math.hypot(o.x - z.entry.x, o.z - z.entry.z)), quiet, walked: o.needs === 1 };
      });
      const { T, z, g } = all[0], o = z.sites.find((q) => q.kind === 'camp'), R = TUNING.rest;
      const inst = new Instance({ ground: g, seed: 84, territory: landOf(T, z, 'ash') });
      const h = inst.join(1, { level: 5, x: o.x + 2, y: g.heightAt(o.x + 2, o.z, 0), z: o.z });
      run(inst, 2);
      // (hurt a moment ago: nothing mends yet — then it does)
      inst._harm(h, h.integrityMax * 0.8 + h.shieldMax, 0);
      h.energy = 0;
      const low = h.integrity, soon = run(inst, Math.round((R.calm - 1) / inst.dt)), still = h.integrity;
      const rested = run(inst, Math.round(6 / inst.dt)), whole = h.integrity === h.integrityMax && h.shield === h.shieldMax && h.energy === h.energyMax, woke = inst.monsters.length;
      // (away from the fire: nothing of the kind)
      inst._harm(h, h.integrityMax * 0.5 + h.shieldMax, 0);
      const half = h.integrity;
      inst.move(1, o.x + R.reach + 8, g.heightAt(o.x + R.reach + 8, o.z, 0), o.z);
      const left = run(inst, Math.round(8 / inst.dt));
      check(`every land has a camp of survivors (${camps.map((c) => `${c.name}, ${c.far} m from the way in`).join('; ')}) one walks to, and no camp of the machines within sight of its fire; by the fire a hero is whole again in a few seconds — integrity, shield, energy — once ${R.calm} s have passed since the last blow, and not away from it`,
        camps.every((c) => c.quiet && c.walked && c.far > 50 && c.far < 150) && low < h.integrityMax * 0.25 && still === low && !soon.some((e) => e.e === 'rest' && e.on) && rested.some((e) => e.e === 'rest' && e.on === 1 && e.who === 1 && e.site === o.id) && whole && woke === 0
        && left.some((e) => e.e === 'rest' && e.on === 0) && h.integrity === half && half < h.integrityMax * 0.6, { camps, low, still, whole, woke, half, now: h.integrity, left: left.filter((e) => e.e === 'rest') });
    }
    // what dresses the places: a watchtower, a console and a cooler in the yard of each outpost, lamps, a console at
    // the foot of a beacon, crystals of the corruption round the root and in the ruins, a fire and a tent at the camp
    {
      const dressed = all.map(({ k, T, z, g }) => {
        const D = z.dress, n = (kind) => D.filter((t) => t.kind === kind).length, S = z.sites, of = (kind) => S.filter((o) => o.kind === kind).length;
        const at = D.every((t) => z.inside(t.x, t.z, 2) && S.some((o) => Math.abs(t.x - o.x) < o.span + 8 && Math.abs(t.z - o.z) < o.span + 8) && Math.abs(t.y - z.heightAt(t.x, t.z)) < 1e-9);
        const blocks = D.filter((t) => ['tower', 'console', 'cooler', 'tent', 'tank'].includes(t.kind)).every((t) => g.kindAt(t.x, t.z) !== LAND);
        return { k, n: D.length, towers: n('tower'), consoles: n('console'), coolers: n('cooler'), lamps: n('lamp'), crystals: n('crystal'), fires: n('fire'), tents: n('tent'), at, blocks,
          ok: n('tower') === of('outpost') && n('console') >= of('outpost') && n('console') <= of('outpost') + of('beacon') && n('cooler') === of('outpost') && n('lamp') >= 6 && n('crystal') >= 10 && n('fire') === 1 && n('tent') === 1 && at && blocks,
          same: JSON.stringify(makeZone(T.zone).dress) === JSON.stringify(D) };
      });
      check(`the places are dressed (${dressed.map((d) => `${d.k}: ${d.n} things`).join(', ')}): a watchtower, a console and a cooler in each outpost, lamps, crystals of the corruption round the root and in the ruins, a fire and a tent at the camp — each on the land, at its place, what is big on a cell that is nobody's; the same seed, the same things`,
        dressed.every((d) => d.ok && d.same), dressed);
    }
  }
  // ---- ten machines that fight each its own way (tables/monsters.js): alone with a hero on the open ice — and at
  // the foot of a table rock of the Ash Flats, the hero on top of it
  {
    const land = { ...F, box: z.box, entry: z.entry }, T = TUNING.hero;
    /** A machine of family `fam`, `far` m west of a hero that stands on the ice (nothing else on the land). */
    const arena = (fam, far = 14, opts = {}) => {
      const inst = new Instance({ ground: g, seed: 21, territory: land });
      inst.camps.splice(0);
      const hx = lake.x + far / 2 + 1, hz = lake.z, h = inst.join(1, { cls: 'pyro', level: 4, x: hx, y: g.heightAt(hx, hz, 12), z: hz });
      const m = inst.spawn(fam, hx - far, hz, { level: 4, ...opts });
      return { inst, h, m, A: m.def.attack, x0: m.x, z0: m.z, full: h.shield + h.integrity };
    };
    const lost = (a) => a.full - (a.h.shield + a.h.integrity), of = (log, e, id) => log.filter((ev) => ev.e === e && (id === undefined || ev.m === id));
    const NEW = ['sentry', 'bombard', 'fabricator', 'roller', 'ripper', 'crawler', 'stinger', 'pouncer', 'mender', 'thumper'];
    const kinds = new Set(['bite', 'shot', 'slam', 'blast', 'mortar', 'charge', 'leap', 'beam', 'mend', 'spawn']);
    check(`ten more families (${NEW.map((k) => MONSTERS[k]?.name).join(', ')}): each has a way to fight the rules know, a body of its own, and a land — every land has four of them or more, and none has them all`,
      NEW.every((k) => MONSTERS[k] && kinds.has(MONSTERS[k].attack.kind) && MONSTERS[k].shape === k && !MONSTERS[k].boss && keys.some((t) => TERRITORIES[t].packs.some(([, pack]) => pack.some(([fam]) => fam === k))))
      && keys.every((t) => { const n = NEW.filter((k) => TERRITORIES[t].packs.some(([, pack]) => pack.some(([fam]) => fam === k))).length; return n >= 4 && n < NEW.length; })
      && new Set(Object.values(MONSTERS).filter((d) => !d.boss).map((d) => d.attack.kind)).size >= 9,
      keys.map((t) => [t, NEW.filter((k) => TERRITORIES[t].packs.some(([, pack]) => pack.some(([fam]) => fam === k))).join()]));

    // the Sentry: it stands, and shoots fast from its gun's height
    {
      const a = arena('sentry'), log = run(a.inst, 60), shots = of(log, 'shot', a.m.id);
      a.inst._push(a.m, a.m.x + 1, a.m.z, 40);
      run(a.inst, 5);
      check(`the Sentry stands where it was put — nothing moves it — and shoots fast (${shots.length} shots in six seconds), from the height of its gun`,
        a.m.def.fixed && a.m.x === a.x0 && a.m.z === a.z0 && shots.length >= 5 && lost(a) > 0 && shots.every((s) => Math.abs(s.y - (a.m.y + a.m.height * a.A.from)) < 1e-6), { shots: shots.length, lost: lost(a), at: [a.m.x - a.x0, a.m.z - a.z0] });
    }
    // the Bombard: shells over anything, rings where they come down — who has left them is not struck
    {
      const a = arena('bombard', 24);
      const log = [];
      while (!of(log, 'lob').length && a.inst.t < 12) run(a.inst, 1, log);
      const lobs = of(log, 'lob', a.m.id), t0 = a.inst.t;
      a.inst.move(1, a.h.x + 14, g.heightAt(a.h.x + 14, a.h.z, a.h.y), a.h.z); // (the hero runs out of the rings)
      const away = run(a.inst, 24), struck = of(away, 'hurt').length, fell = of(away, 'slam').length;
      const stay = run(a.inst, 70), later = of(stay, 'hurt').length; // (and stands still for the next volley)
      check(`the Bombard throws its shells high over whatever is in the way: ${lobs.length} rings say where they will come down ${a.A.delay} s later — who has left them by then is not struck (${fell} bursts, ${struck} hits), who stands still is (${later})`,
        a.m.def.fixed && lobs.length === a.A.n && lobs.every((l) => l.r === a.A.radius && l.t >= a.A.delay && Math.hypot(l.x - (a.h.x - 14), l.z - a.h.z) <= a.A.scatter + 1e-6) && lobs[0].t === a.A.delay && Math.hypot(lobs[0].x - (a.h.x - 14), lobs[0].z - a.h.z) < 1e-6
        && fell === a.A.n && struck === 0 && later >= 1 && a.m.x === a.x0, { lobs, t0, struck, fell, later });
    }
    // the Fabricator: it makes Skitters, never more than so many; they are its own
    {
      const a = arena('fabricator', 16);
      a.h.integrityMax = a.h.integrity = 1e6; // (it is bitten for thirty seconds)
      const log = run(a.inst, 300);
      const brood = () => a.inst.monsters.filter((o) => !o.dead && o.maker === a.m.id), made = of(log, 'spawn').filter((ev) => ev.m.fam === a.A.family).length, most = brood().length, small = brood().every((o) => o.size < 1 && o.mods.length === 0);
      const before = of(log, 'xp').length;
      a.inst._hurt(brood()[0], 1e9, 1);
      const one = a.inst.drain();
      a.inst._hurt(a.m, 1e9, 1);
      const end = a.inst.drain();
      check(`the Fabricator stands and makes Skitters — smaller, plain — for as long as it stands: ${made} in thirty seconds, never more than ${a.A.most} at a time; they are its own: one that falls leaves nothing, and all of them fall with it`,
        a.m.def.fixed && made >= a.A.most && most === a.A.most && small && before === 0 && of(one, 'die').length === 1 && !of(one, 'xp').length && !of(one, 'drop').length
        && of(end, 'die').length === a.A.most && of(end, 'xp').length === 1 && a.inst.monsters.every((o) => o.dead), { made, most, small, one: one.map((ev) => ev.e), end: end.map((ev) => ev.e) });
    }
    // the Roller: it comes, a ring says it is about to burst, it bursts — and leaves nothing; brought down first, it does
    {
      const a = arena('roller'), log = run(a.inst, 60), wind = of(log, 'wind', a.m.id)[0], slam = of(log, 'slam', a.m.id)[0];
      const b = arena('roller');
      run(b.inst, 5);
      b.inst._hurt(b.m, 1e9, 1);
      const shot = b.inst.drain();
      check(`the Roller rolls at who it hunts and bursts: a ring ${wind?.r} m wide says so ${a.A.windup} s before; it is no more, and leaves nothing — brought down before, it is worth its experience`,
        !!wind && wind.r === a.A.radius && !!slam && slam.r === a.A.radius && a.m.dead && of(log, 'die', a.m.id).length === 1 && lost(a) > 0 && !of(log, 'xp').length && !of(log, 'drop').length && of(shot, 'xp').length === 1, { wind, slam, lost: lost(a), log: log.map((ev) => ev.e).join() });
    }
    // the Ripper: a lane says where it will go; it strikes once who is in it; who steps out is not struck; a rock stops it short and dazes it
    {
      const a = arena('ripper'), log = [];
      while (!of(log, 'wind').length && a.inst.t < 12) run(a.inst, 1, log);
      const lane = of(log, 'wind', a.m.id)[0];
      while (!of(log, 'rush').length && a.inst.t < 14) run(a.inst, 1, log);
      let n0 = 0;
      while (a.m.state === STATE.rush && n0++ < 40) run(a.inst, 1, log);
      const hits = of(log, 'hurt').length, rushes = of(log, 'rush', a.m.id).length, ran = Math.hypot(a.m.x - lane.line[0], a.m.z - lane.line[1]);
      const b = arena('ripper'), log2 = [];
      while (!of(log2, 'wind').length && b.inst.t < 12) run(b.inst, 1, log2);
      b.inst.move(1, b.h.x, b.h.y, b.h.z + 5); // (a step aside, out of the lane)
      while (!of(log2, 'rush').length && b.inst.t < 14) run(b.inst, 1, log2);
      let n = 0;
      while (b.m.state === STATE.rush && n++ < 40) run(b.inst, 1, log2);
      // (a rock on the way: the hero between it and the blade)
      let rock = null;
      for (const r of z.rocks) {
        const hx = r.x - r.r - 3.5, mx = hx - 9;
        if (g.walks(mx, r.z, hx, r.z) && g.cellAt(r.x, r.z) >= 0 && !g.walkable(g.cellAt(r.x, r.z)) && Math.abs(g.heightAt(mx, r.z, 0) - g.heightAt(hx, r.z, 0)) < 1) { rock = { r, hx, mx }; break; }
      }
      const c = new Instance({ ground: g, seed: 22, territory: land });
      c.camps.splice(0);
      const ch = c.join(1, { cls: 'pyro', level: 4, x: rock.hx, y: g.heightAt(rock.hx, rock.r.z, 12), z: rock.r.z }), cm = c.spawn('ripper', rock.mx, rock.r.z, { level: 4 }), log3 = [];
      while (!of(log3, 'crash').length && c.t < 14) run(c, 1, log3);
      const crash = of(log3, 'crash', cm.id)[0], dazedAt = c.t, stopped = Math.hypot(cm.x - rock.r.x, cm.z - rock.r.z);
      let dazed = 0;
      while (cm.state === STATE.recover && dazed < 60) { run(c, 1); dazed++; }
      check(`the Ripper sets itself — a lane ${a.A.length} m long says where it will go — then goes: who stands in the lane is struck once (${hits} for ${rushes} run), who steps out of it is not (${of(log2, 'hurt').length}); a rock stops it short, and it is dazed for ${(dazed / 10).toFixed(1)} s`,
        !!lane && lane.w === a.A.width && Math.abs(Math.hypot(lane.line[2] - lane.line[0], lane.line[3] - lane.line[1]) - a.A.length) < 1e-6 && rushes === 1 && hits === 1 && ran > a.A.length - 0.5 && ran < a.A.length + 0.5
        && of(log2, 'rush').length === 1 && of(log2, 'hurt').length === 0 && !!crash && stopped < rock.r.r + 4 && Math.abs(dazed / 10 - a.A.dazed) < 0.25 && of(log3, 'hurt').length === 1,
        { lane, hits, rushes, ran, aside: of(log2, 'hurt').length, crash, dazed, dazedAt, stopped, rock: { x: rock.r.x, z: rock.r.z, r: rock.r.r, hx: rock.hx, mx: rock.mx }, hurt3: of(log3, 'hurt').length });
    }
    // the Crawler: plated in front — unless it is firing, or shocked —, slow to turn; its ray goes down a line it shows first
    {
      const a = arena('crawler', 16);
      run(a.inst, 3);
      const hit = (kind = '') => { a.m.hp = a.m.hpMax; a.inst._hurt(a.m, 100, 1, kind); return a.m.hpMax - a.m.hp; };
      a.m.state = STATE.chase; a.m.yaw = Math.atan2(a.h.x - a.m.x, a.h.z - a.m.z);
      const front = hit(), flagged = a.inst.drain().some((ev) => ev.e === 'hit' && ev.g === 1), fire = hit('burn');
      a.m.state = STATE.windup; const firing = hit();
      a.m.state = STATE.chase; a.m.shockUntil = a.inst.t + 1; const shocked = hit(); a.m.shockUntil = 0;
      a.m.yaw += Math.PI; const behind = hit(); a.m.yaw -= Math.PI;
      // (the hero is suddenly behind it: it comes round only so fast)
      a.inst.drain();
      a.inst.move(1, a.m.x - 8, a.h.y, a.m.z);
      const y0 = a.m.yaw;
      run(a.inst, 1);
      const turned = Math.abs(Math.atan2(Math.sin(a.m.yaw - y0), Math.cos(a.m.yaw - y0)));
      let steps = 0;
      while (Math.abs(Math.atan2(Math.sin(a.m.yaw - (y0 + Math.PI)), Math.cos(a.m.yaw - (y0 + Math.PI)))) > 0.3 && steps < 80) { run(a.inst, 1); steps++; }
      // its ray
      const b = arena('crawler', 16), log = [];
      while (!of(log, 'wind').length && b.inst.t < 12) run(b.inst, 1, log);
      const lane = of(log, 'wind', b.m.id)[0];
      run(b.inst, 16, log);
      const c = arena('crawler', 16), log2 = [];
      while (!of(log2, 'wind').length && c.inst.t < 12) run(c.inst, 1, log2);
      c.inst.move(1, c.h.x, c.h.y, c.h.z + 4);
      run(c.inst, 16, log2);
      check(`the Crawler is plated in front: of a hundred, ${front} get through from there — all of it from behind (${behind}), while it fires (${firing}), when it is shocked (${shocked}), and fire burns on (${fire}); it is slow to turn (${(steps / 10).toFixed(1)} s to face about); its gun draws a line ${b.A.range} m long, then fires down it: who stayed is struck, who stepped out is not`,
        front === Math.round(100 * a.m.def.guard.takes) && flagged && behind === 100 && firing === 100 && fire === 100 && shocked === Math.round(100 * TUNING.shock.times)
        && turned <= a.m.def.turn * 0.1 + 1e-6 && turned > 0.05 && steps >= Math.floor(Math.PI / a.m.def.turn * 10) - 4 && steps < 80
        && !!lane && lane.w === b.A.width && of(log, 'ray', b.m.id).length === 1 && of(log, 'hurt').length === 1 && of(log2, 'ray', c.m.id).length === 1 && of(log2, 'hurt').length === 0, { front, behind, firing, fire, shocked, turned, steps, lane });
    }
    // the Mender: it fights nobody, keeps away, and gives the worst hurt machine near it some of its health back
    {
      const a = arena('mender'), hurt = a.inst.spawn('golem', a.m.x + 3, a.m.z + 3, { level: 4 }), whole = a.inst.spawn('spider', a.m.x + 3, a.m.z - 3, { level: 4 });
      hurt.hp = Math.round(hurt.hpMax * 0.2); hurt.target = whole.target = 0; hurt.def = { ...hurt.def, aggro: 0 }; whole.def = { ...whole.def, aggro: 0 };
      const log = run(a.inst, 70), mends = of(log, 'mend', a.m.id), apart = Math.hypot(a.m.x - a.h.x, a.m.z - a.h.z);
      const alone = arena('mender'), log2 = run(alone.inst, 80);
      check(`the Mender fights nobody (a hero alone with it loses nothing) and keeps away (${apart.toFixed(0)} m); it mends the worst hurt machine near it: ${mends.length} times in seven seconds, ${Math.round(a.A.heal * 100)} % of its health each`,
        a.m.fly > 0 && mends.length >= 2 && mends.every((ev) => ev.to === hurt.id) && mends[0].n === Math.round(hurt.hpMax * a.A.heal) && hurt.hp > hurt.hpMax * 0.7 && apart >= a.A.min - 3 && lost(alone) === 0 && !of(log2, 'mend').length && !of(log2, 'hurt').length, { mends, hp: [hurt.hp, hurt.hpMax], apart });
    }
    // on a table rock of the Ash Flats, where a walker cannot come: the Stinger flies up, the Pouncer leaps up; the
    // Thumper — it only hops — and the Skitter give up, whole again; the Ripper too, its lane stopped short by the wall
    {
      const Z = zones[0], G = Z.ground, ash = { ...TERRITORIES.ash, box: Z.box, entry: Z.entry };
      // (a height that wants the Spring Legs: the hero by its rim — and, at its foot, ground one walks to, in sight)
      const liftAt = (x, q) => { const cell = G.cellAt(x, q); return cell >= 0 ? Z.lift[cell * 4] : -1; };
      let spot = null;
      for (const c of Z.chests.filter((q) => q.kind === 'chest' && q.needs === 3)) {
        const top = liftAt(c.x, c.z);
        for (let k = 0; k < 16 && !spot; k++) {
          const ux = Math.cos((k / 16) * Math.PI * 2), uz = Math.sin((k / 16) * Math.PI * 2);
          let rim = 0;
          while (rim < 44 && liftAt(c.x + ux * (rim + 0.5), c.z + uz * (rim + 0.5)) > top - 0.1) rim += 0.5; // (how far the top goes that way)
          const hx = c.x + ux * (rim - 1.5), hz = c.z + uz * (rim - 1.5), hy = G.heightAt(hx, hz, -99);
          for (let d = rim + 1.5; d <= rim + 7 && !spot; d += 0.5) {
            const x = c.x + ux * d, q = c.z + uz * d, cell = G.cellAt(x, q), y = G.heightAt(x, q, -99);
            if (rim >= 2 && cell >= 0 && G.walkable(cell) && Z.reach[cell] === 1 && liftAt(x, q) < 0.1 && hy - y > 3.5 && G.walkable(G.cellAt(hx, hz)) && G.sees(x, y + 0.45, q, hx, hy + T.chest, hz)) spot = { c: { x: hx, y: hy, z: hz }, x, z: q };
          }
        }
        if (spot) break;
      }
      const up = (fam, steps = 100) => {
        const inst = new Instance({ ground: G, seed: 23, territory: ash });
        inst.camps.splice(0);
        const h = inst.join(1, { cls: 'pyro', level: 4, x: spot.c.x, y: spot.c.y, z: spot.c.z }), m = inst.spawn(fam, spot.x, spot.z, { level: 4 }), full = h.shield + h.integrity;
        const log = [], y0 = G.heightAt(spot.x, spot.z, 0);
        let rose = 0;
        for (let k = 0; k < steps; k++) { run(inst, 1, log); rose = Math.max(rose, m.y - y0); }
        return { hurt: of(log, 'hurt').length, calm: of(log, 'calm', m.id).length, rose, whole: m.hp === m.hpMax, lost: full - (h.shield + h.integrity), near: Math.hypot(m.x - h.x, m.z - h.z), crash: of(log, 'crash').length };
      };
      const st = up('stinger'), po = up('pouncer'), th = up('thumper'), sk = up('spider'), ri = up('ripper', 140);
      check(`on a table rock a walker cannot climb (${(spot.c.y - G.heightAt(spot.x, spot.z, 0)).toFixed(1)} m up): the Stinger flies up and stings (${st.hurt}), the Pouncer leaps up and strikes (${po.hurt}); the Thumper only hops: like the Skitter it gives up and is whole again — and so does the Ripper, its lane stopped short by the wall (${ri.crash} times)`,
        !!spot && st.hurt >= 3 && st.rose > 4 && po.hurt >= 1 && po.rose > 4 && th.hurt === 0 && th.calm >= 1 && th.whole && sk.hurt === 0 && sk.calm >= 1 && ri.hurt === 0 && ri.calm >= 1 && ri.crash >= 2 && ri.whole, { st, po, th, sk, ri });
    }
    // the Pouncer and the Thumper on open ground: where they come down is told, and how they get there
    {
      const a = arena('pouncer', 12), log = [];
      while (!of(log, 'leap').length && a.inst.t < 12) run(a.inst, 1, log);
      const ring = of(log, 'wind', a.m.id).pop(), at = { x: a.h.x, z: a.h.z };
      let top = 0, n = 0;
      while (a.m.state === STATE.rush && n++ < 30) { run(a.inst, 1, log); top = Math.max(top, a.m.y - g.heightAt(a.m.x, a.m.z, a.m.y)); }
      const slam = of(log, 'slam', a.m.id)[0];
      const b = arena('thumper', 24), log2 = run(b.inst, 100), hops = of(log2, 'wind', b.m.id), from = [b.x0, b.z0];
      const lens = hops.map((w) => { const l = Math.hypot(w.x - from[0], w.z - from[1]); from[0] = w.x; from[1] = w.z; return l; });
      check(`the Pouncer leaps: a ring says where it will come down — where its target stood —, it is ${top.toFixed(1)} m up on the way and strikes all round as it lands; the Thumper only gets about by hops of ${b.A.hop} m at the most (${lens.map((l) => l.toFixed(1)).join(', ')}), each landing with a blow`,
        !!ring && ring.r === a.A.radius && Math.hypot(ring.x - at.x, ring.z - at.z) < 1e-6 && Math.abs(top - a.A.high) < 0.4 && !!slam && Math.hypot(slam.x - at.x, slam.z - at.z) < 1e-6 && lost(a) > 0
        && hops.length >= 4 && lens.every((l) => l <= b.A.hop + 0.3) && lens[0] > b.A.hop - 1e-6 && of(log2, 'slam', b.m.id).length >= 3 && lost(b) > 0, { ring, top, slam, lens, lost: [lost(a), lost(b)] });
    }
  }
  // from a land to another: the hero as it is, the machines of the land it comes to
  const A = { ...ASH, box: zones[0].box, entry: zones[0].entry }, B = { ...F, box: z.box, entry: z.entry };
  const here = new Instance({ ground: zones[0].ground, seed: 5, territory: A }), h = here.join(1, { cls: 'storm', level: 4, xp: 77, x: A.entry.x, y: A.entry.y, z: A.entry.z });
  h.bag.push(rollItem(rngOf(9), 3, 0, 1)); h.cores.push('ember'); h.integrity = 3;
  const there = new Instance({ ground: g, seed: 6, territory: B }), h2 = there.join(1, { ...here.character(1), x: B.entry.x, y: B.entry.y, z: B.entry.z });
  const camp = there.camps.filter((c) => !c.boss)[0];
  there.move(1, camp.x + 10, g.heightAt(camp.x + 10, camp.z, B.entry.y), camp.z);
  run(there, 3);
  const levels = there.monsters.map((m) => m.level), guard = there.camps.find((c) => c.boss);
  there.move(1, guard.x + 8, g.heightAt(guard.x + 8, guard.z, B.entry.y), guard.z);
  run(there, 3);
  const its = there.monsters.find((m) => m.def.boss);
  check(`a hero that goes from a land to another comes as it is — its class, its level, what it carries, its cores —, whole; the machines there are that land's own (level ${Math.min(...levels)} to ${Math.max(...levels)}), and its Guardian (${its?.def.name})`,
    h2.cls === 'storm' && h2.level === 4 && Math.round(h2.xp) === 77 && h2.bag.length === 1 && h2.cores.join() === 'ember' && h2.integrity === h2.integrityMax && there._town(B.entry.x, B.entry.z)
    && levels.length >= 2 && levels.every((l) => l >= F.level[0] - 1 && l <= F.level[1]) && its?.fam === F.boss.family && its.level === F.boss.level && its.fam !== ASH.boss.family, { levels, its: its?.fam });
}
const aimAt = (h, m, T = TUNING) => ({ dx: m.x - h.x, dy: m.y + m.height * 0.5 - (h.y + T.hero.chest), dz: m.z - h.z });

// ---- a pack wakes, comes, hurts
{
  const inst = make(7), camp = inst.camps[0];
  const h = inst.join(1, { x: camp.x + 60, y: 0, z: camp.z });
  run(inst, 5);
  check('far from every camp nothing is awake', inst.monsters.length === 0);
  inst.move(1, camp.x + 12, ground.heightAt(camp.x + 12, camp.z, 0), camp.z);
  const log = run(inst, 2), born = log.filter((e) => e.e === 'spawn');
  check(`a hero comes near: the camp wakes (${born.length} machines)`, born.length >= 2 && inst.monsters.length === born.length && born.every((e) => e.m.hp === e.m.hpMax && MONSTERS[e.m.fam]));
  const pack = inst.monsters.filter((m) => m.camp === camp.i); // (a camp next door may have woken too)
  const before = pack.map((m) => Math.hypot(m.x - h.x, m.z - h.z));
  const more = run(inst, 60);
  const after = pack.map((m) => Math.hypot(m.x - h.x, m.z - h.z));
  check('the machines of the pack come at it', pack.length >= 2 && pack.every((m) => m.target === 1) && after.reduce((s, d) => s + d, 0) < before.reduce((s, d) => s + d, 0) - 3, { before, after });
  const hurt = more.filter((e) => e.e === 'hurt' && e.who === 1);
  check(`…and hurt it: its shield first (${hurt.length} blows)`, hurt.length > 0 && hurt[0].s === hurt[0].n && h.shield < h.shieldMax && (h.shield > 0 ? h.integrity === h.integrityMax : true), { hurt: hurt.slice(0, 3), shield: h.shield, integrity: h.integrity });
  check('a blow is announced before it lands (the wind-up)', more.findIndex((e) => e.e === 'wind') >= 0 && more.findIndex((e) => e.e === 'wind') < more.findIndex((e) => e.e === 'hurt'));
  // out of reach, left alone: the shield comes back, integrity does not
  const lost = h.integrityMax - h.integrity;
  inst.move(1, camp.x + 300, 0, camp.z);
  run(inst, 220);
  check('left alone, the shield comes back — integrity does not', h.shield === h.shieldMax && h.integrityMax - h.integrity === lost, { shield: h.shield, lost });
  check('…and the machines, their target lost, have let go and walked back, whole', inst.monsters.every((m) => m.target === 0 && m.hp === m.hpMax && Math.hypot(m.x - m.homeX, m.z - m.homeZ) < 3), inst.monsters.map((m) => [m.state, Math.round(Math.hypot(m.x - m.homeX, m.z - m.homeZ))]));
}

// ---- the town is safe
{
  const inst = make(7), box = WEST.box, edge = TUNING.monster.edge;
  // the camp nearest the eastern edge of the territory (the town is east of it)
  const camp = [...inst.camps].sort((a, b) => b.x - a.x)[0];
  const h = inst.join(1, { x: camp.x - 6, y: ground.heightAt(camp.x - 6, camp.z, 0), z: camp.z });
  run(inst, 3);
  const pack = inst.monsters.filter((m) => m.camp === camp.i);
  // the hero runs east, into the town, the pack behind it
  let out = 0, x = h.x;
  for (let i = 0; i < 200; i++) {
    x = Math.min(box[2] + 60, x + 0.82);
    inst.move(1, x, ground.heightAt(x, camp.z, h.y), camp.z);
    inst.step(); inst.drain();
    for (const m of pack) if (!m.dead && m.x > box[2] + edge + 2.5) out++;
  }
  check('a hero runs into the town, a pack behind it: no machine follows further than the edge of its territory', pack.length >= 2 && out === 0 && pack.every((m) => m.dead || m.target === 0), { out, at: pack.map((m) => Math.round(m.x)), edge: box[2] });
  inst.move(1, box[2] + edge + 4, ground.heightAt(box[2] + edge + 4, camp.z, 0), camp.z);
  run(inst, 40);
  check('…and nothing wakes for somebody who stands in the town, however near', inst.monsters.every((m) => m.target === 0), inst.monsters.map((m) => m.target));
  // a machine that shoots from afar: it need not leave its territory to reach who has left it — it lets go all the same
  const far = make(7), z = camp.z, at = (x) => [x, ground.heightAt(x, z, 0), z];
  const hf = far.join(1, { x: box[2] - 2, y: at(box[2] - 2)[1], z });
  far.camps.splice(0); // (this is about one machine: the camps are put away)
  const drone = far.spawn('drone', box[2] - 14, z, {});
  run(far, 12);
  const hunted = drone.target === 1;
  far.move(1, ...at(box[2] + edge - 1)); // (the last steps of the territory: its edge and `edge` m round it)
  run(far, 12);
  const still = drone.target === 1;
  far.move(1, ...at(box[2] + edge + 1));
  const log = run(far, 6);
  check('a machine that shoots hunts a hero to the last step of its territory, and lets go the moment the hero is in the town — though still within its reach', hunted && still && drone.target === 0 && log.some((e) => e.e === 'calm' && e.m === drone.id) && Math.hypot(hf.x - drone.x, hf.z - drone.z) < drone.def.attack.range,
    { hunted, still, target: drone.target, apart: Math.hypot(hf.x - drone.x, hf.z - drone.z) });
}

// ---- powers
{
  const inst = new Instance({ ground, seed: 3 }), x = -200, z = -40, y = ground.heightAt(x, z, 0);
  const h = inst.join(1, { x, y, z });
  const m = inst.spawn('spider', x + 14, z, { level: 1 });
  inst.drain();
  // a dart
  const r = inst.cast(1, 0, aimAt(h, m));
  const log = run(inst, 6), hit = log.find((e) => e.e === 'hit' && e.m === m.id);
  check('a dart hits what it is aimed at', r.ok && !!hit && hit.n >= 10 && hit.n <= Math.ceil(14 * TUNING.hero.critTimes * TUNING.hero.highTimes) && m.hp === m.hpMax - hit.n, { r, hit });
  check('…the page is told where it left from and where it ended', log.some((e) => e.e === 'pop' && e.m === m.id) && inst.shots.length === 0);
  // the time of the gesture, cooldown, energy
  inst.cast(1, 0, aimAt(h, m));
  const hasty = inst.cast(1, 1, aimAt(h, m));
  check('a second power cast in the same breath is refused (the gesture takes a moment)', hasty.ok === false && hasty.why === 'busy' && inst.shots.length === 1, hasty);
  run(inst, 3);
  inst.cast(1, 1, aimAt(h, m));
  run(inst, 3);
  const again = inst.cast(1, 1, aimAt(h, m));
  check('a power still cooling is refused, and nothing happens', again.ok === false && again.why === 'cooldown', again);
  run(inst, 3);
  h.energy = 3;
  const poor = inst.cast(1, 2, aimAt(h, m));
  check('a power that costs more than what is left is refused', poor.ok === false && poor.why === 'energy' && h.energy === 3);
  const sixth = h.slots[5];
  h.slots[5] = null;
  check('an aim that is no direction is refused; so is a slot that wears nothing', inst.cast(1, 0, { dx: 0, dy: 0, dz: 0 }).why === 'aim' && inst.cast(1, 5, aimAt(h, m)).why === 'none' && inst.cast(1, 6, aimAt(h, m)).why === 'none' && inst.cast(9, 0, aimAt(h, m)).why === 'nobody');
  h.slots[5] = sixth;
  run(inst, 30);
  // a blast: two machines side by side, one aimed at
  const put = (fam, px, pz, hp = 999) => { const o = inst.spawn(fam, px, pz, {}); o.hp = o.hpMax = hp; o.target = 0; o.next = 1e9; return o; };
  for (const o of inst.monsters) inst._hurt(o, 1e6, 0);
  run(inst, 1);
  const aimed = put('spider', x + 12, z), beside = put('spider', x + 12.5, z + 2.2), far = put('spider', x + 30, z + 40);
  h.energy = h.energyMax; h.ready.fill(0); h.busyUntil = 0;
  inst.drain();
  inst.cast(1, 1, aimAt(h, aimed));
  const boom = run(inst, 8);
  const hits = boom.filter((e) => e.e === 'hit' && e.k === 'fire');
  check('a fireball bursts: what is beside its target is hit too, what is far is not', hits.some((e) => e.m === aimed.id) && hits.some((e) => e.m === beside.id) && !hits.some((e) => e.m === far.id), hits);
  check('…and both are on fire', boom.filter((e) => e.e === 'lit').length === 2 && aimed.burnUntil > inst.t && beside.burnUntil > inst.t);
  const fire = run(inst, 45).filter((e) => e.e === 'hit' && e.k === 'burn');
  check(`fire goes on burning (${fire.length} bites), then goes out`, fire.length >= 6 && !(aimed.burnUntil > 0), fire.length);
  // a strike: after its delay, where it was pointed — no further than it reaches
  const inst2 = new Instance({ ground, seed: 4 }), h2 = inst2.join(1, { x, y, z }), t2 = inst2.spawn('spider', x + 20, z, {});
  t2.target = 0; inst2.drain();
  const cast = inst2.cast(1, 3, { dx: 1, dy: 0, dz: 0, px: t2.x, pz: t2.z });
  const first = run(inst2, 7), then = run(inst2, 4);
  check('a meteor falls after its delay, where it was pointed', cast.ok && !first.some((e) => e.e === 'boom') && then.some((e) => e.e === 'boom' && Math.hypot(e.x - (x + 20), e.z - z) < 0.01) && then.some((e) => e.e === 'hit' && e.m === t2.id), { first: first.map((e) => e.e), then: then.map((e) => e.e) });
  check('…and the ground goes on burning there', then.some((e) => e.e === 'zone') && inst2.zones.length === 1);
  h2.ready.fill(0); h2.energy = h2.energyMax; h2.busyUntil = 0;
  inst2.cast(1, 3, { dx: 1, dy: 0, dz: 0, px: x + 500, pz: z });
  const farCast = inst2.drain().find((e) => e.e === 'cast' && e.power === 'meteor');
  check('pointed further than it reaches, it falls at the end of its reach', !!farCast && Math.abs(Math.hypot(farCast.px - x, farCast.pz - z) - POWERS.meteor.range) < 0.01, farCast);
  // a wave: in front, not behind
  const inst3 = new Instance({ ground, seed: 5 }), h3 = inst3.join(1, { x, y, z });
  const front = inst3.spawn('spider', x + 6, z, {}), back = inst3.spawn('spider', x - 6, z, {});
  front.hp = front.hpMax = 999;
  inst3.drain();
  inst3.cast(1, 2, { dx: 1, dy: 0, dz: 0 });
  const wave = inst3.drain().filter((e) => e.e === 'hit');
  check('a wave of flame hits what is in front, not what is behind — and throws it back', wave.some((e) => e.m === front.id) && !wave.some((e) => e.m === back.id) && front.pushX > 2, wave);
  // combustion: what burns bursts
  h3.ready.fill(0); h3.energy = h3.energyMax; h3.busyUntil = 0;
  const lit0 = front.burnUntil > inst3.now;
  inst3.cast(1, 4, { dx: 1, dy: 0, dz: 0 });
  const burst = inst3.drain();
  check('combustion: a machine on fire bursts, harder for the fire it had left — and is no longer on fire', lit0 && burst.some((e) => e.e === 'boom') && burst.some((e) => e.e === 'hit' && e.m === front.id && e.n > 30) && !(front.burnUntil > 0), burst.filter((e) => e.e === 'hit'));
  // a dash
  const inst4 = new Instance({ ground, seed: 6 }), h4 = inst4.join(1, { x, y, z }), biter = inst4.spawn('spider', x + 1.2, z, {});
  biter.target = 1; biter.next = 0;
  let dodged = 0, taken = 0;
  for (let i = 0; i < 40; i++) {
    const evs = run(inst4, 1);
    if (evs.some((e) => e.e === 'wind')) { inst4.late = 0.05; }
    if (biter.state === STATE.windup && inst4.t >= biter.until - 0.15 && h4.dashes > 0 && !(inst4.now < h4.safeUntil)) inst4.dash(1);
    dodged += evs.filter((e) => e.e === 'dodge').length; taken += evs.filter((e) => e.e === 'hurt').length;
  }
  check(`a dash at the right moment: the blow does not land (${dodged} dodged)`, dodged >= 1, { dodged, taken });
  check('there are two dashes, and they come back', h4.dashes < TUNING.dash.charges || dodged >= 2 ? (run(inst4, 80), h4.dashes === TUNING.dash.charges) : true, h4.dashes);
  check('with none left, a dash is refused', (() => { h4.dashes = 0; return inst4.dash(1).ok === false; })());
}

// ---- falling, experience, levels
{
  const inst = new Instance({ ground, seed: 9 }), x = -200, z = -40, h = inst.join(1, { x, y: ground.heightAt(x, z, 0), z });
  const m = inst.spawn('spider', x + 10, z, {});
  m.target = 0;
  inst.drain();
  const log = [];
  for (let i = 0; i < 80 && !m.dead; i++) { if (inst.now >= h.ready[0]) inst.cast(1, 0, aimAt(h, m)); log.push(...run(inst, 1)); }
  check('a machine brought to zero falls, once', m.dead && log.filter((e) => e.e === 'die' && e.m === m.id).length === 1 && !inst.monsters.includes(m));
  check('…and gives its experience', log.some((e) => e.e === 'xp' && e.who === 1 && e.n === MONSTERS.spider.xp) && h.xp === MONSTERS.spider.xp);
  h.xp = xpFor(1) - 1;
  const m2 = inst.spawn('spider', x + 10, z, {});
  m2.hp = 1; m2.target = 0;
  h.ready.fill(0); h.busyUntil = 0;
  inst.cast(1, 0, aimAt(h, m2));
  const up = run(inst, 5);
  check('enough experience is a level: more integrity, shield and energy, and whole again', up.some((e) => e.e === 'level' && e.level === 2) && h.level === 2 && h.integrityMax === TUNING.hero.integrity + TUNING.hero.perLevel.integrity && h.integrity === h.integrityMax, { level: h.level, xp: h.xp });
  // a hero that falls, and stands again
  const biter = inst.spawn('spider', x + 1, z, {});
  biter.dmg = 500; biter.target = 1;
  const fall = run(inst, 30);
  check('a hero brought to zero falls; the machines turn away', fall.some((e) => e.e === 'down' && e.who === 1) && h.dead && inst.cast(1, 0, { dx: 1, dy: 0, dz: 0 }).why === 'down' && biter.target === 0);
  inst.revive(1, x - 30, ground.heightAt(x - 30, z, 0), z);
  check('…it stands again, whole', !h.dead && h.integrity === h.integrityMax && h.shield === h.shieldMax);
}

// ---- the same seed, the same doings: the same fight
{
  const play = (seed) => {
    const inst = make(seed), camp = inst.camps[2], h = inst.join(1, { x: camp.x + 14, y: ground.heightAt(camp.x + 14, camp.z, 0), z: camp.z }), log = [];
    for (let i = 0; i < 150; i++) {
      const m = inst.monsters[0];
      if (m && i % 3 === 0) inst.cast(1, i % 9 === 0 ? 1 : 0, aimAt(h, m));
      if (i % 40 === 20) inst.dash(1);
      inst.step(); log.push(...inst.drain());
    }
    return JSON.stringify(log);
  };
  const a = play(11), b = play(11), c = play(12);
  check('the same seed and the same doings give the same fight, event for event', a === b && a.length > 2000, a.length);
  check('another seed gives another fight', a !== c);
}

// ---- a cleared camp fills again, with another pack
{
  const quick = { ...TUNING, monster: { ...TUNING.monster, respawn: 2 } };
  const inst = make(21, { TUNING: quick }), camp = inst.camps[1], h = inst.join(1, { x: camp.x + 10, y: 0, z: camp.z });
  const first = run(inst, 2).filter((e) => e.e === 'spawn').map((e) => `${e.m.fam}@${e.m.x.toFixed(1)},${e.m.z.toFixed(1)}`);
  for (const m of inst.monsters) inst._hurt(m, 1e6, 1);
  const cleared = run(inst, 2);
  check('a camp whose machines have all fallen is cleared', cleared.some((e) => e.e === 'cleared' && e.camp === camp.i) && inst.monsters.length === 0);
  run(inst, 30);
  check('while somebody stays, it stays empty', inst.monsters.length === 0);
  inst.move(1, camp.x + 400, 0, camp.z);
  run(inst, 30);
  inst.move(1, camp.x + 10, 0, camp.z);
  const second = run(inst, 2).filter((e) => e.e === 'spawn').map((e) => `${e.m.fam}@${e.m.x.toFixed(1)},${e.m.z.toFixed(1)}`);
  check('left alone long enough it fills again — never the same pack in the same places', second.length >= 2 && JSON.stringify(first) !== JSON.stringify(second), { first, second });
}

// ---- components
{
  check('a shell has six places, each with its name and a few words on what it is good for — and every base goes in one of them', SLOTS.length === 6 && SLOTS.every((k) => SLOT_NAMES[k] && SLOT_SAYS[k]?.length > 10) && Object.values(BASES).every((b) => SLOTS.includes(b.slot)));
  const rng = rngOf(77), count = [0, 0, 0, 0, 0], lucky = [0, 0, 0, 0, 0];
  let valid = true, named = true, inRange = true, slotsOk = true;
  const seen = new Set();
  for (let i = 0; i < 6000; i++) {
    const item = rollItem(rng, 1 + (i % 12), 0);
    count[item.r]++;
    if (!validItem(item)) valid = false;
    if (!itemName(item).includes(item.u ? UNIQUES[item.u].name : BASES[item.b].name) || itemLines(item).length < 1) named = false;
    const [lo, hi] = RARITIES[item.r].affixes;
    if (item.a.length < lo || item.a.length > hi) inRange = false;
    for (const [id, v] of item.a) { const A = AFFIXES[id], k = 1 + A.per * (item.l - 1); if (v < Math.floor(A.range[0] * k) || v > Math.ceil(A.range[1] * k) || (A.slots && !A.slots.includes(slotOf(item)))) inRange = false; }
    if (new Set(item.a.map(([id]) => AFFIXES[id].stat)).size !== item.a.length) slotsOk = false;
    seen.add(slotOf(item));
    lucky[rollItem(rng, 5, 300).r]++;
  }
  check('a component is drawn from a seed: one the tables know, with a name and its lines', valid && named);
  check('…as many words as its rarity says, each a stat within its range, on a slot that takes it, never the same stat twice', inRange && slotsOk);
  check(`…of every slot; the better ones rarer (of 6000: ${count.join(', ')})`, seen.size === SLOTS.length && count[0] > count[1] && count[1] > count[2] && count[2] > count[3] && count[3] > count[4] && count[3] > 0);
  check(`…less so with luck (${lucky.join(', ')})`, lucky[2] + lucky[3] + lucky[4] > (count[2] + count[3] + count[4]) * 2);
  const a = rollItem(rngOf(5), 7, 50), b = rollItem(rngOf(5), 7, 50);
  check('the same seed draws the same component', JSON.stringify(a) === JSON.stringify(b));
  // what a page may claim: only what the tables know
  const good = { b: 'plate', l: 5, r: 1, a: [['reinforced', 12]] };
  const forged = [{ b: 'plate', l: 5, r: 1, a: [['reinforced', 9999]] }, { b: 'nothing', l: 1, r: 0, a: [] }, { b: 'plate', l: 5, r: 3, a: [] }, { b: 'plate', l: 5, r: 1, a: [['swift', 4]] }, { b: 'plate', l: 500, r: 0, a: [] }, { b: 'ember', l: 5, r: 3, a: [], u: 'phoenix' }, null, 'plate'];
  check('a component with a number out of range, an unknown base, a word its slot does not take, a unique on the wrong base… is not one', validItem(good) && forged.every((f) => !validItem(f)), forged.map((f) => validItem(f)));

  // a machine leaves some; walking over one picks it up
  const x = -200, z = -40, y = ground.heightAt(x, z, 0);
  const inst = new Instance({ ground, seed: 41 }), h = inst.join(1, { x, y, z });
  const m = inst.spawn('spider', x + 8, z, { rank: 1 });
  inst.drain();
  inst._hurt(m, 1e6, 1);
  const fell = inst.drain(), left = fell.filter((e) => e.e === 'drop');
  check('a rare machine always leaves a component, for who was near', left.length >= 1 && left.every((e) => e.who === 1 && validItem(e.item)) && inst.drops.length === left.length, fell.map((e) => e.e));
  run(inst, 5);
  check('…which stays on the ground while nobody walks over it', inst.drops.length === left.length && h.bag.length === 0);
  inst.move(1, left[0].x + 0.5, left[0].y, left[0].z);
  const got = run(inst, 2);
  check('walked over, it is picked up: it is in the bag', got.some((e) => e.e === 'got' && e.who === 1) && h.bag.length >= 1 && inst.drops.length < left.length, got.map((e) => e.e));
  // a full bag
  const inst2 = new Instance({ ground, seed: 42 }), h2 = inst2.join(1, { x, y, z, bag: Array.from({ length: DROPS.bag }, () => good) });
  inst2.drops.push({ id: 999, item: good, x, y, z, who: 1, until: 1e9, told: false });
  const full = run(inst2, 3);
  check('a full bag takes nothing more — said once —, and the component stays there', h2.bag.length === DROPS.bag && inst2.drops.length === 1 && full.filter((e) => e.e === 'full').length === 1, full.map((e) => e.e));
  inst2.drops[0].until = inst2.t;
  check('left too long, a component is gone', run(inst2, 2).some((e) => e.e === 'gone') && inst2.drops.length === 0);

  // put on, taken off
  const inst3 = new Instance({ ground, seed: 43 });
  const plate = { b: 'plate', l: 5, r: 2, a: [['reinforced', 14], ['shielded', 9], ['bulwark', 10]] }, ward = { b: 'ward', l: 3, r: 0, a: [] };
  const h3 = inst3.join(1, { x, y, z, bag: [plate, ward], gear: { legs: good } }); // (a chassis claimed as legs: left out)
  const base = { i: h3.integrityMax, s: h3.shieldMax };
  check('what is claimed for the wrong slot is not worn', h3.gear.legs === null && h3.bag.length === 2);
  const on = inst3.equip(1, 0), worth = itemStats(plate);
  check('put on, a component gives what it says', on.ok && h3.gear.chassis && h3.integrityMax === base.i + worth.integrity && h3.shieldMax === base.s + worth.shield && h3.bag.length === 1, { max: h3.integrityMax, worth });
  inst3.equip(1, 0);
  check('another put on in its place: the first goes back to the bag', h3.gear.chassis.b === 'ward' && h3.bag.length === 1 && h3.bag[0].b === 'plate' && h3.integrityMax === base.i && h3.shieldMax === base.s + itemStats(ward).shield);
  check('taken off, it goes back to the bag and the shell is what it was', inst3.unequip(1, 'chassis').ok && h3.gear.chassis === null && h3.bag.length === 2 && h3.shieldMax === base.s && h3.shield <= h3.shieldMax);
  check('thrown away, it is gone; what is not there cannot be put on, taken off or thrown away', inst3.discard(1, 0).ok && h3.bag.length === 1 && !inst3.equip(1, 7).ok && !inst3.unequip(1, 'arms').ok && !inst3.discard(1, 7).ok);
  // what is kept from one visit to the next gives the same shell
  inst3.equip(1, 0);
  const kept = inst3.character(1), again = new Instance({ ground, seed: 44 }).join(1, { ...kept, x, y, z });
  check('what is kept of a hero gives the same shell at the next visit', JSON.stringify(again.gear) === JSON.stringify(h3.gear) && JSON.stringify(again.bag) === JSON.stringify(h3.bag) && again.integrityMax === h3.integrityMax && again.level === h3.level);

  // what the numbers do
  const wear = (gear) => { const i = new Instance({ ground, seed: 45 }), hero = i.join(1, { x, y, z, gear }); return { i, hero }; };
  const fast = wear({ processor: { b: 'lattice', l: 1, r: 1, a: [['overclocked', 6]] }, memory: { b: 'buffer', l: 1, r: 1, a: [['thrift', 6]] }, reactor: { b: 'ember', l: 1, r: 1, a: [['searing', 10]] } });
  const t0 = fast.i.spawn('spider', x + 10, z, {});
  t0.hp = t0.hpMax = 1e6;
  fast.i.cast(1, 1, aimAt(fast.hero, t0));
  check('powers come back sooner, cost less, and fire hits harder, by what is worn', Math.abs(fast.hero.ready[1] - POWERS.fireball.cooldown * 0.91) < 1e-6 && Math.abs(fast.hero.energy - (fast.hero.energyMax - POWERS.fireball.cost * 0.94)) < 1e-6 && Math.abs(fast.hero.mod.fire - 1.17) < 1e-9, { ready: fast.hero.ready[1], energy: fast.hero.energy, fire: fast.hero.mod.fire });

  // the uniques
  const unique = (id, slot) => ({ [slot]: { b: UNIQUES[id].base, l: 3, r: UNIQUES[id].rarity, a: [], u: id } });
  const tri = wear(unique('trident', 'reactor')), tm = tri.i.spawn('spider', x + 12, z, {});
  tm.hp = tm.hpMax = 1e6; tri.i.drain();
  tri.i.cast(1, 1, aimAt(tri.hero, tm));
  check('Trident Cell: the fireball leaves as three, in a fan', tri.i.shots.length === 3 && tri.i.drain().find((e) => e.e === 'cast').shots.length === 3 && new Set(tri.i.shots.map((s) => `${s.dx.toFixed(3)} ${s.dz.toFixed(3)}`)).size === 3);
  const pil = wear(unique('pilot', 'memory')), pm = pil.i.spawn('spider', x + 10, z, {});
  pm.hp = pm.hpMax = 1e6; pm.next = 1e9;
  let lit = 0;
  for (let i = 0; i < 8; i++) { pm.burnUntil = 0; pil.hero.ready.fill(0); pil.hero.busyUntil = 0; pil.i.cast(1, 0, aimAt(pil.hero, pm)); if (run(pil.i, 4).some((e) => e.e === 'lit')) lit++; pm.x = x + 10; pm.z = z; pm.target = 0; pm.state = STATE.idle; }
  check(`Pilot Light: Ember sets its target on fire every time (${lit} of 8)`, lit === 8, lit);
  const det = wear(unique('detonator', 'arms')), dm = det.i.spawn('spider', x + 10, z, {}), near = det.i.spawn('spider', x + 11.5, z + 1, {});
  near.hp = near.hpMax = 1e6; dm.burnUntil = 1e9; dm.burnDps = 1; dm.burnBy = 1; dm.burnTick = 1e9; det.i.drain();
  det.i._hurt(dm, 1e6, 1);
  const burst = det.i.drain();
  check('Detonator Arms: a machine that falls on fire bursts, and what is near is hit', burst.some((e) => e.e === 'boom') && burst.some((e) => e.e === 'hit' && e.m === near.id), burst.map((e) => e.e));
  const pho = wear(unique('phoenix', 'chassis'));
  pho.i.drain();
  pho.i._harm(pho.hero, 1e6, 0);
  const risen = pho.i.drain();
  check('Phoenix Shell: destroyed, the shell starts again at once', !pho.hero.dead && risen.some((e) => e.e === 'phoenix') && !risen.some((e) => e.e === 'down') && pho.hero.integrity > 0 && pho.hero.shield === pho.hero.shieldMax);
  run(pho.i, 15);
  pho.i._harm(pho.hero, 1e6, 0);
  check('…once a minute: the second time, it falls', pho.hero.dead && pho.i.drain().some((e) => e.e === 'down'));
  const blk = wear(unique('blinkers', 'legs'));
  blk.i.drain(); blk.i.dash(1);
  check('Blinkers: the ground burns where the dash began', blk.i.drain().some((e) => e.e === 'zone') && blk.i.zones.length === 1 && blk.hero.fx.has('blink'));
  const ech = wear(unique('echo', 'processor'));
  let twice = 0;
  for (let i = 0; i < 300; i++) { ech.hero.ready.fill(0); ech.hero.busyUntil = 0; ech.hero.energy = ech.hero.energyMax; ech.i.cast(1, 0, { dx: 1, dy: 0.5, dz: 0 }); twice += run(ech.i, 4).filter((e) => e.e === 'cast' && e.echo).length; }
  check(`Echo Lattice: about one power in four is cast a second time (${twice} of 300)`, twice > 45 && twice < 110, twice);
  check('a shell with no unique has none of their effects', gearTotals({ chassis: good }).fx.size === 0 && wear({ chassis: good }).hero.fx.size === 0);
}

// ---- classes
{
  const x = -205, z = -60, y = ground.heightAt(x, z, 0);
  const stand = (cls, seed = 51) => { const i = new Instance({ ground, seed }), hero = i.join(1, { cls, x, y, z }); return { i, hero }; };
  const dummy = (i, px, pz, hp = 1e6) => { const m = i.spawn('spider', px, pz, {}); m.hp = m.hpMax = hp; m.target = 0; m.next = 1e9; return m; };
  const fresh = (hero) => { hero.ready.fill(0); hero.busyUntil = 0; hero.energy = hero.energyMax; };
  const pyro = stand('pyro').hero, storm = stand('storm').hero, guard = stand('guard').hero;
  // what a power is worth is written out for its card (ui/facts.js) from the same table the rules read
  {
    const all = Object.entries(POWERS).map(([id, p]) => ({ id, p, f: powerFacts({ id, ...p }) }));
    const said = (f) => JSON.stringify(f);
    check('every power has its card: what it costs, how long it waits, and at least one figure — none left blank', all.every(({ p, f }) => f.energy === (p.cost ? `${p.cost}` : 'free') && (p.cooldown < 0.5 ? f.wait === 'no wait' : f.wait === `${p.cooldown} s`) && f.rows.length >= 1 && !/undefined|NaN|null/.test(said(f))),
      all.filter(({ f }) => !f.rows.length || /undefined|NaN|null/.test(said(f))).map(({ id, f }) => [id, f]));
    const one = stand('pyro').hero, bare = powerFacts({ id: 'fireball', ...POWERS.fireball }, one);
    const up = stand('pyro'); up.hero.level = 6; up.i._stats(up.hero);
    const more = powerFacts({ id: 'fireball', ...POWERS.fireball }, up.hero);
    const thrifty = powerFacts({ id: 'fireball', ...POWERS.fireball }, { ...one, mod: { ...one.mod, thrift: 0.5, haste: 0.5 } });
    const dmg = (f) => +f.rows.find((r) => r[0] === 'Damage')[1].split('–')[0];
    check('…and the card is this hero\'s: a higher level strikes harder, components that spare energy and time show in it', bare.energy === `${POWERS.fireball.cost}` && dmg(bare) === Math.round(POWERS.fireball.damage[0] * one.power) && dmg(more) > dmg(bare) && thrifty.energy === `${POWERS.fireball.cost / 2}` && thrifty.wait === `${POWERS.fireball.cooldown / 2} s`,
      { bare, more: dmg(more), thrifty });
  }
  check('each class wears its own six powers — the sixth its greatest: the one that waits the longest',[pyro, storm, guard].every((h) => h.slots.filter(Boolean).length === 6 && h.slots.every((id) => POWERS[id].cls === h.cls) && POWERS[h.slots[5]].cooldown === Math.max(...h.slots.map((id) => POWERS[id].cooldown))) && new Set([...pyro.slots, ...storm.slots, ...guard.slots]).size === 18);
  check('…and is made its own way: the Guardian thicker and weaker of arm, the Stormcaller faster', guard.integrityMax > pyro.integrityMax * 1.25 && guard.shieldMax > pyro.shieldMax * 1.4 && guard.power < pyro.power && storm.mod.speed > pyro.mod.speed && storm.integrityMax < pyro.integrityMax, { guard: [guard.integrityMax, guard.shieldMax, guard.power], storm: [storm.integrityMax, storm.mod.speed] });
  check('a class the tables do not know is the first one', stand('wizard').hero.cls === 'pyro');
  // changing class: in the town only
  const wild = make(61), hw = wild.join(1, { x: WEST.box[0] + 20, y: 0, z: 0, level: 4, gear: { chassis: { b: 'plate', l: 2, r: 0, a: [] } } });
  check('in a territory one does not change class', wild.setClass(1, 'storm').ok === false && hw.cls === 'pyro');
  // (a territory is its box and the few steps round it where its machines still hunt: one line for everything)
  wild.move(1, WEST.box[2] + TUNING.monster.edge - 1, 0, 0);
  const lastStep = wild.setClass(1, 'storm');
  wild.move(1, WEST.box[2] + TUNING.monster.edge + 1, 0, 0);
  const pastIt = wild.setClass(1, 'storm');
  check('…nor in the last steps round it, where its machines still hunt; one step further is the town', lastStep.ok === false && lastStep.why === 'territory' && pastIt.ok === true && hw.cls === 'storm', { lastStep, pastIt });
  wild.setClass(1, 'pyro');
  wild.drain();
  wild.move(1, WEST.box[2] + 30, 0, 0);
  const changed = wild.setClass(1, 'storm');
  check('in the town one does: other powers, the same level, the same components', changed.ok && hw.cls === 'storm' && hw.slots[0] === 'lash' && hw.level === 4 && hw.gear.chassis && wild.drain().some((e) => e.e === 'class' && e.cls === 'storm') && wild.character(1).cls === 'storm' && !wild.setClass(1, 'nothing').ok);

  // the build: the six powers worn are chosen among those of the class — in the town only
  {
    const worn = hw.slots.slice(), swapped = [worn[0], worn[2], worn[1], worn[3], worn[4], worn[5]];
    wild.drain();
    const built = wild.setBuild(1, swapped);
    check('in the town a hero chooses the six powers it wears: put in another order, each is cast from where it was put', built.ok && hw.slots.join() === swapped.join() && wild.drain().some((e) => e.e === 'build' && e.who === 1), { built, slots: hw.slots });
    const bad = {
      'a power of another class': [worn[0], 'fireball', worn[2], worn[3], worn[4], worn[5]], 'the same power twice': [worn[0], worn[1], worn[1], worn[3], worn[4], worn[5]], 'five powers': worn.slice(0, 5),
      'its basic power elsewhere than on the first button': [worn[1], worn[0], worn[2], worn[3], worn[4], worn[5]], 'its greatest elsewhere than on F': [worn[0], worn[5], worn[2], worn[3], worn[4], worn[1]],
      'a power nobody knows': [worn[0], 'nothing', worn[2], worn[3], worn[4], worn[5]], 'no build at all': null, 'something that is not a list': 'lash,arc,ball,thunder,flash,tempest',
    };
    const let_in = Object.entries(bad).filter(([, b]) => wild.setBuild(1, b).ok !== false).map(([k]) => k);
    check(`…a build that may not be is refused (${Object.keys(bad).length} of them), and nothing changes`, let_in.length === 0 && wild.setBuild(1, bad['five powers']).why === 'build' && hw.slots.join() === swapped.join(), let_in);
    check('the build is kept, each class its own', wild.character(1).builds.storm.join() === swapped.join() && wild.setClass(1, 'pyro').ok && hw.slots[0] === 'ember' && wild.character(1).builds.storm.join() === swapped.join() && wild.setClass(1, 'storm').ok && hw.slots.join() === swapped.join());
    const next = make(62).join(1, { ...wild.character(1), x: WEST.box[2] + 30, y: 0, z: 0 }), spoilt = make(63).join(1, { cls: 'storm', builds: { storm: bad['the same power twice'], pyro: 'x', wizard: worn }, x: 0, y: 0, z: 0 });
    check('…and found again at the next visit — unless it is one that may not be: then the class wears its usual six', next.slots.join() === swapped.join() && spoilt.slots.join() === CLASSES.storm.slots.join() && Object.keys(spoilt.builds).length === 0, { next: next.slots, spoilt: spoilt.slots });
    wild.move(1, WEST.box[0] + 20, 0, 0);
    const out = wild.setBuild(1, worn);
    check('out in a territory the build is not changed', out.ok === false && out.why === 'territory' && hw.slots.join() === swapped.join());
    wild.move(1, WEST.box[2] + 30, 0, 0);
    const waiting = hw.slots[1];
    hw.ready[1] = wild.now + 30; // (what is on the second button still has thirty seconds to wait)
    wild.setBuild(1, worn); // (…and goes to the key 1)
    check('a power keeps what it still has to wait, wherever it is put', hw.slots[2] === waiting && hw.ready[2] > wild.now + 29 && hw.ready[1] <= wild.now, { slots: hw.slots, ready: hw.ready });
    wild.setClass(1, 'guard');
    const guardReady = hw.ready.every((t) => t <= wild.now);
    wild.setClass(1, 'storm');
    check('…through a change of class and back too: nothing is made ready by going round', guardReady && hw.ready[hw.slots.indexOf(waiting)] > wild.now + 29, { guardReady, ready: hw.ready });
  }

  // lightning that leaps
  const s = stand('storm'), row = [0, 1, 2, 3, 4, 5].map((k) => dummy(s.i, x + 10 + k * 5, z));
  const lone = dummy(s.i, x + 10, z + 30);
  s.i.drain();
  s.i.cast(1, 1, aimAt(s.hero, row[0]));
  const arc = s.i.drain(), hits = arc.filter((e) => e.e === 'hit');
  check('chain lightning strikes what is aimed at, then leaps to four more — each a little weaker — and no further', hits.length === 5 && hits.map((e) => e.m).join() === row.slice(0, 5).map((m) => m.id).join() && hits[4].n < hits[0].n && !hits.some((e) => e.m === lone.id || e.m === row[5].id), hits.map((e) => [e.m, e.n]));
  check('…the page is told the way it went', arc.some((e) => e.e === 'arc' && e.pts.length === 6));
  check('…and each is shocked', row.slice(0, 5).every((m) => m.shockUntil > s.i.now) && !(row[5].shockUntil > 0));
  // shocked: the blow it was winding up is lost, and it takes more
  const s2 = stand('storm'), biter = s2.i.spawn('spider', x + 1.3, z, {});
  biter.hp = biter.hpMax = 1e6; biter.target = 1; biter.next = 0;
  let wound = false;
  for (let k = 0; k < 20 && !wound; k++) { wound = run(s2.i, 1).some((e) => e.e === 'wind'); }
  fresh(s2.hero);
  s2.i.drain();
  s2.i.cast(1, 1, aimAt(s2.hero, biter));
  const surge = s2.i.drain(), later = run(s2.i, 8);
  check('a machine that was winding up when it is shocked loses its blow', wound && surge.some((e) => e.e === 'hit' && e.m === biter.id) && surge.some((e) => e.e === 'stun' && e.m === biter.id) && !later.some((e) => e.e === 'hurt'), { wound, surge: surge.map((e) => e.e), later: later.map((e) => e.e) });
  const calm = stand('storm'), a = dummy(calm.i, x + 10, z), b = dummy(calm.i, x + 10, z + 20);
  a.shockUntil = 1e9;
  let na = 0, nb = 0;
  for (let k = 0; k < 150; k++) { calm.i._hurt(a, 100, 1); calm.i._hurt(b, 100, 1); }
  for (const e of calm.i.drain()) { if (e.e === 'hit') { if (e.m === a.id) na += e.n; else nb += e.n; } }
  check('a shocked machine takes more from every hit', Math.abs(na / nb - TUNING.shock.times) < 0.01, na / nb);
  // a lash, held
  const sp = stand('storm'), first = dummy(sp.i, x + 10, z), second = dummy(sp.i, x + 13, z + 1), other = dummy(sp.i, x + 10, z + 17);
  sp.i.drain();
  sp.hero.energy = 50;
  sp.i.cast(1, 0, aimAt(sp.hero, first));
  const lash = sp.i.drain(), leapt = lash.filter((e) => e.e === 'hit'), told = lash.find((e) => e.e === 'cast');
  check('a lash strikes what is aimed at at once — nothing flies — and leaps on to a second machine, weaker', leapt.length === 2 && leapt[0].m === first.id && leapt[1].m === second.id && sp.i.shots.length === 0 && told.m === first.id && told.m2 === second.id && told.to.length === 3 && told.also.length === 3, lash);
  check('…and gives a little energy back', sp.hero.energy === 50 + POWERS.lash.gain, sp.hero.energy);
  // (held: a strike every time it may — each harder than the one before, up to a limit)
  const held = (i, hero, m, n) => { const out = []; for (let k = 0; k < n; k++) { run(i, 2); hero.busyUntil = 0; i.cast(1, 0, aimAt(hero, m)); out.push(...i.drain().filter((e) => e.e === 'hit' && e.m === m.id && !e.c)); } return out; };
  const more = held(sp.i, sp.hero, first, 12), R = POWERS.lash.ramp;
  check(`held on the same machine it bites harder and harder (${leapt[0].n} at first, ${more[more.length - 1].n} in the end) — up to a limit`, Math.abs(sp.hero.beamHeat - R.max) < 1e-9 && more[more.length - 1].n > POWERS.lash.damage[1] && more[more.length - 1].n >= Math.floor(POWERS.lash.damage[0] * (1 + R.max)) && more[more.length - 1].n <= Math.ceil(POWERS.lash.damage[1] * (1 + R.max)), { heat: sp.hero.beamHeat, hits: more.map((e) => e.n) });
  held(sp.i, sp.hero, other, 1);
  check('…turned on another machine, it starts again', sp.hero.beamHeat === 0 && sp.hero.beamOn === other.id);
  held(sp.i, sp.hero, other, 3);
  run(sp.i, 10);
  held(sp.i, sp.hero, other, 1);
  check('…and let go of for a moment too', sp.hero.beamHeat === 0);
  sp.hero.busyUntil = 0; sp.hero.ready.fill(0);
  sp.i.drain();
  sp.i.cast(1, 0, { dx: 0, dy: 1, dz: 0 });
  const air = sp.i.drain();
  check('aimed at nothing it strikes nothing: the page is told where it ends', !air.some((e) => e.e === 'hit') && air.find((e) => e.e === 'cast').to[1] > sp.hero.y + POWERS.lash.range * 0.9 && !air.find((e) => e.e === 'cast').m);
  // a ball of lightning
  const bl = stand('storm'), line = [6, 12, 18].map((d) => dummy(bl.i, x + d, z + 1.5)), far = dummy(bl.i, x + 12, z + 30);
  bl.i.drain();
  bl.i.cast(1, 2, { dx: 1, dy: 0, dz: 0 });
  const rolled = bl.i.drain().find((e) => e.e === 'cast');
  const ballLog = run(bl.i, 60), zaps = ballLog.filter((e) => e.e === 'arc'), struck = (m) => ballLog.filter((e) => e.e === 'hit' && e.m === m.id).length;
  const rolls = ballLog.filter((e) => e.e === 'roll' && e.s === rolled.shot), turned = rolls.some((e, k) => k > 0 && Math.abs(e.z - rolls[k - 1].z) > 0.05);
  check(`a ball of lightning hunts: it drifts to the machines, through them, striking the nearest again and again (${line.map(struck).join(', ')} times)`, rolled.shots.length === 1 && line.every((m) => struck(m) >= 4) && struck(far) === 0 && zaps.length === line.reduce((n, m) => n + struck(m), 0) && zaps.every((e) => e.s === rolled.shot && e.pts.length === 2) && turned, { zaps: zaps.length, turned });
  const rolledFor = rolls.reduce((d, e, k) => d + (k ? Math.hypot(e.x - rolls[k - 1].x, e.z - rolls[k - 1].z) : 0), 0);
  check(`…the page is told where it is at every step; as far as it may go (${rolledFor.toFixed(1)} m), it is gone`, ballLog.filter((e) => e.e === 'pop' && e.s === rolled.shot).length === 1 && bl.i.shots.length === 0 && rolls.length >= 48 && rolledFor > POWERS.ball.range - 1.5 && rolledFor <= POWERS.ball.range + 0.01, { rolls: rolls.length, rolledFor });
  const crowd = stand('storm'), many = [0, 1, 2, 3, 4, 5].map((k) => dummy(crowd.i, x + 4, z - 5 + k * 2));
  crowd.i.drain();
  crowd.i.cast(1, 2, { dx: 1, dy: 0, dz: 0 });
  crowd.i.drain();
  let most = 0;
  for (let k = 0; k < 12; k++) most = Math.max(most, run(crowd.i, 1).filter((e) => e.e === 'hit').length);
  check(`…and never strikes more than ${POWERS.ball.most} at a time`, most === POWERS.ball.most && many.length > most, most);
  // flash step
  const fl = stand('storm'), by = dummy(fl.i, x + 1.5, z + 1);
  fl.i.drain();
  fl.i.cast(1, 4, { dx: -1, dy: 0, dz: 0 });
  const step = fl.i.drain(), cast = step.find((e) => e.e === 'cast');
  const went = Math.hypot(fl.hero.x - x, fl.hero.z - z);
  check(`a flash step puts the hero elsewhere (${went.toFixed(1)} m), on ground a walker reaches — and what stood round it is struck`, went > 3 && went <= POWERS.flash.reach + 0.01 && ground.walkable(ground.cellAt(fl.hero.x, fl.hero.z)) && cast.to && Math.abs(cast.to[0] - fl.hero.x) < 1e-9 && step.some((e) => e.e === 'hit' && e.m === by.id), { went, to: cast.to });
  const edge = new Instance({ ground, seed: 52 }), he = edge.join(1, { cls: 'storm', x: -197, y: ground.heightAt(-197, 60, 0), z: 60 }); // (the bank of the Great Pond: water to the east)
  edge.cast(1, 4, { dx: 1, dy: 0, dz: 0 });
  check('…no further than the ground lets it: never into the water', ground.walkable(ground.cellAt(he.x, he.z)) && Math.hypot(he.x + 197, he.z - 60) < POWERS.flash.reach, [he.x, he.z]);

  // the Guardian
  const g = stand('guard'), hitter = g.i.spawn('spider', x + 30, z, {});
  g.hero.shield = 0;
  g.i.cast(1, 2, { dx: 1, dy: 0, dz: 0 });
  check('a bulwark gives the shield back at once', g.hero.shield === POWERS.bulwark.shield && g.i.drain().some((e) => e.e === 'cast' && e.power === 'bulwark' && e.t === POWERS.bulwark.time));
  g.hero.shield = 0; g.hero.integrity = g.hero.integrityMax;
  g.i._harm(g.hero, 100, hitter.id);
  const behind = g.hero.integrityMax - g.hero.integrity;
  run(g.i, 50);
  g.hero.shield = 0; g.hero.integrity = g.hero.integrityMax;
  g.i._harm(g.hero, 100, hitter.id);
  check('…and weakens every blow while it lasts — then no more', behind === 60 && g.hero.integrityMax - g.hero.integrity === 100, [behind, g.hero.integrityMax - g.hero.integrity]);
  // a dome stops what is thrown
  const dm = stand('guard'), drone = dm.i.spawn('drone', x + 13, z, {});
  drone.target = 1; drone.next = 0; drone.hp = drone.hpMax = 1e6;
  dm.hero.integrity = dm.hero.integrityMax; fresh(dm.hero);
  dm.i.cast(1, 3, { dx: 1, dy: 0, dz: 0 });
  const dome = dm.i.drain().find((e) => e.e === 'cast' && e.dome);
  let stopped = 0, through = 0;
  for (let k = 0; k < 55; k++) { for (const e of run(dm.i, 1)) { if (e.e === 'hurt') through++; if (e.e === 'pop' && !e.who && e.power === undefined) stopped++; } }
  check(`a dome stops what the machines throw (${stopped} shots) while it lasts`, !!dome && stopped >= 1 && through === 0 && dm.i.domes.length === 1, { stopped, through });
  let after = 0;
  for (let k = 0; k < 90; k++) for (const e of run(dm.i, 1)) if (e.e === 'hurt') after++;
  check('…and no longer once it is gone', dm.i.domes.length === 0 && after >= 1, after);
  // a quake drags in, and slows
  const q = stand('guard'), near = dummy(q.i, x + 8, z), out = dummy(q.i, x + 8 + POWERS.quake.radius + 3, z);
  q.i.cast(1, 4, { dx: 1, dy: 0, dz: 0 });
  const towards = near.pushX;
  check('a quake strikes all round and slows', q.i.drain().some((e) => e.e === 'hit' && e.m === near.id) && near.slowUntil > q.i.now && !(out.slowUntil > 0));
  run(q.i, 5);
  check(`…and drags what it strikes to the hero's feet (from 8 m to ${(near.x - x).toFixed(1)} m in half a second)`, towards < -15 && near.x - x < 3.6 && near.x - x > 0 && out.pushX === 0, { towards, at: near.x - x });
  // the hammer
  const hm = stand('guard'), front = dummy(hm.i, x + 3, z), side = dummy(hm.i, x + 2, z + 2), back = dummy(hm.i, x - 3, z), away = dummy(hm.i, x + 9, z), wide = dummy(hm.i, x + 9, z + 6);
  const swing = (aim = { dx: 1, dy: 0, dz: 0 }) => { hm.hero.ready.fill(0); hm.hero.busyUntil = 0; hm.i.drain(); hm.i.cast(1, 0, aim); return hm.i.drain(); };
  const hitOn = (log, m) => log.find((e) => e.e === 'hit' && e.m === m.id);
  hm.hero.energy = 40;
  const one = swing();
  check('a swing of the hammer strikes everything in front, within reach — not what is behind, nor further', !!hitOn(one, front) && !!hitOn(one, side) && !hitOn(one, back) && !hitOn(one, away) && one.find((e) => e.e === 'cast').n === 1 && hm.i.shots.length === 0, one.filter((e) => e.e === 'hit').map((e) => e.m));
  check('…and gives energy back — once a swing, however many it strikes', hm.hero.energy === 40 + POWERS.hammer.gain, hm.hero.energy);
  const two = swing(), three = swing(), third = three.find((e) => e.e === 'cast');
  // (compared without the luck of a critical hit: the worst of the third against the best of the first)
  const plain = (log, m) => { const e = hitOn(log, m); return e && !e.c ? e.n : null; };
  check('every third swing in a row comes down on the ground: all round where it lands — behind too — and twice as hard', two.find((e) => e.e === 'cast').n === 2 && third.n === 3 && third.r === POWERS.hammer.combo.radius && third.at.length === 3 && !!hitOn(three, back) && (plain(three, front) === null || plain(one, front) === null || plain(three, front) > plain(one, front) * 1.25), { one: plain(one, front), three: plain(three, front) });
  check('…and a wave runs on ahead from there: what stands further along its way is struck too, less hard — not what stands beside it', third.wave.length === 3 && !!hitOn(three, away) && !hitOn(three, wide) && !hitOn(one, away) && !hitOn(two, away) && three.filter((e) => e.e === 'hit' && e.m === front.id).length === 1 && (plain(three, away) === null || plain(three, front) === null || plain(three, away) < plain(three, front)), { away: plain(three, away), front: plain(three, front) });
  check('…then the count starts again', swing().find((e) => e.e === 'cast').n === 1);
  swing(); run(hm.i, 20);
  check('…as it does when the hammer rests a moment', swing().find((e) => e.e === 'cast').n === 1);
  const alone = stand('guard');
  alone.hero.energy = 40;
  alone.i.cast(1, 0, { dx: 1, dy: 0, dz: 0 });
  check('a swing at nothing gives nothing back', !alone.i.drain().some((e) => e.e === 'hit') && alone.hero.energy === 40, alone.hero.energy);
  // the charge
  const ch = stand('guard'), inWay = dummy(ch.i, x + 5, z + 0.8), aside = dummy(ch.i, x + 5, z + 7), beyond = dummy(ch.i, x + 10.5, z - 1);
  ch.i.drain();
  ch.i.cast(1, 1, { dx: 1, dy: 0, dz: 0 });
  const rush = ch.i.drain(), rushed = rush.find((e) => e.e === 'cast'), ran = ch.hero.x - x;
  check(`a charge takes the hero where it aims (${ran.toFixed(1)} m), on ground a walker reaches, striking what stands in its way — to the end of it — and not what stands aside`, ran > 5 && ran <= POWERS.charge.reach + 0.01 && ground.walkable(ground.cellAt(ch.hero.x, ch.hero.z)) && Math.abs(rushed.to[0] - ch.hero.x) < 1e-9 && rushed.t > 0 && rushed.t <= POWERS.charge.time + 1e-9 && !!rush.find((e) => e.e === 'hit' && e.m === inWay.id) && !!rush.find((e) => e.e === 'hit' && e.m === beyond.id) && !rush.find((e) => e.e === 'hit' && e.m === aside.id), { ran, to: rushed.to });
  check('…it shocks them and throws them aside', inWay.shockUntil > ch.i.now && Math.hypot(inWay.pushX, inWay.pushZ) > 3 && inWay.pushZ > 0);
  ch.i._harm(ch.hero, 50, inWay.id);
  check('…and nothing touches the hero meanwhile', ch.hero.integrity === ch.hero.integrityMax && ch.hero.shield === ch.hero.shieldMax && ch.i.drain().some((e) => e.e === 'dodge'));
  const bank = new Instance({ ground, seed: 52 }), hb = bank.join(1, { cls: 'guard', x: -197, y: ground.heightAt(-197, 60, 0), z: 60 });
  bank.cast(1, 1, { dx: 1, dy: 0, dz: 0 });
  check('…no further than the ground lets it: never into the water', ground.walkable(ground.cellAt(hb.x, hb.z)) && Math.hypot(hb.x + 197, hb.z - 60) < POWERS.charge.reach, [hb.x, hb.z]);
  const race = stand('guard', 53), slowed = race.i.spawn('spider', x + 40, z, {}), quick = race.i.spawn('spider', x + 40, z + 6, {});
  slowed.target = quick.target = 1; slowed.hp = quick.hp = 1e6; slowed.slowUntil = 1e9;
  run(race.i, 20);
  check('a slowed machine goes slower', (x + 40 - slowed.x) < (x + 40 - quick.x) * 0.75 && x + 40 - quick.x > 6, [x + 40 - slowed.x, x + 40 - quick.x]);

  // ---- the sixth power of each class (the key F)
  // a firestorm: a rain of meteors
  const FS = POWERS.firestorm, RAIN = FS.rain, rainy = stand('pyro'), under = dummy(rainy.i, x + 20, z), clear = dummy(rainy.i, x + 20, z + 40);
  under.speedTimes = clear.speedTimes = 0; // (held where they stand: a machine that is struck comes at once — out of the rain)
  rainy.i.drain();
  const rained = rainy.i.cast(1, 5, { dx: 1, dy: 0, dz: 0, px: x + 20, pz: z }), rainCast = rainy.i.drain().find((e) => e.e === 'cast');
  const rainLog = run(rainy.i, Math.ceil((FS.delay + RAIN.n * RAIN.every) * 10) + 3), booms = rainLog.filter((e) => e.e === 'boom');
  check(`a firestorm is a rain: ${RAIN.n} meteors — the first where one points, the others round it, one after the other`, rained.ok && rainCast.rain.length === RAIN.n - 1 && rainCast.rain.every((f, k) => Math.abs(f[3] - (FS.delay + (k + 1) * RAIN.every)) < 1e-6) && booms.length === RAIN.n
    && Math.hypot(booms[0].x - (x + 20), booms[0].z - z) < 1e-6 && booms.every((b) => Math.hypot(b.x - (x + 20), b.z - z) <= RAIN.spread + 1e-6) && new Set(booms.map((b) => `${b.x},${b.z}`)).size === RAIN.n && rainy.i.strikes.length === 0, { rainCast: rainCast.rain, booms: booms.length });
  const onIt = rainLog.filter((e) => e.e === 'hit' && e.m === under.id && e.k === 'fire').length;
  check(`…what stands there is struck again and again (${onIt} times) and set on fire — not what stands far from it`, onIt >= 2 && under.burnUntil > 0 && !rainLog.some((e) => e.e === 'hit' && e.m === clear.id), onIt);
  // a tempest: a storm that rides over the hero
  const TP = POWERS.tempest, tp = stand('storm'), round = [0, 1, 2, 3].map((k) => dummy(tp.i, x + 6 + k * 2, z + 4)), apart = dummy(tp.i, x + 60, z);
  tp.i.drain();
  const stormed = tp.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 }), rides = tp.i.drain().find((e) => e.e === 'cast');
  const bolts = run(tp.i, 30).filter((e) => e.e === 'bolt');
  check(`a tempest rides over the hero: lightning falls on the machines round it (${bolts.length} bolts in three seconds), drawn by lot — never on what is out of its reach`, stormed.ok && rides.t === TP.time && rides.r === TP.radius && tp.i.storms.length === 1 && bolts.length >= 10 && bolts.length <= Math.ceil(3 / TP.every + 1) * TP.most
    && new Set(bolts.map((b) => b.m)).size >= 3 && !bolts.some((b) => b.m === apart.id) && round.some((m) => m.shockUntil > 0), bolts.map((b) => b.m));
  tp.i.move(1, x + 57, ground.heightAt(x + 57, z, y), z);
  const followed = run(tp.i, 20).filter((e) => e.e === 'bolt');
  check('…it follows the hero where it goes', followed.length >= 3 && followed.every((b) => b.m === apart.id), followed.map((b) => b.m));
  run(tp.i, 35);
  check('…and is over after its time', tp.i.storms.length === 0 && !run(tp.i, 8).some((e) => e.e === 'bolt' || e.e === 'still'));
  const tf = stand('storm');
  dummy(tf.i, x + 5, z);
  tf.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 });
  run(tf.i, 5);
  tf.i._harm(tf.hero, 1e6, 0);
  check('a storm ends with who it rode over — and the page is told', run(tf.i, 3).some((e) => e.e === 'still' && e.who === 1) && tf.i.storms.length === 0);
  // a colossus: a surge
  const CO = POWERS.colossus, co = stand('guard'), ahead = dummy(co.i, x + 3, z), behind2 = dummy(co.i, x - 3, z);
  const blow = () => { co.hero.ready[0] = 0; co.hero.busyUntil = 0; co.i.drain(); co.i.cast(1, 0, { dx: 1, dy: 0, dz: 0 }); return co.i.drain(); };
  const plainBlow = blow();
  run(co.i, 20);
  co.hero.ready.fill(0); co.hero.busyUntil = 0; co.i.drain();
  const surged = co.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 }), giant = co.i.drain().find((e) => e.e === 'cast'), g1 = blow(), g2 = blow(), c1 = g1.find((e) => e.e === 'cast'), c2 = g2.find((e) => e.e === 'cast');
  check('a colossus: for ten seconds every swing of the hammer comes down on the ground — all round, with its wave', surged.ok && giant.t === CO.time && c1.n === 3 && c2.n === 3 && c1.wave.length === 3 && c2.r === POWERS.hammer.combo.radius
    && g1.some((e) => e.e === 'hit' && e.m === behind2.id) && plainBlow.find((e) => e.e === 'cast').n === 1 && !plainBlow.some((e) => e.e === 'hit' && e.m === behind2.id), { n: [c1.n, c2.n] });
  const mean = () => { let sum = 0; for (let k = 0; k < 4000; k++) sum += co.i._roll(co.hero, POWERS.hammer, ahead).n; return sum / 4000; };
  const strong = mean(), until = co.hero.surgeUntil;
  co.hero.surgeUntil = 0;
  const usual = mean();
  co.hero.surgeUntil = until;
  check(`…and everything it strikes is struck harder (${(strong / usual).toFixed(2)} times)`, Math.abs(strong / usual - CO.might) < 0.04, strong / usual);
  run(co.i, CO.time * 10 + 2);
  check('…then no more', blow().find((e) => e.e === 'cast').n === 1 && co.i.now >= until);
  const changer = stand('storm');
  changer.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 });
  changer.i.drain();
  check('a hero that changes class leaves its storm behind', changer.i.setClass(1, 'guard').ok && changer.i.storms.length === 0 && changer.i.drain().some((e) => e.e === 'still'));
  // (…and what made it a giant: the page is told of that too, which draws it one)
  changer.hero.ready.fill(0); changer.hero.energy = changer.hero.energyMax; changer.hero.busyUntil = 0; // (it is still busy with the cast before)
  changer.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 });
  changer.i.drain();
  const wasGiant = changer.hero.surgeUntil > changer.i.now, turnedPyro = changer.i.setClass(1, 'pyro').ok, toldSo = changer.i.drain().some((e) => e.e === 'still');
  check('…and a giant its size', wasGiant && turnedPyro && toldSo && changer.hero.surgeUntil === 0, { wasGiant, turnedPyro, toldSo });
  check('a hero with nothing going changes class without a word of it', changer.i.setClass(1, 'storm').ok && !changer.i.drain().some((e) => e.e === 'still'));
  const fallen = stand('guard');
  fallen.i.cast(1, 5, { dx: 1, dy: 0, dz: 0 });
  const giantThen = fallen.hero.surgeUntil > fallen.i.now;
  fallen.hero.safeUntil = 0; fallen.hero.shield = 0;
  fallen.i._harm(fallen.hero, 1e9);
  check('a giant that falls is one no more', giantThen && fallen.hero.dead && fallen.hero.surgeUntil === 0, { giantThen, dead: fallen.hero.dead, surge: fallen.hero.surgeUntil });

  // ---- more powers than slots: those a class knows besides the six it wears, put on in the town
  // a wall of fire
  const FW = POWERS.flamewall, B = TUNING.burn, waller = stand('pyro'), wi = waller.i;
  check('a class knows more powers than it wears: the Pyromancer its Flame Wall, which is not among its usual six', CLASSES.pyro.powers.includes('flamewall') && !CLASSES.pyro.slots.includes('flamewall') && FW.cls === 'pyro' && !FW.basic && !FW.great);
  const wallBuilt = wi.setBuild(1, ['ember', 'fireball', 'flamewall', 'meteor', 'combust', 'firestorm']);
  // (the wall is asked for 12 m east of the hero: it lies north to south there)
  const inWall = dummy(wi, x + 12, z + 5), offWall = dummy(wi, x + 12 + FW.width / 2 + 2.5, z), pastEnd = dummy(wi, x + 12, z + FW.length / 2 + 2.5);
  for (const m of [inWall, offWall, pastEnd]) m.speedTimes = 0;
  wi.drain();
  const wallUp = wi.cast(1, 2, { dx: 1, dy: 0, dz: 0, px: x + 12, pz: z }), wallCast = wi.drain().find((e) => e.e === 'cast'), W = wallCast.wall || [];
  check(`a wall of fire stands across the way, through where one points: ${FW.length} m from end to end, for ${FW.time} s`, wallBuilt.ok && wallUp.ok && wallCast.power === 'flamewall' && W.length === 4 && Math.abs(Math.hypot(W[2] - W[0], W[3] - W[1]) - FW.length) < 1e-6
    && Math.abs((W[0] + W[2]) / 2 - (x + 12)) < 1e-6 && Math.abs((W[1] + W[3]) / 2 - z) < 1e-6 && Math.abs(W[2] - W[0]) < 1e-6 && wallCast.t === FW.time && wi.zones.length === 1, { wallBuilt, wallUp, W });
  const wallLog = run(wi, 22), wallBites = wallLog.filter((e) => e.e === 'hit' && e.m === inWall.id && e.k === 'burn').length;
  check(`…what stands in it burns (${wallBites} bites in two seconds) and is on fire; not what stands beside it, nor past its end`, wallBites >= 3 && inWall.burnUntil > wi.now && inWall.hp < inWall.hpMax && offWall.hp === offWall.hpMax && !(offWall.burnUntil > 0) && pastEnd.hp === pastEnd.hpMax && !(pastEnd.burnUntil > 0), { wallBites, offWall: offWall.hp, pastEnd: pastEnd.hp });
  // (a machine that goes through it between two bites: put in the wall for one step only, right after a bite)
  const hasty2 = dummy(wi, x + 40, z - 5);
  hasty2.speedTimes = 0;
  while (wi.zones[0].tick - wi.now < B.tick - 0.05) wi.step();
  wi.drain();
  hasty2.x = x + 12; hasty2.z = z - 5;
  const gone = run(wi, 1);
  hasty2.x = x + 40;
  check('…whatever goes through it catches fire, however fast — between two bites of the wall as well', gone.some((e) => e.e === 'lit' && e.m === hasty2.id) && !gone.some((e) => e.e === 'hit' && e.m === hasty2.id) && hasty2.burnUntil > wi.now, { gone: gone.map((e) => e.e) });
  run(wi, Math.ceil(FW.time * 10));
  const lateOne = dummy(wi, x + 12, z + 3);
  lateOne.speedTimes = 0;
  const afterIt = run(wi, 12);
  check('…and the wall is gone when its time is up', wi.zones.length === 0 && !afterIt.some((e) => e.m === lateOne.id) && lateOne.hp === lateOne.hpMax);
  // (out of reach: no further than the power reaches; at one's own feet: across where one looks)
  const farCast = stand('pyro'), nearCast = stand('pyro');
  farCast.i.setBuild(1, ['ember', 'fireball', 'flamewall', 'meteor', 'combust', 'firestorm']); nearCast.i.setBuild(1, ['ember', 'fireball', 'flamewall', 'meteor', 'combust', 'firestorm']);
  farCast.i.drain(); nearCast.i.drain();
  farCast.i.cast(1, 2, { dx: 1, dy: 0, dz: 0, px: x + 500, pz: z }); nearCast.i.cast(1, 2, { dx: 0, dy: 0, dz: 1, px: x, pz: z });
  const Wf = farCast.i.drain().find((e) => e.e === 'cast').wall, Wn = nearCast.i.drain().find((e) => e.e === 'cast').wall;
  check('…asked for too far, it stands as far as the power reaches; at one\'s own feet, across where one looks', Math.abs((Wf[0] + Wf[2]) / 2 - (x + FW.range)) < 1e-6 && Math.abs(Wn[3] - Wn[1]) < 1e-6 && Math.abs(Math.abs(Wn[2] - Wn[0]) - FW.length) < 1e-6, { Wf, Wn });
  // a lightning rod: a storm that is planted
  {
    const RD = POWERS.rod, rodBuild = ['lash', 'arc', 'rod', 'thunder', 'flash', 'tempest'], rodder = stand('storm'), ri = rodder.i;
    check('…the Stormcaller its Lightning Rod', CLASSES.storm.powers.includes('rod') && !CLASSES.storm.slots.includes('rod') && RD.cls === 'storm' && RD.kind === 'storm' && RD.plant && !RD.basic && !RD.great);
    const rodWorn = ri.setBuild(1, rodBuild);
    // (planted 20 m east of the hero: two machines within its reach, one out of it, one beside the hero)
    const nearRod = dummy(ri, x + 23, z), nextRod = dummy(ri, x + 20, z + 7), outOfRod = dummy(ri, x + 20, z - RD.radius - 5), byHero = dummy(ri, x + 3, z + 2);
    for (const m of [nearRod, nextRod, outOfRod, byHero]) m.speedTimes = 0;
    ri.drain();
    const planted = ri.cast(1, 2, { dx: 1, dy: 0, dz: 0, px: x + 20, pz: z }), rodCast = ri.drain().find((e) => e.e === 'cast'), rodBolts = run(ri, 30).filter((e) => e.e === 'bolt');
    check(`a lightning rod is planted where one points, for ${RD.time} s: it strikes the machine nearest to it, again and again (${rodBolts.length} bolts in three seconds) — not what is out of its reach, nor what stands by the hero`, rodWorn.ok && planted.ok && rodCast.power === 'rod' && rodCast.rod > 0 && rodCast.px === x + 20 && rodCast.pz === z && rodCast.t === RD.time && rodCast.r === RD.radius && ri.storms.length === 1
      && rodBolts.length >= 3 && rodBolts.length <= Math.ceil(3 / RD.every) + 1 && rodBolts.every((b) => b.m === nearRod.id && b.rod === rodCast.rod) && nearRod.hp < nearRod.hpMax && nearRod.shockUntil > 0 && nextRod.hp === nextRod.hpMax && outOfRod.hp === outOfRod.hpMax && byHero.hp === byHero.hpMax, { rodWorn, planted, rodCast, bolts: rodBolts.map((b) => b.m) });
    ri.move(1, x - 30, ground.heightAt(x - 30, z, y), z);
    const stayed = run(ri, 20).filter((e) => e.e === 'bolt');
    check('…it stays where it was planted: the hero goes away, it strikes on', stayed.length >= 2 && stayed.every((b) => b.m === nearRod.id) && ri.storms[0].x === x + 20 && ri.storms[0].z === z, stayed.map((b) => b.m));
    nearRod.dead = true;
    const onNext = run(ri, 20).filter((e) => e.e === 'bolt');
    check('…and when the nearest is down, the next one is struck', onNext.length >= 2 && onNext.every((b) => b.m === nextRod.id), onNext.map((b) => b.m));
    run(ri, Math.ceil(RD.time * 10) - 70 + 2);
    check('…it is gone when its time is up', ri.storms.length === 0 && !run(ri, 10).some((e) => e.e === 'bolt' || e.e === 'still'));
    // (a rod and a tempest at once; a second rod takes the place of the first; too far: as far as the power reaches)
    const both = stand('storm'), bi = both.i;
    bi.setBuild(1, rodBuild);
    dummy(bi, x + 5, z).speedTimes = 0;
    const overIt = bi.cast(1, 5, { dx: 1, dy: 0, dz: 0 });
    fresh(both.hero);
    const rod1 = bi.cast(1, 2, { dx: 1, dy: 0, dz: 0, px: x + 6, pz: z }), two = bi.storms.length, first = bi.storms.find((k) => k.id)?.id;
    fresh(both.hero); bi.drain();
    const rod2 = bi.cast(1, 2, { dx: 0, dy: 0, dz: 1, px: x, pz: z + 500 }), again = bi.drain().find((e) => e.e === 'cast'), rods = bi.storms.filter((k) => k.id);
    check('a rod and a tempest go together; a second rod takes the place of the first — no further than the power reaches', overIt.ok && rod1.ok && rod2.ok && two === 2 && bi.storms.length === 2 && rods.length === 1 && rods[0].id === again.rod && rods[0].id !== first && Math.abs(rods[0].z - (z + RD.range)) < 1e-6 && Math.abs(rods[0].x - x) < 1e-6, { two, storms: bi.storms.length, rods: rods.length });
    // (asked for on a machine: beside it, between it and who plants it)
    const onOne = stand('storm'), oi = onOne.i, body = dummy(oi, x + 12, z);
    oi.setBuild(1, rodBuild); body.speedTimes = 0;
    oi.cast(1, 2, { dx: 1, dy: 0, dz: 0, px: body.x, pz: body.z });
    const beside = oi.storms.find((k) => k.id);
    check('…pointed at a machine, the rod is planted beside it — on the side of who plants it —, not inside it', !!beside && Math.abs(Math.hypot(beside.x - body.x, beside.z - body.z) - (body.radius + 1)) < 1e-6 && beside.x < body.x && Math.abs(beside.z - z) < 1e-6, beside && { x: beside.x - x, z: beside.z - z, r: body.radius });
    bi._harm(both.hero, 1e9, 0);
    check('…and both end with who cast them', run(bi, 3).some((e) => e.e === 'still' && e.who === 1) && bi.storms.length === 0);
  }
  // a whirlwind: a storm that is the hero itself, turning
  {
    const WH = POWERS.whirl, spinner = stand('guard'), si = spinner.i;
    check('…the Guardian its Whirlwind', CLASSES.guard.powers.includes('whirl') && !CLASSES.guard.slots.includes('whirl') && WH.cls === 'guard' && WH.kind === 'storm' && WH.spin && !WH.plant && !WH.basic && !WH.great);
    const spinWorn = si.setBuild(1, ['hammer', 'charge', 'whirl', 'aegis', 'quake', 'colossus']);
    // (three machines within its reach, all round the hero, and one out of it)
    const close = [[3, 0], [-2.5, 2], [0, -3.5]].map(([ox, oz]) => dummy(si, x + ox, z + oz)), away = dummy(si, x + WH.radius + 4, z);
    for (const m of [...close, away]) m.speedTimes = 0;
    si.drain();
    const spun = si.cast(1, 2, { dx: 1, dy: 0, dz: 0 }), spinCast = si.drain().find((e) => e.e === 'cast'), turns = run(si, 20).filter((e) => e.e === 'bolt');
    check(`a whirlwind: for ${WH.time} s everything within reach of the hero is struck at every turn (${turns.length} blows in two seconds on three machines) — not what is out of it`, spinWorn.ok && spun.ok && spinCast.power === 'whirl' && spinCast.t === WH.time && spinCast.r === WH.radius && !spinCast.rod
      && close.every((m) => turns.filter((b) => b.m === m.id).length >= 4 && m.hp < m.hpMax) && !turns.some((b) => b.m === away.id) && away.hp === away.hpMax, { spinWorn, spun, turns: turns.map((b) => b.m) });
    si.move(1, x + WH.radius + 5, ground.heightAt(x + WH.radius + 5, z, y), z);
    const carried = run(si, 12).filter((e) => e.e === 'bolt');
    check('…it goes where the hero goes', carried.length >= 2 && carried.every((b) => b.m === away.id), carried.map((b) => b.m));
    run(si, Math.ceil(WH.time * 10) - 32 + 2);
    check('…and is over after its time', si.storms.length === 0 && !run(si, 8).some((e) => e.e === 'bolt' || e.e === 'still'));
  }
  // ---- two more classes: the Cryomancer (cold: what is slowed, what is frozen) and the Voidwalker (in and out)
  {
    const cryo = stand('cryo').hero, vw = stand('void').hero, five = Object.keys(CLASSES);
    check(`five classes (${five.map((k) => CLASSES[k].name).join(', ')}): each knows seven powers of its own and wears six, the sixth its greatest; each power is of a kind the rules know, and has its card`,
      five.length === 5 && five.every((k) => { const c = CLASSES[k]; return c.powers.length === 7 && c.slots.length === 6 && c.slots.every((id) => c.powers.includes(id)) && c.powers.every((id) => POWERS[id] && POWERS[id].cls === k) && POWERS[c.slots[0]].basic && POWERS[c.slots[5]].great && c.powers.filter((id) => POWERS[id].great).length === 1; })
      && new Set(Object.values(POWERS).map((p) => p.element)).size === 5 && cryo.slots.join() === CLASSES.cryo.slots.join() && vw.slots.join() === CLASSES.void.slots.join() && vw.mod.speed > cryo.mod.speed && cryo.shieldMax > pyro.shieldMax,
      five.map((k) => [k, CLASSES[k].powers.length, CLASSES[k].slots.length]));
    // what a component gives frost and the void
    {
      const s = stand('cryo'), before = s.hero.mod.frost;
      s.hero.gear.reactor = { b: 'rime', l: 3, r: 1, a: [['freezing', 8]] };
      s.i._stats(s.hero);
      const v = stand('void');
      v.hero.gear.reactor = { b: 'hollow', l: 3, r: 0, a: [] };
      v.i._stats(v.hero);
      check('components give frost and the void as they give fire: a cell of each, a word before a name for each', before === 1 && s.hero.mod.frost > 1.14 && s.hero.mod.void === 1 && v.hero.mod.void > 1.06 && validItem(s.hero.gear.reactor) && validItem(v.hero.gear.reactor) && /frost/.test(itemLines(s.hero.gear.reactor).join()) && /Void Cell/.test(itemName(v.hero.gear.reactor)), { frost: s.hero.mod.frost, void: v.hero.mod.void, lines: itemLines(s.hero.gear.reactor) });
    }
    // cold: a shard slows what it hits; a nova freezes what is round — it neither moves nor strikes, loses the blow
    // it was winding up, and takes more; a Guardian is only slowed
    {
      const s = stand('cryo'), far = dummy(s.i, x + 12, z);
      far.target = 1; far.next = 0; far.def = { ...far.def, aggro: 40 };
      run(s.i, 2);
      const d0 = Math.hypot(far.x - x, far.z - z);
      run(s.i, 5);
      const quick = d0 - Math.hypot(far.x - x, far.z - z); // (what it covers in half a second, coming at the hero)
      fresh(s.hero);
      s.i.cast(1, 0, aimAt(s.hero, far));
      let n = 0;
      while (!(far.slowUntil > s.i.t) && n++ < 12) run(s.i, 1);
      const d1 = Math.hypot(far.x - x, far.z - z);
      run(s.i, 5);
      const slowed = d1 - Math.hypot(far.x - x, far.z - z);
      // (a nova: the machine is brought beside the hero, winding up its bite)
      const t = stand('cryo'), near = t.i.spawn('spider', x + 2, z, {}), boss = t.i.spawn('warden', x - 5, z, {});
      near.hp = near.hpMax = 1e6; boss.hp = boss.hpMax = 1e6; boss.target = 0; boss.def = { ...boss.def, aggro: 0 };
      let m = 0;
      while (near.state !== STATE.windup && m++ < 60) run(t.i, 1);
      const winding = near.state === STATE.windup, full = t.hero.shield + t.hero.integrity;
      fresh(t.hero);
      const slot = t.hero.slots.indexOf('frostnova');
      t.i.cast(1, slot, { dx: 1, dy: 0, dz: 0 });
      const ev = t.i.drain(), at = [near.x, near.z], F = POWERS.frostnova.freeze;
      const log = run(t.i, Math.round(F * 10) - 2), still = near.x === at[0] && near.z === at[1] && !log.some((e) => e.e === 'hurt' && e.by === near.id) && near.frozenUntil > t.i.t;
      const plain = (() => { near.frozenUntil = 0; near.hp = near.hpMax; t.i._hurt(near, 100, 1); return near.hpMax - near.hp; })();
      const iced = (() => { near.frozenUntil = t.i.t + 1; near.hp = near.hpMax; t.i._hurt(near, 100, 1); return near.hpMax - near.hp; })();
      near.frozenUntil = 0;
      const thawed = run(t.i, 40).some((e) => e.e === 'hurt' && e.by === near.id);
      check(`cold: an Ice Shard slows what it hits (${slowed.toFixed(1)} m in half a second instead of ${quick.toFixed(1)}); a Frost Nova freezes what is round the hero for ${F} s — it neither moves nor strikes, the blow it was winding up is lost, and it takes more (${iced} for ${plain}); it thaws, and bites again; a Guardian is not frozen, only slowed`,
        quick > 1.5 && slowed < quick * 0.75 && slowed > 0 && winding && ev.some((e) => e.e === 'frozen' && e.m === near.id && e.t === F) && !ev.some((e) => e.e === 'frozen' && e.m === boss.id) && still && iced === Math.round(100 * TUNING.freeze.times) && plain === 100 && thawed
        && !(boss.frozenUntil > 0) && boss.slowUntil > 0 && t.hero.shield + t.hero.integrity <= full, { quick, slowed, winding, still, plain, iced, thawed, boss: [boss.frozenUntil, boss.slowUntil] });
    }
    // a spear of ice: what it strikes is frozen where it stands — and what stands round it, not what stands further off
    {
      const s = stand('cryo'), hit = dummy(s.i, x + 12, z), beside = dummy(s.i, x + 13.6, z + 1.4), off = dummy(s.i, x + 12, z + 14), F = POWERS.spike.freeze;
      for (const m of [hit, beside, off]) m.def = { ...m.def, fixed: true };
      fresh(s.hero);
      const r = s.i.cast(1, s.hero.slots.indexOf('spike'), aimAt(s.hero, hit)), log = run(s.i, 12), frozen = log.filter((e) => e.e === 'frozen');
      check(`a Glacial Spike freezes the machine it strikes for ${F} s — and those round it, not what stands further off`,
        r.ok && frozen.some((e) => e.m === hit.id && e.t === F) && frozen.some((e) => e.m === beside.id) && !frozen.some((e) => e.m === off.id) && hit.frozenUntil > 0 && log.some((e) => e.e === 'hit' && e.m === hit.id),
        { frozen: frozen.map((e) => e.m), hit: hit.id, beside: beside.id });
    }
    // a blizzard: planted where one points, it strikes everything in it again and again, and slows it
    {
      const s = stand('cryo'), B = POWERS.blizzard, a = dummy(s.i, x + 14, z), b = dummy(s.i, x + 17, z + 2), out = dummy(s.i, x + 14, z + B.radius + 6);
      for (const m of [a, b, out]) m.def = { ...m.def, fixed: true }; // (they stand where they are: what is struck comes at who struck it)
      s.hero.slots[4] = 'blizzard'; fresh(s.hero);
      const r = s.i.cast(1, 4, { dx: 1, dy: 0, dz: 0, px: x + 15, pz: z });
      const cast = s.i.drain().find((e) => e.e === 'cast'), log = run(s.i, Math.round(B.time * 10) + 4), bolts = log.filter((e) => e.e === 'bolt');
      check(`a Blizzard stays where one points for ${B.time} s: everything in it is struck again and again (${bolts.filter((e) => e.m === a.id).length} and ${bolts.filter((e) => e.m === b.id).length} times), and slowed — what is outside is not; then it is over`,
        r.ok && !!cast.rod && Math.abs(cast.px - (x + 15)) < 4 && bolts.filter((e) => e.m === a.id).length >= 12 && bolts.filter((e) => e.m === b.id).length >= 12 && !bolts.some((e) => e.m === out.id) && a.slowUntil > 0 && !(out.slowUntil > 0) && s.i.storms.length === 0, { r, bolts: bolts.length });
    }
    // the Voidwalker: a blade that mends the shield on what it cuts; a step that strikes where it leaves and where it
    // arrives; a hole in the world that drags in what is near
    {
      const s = stand('void'), R = POWERS.riftblade, near = dummy(s.i, x + 2, z);
      s.hero.shield = 10;
      fresh(s.hero);
      s.i.cast(1, 0, aimAt(s.hero, near));
      const cut = s.hero.shield;
      fresh(s.hero);
      near.dead = true; s.i.drain();
      s.i.cast(1, 0, { dx: 1, dy: 0, dz: 0 }); // (a swing at nothing: nothing mended)
      const air = s.hero.shield;
      // the step
      const t = stand('void'), P = POWERS.riftstep, here = dummy(t.i, x + 1.5, z), there = dummy(t.i, x + P.reach + 1.5, z), between = dummy(t.i, x + P.reach / 2, z + 0.5);
      fresh(t.hero);
      const slotStep = t.hero.slots.indexOf('riftstep'), r = t.i.cast(1, slotStep, { dx: 1, dy: 0, dz: 0 });
      const ev = t.i.drain(), struck = ev.filter((e) => e.e === 'hit').map((e) => e.m), went = Math.hypot(t.hero.x - x, t.hero.z - z);
      // the hole in the world
      const u = stand('void'), S = POWERS.singularity, edge = dummy(u.i, x + 20 + S.blast - 1.5, z), slotS = u.hero.slots.indexOf('singularity');
      fresh(u.hero);
      u.i.cast(1, slotS, { dx: 1, dy: 0, dz: 0, px: x + 20, pz: z });
      const e0 = Math.hypot(edge.x - (x + 20), edge.z - z), log = run(u.i, 16), e1 = Math.hypot(edge.x - (x + 20), edge.z - z);
      check(`the Voidwalker: each cut of its blade that lands mends its shield (+${cut - 10}; a swing at nothing: +${air - cut}); its step strikes what stands where it leaves and where it arrives, ${went.toFixed(0)} m on — not what is between; its hole in the world drags in what is near (from ${e0.toFixed(1)} m to ${e1.toFixed(1)}), strikes and slows it`,
        cut === 10 + R.siphon && air === cut && r.ok && Math.abs(went - P.reach) < 1.01 && struck.includes(here.id) && struck.includes(there.id) && !struck.includes(between.id) && ev.find((e) => e.e === 'cast').both === 1 && here.slowUntil > 0
        && log.some((e) => e.e === 'hit' && e.m === edge.id) && e1 < e0 - 3 && edge.slowUntil > 0, { cut, air, went, struck, e0, e1 });
    }
  }
}

// ---- heavy machines, and the Guardian
{
  const x = -205, z = -60, y = ground.heightAt(x, z, 0);
  // a slam: told before it lands
  const slam = (stay) => {
    const i = new Instance({ ground, seed: 71 }), h = i.join(1, { x, y, z }), m = i.spawn('golem', x + 2.5, z, {});
    m.target = 1; m.next = 0;
    let wind = null, struck = false, landed = false;
    for (let k = 0; k < 40 && !landed; k++) {
      for (const e of run(i, 1)) { if (e.e === 'wind') wind = e; if (e.e === 'hurt') struck = true; if (e.e === 'slam') landed = true; }
      if (wind && !stay) i.move(1, x - 12, ground.heightAt(x - 12, z, y), z); // (out of the ring, well before it lands)
    }
    return { wind, struck, landed };
  };
  const stayed = slam(true), left = slam(false);
  check('a slam is told before it lands, with where it will', !!stayed.wind && stayed.wind.r > 3 && stayed.wind.t >= 0.9 && Number.isFinite(stayed.wind.x) && stayed.landed, stayed.wind);
  check('who stays in the ring is struck; who has left it by then is not', stayed.struck && left.landed && !left.struck, { stayed: stayed.struck, left: left.struck });

  // the Guardian of the territory
  const inst = make(7), e = WEST.entry, bossCamp = inst.camps.filter((c) => c.boss);
  const furthest = inst.camps.reduce((a, b) => (Math.hypot(b.x - e.x, b.z - e.z) > Math.hypot(a.x - e.x, a.z - e.z) ? b : a));
  check('one camp of the territory is its Guardian\'s: the furthest from the way in', bossCamp.length === 1 && bossCamp[0] === furthest);
  const c = bossCamp[0], h = inst.join(1, { x: c.x + 22, y: ground.heightAt(c.x + 22, c.z, 0), z: c.z, level: 4 });
  h.integrityMax = h.integrity = 1e7; // (a hero that does not fall: the Guardian is looked at, not the fight)
  run(inst, 2);
  const mine = () => inst.monsters.filter((m) => m.camp === c.i), boss = mine()[0];
  check('who comes near wakes it — alone', mine().length === 1 && boss.def.boss && boss.fam === 'warden' && boss.hp === boss.hpMax && boss.hp > 2000, mine().map((m) => m.fam));
  // it throws a volley at who keeps away
  inst.move(1, boss.x + 18, ground.heightAt(boss.x + 18, boss.z, 0), boss.z);
  boss.volleyAt = 0;
  const far = run(inst, 25), volley = far.filter((ev) => ev.e === 'shot' && ev.m === boss.id);
  check(`it throws a volley — ${volley.length} shots in a fan — at who keeps away`, volley.length === MONSTERS.warden.volley.n && new Set(volley.map((s) => `${s.dx.toFixed(2)} ${s.dz.toFixed(2)}`)).size === MONSTERS.warden.volley.n, volley.length);
  // …and slams who comes near
  let slammed = false;
  for (let k = 0; k < 120 && !slammed; k++) { inst.move(1, boss.x + 2, boss.y, boss.z); slammed = run(inst, 1).some((ev) => ev.e === 'slam' && ev.m === boss.id); }
  check('it slams who comes near', slammed);
  // not thrown back, not stopped
  const at = [boss.x, boss.z];
  inst._push(boss, boss.x + 1, boss.z, 50);
  boss.state = STATE.windup; boss.until = inst.t + 5;
  inst._shock(boss, 3);
  check('it is not thrown back, and shock does not stop it', boss.pushX === 0 && boss.pushZ === 0 && boss.state === STATE.windup && boss.x === at[0], [boss.pushX, boss.state]);
  boss.state = STATE.chase; boss.shockUntil = 0;
  // phases, rage
  const count = (k) => MONSTERS.warden.phases[k].adds.filter((v) => typeof v === 'number').reduce((s, v) => s + v, 0); // (how many it calls, by the table)
  inst.drain();
  inst._hurt(boss, boss.hpMax * 0.36, 1);
  const p1 = inst.drain(), adds1 = mine().length - 1;
  inst._hurt(boss, boss.hpMax * 0.33, 1);
  const p2 = inst.drain(), adds2 = mine().length - 1 - adds1;
  check(`at two thirds of its health it calls machines to it (${adds1}), at one third again (${adds2})`, p1.some((ev) => ev.e === 'phase' && ev.n === 1) && adds1 === count(0) && p2.some((ev) => ev.e === 'phase' && ev.n === 2) && adds2 === count(1) && !p1.some((ev) => ev.e === 'enrage'), { adds1, adds2 });
  inst._hurt(boss, boss.hpMax * 0.1, 1);
  check('under a quarter it rages: everything comes faster', inst.drain().some((ev) => ev.e === 'enrage') && boss.enraged && boss.haste > 1.2);
  // left alone, it is whole again
  inst.move(1, c.x + 300, 0, c.z);
  run(inst, 30);
  check('left alone, it lets go and is whole again — its rage gone', boss.hp === boss.hpMax && boss.target === 0 && boss.phase === 0 && !boss.enraged && boss.haste === 1, [boss.hp, boss.phase]);
  // fallen: its core, once
  inst.move(1, boss.x + 6, boss.y, boss.z);
  run(inst, 2);
  inst.drain();
  inst._hurt(boss, 1e9, 1);
  const end = inst.drain(), core = end.filter((ev) => ev.e === 'core'), found = end.filter((ev) => ev.e === 'drop');
  check('fallen, it is said — and it yields its core, and a Legendary component, to who was there', end.some((ev) => ev.e === 'boss') && core.length === 1 && core[0].core === 'ember' && h.cores.join() === 'ember' && found.some((ev) => ev.item.r >= 3) && found.every((ev) => ev.item.r >= 1), found.map((ev) => ev.item.r));
  check('…a great deal of experience too', end.some((ev) => ev.e === 'xp' && ev.n >= MONSTERS.warden.xp));
  const second = make(8), h2 = second.join(1, { ...inst.character(1), x: 0, y: 0, z: 0 }), c2 = second.camps.find((k) => k.boss);
  check('the core is kept with the hero; a core nobody yields is not', h2.cores.join() === 'ember' && new Instance({ ground, seed: 9 }).join(1, { cores: ['ember', 'made-up', 'ember'] }).cores.join() === 'ember');
  second.move(1, c2.x + 8, ground.heightAt(c2.x + 8, c2.z, 0), c2.z);
  run(second, 2);
  second.drain();
  second._hurt(second.monsters.find((m) => m.def.boss), 1e9, 1);
  const again = second.drain();
  check('the second time it yields no core — a Rare component at least', !again.some((ev) => ev.e === 'core') && again.filter((ev) => ev.e === 'drop').some((ev) => ev.item.r >= 2), again.filter((ev) => ev.e === 'drop').map((ev) => ev.item.r));
}

// ---- ranks and modifiers
{
  const x = -205, z = -60, y = ground.heightAt(x, z, 0);
  const inst = new Instance({ ground, seed: 81 }), h = inst.join(1, { x, y, z });
  const of = (rank) => Array.from({ length: 30 }, () => inst.spawn('spider', x + 20, z, { rank, spread: 8 }));
  const counts = [0, 1, 2, 3].map((r) => of(r));
  check('a machine has as many modifiers as its rank — an ordinary one none, a Legendary three —, all different', counts.every((list, r) => list.every((m) => m.mods.length === r && new Set(m.mods).size === r && m.mods.every((id) => MODIFIERS[id]))), counts.map((list) => list[0].mods));
  check('…not always the same ones', new Set(counts[1].map((m) => m.mods[0])).size >= 3);
  check('a Guardian has none, whatever its rank', inst.spawn('warden', x + 20, z, { rank: 3 }).mods.length === 0);
  check('what the page is told of a machine says which', inst.brief(counts[2][0]).mods.length === 2);
  const packs = make(83);
  packs.join(1, { x: 0, y: 0, z: 0 });
  let ranks = [0, 0, 0, 0];
  for (const c of packs.camps) { if (!c.boss) { packs._fill(c); } }
  for (const m of packs.monsters) ranks[m.rank]++;
  check(`in the camps most are ordinary, a few are not (${ranks.join(', ')})`, ranks[0] > (ranks[1] + ranks[2] + ranks[3]) * 4 && ranks[1] + ranks[2] + ranks[3] >= 1, ranks);
  for (const m of [...inst.monsters]) { m.dead = true; }
  run(inst, 1);

  const one = (id, extra = {}) => { const m = inst.spawn('spider', x + 12, z, { mods: [id], ...extra }); m.next = 1e9; return m; };
  const plain = inst.spawn('spider', x + 12, z + 4, { mods: [] });
  plain.next = 1e9;
  const hasted = one('hasted'), plated = one('plated'), mending = one('mending');
  check('Hasted: faster on its legs and between its blows', hasted.speedTimes === MODIFIERS.hasted.speed && hasted.haste === MODIFIERS.hasted.haste && plain.speedTimes === 1 && plain.haste === 1);
  inst.drain();
  inst._hurt(plated, 20, 1); inst._hurt(plain, 20, 1);
  const took = inst.drain().filter((e) => e.e === 'hit');
  check('Plated: more health, and it takes less from every hit', plated.hpMax === Math.round(plain.hpMax * MODIFIERS.plated.hp) && took[0].n === 15 && took[1].n === 20, took.map((e) => e.n));
  mending.hp = 10;
  for (const m of inst.monsters) m.target = 0;
  h.dead = true; // (nobody to fight: only time goes by)
  run(inst, 20);
  check('Mending: its health comes back by itself', mending.hp > 10 + mending.hpMax * MODIFIERS.mending.regen * 1.8 && plain.hp === plain.hpMax - 20, [mending.hp, plain.hp]);
  h.dead = false;
  // volatile: it bursts where it fell, a moment later
  const v = one('volatile'), at = [v.x, v.z];
  inst.move(1, v.x + 1.5, y, v.z);
  inst.drain();
  inst._hurt(v, 1e6, 1);
  const fell = inst.drain(), ring = fell.find((e) => e.e === 'wind' && e.r);
  const first = run(inst, 5), then = run(inst, 6);
  check('Volatile: fallen, a ring says where it will burst — and who stays in it is struck', !!ring && Math.abs(ring.r - MODIFIERS.volatile.burst.radius) < 1e-9 && Math.hypot(ring.x - at[0], ring.z - at[1]) < 1e-9 && !first.some((e) => e.e === 'hurt') && then.some((e) => e.e === 'slam') && then.some((e) => e.e === 'hurt' && e.who === 1), { ring, then: then.map((e) => e.e) });
  const v2 = one('volatile');
  inst.move(1, v2.x + 1.5, y, v2.z);
  inst._hurt(v2, 1e6, 1);
  inst.move(1, v2.x + 30, y, v2.z);
  check('…who has left it is not', !run(inst, 12).some((e) => e.e === 'hurt' && e.who === 1));
  // splitting
  const s = one('splitting'), before = inst.monsters.filter((m) => !m.dead).length;
  inst.drain();
  inst._hurt(s, 1e6, 1);
  const born = inst.drain().filter((e) => e.e === 'spawn').map((e) => inst.monsters.find((m) => m.id === e.m.id));
  check('Splitting: fallen, two smaller ones of its family stand where it was', born.length === MODIFIERS.splitting.split && born.every((m) => m.fam === 'spider' && m.size < 1 && m.hpMax < plain.hpMax && m.mods.length === 0 && Math.hypot(m.x - s.x, m.z - s.z) < 4), born.map((m) => [m.fam, m.size, m.hpMax]));
  inst.drain();
  for (const m of born) inst._hurt(m, 1e6, 1);
  check('…which do not split again', !inst.drain().some((e) => e.e === 'spawn'));
}

// ---- the owner's tuning
{
  const tables = { TUNING: JSON.parse(JSON.stringify(TUNING)), POWERS: JSON.parse(JSON.stringify(POWERS)), MONSTERS: JSON.parse(JSON.stringify(MONSTERS)), CLASSES };
  const before = JSON.parse(JSON.stringify(tables));
  const n = applyTuning(tables, { TUNING: { hero: { integrity: 150, nothing: 9, crit: 'a lot' }, dash: { charges: 3 } }, POWERS: { ember: { damage: [20, 30], name: 'Hacked', cooldown: null }, made_up: { cost: 1 } }, MONSTERS: { spider: { hp: 45, attack: { damage: [1, 2, 3] } } } });
  check('a tuning changes the numbers that are there, each by a number — and nothing else', n === 5 && tables.TUNING.hero.integrity === 150 && tables.TUNING.dash.charges === 3 && tables.POWERS.ember.damage.join() === '20,30' && tables.MONSTERS.spider.hp === 45
    && tables.POWERS.ember.name === 'Ember' && tables.POWERS.ember.cooldown === POWERS.ember.cooldown && tables.TUNING.hero.crit === TUNING.hero.crit && !('nothing' in tables.TUNING.hero) && !tables.POWERS.made_up && tables.MONSTERS.spider.attack.damage.join() === MONSTERS.spider.attack.damage.join(), n);
  const tuned = new Instance({ ground, seed: 3, tables }), h = tuned.join(1, { x: -200, y: 0, z: -40 }), m = tuned.spawn('spider', -190, -40, {});
  check('the rules play by the tuned numbers', h.integrityMax === 150 && h.dashes === 3 && m.hpMax === 45);
  const diff = diffTuning(before, tables);
  check('what was changed can be told — and laid over the game as delivered gives the same', JSON.stringify(diff) === JSON.stringify({ TUNING: { hero: { integrity: 150 }, dash: { charges: 3 } }, POWERS: { ember: { damage: [20, 30] } }, MONSTERS: { spider: { hp: 45 } } }) && (() => { const again = JSON.parse(JSON.stringify(before)); applyTuning(again, diff); return JSON.stringify(again) === JSON.stringify(tables); })(), diff);
  check('the tables of the game itself were not touched by it', TUNING.hero.integrity === 100 && POWERS.ember.damage.join() === '10,14');
}

// ---- what a step costs
{
  const inst = new Instance({ ground, seed: 31 }), x = -215, z = 60, h = inst.join(1, { x, y: ground.heightAt(x, z, 0), z });
  for (let i = 0; i < 60; i++) inst.spawn(i % 3 ? 'spider' : 'drone', x + 18, z, { spread: 16 });
  inst.drain();
  for (let i = 0; i < 20; i++) inst.step(); // (warming up)
  const t0 = performance.now(), steps = 300;
  for (let i = 0; i < steps; i++) {
    inst.move(1, x + Math.sin(i / 20) * 12, h.y, z + Math.cos(i / 20) * 12);
    if (i % 3 === 0 && inst.monsters.length) { h.energy = h.energyMax; inst.cast(1, 0, aimAt(h, inst.monsters[i % inst.monsters.length])); }
    h.integrity = h.integrityMax; h.dead = false;
    inst.step(); inst.drain();
  }
  const ms = (performance.now() - t0) / steps;
  check(`sixty machines awake round a hero: a step takes ${ms.toFixed(2)} ms (ten a second: ${(ms * 10).toFixed(1)} ms of work a second)`, ms < 2, ms);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
