// The small HTTP API of the game, shared by the Node server and the Cloudflare Worker: who may ask, how often,
// and what a request looks like once read. The routes themselves are in routes.js (with scores.js) and npc.js.
import { originAllowed } from './protocol.js';

export const BODY_MAX = 4096; // bytes of JSON a POST may carry
/** …except these two: what a sponsor sends (a picture with it) and what Stripe sends. */
export const BIG_BODY = { '/api/sponsor': 180_000, '/api/sponsors': 180_000, '/api/stripe/webhook': 262_144, '/api/scores': 400_000 }; // (a score comes with the log of its game)
export const bodyMax = (path) => BIG_BODY[path] || BODY_MAX;
// (…and the owner's own words for a whole e-mail, as they are typed in the back office: mails.js)
BIG_BODY['/api/mails'] = 48_000;

/** Counts what each client does: allow(key, max, windowMs) is true while `key` stays under `max` per window. */
export class Limiter {
  constructor() { this.hits = new Map(); this.swept = 0; }

  allow(key, max, windowMs, now = Date.now()) {
    if (now - this.swept > 60_000) {
      this.swept = now;
      for (const [k, h] of this.hits) if (now - h.since > h.window) this.hits.delete(k);
    }
    let h = this.hits.get(key);
    if (!h || now - h.since > windowMs) this.hits.set(key, (h = { since: now, count: 0, window: windowMs }));
    return ++h.count <= max;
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
  account: [[10, 60_000], [40, 3600_000]], // a name and a password tried (creating, signing in, a new password)
  names: [[60, 60_000], [900, 3600_000]], // is that name free? (asked as it is typed, on the card of the account)
  enter: [[20, 60_000], [240, 3600_000]], // the door of a room a player made: a ticket asked for (a password tried)
  myroom: [[20, 60_000], [120, 3600_000]], // …and its owner changing something about it
  npc: [[10, 60_000], [120, 3600_000]],
  npcDay: [3000, 24 * 3600_000], // everyone together: a ceiling on what the key can spend in a day
};

export function allowed(limiter, route, client, now) {
  // (every window is counted, even when an earlier one already says no)
  return LIMITS[route].map(([max, window]) => limiter.allow(`${route}:${window}:${client}`, max, window, now)).every(Boolean);
}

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
