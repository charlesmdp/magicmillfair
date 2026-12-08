// Checks of the boards of scores against what a class, a script and a forger do — without a server or a browser:
// the game's own route() (server/routes.js, which the notebook of the Worker answers through too) over a store in
// memory, with the real limiter (server/api.js) and a clock moved by hand. A class of thirty behind one address
// gets its games on the boards; one browser is still held to its own budget. A guest's score the server does not
// believe comes with no claim, and a claim counts in the browser that made the score alone. A score that would be
// among the ten shown is played again. Under each board's floor a score is refused; better than any of its game's
// bots, it waits for the owner (Still Humming: the pace of its finds). A note of a run counts in its own browser.
// Then the page's side (src/net/Scores.js, with a fetch, a storage and a clock of its own): a score the fair is too
// busy to take is said so, sent again by itself and told once there — by a page loaded again meanwhile too —; a
// refusal says why; where there is a server, no board is drawn from the browser's own lists.
// usage: node tools/scores-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { route } from '../server/routes.js';
import { Limiter } from '../server/api.js';
import { BOARDS, addScore } from '../server/scores.js';
import { randomId, sign } from '../server/token.js';

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const SECRET = 'a-secret-for-the-checks-only-0123456789';
const LAB = ['slide', 'pond', 'boats', 'hill', 'crack', 'hollow', 'waves', 'lava', 'hive', 'flip', 'spiral', 'cars', 'golf', 'ages', 'raft', 'walls', 'sneak', 'mine', 'coaster', 'under', 'dash'];

/** A fair of its own: the store, the clock, and call(method, path, body, address, query, owner) → the answer. */
async function fair() {
  const data = new Map(), t = { now: Date.UTC(2026, 10, 30, 9, 0, 0) };
  const store = {
    get: async (k) => (data.has(k) ? structuredClone(data.get(k)) : undefined),
    put: async (k, v) => { data.set(k, structuredClone(v)); },
    delete: async (k) => { data.delete(k); },
    list: async (prefix = '') => [...data.entries()].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => (a < b ? -1 : 1)),
  };
  const ctx = {
    store, limiter: new Limiter(), now: () => t.now, secret: async () => SECRET, flags: { mail: false }, stripe: { mode: null },
    mail: null, later: (p) => p, build: () => 'v1', push: async () => 0, here: async () => 0,
    directory: async () => ({ rooms: {} }), keep: async () => {}, tell: async () => {}, maxPlayers: 200,
  };
  const call = (method, path, body = null, client = '203.0.113.7', q = '', owner = false) => route({ method, path, query: new URLSearchParams(q), body, client, admin: owner, bearer: '', geo: null, raw: body ? JSON.stringify(body) : null, signature: '', site: 'https://fair.test', cookie: '' }, ctx);
  await store.put('release', { set: Object.fromEntries(LAB.map((b) => [b, true])) });
  await store.put('scores:era', { v: 1, at: t.now });
  // (a run noted for `device`, then `wait` ms; and a score posted with it)
  const play = async (board, device, wait, client = '203.0.113.7') => { const r = await call('POST', '/api/run', { board, device }, client); t.now += wait; return r.body?.run; };
  const post = (board, name, score, run, device, client = '203.0.113.7', extra = {}) => call('POST', '/api/scores', { board, name, score, run, device, ...extra }, client);
  const others = async (board) => (await call('GET', '/api/scores', null, '198.51.100.9', `board=${board}`)).body.tops;
  const mine = async (board, device) => (await call('GET', '/api/scores', null, '198.51.100.9', `board=${board}&device=${device}`)).body.tops;
  const flagged = async () => (await call('GET', '/api/flagged', null, '198.51.100.1', '', true)).body.flagged;
  const account = (device, name, client) => call('POST', '/api/account', { action: 'create', device, name, password: 'a long password' }, client);
  return { data, t, store, call, play, post, others, mine, flagged, account };
}
const dev = () => randomId(16);
const tally = (list) => list.reduce((m, s) => ((m[s] = (m[s] || 0) + 1), m), {});

// ------------------------------------------------------------------------------- a class on one address
{
  const f = await fair(), school = '192.0.2.50';
  const pupils = Array.from({ length: 30 }, (_, i) => ({ name: `Pupil${String(i + 1).padStart(2, '0')}`, device: dev() }));
  const visits = [];
  for (const p of pupils) visits.push((await f.call('POST', '/api/visit', { device: p.device, tz: -60 }, school)).status);
  check('thirty pupils open the game in the same minute, behind their school\'s one address: thirty visits counted', visits.every((s) => s === 200), tally(visits));
  // an hour of class: every pupil starts a run of the slope each minute, and tells its time fifty seconds later
  const notes = [], scores = [];
  for (let minute = 0; minute < 60; minute++) {
    for (const p of pupils) { const r = await f.call('POST', '/api/run', { board: 'hill', device: p.device }, school); notes.push(r.status); p.run = r.body?.run; }
    f.t.now += 50_000;
    for (const [i, p] of pupils.entries()) scores.push((await f.post('hill', p.name, 40_000 + i * 10 + minute, p.run, p.device, school)).status);
    f.t.now += 10_000;
  }
  const day = await f.others('hill');
  check('…and an hour of class, a game a minute each (1,800 games): every note given, every time on the board', notes.every((s) => s === 200) && scores.every((s) => s === 200) && day.day.length === 10 && day.day[0].name === 'Pupil01', { notes: tally(notes), scores: tally(scores), first: day.day[0] });
  // one browser is still held to its own: eight a minute — and a page that names none counts as one for its address
  f.t.now += 61_000;
  const one = pupils[0], runs = [], said = [], bare = [];
  for (let k = 0; k < 9; k++) runs.push(await f.play('hill', one.device, 0, school));
  f.t.now += 30_000;
  for (const run of runs) said.push(await f.post('hill', one.name, 25_000, run, one.device, school));
  const another = await f.post('hill', pupils[1].name, 25_000, await f.play('hill', pupils[1].device, 6000, school), pupils[1].device, school);
  for (let k = 0; k < 9; k++) bare.push((await f.post('hill', 'Nobody', 60_000, 'no note', undefined, '192.0.2.77')).status);
  const last = said[8];
  check('one browser is held to eight scores a minute (and told when to come back) while the others behind its address go on; a page that names no browser counts as one for its address',
    said.slice(0, 8).every((r) => r.status === 200) && last.status === 429 && last.headers['Retry-After'] === '60' && another.status === 200 && bare.slice(0, 8).every((s) => s === 400) && bare[8] === 429,
    { browser: said.map((r) => r.status), another: another.status, bare });
}

// ------------------------------------------------------------------------------- claims
{
  const f = await fair(), guest = dev(), elsewhere = dev();
  // a guest's booth game with no game behind it: not believed — and no claim comes with it
  const shoot = await f.play('shoot', guest, 43_000);
  const lie = await f.post('shoot', 'Ghost', 9999, shoot, guest);
  // a guest's time on the slope (no referee there, and believable): a claim comes with it, good in that browser alone
  const hill = await f.play('hill', guest, 30_000);
  const fair1 = await f.post('hill', 'Ghost', 25_000, hill, guest);
  await f.account(elsewhere, 'Elsewhere', '198.51.100.30');
  const stolen = await f.call('POST', '/api/scores/claim', { device: elsewhere, claims: [fair1.body.claim] }, '198.51.100.30');
  // (…and a claim signed for a score it was never given for, for another browser: as if handed over)
  const forged = await sign(SECRET, { c: 1, b: 'shoot', s: 9999, x: f.t.now + 60_000, n: randomId(9), dv: guest });
  const handed = await f.call('POST', '/api/scores/claim', { device: elsewhere, claims: [forged] }, '198.51.100.30');
  await f.account(guest, 'Ghost', '198.51.100.31');
  const kept = await f.call('POST', '/api/scores/claim', { device: guest, claims: [fair1.body.claim] }, '198.51.100.31');
  const board = await f.others('hill'), gallery = await f.others('shoot');
  check('a guest\'s score the server does not believe comes with no claim; a believed one does, and counts in the browser that made it — not in another',
    lie.status === 200 && lie.body.guest === true && !('claim' in lie.body) && typeof fair1.body.claim === 'string' && stolen.body.claimed.length === 0 && handed.body.claimed.length === 0
    && kept.body.claimed.join() === 'hill' && board.all.map((e) => `${e.name}:${e.score}`).join() === 'Ghost:25000' && gallery.all.length === 0 && gallery.day.length === 0,
    { lie: lie.body.claim, stolen: stolen.body.claimed, handed: handed.body.claimed, kept: kept.body.claimed, all: board.all, gallery: gallery.all });
  // a guest kept out in silence: their score shows to them, and comes with no claim either
  const hushed = dev();
  await f.call('POST', '/api/bans', { dev: hushed, name: 'Hush', hours: 1, quiet: true }, '198.51.100.1', '', true);
  const quiet = await f.post('hill', 'Hush', 26_000, await f.play('hill', hushed, 30_000), hushed);
  check('a guest kept out in silence sees their score, gets no claim, and nobody else sees it', quiet.status === 200 && !('claim' in quiet.body) && (await f.mine('hill', hushed)).day.some((e) => e.name === 'Hush') && !(await f.others('hill')).day.some((e) => e.name === 'Hush'), [quiet.status, quiet.body.claim]);
}

// ------------------------------------------------------------------------------- places six to ten are played again
{
  const f = await fair();
  let state = null;
  for (const [i, name] of ['Ann', 'Ben', 'Cy', 'Dee', 'Eve'].entries()) state = addScore(state, 'shoot', { name, score: 80 + i }, f.t.now).state;
  await f.store.put('board:shoot', state);
  const sixth = dev(), guest = dev();
  await f.account(sixth, 'Sixth', '198.51.100.40');
  const s = await f.post('shoot', 'Sixth', 79, await f.play('shoot', sixth, 43_000), sixth);
  const g = await f.post('shoot', 'Pass', 78, await f.play('shoot', guest, 43_000), guest);
  // (ten better on every list: an eleventh place is shown nowhere, and nothing is played again)
  for (const [i, name] of ['Fay', 'Gus', 'Hal', 'Ivy', 'Jo'].entries()) state = addScore(state, 'shoot', { name, score: 85 + i }, f.t.now).state;
  await f.store.put('board:shoot', state);
  const eleventh = await f.post('shoot', 'Sixth', 79, await f.play('shoot', sixth, 43_000), sixth);
  const seen = await f.others('shoot'), list = await f.flagged();
  check('a score that would be sixth — or among the ten of any list, a guest\'s too — is played again: no game behind it, nobody else sees it; an eleventh is played again by nobody',
    s.status === 200 && s.body.rank === 6 && g.status === 200 && !('claim' in g.body) && !seen.all.some((e) => e.name === 'Sixth') && !seen.day.some((e) => e.name === 'Pass')
    && list.filter((e) => e.board === 'shoot').map((e) => `${e.name}:${e.why}`).sort().join() === 'Pass:no game came with it,Sixth:no game came with it' && eleventh.status === 200,
    { sixth: s.body.rank, all: seen.all.map((e) => e.name), flagged: list.map((e) => `${e.name}:${e.why}`) });
}

// ------------------------------------------------------------------------------- the floors, and better than the bots
{
  const f = await fair(), me = dev();
  await f.account(me, 'Ace', '198.51.100.50');
  const tell = async (board, score, wait) => f.post(board, 'Ace', score, await f.play(board, me, wait), me);
  const refused = {
    golf9: (await tell('golf', 9000, 0)).status, // nine holes in one, at once
    golf18in10s: (await tell('golf', 18_010, 60_000)).status, // two a hole — in ten seconds
    sky100: (await tell('sky', 100_000, 90_000)).status, // a climb in 1:40 (a bot that never misses: about 150 s)
    hive85: (await tell('hive', 85_000, 90_000)).status, // longer on the combs than the bees allow anybody
    under100in30s: (await tell('under', 100_999_999 - 30, 1000)).status, // a hundred found, the last at 0:00:30
  };
  f.t.now += 61_000;
  const golf = await tell('golf', 18_090, 95_000); // eighteen strokes in 1:30: better than the perfect player's round (19 in 83 s)
  const sky = await tell('sky', 130_000, 115_000); // 2:10: better than a bot that never misses
  f.t.now += 61_000;
  const hive = await tell('hive', 76_000, 80_000); // longer than its bot ever held (74.8 s)
  const under = await tell('under', 99_999_999 - 300, 1000); // 99 found, the last at 0:05:00 (its bot: 9:22)
  const fine = await tell('cars', 36_000, 30_000); // a little slower than its bot: believed
  const asOthers = await f.others('golf'), asAce = await f.mine('golf', me), skyAll = await f.others('sky');
  const list = await f.flagged(), why = Object.fromEntries(list.map((e) => [e.board, e.why]));
  check('under the floor of each board a score is refused: golf in nine strokes, or two a hole in ten seconds (its rules alone wait 24 s); a climb in 1:40; longer on the combs than the bees allow; a hundred found in half a minute',
    Object.values(refused).every((s) => s === 400), refused);
  check('better than any of its game\'s bots, a score is answered as if believed and kept apart: its author sees it, nobody else does; the owner finds it as "faster than any bot" (held longer, found faster…); a little slower than the bot is on the board at once',
    [golf, sky, hive, under, fine].every((r) => r.status === 200) && golf.body.rank === 1 && !asOthers.all.length && asAce.all[0]?.score === 18_090 && !skyAll.all.length
    && why.golf === 'faster than any bot' && why.sky === 'faster than any bot' && why.hive === 'held longer than any bot' && why.under === 'found faster than any bot' && !why.cars && (await f.others('cars')).all[0]?.score === 36_000,
    why);
  const take = await f.call('POST', '/api/flagged', { id: list.find((e) => e.board === 'golf').id, accept: true }, '198.51.100.1', '', true);
  const after = await f.others('golf');
  check('the owner takes it: on the four lists of its board for everybody, and off the list of those waiting', take.status === 200 && !take.body.flagged.some((e) => e.board === 'golf') && ['day', 'week', 'month', 'all'].every((p) => after[p][0]?.name === 'Ace' && after[p][0].score === 18_090), after.all);
  check('every board\'s figure for its bots lies between what it believes, on the side of the better scores', Object.entries(BOARDS).every(([, b]) => b.fast === undefined || (b.fast >= b.min && b.fast <= b.max)) && LAB.filter((b) => b !== 'under' && b !== 'pond' && b !== 'waves' && b !== 'dash').every((b) => Number.isFinite(BOARDS[b].fast)) && BOARDS.under.pace?.least < BOARDS.under.pace?.bot,
    Object.fromEntries(Object.entries(BOARDS).filter(([, b]) => b.fast !== undefined).map(([id, b]) => [id, `${b.min}…${b.fast}…${b.max}`])));
}

// ------------------------------------------------------------------------------- Still Humming: the pace of the finds
{
  const f = await fair(), me = dev();
  await f.account(me, 'Mole', '198.51.100.60');
  const tell = async (found, secs, wait) => f.post('under', 'Mole', found * 1_000_000 + 999_999 - secs, await f.play('under', me, wait), me);
  const first = await tell(20, 1800, 1000); // 20 found, the last at 0:30:00
  f.t.now += 300_000;
  const rushed = await tell(80, 3600, 1000); // five minutes later: sixty more (its bot needs 5.68 s a find: 341 s)
  f.t.now += 2 * 3600_000;
  const later = await tell(80, 9000, 1000); // two hours later: believed
  const seen = await f.others('under'), why = (await f.flagged()).filter((e) => e.board === 'under').map((e) => e.why);
  check('Still Humming: what is found since the last score must fit the time since — sixty more in five minutes waits for the owner; the same two hours later is on the board',
    first.status === 200 && rushed.status === 200 && later.status === 200 && seen.all[0]?.score === 80 * 1_000_000 + 999_999 - 9000 && why.join() === 'more found than the time since its last score allows', { all: seen.all, why });
}

// ------------------------------------------------------------------------------- the note of a run, and its browser
{
  const f = await fair(), a = dev(), b = dev();
  const run = await f.play('hill', a, 30_000);
  const other = await f.post('hill', 'Bea', 25_000, run, b);
  const own = await f.post('hill', 'Ann', 25_000, run, a);
  const bare = await f.play('hill', undefined, 30_000), withOne = await f.post('hill', 'Cid', 25_000, bare, b);
  // (a note signed before notes named their browser: good anywhere for the hours it has left)
  const old = await sign(SECRET, { b: 'hill', t: f.t.now - 30_000, n: randomId(9), s: 5, v: 'v1' }), older = await f.post('hill', 'Dot', 25_000, old, b);
  check('a note of a run counts from the browser that asked for it: another browser is refused (and the note is not spent), one with none too; a note from before notes named one still counts',
    other.status === 400 && /another browser/.test(other.body.error) && own.status === 200 && withOne.status === 400 && older.status === 200, [other.status, other.body.error, own.status, withOne.status, older.status]);
}

// ------------------------------------------------------------------------------- the owner's list of what was not believed
{
  const f = await fair(), me = dev();
  await f.store.put('flagged', Array.from({ length: 205 }, (_, i) => ({ id: `old${i}`, board: 'shoot', name: `Old${i}`, score: 9000, at: f.t.now - 1000, why: 'no game came with it', guest: true })));
  const tell = async (score) => f.post('cars', 'Rush', score, await f.play('cars', me, 40_000), me);
  const r1 = await tell(30_000); f.t.now += 61_000;
  const r2 = await tell(33_000); f.t.now += 61_000; // (worse than the one waiting: nothing more to look at)
  const r3 = await tell(25_000); // (better: it takes the place of the one that waited)
  const list = await f.flagged(), rush = list.filter((e) => e.name === 'Rush');
  check('the owner\'s list keeps the newest two hundred, and a name the server keeps doubting on a board once, with its best', [r1, r2, r3].every((r) => r.status === 200) && list.length === 200 && list[0].name === 'Rush' && rush.length === 1 && rush[0].score === 25_000 && !list.some((e) => e.id === 'old0'), { length: list.length, rush });
}

// ------------------------------------------------------------------------------- the page's side
{
  // (the page's modules as Vite serves them — its base address put in — next to this fair, whose fetch answers
  // through route(); the clock, the timers and the storage are the check's own: last, as they are for everybody)
  const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-scores-'));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const copy = (from, to, swaps = []) => { let text = fs.readFileSync(path.join(ROOT, from), 'utf8').replaceAll('import.meta.env.BASE_URL', "'/'"); for (const [a, b] of swaps) text = text.replaceAll(a, b); fs.writeFileSync(path.join(dir, to), text); };
  copy('src/net/api.js', 'api.js');
  copy('src/net/Scores.js', 'Scores.js', [["'../../server/scores.js'", `'${pathToFileURL(path.join(ROOT, 'server/scores.js')).href}'`], ["'./device.js'", `'${pathToFileURL(path.join(ROOT, 'src/net/device.js')).href}'`]]);
  const f = await fair();
  let now = f.t.now;
  Object.defineProperty(f.t, 'now', { get: () => now, set: (v) => { now = v; } });
  Date.now = () => now;
  const timers = [];
  globalThis.setTimeout = (fn, ms) => { const t = { at: now + Math.max(0, ms || 0), fn }; timers.push(t); return t; };
  globalThis.clearTimeout = (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); };
  const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };
  globalThis.localStorage = memory(); globalThis.sessionStorage = memory();
  // (what the fair does next: busy for so many scores, so many notes, so many boards asked; an answer lost on the way)
  const plan = { busy: 0, busyRuns: 0, broken: 0, lost: 0 };
  let inflight = 0;
  const answer = (status, b, headers = {}) => { const h = Object.fromEntries(Object.entries({ 'content-type': 'application/json', ...headers }).map(([k, v]) => [k.toLowerCase(), v])); return { ok: status >= 200 && status < 300, status, headers: { get: (k) => h[k.toLowerCase()] ?? null }, json: async () => b }; };
  const reply = async (href, opts) => {
    const u = new URL(href, 'https://fair.test'), method = opts.method || 'GET', body = opts.body ? JSON.parse(opts.body) : null;
    if (u.pathname === '/api/scores' && method === 'POST' && plan.busy > 0) { plan.busy--; return answer(429, { error: 'Too many requests.' }, { 'Retry-After': '60' }); }
    if (u.pathname === '/api/run' && plan.busyRuns > 0) { plan.busyRuns--; return answer(503, { error: 'Busy.' }); }
    if (u.pathname === '/api/scores' && method === 'GET' && plan.broken > 0) { plan.broken--; return answer(500, { error: 'Broken.' }); }
    const r = u.pathname === '/api/status' ? { status: 200, body: { ok: true, time: now } } : await f.call(method, u.pathname, body, '192.0.2.50', u.search.slice(1));
    if (u.pathname === '/api/scores' && method === 'POST' && plan.lost > 0) { plan.lost--; throw new TypeError('the answer was lost on the way'); }
    return answer(r.status, r.body, r.headers);
  };
  globalThis.fetch = async (href, opts = {}) => { inflight++; try { return await reply(href, opts); } finally { inflight--; } };
  // (time goes by: each timer that falls due runs, and what it asked is answered — signing a note takes real time)
  const settle = async () => { for (let i = 0; i < 5 || inflight > 0; i++) await new Promise((ok) => setImmediate(ok)); };
  const pass = async (ms) => { const end = now + ms; for (;;) { await settle(); timers.sort((a, b) => a.at - b.at); const t = timers[0]; if (!t || t.at > end) break; timers.shift(); now = t.at; t.fn(); await settle(); } now = end; };
  const { Scores } = await import(pathToFileURL(path.join(dir, 'Scores.js')).href);
  const s = new Scores('hill'), game = async (wait = 30_000) => { await s.start(); await pass(wait); };
  await game();
  const plain = await s.submit('Ann', 25_000);
  await game();
  plan.busy = 2;
  let late = null;
  const waiting = await s.submit('Bob', 24_000, null, (x) => { late = x; });
  await pass(70_000);
  const soon = late;
  await pass(130_000);
  check('the page: a score the fair is too busy to take is said so — no board drawn meanwhile —, sent again when the fair says, then told once it is there',
    plain.shared === true && plain.tops?.day[0]?.name === 'Ann' && waiting.waiting === true && waiting.tops === null && soon === null && late?.late === true && late.tops?.day[0]?.name === 'Bob' && plan.busy === 0, { waiting, late: late && { late: late.late, first: late.tops?.day[0] } });
  await game(1000);
  const refused = await s.submit('Cy', 60_000);
  plan.busyRuns = 2;
  const started = s.start(); await pass(3500); await started;
  const noNote = await s.submit('Dee', 25_000);
  plan.busyRuns = 1;
  const second = s.start(); await pass(3500); await second; await pass(30_000);
  const secondTry = await s.submit('Eve', 25_000);
  check('the page: a refusal says why; a note refused is asked for once more, three seconds later — refused again, the score is said not counted, and why',
    refused.refused === 'the time does not match the run' && refused.tops === null && noNote.refused === 'the fair was too busy to note when this game began' && secondTry.shared === true && secondTry.tops?.day.some((e) => e.name === 'Eve'), [refused.refused, noNote.refused, secondTry.shared]);
  await game();
  plan.busy = 1;
  const before = await s.submit('Fay', 23_600, null, () => { throw new Error('that page is gone'); });
  const kept = JSON.parse(sessionStorage.getItem('mmf.unsent') || '[]');
  timers.length = 0; // (the page is loaded again: its timers go with it)
  const { Scores: Again } = await import(`${pathToFileURL(path.join(dir, 'Scores.js')).href}?again`);
  let heard = null;
  Again.resume((x) => { heard = x; });
  await pass(200_000);
  check('the page: loaded again while a score waited (a new version online), it sends that score and tells it',
    before.waiting === true && kept.length === 1 && kept[0].body.name === 'Fay' && heard?.late === true && heard.board === 'hill' && heard.score === 23_600 && heard.tops?.day[0]?.name === 'Fay' && JSON.parse(sessionStorage.getItem('mmf.unsent')).length === 0, heard && { board: heard.board, score: heard.score, first: heard.tops?.day[0] });
  await game();
  plan.lost = 1; late = null;
  const t = new Again('hill');
  await t.start(); await pass(30_000);
  const gone = await t.submit('Hal', 23_300, null, (x) => { late = x; });
  await pass(100_000);
  plan.broken = 2;
  const every = await Again.everywhere(), one = await new Again('hill').both();
  check('the page: an answer lost on the way — the score had arrived — is said there once sent again; a fair that does not give its boards: none drawn from the browser\'s own lists',
    gone.waiting === true && late?.counted === true && late.tops?.day[0]?.name === 'Hal' && every.world === null && one.tops === null, { late: late && { counted: late.counted }, every: every.world, one: one.tops });
}

const passed = results.filter(Boolean).length;
console.log(`\n${passed}/${results.length} checks passed`);
process.exit(passed === results.length ? 0 : 1);
