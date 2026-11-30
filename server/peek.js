// A sponsor's form fills itself from the sponsor's own site. The sponsor types the address of their site and
// presses "Fill it in from my site": this server reads that one page and answers with the three things the page
// says of itself — a name, a line, an icon — and nothing else of it (and, for the form of a sky village, a fourth:
// the picture it shows when it is shared, for the screen of the computer in the village). The form is filled with
// them, every field still theirs to change; nothing is kept here, and nothing is saved until they save the form as
// before (shop.js: /api/sponsor).
//
//   POST /api/sponsor/peek { url, name?, line?, shot? }  → { ok, url, name, line, icon: { type, data (base64) } | null,
//                                                     shot?: { type, data } | null, from: { name, line, icon, shot? } }
//        (name, line: how many letters the form has room for — 28 and 40 as /api/sponsor keeps them, or fewer)
//        (shot: true — a sky village's form —: the picture it shares is looked for too, og:image or twitter:image)
//        (from: where each was found — 'og:site_name' | 'og:title' | 'title' | 'address'; 'description' |
//         'og:description'; 'apple-touch-icon' | 'icon' | 'og:image' | 'favicon.ico'; 'og:image' | 'twitter:image'
//         — '' for what was not)
//
// What is looked for (readPage): the name the site gives itself (og:site_name), or else the title of the page
// without its tail ("Acme Bikes | Handmade since 1980" → "Acme Bikes"); its description, cut to the room there is
// at the end of a sentence, of a clause or of a word; and the best icon it names — the largest of its
// apple-touch-icons and PNG or SVG icons, else the picture it shows when shared (og:image), else /favicon.ico.
//
// The address is typed by a stranger, and it is this server that goes there. So:
// - https only, on its usual port, with nobody's name or password in it — and a name of the public web: no
//   number in place of a name (an IP address, however it is written), no name without a dot, no `localhost`, no
//   `.local`, `.internal`, `.test` or the like (siteUrl);
// - a page that sends elsewhere is followed three times at the most, and each address it sends to is checked
//   the same way before anything goes there;
// - six seconds for the page, six more for its icon — and for the picture it shares, fetched beside the icons in
//   those same six seconds; 400 KB of the page are read and no more (what a page says of itself is at its top),
//   600 KB for an icon or for the picture it shares (a heavier one is left where it is);
// - nothing of anybody goes with the request: no cookie, no address of the game, a plain User-Agent;
// - of the page, only the three things come back (four for a sky village): its words cleaned as a sponsor's own
//   are (cleanText of shop.js: one line, no markup), its icon — and the picture it shares — as the bytes of a picture,
//   told by its first bytes, not by what the site says it is (the picture it shares: a PNG, a JPEG, a WebP, a GIF or
//   an AVIF). The browser redraws those pictures on a canvas: only pixels are ever sent to /api/sponsor;
// - how often: LIMITS.peek for one address, LIMITS.peekDay for everybody together (api.js);
// - and what it may cost: the page is read in a few passes, each going on from where the one before stopped —
//   a comment, a script or a tag that never ends costs what it is long, once, whatever the page holds (readPage).
//   On Cloudflare the page is fetched and read by the Worker itself, never by the notebook, which every other
//   call of the game waits for; the notebook only says whether this address may ask once more (mayPeek).
// (On Cloudflare a Worker cannot reach a private network at all. On a Node host, a public name that points at a
// private address is stopped by the certificate it would have to show for that name — and by nothing else.)
import { allowed, LIMITS } from './api.js';
import { cleanText, cleanUrl } from './shop.js';
import { isShortener } from './links.js';
import { maskWords } from './decency.js';

const out = (status, body, headers = {}) => ({ status, body, headers });
/** The limits of it all: ms, bytes, how many redirections, how many icons are tried, how many letters. */
export const PEEK = { timeout: 6000, page: 400_000, icon: 600_000, redirects: 3, tries: 4, name: 28, line: 40 };
const AGENT = 'Mozilla/5.0 (compatible; link-preview)';
// (names that are nobody's on the public web: a machine's own, a house's, the inside of a company)
const NOT_PUBLIC = /(^|\.)(localhost|local|localdomain|internal|intranet|private|corp|home|lan|test|invalid|arpa|onion)$/;

/** Why something could not be had: 'address', 'slow', 'page', 'elsewhere', 'redirects', 'error', 'unreachable'. */
class Refused extends Error { constructor(why) { super(why); this.why = why; } }

/** The address of a page this server may go and read, as a URL — or null (see the top of this file). */
export function siteUrl(text) {
  let u;
  if (typeof text !== 'string') return null;
  try { u = new URL(text.trim()); } catch { return null; }
  if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443') || u.href.length > 2000) return null;
  const host = u.hostname.toLowerCase().replace(/\.+$/, ''); // ("localhost." is localhost)
  // (a number in place of a name: [::1] keeps its brackets; 127.0.0.1 is digits and dots — and so are 2130706433,
  // 0x7f.1 and 127.1 by now: the parser has already read them as the address they are)
  if (!host.includes('.') || host.startsWith('[') || /^[\d.]+$/.test(host) || NOT_PUBLIC.test(host)) return null;
  return u;
}

/** The first `max` bytes of an answer — and whether there were more (the rest is not read). */
async function firstBytes(res, max) {
  const reader = res.body?.getReader?.(), chunks = [];
  let size = 0;
  if (!reader) { const all = new Uint8Array(await res.arrayBuffer()); return { bytes: all.subarray(0, max), over: all.length > max }; }
  while (size <= max) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value?.length) { chunks.push(value); size += value.length; }
  }
  if (size > max) reader.cancel().catch(() => {});
  const bytes = new Uint8Array(Math.min(size, max));
  let at = 0;
  for (const c of chunks) { if (at >= bytes.length) break; const part = c.subarray(0, bytes.length - at); bytes.set(part, at); at += part.length; }
  return { bytes, over: size > max };
}

/**
 * One thing fetched from the public web within `ms`: → { url (where it was found in the end), type (what the
 * site says it is), bytes (`max` at the most), over (there was more) }. A redirection is followed by hand — its
 * address checked like the first — PEEK.redirects times at the most. Throws a Refused otherwise.
 */
async function fetchOne(fetcher, first, accept, max, ms) {
  const ctl = new AbortController();
  let timer = 0;
  const late = new Promise((_, no) => { timer = setTimeout(() => { ctl.abort(); no(new Refused('slow')); }, ms); });
  const work = (async () => {
    for (let u = first, hop = 0; ; hop++) {
      const res = await fetcher(u.href, { method: 'GET', redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': AGENT, Accept: accept, 'Accept-Language': 'en' } });
      const sent = res.status >= 300 && res.status < 400 && res.status !== 304;
      if (!sent && res.status >= 200 && res.status < 300) return { url: u, type: String(res.headers.get('content-type') || '').toLowerCase(), ...(await firstBytes(res, max)) };
      const to = sent ? res.headers.get('location') : null;
      try { res.body?.cancel?.()?.catch?.(() => {}); } catch { /* nothing to let go of */ }
      if (!to) throw new Refused('error');
      if (hop >= PEEK.redirects) throw new Refused('redirects');
      let next = null;
      try { next = siteUrl(new URL(to, u).href); } catch { /* not an address at all */ }
      if (!next) throw new Refused('elsewhere');
      u = next;
    }
  })();
  work.catch(() => {}); // (when the time is up first, what was waited for may still fail afterwards: nobody listens any more)
  try { return await Promise.race([work, late]); } catch (err) { throw err instanceof Refused ? err : new Refused('unreachable'); } finally { clearTimeout(timer); }
}

/**
 * Where a link leads in the end — a shortener's: followed by hand, each address checked as the first (siteUrl), `hops`
 * times at the most, within `timeout` ms; nothing of any page is read. → the last address reached, as a URL — only when
 * the link did lead somewhere else —, or null (it leads nowhere else, somewhere this server may not go, or takes too long).
 */
export async function whereTo(address, { fetcher = fetch, timeout = 3500, hops = 5 } = {}) {
  let u = siteUrl(address);
  if (!u) return null;
  const ctl = new AbortController();
  let timer = 0;
  // (the time is up: whatever was asked is let go of, and the answer is "nowhere" — whether or not what fetches listens)
  const late = new Promise((resolve) => { timer = setTimeout(() => { ctl.abort(); resolve(null); }, timeout); });
  const work = (async () => {
    for (let hop = 0; hop <= hops; hop++) {
      const res = await fetcher(u.href, { method: 'GET', redirect: 'manual', signal: ctl.signal, headers: { 'User-Agent': AGENT, Accept: 'text/html,*/*;q=0.5', 'Accept-Language': 'en' } });
      const to = res.status >= 300 && res.status < 400 && res.status !== 304 ? res.headers.get('location') : null;
      try { res.body?.cancel?.()?.catch?.(() => {}); } catch { /* nothing to let go of */ }
      if (!to) return hop > 0 ? u : null;
      let next = null;
      try { next = siteUrl(new URL(to, u).href); } catch { /* not an address at all */ }
      if (!next) return null;
      u = next;
    }
    return null; // (it never stops sending elsewhere)
  })().catch(() => null);
  try { return await Promise.race([work, late]); } finally { clearTimeout(timer); }
}

/** The link a sponsor's place is being saved with — what POST /api/sponsor and POST /api/sponsors { set } carry —, or ''. */
const linkIn = (body) => { const typed = body?.set && typeof body.set === 'object' ? body.set.url : body?.url; return typeof typed === 'string' ? typed.trim() : ''; };
/** Does saving this place need the web (its link is a shortener's: it is replaced by where it leads — links.js)? */
export const needsLink = (path, method, body) => method === 'POST' && (path === '/api/sponsor' || path === '/api/sponsors') && isShortener(linkIn(body));
/**
 * What the host hands the shop with such a place (`req.link`): { from: the link as it was typed, to: where it leads
 * in the end — '' when it could not be followed }. The host goes there, never the notebook of Cloudflare.
 */
export async function linkFound(body, fetcher = fetch) {
  const from = linkIn(body), to = await whereTo(from, { fetcher });
  return { from, to: to ? to.href : '' };
}

// ---------------------------------------------------------------------------------- what a page says of itself

const LATIN = 'nbsp iexcl cent pound curren yen brvbar sect uml copy ordf laquo not shy reg macr deg plusmn sup2 sup3 acute micro para middot cedil sup1 ordm raquo frac14 frac12 frac34 iquest Agrave Aacute Acirc Atilde Auml Aring AElig Ccedil Egrave Eacute Ecirc Euml Igrave Iacute Icirc Iuml ETH Ntilde Ograve Oacute Ocirc Otilde Ouml times Oslash Ugrave Uacute Ucirc Uuml Yacute THORN szlig agrave aacute acirc atilde auml aring aelig ccedil egrave eacute ecirc euml igrave iacute icirc iuml eth ntilde ograve oacute ocirc otilde ouml divide oslash ugrave uacute ucirc uuml yacute thorn yuml'.split(' ');
const NAMED = { amp: 38, lt: 60, gt: 62, quot: 34, apos: 39, OElig: 338, oelig: 339, Scaron: 352, scaron: 353, Yuml: 376, ndash: 8211, mdash: 8212, lsquo: 8216, rsquo: 8217, sbquo: 8218, ldquo: 8220, rdquo: 8221, bdquo: 8222, bull: 8226, hellip: 8230, euro: 8364, trade: 8482, ...Object.fromEntries(LATIN.map((n, i) => [n, 160 + i])) };
/** `&amp;`, `&#233;`, `&#xe9;`, `&eacute;` read as the letters they stand for (what is not one of them stays as written). */
const spelled = (text) => String(text).replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,8});?/gi, (all, e) => {
  const code = e[0] !== '#' ? (Object.hasOwn(NAMED, e) ? NAMED[e] : -1) : /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return code < 0 ? all : code > 0 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff) ? String.fromCodePoint(code) : ' ';
});
const READ = 2000; // characters of a value that are read at the most (the form is given 600 of them at the most, and keeps 28 or 40)
/**
 * Markup taken out of words: each tag a space. (Only up to the last `>`: a `<` after it opens no tag — and, searched
 * all the same, each such `<` would have the rest searched again.)
 */
const unmarked = (text) => { const end = text.lastIndexOf('>') + 1; return text.slice(0, end).replace(/<[/!?]?[a-z][^>]*>/gi, ' ') + text.slice(end); };
/** Words read on a page, made fit to show as a sponsor's own are: whatever markup they hold taken out, one line, decent. */
const words = (text) => maskWords(cleanText(unmarked(String(text ?? '').slice(0, READ)).replace(/\ufffd/g, ''), 600));
/** …and whether there are any (what words() would give is not nothing: a word masked is still there, as ********). */
const anyWords = (text) => cleanText(unmarked(String(text ?? '').slice(0, READ)).replace(/\ufffd/g, ''), 600) !== '';

/**
 * Words cut to the room there is: whole when they fit; otherwise as far as the last sentence that fits, or the
 * last clause — and failing those, cut at a word, with "…" to show that there was more.
 */
export function fit(text, max) {
  const t = String(text || '').trim();
  if (t.length <= max) return t;
  for (const end of [/[.!?…](?=\s)/g, /\s[|–—·•]\s|[;:,](?=\s)/g]) {
    let best = null;
    for (const m of t.matchAll(end)) if (m.index <= max - (/[!?]/.test(m[0]) ? 1 : 0)) best = m;
    if (best && best.index >= Math.min(12, max / 2)) return t.slice(0, best.index + (/[!?]/.test(best[0]) ? 1 : 0)).trim();
  }
  const cut = t.slice(0, max - 1), at = /\s/.test(t[max - 1]) ? cut.length : cut.lastIndexOf(' '); // (a word that ends just where the room does is whole)
  return `${(at >= max / 2 ? cut.slice(0, at) : cut).replace(/[\s,;:.|–—·•(-]+$/, '')}…`;
}

const GENERIC = /^(home|home ?page|welcome|accueil|bienvenue|index|start|startseite|inicio|untitled)$/i;
const plain = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
/**
 * The name in the title of a page: a title is often "the name | what it does" — or "Home – the name". Of its
 * parts, the one that is the name of the site as its address has it; otherwise the first (the last when the
 * first only says "Home").
 */
export function nameIn(title, host = '') {
  const parts = String(title || '').split(/\s+[|–—·•»]+\s+|\s+-+\s+|\s*\|\s*|\s*::\s*|:\s+/).map((p) => p.trim()).filter(Boolean);
  if (parts.length < 2) return parts[0] || '';
  const labels = String(host).split('.').slice(0, -1).map(plain).filter((l) => l.length >= 3 && l !== 'www');
  const score = (p) => { const q = plain(p); return q.length < 3 ? 0 : Math.max(0, ...labels.map((l) => (l === q ? 1000 : q.includes(l) ? 500 + l.length : l.includes(q) ? q.length : 0))); };
  const own = parts.map((p) => [score(p), p]).sort((a, b) => b[0] - a[0])[0];
  return own[0] > 0 ? own[1] : GENERIC.test(parts[0]) ? parts[parts.length - 1] : parts[0];
}

// A page is a stranger's: it is read in a few passes, each going on from where the one before stopped, so that what
// never ends — a comment, a script, a tag, a title — costs what it is long, once (searched for its end from each
// place it might start, as a regular expression would, a page of them costs its length times their number). What
// is found is what those regular expressions found: /<!--[\s\S]*?-->/g, then
// /<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1\s*>/gi taken out; /<(meta|link|base)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi
// and /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i read. (No position is ever found in a copy written in lower case: a
// letter such as İ is two in lower case, and every cut after it would fall in the wrong place.)
const BLOCKS = { script: /<\/script\s*>/gi, style: /<\/style\s*>/gi, noscript: /<\/noscript\s*>/gi, template: /<\/template\s*>/gi, svg: /<\/svg\s*>/gi };
const blockStart = (names) => new RegExp(`<(${names.join('|')})\\b`, 'gi');

/**
 * The text of a page without what is not what the page says of itself: its comments, then its scripts, style
 * sheets, <noscript>, <template> and <svg> — each a space. One that is never closed is left where it is (and so is
 * every other of its kind after it: none of them can be closed either).
 */
function plainOf(html) {
  let text = '', at = 0;
  for (let i = html.indexOf('<!--'); i >= 0; i = html.indexOf('<!--', at)) {
    const end = html.indexOf('-->', i + 4);
    if (end < 0) break;
    text += `${html.slice(at, i)} `;
    at = end + 3;
  }
  text += html.slice(at);
  let out = '', from = 0, names = Object.keys(BLOCKS), start = blockStart(names);
  for (let m; (m = start.exec(text));) {
    const name = m[1].toLowerCase(), close = BLOCKS[name];
    close.lastIndex = m.index + m[0].length;
    const shut = close.exec(text);
    if (!shut) {
      // (never closed: nor is any other of that name further on — it is not looked for again)
      names = names.filter((n) => n !== name);
      if (!names.length) break;
      start = blockStart(names);
      start.lastIndex = m.index + 1;
      continue;
    }
    out += `${text.slice(from, m.index)} `;
    from = start.lastIndex = shut.index + shut[0].length;
  }
  return out + text.slice(from);
}

const TAG = /<(?:meta|link|base)\b/gi; // (each of them five characters long)
/**
 * The <meta>, <link> and <base> tags of a page: [[name, what is written in it]…]. A tag ends at its first `>`
 * outside quotes ("…" or '…'); one whose `>`, or whose closing quote, never comes is no tag — and the next one is
 * looked for from the next letter, which may be inside it. The places a tag went through that never ended are
 * written down (`dead`): any tag that comes to one of them never ends either, so that a page of tags that never end
 * costs what it is long.
 */
function tagsOf(text) {
  const tags = [];
  let dead = null;
  // where the tag whose words begin at `first` ends: the place of its `>`, or -1 (`mark`: the places it goes
  // through are written down as dead — it is known not to end)
  const walk = (first, mark) => {
    for (let i = first; i < text.length;) {
      if (dead && dead[i]) return -1;
      const c = text.charCodeAt(i);
      if (c === 62) return i; // >
      if (mark) dead[i] = 1;
      if (c === 34 || c === 39) { const q = text.indexOf(c === 34 ? '"' : "'", i + 1); if (q < 0) return -1; i = q + 1; } else i++;
    }
    return -1;
  };
  for (TAG.lastIndex = 0; TAG.test(text);) {
    const at = TAG.lastIndex - 5, from = TAG.lastIndex, end = walk(from, false);
    if (end >= 0) { tags.push([text.slice(at + 1, from).toLowerCase(), text.slice(from, end)]); TAG.lastIndex = end + 1; continue; }
    dead ||= new Uint8Array(text.length);
    walk(from, true);
    TAG.lastIndex = at + 1;
  }
  return tags;
}

const TITLE = /<title\b/gi, TITLE_END = /<\/title\s*>/gi;
/**
 * What the first <title> of a page holds, up to the first </title> after it — READ characters of it at the most
 * ('' without one: a title that is never closed is no title, and none after it can be closed either).
 */
function titleOf(text) {
  TITLE.lastIndex = 0;
  const m = TITLE.exec(text), open = m ? text.indexOf('>', m.index + m[0].length) : -1;
  if (open < 0) return '';
  TITLE_END.lastIndex = open + 1;
  const end = TITLE_END.exec(text);
  return end ? text.slice(open + 1, Math.min(end.index, open + 1 + READ)) : '';
}

const ATTR = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g;
/** The attributes of a tag: { name: value } (names in lower case; the first of a name counts, as in a browser). */
function attrs(text) {
  const a = Object.create(null);
  for (const m of text.matchAll(ATTR)) { const k = m[1].toLowerCase(); if (!(k in a)) a[k] = spelled(m[2] ?? m[3] ?? m[4] ?? ''); }
  return a;
}

/** The largest side a `sizes` attribute declares ("16x16 32x32" → 32), 0 when it declares none (its first 200 characters are read). */
const declared = (sizes) => Math.max(0, ...String(sizes || '').slice(0, 200).toLowerCase().split(/\s+/).map((s) => { const m = /^(\d+)x(\d+)$/.exec(s); return m ? Math.max(Number(m[1]), Number(m[2])) : 0; }));
const ICONS = 64; // the icons of a page that are looked at, at the most (a page names a handful)

/** A picture written into the page itself (`data:image/…`), as bytes — or null. */
function inlined(href) {
  const m = /^data:image\/[a-z0-9.+-]+((?:;[^,;]*)*),(.*)$/is.exec(href);
  if (!m || m[2].length > PEEK.icon * 1.4) return null;
  try { return /;base64$/i.test(m[1]) ? Uint8Array.from(atob(m[2].replace(/\s+/g, '')), (c) => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[2])); } catch { return null; }
}

// (the <meta> that are read: the first of each name that holds words counts — a page has dozens of others)
const SAID_OF_ITSELF = new Set(['og:site_name', 'og:title', 'description', 'og:description', 'twitter:description', 'og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image']);

/**
 * What a page says of itself. `html`: its text (its top is enough); `at`: its address (a URL). → { name, line (as
 * written, not cut yet), from: { name, line }, icons: [{ url | bytes, from }] — the best first —, shot: { url | bytes,
 * from } | null — the picture it shows when it is shared (og:image, else twitter:image), as it is }.
 */
export function readPage(html, at) {
  // (what is in a comment, a script or a style sheet is not what the page says of itself)
  const text = plainOf(String(html || ''));
  const meta = Object.create(null), links = [];
  let base = at;
  for (const [tag, written] of tagsOf(text)) {
    const a = attrs(written);
    if (tag === 'meta') { const k = String(a.property || a.name || '').toLowerCase().trim(); if (SAID_OF_ITSELF.has(k) && typeof a.content === 'string' && !(k in meta) && anyWords(a.content)) meta[k] = a.content; }
    else if (tag === 'link' && a.rel && a.href) links.push(a);
    else if (tag === 'base' && a.href && base === at) { try { base = new URL(a.href, at); } catch { /* not an address */ } }
  }
  const title = words(spelled(titleOf(text)));
  const host = at.hostname.replace(/^www\./, '');
  const [name, nameFrom] = meta['og:site_name'] ? [words(meta['og:site_name']), 'og:site_name']
    : meta['og:title'] && nameIn(words(meta['og:title']), host) ? [nameIn(words(meta['og:title']), host), 'og:title']
    : nameIn(title, host) ? [nameIn(title, host), 'title'] : [host, 'address'];
  const lineFrom = ['description', 'og:description', 'twitter:description'].find((k) => meta[k]) || '';

  // the icons, the best first: (0) its apple-touch-icons and its PNG or SVG icons, the largest declared first — an
  // apple-touch-icon that declares nothing is 180 pixels a side, a PNG 32; an SVG has no size at all, and counts for
  // more than the small ones only: not every browser draws every SVG —, (1) the picture it shows when it is shared,
  // (2) its other icons, (3) the one every site may have at its root
  const icons = [], named = new Set(); // (named: the addresses already among them — an icon named twice is one)
  // (a picture it names: { url } — or { bytes }, written into the page itself —; null where the server will not go)
  const where = (href) => {
    if (/^\s*data:/i.test(href)) { const bytes = inlined(href.trim()); return bytes ? { bytes } : null; }
    try { const url = siteUrl(new URL(href, base).href); return url ? { url } : null; } catch { return null; } // (not an address)
  };
  const add = (href, from, rank, size) => {
    const pic = where(href);
    if (pic && !(pic.url && named.has(pic.url.href))) { if (pic.url) named.add(pic.url.href); icons.push({ ...pic, from, rank, size, n: icons.length }); }
  };
  let looked = 0;
  for (const a of links) {
    const rel = a.rel.toLowerCase().split(/\s+/), touch = rel.includes('apple-touch-icon') || rel.includes('apple-touch-icon-precomposed');
    if ((!touch && !rel.includes('icon')) || looked++ >= ICONS) continue;
    // (what kind of picture it names: what it says it is, the ending of its address, or what it is written with)
    const kind = `${String(a.type || '').toLowerCase()} .${(/\.([a-z0-9]+)(?:[?#]|$)/i.exec(a.href)?.[1] || '').toLowerCase()} ${(/^\s*data:(image\/[a-z+]+)/i.exec(a.href)?.[1] || '').toLowerCase()}`;
    const svg = /svg/.test(kind), png = /png/.test(kind), size = declared(a.sizes);
    if (touch) add(a.href, 'apple-touch-icon', 0, (size || 180) + 0.5);
    else add(a.href, 'icon', svg || png ? 0 : 2, size || (svg ? 100 : png ? 32 : 0));
  }
  const SHARED = ['og:image:secure_url', 'og:image', 'og:image:url', 'twitter:image'];
  for (const k of SHARED) if (meta[k]) { add(meta[k], 'og:image', 1, 0); break; }
  add('/favicon.ico', 'favicon.ico', 3, 0);
  icons.sort((a, b) => a.rank - b.rank || b.size - a.size || a.n - b.n);
  // the picture it shows when it is shared, whole — for the screen of the computer of a sky village: the first of them
  // the server may go to
  const sharedBy = SHARED.find((k) => meta[k] && where(meta[k])), shot = sharedBy ? { ...where(meta[sharedBy]), from: sharedBy === 'twitter:image' ? 'twitter:image' : 'og:image' } : null;
  return { name, line: lineFrom ? words(meta[lineFrom]) : '', from: { name: nameFrom, line: lineFrom === 'twitter:description' ? 'description' : lineFrom }, icons: icons.map(({ url, bytes, from }) => (bytes ? { bytes, from } : { url, from })), shot };
}

/** The text of a page from its bytes: in the alphabet its site, or the page itself, says it is written in (UTF-8 otherwise). */
function pageText(bytes, type) {
  const top = String.fromCharCode(...bytes.subarray(0, 2048));
  const said = /charset\s*=\s*["']?([\w-]+)/i.exec(type)?.[1] || /<meta[^>]+charset\s*=\s*["']?([\w-]+)/i.exec(top)?.[1] || 'utf-8';
  try { return new TextDecoder(said).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

/**
 * What kind of picture these bytes are, by what they begin with — never by what a site says they are: 'image/png',
 * 'image/jpeg', 'image/webp', 'image/gif', 'image/x-icon', 'image/bmp', 'image/avif', 'image/svg+xml' — or '':
 * not a picture (the page a site answers with when it has no icon, for one).
 */
export function pictureType(b) {
  if (!b || b.length < 16) return '';
  const s = (i, n) => String.fromCharCode(...b.subarray(i, i + n));
  if (b[0] === 0x89 && s(1, 3) === 'PNG') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (s(0, 4) === 'RIFF' && s(8, 4) === 'WEBP') return 'image/webp';
  if (s(0, 4) === 'GIF8') return 'image/gif';
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0 && b[4] >= 1 && b[4] <= 64 && b[5] === 0) return 'image/x-icon';
  if (s(0, 2) === 'BM' && b[6] === 0 && b[7] === 0 && b[8] === 0 && b[9] === 0) return 'image/bmp';
  if (s(4, 4) === 'ftyp' && /^avi[fs]$/.test(s(8, 4))) return 'image/avif';
  // (an SVG is text: its first tag, after what may stand before it — a declaration, a doctype, comments. A comment
  // ends at its first -->, and nowhere else: one that could run on into the next would give a few dozen comments
  // more ways of being read than there are seconds in a year, and each of them would be tried)
  if (/^\ufeff?\s*(?:<\?xml[^>]*\?>\s*)?(?:<!--(?:(?!-->)[\s\S])*-->\s*|<!doctype[^>]*>\s*)*<svg[\s>]/i.test(new TextDecoder().decode(b.subarray(0, 4096)))) return 'image/svg+xml';
  return '';
}

const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };

/** The pictures a site may share that are taken for the screen of a sky village's computer (the browser redraws them). */
const SHOT_KINDS = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif'];

/**
 * What the site at `address` says of itself: { url, name, line, icon: { type, data } | null, from: { name, line,
 * icon } } — and, `shot`: the form of a sky village asks for it, the picture it shares too (`shot`, `from.shot`).
 * Throws (a Refused: `why` says what stood in the way) when the address is not one to go to, or the page cannot be
 * had. `fetcher`: fetch, or what stands in for it; `timeout`: ms for the page, and again for its pictures.
 */
export async function peek(address, { fetcher = fetch, timeout = PEEK.timeout, name = PEEK.name, line = PEEK.line, shot = false } = {}) {
  const first = siteUrl(address);
  if (!first) throw new Refused('address');
  const page = await fetchOne(fetcher, first, 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1', PEEK.page, timeout);
  if (page.type && !/^(text\/(html|plain|xml)|application\/(xhtml\+xml|xml))\b/.test(page.type)) throw new Refused('page'); // (a picture, a PDF: not a page)
  const said = readPage(pageText(page.bytes, page.type), page.url);
  // its pictures, within one delay for them all: a picture asked for twice — the one it shares may be one of its
  // icons too — is fetched once
  const until = Date.now() + timeout, fetched = new Map();
  const picture = (c) => {
    if (c.bytes) return Promise.resolve({ bytes: c.bytes, over: c.bytes.length > PEEK.icon });
    if (!fetched.has(c.url.href)) { const got = fetchOne(fetcher, c.url, 'image/*,*/*;q=0.5', PEEK.icon, until - Date.now()); got.catch(() => {}); fetched.set(c.url.href, got); }
    return fetched.get(c.url.href);
  };
  // (the picture it shares, for a sky village: fetched at once, beside the icons — a PNG, a JPEG, a WebP, a GIF or an AVIF)
  const sharing = shot && said.shot ? picture(said.shot).then((got) => { const type = got.over ? '' : pictureType(got.bytes); return SHOT_KINDS.includes(type) ? { type, data: base64(got.bytes) } : null; }, () => null) : null;
  // its icon: the best that can be had, and is a picture — a few are tried
  let icon = null, iconFrom = '';
  for (const c of said.icons.slice(0, PEEK.tries)) {
    if (until - Date.now() < 100) break;
    try {
      const got = await picture(c);
      const type = got.over ? '' : pictureType(got.bytes);
      if (type) { icon = { type, data: base64(got.bytes) }; iconFrom = c.from; break; }
    } catch { /* that one cannot be had: the next */ }
  }
  const shared = sharing ? await sharing : null;
  return {
    url: cleanUrl(first.href), name: fit(said.name, name), line: fit(said.line, line), icon, ...(shot && { shot: shared }),
    from: { name: said.from.name, line: said.line ? said.from.line : '', icon: iconFrom, ...(shot && { shot: shared ? said.shot.from : '' }) },
  };
}

const SAID = {
  address: [400, 'The fair can only read a public site, at an address that starts with https://'],
  slow: [504, 'That site took too long to answer. Try again — or fill it in by hand.'],
  page: [502, 'There is no page to read at that address. Fill it in by hand.'],
  elsewhere: [502, 'That site sends its visitors somewhere the fair will not follow. Fill it in by hand.'],
  redirects: [502, 'That site sends its visitors from door to door, and the fair gave up. Fill it in by hand.'],
  error: [502, 'That site would not show its page. Check the address — or fill it in by hand.'],
  unreachable: [502, 'That site did not answer. Check the address — or fill it in by hand.'],
};
const room = (asked, most) => { const n = Math.floor(Number(asked)); return n >= 8 && n <= most ? n : most; };

/** May this address have a site read once more — and may everybody together, today? (Counted, whatever the answer.) */
export const mayPeek = (limiter, client, now = Date.now()) => allowed(limiter, 'peek', client, now) && limiter.allow('peek:day', ...LIMITS.peekDay, now);

/**
 * What the form is told, once the limits are passed (`body`: what it sent, { url, name?, line?, shot? }): the three
 * things found — four, `shot: true` —, or why there are none — an answer, { status, body }. The Worker of Cloudflare
 * answers with it itself (the notebook only says whether the address may ask: see the top of this file), the Node
 * server through peekRoute.
 */
export async function peekAnswer(body, fetcher = fetch) {
  try {
    return out(200, { ok: true, ...(await peek(body?.url, { fetcher, name: room(body?.name, PEEK.name), line: room(body?.line, PEEK.line), shot: body?.shot === true })) });
  } catch (err) {
    const [status, error] = SAID[err instanceof Refused ? err.why : 'unreachable'] || SAID.unreachable;
    return out(status, { error });
  }
}

/** Answers POST /api/sponsor/peek; returns nothing for any other path. */
export async function peekRoute(req, ctx) {
  if (req.path !== '/api/sponsor/peek') return null;
  if (req.method !== 'POST') return out(405, { error: 'Method not allowed.' }, { Allow: 'POST' });
  if (!mayPeek(ctx.limiter, req.client, ctx.now())) return out(429, { error: 'Too many requests.' }, { 'Retry-After': '60' });
  return peekAnswer(req.body, ctx.fetch || fetch);
}
