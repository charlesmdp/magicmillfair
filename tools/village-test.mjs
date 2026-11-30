// Dev tool: the private sky villages in the real game, from end to end (server/villages.js; main.js, its gates). Builds
// the site, starts the Node server with a stand-in for Stripe (tools/lib/stripe.mjs) and the sky open, then plays:
//   · Ada buys a village: what it shows, then who may come — only those who have its password, typed twice (a typo is
//     caught) —, pays, and is back: the village is private (the server says so; never the password in its store, in an
//     address, nor in the one e-mail its buyer gets), and its sign wears a lock. She goes there: no password for her;
//   · Bob, in the room of the fair, is carried straight onto it (as a page that cheats would): nobody is there for him,
//     and he is put back in the valley at once; the window of the villages shows its lock; "Go there" asks its password
//     — a wrong one is told so, the right one opens it: inside, each sees the other. Back through its ring, he is in the
//     room of the fair again, and she sees him no more. He goes there again — his browser's pass: no password asked —,
//     says a line, and the administrator sends him "To the common rooms" from that line: he is back in the valley, once,
//     not through its gate again and again;
//   · Ada opens it to anybody, from "Set up your village": its lock goes, and she is back in the room of the fair.
// Screenshots: tools/preview/village/private-*.png
// usage: node tools/village-test.mjs [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';
import { standIn } from './lib/stripe.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview/village');
fs.mkdirSync(OUT, { recursive: true });
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 8960 + Math.floor(Math.random() * 30), STRIPE_PORT = PORT + 40, BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'village-test-admin-key', KEY = 'sk_test_villagetest', PASSWORD = 'open sesame 42';
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mmf-village-test-')), STORE = path.join(TMP, 'store.json'), MAILS = path.join(TMP, 'mails.jsonl');

const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail && !ok ? ` — ${detail}` : ''}`); };
const until = async (fn, ms = 30000) => { const t0 = Date.now(); for (;;) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) return null; await new Promise((r) => setTimeout(r, 200)); } };

// a stand-in for Stripe: payment pages, kept in memory — the test says when one is paid
const stripe = standIn({ key: KEY });
const stripeServer = await stripe.listen(STRIPE_PORT);
await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, STRIPE_SECRET_KEY: KEY, STRIPE_WEBHOOK_SECRET: 'whsec_villagetest', STRIPE_API: `http://127.0.0.1:${STRIPE_PORT}`, SCORES_FILE: STORE, MAIL_FILE: MAILS, ADDRESS_LIMITS: '0', FREE_ROOMS: '' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 100)); }
const api = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', authorization: `Bearer ${ADMIN_KEY}` }, ...(body && { body: JSON.stringify(body) }) }); return res.json(); };
await api('/api/release', { set: { sky: 'open' } }); // (the sky villages: open, as the owner's switch says)

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
const logs = [];
/** A visitor in a browser of their own, in the world (past the card of the welcome, unless they come back from the payment page). */
async function visitor(name) {
  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await stubOutside(context);
  await context.route('https://checkout.stripe.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>pay</title>the payment page' }));
  await context.addInitScript(() => { try { for (const k of ['mmf.run', 'mmf.follow']) if (localStorage.getItem(k) === null) localStorage.setItem(k, '0'); } catch { /* no storage */ } });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(`[${name}] ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => logs.push(`[${name}] ${e.message}`));
  const v = { name, page, context };
  v.enter = async (query = '') => {
    await page.goto(`${BASE}/?q=${opt.q || 'low'}${query}`);
    await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
    if (await page.evaluate(() => !document.querySelector('.splash.done'))) { await page.fill('#mmf-name', name); await page.click('.go'); }
    await page.waitForFunction(() => window.__mmf?.ready && window.__mmf.presence?.mode === 'online' && window.__mmf.presence.id > 0, null, { timeout: 60000 });
  };
  v.frames = (n) => page.evaluate((n) => { const app = window.__mmf; const target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
  v.room = () => page.evaluate(() => window.__mmf.presence.room);
  v.peers = () => page.evaluate(() => [...window.__mmf.presence.peers.values()].map((p) => p.name));
  v.chat = () => page.evaluate(() => [...document.querySelectorAll('.chat .log > *')].map((e) => e.textContent));
  // (polled from here, not by the page's frames: two pages drawn without a graphics card are slow to draw)
  v.shown = (selector, ms = 30000) => until(() => page.evaluate((q) => !!document.querySelector(q), selector), ms);
  v.chooser = () => page.evaluate(() => { const b = document.querySelector('.chooser.on'); return b ? { title: b.querySelector('h2').textContent, lead: b.querySelector('.lead').textContent, items: [...b.querySelectorAll('.list > button')].map((x) => x.textContent), fields: [...b.querySelectorAll('.list label span')].map((x) => x.textContent) } : null; });
  return v;
}
/** In the form that is up: types `value` in the field whose label begins with `label`. */
const fill = (v, label, value) => v.page.evaluate(([label, value]) => {
  const row = [...document.querySelectorAll('.chooser.on .list label')].find((l) => l.querySelector('span')?.textContent.startsWith(label));
  const input = row?.querySelector('input');
  if (!input) return false;
  input.value = value; input.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}, [label, value]);
const press = (v, text) => v.page.evaluate((text) => { const b = [...document.querySelectorAll('.chooser.on .list > button, .chooser.on .save')].find((x) => x.textContent.startsWith(text)); if (b) b.click(); return !!b; }, text);
const mails = () => (fs.existsSync(MAILS) ? fs.readFileSync(MAILS, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

try {
  // ---- Ada buys a village: what it shows, then who may come — a password, typed twice — then the payment page
  const ada = await visitor('Ada');
  await ada.enter();
  await ada.page.waitForFunction(() => window.__mmf.shop?.open && window.__mmf.sky.villages.length === 50, null, { timeout: 30000 });
  await ada.page.evaluate(() => window.__mmf.chooseVillage());
  await ada.shown('.villages.on');
  const pick = await ada.page.evaluate(() => { const c = document.querySelector('.villages .vl-card.is-sale'); const b = [...c.querySelectorAll('button')].find((x) => x.textContent.startsWith('Buy it')); b.click(); return c.dataset.id; });
  const item = `village:${pick}`, name = await ada.page.evaluate((id) => window.__mmf.sky.find(id).name, pick);
  // (the card that sells it comes first, as for every place of a sponsor: its button leads to the form)
  await ada.page.waitForSelector('.pitch.on:not(.arming)', { timeout: 10000 });
  await ada.page.click('.pitch .yes');
  await ada.shown('.chooser.on .list.fields');
  await fill(ada, 'Its name', 'Acme Robots');
  await fill(ada, 'A line under it', 'Friendly machines, since 1999');
  await press(ada, 'Go to payment');
  const question = await until(() => ada.chooser().then((c) => (c && /^Who may come/.test(c.title) ? c : null)), 10000);
  await ada.page.screenshot({ path: path.join(OUT, 'private-question.png') });
  await press(ada, 'Password only');
  await until(() => ada.chooser().then((c) => c?.fields.some((f) => f.startsWith('Its password'))), 10000);
  await fill(ada, 'Its password', PASSWORD);
  await fill(ada, 'The same again', `${PASSWORD}!`);
  await press(ada, 'Go to payment');
  const typo = await until(() => ada.chooser().then((c) => (c && /not the same/.test(c.lead) ? c : null)), 10000);
  await ada.page.screenshot({ path: path.join(OUT, 'private-typo.png') });
  await fill(ada, 'Its password', PASSWORD);
  await fill(ada, 'The same again', PASSWORD);
  await Promise.all([ada.page.waitForURL('https://checkout.stripe.test/**', { timeout: 30000 }), press(ada, 'Go to payment')]);
  const asked = [...stripe.sessions.values()].find((o) => o.metadata?.item === item);
  check('buying a village asks who may come — anyone, or only those who have its password —, after what it shows and before the payment; the password is typed twice, and a typo is caught; the payment page says "private", never the password',
    !!question && question.items.length === 2 && /^Anyone/.test(question.items[0]) && /^Password only/.test(question.items[1]) && /place online to gather your whole team/.test(question.lead)
    && !!typo && !!asked && asked.metadata.private === '1' && !JSON.stringify(asked).includes('sesame'), JSON.stringify({ question, typo: typo?.lead, metadata: asked?.metadata }));

  // ---- paid; back in the game: what it shows goes up, its password goes to its gate — never anywhere else
  Object.assign(asked, { status: 'complete', payment_status: 'paid', customer: 'cus_ada', customer_details: { email: 'ada.pays@example.org' }, payment_intent: 'pi_ada_village' });
  await ada.enter(`&paid=${encodeURIComponent(item)}&cs=${asked.id}`);
  const told = await until(() => ada.chat().then((lines) => lines.find((l) => /is private: only those who have its password come in/.test(l))), 30000);
  const listed = await api('/api/villages'), locked = await until(() => ada.page.evaluate((id) => window.__mmf.sky.find(id).locked === true, pick), 10000);
  const kept = fs.readFileSync(STORE, 'utf8'), held = await ada.page.evaluate(() => ({ session: JSON.stringify(sessionStorage), local: JSON.stringify(localStorage), address: location.href }));
  const sent = mails().filter((m) => m.to === 'ada.pays@example.org');
  if (!told) console.log('  (the chat of Ada:', JSON.stringify((await ada.chat()).slice(-6)), ')');
  check('back from the payment, the village is private: the server says so, its sign wears a lock, and its buyer is told in the chat — the password is in no store, no address, nothing kept by the page — and gets one e-mail of its own (its name, its address, that it is private; no password)',
    !!told && listed.private?.includes(pick) && !!locked && !kept.includes(PASSWORD) && !held.session.includes(PASSWORD) && !held.local.includes(PASSWORD) && !held.address.includes('sesame')
    && sent.length === 1 && sent[0].subject === `${name} is yours — welcome to the sky` && sent[0].text.includes(`?village=${pick}`) && /It is private, as you chose/.test(sent[0].text) && !(sent[0].text + sent[0].html).includes('sesame'),
    JSON.stringify({ told, private: listed.private, locked, sent: sent.map((m) => m.subject) }));
  // (its sign, with its lock — from the arrival of the village, looking at it)
  await ada.page.evaluate((id) => { const m = window.__mmf, v = m.sky.find(id); m.hud.offer(null); m.setCam(v.sign[0] + Math.sin(v.yaw) * 3.2 - Math.cos(v.yaw) * 1.2, v.y + 2.1, v.sign[1] + Math.cos(v.yaw) * 3.2 + Math.sin(v.yaw) * 1.2, (v.yaw * 180) / Math.PI - 18, -8); }, pick);
  await ada.frames(20);
  await ada.page.screenshot({ path: path.join(OUT, 'private-sign.png') });
  await ada.page.evaluate(() => window.__mmf.setMode('walk', true));

  // ---- Ada goes there: no password for its holder — she is in the room of her village
  await ada.page.evaluate((id) => { const m = window.__mmf; m.goVillage(m.sky.find(id)); }, pick);
  const adaIn = await until(() => ada.room().then((r) => r === `village-${pick}`), 20000);
  const adaThere = await until(() => ada.page.evaluate((id) => { const m = window.__mmf, p = m.player.pos; return m.presence.mode === 'online' && m.sky.villageAt(p.x, p.z)?.id === id; }, pick), 20000);
  check('its holder goes there without a password: into the room of the village, and onto its mountain top', !!adaIn && adaThere, JSON.stringify({ adaIn, adaThere }));

  // ---- Bob, in the room of the fair, is carried straight onto it (as a page that cheats would): nobody is there for him,
  // and he is put back in the valley
  const bob = await visitor('Bob');
  await bob.enter();
  await bob.page.waitForFunction(() => window.__mmf.sky.villages.length === 50, null, { timeout: 30000 });
  await until(() => bob.page.evaluate((id) => window.__mmf.sky.find(id).locked === true, pick), 15000);
  const bobRoom = await bob.room();
  await bob.page.evaluate((id) => { const m = window.__mmf, v = m.sky.find(id); m.player.teleport(v.arrive[0], v.arrive[1], 0); }, pick);
  let sawAda = false;
  const putBack = await until(async () => {
    const s = await bob.page.evaluate(() => { const m = window.__mmf, p = m.player.pos; return { here: m.sky.villageAt(p.x, p.z)?.id || '', gate: Math.hypot(p.x - m.sky.gate.x, p.z - m.sky.gate.z), peers: [...m.presence.peers.values()].map((q) => q.name) }; });
    sawAda ||= s.peers.includes('Ada');
    return !s.here && s.gate < 6 ? s : null;
  }, 15000);
  check('a visitor carried onto a private village while in the room of the fair sees nobody of those inside, and is put back in the valley', !!putBack && !sawAda && !/^village-/.test(bobRoom), JSON.stringify({ putBack, sawAda, bobRoom }));

  // ---- the window of the villages: its lock; "Go there" asks the password — a wrong one is told so, the right one opens it
  await bob.page.evaluate(() => window.__mmf.chooseVillage());
  await bob.shown('.villages.on');
  const card = await bob.page.evaluate((id) => { const c = document.querySelector(`.villages .vl-card[data-id="${id}"]`); c.scrollIntoView({ block: 'center' }); return { lock: c.querySelector('.vl-lock')?.textContent || '', locked: c.classList.contains('is-locked'), acts: [...c.querySelectorAll('button')].map((b) => b.textContent) }; }, pick);
  await bob.frames(3);
  await bob.page.screenshot({ path: path.join(OUT, 'private-lock.png') });
  await bob.page.evaluate((id) => [...document.querySelector(`.villages .vl-card[data-id="${id}"]`).querySelectorAll('button')].find((b) => b.textContent === 'Go there').click(), pick);
  const prompt = await until(() => bob.chooser().then((c) => (c && /is private$/.test(c.title) ? c : null)), 15000);
  await bob.page.screenshot({ path: path.join(OUT, 'private-password.png') });
  await fill(bob, 'Password', 'open sesame');
  await press(bob, 'Go in');
  const refused = await until(() => bob.chooser().then((c) => (c && /That is not its password/.test(c.lead) ? c : null)), 15000);
  const stillOut = await bob.room();
  await fill(bob, 'Password', PASSWORD);
  await press(bob, 'Go in');
  const bobIn = await until(() => bob.room().then((r) => r === `village-${pick}`), 20000);
  const meet = await until(async () => { const b = await bob.peers(), a = await ada.peers(); return b.includes('Ada') && a.includes('Bob') ? { b, a } : null; }, 20000);
  const bobThere = await until(() => bob.page.evaluate((id) => { const m = window.__mmf, p = m.player.pos; return m.sky.villageAt(p.x, p.z)?.id === id; }, pick), 20000);
  await bob.frames(10);
  await bob.page.screenshot({ path: path.join(OUT, 'private-inside.png') });
  check('the window of the villages shows the lock of a private village; "Go there" asks its password — a wrong one is told so, and opens nothing —; the right one carries the visitor there, into its room: inside, each sees the other',
    card.locked && /Private/.test(card.lock) && card.acts.includes('Go there') && !!prompt && prompt.fields.includes('Password') && !!refused && !/^village-/.test(stillOut) && !!bobIn && !!meet && bobThere,
    JSON.stringify({ card, prompt, refused: refused?.lead, stillOut, bobIn, meet, bobThere }));

  // ---- back through its ring: the room of the fair again — and Ada sees him no more
  await bob.page.evaluate(() => { const m = window.__mmf; m.travel(m.sky.gate, 'Back in the valley'); });
  const bobOut = await until(() => bob.room().then((r) => (/^village-/.test(r) ? null : r)), 20000);
  const gone = await until(() => ada.peers().then((a) => !a.includes('Bob')), 20000);
  check('leaving the village (back to the valley) is leaving its room: the visitor is in the room of the fair again, and those inside see him no more', !!bobOut && !!gone, JSON.stringify({ bobOut, gone }));

  // ---- he goes there again: his browser's pass opens it, no password asked; he says a line, and the administrator sends
  // him "To the common rooms" from it (the back office, its chat): back in the valley, once — its room lets him in no more
  // for an hour, and his page does not knock at its gate again and again
  await bob.page.evaluate((id) => { const m = window.__mmf; m.goVillage(m.sky.find(id)); }, pick);
  const backIn = await until(() => bob.page.evaluate((id) => { const m = window.__mmf, p = m.player.pos; return m.presence.room === `village-${id}` && m.presence.mode === 'online' && m.presence.id > 0 && m.sky.villageAt(p.x, p.z)?.id === id; }, pick), 20000);
  const noPrompt = !(await bob.chooser());
  await bob.page.evaluate(() => window.__mmf.presence.sendChat('A word from inside the village'));
  const line = await until(async () => (await api('/api/chatlog')).lines?.find((l) => l.room === `village-${pick}` && l.text === 'A word from inside the village'), 15000);
  const moved = line ? await api('/api/chatlog', { n: line.n, act: 'move' }) : null;
  const valley = await until(() => bob.page.evaluate((id) => { const m = window.__mmf, p = m.player.pos; return !/^village-/.test(m.presence.room) && m.presence.mode === 'online' && m.sky.villageAt(p.x, p.z)?.id !== id && Math.hypot(p.x - m.sky.gate.x, p.z - m.sky.gate.z) < 6; }, pick), 15000);
  const rooms = new Set();
  for (const t0 = Date.now(); Date.now() - t0 < 6000;) { rooms.add(await bob.room()); await new Promise((r) => setTimeout(r, 150)); }
  const outs = (await bob.chat()).filter((l) => /sent you out of/.test(l)).length;
  check('his pass lets him in again without the password; sent "To the common rooms" by the administrator, he is back in the valley — once: his page does not go through its gate again and again',
    !!backIn && noPrompt && !!line && moved?.out === 1 && !!valley && ![...rooms].some((r) => /^village-/.test(r)) && outs === 1, JSON.stringify({ backIn, noPrompt, line: !!line, moved, valley, rooms: [...rooms], outs }));

  // ---- Ada opens it to anybody, from "Set up your village": its lock goes, and she is in the room of the fair again
  await ada.page.evaluate(() => window.__mmf.chooseVillage());
  await ada.shown('.villages.on');
  await ada.page.evaluate((id) => [...document.querySelector(`.villages .vl-card[data-id="${id}"]`).querySelectorAll('button')].find((b) => b.textContent === 'Set up your village').click(), pick);
  const menu = await until(() => ada.chooser().then((c) => (c && c.items.some((i) => i.startsWith('Who may come in')) ? c : null)), 10000);
  await press(ada, 'Who may come in');
  const choice = await until(() => ada.chooser().then((c) => (c && /^Who may come to/.test(c.title) ? c : null)), 10000);
  await press(ada, 'Anyone');
  const open = await until(async () => !(await api('/api/villages')).private.includes(pick), 15000);
  const unlocked = await until(() => ada.page.evaluate((id) => window.__mmf.sky.find(id).locked === false, pick), 15000);
  const adaOut = await until(() => ada.room().then((r) => (/^village-/.test(r) ? null : r)), 20000);
  check('its holder opens it to anybody from "Set up your village" ("Who may come in"): the lock goes from its sign, and its room is no more — she is in the room of the fair, where she stands',
    !!menu && /^What it shows/.test(menu.items[0]) && !!choice && !!open && !!unlocked && !!adaOut, JSON.stringify({ menu, choice: choice?.items, open, unlocked, adaOut }));

  // ---- its computer: Ada gives her village a site, and a picture of its top — from then on a desk greets whoever
  // arrives, its screen showing that picture; stepping up to it opens the site in a new tab, counted for her
  const before = await ada.page.evaluate((id) => { const v = window.__mmf.sky.find(id); return { computer: v.computer, posts: v.deskPosts.map((p) => p.handle?.[3] > 1e8) }; }, pick);
  await ada.page.evaluate(() => window.__mmf.chooseVillage());
  await ada.shown('.villages.on');
  await ada.page.evaluate((id) => [...document.querySelector(`.villages .vl-card[data-id="${id}"]`).querySelectorAll('button')].find((b) => b.textContent === 'Set up your village').click(), pick);
  await until(() => ada.chooser().then((c) => (c && c.items.some((i) => i.startsWith('What it shows')) ? c : null)), 10000);
  await press(ada, 'What it shows');
  await ada.shown('.chooser.on .list.fields');
  const fields = (await ada.chooser())?.fields || [];
  await fill(ada, 'Your website', 'https://acme-robots.example/');
  // (a picture of the top of her site, as she would choose one from her computer: drawn here, 1200 × 630)
  const chosen = await ada.page.evaluate(async () => {
    const c = Object.assign(document.createElement('canvas'), { width: 1200, height: 630 }), x = c.getContext('2d');
    x.fillStyle = '#123a7a'; x.fillRect(0, 0, 1200, 630); x.fillStyle = '#ffd24a'; x.fillRect(80, 380, 360, 90); x.fillStyle = '#ffffff'; x.font = '800 96px sans-serif'; x.fillText('ACME ROBOTS', 80, 240);
    const blob = await new Promise((done) => c.toBlob(done, 'image/png')), files = new DataTransfer();
    files.items.add(new File([blob], 'my-site.png', { type: 'image/png' }));
    const row = [...document.querySelectorAll('.chooser.on .list label')].find((l) => l.querySelector('span')?.textContent.startsWith('A picture of your site')), input = row?.querySelector('input[type=file]');
    if (!input) return false;
    input.files = files.files; input.dispatchEvent(new Event('change', { bubbles: true }));
    return input.files.length === 1;
  });
  await press(ada, 'Send it');
  const desk = await until(() => ada.page.evaluate((id) => { const v = window.__mmf.sky.find(id); return v.computer && /[?&]of=screen/.test(v.screen || '') ? { url: v.url, screen: v.screen, posts: v.deskPosts.map((p) => p.handle?.[3] < 1e8) } : null; }, pick), 20000);
  const served = desk ? await fetch(`${BASE}${desk.screen}`) : null, weighs = served?.ok ? (await served.arrayBuffer()).byteLength : 0;
  // Bob comes: the desk is there for him, its screen painted with her picture, and its prompt opens the site
  await bob.page.evaluate((id) => { const m = window.__mmf; window.open = (address) => { window.__opened = address; return null; }; m.goVillage(m.sky.find(id)); }, pick);
  const seen = await until(() => bob.page.evaluate((id) => { const m = window.__mmf, v = m.sky.find(id), d = m.sky._desks.get(v.index); return v.computer && d?.picture && d.mesh.visible && d.furniture.visible && d.tex ? { w: d.picture.naturalWidth, h: d.picture.naturalHeight, canvas: [d.canvas.width, d.canvas.height] } : null; }, pick), 30000);
  await bob.frames(10);
  await bob.page.screenshot({ path: path.join(OUT, 'computer-arrival.png') });
  await bob.page.evaluate((id) => { const m = window.__mmf, v = m.sky.find(id); m.player.teleport(v.desk[0] + Math.sin(v.deskYaw) * 1.5, v.desk[1] + Math.cos(v.deskYaw) * 1.5, v.deskYaw + Math.PI); m.rig.snap(m.player.pos, v.deskYaw); }, pick);
  const offered = await until(() => bob.page.evaluate(() => [...document.querySelectorAll('.prompts .prompt')].filter((b) => b.offsetParent).map((b) => b.querySelector('span')?.textContent || '').find((t) => /^Open .* on its computer$/.test(t)) || null), 15000);
  await bob.frames(10);
  await bob.page.screenshot({ path: path.join(OUT, 'computer-desk.png') });
  await bob.page.evaluate(() => [...document.querySelectorAll('.prompts .prompt')].find((b) => /on its computer$/.test(b.querySelector('span')?.textContent || ''))?.click());
  const opened = await until(() => bob.page.evaluate(() => window.__opened || null), 10000);
  const counted = await until(async () => ((await api('/api/shop')).slots?.[item]?.clicks === 1 ? 1 : null), 15000);
  check('its computer: a village whose holder gives it a site — and a picture of its top — has a desk that greets whoever arrives (none before, and nothing to walk into), its screen painted with that picture; stepping up to it offers to open the site, in a new tab, counted for its holder',
    before.computer === false && before.posts.every(Boolean) && fields.some((f) => f.startsWith('A picture of your site')) && chosen === true && !!desk && desk.url === 'https://acme-robots.example/' && desk.posts.every(Boolean)
    && served?.status === 200 && /^image\/(webp|jpeg)$/.test(served.headers.get('content-type') || '') && weighs > 1000 && weighs <= 90_000
    && !!seen && seen.w === 1024 && seen.h === 576 && offered === 'Open acme-robots.example on its computer' && opened === 'https://acme-robots.example/' && counted === 1,
    JSON.stringify({ before, fields, chosen, desk, served: served?.status, type: served?.headers.get('content-type'), weighs, seen, offered, opened, counted }));
} catch (err) {
  check('scenario ran to the end', false, err.stack || err.message);
} finally {
  check('no error in the pages', !logs.length, logs.slice(0, 5).join(' | '));
  await browser.close();
  server.kill();
  stripeServer.close();
  fs.rmSync(TMP, { recursive: true, force: true });
}
if (/Error|at /.test(serverLog) && results.includes(false)) console.log(serverLog.slice(-3000));
console.log(`\n${results.filter(Boolean).length}/${results.length} checks passed`);
process.exit(results.every(Boolean) ? 0 : 1);
