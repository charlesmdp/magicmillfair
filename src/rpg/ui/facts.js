// What a power is worth, in a few words and figures — for its card (in the shell's panel, ./Bag.js, and over the
// bar of powers, ./Bars.js). Read from the table (../tables/powers.js) by the names the rules know, so a new power
// of a known kind has its card without a line here. Nothing of the page is needed: the rules' test reads it too.
import { iconOf } from './Icons.js';

const round = (v) => Math.round(v), tidy = (v) => `${+(+v).toFixed(2)}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * The figures of a power. `hero`: the hero as the rules have it — its level and its components change what a
 * power does, costs and waits — or nothing: the figures of the table (a hero of level 1, bare).
 * → { energy, wait, rows: [[what, how much]…], also: [a few words…] }
 */
export function powerFacts(p, hero = null) {
  const mod = hero?.mod || {}, might = (hero?.power || 1) * (mod[p.element] || 1) * (p.basic ? mod.basic || 1 : 1);
  const span = (d, times = 1) => { const a = round(d[0] * might * times), b = round(d[1] * might * times); return a === b ? `${a}` : `${a}–${b}`; };
  const cost = round(p.cost * (mod.thrift || 1)), wait = p.cooldown * (mod.haste || 1), k = p.kind, rows = [], also = [];
  const row = (what, much) => rows.push([what, much]);
  if (p.damage) row(k === 'beam' || k === 'orb' || k === 'storm' ? 'Damage, each strike' : k === 'strike' && p.rain ? 'Damage, each one' : 'Damage', span(p.damage));
  if (p.dps) row('In the fire', `${round(p.dps * might)} a second`);
  if (p.zone) row('The ground burns', `${round(p.zone.dps * might)} a second, ${tidy(p.zone.time)} s`);
  if (p.rain) row('Falls', `${p.rain.n} times`);
  if (p.ramp) row('Held on one machine', `up to +${round(p.ramp.max * 100)} %`);
  if (p.combo) row('Every third swing', `×${tidy(p.combo.times)}, all round — and a wave ${tidy(p.combo.wave?.reach || 0)} m on`);
  if (p.range) row('Range', `${tidy(p.range)} m`);
  if (p.reach) row(k === 'blink' || k === 'charge' ? 'Distance' : k === 'chain' ? 'Leaps' : k === 'orb' ? 'Strikes within' : 'Reach', k === 'chain' ? `to ${p.jumps} more, ${tidy(p.reach)} m apart` : `${tidy(p.reach)} m`);
  if (p.length) row('Length', `${tidy(p.length)} m`);
  if (p.radius && k !== 'bolt' && k !== 'charge') row(k === 'dome' ? 'Size' : k === 'blink' ? (p.arrive ? 'Strikes round where you leave and arrive' : 'Strikes round where you were') : 'All round', `${tidy(p.radius)} m`);
  if (p.blast && k !== 'storm') row('Bursts over', `${tidy(p.blast)} m`);
  if (p.every) row('Strikes', `${p.most >= 99 ? 'everything in reach' : p.most > 1 ? `${p.most} machines` : 'one machine'}, every ${tidy(p.every)} s`);
  if (p.delay) row('Falls after', `${tidy(p.delay)} s`);
  if (p.time && k !== 'charge') row('Lasts', `${tidy(p.time)} s`);
  if (p.shield) row('Shield back', `${p.shield}`);
  if (p.guard) row('Blows against you', `−${round(p.guard * 100)} %`);
  if (p.mend) row('Shields mend inside', `${p.mend} a second`);
  if (p.might) row('Your blows', `×${tidy(p.might)}`);
  if (p.burn) also.push(p.burn >= 1 ? 'sets on fire' : `${round(p.burn * 100)} % to set on fire`);
  if (p.shock) also.push(`shocks for ${tidy(p.shock)} s`);
  if (p.slow) also.push(`slows for ${tidy(p.slow)} s`);
  if (p.freeze) also.push(`freezes for ${tidy(p.freeze)} s`);
  if (p.siphon) also.push(`+${p.siphon} shield for each machine a swing lands on`);
  if (p.pull) also.push('drags machines in');
  if (p.push) also.push('throws back');
  if (p.jump) also.push('leaps on to a second machine');
  if (p.safe) also.push(`nothing touches you for ${tidy(p.safe)} s`);
  if (p.gain) also.push(`+${p.gain} energy a hit`);
  return { energy: cost ? `${cost}` : 'free', wait: wait < 0.5 ? 'no wait' : `${tidy(wait)} s`, rows, also };
}

/** The card of a power, as a piece of page. `on`: what casts it ('LMB', '2'…), when it is worn; `cls`: its class's name. */
export function powerCard(p, hero = null, { on = '', cls = '' } = {}) {
  const f = powerFacts(p, hero), kind = p.basic ? 'Basic power' : p.great ? 'Greatest power' : 'Power';
  return `<div class="rpg-card-top"><img alt="" draggable="false" src="${iconOf(p)}"><div><b>${esc(p.name)}</b><small>${esc([cls, kind, on ? `on ${on}` : 'not worn'].filter(Boolean).join(' · '))}</small></div></div>`
    + `<p>${esc(p.says)}</p>`
    + `<div class="rpg-card-cost"><span class="energy"><i></i>Energy <b>${f.energy}</b></span><span class="wait"><i></i>Ready again <b>${f.wait === 'no wait' ? 'at once' : `in ${f.wait}`}</b></span></div>`
    + `<dl>${f.rows.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`
    + (f.also.length ? `<small class="also">Also: ${esc(f.also.join(' · '))}</small>` : '');
}
