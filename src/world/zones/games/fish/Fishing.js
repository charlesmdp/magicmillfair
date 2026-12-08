// Fishing: what is seen of it, and how a cast is played. The rules are in rules.js, what there is to catch in
// species.js; here are the rod in the robot's hand, the line, the float on the water, what comes out of it — a free
// model, read when it is first caught and never before — and the session that holds the player by the water: a float
// thrown where one looks, a wait, a bite to strike at, a fight on the line, and the catch held up for all to see.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Parts } from '../../../props/MeshBuilder.js';
import { surfaceMaterial } from '../../../../render/SurfaceMaterial.js';
import { ANIM } from '../../../../player/Character.js';
import { assetUrl } from '../../../../core/Assets.js';
import { ACID } from '../../../layout/layout.js';
import { FISH, cast, startFight, stepFight, botHold, sizeWord } from './rules.js';
import { SPECIES, RODS } from './species.js';

const LINE = 14; // the line is drawn in so many straight pieces
const SHOWN = [0.24, 6.5]; // m: nothing is held up smaller than this (a tetra would not be seen), nor longer (a whale is)
const HOLD = 9; // s: a catch is held up so long, unless one casts again sooner…
const LOOK = 1.6; // s: …but never before that: the hand that was reeling is still on the key, and a catch is there to be looked at
const kept = new Map(); // a model, read once: what was asked for → the promise of { scene, clips, long }

/**
 * A free model, read as it was made and dressed in the game's own material: each part in the flat colour of its
 * material (they have no pictures), all of it one material, so that a coat — gold, the green of the atom — is one
 * number. → { scene, clips, long (its longest side, m), axis (which side that is: 'x' | 'z') }.
 */
function read(file) {
  if (!kept.has(file)) kept.set(file, new GLTFLoader().loadAsync(assetUrl(`fish/${file}.glb`)).then((gltf) => {
    const scene = gltf.scene;
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry, n = g.attributes.position.count, col = new Float32Array(n * 4), mats = Array.isArray(o.material) ? o.material : [o.material], names = new Array(n).fill('');
      const paint = (from, count, m) => { for (let i = from; i < from + count; i++) { const v = g.index ? g.index.getX(i) : i; col[v * 4] = m.color.r; col[v * 4 + 1] = m.color.g; col[v * 4 + 2] = m.color.b; col[v * 4 + 3] = 1; names[v] = m.name || ''; } };
      if (g.groups.length) for (const gr of g.groups) paint(gr.start, gr.count, mats[gr.materialIndex] || mats[0]); else paint(0, g.index ? g.index.count : n, mats[0]);
      g.setAttribute('color', new THREE.BufferAttribute(col, 4));
      g.clearGroups();
      // (which points wear the coat that may be changed: the main one — the others are its eyes, its belly, its fins)
      // (kept on the geometry, which the copies of the model share — what hangs on the object itself is copied as text)
      g.userData.coat = names.map((name) => (/main|top|green$|^material$|grey|^worm$/i.test(name) ? 1 : 0));
      g.userData.plain = col.slice();
      o.frustumCulled = false;
    });
    const { box } = measure(scene), size = box.getSize(new THREE.Vector3());
    return { scene, clips: gltf.animations || [], long: Math.max(size.x, size.y, size.z), size, centre: box.getCenter(new THREE.Vector3()) };
  }));
  return kept.get(file);
}

/**
 * How big something drawn is, as it stands: every point of it where its bones put it. → { box, lost (the share of
 * its points that are nowhere — a bone the file left without a size —: left out) }.
 */
export function measure(root) {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  let n = 0, lost = 0;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (o.isSkinnedMesh) o.applyBoneTransform(i, v); v.applyMatrix4(o.matrixWorld); n++; if (Number.isFinite(v.x + v.y + v.z)) box.expandByPoint(v); else lost++; }
  });
  return { box, lost: n ? lost / n : 1 };
}

/** One of a model, to be shown: a copy that shares nothing that moves with the others. `tint`: species.js; `coat`: '' | 'gold' | 'atomic'. */
async function make(file, tint, coat) {
  const src = await read(file);
  const scene = cloneSkinned(src.scene), glow = coat === 'atomic' ? 0.55 : tint?.glow || 0;
  const mat = surfaceMaterial({ rough: coat === 'gold' ? 0.28 : 0.5, spec: coat === 'gold' ? 0.9 : 0.35, name: 'catch', emissive: coat === 'atomic' ? [0.12 * glow, 0.9 * glow, 0.18 * glow] : tint?.glow ? tint.paint.map((v) => v * glow * 0.55) : [0, 0, 0] });
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material = mat;
    if (!tint && !coat) return;
    // (another coat: its own copy of the colours — the main coat turned, or all of it gilded, or all of it gone green)
    const col = o.geometry.userData.plain.slice(), main = o.geometry.userData.coat, g = (o.geometry = o.geometry.clone());
    g.userData = { own: true };
    for (let i = 0; i < main.length; i++) {
      const p = i * 4, l = 0.3 * col[p] + 0.59 * col[p + 1] + 0.11 * col[p + 2];
      if (coat === 'gold') { const k = 0.35 + 1.6 * Math.sqrt(l); col[p] = 0.95 * k; col[p + 1] = 0.66 * k; col[p + 2] = 0.12 * k; }
      else if (coat === 'atomic') { const k = 0.3 + 1.5 * Math.sqrt(l); col[p] = 0.22 * k; col[p + 1] = 0.95 * k; col[p + 2] = 0.2 * k; }
      else if (main[i]) { col[p] = tint.paint[0]; col[p + 1] = tint.paint[1]; col[p + 2] = tint.paint[2]; }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  });
  const mixer = src.clips.length ? new THREE.AnimationMixer(scene) : null;
  return { scene, mixer, clips: src.clips, long: src.long, size: src.size, centre: src.centre };
}

export class Fishing {
  constructor(world) {
    this.world = world;
    this.group = new THREE.Group();
    this.group.name = 'fishing';
    this.shown = new Set(); // what is drawn of somebody who fishes — oneself, the others: { rod, line, float, catch… }
  }

  build() {
    // the float: red over white, a stalk — made once, drawn for whoever fishes
    const parts = new Parts(), paint = parts.get('paint');
    paint.tint(1.6, 0.12, 0.08, 1).lathe([[0.001, 0.13], [0.05, 0.11], [0.075, 0.05], [0.075, 0]], 10);
    paint.tint(1.5, 1.45, 1.3, 1).lathe([[0.075, 0], [0.07, -0.05], [0.03, -0.1], [0.001, -0.12]], 10);
    paint.tint(0.2, 0.2, 0.22, 1).cylinder(0, 0.12, 0, 0.008, 0.008, 0.14, 5);
    this.floatMesh = parts.toMeshes(this.world.materials, { name: 'fishing-float' }).children[0];
    this.lineMaterial = new THREE.LineBasicMaterial({ color: 0xf4f1e6, transparent: true, opacity: 0.75, toneMapped: false });
    this.world.scene.add(this.group);
    return this;
  }

  /**
   * Where a float thrown from (x, y, z) the way `yaw` looks would land: { x, z, y (the water there), water (which of
   * WATERS), d } — or null where there is no water to fish in ahead (or one stands in it).
   */
  spot(x, y, z, yaw) {
    const data = this.world.data, fx = Math.sin(yaw), fz = Math.cos(yaw);
    // (the pool of acid is not on the map of the water: it is a round of its own, at its own height)
    const acid = (px, pz) => Math.hypot(px - ACID.x, pz - ACID.z) < ACID.r - 0.4 && Number.isFinite(data.meta.acid?.y);
    const levelAt = (px, pz) => (acid(px, pz) ? data.meta.acid.y : data.waterAt(px, pz));
    { const here = levelAt(x, z); if (here > -500 && here - data.heightAt(x, z) > 0.3 && y < here + 0.25) return null; } // (one stands in the water: on a deck over it, one does not)
    let best = null;
    // (the farthest water within reach that is deep enough, and not above one's feet; the nearer the better past 9 m)
    for (let d = FISH.reach[0]; d <= FISH.reach[1]; d += 0.5) {
      const px = x + fx * d, pz = z + fz * d, level = levelAt(px, pz);
      if (level < -500 || level - data.heightAt(px, pz) < FISH.depth || level > y + 0.6 || y - level > 14) continue;
      if (this.world.collision.groundAt(px, pz, 1e4) > level + 0.05) continue; // (something stands over the water there: a deck, a stone)
      if (!best || d <= 9) best = { x: px, z: pz, y: level, d };
    }
    if (!best) return null;
    const depth = best.y - data.heightAt(best.x, best.z);
    best.water = acid(best.x, best.z) ? 'acid' : best.y > 0.6 ? 'fresh' : depth >= 3.2 ? 'deep' : 'shore';
    return best;
  }

  /** What is drawn of somebody who fishes, standing at `root` (a robot's own group): its rod, its line, its float. */
  gear(root, rod = 0) {
    const g = { root, rod: null, level: -1, tip: new THREE.Vector3(), float: this.floatMesh.clone(), line: null, at: new THREE.Vector3(), dip: 0, catch: null, gone: false };
    const pos = new Float32Array((LINE + 1) * 3);
    g.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3)), this.lineMaterial);
    g.line.frustumCulled = false; g.float.frustumCulled = false; g.float.matrixAutoUpdate = true;
    g.float.visible = g.line.visible = false;
    this.group.add(g.line, g.float);
    this.shown.add(g);
    this.setRod(g, rod);
    return g;
  }

  /** The rod `g` holds: 0 to 4 (RODS). Read the first time it is held. */
  setRod(g, level) {
    if (g.level === level) return;
    g.level = level;
    make(RODS[level][1], null, '').then((m) => {
      if (g.gone || g.level !== level) return;
      if (g.rod) g.rod.removeFromParent();
      // (the rods are a few centimetres as they were made: drawn 1.9 m long, the butt in the right hand, the tip up and out)
      const hold = new THREE.Group(), k = 1.9 / m.long;
      m.scene.scale.setScalar(k);
      m.scene.position.copy(m.centre).multiplyScalar(-k);
      const along = m.size.x >= m.size.y && m.size.x >= m.size.z ? 'x' : m.size.y >= m.size.z ? 'y' : 'z';
      const turn = new THREE.Group(); // (its length along z, whichever way it was made)
      if (along === 'x') turn.rotation.y = -Math.PI / 2; else if (along === 'y') turn.rotation.x = Math.PI / 2;
      turn.add(m.scene); turn.position.z = 0.8;
      hold.add(turn);
      hold.position.set(-0.26, 0.98, 0.18); hold.rotation.set(-0.62, 0.1, 0);
      g.root.add(hold);
      g.rod = hold;
    }).catch((err) => console.error('[fish]', err));
  }

  /** Where the tip of the rod of `g` is, in the world (it is where the line begins). */
  _tip(g) {
    g.root.updateMatrixWorld(true);
    return g.tip.set(-0.26, 0.98 + Math.sin(0.62) * 1.75, 0.18 + Math.cos(0.62) * 1.75).applyMatrix4(g.root.matrixWorld);
  }

  /** Puts the float of `g` on the water at (x, y, z), `dip` under it (m), and draws its line, slack by `sag`. */
  place(g, x, y, z, dip = 0, sag = 0.5) {
    g.float.visible = g.line.visible = true;
    g.at.set(x, y - dip, z);
    g.float.position.copy(g.at);
    const a = this._tip(g), p = g.line.geometry.attributes.position;
    for (let i = 0; i <= LINE; i++) { const t = i / LINE, s = sag * 4 * t * (1 - t); p.setXYZ(i, a.x + (g.at.x - a.x) * t, a.y + (g.at.y + 0.2 - a.y) * t - s, a.z + (g.at.z - a.z) * t); }
    p.needsUpdate = true;
  }

  /** Reels the float of `g` in: nothing of its line is drawn any more. */
  stow(g) { g.float.visible = g.line.visible = false; }

  /** Holds a catch up over `g`: the model of species `n`, `cm` long, in coat `coat` — read now if it never was. */
  hold(g, n, cm, coat = '') {
    this.drop(g);
    const s = SPECIES[n], want = (g.wanted = { n, cm, coat });
    make(s.model, s.tint, coat).then((m) => {
      if (g.gone || g.wanted !== want) return;
      const long = Math.min(SHOWN[1], Math.max(SHOWN[0], cm / 100)), k = long / m.long, spin = new THREE.Group();
      m.scene.scale.setScalar(k);
      m.scene.position.copy(m.centre).multiplyScalar(-k);
      // (a fish is held with its length across the robot's shoulders and its back up, whichever way it was made — its
      // longest side goes across, the next one up; a thing is held as it stands)
      const turn = new THREE.Group(), axes = ['x', 'y', 'z'].sort((a, b) => m.size[b] - m.size[a]);
      if (s.kind !== 'thing') {
        const e = axes.map((a) => new THREE.Vector3(a === 'x' ? 1 : 0, a === 'y' ? 1 : 0, a === 'z' ? 1 : 0)), B = new THREE.Matrix4().makeBasis(e[0], e[1], e[2]);
        if (B.determinant() < 0) B.makeBasis(e[0], e[1], e[2].negate());
        turn.quaternion.setFromRotationMatrix(B.transpose());
      }
      turn.add(m.scene);
      spin.add(turn);
      const tall = (s.kind === 'thing' ? m.size.y : Math.max(m.size[axes[1]], 0.25 * m.long)) * k;
      spin.position.set(0, 2.25 + tall / 2, 0.15);
      g.root.add(spin);
      // (out of the water it flaps — or swims on in the air, for those that only know how to swim)
      const clip = m.clips.find((c) => /Out_Of_Water/.test(c.name)) || m.clips.find((c) => /Swim|Idle|Dance/.test(c.name));
      if (clip && m.mixer) m.mixer.clipAction(clip).play();
      g.catch = { spin, mixer: m.mixer, t: 0, thing: s.kind === 'thing' };
    }).catch((err) => console.error('[fish]', err));
  }

  /** Lets go of what `g` holds up. */
  drop(g) {
    g.wanted = null;
    if (!g.catch) return;
    g.catch.spin.removeFromParent();
    g.catch.spin.traverse((o) => { if (o.isMesh && o.geometry.userData?.own) o.geometry.dispose(); });
    g.catch = null;
  }

  /** Nothing of `g` is drawn any more. */
  remove(g) {
    g.gone = true;
    this.drop(g);
    if (g.rod) g.rod.removeFromParent();
    g.line.removeFromParent(); g.line.geometry.dispose();
    g.float.removeFromParent();
    this.shown.delete(g);
  }

  /** Every frame: what is held up turns slowly and moves as it lives. */
  update(dt) {
    for (const g of this.shown) {
      const c = g.catch;
      if (!c) continue;
      c.t += dt;
      c.mixer?.update(dt);
      c.spin.rotation.y = c.thing ? c.t * 0.9 : Math.sin(c.t * 0.7) * 0.25;
      c.spin.scale.setScalar(Math.min(1, 0.2 + c.t * 3.2)); // (it pops out of the water)
    }
  }

  /**
   * A stay by the water: the player's driver while it lasts (see PlayerController.driver).
   *   io: { play(name, options), note(text, ms), splash(x, y, z, strength), seed() → a whole number for the next cast,
   *         rod() → which rod one holds (0 to 4), caught(hook) (a catch is landed: it is kept, told, shown),
   *         say(state, hook) (the others are told: 1 waiting, 2 fighting, 3 holding a catch up, 0 gone) }
   * The session: step(dt, player, control), state ('cast' | 'wait' | 'bite' | 'fight' | 'show'), nibble (the float
   * twitches: not a bite), ready (the catch has been looked at: a press casts again), fight (the state of the
   * fight, for who draws its bar), hook, held (set by who reads the keys: the line is being reeled in), strike() (the
   * float is under: now!), ended, drop(player), auto (true: a bot holds the line), line (what the HUD says).
   */
  open(player, io, spot, me) {
    const gear = this.gear(me.root, io.rod()), data = this.world.data;
    let t = 0, state = 'cast', hook = null, fight = null, shown = 0, leave = 0, flown = 0, twitch = 0, told = 0;
    const yaw = Math.atan2(spot.x - player.pos.x, spot.z - player.pos.z);
    const throwIn = () => { hook = cast(io.seed(), spot.water, io.rod()); t = 0; state = 'cast'; flown = 0; this.setRod(gear, io.rod()); io.play('jump', { volume: 0.25 }); };
    const session = {
      state, fight: null, hook: null, held: false, auto: false, still: false, ended: false, riding: false, anim: ANIM.idle, spot, line: '', won: 0, lost: 0, nibble: false, ready: false,
      strike: () => {
        if (state === 'bite') { state = 'fight'; fight = startFight(hook); io.play('pick'); return true; }
        // (too soon — on a twitch of the float: whatever was nosing at the hook is gone, and one waits again)
        if (state === 'wait' && twitch > 0) { twitch = 0; io.play('miss'); io.note('Too soon! It is gone.', 1800); hook = cast(io.seed(), spot.water, io.rod()); t = 0; return false; }
        if (state === 'show') { if (t < LOOK) return false; this.drop(gear); throwIn(); return false; }
        return false;
      },
      step: (dt, pl, control) => {
        pl.vel.set(0, 0, 0);
        pl.yaw = yaw;
        if (session.still) return; // (held as it is: for who takes its picture)
        const inp = pl.input, moved = control && Math.hypot(inp.move.x, inp.move.y) > 0.6;
        // (the stick held for a moment: one walks away from the water)
        leave = moved && state !== 'fight' ? leave + dt : 0;
        if (leave > 0.3 || pl.dead) { session.ended = true; return; }
        const hold = session.auto ? (fight ? botHold(fight) : false) : session.held || (control && inp.keys.has('Space'));
        if (control && inp.jump && !session.auto) session.strike();
        t += dt;
        const level = spot.y, bob = Math.sin(t * 2.3) * 0.02;
        if (state === 'cast') {
          // the float flies out in an arc from the tip of the rod, and lands
          flown = Math.min(1, flown + dt / 0.65);
          const a = this._tip(gear), k = flown, x = a.x + (spot.x - a.x) * k, z = a.z + (spot.z - a.z) * k, y = a.y + (level - a.y) * k + 2.2 * 4 * k * (1 - k);
          this.place(gear, x, y, z, 0, 0.1);
          if (flown >= 1) { state = 'wait'; t = 0; io.play('splash', { volume: 0.3 }); io.splash(spot.x, level, spot.z, 0.5); }
        } else if (state === 'wait') {
          // it floats; a nibble twitches it; the bite pulls it under
          if (twitch > 0) twitch -= dt;
          for (const at of hook.nibbles) if (t >= at && t - dt < at) { twitch = 0.45; io.play('tick', { volume: 0.5 }); io.splash(spot.x, level, spot.z, 0.2); }
          this.place(gear, spot.x, level + bob, spot.z, twitch > 0 ? 0.05 * Math.sin((0.45 - twitch) * 28) ** 2 : 0, 0.55);
          if (t >= hook.wait) { state = 'bite'; t = 0; io.play('bell'); io.splash(spot.x, level, spot.z, 0.9); if (session.auto) session.strike(); }
        } else if (state === 'bite') {
          this.place(gear, spot.x, level, spot.z, 0.2 + 0.03 * Math.sin(t * 30), 0.15);
          if (t > FISH.strike) { state = 'wait'; io.play('miss'); io.note('Too late — it got away.', 1800); session.lost++; hook = cast(io.seed(), spot.water, io.rod()); t = 0; }
        } else if (state === 'fight') {
          stepFight(fight, dt, hold);
          // (the float runs about as the fight goes: nearer as the line comes in)
          const out = 1 - 0.45 * fight.line, side = (fight.fish - 0.5) * 2.4, px = player.pos.x + (spot.x - player.pos.x) * out + Math.cos(yaw) * side, pz = player.pos.z + (spot.z - player.pos.z) * out - Math.sin(yaw) * side;
          const lv = level; // (the water it was thrown into: a pond is one height, and so is the sea)
          this.place(gear, px, lv, pz, 0.12 + 0.05 * Math.sin(t * 17), fight.inside ? 0.05 : 0.4);
          if ((flown += dt) > 0.45) { flown = 0; io.splash(px, lv, pz, 0.35 + 0.5 * fight.s.pull); if (hold) io.play('tick', { volume: 0.18 }); }
          if (fight.won) {
            state = 'show'; t = 0; shown = HOLD; session.won++;
            this.stow(gear);
            this.hold(gear, hook.catch.n, hook.catch.cm, hook.catch.coat);
            io.splash(px, lv, pz, 1.4);
            io.caught(hook);
          } else if (fight.lost) { state = 'wait'; session.lost++; io.play('fail', { volume: 0.5 }); io.note('It got away!', 1800); hook = cast(io.seed(), spot.water, io.rod()); t = 0; }
        } else if (state === 'show') {
          shown -= dt;
          if (shown <= 0 || session.auto) { this.drop(gear); throwIn(); }
        }
        // (the others are told what one is at, twice a second)
        if ((told -= dt) <= 0) { told = 0.45; io.say(state === 'show' ? 3 : state === 'fight' ? 2 : 1, hook, gear.at); }
        session.state = state; session.fight = state === 'fight' ? fight : null; session.hook = hook;
        session.nibble = state === 'wait' && twitch > 0; session.ready = state === 'show' && t >= LOOK; // (for who says what to do: a twitch is on; the catch may be put away)
        session.anim = ANIM.idle;
      },
      camera: () => null,
      drop: (pl) => { pl.driver = null; this.remove(gear); io.say(0, hook, gear.at); },
      big: () => (hook ? sizeWord(SPECIES[hook.catch.n], hook.catch.cm) : ''),
    };
    throwIn();
    return session;
  }
}
