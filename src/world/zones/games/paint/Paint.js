// Wet Paint, as it is seen and played: a field roped off on the sloping meadow north of the golf — trees, bushes,
// overturned quads, sheets of corrugated iron on their stakes, drums, crates, tyres, a container on its side in the
// middle —, an arch on its south side where one asks. The field is there for everybody, played or not: its
// paint-bots walk it and fight each other by the clock (./rules.js: the same on every page), and who walks by sees
// them. One runs on foot, the camera over one's shoulder, and fires where one looks; a ball of paint leaves a
// splash where it lands. Who shares the match is seen where their own page puts them, a ring in their team's colour
// at their feet. A ball tells the others where it left from and which way; whether it hit is said by the page of
// who was hit. What one needs to know while one plays is written over the picture: the count of each team, the
// time left, one's balls, who painted whom.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS as ROUNDS, gateArch } from '../gates.js';
import { PAINT, TEAMS, KINDS, matchAt, makeYard, stepWalk, botAt, sees, launch, aimAt, stepBall, botsOf, botInput, duelsOf } from './rules.js';

const P = PAINT;
const MUZZLE = 1.35; // m above the ground: where a ball leaves from
const SKINS = [1, 2, 5]; // the paint of the bots of each team (AVATAR_COLORS: red, blue, yellow)
const CSS_TONES = ['#ff5a4c', '#4f9bff', '#ffd23c'];
const FAR = 170; // m: further from the field than that, nothing of it moves
const ICO = new THREE.IcosahedronGeometry(1, 1);
const ball = (p, x, y, z, rx, ry = rx, rz = rx) => p.add(ICO, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion(), V(rx, ry, rz)));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const CSS = `
.wp-hud { position: absolute; inset: 0; display: none; pointer-events: none; z-index: 12; font: 14px/1.3 'Avenir Next', 'Segoe UI', system-ui, -apple-system, sans-serif; color: #f6f1e4; }
.wp-hud.on { display: block; }
.wp-top { position: absolute; left: 50%; top: calc(96px + var(--safe-t, 0px)); transform: translateX(-50%); display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 14px; background: rgba(14, 18, 26, 0.82); box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35); }
.wp-top span { display: flex; align-items: center; gap: 6px; padding: 3px 10px 3px 7px; border-radius: 10px; font-weight: 800; font-size: 19px; border: 2px solid transparent; }
.wp-top span i { width: 14px; height: 14px; border-radius: 50%; background: var(--tone); box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.45); }
.wp-top span.me { border-color: var(--tone); background: rgba(255, 255, 255, 0.1); }
.wp-top b { min-width: 52px; text-align: center; font-size: 17px; font-variant-numeric: tabular-nums; color: #f7d266; }
.wp-top b.low { color: #ff8266; }
.wp-msg { position: absolute; left: 50%; top: 31%; transform: translateX(-50%); width: max-content; max-width: calc(100% - 28px); padding: 12px 22px; border-radius: 16px; background: rgba(14, 18, 26, 0.86); border: 2px solid var(--tone, #f2c14e); text-align: center; display: none; }
.wp-msg.on { display: block; }
.wp-msg b { display: block; font-size: 24px; line-height: 1.2; }
.wp-msg small { display: block; margin-top: 3px; font-size: 13.5px; color: rgba(246, 241, 228, 0.85); }
.wp-ammo { position: absolute; left: 50%; bottom: calc(86px + var(--safe-b, 0px)); transform: translateX(-50%); display: flex; align-items: center; gap: 4px; padding: 7px 12px; border-radius: 999px; background: rgba(14, 18, 26, 0.78); }
.wp-ammo i { width: 9px; height: 15px; border-radius: 5px; background: var(--tone, #fff); }
.wp-ammo i.off { background: rgba(255, 255, 255, 0.16); }
.wp-ammo em { font-style: normal; font-weight: 700; font-size: 12.5px; margin-left: 6px; color: rgba(246, 241, 228, 0.9); }
.wp-feed { position: absolute; right: calc(12px + var(--safe-r, 0px)); top: calc(150px + var(--safe-t, 0px)); display: grid; gap: 4px; justify-items: end; }
.wp-feed div { padding: 4px 10px; border-radius: 9px; background: rgba(14, 18, 26, 0.74); font-size: 12.5px; font-weight: 600; box-shadow: inset -4px 0 0 var(--tone, #888); }
.wp-feed div.mine { background: rgba(247, 210, 102, 0.94); color: #2a1d05; }
.wp-hit { position: absolute; left: 50%; top: 50%; width: 46px; height: 46px; margin: -23px 0 0 -23px; opacity: 0; }
.wp-hit::before, .wp-hit::after { content: ''; position: absolute; left: 21px; top: 0; width: 4px; height: 46px; border-radius: 2px; background: #fff; box-shadow: 0 0 6px rgba(0, 0, 0, 0.8); transform: rotate(45deg); }
.wp-hit::after { transform: rotate(-45deg); }
.wp-hit.on { animation: wp-hit 0.32s ease-out; }
@keyframes wp-hit { 0% { opacity: 1; transform: scale(0.6); } 100% { opacity: 0; transform: scale(1.25); } }
.wp-wash { position: absolute; inset: 0; background: radial-gradient(ellipse at center, transparent 38%, var(--tone, #f00) 130%); opacity: 0; transition: opacity 0.25s; }
.wp-wash.on { opacity: 0.75; }
@media (max-width: 760px) {
  .wp-top { top: calc(92px + var(--safe-t, 0px)); } .wp-top span { font-size: 16px; padding: 2px 8px 2px 6px; } .wp-top b { font-size: 15px; min-width: 44px; }
  .wp-msg { top: 24%; padding: 9px 14px; } .wp-msg b { font-size: 19px; }
  .wp-feed { top: calc(140px + var(--safe-t, 0px)); } .wp-feed div { font-size: 11.5px; }
  .wp-ammo { bottom: calc(150px + var(--safe-b, 0px)); }
}
`;
/** What is written over the picture while one plays: the count of each team, the time left, one's balls, a word in the middle, who painted whom. One for the page. */
class Hud {
  constructor() {
    if (!document.getElementById('paint-style')) { const st = document.createElement('style'); st.id = 'paint-style'; st.textContent = CSS; document.head.append(st); }
    const el = (this.el = document.createElement('div'));
    el.className = 'wp-hud';
    el.innerHTML = '<div class="wp-wash"></div><div class="wp-top"></div><div class="wp-msg"></div><div class="wp-feed"></div><div class="wp-hit"></div><div class="wp-ammo"></div>';
    (document.getElementById('ui') || document.body).append(el);
    this.q = (s) => el.querySelector(s);
    this.keys = {};
  }
  open() { this.el.classList.add('on'); this.keys = {}; }
  close() { this.el.classList.remove('on'); }
  /** A cross on the sight, a moment: a ball of one's own has painted somebody. */
  hit() { const h = this.q('.wp-hit'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); }
  /**
   * Says it: { teams, team, scores, clock ('2:31'), low, msg: { text, sub, tone } | null, clip, of, reload (0 to 1, or
   * -1), feed: [{ text, tone, mine }], wash (the tone of the paint one wears while out, or '') }.
   */
  show(m) {
    const set = (sel, key, html) => { if (this.keys[sel] === key) return; this.keys[sel] = key; this.q(sel).innerHTML = html; };
    set('.wp-top', `${m.teams}|${m.team}|${m.scores.join()}|${m.clock}|${m.low}`, `${m.scores.slice(0, m.teams).map((s, k) => `<span class="${k === m.team ? 'me' : ''}" style="--tone: ${CSS_TONES[k]}" title="${esc(TEAMS[k].name)}"><i></i>${s}</span>`).join('')}<b class="${m.low ? 'low' : ''}">${esc(m.clock)}</b>`);
    const msg = this.q('.wp-msg'), mk = m.msg ? `${m.msg.text}|${m.msg.sub}|${m.msg.tone}` : '';
    if (this.keys.msg !== mk) { this.keys.msg = mk; msg.classList.toggle('on', !!m.msg); if (m.msg) { msg.style.setProperty('--tone', m.msg.tone || '#f2c14e'); msg.innerHTML = `<b>${esc(m.msg.text)}</b>${m.msg.sub ? `<small>${esc(m.msg.sub)}</small>` : ''}`; } }
    const ammo = this.q('.wp-ammo');
    ammo.style.display = m.clip < 0 ? 'none' : ''; ammo.style.setProperty('--tone', CSS_TONES[Math.max(0, m.team)]);
    set('.wp-ammo', `${m.clip}|${m.of}|${m.reload >= 0 ? Math.round(m.reload * 10) : -1}`, m.reload >= 0 ? `${Array.from({ length: m.of }, (_, k) => `<i class="${k < Math.round(m.reload * m.of) ? '' : 'off'}"></i>`).join('')}<em>reloading…</em>` : `${Array.from({ length: m.of }, (_, k) => `<i class="${k < m.clip ? '' : 'off'}"></i>`).join('')}`);
    set('.wp-feed', m.feed.map((f) => f.text).join('|'), m.feed.map((f) => `<div class="${f.mine ? 'mine' : ''}" style="--tone: ${f.tone}">${esc(f.text)}</div>`).join(''));
    const wash = this.q('.wp-wash');
    wash.classList.toggle('on', !!m.wash); if (m.wash) wash.style.setProperty('--tone', m.wash);
  }
}

export class Paint {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'paint';
    this.session = null;
    this.best = 0;
    this.app = null; // (given by the extra: the sight is the interface's, the aim the camera's of the walk)
    this.field = null; // the match that is drawn: its bots, their fight, the paint that has landed (see `fieldOf`)
    /** The clock everybody shares (ms): the matches are on it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, g = P.gate, gy = this.data.heightAt(g.x, g.z);
    const ground = (this.ground = (x, z) => this.data.heightAt(x, z));
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- by the rope: the arch, three pots of paint
    {
      const parts = new Parts(), paint = parts.get('paint');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, P.name.toUpperCase(), 'paintball · two teams, or three', { tone: [0.95, 0.2, 0.6] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw);
      TEAMS.forEach((team, k) => { const tx = g.x - rx * (2.4 + k * 0.55), tz = g.z - rz * (2.4 + k * 0.55) + (k % 2) * 0.3, ty = this.data.heightAt(tx, tz); paint.tint(0.7, 0.72, 0.76, 1).cylinder(tx, ty, tz, 0.2, 0.2, 0.36, 10); paint.tint(...team.tone, 1).cylinder(tx, ty + 0.36, tz, 0.18, 0.18, 0.03, 10); });
      this.group.add(parts.toMeshes(mats, { name: 'paint-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.collision.addCircle(g.x - rx * 2.9, g.z - rz * 2.9, 0.7);
      world.scatter?.keepClear?.(g.x, g.z, 3.6);
    }
    // ---- the field: always there. Everything on it is told in metres from its middle; heights are the world's.
    const stage = (this.stage = new THREE.Group());
    stage.name = 'paint-stage';
    stage.position.set(P.at.x, 0, P.at.z);
    const yard = (this.yard0 = makeYard(0, ground)), h = yard.h;
    {
      const parts = new Parts(), p = parts.get('paint'), R = P.radius + 0.45;
      // the rope: stakes, two lines, a pennant in a team's colour on every other span
      const N = 46, post = (k) => { const a = (k / N) * Math.PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R; return [x, h(x, z), z]; };
      for (let k = 0; k < N; k++) {
        const [x0, y0, z0] = post(k), [x1, y1, z1] = post(k + 1);
        p.tint(0.5, 0.38, 0.24, 1).cylinder(x0, y0 - 0.25, z0, 0.065, 0.05, 1.45, 6);
        for (const up of [0.62, 1.1]) p.tint(0.9, 0.86, 0.72, 1).beam(V(x0, y0 + up, z0), V(x1, y1 + up, z1), 0.035, 0.035);
        if (k % 2 === 0) { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 0.95, mz = (z0 + z1) / 2, dx = (x1 - x0) * 0.09, dz = (z1 - z0) * 0.09; p.tint(...TEAMS[(k / 2) % 3].tone, 1).beam(V(mx - dx, my, mz - dz), V(mx + dx, my, mz + dz), 0.02, 0.3); }
      }
      // what stands on it
      const pieces = new Map();
      for (const c of yard.covers) { if (!pieces.has(c.piece)) pieces.set(c.piece, []); pieces.get(c.piece).push(c); }
      for (const cs of pieces.values()) {
        const c = cs[Math.floor(cs.length / 2)], { x, z, y, turn, kind } = c, cx = Math.cos(turn), cz = Math.sin(turn), q = (c.piece * 7) % 5;
        if (kind === 'tree') {
          p.tint(0.4, 0.29, 0.19, 1).cylinder(x, y - 0.4, z, 0.4, 0.25, 4.9, 7);
          p.tint(0.2, 0.45, 0.17, 1); ball(p, x, y + 5.3, z, 2.3, 1.7, 2.3); ball(p, x + 1.1 * cx, y + 4.6, z + 1.1 * cz, 1.55, 1.2, 1.55); ball(p, x - 0.95 * cx, y + 4.8, z - 0.8 * cz, 1.6, 1.25, 1.6);
          p.tint(0.29, 0.57, 0.22, 1); ball(p, x + 0.3 * cz, y + 6.2, z - 0.3 * cx, 1.5, 1.1, 1.5);
        } else if (kind === 'bush') {
          p.tint(0.22, 0.48, 0.19, 1); ball(p, x, y + 0.5, z, 1.1, 0.7, 1.0); ball(p, x + 0.6 * cx, y + 0.42, z + 0.6 * cz, 0.72, 0.56, 0.72);
          p.tint(0.3, 0.58, 0.24, 1); ball(p, x - 0.5 * cx, y + 0.5, z - 0.5 * cz, 0.74, 0.54, 0.74);
          p.tint(1.2, 1.15, 1.0, 1); for (let k = 0; k < 5; k++) ball(p, x + Math.cos(k * 2.4 + q) * 0.7, y + 0.9 + (k % 2) * 0.12, z + Math.sin(k * 2.4 + q) * 0.7, 0.07);
        } else if (kind === 'quad') {
          // (a quad on its side: two wheels on the grass, two in the air)
          p.place(x, y + 0.6, z, -turn, 0, 1.32);
          p.tint(0.86, 0.4, 0.14, 1).box(-0.33, -0.12, -0.85, 0.33, 0.26, 0.85).box(-0.3, 0.26, 0.3, 0.3, 0.5, 0.82);
          p.tint(0.13, 0.13, 0.15, 1).box(-0.25, 0.26, -0.55, 0.25, 0.4, 0.2).rod(V(0, 0.42, 0.45), V(0, 0.74, 0.4), 0.045, 6).rod(V(-0.5, 0.74, 0.4), V(0.5, 0.74, 0.4), 0.04, 6);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) { p.tint(0.1, 0.1, 0.11, 1).rod(V(sx * 0.36, -0.14, sz * 0.62), V(sx * 0.64, -0.14, sz * 0.62), 0.34, 10); p.tint(0.62, 0.62, 0.64, 1).rod(V(sx * 0.6, -0.14, sz * 0.62), V(sx * 0.66, -0.14, sz * 0.62), 0.16, 8); }
          p.pop();
        } else if (kind === 'sheet') {
          // (a sheet of corrugated iron, nailed to two stakes: grey, its ribs paler, rust where the rain runs)
          const e0 = [x - cx * 1.32, z - cz * 1.32], e1 = [x + cx * 1.32, z + cz * 1.32];
          for (const [ex, ez] of [e0, e1]) p.tint(0.45, 0.34, 0.22, 1).cylinder(ex, y - 0.3, ez, 0.07, 0.06, 2.4, 6);
          p.tint(0.56, 0.6, 0.63, 1).beam(V(e0[0], y + 1.06, e0[1]), V(e1[0], y + 1.06, e1[1]), 0.05, 1.62);
          for (let k = 0; k < 7; k++) p.tint(0.7, 0.74, 0.77, 1).beam(V(e0[0], y + 0.38 + k * 0.23, e0[1]), V(e1[0], y + 0.38 + k * 0.23, e1[1]), 0.085, 0.06);
          p.tint(0.62, 0.33, 0.16, 1).beam(V(x - cx * (0.9 - q * 0.3), y + 0.42, z - cz * (0.9 - q * 0.3)), V(x - cx * (0.2 - q * 0.3), y + 0.42, z - cz * (0.2 - q * 0.3)), 0.1, 0.34);
        } else if (kind === 'drums') {
          // (drums of the old plant: yellow, a black band; one has rusted)
          p.tint(0.98, 0.78, 0.1, 1).cylinder(x, y - 0.05, z, 0.5, 0.5, 0.93, 12); p.tint(0.1, 0.1, 0.1, 1).cylinder(x, y + 0.32, z, 0.512, 0.512, 0.16, 12);
          p.tint(0.62, 0.3, 0.14, 1).cylinder(x + 0.06 * cx, y + 0.88, z + 0.06 * cz, 0.5, 0.5, 0.9, 12); p.tint(0.36, 0.2, 0.12, 1).cylinder(x + 0.06 * cx, y + 1.2, z + 0.06 * cz, 0.512, 0.512, 0.12, 12).cylinder(x + 0.06 * cx, y + 1.78, z + 0.06 * cz, 0.42, 0.42, 0.02, 12);
        } else if (kind === 'crates') {
          p.place(x, y - 0.06, z, turn);
          p.tint(0.7, 0.52, 0.3, 1).box(-0.62, 0, -0.62, 0.62, 1.12, 0.62); p.tint(0.5, 0.36, 0.2, 1).box(-0.64, 0.5, -0.64, 0.64, 0.62, 0.64).box(-0.64, 0, -0.1, 0.64, 1.12, 0.1);
          p.pop(); p.place(x, y + 1.06, z, turn + 0.5);
          p.tint(0.76, 0.58, 0.34, 1).box(-0.4, 0, -0.4, 0.4, 0.76, 0.4); p.tint(0.5, 0.36, 0.2, 1).box(-0.42, 0.32, -0.42, 0.42, 0.42, 0.42);
          p.pop();
        } else if (kind === 'tyres') {
          for (let k = 0; k < 3; k++) p.tint(0.11, 0.11, 0.12, 1).cylinder(x + (k % 2) * 0.05, y - 0.04 + k * 0.3, z, 0.72, 0.72, 0.27, 14);
          p.tint(0.03, 0.03, 0.03, 1).cylinder(x + 0.05, y + 0.86, z, 0.4, 0.4, 0.012, 12);
        } else if (kind === 'box') {
          // (the container on its side, in the middle: teal, ribbed, rust at its corners)
          const e0 = [x - cx * 3.15, z - cz * 3.15], e1 = [x + cx * 3.15, z + cz * 3.15], lo = Math.min(h(e0[0], e0[1]), h(e1[0], e1[1])) - 0.3;
          p.tint(0.15, 0.42, 0.46, 1).beam(V(e0[0], lo + 1.4, e0[1]), V(e1[0], lo + 1.4, e1[1]), 2.4, 2.8);
          for (let k = 0; k < 4; k++) p.tint(0.2, 0.5, 0.54, 1).beam(V(e0[0], lo + 0.5 + k * 0.6, e0[1]), V(e1[0], lo + 0.5 + k * 0.6, e1[1]), 2.46, 0.09);
          p.tint(0.55, 0.3, 0.16, 1).beam(V(e0[0], lo + 0.2, e0[1]), V(e0[0] + cx * 0.7, lo + 0.2, e0[1] + cz * 0.7), 2.48, 0.4).beam(V(e1[0] - cx * 0.5, lo + 2.6, e1[1] - cz * 0.5), V(e1[0], lo + 2.6, e1[1]), 2.48, 0.3);
        }
        for (const o of cs) world.collision.addCircle(P.at.x + o.x, P.at.z + o.z, o.r);
        world.scatter?.keepClear?.(P.at.x + x, P.at.z + z, KINDS[kind].r + 0.6 + ((KINDS[kind].n || 1) - 1) * (KINDS[kind].gap || 0) / 2);
      }
      stage.add(parts.toMeshes(mats, { name: 'paint-field', layers: staticCaster(world.engine.tier) }));
    }
    const pool = (build, n) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), mats.paint, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      stage.add(mesh);
      return mesh;
    };
    // a team's base: a pole, and its flag; where each of a team comes back: a small round of its colour in the grass
    this.flags = pool((p) => { p.tint(0.9, 0.9, 0.92, 1).cylinder(0, -0.3, 0, 0.06, 0.05, 4.3, 6); p.tint(1.3, 1.3, 1.3, 1).box(0.05, 2.9, -0.02, 1.5, 3.9, 0.02); }, 3);
    this.spots = pool((p) => p.tint(1.2, 1.2, 1.2, 1).cylinder(0, 0, 0, 0.62, 0.62, 0.05, 12), 9);
    // a ring at somebody's feet, a ball, a splash on the ground, a splash on what stood in the way
    this.rings = pool((p) => p.tint(1.5, 1.5, 1.5, 1).lathe([[0.5, 0], [0.64, 0], [0.64, 0.05], [0.5, 0.05], [0.5, 0]], 18), 24);
    this.balls = pool((p) => p.tint(1.3, 1.3, 1.3, 1).lathe([[0.001, -0.1], [0.07, -0.07], [0.1, 0], [0.07, 0.07], [0.001, 0.1]], 8), 120);
    this.puddles = pool((p) => { p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 1, 1, 0.015, 9); for (let k = 0; k < 5; k++) { const a = k * 1.9; p.cylinder(Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05, 0.3, 0.3, 0.015, 6); } }, 220);
    this.blobs = pool((p) => p.tint(1, 1, 1, 1).lathe([[0.001, -0.55], [0.7, -0.4], [1, 0], [0.7, 0.4], [0.001, 0.55]], 8), 200);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3();
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  /** The paint-bots: robots like the visitors, in their team's paint (made when they are first seen: the robots' own maker is the game's). */
  _robots() {
    const factory = this.app?.me?.factory;
    if (this.robots || !factory) return this.robots;
    this.robots = new Map();
    for (let k = 0; k < 3; k++) for (let b = 0; b < P.size; b++) {
      const c = factory.create(SKINS[k]);
      c.setAnim(ANIM.idle); c.root.visible = false; c.root.name = `paint-bot-${k}-${b}`;
      this.stage.add(c.root);
      this.robots.set(k * 8 + b, { c, at: null });
    }
    return this.robots;
  }

  setBest(hits) { this.best = hits || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  nextStart() { return nextStart(this.clock(), P.round, ROUNDS); }

  /** The field as match `n` has it: made anew when the match changes — what was painted is washed away. */
  fieldOf(n) {
    if (this.field && this.field.n === n) return this.field;
    return (this.field = { n, yard: makeYard(n, this.ground), bots: [], botOut: new Map(), slot: 0, duels: [], duel: [0, 0, 0], balls: [], puddles: [], blobs: [], fresh: true, rings: [], said: [] });
  }

  /** A splash where a ball ended: a puddle on the grass, a blob on what stood in the way. */
  _splash(F, end, team) {
    const size = 0.12 + Math.random() * 0.1, turn = Math.random() * 6.28;
    if (end.what === 'ground') { if (F.puddles.length >= 220) F.puddles.shift(); F.puddles.push({ x: end.x, y: end.y, z: end.z, size: size * 2.6, turn, team }); }
    else if (end.what === 'cover' || end.what === 'body') { if (F.blobs.length >= 200) F.blobs.shift(); F.blobs.push({ x: end.x, y: end.y, z: end.z, size: end.what === 'body' ? size * 0.8 : size, turn, team }); }
    F.fresh = true;
  }

  /**
   * The bots of the field, `t` seconds into its match: where the rules put those that make up the teams (`humans`:
   * how many play for each team), and their own fight — which the rules decide, the same on every page: a ball flies
   * from one to another, and who is hit is out for a while. Fills F.bots: [{ x, y, z, yaw, still, team, key, out }].
   */
  _bots(F, t, humans) {
    const yard = F.yard, exists = (key) => (key >> 3) < yard.teams && (key & 7) < botsOf(humans[key >> 3] || 0);
    const isOut = (key, at) => { const o = F.botOut.get(key); return !!o && at >= o.from && at < o.until; };
    F.bots.length = 0;
    if (!(t >= 0 && t < P.play)) return;
    const slot = Math.floor(t / P.bot.slot);
    while (F.slot <= slot) { for (const d of duelsOf(yard, F.slot)) F.duels.push(d); F.slot++; }
    while (F.duels.length && F.duels[0].at <= t) {
      const d = F.duels.shift();
      if (!exists(d.from) || !exists(d.to) || isOut(d.from, d.at)) continue;
      const hit = d.hit && !isOut(d.to, d.land);
      if (hit) { F.botOut.set(d.to, { from: d.land, until: d.land + P.out, x: d.tx, z: d.tz }); F.duel[d.team]++; F.said.push({ text: `${TEAMS[d.team].name} bot painted a ${TEAMS[d.to >> 3].name} bot`, tone: CSS_TONES[d.team], at: d.land }); }
      // (the ball itself, if one is there to see it leave: at the chest when it hits, beside when it does not)
      if (t - d.at < 1.2 && F.balls.length < 110) {
        const from = [d.x + (d.tx - d.x) * 0.03, yard.h(d.x, d.z) + MUZZLE, d.z + (d.tz - d.z) * 0.03], l = Math.hypot(d.tx - d.x, d.tz - d.z) || 1, off = hit ? 0 : (d.from % 2 ? 1 : -1) * (0.9 + (d.to % 3) * 0.3);
        const to = [d.tx + (-(d.tz - d.z) / l) * off, yard.h(d.tx, d.tz) + P.chest, d.tz + ((d.tx - d.x) / l) * off];
        F.balls.push({ ...launch(from, aimAt(from, to), d.team, 0), ghost: true, mark: hit ? { x: d.tx, z: d.tz } : null });
      }
    }
    for (let k = 0; k < yard.teams; k++) for (let b = 0; b < botsOf(humans[k] || 0); b++) {
      const key = k * 8 + b, at = botAt(yard, k, b, t), out = isOut(key, t), o = out ? F.botOut.get(key) : null;
      // (painted, it lies where it was hit; then it is back on its way)
      const x = o && o.x !== undefined ? o.x : at.x, z = o && o.z !== undefined ? o.z : at.z;
      F.bots.push({ x, z, y: yard.h(x, z), yaw: at.yaw, still: at.still, team: k, key, out });
    }
  }

  /** Puts the field as it stands: the flags of its match, the bots, the rings, the balls in flight, the paint that has landed. */
  _draw(F, dt) {
    const m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, y = F.yard, h = y.h;
    const put = (mesh, i, x, yy, z, yaw = 0, sx = 1, sy = 1, tone = null) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, yy, z), q.setFromEuler(e.set(0, yaw, 0, 'YXZ')), sc.set(sx, sy, sx)); mesh.setMatrixAt(i, m); if (tone) mesh.instanceColor.setXYZ(i, tone[0], tone[1], tone[2]); return true; };
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; };
    if (this._flagged !== F.n) {
      this._flagged = F.n;
      y.bases.forEach((b, k) => put(this.flags, k, b.x * 1.09, h(b.x * 1.09, b.z * 1.09), b.z * 1.09, -b.a, 1, 1, TEAMS[k].tone));
      flush(this.flags, y.teams);
      let n = 0;
      y.spots.forEach((sp, k) => sp.forEach(([sx, sz]) => { put(this.spots, n, sx, h(sx, sz) + 0.02, sz, 0, 1, 1, TEAMS[k].tone.map((c) => c * 0.8)); n++; }));
      flush(this.spots, n);
    }
    // the bots: robots that run, stand, or lie where the paint caught them
    const robots = this._robots();
    if (robots) {
      const seen = new Set();
      for (const b of F.bots) {
        const r = robots.get(b.key);
        if (!r) continue;
        seen.add(b.key);
        const c = r.c;
        c.root.visible = true; c.root.position.set(b.x, b.y, b.z); c.root.rotation.y = b.yaw;
        c.setAnim(b.out ? ANIM.dead : b.still ? ANIM.idle : ANIM.walk, b.out || b.still ? 1 : P.bot.speed);
        c.update(dt);
      }
      for (const [key, r] of robots) if (!seen.has(key)) r.c.root.visible = false;
    }
    let n = 0;
    for (const r of F.rings) { if (put(this.rings, n, r.x, h(r.x, r.z) + 0.03, r.z, 0, 1, 1, TEAMS[r.team].tone.map((c) => c * (r.out ? 0.35 : 1.3)))) n++; }
    for (const b of F.bots) { if (put(this.rings, n, b.x, b.y + 0.03, b.z, 0, 0.8, 1, TEAMS[b.team].tone.map((c) => c * (b.out ? 0.3 : 1.0)))) n++; }
    flush(this.rings, n);
    n = 0;
    for (const b of F.balls) { if (put(this.balls, n, b.x, b.y, b.z, 0, 1, 1, TEAMS[b.team].tone)) n++; }
    flush(this.balls, n);
    if (F.fresh || this._painted !== F) {
      // (the paint that has landed is only put again when some more has)
      F.fresh = false; this._painted = F;
      F.puddles.forEach((s, i) => put(this.puddles, i, s.x, s.y + 0.03 + (i % 7) * 0.0015, s.z, s.turn, s.size, 1, TEAMS[s.team].tone));
      flush(this.puddles, Math.min(F.puddles.length, 220));
      F.blobs.forEach((s, i) => put(this.blobs, i, s.x, s.y, s.z, s.turn, s.size, s.size, TEAMS[s.team].tone));
      flush(this.blobs, Math.min(F.blobs.length, 200));
    }
  }

  /** Every frame, played or not: the field of the match that is on — its bots walk and fight for whoever is near enough to see them. */
  update(dt) {
    const s = this.session, pos = this.app?.player?.pos;
    if (!s && pos && (pos.x - P.at.x) ** 2 + (pos.z - P.at.z) ** 2 > FAR * FAR) { if (this.robots) for (const r of this.robots.values()) r.c.root.visible = false; return; }
    const now = this.clock() / 1000, n = s ? s.table.n : matchAt(now).n, F = this.fieldOf(n);
    if (!s) {
      // (nobody here plays: the bots make up what those who do play leave of the teams, and their balls are only seen)
      const humans = [0, 0, 0];
      F.rings.length = 0;
      for (const m of this.crowd?.of() || []) { if (!Array.isArray(m.d) || !(m.d[0] > 0) || (m.d[0] - 1) >> 4 !== n % 4096) continue; const k = (m.d[0] - 1) % 8; if (k < F.yard.teams) { humans[k]++; F.rings.push({ x: m.peer.x - P.at.x, z: m.peer.z - P.at.z, team: k, out: !!(((m.d[0] - 1) >> 3) & 1) }); } }
      this._bots(F, now - n * P.round, humans);
      for (let i = F.balls.length - 1; i >= 0; i--) { const b = F.balls[i], end = stepBall(b, Math.min(dt, 0.1), F.yard, b.mark ? [{ x: b.mark.x, z: b.mark.z, key: 'g' }] : []); if (end) { F.balls.splice(i, 1); this._splash(F, end, b.team); } }
      F.said.length = 0;
    }
    this._draw(F, dt);
  }

  /**
   * A game is asked for: the player walks onto the field, into the match that is on — or, if it is nearly over, the
   * next. Returns the session — the driver of the player (see src/extras/plug.js): step, camera, line, over
   * (`score`: one's hits in the match), ended, drop, close, auto, tell.
   */
  open(player, io) {
    const back = this.gate, hud = this.app?.hud, rig = this.app?.rig, presence = this.app?.presence, engine = this.app?.engine, input = this.app?.input;
    const own = (this.hud ||= typeof document !== 'undefined' ? new Hud() : null);
    const now = () => this.clock() / 1000;
    const first = matchAt(now());
    // (one aims with the mouse: it is held while one plays — if the browser allows it now —, and given back after)
    const held = !!input && !input.isTouch && !input.locked;
    if (held) input.requestLock?.();
    // (the match one plays: the one that is on, unless little of it is left — then the next)
    const mine = first.playing && first.left > P.short ? first.n : first.n + 1;
    const S = {
      n: mine, yard: null, team: -1, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, out: 0, shield: 0, hits: 0, botHits: 0, outs: [0, 0, 0], lastHit: 0, ready: 0, next: 1 + Math.floor(Math.random() * 9e5),
      clip: P.clip, reloadAt: 0, wantReload: false, paint: -1, feed: [],
      botAim: new Map(), memo: new Map(), mineIds: new Map(), counted: new Set(), phase: 'wait', after: 0, cam: null, picked: -1, scores: [0, 0, 0], arrived: now(), heard: 0, result: null,
    };
    const F = this.fieldOf(mine);
    S.yard = F.yard;
    // (what the field keeps is the session's to read too: its bots, who of them is out, the balls in flight, the paint that has landed)
    S.bots = F.bots; S.botOut = F.botOut; S.balls = F.balls; S.puddles = F.puddles; S.blobs = F.blobs;
    const yard = F.yard, h = yard.h;
    const say = (text, ms = 3200) => io.note(text, ms);
    const tell = (text, tone, isMine = false) => { S.feed.push({ text, tone, mine: isMine, until: now() + 5.5 }); if (S.feed.length > 5) S.feed.shift(); };
    /** Those who share one's match, with what their pages tell (see `tell`): [{ id, name, x, z (from the middle of the field), team, out, d }]. */
    const others = () => (this.crowd?.of() || []).filter((m) => Array.isArray(m.d) && m.d[0] > 0 && (m.d[0] - 1) >> 4 === S.n % 4096 && (m.d[0] - 1) % 8 < yard.teams).map((m) => ({ id: m.id, name: m.peer.name, x: m.peer.x - P.at.x, z: m.peer.z - P.at.z, team: (m.d[0] - 1) % 8, out: !!(((m.d[0] - 1) >> 3) & 1), d: m.d }));
    /** The team with the fewest players (the lowest of them), among those of this match. */
    const fewest = (mates) => { const count = Array.from({ length: yard.teams }, (_, k) => mates.filter((m) => m.team === k).length); return count.indexOf(Math.min(...count)); };
    const home = (slot = Math.floor(Math.random() * P.size)) => { const [x, z] = yard.spots[S.team][slot]; S.x = x; S.z = z; S.vx = 0; S.vz = 0; S.yaw = Math.atan2(-x, -z); if (rig) rig.yaw = S.yaw + Math.PI; };
    // (one comes in looking level, across the field — not down at one's feet, as the camera of the walk does)
    const join = (team) => { S.team = team; home(); if (rig) rig.pitch = -0.07; say(`You play for the ${TEAMS[team].name}s.`, 3600); };
    /** A ball of one's own leaves, the way one looks — and the others are told where from and which way. */
    const fire = (dir, t0) => {
      const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw), r2 = (n) => Math.round(n * 100) / 100;
      // (told to the hundredth, as the relay carries it: one's own page flies the very ball the others fly)
      const mx = r2(S.x + fx * 0.6 + fz * 0.3), mz = r2(S.z + fz * 0.6 - fx * 0.3), from = [mx, r2(h(S.x, S.z) + MUZZLE), mz], l = Math.hypot(dir[0], dir[1], dir[2]) || 1, d = dir.map((c) => r2((c / l) * 100));
      const id = S.next++;
      F.balls.push({ ...launch(from, d, S.team, id), own: true });
      S.mineIds.set(id, t0);
      S.ready = t0 + P.ball.every;
      S.clip--;
      if (S.clip <= 0) { S.reloadAt = t0 + P.reload; io.play('click', { volume: 0.4 }); }
      presence?.sendThing?.(P.kind, S.n, [id, from[0], from[1], from[2], d[0], d[1], d[2], S.team]);
      io.play('pick', { volume: 0.25 });
    };
    // what the others' pages send: a ball (where from, which way, whose), or a bot that one of them has painted
    const onThing = (e) => {
      if (e.kind !== P.kind || e.run !== S.n || !Array.isArray(e.d)) return;
      const d = e.d;
      if (d[0] === -2 && d.length >= 3) { F.botOut.set(d[1] | 0, { from: d[2] - P.out, until: d[2], told: true }); return; } // (`told`: another page painted it)
      if (d.length < 8 || !(d[0] > 0) || !(d[7] >= 0 && d[7] < yard.teams) || F.balls.length > 100) return;
      F.balls.push({ ...launch([d[1], d[2], d[3]], [d[4], d[5], d[6]], d[7] | 0, d[0]), by: e.id });
      S.heard++;
    };
    presence?.on?.('thing', onThing);
    // (R: one reloads before the clip is empty)
    const onKey = (e) => { if (e.code === 'KeyR' && !e.repeat) S.wantReload = true; };
    if (typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    own?.open();
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start: this.nextStart(), riding: false, anim: ANIM.idle, state: S, table: S, auto: false, unseen: false,
      instance: 0, // (the field is one place: whoever is there is seen)
      // what the others are told of this page: [1 + one's team (+ 8 while one is out, + 16 times the number of one's
      // match), one's hits — those on players, a thousand for each on a bot —, how many times each team has painted
      // one (three numbers), the ball that last did]
      tell: () => (S.team < 0 ? [0, 0, 0, 0, 0, 0] : [1 + S.team + (S.out > now() ? 8 : 0) + 16 * (S.n % 4096), S.hits + 1000 * S.botHits, S.outs[0], S.outs[1], S.outs[2], S.lastHit]),
      step: (dt, pl, control) => {
        const inp = pl.input, t0 = now(), match = matchAt(t0), mates = others();
        const t = t0 - S.n * P.round; // (s into one's own match: negative while one waits for it)
        // ---- the match one waits for begins; the one one plays ends
        if (S.phase === 'wait') {
          // (one hears who is there only once one is on the field: a moment is given for that before a team is taken)
          if (S.team < 0 && (session.auto || t0 - S.arrived > 1.6)) join(fewest(mates));
          if (S.team < 0) { S.x = 0; S.z = P.radius - 2.4; }
          // (before a match one may stand by another flag, and play for it)
          for (let k = 0; k < yard.teams; k++) if (k !== S.team && Math.hypot(S.x - yard.bases[k].x, S.z - yard.bases[k].z) < 3.2) { S.team = k; S.picked = k; say(`You play for the ${TEAMS[k].name}s.`, 2600); io.play('pick'); }
          if (t >= 0 && S.team >= 0) { S.phase = 'play'; if (first.n !== S.n || t < 2) home(); S.shield = t0 + P.shield; S.clip = P.clip; S.reloadAt = 0; io.play('bell', { volume: 0.5 }); say(`${yard.teams === 2 ? 'Two teams' : 'Three teams'}: paint the others! ${Math.round(P.play - Math.max(0, t))} s.`, 4200); }
        } else if (S.phase === 'play' && t >= P.play) {
          S.phase = 'over';
          const best = Math.max(...S.scores.slice(0, yard.teams)), won = S.scores.filter((s, k) => k < yard.teams && s === best).length === 1 ? S.scores.indexOf(best) : -1, mineN = S.hits + S.botHits;
          S.result = { won, mine: mineN };
          io.play(won === S.team ? 'victory' : 'tick');
          say(`${won < 0 ? 'A draw' : `The ${TEAMS[won].name}s win`}: ${S.scores.slice(0, yard.teams).map((s, k) => `${TEAMS[k].name} ${s}`).join(' · ')}. You painted ${mineN}.`, 8000);
        }
        // ---- on foot: the way one looks is the way one faces; out, one does not move
        const live = S.phase !== 'over' && !(S.out > t0);
        if (S.out && S.out <= t0 && S.phase === 'play') { S.out = 0; S.paint = -1; home(); S.shield = t0 + P.shield; S.clip = P.clip; S.reloadAt = 0; }
        let mx = 0, mz = 0, aim = null;
        if (rig) S.yaw = rig.yaw + Math.PI;
        // ---- the bots of this match, and their own fight (the rules': the same on every page)
        const humans = [0, 0, 0];
        for (const m of mates) humans[m.team]++;
        if (S.team >= 0) humans[S.team]++;
        this._bots(F, S.phase === 'wait' ? -1 : t, humans);
        for (const q of F.said.splice(0)) if (t - q.at < 3) tell(q.text, q.tone);
        const foes = F.bots.filter((b) => b.team !== S.team && !b.out);
        if (session.auto && S.phase === 'play') { const want = botInput(yard, { x: S.x, z: S.z, team: S.team }, [...foes, ...mates.filter((m) => m.team !== S.team && !m.out)], t0); mx = want.mx; mz = want.mz; aim = want.aim; if (aim) { S.yaw = Math.atan2(aim[0] - S.x, aim[2] - S.z); if (rig) rig.yaw = S.yaw + Math.PI; } }
        else if (control) { const fx = Math.sin(S.yaw), fz = Math.cos(S.yaw); mx = fx * inp.move.y - fz * inp.move.x; mz = fz * inp.move.y + fx * inp.move.x; }
        if (live) stepWalk(S, dt, mx, mz, yard); else { S.vx = 0; S.vz = 0; }
        const feet = h(S.x, S.z);
        // ---- one's balls: twelve, then one reloads (R: before that)
        if (S.reloadAt && t0 >= S.reloadAt) { S.reloadAt = 0; S.clip = P.clip; io.play('click', { volume: 0.35 }); }
        if (S.wantReload) { S.wantReload = false; if (!S.reloadAt && S.clip < P.clip && live && S.phase === 'play') { S.reloadAt = t0 + P.reload; io.play('click', { volume: 0.4 }); } }
        // ---- a ball of one's own: where the sight is, a little above for the fall
        const clicks = inp.consumeClicks?.() || 0, pull = session.auto ? !!aim : control && (inp.isTouch ? inp.jump : clicks > 0 || inp.pointer?.down || inp.jump);
        if (pull && live && S.phase === 'play' && t0 >= S.ready && !S.reloadAt && S.clip > 0) {
          if (session.auto) fire(aimAt([S.x, feet + MUZZLE, S.z], aim), t0);
          else if (S.cam) { const c = S.cam, far = 22, drop = 0.5 * P.ball.gravity * (far / P.ball.speed) ** 2, fx = Math.sin(S.yaw), fz = Math.cos(S.yaw); fire([c.x + c.dx * far - (S.x + fx * 0.6 + fz * 0.3), c.y + c.dy * far + drop - (feet + MUZZLE), c.z + c.dz * far - (S.z + fz * 0.6 - fx * 0.3)], t0); }
        }
        // ---- the bots of the other teams fire at one, when they see one: not quite well — and not at all at where one will be
        if (live && S.phase === 'play') for (const bot of foes) {
          const d = Math.hypot(S.x - bot.x, S.z - bot.z), a = S.botAim.get(bot.key) || { since: 0, next: 0 };
          if (d < P.bot.sight && sees(yard, bot.x, bot.z, S.x, S.z)) {
            bot.yaw = Math.atan2(S.x - bot.x, S.z - bot.z);
            if (!a.since) { a.since = t0; a.next = t0 + 0.7 + Math.random() * 0.6; }
            if (t0 >= a.next) {
              a.next = t0 + P.bot.every * (0.75 + Math.random() * 0.5);
              const from = [bot.x + Math.sin(bot.yaw) * 0.7, bot.y + MUZZLE, bot.z + Math.cos(bot.yaw) * 0.7], dir = aimAt(from, [S.x, feet + P.chest, S.z]), l = Math.hypot(dir[0], dir[2]), off = (Math.random() - 0.5) * 2 * P.bot.miss * 1.7;
              F.balls.push({ ...launch(from, [dir[0] + (-dir[2] / l) * off * l, dir[1] + (Math.random() - 0.5) * P.bot.miss * l, dir[2] + (dir[0] / l) * off * l], bot.team, 0), bot: true });
            }
          } else a.since = 0;
          S.botAim.set(bot.key, a);
        }
        // ---- the balls in flight: each ends where it lands — on the grass, on cover, on somebody
        const me = live && t0 >= S.shield ? [{ x: S.x, z: S.z, y: feet, key: 'me' }] : [];
        for (let i = F.balls.length - 1; i >= 0; i--) {
          const b = F.balls[i];
          // (who a ball may end on: of one's own, the bots and the players of the other teams; of another's, oneself — if it is not one's own team's; the bots' own fight is only seen)
          const bodies = b.ghost ? (b.mark ? [{ x: b.mark.x, z: b.mark.z, key: 'g' }] : []) : b.own ? [...foes.map((f) => ({ x: f.x, z: f.z, y: f.y, key: `b${f.key}` })), ...mates.filter((m) => m.team !== S.team && !m.out).map((m) => ({ x: m.x, z: m.z, key: `p${m.id}` }))] : b.team !== S.team ? me : [];
          const end = stepBall(b, dt, yard, bodies);
          if (!end) continue;
          F.balls.splice(i, 1);
          this._splash(F, end, b.team);
          if (end.what !== 'body' || b.ghost) continue;
          if (end.who === 'me') {
            // (one's own page says that one is hit — and by which ball, so that whoever fired it counts it)
            S.out = t0 + P.out; S.outs[b.team]++; S.paint = b.team; if (!b.bot) S.lastHit = b.id;
            const by = b.bot ? `a ${TEAMS[b.team].name} bot` : mates.find((m) => m.id === b.by)?.name || `the ${TEAMS[b.team].name}s`;
            io.play('hit', { volume: 0.7 }); tell(`${by[0].toUpperCase()}${by.slice(1)} painted you`, CSS_TONES[b.team]);
          } else if (end.who[0] === 'b') {
            // (a bot one has painted oneself: said to the others, so that it is out on their pages too)
            const key = Number(end.who.slice(1));
            S.botHits++; F.botOut.set(key, { from: t, until: t + P.out, x: end.x, z: end.z });
            presence?.sendThing?.(P.kind, S.n, [-2, key, Math.round((t + P.out) * 100) / 100]);
            io.play('whack', { volume: 0.5 }); own?.hit(); tell(`You painted a ${TEAMS[key >> 3].name} bot`, CSS_TONES[S.team], true);
          }
        }
        // ---- what the others tell: who was hit by a ball of one's own; what each team has painted
        for (const m of mates) {
          S.memo.set(m.id, m);
          const hitBy = m.d[5] | 0;
          if (hitBy > 0 && S.mineIds.has(hitBy) && !S.counted.has(`${m.id}:${hitBy}`)) { S.counted.add(`${m.id}:${hitBy}`); S.hits++; io.play('whack', { volume: 0.6 }); own?.hit(); tell(`You painted ${m.name}`, CSS_TONES[S.team], true); }
        }
        if (S.phase !== 'over') {
          // (a team's count: every time somebody of another team was painted by it, every bot its players painted, and what its bots painted of the others')
          const all = [...S.memo.values(), { team: S.team, d: session.tell() }];
          for (let k = 0; k < 3; k++) S.scores[k] = F.duel[k] + all.reduce((sum, m) => sum + (m.team !== k ? m.d[2 + k] | 0 : Math.floor((m.d[1] | 0) / 1000)), 0);
        }
        F.rings.length = 0;
        if (S.team >= 0) F.rings.push({ x: S.x, z: S.z, team: S.team, out: S.out > t0 });
        for (const m of mates) if (m.team < yard.teams) F.rings.push({ x: m.x, z: m.z, team: m.team, out: m.out });
        // ---- one's robot, where the walk has it
        pl.pos.set(P.at.x + S.x, feet, P.at.z + S.z); pl.yaw = S.yaw; pl.pitch = 0; pl.roll = 0; pl.speed = Math.hypot(S.vx, S.vz); pl.grounded = true;
        session.anim = S.out > t0 ? ANIM.dead : pl.speed > 0.4 ? ANIM.run : ANIM.idle;
        if (hud && engine) { if (live && S.phase === 'play' && !session.auto) hud.setSight(engine.width / 2, engine.height / 2); else hud.setSight(null); }
        if (S.phase === 'over') { S.after += dt; if (!session.over) { session.over = true; session.score = S.hits + S.botHits; } if (S.after > 9) session.ended = true; }
        // ---- what is written over the picture, and the line of the run
        const count = S.scores.slice(0, yard.teams).map((s, k) => `${TEAMS[k].name} ${s}`).join(' · '), mineN = S.hits + S.botHits, left = Math.max(0, P.play - t);
        while (S.feed.length && S.feed[0].until < t0) S.feed.shift();
        if (own) {
          let msg = null;
          if (S.team < 0) msg = { text: 'Looking who is there…', sub: '', tone: '#f2c14e' };
          else if (S.phase === 'wait') msg = { text: `You are ${TEAMS[S.team].name} · the match begins in ${Math.max(1, Math.ceil(-t))}`, sub: `${yard.teams === 2 ? 'Two teams' : 'Three teams'} · stand by another flag to change team`, tone: CSS_TONES[S.team] };
          else if (S.phase === 'over') msg = { text: S.result.won < 0 ? 'A draw' : S.result.won === S.team ? `The ${TEAMS[S.team].name}s win!` : `The ${TEAMS[S.result.won].name}s win`, sub: `${count} · you painted ${S.result.mine}`, tone: S.result.won >= 0 ? CSS_TONES[S.result.won] : '#f2c14e' };
          else if (S.out > t0) msg = { text: `Painted! Back in ${Math.max(1, Math.ceil(S.out - t0))}`, sub: 'You come back at your flag', tone: CSS_TONES[Math.max(0, S.paint)] };
          own.show({ teams: yard.teams, team: S.team, scores: S.scores, clock: S.phase === 'wait' ? `−${Math.max(1, Math.ceil(-t))}` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, low: S.phase === 'play' && left < 20, msg, clip: S.phase === 'play' && !session.auto ? S.clip : -1, of: P.clip, reload: S.reloadAt ? clamp(1 - (S.reloadAt - t0) / P.reload, 0, 1) : -1, feed: S.feed, wash: S.out > t0 && S.paint >= 0 ? CSS_TONES[S.paint] : '' });
        }
        session.line = S.team < 0 ? `${P.name} · looking who is there…` : S.phase === 'wait' ? `${P.name} · ${yard.teams === 2 ? 'two teams' : 'three teams'} · you play for the ${TEAMS[Math.max(0, S.team)].name}s — stand by another flag to change · the match begins in ${Math.max(1, Math.ceil(-t))} s`
          : S.phase === 'over' ? `${P.name} · ${count} · you painted ${mineN}`
            : `${P.name} · ${count} · you (${TEAMS[S.team].name}): ${mineN} · ${S.out > t0 ? `out — back in ${Math.max(1, Math.ceil(S.out - t0))}` : `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} left`}`;
        // (a match one came into while it was on, and that the clock says is long over: nothing is left to wait for)
        if (match.n > S.n + 1) session.ended = true;
      },
      /** The camera: over one's shoulder, looking the way one aims; nearer when cover stands behind one, never under the grass. */
      camera: (cam) => {
        const yaw = rig ? rig.yaw : S.yaw + Math.PI, pitch = clamp(rig ? rig.pitch : -0.2, -0.95, 0.45), cp = Math.cos(pitch), sp = Math.sin(pitch);
        // (from one's shoulder to the camera, as the camera of the walk has it)
        const dx = Math.sin(yaw) * cp, dy = -sp, dz = Math.cos(yaw) * cp, side = 0.55, fx = S.x + Math.cos(yaw) * -side, fz = S.z - Math.sin(yaw) * -side, fy = h(S.x, S.z) + 1.6;
        let dist = cam.aspect < 1 ? 4.6 : 3.7;
        // (a piece of cover behind one: the camera comes in front of it)
        for (let s = 0.5; s <= dist; s += 0.25) {
          const px = fx + dx * s, py = fy + dy * s, pz = fz + dz * s;
          if (yard.covers.some((c) => py < c.y + c.h + 0.3 && Math.hypot(px - c.x, pz - c.z) < c.r + 0.25)) { dist = Math.max(0.5, s - 0.3); break; }
        }
        const cx = fx + dx * dist, cz = fz + dz * dist, cy = Math.max(h(cx, cz) + 0.4, fy + dy * dist);
        cam.position.set(P.at.x + cx, cy, P.at.z + cz);
        cam.up.set(0, 1, 0); cam.lookAt(P.at.x + cx - dx * 10, cy - dy * 10, P.at.z + cz - dz * 10);
        S.cam = { x: cx, y: cy, z: cz, dx: -dx, dy: -dy, dz: -dz };
        return cam.aspect < 1 ? 66 : 58;
      },
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => { presence?.off?.('thing', onThing); if (typeof window !== 'undefined') window.removeEventListener('keydown', onKey); hud?.setSight?.(null); own?.close(); if (held && input.locked) input.exitLock?.(); if (this.session === session) this.session = null; },
    };
    this.session = session;
    session.step(0, player, false);
    return session;
  }
}
