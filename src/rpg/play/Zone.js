// The lands of the machines as the page has them (../core/zone.js makes a land from its seed): the rifts of the
// Oasis — one a land, in a row —, each land drawn and given to the world to walk on the way the fair's own extras
// give theirs — an area one may be in, a floor, obstacles (world/Collision.js) —, and the way through: standing in a
// rift, the picture goes dark and the robot is elsewhere. The lands lie far from the island, out over the sea, and
// far from one another: nothing of the fair is there, and nothing of a land shows from anywhere else. A land is
// made the first time one goes to it, and drawn only while one is on it.
import * as THREE from 'three';
import { makeMaterial, G, GLSL_COMMON, GLSL_SHADOW, GLSL_LIGHTING, GLSL_SURFACE } from '../../render/globals.js';
import { LAYER } from '../../render/Shadows.js';
import { Polygon } from '../../world/Areas.js';
import { makeZone, landOf } from '../core/zone.js';
import { loadProp } from './Props.js';

const VERT = /* glsl */ `
${GLSL_COMMON}
out vec3 vCol;
out vec3 vWp;
out vec3 vN;
#ifdef FACADE
in vec4 iWall; // its colour — and whether it has windows (a building) or none (a wall of a place)
out float vPanes;
#endif
void main() {
  vec4 p = vec4(position, 1.0);
  vN = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  vN = mat3(instanceMatrix) * normal;
  #endif
  vec4 wp = modelMatrix * p;
  vWp = wp.xyz;
  #ifdef FACADE
  vN = normal; // (a box, only stretched: its faces look where they looked)
  vCol = iWall.rgb;
  vPanes = iWall.a;
  #else
  vCol = color;
  #endif
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
// (FACETS: what is of stone is cut in facets — its light is worked out from the face itself. VEINS: the ground
// itself, where the corruption shows. LEAVES: what stands on it — a leaf is lit from both its sides. FACADE: a
// building — its windows are drawn on its walls, floor above floor; a few are lit, of the corruption's light)
const FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_SHADOW}
${GLSL_LIGHTING}
${GLSL_SURFACE}
uniform sampler2D uNoiseTex;
uniform vec3 uVein;
in vec3 vCol;
in vec3 vWp;
in vec3 vN;
#ifdef FACADE
in float vPanes;
#endif
void main() {
  #ifdef FACETS
  vec3 N = normalize(cross(dFdx(vWp), dFdy(vWp)));
  #else
  vec3 N = normalize(vN);
  #endif
  #ifdef LEAVES
  if (!gl_FrontFacing) N = -N;
  #endif
  // (the grain of the ground: the world's own noise, at two sizes)
  float coarse = texture(uNoiseTex, vWp.xz * 0.043).r, fine = texture(uNoiseTex, vWp.xz * 0.37).b;
  Surface s;
  #ifdef LEAVES
  s.albedo = vCol * (0.9 + 0.2 * coarse);
  #else
  s.albedo = vCol * (0.84 + 0.3 * coarse) * (0.92 + 0.16 * fine);
  #endif
  #ifdef FACADE
  // (a window a bay and a floor, each its own: dark glass, or broken — black —, or lit; none on the ground floor's
  // foot nor on the roof)
  float lit = 0.0;
  if (abs(N.y) < 0.5) {
    vec2 g = vec2((abs(N.x) > 0.5 ? vWp.z : vWp.x) / 2.5, vWp.y / 3.2), f = fract(g);
    float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.3, f.y) * step(f.y, 0.8) * step(0.5, vPanes), h = hash12(floor(g) + floor(vWp.xz * 0.11) * 7.0);
    s.albedo = mix(s.albedo * (0.85 + 0.3 * step(f.y, 0.08)), vec3(0.025, 0.03, 0.045) * step(0.22, h), pane);
    lit = pane * step(0.9, h);
  } else s.albedo *= 0.7;
  #endif
  s.N = N; s.Ng = N; s.rough = 0.95; s.ao = 1.0; s.spec = 0.0; s.sss = 0.0;
  vec3 c = shadeSurface(s, vWp, normalize(cameraPosition - vWp), sunShadow(vWp, N));
  #ifdef FACADE
  c = mix(c, uVein * (1.1 + 0.3 * sin(uTime * 0.9 + vWp.x * 0.7 + vWp.y)), lit);
  #endif
  #ifdef VEINS
  // the corruption in the ground: thin veins of its light, here and there, that breathe
  // (on the flat only: the mountains are bare)
  float v = texture(uNoiseTex, vWp.xz * 0.011).g, here = smoothstep(0.5, 0.64, texture(uNoiseTex, vWp.xz * 0.0037 + 0.31).r) * smoothstep(0.9, 0.97, N.y);
  float vein = smoothstep(0.014, 0.0, abs(v - 0.5)) * here;
  c = mix(c, uVein * (1.5 + 0.5 * sin(uTime * 1.7 + v * 60.0)), vein);
  #endif
  gl_FragColor = vec4(outputColor(applyFog(c, vWp, cameraPosition)), 1.0);
}
`;
// A rift: a ring of the corruption's light standing on the ground, and what turns in it.
const GATE_VERT = /* glsl */ `
out vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const GATE_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform sampler2D uNoiseTex;
uniform vec3 uVein;
in vec2 vUv;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p), a = atan(p.y, p.x);
  float swirl = texture(uNoiseTex, vec2(a / 6.2832 + uTime * 0.07 + r * 0.35, r * 0.9 - uTime * 0.19)).r;
  float ring = smoothstep(0.1, 0.0, abs(r - 0.9)) * 1.6, inside = smoothstep(0.92, 0.5, r) * (0.25 + 0.95 * swirl * swirl);
  float alpha = clamp(ring + inside, 0.0, 1.0);
  if (alpha < 0.02) discard;
  vec3 c = mix(uVein, vec3(0.75, 0.92, 1.0), swirl * swirl * (1.0 - r)) * (1.2 + ring);
  gl_FragColor = vec4(outputColor(c) * alpha, alpha * 0.85);
}
`;

// A beam of light over what is still to be found: seen from afar, gone once it is opened.
const BEAM_VERT = /* glsl */ `
out float vUp;
void main() { vUp = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const BEAM_FRAG = /* glsl */ `
${GLSL_COMMON}
${GLSL_LIGHTING}
uniform vec3 uTint;
in float vUp;
void main() {
  float a = (1.0 - vUp) * (1.0 - vUp) * (0.5 + 0.1 * sin(uTime * 2.3)) * smoothstep(0.0, 0.05, vUp);
  gl_FragColor = vec4(outputColor(uTint * 1.7) * a, a * 0.45);
}
`;
const NEAR = 46; // m: nearer than this a tree casts its shadow (where the computer draws those)
const FAR = { trees: 270, decor: 95 }; // m: further away what stands on a land is not drawn (it shrinks to nothing over the last steps) — unless its table says (`look.far`)
// What dresses the places of a land (zone.dress, by its `kind` — and `v`, where a kind has several sorts): free models
// too, the same on every land and in their own colours, but for what `paint` says: the machines' violet on the flag
// of their towers and in the crystals of the corruption, a screen that is lit, a fire that burns, a tent one sees.
const VIOLET = [0.62, 0.14, 1.1];
const DRESS = {
  tower: [{ file: 'tower.glb', tall: 9, paint: { Tower: [0.15, 0.13, 0.17], Tower_Dark: [0.09, 0.08, 0.11], Flag: VIOLET } }],
  console: [{ file: 'console.glb', tall: 2.5, paint: { Screen: [0.3, 1.2, 1.3] } }],
  cooler: [{ file: 'cooler.glb', tall: 1.7 }],
  lamp: [{ file: 'street-light.glb', tall: 5 }],
  crystal: [{ file: 'crystal-a.glb', tall: 1.3, paint: { Purple: VIOLET } }, { file: 'crystal-b.glb', tall: 0.8, paint: { Cyan: VIOLET } }],
  fire: [{ file: 'bonfire.glb', tall: 1.5, paint: { Fire: [2.4, 0.9, 0.15] } }],
  tent: [{ file: 'tent.glb', tall: 3.1, paint: { Green: [0.85, 0.4, 0.1], LightGreen: [0.95, 0.72, 0.3] } }],
  tank: [{ file: 'tank.glb', tall: 1.3 }],
  radio: [{ file: 'radio.glb', tall: 0.7 }],
};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _d = new THREE.Vector3(), _c = new THREE.Color();
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let disc = null;
/** A rift, standing at a place: a disc of that light, facing along the way one comes (east and west). */
function riftMesh(at, vein) {
  disc ||= new THREE.PlaneGeometry(4.6, 4.6);
  const light = makeMaterial({ uniforms: { uVein: { value: new THREE.Color(...vein) } }, vertexShader: GATE_VERT, fragmentShader: GATE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  light.name = 'rpg-gate';
  const m = new THREE.Mesh(disc, light);
  m.position.set(at.x, at.y + 2.35, at.z);
  m.rotation.y = Math.PI / 2;
  m.name = 'rpg-gate'; m.renderOrder = 6;
  return m;
}

/** A cage: bars in a ring, a hoop at their foot and one at their top — dark metal. One geometry, made once. */
let cage = null;
function cageGeometry() {
  if (cage) return cage;
  const pos = [], nor = [], col = [], index = [], dark = [0.11, 0.11, 0.14];
  const add = (g, m) => {
    g.applyMatrix4(m);
    const P = g.attributes.position, Nn = g.attributes.normal, at = pos.length / 3;
    for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); col.push(dark[0], dark[1], dark[2]); }
    for (let i = 0; i < g.index.count; i++) index.push(at + g.index.getX(i));
  };
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2; add(new THREE.CylinderGeometry(0.045, 0.045, 2.1, 5), _m.makeTranslation(Math.cos(a) * 0.95, 1.05, Math.sin(a) * 0.95)); }
  for (const y of [0.06, 2.1]) add(new THREE.TorusGeometry(0.95, 0.06, 5, 20), _m.makeRotationX(Math.PI / 2).setPosition(0, y, 0));
  cage = new THREE.BufferGeometry();
  cage.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  cage.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  cage.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  cage.setIndex(index);
  return cage;
}

/**
 * The rifts of the Oasis: one for each land, in a row, each of its land's light, its land's name over it — and what
 * it is, or what seals it: a rift opens to who holds the cores it asks for (the Guardians' of other lands).
 */
export class Rifts {
  /** @param lands [{ key, name, says, needs: [core, …], asks: its cores by their names, vein: [r, g, b], gate: { x, z } }] @param layer where the RPG puts what it shows over the picture */
  constructor(app, lands, layer) {
    this.app = app;
    const col = app.world.collision;
    this.list = lands.map((L) => {
      const at = { x: L.gate.x, y: col.groundAt(L.gate.x, L.gate.z, 1e4), z: L.gate.z }, mesh = riftMesh(at, L.vein), label = document.createElement('div');
      app.engine.scene.add(mesh);
      label.className = 'rpg-rift';
      label.style.setProperty('--vein', `rgb(${L.vein.map((v) => Math.round(Math.min(1, v) * 255)).join(' ')})`);
      const name = document.createElement('b'), level = document.createElement('span');
      name.textContent = L.name;
      label.append(name, level);
      layer.append(label);
      return { key: L.key, name: L.name, says: L.says || '', needs: L.needs || [], asks: L.asks || '', at, mesh, label, line: level, shown: false, sealed: null, light: mesh.material.uniforms.uVein.value, own: new THREE.Color(...L.vein) };
    });
  }
  /** The rift of a land. */
  of(key) { return this.list.find((r) => r.key === key); }
  /** The rift within `r` m of a place (the robot's feet), or null. */
  near(p, r) { for (const g of this.list) if (Math.hypot(g.at.x - p.x, g.at.z - p.z) < r && Math.abs(p.y - g.at.y) < 3) return g; return null; }
  /** Is the rift of a land sealed for who holds those cores? */
  sealed(key, cores) { const g = this.of(key); return !!g && g.needs.some((c) => !cores.includes(c)); }
  /**
   * Once a frame: the names over the rifts that are near and in the picture (`on`: the robot is in the Oasis), and
   * each rift open or sealed for who holds `cores`: a sealed one is small and grey, and says what opens it.
   */
  update(on, cores = []) {
    const { engine, player } = this.app, cam = engine.camera, w = engine.width, h = engine.height, p = player.pos;
    for (const g of this.list) {
      const sealed = g.needs.some((c) => !cores.includes(c));
      if (sealed !== g.sealed) {
        g.sealed = sealed;
        g.label.classList.toggle('sealed', sealed);
        g.line.textContent = sealed ? `Sealed — ${g.asks} open${g.needs.length > 1 ? '' : 's'} it` : g.says;
        g.mesh.scale.setScalar(sealed ? 0.55 : 1);
        if (sealed) g.light.setRGB(0.2, 0.2, 0.24); else g.light.copy(g.own);
      }
      let show = false;
      if (on && Math.hypot(g.at.x - p.x, g.at.z - p.z) < 60) {
        _p.set(g.at.x, g.at.y + 5.3, g.at.z).project(cam);
        show = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05;
        if (show) g.label.style.transform = `translate(${((_p.x * 0.5 + 0.5) * w).toFixed(0)}px, ${((-_p.y * 0.5 + 0.5) * h).toFixed(0)}px) translate(-50%, -100%)`;
      }
      if (show !== g.shown) { g.shown = show; g.label.classList.toggle('on', show); }
    }
  }
}

/** A land, drawn and walked on. */
export class ZoneView {
  /**
   * @param app the running game @param zone the land (core/zone.js) @param look how it is shown (tables/territories.js)
   * — and its `name`.
   */
  constructor(app, zone, look) {
    Object.assign(this, { app, zone, look });
    const col = app.world.collision;
    this.vein = new THREE.Color(...look.vein);
    this.group = new THREE.Group();
    this.group.name = 'rpg-zone';
    this.group.visible = false; // (drawn while one is on it only: Lands.update)
    this.group.add(this._land(), this._rocks());
    if (zone.houses.length) this.group.add(this._houses());
    // given to the world: where one may be, what one stands on, what is in the way
    col.addArea(new Polygon(zone.outline, { name: look.name }));
    // (`bounds`: what the fair's regulars look at to know that nothing of their map is under this floor)
    col.addPlatform({ heightAt: (x, z) => (this.holds(x, z) ? zone.heightAt(x, z) : null), clearance: 1e9, bounds: [zone.x0, zone.z0, zone.x0 + zone.size, zone.z0 + zone.size] });
    for (const r of zone.rocks) col.addCircle(r.x, r.z, r.r * 0.84);
    for (const t of zone.trees) col.addCircle(t.x, t.z, t.r);
    for (const o of zone.houses) col.addBox(o.x, o.z, o.hw, o.hl);
    // the rift that leads home: behind where one arrives
    const e = zone.entry;
    this.back = { x: e.x + 7.5, y: zone.heightAt(e.x + 7.5, e.z), z: e.z };
    this.group.add(riftMesh(this.back, look.vein));
    // what stands on it: the models arrive when they do
    this.props = [];
    this.finds = []; // what is to be found on it (zone.chests): { mesh, beam, open }
    this.early = new Map(); // what was said found before its model was read: the number of a find → open?
    this._seen = [1e9, 0, 0, 0];
    this.propMaterial = makeMaterial({ uniforms: { uVein: { value: this.vein } }, defines: { LEAVES: 1 }, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, side: THREE.DoubleSide });
    this.propMaterial.name = 'rpg-prop';
    this.ready = Promise.all([this._props(), this._finds()]).catch((err) => console.warn('[rpg] what stands on the land could not be read', err));
    app.engine.scene.add(this.group);
  }

  /** Asks for the models of a land ahead of time (near its rift): they are there when one arrives. */
  static warm(look) { for (const m of [...(look.trees || []), ...(look.decor || [])]) loadProp(`/assets/rpg/lands/${m.file}`, { tall: m.tall, paint: look.paint }).catch(() => {}); }

  /**
   * The land itself: one mesh. A cell is a square of its own — its four corners at the height of the ground that
   * rolls plus the lift the land gives that cell (../core/zone.js) —, and where two cells side by side stand at
   * different heights a wall joins them: the ledges and the cliffs. Its colour comes from how high and how steep it
   * is, darker round the rocks; a wall is bare rock.
   */
  _land() {
    const z = this.zone, N = z.N, n = N + 1, P = this.look.palette, H = z.heights, L = z.lift, cell = z.cell, floor = z.def.floor ?? 12, lake = z.lake;
    const at = (i, j) => H[Math.min(N, Math.max(0, j)) * n + Math.min(N, Math.max(0, i))];
    // what a corner of the grid knows whatever cell looks at it: how the ground slopes there, its patches, the rocks near
    const slopeX = new Float32Array(n * n), slopeZ = new Float32Array(n * n), patch = new Float32Array(n * n), near = new Float32Array(n * n), snow = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = j * n + i, x = z.x0 + i * cell, zz = z.z0 + j * cell;
      slopeX[o] = (at(i + 1, j) - at(i - 1, j)) / (2 * cell); slopeZ[o] = (at(i, j + 1) - at(i, j - 1)) / (2 * cell);
      patch[o] = step(0.52, 0.74, z.noise(x * 0.012 + 3, zz * 0.012 + 7)) * 0.8;
      snow[o] = 3 * (z.noise(x * 0.03 + 5, zz * 0.03 + 1) - 0.5);
      let k = 1;
      for (const r of z.rocks) { const d = Math.hypot(r.x - x, r.z - zz); if (d < r.r + 3.2) k = Math.min(k, Math.max(0, (d - r.r * 0.6) / (r.r * 0.4 + 3.2))); }
      near[o] = k;
    }
    const dark = P.stone.map((v) => v * 0.45);
    // (the trails between the places: trodden ground, paler — a corner is on one when a cell round it is)
    const trod = new Float32Array(n * n), way = P.path || mix3(P.pale, P.stone, 0.3), T = z.trail;
    if (T) for (let c = 0; c < N * N; c++) if (T[c]) { const i = c % N, j = Math.floor(c / N); trod[j * n + i] = trod[j * n + i + 1] = trod[(j + 1) * n + i] = trod[(j + 1) * n + i + 1] = 1; }
    /** The colour of the ground at a corner (`o`), for a cell that stands `h` m high there and slopes (gx, gz). */
    const tint = (o, x, zz, h, gx, gz) => {
      const steep = Math.hypot(gx, gz);
      // its ground, paler on the crests; patches of another; bare rock where it is steep, and up in the mountains; darker round the rocks
      let c = mix3(P.sand, P.pale, step(-1.5, 5, h - floor) * 0.85);
      c = mix3(c, P.ash, patch[o]);
      c = mix3(c, P.rock, Math.max(step(0.42, 0.85, steep), step(9, 22, h - floor - (z.tiered ? 30 : 0))));
      // (what lies on the heights of a land that has some — snow: where it is not too steep to hold)
      if (P.top) c = mix3(c, P.top, step(P.crest[0], P.crest[1], h - floor + snow[o]) * (1 - step(0.55, 1, steep)));
      if (trod[o]) c = mix3(c, way, 0.62);
      c = mix3(dark, c, 0.35 + 0.65 * near[o]);
      // (the ice of a lake: its own colour, clouded here and there, paler at its rim)
      if (lake && P.lake) { const t = Math.hypot(x - lake.x, zz - lake.z) / lake.r; if (t < 1.04) c = mix3(mix3(P.lake, P.pale, 0.35 * z.noise(x * 0.05 + 9, zz * 0.05 + 2) + 0.5 * step(0.8, 1.04, t)), c, step(0.96, 1.04, t)); }
      return c;
    };
    // how many walls: a side shared by two cells that do not meet
    const gap = (a, b) => Math.abs(z.ledge(a, b)) > 0.01 || Math.abs(z.ledge(b, a)) > 0.01;
    let walls = 0;
    if (z.tiered) for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const c = j * N + i; if (gap(c, c + 1)) walls++; if (gap(c, c + N)) walls++; }
    const count = N * N * 4 + walls * 4, pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), index = new Uint32Array(N * N * 6 + walls * 6);
    let v = 0, k = 0;
    const put = (x, y, zz, nx, ny, nz, c) => { const o = v * 3; pos[o] = x; pos[o + 1] = y; pos[o + 2] = zz; nor[o] = nx; nor[o + 1] = ny; nor[o + 2] = nz; col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2]; return v++; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = j * N + i, l = c * 4;
      // (how the cell's own lift slopes: a ramp)
      const rx = (L[l + 1] - L[l] + L[l + 3] - L[l + 2]) / (2 * cell), rz = (L[l + 2] - L[l] + L[l + 3] - L[l + 1]) / (2 * cell), first = v;
      for (let q = 0; q < 4; q++) {
        const ci = i + (q & 1), cj = j + (q >> 1), o = cj * n + ci, x = z.x0 + ci * cell, zz = z.z0 + cj * cell, h = H[o] + L[l + q], gx = slopeX[o] + rx, gz = slopeZ[o] + rz, len = Math.hypot(gx, 1, gz);
        put(x, h, zz, -gx / len, 1 / len, -gz / len, tint(o, x, zz, h, gx, gz));
      }
      index[k++] = first; index[k++] = first + 2; index[k++] = first + 1; index[k++] = first + 1; index[k++] = first + 2; index[k++] = first + 3;
    }
    if (walls) {
      const rock = (y, lo, hi) => mix3(P.rock.map((c) => c * 0.55), mix3(P.rock, P.stone, 0.5), step(lo, hi, y));
      /** A wall along the side from corner (i0, j0) to corner (i1, j1), between the lifts of the cell `a` there (la0, la1) and of `b` (lb0, lb1); it faces (nx, nz). */
      const wall = (i0, j0, i1, j1, la0, la1, lb0, lb1, nx, nz) => {
        const o0 = j0 * n + i0, o1 = j1 * n + i1, x0 = z.x0 + i0 * cell, z0 = z.z0 + j0 * cell, x1 = z.x0 + i1 * cell, z1 = z.z0 + j1 * cell;
        const a0 = H[o0] + la0, a1 = H[o1] + la1, b0 = H[o0] + lb0, b1 = H[o1] + lb1, lo = Math.min(a0, a1, b0, b1), hi = Math.max(a0, a1, b0, b1), first = v;
        put(x0, a0, z0, nx, 0, nz, rock(a0, lo, hi)); put(x1, a1, z1, nx, 0, nz, rock(a1, lo, hi)); put(x0, b0, z0, nx, 0, nz, rock(b0, lo, hi)); put(x1, b1, z1, nx, 0, nz, rock(b1, lo, hi));
        index[k++] = first; index[k++] = first + 1; index[k++] = first + 2; index[k++] = first + 1; index[k++] = first + 3; index[k++] = first + 2;
      };
      for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const c = j * N + i, a = c * 4;
        // (it faces the side that is lower)
        if (gap(c, c + 1)) { const b = (c + 1) * 4, s = L[b] + L[b + 2] < L[a + 1] + L[a + 3] ? 1 : -1; wall(i + 1, j, i + 1, j + 1, L[a + 1], L[a + 3], L[b], L[b + 2], s, 0); }
        if (gap(c, c + N)) { const b = (c + N) * 4, s = L[b] + L[b + 1] < L[a + 2] + L[a + 3] ? 1 : -1; wall(i, j + 1, i + 1, j + 1, L[a + 2], L[a + 3], L[b], L[b + 1], 0, s); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    // (a wall is seen from its low side whichever way it was wound: both its faces are drawn, lit as the wall is)
    this.landMaterial = makeMaterial({ uniforms: { uVein: { value: this.vein } }, defines: { VEINS: 1 }, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, side: walls ? THREE.DoubleSide : THREE.FrontSide });
    this.landMaterial.name = 'rpg-land';
    const mesh = new THREE.Mesh(g, this.landMaterial);
    mesh.name = 'rpg-land'; mesh.matrixAutoUpdate = false;
    return mesh;
  }

  /** The rocks: one shape of stone, cut in facets, drawn once for all of them — each its own size, its own turn. */
  _rocks() {
    const z = this.zone, P = this.look.palette, base = new THREE.IcosahedronGeometry(1, 1), p = base.attributes.position, col = new Float32Array(p.count * 3);
    // (the same rock every time: knocked about by numbers of its own, flat where it sits — and, on a land that has
    // some, what lies on top of it: snow, moss)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), zz = p.getZ(i), k = 0.78 + 0.44 * z.noise(x * 1.7 + 40, zz * 1.7 + y * 2.3 + 40);
      p.setXYZ(i, x * k, Math.max(-0.28, y * k * 0.92), zz * k);
      let c = mix3(P.stone.map((v) => v * 0.62), P.stone, step(-0.3, 0.9, y));
      if (P.cap) c = mix3(c, P.cap, step(0.3, 0.62, y));
      col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
    }
    base.setAttribute('color', new THREE.BufferAttribute(col, 3));
    base.computeVertexNormals();
    this.rockMaterial = makeMaterial({ uniforms: { uVein: { value: this.vein } }, defines: { FACETS: 1 }, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true });
    this.rockMaterial.name = 'rpg-rocks';
    const mesh = new THREE.InstancedMesh(base, this.rockMaterial, Math.max(1, z.rocks.length));
    mesh.name = 'rpg-rocks'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    z.rocks.forEach((r, i) => {
      // (a boulder — or, one in a few, a spire: narrower, twice as tall, leaning a little)
      _e.set(r.kind ? 0.12 * Math.sin(r.turn * 3) : 0, r.turn, r.kind ? 0.1 * Math.cos(r.turn * 5) : 0);
      _m.compose(_p.set(r.x, r.y - 0.1, r.z), _q.setFromEuler(_e), r.kind ? _s.set(r.r * 0.8, r.h * 2.1, r.r * 0.8) : _s.set(r.r, r.h, r.r));
      mesh.setMatrixAt(i, _m);
    });
    mesh.count = z.rocks.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.layers.enable(LAYER.DYNAMIC_CASTER); // (near the robot they cast a shadow, where the computer draws those)
    return mesh;
  }

  /** The buildings of a city and the walls of the places: one box, drawn once for all of them — each its own size, its own grey; a building's windows are the shader's. */
  _houses() {
    const z = this.zone, walls = this.look.palette.walls || [this.look.palette.stone], box = new THREE.BoxGeometry(1, 1, 1);
    box.translate(0, 0.5, 0); // (it stands on its base)
    const tone = new Float32Array(z.houses.length * 4), P = this.look.palette;
    this.houseMaterial = makeMaterial({ uniforms: { uVein: { value: this.vein } }, defines: { FACADE: 1 }, vertexShader: VERT, fragmentShader: FRAG });
    this.houseMaterial.name = 'rpg-houses';
    const mesh = new THREE.InstancedMesh(box, this.houseMaterial, z.houses.length);
    mesh.name = 'rpg-houses'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    z.houses.forEach((o, i) => {
      _m.compose(_p.set(o.x, o.y, o.z), _q.identity(), _s.set(o.hw * 2, o.h, o.hl * 2));
      mesh.setMatrixAt(i, _m);
      // (a building: one of the land's greys, with windows — a wall of a place: its stone, paler or darker, and none)
      const c = o.wall ? mix3(P.stone, P.pale, [0.3, 0.08, 0.45, 0.2][o.v % 4]) : walls[o.v % walls.length], k = 0.8 + 0.4 * z.noise(o.x * 0.21, o.z * 0.21);
      tone[i * 4] = c[0] * k; tone[i * 4 + 1] = c[1] * k; tone[i * 4 + 2] = c[2] * k; tone[i * 4 + 3] = o.wall ? 0 : 1;
    });
    box.setAttribute('iWall', new THREE.InstancedBufferAttribute(tone, 4));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.layers.enable(LAYER.DYNAMIC_CASTER);
    return mesh;
  }

  /**
   * What stands on the land — its trees, and the small things that are only looked at: a model a sort
   * (tables/territories.js, `look.trees` and `look.decor`), all of a sort drawn at once. A sort of tree is two
   * meshes: those near the robot, which cast a shadow, and the others.
   */
  async _props() {
    const z = this.zone, L = this.look;
    const sort = async (models, things, far, casts, paint = L.paint) => {
      if (!models?.length || !things.length) return;
      await Promise.all(models.map(async (model, v) => {
        const mine = things.filter((t) => t.v % models.length === v);
        if (!mine.length) return;
        const geometry = await loadProp(`/assets/rpg/lands/${model.file}`, { tall: model.tall, paint: model.paint || paint });
        const mesh = (shadow) => {
          const m = new THREE.InstancedMesh(geometry, this.propMaterial, mine.length);
          m.name = 'rpg-prop'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.count = 0;
          if (shadow) m.layers.enable(LAYER.DYNAMIC_CASTER);
          this.group.add(m);
          return m;
        };
        const all = new Float32Array(mine.length * 16);
        mine.forEach((t, i) => { _e.set(0, t.turn, 0); _m.compose(_p.set(t.x, t.y - 0.1, t.z), _q.setFromEuler(_e), _s.setScalar(t.s)); _m.toArray(all, i * 16); });
        this.props.push({ all, n: mine.length, far, near: casts ? mesh(true) : null, rest: mesh(false) });
      }));
      this._seen[0] = 1e9; // (drawn from the next frame)
    };
    await Promise.all([sort(L.trees, z.trees, L.far?.trees || FAR.trees, true), sort(L.decor, z.decor, L.far?.decor || FAR.decor, false),
      // (what dresses its places: seen as far as its trees are)
      ...Object.entries(DRESS).map(([kind, models]) => sort(models, z.dress.filter((t) => t.kind === kind), L.far?.trees || FAR.trees, true, null))]);
  }

  /**
   * What is to be found on the land (zone.chests): a box for a chest, a tall console for the vault of its
   * Guardian — free models too —, each under a beam of light for as long as it is closed.
   */
  async _finds() {
    const z = this.zone;
    if (!z.chests.length) return;
    const has = (kind) => z.chests.some((c) => c.kind === kind);
    const [box, vault, mast, robot] = await Promise.all([loadProp('/assets/rpg/lands/lootbox.glb', { tall: 1 }), loadProp('/assets/rpg/lands/vault.glb', { tall: 3.1 }), has('beacon') ? loadProp('/assets/rpg/lands/mast.glb', { tall: 7.5 }) : null,
      // (a survivor: a small robot like one's own — the fair's model, standing still, in the colours of its own shell)
      has('survivor') ? loadProp('/assets/models/robot.glb', { tall: 1.05, pose: 'Sitting', at: 1, paint: { Main: [0.5, 0.62, 0.7], Grey: [0.34, 0.36, 0.4], Black: [0.04, 0.04, 0.05] } }) : null]);
    const shaft = new THREE.CylinderGeometry(0.12, 0.42, 26, 10, 1, true).translate(0, 13, 0);
    const light = (tint) => makeMaterial({ uniforms: { uTint: { value: new THREE.Color(...tint) } }, vertexShader: BEAM_VERT, fragmentShader: BEAM_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const gold = light([1, 0.72, 0.2]), own = light(this.look.vein), green = light([0.3, 1, 0.45]);
    this.beaconLight = [light([0.2, 0.24, 0.3]), light([0.45, 1.05, 0.95])]; // (a beacon: a faint shaft until it is lit — then a pillar of light, seen from anywhere on the land)
    this.finds = z.chests.map((c, i) => {
      const mesh = new THREE.Mesh(c.kind === 'vault' ? vault : c.kind === 'beacon' ? mast : c.kind === 'survivor' ? robot : box, this.propMaterial), beam = new THREE.Mesh(shaft, c.kind === 'vault' ? own : c.kind === 'beacon' ? this.beaconLight[0] : c.kind === 'survivor' ? green : gold);
      let bars = null;
      if (c.kind === 'survivor') { bars = new THREE.Mesh(cageGeometry(), this.propMaterial); bars.position.set(c.x, c.y - 0.03, c.z); bars.name = 'rpg-cage'; bars.layers.enable(LAYER.DYNAMIC_CASTER); this.group.add(bars); }
      mesh.position.set(c.x, c.y - 0.03, c.z);
      mesh.rotation.y = Math.atan2(z.entry.x - c.x, z.entry.z - c.z); // (it faces the way one comes from)
      mesh.name = 'rpg-find'; mesh.layers.enable(LAYER.DYNAMIC_CASTER);
      beam.position.set(c.x, c.y + 0.4, c.z); beam.name = 'rpg-find-beam'; beam.renderOrder = 5;
      this.group.add(mesh, beam);
      return { mesh, beam, bars, open: false, kind: c.kind, i };
    });
    // (what was said of them before they were there to be shown: a beacon this hero lit on an earlier visit)
    for (const [i, open] of this.early) this.found(i, open);
    this.early.clear();
  }

  /** A chest is opened, a beacon lit — or closed again, unlit (`open` false: another visit). */
  found(i, open = true) {
    const f = this.finds[i];
    if (!f) { this.early.set(i, open); return; }
    f.open = open;
    if (f.kind === 'beacon') { f.beam.material = this.beaconLight[open ? 1 : 0]; f.beam.scale.set(open ? 2.4 : 1, open ? 2.6 : 1, open ? 2.4 : 1); return; } // (lit: its light stays)
    if (f.kind === 'survivor') { f.mesh.visible = !open; f.beam.visible = !open; f.bars.scale.set(1, open ? 0.12 : 1, 1); return; } // (freed: it is gone home, its cage lies open)
    f.beam.visible = !open;
    f.mesh.scale.setScalar(open && f.kind !== 'vault' ? 0.8 : 1);
  }

  /** Is that place on this land? */
  holds(x, z) { const q = this.zone; return x >= q.x0 && z >= q.z0 && x <= q.x0 + q.size && z <= q.z0 + q.size; }

  /**
   * Once a frame, while one is on the land: which of the things that stand on it are drawn — those near enough,
   * and not behind the camera. Worked out again only when the camera has moved or turned.
   */
  update(camera) {
    const c = camera.position, S = this._seen;
    camera.getWorldDirection(_d);
    if (Math.abs(c.x - S[0]) + Math.abs(c.z - S[1]) < 0.6 && Math.abs(_d.x - S[2]) + Math.abs(_d.z - S[3]) < 0.04) return;
    S[0] = c.x; S[1] = c.z; S[2] = _d.x; S[3] = _d.z;
    for (const P of this.props) {
      const { all, far, near, rest } = P, a = near?.instanceMatrix.array, b = rest.instanceMatrix.array;
      let na = 0, nb = 0;
      for (let i = 0; i < P.n; i++) {
        const o = i * 16, dx = all[o + 12] - c.x, dz = all[o + 14] - c.z, d = Math.hypot(dx, dz);
        if (d > far || (d > 30 && dx * _d.x + dz * _d.z < -0.3 * d)) continue;
        const out = a && d < NEAR ? a : b, at = (out === a ? na++ : nb++) * 16, k = Math.min(1, (far - d) / 24);
        for (let q = 0; q < 16; q++) out[at + q] = all[o + q];
        if (k < 1) for (let q = 0; q < 11; q++) if ((q & 3) !== 3) out[at + q] *= k; // (near the limit: smaller and smaller)
      }
      if (near) { near.count = na; near.instanceMatrix.needsUpdate = true; }
      rest.count = nb; rest.instanceMatrix.needsUpdate = true;
    }
  }
}

/**
 * All the lands, and the way to them and back: the rifts of the Oasis, the land one is on (or was on last), the
 * crossing. `onEnter(land)` is called in the dark of a crossing, before the robot is put on that land: the fight
 * takes up its machines there.
 */
export class Lands {
  /** @param app the running game @param tables the territories (tables/territories.js) @param layer where the RPG puts what it shows over the picture @param names the cores by their names */
  constructor(app, tables, layer, names = {}) {
    Object.assign(this, { app, tables, layer });
    this.siteSays = null; // (a place of the land one is on → what is said under its name: the fight knows)
    this.keys = Object.keys(tables);
    this.made = new Map(); // by name: { key, zone (the land), land (the territory: its table, its box, its way in), view }
    this.rifts = new Rifts(app, this.keys.map((key) => { const T = tables[key]; return { key, name: T.name, says: T.says, needs: T.needs, asks: (T.needs || []).map((c) => `the ${names[c] || c}`).join(' and '), vein: T.look.vein, gate: T.look.gate }; }), layer);
    this.cur = this.make(this.keys[0]); // (before one has been anywhere: the first)
    this.inside = false; // is the robot on a land?
    this.hold = 0; // s the robot has stood in a rift
    this.busy = 0; // s left of a crossing
    this.going = null; // where a crossing leads: { key } — a land —, or { key: null } — home
    this.mood = 0; // how much of the land's own air is in the picture (0: the Oasis's, 1: its own)
    this.onEnter = null;
    this.cores = []; // the cores the hero holds (the fight says): they open the rifts
    this.veil = document.createElement('div');
    this.veil.className = 'rpg-veil';
    layer.append(this.veil);
  }

  /** A land, by its name in the table: made the first time it is asked for — its ground for the rules, what the page draws and walks the robot on. */
  make(key) {
    let L = this.made.get(key);
    if (!L) {
      const T = this.tables[key], zone = makeZone(T.zone);
      // (the territory as the rules take it: the table's, and what the land itself says — its box, its way in, its
      // Guardian's ground, how deep a place is, what is to be found)
      L = { key, zone, land: landOf(T, zone, key), view: new ZoneView(this.app, zone, { ...T.look, name: T.name }) };
      // (the names over its places: as over the rifts — shown when one is near and looks that way)
      L.labels = zone.sites.map((site) => {
        const el = document.createElement('div'), name = document.createElement('b'), line = document.createElement('span');
        el.className = 'rpg-rift rpg-place';
        el.style.setProperty('--vein', `rgb(${T.look.vein.map((v) => Math.round(Math.min(1, v) * 255)).join(' ')})`);
        name.textContent = site.name;
        el.append(name, line);
        this.layer.append(el);
        return { site, el, line, shown: false, said: '' };
      });
      this.made.set(key, L);
    }
    return L;
  }

  /** The land a place is over — made yet or not —, by its name in the table; null over none. */
  over(x, z) {
    for (const key of this.keys) { const d = this.tables[key].zone, half = (d.size || 400) / 2; if (Math.abs(x - d.at[0]) <= half && Math.abs(z - d.at[1]) <= half) return key; }
    return null;
  }

  /** How high the ground of the land one is on lies at a place — null out of it. */
  floorAt(x, z) { const v = this.cur.view; return v.holds(x, z) ? v.zone.heightAt(x, z) : null; }

  /** Once a frame. → 'crossed' the frame the robot has gone through a rift, else nothing. */
  update(dt) {
    const { player, rig, engine } = this.app, p = player.pos;
    this.inside = this.cur.view.holds(p.x, p.z);
    for (const L of this.made.values()) L.view.group.visible = L === this.cur && (this.inside || this.busy > 0); // (from anywhere else nothing of a land shows: it is not drawn at all)
    if (this.inside) this.cur.view.update(engine.camera);
    this._places();
    this.rifts.update(!this.inside, this.cores);
    this._said();
    this._air(dt);
    let said = '';
    if (this.busy > 0) {
      // (a crossing: the picture goes dark, the robot is elsewhere, the picture comes back)
      const was = this.busy;
      this.busy -= dt;
      if (was > 0.34 && this.busy <= 0.34 && this.going) {
        const to = this.going.key;
        this.going = null;
        if (to) {
          const L = (this.cur = this.make(to)), e = L.zone.entry;
          L.view.finds.forEach((f) => L.view.found(f.i, false)); // (another visit: what was opened is closed again)
          this.onEnter?.(L);
          player.teleport(e.x, e.z, e.yaw);
          rig.snap(player.pos, e.yaw);
          L.view.group.visible = true;
        } else {
          // (home: a few steps from the rift of the land one comes from)
          const r = this.rifts.of(this.cur.key).at;
          player.teleport(r.x + 5, r.z, -Math.PI / 2);
          rig.snap(player.pos, -Math.PI / 2);
        }
        this.inside = this.cur.view.holds(player.pos.x, player.pos.z);
        this._said();
        said = 'crossed';
      }
      if (this.busy <= 0.3) this.veil.classList.remove('on');
      return said;
    }
    // standing in a rift: on a land, the one that leads home; in the Oasis, any of the row
    let to;
    if (this.inside) { const b = this.cur.view.back; if (Math.hypot(b.x - p.x, b.z - p.z) < 1.9 && Math.abs(p.y - b.y) < 3) to = null; }
    else {
      const r = this.rifts.near(p, 1.9);
      if (r) to = r.key;
      // (near a rift, the models of its land are asked for: they are there when one arrives)
      if ((this._warm = (this._warm || 0) + dt) > 0.5) { this._warm = 0; const n = this.rifts.near(p, 40); if (n && !this.made.has(n.key)) ZoneView.warm(this.tables[n.key].look); }
    }
    this.hold = to !== undefined ? this.hold + dt : 0;
    if (this.hold > 0.35 && !player.dead) {
      // (a sealed rift lets nobody through: it says so, once for as long as one stands in it)
      if (to && this.rifts.sealed(to, this.cores)) { if (this.hold < 50) { this.hold = 100; said = 'sealed'; this.asks = this.rifts.of(to); } }
      else this.cross(to);
    }
    return said;
  }

  /** Goes through a rift: to a land (its name in the table), or home (null) — the one the robot stands in, or by hand. */
  cross(key = this.inside ? null : this.cur.key) {
    if (this.busy > 0) return;
    this.going = { key }; this.busy = 0.7; this.hold = 0;
    this.veil.classList.add('on');
  }

  /** The names over the places of the land one is on: those within eighty metres, in the picture. */
  _places() {
    const { engine, player } = this.app, cam = engine.camera, w = engine.width, h = engine.height, p = player.pos;
    for (const L of this.made.values()) for (const g of L.labels) {
      let show = false;
      const o = g.site, far = Math.hypot(o.x - p.x, o.z - p.z);
      if (L === this.cur && this.inside && far < 80 && far > o.span * 0.6) {
        _p.set(o.x, o.y + (o.kind === 'beacon' ? 14 : 7), o.z).project(cam);
        show = _p.z < 1 && Math.abs(_p.x) < 1.05 && Math.abs(_p.y) < 1.05;
        if (show) {
          g.el.style.transform = `translate(${((_p.x * 0.5 + 0.5) * w).toFixed(0)}px, ${((-_p.y * 0.5 + 0.5) * h).toFixed(0)}px) translate(-50%, -100%)`;
          const says = this.siteSays?.(o) || '';
          if (says !== g.said) { g.said = says; g.line.textContent = says; }
        }
      }
      if (show !== g.shown) { g.shown = show; g.el.classList.toggle('on', show); }
    }
  }

  /**
   * On a land the page says so: a mark on the page (rpg.css puts the fair's map of the island away by it), and the
   * fair's own label of where one is reads the land's name — what it read before is put back on the way out.
   */
  _said() {
    const name = this.inside ? this.cur.land.name : '';
    if (name === this._marked) return;
    this._marked = name;
    document.documentElement.classList.toggle('rpg-zone', this.inside);
    const pill = this.app.hud?.root?.querySelector('.pill.zone');
    if (!pill) return;
    if (this.inside) { if (this._place == null) this._place = pill.textContent; pill.textContent = name; }
    else if (this._place != null) { pill.textContent = this._place; this._place = null; }
  }

  /** The air of a land: its own haze, thicker than the Oasis's — put on as one arrives, taken off as one leaves. */
  _air(dt) {
    const want = this.inside ? 1 : 0;
    if (want && !this._kept) this._kept = { color: G.uFogColor.value.clone(), params: G.uFogParams.value.clone() };
    if (!this._kept) return;
    this.mood += (want - this.mood) * Math.min(1, dt * 2.5);
    const k = this._kept, f = this.cur.land.look.fog;
    G.uFogColor.value.copy(k.color).lerp(_c.setRGB(f[0], f[1], f[2]), this.mood);
    G.uFogParams.value.copy(k.params);
    G.uFogParams.value.x = k.params.x * (1 + (f[3] - 1) * this.mood);
    if (!want && this.mood < 0.01) { G.uFogColor.value.copy(k.color); G.uFogParams.value.copy(k.params); this._kept = null; this.mood = 0; }
  }
}
