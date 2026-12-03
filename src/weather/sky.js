// What the weather adds to the sky of the game (render/Atmosphere.js, left as it is): the stars of the night — one
// set of points, drawn where the sky shows and no cloud passes — and the bolt of a thunderstorm, a thin jagged
// ribbon for a quarter of a second. The moon needs nothing here: at night the light of the valley is the moon's,
// and the sky draws its disc where the light comes from, as it draws the sun's.
import * as THREE from 'three';
import { makeMaterial, GLSL_COMMON } from '../render/globals.js';
import { GLSL_SKY } from '../render/Atmosphere.js';

const STARS = 1500;

const STAR_VERT = /* glsl */ `
${GLSL_COMMON}
${GLSL_SKY}
in vec3 aStar;      // size (pixels on a picture 600 high), a number of its own, its colour (0 warm … 1 cold)
uniform mat3 uTurn; // how the sky of the stars has turned, for the hour and the place
uniform float uNight;
uniform float uPixel;
out vec4 vStar;
void main() {
  vec3 dir = uTurn * position;
  // behind a cloud: hidden, by the very noise the sky is drawn with
  vec2 uv = dir.xz / (dir.y + 0.12) * 0.085 + uTime * uCloudParams.z * vec2(0.8, 0.35);
  float cloud = smoothstep(uCloudParams.x, uCloudParams.x + uCloudParams.y, cloudDensity(uv)) * smoothstep(0.012, 0.16, dir.y);
  float a = uNight * (1.0 - cloud) * smoothstep(0.015, 0.22, dir.y) * (0.72 + 0.28 * sin(uTime * (1.3 + aStar.y * 3.1) + aStar.y * 50.0));
  if (a < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec4 clip = projectionMatrix * viewMatrix * vec4(cameraPosition + dir * 1000.0, 1.0);
  gl_Position = vec4(clip.xy, clip.w, clip.w); // as far as the sky itself: whatever stands before it hides them
  gl_PointSize = max(1.6, aStar.x * uPixel / 600.0);
  vStar = vec4(mix(vec3(1.0, 0.86, 0.7), vec3(0.78, 0.88, 1.0), aStar.z), a * min(1.0, aStar.x / 2.2));
}
`;
const STAR_FRAG = /* glsl */ `
in vec4 vStar;
void main() {
  float d = length(gl_PointCoord - 0.5);
  gl_FragColor = vec4(vStar.rgb * vStar.a * (1.0 - smoothstep(0.12, 0.5, d)), 1.0);
}
`;

const BOLT_VERT = /* glsl */ `
in float aSide;
out float vSide;
void main() { vSide = aSide; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
const BOLT_FRAG = /* glsl */ `
uniform float uFlash;
in float vSide;
void main() {
  float a = (1.0 - abs(vSide)) * uFlash;
  gl_FragColor = vec4(vec3(0.82, 0.86, 1.0) * a * 2.2, 1.0);
}
`;
const JOINTS = 26;

export class NightSky {
  constructor(tier) {
    const n = Math.round(STARS * (tier.quality === 0 ? 0.6 : 1)), pos = new Float32Array(n * 3), star = new Float32Array(n * 3);
    let s = 0x2545f491;
    const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
    for (let i = 0; i < n; i++) {
      // anywhere on the sphere of the sky; a few bright ones, many faint
      const y = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - y * y), m = rnd();
      pos.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3);
      star.set([1.5 + 3.0 * m * m * m, rnd(), rnd()], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aStar', new THREE.BufferAttribute(star, 3));
    this.uniforms = { uTurn: { value: new THREE.Matrix3() }, uNight: { value: 0 }, uPixel: { value: 600 } };
    this.stars = new THREE.Points(geo, makeMaterial({ uniforms: this.uniforms, vertexShader: STAR_VERT, fragmentShader: STAR_FRAG, transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.AdditiveBlending }));
    this.stars.frustumCulled = false; this.stars.visible = false; this.stars.matrixAutoUpdate = false;
    this.stars.renderOrder = 1001; this.stars.name = 'weather:stars'; // (right after the sky)

    // the bolt: a ribbon of JOINTS joints, drawn again for each strike
    const bolt = new THREE.BufferGeometry();
    bolt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(JOINTS * 6), 3));
    bolt.setAttribute('aSide', new THREE.BufferAttribute(Float32Array.from({ length: JOINTS * 2 }, (_, i) => (i % 2 ? 1 : -1)), 1));
    const index = [];
    for (let i = 0; i < JOINTS - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    bolt.setIndex(index);
    this.flash = { value: 0 };
    this.bolt = new THREE.Mesh(bolt, new THREE.ShaderMaterial({ uniforms: { uFlash: this.flash }, vertexShader: BOLT_VERT, fragmentShader: BOLT_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.bolt.frustumCulled = false; this.bolt.visible = false; this.bolt.matrixAutoUpdate = false;
    this.bolt.renderOrder = 1002; this.bolt.name = 'weather:bolt';
    this.group = new THREE.Group();
    this.group.name = 'weather:sky';
    this.group.add(this.stars, this.bolt);
    this._m = new THREE.Matrix4(); this._s = new THREE.Matrix4();
  }

  /** How much of the night shows (0…1), the height of the picture (pixels). */
  show(night, height) {
    this.uniforms.uNight.value = night;
    this.uniforms.uPixel.value = height;
    this.stars.visible = night > 0.02;
  }

  /** The sky of the stars turns with the hour: `turn` degrees (sun.js: starTurn), seen from the latitude `lat`. */
  turn(turn, lat) {
    // (the axis it turns round points north — -Z here — as high over the horizon as the latitude)
    this._m.makeRotationX((lat - 90) * Math.PI / 180).multiply(this._s.makeRotationY(-turn * Math.PI / 180));
    this.uniforms.uTurn.value.setFromMatrix4(this._m);
  }

  /** A bolt comes down `far` metres from (x, z), towards the bearing `yaw` (radians), from the clouds to the ground. */
  strike(x, z, yaw, far, rnd = Math.random) {
    const p = this.bolt.geometry.attributes.position, top = 330 + rnd() * 90, bx = x + Math.sin(yaw) * far, bz = z + Math.cos(yaw) * far;
    const sx = Math.cos(yaw), sz = -Math.sin(yaw); // (across the line of sight: the ribbon faces whoever looks that way)
    let ox = (rnd() - 0.5) * 60, lean = (rnd() - 0.5) * 2.4;
    for (let i = 0; i < JOINTS; i++) {
      const t = i / (JOINTS - 1), y = top * (1 - t), w = 2.2 * (1 - 0.6 * t);
      ox += (rnd() - 0.5) * 26 + lean;
      p.setXYZ(i * 2, bx + sx * (ox - w), y, bz + sz * (ox - w));
      p.setXYZ(i * 2 + 1, bx + sx * (ox + w), y, bz + sz * (ox + w));
    }
    p.needsUpdate = true;
  }

  /** How bright the bolt is now (0: not drawn). */
  light(v) { this.flash.value = v; this.bolt.visible = v > 0.02; }

  dispose() {
    this.stars.geometry.dispose(); this.stars.material.dispose(); this.bolt.geometry.dispose(); this.bolt.material.dispose();
    this.group.removeFromParent();
  }
}
