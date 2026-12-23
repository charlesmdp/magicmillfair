// Higher Ground, as it is seen and played: a board of marble played life-size, on a terrace in the valley — on the
// grass inside the loop of the quads' track, under Lookout Hill —, where whoever passes sees it; its arch stands at
// its south edge, steps lead up to it, and one walks round the board (not onto its squares). The pieces are robots like oneself, in a toga and a laurel wreath, a drape in the colour of their
// player, on a disc of that colour; what they build is of the oasis: reactor towers of white stone, a storey
// narrower than the one under it and ringed in its own colour (blue, gold, red: one reads a height at a glance), and
// on the third a glowing core that seals the tower. One plays with the pointer alone: one of one's robots, a square
// that lights up green for its step, a square that lights up orange for what it builds — and BEFORE one clicks, what
// one would do is shown under the pointer: one's robot where it would stand, the storey (or the core) where it
// would be built. A line on top of the screen says, at every moment, what is to be done now, and warns when
// somebody else is one step from winning. One may drag the picture round the board. Who sits at a table is settled
// as its start leaves (those who asked together, three at the most; alone, a robot plays the other side); each page
// plays the same game from the turns the players tell each other (./rules.js), and nothing is kept anywhere.
// Whoever only walks by sees the table that is played — and, when nobody plays, the game the board plays by itself.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { surfaceMaterial } from '../../../../render/SurfaceMaterial.js';
import { ANIM, EMOTE_LIST } from '../../../../player/Character.js';
import { cosmeticMaterial } from '../../../../player/Cosmetics.js';
import { V, clamp, worldClock, nextStart, STARTS as ROUNDS, gateArch } from '../gates.js';
import { LAYER } from '../../../../render/Shadows.js';
import { HIGH, TOP, SQUARES, SEAT_NAMES, LEVELS, newGame, turnsOf, play, findTurn, robotTurn, deckOf, tellOf, heard, threats, showAt } from './rules.js';

const S3 = HIGH.side, ST = HIGH.storey;
const TONES = [[1.25, 0.3, 0.24], [0.28, 0.55, 1.25], [1.3, 1.0, 0.2]]; // the colour of each seat: the drape of its robots, its place by the board
const SKINS = [1, 2, 5]; // …and the paint of its robots (AVATAR_COLORS: red, blue, yellow)
const CSS_TONES = ['#e8554e', '#3fa7d6', '#f2d24b'];
// where each seat stands, as a direction from the middle of the board (x, z): south, north, east
const SIDES = [[0, 1], [0, -1], [1, 0]];
const HOP = 0.62, DROP = 0.4; // s: a robot's step, a drum coming down
const TALL = 1.5; // how much taller than a visitor the robots of the board are: pieces one sees from its edge
const LEVEL = [[0.9, 0.88, 0.83], [0.86, 0.81, 0.72], [0.8, 0.73, 0.62]]; // the tone of a storey, by its height: white stone, ivory, cream
const BAND = [[0.08, 0.3, 0.95], [1.15, 0.72, 0.05], [1.0, 0.12, 0.1]]; // …and of the ring round its top: blue, gold, red — a height read at a glance
const WIDE = [1, 0.86, 0.73]; // …and how wide it is: each narrower than the one under it
const KEPT = 'mmf.high.level'; // (how well one last had the robot play: remembered)
const ICO = new THREE.IcosahedronGeometry(1, 1);
const ball = (p, x, y, z, rx, ry = rx, rz = rx) => p.add(ICO, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(rx, ry, rz)));
const sqX = (i) => HIGH.at.x + ((i % 5) - 2) * S3, sqZ = (i) => HIGH.at.z + (Math.floor(i / 5) - 2) * S3;

const CSS = `
.hg-hud { position: absolute; inset: 0; display: none; pointer-events: none; z-index: 12; font: 14px/1.35 'Avenir Next', 'Segoe UI', system-ui, -apple-system, sans-serif; color: #f6f1e4; }
.hg-hud.on { display: block; }
.hg-hud button { font: inherit; cursor: pointer; pointer-events: auto; border: 0; }
.hg-step { position: absolute; left: 50%; top: calc(98px + var(--safe-t, 0px)); transform: translateX(-50%); width: max-content; max-width: min(620px, calc(100% - 24px)); padding: 10px 18px; border-radius: 14px; background: rgba(16, 22, 32, 0.9); border: 2px solid var(--tone, #f2c14e); text-align: center; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.4); }
.hg-step b { display: block; font-size: 18px; line-height: 1.25; }
.hg-step small { display: block; font-size: 13px; color: rgba(246, 241, 228, 0.82); margin-top: 2px; }
.hg-step.mine { background: rgba(247, 210, 102, 0.97); color: #2a1d05; border-color: #fff; }
.hg-step.mine small { color: rgba(42, 29, 5, 0.82); }
.hg-step i { font-style: normal; display: inline-grid; place-items: center; width: 24px; height: 24px; border-radius: 50%; background: #2a1d05; color: #f7d266; font-weight: 800; font-size: 14px; margin-right: 6px; vertical-align: 1px; }
.hg-seats { position: absolute; left: calc(12px + var(--safe-l, 0px)); top: calc(156px + var(--safe-t, 0px)); display: grid; gap: 6px; }
.hg-seats span { display: flex; align-items: center; gap: 8px; padding: 6px 11px 6px 8px; border-radius: 999px; background: rgba(16, 22, 32, 0.82); font-weight: 600; border: 2px solid transparent; }
.hg-seats span.turn { border-color: #fff; }
.hg-seats span.out { opacity: 0.45; text-decoration: line-through; }
.hg-seats i { width: 14px; height: 14px; border-radius: 50%; background: var(--tone, #888); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.5); }
.hg-goal { position: absolute; left: 50%; bottom: calc(18px + var(--safe-b, 0px)); transform: translateX(-50%); width: max-content; max-width: calc(100% - 24px); padding: 7px 14px; border-radius: 999px; background: rgba(16, 22, 32, 0.82); font-size: 13px; text-align: center; }
.hg-goal b { color: #f7d266; }
.hg-btns { position: absolute; right: calc(12px + var(--safe-r, 0px)); top: calc(156px + var(--safe-t, 0px)); display: grid; gap: 8px; justify-items: end; }
.hg-btns button { padding: 9px 14px; border-radius: 11px; background: rgba(16, 22, 32, 0.88); border: 1px solid rgba(255, 255, 255, 0.25); font-weight: 700; color: #f6f1e4 !important; }
.hg-btns button:hover { background: rgba(48, 60, 80, 0.95); }
.hg-btns button.back { background: #f2c14e; color: #2a1d05 !important; border-color: #fff; }
.hg-btns button.level { font-weight: 600; }
.hg-btns button.level b { color: #f7d266; }
.hg-rules { position: absolute; inset: 0; display: none; place-items: center; background: rgba(6, 10, 18, 0.6); padding: 12px; pointer-events: auto; }
.hg-rules.on { display: grid; }
.hg-rules div { width: min(520px, 100%); max-height: 100%; overflow-y: auto; border-radius: 18px; background: #121a27; border: 1px solid rgba(242, 193, 78, 0.5); padding: 18px 20px; }
.hg-rules h2 { margin: 0 0 8px; font: 700 22px/1.2 Georgia, 'Times New Roman', serif; color: #f2c14e; }
.hg-rules ol { margin: 0 0 10px; padding-left: 20px; } .hg-rules li { margin: 5px 0; }
.hg-rules p { margin: 0 0 10px; color: rgba(246, 241, 228, 0.86); }
.hg-rules button { display: block; margin: 12px 0 0 auto; padding: 10px 18px; border-radius: 11px; background: #f2c14e; color: #2a1d05 !important; font-weight: 800; }
@media (max-width: 760px) {
  .hg-step { top: calc(96px + var(--safe-t, 0px)); padding: 8px 12px; } .hg-step b { font-size: 15.5px; } .hg-step small { font-size: 12px; }
  .hg-seats { top: auto; bottom: calc(64px + var(--safe-b, 0px)); } .hg-seats span { padding: 4px 9px 4px 6px; font-size: 12.5px; }
  .hg-btns { top: auto; bottom: calc(64px + var(--safe-b, 0px)); }
  .hg-goal { font-size: 12px; padding: 6px 10px; }
}
body.high-open #ui .stick-zone, body.high-open #ui .pads { display: none !important; }
`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** What is written over the picture while one plays: what to do now, who plays, the goal, two buttons. One for the page. */
class Hud {
  constructor() {
    if (!document.getElementById('high-style')) { const st = document.createElement('style'); st.id = 'high-style'; st.textContent = CSS; document.head.append(st); }
    const el = (this.el = document.createElement('div'));
    el.className = 'hg-hud';
    el.innerHTML = `<div class="hg-step"></div><div class="hg-seats"></div><div class="hg-btns"><button type="button" class="back" data-do="back">↩ Take the step back</button><button type="button" data-do="rules">? How to play</button><button type="button" class="level" data-do="level" title="How well the robot plays: tap to change"></button></div>
<div class="hg-goal">Goal: be the first to step <b>UP onto a third storey</b> · the pointer shows what you would do before you click · drag to look round the board</div>
<div class="hg-rules"><div><h2>How to play ${esc(HIGH.name)}</h2>
<p>You have <b>two robots</b>, in your colour. The first robot to step <b>up onto a third storey</b> wins.</p>
<ol><li><b>Tap one of your robots.</b></li><li><b>Tap a green square</b>: it steps there — a square beside it, one storey up at the most, any way down, never onto a glowing core nor onto another robot.</li><li><b>Tap an orange square</b>: it builds a storey there — a square beside where it now stands. On a tower of three storeys it sets a <b>glowing core</b>: nobody climbs there any more.</li></ol>
<p><b>Before you click</b>, the pointer shows what you would do: your robot where it would stand, the storey — or the core — where it would be built. A square framed in <b>red</b> is a third storey somebody else could step up onto next turn: build on it to seal it.</p>
<p>A <b>gold</b> square is a step that wins. Whoever cannot make a turn is out. Drag to look round the board; the wheel, or two fingers, bring it nearer. Alone, a robot plays the other side — the button <b>Robot</b> says how well, and changes it; up to three play together: those who ask at the arch within the same few seconds.</p>
<button type="button" data-do="close">Back to the board</button></div></div>`;
    (document.getElementById('ui') || document.body).append(el);
    this.q = (s) => el.querySelector(s);
    this.on = {}; this.key = '';
    el.addEventListener('click', (e) => {
      const b = e.target.closest?.('[data-do]');
      if (!b) { if (e.target === this.q('.hg-rules')) this.q('.hg-rules').classList.remove('on'); return; }
      e.preventDefault(); b.blur();
      if (b.dataset.do === 'rules') this.q('.hg-rules').classList.add('on');
      else if (b.dataset.do === 'close') this.q('.hg-rules').classList.remove('on');
      else this.on[b.dataset.do]?.();
    });
  }
  get reading() { return this.q('.hg-rules').classList.contains('on'); }
  open() { this.el.classList.add('on'); document.body.classList.add('high-open'); this.key = ''; this.q('.hg-rules').classList.remove('on'); }
  close() { this.el.classList.remove('on'); document.body.classList.remove('high-open'); this.on = {}; }
  /** Says it: { n (the step: 1 to 3, 0 none), text, sub, mine, tone, seats: [{ name, tone, turn, out }], back }. */
  show(m) {
    const key = JSON.stringify(m);
    if (key === this.key) return;
    this.key = key;
    const step = this.q('.hg-step');
    step.className = `hg-step${m.mine ? ' mine' : ''}`; step.style.setProperty('--tone', m.tone || '#f2c14e');
    step.innerHTML = `<b>${m.n ? `<i>${m.n}</i>` : ''}${esc(m.text)}</b>${m.sub ? `<small>${esc(m.sub)}</small>` : ''}`;
    this.q('.hg-seats').innerHTML = (m.seats || []).map((s) => `<span class="${s.turn ? 'turn' : ''}${s.out ? ' out' : ''}"><i style="--tone: ${s.tone}"></i>${esc(s.name)}</span>`).join('');
    this.q('.back').style.display = m.back ? '' : 'none';
    const lv = this.q('.level'); lv.style.display = m.level ? '' : 'none'; lv.innerHTML = m.level ? `Robot: <b>${esc(m.level)}</b> ⟳` : '';
  }
}

/** Dresses a robot as the ancients did: a tunic to the knees, a belt and a hem of gold, a drape over one shoulder in the colour of its player, a wreath of laurel. */
function dress(c, tone) {
  const CLOTH = [1.55, 1.5, 1.36], GOLD = [1.7, 1.3, 0.3], b = new Parts().get('paint');
  // (a robe to the ground, wide at the hem: one sees it from above, round the body, under so large a head)
  b.tint(...CLOTH, 1).place(0, 0, 0).lathe([[0.56, 0.07], [0.5, 0.24], [0.38, 0.5], [0.28, 0.72], [0.29, 0.9], [0.25, 1.0], [0.13, 1.05]], 14).pop();
  b.tint(...GOLD, 1).place(0, 0, 0).lathe([[0.565, 0.07], [0.575, 0.12], [0.55, 0.15]], 14).pop();
  b.tint(...GOLD, 1).place(0, 0, 0).lathe([[0.275, 0.69], [0.292, 0.72], [0.275, 0.75]], 12).pop();
  b.tint(...tone, 1).place(0, 0.8, 0, 0, 0, 0.72).lathe([[0.29, -0.08], [0.36, -0.07], [0.37, 0.07], [0.3, 0.08]], 14).pop();
  const robe = new THREE.Mesh(b.build(), cosmeticMaterial());
  robe.frustumCulled = false;
  c.root.add(robe);
  c.root.updateMatrixWorld(true);
  // (it hangs from the chest, and follows it as the robot walks)
  const chest = c.bones.Torso || c.bones.Body || c.bones.Abdomen;
  if (chest) chest.attach(robe);
  const w = new Parts().get('paint'), n = 15;
  for (let k = 0; k < n; k++) {
    if (k === 0) continue; // (the wreath is open over the brow)
    const a = (k / n) * Math.PI * 2;
    w.tint(...(k % 3 === 1 ? [0.5, 1.1, 0.35] : GOLD), 1).place(Math.sin(a) * 0.95, -0.46 + (k % 2) * 0.05, Math.cos(a) * 0.95, a + Math.PI / 2, 0, 1.2).lathe([[0.001, -0.27], [0.11, 0], [0.001, 0.27]], 4).pop();
  }
  const wreath = new THREE.Mesh(w.build(), cosmeticMaterial());
  wreath.frustumCulled = false;
  wreath.scale.setScalar(Math.min(c.factory.head.w, c.factory.head.d) * 0.5);
  c.headMount.add(wreath);
}

export class High {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'high';
    this.session = null;
    this.best = 0;
    this.app = null; // (given by the extra: the robots of the board are made as the game's own are)
    this.robots = null; // the six robots of the board: made the first time one comes near it
    this.hud = null;
    this.deck = 0; // m: how high the terrace stands (set as it is built: a hand over the highest ground under it)
    this.watching = null; // what is shown to who does not play: a table others play, or the game the board plays by itself
    /** The clock everybody shares (ms): the tables are made up on it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = HIGH, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    const drum = (p, k = 1) => {
      // (a cooling tower, as one reads it from far: wide at its foot, waisted, a lip at its top)
      p.tint(1, 1, 1, 1).place(0, 0, 0).lathe([[1.24 * k, 0], [1.24 * k, 0.1 * k], [1.07 * k, 0.24 * k], [0.98 * k, ST * 0.56 * k], [1.03 * k, (ST - 0.28) * k], [1.17 * k, (ST - 0.2) * k], [1.17 * k, (ST - 0.03) * k], [0.001, ST * k]], 16).pop();
      for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2 + 0.4; p.tint(0.14, 0.18, 0.28, 1).place(Math.cos(a) * 1.02 * k, 0.12 * k, Math.sin(a) * 1.02 * k, Math.PI / 2 - a).box(-0.17 * k, 0, -0.07 * k, 0.17 * k, 0.46 * k, 0.07 * k).pop(); }
    };
    const core = (p, k = 1) => p.tint(0.1, 0.75, 0.3, 1).place(0, 0, 0).lathe([[0.82 * k, 0.12 * k], [0.76 * k, 0.42 * k], [0.52 * k, 0.68 * k], [0.2 * k, 0.8 * k], [0.001, 0.83 * k]], 12).pop();
    const light = (name, tone) => surfaceMaterial({ name: `high-${name}`, rough: 0.5, spec: 0.1, emissive: tone });
    const x = L.at.x, z = L.at.z, half = L.half, ground = (px, pz) => this.data.heightAt(px, pz), D = (this.deck = deckOf(ground));
    // ---- the arch: on the grass at the south edge of the terrace, the board behind it
    {
      const parts = new Parts(), paint = parts.get('paint');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'a board game, life-size · alone, two or three', { tone: [0.2, 0.5, 0.95] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw);
      this.group.add(parts.toMeshes(mats, { name: 'high-gate', layers: staticCaster(world.engine.tier) }));
      for (const side of [-1, 1]) world.collision.addCircle(g.x + rx * side * 1.7, g.z + rz * side * 1.7, 0.22);
    }
    // ---- the terrace and the board: there for everybody, always
    const stage = (this.stage = new THREE.Group());
    stage.name = 'high-stage';
    {
      const parts = new Parts(), p = parts.get('paint'), out = half + 0.8;
      // the ground slopes a little under it: a plinth of stone from below the lowest grass to the terrace, a course of
      // paler stone round its top — and the terrace of marble on it
      let lo = Infinity;
      for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) lo = Math.min(lo, ground(x + (i * out) / 6, z + (j * out) / 6));
      p.tint(0.5, 0.46, 0.4, 1).box(x - out, lo - 0.9, z - out, x + out, D - 0.62, z + out);
      p.tint(0.62, 0.58, 0.5, 1).box(x - out - 0.12, D - 0.66, z - out - 0.12, x + out + 0.12, D - 0.44, z + out + 0.12);
      p.tint(0.74, 0.7, 0.62, 1).box(x - half, D - 0.5, z - half, x + half, D - 0.16, z + half);
      // steps up to it on the side of the arch, as wide as the arch: from the grass to the marble
      const z0 = z + out + 0.12, gs = ground(x, z0 + 1.1), steps = Math.max(2, Math.min(9, Math.ceil((D - 0.44 - gs) / 0.24))), run = steps * 0.42;
      for (let k = 0; k < steps; k++) p.tint(...(k % 2 ? [0.7, 0.66, 0.58] : [0.64, 0.6, 0.52]), 1).box(x - 2.6, gs - 0.6, z0 + k * 0.42, x + 2.6, D - 0.44 - (k + 1) * ((D - 0.44 - gs) / (steps + 1)), z0 + (k + 1) * 0.42);
      // the floor of the board: whiter marble, a border of gold, a frieze of blue squares round it — and the squares,
      // a mosaic of sand and of sea, a hand apart
      p.tint(0.84, 0.81, 0.74, 1).box(x - 8.95, D - 0.16, z - 8.95, x + 8.95, D - 0.08, z + 8.95);
      for (const [x0, z0, x1, z1] of [[-8.2, -8.2, 8.2, -8.0], [-8.2, 8.0, 8.2, 8.2], [-8.2, -8.2, -8.0, 8.2], [8.0, -8.2, 8.2, 8.2]]) p.tint(1.1, 0.78, 0.12, 1).box(x + x0, D - 0.08, z + z0, x + x1, D - 0.06, z + z1);
      for (let k = -10; k <= 10; k += 2) for (const side of [-1, 1]) p.tint(0.06, 0.26, 0.7, 1).box(x + k * 0.82 - 0.26, D - 0.08, z + side * 8.56 - 0.2, x + k * 0.82 + 0.26, D - 0.055, z + side * 8.56 + 0.2).box(x + side * 8.56 - 0.2, D - 0.08, z + k * 0.82 - 0.26, x + side * 8.56 + 0.2, D - 0.055, z + k * 0.82 + 0.26);
      for (const i of SQUARES) { const dark = ((i % 5) + Math.floor(i / 5)) % 2; p.tint(...(dark ? [0.1, 0.36, 0.52] : [0.82, 0.68, 0.42]), 1).box(sqX(i) - S3 / 2 + 0.07, D - 0.08, sqZ(i) - S3 / 2 + 0.07, sqX(i) + S3 / 2 - 0.07, D, sqZ(i) + S3 / 2 - 0.07); }
      // round the terrace, low things — nothing stands between one and the board: the stumps of columns, and olive
      // trees in their tubs
      for (const [cx, cz, h] of [[-10.6, -10.6, 2.4], [10.6, -10.6, 1.2], [-10.6, 10.6, 1.5], [10.6, 10.6, 2.8], [-5.6, -10.8, 0.9], [5.6, 10.8, 1.1], [-10.8, 5.6, 1.3], [10.8, -5.6, 0.8]]) p.tint(0.82, 0.79, 0.72, 1).box(x + cx - 0.55, D - 0.16, z + cz - 0.55, x + cx + 0.55, D + 0.06, z + cz + 0.55).cylinder(x + cx, D + 0.06, z + cz, 0.4, 0.36, h, 12);
      for (const [tx, tz] of [[-10.7, -4.2], [10.7, 4.2], [-4.2, 10.7], [4.2, -10.7]]) {
        p.tint(0.86, 0.5, 0.3, 1).cylinder(x + tx, D - 0.16, z + tz, 0.5, 0.64, 0.7, 10);
        p.tint(0.42, 0.3, 0.2, 1).cylinder(x + tx, D + 0.5, z + tz, 0.11, 0.08, 1.3, 6);
        p.tint(0.22, 0.44, 0.2, 1); ball(p, x + tx, D + 2.1, z + tz, 0.85, 0.7, 0.85); ball(p, x + tx + 0.45, D + 1.8, z + tz + 0.2, 0.5); ball(p, x + tx - 0.4, D + 1.85, z + tz - 0.3, 0.55);
      }
      // the four corners are no squares: a column stands on each, an atom alight on it
      const glow = parts.get('glow');
      for (const i of [0, 4, 20, 24]) {
        const cx = sqX(i), cz = sqZ(i);
        p.tint(0.84, 0.81, 0.74, 1).box(cx - 0.62, D - 0.08, cz - 0.62, cx + 0.62, D + 0.16, cz + 0.62).cylinder(cx, D + 0.16, cz, 0.42, 0.36, 3.1, 12).box(cx - 0.56, D + 3.26, cz - 0.56, cx + 0.56, D + 3.5, cz + 0.56);
        glow.tint(0.6, 1.7, 0.8, 1).place(cx, D + 4.1, cz).lathe([[0.001, -0.26], [0.2, -0.18], [0.27, 0], [0.2, 0.18], [0.001, 0.26]], 8).pop();
        for (const roll of [0.9, -0.9, 0]) glow.tint(1.6, 1.3, 0.5, 1).place(cx, D + 4.1, cz, 0, roll ? 0 : Math.PI / 2, roll).lathe([[0.5, -0.02], [0.54, -0.02], [0.54, 0.02], [0.5, 0.02]], 14).pop();
      }
      // where the players stand: a step at each side of the board, in the colour of its seat
      SIDES.forEach(([dx, dz], seat) => p.tint(...TONES[seat].map((c) => c * 0.8), 1).box(x + dx * 10.4 - 1.1, D - 0.16, z + dz * 10.4 - 1.1, x + dx * 10.4 + 1.1, D + 0.2, z + dz * 10.4 + 1.1));
      stage.add(parts.toMeshes(mats, { name: 'high-deck', layers: staticCaster(world.engine.tier) }));
      world.scatter?.keepClear?.(x, z, out + 5.5); // (nothing grows under it nor against it)
      // ---- the terrace is a floor: one walks up its steps and round the board, among the columns — not onto the
      // mosaic, where towers go up and robots walk. Where its stone stands too high over the grass to step up, a
      // ring of circles stops whoever comes at it from below (and nobody who stands on it).
      const col = world.collision, STEP = 0.75;
      const floor = (px, pz) => {
        const ax = Math.abs(px - x), az = Math.abs(pz - z);
        if (ax <= out && az <= out) {
          for (const [dx, dz] of SIDES) if (Math.abs(px - x - dx * 10.4) <= 1.1 && Math.abs(pz - z - dz * 10.4) <= 1.1) return D + 0.2;
          return ax <= 8.95 && az <= 8.95 ? D - 0.08 : ax <= half && az <= half ? D - 0.16 : D - 0.44;
        }
        // (the steps: a slope under the feet, from the grass to the stone)
        return ax <= 2.6 && pz > z + out && pz <= z0 + run ? gs + (D - 0.44 - gs) * clamp(1 - (pz - z0) / run, 0, 1) : null;
      };
      col.addPlatform({ clearance: STEP, heightAt: floor, bounds: [x - out, z - out, x + out, z0 + run] });
      col.addBox(x, z, 8.55, 8.55, 0, D - 1.5, D + 9);
      for (let k = 0; k < 12; k++) {
        const t = -out + 1.06 + k * ((2 * out - 2.12) / 11);
        for (const side of [-1, 1]) { col.addCircle(x + t, z + side * (out - 1.06), 1.25, -1e9, D - 0.44 - STEP); col.addCircle(x + side * (out - 1.06), z + t, 1.25, -1e9, D - 0.44 - STEP); }
      }
      // (what stands on the terrace is in the way of who walks on it: the stumps of columns, the tubs of the olive trees)
      for (const [cx, cz] of [[-10.6, -10.6], [10.6, -10.6], [-10.6, 10.6], [10.6, 10.6], [-5.6, -10.8], [5.6, 10.8], [-10.8, 5.6], [10.8, -5.6]]) col.addCircle(x + cx, z + cz, 0.45, D - 1.5, D + 6);
      for (const [tx, tz] of [[-10.7, -4.2], [10.7, 4.2], [-4.2, 10.7], [4.2, -10.7]]) col.addCircle(x + tx, z + tz, 0.62, D - 1.5, D + 6);
    }
    const pool = (build, n, material = 'paint', tones = false) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), typeof material === 'string' ? mats[material] : material, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tones) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      stage.add(mesh);
      return mesh;
    };
    // a storey: a reactor drum (a copy is given the tone of its level, and is a little narrower the higher it is), a band of light round it
    this.storeys = pool((p) => drum(p), 64, 'paint', true);
    if (!world.engine.tier.phone) this.storeys.layers.enable(LAYER.DYNAMIC_CASTER); // (a tower throws its shadow on the marble)
    this.bands = pool((p) => p.tint(1, 1, 1, 1).place(0, ST - 0.31, 0).lathe([[1.175, 0], [1.21, 0.02], [1.21, 0.2], [1.175, 0.22]], 16).pop(), 64, 'paint', true);
    // a disc under each robot, in the colour of its player; and paper in the air over whoever has won
    this.discs = pool((p) => p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1.0, 1.08, 0.07, 22), 6, 'paint', true);
    this.confetti = pool((p) => p.tint(1, 1, 1, 1).box(-0.1, -0.012, -0.065, 0.1, 0.012, 0.065), 96, 'paint', true);
    // what seals a tower: a collar of steel, and in it a core that glows
    this.lids = pool((p) => p.tint(0.3, 0.32, 0.36, 1).place(0, 0, 0).lathe([[1.04, 0], [1.04, 0.1], [0.84, 0.16], [0.8, 0.14]], 12).pop(), 22);
    this.cores = pool((p) => core(p), 22, light('core', [0.15, 1.1, 0.4]));
    // what lights up a square: a frame of light on it — one mesh a colour: a step, a step that wins, a storey to build, what the pointer is on
    // (each wears its colour as well as glowing with it: in the sun a white thing that glows is only white)
    const frame = (w, t, c) => (p) => { for (const [x0, z0, x1, z1] of [[-w, -w, w, -w + t], [-w, w - t, w, w], [-w, -w, -w + t, w], [w - t, -w, w, w]]) p.tint(...c, 1).box(x0, 0, z0, x1, 0.07, z1); };
    const ring = (r0, r1, c) => (p) => p.tint(...c, 1).place(0, 0, 0).lathe([[r0, 0], [r1, 0], [r1, 0.07], [r0, 0.07]], 20).pop();
    this.marks = {
      step: pool(frame(1.36, 0.3, [0.02, 0.5, 0.1]), 10, light('step', [0.05, 0.9, 0.2])), win: pool(frame(1.36, 0.4, [0.9, 0.6, 0.02]), 4, light('win', [1.2, 0.8, 0.05])), build: pool(frame(1.36, 0.3, [1.0, 0.2, 0.0]), 10, light('build', [0.95, 0.16, 0.0])),
      pick: pool(ring(0.74, 0.98, [1, 1, 1]), 2, light('pick', [1.2, 1.2, 1.2])), sel: pool(ring(0.82, 1.14, [0.95, 0.7, 0.05]), 1, light('sel', [1.2, 0.9, 0.1])), cursor: pool(frame(1.48, 0.1, [0.9, 0.9, 0.9]), 1, light('cursor', [0.8, 0.8, 0.8])),
    };
    this.marks.danger = pool(frame(1.44, 0.2, [1.0, 0.05, 0.05]), 6, light('danger', [1.3, 0.05, 0.05]));
    this.marks.last = pool(frame(1.46, 0.07, [0.6, 0.8, 1.0]), 1, light('last', [0.5, 0.75, 1.1]));
    // what one would do, shown under the pointer before one clicks — of glass, in the tone of what it will be: the
    // storey one would build (and the ring round its top), the core one would seal a tower with, one's robot where it
    // would stand
    const glass = (opacity) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false });
    this.ghosts = {
      storey: pool((p) => drum(p), 1, glass(0.7), true),
      band: pool((p) => p.tint(1, 1, 1, 1).place(0, ST - 0.31, 0).lathe([[1.175, 0], [1.21, 0.02], [1.21, 0.2], [1.175, 0.22]], 16).pop(), 1, glass(0.85), true),
      core: pool((p) => { p.tint(1, 1, 1, 1).place(0, 0, 0).lathe([[1.04, 0], [1.04, 0.1], [0.84, 0.16], [0.8, 0.14]], 12).pop(); core(p); }, 1, glass(0.6), true),
      pawn: pool((p) => { p.tint(1, 1, 1, 1).place(0, 0, 0).lathe([[0.56, 0.07], [0.5, 0.24], [0.38, 0.5], [0.28, 0.72], [0.29, 0.9], [0.25, 1.0], [0.13, 1.05]], 14).pop(); ball(p, 0, 1.44, 0, 0.5, 0.42, 0.5); }, 1, glass(0.66), true),
    };
    for (const m of Object.values(this.ghosts)) m.renderOrder = 3;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  /** The six robots of the board — two a seat, in a toga and the colour of their player: made the first time one comes near the board. */
  _robots() {
    const factory = this.app?.me?.factory;
    if (this.robots || !factory) return this.robots;
    this.robots = [];
    for (let s = 0; s < HIGH.seats; s++) for (let r = 0; r < 2; r++) {
      const c = factory.create(SKINS[s]);
      dress(c, TONES[s]);
      c.root.scale.setScalar(TALL);
      c.setAnim(ANIM.idle);
      c.root.visible = false; c.root.name = `high-robot-${s}-${r}`;
      this.stage.add(c.root);
      this.robots.push({ c, seat: s, r, sq: -1, mv: null, x: 0, y: 0, z: 0, yaw: 0, danced: false });
    }
    return this.robots;
  }

  setBest(turns) { this.best = turns || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The table one who asks now would sit at: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), HIGH.every, ROUNDS); }
  /** How high one stands on square `i` of game `g`. */
  top(g, i) { return this.deck + (g ? g.h[i] * ST : 0); }

  /**
   * Puts the board of the session where its game has it. `S`: what the page shows on top of the game — the squares
   * that may be chosen (S.marks: { step, win, build, pick }: lists of squares), the robot that is chosen (S.sel), a
   * robot shown where it would stand (S.ghost: { seat, r, sq }), the storey that is coming down (S.anim), what the
   * pointer is on (S.hover), what one would do there (S.preview: { kind: 'step' | 'storey' | 'core', sq }), the
   * squares somebody else could win on (S.danger), the square last built on by another (S.lastSq).
   */
  _draw(S, time, dt) {
    const L = HIGH, g = S.game, m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, D = this.deck;
    const put = (mesh, i, x, y, z, yaw = 0, sx = 1, sy = 1) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(0, yaw, 0, 'YXZ')), sc.set(sx, sy, sx)); mesh.setMatrixAt(i, m); return true; };
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    let ns = 0, nl = 0;
    const a = S.anim, kd = a && a.build >= 0 ? clamp((time - a.t0 - HOP) / DROP, 0, 1) : 1;
    if (g) {
      for (const i of SQUARES) {
        const x = sqX(i), z = sqZ(i);
        for (let lv = 0; lv < g.h[i]; lv++) {
          // (the storey that is being built comes down from above)
          const fresh = a && a.build === i && !a.lid && lv === g.h[i] - 1, up = fresh ? (1 - kd) * (1 - kd) * 7 : 0;
          if (fresh && kd <= 0) continue;
          // (it lands, and gives a little under its own weight)
          const w = WIDE[lv], since = fresh ? time - a.t0 - HOP - DROP : 1, sy = since > 0 && since < 0.3 ? 1 - 0.16 * Math.sin((Math.PI * since) / 0.3) : 1;
          if (put(this.storeys, ns, x, D + lv * ST + up, z, lv * 0.9, w, sy)) { this.storeys.instanceColor.setXYZ(ns, ...LEVEL[lv]); put(this.bands, ns, x, D + lv * ST + up, z, 0, w, sy); this.bands.instanceColor.setXYZ(ns, ...BAND[lv]); ns++; }
        }
        if (g.lid[i]) { const fresh = a && a.build === i && a.lid, up = fresh ? (1 - kd) * (1 - kd) * 7 : 0; if (!(fresh && kd <= 0) && put(this.lids, nl, x, D + TOP * ST + up, z, 0, WIDE[2] + 0.04)) { put(this.cores, nl, x, D + TOP * ST + up, z, 0, WIDE[2] + 0.04, 1 + 0.04 * Math.sin(time * 3 + i)); nl++; } }
      }
    }
    flush(this.storeys, ns); flush(this.bands, ns); flush(this.lids, nl); flush(this.cores, nl);
    // ---- the robots: each walks from where it is shown to where the game — or a step one is trying — has it
    for (const rb of this.robots || []) {
      const c = rb.c, on = !!g && rb.seat < g.n && !g.out[rb.seat];
      c.root.visible = on;
      if (!on) { rb.sq = -1; rb.mv = null; rb.danced = false; continue; }
      const want = S.ghost && S.ghost.seat === rb.seat && S.ghost.r === rb.r ? S.ghost.sq : g.at[rb.seat][rb.r];
      if (rb.sq < 0) { rb.sq = want; rb.yaw = Math.atan2(L.at.x - sqX(want), L.at.z - sqZ(want)); }
      if (!rb.mv && rb.sq !== want) rb.mv = { from: rb.sq, to: want, t0: time, y0: rb.y || this.top(g, rb.sq) };
      let anim = ANIM.idle;
      if (rb.mv) {
        const k = clamp((time - rb.mv.t0) / HOP, 0, 1), fx = sqX(rb.mv.from), fz = sqZ(rb.mv.from), tx = sqX(rb.mv.to), tz = sqZ(rb.mv.to), y1 = this.top(g, rb.mv.to), climb = Math.abs(y1 - rb.mv.y0) > 0.1;
        const ease = k * k * (3 - 2 * k);
        rb.x = fx + (tx - fx) * ease; rb.z = fz + (tz - fz) * ease; rb.y = rb.mv.y0 + (y1 - rb.mv.y0) * ease + (climb ? Math.sin(Math.PI * k) * 0.9 : 0);
        rb.yaw = Math.atan2(tx - fx, tz - fz);
        anim = climb ? ANIM.jump : ANIM.walk;
        if (k >= 1) { rb.sq = rb.mv.to; rb.mv = null; }
      } else { rb.x = sqX(rb.sq); rb.z = sqZ(rb.sq); rb.y = this.top(g, rb.sq); }
      const won = g.winner === rb.seat;
      if (won && !rb.mv && !rb.danced) { rb.danced = true; c.emote(Math.max(0, EMOTE_LIST.findIndex((q2) => q2.clip === 'Dance'))); }
      if (!won) rb.danced = false;
      c.root.position.set(rb.x, rb.y, rb.z); c.root.rotation.y = rb.yaw;
      if (!(won && rb.danced)) c.setAnim(anim, 1);
      c.update(dt);
    }
    // ---- under each robot a disc in the colour of its player; over whoever has won, paper in the air
    let nd = 0, nc = 0;
    for (const rb of this.robots || []) {
      if (!rb.c.root.visible) continue;
      if (put(this.discs, nd, rb.x, rb.y + 0.01, rb.z)) { this.discs.instanceColor.setXYZ(nd, ...TONES[rb.seat]); nd++; }
      if (!g || g.winner !== rb.seat || S.phase !== 'done') continue;
      for (let k = 0; k < 48 && nc < this.confetti.instanceMatrix.count; k++) {
        const age = (time * 0.42 + k / 48) % 1, turn = k * 2.399, far = 0.4 + age * (1.6 + (k % 5) * 0.35), col = k % 3 === 0 ? [1.6, 1.25, 0.3] : k % 3 === 1 ? TONES[rb.seat] : [1.5, 1.5, 1.5];
        m.compose(v.set(rb.x + Math.cos(turn) * far, rb.y + 4.2 + 3.4 * age - 5.2 * age * age, rb.z + Math.sin(turn) * far), q.setFromEuler(e.set(time * 5 + k, k, time * 3 + k * 2)), sc.set(1, 1, 1));
        this.confetti.setMatrixAt(nc, m); this.confetti.instanceColor.setXYZ(nc, ...col); nc++;
      }
    }
    flush(this.discs, nd); flush(this.confetti, nc);
    // ---- what lights up
    const lift = (sq) => D + (g ? g.h[sq] * ST + (g.lid[sq] ? 0.9 : 0) : 0) + 0.03 + 0.03 * Math.sin(time * 5);
    for (const kind of ['step', 'win', 'build']) {
      const mesh = this.marks[kind], list = S.marks?.[kind] || [];
      list.forEach((sq, i) => put(mesh, i, sqX(sq), lift(sq), sqZ(sq)));
      flush(mesh, Math.min(list.length, mesh.instanceMatrix.count));
    }
    const mine = (r) => (this.robots || []).find((rb) => rb.seat === S.me && rb.r === r);
    let np = 0;
    for (const r of S.marks?.pick || []) { const rb = mine(r); if (rb && put(this.marks.pick, np, rb.x, rb.y + 0.03, rb.z, 0, 1 + 0.08 * Math.sin(time * 6))) np++; }
    flush(this.marks.pick, np);
    const sel = S.sel >= 0 && S.mine ? mine(S.sel) : null;
    if (sel) put(this.marks.sel, 0, sel.x, sel.y + 0.04, sel.z, time * 1.2);
    flush(this.marks.sel, sel ? 1 : 0);
    if (S.hover >= 0 && S.mine) put(this.marks.cursor, 0, sqX(S.hover), lift(S.hover) + 0.05, sqZ(S.hover));
    flush(this.marks.cursor, S.hover >= 0 && S.mine ? 1 : 0);
    // (a third storey somebody else could step up onto: framed in red, while it is one's turn)
    const danger = S.mine && g ? S.danger || [] : [];
    danger.forEach((sq, i) => put(this.marks.danger, i, sqX(sq), lift(sq) + 0.02, sqZ(sq), 0, 1 + 0.03 * Math.sin(time * 7)));
    flush(this.marks.danger, Math.min(danger.length, this.marks.danger.instanceMatrix.count));
    const last = S.mine && g && S.lastSq >= 0 && S.phase === 'pick' ? S.lastSq : -1;
    if (last >= 0) put(this.marks.last, 0, sqX(last), lift(last) + 0.01, sqZ(last));
    flush(this.marks.last, last >= 0 ? 1 : 0);
    // ---- under the pointer, before one clicks: what one would do — it floats a little, it is not there yet
    const pv = S.mine && g ? S.preview : null, G = this.ghosts, bob = 0.07 + 0.05 * Math.sin(time * 4.5);
    let ns2 = 0, nc2 = 0, np2 = 0;
    if (pv && pv.kind === 'storey') {
      const lv = Math.min(TOP - 1, g.h[pv.sq]);
      put(G.storey, 0, sqX(pv.sq), D + lv * ST + bob, sqZ(pv.sq), lv * 0.9, WIDE[lv]); G.storey.instanceColor.setXYZ(0, ...LEVEL[lv].map((c) => c * 1.25));
      put(G.band, 0, sqX(pv.sq), D + lv * ST + bob, sqZ(pv.sq), 0, WIDE[lv]); G.band.instanceColor.setXYZ(0, ...BAND[lv]);
      ns2 = 1;
    } else if (pv && pv.kind === 'core') { put(G.core, 0, sqX(pv.sq), D + TOP * ST + bob, sqZ(pv.sq), 0, WIDE[2] + 0.04); G.core.instanceColor.setXYZ(0, 0.3, 1.5, 0.6); nc2 = 1; }
    else if (pv && pv.kind === 'step') { put(G.pawn, 0, sqX(pv.sq), this.top(g, pv.sq) + bob, sqZ(pv.sq), 0, TALL, TALL); G.pawn.instanceColor.setXYZ(0, ...TONES[S.me] || [1, 1, 1]); np2 = 1; }
    flush(G.storey, ns2); flush(G.band, ns2); flush(G.core, nc2); flush(G.pawn, np2);
  }

  update(dt) {
    const s = this.session, time = this.clock() / 1000;
    if (s) { this._draw(s.table, time, dt || 0.016); return; }
    // ---- nobody on this page plays: within sight of the board, the table that others play is shown — and when
    // there is none, the game the board plays by itself (far from it, nothing at all)
    const pl = this.app?.player, far = pl ? Math.hypot(pl.pos.x - HIGH.at.x, pl.pos.z - HIGH.at.z) : Infinity;
    if (!(far < HIGH.watch) || !this._robots()) {
      if (this.watching) { this.watching = null; this._draw({ game: null, marks: {}, hover: -1, sel: -1 }, time, 0.016); for (const rb of this.robots || []) { rb.c.root.visible = false; rb.sq = -1; rb.mv = null; } }
      return;
    }
    const W = (this.watching ||= { game: null, marks: {}, anim: null, ghost: null, me: -1, mine: false, hover: -1, sel: -1, phase: 'turn', preview: null, run: null, live: false, names: [], cache: {}, seen: null });
    const fresh = (run) => { if (W.run === run) return; W.run = run; W.anim = null; W.game = null; for (const rb of this.robots) { rb.sq = -1; rb.mv = null; rb.danced = false; } };
    // (the table most are at; of those at it, the page whose game is furthest on)
    const tables = new Map();
    for (const o of this.crowd?.of() || []) { const hd = heard(o.d); if (hd?.game) { const t = tables.get(o.run) || tables.set(o.run, { run: o.run, n: 0, game: null, sum: -1, names: [] }).get(o.run); t.n++; t.names.push(o.peer?.name || ''); const sum = hd.game.h.reduce((a2, b2) => a2 + b2, 0) + hd.game.lid.filter(Boolean).length; if (sum > t.sum) { t.sum = sum; t.game = hd.game; } } }
    let table = null;
    for (const t of tables.values()) if (!table || t.n > table.n || (t.n === table.n && t.run < table.run)) table = t;
    if (table) {
      this.crowd.watch?.(table.run);
      fresh(`t${table.run}`);
      // (a storey that was not there a moment ago comes down from above, as those who play see it)
      if (W.game) for (const i of SQUARES) if (table.game.h[i] > W.game.h[i] || (table.game.lid[i] && !W.game.lid[i])) W.anim = { seat: -1, build: i, lid: table.game.lid[i] && !W.game.lid[i], t0: time };
      W.game = table.game; W.live = true; W.names = table.names;
    } else {
      const c = showAt(this.clock(), W.cache, 2);
      fresh(`s${c.n}`);
      if (c.last && c.last !== W.seen && !c.behind) { if (W.seen || c.turns <= 1) W.anim = { seat: -1, build: c.last.build, lid: c.last.lid, t0: time }; W.seen = c.last; }
      if (c.behind) W.seen = c.last;
      W.game = c.game; W.live = false; W.names = [];
    }
    W.phase = W.game.winner >= 0 ? 'done' : 'turn';
    this._draw(W, time, dt || 0.016);
  }

  /**
   * A game is asked for: the player is put at a side of the board and waits there until the table is made up.
   * `io`: { play, note, mates }. Returns the session — the driver of the player (see src/extras/plug.js): step,
   * camera, line, over (`score`: the turns one took to win — nothing for who did not), ended, drop, close, auto.
   */
  open(player, io) {
    const L = HIGH, start = this.nextStart(), back = this.gate, input = this.app?.input, D = this.deck;
    this._robots();
    // (what was shown while nobody here played is put away: the board is this table's now)
    this.watching = null;
    for (const rb of this.robots || []) { rb.c.root.visible = false; rb.sq = -1; rb.mv = null; rb.danced = false; }
    const hud = (this.hud ||= typeof document !== 'undefined' ? new Hud() : null);
    // (when one sat down, in whole ms from the start of the table — before it, as a rule: who sits where is settled by it)
    const joined = Math.round(this.clock() - start.at);
    let level0 = 1; try { const k = localStorage.getItem(KEPT); if (k !== null && LEVELS[Number(k)]) level0 = Number(k); } catch { /* no storage */ }
    const S = { level: level0, game: null, me: -1, seats: [], marks: {}, anim: null, ghost: null, mine: false, phase: 'wait', sel: -1, to: -1, hover: -1, preview: null, danger: [], lastSq: -1, k: 0, last: { from: 0, to: 0, b: 0 }, known: [0, 0, 0], seen: [0, 0, 0], thinkAt: 0, after: 0, said: -1, side: SIDES[0], orbit: 0, zoom: 1, look: [0, 0], cam: null, taps: [] };
    // ---- the pointer: a tap chooses, a drag turns the picture round the board
    const view = typeof document !== 'undefined' ? document.getElementById('view') : null, ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), box = new THREE.Box3(), hit = new THREE.Vector3(), ptr = { x: 0, y: 0, mouse: false, down: null };
    const fingers = new Map(); // (two of them: the board comes nearer as they part)
    const onDown = (e) => { fingers.set(e.pointerId, [e.clientX, e.clientY]); ptr.down = { x: e.clientX, y: e.clientY, lx: e.clientX, id: e.pointerId, moved: fingers.size > 1, t: performance.now() }; ptr.x = e.clientX; ptr.y = e.clientY; };
    const onMove = (e) => {
      ptr.x = e.clientX; ptr.y = e.clientY; ptr.mouse = e.pointerType === 'mouse';
      const f = fingers.get(e.pointerId);
      if (f && fingers.size === 2) {
        const [a, b] = [...fingers.values()], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]);
        f[0] = e.clientX; f[1] = e.clientY;
        const d1 = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d0 > 10 && d1 > 10) S.zoom = clamp((S.zoom * d0) / d1, 0.6, 1.15);
        if (ptr.down) ptr.down.moved = true;
        return;
      }
      if (f) { f[0] = e.clientX; f[1] = e.clientY; }
      const d = ptr.down;
      if (!d || d.id !== e.pointerId) return;
      if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 10) d.moved = true;
      if (d.moved) S.orbit = clamp(S.orbit - (e.clientX - d.lx) * 0.006, -1.3, 1.3);
      d.lx = e.clientX;
    };
    const onUp = (e) => { fingers.delete(e.pointerId); const d = ptr.down; if (!d || d.id !== e.pointerId) return; ptr.down = null; if (!d.moved && e.type === 'pointerup' && performance.now() - d.t < 700) S.taps.push([e.clientX, e.clientY]); };
    const onWheel = (e) => { S.zoom = clamp(S.zoom * Math.exp(Math.sign(e.deltaY) * 0.08), 0.6, 1.15); };
    view?.addEventListener('wheel', onWheel, { passive: true });
    view?.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    /**
     * What is under a point of the screen: { r (one of one's own robots: 0 or 1, else -1), sq (a square, else -1) }.
     * A robot stands in front of the squares behind it: when the point is on one of one's robots and on a square
     * of `marked` (those that may be chosen now) at once, it means whichever has its middle nearer the point.
     */
    const under = (x, y, marked = []) => {
      const out = { r: -1, sq: -1 }, g = S.game;
      if (!S.cam || !view || !g) return out;
      const rect = view.getBoundingClientRect(), o = ray.ray.origin, d = ray.ray.direction;
      ray.setFromCamera(ndc.set(((x - rect.left) / rect.width) * 2 - 1, -(((y - rect.top) / rect.height) * 2 - 1)), S.cam);
      const off = (X, Y, Z) => { hit.set(X, Y, Z).project(S.cam); return Math.hypot(rect.left + (hit.x * 0.5 + 0.5) * rect.width - x, rect.top + (-hit.y * 0.5 + 0.5) * rect.height - y); };
      let near = Infinity;
      for (const rb of this.robots || []) {
        if (rb.seat !== S.me || !rb.c.root.visible) continue;
        box.min.set(rb.x - 0.7, rb.y, rb.z - 0.7); box.max.set(rb.x + 0.7, rb.y + 1.75 * TALL, rb.z + 0.7);
        if (ray.ray.intersectBox(box, hit)) { const q = off(rb.x, rb.y + 1.1, rb.z); if (q < near) { near = q; out.r = rb.r; out.sq = rb.sq; } }
      }
      for (const i of marked) {
        // (the top of the square — of what is built on it —, where the light that marks it lies)
        const top = this.top(g, i) + (g.lid[i] ? 0.85 : 0), t = d.y < -1e-6 ? (top - o.y) / d.y : -1;
        if (t <= 0 || Math.abs(o.x + d.x * t - sqX(i)) > S3 / 2 || Math.abs(o.z + d.z * t - sqZ(i)) > S3 / 2) continue;
        const q = off(sqX(i), top, sqZ(i)); if (q < near) { near = q; out.r = -1; out.sq = i; }
      }
      if (near < Infinity) return out;
      let best = Infinity;
      for (const i of SQUARES) {
        box.min.set(sqX(i) - S3 / 2, D - 0.3, sqZ(i) - S3 / 2); box.max.set(sqX(i) + S3 / 2, this.top(g, i) + (g.lid[i] ? 0.85 : 0), sqZ(i) + S3 / 2);
        if (ray.ray.intersectBox(box, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < best) { best = d; out.r = -1; out.sq = i; } }
      }
      return out;
    };
    /** Makes a turn on this page's game, and shows it. */
    const make = (t, now) => {
      const g = S.game, seat = g.turn, lid = t.build >= 0 && g.h[t.build] >= TOP;
      play(g, t);
      S.anim = { seat, build: t.build, lid, t0: now };
      S.lastSq = seat === S.me ? -1 : t.build;
      S.known[seat]++;
      S.phase = 'show'; S.marks = {}; S.ghost = null; S.preview = null; S.sel = -1; S.to = -1;
      io.play('land', { volume: 0.4 });
    };
    /** One's own turn, made: the others are told. */
    const mine = (t, now) => { S.k++; S.last = { from: t.from, to: t.to, b: t.build + 1 }; make(t, now); };
    const takeBack = () => { if (S.phase === 'build') { S.phase = 'step'; S.ghost = null; S.to = -1; io.play('tick'); } };
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.idle, state: S, table: S, auto: false,
      // (what the others are told: that one is at this table and when one sat down; how many turns one has made, and
      // the last of them; and the board as this page has it, for who only watches — ./rules.js, tellOf)
      tell: () => tellOf(S.game, joined, S.k, S.last),
      step: (dt, pl) => {
        const now = this.clock() / 1000, real = (this.clock() - start.at) / 1000, mates = io.mates?.() || [];
        if (input?.locked) input.exitLock?.(); // (a pointer one cannot see chooses nothing)
        const taps = S.taps.splice(0);
        // ---- the table is made up as its start leaves (and a moment after: everybody must have been heard)
        if (!S.game && real >= L.grace) {
          const all = [{ id: '', name: 'You', joined, me: true }, ...mates.filter((o) => heard(o.d)).map((o) => ({ id: o.id, name: o.peer.name, joined: heard(o.d).joined }))].sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1));
          const sat = all.slice(0, L.seats);
          if (!sat.some((p) => p.me)) { io.note('That table is full: another is made up in a moment.', 4000); session.ended = true; return; }
          if (sat.length === 1) sat.push({ id: '', name: 'The robot', robot: true });
          S.seats = sat.map((p, s) => ({ ...p, name: p.me ? 'You' : p.name, colour: SEAT_NAMES[s] }));
          S.me = sat.findIndex((p) => p.me); S.side = SIDES[S.me];
          S.game = newGame(sat.length, false); S.phase = 'turn'; S.thinkAt = now + L.think;
          S.seen = S.seats.map(() => now);
          io.play('start');
        }
        const g = S.game;
        if (g) {
          // ---- a turn shown to its end before anything else happens
          if (S.phase === 'show' && now - S.anim.t0 > HOP + (S.anim.build >= 0 ? DROP : 0) + 0.15) {
            if (S.anim.build >= 0) io.play('whack', { volume: 0.35 });
            S.phase = g.winner >= 0 ? 'done' : 'turn'; S.thinkAt = now + L.think;
            if (g.winner >= 0) { io.play(g.winner === S.me ? 'victory' : 'fail'); if (g.winner === S.me) io.play('cheer', { volume: 0.5 }); }
            for (let s = 0; s < g.n; s++) if (g.out[s] && !S.seats[s].gone) { S.seats[s].gone = true; io.note(`${S.seats[s].name} (${SEAT_NAMES[s]}) has no turn left, and is out.`, 3600); }
          }
          if (S.phase === 'turn' || S.phase === 'pick' || S.phase === 'step' || S.phase === 'build') {
            const seat = g.turn, who = S.seats[seat];
            S.mine = seat === S.me && !session.auto;
            if (S.mine) {
              // ---- one's own turn: a robot, its step, its storey — each a tap
              const turns = turnsOf(g, seat, []), can = [0, 1].filter((r) => turns.some((t) => t.r === r));
              if (S.phase === 'turn') { S.phase = 'pick'; S.sel = -1; if (S.said !== g.count) { S.said = g.count; io.play('tick'); } }
              // (with one robot that can move, it is the one: a tap less)
              if (S.phase === 'pick' && can.length === 1) { S.sel = can[0]; S.phase = 'step'; }
              const marked = [...(S.marks.step || []), ...(S.marks.win || []), ...(S.marks.build || [])]; // (what was lit as the tap was made)
              S.hover = ptr.mouse && !hud?.reading ? under(ptr.x, ptr.y, marked).sq : -1;
              S.danger = [...new Set(threats(g, S.me).map((q) => q.to))];
              // (what one would do on the square the pointer is on: shown before the click)
              S.preview = S.hover < 0 ? null
                : S.phase === 'step' && ((S.marks.step || []).includes(S.hover) || (S.marks.win || []).includes(S.hover)) ? { kind: 'step', sq: S.hover }
                  : S.phase === 'build' && (S.marks.build || []).includes(S.hover) ? { kind: g.h[S.hover] >= TOP ? 'core' : 'storey', sq: S.hover } : null;
              const tap = taps.length && !hud?.reading ? under(...taps[taps.length - 1], marked) : null;
              if (tap) S.tapped = tap; // (what the last tap was on: the checks read it)
              if (S.phase === 'pick') {
                S.marks = { pick: can };
                if (tap && tap.r >= 0 && can.includes(tap.r)) { S.sel = tap.r; S.phase = 'step'; io.play('pick'); }
                else if (tap && tap.sq >= 0) { const r = g.at[S.me].indexOf(tap.sq); if (r >= 0 && can.includes(r)) { S.sel = r; S.phase = 'step'; io.play('pick'); } }
              } else if (S.phase === 'step') {
                const steps = turns.filter((t) => t.r === S.sel);
                S.marks = { step: [...new Set(steps.filter((t) => t.build >= 0).map((t) => t.to))], win: [...new Set(steps.filter((t) => t.build < 0).map((t) => t.to))], pick: can.filter((r) => r !== S.sel) };
                if (tap) {
                  const other = tap.r >= 0 ? tap.r : g.at[S.me].indexOf(tap.sq);
                  const win = steps.find((t) => t.to === tap.sq && t.build < 0);
                  if (win) mine(win, now);
                  else if (tap.r < 0 && steps.some((t) => t.to === tap.sq)) { S.to = tap.sq; S.phase = 'build'; S.ghost = { seat: S.me, r: S.sel, sq: S.to }; io.play('pick'); }
                  else if (other >= 0 && other !== S.sel && can.includes(other)) { S.sel = other; io.play('pick'); }
                }
              } else {
                const builds = turns.filter((t) => t.r === S.sel && t.to === S.to);
                S.marks = { build: builds.map((t) => t.build) };
                if (tap) {
                  const t = tap.r < 0 ? builds.find((q) => q.build === tap.sq) : null;
                  if (t) mine(t, now);
                  else if (tap.r === S.sel || tap.sq === S.to) takeBack(); // (a tap on the robot: the step is taken back)
                }
              }
            } else {
              S.marks = {}; S.ghost = null; S.hover = -1; S.preview = null; S.sel = -1;
              const mate = who.robot || who.me ? null : mates.find((o) => o.id === who.id);
              if (mate) S.seen[seat] = now;
              // (a player who has not been heard for a while has left the table: a robot plays on for them)
              if (!who.robot && !who.me && !mate && now - S.seen[seat] > 6) { who.robot = true; io.note(`${who.name} has left the table: a robot plays ${SEAT_NAMES[seat]} from here.`, 3600); }
              if (who.robot || (who.me && session.auto)) {
                // (the robot that plays against one alone is careless now and then; one that stands in for a player is not)
                // (…and hardly looks ahead at all against the player that plays by itself, in the checks)
                if (now >= S.thinkAt) { const t = robotTurn(g, who.me || who.id ? 1 : session.auto ? 0 : LEVELS[S.level].skill); if (t) { if (who.me) mine(t, now); else make(t, now); } }
              } else if (mate) {
                // the turn that player tells: played only if it is one
                const hd = heard(mate.d), t = hd && hd.k === S.known[seat] + 1 ? findTurn(g, hd.from, hd.to, hd.b - 1) : null;
                if (t) make(t, now);
              }
            }
          }
          if (S.phase === 'done') {
            S.after += dt; S.mine = false; S.marks = {}; S.hover = -1; S.preview = null;
            // (a win against the robot at its most careless is not for the board)
            if (!session.over) { session.over = true; session.score = g.winner === S.me && !(S.level === 0 && S.seats.some((p) => p.robot && !p.id)) ? g.made[S.me] : 0; }
            if (S.after > 7) session.ended = true;
          }
        }
        // ---- where one stands: on the step at one's side of the board, looking at it
        const [sx, sz] = S.side;
        pl.pos.set(L.at.x + sx * 10.4, D + 0.2, L.at.z + sz * 10.4);
        pl.yaw = Math.atan2(-sx, -sz); pl.pitch = 0; pl.roll = 0; pl.speed = 0; pl.grounded = true;
        session.anim = ANIM.idle;
        // ---- what is said: on the screen, and in the line of the run
        const names = (s) => `${S.seats[s].name}${S.seats[s].me ? '' : ` (${SEAT_NAMES[s]})`}`, turns1 = (n) => `${n} turn${n === 1 ? '' : 's'}`;
        const say = { n: 0, text: '', sub: '', mine: false, tone: '#f2c14e', seats: S.seats.map((p, s) => ({ name: p.me ? `You — ${SEAT_NAMES[s]}` : `${p.name} — ${SEAT_NAMES[s]}`, tone: CSS_TONES[s], turn: !!g && g.winner < 0 && g.turn === s, out: !!g && g.out[s] })), back: false };
        if (!g) { say.text = `The table is made up in ${Math.max(1, Math.ceil(L.grace - real))}…`; say.sub = mates.length ? `${mates.length + 1} of you here — up to three play together` : 'Alone, you play against a robot — whoever asks at the arch now plays with you'; }
        else if (g.winner >= 0) { const w = g.winner === S.me; say.text = w ? `You win, in ${turns1(g.made[S.me])}!` : `${names(g.winner)} wins.`; say.sub = w ? 'Your robot stands on a third storey' : 'Their robot stepped up onto a third storey'; say.tone = CSS_TONES[g.winner]; say.mine = w; }
        else if (S.mine && S.phase === 'pick') { say.n = 1; say.mine = true; say.text = 'Your turn: tap one of your two robots'; say.sub = `Yours wear the ${SEAT_NAMES[S.me].toLowerCase()} drape — a white ring turns under each`; }
        else if (S.mine && S.phase === 'step') { say.n = 2; say.mine = true; say.text = 'Tap a green square: your robot steps there'; say.sub = S.marks.win?.length ? 'A GOLD square is a third storey: step there and you win!' : 'One storey up at the most, any way down'; }
        else if (S.mine && S.phase === 'build') { say.n = 3; say.mine = true; say.back = true; say.text = 'Tap an orange square: your robot builds a storey there'; say.sub = S.preview?.kind === 'core' ? 'Here it would set a glowing core: nobody climbs there any more' : S.preview?.kind === 'storey' ? `Here it would build storey ${g.h[S.preview.sq] + 1} of 3` : 'On a third storey it sets a glowing core: nobody climbs there any more'; }
        else if (S.phase === 'show') { say.text = S.anim.seat === S.me ? 'Done.' : `${names(S.anim.seat)} has played`; say.tone = CSS_TONES[S.anim.seat]; }
        else { say.text = g.turn === S.me ? 'You are thinking…' : `${names(g.turn)} is thinking…`; say.sub = 'Your turn comes next: watch where their robots climb'; say.tone = CSS_TONES[g.turn]; }
        // (alone against the robot: how well it plays is said, and changed, by a button)
        // (somebody else is one step from a third storey: said while there is still a turn to stop it — unless one wins first)
        if (g && S.mine && S.danger.length && !S.marks.win?.length && (S.phase === 'pick' || S.phase === 'step' || (S.phase === 'build' && !S.preview))) { const who = threats(g, S.me)[0]; say.sub = `Careful — ${names(who.seat)} is one step from the third storey framed in red: build on it to seal it`; }
        say.level = g && g.winner < 0 && S.seats.some((p) => p.robot && !p.id) ? LEVELS[S.level].name : '';
        if (hud) {
          hud.on.back = takeBack;
          hud.on.level = () => { S.level = (S.level + 1) % LEVELS.length; try { localStorage.setItem(KEPT, String(S.level)); } catch { /* no storage */ } io.play('pick'); io.note(`${LEVELS[S.level].name}: ${LEVELS[S.level].note}`, 3200); };
          hud.show(say);
        }
        session.line = !g ? `${L.name} · the table is made up in ${Math.max(1, Math.ceil(L.grace - real))}…${mates.length ? ` · ${mates.length + 1} here` : ''}`
          : g.winner >= 0 ? `${L.name} · ${g.winner === S.me ? `you win in ${turns1(g.made[S.me])}` : `${names(g.winner)} wins`}`
            : S.mine ? (S.phase === 'pick' ? 'Your turn · choose a robot' : S.phase === 'step' ? 'Your turn · step to a square beside it' : S.phase === 'build' ? 'Your turn · now build on a square beside it' : 'Your turn')
              : `${g.turn === S.me ? 'You are' : `${names(g.turn)} is`} thinking…`;
      },
      /** The camera: behind one's own side of the board and above it, the whole board in the picture — turned round the board by a drag. */
      camera: (cam) => {
        const tall = cam.aspect < 1, [sx, sz] = S.side, far = (tall ? 21 : 17.4) * S.zoom, up = (tall ? 24.5 : 15.4) * S.zoom, c = Math.cos(S.orbit), s = Math.sin(S.orbit), dx = sx * c - sz * s, dz = sx * s + sz * c;
        cam.position.set(L.at.x + S.look[0] + dx * far, D + up, L.at.z + S.look[1] + dz * far);
        cam.up.set(0, 1, 0); cam.lookAt(L.at.x + S.look[0] - dx * 2.2 * S.zoom, D + 1.2, L.at.z + S.look[1] - dz * 2.2 * S.zoom);
        cam.updateMatrixWorld();
        S.cam = cam;
        return tall ? 64 : 46;
      },
      unseen: false,
      /** The game is over (or left): the player is put back before the arch, on the grass, the board before them. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z + 1.2, back.yaw, this.data.heightAt(back.x, back.z + 1.2)); session.close(); },
      close: () => {
        view?.removeEventListener('wheel', onWheel); view?.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
        if (this.session === session) { this.session = null; hud?.close(); for (const rb of this.robots || []) { rb.c.root.visible = false; rb.sq = -1; rb.mv = null; } }
      },
    };
    this.session = session;
    hud?.open();
    session.step(0, player);
    this._draw(S, this.clock() / 1000, 0.016);
    return session;
  }
}
