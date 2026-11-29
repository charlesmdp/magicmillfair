// How many people have visited each sky village — counted when somebody arrives in one (from the list of the
// villages, by the address of a village), for every village, sold or not — and how many times the list of the
// villages was looked at: both shown in that list (src/ui/VillagesView.js), for buyers to see what a village is
// seen by. The same address counts once every ten minutes for a village (and for the list), as a click on a
// sponsor's site does (shop.js: /api/click). Both hosts answer through villagesRoute() (see routes.js).
//
//   GET  /api/villages                               → { visits: { <village>: n }, list: n }   (a village nobody
//                                                       visited yet is not in `visits`)
//   POST /api/villages/visit { village } | { list: true }   → the same, once it is counted: somebody has just
//                                                       arrived in that village, or opened the list
//
// Kept: `villages:visits` → { <village>: n, '*': n (the list) } — one record for all. Nothing of who came: an
// address is only remembered in memory, for ten minutes, to count it once.
import { SPONSORS, sponsorId } from '../src/world/layout/sponsors.js';

const out = (status, body, headers = {}) => ({ status, body, headers });
const IDS = new Set(SPONSORS.map(sponsorId));
const KEY = 'villages:visits', LIST = '*'; // (no village has that name: an id is letters, digits and dashes)
const AGAIN = 600_000; // (the same address, the same village: counted again after ten minutes)

/** The counts, as they are told: { visits: { <village>: n }, list: n }. */
const told = (kept) => ({ visits: Object.fromEntries(Object.entries(kept).filter(([id, n]) => IDS.has(id) && n > 0)), list: kept[LIST] || 0 });

/** Answers the paths above; returns nothing for any other path. `limited(name)`: this address has asked too often. */
export async function villagesRoute(req, ctx, limited) {
  const { method, path, body } = req;
  if (path === '/api/villages') {
    if (method !== 'GET' && method !== 'HEAD') return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
    return out(200, told((await ctx.store.get(KEY)) || {}));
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
    return out(200, { ok: true, ...told(kept) });
  }
  return null;
}
