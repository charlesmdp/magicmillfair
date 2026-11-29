// Checks of what keeps a script from writing without end, or from mailing strangers — without a browser, without a
// server: the game's own route() (server/routes.js, which the notebook of the Worker answers through too) over a
// store in memory, with a clock moved by hand and a mailer that writes down what it is handed.
//   · the limiter (server/api.js): a request turned away uses up nothing; its memory has a ceiling; no address is
//     taken for its neighbours;
//   · the accounts (server/accounts.js): a class behind one address makes its accounts and signs in; a sign-in with
//     Google counts once; an address is one account's, however it is written; wrong passwords fade, and never
//     close an account to its codes; signing out and the look kept are counted lightly, and write only what changed;
//   · the e-mails (server/mails.js): three welcomes, links and codes a day to one mailbox, kept as an HMAC; what is
//     paid for always leaves; the owner is told once a day past five hundred; a code or a link that is not sent
//     leaves the last one good;
//   · the figures (server/stats.js): only the names the game sends; what was kept before is cleaned on the next
//     write; the lists have a ceiling; an address posts as often as a school, and reads them lightly;
//   · GET /api/shop: the first visit written down, as often as a school brings new browsers — and answered all the same;
//   · the keys: the owner's cannot be guessed without end.
// usage: node tools/abuse-test.mjs
import { route } from '../server/routes.js';
import { Limiter, LIMITS, COUNTS, allowed } from '../server/api.js';
import { canonEmail, welcomeMail, passMail, sponsorMail } from '../server/mail.js';
import { MAILBOX_DAY, ALERT_DAY } from '../server/mails.js';
import { KNOWN } from '../server/stats.js';
import { TRIAL } from '../server/items.js';
import { device as deviceOf, origin as originOf } from '../src/extras/stats.js';

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' && !ok ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };
const SITE = 'https://fair.example', OWNER = 'the-owners-own-key-0123456789', MINUTE = 60_000, HOUR = 3600_000, DAY = 24 * HOUR;
const SCHOOL = '192.0.2.50';
const dev = (n) => `abuse-test-device-${n}`.padEnd(24, 'x');

/** A fair of its own: a store in memory (that counts what is written), a limiter, a clock, a mailer. */
function fair() {
  const kept = new Map(), sent = [], waits = [], clock = { t: Date.UTC(2026, 10, 2, 9) }, tally = { writes: 0 };
  const store = {
    get: async (k) => (kept.has(k) ? structuredClone(kept.get(k)) : undefined),
    put: async (k, v) => { tally.writes++; kept.set(k, structuredClone(v)); },
    delete: async (k) => { tally.writes++; kept.delete(k); },
    list: async (prefix = '') => [...kept].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]),
  };
  const ctx = {
    store, limiter: new Limiter(), now: () => clock.t, secret: async () => 'the-secret-of-this-test', flags: {}, later: (p) => waits.push(p),
    mail: async (m) => { sent.push(m); }, google: { id: 'test-client', secret: 'test-secret', auth: 'https://accounts.example/auth', token: 'https://accounts.example/token' },
  };
  const call = (method, target, { body = null, from = SCHOOL, key = '' } = {}) => {
    const [path, query = ''] = target.split('?');
    return route({ method, path, query: new URLSearchParams(query), body, client: from, admin: key === OWNER, bearer: key, site: SITE }, ctx);
  };
  const acct = (body, from) => call('POST', '/api/account', { body, from });
  const settle = async () => { while (waits.length) await Promise.all(waits.splice(0)); };
  return { kept, sent, clock, ctx, call, acct, settle, tally };
}

// ------------------------------------------------------------------------------------------------- the limiter
{
  // a minute of a hundred tries, minute after minute: thirty a minute get in — the refusals use up nothing —
  // until the three hundred of the hour; then the next hour
  const l = new Limiter(), per = [];
  for (let m = 0; m < 12; m++) { let yes = 0; for (let i = 0; i < 100; i++) if (allowed(l, 'account', 'a', m * MINUTE + i * 500 + 1)) yes++; per.push(yes); }
  const nextHour = allowed(l, 'account', 'a', HOUR + 2);
  check('limiter: a request turned away is not counted — thirty a minute get in however often the others were refused, until the hour\'s three hundred; the next hour opens again',
    per.slice(0, 10).every((n) => n === 30) && per[10] === 0 && per[11] === 0 && nextHour && LIMITS.account[0][0] === 30 && LIMITS.account[1][0] === 300, per);

  // what must all say yes: none is counted when one says no
  const l2 = new Limiter();
  for (let i = 0; i < 60; i++) allowed(l2, ['stats', 'statsNew'], 'b', 1000 + i);
  const one = allowed(l2, ['stats', 'statsNew'], 'b', 2000), statsCount = l2.hits.get(`stats:60000:b`)?.count;
  check('limiter: several routes asked together — when one says no, none of them counts the request', one === false && statsCount === 60, [one, statsCount]);

  // the memory: over, then oldest
  const small = new Limiter(1000);
  for (let i = 0; i < 600; i++) small.allow(`over:${i}`, 5, 1000, 10);
  for (let i = 0; i < 900; i++) small.allow(`live:${i}`, 5, HOUR, 2000);
  const kinds = [...small.hits.keys()].reduce((n, k) => { n[k.split(':')[0]] = (n[k.split(':')[0]] || 0) + 1; return n; }, {});
  const crowd = new Limiter(1000);
  for (let i = 0; i < 5000; i++) crowd.allow(`addr:${i}`, 5, HOUR, 3000 + i);
  const big = new Limiter();
  for (let i = 0; i < 200_000; i++) allowed(big, 'door', `2001:db8:${(i >> 16).toString(16)}:${(i & 0xffff).toString(16)}::1`, 5000 + i);
  check(`limiter: its memory has a ceiling — a crowd of addresses goes through: the counts that are over go first, then the oldest (${COUNTS} counts at the most, some 21 MB)`,
    small.hits.size <= 1000 && kinds.live === 900 && !kinds.over && crowd.hits.size <= 1000 && crowd.hits.has('addr:4999') && !crowd.hits.has('addr:0') && big.hits.size <= COUNTS && big.hits.size > COUNTS * 0.8,
    [small.hits.size, kinds, crowd.hits.size, big.hits.size]);

  // an address is itself: its neighbours of the same /64 are not it
  const l3 = new Limiter();
  for (let i = 0; i < 30; i++) allowed(l3, 'account', '2001:db8:1:2::1', 100);
  check('limiter: an IPv6 address is counted for itself — its neighbours in the same /64 (each a pupil\'s computer, on many networks) are not held up',
    !allowed(l3, 'account', '2001:db8:1:2::1', 101) && allowed(l3, 'account', '2001:db8:1:2::2', 101));
}

// ------------------------------------------------------------------------------------------------- the accounts
{
  const f = fair();
  // a class of thirty behind the school's one address: the accounts made in a minute…
  const made = [];
  for (let i = 0; i < 30; i++) { made.push((await f.acct({ action: 'create', device: dev(i), name: `Pupil ${i}`, password: `secret ${i} of the class` })).status); f.clock.t += 1500; }
  // …and twenty-five minutes later, on other computers, everybody signs in — six mistype first
  f.clock.t += 25 * MINUTE;
  const signed = [];
  for (let i = 0; i < 30; i++) {
    if (i < 6) { signed.push((await f.acct({ action: 'login', device: dev(100 + i), name: `Pupil ${i}`, password: 'not the password' })).status); f.clock.t += 3000; }
    signed.push((await f.acct({ action: 'login', device: dev(100 + i), name: `Pupil ${i}`, password: `secret ${i} of the class` })).status);
    f.clock.t += 3000;
  }
  check('accounts: a class of thirty behind one address makes its accounts within a minute, then signs in on other computers — six mistyping first — within two',
    made.every((s) => s === 200) && signed.filter((s) => s === 200).length === 30 && signed.filter((s) => s === 403).length === 6, [made.join(), signed.join()]);

  // Google: the way out counts against the sign-ins of the address, the way back does not
  const G = '198.51.100.7', out = [], back = [];
  for (let i = 0; i < 30; i++) {
    out.push((await f.call('GET', '/api/google/start', { from: G })).status);
    back.push((await f.acct({ action: 'google', device: dev(200 + i), claim: `a-claim-that-has-expired-${i}` }, G)).status);
  }
  const more = (await f.call('GET', '/api/google/start', { from: G })).status;
  check('accounts: thirty sign-ins with Google from one address in a minute — each counted once, as it leaves for Google (the way back is counted lightly, apart)',
    out.every((s) => s === 302) && back.every((s) => s === 403) && more === 429, [out.join(), back.join(), more]);
  // no ceiling for everybody together: whoever fills one would stop every sale (a payment needs an account)
  const many = [];
  for (let a = 0; a < 10; a++) for (let i = 0; i < 12; i++) many.push((await f.acct({ action: 'join', device: dev(1000 + a * 100 + i), name: `Many ${a}x${i}`, email: `many.${a}.${i}@example.net` }, `203.0.113.${a + 1}`)).status);
  check('accounts: no ceiling for everybody together — a hundred and twenty accounts from ten addresses in a minute are all made', many.length === 120 && many.every((s) => s === 200), many.filter((s) => s !== 200).length);
}
{
  const f = fair();
  // an account made before the list of addresses was kept by mailbox
  f.kept.set('acct:old timer', { name: 'Old Timer', salt: 's', hash: 'h', created: 1, devices: [], items: [], email: 'o.l.d.timer+fair@gmail.com' });
  f.kept.set('mail:o.l.d.timer+fair@gmail.com', { acct: 'old timer' });
  f.kept.set('mailidx', { at: 1 });
  const ada = await f.acct({ action: 'create', device: dev(1), name: 'Ada', password: 'correct horse', email: ' Ada.Lovelace+fair@GoogleMail.com ' });
  const again = await f.acct({ action: 'create', device: dev(2), name: 'Eve', password: 'correct horse', email: 'adalovelace@gmail.com' });
  const old = await f.acct({ action: 'create', device: dev(2), name: 'Eve', password: 'correct horse', email: 'OLDTIMER@gmail.com' });
  const eve = await f.acct({ action: 'create', device: dev(2), name: 'Eve', password: 'correct horse', email: 'eve@example.org' });
  const take = await f.acct({ action: 'email', device: dev(2), email: 'a.d.a.l.o.v.e.l.a.c.e@gmail.com', password: 'correct horse' });
  const joined = await f.acct({ action: 'join', device: dev(3), name: 'Joe', email: 'ADALOVELACE+x@gmail.com' });
  const own = await f.acct({ action: 'email', device: dev(1), email: 'adalovelace@gmail.com', password: 'correct horse' });
  const other = await f.acct({ action: 'email', device: dev(2), email: 'eve.new@example.org', password: 'correct horse' });
  const said = (r) => JSON.stringify(r.body);
  check('accounts: an address is one account\'s, however it is written — in capitals, with a +tag, with dots at Gmail (or googlemail.com): "create" and "email" refuse it without naming the account that has it, "join" as before; one made before the list was kept by mailbox is found',
    ada.status === 200 && again.status === 409 && again.body.field === 'email' && !/Ada/.test(said(again)) && old.status === 409 && eve.status === 200 && take.status === 409 && !/Ada/.test(said(take))
    && joined.status === 409 && joined.body.same === 'Ada' && own.status === 200 && other.status === 200
    && canonEmail('A.d.A+x@GoogleMail.com') === 'ada@gmail.com' && canonEmail('a.d.a+x@example.org') === 'a.d.a@example.org' && canonEmail('nope') === '',
    [ada.status, again.status, said(again), old.status, eve.status, take.status, joined.status, own.status, other.status]);
}
{
  const f = fair();
  const made = await f.acct({ action: 'create', device: dev(1), name: 'Locky', password: 'the right one', email: 'locky@example.org' });
  const recovery = made.body.recovery, tries = [];
  for (let i = 0; i < 10; i++) tries.push((await f.acct({ action: 'login', device: dev(2), name: 'Locky', password: `guess ${i}` }, `198.51.100.${i + 1}`)).status);
  const shut = await f.acct({ action: 'login', device: dev(2), name: 'Locky', password: 'the right one' });
  const byRecovery = await f.acct({ action: 'reset', device: dev(2), name: 'Locky', code: recovery, password: 'a new one, chosen' });
  const after = await f.acct({ action: 'login', device: dev(3), name: 'Locky', password: 'a new one, chosen' });
  // closed again — and a code by e-mail opens it
  for (let i = 0; i < 10; i++) await f.acct({ action: 'login', device: dev(4), name: 'Locky', password: `guess again ${i}` }, `198.51.100.${i + 20}`);
  const shutAgain = await f.acct({ action: 'login', device: dev(4), name: 'Locky', password: 'a new one, chosen' });
  f.clock.t += 3 * MINUTE;
  await f.acct({ action: 'mailcode', device: dev(4), name: 'Locky' });
  const code = /Your code: ([A-Z2-9-]{14})/.exec(f.sent.at(-1)?.text || '')?.[1] || 'none';
  const byMail = await f.acct({ action: 'reset', device: dev(4), name: 'Locky', code, password: 'and yet another' });
  // wrong passwords that come slowly fade: one every two minutes, forty times, never closes it
  const slow = [];
  for (let i = 0; i < 40; i++) { f.clock.t += 2 * MINUTE; slow.push((await f.acct({ action: 'login', device: dev(5), name: 'Locky', password: `slow guess ${i}` }, `198.51.100.${i + 40}`)).status); }
  const still = await f.acct({ action: 'login', device: dev(5), name: 'Locky', password: 'and yet another' });
  check('accounts: ten wrong passwords close an account to passwords for a quarter of an hour — never to its recovery code, nor to a code by e-mail; wrong passwords that come slowly fade and never close it',
    made.status === 200 && tries.every((s) => s === 403) && shut.status === 429 && /Forgot the password/.test(shut.body.error) && Number(shut.headers['Retry-After']) > 800
    && byRecovery.status === 200 && after.status === 200 && shutAgain.status === 429 && code !== 'none' && byMail.status === 200 && slow.every((s) => s === 403) && still.status === 200,
    [tries.join(), shut.status, byRecovery.status, after.status, shutAgain.status, code, byMail.status, slow.filter((s) => s !== 403), still.status]);
}
{
  const f = fair();
  await f.acct({ action: 'create', device: dev(1), name: 'Dressy', password: 'correct horse', profile: { name: 'Dressy', color: 2 } });
  const w0 = f.tally.writes, gone = [];
  for (let i = 0; i < 50; i++) gone.push((await f.acct({ action: 'logout', device: dev(500 + i) })).status);
  const w1 = f.tally.writes, same = [];
  for (let i = 0; i < 10; i++) same.push((await f.acct({ action: 'save', device: dev(1), profile: { name: 'Dressy', color: 2 } })).status);
  const w2 = f.tally.writes;
  await f.acct({ action: 'save', device: dev(1), profile: { name: 'Dressy', color: 5 } });
  const w3 = f.tally.writes;
  f.clock.t += 2 * MINUTE;
  const light = [];
  for (let i = 0; i < LIMITS.keep[0][0] + 1; i++) light.push((await f.acct({ action: 'save', device: dev(1), profile: { name: 'Dressy', color: i % 7 } })).status);
  check('accounts: signing out a browser that is attached to nothing writes nothing; a look that has not changed is not written again; signing out and the look are counted lightly — 120 a minute from one address',
    gone.every((s) => s === 200) && w1 === w0 && same.every((s) => s === 200) && w2 === w1 && w3 === w2 + 1 && light.slice(0, -1).every((s) => s === 200) && light.at(-1) === 429,
    [w0, w1, w2, w3, light.slice(-3)]);
}

// ------------------------------------------------------------------------------------------------- the e-mails
{
  const f = fair();
  const bea = await f.acct({ action: 'create', device: dev(1), name: 'Bea', password: 'correct horse', email: 'bea@example.org' }); // 1: the welcome
  await f.settle();
  const codes = [];
  for (let i = 0; i < 3; i++) { // 2, 3: two codes — the fourth is not sent
    f.clock.t += 3 * MINUTE;
    const had = f.sent.length;
    await f.acct({ action: 'mailcode', device: dev(2), name: 'Bea' });
    codes.push(f.sent.length > had ? /Your code: ([A-Z2-9-]{14})/.exec(f.sent.at(-1).text)?.[1] : null);
  }
  const held = (await f.call('GET', '/api/mails', { key: OWNER })).body.log[0];
  const byLast = await f.acct({ action: 'reset', device: dev(2), name: 'Bea', code: codes[1], password: 'by the last code' });
  for (let i = 0; i < 3; i++) await f.ctx.mail({ to: 'bea@example.org', ...passMail(SITE, 'Bea', { perks: ['Every hat'], cents: 1900 }) });
  await f.ctx.mail({ to: 'bea@example.org', ...sponsorMail(SITE, 'Bea', { place: 'the tarp', cents: 900, monthly: true }) });
  const paid = f.sent.filter((m) => /Game Pass|thank you|reserved|is yours/i.test(m.subject)).length;
  f.clock.t += DAY;
  const had = f.sent.length;
  await f.acct({ action: 'mailcode', device: dev(3), name: 'Bea' });
  const tomorrow = f.sent.length - had;
  check(`e-mails: ${MAILBOX_DAY} welcomes, links and codes a day to one address — a player who asks for codes gets them; the fourth is not sent (the list says so), and the last code that came still works; what is paid for always leaves; the next day a code leaves again`,
    bea.status === 200 && MAILBOX_DAY === 3 && codes[0] && codes[1] && codes[2] === null && held.state === 'held' && held.kind === 'code' && byLast.status === 200 && paid === 4 && tomorrow === 1,
    [codes, held, byLast.status, paid, tomorrow]);

  // one mailbox, written four ways
  const before = f.sent.length;
  for (const to of ['Xavier.Young+1@gmail.com', 'xavieryoung@googlemail.com', 'XAVIERYOUNG@gmail.com', 'x.a.v.i.e.r.y.o.u.n.g@gmail.com']) await f.ctx.mail({ to, ...welcomeMail(SITE, 'Xavier') });
  const fourWays = f.sent.length - before;
  // what is kept: an HMAC of the mailbox, and when — never the address
  const boxes = [...f.kept].filter(([k]) => k.startsWith('mails:to:'));
  const plain = JSON.stringify(boxes) + JSON.stringify(f.kept.get('mails:day'));
  check('e-mails: an address written another way is the same mailbox (a +tag, capitals, the dots of Gmail and googlemail.com); what is kept of it is an HMAC of it and when — never the address',
    fourWays === 3 && boxes.length === 2 && boxes.every(([k, v]) => /^mails:to:[A-Za-z0-9_-]{24}$/.test(k) && Object.keys(v).join() === 'at' && v.at.every(Number.isFinite)) && !/@|bea|xavier/i.test(plain),
    [fourWays, boxes.map(([k]) => k), plain.slice(0, 200)]);

  // the link asked for again: the fourth is not sent, and the third still opens the account
  const g = fair();
  await g.acct({ action: 'join', device: dev(1), name: 'Ivy', email: 'ivy@example.org' });
  await g.settle();
  const asked = [];
  for (let i = 0; i < 3; i++) { g.clock.t += 3 * MINUTE; asked.push(await g.acct({ action: 'invite', device: dev(1) })); }
  await g.settle();
  const links = g.sent.map((m) => decodeURIComponent(/\?pw=([A-Za-z0-9._~%-]+)/.exec(m.text)?.[1] || ''));
  const set = await g.acct({ action: 'setpw', device: dev(2), token: links.at(-1), password: 'a good long password' });
  check('e-mails: the link to choose a password asked for again — the fourth message of the day is not sent, its owner is told so, and the last link that came still works',
    links.length === 3 && asked[0].status === 200 && asked[1].status === 200 && asked[2].status === 429 && /last link still works/.test(asked[2].body.error) && set.status === 200,
    [links.length, asked.map((a) => a.status), set.status]);

  // past five hundred in a day, the owner is told — once — and nothing is held back for it
  const h = fair();
  h.kept.set('notify', { email: 'owner@example.org', site: SITE });
  await h.call('GET', '/api/status'); // (any request puts the door in front of the mailer)
  for (let i = 0; i < ALERT_DAY + 100; i++) await h.ctx.mail({ to: `someone.${i}@example.net`, ...welcomeMail(SITE, 'Someone') });
  await h.settle();
  const day1 = { welcomes: h.sent.filter((m) => m.to !== 'owner@example.org').length, told: h.sent.filter((m) => m.to === 'owner@example.org') };
  h.clock.t += DAY;
  for (let i = 0; i < ALERT_DAY + 1; i++) await h.ctx.mail({ to: `another.${i}@example.net`, ...welcomeMail(SITE, 'Someone') });
  await h.settle();
  const told = h.sent.filter((m) => m.to === 'owner@example.org'), log = (await h.call('GET', '/api/mails', { key: OWNER })).body.log;
  check(`e-mails: past ${ALERT_DAY} welcomes, links and codes in a day the owner is told — once that day, at the address new sponsors are told at — and nothing is held back for it`,
    ALERT_DAY === 500 && day1.welcomes === ALERT_DAY + 100 && day1.told.length === 1 && /more than 500/.test(day1.told[0].subject) && /3 such messages a day/.test(day1.told[0].text) && Object.keys(day1.told[0]).sort().join() === 'html,subject,text,to'
    && told.length === 2 && log.some((l) => l.name === 'To you: many messages today' && l.whom.you === true),
    [day1.welcomes, day1.told.length, told.length]);
}

// ------------------------------------------------------------------------------------------------- the figures
{
  // every name the game can send is one the server knows
  const agents = [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148', 'Mozilla/5.0 (iPad; CPU OS 16_0 like Mac OS X)', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15',
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari/537.36', 'Mozilla/5.0 (Linux; Android 13; SM-X700) Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)',
    'Mozilla/5.0 (X11; Linux x86_64)', 'Mozilla/5.0 (PlayStation 5)', 'Opera/9.80 (J2ME/MIDP; Opera Mini) Mobile',
  ];
  const seen = agents.flatMap((ua) => [deviceOf({ userAgent: ua, maxTouchPoints: 0 }), deviceOf({ userAgent: ua, maxTouchPoints: 5 })]);
  const sites = ['google.com', 'www.bing.com', 'duckduckgo.com', 't.co', 'x.com', 'twitter.com', 'old.reddit.com', 'youtube.com', 'youtu.be', 'tiktok.com', 'instagram.com', 'facebook.com', 'discord.com', 'linkedin.com', 'twitch.tv', 'producthunt.com', 'news.ycombinator.com', 'web.whatsapp.com', 't.me'];
  const sources = [originOf({ search: '', hostname: 'fair.example' }, ''), ...sites.map((host) => originOf({ search: '', hostname: 'fair.example' }, `https://${host}/somewhere`))];
  check('figures: every kind of device, system and site the game can send is a name the server knows',
    seen.every(([kind, os]) => KNOWN.kind.has(kind) && KNOWN.os.has(os)) && new Set(seen.map(([k]) => k)).size === 3 && new Set(seen.map(([, os]) => os)).size === 7 && sources.every((s) => KNOWN.from.has(s)) && new Set(sources).size === 17,
    [seen.filter(([kind, os]) => !KNOWN.kind.has(kind) || !KNOWN.os.has(os)), sources.filter((s) => !KNOWN.from.has(s))]);

  const f = fair();
  const post = (device, extra = {}, from = SCHOOL) => f.call('POST', '/api/stats', { body: { device, d: { keys: 30, metres: 120, secs: 50, moving: 30, blasts: 0 }, color: 3, kind: 'computer', os: 'Linux', from: 'direct', ...extra }, from });
  const figures = async () => (await f.call('GET', '/api/stats', { from: '198.51.100.99' })).body;
  // honest play: what it gives, to the figure
  await post(dev(1)); await post(dev(2), { kind: 'phone', os: 'iOS', from: 'Google', color: 7 }); await post(dev(3), { os: 'Windows' });
  f.clock.t += MINUTE;
  await post(dev(1));
  const honest = await figures();
  check('figures: honest play gives what it gave — the people, the keys, the metres, the time, the colours, the kinds, the systems, the sources',
    honest.people === 3 && honest.today === 3 && honest.keys === 120 && honest.km === 0.48 && honest.minutes === 3 && honest.colors[3] === 2 && honest.colors[7] === 1
    && JSON.stringify(honest.kinds) === '[{"name":"computer","count":2},{"name":"phone","count":1}]' && JSON.stringify(honest.from) === '[{"name":"direct","count":2},{"name":"Google","count":1}]' && honest.os.length === 3,
    honest);
  // a stranger's words: 'other'
  await post(dev(4), { kind: 'BUY-NOW example.com', os: 'rude word here', from: 'VISIT example.com FOR FREE' });
  const junk = await figures();
  check('figures: a kind, a system or a source the game does not send is counted as "other" — no word of a stranger\'s is shown',
    !/example|BUY|rude|VISIT/.test(JSON.stringify(junk)) && junk.kinds.find((k) => k.name === 'other')?.count === 1 && junk.os.find((k) => k.name === 'other')?.count === 1 && junk.from.find((k) => k.name === 'other')?.count === 1 && junk.people === 4, junk);
  // what was kept before the names were checked goes at the next write; the lists have a ceiling
  const all = f.kept.get('stats:all');
  for (let i = 0; i < 1000; i++) { all.kind[`junk ${i}`] = 1; all.os[`junk ${i}`] = 1; all.from[`junk ${i}`] = 3; }
  all.from['BUY-NOW example.com'] = 2500;
  for (let a = 0; a < 26; a++) for (let b = 0; b < 26; b++) all.cc[String.fromCharCode(65 + a, 65 + b)] = a * 26 + b + 1;
  f.kept.set('stats:all', all);
  f.clock.t += MINUTE;
  await post(dev(2), { kind: 'phone', os: 'iOS', from: 'Google', color: 7 });
  const cleaned = f.kept.get('stats:all');
  check('figures: what was kept under names the game does not send goes at the next write, and what was honest stays; a list keeps 300 names at the most — the largest',
    Object.keys(cleaned.kind).sort().join() === 'computer,other,phone' && Object.keys(cleaned.from).sort().join() === 'Google,direct,other' && cleaned.from.direct === 2 && cleaned.kind.phone === 1
    && Object.keys(cleaned.cc).length === 300 && cleaned.cc.ZZ === 676 && !cleaned.cc.AA, [Object.keys(cleaned.kind).length, Object.keys(cleaned.from), Object.keys(cleaned.cc).length]);

  // a school: sixty pupils behind one address, each saying what they did every minute — and when a tab is left
  const s = fair(), refused = [];
  const tell = async (n) => { const r = await s.call('POST', '/api/stats', { body: { device: dev(n), d: { keys: 5, secs: 20 }, color: 1, kind: 'computer', os: 'ChromeOS', from: 'direct' } }); if (r.status !== 200) refused.push(r.status); };
  const t0 = s.clock.t;
  for (let n = 0; n < 60; n++) { s.clock.t = t0 + n * 1000; await tell(n); }
  for (let m = 1; m < 60; m++) for (let n = 0; n < 60; n++) { s.clock.t = t0 + m * MINUTE + n * 1000; await tell(n); if ((m + n) % 4 === 0) { s.clock.t += 25_000; await tell(n); } }
  const school = (await s.call('GET', '/api/stats', { from: '198.51.100.98' })).body;
  // a script: new browsers from one address
  const fresh = [];
  s.clock.t += HOUR + MINUTE;
  for (let i = 0; i < LIMITS.statsNew[0][0] + 1; i++) fresh.push((await s.call('POST', '/api/stats', { body: { device: dev(5000 + i), d: { secs: 10 } } })).status);
  const known = (await s.call('POST', '/api/stats', { body: { device: dev(1), d: { secs: 10 } } })).status;
  // posts from one address: 120 a minute
  const p = fair(), posts = [];
  for (let i = 0; i < 60; i++) await p.call('POST', '/api/stats', { body: { device: dev(i), d: { secs: 10 } } });
  p.clock.t += 2 * MINUTE;
  for (let i = 0; i < 60; i++) posts.push((await p.call('POST', '/api/stats', { body: { device: dev(i), d: { secs: 10 } } })).status);
  p.clock.t += 25_000;
  for (let i = 0; i < 61; i++) posts.push((await p.call('POST', '/api/stats', { body: { device: dev(i % 60), d: { secs: 10 } } })).status);
  // the figures read: lightly
  const reads = [];
  for (let i = 0; i < LIMITS.figures[0][0] + 1; i++) reads.push((await p.call('GET', '/api/stats', { from: '198.51.100.97' })).status);
  check('figures: a school of sixty behind one address, an hour of play and tabs left, is never turned away; one address brings 60 new browsers a minute at the most, posts 120 times and reads the figures 120 times',
    refused.length === 0 && school.people === 60 && fresh.filter((st) => st === 200).length === 60 && fresh.at(-1) === 429 && known === 200
    && posts.slice(0, 120).every((st) => st === 200) && posts.at(-1) === 429 && reads.slice(0, -1).every((st) => st === 200) && reads.at(-1) === 429,
    [refused.length, school.people, fresh.at(-1), known, posts.filter((st) => st !== 200).length, reads.at(-1)]);
}

// ------------------------------------------------------------------------------------------------- GET /api/shop
{
  const f = fair();
  const one = await f.call('GET', `/api/shop?device=${dev(1)}`), t1 = f.clock.t;
  f.clock.t += HOUR;
  const again = await f.call('GET', `/api/shop?device=${dev(1)}`);
  const stamped = [];
  for (let i = 0; i < LIMITS.first[0][0] + 1; i++) stamped.push(await f.call('GET', `/api/shop?device=${dev(100 + i)}`));
  const late = dev(100 + LIMITS.first[0][0]), unwritten = !f.kept.get(`own:${late}`)?.first;
  f.clock.t += 2 * MINUTE;
  const later = await f.call('GET', `/api/shop?device=${late}`);
  // a note left for a browser (a gift): said once
  await f.call('POST', '/api/gift', { key: OWNER, body: { device: dev(1), pass: 3 } });
  const noted = await f.call('GET', `/api/shop?device=${dev(1)}`), quiet = await f.call('GET', `/api/shop?device=${dev(1)}`);
  check('GET /api/shop: the first view of a browser is written down — its day with the light jetpack runs from then; past what a school brings in a minute it is answered all the same, the day running from now, and written by a later view; a note is said once',
    one.body.trial?.item === TRIAL.item && one.body.trial.until === t1 + TRIAL.ms && f.kept.get(`own:${dev(1)}`)?.first === t1 && again.body.trial.until === t1 + TRIAL.ms
    && stamped.every((r) => r.status === 200) && stamped.at(-1).body.trial.until === stamped.at(-1).body.now + TRIAL.ms && unwritten && later.body.trial.until === later.body.now + TRIAL.ms && f.kept.get(`own:${late}`)?.first === later.body.now
    && noted.body.notes?.length === 1 && /A gift from the fair/.test(noted.body.notes[0]) && !quiet.body.notes,
    [one.body.trial, again.body.trial, stamped.at(-1).body.trial, unwritten, later.body.trial, noted.body.notes]);
}

// ------------------------------------------------------------------------------------------------- the keys
{
  const f = fair();
  const T = '203.0.113.200', admin = (key, from = T) => f.call('GET', '/api/admin', { key, from });
  const wrong = [];
  for (let i = 0; i < 10; i++) wrong.push((await admin(`a wrong key ${i}`)).status);
  const right = await admin(OWNER), elsewhere = await admin(OWNER, '203.0.113.201'), shown = await f.call('GET', '/api/scores?board=sky', { key: 'yet another wrong key', from: T });
  f.clock.t += MINUTE + 1;
  const waited = await admin(OWNER), owners = [];
  for (let i = 0; i < 100; i++) owners.push((await admin(OWNER)).status);
  // sixty an hour
  for (let m = 0; m < 5; m++) { for (let i = 0; i < 10; i++) await admin(`guess ${m} ${i}`); f.clock.t += MINUTE + 1; }
  const hourDone = await admin(OWNER);
  f.clock.t += HOUR;
  const nextHour = await admin(OWNER);
  check('keys: an address may send ten wrong keys a minute, sixty an hour — then no key it sends is looked at, not even the right one (/api/admin says why), while the rest of the game answers it; the right key never counts, and another address is not held up',
    wrong.every((s) => s === 403) && right.status === 429 && /wrong keys/.test(right.body.error) && elsewhere.status === 200 && shown.status === 200 && waited.status === 200 && waited.body.owner === true
    && owners.every((s) => s === 200) && hourDone.status === 429 && nextHour.status === 200, [wrong.join(), right.status, elsewhere.status, shown.status, waited.status, hourDone.status, nextHour.status]);
}

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
