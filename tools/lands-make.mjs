// Makes the planet of World in Pieces — and WRITES A TRACKED FILE: src/world/zones/games/lands/planet.js (the 130
// lands of the game: where the heart of each is, its region, its neighbours by land, the borders that mountains or
// a lake shut, its coast, its ground, its cities, what it yields; and the fords between regions). The planet is
// invented: no land of it is anywhere. Everything is drawn from one seed: run again, it writes the same file — a
// planet is changed by changing SEED here, and every game ever played is on the planet of the file.
// usage: node tools/lands-make.mjs [--seed=7] [--picture=some.png] [--dry] [--check]
//        (--dry: say what it would write, write nothing; --check: write nothing, and fail if the file is not what it would write)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fromLatLon, toLatLon, dot, angle, icosphere, landOf, edgesOf, ragged } from '../src/world/zones/games/lands/globe.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const SEED = Number(opt.seed ?? 7), REACH = 0.16, LEVEL = 5;
const rng32 = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// the seven regions: one round each pole, five in a ring — a metal each, and the ending of the names of its lands
const REGIONS = [
  { name: 'The Chrome Wastes', suffix: 'onia', at: [66, 15], n: 18, polar: true },
  { name: 'The Pewter Isles', suffix: 'holm', at: [-64, -150], n: 18, polar: true },
  { name: 'The Brass Reaches', suffix: 'land', at: [14, -160], n: 20 },
  { name: 'The Copper Crown', suffix: 'shire', at: [-13, -88], n: 19 },
  { name: 'The Iron Shelf', suffix: 'burg', at: [15, -16], n: 19 },
  { name: 'The Cobalt Steppe', suffix: 'stan', at: [-12, 56], n: 18 },
  { name: 'The Zinc Shallows', suffix: 'mark', at: [16, 128], n: 18 },
];
// (the names of the lands: a part of a machine and the ending of its region — no such place is anywhere)
const STEMS = ['Gasket', 'Sprocket', 'Solder', 'Ampere', 'Dynamo', 'Ratchet', 'Turbine', 'Flange', 'Gimbal', 'Lathe', 'Nozzle', 'Pulley', 'Rotor', 'Spanner', 'Diode', 'Tappet', 'Rivet', 'Piston', 'Girder', 'Camshaft', 'Gudgeon', 'Grommet', 'Ferrule', 'Cotter', 'Torque', 'Farad', 'Joule', 'Lumen', 'Capstan', 'Clevis', 'Dowel', 'Swivel', 'Trunnion', 'Mandrel', 'Collet', 'Reamer', 'Caliper', 'Stator', 'Solenoid', 'Rheostat', 'Triode', 'Klystron', 'Magneto'];
const named = (stem, suffix) => (/^[aeiou]/.test(suffix) ? stem.replace(/[aeiou]+$/, '') : stem) + suffix;
const TERRAIN = ['plains', 'forest', 'hills', 'mountains', 'desert', 'marsh', 'ice'];

function make(seed) {
  const R = rng32(seed * 7919 + 17), ball = icosphere(LEVEL);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // ---- the hearts of the lands: thrown into a round of each region with lobes, none too near another
  const centres = REGIONS.map((r) => fromLatLon(r.at[0] + (R() - 0.5) * 8, r.at[1] + (R() - 0.5) * 10)), hearts = [], regionOf = [];
  REGIONS.forEach((r, ri) => {
    const c = centres[ri], up = Math.abs(c[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    let e1 = [up[1] * c[2] - up[2] * c[1], up[2] * c[0] - up[0] * c[2], up[0] * c[1] - up[1] * c[0]]; const l1 = Math.hypot(...e1); e1 = e1.map((v) => v / l1);
    const e2 = [c[1] * e1[2] - c[2] * e1[1], c[2] * e1[0] - c[0] * e1[2], c[0] * e1[1] - c[1] * e1[0]];
    const alpha = 0.53 * Math.sqrt(r.n / 19), p1 = R() * 6.28, p2 = R() * 6.28;
    let placed = 0, tries = 0;
    while (placed < r.n && tries++ < 60000) {
      const phi = R() * 6.2832, far = alpha * (0.85 + 0.15 * Math.sin(2 * phi + p1) + 0.08 * Math.sin(3 * phi + p2)) * Math.sqrt(R()), d = [Math.cos(phi) * e1[0] + Math.sin(phi) * e2[0], Math.cos(phi) * e1[1] + Math.sin(phi) * e2[1], Math.cos(phi) * e1[2] + Math.sin(phi) * e2[2]];
      const p = [c[0] * Math.cos(far) + d[0] * Math.sin(far), c[1] * Math.cos(far) + d[1] * Math.sin(far), c[2] * Math.cos(far) + d[2] * Math.sin(far)];
      if (hearts.some((h, i) => angle(h, p) < (regionOf[i] === ri ? 0.165 : 0.4))) continue;
      hearts.push(p); regionOf.push(ri); placed++;
    }
    if (placed < r.n) throw new Error(`region ${ri}: only ${placed} of ${r.n} lands fit`);
  });
  const N = hearts.length;
  // ---- the triangles of each land; who is beside whom (two lands that share two edges and more), who has a coast
  const of = landOf(ball, hearts, REACH), size = new Array(N).fill(0), shared = Array.from({ length: N }, () => new Map()), coast = new Array(N).fill(false);
  for (const f of of) if (f >= 0) size[f]++;
  for (const [f1, f2] of edgesOf(ball).values()) {
    const a = of[f1], b = of[f2];
    if (a === b) continue;
    if (a < 0 || b < 0) { coast[Math.max(a, b)] = true; continue; }
    shared[a].set(b, (shared[a].get(b) || 0) + 1); shared[b].set(a, (shared[b].get(a) || 0) + 1);
  }
  if (size.some((s) => s < 14)) throw new Error('a land is too small');
  const next = shared.map((m) => [...m.entries()].filter(([, n]) => n >= 2).map(([b]) => b).sort((x, y) => x - y));
  if (next.some((n, a) => n.some((b) => regionOf[b] !== regionOf[a]))) throw new Error('two regions touch');
  const joined = (open) => { const seen = new Set([0]), q = [0]; while (q.length) for (const b of open(q.pop())) if (!seen.has(b)) { seen.add(b); q.push(b); } return seen; };
  REGIONS.forEach((r, ri) => {
    const mine = hearts.map((_, i) => i).filter((i) => regionOf[i] === ri), seen = new Set([mine[0]]), q = [mine[0]];
    while (q.length) for (const b of next[q.pop()]) if (!seen.has(b)) { seen.add(b); q.push(b); }
    if (seen.size !== mine.length) throw new Error(`region ${ri} is in pieces`);
  });
  // ---- borders shut by mountains or a lake: a fifth of them at the most, never cutting a region in two, never
  // leaving a land with no open border
  const shut = Array.from({ length: N }, () => []);
  REGIONS.forEach((r, ri) => {
    const mine = hearts.map((_, i) => i).filter((i) => regionOf[i] === ri), borders = [];
    for (const a of mine) for (const b of next[a]) if (a < b) borders.push([a, b]);
    shuffle(borders);
    let n = 0;
    const open = (a) => next[a].filter((b) => !shut[a].includes(b));
    for (const [a, b] of borders) {
      if (n >= Math.floor(borders.length * 0.2)) break;
      shut[a].push(b); shut[b].push(a);
      const seen = new Set([mine[0]]), q = [mine[0]];
      while (q.length) for (const c of open(q.pop())) if (!seen.has(c)) { seen.add(c); q.push(c); }
      if (seen.size !== mine.length || !open(a).length || !open(b).length) { shut[a].pop(); shut[b].pop(); } else n++;
    }
  });
  // ---- the fords: the five regions of the ring are joined to their neighbours where their coasts are nearest;
  // the north to the ring at one place; the south is reached by sea alone
  const over = Array.from({ length: N }, () => []);
  const ford = (ra, rb) => {
    let best = null, bd = 9;
    for (let a = 0; a < N; a++) if (regionOf[a] === ra && coast[a]) for (let b = 0; b < N; b++) if (regionOf[b] === rb && coast[b]) { const d = angle(hearts[a], hearts[b]); if (d < bd) { bd = d; best = [a, b]; } }
    if (!best || bd > 0.95) throw new Error(`no ford between regions ${ra} and ${rb} (${bd.toFixed(2)})`);
    over[best[0]].push(best[1]); over[best[1]].push(best[0]);
  };
  for (let k = 0; k < 5; k++) ford(2 + k, 2 + ((k + 1) % 5));
  { let near = 2, nd = 9; for (let k = 2; k < 7; k++) { const d = angle(centres[0], centres[k]); if (d < nd) { nd = d; near = k; } } ford(0, near); }
  // ---- the cities: the home of each region's empire near its middle (on a coast for the region of the sailors),
  // two more as far from it and from each other as can be — one of them at least on a coast
  const city = new Array(N).fill(0);
  REGIONS.forEach((r, ri) => {
    const mine = hearts.map((_, i) => i).filter((i) => regionOf[i] === ri), open = (a) => next[a].filter((b) => !shut[a].includes(b)).length;
    const home = mine.filter((i) => open(i) >= 3 && (ri !== 6 && ri !== 1 ? true : coast[i])).sort((a, b) => angle(hearts[a], centres[ri]) - angle(hearts[b], centres[ri]))[0];
    city[home] = 2;
    const towns = [home];
    for (let k = 0; k < 2; k++) {
      const pick = mine.filter((i) => !towns.includes(i) && (k === 0 ? coast[i] : true)).sort((a, b) => Math.min(...towns.map((t) => angle(hearts[b], hearts[t]))) - Math.min(...towns.map((t) => angle(hearts[a], hearts[t]))))[0];
      city[pick] = 1; towns.push(pick);
    }
  });
  // ---- the ground of each land, what it yields, its name
  const lands = hearts.map((h, i) => {
    const ri = regionOf[i], q = R(), polar = REGIONS[ri].polar;
    const terrain = shut[i].length >= 2 ? 3 : polar ? (q < 0.55 ? 6 : q < 0.8 ? 3 : 2) : q < 0.3 ? 0 : q < 0.52 ? 1 : q < 0.68 ? 2 : q < 0.82 ? 4 : q < 0.9 ? 5 : 3;
    const [lat, lon] = toLatLon(h);
    return { region: ri, at: [+lat.toFixed(2), +lon.toFixed(2)], terrain, gold: 1 + (city[i] ? 2 : 0) + (city[i] === 2 ? 1 : 0) + (R() < 0.22 ? 1 : 0), city: city[i], coast: coast[i], next: next[i], shut: shut[i].slice().sort((a, b) => a - b), over: over[i], size: size[i] };
  });
  REGIONS.forEach((r, ri) => { const stems = shuffle(STEMS.slice()); lands.filter((l) => l.region === ri).forEach((l, k) => { l.name = named(stems[k], r.suffix); }); });
  return { lands, ball, of, hearts, centres };
}

let made = null, seed = SEED;
for (let tries = 0; tries < 400 && !made; tries++) { try { made = make(seed); } catch (err) { if (opt.verbose) console.log(`seed ${seed}: ${err.message}`); seed++; } }
if (!made) { console.error('no planet could be made'); process.exit(1); }
const { lands } = made, names = new Set(lands.map((l) => l.name));
if (names.size !== lands.length) { console.error('two lands share a name'); process.exit(1); }

const regions = REGIONS.map((r, ri) => ({ name: r.name, at: toLatLon(made.centres[ri]).map((v) => +v.toFixed(2)), bonus: Math.round(r.n / 3) }));
const file = `// The planet of World in Pieces: its seven regions and its 130 lands. MADE BY tools/lands-make.mjs (seed ${seed}) — not
// by hand: change the tool, run it, and this file is written again. The planet is invented: no land of it is anywhere.
//
// A land: name; region (0 to 6); at ([latitude, longitude] of its heart, degrees — ./globe.js makes its shape from
// the hearts: each point of the ball is of the nearest, within REACH); terrain (0 plains, 1 forest, 2 hills, 3
// mountains, 4 desert, 5 marsh, 6 ice); gold (what it yields each spring); city (0: none; 1: a city — armies are
// raised there; 2: the home of the empire of its region); coast; next (its neighbours by land); shut (those of
// them the border with which is shut by mountains or a lake: no army crosses it); over (the lands across a ford).
export const REACH = ${REACH};
export const REGIONS = ${JSON.stringify(regions).replace(/\},\{/g, '},\n  {').replace('[{', '[\n  {').replace('}]', '},\n]')};
export const LANDS = [
${lands.map((l) => `  ${JSON.stringify({ name: l.name, region: l.region, at: l.at, terrain: l.terrain, gold: l.gold, city: l.city, coast: l.coast, next: l.next, shut: l.shut, over: l.over })},`).join('\n')}
];
`;
const target = path.join(ROOT, 'src/world/zones/games/lands/planet.js');
const borders = lands.reduce((s, l) => s + l.next.length, 0) / 2, shutN = lands.reduce((s, l) => s + l.shut.length, 0) / 2;
console.log(`seed ${seed}: ${lands.length} lands in ${regions.length} regions; ${borders} borders, ${shutN} of them shut; ${lands.filter((l) => l.coast).length} lands on a coast, ${lands.filter((l) => !l.coast).length} inland; ${lands.filter((l) => l.city).length} cities; ${lands.reduce((s, l) => s + l.over.length, 0) / 2} fords; ${lands.reduce((s, l) => s + l.gold, 0)} gold a spring in all; the smallest land ${Math.min(...lands.map((l) => l.size))} triangles, the largest ${Math.max(...lands.map((l) => l.size))}`);
console.log(TERRAIN.map((t, k) => `${t} ${lands.filter((l) => l.terrain === k).length}`).join(', '));
if (opt.check) { const same = fs.existsSync(target) && fs.readFileSync(target, 'utf8') === file; console.log(same ? 'the file is what this tool writes' : 'THE FILE IS NOT WHAT THIS TOOL WRITES'); process.exit(same ? 0 : 1); }
else if (opt.dry) console.log(`(dry: ${file.length} characters not written to ${path.relative(ROOT, target)})`);
else { fs.writeFileSync(target, file); console.log(`written: ${path.relative(ROOT, target)}`); }

if (opt.picture) {
  // (a picture of it, to look at: the whole ball laid flat — each land in the colour of its region, shaded by its number)
  const sharp = (await import('sharp')).default, W = 1440, Hh = 720, px = Buffer.alloc(W * Hh * 3);
  const TONE = [[200, 205, 215], [170, 175, 180], [214, 170, 80], [200, 110, 60], [130, 130, 140], [70, 110, 200], [150, 190, 170]];
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const p = fromLatLon(90 - ((y + 0.5) / Hh) * 180, ((x + 0.5) / W) * 360 - 180);
    let best = -1, bd = Math.cos(REACH * 1.25);
    for (let i = 0; i < made.hearts.length; i++) { const d = dot(made.hearts[i], p); if (d > bd) { bd = d; best = i; } }
    const land = best >= 0 && Math.acos(Math.min(1, bd)) <= REACH * ragged(p[0], p[1], p[2]) ? best : -1, o = (y * W + x) * 3;
    if (land < 0) { px[o] = 24; px[o + 1] = 52; px[o + 2] = 92; continue; }
    const t = TONE[lands[land].region], k = 0.72 + 0.28 * ((land * 37) % 10) / 9, heart = Math.acos(Math.min(1, bd)) < 0.018, c = lands[land].city;
    px[o] = heart ? (c === 2 ? 255 : c ? 255 : 20) : t[0] * k; px[o + 1] = heart ? (c === 2 ? 40 : c ? 255 : 20) : t[1] * k; px[o + 2] = heart ? (c ? 40 : 20) : t[2] * k;
  }
  await sharp(px, { raw: { width: W, height: Hh, channels: 3 } }).png().toFile(String(opt.picture));
  console.log(`picture: ${opt.picture}`);
}
