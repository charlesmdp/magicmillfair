// The public page of the sponsors (GET /sponsors, server/pages.js) in a real browser — no build, no 3D: the Node
// server alone, three sponsors put on their places by the administrator, and Chromium. What it checks: each sponsor
// is there with what it has put in (the most generous first) and, once somebody opened its site, how many times; a
// link opened from the page is counted on its place — the left button, the middle one, the keyboard —, once in ten
// minutes for the same visitor, and stays a direct link to the sponsor's site; the page runs its own few lines and
// nothing else (a script slipped into it is stopped by the headers); it fits a phone; the preview with imaginary
// sponsors counts nothing. Pictures in tools/preview/sponsors-page*.png.
// usage: node tools/sponsors-page-test.mjs
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CLICK_SCRIPT } from '../server/pages.js';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview');
const PORT = 8807, BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'sponsors-page-test-key', STORE = path.join(OUT, 'sponsors-page-test-store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail !== '' ? ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

fs.mkdirSync(OUT, { recursive: true });
fs.rmSync(STORE, { force: true });
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], { env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, SCORES_FILE: STORE }, stdio: ['ignore', 'pipe', 'pipe'] });
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 100)); }
const admin = async (target, body) => { const res = await fetch(`${BASE}${target}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${ADMIN_KEY}`, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); return { status: res.status, body: await res.json().catch(() => null) }; };

const browser = await chromium.launch();
const logs = [];
try {
  // ---- three sponsors, as the administrator puts them (a sponsor who paid some other way: `paid`, in cents)
  const put = [
    await admin('/api/sponsors', { slot: 'gondola:3', set: { title: 'Acme Rockets', subtitle: 'To the moon, <b>gently</b>', url: 'https://acme.example/', paid: 19900 } }),
    await admin('/api/sponsors', { slot: 'gondola:5', set: { title: 'Acme Rockets', subtitle: '', url: '', paid: 19900 } }),
    await admin('/api/sponsors', { slot: 'hut:4', set: { title: 'Bolt & Sons', subtitle: 'Nuts, bolts, patience', url: 'https://bolt.example/shop', paid: 9900 } }),
    await admin('/api/sponsors', { slot: 'hut:6', set: { title: 'Cork & Co', subtitle: 'No site, no link', url: '', paid: 5000 } }),
  ];
  check('three sponsors are put on their places by the administrator', put.every((r) => r.status === 200), put.map((r) => `${r.status} ${r.body?.error || ''}`).join(' | '));

  const context = await browser.newContext({ viewport: { width: 1000, height: 760 } });
  // (the sites of the sponsors do not exist: whatever leaves this machine is answered here, and counted)
  const outside = [];
  await context.route((url) => !url.href.startsWith(BASE), (route) => { outside.push(route.request().url()); return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>a sponsor</title>a sponsor\'s site' }); });
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy|Refused/i.test(m.text())) logs.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => logs.push(`[pageerror] ${e.message.slice(0, 300)}`));
  const clicks = [];
  page.on('request', (r) => { if (r.url() === `${BASE}/api/click`) clicks.push(r.postData()); });

  const rows = () => page.evaluate(() => [...document.querySelectorAll('.list li')].map((li) => { const a = li.querySelector('a.name'); return { name: li.querySelector('.name').textContent, href: a ? a.getAttribute('href') : null, rel: a ? a.rel : '', target: a ? a.target : '', slot: a ? a.dataset.slot : null, figure: li.querySelector('.gives b')?.textContent || '', more: li.querySelector('.gives span:not(.clicks)')?.textContent || '', clicks: (li.querySelector('.gives .clicks')?.textContent || '').replace(/\u00a0/g, ' '), meta: li.querySelector('.meta')?.textContent || '' }; }));
  const res = await page.goto(`${BASE}/sponsors`);
  const policy = res.headers()['content-security-policy'] || '';
  const first = await rows();
  check('each sponsor is on the page with what it has put in, the most generous first — two places of one sponsor are one line, their amounts added —; nobody opened a site yet: no clicks are said',
    first.map((r) => `${r.name}:${r.figure}`).join() === 'Acme Rockets:$398,Bolt & Sons:$99,Cork & Co:$50' && first.every((r) => !r.clicks && !/click/.test(r.meta)) && /gondola/i.test(first[0].meta) && /acme\.example/.test(first[0].meta), JSON.stringify(first));
  check('a sponsor with a site has a direct link to it — marked as paid, opened in a new tab, with the place a click is counted on —; one without is only named',
    first[0].href === 'https://acme.example/' && /sponsored/.test(first[0].rel) && /noopener/.test(first[0].rel) && first[0].target === '_blank' && first[0].slot === 'gondola:3' && first[1].href === 'https://bolt.example/shop' && first[1].slot === 'hut:4' && first[2].href === null, JSON.stringify(first.map((r) => [r.href, r.slot, r.rel])));
  await page.screenshot({ path: path.join(OUT, 'sponsors-page.png') });

  // ---- the headers: its own script by its hash, and no other; it may speak to this site only
  const hash = createHash('sha256').update(CLICK_SCRIPT).digest('base64');
  const scripts = await page.evaluate(() => [...document.scripts].map((s) => ({ src: s.src, text: s.textContent })));
  await page.evaluate(() => { const s = document.createElement('script'); s.textContent = 'window.__slipped = 1'; document.body.append(s); });
  const slipped = await page.evaluate(() => window.__slipped === 1);
  check('the page runs its own few lines and nothing else: one script, named by its hash in the headers; one slipped into the page does not run; it may speak to this site only',
    scripts.length === 1 && scripts[0].src === '' && scripts[0].text === CLICK_SCRIPT && policy.includes(`script-src 'sha256-${hash}'`) && /connect-src 'self'/.test(policy) && /default-src 'none'/.test(policy) && !/unsafe-inline'; script|script-src[^;]*unsafe/.test(policy) && !slipped,
    JSON.stringify({ policy, scripts: scripts.length, slipped }));
  logs.length = 0; // (the script that was slipped in was refused, and the browser said so: that one is expected)

  // ---- a link opened from the page is counted on its place
  const counted = () => page.waitForResponse((r) => r.url() === `${BASE}/api/click`, { timeout: 15000 }).then((r) => r.status(), () => 0);
  let wait = counted();
  const [popup] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }), page.click('.list li:nth-child(1) a.name')]);
  const status1 = await wait, opened = popup.url();
  await popup.close();
  await page.reload();
  const after1 = await rows();
  check('a click on a sponsor\'s name opens its site directly, in a new tab, and is counted on its place: the page then says "1 click" under what it has put in',
    status1 === 200 && opened === 'https://acme.example/' && clicks.length === 1 && clicks[0] === JSON.stringify({ slot: 'gondola:3' }) && after1[0].clicks === '1 click' && !after1[1].clicks && !after1[2].clicks, JSON.stringify({ status1, opened, clicks, said: after1.map((r) => r.clicks) }));

  wait = counted();
  const [again] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }), page.click('.list li:nth-child(1) a.name')]);
  const status2 = await wait;
  await again.close();
  await page.reload();
  const after2 = await rows();
  check('the same visitor opening it again within ten minutes is not counted twice', status2 === 200 && clicks.length === 2 && after2[0].clicks === '1 click', JSON.stringify({ status2, said: after2[0].clicks }));

  wait = counted();
  const tabs = context.pages().length;
  await page.click('.list li:nth-child(2) a.name', { button: 'middle' });
  const status3 = await wait;
  await page.waitForTimeout(300);
  for (const p of context.pages().slice(tabs)) await p.close();
  await page.reload();
  const after3 = await rows();
  check('the middle button (a new tab) counts too', status3 === 200 && clicks[2] === JSON.stringify({ slot: 'hut:4' }) && after3[1].clicks === '1 click', JSON.stringify({ status3, clicks: clicks.slice(2), said: after3[1].clicks }));

  wait = counted();
  await page.focus('.list li:nth-child(2) a.name');
  const [byKey] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }), page.keyboard.press('Enter')]);
  const status4 = await wait;
  await byKey.close();
  check('the keyboard opens the link and tells the fair as well (the same visitor, the same place: still one)', status4 === 200 && clicks.length === 4 && clicks[3] === JSON.stringify({ slot: 'hut:4' }), JSON.stringify({ status4, n: clicks.length }));

  const shop = await (await fetch(`${BASE}/api/shop`)).json();
  check('the game sees the same counts (GET /api/shop): what is counted here and what is counted there is one number', shop.slots?.['gondola:3']?.clicks === 1 && shop.slots?.['hut:4']?.clicks === 1 && !shop.slots?.['hut:6']?.clicks, JSON.stringify({ g3: shop.slots?.['gondola:3']?.clicks, h4: shop.slots?.['hut:4']?.clicks }));
  check('nothing was refused by the page\'s own rules, and nothing but the sponsors\' sites was asked of anybody else', logs.length === 0 && outside.every((u) => /^https:\/\/(acme|bolt)\.example\//.test(u)), JSON.stringify({ logs, outside: [...new Set(outside)] }));

  // ---- a phone: what it has put in goes under the name, nothing runs off the side
  await page.setViewportSize({ width: 390, height: 760 });
  await page.reload();
  const phone = await page.evaluate(() => ({ wide: document.documentElement.scrollWidth, room: window.innerWidth, rows: [...document.querySelectorAll('.list li')].map((li) => { const b = li.getBoundingClientRect(), g = li.querySelector('.gives').getBoundingClientRect(), w = li.querySelector('.who').getBoundingClientRect(); return g.width > 0 && g.left >= b.left && g.right <= b.right + 1 && g.top >= w.bottom - 1 && g.bottom <= b.bottom + 1; }) }));
  check('on a phone the amount goes under the name, inside its card, and the page does not scroll sideways', phone.wide <= phone.room && phone.rows.length === 3 && phone.rows.every(Boolean), JSON.stringify(phone));
  await page.screenshot({ path: path.join(OUT, 'sponsors-page-phone.png') });

  // ---- the preview with imaginary sponsors counts nothing
  await page.setViewportSize({ width: 1000, height: 760 });
  const pv = await page.goto(`${BASE}/sponsors?preview=100`);
  const pvPolicy = pv.headers()['content-security-policy'] || '';
  const pvSaid = await page.evaluate(() => ({ scripts: document.scripts.length, slots: document.querySelectorAll('a[data-slot]').length, links: document.querySelectorAll('a.name').length, figures: [...document.querySelectorAll('.gives b')].length, clicks: document.querySelectorAll('.gives .clicks').length }));
  const before = clicks.length;
  const [pvPopup] = await Promise.all([context.waitForEvent('page', { timeout: 15000 }), page.click('.list li:nth-child(1) a.name')]);
  await pvPopup.close();
  await page.waitForTimeout(500);
  check('the preview with a hundred imaginary sponsors shows amounts and clicks too, and counts nothing: no script, no place on its links, the strict headers',
    pvSaid.scripts === 0 && pvSaid.slots === 0 && pvSaid.links >= 80 && pvSaid.figures >= 80 && pvSaid.clicks >= 1 && clicks.length === before && !/script-src|connect-src/.test(pvPolicy) && /default-src 'none'/.test(pvPolicy), JSON.stringify({ pvSaid, pvPolicy }));
  await page.screenshot({ path: path.join(OUT, 'sponsors-page-preview.png') });
} catch (err) {
  check('the check ran to its end', false, `${String(err?.stack || err).slice(0, 600)}\n${serverLog.slice(-600)}`);
} finally {
  await browser.close();
  server.kill();
  fs.rmSync(STORE, { force: true });
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
