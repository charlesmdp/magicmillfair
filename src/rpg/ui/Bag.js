// The shell and its bag: what the hero wears in its six slots, what it carries, and what all of it is worth — and
// its class, and the six powers it wears among those the class knows. A panel over the picture (the key I, or the
// button at the bottom), in two leaves: the powers — each with its card: what it does, what it costs, how long it
// takes to come back, its figures — and the components. A click puts a component on or takes it off, a right
// click — twice — throws it away; a click on a power, then on another, and they change places. It asks (onEquip,
// onUnequip, onDiscard, onClass, onBuild); the rules do.
import { SLOTS, SLOT_NAMES, SLOT_SAYS, RARITIES, STATS, DROPS, BASES, UNIQUES } from '../tables/items.js';
import { itemName, itemStats, itemScore, slotOf, gearTotals } from '../core/loot.js';
import { iconOf, partIconOf } from './Icons.js';
import { KEY } from './Bars.js';
import { powerCard } from './facts.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
/** The picture of a component (./Icons.js): its place on the shell, its rarity, and what it is made for — fire, lightning, force, frost, the void — if anything. */
const pictureOf = (item) => partIconOf(slotOf(item), RARITIES[item.r].color, item.r, ['fire', 'lightning', 'force', 'frost', 'void'].find((e) => BASES[item.b].gives[e] || (item.u && UNIQUES[item.u].gives[e])) || '');
// (a drawing for each slot, 24 × 24: the ghost of what goes in a place that is empty)
const ICON = {
  processor: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" fill="none" stroke="currentColor" stroke-width="2"/>',
  memory: '<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M7 17v4M12 17v4M17 17v4" fill="none" stroke="currentColor" stroke-width="2"/>',
  reactor: '<circle cx="12" cy="12" r="3.2"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.8"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.8" transform="rotate(120 12 12)"/>',
  chassis: '<path d="M12 2l8 3v6c0 5.5-3.4 9.3-8 11-4.6-1.700-8-5.500-8-11V5z"/>',
  arms: '<path d="M4 5h7v5l5 3 4-2v6l-5 3-8-4-3 1z"/>',
  legs: '<path d="M7 2h5l1 9-2 7h5v4H6l1-10z"/><path d="M14 2h4l-1 8h-3z" opacity=".6"/>',
};

export class Bag {
  /**
   * `classes`: { id: { name, color, says, powers } } — the classes one may be; `onClass(id)`: asked when one is
   * pressed. `powers`: the table of the powers; `onBuild(six)`: asked when the powers worn are chosen again.
   */
  constructor(root, { onEquip, onUnequip, onDiscard, onOpen, classes = {}, onClass = null, powers = null, onBuild = null, cores = {}, abilities = {}, may = null }) {
    Object.assign(this, { onEquip, onUnequip, onDiscard, onOpen, classes, onClass, powers, onBuild, cores, abilities, may }); // (`abilities`: { id: { name, says } } — what the vaults of the lands gave)
    // (`cores`: { id: its name }; `may()`: false while the panel is not to be opened — the visitor has not walked in)
    this.pick = null; // the power clicked first, of the two that are to change places: { slot } (one that is worn) or { id } (one that is not)
    const p = (this.panel = el('div', 'rpg-bag'));
    p.innerHTML = '<header><b>Your shell</b><span class="who"></span><button class="x" type="button" aria-label="Close">×</button></header>'
      + '<nav class="rpg-tabs"><button type="button" data-tab="powers">Powers</button><button type="button" data-tab="items">Components<i></i></button></nav>'
      + '<section class="rpg-leaf" data-tab="powers"><div class="rpg-classes"></div><p class="rpg-class-says"></p><div class="rpg-build"></div><div class="rpg-card"></div></section>'
      + '<section class="rpg-leaf" data-tab="items"><p class="rpg-items-how">Your shell has six places, one component in each. Machines that fall sometimes leave one: walk over it — then click it here to put it on.</p>'
      + '<div class="rpg-bag-body"><div class="rpg-worn"></div><div class="rpg-totals"></div><div class="rpg-bag-head"></div><div class="rpg-carried"></div></div>'
      + '<footer>Click a component to put it on or take it off · Right click twice to throw it away</footer></section><div class="rpg-tip"></div>';
    this.card = p.querySelector('.rpg-card');
    this.tab = 'powers'; // the leaf that shows: 'powers' | 'items'
    this.shown = null; // the power whose card is read: the one under the pointer, or the last that was
    for (const b of p.querySelectorAll('.rpg-tabs button')) b.addEventListener('click', () => this.leaf(b.dataset.tab));
    this.who = p.querySelector('.who'); this.worn = p.querySelector('.rpg-worn'); this.totals = p.querySelector('.rpg-totals'); this.carried = p.querySelector('.rpg-carried'); this.tip = p.querySelector('.rpg-tip');
    this.button = el('button', 'rpg-bag-button', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 7V5a4 4 0 0 1 8 0v2h3l1 14H4L5 7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg><kbd>I</kbd><b></b><i></i>');
    this.button.type = 'button';
    this.button.title = 'Your shell and its bag (I)';
    this.button.addEventListener('click', () => this.toggle());
    p.querySelector('.x').addEventListener('click', () => this.toggle(false));
    p.addEventListener('contextmenu', (e) => e.preventDefault());
    root.append(p, this.button);
    this.open = false; this.hero = null; this.sure = -1; this.fresh = 0;
    // (before the game's own keys are read: Escape closes this panel — and only it)
    window.addEventListener('keydown', (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'KeyI') { if (this.may?.() !== false) this.toggle(); }
      else if (e.code === 'Escape' && this.open) { this.toggle(false); e.stopImmediatePropagation(); }
    }, true);
  }

  /** Shows one of the two leaves: 'powers' or 'items' (the components). */
  leaf(tab) {
    this.tab = tab;
    for (const e of this.panel.querySelectorAll('.rpg-tabs button, .rpg-leaf')) e.classList.toggle('on', e.dataset.tab === tab);
    if (tab === 'items') { this.fresh = 0; this.button.classList.remove('new'); this.panel.querySelector('.rpg-tabs i').textContent = ''; }
    this.pick = null; this.tip.classList.remove('on');
    if (this.open) this.draw();
  }
  toggle(on = !this.open) {
    this.open = on;
    this.panel.classList.toggle('on', on);
    this.pick = null;
    // (something new in the bag: it opens on the components)
    if (on) this.leaf(this.fresh ? 'items' : this.tab);
    this.tip.classList.remove('on');
    this.onOpen?.(on);
  }
  /** The hero as the rules have it (its gear, its bag, what it is worth): shown again when it has changed. */
  show(hero) { this.hero = hero; this.button.querySelector('b').textContent = hero.level; if (this.open) this.draw(); }
  /** Something new is in the bag: the button says so until the panel is opened. */
  found() { if (!this.open || this.tab !== 'items') { this.fresh++; this.button.classList.add('new'); this.panel.querySelector('.rpg-tabs i').textContent = this.fresh; } }

  /** A tile: the picture of a component and its level — or, for a place of the shell that is empty (`slot`), the ghost of what goes there. */
  _cell(item, slot = '') {
    const c = el('div', `rpg-item${item ? '' : ' none'}`);
    if (item) {
      c.style.setProperty('--rarity', hex(RARITIES[item.r].color));
      c.innerHTML = `<img alt="" draggable="false" src="${pictureOf(item)}"><small>${item.l}</small>`;
      c.dataset.rarity = item.r;
    } else if (slot) c.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor">${ICON[slot]}</svg>`;
    return c;
  }
  /**
   * The card of a component: what it is, what it gives — and, for one in the bag, against what is worn in its place
   * (`worn`: that component, or null: nothing there): each line says how much more or less, and what would be lost.
   * `worn` left out: the component is the one worn.
   */
  _tip(cell, item, worn) {
    const t = this.tip, mine = itemStats(item), theirs = worn ? itemStats(worn) : null, carried = worn !== undefined;
    const lines = Object.entries(mine).map(([stat, v]) => {
      const d = theirs ? v - (theirs[stat] || 0) : 0;
      return `<li>${STATS[stat].replace('#', v)}${d ? ` <em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}</em>` : ''}</li>`;
    });
    if (theirs) for (const [stat, v] of Object.entries(theirs)) if (!(stat in mine)) lines.push(`<li class="lost">${STATS[stat].replace('#', v)} <em class="down">lost</em></li>`);
    if (item.u) lines.push(`<li class="does">${UNIQUES[item.u].says}</li>`);
    let html = `<div class="rpg-tip-top"><img alt="" src="${pictureOf(item)}"><div><b style="color:${hex(RARITIES[item.r].color)}">${itemName(item)}</b><small>${RARITIES[item.r].name} ${SLOT_NAMES[slotOf(item)]} · level ${item.l}</small></div></div><ul>${lines.join('')}</ul>`;
    if (worn) html += `<small class="rpg-tip-worn">Against what you wear there: <b style="color:${hex(RARITIES[worn.r].color)}">${itemName(worn)}</b>${itemScore(item) > itemScore(worn) ? ' — <em class="up">this one looks better</em>' : ''}</small>`;
    else if (worn === null) html += `<small class="rpg-tip-worn">Nothing worn in that place yet — <em class="up">all of it is gain</em></small>`;
    html += `<small class="rpg-tip-do">${carried ? 'Click: put it on' : 'Click: take it off — it goes back to the bag'}</small>`;
    t.innerHTML = html;
    // (beside the panel, level with the component — under it where there is no room beside)
    const r = cell.getBoundingClientRect(), p = this.panel.getBoundingClientRect();
    if (p.left > 300) { t.style.left = '-286px'; t.style.top = `${Math.max(0, Math.min(p.height - 120, r.top - p.top - 6))}px`; }
    else { t.style.left = `${Math.min(p.width - 280, Math.max(8, r.left - p.left - 110))}px`; t.style.top = `${r.bottom - p.top + 8}px`; }
    t.classList.add('on');
  }

  /**
   * The powers: the six worn — each under what casts it —, then those the class knows besides. One click, then
   * another, and the two change places (a power that is not worn takes the place of one that is). What may not go
   * somewhere (the basic power is on the first button, the greatest on F, and nowhere else) is dimmed meanwhile.
   */
  _powers(h) {
    const box = this.panel.querySelector('.rpg-build'), P = this.powers, c = this.classes[h.cls];
    box.textContent = '';
    if (!P || !c) return;
    const known = c.powers || c.slots, spare = known.filter((id) => !h.slots.includes(id)), pick = this.pick && (this.pick.slot >= 0 ? h.slots[this.pick.slot] === this.pick.was : spare.includes(this.pick.id)) ? this.pick : (this.pick = null);
    const fits = (i, id) => !!P[id] && !!P[id].basic === (i === 0) && !!P[id].great === (i === 5); // (may that power be worn there?)
    // (may what was clicked first change places with this one?)
    const pairs = (slot, id) => !pick ? true : pick.slot >= 0 ? (slot >= 0 ? slot !== pick.slot && fits(pick.slot, id) && fits(slot, h.slots[pick.slot]) : fits(pick.slot, id)) : slot >= 0 && fits(slot, pick.id);
    const tile = (id, slot) => {
      const p = P[id], mine = pick && (pick.slot >= 0 ? pick.slot === slot : pick.id === id), alone = slot >= 0 && !known.some((k) => k !== id && fits(slot, k));
      const b = el('button', `rpg-power${slot >= 0 ? ' worn' : ''}${mine ? ' pick' : ''}${alone ? ' alone' : ''}${pick && !mine && !pairs(slot, id) ? ' cannot' : ''}`, `<img alt="" draggable="false" src="${iconOf({ id, ...p })}">${slot >= 0 ? `<kbd>${KEY[slot]}</kbd>` : ''}`);
      b.type = 'button';
      b.setAttribute('aria-label', p.name);
      b.dataset.power = id; b.dataset.name = p.name;
      // (its card is read while the pointer is on it — and stays once it has left; on a screen one touches, a tap does it)
      b.addEventListener('mouseenter', () => { this.shown = id; this._card(h); });
      b.addEventListener('focus', () => { this.shown = id; this._card(h); });
      if (alone) b.addEventListener('click', () => { this.shown = id; this._card(h); });
      else b.addEventListener('click', () => {
        this.shown = id;
        if (mine) this.pick = null;
        else if (!pick || !pairs(slot, id)) this.pick = slot >= 0 ? { slot, was: id } : { id };
        else {
          const six = h.slots.slice();
          if (pick.slot >= 0) { six[pick.slot] = id; if (slot >= 0) six[slot] = h.slots[pick.slot]; } else six[slot] = pick.id;
          this.pick = null;
          this.onBuild?.(six);
        }
        this.draw();
      });
      return b;
    };
    const worn = el('div', 'rpg-build-worn');
    h.slots.forEach((id, i) => { if (P[id]) worn.append(tile(id, i)); });
    box.append(worn);
    if (spare.length) { const more = el('div', 'rpg-build-spare', '<small>Also known</small>'); for (const id of spare) if (P[id]) more.append(tile(id, -1)); box.append(more); }
    box.append(el('small', 'rpg-build-how', pick ? 'Now click the power it changes places with' : 'Point at a power to read it · Click one, then another: they change places (in the town)'));
    this._card(h);
  }
  /** The card of the power that is read: what it does, what it costs, how long it waits, its figures — with this hero's level and components. */
  _card(h) {
    const P = this.powers, c = this.classes[h.cls], known = c?.powers || c?.slots || [];
    if (!P || !c) return;
    if (!known.includes(this.shown)) this.shown = h.slots.find((id) => P[id]) || known[0];
    const id = this.shown, slot = h.slots.indexOf(id);
    if (!P[id]) { this.card.textContent = ''; return; }
    this.card.dataset.power = id;
    this.card.innerHTML = powerCard({ id, ...P[id] }, h, { on: slot >= 0 ? KEY[slot] : '', cls: c.name });
    for (const b of this.panel.querySelectorAll('.rpg-build .rpg-power')) b.classList.toggle('read', b.dataset.power === id);
  }

  draw() {
    const h = this.hero;
    if (!h) return;
    this._powers(h);
    this.who.textContent = `${this.classes[h.cls]?.name || ''} · Level ${h.level}`;
    // the classes: the one worn, and the others — changed in the town
    const row = this.panel.querySelector('.rpg-classes');
    row.textContent = '';
    for (const [id, c] of Object.entries(this.classes)) {
      const b = el('button', `rpg-class${id === h.cls ? ' on' : ''}`, `<i></i>${c.name}`);
      b.type = 'button'; b.title = id === h.cls ? 'Your class' : 'Changed in the town';
      b.style.setProperty('--class', hex(c.color));
      if (id !== h.cls) b.addEventListener('click', () => this.onClass?.(id));
      row.append(b);
    }
    this.panel.querySelector('.rpg-class-says').textContent = this.classes[h.cls]?.says || '';
    this.worn.textContent = ''; this.carried.textContent = '';
    for (const slot of SLOTS) {
      const item = h.gear[slot], row = el('div', `rpg-worn-row${item ? '' : ' none'}`), cell = this._cell(item, slot);
      row.dataset.slot = slot;
      // (a place that is empty says what goes there, and what that is good for)
      row.append(cell, el('div', 'rpg-worn-name', item ? `<small>${SLOT_NAMES[slot]}</small><b style="color:${hex(RARITIES[item.r].color)}">${itemName(item)}</b>` : `<small>${SLOT_NAMES[slot]} — empty</small><i>${SLOT_SAYS[slot]}</i>`));
      if (item) {
        row.addEventListener('click', () => this.onUnequip(slot));
        row.addEventListener('mouseenter', () => this._tip(cell, item));
        row.addEventListener('mouseleave', () => this.tip.classList.remove('on'));
      }
      this.worn.append(row);
    }
    for (let i = 0; i < DROPS.bag; i++) {
      const item = h.bag[i], cell = this._cell(item);
      if (item) {
        const worn = h.gear[slotOf(item)];
        if (!worn || itemScore(item) > itemScore(worn)) cell.classList.add('better');
        if (i === this.sure) cell.classList.add('sure');
        cell.addEventListener('click', () => { this.sure = -1; this.onEquip(i); });
        cell.addEventListener('contextmenu', () => {
          if (this.sure === i) { this.sure = -1; this.onDiscard(i); }
          else { this.sure = i; this.draw(); setTimeout(() => { if (this.sure === i) { this.sure = -1; if (this.open) this.draw(); } }, 2500); }
        });
        cell.addEventListener('mouseenter', () => this._tip(cell, item, worn || null));
        cell.addEventListener('mouseleave', () => this.tip.classList.remove('on'));
      }
      this.carried.append(cell);
    }
    // what it is all worth
    const { stats, fx } = gearTotals(h.gear), lines = Object.entries(stats).map(([k, v]) => `<li>${STATS[k].replace('#', v)}</li>`);
    const cores = (h.cores || []).map((c) => this.cores?.[c] || c);
    // (what the vaults of the lands gave: kept for good, whatever is worn)
    const gifts = (h.abilities || []).map((a) => this.abilities?.[a]).filter(Boolean).map((A) => `<small class="gift"><b>▲ ${A.name}</b> ${A.says}</small>`).join('');
    // (…and the survivors it freed, on whatever land: gone home to the Oasis)
    const home = (h.rescued || []).length ? `<small class="cores home">● ${h.rescued.length} survivor${h.rescued.length > 1 ? 's' : ''} brought home</small>` : '';
    this.totals.innerHTML = `<small class="head">What your shell is worth</small>${cores.length ? `<small class="cores">◆ ${cores.join(' · ')}</small>` : ''}${home}${gifts}`
      + `<div class="rpg-vital"><span class="integrity"><b>${h.integrityMax}</b>Integrity</span><span class="shield"><b>${h.shieldMax}</b>Shield</span><span class="energy"><b>${h.energyMax}</b>Energy</span></div>`
      + `<ul>${lines.join('') || '<li class="none">Nothing more yet: its components will add to it.</li>'}</ul>${fx.size ? `<small class="fx">${fx.size} unique effect${fx.size > 1 ? 's' : ''} at work</small>` : ''}`;
    // the bag: how full, and what the colours mean
    this.panel.querySelector('.rpg-bag-head').innerHTML = `<b>Bag</b> ${h.bag.length} / ${DROPS.bag}<span>${RARITIES.map((r) => `<i style="color:${hex(r.color)}">${r.name}</i>`).join('')}</span>`;
  }
}
