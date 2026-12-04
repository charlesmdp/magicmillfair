// The fight's part of the HUD: what the hero has left (shield, integrity, energy), the six powers it wears and when
// each may be cast again, its dashes, its level, the machine it aims at, and a few words in passing (a territory
// entered, a level gained, the shell destroyed). Built here, in the RPG's own page; styled in rpg.css.
//
// It is told everything (set() each frame, the others when something happens) and decides nothing. An element of
// the page is only written to when what it shows has changed.
import { xpFor } from '../tables/tuning.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const KEY = ['LMB', 'RMB', '1', '2', '3', 'F'];
// (a drawing for each power, 24 × 24)
const ICON = {
  ember: '<path d="M12 2c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2 0 2 .8 3 1.8 3 1.2-3-.8-5.3 1.2-9.3z"/>',
  fireball: '<circle cx="14.5" cy="14" r="6.5"/><path d="M3 3.5l6 5.5M2 9.5l4.5 2.5M8 2l3.5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  flamewave: '<path d="M4 21c0-9.5 7.5-17 17-17M4 21c0-6 5-11 11-11M4 21c0-3 2.5-5.5 5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  meteor: '<circle cx="9" cy="15" r="5.5"/><path d="M13.5 10.5L21 3M16 14l5.5-3.5M10 8.5l3.5-5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  combust: '<path d="M12 1l2.3 6.6L20.5 4l-3.4 6.2 5.9 2.8-6.7 1 1.7 7-5.6-4.3-4.9 5 1-7.2-7-1.2 6-3.6-3.2-6 7 3z"/>',
};

// (…and one for each kind of power that has none of its own)
const KIND = {
  bolt: '<path d="M3 21L14 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="16.5" cy="7.5" r="4.5"/>',
  chain: '<path d="M4 3l6 7-4 1 7 6-3 1 8 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  nova: '<circle cx="12" cy="12" r="3.5"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="4 3"/>',
  strike: '<path d="M13 2L6 13h5l-2 9 9-13h-5z"/>',
  blink: '<path d="M3 12h7M12 7l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="20" cy="12" r="2.4"/>',
  ward: '<path d="M12 2l8 3v6c0 5.5-3.4 9.3-8 11-4.6-1.700-8-5.500-8-11V5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.500 12l2.500 2.500 4.500-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  dome: '<path d="M3 19a9 9 0 0 1 18 0z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M2 19h20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="15.500" r="1.800"/>',
  cone: '<path d="M4 21c0-9.5 7.5-17 17-17M4 21c0-6 5-11 11-11M4 21c0-3 2.5-5.5 5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
};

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
    this.downEl = el('div', 'rpg-down', 'Shell destroyed<small>Restarting…</small>');
    this.note = el('div', 'rpg-note');
    h.append(this.vignette, this.cross, this.target, this.bossEl, this.bannerEl, this.wayEl, this.note, vitals, row, this.xp, this.downEl);
    root.append(h);
    this._target = null; this._targetHp = -1; this._dashes = -1; this._level = 0; this._xp = -1; this._aimed = false;
  }

  /** The six powers worn (`powers`: each with its `id`, or null), and the class they are of: shown at the start, and again when one changes class. */
  setClass(powers, cls) {
    this.root.style.setProperty('--class', `#${(cls.color >>> 0).toString(16).padStart(6, '0')}`);
    this.row.textContent = '';
    this.slots = powers.map((p, i) => {
      const s = el('div', `rpg-slot${p ? '' : ' empty'}`, `${p ? `<svg viewBox="0 0 24 24" fill="currentColor">${ICON[p.id] || KIND[p.kind] || ''}</svg>` : ''}<i class="cool"></i><kbd>${KEY[i]}</kbd>${p && p.cost ? `<small>${p.cost}</small>` : ''}`);
      if (p) s.title = `${p.name} — ${p.says}${p.cost ? ` Energy ${p.cost}.` : ''} Every ${p.cooldown} s.`;
      this.row.append(s);
      return { el: s, cool: s.querySelector('.cool'), power: p, was: -1, state: '' };
    });
    this.row.append(this.dashes);
  }

  /** Each frame: the hero as the rules have it, the time of the rules, the machine aimed at (or none). */
  set(hero, now, target) {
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
  down(on) { this.downEl.classList.toggle('on', on); }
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
    // (the whole of it stays in the picture)
    const px = Math.max(90, Math.min(w - 90, (x * 0.5 + 0.5) * w)), py = Math.max(60, Math.min(h - 190, (-y * 0.5 + 0.5) * h));
    e.style.transform = `translate(${px.toFixed(0)}px, ${py.toFixed(0)}px) translate(-50%, -50%)`;
    e.children[2].textContent = `${Math.round(to.far)} m`;
  }
}
