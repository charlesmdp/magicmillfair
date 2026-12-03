// The weather where a visitor is, for the page that switched on "The weather where you are" (src/weather/): asked
// of MET Norway — the Locationforecast of the Norwegian Meteorological Institute, which covers the whole world and
// needs no key — by the server, never by the page: MET wants to know who asks (a User-Agent that names the
// application and where to reach it, which a browser cannot set) and wants its answers kept for as long as they say.
//
//   GET /api/weather?device=<the browser's identifier>   → the weather of where the request comes from
//   GET /api/weather?device=…&lat=10&lon=20              → …of that place
//       200 { lat, lon, until, hours: [{ t, symbol, temp, wind, from, cloud, rain }…] }
//           lat, lon: the place the answer is for, rounded (the page works the course of the sun out from it);
//           until: when to ask again (ms); hours: now and the hours that follow — t (seconds), MET's symbol_code
//           ('lightrain', 'clearsky_night'…), °C, m/s, where the wind comes from (degrees), the share of the sky
//           under cloud (%), mm in the hour; `fog` (%) and `gust` (m/s) when MET gives them. `stale: true`: MET
//           could not be asked, this is what it said earlier.
//       400 not a place · 403 the browser does not hold the Game Pass (`pass: true`) ·
//       404 the place is not known (`nowhere: true`) — or the weather is not released ·
//       429 asked too often · 503 MET cannot be asked just now (out of reach, in trouble, or the day's ceiling) —
//           an administrator is also told what went wrong (`detail`: "MET answered 403"), to put it right
//
// Where: the place the host knows for the request (Cloudflare's, as near as a town: `req.place`), unless the page
// names one. Either way it is rounded to a tenth of a degree — some eleven kilometres — before anything is done
// with it: fewer places to ask MET about, and nobody's street. Nothing of it is written down or logged: an answer
// is kept in memory under its rounded place for as long as MET says it holds, with no address beside it.
//
// What a stranger can make the server ask of MET is bounded three times (LIMITS in api.js): how often one address
// asks at all, how many places it makes the server ask MET about, and how often everybody together does in a day.
// One question goes to MET for all who ask about a place together; a place MET just failed on is left alone for a
// minute. While the owner's switch `weather` is off, only the administrators are answered.
//
// It is a thing of the Game Pass: once released, who holds the pass is answered — the browser says which it is
// (`device`), and what is kept for it or for its account says whether the pass is theirs (accounts.js) —, and the
// administrators. Where nothing is sold (no payment key), everything is free, this too.
import { LIMITS } from './api.js';
import { readRelease } from './release.js';
import { holderOf, passLive } from './accounts.js';

export const WEATHER = {
  api: 'https://api.met.no', // (WEATHER_API says otherwise: the tests' stand-in for MET)
  path: '/weatherapi/locationforecast/2.0/compact',
  hours: 12, // how far ahead the page is told
  keep: 10 * 60_000, // an answer is kept at least this long, whatever MET says…
  most: 3 * 3600_000, // …and no longer than this before MET is asked again
  usual: 30 * 60_000, // (when MET does not say)
  stale: 6 * 3600_000, // what MET said earlier is still given when it cannot be asked, up to this age
  again: 60_000, // a place MET failed on is not asked about again before this
  timeout: 6000, // ms MET is waited for
  places: 2000, // answers kept in memory (about a kilobyte each)
  body: 600_000, // letters of MET's answer that are read (the compact forecast is some 30,000)
};

const out = (status, body, headers = {}) => ({ status, body, headers });
const NUMBER = /^-?\d{1,3}(\.\d{1,12})?$/;
const DEVICE = /^[A-Za-z0-9_-]{16,64}$/;
const tenth = (v) => { const r = Math.round(v * 10) / 10; return r === 0 ? 0 : r; }; // (never "-0")

/** A latitude and a longitude (numbers, or what an address or a header carries) → the place they round to ({ lat, lon }, a tenth of a degree), or null. */
export function placeOf(lat, lon) {
  const read = (v) => (typeof v === 'number' ? v : typeof v === 'string' && NUMBER.test(v) ? Number(v) : NaN);
  const a = read(lat), o = read(lon);
  if (!Number.isFinite(a) || !Number.isFinite(o) || Math.abs(a) > 90 || Math.abs(o) > 180) return null;
  return { lat: tenth(a), lon: tenth(o) };
}

/** What the host was given: { api, place } — WEATHER_API (the tests), WEATHER_PLACE ("lat,lon": where a server that cannot tell says its visitors are — development). */
export function weatherConfig(env = {}) {
  const [lat, lon] = String(env.WEATHER_PLACE || '').split(',').map((s) => s.trim());
  return { api: String(env.WEATHER_API || WEATHER.api).replace(/\/+$/, ''), place: placeOf(lat, lon) };
}

/** Who asks, as MET wants it said: the application, and the site where its maker can be reached. */
export const agentOf = (site) => `AtomicOasis/1.0${typeof site === 'string' && /^https?:\/\/[A-Za-z0-9.:[\]-]{1,120}$/.test(site) ? ` ${site}` : ''}`;

const num = (v, min, max, digits) => (typeof v === 'number' && Number.isFinite(v) ? Number(Math.min(max, Math.max(min, v)).toFixed(digits)) : undefined);

/**
 * MET's forecast → the little the page needs: the hour that is running and those that follow, `hours` of them at
 * the most. Null when there is nothing to read in it.
 */
export function reduce(body, now, hours = WEATHER.hours) {
  const series = body?.properties?.timeseries;
  if (!Array.isArray(series)) return null;
  const list = [];
  for (const s of series) {
    const t = Date.parse(s?.time), d = s?.data, i = d?.instant?.details;
    if (!Number.isFinite(t) || !i || typeof i !== 'object' || t <= now - 3600_000) continue; // (an hour that is over)
    const next = d.next_1_hours || d.next_6_hours || d.next_12_hours || {};
    const code = next.summary?.symbol_code, hour = { t: Math.round(t / 1000), symbol: typeof code === 'string' && /^[a-z_]{1,48}$/.test(code) ? code : '' };
    const more = {
      temp: num(i.air_temperature, -90, 60, 1), wind: num(i.wind_speed, 0, 120, 1), from: num(i.wind_from_direction, 0, 360, 0),
      cloud: num(i.cloud_area_fraction, 0, 100, 0), rain: num(next.details?.precipitation_amount, 0, 500, 1),
      fog: num(i.fog_area_fraction, 0, 100, 0), gust: num(i.wind_speed_of_gust, 0, 150, 1),
    };
    for (const k in more) if (more[k] !== undefined) hour[k] = more[k];
    list.push(hour);
    if (list.length >= hours) break;
  }
  return list.length ? list : null;
}

/** Asks MET about a place. `kept`: what it said before (asked "only if it changed"). → { data, until, modified } — or throws. */
async function askMet(ctx, place, kept, site) {
  const now = ctx.now(), api = ctx.weather?.api || WEATHER.api;
  const res = await (ctx.fetch || fetch)(`${api}${WEATHER.path}?lat=${place.lat}&lon=${place.lon}`, {
    headers: { 'User-Agent': agentOf(site), Accept: 'application/json', ...(kept?.modified && { 'If-Modified-Since': kept.modified }) },
    signal: AbortSignal.timeout(WEATHER.timeout),
  });
  // (how long it holds: from MET's own clock — its Expires less its Date — whatever ours says)
  const date = Date.parse(res.headers.get('date') || ''), expires = Date.parse(res.headers.get('expires') || '');
  const life = Number.isFinite(expires) ? expires - (Number.isFinite(date) ? date : now) : WEATHER.usual;
  const until = now + Math.min(WEATHER.most, Math.max(WEATHER.keep, life));
  if (res.status === 304 && kept?.data) return { data: kept.data, until, modified: kept.modified };
  if (res.status !== 200 && res.status !== 203) throw new Error(`MET answered ${res.status}`); // (203: a version of theirs that is on its way out)
  const text = await res.text();
  if (text.length > WEATHER.body) throw new Error('MET sent too much');
  const hours = reduce(JSON.parse(text), now);
  if (!hours) throw new Error('nothing to read in what MET sent');
  return { data: { lat: place.lat, lon: place.lon, hours }, until, modified: res.headers.get('last-modified') || '' };
}

/** The path above. `limited(name)`: has this address used up that limit? Returns an answer, or null for another path. */
export async function weatherRoute(req, ctx, limited) {
  if (req.path !== '/api/weather') return null;
  if (req.method !== 'GET' && req.method !== 'HEAD') return out(405, { error: 'Method not allowed.' }, { Allow: 'GET, HEAD' });
  // (not released: as if it did not exist — but for the administrators, who try it first)
  if (!req.admin && (await readRelease(ctx)).release.weather !== true) return out(404, { error: 'Not found.' });
  if (limited('weather')) return out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
  const q = req.query, named = q.has('lat') || q.has('lon'), now = ctx.now();
  // (a thing of the Game Pass, where things are sold: asked of what is kept for this browser, or for its account)
  if (!req.admin && ctx.stripe?.mode) {
    const device = q.get('device') || '', holder = DEVICE.test(device) ? await holderOf(ctx.store, device) : null;
    if (!passLive(holder?.pass, now)) return out(403, { error: 'The weather where you are comes with the Game Pass.', pass: true });
  }
  const place = named ? placeOf(q.get('lat'), q.get('lon')) : placeOf(req.place?.lat, req.place?.lon) || ctx.weather?.place || null;
  if (!place) return named ? out(400, { error: 'Not a place.' }) : out(404, { error: 'This server cannot tell where its visitors are.', nowhere: true });

  const book = (ctx.weatherBook ||= { places: new Map(), asking: new Map() }), key = `${place.lat},${place.lon}`;
  const kept = book.places.get(key);
  // (kept by the browser that asked for as long as it holds — by nobody in between: it is answered to who holds the pass)
  const answer = (e) => out(200, { ...e.data, until: e.until }, { 'Cache-Control': `private, max-age=${Math.max(1, Math.floor((e.until - now) / 1000))}` });
  if (kept?.data && now < kept.until) return answer(kept);
  // MET cannot be asked, or must not be: what it said earlier, if that is not too old — or a plain "not just now"
  // (with what went wrong, for an administrator: never where)
  const without = (why, detail = kept?.why) => (kept?.data && now - kept.at < WEATHER.stale
    ? out(200, { ...kept.data, until: now + WEATHER.keep, stale: true })
    : out(503, { error: why, ...(req.admin && detail && { detail }) }, { 'Retry-After': '120' }));
  if (kept?.failed && now - kept.failed < WEATHER.again) return without('The weather cannot be asked just now. Try again in a moment.');
  let asking = book.asking.get(key);
  if (!asking) {
    // (one more question to MET: counted for this address, and for everybody together)
    if (limited('weatherNew') || !ctx.limiter.allow('weather:day', ...LIMITS.weatherDay, now)) return without('The weather has been asked too often for now. Try again later.');
    asking = askMet(ctx, place, kept, req.site).then((fresh) => ({ ...fresh, at: ctx.now() }), (err) => {
      const why = String(err?.message || err).slice(0, 120);
      console.error(`[weather] ${why}`); // (never where: only what went wrong)
      return { why };
    }).finally(() => book.asking.delete(key));
    book.asking.set(key, asking);
  }
  const fresh = await asking;
  if (!fresh.data) {
    book.places.set(key, { ...(book.places.get(key) || {}), failed: ctx.now(), why: fresh.why });
    return without('MET Norway could not be reached. Try again in a moment.', fresh.why);
  }
  book.places.delete(key); // (the newest last: the oldest go first when there are too many)
  book.places.set(key, fresh);
  if (book.places.size > WEATHER.places) for (const k of book.places.keys()) { if (book.places.size <= WEATHER.places * 0.9) break; book.places.delete(k); }
  return answer(fresh);
}
