// Dev tool: the regulars — the robots the fair runs itself (src/net/Regulars.js) — by their rules, then in the real game.
//
// First, without a browser, ten days of the valley from a day set once (net/RegularCast.js, net/RegularScores.js):
//   · how many: as delivered few before dawn and the most of an evening, between the owner's two numbers but for a
//     few; two numbers set alike hold the count; a visitor more, one of them fewer; nobody comes or goes in the
//     middle of what it does;
//   · who: names as visitors write theirs, which the game takes, no two alike at once; a name is there for a few
//     days and then is not; some people come back, for a few days; one in ten wears something paid for;
//   · what they score: a few lines a day on each board they play, within its bounds and never near its best bot,
//     each under the name of somebody who was there; six of a list at the most; a guest name on the list of the day
//     only; a name a visitor has on a list is the visitor's; the same in every page;
//   · the owner's two numbers are whole, from 0 to 120; all of it is off as delivered.
// Then builds the site, starts the Node server, and looks, with a visitor and then the administrator beside her:
//   · as delivered there are none; the owner's switch brings them — with the two numbers set alike, about that many:
//     the very ones the rule says for that minute, under its names and in what it has them wear;
//   · they are all in the room at once — the head count is said in one go, it does not climb as each of them is worked
//     out and shown — also when the tab is looked at again after a while; a device that draws the game light draws
//     fewer of them: the same head count, the same ones at the same places;
//   · each is somewhere one can be — on the ground, a deck or a seat, in the water where it is deep, in a car of the
//     wheel, on a quad on its track, over the stage of the theatre, on or between the stones of the climb, on the stair
//     of the tower or between its board and the pool — and nobody is thrown from one place to another; most of them
//     move; no two rest on the same seat;
//   · the world offers them everything they are said to do — the seats, the sea, the wheel, the quads, the booths, the
//     stones, the tower, the theatre, and what there is to see: the temple, the secret cove, the golden statue… —, and
//     between them they do it; no two go the same way between the same two places; no chapter of one is its last one
//     again;
//   · with the two numbers as delivered the count follows the hour: few before dawn, many that evening — and other
//     names five days on;
//   · a visitor is told nothing of what they are (no badge, no word in "Who is here"); the administrator is — and may
//     choose not to see them in that list, nor on the maps;
//   · two visitors see the same ones at the same places — one of them fewer for each visitor; the server counts none
//     of them (its room holds two);
//   · as delivered nobody follows anybody; the owner's switch on, one of them follows a visitor to the game she goes
//     to play — one, never a band, and not again for eight minutes —, from where it stands, and plays too (to the
//     quads: whichever of the five places on the line of the race is its own); another page reads what she is at
//     from how she stands;
//   · the owner's switch on, the boards of the games show what they scored — what the rule gives for that minute,
//     none of it the server's —, and no longer once it is off;
//   · none in a room by address; a wave near one is answered; the switch off, they are gone at once;
//   · the map of the world they find their ways on is read from the file made ahead of time (npm run bake:nav), and
//     is cell for cell the one made from nothing in the same world — as delivered, with a dozen extras switched on
//     while the game runs, and in a world built with the sky open.
// Screenshots: tools/preview/regulars/*.png
// usage: node tools/regulars-test.mjs [--q=low] [--rules]   (--rules: the rules alone, without a browser)
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { SLOTS, LEAST, MOST, MOST_MAX, CHAPTER, makeSlots, crowdOf, visitOf, isThere, personOf, cleanRange } from '../src/net/RegularCast.js';
import { RegularScores, MOST_LINES, FIRST_DAY, playedBoards } from '../src/net/RegularScores.js';
import { BOARDS, PERIODS, SHOWN } from '../server/scores.js';
import { nameOk } from '../server/decency.js';
import { packKit, FREE_COLORS } from '../server/items.js';
import { RELEASE, RELEASE_NUMBERS, cleanRelease } from '../src/app/config.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/regulars');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 9020 + Math.floor(Math.random() * 30), BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'regulars-test-admin-key';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-regulars-test-')), STORE = path.join(TMP, 'store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` — ${detail}` : ''}`); };
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 250)); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/** Are they all there — in the room, their ways worked out, shown (but for one at the most whose way could not be found)? */
const settled = (r, least = 25) => r.list.length >= least && !r.waiting && r.list.filter((p) => p.visible).length >= r.drawn - 1 && r.drawn >= 1;

// ---- the rules, without a browser: ten days of the valley from a day set once — the same numbers at every run ------
const slots = makeSlots(), crowd = crowdOf(slots), DAY0 = Date.UTC(2026, 11, 7) / 1000, DAYS = 10;
/** Who is in the room at the time `t` (s), with the owner's two numbers and so many visitors: [[place, visit], …]. */
const thereAt = (t, least = LEAST, most = MOST, humans = 0) => { const out = []; for (const s of slots) { const v = visitOf(s, t); if (v && isThere(s, v, t, { least, most, crowd, humans })) out.push([s, v]); } return out; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length, part = (a, is) => a.filter(is).length / a.length;
const NO_KIT = packKit({ paint: 0 }), none = { day: [], week: [], month: [], all: [] };
{
  const times = [];
  for (let t = DAY0; t < DAY0 + DAYS * 86400; t += 300) times.push(t);
  const hourOf = (t) => Math.floor((t % 86400) / 3600), count = (t, least, most, humans) => thereAt(t, least, most, humans).length;

  // how many
  const n = times.map((t) => count(t)), at = (h) => mean(n.filter((_, k) => hourOf(times[k]) === h)), dawn = [], dusk = [];
  for (let d = 0; d < DAYS; d++) { dawn.push(count(DAY0 + d * 86400 + 5.5 * 3600)); dusk.push(count(DAY0 + d * 86400 + 19.5 * 3600)); }
  console.log(`      (ten days as delivered: ${Math.min(...n)} to ${Math.max(...n)} of them, between ${LEAST} and ${MOST} ${Math.round(part(n, (x) => x >= LEAST && x <= MOST) * 100)} times in a hundred; hour by hour (UTC): ${Array.from({ length: 24 }, (_, h) => Math.round(at(h))).join(' ')})`);
  check(`as delivered the valley holds between ${LEAST} and ${MOST} of them — nine times in ten exactly so, nearly always within five of that, never far over`,
    LEAST === 10 && MOST === 110 && part(n, (x) => x >= LEAST && x <= MOST) >= 0.9 && part(n, (x) => x >= LEAST - 5 && x <= MOST + 5) >= 0.97 && Math.max(...n) <= MOST + 20,
    JSON.stringify({ least: Math.min(...n), most: Math.max(...n) }));
  check('their number follows the hour (UTC): few before dawn, more and more through the afternoon, the most of an evening — every evening many more than that morning, and no two evenings alike',
    at(5) < 20 && at(12) > at(5) + 20 && at(19) > at(12) + 25 && at(19) > 85 && dusk.every((e, d) => e - dawn[d] >= 40) && new Set(dusk).size >= 6, JSON.stringify({ dawn, dusk }));
  const held = times.map((t) => count(t, 60, 60)), sorted = [...held].sort((a, b) => a - b), hours = Array.from({ length: 24 }, (_, h) => mean(held.filter((_, k) => hourOf(times[k]) === h)));
  check('the two numbers set alike hold the count at every hour — sixty: about sixty night and day; none: nobody, ever; the most that may be asked: there are places enough',
    sorted[sorted.length >> 1] >= 57 && sorted[sorted.length >> 1] <= 63 && sorted[0] >= 30 && sorted.at(-1) <= 90 && Math.max(...hours) - Math.min(...hours) < 10
    && times.every((t) => count(t, 0, 0) === 0) && SLOTS > MOST_MAX && Math.abs(mean(times.map((t) => count(t, MOST_MAX, MOST_MAX))) - MOST_MAX) < 6,
    JSON.stringify({ sixty: [sorted[0], sorted[sorted.length >> 1], sorted.at(-1)], hours: [Math.min(...hours).toFixed(1), Math.max(...hours).toFixed(1)] }));
  const fewer = times.filter((_, k) => k % 6 === 0).map((t) => { const a = thereAt(t, 60, 60, 0).map(([s]) => s.i), b = thereAt(t, 60, 60, 10).map(([s]) => s.i); return { n: a.length - b.length, among: b.every((i) => a.includes(i)) }; });
  check('a visitor comes, one of them goes: with ten visitors about ten of them fewer — and the others are those who were there', fewer.every((f) => f.among) && mean(fewer.map((f) => f.n)) > 8 && mean(fewer.map((f) => f.n)) < 11, JSON.stringify({ fewer: mean(fewer.map((f) => f.n)).toFixed(1) }));
  let turned = 0, looked = 0;
  for (const s of slots) for (let t = DAY0; t < DAY0 + 86400; t += 20) { const v = visitOf(s, t), w = visitOf(s, t + 20); if (!v || !w || v.visit !== w.visit || Math.floor(v.since / CHAPTER) !== Math.floor(w.since / CHAPTER)) continue; looked++; if (isThere(s, v, t, { crowd }) !== isThere(s, w, t + 20, { crowd })) turned++; }
  check('somebody comes, or goes, at the turn of a chapter — never in the middle of what it does', looked > 100000 && turned === 0, JSON.stringify({ turned, looked }));

  // who
  const days = new Map(), people = new Map(), told = new Set(), bad = [], twins = [];
  let dressed = 0;
  for (const t of times) {
    const day = Math.floor(t / 86400), here = thereAt(t).map(([s, v]) => [s, v, personOf(s, v.visit)]), names = here.filter(([, , p]) => !p.guest).map(([, , p]) => p.name.toLowerCase());
    if (new Set(names).size !== names.length && twins.length < 4) twins.push(names.find((x, k) => names.indexOf(x) !== k));
    for (const [s, v, p] of here) {
      if (!days.has(p.name)) days.set(p.name, new Set());
      days.get(p.name).add(day);
      if (!people.has(p.key)) people.set(p.key, { days: new Set(), paid: p.paid, guest: p.guest });
      people.get(p.key).days.add(day);
      if (told.has(`${s.i}:${v.visit}`)) continue;
      told.add(`${s.i}:${v.visit}`);
      if ((!/^[\w ]{2,16}$/.test(p.name) || !nameOk(p.name)) && bad.length < 6) bad.push(p.name);
      // (paid for: a colour, a paint, a hat or a size that is — the others: a free colour and nothing else)
      if (p.paid === (p.color < FREE_COLORS && p.kit === NO_KIT && !p.look.hat && !p.look.size)) dressed++;
    }
  }
  const real = [...days].filter(([name]) => !name.startsWith('Visitor ')).map(([, d]) => d.size), all = [...people.values()], back = all.map((p) => p.days.size);
  console.log(`      (${told.size} visits of ${all.length} people under ${days.size} names: ${Math.round(part(real, (d) => d === 1) * 100)} names in a hundred seen on one day only, none on more than ${Math.max(...real)}; ${Math.round(part(back, (d) => d > 1) * 100)} people in a hundred come back, for ${Math.max(...back)} days at the most)`);
  check('names as visitors write theirs — two to sixteen letters, which the game takes —, no two alike at once (but "Visitor 47", which two visitors may bear as well)', days.size > 5000 && !bad.length && !twins.length, JSON.stringify({ bad, twins }));
  check('a name is there for a few days and then is not: most are seen on one day only, none on more than six of the ten', part(real, (d) => d === 1) > 0.7 && Math.max(...real) <= 6, JSON.stringify({ once: part(real, (d) => d === 1).toFixed(2), most: Math.max(...real) }));
  check('who has a place changes with every visit; some people come back — about one in ten, for five days at the most', all.length > 8000 && Math.max(...back) <= 5 && part(back, (d) => d > 1) > 0.05 && part(back, (d) => d > 1) < 0.2, JSON.stringify({ people: all.length, back: part(back, (d) => d > 1).toFixed(2), most: Math.max(...back) }));
  check('one in ten wears something paid for — a hat, a rare paint, a size or a colour of the Game Pass —, the others a free colour and nothing else; one in five keeps the name the game gives',
    dressed === 0 && Math.abs(part(all, (p) => p.paid) - 0.1) < 0.02 && Math.abs(part(all, (p) => p.guest) - 0.2) < 0.03, JSON.stringify({ dressed, paid: part(all, (p) => p.paid).toFixed(3), guests: part(all, (p) => p.guest).toFixed(3) }));
  const namesAt = (t) => thereAt(t).map(([s, v]) => personOf(s, v.visit)).filter((p) => !p.guest).map((p) => p.name), evening = new Set(namesAt(DAY0 + 19 * 3600)), again = (t) => namesAt(t).filter((x) => evening.has(x)).length;
  check('an evening, and the same hour five days on: not one name the same; a day on: a few at the most', evening.size > 50 && again(DAY0 + 5 * 86400 + 19 * 3600) === 0 && again(DAY0 + 86400 + 19 * 3600) <= evening.size * 0.1,
    JSON.stringify({ evening: evening.size, fiveDaysOn: again(DAY0 + 5 * 86400 + 19 * 3600), aDayOn: again(DAY0 + 86400 + 19 * 3600) }));

  // what they score
  const now = (DAY0 + 6 * 86400 + 20 * 3600) * 1000, today = Math.floor(now / 86400_000), noon = today * 86400_000 + 12 * 3600_000;
  const rs = new RegularScores(() => now), other = new RegularScores(() => now), boards = playedBoards(), perDay = [], faults = [];
  let nearest = 99, afterNoon = 0;
  for (const b of boards) {
    const rule = BOARDS[b];
    if (!rule) { faults.push(`${b}: no such board`); continue; }
    const asc = rule.order === 'asc';
    for (let d = today - 5; d <= today; d++) {
      const lines = rs.day(b, d);
      perDay.push(lines.length);
      for (const e of lines) if (!thereAt(e.at).some(([s, v]) => personOf(s, v.visit).name === e.name)) faults.push(`${b}: ${e.name} was not in the valley`);
    }
    for (const p of PERIODS) {
      const lines = rs.lines(b, p, now), mixed = rs.blend(b, none, now)[p];
      if (JSON.stringify(lines) !== JSON.stringify(other.lines(b, p, now))) faults.push(`${b} ${p}: two pages differ`);
      if (new Set(lines.map((e) => e.name.toLowerCase())).size !== lines.length) faults.push(`${b} ${p}: a name twice`);
      if (lines.some((e, k) => k && (asc ? e.score < lines[k - 1].score : e.score > lines[k - 1].score))) faults.push(`${b} ${p}: not the best first`);
      for (const e of lines) {
        if (!(e.score >= rule.min && e.score <= rule.max)) faults.push(`${b} ${p}: ${e.score} is out of the board's bounds`);
        if (p !== 'day' && e.name.startsWith('Visitor ')) faults.push(`${b} ${p}: a guest name on a list that lasts`);
        if (rule.fast) nearest = Math.min(nearest, asc ? e.score / rule.fast : rule.fast / e.score);
      }
      if (mixed.length !== Math.min(lines.length, MOST_LINES) || mixed.some((e, k) => !e.regular || e.name !== lines[k].name || e.score !== lines[k].score)) faults.push(`${b} ${p}: not its ${MOST_LINES} best`);
    }
    if (!rs.lines(b, 'all', now).length) faults.push(`${b}: nothing since the first day`);
    // (a score is made at its minute: at noon the list of the day holds those of the morning)
    const morning = rs.day(b, today).filter((e) => e.at * 1000 <= noon);
    afterNoon += rs.day(b, today).length - morning.length;
    if (rs.lines(b, 'day', noon).length !== new Set(morning.map((e) => e.name.toLowerCase())).size) faults.push(`${b}: a score before its minute`);
    if (rs.day(b, FIRST_DAY - 1).length || rs.lines(b, 'all', FIRST_DAY * 86400_000 - 1000).length) faults.push(`${b}: a score before the first day`);
  }
  const notPlayed = Object.keys(BOARDS).filter((b) => !boards.includes(b));
  console.log(`      (their scores: ${boards.length} boards of ${Object.keys(BOARDS).length}${notPlayed.length ? ` — not ${notPlayed.join(', ')}` : ''}; ${mean(perDay).toFixed(1)} lines a day on a board, ${Math.max(...perDay)} at the most; the nearest to a game's best bot is ${Math.round((nearest - 1) * 100)} in a hundred off it)`);
  check('they score at the games: a few lines a day on each board they play, within its bounds, each made at its minute under the name of somebody who was in the valley then — never within a tenth of a game\'s best bot; a guest name on the list of the day only; six of a list at the most, the best first; nothing before their first day; the same in every page',
    !faults.length && boards.length >= 30 && mean(perDay) > 1.5 && mean(perDay) < 5 && Math.max(...perDay) <= 9 && nearest >= 1.1 && afterNoon > 0, JSON.stringify({ faults: faults.slice(0, 6), perDay: mean(perDay).toFixed(1), nearest: nearest.toFixed(3), afterNoon }));
  const top = rs.lines('shoot', 'all', now), ten = (score) => Array.from({ length: SHOWN }, (_, k) => ({ name: `Player ${k}`, score: score - k })), is = (e, name) => e.name.toLowerCase() === name.toLowerCase();
  const twin = rs.blend('shoot', { ...none, all: [{ name: top[0].name.toUpperCase(), score: 1 }, { name: 'Ada', score: top[1].score }] }, now).all;
  const best = rs.blend('shoot', { ...none, all: ten(top[0].score + 500) }, now).all, worst = rs.blend('shoot', { ...none, all: ten(50) }, now).all;
  check('among the visitors\' scores: a name a visitor has on a list is the visitor\'s; a visitor\'s line stands before one of theirs with the same score; visitors who all did better leave them no line; of the ten lines shown, four at least are the visitors\'',
    top.length > MOST_LINES && twin.filter((e) => is(e, top[0].name)).length === 1 && !twin.find((e) => is(e, top[0].name)).regular && twin.findIndex((e) => e.name === 'Ada') === twin.findIndex((e) => e.name === top[1].name) - 1
    && best.length === SHOWN && best.every((e) => !e.regular) && worst.length === SHOWN && worst.filter((e) => e.regular).length === MOST_LINES && worst.slice(0, MOST_LINES).every((e) => e.regular),
    JSON.stringify({ top: top.length, twin: twin.slice(0, 4), best: best.filter((e) => e.regular).length, worst: worst.filter((e) => e.regular).length }));

  // the owner's switches
  const two = (given) => { const r = cleanRelease(given); return [r.regularsLeast, r.regularsMost]; };
  check('the owner\'s two numbers are whole, from 0 to 120 — anything else is not taken —, and the least is never over the most; as delivered: ten and a hundred and ten, and all of it off — the regulars, their scores on the boards, their following anybody',
    RELEASE.regulars === false && RELEASE.regularScores === false && RELEASE.regularsFollow === false && RELEASE.regularsLeast === LEAST && RELEASE.regularsMost === MOST
    && JSON.stringify(RELEASE_NUMBERS) === JSON.stringify({ regularsLeast: [0, MOST_MAX], regularsMost: [0, MOST_MAX] })
    && JSON.stringify([two({ regularsLeast: 0, regularsMost: 120 }), two({ regularsLeast: 121 }), two({ regularsMost: -1 }), two({ regularsLeast: 3.5 }), two({ regularsMost: '40' }), two({ regularsLeast: true })]) === JSON.stringify([[0, 120], [LEAST, MOST], [LEAST, MOST], [LEAST, MOST], [LEAST, MOST], [LEAST, MOST]])
    && JSON.stringify([cleanRange(80, 40), cleanRange(undefined, undefined), cleanRange(-5, 500), cleanRange(60, 60)]) === JSON.stringify([{ least: 40, most: 40 }, { least: LEAST, most: MOST }, { least: 0, most: MOST_MAX }, { least: 60, most: 60 }]),
    JSON.stringify({ numbers: RELEASE_NUMBERS, range: cleanRange(80, 40) }));
}
if (opt.rules) {
  console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
}
/**
 * How far what a page has (v.regulars()) is from what the rule says for its minute, its visitors and the owner's two
 * numbers: { off (who is there on one side only), names (who bears another name), want (how many the rule says) }.
 */
const agrees = (r, least, most) => {
  const want = new Map(thereAt(r.at / 1000, least, most, r.humans).map(([s, v]) => [s.id, personOf(s, v.visit).name]));
  let off = 0, names = 0;
  for (const p of r.list) { if (!want.has(p.id)) off++; else if (want.get(p.id) !== p.name) names++; }
  for (const id of want.keys()) if (!r.list.some((p) => p.id === id)) off++;
  return { off, names, want: want.size };
};
const linesOf = (list) => JSON.stringify((list || []).map((e) => [e.name, e.score, !!e.regular]));

await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE, ADDRESS_LIMITS: '0', FREE_ROOMS: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await sleep(100); }
const api = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_KEY}` }, ...(body && { body: JSON.stringify(body) }) }); return res.json().catch(() => null); };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const logs = [];
/** A visitor in a browser of their own. `share`: how many of the regulars their page draws (1: all of them, for the test to look at each; null: as the device can — here the Light quality). */
async function visitor(name, share = 1) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await stubOutside(context);
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
  const v = { name, page };
  v.enter = async (query = '') => {
    await page.goto(`${BASE}/?q=${opt.q || 'low'}${query}`);
    await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
    if (await page.evaluate(() => !document.querySelector('.splash.done'))) { await page.fill('#mmf-name', name); await page.click('.go'); }
    await page.waitForFunction(() => window.__mmf?.ready && window.__mmf.presence?.mode === 'online' && window.__mmf.presence.id > 0, null, { timeout: 60000 });
    if (share !== null) await page.evaluate((s) => { window.__mmf.regulars.most = s; }, share);
  };
  /** Notes, frame after frame, how many the room is said to hold and how many of the regulars are shown: [[ms, count, shown]…], a line when either changes. */
  v.record = () => page.evaluate(() => { const m = window.__mmf, rec = (window.__rec = []); let on = (window.__recOn = {}); const t0 = performance.now(); const tick = () => { if (window.__recOn !== on) return; let shown = 0; for (const p of m.presence.peers.values()) if (p.regular && p.visible) shown++; const last = rec[rec.length - 1]; if (!last || last[1] !== m.presence.count || last[2] !== shown) rec.push([Math.round(performance.now() - t0), m.presence.count, shown, m.regulars.clock(), m.presence.humans]); requestAnimationFrame(tick); }; tick(); });
  v.recorded = () => page.evaluate(() => { window.__recOn = null; return window.__rec || []; });
  /** The regulars this page has: [{ id, name, x, y, z, anim, speed, flags, color, kit }], and the time everybody shares. */
  v.regulars = () => page.evaluate(() => { const m = window.__mmf, r1 = (n) => Math.round(n * 100) / 100; return { at: m.regulars.clock(), count: m.presence.count, humans: m.presence.humans, waiting: m.regulars.jobs.length, drawn: m.regulars.drawn, list: [...m.presence.peers.values()].filter((p) => p.regular).map((p) => ({ id: p.id, name: p.name, x: r1(p.x), y: r1(p.y), z: r1(p.z), anim: p.anim, speed: r1(p.speed), flags: p.flags, color: p.color, kit: p.kit, visible: p.visible })) }; });
  v.pill = () => page.evaluate(() => document.querySelector('.players .count')?.textContent || '');
  /**
   * The map of the world this page works with, held against one made from nothing, here, in the very same world:
   * { read (from the file made ahead of time?), worked, tried (cells and pairs it worked out all the same), cells,
   *   off: { what: how many cells differ } (none: the same map), since: what the world has more than the sealed one }.
   */
  v.map = () => page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, nav = r.nav, Nav = nav.constructor, col = m.world.collision;
    const fresh = new Nav(m.world), t0 = performance.now();
    while (!fresh.work(40)) await new Promise((res) => setTimeout(res, 0));
    const off = {};
    for (const k of ['type', 'hgt', 'to', 'reach', 'px', 'pz', 'deck', 'road', 'rail', 'inside', 'damp']) { let n = 0; for (let i = 0; i < nav.N; i++) if (nav[k][i] !== fresh[k][i]) n++; if (n) off[k] = n; }
    for (let q = 0; q < 3; q++) { let n = 0; for (let i = 0; i < nav.N; i++) if (nav.like[q][i] !== fresh.like[q][i]) n++; if (n) off[`like${q}`] = n; }
    const ch = col.changes();
    return { read: !!nav.file, worked: nav.worked, tried: nav.tried, cells: nav.N, off, ms: Math.round(performance.now() - t0), current: nav.stamp === ch.stamp && !r._again, since: { boxes: ch.boxes.length, floors: ch.floors.length } };
  });
  v.shot = (file) => page.screenshot({ path: path.join(OUT, file) });
  /**
   * Waits — `ms` at the most — for one of them to be asked after a visitor, and gives the plan of its errand the
   * time a page takes for it at once (so that nothing here hangs on how fast this machine draws). → { asked: false },
   * or { asked, id, name, from (where it stood), work (ms the plan took), planned, led (it took the errand up) } and,
   * taken up: span, kinds (of its legs), start, play (the leg at a counter: x, z, anim, T, emotes, eta — s from
   * now), T (s from the turn of its chapter to the end of the errand), gap (m from that end to where its own round
   * goes on). From then on where it is is noted frame after frame: see tracked().
   */
  v.errand = (ms) => page.evaluate(async (ms) => {
    const m = window.__mmf, r = m.regulars, t0 = performance.now(), wait = (n) => new Promise((res) => setTimeout(res, n));
    const busy = new Set([...r.here.values()].filter((it) => it.asked || it.lead));
    let item = null;
    while (!(item = [...r.here.values()].find((it) => it.asked && !busy.has(it))) && performance.now() - t0 < ms) await wait(40);
    if (!item) return { asked: false };
    const A = item.asked, peer = item.peer, out = { asked: true, id: peer.id, name: peer.name, from: [peer.x, peer.z] };
    const track = (window.__track = { on: true, peer, jump: 0, where: '', moved: 0, emotes: [], last: null });
    m.presence.on('emote', (e) => { if (track.on && e.id === peer.id) track.emotes.push(e.emote); });
    const tick = () => {
      if (!track.on) return;
      const now = performance.now(), was = track.last;
      if (peer.visible) {
        // (a runner goes no faster than nine metres a second: what is over that, it was thrown)
        if (was) { const d = Math.hypot(peer.x - was.x, peer.z - was.z), far = d - 9 * ((now - was.t) / 1000); track.moved += d; if (far > track.jump) { track.jump = far; track.where = `${was.x.toFixed(0)}, ${was.z.toFixed(0)} → ${peer.x.toFixed(0)}, ${peer.z.toFixed(0)}`; } }
        track.last = { t: now, x: peer.x, z: peer.z };
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const w0 = performance.now();
    while (item.asked === A && r.chapters.has(A.key) && r.chapters.get(A.key) === undefined && performance.now() - w0 < 20000) r._work(40);
    out.work = Math.round(performance.now() - w0);
    out.planned = r.chapters.get(A.key) ? 'made' : 'none';
    for (let k = 0; k < 600 && item.asked === A; k++) await wait(20);
    const L = item.lead;
    out.led = !!L && L.key === A.key;
    if (!out.led) { track.on = false; return out; }
    const legs = L.chapter.legs, first = legs[0], last = legs.at(-1), play = legs.find((l) => l.kind === 'stay' && (l.emotes || []).some((e) => e[1] === 5));
    const slot = item.slot, u = r.clock() / 1000 + slot.phase, since = u - Math.floor(u / slot.period) * slot.period;
    Object.assign(out, { span: L.span, kinds: legs.map((l) => l.kind), start: first.kind === 'way' ? [first.x[0], first.z[0]] : [first.x, first.z], T: Math.round(last.t0 + last.T) });
    if (play) out.play = { x: play.x, z: play.z, anim: play.anim, T: Math.round(play.T), emotes: play.emotes.map((e) => e[1]), eta: Math.round(L.c * 300 + play.t0 - since) };
    // (…and where its own round goes on, one chapter on or two)
    const own = () => r._chapter(item.who, L.visit, L.c + L.span);
    for (const w1 = performance.now(); own() === undefined && performance.now() - w1 < 20000;) r._work(40);
    const next = own(), end = last.kind === 'way' ? [last.x[last.n - 1], last.z[last.n - 1]] : [last.x, last.z], begin = next ? (next.legs[0].kind === 'way' ? [next.legs[0].x[0], next.legs[0].z[0]] : [next.legs[0].x, next.legs[0].z]) : null;
    out.gap = begin ? Math.round(Math.hypot(end[0] - begin[0], end[1] - begin[1]) * 10) / 10 : -1;
    return out;
  }, ms);
  /** Where the one errand() found has been since: { jump (m it was thrown, at the most), where, moved (m), emotes, at, anim, speed, visible }. */
  v.tracked = () => page.evaluate(() => { const k = window.__track; if (!k) return null; k.on = false; const p = k.peer; return { jump: Math.round(k.jump * 10) / 10, where: k.where, moved: Math.round(k.moved), emotes: k.emotes, at: [p.x, p.z], anim: p.anim, speed: p.speed, visible: p.visible }; });
  return v;
}

try {
  const ada = await visitor('Ada');
  await ada.enter();
  await sleep(1500);
  const before = await ada.regulars();
  check('as the fair is delivered there are none: a visitor alone is on her own', before.list.length === 0 && before.count === 1 && /on your own/i.test(await ada.pill()), JSON.stringify([before.list.length, before.count, await ada.pill()]));

  // ---- the owner's switch: they come — with the two numbers set alike, sixty: about sixty, those the rule says
  await ada.record();
  const t0 = Date.now(), set = await api('/api/release', { set: { regulars: true, regularsLeast: 60, regularsMost: 60 } });
  // (the map of the world is made first, then a chapter for each: a few seconds on a real graphics card, longer here)
  const came = await until(async () => { const r = await ada.regulars(); return settled(r) ? r : null; }, 240000);
  const rec = await ada.recorded();
  console.log(`      (they were all there ${Math.round((Date.now() - t0) / 1000)} s after the switch — this page draws ${await ada.page.evaluate(() => new Promise((res) => { const f0 = window.__mmf.frames; setTimeout(() => res(((window.__mmf.frames - f0) / 3).toFixed(1)), 3000); }))} pictures a second)`);
  const now = await ada.regulars(), rule = agrees(now, 60, 60);
  check('the owner\'s switch brings them — with the two numbers set alike, sixty: about sixty, the very ones the rule says for that minute and one visitor, under its names',
    set?.release?.regulars === true && set.release.regularsLeast === 60 && set.release.regularsMost === 60 && !!came && now.list.length >= 25 && now.list.length <= 95 && rule.off <= 2 && rule.names === 0 && now.count === now.list.length + 1 && now.humans === 1
    && now.list.filter((p) => p.visible).length >= now.list.length - 2 && now.list.every((p) => typeof p.name === 'string' && p.name.length > 1),
    JSON.stringify({ set: set?.release && [set.release.regulars, set.release.regularsLeast, set.release.regularsMost], n: now.list.length, rule, count: now.count, humans: now.humans, waiting: now.waiting }));
  const refused = await api('/api/release', { set: { regularsMost: 500 } });
  check('(a number out of bounds is not taken: the server says so, and nothing changes)', /Not a value/.test(refused?.error || '') && (await ada.page.evaluate(() => window.__mmf.regulars.range.most)) === 60, JSON.stringify(refused));
  check('the pill counts them as it counts everybody, and says nothing of what they are to a visitor', new RegExp(`^${now.count} visitors$`).test((await ada.pill()).replace(/^Room \d+ · /, '')), await ada.pill());
  // (the map they find their ways on)
  const map = await ada.map();
  console.log(`      (the map: ${map.cells} cells, ${map.read ? 'read from the file made ahead of time' : 'worked out here'} — ${map.worked} cells and ${map.tried} pairs worked out in the page; made from nothing here: ${map.ms} ms)`);
  check('the map of the world is not worked out on arriving: it is read from the file made ahead of time (npm run bake:nav) — which is of this very world: made from nothing here, the map is the same, cell for cell',
    map.read && map.current && Object.keys(map.off).length === 0 && map.worked <= map.cells * 0.02 && map.tried <= map.cells * 0.02, JSON.stringify(map));
  // (the head count: said once — not climbing one by one as each of them is worked out; they are shown one after the other)
  const counts = rec.map((r) => r[1]), first = counts.findIndex((c) => c > 1), climbs = counts.slice(first + 1).filter((c, i) => c > counts[first + i]).length;
  check('they are all in the room at once: the head count is said in one go — it does not climb as they are worked out, one after the other, and shown',
    first >= 0 && Math.abs(counts[first] - now.count) <= 8 && climbs <= 12 && rec[first][2] <= 3 && rec.some((r) => r[2] > 0 && r[2] < now.list.length - 5),
    JSON.stringify({ counts: [...new Set(counts)], at: rec[first], shown: rec.filter((_, i) => i % Math.ceil(rec.length / 8) === 0).map((r) => [r[0], r[2]]) }));

  // ---- where each is, frame after frame for a while: somewhere one can be, and never thrown from one place to another
  const watched = await ada.page.evaluate(() => new Promise((resolve) => {
    const m = window.__mmf, w = m.world, col = w.collision, data = w.data, seen = new Map(), bad = [], t0 = performance.now(), tmp = {}, stacked = [];
    const seatNear = (p) => (w.seats || []).some((s) => !s.at && (s.x - p.x) ** 2 + (s.z - p.z) ** 2 + (s.y - p.y) ** 2 < 0.3);
    const kinds = { walk: 0, idle: 0, jump: 0, sit: 0, lie: 0, work: 0, cross: 0, swim: 0, wheel: 0, quad: 0, fly: 0, dive: 0 };
    // (within the world one may be in — or half a metre from it: between two points of a narrow stair the line is straight)
    const within = (x, z) => col.walkable(x, z) || col.walkable(x + 0.5, z) || col.walkable(x - 0.5, z) || col.walkable(x, z + 0.5) || col.walkable(x, z - 0.5);
    const g = w.games, tower = g.tower, pool = g.dive.pool, climb = g.start, nav = m.regulars.nav;
    let frames = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      for (const p of m.presence.peers.values()) {
        if (!p.regular || !p.visible) continue;
        const was = seen.get(p.id), quad = !!(p.flags & 64);
        let ok = [p.x, p.y, p.z, p.yaw].every(Number.isFinite), what = '';
        if (ok) {
          const water = data.waterAt(p.x, p.z), terrain = data.heightAt(p.x, p.z), ground = col.groundAt(p.x, p.z, p.y + 0.7);
          const atTower = Math.hypot(p.x - tower.x, p.z - tower.z) < 22 || Math.hypot(p.x - pool.x, p.z - pool.z) < 14, atClimb = Math.hypot(p.x - climb.x, p.z - climb.z) < 34;
          if (quad) { what = 'quad'; ok = p.anim === 5 && Math.abs(p.y - ground) < 3.2 && col.walkable(p.x, p.z); }
          else if (p.anim === 9) { what = 'dive'; ok = atTower; } // (head first, between a board of the tower and its pool)
          else if (p.anim === 4 && g.wing.inside(p.x, p.y, p.z)) { what = 'fly'; ok = true; } // (over the stage of the little theatre)
          // (in the water up to the neck — a little higher on the last stroke before the feet touch. The water is known
          // by the metre: at a steep bank — the pool of the tower has one — a swimmer's last stroke is over a square of
          // the map that is bank already, a square from deep water)
          else if (p.anim === 4) { what = 'swim'; const wet = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([ox, oz]) => { const lv = data.waterAt(p.x + ox, p.z + oz); return lv > -500 && lv - data.heightAt(p.x + ox, p.z + oz) > 0.9 ? lv : null; }).find((lv) => lv !== null) ?? null; ok = wet !== null && (Math.abs(p.y - (wet - 1.05)) < 0.4 || (atTower && p.y < wet)); }
          else if (p.anim === 5 && w.pier.rideSeats.some((s) => { s.at(tmp); return Math.hypot(tmp.x - p.x, tmp.y - p.y, tmp.z - p.z) < 2.5; })) { what = 'wheel'; ok = true; } // (in a car of the wheel, where its seat is — the wheel has turned a little since the robot was put there, a frame ago)
          else if (p.anim === 5 || p.anim === 6 || p.anim === 7) { what = p.anim === 5 ? 'sit' : p.anim === 6 ? 'lie' : 'work'; ok = seatNear(p); }
          // (a hop as one runs: no higher than a jump — but for who falls from the stones, or steps off a board. Who hops
          // off something — the platform under the wheel stands 0.9 m over the deck — is that much higher over what is
          // under it a step later: the jump is held against the highest ground a metre round)
          else if (p.anim === 3) { what = 'jump'; const high = Math.max(ground, ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([ox, oz]) => col.groundAt(p.x + ox, p.z + oz, p.y + 0.7))); ok = within(p.x, p.z) && (atClimb || atTower || (p.y > ground - 0.5 && p.y < high + 1.5)); if (!ok) what += ` (ground ${ground.toFixed(1)}, within ${within(p.x, p.z)})`; }
          else {
            // (on its feet: on the ground under it — to within a step on a stair, whose steps the robot goes up as a slope —, within the world, and not at the bottom of the water)
            const cell = nav.cell(p.x, p.z), stair = cell >= 0 && nav.road[cell] === 2;
            what = p.anim === 10 ? 'cross' : p.anim === 0 ? 'idle' : 'walk';
            ok = within(p.x, p.z) && (Math.abs(p.y - ground) < (stair ? 1.0 : 0.7) || atClimb) && !(water > -500 && water - terrain > 1.45 && ground < water - 0.5);
            if (!ok) what += ` (ground ${ground.toFixed(1)}, water ${water.toFixed(1)}, within ${within(p.x, p.z)}, stair ${stair})`;
          }
        }
        if (what && (frames % 20 === 0 || !was)) kinds[what]++;
        if (!ok && bad.length < 12) bad.push(`${p.name}: ${what || 'nowhere'} at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} (anim ${p.anim})`);
        if (was) {
          const dt = (now - was.t) / 1000, d = Math.hypot(p.x - was.x, p.z - was.z);
          // (a walker, a swimmer, a quad: no faster than it goes; sitting down, getting up, boarding, mounting, taking the stage: a few steps at once)
          const far = d - (quad || (was.flags & 64) ? 16 : 9) * dt;
          if (far > was.jump) { was.jump = far; was.where = `${was.x.toFixed(0)}, ${was.z.toFixed(0)} → ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`; }
          was.moved += d;
        }
        seen.set(p.id, { t: now, x: p.x, z: p.z, flags: p.flags, jump: was ? was.jump : 0, where: was ? was.where : '', moved: was ? was.moved : 0, name: p.name });
      }
      // (two of them sitting or lying at the very same spot: a bench, a towel — or a seat of the wheel)
      if (frames % 15 === 0) { const rest = [...m.presence.peers.values()].filter((p) => p.regular && p.visible && (p.anim === 5 || p.anim === 6 || p.anim === 7) && !(p.flags & 64)); for (let a = 0; a < rest.length; a++) for (let b = a + 1; b < rest.length; b++) if (Math.hypot(rest[a].x - rest[b].x, rest[a].y - rest[b].y, rest[a].z - rest[b].z) < 0.3 && stacked.length < 8 && !stacked.includes(`${rest[a].name} and ${rest[b].name}`)) stacked.push(`${rest[a].name} and ${rest[b].name}`); }
      if (now - t0 < 40000) requestAnimationFrame(tick);
      else {
        const where = {};
        for (const p of m.presence.peers.values()) if (p.regular && p.visible) { const d = [['arrival', -122, -60], ['valley path', -62, -10], ['plaza', 0, 4], ['boardwalk north', 22, -40], ['boardwalk south', 24, 40], ['pier', 61, 11], ['wheel', 110, 16], ['track', -50, -102], ['climb and tower', -4, 90], ['temple', -378, 37], ['secret cove', 178, 196], ['golden statue', 215, -300], ['falls', -290, 125], ['great pond', -165, 60]].map(([n, x, z]) => [n, Math.hypot(p.x - x, p.z - z)]).sort((a, b) => a[1] - b[1])[0]; const k = d[1] < 70 ? d[0] : 'elsewhere'; where[k] = (where[k] || 0) + 1; }
        resolve({ frames, bad, kinds, stacked, where, jumps: [...seen.values()].filter((s) => s.jump > 6).map((s) => `${s.name}: ${s.jump.toFixed(1)} m (${s.where})`), moved: [...seen.values()].filter((s) => s.moved > 3).length, n: seen.size });
      }
    };
    requestAnimationFrame(tick);
  }));
  check('no two of them rest on the same seat, nor ride in the same seat of the wheel', watched.stacked.length === 0, JSON.stringify(watched.stacked.slice(0, 5)));
  check('each is somewhere one can be: the ground or a deck, a seat, deep water, a car of the wheel, a quad on its track, the stage, the stones, the tower and its pool', watched.bad.length === 0 && watched.n >= 25, JSON.stringify(watched.bad.slice(0, 6)));
  check('nobody is thrown from one place to another (sitting down, boarding, mounting, taking the stage: a few steps at the most)', watched.jumps.length === 0, JSON.stringify(watched.jumps.slice(0, 8)));
  check('most of them move in forty seconds; the others rest', watched.moved >= watched.n * 0.4 && watched.moved < watched.n, JSON.stringify({ moved: watched.moved, of: watched.n, frames: watched.frames, kinds: watched.kinds }));
  console.log(`      (where they were: ${JSON.stringify(watched.where)}; doing: ${JSON.stringify(watched.kinds)})`);

  // ---- what the world offers them, what they do with their time, and what they wear
  const plans = await ada.page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, nav = r.nav, kinds = {}, each = new Map(), counter = { n: 0, least: 99, most: 0 };
    const kindOf = (l) => (l.kind === 'stay' ? (l.anim === 0 && l.emotes?.some((e) => e[1] === 5) ? 'booth' : l.anim === 0 || l.anim === 10 ? 'stand' : 'rest') : l.kind === 'way' ? (l.mode.includes(9) ? 'dive' : l.mode.includes(4) ? 'swim' : l.mode.filter((a) => a === 3).length > 12 ? 'climb' : 'walk') : l.kind);
    for (const [key, ch] of r.chapters) { if (!ch) continue; const who = key.split(':')[0]; if (!each.has(who)) each.set(who, new Set()); for (const l of ch.legs) { const k = kindOf(l); kinds[k] = (kinds[k] || 0) + 1; each.get(who).add(k); if (k === 'booth') { const d = Math.min(...r.places.booth.map((b) => Math.hypot(b.x - l.x, b.z - l.z))); counter.n++; counter.least = Math.min(counter.least, d); counter.most = Math.max(counter.most, d); } } }
    // two of them, between the same two places: not the same way
    const a = nav.nearest(-121.8, -60, 12), b = nav.nearest(16, 6, 12), one = nav.route(a, b, r.slots[0].seed), two = nav.route(a, b, r.slots[1].seed), length = (cells) => cells.reduce((s, c, k) => s + (k ? Math.hypot(nav.px[c] - nav.px[cells[k - 1]], nav.pz[c] - nav.pz[cells[k - 1]]) : 0), 0);
    const shared = one && two ? one.filter((c) => two.includes(c)).length / Math.max(one.length, two.length) : 1;
    // …and a way asked of the map in one go while another is being found a little at a time does not spoil it (they
    // share the map's tables: the one in hand begins again) — the first of the two above, found in steps, the same
    // asked the other way round after its first step
    const slow = nav.search(a, b, r.slots[0].seed), whole = { held: !slow.next().done, same: false, threw: '' };
    nav.route(b, a, r.slots[2].seed);
    try { for (;;) { const step = slow.next(); if (step.done) { whole.same = !!one && !!step.value && step.value.length === one.length && step.value.every((c, k) => c === one[k]); break; } } } catch (err) { whole.threw = String(err); }
    // a chapter of one of them, and the next: not the same places
    const it = [...r.here.values()].find((q) => q.drawn), u0 = r.clock() / 1000 + it.slot.phase, v = { visit: Math.floor(u0 / it.slot.period) }, c = Math.floor((u0 - v.visit * it.slot.period) / 300);
    r._chapter(it.who, v.visit, c + 1); r._chapter(it.who, v.visit, c + 2);
    for (let k = 0; k < 600 && (r._chapter(it.who, v.visit, c + 1) === undefined || r._chapter(it.who, v.visit, c + 2) === undefined); k++) await new Promise((res) => setTimeout(res, 100));
    const stops = (ch) => (ch ? ch.legs.filter((l) => l.kind !== 'way').map((l) => `${Math.round(l.x)},${Math.round(l.z)}`) : []);
    const s1 = stops(r._chapter(it.who, v.visit, c + 1)), s2 = stops(r._chapter(it.who, v.visit, c + 2)), same = s1.filter((s) => s2.includes(s)).length;
    // (a chapter ends where the next begins)
    const end = (ch) => { const l = ch.legs.at(-1); return [l.x, l.z]; }, begin = (ch) => { const l = ch.legs[0]; return l.kind === 'way' ? [l.x[0], l.z[0]] : [l.x, l.z]; };
    const c1 = r._chapter(it.who, v.visit, c + 1), c2 = r._chapter(it.who, v.visit, c + 2), gap = c1 && c2 ? Math.hypot(end(c1)[0] - begin(c2)[0], end(c1)[1] - begin(c2)[1]) : 999;
    const cast = r.cast.map((q) => ({ i: q.i, visit: q.visit, name: q.name, guest: q.guest, paid: q.paid, color: q.color, kit: q.kit, hat: q.look.hat, size: q.look.size }));
    return { gone: nav.ways, made: r.made, lost: r.lost, lostWays: r.lostWays.slice(0, 12), offers: r.offers, kinds, counter: { n: counter.n, least: +counter.least.toFixed(2), most: +counter.most.toFixed(2) }, fewest: Math.min(...[...each.values()].map((s) => s.size)), cast, cells: nav.N, reach: nav.reach.reduce((s, x) => s + x, 0), ways: { one: one ? Math.round(length(one)) : 0, two: two ? Math.round(length(two)) : 0, shared: +shared.toFixed(2) }, whole, chapters: { s1, s2, same, gap: +gap.toFixed(1), T1: c1 ? Math.round(c1.legs.at(-1).t0 + c1.legs.at(-1).T) : 0 } };
  });
  check('nearly every chapter finds its way to where it must end', plans.made > 25 && plans.lost <= plans.made * 0.04, JSON.stringify({ made: plans.made, lost: plans.lost, ways: plans.lostWays }));
  console.log(`      (${plans.made} chapters worked out, ${plans.lost} of them without a way to their end; of their ways, ${plans.gone[0]} gone along as first laid, ${plans.gone[1]} cell by cell instead, ${plans.gone[2]} given up)`);
  console.log(`      (the map: ${plans.cells} cells, ${plans.reach} one can come to; what the world offers: ${JSON.stringify(plans.offers)}; what they do: ${JSON.stringify(plans.kinds)})`);
  const offers = plans.offers;
  check('the world offers them what to do: seats, the sea, the wheel, the quads, the booths, the stones of the climb, the tower, the theatre — and what there is to see: the temple, the secret cove, the golden statue, and more',
    offers.rest >= 40 && offers.view > 100 && offers.swim > 20 && offers.wheel === 1 && offers.quad === 1 && offers.booth >= 6 && offers.climb === 1 && offers.dive === 1 && offers.wing === 1 && ['temple', 'cove', 'statue'].every((n) => offers.visit.includes(n)) && offers.visit.length >= 8, JSON.stringify(offers));
  check('between them they walk, rest, swim, stop, see the sights and play — each does several things', ['walk', 'rest', 'swim', 'stand', 'booth'].every((k) => plans.kinds[k] > 0) && ['wheel', 'quad', 'climb', 'dive', 'fly'].filter((k) => plans.kinds[k] > 0).length >= 3 && plans.fewest >= 2,
    JSON.stringify({ kinds: plans.kinds, fewest: plans.fewest }));
  check('at a counter they stand on either side of its middle — where a visitor plays from, and the game is seen from —, never in it', plans.counter.n > 0 && plans.counter.least >= 0.8 && plans.counter.most <= 2.4, JSON.stringify(plans.counter));
  check('two of them do not go the same way between the same two places', plans.ways.one > 100 && plans.ways.two > 100 && plans.ways.shared < 0.85, JSON.stringify(plans.ways));
  check('a way asked of the map in one go while another is being found a little at a time does not spoil it: the one in hand is found again, the same as alone', plans.whole.held && plans.whole.same && !plans.whole.threw, JSON.stringify(plans.whole));
  check('a chapter is not the last one again — and ends where the next begins, after its five minutes', plans.chapters.s1.length > 0 && plans.chapters.same < Math.max(2, plans.chapters.s1.length) && plans.chapters.gap < 1.6 && Math.abs(plans.chapters.T1 - 300) <= 2, JSON.stringify(plans.chapters));
  // (who they are, by the rule: its names, and what it has them wear)
  const worn = plans.cast.map((c) => { const p = personOf(slots[c.i], c.visit); return p.name === c.name && p.color === c.color && p.kit === c.kit && p.look.hat === c.hat && p.look.size === c.size && p.paid === c.paid && (c.paid || (c.color < FREE_COLORS && c.kit === NO_KIT && !c.hat && !c.size)); });
  const named = plans.cast.filter((c) => !c.guest);
  check('each is who the rule says has its place for that visit: its name, its colour, what it wears — a free colour and nothing else, but for those it has wear something paid for; names as visitors write theirs, no two alike (but the name the game gives)',
    plans.cast.length >= 25 && worn.every(Boolean) && plans.cast.every((c) => /^[\w ]{2,16}$/.test(c.name) && c.guest === /^Visitor \d\d$/.test(c.name)) && new Set(named.map((c) => c.name.toLowerCase())).size === named.length,
    JSON.stringify({ wrong: plans.cast.filter((_, k) => !worn[k]).slice(0, 4), paid: plans.cast.filter((c) => c.paid).length, guests: plans.cast.length - named.length, of: plans.cast.length }));

  // ---- a visitor is told nothing of what they are
  const told = await ada.page.evaluate(async () => {
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 500));
    const rows = [...document.querySelectorAll('.roster .who.visitor')];
    return { tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag .badge')].map((b) => b.textContent), rows: rows.length, ranks: rows.filter((r) => r.querySelector('.rank')).length, title: document.querySelector('.roster h2')?.textContent || '', buttons: [...document.querySelectorAll('.roster .bots-list, .roster .bots-map')].filter((b) => !b.hidden).length };
  });
  await ada.shot('who-is-here-visitor.png');
  await ada.page.keyboard.press('Escape');
  const count1 = (await ada.regulars()).count;
  check('a visitor is told nothing: no badge over their names, no word in "Who is here", which lists them with everybody', told.tags === 0 && !told.badges.includes('Bot') && told.ranks === 0 && told.buttons === 0 && Math.abs(told.rows - count1) <= 2 && /\d+ visitors/.test(told.title), JSON.stringify({ ...told, badges: told.badges.length, count1 }));

  // ---- the tab looked at again after a quarter of an hour: who is there has changed, and every way is to be worked out anew
  await ada.record();
  // (what is recorded until the clock is moved is the count of a quarter of an hour before — another draw: a dozen off
  // one time in seven, with the two numbers alike. So each count is held against what the rule says for its own minute.)
  const moved = await ada.page.evaluate(() => { const r = window.__mmf.regulars; r._clock = r.clock; r.clock = () => r._clock() + 14 * 60_000; return window.__rec.length; });
  const backAt = Date.now();
  const back = await until(async () => { const r = await ada.regulars(); return Date.now() - backAt > 3000 && settled(r) ? r : null; }, 240000);
  const rec2 = (await ada.recorded()).slice(moved);
  await ada.page.evaluate(() => { const r = window.__mmf.regulars; r.clock = r._clock; });
  await until(async () => settled(await ada.regulars()), 120000);
  const shown2 = rec2.map((r) => r[2]), off2 = rec2.map((r) => r[1] - r[4] - thereAt(r[3] / 1000, 60, 60, r[4]).length);
  check('the tab looked at again after a quarter of an hour: the head count is right at once — those the rule says for that later minute, from the moment they are out of view; it neither falls nor climbs back one by one — while they come back into view, one after the other, where they are by then',
    !!back && rec2.length > 0 && off2.every((d) => Math.abs(d) <= 2) && Math.min(...shown2) < back.list.length / 2 && shown2[shown2.length - 1] >= back.drawn - 1,
    JSON.stringify({ counts: [...new Set(rec2.map((r) => r[1]))], off: [Math.min(...off2), Math.max(...off2)], now: back && back.count, shown: rec2.filter((_, i) => i % Math.ceil(rec2.length / 8) === 0).map((r) => [r[0], r[2]]) }));

  // ---- the two numbers as delivered: the count follows the hour — a morning before dawn, that evening, and five days on
  await api('/api/release', { set: { regularsLeast: LEAST, regularsMost: MOST } });
  await ada.page.waitForFunction(([least, most]) => { const g = window.__mmf.regulars.range; return g.least === least && g.most === most; }, [LEAST, MOST], { timeout: 20000 });
  const tomorrow = (Math.floor((await ada.regulars()).at / 86400_000) + 1) * 86400_000;
  const hours = await ada.page.evaluate(async (times) => {
    const m = window.__mmf, r = m.regulars, clock = r.clock, out = [];
    // (who is there is told four times a second, from the clock alone: waited for)
    const told = async () => { for (let k = 0; k < 600 && Math.abs(r._next - r.clock() / 1000) > 2; k++) await new Promise((res) => setTimeout(res, 50)); };
    for (const T of times) {
      const by = T - clock();
      r.clock = () => clock() + by;
      await told();
      out.push({ at: r.clock(), humans: m.presence.humans, said: m.presence.count, list: [...r.here.values()].map((it) => ({ id: it.peer.id, name: it.peer.name })) });
    }
    r.clock = clock;
    await told();
    // (the ways asked for at those hours are not wanted any more)
    for (const [key] of r.jobs.splice(0)) r.chapters.delete(key);
    return out;
  }, [tomorrow + 5.5 * 3600_000, tomorrow + 19.5 * 3600_000, tomorrow + 5 * 86400_000 + 19.5 * 3600_000]);
  const [dawn, dusk, later] = hours, byRule = hours.map((h) => agrees(h, LEAST, MOST)), evening = new Set(dusk.list.filter((p) => !/^Visitor /.test(p.name)).map((p) => p.name));
  console.log(`      (as delivered: ${dawn.list.length} of them at half past five tomorrow morning (UTC), ${dusk.list.length} at half past seven that evening, ${later.list.length} five days on — ${later.list.filter((p) => evening.has(p.name)).length} of these under a name of that evening)`);
  check('with the two numbers as delivered the count follows the hour: few before dawn, many that evening — each time those the rule says, told in one go; five days on, at that hour, other names',
    byRule.every((r) => r.off <= 2 && r.names === 0) && hours.every((h) => h.said === h.list.length + h.humans) && dusk.list.length >= dawn.list.length + 10 && later.list.filter((p) => evening.has(p.name)).length <= 2,
    JSON.stringify({ byRule, said: hours.map((h) => [h.said, h.list.length, h.humans]) }));
  await api('/api/release', { set: { regularsLeast: 60, regularsMost: 60 } });
  await until(async () => { const r = await ada.regulars(); return settled(r) && agrees(r, 60, 60).off <= 2; }, 240000);

  // ---- the administrator, beside her: shown which they are; one of them fewer for each visitor; the same ones at the same places
  const bob = await visitor('Bob');
  await bob.enter(`#admin=${ADMIN_KEY}`);
  await bob.page.waitForFunction(() => window.__mmf.who.admin, null, { timeout: 30000 });
  await until(async () => settled(await bob.regulars()), 240000);
  const two = await until(async () => { const [a, b] = await Promise.all([ada.regulars(), bob.regulars()]); return a.humans === 2 && b.humans === 2 && a.list.length === b.list.length && settled(a) && settled(b) ? [a, b] : null; }, 60000);
  const [a2, b2] = two || [await ada.regulars(), await bob.regulars()], rule2 = [agrees(a2, 60, 60), agrees(b2, 60, 60)];
  check('a visitor more, one of them fewer — for every page: two visitors, and each page has the very ones the rule says for two',
    !!two && rule2.every((r) => r.off <= 2 && r.names === 0) && a2.count === a2.list.length + 2 && b2.count === b2.list.length + 2, JSON.stringify({ ada: [a2.list.length, a2.count, a2.humans], bob: [b2.list.length, b2.count, b2.humans], rule2 }));
  // (asked of both pages one after the other: a tenth of a second apart, in which a quad goes a metre or two)
  const far = a2.list.map((p) => { const q = b2.list.find((o) => o.id === p.id); return q ? Math.hypot(p.x - q.x, p.z - q.z) - Math.abs(a2.at - b2.at) / 1000 * 16 : 999; });
  check('two visitors see the same ones, with the same names, at the same places', a2.list.every((p) => b2.list.some((q) => q.id === p.id && q.name === p.name)) && far.filter((d) => d > 2.5).length <= 2, JSON.stringify({ worst: Math.max(...far).toFixed(1), apart: Math.abs(a2.at - b2.at), off: far.filter((d) => d > 2.5).length }));
  const seen = await bob.page.evaluate(async () => {
    document.querySelector('.players')?.click();
    await new Promise((r) => setTimeout(r, 600));
    const rows = () => [...document.querySelectorAll('.roster .who.visitor')];
    const out = { n: [...window.__mmf.presence.peers.values()].filter((p) => p.regular).length, tags: document.querySelectorAll('.tag.is-bot').length, badges: [...document.querySelectorAll('.tag.is-bot .badge')].filter((b) => b.textContent === 'Bot').length, bots: rows().filter((r) => r.querySelector('.rank')?.textContent === 'bot').length, pill: document.querySelector('.players .count')?.textContent || '', buttons: [...document.querySelectorAll('.roster .bots-list, .roster .bots-map')].filter((b) => !b.hidden).map((b) => b.textContent) };
    // "Hide the bots from this list": the visitors alone; "…from the maps": kept by this browser, and the maps follow
    document.querySelector('.roster .bots-list').click();
    await new Promise((r) => setTimeout(r, 300));
    out.hidden = { rows: rows().length, bots: rows().filter((r) => r.querySelector('.rank')?.textContent === 'bot').length, title: document.querySelector('.roster h2')?.textContent || '', button: document.querySelector('.roster .bots-list').textContent, kept: localStorage.getItem('mmf.bots.list') };
    document.querySelector('.roster .bots-map').click();
    await new Promise((r) => setTimeout(r, 300));
    out.map = { button: document.querySelector('.roster .bots-map').textContent, kept: localStorage.getItem('mmf.bots.map') };
    return out;
  });
  await bob.shot('who-is-here-administrator.png');
  check('the administrator is shown which they are: a badge over each, "bot" in "Who is here", how many in the pill', seen.tags === seen.n && seen.badges === seen.n && seen.bots === seen.n && /\d+ visitors · \d+ bots/.test(seen.pill), JSON.stringify({ ...seen, hidden: 0, map: 0 }));
  check('…and may choose not to see them in that list — the two visitors alone — nor on the maps (kept by the browser)', seen.buttons.length === 2 && seen.hidden.rows === 2 && seen.hidden.bots === 0 && /2 visitors/.test(seen.hidden.title) && /^Show the \d+ bots in this list$/.test(seen.hidden.button) && seen.hidden.kept === '0' && seen.map.kept === '0' && seen.map.button === 'Show the bots on the maps', JSON.stringify({ buttons: seen.buttons, hidden: seen.hidden, map: seen.map }));
  // (the map of the administrator: the dots of the visitors alone — one, here: Ada)
  const dots = await bob.page.evaluate(async () => { const m = window.__mmf, all = m.avatars.everyone; await new Promise((r) => setTimeout(r, 300)); return { all: all.length, shown: all.filter((o) => !o.regular).length }; });
  await bob.page.evaluate(() => { document.querySelector('.roster .bots-list').click(); document.querySelector('.roster .bots-map').click(); });
  await bob.page.keyboard.press('Escape');
  check('(the maps then draw the visitors alone)', dots.all > 30 && dots.shown === 1, JSON.stringify(dots));
  const adaStill = await ada.page.evaluate(() => document.querySelectorAll('.tag.is-bot').length);
  check('…and the visitor beside him still is told nothing', adaStill === 0, String(adaStill));
  const room = await api('/api/presence?room=main');
  check('the server knows nothing of them: its room holds the two visitors', room?.players === 2, JSON.stringify(room));

  // ---- a wave near one of them is answered
  const waved = await ada.page.evaluate(async () => {
    const m = window.__mmf, heard = [];
    m.presence.on('emote', (e) => heard.push(e));
    const still = [...m.presence.peers.values()].find((p) => p.regular && p.visible && p.speed === 0 && (p.anim === 0 || p.anim === 5 || p.anim === 10) && !(p.flags & 64) && p.y < 9);
    if (!still) return { none: true };
    m.player.teleport(still.x + 1.5, still.z + 1.5, 0, still.y);
    m.regulars.greeted(m.player.pos.x, m.player.pos.y, m.player.pos.z);
    await new Promise((r) => setTimeout(r, 2500));
    return { id: still.id, heard: heard.filter((e) => e.id === still.id).map((e) => e.emote) };
  });
  check('a wave near one who stands or sits is waved back', !!waved.none || (waved.heard || []).includes(0), JSON.stringify(waved));

  // ---- a seat a visitor is on is the visitor's; a seat of the wheel holds one of them at a time
  const manners = await ada.page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, p = m.player, now = () => r.clock() / 1000, out = {};
    const home = [p.pos.x, p.pos.z, p.pos.y], back = () => { p.teleport(home[0], home[1], 0, home[2]); };
    let it = null;
    for (let k = 0; k < 120 && !it; k++) { it = [...r.here.values()].find((q) => q.leg && q.leg.kind === 'stay' && q.leg.back && !q.leg.shy && q.peer.anim !== 0); if (!it) await new Promise((res) => setTimeout(res, 500)); }
    if (it) {
      // the visitor sits where one of them is about to: it stands where it came to — and sits down once the seat is free
      const leg = it.leg, sat = it.peer.anim;
      p.teleport(leg.x, leg.z, 0, leg.y); p.pos.set(leg.x, leg.y, leg.z); // (on the seat itself, as who sits is — not pushed off it by what the seat is made of)
      it.leg = null; r._place(it, now());
      out.shy = !!leg.shy; out.stands = it.peer.anim === 0 && Math.hypot(it.peer.x - leg.back.x, it.peer.z - leg.back.z) < 0.05;
      back();
      it.leg = null; r._place(it, now());
      out.again = !leg.shy && it.peer.anim === sat;
    } else out.none = true;
    // two who come to the wheel at the same moment: not the same seat; and not a seat a visitor is in
    const seats = m.world.pier.rideSeats, mk = () => ({ kind: 'wheel', T: 130, ride: (Math.PI * 2) / 0.055, side: 0, seat: 0, car: -1, from: 0, on: 0 }), o = {};
    const A = { leg: mk() }, B = { leg: mk() }, C = { leg: mk() };
    r._board(A, A.leg, 0); r.here.set(-1, A);
    r._board(B, B.leg, 0); r.here.set(-2, B);
    r._board(C, C.leg, 0);
    const first = [C.leg.car, C.leg.seat];
    seats[first[0] * 2 + first[1]].at(o);
    p.teleport(o.x, o.z, 0, o.y); p.pos.y = o.y;
    r._board(C, C.leg, 0);
    r.here.delete(-1); r.here.delete(-2);
    back();
    out.wheel = { a: [A.leg.car, A.leg.seat], b: [B.leg.car, B.leg.seat], c: first, moved: [C.leg.car, C.leg.seat], seats: seats.length };
    return out;
  });
  check('a seat a visitor is on is left to the visitor: the regular stands by it — and sits down once it is free', !!manners.none || (manners.shy && manners.stands && manners.again), JSON.stringify(manners));
  const wh = manners.wheel, same = (a, b) => a[0] === b[0] && a[1] === b[1];
  check('a seat of the wheel holds one of them at a time — and never one a visitor is in', wh.a[0] >= 0 && wh.b[0] >= 0 && wh.c[0] >= 0 && wh.moved[0] >= 0 && !same(wh.a, wh.b) && !same(wh.a, wh.c) && !same(wh.b, wh.c) && !same(wh.c, wh.moved), JSON.stringify(wh));

  // ---- a device that draws the game light: fewer of them drawn — the same head count, the same ones at the same places
  const cy = await visitor('Cy', null);
  await cy.enter();
  const light = await until(async () => { const r = await cy.regulars(); return settled(r) ? r : null; }, 240000);
  const [a3, c3] = await Promise.all([ada.regulars(), cy.regulars()]);
  const cyShown = c3.list.filter((p) => p.visible), off3 = cyShown.filter((p) => { const q = a3.list.find((o) => o.id === p.id); return !q || !q.visible || Math.hypot(p.x - q.x, p.z - q.z) - Math.abs(a3.at - c3.at) / 1000 * 16 > 2.5; }).length;
  const shares = await cy.page.evaluate(() => { const m = window.__mmf, r = m.regulars, e = m.world.engine, tier = e.tier, at = (o) => { e.tier = { ...tier, ...o }; const s = r.share; e.tier = tier; return s; }; return { here: r.share, phone: at({ phone: true, quality: 2 }), light: at({ phone: false, quality: 0 }), balanced: at({ phone: false, quality: 1 }), full: at({ phone: false, quality: 2 }) }; });
  const pills = [await ada.pill(), await cy.pill()];
  check('a device that draws the game light draws fewer of them — half on the Light quality, two in five on a telephone, three in four on Balanced, all of them where the game is drawn in full —: the head count is the same for everybody, and those it draws are among the others\', at the same places',
    !!light && shares.here === 0.5 && shares.phone === 0.4 && shares.light === 0.5 && shares.balanced === 0.75 && shares.full === 1 && Math.abs(c3.count - a3.count) <= 1 && pills[0] === pills[1]
    && c3.drawn >= c3.list.length * 0.3 && c3.drawn <= c3.list.length * 0.7 && cyShown.length >= c3.drawn - 1 && cyShown.length <= c3.drawn && off3 <= 2,
    JSON.stringify({ shares, counts: [a3.count, c3.count], pills, drawn: c3.drawn, of: c3.list.length, shown: cyShown.length, off: off3 }));
  await cy.page.context().close();
  await until(async () => (await ada.regulars()).humans === 2, 20000);

  // ---- now and then one of them follows a visitor to a game (the owner's switch `regularsFollow`) --------------------
  // Ada steps up to a booth of the pier. As delivered nobody minds. The switch on, one of those who walk or stand
  // near leaves its round, runs to that counter and plays too. (A page follows 45 beginnings in a hundred: the tool
  // has these two follow every one — and gives the plan of an errand the time a page takes for it: errand().)
  const booth = await ada.page.evaluate(() => { const m = window.__mmf, r = m.regulars, list = m.world.games.booths.list, k = list.findIndex((b) => r.places.booth.some((p) => Math.hypot(p.x - b.stand[0], p.z - b.stand[1]) < 0.1)); return k < 0 ? null : { k, name: list[k].name, x: list[k].stand[0], z: list[k].stand[1] }; });
  const play = () => ada.page.evaluate((k) => { const m = window.__mmf; m.playBooth(m.world.games.booths.list[k]); return !!m.fair.session; }, booth.k);
  // (…and away from the counter, to the lane where one arrives: whoever stands at a counter is taken to be playing)
  const leave = () => ada.page.evaluate(() => { const m = window.__mmf; m.endGame(); m.player.teleport(-121.8, -60, 0); });
  const errands = (v) => v.page.evaluate(() => { const r = window.__mmf.regulars; return { follows: r.follows, led: r.led, now: [...r.here.values()].filter((it) => it.asked || it.lead).length, doing: r.doing.size }; });
  await leave();
  await play();
  await sleep(6000);
  const minded = await errands(ada);
  await leave();
  check('as delivered nobody follows anybody: a visitor plays at a booth, and each of them keeps to its own round', !!booth && minded.follows === false && minded.led === 0 && minded.now === 0 && minded.doing === 0, JSON.stringify({ booth, minded }));
  await api('/api/release', { set: { regularsFollow: true } });
  for (const v of [ada, bob]) { await v.page.waitForFunction(() => window.__mmf.regulars.follows === true, null, { timeout: 20000 }); await v.page.evaluate(() => { window.__mmf.regulars.often = 100; }); }
  await sleep(9000); // (somebody is only followed to what she was seen to begin: in sight for six seconds before)
  const adaId = await ada.page.evaluate(() => window.__mmf.presence.id), counter = [booth.x, booth.z], apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  let follow = null, elsewhere = null, read = null, tries = 0, since = 0;
  while (tries < 6 && !follow?.led) {
    tries++;
    // (a new beginning each time: she has been away from the counter for a while, and nobody has followed her yet)
    for (const v of [ada, bob]) await v.page.evaluate(() => window.__mmf.regulars.followed.clear());
    const mine = ada.errand(16000), theirs = bob.errand(16000);
    await play();
    follow = await mine;
    since = Date.now();
    // (the other page is told of her by the relay — a moment later, and later still when she came from far: waited for)
    read = await bob.page.evaluate(async (id) => { const r = window.__mmf.regulars, t0 = performance.now(); while (!r.doing.get(id)?.asked && performance.now() - t0 < 15000) await new Promise((res) => setTimeout(res, 100)); const d = r.doing.get(id); return d ? { kind: d.kind, asked: d.asked, after: Math.round((performance.now() - t0) / 100) / 10 } : null; }, adaId);
    elsewhere = await theirs;
    if (!follow.led) { if (elsewhere.led) await bob.tracked(); await leave(); await sleep(8000); }
  }
  const one = await errands(ada);
  // (it runs there: looked at again once it has been at the counter for a moment)
  if (follow?.led) await sleep(Math.max(0, since + Math.min(150, Math.max(0, follow.play ? follow.play.eta : 0) + 10) * 1000 - Date.now()));
  const got = follow?.led ? await ada.tracked() : null;
  if (elsewhere?.led) await bob.tracked();
  await ada.page.evaluate(() => window.__mmf.endGame()); // (she stays at the counter: the one who followed her is beside her)
  await sleep(1500);
  await ada.shot('follow.png');
  if (follow?.led) console.log(`      (${follow.name} followed her to ${booth.name}: asked ${Math.round(apart(follow.from, counter))} m from the counter, its errand planned in ${follow.work} ms of the page's time, at the counter ${follow.play ? follow.play.eta : '?'} s later for ${follow.play ? follow.play.T : '?'} s — at try ${tries}; on the other page: ${!elsewhere?.asked ? 'nobody was asked' : !elsewhere.led ? `${elsewhere.name} was asked, and could not` : elsewhere.id === follow.id ? 'the same one went' : `${elsewhere.name} went`}${read?.asked ? ` (that page had read what she was at ${read.after} s after it set off on hers)` : ''})`);
  check('the owner\'s switch on, one of them follows her there — one, never a band —: from where it stands it runs to that counter, plays beside her, and is back on its own round at the turn of a chapter',
    !!follow?.led && one.led === 1 && one.now === 1 && follow.kinds[0] === 'way' && apart(follow.start, follow.from) < 30 && !!follow.play && apart([follow.play.x, follow.play.z], counter) < 4 && apart([follow.play.x, follow.play.z], counter) >= 0.8 && follow.play.anim === 0 && follow.play.emotes.filter((e) => e === 5).length >= 2
    && Math.abs(follow.T - 300 * follow.span) <= 2 && follow.gap >= 0 && follow.gap < 3,
    JSON.stringify({ tries, follow, one }));
  check('…seen frame after frame: it is never thrown anywhere, and it is at that counter when its plan says, throwing', !!got && got.visible && got.jump <= 6 && apart(got.at, counter) < 4.5 && got.emotes.includes(5), JSON.stringify(got));
  check('another page reads what she is at from how she stands — at a counter: a game of that booth', read?.kind === 'booth' && read.asked === true, JSON.stringify({ read, elsewhere }));
  // (…and seldom: she leaves, comes back and plays — not again for eight minutes)
  await leave();
  await sleep(8000);
  const second = ada.errand(8000);
  await play();
  const again = await second, after = await errands(ada);
  await leave();
  check('…and seldom: she plays again a moment later, and nobody follows her this time (not for eight minutes)', !!follow?.led && again.asked === false && after.led === one.led, JSON.stringify({ again, after }));
  // (the five places on the line of the race — which is whose goes by its number: those near the paddock are each
  // asked as if a visitor had begun a race beside it; the plan is made, looked at, and not taken up)
  const line = await ada.page.evaluate(() => {
    const m = window.__mmf, r = m.regulars, now = r.clock() / 1000, place = r.places.quad[0], out = [0, 1, 2, 3, 4].map(() => ({ asked: 0, rode: 0 }));
    if (!place) return out;
    const far = (it) => Math.hypot(it.peer.x - place.x, it.peer.z - place.z);
    let id = 8000;
    for (const it of [...r.here.values()].filter((q) => q.drawn && q.peer.visible && !q.lead && !q.asked && q.leg && (q.leg.kind === 'way' || (q.leg.kind === 'stay' && !q.leg.back)) && far(q) < 150)) {
      const n0 = r._serial;
      r._send({ kind: 'quad', place }, it.peer.x, it.peer.z, now, ++id);
      r.followed.delete(id);
      if (r._serial === n0) continue; // (it could not go: it is about to leave, or to sit down)
      const item = [...r.here.values()].find((q) => q.asked && q.asked.key.endsWith(`:${r._serial}`)), A = item.asked;
      for (const w0 = performance.now(); r.chapters.get(A.key) === undefined && performance.now() - w0 < 20000;) r._work(40);
      // (another one was asked instead — the next nearest, from wherever it stands: not looked at)
      if (item === it) { const o = out[it.who.i % 5]; o.asked++; if (r.chapters.get(A.key)?.legs.some((l) => l.kind === 'quad')) o.rode++; }
      item.asked = null; r.chapters.delete(A.key);
    }
    return out;
  });
  const lined = line.reduce((n, o) => n + o.asked, 0);
  console.log(`      (asked to the quads without being sent, by their place on the line: ${line.map((o) => `${o.rode} of ${o.asked}`).join(', ')} would ride)`);
  check('whichever of the five places on the line of the race is its own, one of them who goes to the quads after a visitor gets to it and rides — from the mat onto the track, then along it: not through a post of the arch',
    lined >= 5 && line.reduce((n, o) => n + o.rode, 0) >= lined * 0.8 && line.filter((o) => o.asked).length >= 3 && line.every((o) => o.asked < 2 || o.rode >= 1), JSON.stringify(line));
  // (the other games, as the plans go: each of those who could go is asked as if a visitor had begun that game beside it)
  const others = await ada.page.evaluate(async () => {
    const m = window.__mmf, r = m.regulars, race = m.world.games.race, now = () => r.clock() / 1000, wait = (n) => new Promise((res) => setTimeout(res, n)), out = {};
    for (const kind of ['quad', 'wheel', 'wing', 'climb']) {
      const place = r.places[kind][0], o = (out[kind] = { tried: 0, led: false });
      if (!place) continue;
      const far = (it) => Math.hypot(it.peer.x - place.x, it.peer.z - place.z);
      const free = [...r.here.values()].filter((it) => it.drawn && it.peer.visible && !it.lead && !it.asked && it.leg && (it.leg.kind === 'way' || (it.leg.kind === 'stay' && !it.leg.back))).sort((a, b) => far(a) - far(b));
      for (const it of free.slice(0, 10)) {
        if (it.lead || it.asked) continue;
        o.tried++;
        const n0 = r._serial;
        r._send({ kind, place }, it.peer.x, it.peer.z, now(), 7000 + o.tried);
        if (r._serial === n0) continue; // (it could not go: it is about to leave, or to sit down)
        const item = [...r.here.values()].find((q) => q.asked && q.asked.key.endsWith(`:${r._serial}`)), A = item.asked;
        for (const w0 = performance.now(); item.asked === A && r.chapters.has(A.key) && r.chapters.get(A.key) === undefined && performance.now() - w0 < 20000;) r._work(40);
        for (let k = 0; k < 600 && item.asked === A; k++) await wait(20);
        const L = item.lead;
        if (!L || L.key !== A.key) continue; // (no time for it, or no way)
        const legs = L.chapter.legs, ride = legs.find((l) => l.kind === 'quad');
        Object.assign(o, { led: true, name: item.who.name, far: Math.round(far(item)), span: L.span, kinds: legs.map((l) => (l.kind === 'way' && l.mode.filter((a) => a === 3).length > 12 ? 'climb' : l.kind)), ...(ride && { laps: Math.round(((ride.T * ride.speed) / race.length) * 100) / 100 }) });
        break;
      }
    }
    return out;
  });
  console.log(`      (asked to the other games: ${Object.entries(others).map(([kind, o]) => `${kind} — ${o.led ? `${o.name}, from ${o.far} m${kind === 'quad' && o.laps ? `, ${o.laps} laps` : ''}` : `nobody of ${o.tried} had the time`}`).join('; ')})`);
  check('to the quads it is the same — the owner\'s example: one runs to the paddock and rides the laps of a race, as many as there is time for, three at the most; and to the wheel or the theatre, when there is time',
    others.quad.led && others.quad.kinds.includes('quad') && others.quad.laps >= 1 && others.quad.laps <= 3 && Math.abs(others.quad.laps - Math.round(others.quad.laps)) < 0.02 && (!others.wheel.led || others.wheel.kinds.includes('wheel')) && (!others.wing.led || others.wing.kinds.includes('fly')),
    JSON.stringify(others));
  await api('/api/release', { set: { regularsFollow: false } });

  // ---- what they scored, on the boards of the games (the owner's switch `regularScores`) ----------------------------
  const boardsOf = (v) => v.page.evaluate(() => { const m = window.__mmf, out = {}; for (const id of [...Object.keys(m.fair.stands), 'sky']) if (m.fair.tops[id]) out[id] = m.fair.tops[id]; return { at: m.worldClock(), boards: out, stand: m.fair.stands.shoot?.lists || null }; });
  const theirsOn = (b) => Object.values(b.boards).reduce((n, tops) => n + PERIODS.reduce((k, p) => k + (tops[p] || []).filter((e) => e.regular).length, 0), 0);
  const plain = await boardsOf(ada);
  await api('/api/release', { set: { regularScores: true } });
  await until(async () => theirsOn(await boardsOf(ada)) > 0, 30000);
  const shown = await boardsOf(ada), kept = await api('/api/scores?board=all'), rs = new RegularScores(), wrong = [];
  for (const [id, tops] of Object.entries(shown.boards)) {
    // (a score of theirs is made at its minute, and the boards are told again every minute: a board shows the lists of a moment of the last few minutes)
    const real = kept?.boards?.[id]?.tops || none, moments = Array.from({ length: 19 }, (_, k) => rs.blend(id, real, shown.at - k * 10_000));
    for (const p of PERIODS) if (!moments.some((lists) => linesOf(lists[p]) === linesOf(tops[p]))) wrong.push(`${id} ${p}`);
  }
  const withTheirs = Object.keys(shown.boards).filter((id) => (shown.boards[id].all || []).some((e) => e.regular)), served = Object.values(kept?.boards || {}).flatMap((b) => PERIODS.flatMap((p) => b.tops?.[p] || []));
  console.log(`      (${Object.keys(shown.boards).length} boards in the valley as delivered, ${withTheirs.length} of them with lines of theirs — ${theirsOn(shown)} lines in all; the shooting gallery, of all time: ${(shown.boards.shoot?.all || []).slice(0, 4).map((e) => `${e.name} ${e.score}`).join(', ')}…)`);
  check('as delivered the boards show the visitors\' scores alone; the owner\'s switch on, each shows what the rule gives for that minute — lines of theirs among the visitors\', six of a list at the most —, the board at the booth itself too',
    theirsOn(plain) === 0 && !wrong.length && withTheirs.length >= 3 && Object.values(shown.boards).every((tops) => PERIODS.every((p) => (tops[p] || []).length <= SHOWN && (tops[p] || []).filter((e) => e.regular).length <= MOST_LINES)) && !!shown.stand && PERIODS.every((p) => linesOf(shown.stand[p]) === linesOf(shown.boards.shoot[p])),
    JSON.stringify({ plain: theirsOn(plain), wrong: wrong.slice(0, 6), withTheirs: withTheirs.length, stand: !!shown.stand }));
  check('…none of it is the server\'s: its lists hold what visitors scored — here, nothing', !!kept?.boards && Object.keys(shown.boards).every((id) => kept.boards[id]?.tops) && served.length === 0, JSON.stringify({ boards: Object.keys(kept?.boards || {}).length, shown: Object.keys(shown.boards).length, served: served.slice(0, 3) }));
  await ada.page.evaluate(() => { const m = window.__mmf, b = m.fair.stands.shoot.board.mesh, yaw = b.rotation.y, x = b.position.x + Math.sin(yaw) * 4.6, z = b.position.z + Math.cos(yaw) * 4.6; m.setCam(x, b.position.y + 0.1, z, (Math.atan2(-(b.position.x - x), -(b.position.z - z)) * 180) / Math.PI, 0); });
  await sleep(4500); // (the word about the free camera has gone from the screen)
  await ada.shot('board.png');
  await ada.page.evaluate(() => window.__mmf.setMode('walk', true));
  await api('/api/release', { set: { regularScores: false } });
  const cleared = await until(async () => theirsOn(await boardsOf(ada)) === 0, 20000);
  check('the switch off, their lines are gone from the boards at once', !!cleared, String(theirsOn(await boardsOf(ada))));

  // ---- pictures to look at (the administrator's view: with their badges)
  for (const [file, x, y, z, yaw, pitch] of [['pier.png', 52, 12, 11, -95, -10], ['beach.png', 20, 9, -60, -150, -12], ['plaza.png', -22, 11, 6, -86, -14], ['arrival.png', -121, 6, -78, 180, -6], ['valley.png', -100, 40, -40, -110, -28]]) {
    await bob.page.evaluate(([x, y, z, yaw, pitch]) => window.__mmf.setCam(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
    await sleep(2500);
    await bob.shot(file);
  }
  // …and those who play, looked at closely: a few of them are told to like nothing but the stones, the tower, the theatre
  await bob.page.evaluate(() => { const r = window.__mmf.regulars; r.cast.forEach((c, i) => { c.likes = [{ climb: 1 }, { dive: 1 }, { wing: 1 }, { visit: 1 }][i % 4]; }); r.chapters.clear(); r.jobs.length = 0; });
  await sleep(1500);
  await until(async () => settled(await bob.regulars()), 240000);
  await sleep(20000);
  for (const [file, x, y, z, yaw, pitch] of [['climb.png', 3, 13, 46, 176, 6], ['tower.png', -27, 22, 135, -27, 10], ['theatre.png', 1.3, 4, 4.1, 135, -2]]) {
    await bob.page.evaluate(([x, y, z, yaw, pitch]) => window.__mmf.setCam(x, y, z, yaw, pitch), [x, y, z, yaw, pitch]);
    for (let k = 0; k < 3; k++) { await sleep(2500); await bob.shot(file.replace('.png', `-${k + 1}.png`)); }
  }
  const played = await bob.page.evaluate(() => { const r = window.__mmf.regulars, kinds = {}; for (const ch of r.chapters.values()) if (ch) for (const l of ch.legs) { const k = l.kind === 'way' ? (l.mode.includes(9) ? 'dive' : l.mode.filter((a) => a === 3).length > 12 ? 'climb' : 'way') : l.kind; kinds[k] = (kinds[k] || 0) + 1; } return kinds; });
  check('told to, they hop up the stones, dive from the tower and fly in the theatre', played.climb > 0 && played.dive > 0 && played.fly > 0, JSON.stringify(played));
  await bob.page.evaluate(() => window.__mmf.setMode('walk', true));

  // ---- a room by address is for who was invited: none there
  await ada.enter('&room=friends');
  await sleep(8000);
  const own = await ada.regulars(), where = await ada.page.evaluate(() => window.__mmf.presence.room);
  check('none in a room by address', where === 'friends' && own.list.length === 0 && own.count === 1, JSON.stringify([where, own.list.length, own.count]));

  // ---- the switch off: gone at once
  await api('/api/release', { set: { regulars: false } });
  const gone = await until(async () => { const r = await bob.regulars(); return r.list.length === 0 ? r : null; }, 20000);
  check('the switch off, they are gone at once: the administrator is on his own', !!gone && gone.count === 1 && /on your own/i.test(await bob.pill()), JSON.stringify([gone?.count, await bob.pill()]));

  // ---- the world is added to — a dozen extras and the wall of the companions switched on, in the running game —: the
  // map is made again, read from the file but for what stands round what was added: still the one made from nothing
  const more = { sanctuary: true, dive: true, bar: true, crack: true, hive: true, spiral: true, walls: true, waves: true, under: true, ages: true, hollow: true, guide: true, plaqueWall: true };
  await api('/api/release', { set: { regulars: true, ...more } });
  const grown = await until(async () => { const got = await bob.page.evaluate(() => { const m = window.__mmf, r = m.regulars, ch = m.world.collision.changes(); return { boxes: ch.boxes.length, floors: ch.floors.length, current: !!r.nav && r.nav.stamp === ch.stamp && !r._again && r.nav.ready }; }); return got.boxes > 150 && got.floors >= 6 && got.current ? got : null; }, 240000);
  await sleep(3000);
  const map2 = await bob.map();
  console.log(`      (with ${map2.since.boxes} obstacles and ${map2.since.floors} floors more than the sealed world: ${map2.worked} cells and ${map2.tried} pairs worked out in the page, the rest read; made from nothing here: ${map2.ms} ms)`);
  check('the world added to while the game runs (a dozen extras, the wall of the companions): the map is made again — read from the file but round what was added, worked out there — and is still, cell for cell, the one made from nothing',
    !!grown && map2.read && map2.current && Object.keys(map2.off).length === 0 && map2.worked > 100 && map2.worked < map2.cells * 0.25 && map2.since.boxes > 150, JSON.stringify({ grown, ...map2 }));
  // …and with the sky open — another world, built with its villages on the mountains and their gate in the meadow
  await api('/api/release', { set: { sky: 'open' } });
  const eve = await visitor('Eve');
  await eve.enter();
  const sky = await until(async () => { const r = await eve.regulars(); return settled(r, 20) ? r : null; }, 300000);
  const map3 = await eve.map();
  console.log(`      (the sky open, the extras on: ${map3.since.boxes} obstacles and ${map3.since.floors} floors more than the sealed world — ${map3.worked} cells and ${map3.tried} pairs worked out in the page; made from nothing here: ${map3.ms} ms)`);
  check('…and in a world built with the sky open and the extras on: read from the same file, worked out round what that world has more — the same map as made from nothing; the regulars are there',
    !!sky && map3.read && map3.current && Object.keys(map3.off).length === 0 && map3.since.floors > map2.since.floors && map3.worked < map3.cells * 0.5, JSON.stringify({ sky: !!sky, ...map3 }));
} catch (err) {
  check('scenario ran to the end', false, err.stack || err.message);
} finally {
  check('no error in the pages', !logs.length, logs.slice(0, 5).join(' | '));
  await browser.close();
  server.kill();
  fs.rmSync(TMP, { recursive: true, force: true });
}
if (/Error|at /.test(serverLog) && results.includes(false)) console.log(serverLog.slice(-3000));
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
