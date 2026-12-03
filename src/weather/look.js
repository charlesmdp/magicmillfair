// The light of the valley for an hour and a weather: what the shared uniforms of the game (render/globals.js,
// render/Atmosphere.js) are worth when the sun is at such a height and the sky in such a state. The fair's own
// afternoon (LOOK) is the day of this table: with the sun high and the sky clear, the weather changes nearly nothing.
//
//   lookFor({ sun: { alt, az }, moon: { alt, az, lit }, cover, wet, snow, fog, storm }) → the numbers below (V)
//
// Colours are linear, as in LOOK. The table gives them for a clear sky, by the height of the sun (degrees); clouds,
// rain, snow and fog then grey, dim and thicken what it gives.
import { LOOK } from '../render/Atmosphere.js';

const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a, b, v) => { const t = sat((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
/** A colour with some of its colour taken out (k = 1: a grey as bright). */
const grey = (c, k) => { const l = lum(c); return [lerp(c[0], l, k), lerp(c[1], l, k), lerp(c[2], l, k)]; };

// What the look is made of, and where each number sits in the list that is eased from one look to the next.
export const V = { sun: 0, sky: 3, ground: 6, fog: 9, glow: 12, zenith: 15, horizon: 18, cloud: 21, shade: 24, haze: 27, clouds: 30, stars: 33, size: 34 };

// A clear sky, by the height of the sun — sun: its light (colour × strength); zenith, horizon: the sky; sky,
// ground: the light that comes from all round, from above and from below; fog: the haze; glow: the haze towards
// the sun; cloud, shade: the lit and the shaded side of a cloud.
const DAY = {
  sun: mul(LOOK.sunColor, LOOK.sunIntensity), zenith: LOOK.skyZenith, horizon: LOOK.skyHorizon,
  sky: mul(LOOK.ambientSky, LOOK.ambientSkyIntensity), ground: mul(LOOK.ambientGround, LOOK.ambientGroundIntensity),
  fog: LOOK.fogColor, glow: LOOK.fogSunColor, cloud: LOOK.cloudColor, shade: LOOK.cloudShade,
};
const CLEAR = [
  [30, DAY],
  // the afternoon wears on: the light warms
  [16, { sun: [1.95, 1.62, 1.18], zenith: [0.1, 0.25, 0.62], horizon: [0.52, 0.62, 0.8], sky: [0.26, 0.33, 0.48], ground: [0.105, 0.088, 0.054], fog: [0.55, 0.64, 0.8], glow: [1.15, 0.85, 0.52], cloud: [1.0, 0.93, 0.84], shade: [0.5, 0.56, 0.7] }],
  // the golden hour: the sun is low, but what it touches glows (brighter than it truly is: the eye has grown used to the hour)
  [8, { sun: [2.25, 1.5, 0.8], zenith: [0.085, 0.2, 0.55], horizon: [0.6, 0.6, 0.72], sky: [0.29, 0.32, 0.46], ground: [0.15, 0.115, 0.07], fog: [0.62, 0.6, 0.7], glow: [1.6, 0.95, 0.48], cloud: [1.0, 0.82, 0.6], shade: [0.46, 0.44, 0.6] }],
  // orange on everything that faces it
  [3, { sun: [2.1, 1.0, 0.4], zenith: [0.075, 0.15, 0.45], horizon: [0.78, 0.5, 0.42], sky: [0.26, 0.25, 0.38], ground: [0.15, 0.1, 0.068], fog: [0.7, 0.5, 0.48], glow: [2.2, 0.95, 0.32], cloud: [1.0, 0.6, 0.4], shade: [0.42, 0.33, 0.5] }],
  // on the horizon
  [0, { sun: [1.3, 0.48, 0.17], zenith: [0.06, 0.115, 0.36], horizon: [0.82, 0.42, 0.32], sky: [0.2, 0.19, 0.31], ground: [0.105, 0.07, 0.055], fog: [0.64, 0.4, 0.42], glow: [2.2, 0.8, 0.26], cloud: [0.95, 0.46, 0.34], shade: [0.34, 0.25, 0.44] }],
  // gone: the sky still glows where it went down
  [-3, { sun: [0, 0, 0], zenith: [0.042, 0.08, 0.26], horizon: [0.6, 0.34, 0.34], sky: [0.13, 0.14, 0.25], ground: [0.05, 0.04, 0.045], fog: [0.4, 0.3, 0.42], glow: [1.5, 0.6, 0.3], cloud: [0.6, 0.36, 0.38], shade: [0.2, 0.18, 0.33] }],
  // the blue hour
  [-7, { sun: [0, 0, 0], zenith: [0.02, 0.038, 0.125], horizon: [0.17, 0.18, 0.33], sky: [0.085, 0.105, 0.2], ground: [0.026, 0.027, 0.04], fog: [0.12, 0.14, 0.27], glow: [0.4, 0.28, 0.34], cloud: [0.17, 0.17, 0.27], shade: [0.065, 0.075, 0.15] }],
  // night: never black — the light of the stars is enough to walk by
  [-13, { sun: [0, 0, 0], zenith: [0.0052, 0.011, 0.038], horizon: [0.026, 0.044, 0.1], sky: [0.058, 0.08, 0.155], ground: [0.016, 0.02, 0.034], fog: [0.026, 0.04, 0.09], glow: [0.05, 0.065, 0.12], cloud: [0.045, 0.058, 0.1], shade: [0.012, 0.017, 0.036] }],
];
const PARTS = ['sun', 'zenith', 'horizon', 'sky', 'ground', 'fog', 'glow', 'cloud', 'shade'];

/** The table above at a height of the sun. */
function clearAt(alt) {
  if (alt >= CLEAR[0][0]) return CLEAR[0][1];
  for (let i = 1; i < CLEAR.length; i++) {
    if (alt < CLEAR[i][0]) continue;
    const t = (alt - CLEAR[i][0]) / (CLEAR[i - 1][0] - CLEAR[i][0]), a = CLEAR[i][1], b = CLEAR[i - 1][1], out = {};
    for (const k of PARTS) out[k] = mix(a[k], b[k], t);
    return out;
  }
  return CLEAR[CLEAR.length - 1][1];
}

const MOON = [0.6, 0.72, 1.0]; // the colour of moonlight, as the eye takes it at night
const DEG = Math.PI / 180;
/** A direction in the world from a height and a bearing (degrees; north is -Z, east +X: as LOOK has it). */
export const aim = (alt, az, out = [0, 0, 0]) => {
  const a = az * DEG, e = alt * DEG;
  out[0] = Math.sin(a) * Math.cos(e); out[1] = Math.sin(e); out[2] = -Math.cos(a) * Math.cos(e);
  return out;
};

/**
 * The look. sun, moon: where they are (degrees; moon.lit 0…1); cover: the share of the sky under cloud (0…1); wet:
 * how hard it rains or snows (0…1); snow: the share of that which is snow (0 rain … 1 snow); fog (0…1); storm (0…1).
 * → { v: the numbers (see V), dir: where the light comes from, key: 'sun' | 'moon' | '' (which of them lights the
 *     valley), night (0…1) }
 */
export function lookFor({ sun, moon, cover = 0, wet = 0, snow = 0, fog = 0, storm = 0 }, out = { v: new Float32Array(V.size), dir: [0, 1, 0], key: '', night: 0 }) {
  const c = clearAt(sun.alt), v = out.v;
  const night = 1 - smooth(-9, -4, sun.alt); // (the moon takes over once the sun is well down)
  const moonUp = night * smooth(0, 7, moon.alt), moonLight = moonUp * (0.2 + 0.36 * moon.lit);
  const sunLit = lum(c.sun) > 1e-4;
  out.night = 1 - smooth(-12, -5, sun.alt);
  out.key = sunLit ? 'sun' : moonLight > 0.004 ? 'moon' : '';
  // where the light comes from: the sun down to where it goes out (the hills and the sea hide the rest), the moon
  // once it is well up; never from straight overhead (a shadow needs a side to fall on)
  // (with neither, the glow of the sky still sits where the sun went down)
  if (out.key === 'moon') aim(Math.min(84, Math.max(5, moon.alt)), moon.az, out.dir);
  else aim(Math.min(84, Math.max(-2.5, sun.alt)), sun.az, out.dir);
  let key = sunLit ? c.sun : mul(MOON, moonLight);

  // clouds: how much of the direct light they stop, how grey they make the sky
  const over = smooth(0.45, 1, cover); // overcast
  const day = smooth(-10, 2, sun.alt); // (a grey sky is pale by day, and at night a darker blue than the clear one)
  let dim = 0.9 * smooth(0.25, 1, cover) ** 1.4;
  dim = Math.max(dim, wet > 0 ? 0.9 + 0.07 * wet : 0, 0.97 * storm, 0.8 * fog);
  key = mul(grey(key, 0.5 * over), 1 - dim);
  // (a moonlit night is a little lighter all round — and one without a moon lighter still: the eye grows used to
  // the dark, and nobody should lose their way in the grass)
  const lift = 1 + 0.45 * moonLight * (1 - 0.6 * over) + 0.85 * out.night * (1 - moonUp);
  const heavy = sat(wet * (1 - snow) + 0.6 * storm); // how dark the clouds are with what they carry
  const drab = lerp(lum(c.zenith) * 2.4, lum(c.horizon) * 0.86, day) * (1 - 0.42 * heavy);
  const pale = [drab * lerp(0.72, 0.93, day), drab * lerp(0.86, 0.97, day), drab * lerp(1.3, 1.04, day)]; // the colour of an overcast sky at this hour
  let zenith = mix(c.zenith, mul(pale, 0.78), over), horizon = mix(c.horizon, pale, over);
  let sky = mul(mix(c.sky, mul(grey(c.sky, lerp(0.3, 0.75, day)), 1.1 - 0.52 * heavy), over), lift);
  let ground = mul(mix(c.ground, mul(grey(c.ground, 0.5), 1 - 0.45 * heavy), over), lift);
  let haze = mix(c.fog, mul(pale, 1 - 0.22 * heavy), over);
  let glow = mix(c.glow, haze, Math.max(dim, 0.4 * over));
  if (out.key === 'moon') glow = mix(haze, mul(MOON, 0.42), moonUp * (1 - dim) * 0.8);
  let cloud = mul(mix(c.cloud, mul(grey(c.cloud, 0.8), lerp(1, 0.74, day)), over), (1 - 0.34 * heavy) * lift);
  let shade = mul(mix(c.shade, mul(grey(c.shade, 0.6), 0.8), over), (1 - 0.3 * heavy) * lift);
  if (out.key === 'moon') { cloud = mix(cloud, mul(MOON, 0.34), 0.5 * moonUp * (1 - over)); }
  // how far one sees: rain and snow thicken the haze, a storm more
  let density = LOOK.fogDensity * (1 + 0.6 * over + 1.8 * wet * (1 + 0.9 * snow) + 1.6 * storm), falloff = LOOK.fogFalloff, base = LOOK.fogBase;
  // a storm: much darker, a little green
  if (storm > 0) {
    const k = 1 - 0.46 * storm, tint = [k * 0.94, k, k * 0.98];
    zenith = zenith.map((x, i) => x * tint[i] * 0.8); horizon = horizon.map((x, i) => x * tint[i]);
    sky = sky.map((x, i) => x * (1 - 0.3 * storm) * tint[i] / k); ground = mul(ground, 1 - 0.3 * storm);
    cloud = cloud.map((x, i) => x * tint[i] * 0.9); shade = shade.map((x, i) => x * tint[i] * 0.8); haze = haze.map((x, i) => x * tint[i]);
  }
  // snow: a cold white light from below, a whiter haze
  if (snow > 0 && wet > 0) {
    const k = snow * (0.5 + 0.5 * wet), l = lum(sky);
    ground = mix(ground, [l * 0.86, l * 0.92, l * 1.04], 0.85 * k);
    sky = mix(sky, mul([l * 0.96, l, l * 1.08], 1.2), 0.7 * k);
    haze = mix(haze, mul([1, 1.02, 1.07], lum(haze) * 1.16), 0.7 * k);
    horizon = mix(horizon, haze, 0.5 * k);
  }
  // fog: the valley fills with it — the hills stand out of it
  if (fog > 0) {
    const l = lum(haze) * 0.5 + lum(sky) * 1.25, white = [l * 0.97, l, l * 1.04];
    haze = mix(haze, white, fog); glow = mix(glow, white, 0.7 * fog);
    horizon = mix(horizon, white, fog); zenith = mix(zenith, mul(white, 0.96), 0.8 * fog);
    cloud = mix(cloud, white, 0.8 * fog); shade = mix(shade, mul(white, 0.9), 0.8 * fog);
    density = lerp(density, 0.0125, fog); falloff = lerp(falloff, 0.013, fog); base = lerp(base, 9, fog);
  }
  v.set(key, V.sun); v.set(sky, V.sky); v.set(ground, V.ground); v.set(haze, V.fog); v.set(glow, V.glow);
  v.set(zenith, V.zenith); v.set(horizon, V.horizon); v.set(cloud, V.cloud); v.set(shade, V.shade);
  v[V.haze] = density; v[V.haze + 1] = falloff; v[V.haze + 2] = base;
  // the clouds of the sky: where the noise turns to cloud (the lower, the more of them), how soft their edge, how bright
  v[V.clouds] = cover < 0.5 ? lerp(0.8, 0.45, cover / 0.5) : lerp(0.45, 0.12, (cover - 0.5) / 0.5);
  v[V.clouds + 1] = lerp(0.22, 0.34, over);
  v[V.clouds + 2] = 1;
  // the stars: at night, where no cloud, rain or fog hides them (the clouds themselves are taken off as they are drawn)
  v[V.stars] = out.night * (1 - 0.85 * Math.max(wet > 0 ? 1 : 0, fog, storm)) * (1 - 0.3 * moonUp * moon.lit);
  return out;
}

/** The fair's own afternoon, as the same list of numbers (what the look goes back to). */
export function fairLook(G, out = new Float32Array(V.size)) {
  const put = (c, at) => { out[at] = c.r ?? c.x; out[at + 1] = c.g ?? c.y; out[at + 2] = c.b ?? c.z; };
  put(G.uSunColor.value, V.sun); put(G.uSkyColor.value, V.sky); put(G.uGroundColor.value, V.ground); put(G.uFogColor.value, V.fog); put(G.uFogSunColor.value, V.glow);
  put(G.uSkyZenith.value, V.zenith); put(G.uSkyHorizon.value, V.horizon); put(G.uCloudColor.value, V.cloud); put(G.uCloudShade.value, V.shade);
  put(G.uFogParams.value, V.haze);
  out[V.clouds] = G.uCloudParams.value.x; out[V.clouds + 1] = G.uCloudParams.value.y; out[V.clouds + 2] = G.uCloudParams.value.w;
  out[V.stars] = 0;
  return out;
}

/** Writes such a list into the uniforms (the drift of the clouds and what else the weather leaves alone stay as they are). */
export function wearLook(G, v) {
  G.uSunColor.value.setRGB(v[V.sun], v[V.sun + 1], v[V.sun + 2]);
  G.uSkyColor.value.setRGB(v[V.sky], v[V.sky + 1], v[V.sky + 2]);
  G.uGroundColor.value.setRGB(v[V.ground], v[V.ground + 1], v[V.ground + 2]);
  G.uSkyZenith.value.setRGB(v[V.zenith], v[V.zenith + 1], v[V.zenith + 2]);
  G.uSkyHorizon.value.setRGB(v[V.horizon], v[V.horizon + 1], v[V.horizon + 2]);
  G.uCloudColor.value.setRGB(v[V.cloud], v[V.cloud + 1], v[V.cloud + 2]);
  G.uCloudShade.value.setRGB(v[V.shade], v[V.shade + 1], v[V.shade + 2]);
  const c = G.uCloudParams.value;
  c.x = v[V.clouds]; c.y = v[V.clouds + 1]; c.w = v[V.clouds + 2];
}
/** …and the haze, which a diver under the water borrows for a while (zones/places/deep): written apart. */
export function wearHaze(G, v) {
  G.uFogColor.value.setRGB(v[V.fog], v[V.fog + 1], v[V.fog + 2]);
  G.uFogSunColor.value.setRGB(v[V.glow], v[V.glow + 1], v[V.glow + 2]);
  const f = G.uFogParams.value;
  f.x = v[V.haze]; f.y = v[V.haze + 1]; f.z = v[V.haze + 2];
}
