// The sky villages, apart from what they show (a village is a place of the shop like any other: shop.js): how many
// people have visited each, and the gates of those that are private. Both hosts answer through villagesRoute() (see
// routes.js); the door (door.js) asks villageTicketFor() before a connection enters the room of a private village.
//
// THE VISITS. Counted when somebody arrives in a village (from the list of the villages, by the address of a village),
// for every village, sold or not — and how many times the list of the villages was looked at: both shown in that list
// (src/ui/VillagesView.js), for buyers to see what a village is seen by. The same address counts once every ten minutes
// for a village (and for the list), as a click on a sponsor's site does (shop.js: /api/click).
//
// THE GATES. Whoever buys a village says whether anybody may come, or only those who have its password (the question
// comes before the payment: main.js hireVillage) — and its holder, or an administrator, changes it later where the
// village is set up. A private village is visited in a room of its own: the room `village-<its id>` (src/net/gates.js
// names it), an object of the same class as every room (protocol.js), which the relay lets nobody into without a
// ticket the server made for that browser — after its password, or for its holder, or for an administrator, who
// never need it. So whoever has not the password sees nobody of those inside and hears nothing they say, whatever
// their page does: those inside are in another room. It is the village and nothing else: leaving it — its ring, or
// off its mountain top — is going back to the rooms of the fair (the page sees to it: a private village is no
// private copy of the oasis — that is a room of one's own, urooms.js). An open village is visited, as before, in the
// room one is in.
//
//   GET  /api/villages                               → { visits: { <village>: n }, list: n, private: [<village>…] }
//                                                       (a village nobody visited yet is not in `visits`; `private`: the
//                                                       villages whose gate asks a password — said to anybody: their
//                                                       signs say it too)
//   POST /api/villages/visit { village } | { list: true }   → the same, once it is counted: somebody has just
//                                                       arrived in that village, or opened the list
//   POST /api/village/gate { village, device, password } | { …, private: true } | { …, open: true }
//                                                       its holder (a browser of theirs), or an administrator: a password
//                                                       at its gate (6 to 60 characters — kept as those of the accounts are,
//                                                       a salted hash, never as it was typed, never said back) · private,
//                                                       with the password it has (none yet: only its holder goes in) ·
//                                                       open to anybody → { village, private, password (it has one) }
//   POST /api/village/enter { village, device, password?, pass? }
//        → { village, room, label, max, host, ticket, pass? }   a ticket for the relay (good for a minute, for that browser,
//          that room and that password) — and, with the password, a pass: kept by the page, good for twelve hours, it
//          is a ticket again without the password (and worth nothing once the password is changed)
//        401 { locked, wrong?, label }   the password: none was given, or not the right one
//        403 { locked, shut, label }     private, and no password yet: only its holder and the administrators go in
//        404 { open: true }              not a private village (any more): the room one is in will do
//        429 { locked, wait, label }     too many wrong passwords — from this address, or for this village
//
// A wrong password is counted for the address it came from (LIMITS.villagePw, api.js: as sign-ins are, so that it cannot
// be guessed by trying), and for the village: ten wrong passwords in a row, from anywhere, close its gate to passwords
// for a quarter of an hour — its holder, the administrators and whoever holds a pass still go in. A gate that changes —
// a new password, or the village opened to anybody — sends everybody in its room back to it (ctx.relock: the relay
// tells them {t:'locked'}, and their page asks for a ticket again — with the new password; opened, its room is no
// room any more): those who had the old password do not stay. Its holder and the administrators stay while it is private.
//
// Kept: `villages:visits` → { <village>: n, '*': n (the list) } — one record for all. Nothing of who came: an address
// is only remembered in memory, for ten minutes, to count it once. `villages:gates` → { <village>: { by (the browser
// that holds it, as the place says: a gate is the holding's — a village that changes hands is open again), pw:
// { salt, hash } | null, v (when it was last set: tickets and passes carry it), fails, lock } } — one record for all.
import { SPONSORS, sponsorId } from '../src/world/layout/sponsors.js';
import { villageRoom, villageOfRoom, VILLAGE_PASSWORD } from '../src/net/gates.js';
import { spent, charge } from './api.js';
import { accountOf, sameOwner, keepSecret, isSecret } from './accounts.js';
import { sign, verify } from './token.js';
import { cleanEmail, mailLater, villageMail } from './mail.js';

export { villageRoom, villageOfRoom, VILLAGE_PASSWORD };
const out = (status, body, headers = {}) => ({ status, body, headers });
const IDS = new Set(SPONSORS.map(sponsorId)), NAMES = new Map(SPONSORS.map((s) => [sponsorId(s), s.name]));
const KEY = 'villages:visits', LIST = '*'; // (no village has that name: an id is letters, digits and dashes)
const AGAIN = 600_000; // (the same address, the same village: counted again after ten minutes)
/** How many a village's room holds; how long a ticket and a pass last (ms). */
export const VILLAGE_ROOM = { max: 100, ticket: 60_000, pass: 12 * 3600_000 };
const GATES = 'villages:gates', FAILS = 10, LOCK = 15 * 60_000;
const DEVICE = /^[A-Za-z0-9_-]{16,64}$/;

/** The counts, as they are told: { visits: { <village>: n }, list: n }. */
const told = (kept) => ({ visits: Object.fromEntries(Object.entries(kept).filter(([id, n]) => IDS.has(id) && n > 0)), list: kept[LIST] || 0 });

const slotOf = async (ctx, id) => ((await ctx.store.get('slots')) || {})[`village:${id}`] || null;
/** The gates of the villages that are private now — not those of a village that has changed hands since. */
async function gatesOf(ctx) {
  const kept = (await ctx.store.get(GATES)) || {}, slots = (await ctx.store.get('slots')) || {}, gates = {};
  for (const [id, g] of Object.entries(kept)) if (IDS.has(id) && g && g.by && slots[`village:${id}`]?.by === g.by) gates[id] = g;
  return gates;
}
/** The gate of a village while it is private — { by, pw, v, fails, lock } —, or null: anybody may come. */
export const villageGate = async (ctx, id) => (IDS.has(id) ? (await gatesOf(ctx))[id] || null : null);
/** What a village is called now: what its holder put on its sign, or the name the fair gives it. */
export async function villageLabel(ctx, id) { const s = await slotOf(ctx, id); return (s?.state === 'live' && s.title) || NAMES.get(id) || id; }

/**
 * What the door makes of a ticket for the room of a village: { room: that village is private (its room is a room) ·
 * ok: the ticket is good — made for that browser, that room and the password as it is now · host: its holder's } —
 * or null for a room that is no village's.
 */
export async function villageTicketFor(ctx, room, dev, ticket) {
  const id = villageOfRoom(room);
  if (!IDS.has(id)) return null;
  const gate = await villageGate(ctx, id);
  if (!gate) return { room: false, ok: false, host: false };
  const p = typeof ticket === 'string' && ticket ? await verify(await ctx.secret(), ticket) : null;
  const ok = !!p && p.vt === 1 && p.r === room && p.d === dev && p.v === gate.v && Number.isFinite(p.x) && p.x > ctx.now();
  return { room: true, ok, host: ok && p.h === 1 };
}

/**
 * A village has just been bought (shop.js, once: when its payment is first known): its gate as its buyer chose before
 * paying — private (`metadata.private`: the password itself comes from their page when they are back; until then only
 * they go in), or open, whatever a holder of before had chosen — and a word to its buyer, by e-mail where the host
 * sends e-mail: at the address they gave Stripe at the payment (kept nowhere) or, when Stripe has none, their
 * account's. `site`: the address of the game. It leaves without anybody waiting for it.
 */
export async function villageBought(ctx, o, site = '') {
  const id = String(o?.metadata?.item || '').replace(/^village:/, ''), slot = IDS.has(id) ? await slotOf(ctx, id) : null;
  if (!slot) return;
  const closed = o.metadata?.private === '1', gates = (await ctx.store.get(GATES)) || {};
  if (closed) gates[id] = { by: slot.by, pw: null, v: ctx.now() }; else delete gates[id];
  await ctx.store.put(GATES, gates);
  if (!ctx.mail) return;
  const acct = await accountOf(ctx.store, o.metadata?.device), to = cleanEmail(o.customer_details?.email || o.customer_email || '') || cleanEmail(acct?.email || '');
  const base = /^https?:\/\/[^\s<>"/]+$/.test(String(site || '').replace(/\/$/, '')) ? String(site).replace(/\/$/, '') : '';
  if (to) mailLater(ctx, { to, ...villageMail(site || '', acct?.name || '', { village: NAMES.get(id), address: base ? `${base}/?village=${id}` : '', cents: Number.isInteger(o.amount_total) ? o.amount_total : 0, closed }) });
}

/** Answers the paths above; returns nothing for any other path. `limited(name)`: this address has asked too often. */
export async function villagesRoute(req, ctx, limited) {
  const { method, path, body } = req;
  if (path === '/api/villages') {
    if (method !== 'GET' && method !== 'HEAD') return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    return out(200, { ...told((await ctx.store.get(KEY)) || {}), private: Object.keys(await gatesOf(ctx)) });
  }
  if (path === '/api/villages/visit') {
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    const id = body?.list === true ? LIST : IDS.has(body?.village) ? body.village : '';
    if (!id) return out(404, { error: 'No such village.' });
    if (limited('villageVisit')) return out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
    const now = ctx.now(), seen = (ctx.villageSeen ||= new Map()), key = `${req.client}|${id}`;
    const kept = (await ctx.store.get(KEY)) || {};
    if (now - (seen.get(key) || 0) >= AGAIN) {
      if (seen.size > 5000) seen.clear();
      seen.set(key, now);
      kept[id] = (kept[id] || 0) + 1;
      await ctx.store.put(KEY, kept);
    }
    return out(200, { ok: true, ...told(kept), private: Object.keys(await gatesOf(ctx)) });
  }
  if (path === '/api/village/gate') return gateRoute(req, ctx, limited);
  if (path === '/api/village/enter') return enterRoute(req, ctx, limited);
  return null;
}

/** POST /api/village/gate: its holder, or an administrator, says who may come (see the top of this file). */
async function gateRoute(req, ctx, limited) {
  const { method, body } = req;
  if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (limited('villageSet')) return out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
  const id = IDS.has(body?.village) ? body.village : '', slot = id ? await slotOf(ctx, id) : null;
  if (!slot) return out(404, { error: 'Nobody holds that village: there is no gate to keep.' });
  if (!req.admin && !(DEVICE.test(body.device || '') && (await sameOwner(ctx.store, slot.by, body.device)))) return out(403, { error: 'This village is not yours.' });
  const now = ctx.now(), was = await villageGate(ctx, id);
  let next;
  if (body.open === true) next = null;
  else if (typeof body.password === 'string') {
    if (body.password.length < VILLAGE_PASSWORD.min || body.password.length > VILLAGE_PASSWORD.max) return out(400, { error: `A password is ${VILLAGE_PASSWORD.min} to ${VILLAGE_PASSWORD.max} characters.` });
    next = { by: slot.by, pw: await keepSecret(body.password), v: now };
  } else if (body.private === true) next = was || { by: slot.by, pw: null, v: now };
  else return out(400, { error: 'Nothing to change.' });
  // (onto the record as it is now: the hashing above takes a moment, and another village may have changed meanwhile —
  // the gates of villages that changed hands since go)
  const kept = (await ctx.store.get(GATES)) || {}, live = await gatesOf(ctx);
  for (const k of Object.keys(kept)) if (!live[k]) delete kept[k];
  if (next) kept[id] = next; else delete kept[id];
  await ctx.store.put(GATES, kept);
  // (whoever is in its room goes back through its gate — with the new password; opened, to the rooms of the fair)
  if (was && (!next || next.v !== was.v)) await Promise.resolve(ctx.relock?.(villageRoom(id), !!next)).catch(() => {});
  // (every page asks again what the villages show: the lock on its sign comes, or goes)
  if (!!was !== !!next) await Promise.resolve(ctx.push?.({ t: 'shop' })).catch(() => {});
  return out(200, { village: id, private: !!next, password: !!next?.pw });
}

/** POST /api/village/enter: a ticket for the room of a private village — or why not (see the top of this file). */
async function enterRoute(req, ctx, limited) {
  const { method, body } = req;
  if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (limited('villageGate')) return out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
  const id = IDS.has(body?.village) ? body.village : '', device = body?.device;
  if (!id || !DEVICE.test(device || '')) return out(400, { error: 'Not a village.' });
  const gate = await villageGate(ctx, id);
  if (!gate) return out(404, { error: 'This village is open to anybody: no password is needed.', open: true });
  const now = ctx.now(), secret = await ctx.secret(), room = villageRoom(id), label = await villageLabel(ctx, id);
  const host = await sameOwner(ctx.store, (await slotOf(ctx, id))?.by, device);
  const ticket = async (pass = '', until = 0) => out(200, {
    village: id, room, label, max: VILLAGE_ROOM.max, host,
    ticket: await sign(secret, { vt: 1, r: room, d: device, v: gate.v, ...(host && { h: 1 }), x: now + VILLAGE_ROOM.ticket }),
    ...(pass && { pass, until }), // (until: when the pass runs out)
  });
  // its holder and the administrators need no password
  if (host || req.admin) return ticket();
  // a pass kept by the page: as good as the password, for that browser and that password
  const p = typeof body.pass === 'string' && body.pass ? await verify(secret, body.pass) : null;
  if (p && p.vg === 1 && p.i === id && p.d === device && p.v === gate.v && Number.isFinite(p.x) && p.x > now) return ticket(body.pass, p.x);
  if (!gate.pw) return out(403, { error: `${label} is private, and has no password yet: only its holder goes in.`, locked: true, shut: true, label });
  const wait = (s) => out(429, { error: 'Too many wrong passwords: its gate opens to passwords again in a while.', locked: true, wait: true, label }, { 'Retry-After': String(Math.max(1, s)) });
  if (gate.lock > now) return wait(Math.ceil((gate.lock - now) / 1000));
  if (spent(ctx.limiter, 'villagePw', req.client, now)) return wait(60);
  if (typeof body.password !== 'string' || !body.password) return out(401, { error: `${label} is private: its gate asks a password.`, locked: true, label });
  const right = await isSecret(body.password, gate.pw);
  // (the count of the wrong ones in a row, on the gate as it is now — unless its password changed meanwhile)
  const kept = (await ctx.store.get(GATES)) || {}, g = kept[id];
  if (!right) {
    charge(ctx.limiter, 'villagePw', req.client, now);
    if (g?.v === gate.v) { const fails = (g.fails || 0) + 1; kept[id] = { ...g, fails: fails >= FAILS ? 0 : fails, lock: fails >= FAILS ? now + LOCK : 0 }; await ctx.store.put(GATES, kept); }
    return out(401, { error: 'That is not its password.', locked: true, wrong: true, label });
  }
  if (g?.v === gate.v && g.fails) { kept[id] = { ...g, fails: 0 }; await ctx.store.put(GATES, kept); }
  return ticket(await sign(secret, { vg: 1, i: id, d: device, v: gate.v, x: now + VILLAGE_ROOM.pass }), now + VILLAGE_ROOM.pass);
}
