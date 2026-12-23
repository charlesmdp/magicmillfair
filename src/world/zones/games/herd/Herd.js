// The Rusty Herd, as it is seen and played: an arch on the west meadow where one asks, and — far out west, where
// nothing of the fair is — a canyon that never ends, a great herd of machines that were beasts of burden thundering
// down it. One rides one of them, the camera behind and above. Everything is where the rules say (./rules.js) at
// the time everybody shares: only the stretch of canyon in sight is drawn — slices of floor and of wall, each kind
// of thing one mesh with a copy for each —, and nothing at all while nobody here plays.
//
// What makes it readable: the back one is heading for wears a ring — green when a leap begun now would land on it —
// and, in the air, a ring on the ground says where one comes down; the beast one rides goes red as it has enough;
// a small display says its kind, its temper and how far one is. What makes it fast: a herd all around, dust under
// every hoof, things by the walls that go by, a canyon that changes colour every six hundred metres.
import * as THREE from 'three';
import { Parts } from '../../../props/MeshBuilder.js';
import { staticCaster } from '../../../../render/Shadows.js';
import { ANIM } from '../../../../player/Character.js';
import { V, clamp, worldClock, nextStart, STARTS, gateArch, stakeSign } from '../gates.js';
import { HERD, KINDS, STABLE, sortOf, middleAt, halfAt, rocksBetween, beastOf, herdBetween, startRun, stepRun, placeOfBeast, botInput, aimOf } from './rules.js';

const SLICE = 8, BACK = 5, SLICES = 44; // m: a slice of canyon; how many are drawn behind the rider, and in all
const WALL = 26; // m: how high the walls stand over the bed
const AHEAD = 270, BEHIND = 45; // m: how far the herd is drawn
/**
 * What a beast looks like, by kind (as KINDS): where one sits (m over the bed), its hips ([x, y, z] from its middle,
 * one a leg), how long a stride is (m), how much it rises at each (m) — and its leg: half its width, its length, its
 * paint.
 */
const LOOK = [
  { seat: 1.78, hips: [[-0.46, 0.8, -0.8], [0.46, 0.8, -0.8], [-0.46, 0.8, 0.85], [0.46, 0.8, 0.85]], stride: 2.6, bob: 0.08, leg: [0.16, 0.8, [0.62, 0.3, 0.12]] },
  { seat: 2.5, hips: [[-0.28, 1.7, 0.1], [0.28, 1.7, 0.1]], stride: 3.4, bob: 0.1, leg: [0.085, 1.7, [1.2, 0.72, 0.2]] },
  { seat: 1.42, hips: [[-0.42, 0.52, -0.6], [0.42, 0.52, -0.6], [-0.42, 0.52, 0.65], [0.42, 0.52, 0.65]], stride: 1.9, bob: 0.06, leg: [0.14, 0.52, [0.42, 0.1, 0.1]] },
  { seat: 3.42, hips: [[-0.85, 1.45, -1.3], [0.85, 1.45, -1.3], [-0.85, 1.45, 1.3], [0.85, 1.45, 1.3]], stride: 4.2, bob: 0.1, leg: [0.32, 1.45, [0.82, 0.58, 0.08]] },
  { seat: 1.5, hips: [[-0.26, 0.5, -0.42], [0.26, 0.5, -0.42], [-0.34, 0.62, 0.48], [0.34, 0.62, 0.48]], stride: 2.8, bob: 0.34, leg: [0.11, 0.56, [0.46, 0.3, 0.72]] },
  { seat: 1.84, hips: [[-0.98, 0.5, -0.95], [0.98, 0.5, -0.95], [-0.98, 0.5, 1.0], [0.98, 0.5, 1.0]], stride: 1.7, bob: 0.04, leg: [0.24, 0.5, [0.2, 0.42, 0.18]] },
];
const POOL = [44, 34, 26, 16, 26, 16]; // (how many of each kind may be drawn at once)
const WORDS = { crash: 'Straight into a rock', trampled: 'Under the herd' };
const KEPT = 'mmf.herd.stable'; // (the sorts of beast one has tamed, a bit each: kept in the browser)
const bits = (n) => { let c = 0; for (let v = n >>> 0; v; v >>>= 1) c += v & 1; return c; };
/**
 * The canyon changes as one goes down it: every `ZONE` metres another stretch — the tone of its bed, and what its
 * walls are tinted with (they are red rock under it).
 */
const ZONE = 600;
const ZONES = [
  { name: 'Red Rock', bed: [0.9, 0.69, 0.44], wall: [1, 1, 1] },
  { name: 'The Ochre Gorge', bed: [0.98, 0.8, 0.42], wall: [1.3, 1.12, 0.66] },
  { name: 'The Salt Flats', bed: [0.97, 0.95, 0.9], wall: [1.32, 1.3, 1.3] },
  { name: 'Violet Dusk', bed: [0.72, 0.6, 0.7], wall: [0.86, 0.7, 1.12] },
  { name: 'The Green Cut', bed: [0.7, 0.76, 0.5], wall: [0.82, 1.08, 0.74] },
];
const hash = (a, b) => { let h = (Math.imul(a | 0, 0x9E3779B1) ^ Math.imul((b | 0) + 0x7F4A7C15, 0x85EBCA6B)) | 0; h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return (h >>> 0) / 4294967296; };
const frac = (v) => v - Math.floor(v);
const mixTo = (out, a, b, k) => { out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; return out; };
/** The stretch of canyon at `s`: its number, and how far one is into the next one's colours (0 … 1 over its last sixty metres). */
const zoneAt = (s) => { const n = Math.max(0, Math.floor(s / ZONE)); return [n, clamp((s - (n + 1) * ZONE + 60) / 60, 0, 1)]; };
const ICO = new THREE.IcosahedronGeometry(1, 1);
/** A ball — or an egg, a bun, a loaf: `rx`, `ry`, `rz` its three half-sizes —, in the paint that is on the brush. */
const ball = (p, x, y, z, rx, ry = rx, rz = rx, pitch = 0) => p.add(ICO, new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, 0, 0)), V(rx, ry, rz)));
/** Two lit eyes, looking where it runs (north: -z). */
const eyes = (p, x, y, z, r = 0.09) => { for (const s of [-1, 1]) { p.tint(0.08, 0.08, 0.1, 1); ball(p, s * x, y, z, r * 1.5, r * 1.5, r * 0.8); p.tint(2.4, 1.9, 0.5, 1); ball(p, s * x, y, z - r * 0.5, r, r, r * 0.7); } };
/** A cone lying along -z from (0, y, z0) to its tip at z1, in stripes of two paints: a drill. */
const drill = (p, y, z0, z1, r, a, b) => { const tip = V(0, y, z1); for (let k = 0; k < 8; k++) { const a0 = (k / 8) * 6.283, a1 = ((k + 1) / 8) * 6.283, q0 = V(Math.cos(a0) * r, y + Math.sin(a0) * r, z0), q1 = V(Math.cos(a1) * r, y + Math.sin(a1) * r, z0); p.tint(...(k % 2 ? a : b), 1).tri(q0, tip, q1).tri(q1, tip, q0); } };

const CSS = `
.hd-hud { position: absolute; inset: 0; pointer-events: none; display: none; font-family: 'Avenir Next', 'Segoe UI', system-ui, sans-serif; color: #fff7e8; z-index: 5; }
.hd-hud.on { display: block; }
.hd-mood { position: absolute; left: 50%; bottom: calc(20px + var(--safe-b, 0px)); transform: translateX(-50%); width: min(330px, 58vw); padding: 8px 14px 9px; border-radius: 15px; background: rgba(28, 16, 10, 0.74); border: 1px solid rgba(255, 214, 150, 0.4); text-align: center; box-shadow: 0 6px 22px rgba(0, 0, 0, 0.35); }
.hd-mood b { display: block; font: 700 17px/1.15 Georgia, 'Times New Roman', serif; letter-spacing: 0.02em; }
.hd-mood i { display: block; height: 13px; margin: 6px 0 5px; border-radius: 7px; background: rgba(255, 255, 255, 0.16); overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.4); }
.hd-mood u { display: block; height: 100%; width: 0; border-radius: 7px; text-decoration: none; }
.hd-mood em { display: block; font-style: normal; font-size: 12px; line-height: 1.25; opacity: 0.88; }
.hd-mood.buck { border-color: #ff6a4a; animation: hd-shake 0.12s linear infinite; }
.hd-leap { position: absolute; left: 50%; top: 27%; transform: translate(-50%, -50%); font: 900 clamp(34px, 7vw, 56px)/1 'Avenir Next', system-ui, sans-serif; letter-spacing: 0.08em; color: #ffd35a; text-shadow: 0 3px 0 #7a2a10, 0 0 26px rgba(255, 110, 40, 0.85); display: none; animation: hd-pulse 0.32s ease-in-out infinite alternate; }
.hd-leap.on { display: block; }
.hd-zone { position: absolute; left: 50%; top: 17%; transform: translateX(-50%); font: 700 clamp(20px, 4.4vw, 32px)/1.1 Georgia, 'Times New Roman', serif; letter-spacing: 0.16em; text-transform: uppercase; white-space: nowrap; opacity: 0; transition: opacity 0.7s; text-shadow: 0 2px 0 rgba(60, 20, 8, 0.8), 0 0 18px rgba(0, 0, 0, 0.55); }
.hd-zone.on { opacity: 1; }
.hd-zone small { display: block; margin-top: 4px; font: 600 12px/1 system-ui, sans-serif; letter-spacing: 0.2em; opacity: 0.85; }
.hd-row { position: absolute; right: calc(16px + var(--safe-r, 0px)); bottom: calc(26px + var(--safe-b, 0px)); padding: 6px 12px; border-radius: 12px; background: rgba(28, 16, 10, 0.74); border: 1px solid rgba(255, 214, 150, 0.4); font: 800 20px/1 system-ui, sans-serif; display: none; }
.hd-row.on { display: block; }
.hd-row small { display: block; margin-top: 3px; font: 600 10.5px/1 system-ui, sans-serif; letter-spacing: 0.08em; opacity: 0.8; }
.hd-kinds { position: absolute; left: calc(16px + var(--safe-l, 0px)); bottom: calc(178px + var(--safe-b, 0px)); padding: 7px 9px 8px; border-radius: 12px; background: rgba(28, 16, 10, 0.6); }
.hd-kinds small { display: block; margin-bottom: 5px; font: 700 10px/1 system-ui, sans-serif; letter-spacing: 0.1em; opacity: 0.85; }
.hd-kinds div { display: grid; grid-template-columns: repeat(6, 13px); gap: 5px; }
.hd-kinds span { width: 13px; height: 13px; border-radius: 50%; border: 2px solid rgba(255, 255, 255, 0.4); background: rgba(0, 0, 0, 0.3); }
.hd-kinds span.rare { border-color: rgba(242, 193, 78, 0.55); }
.hd-kinds span.on { border-color: #fff; background: var(--tone, #fff); }
.hd-kinds span.rare.on { border-color: #ffe08a; background: #f2c14e; box-shadow: 0 0 7px #f2c14e; }
.hd-tame { position: absolute; left: 50%; bottom: calc(108px + var(--safe-b, 0px)); transform: translateX(-50%); width: min(250px, 48vw); display: none; align-items: center; gap: 7px; padding: 5px 11px; border-radius: 999px; background: rgba(28, 16, 10, 0.74); border: 1px solid rgba(255, 150, 170, 0.6); font: 700 11px/1 system-ui, sans-serif; letter-spacing: 0.06em; }
.hd-tame.on { display: flex; }
.hd-tame b { color: #ff7f9c; font-size: 15px; }
.hd-tame i { flex: 1; height: 8px; border-radius: 4px; background: rgba(255, 255, 255, 0.16); overflow: hidden; }
.hd-tame u { display: block; height: 100%; width: 0; border-radius: 4px; background: #ff7f9c; text-decoration: none; }
.hd-mood.gold { border-color: #f2c14e; box-shadow: 0 0 18px rgba(242, 193, 78, 0.55); }
body.herd-open #ui .stick-zone, body.herd-open #ui .pads { display: none !important; }
@keyframes hd-pulse { to { transform: translate(-50%, -50%) scale(1.14); } }
@keyframes hd-shake { 50% { transform: translateX(-50%) rotate(-1.2deg); } }
@media (max-width: 760px) { .hd-zone { top: 33%; white-space: normal; width: 92vw; text-align: center; } .hd-leap { top: 44%; } .hd-mood { bottom: calc(26px + var(--safe-b, 0px)); } .hd-tame { bottom: calc(112px + var(--safe-b, 0px)); } .hd-row { bottom: calc(150px + var(--safe-b, 0px)); } .hd-kinds { bottom: auto; top: calc(150px + var(--safe-t, 0px)); } }
`;
const TONES = ['#e0702a', '#2fb5ad', '#c2332e', '#f0b81a', '#9a6ee0', '#4f9a48']; // (the paint of each kind, as its dot says it)
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = (s) => s.replace(/^an? /, '').replace(/^./, (c) => c.toUpperCase());

/** What is said on the screen while one rides: the beast, its temper, how near it is to being tamed, the leaps landed in a row, one's stable, the stretch of canyon one enters. */
class Hud {
  constructor() {
    if (!document.getElementById('herd-style')) { const st = document.createElement('style'); st.id = 'herd-style'; st.textContent = CSS; document.head.append(st); }
    const el = (this.el = document.createElement('div'));
    el.className = 'hd-hud';
    el.innerHTML = `<div class="hd-zone"></div><div class="hd-leap">LEAP!</div><div class="hd-kinds"><small>STABLE</small><div>${STABLE.map((Q) => `<span class="${Q.rare ? 'rare' : ''}" style="--tone: ${TONES[Q.kind]}" title="${esc(cap(Q.name))}"></span>`).join('')}</div></div><div class="hd-row"></div><div class="hd-tame"><b>♥</b>TAMING<i><u></u></i></div><div class="hd-mood"><b></b><i><u></u></i><em></em></div>`;
    (document.getElementById('ui') || document.body).append(el);
    this.q = (s) => el.querySelector(s);
    this.key = ''; this.zoneT = 0;
  }
  open() { this.el.classList.add('on'); document.body.classList.add('herd-open'); this.key = ''; this.q('.hd-zone').classList.remove('on'); }
  close() { this.el.classList.remove('on'); document.body.classList.remove('herd-open'); clearTimeout(this.zoneT); }
  /** The name of a stretch of canyon, a few seconds. */
  zone(name, sub) { const z = this.q('.hd-zone'); z.innerHTML = `${esc(name)}<small>${esc(sub)}</small>`; z.classList.add('on'); clearTimeout(this.zoneT); this.zoneT = setTimeout(() => z.classList.remove('on'), 3200); }
  /** Says it: { kind (-1: in the air), rare, mood (0 … 1 and over), tame (0 … 1: how near it is to being tamed — -1 on a sort one has), tamed (the stable: a bit a sort), row, over }. */
  show(m) {
    const fill = Math.round(clamp(m.mood, 0, 1) * 40), heart = m.tame < 0 ? -1 : Math.round(clamp(m.tame, 0, 1) * 25), key = `${m.kind}|${m.rare}|${fill}|${heart}|${m.mood >= 1}|${m.row}|${m.tamed}|${m.over}`;
    if (key === this.key) return;
    this.key = key;
    const mood = this.q('.hd-mood'), K = KINDS[m.kind], Q = K ? STABLE[m.kind + (m.rare ? 6 : 0)] : null;
    mood.style.display = m.over ? 'none' : '';
    mood.classList.toggle('buck', m.mood >= 1 && !!K);
    mood.classList.toggle('gold', !!K && !!m.rare);
    this.q('.hd-mood b').textContent = K ? cap(Q.name) : 'In the air';
    this.q('.hd-mood em').textContent = K ? (m.mood >= 1 ? 'It has had enough of you!' : m.tame < 0 ? `${K.trait} · tamed: it bears you longer` : K.trait) : 'Steer for a back to land on';
    const tame = this.q('.hd-tame');
    tame.classList.toggle('on', !!K && heart >= 0 && !m.over);
    if (heart >= 0) this.q('.hd-tame u').style.width = `${heart * 4}%`;
    const u = this.q('.hd-mood u'), v = clamp(m.mood, 0, 1);
    u.style.width = `${K ? fill * 2.5 : 0}%`; u.style.background = v < 0.5 ? '#6fdc7a' : v < 0.8 ? '#f2c14e' : '#ff5a3c';
    this.q('.hd-leap').classList.toggle('on', m.mood >= 1 && !!K && !m.over);
    const row = this.q('.hd-row');
    row.classList.toggle('on', m.row >= 2 && !m.over);
    if (m.row >= 2) row.innerHTML = `×${m.row}<small>LEAPS IN A ROW</small>`;
    this.el.querySelectorAll('.hd-kinds span').forEach((n, k) => n.classList.toggle('on', !!((m.tamed >> k) & 1)));
  }
}

export class Herd {
  constructor(world) {
    this.world = world;
    this.data = world.data;
    this.group = new THREE.Group();
    this.group.name = 'herd';
    this.session = null;
    this.best = 0;
    /** The clock everybody shares (ms): the starts are counted on it, and the herd runs by it. */
    this.clock = worldClock;
  }

  build() {
    const world = this.world, mats = world.materials, L = HERD, g = L.gate, gy = this.data.heightAt(g.x, g.z);
    this.gate = { x: g.x, y: gy, z: g.z, yaw: g.yaw };
    // ---- on the meadow: the arch, and a word about where it leads
    {
      const parts = new Parts(), paint = parts.get('paint'), wood = parts.get('woodDark');
      gateArch(this.group, paint, g.x, gy, g.z, g.yaw, L.name.toUpperCase(), 'ride the herd down the canyon · leap from back to back', { tone: [0.78, 0.3, 0.14] });
      const rx = -Math.cos(g.yaw), rz = Math.sin(g.yaw), sx = g.x + rx * 2.6, sz = g.z + rz * 2.6;
      stakeSign(this.group, wood, sx, this.data.heightAt(sx, sz), sz, g.yaw, 'WAY OUT WEST');
      // (a pair of horns over the board of the arch)
      for (const s of [-1, 1]) paint.tint(1.3, 1.2, 1.0, 1).rod(V(g.x + rx * s * 0.2, gy + 3.5, g.z + rz * s * 0.2), V(g.x + rx * s * 1.0, gy + 4.05, g.z + rz * s * 1.0), 0.07, 6).rod(V(g.x + rx * s * 1.0, gy + 4.05, g.z + rz * s * 1.0), V(g.x + rx * s * 1.25, gy + 4.5, g.z + rz * s * 1.25), 0.045, 6);
      this.group.add(parts.toMeshes(mats, { name: 'herd-gate', layers: staticCaster(world.engine.tier) }));
      for (const s of [-1, 1]) world.collision.addCircle(g.x + rx * s * 1.7, g.z + rz * s * 1.7, 0.22);
      world.scatter?.keepClear?.(g.x, g.z, 3.2);
    }
    // ---- the canyon — hidden until somebody here plays
    const stage = (this.stage = new THREE.Group());
    stage.name = 'herd-stage';
    stage.visible = false;
    const pool = (build, n, tones = false, mat = mats.paint) => {
      const parts = new Parts();
      build(parts.get('paint'));
      const mesh = new THREE.InstancedMesh(parts.get('paint').build(), mat, n);
      mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (tones) { mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); }
      stage.add(mesh);
      return mesh;
    };
    // a slice of the bed: a unit of sand, stretched from wall to wall (a copy is given its tone: the bands go by)
    this.bed = pool((p) => { p.tint(1, 1, 1, 1).box(-0.5, -1, -0.5, 0.5, 0, 0.5); }, SLICES, true);
    // a slice of wall, its foot on the bed and its face at x = 0, the rock behind it (x > 0): three beds of rock, each set back
    const wall = (jut) => pool((p) => {
      const h = SLICE / 2 + 0.9;
      p.tint(0.6, 0.29, 0.19, 1).box(0, -2, -h, 6, 9, h);
      p.tint(0.73, 0.39, 0.23, 1).box(0.7, 9, -h, 6, 17.5, h);
      p.tint(0.84, 0.51, 0.31, 1).box(1.6, 17.5, -h, 6, WALL, h);
      p.tint(0.5, 0.24, 0.16, 1).box(0, 8.6, -h, 0.75, 9, h).box(0.7, 17.1, -h, 1.65, 17.5, h); // (the shade under each ledge)
      p.tint(0.9, 0.6, 0.38, 1).box(0, 3.1, -h, 0.12, 3.5, h).box(0.7, 12.6, -h, 0.82, 13.1, h); // (a paler seam in the rock)
      for (const [x0, y0, z0, x1, y1, z1] of jut) p.tint(0.66, 0.33, 0.21, 1).box(x0, y0, z0, x1, y1, z1);
    }, SLICES, true);
    this.walls = [
      wall([[-0.5, 0, -2.6, 0.3, 4.2, -0.4], [-0.25, 4.2, -2.2, 0.3, 6.4, -0.9], [-0.3, 0, 1.2, 0.3, 2.1, 3.4]]),
      wall([[-0.6, 0, 0.6, 0.3, 5.6, 2.8], [-0.3, 0, -3.6, 0.3, 1.5, -1.6], [0.4, 9, -1.4, 1.0, 12.5, 0.8]]),
    ];
    // a rock in the way: a boulder the wind has worn, no taller than a beast and its rider — the camera sees over it:
    // a pillar hid the herd ahead as one went by —, and a thin needle on it that one sees from far over the backs
    // (a unit wide: a copy is as big as its rock)
    this.rocks = pool((p) => {
      p.tint(0.58, 0.28, 0.18, 1).place(0, 0, 0).lathe([[1.06, 0], [1.03, 0.4], [0.88, 0.85], [0.92, 1.2], [0.7, 1.6], [0.34, 1.95], [0.17, 2.5], [0.2, 3.3], [0.11, 4.2], [0.001, 4.6]], 9).pop();
      p.tint(0.76, 0.42, 0.25, 1).place(0, 0.85, 0).lathe([[0.885, 0], [0.95, 0.18], [0.925, 0.35]], 9).pop();
      p.tint(1.5, 0.3, 0.1, 1).place(0, 0.02, 0).lathe([[1.18, 0], [1.42, 0]], 14).lathe([[1.42, 0], [1.18, 0]], 14).pop(); // (a ring of red on the sand round it: one sees it from far)
    }, 40, true);
    // (the rubble a mammoth leaves of one)
    this.rubble = pool((p) => { for (let k = 0; k < 7; k++) { const a = k * 0.9; p.tint(0.6, 0.3, 0.19, 1).place(Math.cos(a) * 0.7, 0, Math.sin(a) * 0.7, a).box(-0.3, 0, -0.25, 0.3, 0.3 + 0.1 * (k % 3), 0.25).pop(); } }, 12);
    // ---- what stands by the walls and lies on the bed: it goes by, and says how fast one rides
    this.props = [
      pool((p) => { // a cactus of old pipes
        p.tint(0.3, 0.62, 0.34, 1).cylinder(0, 0, 0, 0.22, 0.2, 2.4, 7);
        ball(p, 0, 2.4, 0, 0.21, 0.16, 0.21);
        for (const [s, y, h] of [[-1, 0.9, 0.9], [1, 1.3, 0.8]]) { p.tint(0.27, 0.56, 0.3, 1).rod(V(0, y, 0), V(s * 0.55, y, 0), 0.13, 6).cylinder(s * 0.55, y, 0, 0.13, 0.12, h, 6); ball(p, s * 0.55, y + h, 0, 0.125, 0.1, 0.125); }
        p.tint(1.5, 0.5, 0.7, 1); ball(p, 0, 2.58, 0, 0.09);
      }, 26),
      pool((p) => { // the ribs of something that ran here once
        for (let k = 0; k < 4; k++) { const z = -0.9 + k * 0.6, r = 0.75 - 0.08 * Math.abs(k - 1.5); p.tint(1.25, 1.2, 1.05, 1).rod(V(-r, 0, z), V(-r * 0.8, r * 1.1, z), 0.05, 5).rod(V(-r * 0.8, r * 1.1, z), V(0, r * 1.5, z), 0.05, 5).rod(V(r, 0, z), V(r * 0.8, r * 1.1, z), 0.05, 5).rod(V(r * 0.8, r * 1.1, z), V(0, r * 1.5, z), 0.05, 5); }
        p.tint(1.2, 1.15, 1.0, 1).rod(V(0, 1.05, -1.1), V(0, 1.0, 1.1), 0.07, 5);
      }, 18),
      pool((p) => { // a dry bush, and a barrel left there
        p.tint(0.62, 0.5, 0.22, 1); for (let k = 0; k < 9; k++) { const a = k * 0.7, b = 0.5 + (k % 3) * 0.3; p.rod(V(0, 0.1, 0), V(Math.cos(a) * 0.6 * Math.cos(b), 0.2 + Math.sin(b) * 0.7, Math.sin(a) * 0.6 * Math.cos(b)), 0.025, 4); }
        p.tint(0.24, 0.42, 0.62, 1).cylinder(0.9, 0, 0.3, 0.3, 0.3, 0.8, 9); p.tint(0.9, 0.8, 0.3, 1).cylinder(0.9, 0.3, 0.3, 0.31, 0.31, 0.1, 9);
      }, 26),
    ];
    this.pebbles = pool((p) => { p.tint(1, 1, 1, 1); ball(p, 0, 0.02, 0, 0.5, 0.12, 0.36); }, SLICES * 7, true);
    // ---- the beasts (each drawn running north: its head at -z), and a leg of each
    this.bodies = [
      pool((p) => { // the plough ox: a barrel of rust on four legs, a yoke, two horns
        p.tint(0.88, 0.44, 0.16, 1); ball(p, 0, 1.2, 0.05, 0.74, 0.6, 1.3);
        p.tint(0.74, 0.34, 0.12, 1); ball(p, 0, 1.3, -1.48, 0.5, 0.48, 0.6);
        p.tint(1.2, 1.05, 0.82, 1); ball(p, 0, 1.12, -1.98, 0.3, 0.26, 0.26);
        p.tint(0.12, 0.1, 0.1, 1); for (const s of [-1, 1]) ball(p, s * 0.12, 1.12, -2.22, 0.05);
        for (const s of [-1, 1]) { p.tint(1.3, 1.22, 1.0, 1).rod(V(s * 0.38, 1.62, -1.5), V(s * 0.82, 1.9, -1.6), 0.085, 6).rod(V(s * 0.82, 1.9, -1.6), V(s * 0.96, 2.26, -1.82), 0.05, 6); p.tint(0.74, 0.34, 0.12, 1); ball(p, s * 0.52, 1.5, -1.28, 0.16, 0.1, 0.2); }
        eyes(p, 0.26, 1.46, -1.95);
        p.tint(0.46, 0.5, 0.56, 1).box(-0.74, 1.66, -0.5, 0.74, 1.8, 0.6); // (the saddle: a plate of the plough)
        p.tint(0.3, 0.32, 0.36, 1).box(-0.8, 1.42, -0.95, 0.8, 1.56, -0.78);
        p.tint(0.22, 0.2, 0.2, 1).cylinder(0.42, 1.7, 0.95, 0.07, 0.09, 0.6, 6);
        p.tint(0.74, 0.34, 0.12, 1).rod(V(0, 1.4, 1.3), V(0, 0.95, 1.62), 0.05, 5); p.tint(0.2, 0.16, 0.14, 1); ball(p, 0, 0.9, 1.66, 0.1);
      }, POOL[0], true),
      pool((p) => { // the strider: an egg on two long legs, a long neck, a tail of fins
        p.tint(0.16, 0.72, 0.68, 1); ball(p, 0, 2.02, 0.08, 0.5, 0.5, 0.82);
        p.tint(1.25, 1.2, 1.05, 1); ball(p, 0, 1.86, 0.1, 0.42, 0.34, 0.7);
        p.tint(0.13, 0.6, 0.57, 1).rod(V(0, 2.2, -0.6), V(0, 3.2, -1.15), 0.1, 6);
        p.tint(0.16, 0.72, 0.68, 1); ball(p, 0, 3.32, -1.28, 0.24, 0.22, 0.3);
        p.tint(1.4, 0.82, 0.12, 1).box(-0.07, 3.2, -1.86, 0.07, 3.3, -1.5);
        eyes(p, 0.2, 3.4, -1.36, 0.075);
        p.tint(1.5, 0.45, 0.3, 1); for (let k = 0; k < 3; k++) ball(p, 0, 3.58 + k * 0.04, -1.3 + k * 0.12, 0.05, 0.12, 0.05);
        for (let k = -1; k <= 1; k++) { const a = V(k * 0.2, 2.25, 0.8), b = V(k * 0.55, 2.9, 1.6), c = V(k * 0.2 + 0.14, 2.25, 0.8); p.tint(1.25, 1.2, 1.05, 1).tri(a, b, c).tri(c, b, a); }
        p.tint(0.46, 0.5, 0.56, 1).box(-0.4, 2.48, -0.3, 0.4, 2.56, 0.45);
      }, POOL[1], true),
      pool((p) => { // the drill boar: low and red, a drill for a snout, a comb of bristles
        p.tint(0.76, 0.17, 0.15, 1); ball(p, 0, 0.9, 0.05, 0.66, 0.56, 1.08);
        p.tint(0.62, 0.13, 0.12, 1); ball(p, 0, 0.86, -1.02, 0.46, 0.42, 0.5);
        drill(p, 0.82, -1.38, -2.2, 0.3, [0.78, 0.8, 0.86], [0.42, 0.44, 0.5]);
        eyes(p, 0.28, 1.08, -1.3, 0.08);
        for (const s of [-1, 1]) { p.tint(1.3, 1.22, 1.0, 1).rod(V(s * 0.36, 0.66, -1.34), V(s * 0.6, 0.98, -1.58), 0.055, 5); p.tint(0.62, 0.13, 0.12, 1); ball(p, s * 0.36, 1.22, -0.86, 0.12, 0.16, 0.08); }
        for (let z = -0.6; z < 0.9; z += 0.34) { const a = V(-0.09, 1.4, z), b = V(0, 1.78, z + 0.14), c = V(0.09, 1.4, z); p.tint(0.2, 0.14, 0.14, 1).tri(a, b, c).tri(c, b, a); }
        p.tint(0.46, 0.5, 0.56, 1).box(-0.6, 1.36, -0.25, 0.6, 1.44, 0.5);
        p.tint(0.62, 0.13, 0.12, 1).rod(V(0, 1.1, 1.08), V(0, 1.42, 1.3), 0.04, 5);
      }, POOL[2], true),
      pool((p) => { // the crane mammoth: a machine of a building site — yellow, striped, a crane for a trunk
        p.tint(1.05, 0.74, 0.1, 1); ball(p, 0, 2.3, 0.1, 1.3, 1.12, 2.1);
        for (let z = -1.5, k = 0; z < 1.6; z += 0.62, k++) p.tint(...(k % 2 ? [0.1, 0.1, 0.11] : [1.25, 0.95, 0.1]), 1).box(-1.34, 1.5, z, 1.34, 1.74, z + 0.62);
        p.tint(0.98, 0.68, 0.08, 1); ball(p, 0, 2.6, -2.2, 0.95, 0.98, 0.9);
        for (const s of [-1, 1]) { p.tint(0.9, 0.6, 0.06, 1); ball(p, s * 1.12, 2.7, -1.7, 0.16, 0.74, 0.62); }
        p.tint(0.34, 0.36, 0.42, 1).rod(V(0, 2.3, -2.9), V(0, 1.5, -3.8), 0.22, 7).rod(V(0, 1.5, -3.8), V(0, 0.75, -3.95), 0.17, 7).rod(V(0, 0.75, -3.95), V(0, 0.9, -4.4), 0.12, 6);
        p.tint(1.4, 0.3, 0.1, 1); ball(p, 0, 0.95, -4.48, 0.15);
        for (const s of [-1, 1]) p.tint(1.32, 1.26, 1.1, 1).rod(V(s * 0.55, 2.05, -2.85), V(s * 0.95, 1.45, -3.8), 0.11, 6).rod(V(s * 0.95, 1.45, -3.8), V(s * 0.82, 1.8, -4.45), 0.06, 6);
        eyes(p, 0.52, 2.86, -2.98, 0.11);
        p.tint(0.32, 0.34, 0.4, 1).box(-1.0, 3.38, -0.9, 1.0, 3.5, 1.0); // (its deck)
        p.tint(0.24, 0.24, 0.27, 1).cylinder(0.8, 3.5, 1.3, 0.12, 0.16, 0.9, 6);
        p.tint(0.9, 0.6, 0.06, 1).rod(V(0, 2.6, 2.12), V(0, 1.7, 2.5), 0.07, 5);
      }, POOL[3], true),
      pool((p) => { // the spring hare: small and violet, two long ears, springs for hind legs
        p.tint(0.62, 0.42, 0.92, 1); ball(p, 0, 0.98, 0.1, 0.44, 0.48, 0.72);
        p.tint(1.25, 1.2, 1.3, 1); ball(p, 0, 0.86, 0.1, 0.36, 0.34, 0.6);
        p.tint(0.62, 0.42, 0.92, 1); ball(p, 0, 1.3, -0.72, 0.34, 0.33, 0.38);
        for (const s of [-1, 1]) { p.tint(0.56, 0.36, 0.86, 1).rod(V(s * 0.14, 1.56, -0.66), V(s * 0.26, 2.3, -0.28), 0.085, 6); p.tint(1.4, 0.8, 1.0, 1).rod(V(s * 0.14, 1.62, -0.7), V(s * 0.25, 2.22, -0.34), 0.045, 5); }
        p.tint(1.5, 0.5, 0.7, 1); ball(p, 0, 1.24, -1.08, 0.07);
        eyes(p, 0.2, 1.4, -0.98, 0.075);
        p.tint(1.4, 1.4, 1.45, 1); ball(p, 0, 1.06, 0.82, 0.16);
        p.tint(0.46, 0.5, 0.56, 1).box(-0.36, 1.44, -0.2, 0.36, 1.5, 0.4);
        for (const s of [-1, 1]) for (let k = 0; k < 3; k++) p.tint(...(k % 2 ? [0.2, 0.2, 0.24] : [1.3, 1.1, 0.3]), 1).cylinder(s * 0.36, 0.7 - k * 0.1, 0.5, 0.15, 0.15, 0.07, 7);
      }, POOL[4], true),
      pool((p) => { // the boiler tortoise: a green boiler for a shell, rivets, a chimney that smokes
        p.tint(0.3, 0.6, 0.28, 1); ball(p, 0, 1.1, 0.05, 1.28, 0.72, 1.62);
        p.tint(0.2, 0.42, 0.2, 1); ball(p, 0, 0.92, 0.05, 1.38, 0.2, 1.72);
        p.tint(0.42, 0.74, 0.36, 1); for (const [x, z] of [[0, -0.85], [0, 0.95], [-0.72, 0.05], [0.72, 0.05]]) ball(p, x, 1.62 - Math.abs(x) * 0.22, z, 0.34, 0.1, 0.4);
        p.tint(1.3, 1.1, 0.4, 1); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283; ball(p, Math.cos(a) * 1.3, 0.98, 0.05 + Math.sin(a) * 1.5, 0.06); }
        p.tint(0.56, 0.7, 0.36, 1).rod(V(0, 0.9, -1.5), V(0, 0.98, -1.95), 0.2, 6); ball(p, 0, 1.0, -2.1, 0.36, 0.3, 0.4);
        eyes(p, 0.22, 1.14, -2.36, 0.07);
        p.tint(0.22, 0.22, 0.25, 1).cylinder(0.55, 1.6, 0.7, 0.14, 0.18, 0.75, 7); p.tint(1.3, 1.0, 0.3, 1).cylinder(0.55, 2.3, 0.7, 0.2, 0.2, 0.08, 7);
        p.tint(0.46, 0.5, 0.56, 1).box(-0.55, 1.78, -0.45, 0.55, 1.86, 0.35);
        p.tint(0.56, 0.7, 0.36, 1).rod(V(0, 0.8, 1.6), V(0, 0.6, 1.95), 0.07, 5);
      }, POOL[5], true),
    ];
    const leg = (w, len, tone, n) => pool((p) => { p.tint(...tone, 1).box(-w, -len, -w, w, 0.1, w); p.tint(0.14, 0.14, 0.16, 1).box(-w * 1.3, -len, -w * 1.55, w * 1.3, -len + 0.16, w * 1.3); }, n);
    this.legs = LOOK.map((K, k) => leg(...K.leg, POOL[k] * K.hips.length));
    // ---- dust under the hooves, and smoke over a beast that has had enough
    // (one sees through it: a paint of its own, which takes no light and hides nothing behind it)
    this.dust = pool((p) => { p.tint(1, 1, 1, 1); ball(p, 0, 0, 0, 1, 0.7, 1); }, 260, true, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false }));
    this.dust.renderOrder = 6;
    // ---- what marks the back one is heading for, and where one comes down: a ring on the sand, an arrow over it
    this.rings = pool((p) => { p.tint(1, 1, 1, 1).lathe([[0.84, 0.05], [1, 0.05]], 26).lathe([[1, 0.05], [0.84, 0.05]], 26); }, 4, true);
    this.arrows = pool((p) => { p.tint(1, 1, 1, 1).cylinder(0, 0, 0, 0.001, 0.34, 0.55, 4).cylinder(0, 0.55, 0, 0.34, 0.001, 0.02, 4); }, 2, true);
    // the rider's lasso: a loop of rope that turns over one's head, and flies to the back one leaps for — and the rope to it
    this.lasso = pool((p) => { p.tint(1.5, 1.28, 0.7, 1).lathe([[0.5, -0.05], [0.6, 0], [0.5, 0.05], [0.4, 0], [0.5, -0.05]], 18); }, 2);
    this.rope = pool((p) => p.tint(1.5, 1.28, 0.7, 1).cylinder(0, 0, 0, 0.034, 0.034, 1, 5), 2);
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler(); this._s = new THREE.Vector3(1, 1, 1); this._p = new THREE.Vector3(); this._place = {}; this._rocks = []; this._c = [0, 0, 0];
    this.group.add(stage);
    this.group.updateMatrixWorld(true);
    world.scene.add(this.group);
    return this;
  }

  setBest(m) { this.best = m || 0; }
  near(x, z) { return (x - this.gate.x) ** 2 + (z - this.gate.z) ** 2 < 3.2 * 3.2; }
  /** The start one who asks now would leave with: { n, name, at (ms), wait (s) }. */
  nextStart() { return nextStart(this.clock(), HERD.every, STARTS); }

  /**
   * Puts the canyon and the herd where the run `st` has them. `others`: the riders who share the run, as their own
   * pages say them — [{ x, y, z (where their robot is shown), kind (-1: in the air), beast }]: a beast is drawn
   * under each, and the herd's own copy of it left out. `aim`: the back one is heading for (rules.js: aimOf), or null.
   */
  _draw(st, others = [], aim = null) {
    const L = HERD, c = st.canyon, m = this._m, e = this._e, q = this._q, sc = this._s, v = this._p, t = st.clock, tone = this._c;
    const put = (mesh, i, x, y, z, yaw = 0, pitch = 0, sx = 1, sy = 1, sz = 1, roll = 0) => { if (i >= mesh.instanceMatrix.count) return false; m.compose(v.set(x, y, z), q.setFromEuler(e.set(pitch, yaw, roll, 'YXZ')), sc.set(sx, sy, sz)); mesh.setMatrixAt(i, m); return true; };
    const flush = (mesh, count) => { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    /** The paints of the stretch of canyon at `s`: sets tone to its bed's, returns what its walls are tinted with. */
    const paints = (s) => { const [n, k] = zoneAt(s), A = ZONES[n % ZONES.length], B = ZONES[(n + 1) % ZONES.length]; mixTo(tone, A.bed, B.bed, k); return mixTo(this._w || (this._w = [1, 1, 1]), A.wall, B.wall, k); };
    // ---- the canyon: slices of bed and of wall, from a little behind the rider to far ahead; what stands by the walls
    const first = Math.floor(st.s / SLICE) - BACK;
    let nw = [0, 0], np = [0, 0, 0], ns = 0;
    for (let k = 0; k < SLICES; k++) {
      const n = first + k, s = (n + 0.5) * SLICE, mid = middleAt(c, s), half = halfAt(c, s), x = L.at.x + mid, z = L.at.z - s, bend = Math.atan2(middleAt(c, s + SLICE / 2) - middleAt(c, s - SLICE / 2), SLICE);
      const wt = paints(s), band = 0.93 + 0.09 * (((n % 2) + 2) % 2) + 0.05 * hash(n, 3);
      // (the canyon runs north: where its middle goes east as it goes on, a slice is turned that way)
      put(this.bed, k, x, L.floor, z, -bend, 0, 2 * half + 14, 1, SLICE + 2.4);
      this.bed.instanceColor.setXYZ(k, tone[0] * band, tone[1] * band, tone[2] * band);
      for (const side of [-1, 1]) {
        const w = hash(n, side + 7) < 0.5 ? 0 : 1, i = nw[w]++, shade = 0.86 + 0.28 * hash(n, side + 11);
        put(this.walls[w], i, x + side * (half + 0.2), L.floor, z, -bend + (side > 0 ? 0 : Math.PI), 0, 1, 0.9 + 0.25 * hash(n, side + 5), 1);
        this.walls[w].instanceColor.setXYZ(i, shade * wt[0], shade * wt[1], shade * wt[2]);
        // (something at the foot of the wall, two slices in three)
        const h = hash(n, side * 5 + 2);
        if (n > 1 && h < 0.66) { const kind = h < 0.26 ? 0 : h < 0.4 ? 1 : 2; if (put(this.props[kind], np[kind], x + side * (half - 0.12 - hash(n, side + 21) * 0.35), L.floor, z + (hash(n, side + 23) - 0.5) * 5, hash(n, side + 25) * 6.28, 0, 1, 0.8 + 0.5 * hash(n, side + 27), 1)) np[kind]++; }
      }
      // (pebbles on the bed, darker than the sand — and, two a slice, a long rut the herds before this one left: they go by)
      for (let j = 0; j < 7; j++) {
        const rut = j >= 5, l = (hash(n, 40 + j) * 2 - 1) * (half - 1), ds = (hash(n, 50 + j) - 0.5) * SLICE, sz = 0.35 + 0.9 * hash(n, 60 + j);
        if (put(this.pebbles, ns, L.at.x + middleAt(c, s + ds) + l, L.floor - (rut ? 0.05 : 0), z - ds, rut ? -bend : hash(n, 70 + j) * 6.28, 0, rut ? 0.5 : sz, rut ? 0.6 : 1, rut ? 9 + 6 * hash(n, 90 + j) : sz)) { const d = 0.46 + 0.2 * hash(n, 80 + j); this.pebbles.instanceColor.setXYZ(ns, tone[0] * d, tone[1] * d, tone[2] * d); ns++; }
      }
    }
    flush(this.bed, SLICES); flush(this.walls[0], nw[0]); flush(this.walls[1], nw[1]); flush(this.pebbles, ns);
    this.props.forEach((mesh, k) => flush(mesh, np[k]));
    // ---- the rocks (and what is left of those a mammoth went through)
    let nr = 0, nb = 0;
    for (const rock of rocksBetween(c, st.s - 40, st.s + AHEAD, this._rocks)) {
      const x = L.at.x + middleAt(c, rock.s) + rock.l, z = L.at.z - rock.s;
      if (st.smashed.has(rock.i)) { if (put(this.rubble, nb, x, L.floor, z, rock.i, 0, rock.r, 1, rock.r)) nb++; } else if (put(this.rocks, nr, x, L.floor, z, rock.i * 1.7, 0, rock.r, 0.8 + 0.5 * hash(rock.i, 2), rock.r)) { const wt = paints(rock.s); this.rocks.instanceColor.setXYZ(nr, wt[0], wt[1], wt[2]); nr++; }
    }
    flush(this.rocks, nr); flush(this.rubble, nb);
    // ---- the herd: every beast in sight, its legs at the gallop — the one ridden under its rider
    const nbody = KINDS.map(() => 0), nleg = KINDS.map(() => 0), taken = new Set(others.map((o) => o.beast));
    let nd = 0;
    const beast = (kind, x, z, yaw, along, wild, id, near) => {
      const K = LOOK[kind], phase = (along / K.stride) * Math.PI * 2, bob = K.bob * Math.abs(Math.sin(phase)), pitch = wild > 0 ? 0.24 * Math.sin(t * 13) * Math.min(1, wild * 3) : 0.04 * Math.sin(phase), roll = wild > 0 ? 0.12 * Math.sin(t * 17 + 1) : 0.02 * Math.sin(phase * 0.5 + id);
      if (!put(this.bodies[kind], nbody[kind], x, L.floor + bob, z, yaw, pitch, 1, 1, 1, roll)) return;
      // (a beast that has had enough goes red, in pulses)
      const hot = wild > 0 ? 0.5 + 0.5 * Math.sin(t * 16) : 0, gold = id >= 0 && id < 9000 && beastOf(c, id).rare, shine = gold ? 1 + 0.18 * Math.sin(t * 6 + id) : 1;
      // (a gilded one — rare — is gold from nose to tail, and glints)
      this.bodies[kind].instanceColor.setXYZ(nbody[kind], (gold ? 1.75 * shine : 1) * (1 + hot * 1.1), (gold ? 1.3 * shine : 1) * (1 - hot * 0.45), (gold ? 0.4 : 1) * (1 - hot * 0.5));
      nbody[kind]++;
      K.hips.forEach(([hx, hy, hz], j) => {
        // (opposite corners swing together; a leg swings about its hip, across the way it runs)
        const swing = 0.8 * Math.sin(phase + (j % 2 ? Math.PI : 0) + (j > 1 ? Math.PI : 0)), cy = Math.cos(yaw), sy = Math.sin(yaw);
        if (put(this.legs[kind], nleg[kind], x + hx * cy + hz * sy, L.floor + hy + bob, z - hx * sy + hz * cy, yaw, swing)) nleg[kind]++;
      });
      // (dust: two puffs behind each beast near one, born under its hooves, growing and thinning as they are left behind)
      if (near) for (let k = 0; k < 3; k++) {
        const age = frac(t * 1.5 + hash(id, k)), size = (0.3 + 1.1 * age) * (kind === 3 ? 1.6 : 1), side = (k % 2 ? 1 : -1) * (0.35 + age * 0.9);
        if (put(this.dust, nd, x + side, L.floor + 0.1 + age * 0.45, z + 1.1 + age * 4.2, 0, 0, size, size * 0.55, size)) { const d = 1.12; this.dust.instanceColor.setXYZ(nd, tone[0] * d, tone[1] * d, tone[2] * d); nd++; }
      }
      // (smoke: over a beast that has had enough)
      if (wild > 0) for (let k = 0; k < 3; k++) {
        const age = frac(t * 2.2 + k / 3), size = 0.16 + 0.3 * age;
        if (put(this.dust, nd, x + Math.sin(k * 2.1 + t) * 0.3, L.floor + K.seat + 0.5 + age * 1.6, z + 0.6 + age * 1.4, 0, 0, size, size, size)) { this.dust.instanceColor.setXYZ(nd, 1, 1, 1); nd++; }
      }
    };
    const [a, b] = herdBetween(c, st.s - BEHIND, st.s + AHEAD, t), seen = new Set();
    paints(st.s);
    let aimAt = null;
    const one = (i) => {
      if (seen.has(i) || taken.has(i)) return;
      seen.add(i);
      const p = placeOfBeast(st, i, this._place);
      if (p.s < st.s - BEHIND || p.s > st.s + AHEAD) return;
      const mine = st.mode === 'ride' && st.on === i, x = L.at.x + middleAt(c, p.s) + p.l, bend = Math.atan2(middleAt(c, p.s + 2) - middleAt(c, p.s - 2), 4), kind = beastOf(c, i).kind;
      beast(kind, x, L.at.z - p.s, -bend - (mine ? clamp(this._lean || 0, -1, 1) * 0.25 : 0), p.s, mine ? st.mood - 1 : 0, i, Math.abs(p.s - st.s) < 34);
      if (aim && aim.i === i) aimAt = { x, z: L.at.z - p.s, kind };
    };
    for (let i = a; i <= b; i++) one(i);
    for (const i of st.left.keys()) one(i); // (those one rode and left: they are where one left them, not where the herd would have them)
    for (const o of others) if (o.kind >= 0 && o.kind < LOOK.length) beast(o.kind, o.x, o.z, 0, -o.z, 0, 9000 + (o.beast | 0), true);
    this.bodies.forEach((mesh, k) => flush(mesh, nbody[k]));
    this.legs.forEach((mesh, k) => flush(mesh, nleg[k]));
    flush(this.dust, nd);
    // ---- the back one is heading for: a ring round it and an arrow over it — green when one would land on it, amber
    // when it is nearly within reach; in the air, a ring where one comes down
    let ng = 0, na = 0;
    if (aimAt && aim.d < 1.9 && !st.over) {
      const ok = aim.d < 1, K = KINDS[aimAt.kind], pulse = 1 + 0.08 * Math.sin(t * 9), col = ok ? [0.15, 1.7, 0.35] : [1.9, 1.05, 0.1];
      if (put(this.rings, ng, aimAt.x, L.floor + 0.04, aimAt.z, t * 1.5, 0, K.reach[1] * 1.15 * pulse, 1, K.reach[0] * 1.05 * pulse)) { this.rings.instanceColor.setXYZ(ng, ...col); ng++; }
      if (put(this.arrows, na, aimAt.x, L.floor + LOOK[aimAt.kind].seat + 1.5 + 0.22 * Math.sin(t * 7), aimAt.z, t * 3, 0, ok ? 1.25 : 0.9, ok ? 1.25 : 0.9, ok ? 1.25 : 0.9)) { this.arrows.instanceColor.setXYZ(na, ...col); na++; }
    }
    if (st.mode === 'air' && !st.over) {
      const down = st.s + st.v * (1 - st.air) * st.airT, x = L.at.x + middleAt(c, down) + st.l;
      if (put(this.rings, ng, x, L.floor + 0.05, L.at.z - down, 0, 0, 0.7, 1, 0.7)) { this.rings.instanceColor.setXYZ(ng, 1.6, 1.6, 1.6); ng++; }
    }
    flush(this.rings, ng); flush(this.arrows, na);
    // ---- the lasso: riding, its loop turns over one's head; in the air it flies ahead, to the back one comes down on
    let nl = 0;
    const me = this._rider;
    if (me && !st.over && t >= 0) {
      const hx = me.x + 0.3, hy = me.y + 1.2, hz = me.z;
      let lx, ly, lz, tilt = 0.22;
      if (st.mode === 'ride') { const a2 = t * 9; lx = me.x + Math.cos(a2) * 0.4; ly = me.y + 2.05 + 0.07 * Math.sin(a2 * 2); lz = me.z + Math.sin(a2) * 0.4; }
      else { const k = Math.min(1, st.air * 1.7), tx = aimAt ? aimAt.x : me.x, tz = aimAt ? aimAt.z : me.z - 7, ty = L.floor + (aimAt ? LOOK[aimAt.kind].seat + 0.35 : 1.2); lx = me.x + (tx - me.x) * k; lz = me.z + (tz - me.z) * k; ly = hy + (ty - hy) * k + Math.sin(k * Math.PI) * 1.3; tilt = 1.0 - 0.85 * k; }
      const wide = st.mode === 'ride' ? 1.15 : 1.3 + 1.5 * Math.min(1, st.air * 1.7);
      if (put(this.lasso, 0, lx, ly, lz, t * 9, tilt, wide, 1, wide)) nl = 1;
      const dx = lx - hx, dy = ly - hy, dz = lz - hz, len = Math.hypot(dx, dy, dz) || 1;
      put(this.rope, 0, hx, hy, hz, Math.atan2(dx, dz), Math.acos(clamp(dy / len, -1, 1)), 1, len, 1);
    }
    flush(this.lasso, nl); flush(this.rope, nl);
  }

  update() {
    const s = this.session;
    this.stage.visible = !!s;
    if (s) this._draw(s.state, s.others(), s.aim);
  }

  /**
   * A run is asked for: the player is put on the back of the first ox, at the mouth of the canyon, and waits there
   * with the herd until the next start leaves. `io`: { play, note, mates }. Returns the session — the driver of the
   * player (see src/extras/plug.js): step, camera, line, over (`score`: the metres ridden), ended, drop, close, auto.
   */
  open(player, io) {
    const L = HERD, start = this.nextStart(), events = [], input = { x: 0, jump: false }, back = this.gate;
    // (the stable one comes with: what one tamed on other rides, kept in the browser)
    let stable = 0; try { stable = parseInt(localStorage.getItem(KEPT), 10) || 0; } catch { /* no storage */ }
    const st = startRun(start.n, Math.max(0, (start.at - this.clock()) / 1000), stable & 4095), c = st.canyon;
    const hud = (this.hud ||= typeof document !== 'undefined' ? new Hud() : null);
    const S = { st, gone: false, last: 9, after: 0, acc: 0, cam: V(0, 0, 0), look: V(0, 0, 0), set: false, fov: 64, zone: 0, shake: 0, aim: {}, leapBy: -1 };
    // ---- one finger (or the button of the mouse): held, it is one's grip — its slide steers; let go, and one leaps
    const view = typeof document !== 'undefined' ? document.getElementById('view') : null, ptr = { id: -1, x0: 0, x: 0, down: false, let: false };
    const onDown = (e) => { if (ptr.down) return; ptr.id = e.pointerId; ptr.x0 = ptr.x = e.clientX; ptr.down = true; };
    // (a mouse the page holds says how far it moved, not where it is)
    const onMove = (e) => { if (e.pointerId === ptr.id) ptr.x = document.pointerLockElement ? ptr.x + (e.movementX || 0) : e.clientX; };
    const onUp = (e) => { if (e.pointerId !== ptr.id || !ptr.down) return; ptr.down = false; ptr.let = true; };
    view?.addEventListener('pointerdown', onDown);
    if (typeof window !== 'undefined') { window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); }
    const session = {
      game: this, over: false, ended: false, score: 0, line: '', start, riding: false, anim: ANIM.sit, state: st, auto: false, aim: null,
      // (what the others are told: still riding or out, how far, the kind of beast one is on — 0 in the air — and which)
      tell: () => [st.over ? 0 : 1, Math.floor(st.s), st.mode === 'ride' ? beastOf(c, st.on).kind + 1 : 0, st.mode === 'ride' ? st.on : -1],
      /** The riders who share this run, as their pages say them (for the picture). */
      others: () => (io.mates?.() || []).filter((o) => o.d?.[0]).map((o) => { const kind = (o.d[2] | 0) - 1; return { x: o.peer.x, y: o.peer.y, z: o.peer.z, kind, beast: o.d[3] | 0 }; }),
      step: (dt, pl, control) => {
        const inp = pl.input, real = (this.clock() - start.at) / 1000;
        if (!S.gone) {
          const wait = -real;
          if (Math.ceil(wait) !== S.last && wait > 0 && wait <= 3) { S.last = Math.ceil(wait); io.play('tick'); }
          if (wait <= 0) { S.gone = true; io.play('start'); hud?.zone(ZONES[0].name, 'the herd is off'); }
        }
        // (the time of the run is the clock everybody shares: all who left with one start ride the same herd)
        const due = st.over ? 0 : clamp(real - st.clock, 0, 0.25);
        if (session.auto) {
          S.acc += due;
          while (S.acc >= L.step && !st.over) { S.acc -= L.step; botInput(st, input); stepRun(st, L.step, input, events); }
        } else if (!st.over) {
          // (the finger let go asks for a leap — kept a moment, until the rules have heard it)
          if (ptr.let) { ptr.let = false; if (S.gone && st.mode === 'ride') S.leapBy = real + 0.25; }
          const slide = ptr.down ? clamp((ptr.x - ptr.x0) / 70, -1, 1) : 0;
          input.x = control ? clamp(inp.move.x + slide, -1, 1) : 0; input.jump = control && (!!inp.jump || inp.move.y > 0.6 || (S.leapBy > real && st.mode === 'ride'));
          stepRun(st, due, input, events);
        }
        this._lean = input.x;
        for (const e of events) this._tell(e, io, S);
        events.length = 0;
        if (st.over) {
          S.after += dt;
          if (!session.over) { session.over = true; session.score = Math.floor(st.s); }
          if (S.after > 2.6) session.ended = true;
        }
        // (a new stretch of canyon: its name, a moment)
        const zone = Math.floor(st.s / ZONE);
        if (zone !== S.zone && !st.over) { S.zone = zone; io.play('checkpoint', { volume: 0.5 }); hud?.zone(ZONES[zone % ZONES.length].name, `${zone * ZONE} m`); }
        session.aim = S.gone ? aimOf(st, S.aim) : null;
        S.shake = Math.max(0, S.shake - dt * 3.2);
        const kind = beastOf(c, st.on).kind, K = LOOK[kind], phase = (st.s / K.stride) * Math.PI * 2, riding = st.mode === 'ride';
        const x = L.at.x + middleAt(c, st.s) + st.l, bend = Math.atan2(middleAt(c, st.s + 2) - middleAt(c, st.s - 2), 4);
        pl.pos.set(x, L.floor + (riding ? K.seat + K.bob * Math.abs(Math.sin(phase)) : st.mode === 'air' ? LOOK[beastOf(c, Math.max(0, st.was)).kind].seat * (1 - st.air) + st.up + 0.3 * st.air : 0.1), L.at.z - st.s);
        pl.yaw = Math.PI - bend; pl.pitch = 0; pl.roll = 0;
        pl.speed = st.v; pl.grounded = riding;
        this._rider = this._rider || { x: 0, y: 0, z: 0 }; this._rider.x = pl.pos.x; this._rider.y = pl.pos.y; this._rider.z = pl.pos.z;
        session.anim = st.over ? ANIM.dead : riding ? ANIM.sit : ANIM.jump;
        const beast = beastOf(c, st.on), known = (st.tamed >> sortOf(beast)) & 1;
        hud?.show({ kind: riding ? kind : -1, rare: riding && !!beast.rare, mood: riding ? st.mood : 0, tame: riding && !known ? st.tame : -1, tamed: st.tamed, row: st.row, over: st.over || !S.gone });
        const ahead = io.mates?.().reduce((a, o) => (o.d?.[1] > (a?.d?.[1] ?? -1) ? o : a), null), far = Math.floor(st.s);
        const race = ahead ? (ahead.d[1] > far + 5 ? ` · ${ahead.peer.name} is ${ahead.d[1] - far} m ahead` : ahead.d[1] < far - 5 ? ` · you lead by ${far - ahead.d[1]} m` : ' · neck and neck') : '';
        session.line = st.over ? `${L.name} · ${far} m · ${WORDS[st.why] || 'over'}`
          : !S.gone ? `${L.name} · ${start.name} start in ${Math.max(1, Math.ceil(-real))}…`
            : `${far} m · ${riding ? `${STABLE[sortOf(beast)].name}${st.mood >= 1 ? ' — it bucks: leap!' : ''}` : 'in the air'} · stable ${bits(st.tamed)}/${STABLE.length}${this.best ? ` · best ${this.best} m` : ''}${race}`;
      },
      /** The camera: behind the rider and above, looking down the canyon to where it bends; wider as the herd runs faster. */
      camera: (cam, dt) => {
        // (further back and higher behind a bigger beast: a mammoth would fill the picture)
        const tall = cam.aspect < 1, k = S.set ? 1 - Math.exp(-Math.min(dt, 0.1) * 6) : 1, big = LOOK[beastOf(c, st.on).kind].seat - 1.78;
        S.big = (S.big ?? big) + (big - (S.big ?? big)) * Math.min(1, dt * 3);
        const behind = (tall ? 9.2 : 6.3) + S.big * 2.6, up = (tall ? 6.2 : 3.9) + S.big * 1.7;
        const sx = L.at.x + middleAt(c, st.s - behind) + st.l * 0.84, ahead = st.s + 16;
        S.set = true;
        S.cam.x += (sx - S.cam.x) * k; S.cam.y += (L.floor + up + (st.mode === 'air' ? st.up * 0.4 : 0) - S.cam.y) * k; S.cam.z = L.at.z - (st.s - behind);
        S.look.x += (L.at.x + middleAt(c, ahead) + st.l * 0.55 - S.look.x) * k; S.look.y = L.floor + 1.9; S.look.z = L.at.z - ahead;
        // (what one lands on, or runs into, is felt)
        const q = S.shake * S.shake;
        cam.position.set(S.cam.x + Math.sin(st.clock * 71) * 0.16 * q, S.cam.y + Math.sin(st.clock * 53) * 0.2 * q, S.cam.z); cam.up.set(Math.sin(this._lean || 0) * -0.035, 1, 0); cam.lookAt(S.look);
        S.fov += ((tall ? 82 : 63) + (st.v - 13) * 1.05 - S.fov) * k;
        return S.fov;
      },
      /** The run is over (or left): the player is put back before the arch, on the meadow. */
      drop: (pl) => { pl.driver = null; pl.riding = false; pl.pitch = 0; pl.roll = 0; pl.teleport(back.x, back.z, back.yaw + Math.PI, back.y); session.close(); },
      close: () => {
        view?.removeEventListener('pointerdown', onDown);
        if (typeof window !== 'undefined') { window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); }
        if (this.session === session) { this.session = null; this.stage.visible = false; this._rider = null; hud?.close(); }
      },
    };
    this.session = session;
    hud?.open();
    session.step(0, player, false);
    this.stage.visible = true;
    this._draw(st, [], null);
    return session;
  }

  _tell(e, io, S) {
    if (e.type === 'leap') io.play('jump', { volume: 0.5 });
    else if (e.type === 'thrown') { io.play('whack', { volume: 0.6 }); S.shake = 0.8; io.note('Thrown! Steer for a back to land on.', 2200); }
    else if (e.type === 'bucks') { io.play('bell', { volume: 0.6 }); if (!S.bucked) { S.bucked = true; io.note('It has had enough of you and bucks: leap onto another before it throws you.', 3600); } }
    else if (e.type === 'mount') {
      io.play('land', { volume: 0.55 }); S.shake = Math.max(S.shake, 0.55);
      if (e.rare && e.wild) { io.play('coin', { volume: 0.6 }); io.note('A gilded one — they are rare. Stay on it until its heart fills, and it is yours.', 3600); }
      else if (e.fresh) { io.play('score', { volume: 0.5 }); const K = KINDS.find((q) => q.id === e.kind); if (K) io.note(`${cap(K.name)}: ${K.trait}.`, 3200); } else if (e.row >= 3 && e.row % 3 === 0) io.play('cheer', { volume: 0.35 });
    }
    else if (e.type === 'tamed') {
      // (it joins the stable: kept in the browser, and shown — next time it bears one longer)
      const all = S.st.tamed;
      try { const had = parseInt(localStorage.getItem(KEPT), 10) || 0; localStorage.setItem(KEPT, String((had | all) & 4095)); } catch { /* no storage: it is tamed for this ride */ }
      io.play('cheer', { volume: 0.45 }); io.play('score', { volume: 0.5 });
      this.hud?.zone(`Tamed: ${cap(STABLE[e.sort].name)}`, `${bits(all)} of ${STABLE.length} in your stable`);
    }
    else if (e.type === 'scrape') { io.play('hit', { volume: 0.35 }); S.shake = Math.max(S.shake, 0.5); }
    else if (e.type === 'smash') { io.play('whack', { volume: 0.8 }); S.shake = 1; }
    else if (e.type === 'out') { io.play('whack'); io.play('fail'); S.shake = 1; io.note(`${WORDS[e.why] || 'Out'}! ${e.s} m down the canyon.`, 3400); }
  }
}
