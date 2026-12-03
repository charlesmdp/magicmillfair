// The small HTTP API of the game, shared by the Node server and the Cloudflare Worker: who may ask, how often,
// and what a request looks like once read. The routes themselves are in routes.js (with scores.js) and npc.js.
import { originAllowed } from './protocol.js';

export const BODY_MAX = 4096; // bytes of JSON a POST may carry
/**
 * …except these two: what a sponsor sends (a picture with it — two for a sky village: its logo and the picture of its
 * site, each under 90 KB, 120,000 letters once written in base64) and what Stripe sends.
 */
export const BIG_BODY = { '/api/sponsor': 250_000, '/api/sponsors': 250_000, '/api/stripe/webhook': 262_144, '/api/scores': 400_000 }; // (a score comes with the log of its game)
export const bodyMax = (path) => BIG_BODY[path] || BODY_MAX;
// (…and the owner's own words for a whole e-mail, as they are typed in the back office: mails.js)
BIG_BODY['/api/mails'] = 48_000;

/** How many counts the limiter keeps in memory at the most (about 430 bytes each: some 21 MB). */
export const COUNTS = 50_000;

/**
 * Counts what each client does: allow(key, max, windowMs) is true while `key` stays under `max` per window — and only
 * what is let through is counted: a request turned away uses up nothing (whoever is told to wait, waits, and gets
 * in). room() asks without counting, hit() counts. The counts are kept in memory, `most` of them at the most: when
 * more come (somebody going through a great many addresses), those whose window is over go first, then the oldest.
 */
export class Limiter {
  constructor(most = COUNTS) { this.hits = new Map(); this.swept = 0; this.most = most; }

  /** Would one more of `key` stay under `max` in its window? Counts nothing. */
  room(key, max, windowMs, now = Date.now()) {
    const h = this.hits.get(key);
    return !h || now - h.since > windowMs || h.count < max;
  }

  /** One more of `key`, counted in its window. */
  hit(key, windowMs, now = Date.now()) {
    if (now - this.swept > 60_000) { this.swept = now; this.sweep(now); }
    let h = this.hits.get(key);
    if (!h || now - h.since > windowMs) {
      // (a window that begins again goes to the end of the list: the list stays in the order its windows began)
      this.hits.delete(key);
      if (this.hits.size >= this.most) this.thin(now);
      this.hits.set(key, (h = { since: now, count: 0, window: windowMs }));
    }
    h.count++;
  }

  allow(key, max, windowMs, now = Date.now()) {
    if (!this.room(key, max, windowMs, now)) return false;
    this.hit(key, windowMs, now);
    return true;
  }

  /** The counts whose window is over are forgotten. */
  sweep(now) { for (const [k, h] of this.hits) if (now - h.since > h.window) this.hits.delete(k); }

  // (too many counts: those that are over go, then the oldest — down to nine tenths of the most, so that this is
  // not done again at each new one)
  thin(now) {
    this.sweep(now);
    const keep = Math.floor(this.most * 0.9);
    for (const k of this.hits.keys()) { if (this.hits.size <= keep) break; this.hits.delete(k); }
  }
}

/**
 * How often one address may do what (per route). The scores, the notes of their runs, the claims of a guest's
 * scores and the visits are counted twice (routes.js): for the browser that sends them, under `<route>/browser`
 * (a page that names none counts as one browser for its address), then for the address — far more widely: a
 * class of thirty on its school's one address, each with a game a minute, all gets through.
 */
export const LIMITS = {
  scores: [[60, 60_000], [2400, 3600_000]], // (a class: thirty games a minute, more in a burst, for an hour)
  'scores/browser': [[8, 60_000], [90, 3600_000]], // a climb takes minutes, a game at a booth less than one
  run: [[120, 60_000], [4800, 3600_000]],
  'run/browser': [[30, 60_000], [400, 3600_000]], // a note for each start (the start plate of the climb is left often)
  claim: [[60, 60_000], [600, 3600_000]],
  'claim/browser': [[4, 60_000], [20, 3600_000]], // the scores of a guest who has just made an account, handed in at once
  visit: [[60, 60_000], [600, 3600_000]], // (a class opens the game in the same minute)
  'visit/browser': [[10, 60_000], [60, 3600_000]],
  door: [[120, 60_000], [2400, 3600_000]], // which room: asked when a page opens, changes room or is turned away (a school shares one address)
  checkout: [[12, 60_000], [60, 3600_000]], // a payment page asked for (a few bids in a row are not a flood)
  portal: [[6, 60_000], [30, 3600_000]], // the page where a subscription is looked after
  sponsor: [[12, 60_000], [40, 3600_000]], // what a sponsor wants shown (a picture each time)
  peek: [[6, 60_000], [30, 3600_000]], // a sponsor's own site read to fill their form in: the server goes and fetches a page (peek.js)
  peekDay: [1500, 24 * 3600_000], // …and everyone together: a ceiling on what strangers can send the server to fetch in a day
  click: [[30, 60_000], [300, 3600_000]], // a sponsor's site opened from the game: counted for the sponsor
  villageVisit: [[60, 60_000], [1200, 3600_000]], // somebody arrived in a sky village, or opened their list: counted for it (villages.js) — a class on one address included
  // the gate of a private sky village (villages.js): a ticket asked for — a team going in together from its office's one
  // address, and their pages asking again when the line drops —; a wrong password (only those count: as wrong keys,
  // spent/charge below — so that a password cannot be found by trying); its holder changing who may come
  villageGate: [[60, 60_000], [600, 3600_000]],
  villagePw: [[10, 60_000], [60, 3600_000]],
  villageSet: [[20, 60_000], [120, 3600_000]],
  // the accounts (accounts.js), as wide as a class that makes its accounts together, then signs in (a school shares one address):
  account: [[30, 60_000], [300, 3600_000]], // an account made — a name and a password, or a name and an address
  signin: [[30, 60_000], [300, 3600_000]], // a password or a code tried, a code or a link mailed, the way to Google (once for a sign-in)
  keep: [[120, 60_000], [2400, 3600_000]], // a browser that is signed in: its look kept, signing out
  names: [[60, 60_000], [900, 3600_000]], // is that name free? (asked as it is typed, on the card of the account)
  enter: [[20, 60_000], [240, 3600_000]], // the door of a room a player made: a ticket asked for (a password tried)
  myroom: [[20, 60_000], [120, 3600_000]], // …and its owner changing something about it
  npc: [[10, 60_000], [120, 3600_000]],
  npcDay: [3000, 24 * 3600_000], // everyone together: a ceiling on what the key can spend in a day
  key: [[10, 60_000], [60, 3600_000]], // a key that is nobody's, come with a request: the owner's cannot be guessed (only wrong keys count: routes.js)
  first: [[120, 60_000], [2400, 3600_000]], // the first visit of a browser written down — the start of its day with the light jetpack (shop.js)
  // the figures (stats.js): a school, sixty pupils behind one address, each saying about once a minute what they did —
  // and once more each time a tab is left
  stats: [[120, 60_000], [4800, 3600_000]],
  statsNew: [[60, 60_000], [600, 3600_000], [3000, 24 * 3600_000]], // …a browser counted for the first time: a new person in the figures
  figures: [[120, 60_000], [2400, 3600_000]], // the figures read (the page /opendata asks every half minute)
  // the weather where one is (weather.js): asked by a page every half hour or so — a school, sixty pages behind one
  // address —; the places one address makes the server ask MET Norway about (an answer already kept costs MET nothing);
  // and everyone together: a ceiling on what strangers can send the server to ask MET in a day
  weather: [[60, 60_000], [600, 3600_000]],
  weatherNew: [[6, 60_000], [30, 3600_000]],
  weatherDay: [6000, 24 * 3600_000],
};

/**
 * May `client` do that once more? Then it is counted. Every window is asked first, and what is turned away is
 * counted in none of them. `route`: a name of LIMITS — or several, which must all say yes.
 */
export function allowed(limiter, route, client, now) {
  const windows = [route].flat().flatMap((r) => LIMITS[r].map(([max, window]) => [`${r}:${window}:${client}`, max, window]));
  if (!windows.every(([key, max, window]) => limiter.room(key, max, window, now))) return false;
  for (const [key, , window] of windows) limiter.hit(key, window, now);
  return true;
}
/** Has `client` used up a window of that route? Counts nothing: what counts is said with charge() (a wrong key, say). */
export const spent = (limiter, route, client, now) => !LIMITS[route].every(([max, window]) => limiter.room(`${route}:${window}:${client}`, max, window, now));
export const charge = (limiter, route, client, now) => { for (const [, window] of LIMITS[route]) limiter.hit(`${route}:${window}:${client}`, window, now); };

/**
 * The text of a request's body (a Request of the Fetch API), read no further than it may go — or null: too long.
 * `max`: the letters it may hold (bodyMax of its path). A body that says (Content-Length) it is longer than any
 * text of `max` letters can be — three bytes a letter at the most — is not read at all; one that does not say
 * is read as it comes, and let go of beyond that; then, as ever, no more than `max` letters. So a stranger's
 * 100 MB never sits in memory, and nothing an honest page sends is refused (an owner's e-mail full of accents
 * is under 3 × max bytes).
 */
export async function readCapped(request, max = BODY_MAX) {
  const most = 3 * max, said = request.headers.get('content-length');
  if (said !== null && !(Number(said) <= most)) return null;
  if (!request.body) return '';
  const reader = request.body.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > most) { reader.cancel().catch(() => {}); return null; }
      chunks.push(value);
    }
  } catch { return null; } // (the sender went away)
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) { bytes.set(c, at); at += c.byteLength; }
  const text = new TextDecoder().decode(bytes);
  return text.length <= max ? text : null;
}

/** What a body that is too long is answered (413), on both servers. */
export const TOO_LONG = 'That is too long to be sent at once.';

/** JSON text → object, or null (too long, not JSON, not an object). */
export function parseBody(text, max = BODY_MAX) {
  if (typeof text !== 'string' || text.length > max) return null;
  try { const v = JSON.parse(text); return v && typeof v === 'object' ? v : null; } catch { return null; }
}

/** A page of another site must not post in a visitor's name (browsers always say where a POST comes from). */
export const mayPost = (origin, host, allowedOrigins) => originAllowed(origin, host, allowedOrigins);
