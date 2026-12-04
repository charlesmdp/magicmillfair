// A zone as the page has it (../core/zone.js makes the land): drawn, and given to the world to walk on the way the
// fair's own extras give theirs — an area one may be in, a floor, obstacles (world/Collision.js). And its two gates:
// the rift in the Oasis that leads to it, and the one on its own ground that leads back. The land lies far from the
// island, out over the sea: nothing of the fair is there, and nothing of it shows from the fair.
import * as THREE from 'three';
import { makeMaterial, G, GLSL_COMMON, GLSL_SHADOW, GLSL_LIGHTING, GLSL_SURFACE } from '../../render/globals.js';
import { LAYER } from '../../render/Shadows.js';
import { Polygon } from '../../world/Areas.js';

const VERT = /* glsl */ `
${GLSL_COMMON}
out vec3 vCol;
out vec3 vWp;
out vec3 vN;
void main() {
  vec4 p = vec4(position, 1.0);
  vN = normal;
  #ifdef USE_INSTANCING
  p = instanceMatrix * p;
  vN = mat3(instanceMatrix) * normal;
  #endif
  vec4 wp = modelMatrix * p;
  vWp = wp.xyz;
  vCol = color;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;
// (FACETS: what is of stone is cut in facets — its light is worked out from the face itself)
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
void main() {
  #ifdef FACETS
  vec3 N = normalize(cross(dFdx(vWp), dFdy(vWp)));
  #else
  vec3 N = normalize(vN);
  #endif
  // (the grain of the ground: the world's own noise, at two sizes)
  float coarse = texture(uNoiseTex, vWp.xz * 0.043).r, fine = texture(uNoiseTex, vWp.xz * 0.37).b;
  Surface s;
  s.albedo = vCol * (0.84 + 0.3 * coarse) * (0.92 + 0.16 * fine);
  s.N = N; s.Ng = N; s.rough = 0.95; s.ao = 1.0; s.spec = 0.0; s.sss = 0.0;
  vec3 c = shadeSurface(s, vWp, normalize(cameraPosition - vWp), sunShadow(vWp, N));
  #ifndef FACETS
  // the corruption in the ground: thin veins of its light, here and there, that breathe
  // (on the flat only: the mountains are bare)
  float v = texture(uNoiseTex, vWp.xz * 0.011).g, here = smoothstep(0.5, 0.64, texture(uNoiseTex, vWp.xz * 0.0037 + 0.31).r) * smoothstep(0.9, 0.97, N.y);
  float vein = smoothstep(0.014, 0.0, abs(v - 0.5)) * here;
  c = mix(c, uVein * (1.5 + 0.5 * sin(uTime * 1.7 + v * 60.0)), vein);
  #endif
  gl_FragColor = vec4(outputColor(applyFog(c, vWp, cameraPosition)), 1.0);
}
`;
// A gate: a ring of the corruption's light standing on the ground, and what turns in it.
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

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class ZoneView {
  /**
   * @param app the running game @param zone the land (core/zone.js) @param look how it is shown — its `name`, its
   * `palette` ({ sand, pale, ash, rock, stone }: colours of light before the tone curve), its `fog` ([r, g, b] and
   * how many times as thick as the Oasis's), `vein` (the colour of the corruption in its ground), `gate` ({ x, z }:
   * where, in the Oasis, the rift that leads to it stands) @param layer where the RPG puts what it shows over the picture
   */
  constructor(app, zone, look, layer) {
    Object.assign(this, { app, zone, look });
    const col = app.world.collision, scene = app.engine.scene;
    this.vein = new THREE.Color(...look.vein);
    this.group = new THREE.Group();
    this.group.name = 'rpg-zone';
    this.group.add(this._land(), this._rocks());
    // given to the world: where one may be, what one stands on, what is in the way
    col.addArea(new Polygon(zone.outline, { name: look.name }));
    // (`bounds`: what the fair's regulars look at to know that nothing of their map is under this floor)
    col.addPlatform({ heightAt: (x, z) => (x >= zone.x0 && z >= zone.z0 && x <= zone.x0 + zone.size && z <= zone.z0 + zone.size ? zone.heightAt(x, z) : null), clearance: 1e9, bounds: [zone.x0, zone.z0, zone.x0 + zone.size, zone.z0 + zone.size] });
    for (const r of zone.rocks) col.addCircle(r.x, r.z, r.r * 0.84);
    // the two gates: one stands where the other leads
    const home = { x: look.gate.x, z: look.gate.z };
    home.y = col.groundAt(home.x, home.z, 1e4);
    this.gates = [
      { at: home, to: { x: zone.entry.x, z: zone.entry.z, yaw: zone.entry.yaw }, says: look.name, zone: true },
      { at: { x: zone.entry.x + 7.5, y: zone.heightAt(zone.entry.x + 7.5, zone.entry.z), z: zone.entry.z }, to: { x: home.x + 5, z: home.z, yaw: -Math.PI / 2 }, says: 'The Oasis', zone: false },
    ];
    const disc = new THREE.PlaneGeometry(4.6, 4.6), light = makeMaterial({ uniforms: { uVein: { value: this.vein } }, vertexShader: GATE_VERT, fragmentShader: GATE_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    light.name = 'rpg-gate';
    for (const g of this.gates) {
      const m = new THREE.Mesh(disc, light);
      m.position.set(g.at.x, g.at.y + 2.35, g.at.z);
      m.rotation.y = Math.PI / 2; // (it faces along the way one comes: east and west)
      m.name = 'rpg-gate'; m.renderOrder = 6;
      (g.zone ? scene : this.group).add(m);
      g.mesh = m;
    }
    scene.add(this.group);
    this.inside = false; // is the robot on this land?
    this.hold = 0; // s the robot has stood in a gate
    this.busy = 0; // s left of a crossing
    this.mood = 0; // how much of the land's own air is in the picture (0: the Oasis's, 1: its own)
    this.veil = document.createElement('div');
    this.veil.className = 'rpg-veil';
    layer.append(this.veil);
  }

  /** The land itself: one mesh, a corner of a cell a vertex — its colour from how high and how steep it is, darker round the rocks. */
  _land() {
    const z = this.zone, n = z.N + 1, P = this.look.palette, H = z.heights, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3);
    const floor = z.def.floor ?? 12, at = (i, j) => H[Math.min(z.N, Math.max(0, j)) * n + Math.min(z.N, Math.max(0, i))];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = (j * n + i) * 3, x = z.x0 + i * z.cell, zz = z.z0 + j * z.cell, h = H[j * n + i];
      pos[o] = x; pos[o + 1] = h; pos[o + 2] = zz;
      const gx = (at(i + 1, j) - at(i - 1, j)) / (2 * z.cell), gz = (at(i, j + 1) - at(i, j - 1)) / (2 * z.cell), l = Math.hypot(gx, 1, gz);
      nor[o] = -gx / l; nor[o + 1] = 1 / l; nor[o + 2] = -gz / l;
      // sand, paler on the crests; ash in patches; bare rock where it is steep, and up in the mountains; scorched round the rocks
      let c = mix3(P.sand, P.pale, step(-1.5, 5, h - floor) * 0.85);
      c = mix3(c, P.ash, step(0.52, 0.74, z.noise(x * 0.012 + 3, zz * 0.012 + 7)) * 0.8);
      c = mix3(c, P.rock, Math.max(step(0.42, 0.85, Math.hypot(gx, gz)), step(9, 22, h - floor)));
      let near = 1;
      for (const r of z.rocks) { const d = Math.hypot(r.x - x, r.z - zz); if (d < r.r + 3.2) near = Math.min(near, Math.max(0, (d - r.r * 0.6) / (r.r * 0.4 + 3.2))); }
      c = mix3(P.stone.map((v) => v * 0.45), c, 0.35 + 0.65 * near);
      col[o] = c[0]; col[o + 1] = c[1]; col[o + 2] = c[2];
    }
    const index = new Uint32Array(z.N * z.N * 6);
    for (let j = 0, k = 0; j < z.N; j++) for (let i = 0; i < z.N; i++) { const a = j * n + i; index[k++] = a; index[k++] = a + n; index[k++] = a + 1; index[k++] = a + 1; index[k++] = a + n; index[k++] = a + n + 1; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.computeBoundingSphere();
    this.landMaterial = makeMaterial({ uniforms: { uVein: { value: this.vein } }, vertexShader: VERT, fragmentShader: FRAG, vertexColors: true });
    this.landMaterial.name = 'rpg-land';
    const mesh = new THREE.Mesh(g, this.landMaterial);
    mesh.name = 'rpg-land'; mesh.matrixAutoUpdate = false;
    return mesh;
  }

  /** The rocks: one shape of stone, cut in facets, drawn once for all of them — each its own size, its own turn. */
  _rocks() {
    const z = this.zone, P = this.look.palette, base = new THREE.IcosahedronGeometry(1, 1), p = base.attributes.position, col = new Float32Array(p.count * 3);
    // (the same rock every time: knocked about by numbers of its own, flat where it sits)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), zz = p.getZ(i), k = 0.78 + 0.44 * z.noise(x * 1.7 + 40, zz * 1.7 + y * 2.3 + 40);
      p.setXYZ(i, x * k, Math.max(-0.28, y * k * 0.92), zz * k);
      const c = mix3(P.stone.map((v) => v * 0.62), P.stone, step(-0.3, 0.9, y));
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

  /** Is that place on this land? */
  holds(x, z) { const q = this.zone; return x >= q.x0 && z >= q.z0 && x <= q.x0 + q.size && z <= q.z0 + q.size; }

  /** The gate one would take from where the robot is: the rift in the Oasis, or — on the land — the one that leads back. */
  gate() { return this.gates[this.inside ? 1 : 0]; }

  /** Once a frame. → 'crossed' the frame the robot has gone through a gate, else nothing. */
  update(dt) {
    const { player, rig } = this.app, p = player.pos;
    this.inside = this.holds(p.x, p.z);
    this.group.visible = this.inside || this.busy > 0; // (from the Oasis nothing of it shows: it is not drawn at all)
    this._said();
    this._air(dt);
    let said = '';
    if (this.busy > 0) {
      // (a crossing: the picture goes dark, the robot is elsewhere, the picture comes back)
      const was = this.busy;
      this.busy -= dt;
      if (was > 0.34 && this.busy <= 0.34 && this.going) {
        const to = this.going.to;
        player.teleport(to.x, to.z, to.yaw);
        rig.snap(player.pos, to.yaw);
        this.going = null;
        this.inside = this.holds(player.pos.x, player.pos.z);
        this._said();
        said = 'crossed';
      }
      if (this.busy <= 0.3) this.veil.classList.remove('on');
      return said;
    }
    const g = this.gate(), near = Math.hypot(g.at.x - p.x, g.at.z - p.z) < 1.9 && Math.abs(p.y - g.at.y) < 3;
    this.hold = near ? this.hold + dt : 0;
    if (this.hold > 0.35 && !player.dead) this.cross(g);
    return said;
  }

  /** Goes through a gate (the one the robot stands in — or any of the two, by hand). */
  cross(g = this.gate()) {
    if (this.busy > 0) return;
    this.going = g; this.busy = 0.7; this.hold = 0;
    this.veil.classList.add('on');
  }

  /**
   * On the land the page says so: a mark on the page (rpg.css puts the fair's map of the island away by it), and the
   * fair's own label of where one is reads the land's name — what it read before is put back on the way out.
   */
  _said() {
    if (this.inside === this._marked) return;
    this._marked = this.inside;
    document.documentElement.classList.toggle('rpg-zone', this.inside);
    const pill = this.app.hud?.root?.querySelector('.pill.zone');
    if (!pill) return;
    if (this.inside) { this._place = pill.textContent; pill.textContent = this.look.name; }
    else if (this._place != null) { pill.textContent = this._place; this._place = null; }
  }

  /** The air of the land: its own haze, thicker than the Oasis's — put on as one arrives, taken off as one leaves. */
  _air(dt) {
    const want = this.inside ? 1 : 0;
    if (want && !this._kept) this._kept = { color: G.uFogColor.value.clone(), params: G.uFogParams.value.clone() };
    if (!this._kept) return;
    this.mood += (want - this.mood) * Math.min(1, dt * 2.5);
    const k = this._kept, f = this.look.fog;
    G.uFogColor.value.copy(k.color).lerp(_c.setRGB(f[0], f[1], f[2]), this.mood);
    G.uFogParams.value.copy(k.params);
    G.uFogParams.value.x = k.params.x * (1 + (f[3] - 1) * this.mood);
    if (!want && this.mood < 0.01) { G.uFogColor.value.copy(k.color); G.uFogParams.value.copy(k.params); this._kept = null; this.mood = 0; }
  }
}
const _c = new THREE.Color();
