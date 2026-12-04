// The owner's stress test, on the RPG's own page — shown to an administrator only (the key F9, or the button).
// It puts as many machines as asked round the robot, makes them fight, and reads what that costs: pictures a
// second, the time of a frame, what of it is script, what a step of the rules takes, draw calls, triangles, how
// many machines and sparks are alive, the memory the page holds. A measure of ten seconds can be kept as one line,
// to compare two versions of the game.
//
// What a page cannot read is said so rather than guessed: the time the graphics card spends (no browser gives it
// to a page reliably), and the network (none yet: the fight runs in the page — see docs/rpg/HANDOFF.md, M5).
//
// Below it, the tuning: every table of the game's numbers (../tables) as text one can edit — a change is laid over
// the game at once (core/tune.js: numbers only, where a number already is) and kept in this browser (`rpg.tuning`).
// It is the owner's bench: what is found right there is sent to be made the game's own (or, once the server keeps
// the game — M5 —, saved there for everybody).
import { TUNING } from '../tables/tuning.js';
import { POWERS, CLASSES } from '../tables/powers.js';
import { MONSTERS } from '../tables/monsters.js';
import { CORES, ABILITIES } from '../tables/territories.js';
import { DROPS, RARITIES, BASES, AFFIXES, SLOTS } from '../tables/items.js';
import { applyTuning, diffTuning } from '../core/tune.js';
import { rollItem, slotOf, itemScore } from '../core/loot.js';
import { rngOf } from '../core/rng.js';

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
/** The tables the owner may tune, by name. */
export const TABLES = { TUNING, POWERS, CLASSES, MONSTERS, DROPS, RARITIES, BASES, AFFIXES };
const DELIVERED = JSON.parse(JSON.stringify(TABLES)); // (as the game is delivered: what "reset" goes back to)
const KEEP = 'rpg.tuning';
/** Lays the tuning kept in this browser over the tables (at the start, for an administrator). → how many numbers changed */
export function tuneFromBrowser() {
  try { const kept = JSON.parse(localStorage.getItem(KEEP)); return kept ? applyTuning(TABLES, kept) : 0; } catch { return 0; }
}

export class Bench {
  /** @param app what the entry holds: { engine, world, player, rig, fight } */
  constructor(root, app) {
    this.app = app;
    const p = (this.panel = el('div', 'rpg-bench'));
    p.innerHTML = '<header><b>Stress test</b><small>administrator</small><button class="x" type="button">×</button></header>'
      + '<div class="rpg-bench-row"><label>Machines <select class="n"><option>1</option><option>3</option><option>8</option><option>20</option><option selected>40</option><option>80</option><option>160</option></select></label>'
      // (the first three together, as the measure was first made — or any one family of the table: a few of it, to see how it fights)
      + `<label>Of <select class="of"><option value="mix">the first three</option>${Object.entries(MONSTERS).filter(([, d]) => !d.boss && !d.node).map(([k, d]) => `<option value="${k}">${d.name}s</option>`).join('')}</select></label></div>`
      + '<div class="rpg-bench-row"><button class="put" type="button">Put them round me</button><button class="clear" type="button">Clear</button></div>'
      + '<div class="rpg-bench-row"><label><input type="checkbox" class="auto" /> The robot fights by itself, and cannot fall</label></div>'
      + '<div class="rpg-bench-row"><button class="fit" type="button" title="Its level, and a rare component of that level in every place: to judge a land without playing the ones before it">Fit my hero for this land</button>'
      + '<button class="grant" type="button" title="Every core and every ability, as if every Guardian had fallen and every vault been opened: every rift opens">Open every rift</button></div>'
      + '<pre class="out"></pre><div class="rpg-bench-row"><button class="rec" type="button">Measure ten seconds</button></div><textarea class="kept" readonly rows="3" placeholder="A measure kept: one line, to copy and compare."></textarea>'
      + '<small class="note">Not readable from a page: the time the graphics card takes. Network: none yet — the fight runs in this page.</small>'
      + '<header class="second"><b>Tuning</b><small>numbers, without the code</small></header>'
      + `<div class="rpg-bench-row"><label>Table <select class="table">${Object.keys(TABLES).map((k) => `<option>${k}</option>`).join('')}</select></label><button class="apply" type="button">Apply</button><button class="reset" type="button">As delivered</button></div>`
      + '<textarea class="tune" rows="9" spellcheck="false"></textarea><small class="said"></small>'
      + '<div class="rpg-bench-row"><button class="copy" type="button">Copy what I changed</button></div>';
    this.out = p.querySelector('.out'); this.kept = p.querySelector('.kept');
    this.button = el('button', 'rpg-bench-button', 'Stress test <kbd>F9</kbd>');
    this.button.type = 'button';
    this.button.addEventListener('click', () => this.toggle());
    p.querySelector('.x').addEventListener('click', () => this.toggle(false));
    p.querySelector('.put').addEventListener('click', () => this.spawn(+p.querySelector('.n').value, p.querySelector('.of').value));
    p.querySelector('.clear').addEventListener('click', () => this.clear());
    p.querySelector('.fit').addEventListener('click', () => this.fit());
    p.querySelector('.grant').addEventListener('click', () => this.grant());
    p.querySelector('.auto').addEventListener('change', (e) => { this.auto = e.target.checked; });
    p.querySelector('.rec').addEventListener('click', () => this.record(10));
    window.addEventListener('keydown', (e) => { if (e.code === 'F9') { e.preventDefault(); this.toggle(); } });
    // the tuning
    const table = p.querySelector('.table'), text = (this.tune = p.querySelector('.tune')), said = (this.said = p.querySelector('.said'));
    const show = () => { text.value = JSON.stringify(TABLES[table.value], null, 1); };
    table.addEventListener('change', show);
    show();
    p.querySelector('.apply').addEventListener('click', () => {
      let doc;
      try { doc = JSON.parse(text.value); } catch (err) { said.textContent = `Not applied — this is not valid: ${String(err.message).slice(0, 80)}`; return; }
      const n = applyTuning(TABLES[table.value], doc);
      this._keep();
      this._retune();
      said.textContent = n ? `${n} number${n > 1 ? 's' : ''} changed — in force now, kept in this browser.` : 'Nothing changed (only numbers that are already there can be).';
      show();
    });
    p.querySelector('.reset').addEventListener('click', () => {
      applyTuning(TABLES, DELIVERED);
      try { localStorage.removeItem(KEEP); } catch { /* no storage */ }
      this._retune();
      said.textContent = 'Every table is as the game is delivered.';
      show();
    });
    p.querySelector('.copy').addEventListener('click', () => {
      const doc = JSON.stringify(diffTuning(DELIVERED, TABLES) || {}, null, 1);
      text.value = doc;
      navigator.clipboard?.writeText(doc).catch(() => {});
      said.textContent = 'What differs from the game as delivered (copied): send it to have it made the game\'s own.';
    });
    // (text typed in the panel is not a key of the game)
    for (const k of ['keydown', 'keyup']) text.addEventListener(k, (e) => e.stopPropagation());
    root.append(p, this.button);
    this.open = false; this.auto = false; this.rec = null;
    this.frames = 0; this.acc = 0; this.worst = 0; this.sum = { ms: 0, cpu: 0 };
    this.last = null; // the figures as last shown
  }

  toggle(on = !this.open) {
    this.open = on;
    this.panel.classList.toggle('on', on);
    if (on) this.app.input.exitLock();
  }

  /** What differs from the game as delivered is kept in this browser. */
  _keep() { try { localStorage.setItem(KEEP, JSON.stringify(diffTuning(DELIVERED, TABLES) || {})); } catch { /* no storage */ } }
  /** Numbers changed: the hero is worked out again (what a machine was given when it appeared stays). */
  _retune() { const link = this.app.rpg.fight.link; link.inst._stats(link.hero); }

  /** `n` machines round the robot — in the territory: out of it nothing fights. */
  spawn(n, of) {
    const { player } = this.app, fight = this.app.rpg.fight, inst = fight.link.inst, land = fight.land, p = player.pos;
    if (inst._out(p.x, p.z, 0)) {
      // (to open ground in the territory first: the place of its first camp)
      const c = inst.camps.find((k) => !k.boss) || inst.camps[0];
      player.teleport(c.x, c.z, 0);
      this.app.rig.snap(player.pos, Math.PI / 2);
    }
    if (this.campsOf !== inst) { this.camps = null; this.campsOf = inst; } // (another land since: another instance, its own camps)
    this.camps = this.camps || inst.camps.splice(0); // (the territory's own camps sleep meanwhile)
    const fams = of === 'mix' ? ['spider', 'spider', 'drone', 'golem'] : [of];
    for (let i = 0; i < n; i++) inst.spawn(fams[i % fams.length], player.pos.x, player.pos.z, { level: land.level[0], spread: 10 + Math.sqrt(n) * 2.2 });
  }
  clear() {
    const link = this.app.rpg.fight.link, inst = link.inst;
    for (const m of inst.monsters) { m.dead = true; m.hp = 0; }
    inst.drops.length = 0; link.drops.clear();
    if (this.camps && this.campsOf === inst) inst.camps.push(...this.camps);
    this.camps = null;
  }
  /**
   * The owner's shortcut, to judge a land without playing the ones before it: the hero is given the level of the
   * land it is on (or was on last) — never a lower one than it has —, and wears a rare component of that level in
   * every place where it has nothing better. (In this page's own instance: once the server keeps the game — M5 —
   * this is an administrator's request to it.)
   */
  fit() {
    const fight = this.app.rpg.fight, link = fight.link, h = link.hero, level = fight.land.level[0], rng = rngOf((Math.random() * 0x7fffffff) | 0), found = {};
    for (let tries = 0; tries < 400 && Object.keys(found).length < SLOTS.length; tries++) { const item = rollItem(rng, level, 0, 1), slot = slotOf(item); if (!found[slot]) found[slot] = item; }
    for (const [slot, item] of Object.entries(found)) if (!h.gear[slot] || itemScore(item) > itemScore(h.gear[slot])) h.gear[slot] = item;
    if (h.level < level) { h.level = level; h.xp = 0; }
    link.inst._stats(h);
    h.integrity = h.integrityMax; h.shield = h.shieldMax; h.energy = h.energyMax;
    link.save();
    fight.gear.show(h.gear); fight.bag.show(h);
    this.app.hud.note(`Your hero is level ${h.level}, fitted for ${fight.land.name}`, 5000);
  }

  /**
   * The owner's other shortcut: every core and every ability, as if every Guardian had fallen and every vault been
   * opened — every rift opens, every ledge is within reach. (As `fit`: in this page's own instance.)
   */
  grant() {
    const fight = this.app.rpg.fight, link = fight.link, h = link.hero;
    for (const c of Object.keys(CORES)) if (!h.cores.includes(c)) h.cores.push(c);
    for (const a of Object.keys(ABILITIES)) if (!h.abilities.includes(a)) h.abilities.push(a);
    link.save();
    fight.bag.show(h);
    this.app.hud.note('Every rift is open to your hero, and it has every ability the vaults give', 5000);
  }

  /** Measures `seconds` and keeps the result as one line. */
  record(seconds) { this.rec = { left: seconds, frames: 0, ms: 0, cpu: 0, worst: 0, step: 0, steps: 0, calls: 0, machines: 0 }; this.kept.value = `measuring ${seconds} s…`; }

  /** Each frame (by the entry, after the picture): `dt` s, and how long the frame took (ms: the engine's figure). */
  update(dt) {
    const { engine, world } = this.app, fight = this.app.rpg.fight, link = fight.link, inst = link.inst, perf = engine.perf, h = link.hero;
    if (this.auto) {
      // the robot fights by itself: whole again, it casts what is ready at the nearest machine
      h.integrity = h.integrityMax; h.shield = h.shieldMax; h.dead = false;
      let best = null, near = 1e9;
      for (const m of inst.monsters) { const d = Math.hypot(m.x - h.x, m.z - h.z); if (!m.dead && d < near) { near = d; best = m; } }
      if (best) for (let slot = 4; slot >= 0; slot--) { if (link.now >= h.ready[slot] && link.now >= h.busyUntil) { h.energy = h.energyMax; link.cast(slot, { dx: best.x - h.x, dy: best.y - h.y - 0.6, dz: best.z - h.z, px: best.x, pz: best.z }); break; } }
    }
    if (!this.open && !this.rec) return;
    const ms = dt * 1000, r = this.rec; // (what this frame took)
    this.frames++; this.acc += dt; this.sum.ms += ms; this.sum.cpu += perf.cpuMs; this.worst = Math.max(this.worst, ms);
    if (r) {
      r.left -= dt; r.frames++; r.ms += ms; r.cpu += perf.cpuMs; r.worst = Math.max(r.worst, ms); r.calls += perf.calls; r.machines += inst.monsters.length;
      if (r.left <= 0) {
        const n = r.frames, s = link.stats;
        this.kept.value = `${new Date().toISOString().slice(0, 16)} · build ${typeof __BUILD__ !== 'undefined' ? __BUILD__.commit : 'dev'} · ${engine.tierId} · ${(n / (10 - r.left)).toFixed(1)} fps · frame ${(r.ms / n).toFixed(1)} ms (worst ${r.worst.toFixed(0)}) · script ${(r.cpu / n).toFixed(1)} ms · rules ${s.ms.toFixed(2)} ms a step (worst ${s.worst.toFixed(1)}) · ${Math.round(r.calls / n)} draw calls · ${Math.round(r.machines / n)} machines`;
        this.rec = null;
        link.stats.worst = 0;
      }
    }
    if (this.acc < 0.5) return;
    const n = this.frames, s = link.stats, mem = performance.memory ? `${(performance.memory.usedJSHeapSize / 1048576).toFixed(0)} MB of script memory` : 'script memory: not told by this browser';
    this.last = { fps: n / this.acc, ms: this.sum.ms / n, worst: this.worst, cpu: this.sum.cpu / n, step: s.ms, calls: perf.calls, triangles: perf.triangles, machines: inst.monsters.length, drawn: fight.monsters.drawn, sparks: world.sparks.count, shots: inst.shots.length };
    const f = this.last;
    this.out.textContent = `${f.fps.toFixed(1)} pictures a second · frame ${f.ms.toFixed(1)} ms (worst ${f.worst.toFixed(0)})\nscript ${f.cpu.toFixed(1)} ms a frame · rules ${f.step.toFixed(2)} ms a step, ten a second\n${f.calls} draw calls · ${Math.round(f.triangles / 1000)}k triangles\n${f.machines} machines (${f.drawn} drawn) · ${f.shots} in flight · ${f.sparks} sparks\n${mem}`;
    this.frames = 0; this.acc = 0; this.worst = 0; this.sum.ms = 0; this.sum.cpu = 0;
  }
}
