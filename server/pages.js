// The pages the server writes itself, for everybody — people and search engines alike: the sponsors of the fair,
// each with a link to their site (GET /sponsors), the rules a sponsor's place follows (GET /rules: wordsHtml, from
// src/app/rules.js), the questions people ask and their answers (GET /faq, from src/app/faq.js), and the two files a
// search engine asks for first at the root of a site (GET /robots.txt, GET /sitemap.xml). Both hosts answer them through route() (routes.js). On
// Cloudflare the files of the site are served before the Worker runs: these paths are named in wrangler.jsonc
// (`run_worker_first`), and the Worker keeps each answer in Cloudflare's cache for as long as it says, so that a
// crawler that comes back does not wake the notebook.
//
// Why a page at all: everywhere else the sponsors' links are inside the game — painted in 3D, opened by a script —
// or in its JSON API, and a search engine follows none of them. Here each is a plain <a href> in plain HTML. A
// link that was paid for must say so — rel="sponsored": Google asks it of every paid link, and one that does not
// say it risks a penalty for both sites —, so this page passes no vote of confidence on anybody: it lists who
// pays for the fair, for anyone to read and follow.
//
// Who is on it: whoever the wall of thanks thanks, in its order (src/app/thanks.js, from what GET /api/shop shows
// a visitor: liveSlots in shop.js) — the panels of the games, the backdrop, the gondolas, the beach huts, the sky
// villages; not the plaques of the companions (they are for pets, by people). Nothing a sponsor wrote is trusted:
// every word is escaped. Beside each: what it has put in, and how often its site was opened from the fair (what the
// wall of thanks says in the game: rankSponsors). The page runs one script, its own, of a few lines (CLICK_SCRIPT): a
// link opened from the page is counted as one opened from the game is (POST /api/click) — a direct link still, for
// people and search engines alike. The headers let that script run and no other (its hash), and let it tell this
// site and no other. The pages of words (/rules, /faq) run none at all.
//
// The same page with imaginary sponsors — a hundred made-up companies on every place (src/app/crowd.js: the very ones
// the game shows the administrator with ?crowd=100) — is /sponsors?preview=100: for the owner to see a full one.
// Nothing of the store is read for it; it is never kept (no-store — on Cloudflare the Worker writes it itself and
// keeps it out of the cache of the real one) nor listed by search engines (noindex), says at its top that nothing on
// it is real, and its links lead nowhere (their sites end in .invalid, a name kept for what can never exist).
import { liveSlots } from './shop.js';
import { BOARDS as GAME_NAMES } from './catalog.js';
import { rankSponsors } from '../src/app/thanks.js';
import { RULES } from '../src/app/rules.js';
import { readRelease } from './release.js';
import { FAQ } from '../src/app/faq.js';
import { LEGAL } from '../src/app/legal.js';
import { crowd, crowdCount, markSvg } from '../src/app/crowd.js';

/** The paths answered here (the hosts send them to route(); wrangler.jsonc names them in `run_worker_first`). */
export const PUBLIC_PAGES = ['/sponsors', '/rules', '/faq', '/robots.txt', '/sitemap.xml'];
/** How long a browser, or Cloudflare, may keep the page of the sponsors (s): a new sponsor shows within that. */
export const PAGE_MAX_AGE = 300;
const FILE_MAX_AGE = 3600; // (robots.txt and the sitemap: they change with a delivery only)

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const bytes = (text) => new TextEncoder().encode(text);
/** The address of the site, as the request came — only when it looks like one (it goes in the page as it is). */
const siteOf = (req) => (/^https?:\/\/[a-z0-9.-]+(:\d{1,5})?$/i.test(req.site || '') ? req.site : '');

/** The initials of a sponsor without a logo, on a colour drawn from its name (as the list at the foot of the wall: Hud.thanks). */
function initials(name) {
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  // (the first letter of each of its first two words — a word without a letter or a figure, "&", is passed over)
  const words = String(name).trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  return { hue: h % 360, letters: words.slice(0, 2).map((w) => /[\p{L}\p{N}]/u.exec(w)[0]).join('').toUpperCase() };
}

/**
 * What the page of the sponsors runs — all of it: a link to a sponsor's site that is opened (the left button, the
 * middle one, the keyboard) is counted on the place that gave the link, as in the game (POST /api/click { slot }: the
 * same address counts once every ten minutes for a place, wherever the click came from). The link itself is left
 * alone — it opens the sponsor's site directly. Without scripts the page works all the same, and nothing is counted.
 */
export const CLICK_SCRIPT = "function c(e){var a=e.target&&e.target.closest&&e.target.closest('a[data-slot]');if(a&&(e.type==='click'||e.button===1))try{navigator.sendBeacon('/api/click',JSON.stringify({slot:a.getAttribute('data-slot')}))}catch(x){}}addEventListener('click',c);addEventListener('auxclick',c);";
/** "1 click", "1,204 clicks" — nothing for none (as the wall of thanks of the game: a sponsor nobody has opened yet is not told so in public). */
const clickWords = (n) => (n > 0 ? `${Math.floor(n).toLocaleString('en-US')}\u00a0click${Math.floor(n) === 1 ? '' : 's'}` : '');

/**
 * The page of the sponsors. `rows`: what rankSponsors() gives (the most generous first); `site`: the address of the
 * site ('' when it is not known: the page then names nothing by its whole address). `preview`: { n, marks } — the page
 * with imaginary sponsors (crowdPage): their logos are `marks` (src/app/crowd.js), written in SVG; nothing is counted
 * there (no script, no place named on a link).
 */
export function sponsorsHtml(rows, site = '', preview = null) {
  const n = rows.length, title = preview ? 'Preview: the sponsors of Atomic Oasis' : 'The sponsors of Atomic Oasis';
  const line = n ? `${n === 1 ? 'One company keeps' : `${n} companies keep`} Atomic Oasis, a 3D fair at the end of the world, free to play for everybody. A link to each of their sites.` : 'Atomic Oasis, a 3D fair at the end of the world, is free to play for everybody. Its sponsors keep it that way.';
  const item = (r, i) => {
    const drawn = preview && r.logo ? preview.marks[r.logo] : null;
    const mark = drawn ? `<span class="mark drawn">${markSvg(drawn, 56)}</span>`
      : r.logo && !preview ? `<span class="mark"><img src="${esc(r.logo)}" alt="" width="56" height="56" loading="lazy" decoding="async"></span>`
        : (() => { const m = initials(r.name); return `<span class="mark mono" style="background:hsl(${m.hue} 52% 40%)" aria-hidden="true">${esc(m.letters)}</span>`; })();
    // (data-slot: the place a click is counted on — the one that gave the link; see CLICK_SCRIPT)
    const name = r.url ? `<a class="name" href="${esc(r.url)}" rel="sponsored noopener" target="_blank"${preview || !r.first ? '' : ` data-slot="${esc(r.first)}"`}>${esc(r.name)}</a>` : `<span class="name">${esc(r.name)}</span>`;
    const meta = [r.where, r.site].filter(Boolean).map(esc).join(' · ');
    // (what it has put in, as the wall of thanks says it: "$1,200", "$29" over "a month · $87 so far", or "partner of
    // the fair" — and, under it, how often its site was opened)
    const more = r.figure ? [r.unit, r.note].filter(Boolean).join(' · ') : r.note, opened = r.url ? clickWords(r.clicks) : '';
    const gives = r.figure || more || opened ? `<p class="gives">${r.figure ? `<b>${esc(r.figure)}</b>` : ''}${more ? `<span>${esc(more)}</span>` : ''}${opened ? `<span class="clicks">${esc(opened)}</span>` : ''}</p>` : '';
    return `<li${i < 3 ? ` class="top${i + 1}"` : ''}><span class="rank" aria-hidden="true">${i + 1}</span>${mark}<div class="who">${name}${r.tagline ? `<p class="line">${esc(r.tagline)}</p>` : ''}${meta ? `<p class="meta">${meta}</p>` : ''}</div>${gives}</li>`;
  };
  const list = n
    ? `<ol class="list" role="list">${rows.map(item).join('')}</ol>`
    : '<p class="none">Nobody sponsors the fair yet. The first name on this page could be yours.</p>';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${preview ? '<meta name="robots" content="noindex, nofollow">\n' : ''}<meta name="description" content="${esc(line)}">
${site && !preview ? `<link rel="canonical" href="${esc(site)}/sponsors">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Atomic Oasis">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${esc(line)}">
<meta property="og:url" content="${esc(site)}/sponsors">
<meta property="og:image" content="${esc(site)}/share.jpg">
` : ''}<meta name="theme-color" content="#1b1340">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
:root { color-scheme: dark; --ink: #f6f1e4; --dim: rgba(246, 241, 228, 0.76); --line: rgba(246, 231, 200, 0.18); --gold: #f2c14e; --red: #c8102e; --cream: #f6e7c8; }
* { box-sizing: border-box; }
html { background: #150f38; }
body { margin: 0; min-height: 100vh; color: var(--ink); font: 16px/1.5 'Avenir Next', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif;
  background: radial-gradient(60% 34% at 50% 104%, rgba(242, 193, 78, 0.22), rgba(242, 193, 78, 0) 70%), linear-gradient(180deg, #150f38 0%, #241650 55%, #3b1d4e 100%); }
.awning { height: 26px; background: repeating-linear-gradient(90deg, var(--red) 0 26px, var(--cream) 26px 52px); border-bottom: 4px solid var(--gold); }
main { max-width: 760px; margin: 0 auto; padding: 0 16px 48px; }
header { padding: 30px 0 6px; text-align: center; }
h1 { margin: 0; font: 700 clamp(30px, 6vw, 46px)/1.1 Georgia, 'Times New Roman', serif; color: var(--gold); text-shadow: 0 3px 0 #7a0a1c; text-wrap: balance; }
h1 em { font-style: normal; color: var(--cream); }
.lead { margin: 12px auto 0; max-width: 36em; color: var(--dim); text-wrap: pretty; }
.play { display: inline-block; margin-top: 18px; padding: 11px 22px; border-radius: 999px; background: var(--gold); color: #1b1340; font-weight: 800; text-decoration: none; }
.play:hover { background: #ffd46b; }
a:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; border-radius: 4px; }
.list { list-style: none; margin: 28px 0 0; padding: 0; display: grid; gap: 10px; }
.list li { display: grid; grid-template-columns: 28px 56px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 12px 16px 12px 10px; border-radius: 14px; background: rgba(20, 14, 46, 0.72); border: 1px solid var(--line); }
.list li.top1 { border-color: #f2c14e; } .list li.top2 { border-color: #c9d1dc; } .list li.top3 { border-color: #d6915a; }
.rank { color: var(--dim); font: 800 15px/1 system-ui, sans-serif; text-align: center; font-variant-numeric: tabular-nums; }
.top1 .rank { color: #f2c14e; } .top2 .rank { color: #c9d1dc; } .top3 .rank { color: #d6915a; }
.mark { display: grid; place-items: center; width: 56px; height: 56px; border-radius: 12px; overflow: hidden; background: #fbf7ec; }
.mark img { display: block; width: 100%; height: 100%; object-fit: contain; }
.mark.mono { color: #fff; font: 800 20px/1 system-ui, sans-serif; letter-spacing: 0.02em; }
.mark.drawn { background: none; }
.mark.drawn svg { display: block; width: 100%; height: 100%; }
.preview { margin: 0; padding: 12px 16px 12px 22px; position: relative; background: #2a2208; color: #fbe7a9; font-size: 14px; border-bottom: 1px solid rgba(242, 193, 78, 0.6); }
.preview::before { content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 8px; background: repeating-linear-gradient(-45deg, #f2c14e 0 7px, #1b1405 7px 14px); }
.preview p { max-width: 760px; margin: 0 auto; }
.preview b { color: var(--gold); letter-spacing: 0.08em; text-transform: uppercase; }
.preview a { color: var(--gold); }
.name { font-size: 18px; font-weight: 800; color: var(--ink); overflow-wrap: anywhere; }
a.name { text-decoration-color: rgba(242, 193, 78, 0.65); text-underline-offset: 3px; }
a.name:hover { color: var(--gold); }
a.name::after { content: ' \\2197' / ''; color: var(--gold); font-weight: 600; }
.line { margin: 2px 0 0; color: var(--dim); overflow-wrap: anywhere; }
.meta { margin: 3px 0 0; color: var(--dim); font-size: 13px; opacity: 0.88; overflow-wrap: anywhere; }
.gives { margin: 0; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; text-align: right; }
.gives b { font: 800 22px/1 Georgia, 'Times New Roman', serif; color: #ffd24a; white-space: nowrap; font-variant-numeric: tabular-nums; }
.gives span { color: var(--dim); font-size: 12px; white-space: nowrap; }
.gives .clicks { color: var(--ink); font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
.none { margin: 28px 0 0; padding: 18px; border-radius: 14px; border: 1px solid var(--line); text-align: center; color: var(--dim); }
.join { margin: 30px 0 0; padding: 16px 18px; border-radius: 14px; border: 1px dashed rgba(242, 193, 78, 0.55); background: rgba(242, 193, 78, 0.07); }
.join h2 { margin: 0 0 6px; font: 700 20px/1.2 Georgia, 'Times New Roman', serif; color: var(--gold); }
.join p { margin: 0; color: var(--dim); }
footer { margin-top: 30px; color: var(--dim); font-size: 13px; text-align: center; }
footer a { color: var(--gold); }
@media (max-width: 480px) {
  .list li { grid-template-columns: 46px minmax(0, 1fr); gap: 6px 12px; padding-left: 12px; }
  .rank { display: none; }
  .mark { width: 46px; height: 46px; }
  .gives { grid-column: 2; flex-direction: row; align-items: baseline; gap: 7px; text-align: left; }
  .gives b { font-size: 18px; }
  .gives span { white-space: normal; }
}
</style>
</head>
<body>
${preview ? `<div class="preview" role="note"><p><b>Preview</b> — ${preview.n} imaginary sponsors, made up to show this page full, as if the game had gone viral. None of them exists, their links lead nowhere, nothing here is sold, and search engines are told to leave this page alone. <a href="/sponsors">The real page of the sponsors</a>.</p></div>
` : ''}<div class="awning" aria-hidden="true"></div>
<main>
<header>
<h1>Thanks to them, <em>Atomic Oasis</em> is free</h1>
<p class="lead">${n ? `${n === 1 ? 'One company keeps' : `${n} companies keep`} the fair open to everybody, for nothing — the most generous first. Each name opens its site, in a new tab; beside it, what it has put in, and how many times its site was opened from the fair.` : 'The fair is open to everybody, for nothing: its sponsors keep it that way.'}</p>
<a class="play" href="/">Play Atomic Oasis</a>
</header>
${list}
<section class="join">
<h2>Your brand here?</h2>
<p>In the game, walk to the Trading Post at the foot of the pier: the panel of a game goes to the highest bid; a gondola of the big wheel, a beach hut and more are bought once and kept for good. Every sponsor is listed on this page, with a link to their site. What a place may show and link to: <a href="/rules">the rules for sponsors</a>.</p>
</section>
<footer>
<p>${preview ? 'In the real page, these are paid links: every company on it pays for its place at the fair. Here, none of them exists.' : 'These are paid links: every company on this page pays for its place at the fair. The clicks are those counted in the game and on this page: a number, and nothing about who clicked.'}</p>
<p><a href="/">Atomic Oasis</a> · <a href="/rules">The rules for sponsors</a> · <a href="/faq">Questions and answers</a> · <a href="/opendata/">The game in figures</a></p>
</footer>
</main>
${preview ? '' : `<script>${CLICK_SCRIPT}</script>
`}</body>
</html>
`;
}

// ---------------------------------------------------------------------------------- the pages of words
/** Words, escaped — a page of the site they name (/rules, /sponsors, /faq) becomes a link to it. */
const words = (text) => esc(text).replace(/(^|[\s(])\/(rules|sponsors|faq)(?![\w/])/g, (all, before, page) => `${before}<a href="/${page}">/${page}</a>`);
/** A paragraph, or a list (an array) — as the texts of src/app (rules.js, faq.js, legal.js) are written. */
const block = (b) => (Array.isArray(b) ? `<ul>${b.map((li) => `<li>${words(li)}</li>`).join('')}</ul>` : `<p>${words(b)}</p>`);
const slug = (title) => String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * A page of words — the rules for sponsors, and whatever is written the same way: the head (a title, a line, its own
 * address for search engines), the awning, then `main` (HTML, already escaped) and a foot. No script, as on the page
 * of the sponsors; the same colours.
 */
function wordsHtml({ path, title, line, site = '', main, foot = '', sponsors = true }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — Atomic Oasis</title>
<meta name="description" content="${esc(line)}">
${site ? `<link rel="canonical" href="${esc(site)}${path}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Atomic Oasis">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(line)}">
<meta property="og:url" content="${esc(site)}${path}">
<meta property="og:image" content="${esc(site)}/share.jpg">
` : ''}<meta name="theme-color" content="#1b1340">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
:root { color-scheme: dark; --ink: #f6f1e4; --dim: rgba(246, 241, 228, 0.78); --line: rgba(246, 231, 200, 0.18); --gold: #f2c14e; --red: #c8102e; --cream: #f6e7c8; }
* { box-sizing: border-box; }
html { background: #150f38; }
body { margin: 0; min-height: 100vh; color: var(--ink); font: 16px/1.6 'Avenir Next', 'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif;
  background: radial-gradient(60% 34% at 50% 104%, rgba(242, 193, 78, 0.18), rgba(242, 193, 78, 0) 70%), linear-gradient(180deg, #150f38 0%, #241650 55%, #3b1d4e 100%); }
.awning { height: 26px; background: repeating-linear-gradient(90deg, var(--red) 0 26px, var(--cream) 26px 52px); border-bottom: 4px solid var(--gold); }
main { max-width: 760px; margin: 0 auto; padding: 0 18px 56px; }
header { padding: 30px 0 4px; text-align: center; }
h1 { margin: 0; font: 700 clamp(30px, 6vw, 44px)/1.12 Georgia, 'Times New Roman', serif; color: var(--gold); text-shadow: 0 3px 0 #7a0a1c; text-wrap: balance; }
.lead { margin: 14px auto 0; max-width: 38em; color: var(--dim); text-wrap: pretty; }
h2 { margin: 40px 0 12px; font: 700 26px/1.2 Georgia, 'Times New Roman', serif; color: var(--gold); text-wrap: balance; }
h3 { margin: 26px 0 6px; font: 700 18px/1.3 Georgia, 'Times New Roman', serif; color: var(--cream); }
p, ul, ol { margin: 0 0 12px; color: var(--dim); overflow-wrap: anywhere; }
ul { padding-left: 22px; } li { margin: 0 0 6px; }
a { color: var(--gold); text-underline-offset: 3px; }
a:focus-visible { outline: 3px solid var(--gold); outline-offset: 3px; border-radius: 4px; }
.cards { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; counter-reset: rule; }
.cards li { margin: 0; padding: 14px 16px 14px 58px; position: relative; border-radius: 14px; background: rgba(20, 14, 46, 0.72); border: 1px solid var(--line); color: var(--dim); }
.cards li::before { counter-increment: rule; content: counter(rule); position: absolute; left: 14px; top: 13px; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: var(--gold); color: #1b1340; font: 800 15px/1 system-ui, sans-serif; }
.cards.plain li { padding-left: 16px; } .cards.plain li::before { content: none; }
.cards b { display: block; color: var(--ink); font-size: 17px; }
.note { margin: 14px 0 0; padding: 12px 16px; border-radius: 14px; border: 1px dashed rgba(242, 193, 78, 0.55); background: rgba(242, 193, 78, 0.07); }
.toc { margin: 22px 0 0; padding: 14px 18px; border-radius: 14px; border: 1px solid var(--line); background: rgba(20, 14, 46, 0.5); }
.toc p { margin: 0 0 6px; color: var(--ink); font-weight: 700; } .toc ul { margin: 0; columns: 2 220px; list-style: none; padding: 0; } .toc li { break-inside: avoid; }
.play { display: inline-block; margin-top: 18px; padding: 11px 22px; border-radius: 999px; background: var(--gold); color: #1b1340; font-weight: 800; text-decoration: none; }
.play:hover { background: #ffd46b; }
footer { margin-top: 38px; padding-top: 18px; border-top: 1px solid var(--line); color: var(--dim); font-size: 13px; text-align: center; }
footer p { margin: 0 0 6px; }
</style>
</head>
<body>
<div class="awning" aria-hidden="true"></div>
<main>
${main}
<footer>
${foot}<p><a href="/">Atomic Oasis</a> · <a href="/faq">Questions and answers</a>${sponsors ? ' · <a href="/sponsors">Our sponsors</a> · <a href="/rules">The rules for sponsors</a>' : ''} · <a href="/opendata/">The game in figures</a></p>
</footer>
</main>
</body>
</html>
`;
}

/** The page of the rules for sponsors (src/app/rules.js): what a place may link to, what happens once it is paid, the small print. */
export function rulesHtml(site = '', { sponsors = true } = {}) {
  const r = RULES(), mail = LEGAL.contact;
  const main = `<header>
<h1>${esc(r.title)}</h1>
<p class="lead">${esc(r.lead)}</p>
</header>
<section id="links">
<h2>${esc(r.links.title)}</h2>
<ol class="cards">${r.links.rules.map(([rule, more]) => `<li><b>${esc(rule)}</b>${esc(more)}</li>`).join('')}</ol>
<p class="note">${esc(r.links.note)}</p>
</section>
<section id="after-you-pay">
<h2>${esc(r.after.title)}</h2>
<ul class="cards plain">${r.after.rules.map((rule) => `<li>${esc(rule)}</li>`).join('')}</ul>
</section>
<section id="small-print">
<h2>The small print</h2>
<nav class="toc" aria-label="The small print, by subject"><p>In this part</p><ul>${r.terms.map((t) => `<li><a href="#${slug(t.title)}">${esc(t.title)}</a></li>`).join('')}</ul></nav>
${r.terms.map((t) => `<h3 id="${slug(t.title)}">${esc(t.title)}</h3>\n${t.text.map(block).join('\n')}`).join('\n')}
</section>
${sponsors ? '<p style="text-align:center"><a class="play" href="/sponsors">See who sponsors the fair</a></p>' : ''}`;
  const foot = `<p>These rules are part of the terms of use of Atomic Oasis (in the game: Settings, then Terms). Last updated: ${esc(r.updated)}.${mail ? ` A question about them: <a href="mailto:${esc(mail)}">${esc(mail)}</a>.` : ''}</p>
`;
  return wordsHtml({ path: '/rules', title: r.title, line: 'What a sponsor\'s place at Atomic Oasis may show and link to — a site or an X handle; no chats, no adult content, no gambling, no shorteners —, what happens once it is paid, and the small print.', site, main, foot, sponsors });
}

/** The page of the questions people ask (src/app/faq.js): what the game is, how one plays, the shop, the sponsors, privacy, help. */
export function faqHtml(site = '', { sponsors = true } = {}) {
  const parts = FAQ().filter((part) => sponsors || part.id !== 'sponsors'), mail = LEGAL.contact, id = (part, q) => `${part.id}-${slug(q.q)}`.slice(0, 80);
  const main = `<header>
<h1>Questions and answers</h1>
<p class="lead">Atomic Oasis is a 3D fair at the end of the world, free to play in a web browser. What people ask about it most, answered in plain words.</p>
<a class="play" href="/">Play Atomic Oasis</a>
</header>
<nav class="toc" aria-label="The questions, by subject"><p>On this page</p><ul>${parts.map((part) => `<li><a href="#${part.id}">${esc(part.title)}</a></li>`).join('')}</ul></nav>
${parts.map((part) => `<section id="${part.id}">
<h2>${esc(part.title)}</h2>
${part.questions.map((q) => `<h3 id="${id(part, q)}">${esc(q.q)}</h3>\n${q.a.map(block).join('\n')}`).join('\n')}
</section>`).join('\n')}`;
  const foot = `<p>Last updated: ${esc(LEGAL.updated)}.${mail ? ` A question that is not here: <a href="mailto:${esc(mail)}">${esc(mail)}</a>, or Help &#38; support in the settings of the game.` : ''}</p>
`;
  return wordsHtml({ path: '/faq', title: 'Questions and answers', line: 'Atomic Oasis, a 3D fair at the end of the world, free in a web browser: what it is, how to play, the shop and the Game Pass, ' + (sponsors ? 'how to sponsor it, ' : '') + 'what it knows about you, and where to get help.', site, main, foot, sponsors });
}

/** What a search engine may read: everything but the API and the back office — and where the sitemap is. */
export const robotsTxt = (site = '') => `# Atomic Oasis: the game, the page of its sponsors and its figures are for everybody to read.
User-agent: *
Disallow: /api/
Disallow: /admin
Allow: /
${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`;

/** The pages of the site worth listing: the game, the questions people ask, its sponsors, the rules they follow, its figures (a sitemap names them by their whole address). */
export const sitemapXml = (site, { sponsors = true } = {}) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/faq', ...(sponsors ? ['/sponsors', '/rules'] : []), '/opendata/'].map((p) => `  <url><loc>${esc(site)}${p}</loc></url>`).join('\n')}
</urlset>
`;

// (no script runs on the pages of words, nor on the preview of the sponsors, and nothing but the fair's own pictures is
// loaded; none may be framed. The sites they link to are told the visit came from the fair — the address of the site,
// never the page)
const POLICY = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
const PAGE_HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'Content-Type': 'text/html; charset=utf-8',
  'Content-Security-Policy': POLICY,
  'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY',
};
// (the page of the sponsors runs its own few lines — CLICK_SCRIPT, named by its hash: no other script may run, whatever
// got into the page — and they may speak to this site only: the click they count)
let sponsorsPolicy = null;
async function sponsorsHeaders() {
  if (!sponsorsPolicy) {
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes(CLICK_SCRIPT)));
    sponsorsPolicy = `${POLICY}; script-src 'sha256-${btoa(String.fromCharCode(...hash))}'; connect-src 'self'`;
  }
  return { ...PAGE_HEADERS, 'Content-Security-Policy': sponsorsPolicy };
}

/**
 * The page of the sponsors with `asked` imaginary sponsors (/sponsors?preview=100: crowdCount — from 1 to 100) — the very
 * ones the game shows the administrator with ?crowd=100 (src/app/crowd.js). Nothing is read for it, and it is kept by
 * nobody (no-store) nor listed by any search engine (noindex): the Worker answers it itself (cloudflare/worker.js).
 */
export function crowdPage(asked, site = '') {
  const made = crowd(crowdCount(asked));
  return {
    status: 200, bytes: bytes(sponsorsHtml(rankSponsors(made.slots, GAME_NAMES), site, { n: made.n, marks: made.marks })),
    headers: { ...PAGE_HEADERS, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' },
  };
}

/**
 * The owner's switch `sponsors` (src/app/config.js): off, the page of the sponsors is not there, the sitemap does not
 * name it nor the rules for sponsors, and the questions and answers leave their part out. (The rules stay where they
 * are: those who hold a place agreed to them.) The pages of words are kept an hour: they follow within the hour.
 */
const sponsorsOn = async (ctx) => { try { return (await readRelease(ctx)).release.sponsors !== false; } catch { return true; } };

/** Answers the pages above; returns nothing for any other path. */
export async function pagesRoute(req, ctx) {
  if (!PUBLIC_PAGES.includes(req.path)) return null;
  if (req.method !== 'GET' && req.method !== 'HEAD') return { status: 405, body: { error: 'Method not allowed.' }, headers: { Allow: 'GET, HEAD' } };
  const site = siteOf(req), plain = { 'X-Content-Type-Options': 'nosniff' };
  if (req.path === '/robots.txt') return { status: 200, bytes: bytes(robotsTxt(site)), headers: { ...plain, 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': `public, max-age=${FILE_MAX_AGE}` } };
  if (req.path === '/sitemap.xml') {
    // (a sitemap names whole addresses: without the site's own, there is nothing to list)
    if (!site) return { status: 404, body: { error: 'Not found.' }, headers: {} };
    return { status: 200, bytes: bytes(sitemapXml(site, { sponsors: await sponsorsOn(ctx) })), headers: { ...plain, 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': `public, max-age=${FILE_MAX_AGE}` } };
  }
  // (the pages of words change with a delivery only: kept an hour, as the two files above)
  if (req.path === '/rules') return { status: 200, bytes: bytes(rulesHtml(site, { sponsors: await sponsorsOn(ctx) })), headers: { ...PAGE_HEADERS, 'Cache-Control': `public, max-age=${FILE_MAX_AGE}` } };
  if (req.path === '/faq') return { status: 200, bytes: bytes(faqHtml(site, { sponsors: await sponsorsOn(ctx) })), headers: { ...PAGE_HEADERS, 'Cache-Control': `public, max-age=${FILE_MAX_AGE}` } };
  // (the page of the sponsors, while their switch is off: there is no such page — not kept, so that it is back the moment the switch is)
  if (!(await sponsorsOn(ctx))) return { status: 404, body: { error: 'Not found.' }, headers: { 'Cache-Control': 'no-store' } };
  if (req.query?.has('preview')) return crowdPage(req.query.get('preview'), site); // (imaginary sponsors: see crowdPage)
  const rows = rankSponsors(await liveSlots(ctx), GAME_NAMES);
  return { status: 200, bytes: bytes(sponsorsHtml(rows, site)), headers: { ...(await sponsorsHeaders()), 'Cache-Control': `public, max-age=${PAGE_MAX_AGE}` } };
}
