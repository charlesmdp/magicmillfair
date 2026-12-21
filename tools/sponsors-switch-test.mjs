// Dev tool: the owner's switch `sponsors` (src/app/config.js), from end to end, in the real game. Builds the site,
// starts the Node server with an administrator's key and a stand-in for Stripe (the shop sells there), puts two
// sponsors on their places, then: with the switch on (as delivered) the fair shows and sells them as before; switched
// off, a page that is open paints every panel plain without a refresh — the panel of a game, the board of five, a
// gondola, the board of the Trading Post, the wall of thanks —, offers nothing at their places, and the server sells
// no sponsor's place, has no page /sponsors, leaves them out of the sitemap and of the questions and answers — while
// a plaque for a companion is still sold; switched on again, everything is back as it was, nothing lost.
// Pictures in tools/preview/sponsors-switch-*.png.
// usage: node tools/sponsors-switch-test.mjs [--q=low]
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { stubOutside } from './lib/outside.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'tools/preview');
const opt = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const [k, v] = a.slice(2).split('='); return [k, v ?? true]; }));
const PORT = 8817, STRIPE_PORT = 8818, BASE = `http://127.0.0.1:${PORT}`;
const ADMIN_KEY = 'sponsors-switch-test-key', STORE = path.join(OUT, 'sponsors-switch-test-store.json');

const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok || !detail ? '' : ` — ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`}`); };

// a stand-in for Stripe: the shop is open (test mode); every payment page asked for is counted
const asked = [];
const stripe = http.createServer((req, res) => {
  req.resume();
  req.on('end', () => {
    if (req.method === 'POST' && req.url === '/v1/checkout/sessions') asked.push(req.url);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ id: `cs_test_${asked.length}`, url: `https://checkout.stripe.test/pay/${asked.length}` }));
  });
});
await new Promise((resolve) => stripe.listen(STRIPE_PORT, '127.0.0.1', resolve));

fs.mkdirSync(OUT, { recursive: true });
await build({ root: ROOT, logLevel: 'error', define: { __TEST__: 'true' } }); // (__TEST__: the game leaves window.__mmf on the page)
fs.rmSync(STORE, { force: true });
const server = spawn(process.execPath, [path.join(ROOT, 'server/index.js')], {
  env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1', ADMIN_KEY, STRIPE_SECRET_KEY: 'sk_test_switchtest', STRIPE_WEBHOOK_SECRET: 'whsec_switchtest', STRIPE_API: `http://127.0.0.1:${STRIPE_PORT}`, SCORES_FILE: STORE },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
for (let i = 0; i < 300; i++) { try { if ((await fetch(`${BASE}/healthz`)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 100)); }
const api = async (target, { method = 'GET', body } = {}) => { const res = await fetch(`${BASE}${target}`, { method, headers: { authorization: `Bearer ${ADMIN_KEY}`, ...(body && { 'content-type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }) }); return { status: res.status, body: await res.json().catch(() => null) }; };
const get = async (target) => { const res = await fetch(`${BASE}${target}`); return { status: res.status, text: await res.text() }; };
const DEVICE = 'switchtestdevice0001';
// (`life`: bought once and for good, as a gondola is — a plaque has no other way and does not say so)
const buy = async (item, life = true) => { const res = await fetch(`${BASE}/api/checkout`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ item, device: DEVICE, ...(life && { life: true }) }) }); return { status: res.status, body: await res.json().catch(() => null) }; };
/** What the site says of the sponsors, outside the game. */
const site = async () => {
  const [sponsors, faq, rules, map, release] = [await get('/sponsors'), await get('/faq'), await get('/rules'), await get('/sitemap.xml'), await api('/api/release')];
  return {
    page: sponsors.status, named: /Real Gondola Ltd/.test(sponsors.text), faq: faq.status, faqPart: /id="sponsors"/.test(faq.text), faqLink: /href="\/sponsors"/.test(faq.text),
    rules: rules.status, rulesLink: /href="\/sponsors"/.test(rules.text), map: map.status, mapped: /\/sponsors</.test(map.text), mappedRules: /\/rules</.test(map.text), mappedFaq: /\/faq</.test(map.text), on: release.body?.release?.sponsors,
  };
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'] });
const logs = [];
try {
  // ---- two places filled, as the administrator fills them: a gondola, and the panel of a game of the pier
  const put = [
    await api('/api/sponsors', { method: 'POST', body: { slot: 'gondola:3', set: { title: 'Real Gondola Ltd', subtitle: 'round and round', url: 'https://real.example/', paid: 19900 } } }),
    await api('/api/sponsors', { method: 'POST', body: { slot: 'board:shoot', set: { title: 'Bullseye Bakery', subtitle: 'bread that hits the spot', url: '', paid: 9900 } } }),
  ];
  check('two sponsors are put on their places by the administrator', put.every((r) => r.status === 200), put.map((r) => `${r.status} ${r.body?.error || ''}`).join(' | '));

  // ---- the switch as delivered: on — the site shows and sells the sponsors' places
  const before = await site(), sold = await buy('gondola:7');
  check('as delivered the switch is on: the page of the sponsors is there and names them, the questions and answers have their part, the sitemap lists the page and the rules',
    before.on === true && before.page === 200 && before.named && before.faq === 200 && before.faqPart && before.faqLink && before.rules === 200 && before.rulesLink && before.map === 200 && before.mapped && before.mappedRules, before);
  check('…and a gondola is sold: the payment page is opened', sold.status === 200 && /^https:\/\/checkout\.stripe\.test\//.test(sold.body?.url || ''), sold);

  const context = await browser.newContext({ viewport: { width: 960, height: 600 }, deviceScaleFactor: 1 });
  await context.route('https://checkout.stripe.test/**', (route) => route.fulfill({ contentType: 'text/html', body: '<title>pay</title>the payment page' }));
  await stubOutside(context);
  const page = await context.newPage();
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) logs.push(m.text().slice(0, 300)); });
  page.on('pageerror', (e) => logs.push(e.message));
  await page.goto(`${BASE}/?q=${opt.q || 'low'}`);
  const link = await page.evaluate(() => { const q = document.querySelector('[data-sponsors]'); return q ? { hidden: q.hidden, href: q.querySelector('a')?.getAttribute('href') } : null; });
  await page.waitForFunction(() => document.querySelector('.card.ready') || (window.__mmf && window.__mmf.ready && document.querySelector('.splash.done')), null, { timeout: 240000 });
  if (await page.evaluate(() => !document.querySelector('.splash.done'))) await page.click('.go');
  await page.waitForFunction(() => window.__mmf && window.__mmf.ready && window.__mmf.player && window.__mmf.shop, null, { timeout: 60000 });
  const frames = (n) => page.evaluate((n) => { const app = window.__mmf; const target = app.frames + n; return new Promise((res) => { const tick = () => (app.frames >= target ? res() : requestAnimationFrame(tick)); tick(); }); }, n);
  const prompts = () => page.evaluate(() => [...document.querySelectorAll('.prompt.on span')].map((e) => e.textContent));
  const shot = (name) => page.screenshot({ path: path.join(OUT, `sponsors-switch-${name}.png`) });
  const look = (from, at) => page.evaluate(([f, a]) => { const m = window.__mmf, dx = a[0] - f[0], dy = a[1] - f[1], dz = a[2] - f[2]; m.setCam(f[0], f[1], f[2], (Math.atan2(-dx, -dz) * 180) / Math.PI, (Math.atan2(dy, Math.hypot(dx, dz)) * 180) / Math.PI); }, [from, at]);
  /** How much of a sheet is written on: the share of its points darker than the stripes of an empty panel (words, a frame). */
  const state = () => page.evaluate(() => {
    const m = window.__mmf, g = m.world.games, pier = m.world.pier, wall = g.thanks.shown, stand = g.stands.shoot, link = document.querySelector('[data-sponsors]');
    // (a panel painted plain is stripes of two pale yellows inside a red rim: no point of its middle is dark)
    const dark = (canvas) => { const w = canvas.width, h = canvas.height, d = canvas.getContext('2d').getImageData(Math.round(w * 0.1), Math.round(h * 0.2), Math.round(w * 0.8), Math.round(h * 0.6)).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] < 330) n++; return +(n / (d.length / 4)).toFixed(4); };
    const sign = pier.frame.getObjectByName('pier-sign-sponsors'), plank = g.notices.signposts.flatMap((p) => p.arms).find((a) => a.to === 'trading');
    return {
      panel: stand.sponsor?.title || '', ink: dark(stand.panel.canvas), gondola: pier.gondolaShown(3), wall: wall && { title: wall.title, rows: wall.rows.length, ghosts: wall.ghosts },
      link: link ? link.hidden : null, slot: m.shop.slots['gondola:3']?.title || '', sign: !!sign, plank: plank?.under ?? null,
    };
  });
  const at = async (x, z) => { await page.evaluate(([x, z]) => { const m = window.__mmf; m.setMode('walk', true); m.player.teleport(x, z, 0); }, [x, z]); await frames(14); return prompts(); };
  const spots = await page.evaluate(() => { const m = window.__mmf, g = m.world.games, s = m.world.sponsorSlots.find((q) => q.id === 'board:shoot'), w = g.thanks, b = m.world.pier.sponsorBooth; return { board: [s.x, s.z], ads: [g.notices.ads.x, g.notices.ads.z], wall: [w.x, w.z], booth: b, face: [g.stands.shoot.panel.mesh.position.toArray(), g.stands.shoot.board.mesh.rotation.y] }; });
  const round = async () => ({ board: await at(...spots.board), ads: await at(...spots.ads), wall: await at(...spots.wall), booth: await at(...spots.booth) });
  const lookAtBoard = async (name) => { const [c, yaw] = spots.face; await look([c[0] + Math.sin(yaw) * 7, c[1] - 0.6, c[2] + Math.cos(yaw) * 7], [c[0], c[1] - 0.9, c[2]]); await frames(30); await shot(name); };

  // ---- in the game, the switch on: the sponsors on their places, and what one may do about them
  await page.waitForFunction(() => window.__mmf.world.games.stands.shoot.sponsor?.title === 'Bullseye Bakery' && window.__mmf.world.pier.gondolaShown(3), null, { timeout: 60000 });
  await frames(10);
  const on = await state(), onPrompts = await round();
  check('the welcome links to the page of the sponsors', link && link.hidden === false && link.href === '/sponsors', link);
  check('in the game, the switch on: the sponsor of the shooting gallery is on the panel over its board, the gondola wears its banner, the wall of thanks has its title and thanks them',
    on.panel === 'Bullseye Bakery' && on.ink > 0.02 && on.gondola === true && on.wall?.rows === 2 && /\S/.test(on.wall.title) && on.plank !== null && /SPONSORS/.test(on.plank), on);
  check('…and their places are offered: at the Trading Post, at the wall of thanks, at the stand of the wheel',
    onPrompts.ads.some((t) => /sponsors/i.test(t)) && onPrompts.wall.some((t) => /sponsors/i.test(t)) && onPrompts.booth.some((t) => /sponsors/i.test(t)), onPrompts);
  await lookAtBoard('on');

  // ---- switched off by the owner: the page that is open follows at once, without a refresh
  const offSet = await api('/api/release', { method: 'POST', body: { set: { sponsors: false } } });
  await page.waitForFunction(() => window.__mmf.world.games.stands.shoot.sponsor === null && !window.__mmf.world.pier.gondolaShown(3) && window.__mmf.world.games.thanks.shown?.title === '', null, { timeout: 60000 }).catch(() => {});
  await frames(10);
  const off = await state(), offPrompts = await round();
  check('the owner switches the sponsors off: the server takes it', offSet.status === 200 && offSet.body?.release?.sponsors === false, offSet);
  check('a page that is open paints every panel plain without a refresh: nobody on the panel of the game — stripes, no word —, no banner on the gondola, the wall of thanks bare, the small word under the plank that points to the Trading Post gone, the link of the welcome hidden',
    off.panel === '' && off.ink < 0.002 && off.gondola === false && off.wall?.title === '' && off.wall.rows === 0 && off.wall.ghosts === 0 && off.plank !== null && !/SPONSORS/.test(off.plank) && off.link === true, off);
  check('…what the sponsors hold is kept all the while (the shop still knows whose the gondola is)', off.slot === 'Real Gondola Ltd', off.slot);
  check('…and nothing about sponsors is offered any more: not at the board of a game, not at the Trading Post, not at the wall of thanks, not at the stand of the wheel',
    ![...offPrompts.board, ...offPrompts.ads, ...offPrompts.wall, ...offPrompts.booth].some((t) => /sponsor|outbid|bid\b/i.test(t)), offPrompts);
  const shut = await page.evaluate(async () => { const m = window.__mmf; m.openTrading(); m.openThanks(); const taken = await m.sponsorPitch('gondola', { price: '$1', n: 7, of: 24 }); return { trading: m.sponsorsView.isOpen, pitch: taken, card: !!document.querySelector('.pitch.on') }; });
  check('the window of the Trading Post does not open, and no card of a sponsor\'s place is shown', shut.trading === false && shut.pitch === false && shut.card === false, shut);
  await lookAtBoard('off');
  { const a = spots.ads; await look([a[0], 4.2, a[1] + 9], [a[0], 4.6, a[1] - 2.4]); await frames(30); await shot('off-trading'); }

  // ---- the server, switched off: nothing of theirs is sold or shown — a plaque for a companion still is
  const after = await site(), refused = await buy('gondola:8'), bid = await buy('board:shoot', false), plaque = await buy('plaque:9', false);
  check('the site follows: no page of the sponsors (404), the questions and answers without their part or a link to it, the sitemap without the page and the rules — which stay where they were, for those who hold a place',
    after.on === false && after.page === 404 && after.faq === 200 && !after.faqPart && !after.faqLink && after.rules === 200 && !after.rulesLink && after.map === 200 && !after.mapped && !after.mappedRules && after.mappedFaq, after);
  check('no sponsor\'s place is sold: a gondola and the panel of a game are refused, in words', refused.status === 400 && /closed/i.test(refused.body?.error || '') && bid.status === 400 && /closed/i.test(bid.body?.error || ''), { refused, bid });
  check('a plaque for a companion is still sold: it is not a sponsor\'s place', plaque.status === 200 && /^https:\/\/checkout\.stripe\.test\//.test(plaque.body?.url || ''), plaque);

  // ---- switched on again: everything is back as it was
  const onSet = await api('/api/release', { method: 'POST', body: { set: { sponsors: true } } });
  await page.waitForFunction(() => window.__mmf.world.games.stands.shoot.sponsor?.title === 'Bullseye Bakery' && window.__mmf.world.pier.gondolaShown(3) && window.__mmf.world.games.thanks.shown?.rows.length === 2, null, { timeout: 60000 }).catch(() => {});
  await frames(10);
  const back = await state(), backPrompts = await round(), again = await site();
  check('switched on again, without a refresh: the sponsor is back on its panel, the banner on its gondola, the wall of thanks thanks them, the plank says SPONSORS, the welcome links to their page',
    onSet.status === 200 && back.panel === 'Bullseye Bakery' && back.ink > 0.02 && back.gondola === true && back.wall?.rows === 2 && /SPONSORS/.test(back.plank || '') && back.link === false, back);
  check('…their places are offered again, and the page of the sponsors is there again', backPrompts.ads.some((t) => /sponsors/i.test(t)) && backPrompts.booth.some((t) => /sponsors/i.test(t)) && again.page === 200 && again.named && again.faqPart && again.mapped, { backPrompts, again });
  check('nothing was written wrong on the page all along (no error)', logs.length === 0, logs.slice(0, 5).join(' | '));
} finally {
  await browser.close();
  server.kill();
  stripe.close();
  fs.rmSync(STORE, { force: true });
}
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
if (failed && serverLog) console.log(serverLog.slice(-1500));
process.exit(failed ? 1 : 0);
