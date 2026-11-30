// The window of the sky villages, in the manner of the Trading Post (SponsorsView.js, whose frame and buttons it
// wears): the fifty villages on cards — each with its mark (the logo of whoever holds it; its emblem, or a
// mountain in its colours, while it is for sale), its name and its line, how high it stands and what it costs —
// or that it is sold —, how many people have visited it and, for one with a site, how many times that site was
// opened from the game; a lock on one its holder keeps for those who have its password; and the way to go there, to
// buy it, to open its site.
//
//   view.open({ sections, count, note })
//     sections: [{ title, cards: [{ id, name, line, state: 'sale' | 'sold' | 'mine' | 'taken' | 'demo', here (one
//                stands in it), logo (an address) | null, emblem (a name of zones/sky/emblems.js) | null,
//                color [r, g, b] (0 to 1), price (words), level (1 to 10: its height among the others), height (m),
//                visits, clicks (null: it has no site), locked (private: a password at its gate),
//                acts: [{ label, kind: 'go' | 'buy' | 'site' | 'own', run }] }] }]
//     count:    { sale (how many are for sale), of (how many there are), list (how many times the list was looked at) }
//     note:     a line under the title, instead of the usual one
//   view.counts({ visits, list }) — the counts, once the server has told them (the window is opened at once)
//
// Nothing a sponsor wrote is ever read as HTML: it is set as text; a logo is a picture served by the game.
import { drawEmblem } from '../world/zones/sky/emblems.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const TAGS = { sale: 'For sale', sold: 'Sold', mine: 'Yours', taken: 'Taken', demo: 'Demo' };
const count = (n) => Number(n || 0).toLocaleString('en-US');
const rgb = (c, k = 1) => `rgb(${c.map((q) => Math.round(Math.min(1, q * k) * 255)).join(',')})`;
// (a mountain with a temple on its top, in white on the colours of the village: the mark of one for sale)
// (a padlock, beside the name of a private village)
const LOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.6 7.2V5.1a3.4 3.4 0 0 1 6.8 0v2.1" fill="none" stroke="currentColor" stroke-width="2"/><rect x="2.6" y="7" width="10.8" height="8" rx="1.6" fill="currentColor"/></svg>';
const MOUNTAIN = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M1 60 L21 30 L28 38 L41 19 L63 60 Z" fill="rgba(255,255,255,0.93)"/><path d="M41 19 L47 28 L43 27 L40 31 L36 26 Z M21 30 L25 36 L22 35 L19 38 L17 35 Z" fill="rgba(0,0,0,0.14)"/><path d="M33.5 13.5 Q41 8.5 48.5 13.5 L45.5 13.5 L45.5 17.5 L36.5 17.5 L36.5 13.5 Z" fill="#fff"/><path d="M41 6 L42 9 L40 9 Z" fill="#fff"/></svg>';

export class VillagesView {
  /** @param root where the window is laid (the interface of the game) */
  constructor(root) {
    this.handlers = {};
    this.el = el('div', 'trading villages');
    this.el.innerHTML = `
      <div class="tp-rays" aria-hidden="true"></div>
      <div class="tp-sheet" role="dialog" aria-modal="true" aria-label="The sky villages" tabindex="-1">
        <header class="tp-head">
          <div class="tp-title"><h2>The Sky <em>Villages</em></h2><p class="tp-lead"></p></div>
          <div class="tp-count" aria-live="polite"></div>
          <button type="button" class="tp-x">Close <kbd>Esc</kbd></button>
        </header>
        <div class="tp-scroll"></div>
      </div>`;
    root.append(this.el);
    this.sheet = this.el.querySelector('.tp-sheet');
    this.scroll = this.el.querySelector('.tp-scroll');
    this.el.querySelector('.tp-x').onclick = () => this.close();
    this.el.addEventListener('pointerdown', (e) => { if (e.target === this.el) this.close(); });
    this.el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') this.close(); });
    this.el.addEventListener('keyup', (e) => e.stopPropagation());
    for (const ev of ['mousedown', 'touchstart', 'wheel']) this.el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  }

  on(name, fn) { this.handlers[name] = fn; return this; }
  get isOpen() { return this.el.classList.contains('on'); }

  open({ sections = [], count: c = {}, note = '' } = {}) {
    this.el.classList.add('on');
    this.el.querySelector('.tp-lead').textContent = note || 'Others invented pay-per-view. We invented pay FOR view: fifty mountain tops, one of each — the higher, the dearer. Each is a place online to gather your whole team: open to anybody, or private, behind a password at its gate. Pick one and you are carried there: looking is free.';
    this._head(c);
    this.scroll.textContent = '';
    this.cards = new Map(); // id → its counts on its card
    for (const sec of sections) {
      if (!sec.cards.length) continue;
      this.scroll.append(el('h3', 'tp-also', `${sec.title} · ${sec.cards.length}`));
      const grid = el('div', 'vl-grid');
      for (const v of sec.cards) grid.append(this._card(v));
      this.scroll.append(grid);
    }
    this.scroll.scrollTop = 0;
    this.sheet.focus({ preventScroll: true });
  }

  /** The counts the server told: { visits: { <village>: n }, list: n }. */
  counts({ visits = {}, list } = {}) {
    if (!this.isOpen) return;
    for (const [id, figure] of this.cards || []) { const n = visits[id] || 0; figure.textContent = count(n); figure.nextSibling.textContent = ` visit${n === 1 ? '' : 's'}`; }
    if (Number.isFinite(list)) this._head({ ...this.figures, list });
  }

  _head(c) {
    this.figures = c;
    const box = this.el.querySelector('.tp-count');
    box.textContent = '';
    box.append(el('b', '', String(c.sale ?? 0)), el('span', '', ` of ${c.of ?? 0} for sale`));
    if (c.list) box.append(el('span', 'vl-views', ' · '), el('b', '', count(c.list)), el('span', '', ` view${c.list === 1 ? '' : 's'} of this list`));
  }

  _card(v) {
    const card = el('article', `vl-card is-${v.state}${v.here ? ' is-here' : ''}`);
    card.dataset.id = v.id;
    card.style.setProperty('--vc', rgb(v.color, 1.15));
    card.append(el('span', 'vl-tag', v.here ? 'You are here' : TAGS[v.state] || ''));
    // its mark: the logo of whoever holds it; or its emblem; or the initials of its name (sold, without a logo); or a mountain
    const mark = el('span', 'vl-mark');
    const mountain = () => { mark.textContent = ''; mark.className = 'vl-mark peak'; mark.style.background = `linear-gradient(160deg, ${rgb(v.color, 1.45)}, ${rgb(v.color, 0.8)})`; mark.innerHTML = MOUNTAIN; };
    const initials = () => {
      mark.textContent = ''; mark.className = 'vl-mark mono'; mark.style.background = rgb(v.color, 1.15);
      mark.append(el('span', '', String(v.name).trim().split(/\s+/).slice(0, 2).map((w) => [...w][0] || '').join('').toUpperCase()));
    };
    if (v.logo) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.src = v.logo; img.onerror = v.state === 'sale' ? mountain : initials; mark.append(img); }
    else if (v.emblem) {
      const canvas = el('canvas'); canvas.width = canvas.height = 128;
      if (drawEmblem(canvas.getContext('2d'), v.emblem, 64, 66, 112, rgb(v.color, 1.15))) mark.append(canvas); else mountain();
    } else if (v.state === 'sale') mountain(); else initials();
    const words = el('div', 'vl-words');
    words.append(el('h3', '', v.name));
    if (v.locked) { const lock = el('span', 'vl-lock'); lock.innerHTML = LOCK; lock.append(el('span', '', 'Private')); lock.title = 'Only those who have its password come in'; words.append(lock); card.classList.add('is-locked'); }
    if (v.line) words.append(el('i', '', v.line));
    const top = el('div', 'vl-top');
    top.append(mark, words);
    // how high it stands among the fifty — a little staircase of ten steps —, and what it costs
    const facts = el('div', 'vl-facts');
    facts.append(el('span', 'vl-price', v.price || ''));
    const level = el('span', 'vl-level');
    level.title = `Height ${v.level} of 10`;
    const steps = el('span', 'vl-steps');
    for (let k = 1; k <= 10; k++) steps.append(el('i', k <= v.level ? 'on' : ''));
    level.append(steps, el('span', '', `${Math.round(v.height)} m up`));
    facts.append(level);
    // who comes, and how often its site is opened from here
    const stats = el('div', 'vl-stats');
    const seen = el('span'), n = el('b', '', count(v.visits));
    seen.append(n, el('span', '', ` visit${v.visits === 1 ? '' : 's'}`));
    stats.append(seen);
    this.cards.set(v.id, n);
    if (v.clicks !== null && v.clicks !== undefined) { const site = el('span'); site.append(el('b', '', count(v.clicks)), el('span', '', ` click${v.clicks === 1 ? '' : 's'} on its site`)); stats.append(site); }
    const acts = el('div', 'tp-acts');
    for (const a of v.acts || []) {
      const b = el('button', a.kind === 'buy' ? 'tp-go' : a.kind === 'go' ? 'vl-go' : 'tp-more', a.label);
      b.type = 'button';
      b.onclick = () => { this.close(); a.run(); };
      acts.append(b);
    }
    card.append(top, facts, stats, acts);
    return card;
  }

  close() {
    if (!this.isOpen) return;
    this.el.classList.remove('on');
    this.handlers.close?.();
  }
}
