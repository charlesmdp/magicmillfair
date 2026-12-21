// The shop and the sponsors: what a visitor owns (hats, the jetpack), who holds each place that can be
// sponsored (the panel of a game, the backdrop of the shooting gallery, a gondola of the wheel, a sky
// village) and what is shown there — and the plaques of the companions round the golden dog, which are
// places like the others, paid once and kept. Both hosts answer through shopRoute() (see routes.js).
//
//   GET    /api/shop?device=…                          → { mode, prices, owned, slots, pass, trial, now, pk? }
//                                                      (slots: what each place shows; with it, for a sponsor's
//                                                      place, `pays`: { amount, monthly, total } in cents — what
//                                                      its sponsor pays, for the wall of thanks: see paysOf)
//                                                      (pk: Stripe's publishable key, where the payment form can
//                                                      be shown inside the game)
//                                                      (pass: null | { since, until?, gift?, managed?, stopped?,
//                                                      ends? } — the Game Pass: stopped, it ends on `ends`, ms — 0
//                                                      when Stripe did not say;
//                                                      trial: { until } — the light jetpack, free for a day
//                                                      after the first visit; now: the clock of the server)
//   POST   /api/portal    { device }                   → { url }   Stripe's page to look after — or stop — the pass
//   POST   /api/gift      { device, item } | { device, pass: days }   the administrator gives something away
//   POST   /api/checkout  { item, device, bid?, life?, embed? } → { url }   the payment page of Stripe for that item
//                                                      (bid, in cents: for the panel of a game, which is auctioned;
//                                                      life: true — the backdrop, a gondola, a beach hut, a village,
//                                                      a room: bought for good, the only way they are sold;
//                                                      embed: the form inside the game, where it can be → { secret })
//   POST   /api/stripe/webhook                         Stripe tells what was paid, and when the Game Pass is stopped
//                                                      or ends (signed: see stripe.js)
//   POST   /api/sponsor   { slot, device, title, subtitle, url, logo, screen? }   the holder of a place says what to show
//                                                      (screen: a sky village only — a picture of the top of its site,
//                                                      for the computer one finds there on arriving: kept until another
//                                                      comes, until `screen: false` lets go of it, or until its site
//                                                      becomes another without a picture of that one)
//   GET    /api/logo?slot=…                            the picture of a place (draft=1: the one awaiting approval;
//                                                      of=screen: the picture of the site of a sky village)
//   GET    /api/sponsors                               the administrator: every place, drafts included
//   POST   /api/sponsors  { slot, approve } | { slot, set: { title, subtitle, url, logo, screen?, bg, paid } }   (bg: the colour of the panel, #rrggbb;
//                                                      paid: what a sponsor entered by hand has paid, in cents — 0: not said;
//                                                      screen: false takes the picture of a village's site off its computer)
//   DELETE /api/sponsors?slot=…                        the administrator frees a place
//   GET    /api/tax  ·  POST /api/tax { on, code }      the owner: the VAT on each sale (Stripe Tax) → { on, code, refused }
//   GET    /api/invoices?slot=…  ·  POST { send }       the owner: the invoices Stripe made of what a place was paid with; one sent again
//
// Who is who: a visitor is the random name their browser gave itself (`device`, see src/net/device.js); one who
// has signed in to an account (accounts.js) is all the browsers of that account at once: what any of them
// bought or holds is theirs on each. What is paid is only ever learnt from Stripe (the webhook), never from
// the browser.
//
// What a sponsor sends is not trusted:
// - nothing is shown before the administrator has approved it;
// - text is cut to one short line without markup, a link must be https;
// - a picture must be a PNG, a JPEG or a WebP (told by its first bytes, not by what it claims), at most 90 KB
//   and 1024 pixels a side; it is served as that kind of picture and nothing else (no sniffing, no scripts,
//   never as a page), and the game only ever paints it on a sign.
//
// The panel of a game is auctioned (catalog.js). A bid is one payment; the highest holds the panel until
// somebody pays more: the newcomer takes the place (what was shown there goes), and the one who held it gets
// the whole of their payment back from Stripe, without anybody lifting a finger. A bid that arrives too late
// (somebody else paid more in the meantime) is refunded the same way. Every refund is written down; one that
// Stripe refuses (a payment older than about six months) is kept for the administrator to settle by hand.
//
// Kept: `own:<device>` → { items: [...], notes: [what happened while they were away] }; `slots` → { <slot>:
// { by, sub, at, state: 'paid' | 'live', title, subtitle, url, logo (a version number, 0: none), draft: { title,
// subtitle, url, logo }, bid (cents) and pay (the payment to give back): for an auctioned place — paid (cents),
// life and pay: for a place bought for good, clicks (how many times its site was opened from the game) } };
// `clicks:kept` → the clicks of the places that changed hands, set aside for whoever left them: [{ id, acct | dev, n,
// at }] (see keepClicks); `logo:<slot>` and `logo:<slot>:draft` → { type, data (base64) } — and, of a sky village,
// `screen:<slot>` and `screen:<slot>:draft` the same way (the picture of its site: `screen` on its record, a version
// number like `logo`, each picture a record of its own: under the 128 KB a value may weigh on Cloudflare); `refunds` →
// the last hundred, [{ pay, amount,
// at, why, ok, error }]. The Game Pass: { sub, customer, since, stopped?, ends? } on the record of its holder (see
// accounts.js), and `sub:<subscription>` → { device, account } — whose it is (stopped: when its holder was told it
// is stopped — kept with the pass, which follows a browser that signs in, rather than there: see passStopped).
import { allowed } from './api.js';
import { describe, forLife, publicPrices, nextBid, AUCTION, CURRENCY, MAJOR_BOARDS, BOARD_PLACES } from './catalog.js';
import { createCheckout, createPortal, verifyWebhook, refundPayment, endSubscription, fetchCheckout, buyerEmail, findInvoices, sendInvoice } from './stripe.js';
import { noteSale, noteRefund } from './stats.js';
import { readRelease } from './release.js';
import { BOARDS as SCORE_BOARDS } from './scores.js';
import { accountOf, addItem, holderOf, itemsOf, passLive, sameOwner } from './accounts.js';
import { quietOnes } from './bans.js';
import { PASS, TRIAL, itemOf, passPerks } from './items.js';
import { userRoomsOn, roomOfAccount, openRoom, sleepRoom } from './urooms.js';
import { cleanEmail, mailLater, passMail, passStopMail, sponsorMail, ownerSaleMail, sponsorNoticeMail, ownerRefundMail } from './mail.js';
import { maskWords } from './decency.js';
import { cleanUrl, linkOf } from './links.js';
import { LEGAL } from '../src/app/legal.js';
// (the list of the sales, and the refunds the owner makes from it: sales.js — told here of each sale and of each
// payment the shop gives back by itself; it says what it does with the very words of the shop, below)
import { noteSold, noteLost, noteBack, heard } from './sales.js';
import { villageBought } from './villages.js';
export { leaveNote, tellSponsor, tellOwnerRefund, release, placeOf };

const out = (status, body, headers = {}) => ({ status, body, headers });
/**
 * Every room is told that what the sponsors show has changed ({t:'shop'}): each page asks again, at a moment of its
 * own (main.js), and its panels and the wall of thanks follow — without a reload. Never for a click counted.
 */
const tellRooms = (ctx) => (ctx.push ? Promise.resolve(ctx.push({ t: 'shop' })).catch(() => {}) : null);
const DEVICE = /^[A-Za-z0-9_-]{16,64}$/;
export const LOGO_MAX = 90_000; // bytes of a picture
const SIDE_MAX = 1024;

/** Text someone typed, made fit to show: one line, no markup, at most `max` characters. */
export const cleanText = (text, max) => String(text ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/** How many characters the name and the line of a place hold: a panel 28 and 40; the sign of a sky village 22 and 34. */
const textRoom = (id) => (String(id).startsWith('village:') ? [22, 34] : [28, 40]);

/** A colour someone chose, as #rrggbb; '' otherwise. */
export const cleanColor = (text) => { const t = String(text ?? '').trim().toLowerCase(); return /^#[0-9a-f]{6}$/.test(t) ? t : ''; };

// (a web address someone gave — https, nobody's name or password in it —: cleanUrl, in links.js with the rules of a
// sponsor's link; handed on from here to what always read it here)
export { cleanUrl };

/** The site a link leads to — its host, "www." aside —, '' for none: what tells one site from another. */
const hostOf = (url) => { try { return new URL(url).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };

/** A picture someone sent, as base64: { type, data } if it is a PNG, a JPEG or a WebP of a reasonable size; null otherwise. */
export function cleanLogo(base64) {
  if (typeof base64 !== 'string' || base64.length > LOGO_MAX * 1.4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return null;
  let b;
  try { b = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)); } catch { return null; }
  if (b.length < 32 || b.length > LOGO_MAX) return null;
  const text = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  let type = '', w = 0, h = 0;
  if (b[0] === 0x89 && text(1, 3) === 'PNG' && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a && text(12, 4) === 'IHDR') {
    type = 'image/png';
    w = ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0; h = ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0;
  } else if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    type = 'image/jpeg';
    // its size is in the first "start of frame" segment
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) break;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) { h = (b[i + 5] << 8) | b[i + 6]; w = (b[i + 7] << 8) | b[i + 8]; break; }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      i += 2 + ((b[i + 2] << 8) | b[i + 3]);
    }
  } else if (text(0, 4) === 'RIFF' && text(8, 4) === 'WEBP') {
    type = 'image/webp';
    const kind = text(12, 4);
    if (kind === 'VP8X') { w = 1 + (b[24] | (b[25] << 8) | (b[26] << 16)); h = 1 + (b[27] | (b[28] << 8) | (b[29] << 16)); }
    else if (kind === 'VP8 ') { w = (b[26] | (b[27] << 8)) & 0x3fff; h = (b[28] | (b[29] << 8)) & 0x3fff; }
    else if (kind === 'VP8L') { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); w = 1 + (v & 0x3fff); h = 1 + ((v >>> 14) & 0x3fff); }
  }
  if (!type || !w || !h || w > SIDE_MAX || h > SIDE_MAX) return null;
  return { type, data: base64 };
}

const bytesOf = (data) => Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
const slotsOf = async (ctx) => (await ctx.store.get('slots')) || {};
const ownedBy = (ctx, device) => itemsOf(ctx.store, device);
/** The browsers that are this visitor: this one, and the others of its account. */
/**
 * Is what this slot shows hidden from everybody but its holder (a sponsor, the author of a plaque, who is kept
 * out in silence: bans.js)? Returns the test — most of the time nobody is, and it looks nothing up.
 */
async function hiddenBy(ctx) {
  const quiet = await quietOnes(ctx);
  if (!quiet.dev.size && !quiet.acct.size) return async () => false;
  const names = new Map();
  return async (s) => {
    if (!s?.by) return false;
    if (quiet.dev.has(s.by)) return true;
    if (!quiet.acct.size) return false;
    if (!names.has(s.by)) names.set(s.by, ((await accountOf(ctx.store, s.by))?.name || '').toLowerCase());
    return quiet.acct.has(names.get(s.by));
  };
}
const selves = async (ctx, device) => { const acct = DEVICE.test(device || '') ? await accountOf(ctx.store, device) : null; return new Set(acct ? [...acct.devices, device] : device ? [device] : []); };

// The clicks of a place are its holder's. When it changes hands — outbid, taken down, a subscription that ended,
// given back from the list of the sales —, what it had is set aside for the one who leaves it, by the place and by
// who they are: their account if they had one, their browser otherwise (`clicks:kept`). Whoever takes that very
// place again — a winning bid, a purchase — finds them back; a newcomer starts from nothing; raising one's own bid
// changes nothing. The wall of thanks and the page of the sponsors add up the places held now, nothing set aside.
// A small record: KEPT_MOST entries at the most, none older than KEPT_FOR — only places that had clicks are in it.
const KEPT = 'clicks:kept', KEPT_MOST = 300, KEPT_FOR = 365 * 86_400_000;
/** Who holds a place, as the clicks set aside know them: { acct } (an account's name, in lower case) or { dev } (a browser). */
const holderKey = async (ctx, device) => { const acct = await accountOf(ctx.store, device); return acct ? { acct: acct.name.toLowerCase() } : { dev: device }; };
/** Are these clicks set aside for `who` ({ acct, me }: their account, '' for none, and the browsers that are them)? */
const theirs = (e, who) => (e.acct ? e.acct === who.acct : who.me.has(e.dev));
/** The clicks set aside at place `id` for whoever `device` is: { n, acct, me } — or null, none. It only reads. */
async function clicksBack(ctx, id, device) {
  const list = (await ctx.store.get(KEPT)) || [], now = ctx.now();
  if (!DEVICE.test(device || '') || !list.some((e) => e.id === id)) return null;
  const who = { acct: (await accountOf(ctx.store, device))?.name.toLowerCase() || '', me: await selves(ctx, device) };
  const e = list.find((k) => k.id === id && now - k.at < KEPT_FOR && theirs(k, who));
  return e ? { n: e.n, ...who } : null;
}
/**
 * Place `id` has changed hands: the clicks that came back to its new holder (`back`: what clicksBack found) leave the
 * record, and those of the one who left it (`gone`: the place as they held it) are set aside for them. Written after
 * the place itself, read again just before: nothing waits between the two.
 */
async function keepClicks(ctx, id, back, gone = null) {
  const who = gone?.clicks > 0 && DEVICE.test(gone.by || '') ? await holderKey(ctx, gone.by) : null;
  if (!back && !who) return;
  const now = ctx.now(), same = (e) => (who.acct ? e.acct === who.acct : e.dev === who.dev);
  const list = ((await ctx.store.get(KEPT)) || []).filter((e) => now - e.at < KEPT_FOR && !(e.id === id && ((back && theirs(e, back)) || (who && same(e)))));
  if (who) list.push({ id, ...who, n: gone.clicks, at: now });
  await ctx.store.put(KEPT, list.slice(-KEPT_MOST));
}
// (`of`: 'screen' for the picture of the site of a sky village — the logo otherwise)
const logoUrl = (id, version, draft, of = '') => `/api/logo?slot=${encodeURIComponent(id)}${of ? `&of=${of}` : ''}${draft ? '&draft=1' : ''}&v=${version}`;
const shown = (id, s) => ({ title: s.title || '', subtitle: s.subtitle || '', url: s.url || '', logo: s.logo ? logoUrl(id, s.logo) : null, ...(s.screen > 0 && { screen: logoUrl(id, s.screen, false, 'screen') }), ...(s.bg && { bg: s.bg }), ...(s.url && { clicks: s.clicks || 0 }) }); // (clicks: how many times its site was opened from here)
/** What awaits approval, as it is told: its picture is an address (`keep`: no new picture — the one already shown stays). */
const draftOf = (id, s) => (s.draft ? { ...s.draft, logo: s.draft.logo > 0 ? logoUrl(id, s.draft.logo, true) : null, ...(s.draft.logo === -1 && { keep: true }), ...('screen' in s.draft && { screen: s.draft.screen > 0 ? logoUrl(id, s.draft.screen, true, 'screen') : null }) } : null);
/** Which version of a picture a place shows to everybody now (what GET /api/logo serves: its logo — or, `of` 'screen', the picture of the site of a sky village), 0 for none: the Worker of Cloudflare keeps the picture in its cache under it. */
export const liveLogo = async (ctx, id, of = 'logo') => { const s = (await slotsOf(ctx))[id], v = s?.[of === 'screen' ? 'screen' : 'logo']; return s && s.state === 'live' && v > 0 ? v : 0; };
/** The picture of a sky village's site that cannot be used, as its holder is told (the same rules as a logo). */
const SCREEN_REFUSED = 'The picture of your site must be a PNG, a JPEG or a WebP of at most 90 KB.';
/** What every place shows to a visitor who holds none of them, as GET /api/shop tells it — the places that show something, with what their sponsor pays: for the public page of the sponsors (pages.js). */
export async function liveSlots(ctx) {
  const slots = await slotsOf(ctx), hidden = await hiddenBy(ctx), now = ctx.now(), view = {};
  for (const [id, s] of Object.entries(slots)) {
    if (s.state !== 'live' || (await hidden(s))) continue;
    view[id] = { state: 'live', ...shown(id, s) };
    const pays = paysOf(id, s, now);
    if (pays) view[id].pays = pays;
  }
  return view;
}

const MONTH = 30.4375 * 86_400_000;
/**
 * What the sponsor of a place pays, for the wall of thanks: { amount (cents: the bid, or the price of a month),
 * monthly, total (cents put in so far) } — or null: a plaque for a companion (no sponsor's), or a place the
 * administrator filled by hand without saying what was paid. A bid counts for what was bid; a place held by
 * the month counts every month begun since it was taken. Amounts only: who pays is said nowhere.
 */
export function paysOf(id, s, now) {
  const what = describe(id);
  if (!s || !what || what.kind !== 'slot' || what.plaque) return null;
  if (what.auction && s.pay && s.bid > 0) return { amount: s.bid, monthly: false, total: s.bid };
  if (!what.auction && s.sub) return { amount: what.amount, monthly: true, total: what.amount * (1 + Math.max(0, Math.floor((now - (s.at || now)) / MONTH))) };
  return s.paid > 0 ? { amount: s.paid, monthly: false, total: s.paid } : null;
}

/**
 * What a place has brought in so far, for the administrator: as paysOf — and a plaque too (paid once), which is not
 * on the wall of thanks. Null when nobody is known to have paid for it (filled in by hand, without a figure).
 */
export function brought(id, s, now) {
  const pays = paysOf(id, s, now), what = describe(id);
  if (pays) return pays;
  // (a plaque bought at the shop was paid its price, once; one the administrator filled in by hand, what they said)
  return what?.plaque && s && (s.paid > 0 || s.by !== 'admin') ? { amount: s.paid > 0 ? s.paid : what.amount, monthly: false, total: s.paid > 0 ? s.paid : what.amount } : null;
}

/**
 * What was paid for becomes theirs (called from the webhook; safe to call twice). `customer`: who pays, at Stripe.
 * `once` (cents): it was bought for good — a gondola, a backdrop, a village, a room — and this is what was paid: no
 * subscription holds it, and nothing ends it. `pay`: that payment (a place keeps it: taken down, it can be given
 * back — and its buyer's address found again, for the word they are sent).
 */
export async function grant(ctx, item, device, sub = null, customer = null, account = '', once = 0, pay = '') {
  const what = describe(item);
  if (!what || !DEVICE.test(device || '')) return false;
  if (what.kind === 'room') {
    // a room of one's own (urooms.js): made for the account that paid — or woken, if that account had one asleep
    const acct = (typeof account === 'string' && account) || (await accountOf(ctx.store, device))?.name || '';
    const room = await openRoom(ctx, acct, typeof sub === 'string' ? sub : '', typeof customer === 'string' ? customer : '', once > 0);
    if (!room) return false;
    if (room.sub) await ctx.store.put(`sub:${room.sub}`, { room: room.id, device, at: ctx.now() });
    await leaveNote(ctx, device, `Your room is ready: "${room.name}"${once > 0 ? ' — yours for good' : ''}. Its link is in "Who is here" — only those you give it to can come.`);
    return true;
  }
  if (what.kind === 'own') {
    await addItem(ctx.store, device, item, ctx.now());
    return true;
  }
  if (what.kind === 'pass') {
    // the Game Pass: held for as long as it is paid (the day Stripe says the subscription ended, it is taken back)
    const holder = await holderOf(ctx.store, device);
    await holder.save({ pass: { sub: typeof sub === 'string' ? sub : '', customer: typeof customer === 'string' ? customer : '', since: ctx.now() } });
    // (who holds which subscription: so that its end finds them, on whichever record the pass is kept)
    if (typeof sub === 'string' && sub) await ctx.store.put(`sub:${sub}`, { device, account: holder.account.toLowerCase(), at: ctx.now() });
    return true;
  }
  if (what.auction) return false; // (an auctioned place is taken by a bid: takeBid)
  const slots = await slotsOf(ctx);
  if (slots[item] && !(await sameOwner(ctx.store, slots[item].by, device))) return false; // (somebody else got there first: for the administrator to sort out)
  const back = slots[item] ? null : await clicksBack(ctx, item, device); // (a place that was theirs before: its clicks come back with it)
  slots[item] = { ...(slots[item] || { state: 'paid', logo: 0, ...(back && { clicks: back.n }) }), by: device, sub: typeof sub === 'string' ? sub : null, ...(typeof customer === 'string' && customer && { customer }), ...(once > 0 && { paid: once, life: true, ...(typeof pay === 'string' && /^pi_\w+$/.test(pay) && { pay }) }), at: ctx.now() };
  await ctx.store.put('slots', slots);
  if (back) await keepClicks(ctx, item, back);
  return true;
}

/**
 * A word of thanks, by e-mail, to whoever has just taken the Game Pass — where the host sends e-mail and an
 * address is known: the one of their account or, failing that, the one they gave at the payment (used for
 * this message and kept nowhere). It leaves without anybody waiting for it; once per payment (the caller sees to it).
 */
async function thankForPass(ctx, o, site) {
  if (!ctx.mail) return;
  const acct = await accountOf(ctx.store, o.metadata?.device);
  const to = acct?.email || cleanEmail(o.customer_details?.email || o.customer_email || '');
  // (what it gives: with the weather where one is, once the owner has switched that on — "coming" until then)
  if (to) mailLater(ctx, { to, ...passMail(site || '', acct?.name || '', { perks: passPerks((await readRelease(ctx)).release.weather === true), cents: PASS.price }) });
}

/**
 * The Game Pass is stopped — or it ends — and its holder is told so by e-mail (mail.js passStopMail): `why` 'stopped'
 * (it lasts until `until`, ms — the end of the month paid for; 0: not known), 'now' (stopped at once), 'unpaid' (the
 * payment of a new month could not be taken), 'ended' (otherwise) — where the host sends e-mail and an address is
 * known: the one of their account or, failing that, the one Stripe has for its customer (asked now, kept nowhere).
 * It never stands in the way of what Stripe is answered: it goes on once the answer is given (`ctx.later`). Once per
 * stop: the callers see to it (passStopped, and the end in the webhook).
 */
function tellPassStop(ctx, cfg, { device = '', account = '', customer = '', site = '', why = 'ended', until = 0 } = {}) {
  if (!ctx.mail) return;
  const work = (async () => {
    try {
      const acct = account ? await ctx.store.get(`acct:${String(account).toLowerCase()}`) : DEVICE.test(device || '') ? await accountOf(ctx.store, device) : null;
      const to = cleanEmail(acct?.email || '') || (cfg?.key ? cleanEmail(await buyerEmail(cfg, { customer }, ctx.fetch || fetch)) : '');
      if (to) mailLater(ctx, { to, ...passStopMail(await siteFor(ctx, site), acct?.name || '', { why, until }) });
    } catch (err) { console.error('[shop] a word about the Game Pass', String(err?.message || err).slice(0, 160)); }
  })();
  ctx.later?.(work);
}

/** When a subscription that is stopped ends, as Stripe says it (ms) — `cancel_at`, or the end of the month paid for (on the subscription; on its item in the newer versions of Stripe's API) — or 0: not said. */
function endsOf(o) {
  const at = Number.isInteger(o.cancel_at) && o.cancel_at > 0 ? o.cancel_at : [o.current_period_end, o.items?.data?.[0]?.current_period_end].find((t) => Number.isInteger(t) && t > 0);
  return at > 0 ? at * 1000 : 0;
}

/**
 * Stripe says a subscription changed (customer.subscription.updated): when it is a Game Pass that is now stopped — its
 * holder stopped it on Stripe's page ("Look after it, or stop it"), or the owner did in Stripe — to end with the month
 * paid for, it is marked so on the record of its holder (`stopped`: when they were told; `ends`: when it ends — the shop
 * says it), and they are told: in the game, and by e-mail. Once: Stripe saying it again, or saying something else of
 * that subscription meanwhile, tells nobody twice; its end, later, says nothing more. Stopped no longer (kept after
 * all), the mark goes — and a new stop is told again. Nothing for a room or a place held by the month, nor a gift.
 * (The mark is kept with the pass rather than on `sub:<id>`, which a browser signing in writes again: accounts.js.)
 */
async function passStopped(ctx, cfg, o, site) {
  const held = typeof o.id === 'string' && o.id ? await ctx.store.get(`sub:${o.id}`) : null;
  // (a room's, or nobody's — a place held by the month has no such record —, or one that has ended or never began:
  // its end is customer.subscription.deleted's)
  if (!held || held.room || !['active', 'trialing', 'past_due'].includes(o.status)) return;
  const stops = (Number.isInteger(o.cancel_at) && o.cancel_at > 0) || o.cancel_at_period_end === true, ends = stops ? endsOf(o) : 0;
  const recs = [];
  for (const key of [held.account && `acct:${held.account}`, held.device && `own:${held.device}`]) {
    const rec = key ? await ctx.store.get(key) : null;
    if (rec?.pass && rec.pass.sub === o.id) recs.push([key, rec]);
  }
  if (!recs.length) return;
  const told = recs.some(([, rec]) => rec.pass.stopped > 0);
  for (const [key, rec] of recs) {
    const { stopped, ends: was, ...pass } = rec.pass;
    const next = stops ? { ...pass, stopped: stopped || ctx.now(), ends } : pass;
    if (stopped !== next.stopped || was !== next.ends) await ctx.store.put(key, { ...rec, pass: next });
  }
  if (!stops || told) return;
  await leaveNote(ctx, held.device, `Your ${PASS.name} is stopped: it stays yours until the end of the month you paid for, and nothing more will be charged.`);
  tellPassStop(ctx, cfg, { device: held.device, account: held.account, customer: (typeof o.customer === 'string' && o.customer) || recs[0][1].pass.customer || '', site, why: 'stopped', until: ends });
}

/**
 * What Stripe's deliveries come to — the tab Sales of the back office shows it, so that a webhook refused for good
 * (no secret, the secret of another endpoint or of the other mode) is seen without going to Stripe: `stripe:heard` →
 * { at, ok, why?, type?, lastOk, lastBad }. Written when the answer changes, or a minute after the last time.
 */
async function noteHeard(ctx, now, ok, why = '', type = '') {
  try {
    const was = (await ctx.store.get('stripe:heard')) || {};
    if (was.ok === ok && (was.why || '') === why && now - (was.at || 0) < 60_000) return;
    await ctx.store.put('stripe:heard', { at: now, ok, ...(why && { why }), ...(type && { type }), lastOk: ok ? now : was.lastOk || 0, lastBad: ok ? was.lastBad || 0 : now });
  } catch { /* (nothing stands in the way of the answer Stripe is given) */ }
}

/** A word for a visitor who is not there: they are told the next time their browser asks about the shop. */
async function leaveNote(ctx, device, text) {
  if (!DEVICE.test(device || '')) return;
  const rec = (await ctx.store.get(`own:${device}`)) || { items: [] };
  await ctx.store.put(`own:${device}`, { ...rec, notes: [...(rec.notes || []), text].slice(-5) });
}

/** The site the owner saved their address from (their own request), or the one given: where the links of the e-mails go. */
const siteFor = async (ctx, site = '') => (await ctx.store.get('notify'))?.site || site;
/** The place a refund was for, in words — from the reason written down with it ("outbid on board:cups"). */
const placeIn = (text) => { const m = /\b((?:board|gondola|hut|tarp|village|plaque):[a-z0-9-]+)/.exec(String(text || '')), d = m && describe(m[1]); return d ? placeOf(d) : ''; };

/**
 * A sponsor is told by e-mail what became of what they paid for (mail.js sponsorNoticeMail: outbid, a bid that came
 * too late, the big panel lost, taken down, refunded) — where the host sends e-mail and an address is known: the one
 * of their account or, failing that, the one they gave at the payment (asked of Stripe now, kept nowhere). It never
 * stands in the way of what is being done: it goes on once the answer is given (`ctx.later`), and is never waited
 * for. (The game says it too, at their next visit: leaveNote.) `site`: '' for a message about somebody else's
 * doing — its links then go to the site the owner saved theirs from, never to one a buyer's request named.
 */
function tellSponsor(ctx, cfg, { device = '', pay = '', customer = '', site = '', ...what } = {}) {
  if (!ctx.mail) return;
  const work = (async () => {
    try {
      const acct = DEVICE.test(device || '') ? await accountOf(ctx.store, device) : null;
      const to = cleanEmail(acct?.email || '') || (cfg?.key ? cleanEmail(await buyerEmail(cfg, { pay, customer }, ctx.fetch || fetch)) : '');
      if (to) mailLater(ctx, { to, ...sponsorNoticeMail(await siteFor(ctx, site), acct?.name || '', { contact: LEGAL.contact, ...what }) });
    } catch (err) { console.error('[shop] a word to a sponsor', String(err?.message || err).slice(0, 160)); }
  })();
  ctx.later?.(work);
}

/** The owner is told by e-mail of money given back — or that Stripe refused to (mail.js ownerRefundMail). */
async function tellOwnerRefund(ctx, what) {
  if (!ctx.mail) return;
  try {
    const kept = (await ctx.store.get('notify')) || {}, to = cleanEmail(kept.email || '');
    if (to) mailLater(ctx, { to, ...ownerRefundMail(kept.site || '', what) });
  } catch (err) { console.error('[shop] a word to the owner', String(err?.message || err).slice(0, 160)); }
}

/** Gives a payment back, and writes it down (a refund that fails is kept for the administrator). */
// What was kept when something was taken down — or could not be given back — given back after all: the owner's
// choice, from the list of refunds. True when Stripe did it, false when it refused, null when there is no such payment.
async function refundLater(ctx, cfg, pay, site = '') {
  const list = (await ctx.store.get('refunds')) || [], entry = [...list].reverse().find((e) => e.pay === pay && !e.ok);
  if (!entry) return null;
  try { const done = await refundPayment(cfg, pay, entry.why, ctx.fetch || fetch); entry.ok = true; entry.at = ctx.now(); delete entry.kept; delete entry.error; if (done.uncredited) entry.uncredited = done.uncredited; } catch (err) { entry.error = String(err.message || err).slice(0, 160); console.error('[shop] refund', entry.error); }
  await ctx.store.put('refunds', list);
  await noteBack(ctx, { pay, cents: entry.amount || 0, by: 'owner', why: entry.why, ok: !!entry.ok, error: entry.error || '' }); // (the list of the sales)
  const place = placeIn(entry.why);
  if (entry.ok) {
    await noteRefund(ctx.store, { cents: entry.amount }, ctx.now()).catch(() => {});
    if (entry.by) await leaveNote(ctx, entry.by, 'The fair has refunded your payment in full.');
    tellSponsor(ctx, cfg, { device: entry.by || '', pay, site, kind: 'refunded', place, cents: entry.amount || 0 });
  }
  await tellOwnerRefund(ctx, { cents: entry.amount || 0, place, reason: 'later', ok: !!entry.ok, error: entry.error || '', uncredited: entry.ok ? entry.uncredited || '' : '' });
  return entry.ok;
}

/**
 * `why`: written down with it (and for Stripe); `place`, `reason` ('outbid', 'raised', 'late', 'down'): for the
 * owner's e-mail; `by`: the browser it is given back to (kept with it — never shown — for a refund made later).
 */
async function refund(ctx, cfg, pay, amount, why, { place = '', reason = '', by = '' } = {}) {
  const entry = { pay, amount, at: ctx.now(), why, ok: true, ...(DEVICE.test(by || '') && { by }) };
  // (uncredited: given back, but its invoice still wants its credit note — Stripe refused to make it)
  try { const done = await refundPayment(cfg, pay, why, ctx.fetch || fetch); if (done.uncredited) entry.uncredited = done.uncredited; } catch (err) { entry.ok = false; entry.error = String(err.message || err).slice(0, 160); console.error('[shop] refund', entry.error); }
  await ctx.store.put('refunds', [...((await ctx.store.get('refunds')) || []), entry].slice(-100));
  await noteBack(ctx, { pay, cents: amount, by: reason === 'down' ? 'fair' : 'auction', why, ok: entry.ok, error: entry.error || '' }); // (the list of the sales)
  if (entry.ok) await noteRefund(ctx.store, { cents: amount }, ctx.now()).catch(() => {}); // (the figures: what the shop earned)
  await tellOwnerRefund(ctx, { cents: amount, place: place || placeIn(why), reason, ok: entry.ok, error: entry.error || '', uncredited: entry.uncredited || '' });
  return entry.ok;
}

/** Has this payment been counted already? (Stripe may say the same thing twice.) The last few hundred are remembered. */
/** What a place is called in a sentence: "the board of Mostly Up", "gondola 3 of the big wheel"… */
const placeOf = (sold) => (sold.label ? `the board of ${sold.label}` : sold.name.replace(/^Atomic Oasis — /, ''));
// (what the whole fair is told when a new sponsor's panel goes up: its name, the place — and due praise)
const CHEERS = [
  (n, p) => `${n} now sponsors ${p}! Praise be to the gods of the Atomic Oasis: the fair stays free.`,
  (n, p) => `Rejoice! ${n} is the new sponsor of ${p}. The gods of the nuclear oasis are pleased — and so is the electricity bill.`,
  (n, p) => `Glory to the gods of the Atomic Oasis! ${n} has just sponsored ${p}. Go and thank them: the fair stays free.`,
];

/**
 * A word of thanks, by e-mail, to whoever has just sponsored something — where the host sends e-mail and an
 * address is known: the one of their account or, failing that, the one they gave at the payment (used for
 * this message and kept nowhere). Once per payment (the caller sees to it).
 */
async function thankSponsor(ctx, o, site, sold) {
  if (!ctx.mail) return;
  const acct = await accountOf(ctx.store, o.metadata?.device);
  const to = acct?.email || cleanEmail(o.customer_details?.email || o.customer_email || '');
  if (to) mailLater(ctx, { to, ...sponsorMail(site || '', acct?.name || '', { place: placeOf(sold), cents: Number.isInteger(o.amount_total) ? o.amount_total : 0, monthly: !!sold.monthly, auction: !!sold.auction, plaque: !!sold.plaque, wall: !!sold.wall, life: !!sold.life }) });
}

/**
 * Stripe says a payment page was completed and paid — by itself (the webhook), or asked as the buyer comes
 * back (/api/checkout/confirm): what was bought is given; the first time it is said, the sale is counted, the
 * buyer thanked. Safe to call twice. → was it given? (The fair is told of a new sponsor when its panel goes up:
 * see /api/sponsor.)
 */
async function completed(ctx, cfg, o, site) {
  const now = ctx.now();
  // (the figures: what came in, once — a bid that comes too late is given back at once, and counted as given back)
  // (bought for good — a gondola, a room —: the payment page was asked for with `life`, and carries it; one opened
  // before everything of the kind was sold that way does not: it is the month it was)
  const named = describe(o.metadata?.item), sold = named && o.metadata?.life ? forLife(named) : named, fresh = sold ? await firstTime(ctx, o.id) : false; // (fresh: it is said for the first time)
  if (!sold) return false;
  if (fresh) await noteSale(ctx.store, { cents: Number.isInteger(o.amount_total) ? o.amount_total : 0, pass: sold.kind === 'pass' }, now).catch(() => {});
  const sale = await noteSold(ctx, cfg, o); // (the list of the sales: written before anything is given — a bid come too late is given back at once)
  const got = sold.auction ? await takeBid(ctx, cfg, o.metadata.item, o.metadata?.device, o.amount_total, o.payment_intent, site)
    : await grant(ctx, o.metadata?.item, o.metadata?.device, o.subscription, o.customer, o.metadata?.account, sold.life ? (Number.isInteger(o.amount_total) && o.amount_total > 0 ? o.amount_total : sold.amount) : 0, o.payment_intent);
  if (fresh && !got && !sold.auction) await noteLost(ctx, sale); // (paid, and not given: the owner gives it back from that list)
  if (got && fresh && sold.kind === 'pass') await thankForPass(ctx, o, site);
  // (a sky village: its gate as its buyer chose, and a word of its own to them, in the place of the thanks — villages.js)
  if (got && fresh && sold.item.startsWith('village:')) await villageBought(ctx, o, site).catch((err) => console.error('[shop] a village bought', String(err?.message || err).slice(0, 160)));
  else if (got && fresh && sold.kind === 'slot') await thankSponsor(ctx, o, site, sold).catch(() => {});
  // (the owner is told too — and of a place paid for that could not be given, somebody having it already, which is for
  // the owner to sort out; a bid that came too late is given back by itself)
  if (fresh && sold.kind === 'slot' && (got || !sold.auction)) await tellOwner(ctx, o, sold, !got).catch(() => {});
  return got;
}

/**
 * The owner is told of a new sponsor (or a plaque bought), by e-mail — at the address they gave in the back office
 * (/api/notify), where the host sends e-mail. Once per payment (the caller sees to it). Nothing of the buyer's address.
 * `lost`: paid for, but not given (somebody had the place already). The links of the message go to the site the owner
 * saved the address from — never to the one a buyer's request says it is.
 */
async function tellOwner(ctx, o, sold, lost = false) {
  const kept = ctx.mail ? (await ctx.store.get('notify')) || {} : {}, to = cleanEmail(kept.email || '');
  if (!to) return;
  const acct = await accountOf(ctx.store, o.metadata?.device);
  mailLater(ctx, { to, ...ownerSaleMail(kept.site || '', { place: placeOf(sold), cents: Number.isInteger(o.amount_total) ? o.amount_total : 0, monthly: !!sold.monthly, auction: !!sold.auction, plaque: !!sold.plaque, life: !!sold.life, account: acct?.name || '', lost }) });
}

/**
 * GET | POST /api/notify — the owner alone: the address the owner is told of new sponsors at → { email, mail (can
 * this server send e-mail at all) }. POST { email } keeps it ('' forgets it); POST { test: true } sends a test to it.
 */
export async function notifyRoute(req, ctx) {
  if (req.path !== '/api/notify') return null;
  if (!req.owner) return out(403, { error: 'Only the owner.' });
  const kept = cleanEmail((await ctx.store.get('notify'))?.email || '');
  if (req.method === 'POST') {
    const b = req.body || {};
    if (b.test === true) {
      if (!ctx.mail) return out(501, { error: 'This server sends no e-mail.' });
      if (!kept) return out(400, { error: 'No address to send it to.' });
      try { await ctx.mail({ to: kept, ...ownerSaleMail(req.site || '', { test: true }) }); } catch (err) { return out(502, { error: `It could not be sent: ${String(err?.message || err).slice(0, 120)}` }); }
      return out(200, { ok: true, sent: true, email: kept, mail: true });
    }
    const email = b.email ? cleanEmail(b.email) : '';
    if (b.email && !email) return out(400, { error: 'That does not look like an e-mail address.' });
    await ctx.store.put('notify', { email, site: req.site || '' }); // (the owner's own request: the site the links of the messages go to)
    return out(200, { ok: true, email, mail: !!ctx.mail });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD, POST' });
  return out(200, { email: kept, mail: !!ctx.mail });
}

async function firstTime(ctx, id) {
  if (typeof id !== 'string' || !id) return true;
  const seen = (await ctx.store.get('sales:seen')) || [];
  if (seen.includes(id)) return false;
  await ctx.store.put('sales:seen', [...seen, id].slice(-300));
  return true;
}

/** The five places of a big attraction a place belongs to ('board:sky-3' → 'board:sky' … 'board:sky-5'), or null. */
const fiveOf = (item) => {
  const m = /^board:([a-z]+)(?:-[2-9])?$/.exec(item || '');
  return m && MAJOR_BOARDS.includes(m[1]) ? Array.from({ length: BOARD_PLACES }, (_, i) => (i ? `board:${m[1]}-${i + 1}` : `board:${m[1]}`)) : null;
};
/**
 * Which of the five places of a big attraction has the big panel over its board of scores, as the game shows it
 * (main.js, rotor.show): of those whose panel is up for everybody to see, the one that went for the most — its bid,
 * or what was said to be paid for one filled in by hand —, the first of the five when two are equal. A place paid for
 * whose panel is not filled in yet is not on it. → [id, { by, pay, amount }], or null.
 */
async function topOf(ctx, slots, five) {
  if (!five) return null;
  const hidden = await hiddenBy(ctx);
  let best = null, most = -1;
  for (const id of five) {
    const s = slots[id], amount = s ? s.bid || s.paid || 0 : 0;
    if (s?.state === 'live' && amount > most && !(await hidden(s))) { most = amount; best = [id, { by: s.by, pay: s.pay || '', amount }]; }
  }
  return best;
}

/**
 * A big attraction, after a change of its places (`slots`, as they are now; `was`: topOf before it): has the place
 * that had the big panel lost it to another of the five? → what its holder is to be told, or null. Not when that
 * place itself changed hands or was let go (its holder was told already: outbid, taken down), nor when the big panel
 * goes to another place of theirs, nor for a place filled in by hand (nobody paid for it here).
 */
async function lostTop(ctx, five, was, slots) {
  if (!five || !was?.[1].pay) return null;
  const now = await topOf(ctx, slots, five), s = slots[was[0]];
  if (!now || now[0] === was[0] || s?.by !== was[1].by || s.pay !== was[1].pay || (await sameOwner(ctx.store, was[1].by, now[1].by))) return null;
  // (tie: as much, but the other place comes first of the five; first: theirs comes first, and as much would do)
  return { device: was[1].by, pay: was[1].pay, game: describe(five[0])?.label || '', cents: now[1].amount, tie: now[1].amount === was[1].amount, first: five.indexOf(was[0]) < five.indexOf(now[0]) }; // (the game: "Mostly Up", not one of its places)
}
/** …and it is told: in the game, at their next visit, and by e-mail. They keep their place on the board of the five. */
async function tellLostTop(ctx, cfg, lost) {
  if (!lost) return;
  await leaveNote(ctx, lost.device, `Another sponsor of ${lost.game} ${lost.tie ? 'put in as much as you, and their place comes first among the five' : 'put in more than you'}: the big panel over its board shows them now. You keep your place among the five, on the board beside it.`);
  tellSponsor(ctx, cfg, { device: lost.device, pay: lost.pay, kind: 'top', place: lost.game, cents: lost.cents, tie: lost.tie, first: lost.first });
}
/** What the one whose payment Stripe would not give back reads at their next visit (it waits among the refunds). */
const NOT_GIVEN = 'Stripe could not refund your payment automatically — it is on the fair\'s list of refunds to settle';

/**
 * A bid has been paid for an auctioned place: the highest takes it, the other is refunded. `pay`: the payment
 * (so that it can be given back one day), `amount`: what Stripe says was paid, in cents. Safe to call twice — Stripe
 * says it by itself (the webhook), and it is asked as the buyer comes back: what is done is done once. Whoever loses
 * something by it is told, by e-mail too: the one outbid; the one whose bid came too late; at a big attraction, the
 * one whose place no longer has the big panel over the board of scores (lostTop). `site`: the address of the game, for
 * the links of the e-mail to the one whose bid came too late (the one the owner saved theirs from comes first).
 */
export async function takeBid(ctx, cfg, item, device, amount, pay, site = '') {
  const what = describe(item);
  if (!what?.auction || !DEVICE.test(device || '') || !Number.isInteger(amount) || amount <= 0 || typeof pay !== 'string' || !pay) return false;
  const slots = await slotsOf(ctx), cur = slots[item], place = placeOf(what);
  if (cur && cur.pay === pay) return true; // (Stripe said it twice)
  // (…or said it again of a bid that is no longer there — outbid since, taken down — or that came too late: it is
  // among the refunds, given back or kept. What was done the first time is not done again, and a place taken down
  // does not come back. Only read here: between reading the place and writing it nothing may wait on a write — on
  // Node the place is the one in memory, and another bid would read it as it was)
  if (((await ctx.store.get('refunds')) || []).some((e) => e.pay === pay)) return false;
  if (cur && amount <= (cur.bid || 0)) {
    // somebody paid more while this one was at the payment page: it is given back at once — once, though it be said
    // twice at the same moment (by Stripe, and as the buyer comes back: the refund is written down only once Stripe
    // has answered)
    if (!(await firstTime(ctx, `late:${pay}`))) return false;
    const back = await refund(ctx, cfg, pay, amount, `too late for ${item}`, { place, reason: 'late', by: device });
    await leaveNote(ctx, device, `Somebody bid more for ${what.label} just before you: ${back ? 'your payment has been refunded' : NOT_GIVEN}.`);
    tellSponsor(ctx, cfg, { device, pay, site, kind: 'late', place, cents: amount, refunded: back });
    return false;
  }
  // (who raises their own bid keeps what they show, and its clicks; a newcomer starts from an empty panel, and from no
  // clicks — unless the place was theirs before: what it had then comes back to them)
  const again = !!cur && (await sameOwner(ctx.store, cur.by, device)), kept = again ? null : await clicksBack(ctx, item, device);
  const five = fiveOf(item), wasTop = await topOf(ctx, slots, five);
  slots[item] = again ? { ...cur, by: device, bid: amount, pay, at: ctx.now() } : { by: device, sub: null, at: ctx.now(), state: 'paid', logo: 0, bid: amount, pay, ...(kept && { clicks: kept.n }) };
  await ctx.store.put('slots', slots);
  if (!again) await keepClicks(ctx, item, kept, cur); // (…and those of the one outbid are set aside for them, should they come back)
  if (cur && !again) {
    await ctx.store.delete(`logo:${item}`);
    await ctx.store.delete(`logo:${item}:draft`);
  }
  // (a big attraction: whether the big panel moved — a bid raised on a panel that is up; a newcomer's place is on it
  // once its panel is filled in: /api/sponsor —, looked at now, before anything else can change the places)
  const lost = await lostTop(ctx, five, wasTop, slots);
  // (the rooms are told once the pictures of the one outbid are gone — the newcomer's own picture, sent at once, must
  // not be deleted after it: on the Worker another request may run while this one waits on the network — and once
  // what the one outbid is to read at their next visit is written down: whether Stripe gave their payment back)
  const back = cur?.pay ? await refund(ctx, cfg, cur.pay, cur.bid || 0, `outbid on ${item}`, { place, reason: again ? 'raised' : 'outbid', by: cur.by }) : false;
  if (cur && !again) await leaveNote(ctx, cur.by, `You were outbid on ${what.label}: ${!cur.pay ? 'the panel has a new sponsor' : back ? 'your payment has been refunded in full' : NOT_GIVEN}.`);
  await tellRooms(ctx);
  if (cur?.pay && !again) tellSponsor(ctx, cfg, { device: cur.by, pay: cur.pay, kind: 'outbid', place, cents: cur.bid || 0, refunded: back });
  await tellLostTop(ctx, cfg, lost);
  return true;
}

/** What the holder of a place asked to show is shown: its words, its link, its picture (and the picture of its site, a sky village's). */
async function publish(ctx, slots, id) {
  const s = slots[id];
  if (!s?.draft) return;
  if (s.draft.logo > 0) { await ctx.store.put(`logo:${id}`, await ctx.store.get(`logo:${id}:draft`)); s.logo = s.draft.logo; }
  else if (s.draft.logo === 0) { await ctx.store.delete(`logo:${id}`); s.logo = 0; }
  if (s.draft.screen > 0) { await ctx.store.put(`screen:${id}`, await ctx.store.get(`screen:${id}:draft`)); s.screen = s.draft.screen; await ctx.store.delete(`screen:${id}:draft`); }
  else if (s.draft.screen === 0) { await ctx.store.delete(`screen:${id}`); delete s.screen; } // (let go of: its computer shows the page the fair draws)
  Object.assign(s, { state: 'live', title: s.draft.title, subtitle: s.draft.subtitle, url: s.draft.url });
  await ctx.store.delete(`logo:${id}:draft`);
  s.draft = null;
}

async function release(ctx, slots, id) {
  const gone = slots[id];
  delete slots[id];
  await ctx.store.put('slots', slots);
  await ctx.store.delete(`logo:${id}`);
  await ctx.store.delete(`logo:${id}:draft`);
  if (id.startsWith('village:')) { await ctx.store.delete(`screen:${id}`); await ctx.store.delete(`screen:${id}:draft`); }
  await keepClicks(ctx, id, null, gone); // (its clicks, set aside for whoever let it go: see keepClicks)
  await tellRooms(ctx); // (after the pictures are gone: see takeBid)
}

/** Answers the paths above; returns nothing for any other path. */
export async function shopRoute(req, ctx) {
  const { method, path, query, body } = req, now = ctx.now(), cfg = ctx.stripe || { mode: null };
  const limited = (name) => !allowed(ctx.limiter, name, req.client, now);
  const busy = out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
  const reading = method === 'GET' || method === 'HEAD';

  if (path === '/api/shop') {
    if (!reading) return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    const device = query.get('device') || '', mine = DEVICE.test(device), slots = await slotsOf(ctx), view = {}, me = mine ? await selves(ctx, device) : new Set(), hidden = await hiddenBy(ctx);
    for (const [id, s] of Object.entries(slots)) {
      // (what somebody kept out in silence had put up is shown to them alone)
      view[id] = s.state === 'live' && (me.has(s.by) || !(await hidden(s))) ? { state: 'live', ...shown(id, s) } : { state: 'taken' };
      if (describe(id)?.auction) Object.assign(view[id], { bid: s.bid || 0, next: nextBid(s.bid || 0) }); // (what it went for, what beats it)
      if (view[id].state === 'live') { const pays = paysOf(id, s, now); if (pays) view[id].pays = pays; } // (what its sponsor pays: with what they show, never without)
      if (mine && me.has(s.by)) Object.assign(view[id], { mine: true, paid: true, draft: draftOf(id, s), ...(s.sub && s.customer && { manage: true }), ...(s.life && { life: true }) }); // (manage: held by the month — its subscription can be looked after)
    }
    // (what happened while they were away — outbid, refunded — is said once)
    let notes = [];
    if (mine) { const rec = await ctx.store.get(`own:${device}`); if (rec?.notes?.length) { notes = rec.notes; await ctx.store.put(`own:${device}`, { ...rec, notes: [] }); } }
    // the Game Pass, and the taste of the light jetpack everybody gets for a day after their first visit
    let pass = null, trial = null;
    if (mine) {
      const holder = await holderOf(ctx.store, device);
      let first = holder.first;
      // (the first time: written down — as often as a school brings new browsers from its one address; past that,
      // the day is still counted from now, and written by a later look)
      if (!first) { first = now; if (!limited('first')) await holder.save({ first }); }
      // (stopped: it goes on until `ends` — 0 when Stripe did not say —, and nothing more is charged: passStopped)
      if (passLive(holder.pass, now)) pass = { since: holder.pass.since || 0, ...(holder.pass.gift && { gift: true, until: holder.pass.until }), ...(holder.pass.customer && { managed: true }), ...(holder.pass.stopped > 0 && { stopped: true, ends: holder.pass.ends || 0 }) };
      trial = { item: TRIAL.item, until: first + TRIAL.ms };
    }
    return out(200, { mode: cfg.mode || null, prices: publicPrices(), owned: mine ? await ownedBy(ctx, device) : [], slots: view, pass, trial, now, ...(notes.length && { notes }), ...(cfg.publishable && { pk: cfg.publishable }) });
  }

  if (path === '/api/gift') {
    // the administrator gives something away: a thing to keep, or the pass for so many days
    if (!req.admin) return out(403, { error: 'Forbidden.' });
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    const device = body?.device;
    if (!DEVICE.test(device || '')) return out(400, { error: 'Nobody to give it to.' });
    if (body.pass !== undefined) {
      const days = Math.round(Number(body.pass));
      if (!(days >= 1 && days <= 3660)) return out(400, { error: 'For how many days?' });
      const holder = await holderOf(ctx.store, device);
      if (passLive(holder.pass, now) && !holder.pass.gift) return out(409, { error: 'They already pay for the pass.' });
      // (given again while a gift still runs: the days are added to what is left)
      const from = passLive(holder.pass, now) ? holder.pass.until : now;
      await holder.save({ pass: { gift: true, since: holder.pass?.since || now, until: from + days * 86_400_000 } });
      await leaveNote(ctx, device, `A gift from the fair: the ${PASS.name} for ${days} day${days === 1 ? '' : 's'}. Enjoy!`);
      return out(200, { ok: true, gave: PASS.id, days });
    }
    const it = itemOf(body.item);
    if (!it) return out(400, { error: 'Nothing of that name can be given.' });
    const fresh = await addItem(ctx.store, device, it.id, now);
    if (fresh) await leaveNote(ctx, device, `A gift from the fair: ${it.name}. Enjoy!`);
    return out(200, { ok: true, gave: it.id, fresh });
  }

  if (path === '/api/portal') {
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    if (!cfg.mode) return out(501, { error: 'The shop is not open.' });
    if (limited('portal')) return busy;
    const device = body?.device;
    if (!DEVICE.test(device || '')) return out(400, { error: 'Not a browser of the game.' });
    const holder = await holderOf(ctx.store, device);
    // (`what: 'room'`: the subscription of their room, rather than the Game Pass; `what: '<a place>'`: of a place they
    // hold by the month — a gondola, a backdrop, a village. Both are held so since before: what is sold of them now is
    // sold for good, and has no subscription)
    const mine = body.what === 'room' && (await userRoomsOn(ctx)) && holder.account ? await roomOfAccount(ctx, holder.account) : null;
    const place = typeof body.what === 'string' && body.what.includes(':') ? (await slotsOf(ctx))[body.what] : null;
    const theirs = place && place.customer && (await selves(ctx, device)).has(place.by);
    const customer = theirs ? place.customer : body.what === 'room' ? (mine?.state === 'live' && mine.customer) || '' : place ? '' : passLive(holder.pass, now) ? holder.pass.customer || '' : '';
    if (!customer) return out(404, { error: 'There is no subscription to look after.' });
    try {
      return out(200, await createPortal(cfg, customer, req.site || '', ctx.fetch || fetch));
    } catch (err) {
      console.error('[shop]', err.message);
      return out(502, { error: 'That page could not be opened. Try again in a moment.' });
    }
  }

  if (path === '/api/checkout') {
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    if (!cfg.mode) return out(501, { error: 'The shop is not open.' });
    if (limited('checkout')) return busy;
    const named = describe(body?.item), device = body?.device, none = out(400, { error: 'Nothing of that name is sold.' });
    if (!named || !DEVICE.test(device || '') || itemOf(named.item)?.retired) return none; // (what is retired is no longer sold)
    // (a sky village is only for hire once the sky is open — the owner's switch —, and while it is for hire: not one a
    // company was given in sponsors.js, nor the one dressed as an example. The administrator looks ahead with ?sky=1:
    // told why, rather than that nothing of that name is sold)
    if (named.item.startsWith('village:') && !named.forHire) return none;
    if (named.item.startsWith('village:') && (await readRelease(ctx)).release.sky !== 'open') return out(400, { error: 'The sky villages are not open yet: nothing is sold there until the switch "The sky villages" of the back office says Open.' });
    if (named.wall && !(await readRelease(ctx)).release.plaqueWall) return none; // (the wall of the companions, while its switch is off)
    // (a sponsor's place — the panel of a game, the backdrop, a gondola, a beach hut — while the owner's switch `sponsors`
    // is off: nothing of theirs is sold. A plaque for a companion and a sky village follow their own switches, above)
    if (named.kind === 'slot' && !named.plaque && !named.item.startsWith('village:') && (await readRelease(ctx)).release.sponsors === false) return out(400, { error: 'Sponsoring is closed for now.' });
    // (…and the panel of a game that waits for its switch, once that game is on: its board does not exist before)
    if (named.item.startsWith('board:')) { const sw = SCORE_BOARDS[named.game || named.item.slice(6)]?.release; if (sw && !(await readRelease(ctx)).release[sw]) return none; }
    if (named.kind === 'room' && !(await userRoomsOn(ctx))) return none; // (a room of one's own: while they are switched on)
    // What was sold by the month — the backdrop, a gondola, a beach hut, a village, a room — is sold for good only, paid
    // once (`life`, catalog.js forLife): a page that still offers it by the month (loaded before) is told to load again
    // rather than sent to a payment page with a price it did not show. The Game Pass is the one thing sold by the month.
    const good = named.kind === 'pass' ? null : forLife(named);
    if (named.monthly && good && body.life !== true) return out(409, { error: 'This is now sold once and for good: load the page again to see its price.', reload: true });
    const what = body.life === true ? good : named;
    if (!what) return none; // (for good, what has no such way: the Game Pass, a thing to own, a bid, a plaque)
    if (what.monthly && what.kind !== 'pass') return none; // (…and nothing but the pass opens a subscription)
    if (what.kind === 'own' && (await ownedBy(ctx, device)).includes(what.item)) return out(409, { error: 'You already have it.' });
    if (what.kind === 'pass') { const holder = await holderOf(ctx.store, device); if (passLive(holder.pass, now) && !holder.pass.gift) return out(409, { error: 'You already have the pass.' }); }
    let extra = {};
    if (what.kind === 'room') {
      // a room of one's own: for an account, one each
      const acct = await accountOf(ctx.store, device);
      if (!acct) return out(403, { error: 'A room takes an account: create one first (it is free).', account: true });
      if ((await roomOfAccount(ctx, acct.name))?.state === 'live') return out(409, { error: 'You already have a room.' });
      extra = { account: acct.name };
    }
    if (what.auction) {
      // an auction: the bid must beat what the place went for (and be a sum Stripe can take)
      const bid = Math.round(Number(body.bid)), least = nextBid((await slotsOf(ctx))[what.item]?.bid || 0);
      if (!Number.isFinite(bid) || bid < least) return out(409, { error: `The bid must be at least $${(least / 100).toFixed(2).replace(/\.00$/, '')}.`, next: least });
      if (bid > AUCTION.max) return out(400, { error: 'That is more than can be bid here.' });
      what.amount = bid;
      extra = { bid };
    } else if (what.kind === 'slot' && (await slotsOf(ctx))[what.item]) return out(409, { error: 'Somebody already has it.' });
    if (what.life) extra = { ...extra, life: 1 };
    // (a sky village its buyer keeps for those who have its password: its gate is shut the moment it is theirs —
    // villages.js; the password itself is sent by their page when they are back, never to Stripe)
    if (what.item.startsWith('village:') && body.private === true) extra = { ...extra, private: 1 };
    try {
      const embed = body.embed === true && !!cfg.publishable; // (the form inside the game: only where its key was given)
      // (the VAT, where the owner switched it on: a page Stripe refused with it is made without it — the owner sees
      // why in the back office; a page made with it again clears that)
      const tax = await ctx.store.get('tax');
      const session = await createCheckout(cfg, { ...what, currency: CURRENCY }, device, req.site || '', ctx.fetch || fetch, extra, embed, tax?.on ? tax : null);
      if (tax?.on && (session.untaxed || tax.refused)) {
        // (onto the record as it is now — the owner may have changed it while Stripe was being asked — and only while
        // it is still the one this page was made with)
        const cur = await ctx.store.get('tax');
        if (cur?.on && cur.code === tax.code && (session.untaxed || cur.refused)) await ctx.store.put('tax', { ...cur, refused: session.untaxed ? { at: now, error: session.untaxed } : null });
      }
      return out(200, embed ? { secret: session.secret, id: session.id } : { url: session.url });
    } catch (err) {
      console.error('[shop]', err.message);
      return out(502, { error: 'The payment page could not be opened. Try again in a moment.' });
    }
  }

  if (path === '/api/click') {
    // A visitor opens the site of a sponsor from the game — at its place, at the Trading Post, at the wall of
    // thanks: counted on the place (and so for the sponsor: the wall adds up the places of each). The same
    // address counts once every ten minutes for a place; a place that changes hands starts again from nothing for
    // its new holder — what it had is set aside for the one who left it, theirs again if they take it back (keepClicks).
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    if (limited('click')) return busy;
    const slots = await slotsOf(ctx), id = body?.slot, s = typeof id === 'string' && Object.hasOwn(slots, id) ? slots[id] : null;
    if (!s || s.state !== 'live' || !s.url) return out(404, { error: 'Nothing to count.' });
    const seen = (ctx.clicked ||= new Map()), key = `${req.client}|${id}`, last = seen.get(key) || 0;
    if (now - last >= 600_000) {
      if (seen.size > 5000) seen.clear();
      seen.set(key, now);
      s.clicks = (s.clicks || 0) + 1;
      await ctx.store.put('slots', slots);
    }
    return out(200, { ok: true, clicks: s.clicks || 0 });
  }

  if (path === '/api/checkout/confirm') {
    // The buyer is back from the payment page: Stripe is asked whether that page was paid, and what was bought
    // is given at once — without waiting for Stripe to say so by itself (and where no webhook was set at all).
    // Nothing the browser says is believed: only the session Stripe returns for the id it brings back.
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    if (!cfg.mode) return out(501, { error: 'The shop is not open.' });
    if (limited('checkout')) return busy;
    let o = null;
    try { o = await fetchCheckout(cfg, body?.session, ctx.fetch || fetch); } catch (err) { console.error('[shop]', err.message); return out(502, { error: 'Stripe could not be asked. Try again in a moment.' }); }
    if (!o) return out(404, { error: 'No such payment.' });
    const paid = o.status === 'complete' && (o.payment_status === 'paid' || o.payment_status === 'no_payment_required');
    if (!paid) return out(200, { ok: false, paid: false });
    const given = await completed(ctx, cfg, o, req.site);
    return out(200, { ok: true, paid: true, given: !!given, item: typeof o.metadata?.item === 'string' ? o.metadata.item : '' });
  }

  if (path === '/api/stripe/webhook') {
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    const event = cfg.webhook ? await verifyWebhook(cfg.webhook, req.raw, req.signature, now) : null;
    if (!event) {
      // (Stripe shows this answer under each of its deliveries — where the owner looks when they fail —: why, then)
      const why = !cfg.webhook ? 'This server has no STRIPE_WEBHOOK_SECRET: set it to the signing secret of this endpoint (Stripe: Developers, Webhooks, this destination, Signing secret).'
        : 'The signature does not match STRIPE_WEBHOOK_SECRET: it must be the signing secret of this very endpoint, of the same mode (test or live), with nothing added round it.';
      await noteHeard(ctx, now, false, why);
      return out(400, { error: `Not from Stripe. ${why}` });
    }
    await noteHeard(ctx, now, true, '', event.type);
    const o = event.data?.object || {};
    await heard(ctx, cfg, event); // (the list of the sales: a month more, an end, a refund made in Stripe itself, a dispute)
    // (paid — or, with a way of paying that takes days, a bank transfer, paid later: the page was completed unpaid,
    // and Stripe says when the money came)
    if ((event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') && (o.payment_status === 'paid' || o.payment_status === 'no_payment_required')) {
      await completed(ctx, cfg, o, req.site);
    } else if (event.type === 'customer.subscription.updated') {
      await passStopped(ctx, cfg, o, req.site); // (the Game Pass stopped — to end with the month paid for — or kept after all)
    } else if (event.type === 'invoice.paid' && o.billing_reason === 'subscription_cycle') {
      // a month more of something held by the month (where Stripe is asked to tell of these): money in, nothing new sold
      if (Number.isInteger(o.amount_paid) && o.amount_paid > 0 && (await firstTime(ctx, o.id))) await noteSale(ctx.store, { cents: o.amount_paid }, now).catch(() => {});
    } else if (event.type === 'customer.subscription.deleted') {
      // the subscription ended: the place is free again — or the Game Pass is handed back
      const slots = await slotsOf(ctx), id = Object.keys(slots).find((k) => slots[k].sub && slots[k].sub === o.id);
      if (id) await release(ctx, slots, id);
      const held = typeof o.id === 'string' ? await ctx.store.get(`sub:${o.id}`) : null;
      if (held?.room) {
        // a room of one's own: it falls asleep — nothing is lost for thirty days (urooms.js)
        if (await sleepRoom(ctx, held.room)) await leaveNote(ctx, held.device, 'Your room has fallen asleep: nobody can enter it. It is kept for thirty days — pay for it again and it wakes as it was.');
        await ctx.store.delete(`sub:${o.id}`);
      } else if (held) {
        let ended = false, told = false, customer = typeof o.customer === 'string' ? o.customer : '';
        for (const key of [held.account && `acct:${held.account}`, held.device && `own:${held.device}`]) {
          const rec = key ? await ctx.store.get(key) : null;
          if (rec?.pass && rec.pass.sub === o.id) { told ||= rec.pass.stopped > 0; customer ||= rec.pass.customer || ''; await ctx.store.put(key, { ...rec, pass: null }); ended = true; }
        }
        if (ended) await leaveNote(ctx, held.device, `Your ${PASS.name} has ended. Thank you for having held it!`);
        // (…and by e-mail — unless they were told already that it was stopped, and until when: how it ended, as Stripe
        // says — stopped at once, a new month that could not be paid, or otherwise)
        const reason = o.cancellation_details?.reason, why = reason === 'cancellation_requested' ? 'now' : reason === 'payment_failed' ? 'unpaid' : 'ended';
        if (ended && !told) tellPassStop(ctx, cfg, { device: held.device, account: held.account, customer, site: req.site, why });
        await ctx.store.delete(`sub:${o.id}`);
      }
    }
    return out(200, { received: true });
  }

  if (path === '/api/sponsor') {
    if (method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
    if (limited('sponsor')) return busy;
    const slots = await slotsOf(ctx), id = body?.slot, s = typeof id === 'string' ? slots[id] : null;
    if (!s || !(req.admin || (DEVICE.test(body.device || '') && (await selves(ctx, body.device)).has(s.by)))) return out(403, { error: 'This place is not yours.' });
    const plaque = !!describe(id)?.plaque; // (a plaque for a companion: a name, a few words, a picture — never a link)
    // (what is shown at once to everybody holds none of the words the chat hides: decency.js)
    const [nameRoom, lineRoom] = textRoom(id);
    // (its link: a site or an X @handle, no chat, no adult content, no gambling, its "?…" taken off, a shortener replaced
    // by where it leads — links.js, as the page /rules says; `req.link`: where the host found a shortener to lead. The
    // administrator's own word is held to the form of a link only)
    const link = plaque ? { url: '' } : linkOf(body.url, req.link, { bans: !req.admin });
    const draft = { title: maskWords(cleanText(body.title, nameRoom)), subtitle: maskWords(cleanText(body.subtitle, lineRoom)), url: link.url || '', logo: 0 };
    if (!draft.title) return out(400, { error: 'A name is needed.' });
    if (link.error) return out(400, { error: link.error });
    // (a sky village: a picture of the top of its site too, for the computer one finds there on arriving — the same
    // rules as a logo; looked at before anything is written. Kept until another comes — or until its holder lets go
    // of it (`screen: false`), or its site becomes another without a picture of that one: the picture of one site is
    // never shown under the address of another)
    const screen = id.startsWith('village:') && body.screen ? cleanLogo(body.screen) : null;
    if (id.startsWith('village:') && body.screen && !screen) return out(400, { error: SCREEN_REFUSED });
    if (body.logo) {
      const logo = cleanLogo(body.logo);
      if (!logo) return out(400, { error: 'The picture must be a PNG, a JPEG or a WebP of at most 90 KB.' });
      await ctx.store.put(`logo:${id}:draft`, logo);
      draft.logo = now;
    } else if (body.keepLogo && (s.draft?.logo || s.logo)) draft.logo = s.draft?.logo || -1; // (-1: the picture already shown stays)
    if (screen) { await ctx.store.put(`screen:${id}:draft`, screen); draft.screen = now; }
    else if (s.screen > 0 && (body.screen === false || hostOf(draft.url) !== hostOf(s.url))) draft.screen = 0;
    s.draft = draft;
    // A sponsor is shown at once — the owner looks afterwards, and takes down what should not be there (the
    // page /admin). A plaque for a companion waits for the fair to have looked at it.
    const first = !plaque && s.state !== 'live' && !req.admin; // (a new sponsor's panel goes up: the whole fair is told)
    // (a big attraction: a place whose panel goes up may take the big panel over the board from another of the five)
    const five = plaque ? null : fiveOf(id), wasTop = await topOf(ctx, slots, five);
    if (!plaque) await publish(ctx, slots, id);
    await ctx.store.put('slots', slots);
    const lost = await lostTop(ctx, five, wasTop, slots);
    if (!plaque) await tellRooms(ctx);
    if (first && ctx.push) { const what = describe(id); if (what) await Promise.resolve(ctx.push({ t: 'say', m: CHEERS[Math.floor(Math.random() * CHEERS.length)](draft.title, placeOf(what)) })).catch(() => {}); }
    await tellLostTop(ctx, cfg, lost);
    return out(200, { ok: true, state: plaque ? 'pending' : 'live' });
  }

  if (path === '/api/logo') {
    if (!reading) return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    // (of=screen: the picture of the site of a sky village — kept and served as its logo is)
    const id = query.get('slot') || '', draft = query.get('draft') === '1', s = (await slotsOf(ctx))[id], of = query.get('of') === 'screen' ? 'screen' : 'logo';
    if (!s || (draft ? !(req.admin || (await selves(ctx, query.get('device') || '')).has(s.by)) : s.state !== 'live')) return out(404, { error: 'Not found.' });
    const logo = await ctx.store.get(draft ? `${of}:${id}:draft` : `${of}:${id}`);
    if (!logo || !/^image\/(png|jpeg|webp)$/.test(logo.type)) return out(404, { error: 'Not found.' });
    return {
      status: 200, bytes: bytesOf(logo.data),
      headers: {
        'Content-Type': logo.type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox",
        'Content-Disposition': `inline; filename="${of}"`, 'Cross-Origin-Resource-Policy': 'same-origin', 'Cache-Control': draft ? 'no-store' : 'public, max-age=600',
      },
    };
  }

  if (path === '/api/tax') {
    // the VAT on each sale, the owner's switch (stripe.js, taxed): off until Stripe Tax is set up in Stripe itself
    if (!req.owner) return out(403, { error: 'Only the owner.' });
    const kept = (await ctx.store.get('tax')) || { on: false, code: '' };
    if (method === 'POST') {
      const code = typeof body?.code === 'string' ? body.code.trim() : '';
      if (code && !/^txcd_\d{8}$/.test(code)) return out(400, { error: 'A tax code looks like txcd_10000000 (or leave it empty).' });
      const tax = { on: body?.on === true, code, refused: null };
      await ctx.store.put('tax', tax);
      return out(200, { ...tax, stripe: !!cfg.mode });
    }
    if (!reading) return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD, POST' });
    return out(200, { on: !!kept.on, code: kept.code || '', refused: kept.refused || null, stripe: !!cfg.mode });
  }

  if (path === '/api/invoices') {
    // the invoices Stripe made of what a place was paid with — to look at, and to send again to who paid (the owner)
    if (!req.owner) return out(403, { error: 'Only the owner.' });
    if (!cfg.mode) return out(501, { error: 'The shop is not open.' });
    if (method === 'POST' && !/^in_[A-Za-z0-9_]{4,250}$/.test(typeof body?.send === 'string' ? body.send : '')) return out(400, { error: 'No such invoice.' });
    try {
      if (method === 'POST') return out(200, { ok: true, sent: await sendInvoice(cfg, body.send, ctx.fetch || fetch) });
      if (!reading) return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD, POST' });
      const s = (await slotsOf(ctx))[query.get('slot') || ''];
      if (!s) return out(404, { error: 'No such place.' });
      return out(200, { invoices: await findInvoices(cfg, { pay: s.pay || '', sub: s.sub || '', customer: s.customer || '' }, ctx.fetch || fetch) });
    } catch (err) {
      console.error('[shop] invoices', String(err.message || err).slice(0, 160));
      return out(502, { error: String(err.message || err).slice(0, 160) });
    }
  }

  if (path === '/api/sponsors') {
    if (!req.admin) return out(403, { error: 'Forbidden.' });
    const slots = await slotsOf(ctx);
    let taken = null; // (what was taken down by this very request, if anything: { removed, refunded, stopped })
    if (method === 'POST' && typeof body?.refund === 'string') {
      // the owner gives back what was kept when something was taken down (or what Stripe had refused to give back)
      if (!req.owner) return out(403, { error: 'Only the owner gives money back.' });
      const done = await refundLater(ctx, cfg, body.refund, req.site || '');
      if (done === null) return out(404, { error: 'No such payment waits to be given back.' });
      taken = { refunded: done };
    } else if (method === 'POST') {
      const id = body?.slot;
      if (typeof id !== 'string' || !describe(id) || describe(id).kind !== 'slot') return out(400, { error: 'No such place.' });
      const five = fiveOf(id), wasTop = await topOf(ctx, slots, five); // (a big attraction: whether the big panel moves — a place filled in by hand, said to have been paid more)
      if (body.set) {
        // the administrator fills a place by hand (a sponsor who paid some other way) — or changes what a sponsor
        // shows (the back office: `was`, the place as it was when the administrator opened it — what they changed)
        const title = cleanText(body.set.title, textRoom(id)[0]);
        if (!title) return out(400, { error: 'A name is needed.' });
        // (the administrator's word: the link is put in its form — an X @handle is its profile, a "?…" is taken off, a
        // shortener is replaced by where it leads —, and is not held to the lists of links.js)
        const link = describe(id).plaque ? { url: '' } : linkOf(typeof body.set.url === 'string' ? body.set.url : '', req.link, { bans: false });
        if (link.error) return out(400, { error: link.error });
        const url = link.url;
        // (a sky village — the one dressed as an example too —: the picture of its site, for its computer)
        const screen = id.startsWith('village:') && body.set.screen ? cleanLogo(body.set.screen) : null;
        if (id.startsWith('village:') && body.set.screen && !screen) return out(400, { error: SCREEN_REFUSED });
        const was = body.was && typeof body.was === 'object' ? body.was : null, cur = slots[id], siteWas = hostOf(cur?.url);
        if (was) {
          // (an edit is of the place as it was: if it changed hands, was let go, or its sponsor changed it meanwhile, nothing is written)
          if (!cur) return out(409, { error: 'This place has been let go since you opened it: nothing was changed.' });
          const same = (a, b) => String(a ?? '') === String(b ?? '');
          if (!same(cur.by, was.by) || cur.at !== was.at || !same(cur.title, was.title) || !same(cur.subtitle, was.subtitle) || !same(cur.url, was.url) || (was.logo !== undefined && !same(shown(id, cur).logo, was.logo))) return out(409, { error: 'This place has changed since you opened it: look at it again, then change it.' });
        }
        const s = (slots[id] ||= { by: 'admin', sub: null, at: now, logo: 0 });
        Object.assign(s, { state: 'live', title, subtitle: cleanText(body.set.subtitle, textRoom(id)[1]), url, ...(!was && { draft: null }) }); // (an edit leaves what awaits approval as it is)
        if (body.set.bg !== undefined) s.bg = cleanColor(body.set.bg); // (the colour behind it: the administrator's choice, never the sponsor's)
        // (what a sponsor who paid some other way has paid, for the wall of thanks: the administrator's word)
        if (body.set.paid !== undefined) { const paid = Math.round(Number(body.set.paid)); if (paid > 0 && paid <= 100_000_000) s.paid = paid; else delete s.paid; }
        if (body.set.logo) {
          const logo = cleanLogo(body.set.logo);
          if (!logo) return out(400, { error: 'The picture must be a PNG, a JPEG or a WebP of at most 90 KB.' });
          await ctx.store.put(`logo:${id}`, logo);
          s.logo = now;
        }
        if (screen) { await ctx.store.put(`screen:${id}`, screen); s.screen = now; }
        // (taken off by the administrator — `screen: false` —, or its site is another now and no picture of that one came)
        else if (s.screen > 0 && (body.set.screen === false || hostOf(url) !== siteWas)) { await ctx.store.delete(`screen:${id}`); delete s.screen; }
      } else {
        const s = slots[id];
        if (!s || !s.draft) return out(404, { error: 'Nothing awaits approval there.' });
        if (body.approve) await publish(ctx, slots, id);
        else { await ctx.store.delete(`logo:${id}:draft`); if (s.draft.screen > 0) await ctx.store.delete(`screen:${id}:draft`); s.draft = null; }
      }
      await ctx.store.put('slots', slots);
      const lost = await lostTop(ctx, five, wasTop, slots);
      await tellRooms(ctx);
      await tellLostTop(ctx, cfg, lost);
    } else if (method === 'DELETE') {
      const id = query.get('slot') || '';
      if (!slots[id]) return out(404, { error: 'No such place.' });
      // The administrator takes a sponsor down. Nothing is given back by itself: the money is kept unless the
      // owner says otherwise — `refund=1`: a bid, or a place bought for good, is given back in full, and of a place
      // paid by the month the month that is running. A place paid by the month stops being paid from now on in any
      // case. A payment that was kept is written down with the refunds: the owner can still give it back later.
      const gone = slots[id], back = query.get('refund') === '1', where = describe(id) ? placeOf(describe(id)) : id; // (where: in words — a place no longer sold keeps its name)
      if (back && !req.owner) return out(403, { error: 'Only the owner gives money back.' });
      let refunded = false, stopped = false, unstopped = '', uncredited = '';
      const once = gone.bid || gone.paid || 0; // (what was paid once: a bid, or a place bought for good)
      if (gone.pay && back) refunded = await refund(ctx, cfg, gone.pay, once, `removed from ${id}`, { place: where, reason: 'down', by: gone.by });
      else if (gone.pay) await ctx.store.put('refunds', [...((await ctx.store.get('refunds')) || []), { pay: gone.pay, amount: once, at: now, why: `taken down from ${id}`, ok: false, kept: true, by: gone.by }].slice(-100));
      if (gone.sub) {
        // (unstopped: why Stripe would not stop what is paid by the month — the owner must, in Stripe itself)
        if (!cfg.key) unstopped = 'Stripe is not set up on this server';
        else try { const done = await endSubscription(cfg, gone.sub, back, ctx.fetch || fetch); stopped = true; refunded = refunded || done.refunded; uncredited = done.uncredited || ''; } catch (err) { unstopped = String(err.message || err).slice(0, 160); console.error('[shop] subscription', unstopped); }
      }
      if (gone.sub && stopped && refunded) await noteBack(ctx, { sub: gone.sub, cents: describe(id)?.amount || 0, by: 'fair', why: `removed from ${id}` }); // (the list of the sales: the month given back)
      const what = describe(id)?.plaque ? 'plaque' : 'panel';
      await leaveNote(ctx, gone.by, gone.pay && refunded ? `The fair took your ${what} down: your payment has been refunded in full.`
        : stopped ? `The fair took your ${what} down: ${refunded ? 'the month you paid has been refunded, and ' : ''}nothing more will be charged for it.` : `The fair took your ${what} down.`);
      await release(ctx, slots, id);
      taken = { removed: id, refunded, stopped };
      // (told by e-mail too — where an address is known: "nothing more will be charged" only when Stripe has stopped it —;
      // and the owner, of the month given back of a place paid by the month — a bid given back has told them already,
      // in refund() —, or of a subscription Stripe would not stop: it may go on being charged)
      // (the links: the owner's own request is trusted with the address of the site, another administrator's is not)
      if (gone.by !== 'admin') tellSponsor(ctx, cfg, { device: gone.by, pay: gone.pay || '', customer: gone.customer || '', site: req.owner ? req.site || '' : '', kind: 'down', place: where, cents: gone.pay ? once : 0, refunded, monthly: !!gone.sub && stopped, plaque: what === 'plaque' });
      if (gone.sub && (back || !stopped)) await tellOwnerRefund(ctx, { cents: describe(id)?.amount || 0, place: where, reason: 'down', monthly: true, ok: refunded, asked: back, unstopped: !stopped, uncredited, error: !stopped ? unstopped : refunded ? '' : 'Stripe gave nothing back for the month that was running' });
    } else if (!reading) return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD, POST, DELETE' });
    return out(200, {
      ...taken,
      // (the money given back — and what was kept, or could not be given back: `kept`, `ok: false`)
      refunds: ((await ctx.store.get('refunds')) || []).slice(-30).reverse().map(({ by, ...r }) => r),
      // (pay: a payment the shop can give back — a bid, a place bought for good —; life: bought for good)
      slots: Object.fromEntries(Object.entries(slots).map(([id, s]) => [id, { state: s.state, by: s.by, sub: !!s.sub, at: s.at, ...(s.bid && { bid: s.bid }), ...(s.paid && { paid: s.paid }), ...(s.pay && { pay: true }), ...(s.life && { life: true }), ...(brought(id, s, now) && { pays: brought(id, s, now) }), ...shown(id, s), draft: draftOf(id, s) }])),
    });
  }
  return null;
}
