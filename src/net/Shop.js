// The shop, seen from the game: what this visitor owns, who sponsors what, and the way to the payment page.
// The server decides everything (server/shop.js, server/catalog.js); while it has no payment key — or when
// there is no server at all — the shop is closed and everything is free, as before.
import { hasApi, sharedNow } from './api.js';
import { deviceId } from './device.js';
import { passGives } from '../../server/items.js';

const BASE = import.meta.env.BASE_URL;

/** A request to the API that tells what went wrong: { ok, status, body }. Never throws. */
async function ask(path, { method = 'GET', body, key } = {}) {
  if (!(await hasApi())) return { ok: false, status: 0, body: null };
  try {
    const res = await fetch(`${BASE}${path}`, {
      method,
      headers: { ...(body !== undefined && { 'content-type': 'application/json' }), ...(key && { Authorization: `Bearer ${encodeURIComponent(key)}` }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    return { ok: res.ok, status: res.status, body: /json/.test(res.headers.get('content-type') || '') ? await res.json() : null };
  } catch { return { ok: false, status: 0, body: null }; }
}

/** What anything that would buy, fill in, approve or count says while the preview of a fair gone viral is on (Shop.preview). */
export const PREVIEW_SAYS = 'This is a preview: its sponsors are imaginary, and nothing is sold, filled in or counted while it is on.';

/**
 * Pictures drawn by this browser — the logos of the imaginary sponsors of the preview (ui/CrowdPreview.js) —, by the
 * address they are shown under: loadImage hands them over as they are, nothing is fetched.
 */
export const drawnPictures = new Map();

/** $9.99, $30, $1,999 — from cents. */
export const price = (cents) => { const d = Math.floor(cents / 100), c = cents % 100, s = String(d); return `$${s.length > 3 ? `${s.slice(0, -3)},${s.slice(-3)}` : s}${c ? `.${String(c).padStart(2, '0')}` : ''}`; };

export class Shop {
  constructor() {
    this.mode = null; // 'test' | 'live' when things are sold
    // (what the server says — server/catalog.js publicPrices; `…Life`: bought for good, the way places are sold)
    this.prices = { tarp: 9900, tarpLife: 69900, gondola: 2900, gondolaLife: 19900, hut: 1450, hutLife: 9950, plaque: 2000, village: [], villageLife: [], items: {}, auction: { start: 100, max: 1_000_000 } };
    this.notes = []; // what happened while the visitor was away (outbid, refunded): said once
    this.owned = new Set();
    /** slot → { state: 'live' | 'taken', mine, title, subtitle, url, logo (an address), draft, pays: { amount, monthly, total } (cents: what its sponsor pays) } */
    this.slots = {};
    this.everything = false; // the administrator has it all
    this.pass = null; // the Game Pass, while it is held: { since, gift?, until?, managed?, stopped?, ends? } (stopped: it ends on `ends`, ms — 0: not said)
    this.trial = null; // { item, until }: what everybody has for a day after their first visit
    this.pk = ''; // Stripe's publishable key, where the payment form can be shown inside the game
    /** (item, secret) → true once the form is shown inside the game, false when it cannot be (set by the game). */
    this.onEmbed = null;
    /**
     * The preview of a fair gone viral (?crowd=100, the administrator's: main.js) — { n, slots, note } — or null. While
     * it is on, its imaginary sponsors are what every place shows, whatever the server says each time it is asked
     * again (load), and the shop is shut: nothing is bought, filled in, approved or counted (PREVIEW_SAYS).
     */
    this.preview = null;
  }

  /** Is the Game Pass theirs (or is everything free, or are they the administrator)? */
  get hasPass() { return !this.open || this.everything || (!!this.pass && (!this.pass.until || this.pass.until > sharedNow())); }
  /** How long the free day of `item` still lasts, in ms (0: over, or there never was one). */
  trialLeft(item) { return this.trial && this.trial.item === item ? Math.max(0, this.trial.until - sharedNow()) : 0; }
  /** Really theirs: bought, given — or everything is free. */
  has(item) { return !this.open || this.everything || this.owned.has(item); }
  /** Not theirs, but lent: 'pass' (the Game Pass gives it) or 'trial' (their free day); null otherwise. */
  lent(item) { return this.has(item) ? null : this.pass && this.hasPass && passGives(item) ? 'pass' : this.trialLeft(item) > 0 ? 'trial' : null; }

  get open() { return !!this.mode && !this.preview; }

  /** Asks the server where things stand. Resolves to this. */
  async load() {
    const res = await ask(`api/shop?device=${deviceId()}`);
    if (res.ok && res.body) {
      this.mode = res.body.mode || null;
      Object.assign(this.prices, res.body.prices || {});
      this.owned = new Set(res.body.owned || []);
      this.slots = res.body.slots || {};
      if (Array.isArray(res.body.notes)) this.notes.push(...res.body.notes.map(String));
      this.pass = res.body.pass && typeof res.body.pass === 'object' ? res.body.pass : null;
      this.trial = res.body.trial && Number.isFinite(res.body.trial.until) ? { item: String(res.body.trial.item || ''), until: res.body.trial.until } : null;
      this.pk = typeof res.body.pk === 'string' && /^pk_(test|live)_/.test(res.body.pk) ? res.body.pk : '';
    }
    if (this.preview) {
      // (the imaginary sponsors on every place they hold — a place they do not, the village dressed as an example,
      // shows what it shows for everybody, and nothing of it is this visitor's)
      const real = this.slots;
      this.slots = { ...this.preview.slots };
      for (const [id, s] of Object.entries(real)) if (!this.slots[id] && s.state === 'live') { const { mine, paid, draft, manage, life, ...seen } = s; this.slots[id] = seen; }
    }
    return this;
  }

  /** May this visitor use that item ('jetpack', 'hat:crown')? Theirs, or lent by the pass or the free day. Everything, while nothing is sold. */
  owns(item) { return this.has(item) || !!this.lent(item); }

  /** What an item costs, in cents (a village: give its tier) — of a place, what a month of it was: see lifeCost, what it is sold for. */
  cost(item, tier = 0) { const type = item.split(':')[0]; return type === 'village' ? this.prices.village[tier] || 0 : this.prices.items?.[item] ?? this.prices[type] ?? 0; }

  /**
   * What a place costs bought for good, paid once, in cents — the backdrop, a gondola of the big wheel, a beach hut, a
   * sky village (give its tier) —: the way they are sold; 0 for what has no such price (a plaque, the panel of a game).
   */
  lifeCost(item, tier = 0) { const type = item.split(':')[0]; return type === 'village' ? this.prices.villageLife?.[tier] || 0 : type === 'tarp' ? this.prices.tarpLife || 0 : type === 'gondola' ? this.prices.gondolaLife || 0 : type === 'hut' ? this.prices.hutLife || 0 : 0; }

  /** The least that can be bid for an auctioned place, in cents: what beats its sponsor, or the first bid. */
  least(slot) { return this.slots[slot]?.next || this.prices.auction?.start || 100; }

  /**
   * Off to the payment (`bid`, in cents: for a place that is auctioned; `life`: bought for good, paid once — the
   * backdrop, a gondola, a beach hut, a village, a room of one's own: the only way they are sold): Stripe's form
   * inside the game where that can be, Stripe's own page otherwise. Resolves to an error to show when it could not be
   * opened, to null otherwise (the form is up, or the page leaves). `more`: what else the payment page is asked with
   * — a sky village kept for those who have its password: { private: true } (server/villages.js).
   */
  async buy(item, bid, life = false, more = {}) {
    if (this.preview) return PREVIEW_SAYS;
    // (`gate`: what has to be settled before any payment — an account, for who has none: main.js. Refused: nothing happens.)
    if (this.gate && !(await this.gate(item))) return null;
    if (this.pk && this.onEmbed) {
      const here = await ask('api/checkout', { method: 'POST', body: { item, device: deviceId(), ...(bid && { bid }), ...(life && { life: true }), ...more, embed: true } });
      if (here.ok && typeof here.body?.secret === 'string') { if (await this.onEmbed(item, here.body.secret, here.body.id || '')) return null; }
      else if (here.status >= 400 && here.status < 500 && here.body?.error) return here.body.error; // (refused: Stripe's page would be refused too)
      // (the form could not be shown here: Stripe's own page, as before)
    }
    const res = await ask('api/checkout', { method: 'POST', body: { item, device: deviceId(), ...(bid && { bid }), ...(life && { life: true }), ...more } });
    // (the page leaves for Stripe's: the game is told first — it notes where one stands, to come back there)
    if (res.ok && res.body && /^https:\/\//.test(res.body.url || '')) { this.onLeave?.(item); window.location.assign(res.body.url); return null; }
    return res.body?.error || (res.status === 0 ? 'The shop cannot be reached.' : 'The payment page could not be opened.');
  }

  /** The site of the sponsor of a place is being opened: the server counts it (nobody waits for the answer). */
  click(slot) {
    const s = this.slots[slot];
    if (!s || !s.url) return null;
    if (this.preview) { s.clicks = (s.clicks || 0) + 1; return Promise.resolve(); } // (an imaginary sponsor: counted here, and nowhere else)
    return ask('api/click', { method: 'POST', body: { slot } }).then((res) => { if (res.ok && Number.isInteger(res.body?.clicks)) s.clicks = res.body.clicks; }).catch(() => {});
  }

  /**
   * How many people visited each sky village, and looked at the list of them — and which are private (server/villages.js):
   * resolves to { visits: { <village>: n }, list: n, private: [<village>…] }, or null when the server cannot be asked.
   * `what`: { village: id } — somebody has just arrived there — or { list: true } — the list is opened —, counted
   * first; nothing: only asked.
   */
  async villages(what = null) {
    if (this.preview) what = null; // (in the preview of a fair gone viral nothing is counted: only asked)
    const res = what ? await ask('api/villages/visit', { method: 'POST', body: what }) : await ask('api/villages');
    return res.ok && res.body?.visits && typeof res.body.visits === 'object' ? { visits: res.body.visits, list: Number(res.body.list) || 0, private: Array.isArray(res.body.private) ? res.body.private.filter((id) => typeof id === 'string') : [] } : null;
  }

  /**
   * Its holder — or the administrator (`key`) — says who may come to a sky village (server/villages.js): { password }
   * (only those who have it), { private: true } (with the password it has), { open: true } (anybody). Resolves to
   * null, or to what is wrong.
   */
  async whoMayCome(village, what, key) {
    const res = await ask('api/village/gate', { method: 'POST', key, body: { village, device: deviceId(), ...what } });
    return res.ok ? null : res.body?.error || (res.status === 0 ? 'The fair cannot be reached.' : 'It could not be changed.');
  }

  /**
   * Back from the payment page with the name Stripe gave it: the server asks Stripe whether it was paid, and
   * gives what was bought at once (without waiting for Stripe to say so by itself). Resolves to
   * { ok, paid, given, item } — or null when it could not be asked.
   */
  async confirm(session) {
    if (typeof session !== 'string' || !session) return null;
    const res = await ask('api/checkout/confirm', { method: 'POST', body: { session } });
    return res.ok && res.body ? res.body : null;
  }

  /** Off to Stripe's page where the Game Pass is looked after — stopped, or kept after all. Resolves to an error to show, or the page leaves. */
  async portal(what = '') {
    if (this.preview) return PREVIEW_SAYS;
    // (`what`: 'room', or a place — the subscription of one's own room, of a place, held by the month since before —
    // rather than the Game Pass)
    const res = await ask('api/portal', { method: 'POST', body: { device: deviceId(), ...(what && { what }) } });
    if (res.ok && res.body && /^https:\/\//.test(res.body.url || '')) { this.onLeave?.(what); window.location.assign(res.body.url); return null; }
    return res.body?.error || 'That page could not be opened.';
  }

  /** The administrator gives something away: `what` = { item } or { pass: days }. Resolves to null, or to what is wrong. */
  async gift(key, device, what) {
    const res = await ask('api/gift', { method: 'POST', key, body: { device, ...what } });
    return res.ok ? null : res.body?.error || 'It could not be given.';
  }

  /**
   * The holder of a place says what to show there (`screen`: a sky village's — the picture of its site, for its
   * computer; the one sent before stays without it, as long as the site is the same one: the server lets go of the
   * picture of a site that is no longer the village's). Resolves to null, or to what is wrong.
   */
  async fill(slot, { title, subtitle, url, logo, screen }, key) {
    if (this.preview) return PREVIEW_SAYS;
    const res = await ask('api/sponsor', { method: 'POST', key, body: { slot, device: deviceId(), title, subtitle, url, ...(logo ? { logo } : { keepLogo: true }), ...(screen && { screen }) } });
    return res.ok ? null : res.body?.error || 'It could not be saved.';
  }

  /**
   * What the site at `url` says of itself, for a sponsor's form to be filled in with (server/peek.js): resolves to
   * { url, name, line, icon: { type, data (base64) } | null, from: { name, line, icon } } — or to { error }.
   * `room`: { name, line } — how many letters the form has for each —, and `shot: true` for a sky village: the picture
   * the site shares comes too (`shot`, `from.shot`), for the screen of its computer. Nothing is saved by it.
   */
  async peek(url, room = {}) {
    const res = await ask('api/sponsor/peek', { method: 'POST', body: { url, ...room } });
    if (res.ok && res.body) return res.body;
    return { error: res.status === 429 ? 'The fair has read a good many sites just now: give it a minute, then press again.' : res.body?.error || (res.status === 0 ? 'The fair cannot be reached just now. Fill it in by hand.' : 'That site could not be read. Fill it in by hand.') };
  }

  /** The administrator fills a place by hand (shown at once). Resolves to null, or to what is wrong. */
  async set(slot, { title, subtitle, url, logo, screen, bg, paid }, key) {
    if (this.preview) return PREVIEW_SAYS;
    const res = await ask('api/sponsors', { method: 'POST', key, body: { slot, set: { title, subtitle, url, ...(logo && { logo }), ...(screen && { screen }), ...(bg !== undefined && { bg }), ...(paid !== undefined && { paid }) } } });
    return res.ok ? null : res.body?.error || 'It could not be saved.';
  }

  /** The administrator: every place, with what awaits approval. */
  async all(key) { if (this.preview) return {}; const res = await ask('api/sponsors', { key }); return res.ok ? res.body.slots : null; } // (in the preview of a fair gone viral: none awaits approval)
  /** The administrator approves (or refuses) what the holder of a place asked to show. */
  async decide(slot, approve, key) { if (this.preview) return false; return (await ask('api/sponsors', { method: 'POST', key, body: { slot, approve } })).ok; }
}

/**
 * A picture the visitor chose, redrawn small on a canvas (so that only pixels leave this browser): base64, or
 * null. A logo stays whole, as a PNG (it may be see-through); a `photo` is cut square about its middle and
 * sent as a JPEG, which is what suits a photograph.
 */
export async function logoData(file, side = 256, photo = false) {
  if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8_000_000) return null;
  try {
    const bitmap = await createImageBitmap(file);
    for (const s of [side, 192, 128, 96]) {
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
      if (photo) {
        const cut = Math.min(bitmap.width, bitmap.height), px = Math.max(1, Math.min(s, cut));
        canvas.width = px; canvas.height = px;
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, px, px);
        ctx.drawImage(bitmap, (bitmap.width - cut) / 2, (bitmap.height - cut) / 2, cut, cut, 0, 0, px, px);
      } else {
        const k = Math.min(1, s / Math.max(bitmap.width, bitmap.height)), w = Math.max(1, Math.round(bitmap.width * k)), h = Math.max(1, Math.round(bitmap.height * k));
        canvas.width = w; canvas.height = h;
        ctx.drawImage(bitmap, 0, 0, w, h);
      }
      const data = (photo ? canvas.toDataURL('image/jpeg', 0.86) : canvas.toDataURL('image/png')).split(',')[1] || '';
      if (data && data.length * 0.75 < 88_000) return data;
    }
  } catch { /* not a picture after all */ }
  return null;
}

/**
 * An SVG given the size it is to be drawn at (`side` along its longer side): many say only what they hold (a viewBox)
 * and not how large they are — a browser then draws them small, or not at all. → its text again, or null (not an SVG).
 */
function sizedSvg(text, side) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'), svg = doc.documentElement;
  if (!svg || svg.localName !== 'svg' || doc.querySelector('parsererror')) return null;
  const px = (v) => (/^\s*[\d.]+\s*(px)?\s*$/.test(v || '') ? parseFloat(v) : 0);
  const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  let w = px(svg.getAttribute('width')), h = px(svg.getAttribute('height'));
  if (!(w > 0 && h > 0)) { w = box.length === 4 && box[2] > 0 ? box[2] : 1; h = box.length === 4 && box[3] > 0 ? box[3] : 1; }
  else if (box.length !== 4) svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  const k = side / Math.max(w, h);
  svg.setAttribute('width', String(Math.max(1, Math.round(w * k))));
  svg.setAttribute('height', String(Math.max(1, Math.round(h * k))));
  return new XMLSerializer().serializeToString(doc);
}

/**
 * The icon of a sponsor's site, as the server relayed its bytes ({ type, data: base64 } — a PNG, a .ico, an SVG…:
 * server/peek.js), made into what the game accepts: drawn on a canvas by this browser — where it can read that kind
 * of picture —, fitted within `side` pixels, and kept as a PNG, or as a WebP when the PNG weighs too much, smaller
 * and smaller until it is under 90 KB. Only its pixels are kept. → a File, as if the sponsor had chosen it by hand
 * — or null: this browser cannot read it, or it shows nothing (the sponsor uploads theirs).
 */
export async function iconFile(icon, side = 512, most = 88_000) {
  if (!icon || typeof icon.data !== 'string' || !/^image\/[a-z0-9.+-]+$/.test(icon.type || '') || icon.data.length > 900_000) return null;
  let url = '';
  try {
    let bytes = Uint8Array.from(atob(icon.data), (c) => c.charCodeAt(0));
    const svg = icon.type === 'image/svg+xml';
    if (svg) { const sized = sizedSvg(new TextDecoder().decode(bytes), side); if (!sized) return null; bytes = new TextEncoder().encode(sized); }
    url = URL.createObjectURL(new Blob([bytes], { type: icon.type }));
    const img = await new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error('not a picture this browser reads')); i.src = url; });
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    if (!(w0 > 0 && h0 > 0)) return null;
    for (const s of [side, 384, 256, 192, 128, 96]) {
      if (s < side && s >= Math.max(w0, h0)) continue; // (it is smaller than that already: drawn again it would weigh the same)
      const k = Math.min(1, s / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
      const canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
      canvas.width = w; canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);
      // (a picture that shows nothing — every pixel see-through — is no logo)
      if (s === side) { const px = ctx.getImageData(0, 0, w, h).data; let seen = false; for (let i = 3; i < px.length; i += 4) if (px[i] > 8) { seen = true; break; } if (!seen) return null; }
      for (const [kind, quality] of [['image/png'], ['image/webp', 0.92], ['image/webp', 0.8], ['image/webp', 0.6]]) {
        const blob = await new Promise((done) => canvas.toBlob(done, kind, quality));
        // (a browser that cannot write a WebP hands back a PNG: not what was asked for, and already tried)
        if (blob && blob.type === kind && blob.size > 0 && blob.size <= most) return new File([blob], `icon-of-your-site.${kind === 'image/png' ? 'png' : 'webp'}`, { type: kind });
      }
    }
  } catch { /* this browser cannot read that kind of picture, or will not let its pixels be taken */ } finally { if (url) URL.revokeObjectURL(url); }
  return null;
}

/** The picture on the screen of the computer of a sky village (SkyZone): its size, and what it may weigh (the server keeps 90 KB at the most). */
export const SCREEN = { w: 1024, h: 576, most: 88_000 };
const KINDS = /^image\/(png|jpeg|webp|gif|avif)$/; // (what may be made into it: what browsers read, and sites share)
const base64Of = async (blob) => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s); };

/**
 * A picture of a sponsor's site made into the picture of the screen of the computer in their sky village: drawn by this
 * browser on a canvas of SCREEN.w × SCREEN.h — only its pixels leave it —, kept as a WebP, or a JPEG where a browser
 * cannot write one, smaller and smaller until it is under 88 KB. `top`: a picture of the page, chosen by hand ("its
 * top"): as wide as the screen, its top kept; otherwise — the picture the site shares — whole and in the middle (filling
 * the screen when that cuts little of it). What it leaves of the screen takes the colour of its edges. → a Blob, or null
 * (not a picture this browser reads).
 */
async function screenBlob(blob, top) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((yes, no) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => no(new Error('not a picture this browser reads')); i.src = url; });
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    if (!(w0 > 0 && h0 > 0)) return null;
    // (the colour of its edges, see-through ones on white: the ring of an 8 × 8 copy of it)
    const probe = Object.assign(document.createElement('canvas'), { width: 8, height: 8 }), pc = probe.getContext('2d');
    pc.drawImage(img, 0, 0, 8, 8);
    const px = pc.getImageData(0, 0, 8, 8).data, edge = [0, 0, 0];
    let n = 0;
    for (let i = 0; i < 64; i++) {
      const x = i % 8, y = i >> 3, a = px[i * 4 + 3] / 255;
      if (x > 0 && x < 7 && y > 0 && y < 7) continue;
      for (let c = 0; c < 3; c++) edge[c] += px[i * 4 + c] * a + 255 * (1 - a);
      n++;
    }
    for (const [w, h] of [[SCREEN.w, SCREEN.h], [896, 504], [768, 432], [640, 360]]) {
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d');
      ctx.fillStyle = `rgb(${edge.map((c) => Math.round(c / n)).join(',')})`;
      ctx.fillRect(0, 0, w, h);
      const cover = Math.max(w / w0, h / h0), contain = Math.min(w / w0, h / h0);
      const k = top ? w / w0 : 1 - w / (w0 * cover) <= 0.12 && 1 - h / (h0 * cover) <= 0.12 ? cover : contain, dw = w0 * k, dh = h0 * k;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (w - dw) / 2, top && dh > h ? 0 : (h - dh) / 2, dw, dh);
      for (const [kind, quality] of [['image/webp', 0.8], ['image/webp', 0.66], ['image/jpeg', 0.8], ['image/jpeg', 0.66], ['image/jpeg', 0.52]]) {
        const made = await new Promise((done) => canvas.toBlob(done, kind, quality));
        // (a browser that cannot write a WebP hands back a PNG: not what was asked for)
        if (made && made.type === kind && made.size > 0 && made.size <= SCREEN.most) return made;
      }
    }
  } catch { /* this browser cannot read that kind of picture, or will not let its pixels be taken */ } finally { URL.revokeObjectURL(url); }
  return null;
}

/**
 * A picture of their site the sponsor chose for the computer of their sky village — or the one their site shares, as
 * screenFile made it —, as the server is sent it: base64, or null. One this browser made itself (screenFile's: known
 * by what it is called, what it weighs and when it was made) goes as it is; anything chosen by hand is drawn again,
 * whatever its size — only its pixels leave this browser, never what a file says of who made it, or where.
 */
export async function screenData(file) {
  if (!file || !KINDS.test(file.type) || file.size > 12_000_000) return null;
  if (MADE.has(madeMark(file)) && file.size <= SCREEN.most) return base64Of(file);
  const made = await screenBlob(file, true);
  return made ? base64Of(made) : null;
}
/** The pictures screenFile made in this page — each by its name, weight, kind and moment: a form hands back a File that may not be the very object it was given. */
const MADE = new Set(), madeMark = (file) => `${file.name}|${file.size}|${file.type}|${file.lastModified}`;

/**
 * The picture a sponsor's site shares, as the server relayed its bytes ({ type, data: base64 }: server/peek.js), made
 * into the picture of the screen of their village's computer — a File, as if the sponsor had chosen it by hand —, or null.
 */
export async function screenFile(shot) {
  if (!shot || typeof shot.data !== 'string' || !KINDS.test(shot.type || '') || shot.data.length > 900_000) return null;
  try {
    const made = await screenBlob(new Blob([Uint8Array.from(atob(shot.data), (c) => c.charCodeAt(0))], { type: shot.type }), false);
    if (!made) return null;
    const file = new File([made], `top-of-your-site.${made.type === 'image/webp' ? 'webp' : 'jpg'}`, { type: made.type });
    MADE.add(madeMark(file));
    return file;
  } catch { return null; }
}

/** The address of a picture of theirs that awaits approval, as this browser may ask for it. */
export const ownDraft = (url) => (url ? `${url}&device=${deviceId()}` : null);

/**
 * A picture from the server, ready to be painted on a sign (null if it cannot be had). `key`: the
 * administrator's, for a picture only they may see yet — sent with the request, never in an address.
 */
export function loadImage(url, key = '') {
  return new Promise((resolve) => {
    if (drawnPictures.has(url)) { resolve(drawnPictures.get(url)); return; } // (drawn here: the preview of a fair gone viral)
    if (!url || !/^\/api\/logo\?/.test(url)) { resolve(null); return; }
    const img = new Image(), src = `${BASE}${url.slice(1)}`;
    let made = '';
    const done = (v) => { if (made) URL.revokeObjectURL(made); resolve(v); };
    img.onload = () => done(img);
    img.onerror = () => done(null);
    if (!key) { img.src = src; return; }
    fetch(src, { headers: { Authorization: `Bearer ${encodeURIComponent(key)}` } })
      .then((res) => (res.ok ? res.blob() : null))
      .then((blob) => { if (!blob) { resolve(null); return; } made = URL.createObjectURL(blob); img.src = made; })
      .catch(() => resolve(null));
  });
}
