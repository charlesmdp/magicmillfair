// The fight's part of the HUD: what the hero has left (shield, integrity, energy), the six powers it wears and when
// each may be cast again, its dashes, its level, the machine it aims at, and a few words in passing (a territory
// entered, a level gained). Built here, in the RPG's own layer over the game; styled in rpg.css.
//
// It is told everything (set() each frame, the others when something happens) and decides nothing. An element of
// the page is only written to when what it shows has changed.
import { xpFor } from '../tables/tuning.js';
import { iconOf } from './Icons.js';
import { powerCard } from './facts.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
export const KEY = ['LMB', 'RMB', '1', '2', '3', 'F']; // (what casts each of the six powers worn)
export class Bars {
  constructor(root, { powers, cls }) {
    const h = (this.root = el('div', 'rpg-fight'));
    this.cross = el('div', 'rpg-cross', '<i></i>');
    this.target = el('div', 'rpg-target', '<b></b><small></small><div class="rpg-tbar"><i></i></div>');
    this.bannerEl = el('div', 'rpg-banner', '<b></b><span></span>');
    this.bossEl = el('div', 'rpg-boss', '<b></b><div class="rpg-bossbar"><i></i><u></u><u></u></div>');
    this.wayEl = el('div', 'rpg-way', '<i></i><b></b><span></span>');
    const vitals = el('div', 'rpg-vitals');
    this.bar = {};
    for (const k of ['shield', 'integrity', 'energy']) { const b = el('div', `rpg-bar ${k}`, '<i></i><em></em>'); vitals.append(b); this.bar[k] = { fill: b.firstChild, text: b.lastChild, was: -1, max: -1 }; }
    const row = (this.row = el('div', 'rpg-powers'));
    this.dashes = el('div', 'rpg-dashes', '<i></i><i></i><kbd>Shift</kbd>');
    this.setClass(powers, cls);
    this.xp = el('div', 'rpg-xp', '<i></i><b></b>');
    this.vignette = el('div', 'rpg-vignette');
    this.note = el('div', 'rpg-note');
    this.card = el('div', 'rpg-card rpg-slot-card'); // (the card of the power the pointer is on: see ./facts.js)
    h.append(this.vignette, this.cross, this.target, this.bossEl, this.bannerEl, this.wayEl, this.note, vitals, row, this.card, this.xp);
    root.append(h);
    this._target = null; this._targetHp = -1; this._dashes = -1; this._level = 0; this._xp = -1; this._aimed = false;
  }

  /** The six powers worn (`powers`: each with its `id`, or null), and the class they are of: shown at the start, and again when one changes class. */
  setClass(powers, cls) {
    this.root.style.setProperty('--class', `#${(cls.color >>> 0).toString(16).padStart(6, '0')}`);
    this.row.textContent = '';
    this.slots = powers.map((p, i) => {
      // (the sixth is the class's greatest: its slot says so; a power that waits long says how long it still has to)
      const s = el('div', `rpg-slot${p ? '' : ' empty'}${i === 5 ? ' great' : ''}`, `${p ? `<img class="rpg-icon" alt="" draggable="false" src="${iconOf(p)}">` : ''}<i class="cool"></i><b class="left"></b><kbd>${KEY[i]}</kbd>${p && p.cost ? `<small>${p.cost}</small>` : ''}`);
      if (p) {
        s.dataset.name = p.name;
        // (what it does, what it costs, how long it waits: read by pointing at it — the pointer is free when one does not aim)
        s.addEventListener('mouseenter', () => {
          this.card.innerHTML = powerCard(p, this.hero, { on: KEY[i], cls: cls.name });
          const r = s.getBoundingClientRect(), all = this.root.getBoundingClientRect();
          this.card.style.left = `${Math.max(8, Math.min(all.width - 318, r.left - all.left + r.width / 2 - 155))}px`;
          this.card.style.bottom = `${all.bottom - r.top + 10}px`;
          this.card.classList.add('on');
        });
        s.addEventListener('mouseleave', () => this.card.classList.remove('on'));
      }
      this.row.append(s);
      return { el: s, cool: s.querySelector('.cool'), left: s.querySelector('.left'), power: p, was: -1, secs: 0, state: '' };
    });
    this.row.append(this.dashes);
    this.card?.classList.remove('on');
  }

  /** Each frame: the hero as the rules have it, the time of the rules, the machine aimed at (or none). */
  set(hero, now, target) {
    this.hero = hero;
    for (const k of ['shield', 'integrity', 'energy']) {
      const b = this.bar[k], v = Math.round(hero[k]), max = hero[`${k}Max`];
      if (v === b.was && max === b.max) continue;
      b.was = v; b.max = max;
      b.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, hero[k] / max)).toFixed(3)})`;
      b.text.textContent = `${v} / ${max}`;
    }
    for (const s of this.slots) {
      if (!s.power) continue;
      const i = this.slots.indexOf(s), left = Math.max(0, hero.ready[i] - now), share = s.power.cooldown > 0.5 ? Math.round((left / s.power.cooldown) * 50) : 0;
      if (share !== s.was) { s.was = share; s.cool.style.height = `${share * 2}%`; }
      const secs = s.power.cooldown >= 5 && left > 0.95 ? Math.ceil(left) : 0;
      if (secs !== s.secs) { s.secs = secs; s.left.textContent = secs || ''; }
      const state = left > 0.05 && s.power.cooldown > 0.5 ? 'cooling' : hero.energy < s.power.cost ? 'poor' : '';
      if (state !== s.state) { s.el.classList.remove('cooling', 'poor'); if (state) s.el.classList.add(state); s.state = state; }
    }
    if (hero.dashes !== this._dashes) { this._dashes = hero.dashes; this.dashes.children[0].className = hero.dashes > 0 ? 'on' : ''; this.dashes.children[1].className = hero.dashes > 1 ? 'on' : ''; }
    const xp = Math.round(hero.xp);
    if (hero.level !== this._level || xp !== this._xp) {
      this._level = hero.level; this._xp = xp;
      const need = xpFor(hero.level);
      this.xp.firstChild.style.transform = `scaleX(${Math.min(1, xp / need).toFixed(3)})`;
      this.xp.lastChild.textContent = `Level ${hero.level} · ${xp} / ${need}`;
    }
    // the machine aimed at
    if (!!target !== this._aimed) { this._aimed = !!target; this.cross.classList.toggle('on', !!target); this.target.classList.toggle('on', !!target); }
    if (target) {
      if (target !== this._target) {
        this._target = target; this._targetHp = -1;
        this.target.children[0].textContent = `${[...(target.mods || []), target.name].join(' ')}`; // (its modifiers, then what it is: "Hasted Volatile Skitter")
        this.target.children[1].textContent = '';
        this.target.children[1].textContent = `${['', 'Rare · ', 'Elite · ', 'Legendary · '][target.rank] || ''}Level ${target.level}`;
        this.target.dataset.rank = target.rank;
      }
      if (target.hp !== this._targetHp) { this._targetHp = target.hp; this.target.children[2].firstChild.style.transform = `scaleX(${Math.max(0, target.hp / target.hpMax).toFixed(3)})`; }
    }
  }

  /** The Guardian one is fighting (its view), or null: its name and its health across the top of the picture. */
  boss(v) {
    if (v !== this._boss) {
      this._boss = v; this._bossHp = -1;
      this.bossEl.classList.toggle('on', !!v);
      this.root.classList.toggle('bossing', !!v);
      if (v) this.bossEl.firstChild.textContent = v.name;
    }
    if (v && v.hp !== this._bossHp) { this._bossHp = v.hp; this.bossEl.querySelector('i').style.transform = `scaleX(${Math.max(0, v.hp / v.hpMax).toFixed(4)})`; }
  }

  /** A cast (or a dash) that was refused: its slot says so. `why`: 'energy' | 'cooldown'. */
  deny(slot, why = '') {
    const e = slot === 'dash' ? this.dashes : this.slots[slot]?.el;
    if (!e) return;
    e.classList.remove('deny'); void e.offsetWidth; e.classList.add('deny');
    if (why === 'energy') { const b = this.root.querySelector('.rpg-bar.energy'); b.classList.remove('deny'); void b.offsetWidth; b.classList.add('deny'); }
  }
  /** The hero was hit for `n`, of which the shield took `s`: the edges of the picture flash. */
  hurt(n, s) {
    const v = this.vignette;
    v.className = `rpg-vignette ${s >= n ? 'shield' : 'hull'}`;
    void v.offsetWidth;
    v.classList.add('on');
  }
  /** Experience gained: said small, by the bar. */
  gain(n) { this.say(`+${n} experience`, 'xp'); }
  level(level) { this.banner(`Level ${level}`, 'Integrity, shield and energy raised — and whole again'); }
  /** A line that passes. `color`: its colour (a number), unless its class says. */
  say(text, cls = '', color = null) {
    const n = el('div', cls);
    n.textContent = text;
    if (color !== null) n.style.color = `#${(color >>> 0).toString(16).padStart(6, '0')}`;
    this.note.append(n);
    while (this.note.children.length > 4) this.note.firstChild.remove();
    setTimeout(() => n.remove(), 2200);
  }
  /** Large words across the picture for a moment: a territory entered, a level. */
  banner(title, line = '') {
    const b = this.bannerEl;
    b.children[0].textContent = title; b.children[1].textContent = line;
    b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
  }
  /** A marker towards a place: { name, x, y, z, far } — over it when it is in view, at the edge of the picture otherwise. null: none. */
  way(to, camera, w, h) {
    const e = this.wayEl;
    if (!to) { if (this._way) { this._way = false; e.classList.remove('on'); } return; }
    if (!this._way) { this._way = true; e.classList.add('on'); e.children[1].textContent = to.name; }
    const v = (this._v ||= camera.position.clone());
    v.set(to.x, to.y, to.z).project(camera);
    let x = v.x, y = v.y;
    if (v.z > 1) { x = -x; y = -y; } // (behind: on the other side)
    const out = v.z > 1 || Math.abs(x) > 0.92 || Math.abs(y) > 0.86;
    if (out) { const k = Math.max(Math.abs(x) / 0.92, Math.abs(y) / 0.86) || 1; x /= k; y /= k; if (v.z > 1 && Math.abs(y) < 0.5) y = -0.86; }
    // (the whole of it stays in the picture — and off the map, which has the corner at the bottom left)
    const px = Math.max(90, Math.min(w - 90, (x * 0.5 + 0.5) * w)), py = Math.max(60, Math.min(h - (px < 206 ? 218 : 190), (-y * 0.5 + 0.5) * h));
    e.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -50%)`;
    e.children[2].textContent = `${Math.round(to.far)} m`;
  }
}
