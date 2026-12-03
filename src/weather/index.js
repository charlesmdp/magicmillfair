// The weather where the visitor is — and the hour it is there: rain, snow, fog, wind, storm, night, sunrise,
// sunset. A choice of each visitor, in the settings, off until they ask: nothing of this folder is fetched before
// (main.js imports it the first time the switch goes on), and whoever never asks downloads, draws and runs none
// of it. Switched off again, the fair's own afternoon is put back exactly as it was, without a reload.
//
// What it does, once on:
//   · asks the game's server for the weather (GET /api/weather — server/weather.js: MET Norway's forecast for the
//     town the connection comes from; the page never talks to MET, and nothing of the place is kept), and again
//     when that answer has run out — never more often than every ten minutes, not at all while the tab is hidden;
//   · works out where the sun and the moon are from the visitor's own clock and the place the server answered
//     with (sun.js) — no server for that;
//   · turns hour and weather into the light of the valley (look.js) and wears it: the shared uniforms of the game
//     (render/globals.js) — sun or moon, sky, haze, clouds, wind — are driven from here, nothing in the shaders of
//     the world is changed; the rain and the snow (fall.js), the stars and the lightning (sky.js), their sounds
//     (sound.js) are its own;
//   · says in a line what it found ("Light rain, 9 °C, a west wind — as where you are").
//
// What it costs while on: the look is worked out every two seconds (a few dozen sums) and written to the uniforms
// then — every frame only while it changes, during a flash of lightning or in gusts; rain or snow is one draw call
// (a few thousand small sheets placed by the graphics card), the rings on the ponds another, the stars a third at
// night. The shadows follow the sun: the map of the whole valley is drawn again each time the light has turned a
// fraction of a degree — every 45 seconds or so (100 on a phone), a few milliseconds each.
//
//   const weather = await attach(app);   weather.set(true);   weather.set(false);
//   weather.force({ hour: 21, symbol: 'rain', wind: 12 })   — the tools (and whoever tunes it): see force() below.
import * as THREE from 'three';
import { G } from '../render/globals.js';
import { sunAt, moonAt, starTurn } from './sun.js';
import { V, lookFor, fairLook, wearLook, wearHaze } from './look.js';
import { Fall } from './fall.js';
import { NightSky } from './sky.js';
import { WeatherSound } from './sound.js';
import { readHour, sayWeather, skyWords, phaseOf } from './words.js';

const EVERY = 2; // s: how often the look is worked out again (the sun moves a quarter of a degree a minute)
const ASK_LEAST = 10 * 60_000, ASK_MOST = 3 * 3600_000; // ms between two questions to the server, whatever it says
const AGAIN = [2 * 60_000, 5 * 60_000, 15 * 60_000, 30 * 60_000]; // …and after an answer that was no weather
const TURN = 0.0016; // radians: the light has turned enough for the shadows to be drawn again (a tenth of a degree)
const JUMP = 0.02; // …so far at once that it is no longer the course of the sun: the light dips, turns, comes back
const SNOW = [0.8, 0.84, 0.9]; // the colour of ground under snow

/** A slow swell that never repeats (0…1): the gusts. */
const gustAt = (t) => 0.5 + 0.26 * Math.sin(t * 0.71) + 0.15 * Math.sin(t * 1.93 + 1.7) + 0.09 * Math.sin(t * 4.7 + 0.4);
/** How hard the trees and the grass are blown (the game's own breeze is 1) for a wind in m/s. */
const blowOf = (wind) => Math.min(3.2, 0.36 + 0.128 * wind);

export function attach(app) {
  const { engine, world, hud } = app, scene = engine.scene, tier = engine.tier;
  const BASE = import.meta.env.BASE_URL;
  const fall = new Fall(tier), night = new NightSky(tier), sound = new WeatherSound(app.audio);
  const st = {
    on: false, // the visitor wants it
    live: false, // the look of the valley is this module's (it is hooked into the frame)
    place: null, hours: null, until: 0, // what the server answered: where, the hours, when to ask again
    forced: null, // what a tool asked for instead (force())
    said: '', word: '', failed: 0, timer: 0, key: '', device: '',
  };
  let fair = null; // the fair's own afternoon, kept to be put back
  const cur = new Float32Array(V.size), goal = { v: new Float32Array(V.size), dir: [0, 1, 0], key: '', night: 0 };
  const dirNow = new THREE.Vector3(), dirTo = new THREE.Vector3(), windTo = new THREE.Vector2();
  let fade = 1, fadeTo = 1; // how much of the direct light shows: it dips while the light turns far at once
  let clock = 0, baked = -1e9, stale = false, blow = 1, blowTo = 1, gusty = false, snowNow = 0, snowTo = 0, sense = readHour(), moving = true, wasUnder = false;
  const flash = { t: 9, pulses: [], next: 8 };
  const minBake = tier.phone || tier.quality === 0 ? 100 : 45; // s between two bakes of the shadows along the course of the sun
  const terrainColors = () => world.terrain?.material?.uniforms?.uLayerColor?.value || [];
  const waters = () => Object.values(world.water?.materials || {});

  // ---------------------------------------------------------------- the hour and the weather it is, where the visitor is
  const nowMs = () => {
    const f = st.forced;
    if (f && Number.isFinite(f.at)) return f.at;
    if (f && Number.isFinite(f.hour)) {
      // (an hour of the day by the sun of the place: noon is when it is highest there)
      const lon = placeNow()?.lon || 0, day = Math.floor(Date.now() / 86_400_000) * 86_400_000;
      return day + (f.hour - lon / 15) * 3_600_000;
    }
    return Date.now();
  };
  const placeNow = () => (st.forced && Number.isFinite(st.forced.lat) && Number.isFinite(st.forced.lon) ? { lat: st.forced.lat, lon: st.forced.lon } : st.place);
  /** The hour of the forecast that is running (the last one begun), with what a tool forced over it. */
  const hourNow = (ms) => {
    let h = null;
    for (const one of st.hours || []) { if (one.t * 1000 <= ms || !h) h = one; else break; }
    const f = st.forced;
    return f ? { ...(h || {}), ...Object.fromEntries(['symbol', 'temp', 'wind', 'from', 'cloud', 'fog'].filter((k) => f[k] !== undefined).map((k) => [k, f[k]])) } : h;
  };

  /** Works the look out again: the sun, the moon, the hour of the forecast → where the light goes (goal), what falls, what is heard. */
  function plan() {
    const place = placeNow(), ms = nowMs(), hour = hourNow(ms);
    if (!st.on || !place || !hour) {
      // nothing to show (switched off, or no weather to be had): the fair's own afternoon
      goal.v.set(fair.vec); goal.key = ''; goal.night = 0;
      dirTo.copy(fair.dir); windTo.set(fair.wind.x, fair.wind.y); blowTo = fair.wind.z; gusty = false; snowTo = 0;
      fall.set(0, 0, 0, 0); sound.set(0, 0); sense = readHour();
      st.phase = '';
      return;
    }
    const f = st.forced || {}, sun = f.sun || sunAt(ms, place.lat, place.lon), moon = f.moon || moonAt(ms, place.lat, place.lon);
    sense = readHour(hour);
    lookFor({ sun, moon, cover: sense.cover, wet: sense.wet, snow: sense.snow, fog: sense.fog, storm: sense.storm }, goal);
    dirTo.set(goal.dir[0], goal.dir[1], goal.dir[2]);
    // the wind: where it blows to (MET says where it comes from; north is -Z here, east +X), how hard — a storm blows in gusts
    const to = (sense.from + 180) * Math.PI / 180, wind = Math.max(sense.wind, sense.storm ? 11 : 0);
    windTo.set(Math.sin(to), -Math.cos(to));
    blowTo = blowOf(wind);
    gusty = wind > 9 || sense.storm > 0;
    fall.set(sense.wet, sense.snow, windTo.x * wind, windTo.y * wind);
    sound.set(sense.wet * (1 - sense.snow), wind);
    snowTo = sense.snow > 0.9 ? Math.min(1, 0.55 + 0.45 * sense.wet) : 0;
    night.turn(starTurn(ms, place.lon), place.lat);
    st.phase = phaseOf(sun.alt, sun.az < 180);
    st.sun = sun; st.moon = moon; st.hour = hour;
    // said when it comes on, and when the sky changes
    const words = skyWords(sense, st.phase === 'night');
    st.word = sayWeather(sense, hour.temp, st.phase === 'night');
    if (words !== st.said) {
      const first = !st.said;
      st.said = words;
      const text = first ? `${st.word} — as where you are.` : `The weather has turned where you are: ${st.word[0].toLowerCase()}${st.word.slice(1)}.`;
      if (!st.forced) { hud.note(text, 7000); if (first) hud.addChat?.('✦', 5, text, true); }
      st.note = text;
    }
    hud.weatherSay?.(`${st.word}.`);
  }

  // ---------------------------------------------------------------- wearing it
  const bake = (time) => { G.uSunDir.value.copy(dirNow); world.bakeShadows(); baked = time; stale = false; st.bakes = (st.bakes || 0) + 1; };
  /** The haze is the diver's while they are under the water (zones/places/deep): left alone then, taken back after. */
  const under = () => !!app.dive?.place?.under;
  function wear(time) {
    wearLook(G, cur);
    G.uSunColor.value.multiplyScalar(fade);
    if (!under()) wearHaze(G, cur);
    night.show(cur[V.stars], engine.height * engine.pixelRatio);
    // (the big red button bends the trees by itself while its blast passes: Blast.js)
    if (!app.blast?.active) G.uWind.value.z = blow * (gusty ? 0.72 + 0.56 * gustAt(time) : 1);
  }
  /** The snow that lies: the ground far off whitens (near by it keeps its grass: only the colours the ground fades to with the distance are the weather's to change). */
  function lay() {
    const list = terrainColors();
    for (let i = 0; i < list.length && i < fair.layers.length; i++) {
      const k = snowNow * (i === 4 ? 0.6 : 0.92), o = fair.layers[i]; // (4: bare rock — the steep faces keep some of it)
      list[i].set(o.x + (SNOW[0] - o.x) * k, o.y + (SNOW[1] - o.y) * k, o.z + (SNOW[2] - o.z) * k);
    }
  }
  /** The ponds and the sea ruffle with the wind and the rain. */
  function ruffle() {
    const k = 0.72 + 0.28 * Math.min(2.6, blowTo) + 0.25 * sense.wet;
    waters().forEach((m, i) => { const z = fair.ripples[i]; if (z !== undefined) m.uniforms.uRippleParams.value.z += (z * k - m.uniforms.uRippleParams.value.z) * 0.5; });
  }

  // ---------------------------------------------------------------- every frame, while it is on
  const zone = {
    update(dt, time, camera) {
      if ((clock -= dt) <= 0) { clock = EVERY; plan(); ruffle(); moving = true; sound.tick(gustAt(time)); quietBirds(); }
      else if (gusty && (zone.n = (zone.n || 0) + 1) % 12 === 0) sound.tick(gustAt(time));
      // the light turns: with the sun, in steps too small to see — or far at once (switched on or off, the moon taking
      // over): then it goes down first, turns in the dark, and comes back
      // (while neither sun nor moon lights the valley nothing shows where the light comes from: it turns unseen,
      // and the shadows are only drawn again when there is light to cast them)
      const off = dirNow.angleTo(dirTo), dark = (cur[V.sun] + cur[V.sun + 1] + cur[V.sun + 2]) * fade < 0.02;
      if (off > TURN) {
        if (dark && !st.leaving) { dirNow.copy(dirTo); G.uSunDir.value.copy(dirNow); stale = true; }
        else if (off < JUMP && !st.leaving) { if (time - baked > minBake) { dirNow.copy(dirTo); bake(time); } }
        else { fadeTo = 0; if (fade < 0.03 || dark) { dirNow.copy(dirTo); bake(time); fadeTo = 1; } moving = true; }
      } else if (fadeTo === 0) fadeTo = 1;
      if (stale && !dark) bake(time);
      // the look eases towards where it goes; nothing is written once it is there
      if (moving) {
        const k = 1 - Math.exp(-dt * 1.6);
        let far = Math.abs(fadeTo - fade) + Math.abs(blowTo - blow) + Math.abs(snowTo - snowNow);
        for (let i = 0; i < V.size; i++) { const d = goal.v[i] - cur[i]; cur[i] += d * k; far += Math.abs(d) * (i >= V.haze && i < V.haze + 2 ? 60 : 1); }
        fade += (fadeTo - fade) * Math.min(1, dt * 5);
        blow += (blowTo - blow) * k;
        const w = G.uWind.value;
        w.x += (windTo.x - w.x) * k; w.y += (windTo.y - w.y) * k;
        const l = Math.hypot(w.x, w.y) || 1; w.x /= l; w.y /= l;
        if (Math.abs(snowTo - snowNow) > 1e-4) { snowNow += (snowTo - snowNow) * Math.min(1, dt * 0.4); lay(); }
        if (far < 0.004) { cur.set(goal.v); fade = fadeTo; blow = blowTo; w.x = windTo.x; w.y = windTo.y; if (snowNow !== snowTo) { snowNow = snowTo; lay(); } moving = false; }
        wear(time);
      } else if (gusty && !app.blast?.active) G.uWind.value.z = blow * (0.72 + 0.56 * gustAt(time));
      // (back from under the water: the haze is the weather's again)
      const dived = under();
      if (wasUnder && !dived) wearHaze(G, cur);
      wasUnder = dived;
      const cave = !!app.player?.cave;
      lightning(dt, time, camera, cave);
      if (fall.busy) fall.update(dt, camera, engine.height * engine.pixelRatio, cave ? 0 : 1);
      // switched off: once the fair's own light is back, everything is given back and the frame is let go of
      if (st.leaving && !moving && off <= TURN && !fall.busy && !st.going) { st.going = true; Promise.resolve().then(leave); } // (once this frame is over)
    },
  };

  /** A storm: now and then the sky is lit — a bolt, the clouds, everything under them — and thunder follows, the later the further. */
  function lightning(dt, time, camera, cave) {
    if (sense.storm > 0 && !st.leaving && st.on) {
      if ((flash.next -= dt) <= 0) {
        flash.next = 5 + Math.random() * 11;
        flash.t = 0; flash.hold = flash.held || 0; flash.held = 0;
        flash.pulses = [[0, 1], [0.14 + Math.random() * 0.18, 0.35 + Math.random() * 0.35]]; // (it flickers once, no more: never a strobe)
        // (most of them where one is looking, so that the bolt is seen)
        const ahead = Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]);
        const far = 260 + Math.random() * Math.random() * 1500, yaw = Math.random() < 0.7 ? ahead + (Math.random() - 0.5) * 1.5 : Math.random() * Math.PI * 2;
        night.strike(camera.position.x, camera.position.z, yaw, far);
        sound.thunder(far / 340, 1 - Math.min(1, far / 1500));
        st.strikes = (st.strikes || 0) + 1;
      }
    }
    if (flash.t > 1.2) return;
    flash.t += dt;
    let f = 0;
    for (const [at, a] of flash.pulses) if (flash.t >= at) f = Math.max(f, a * Math.exp(-(flash.t - at) / 0.1));
    if (flash.t < flash.hold) f = 1; // (held bright: a tool takes its picture)
    if (flash.t > 1.2 || cave) f = 0;
    if (!moving) wearLook(G, cur), G.uSunColor.value.multiplyScalar(fade);
    night.light(f);
    if (f <= 0.004) return;
    G.uSkyColor.value.r += 0.5 * f; G.uSkyColor.value.g += 0.55 * f; G.uSkyColor.value.b += 0.7 * f;
    G.uGroundColor.value.r += 0.1 * f; G.uGroundColor.value.g += 0.11 * f; G.uGroundColor.value.b += 0.15 * f;
    G.uSkyZenith.value.r += 0.26 * f; G.uSkyZenith.value.g += 0.3 * f; G.uSkyZenith.value.b += 0.42 * f;
    G.uSkyHorizon.value.r += 0.34 * f; G.uSkyHorizon.value.g += 0.38 * f; G.uSkyHorizon.value.b += 0.5 * f;
    G.uCloudParams.value.w = cur[V.clouds + 2] * (1 + 2.4 * f);
  }

  /** At night and in the rain the birds of the day keep quiet (src/audio/Ambience.js: their next call is put off). */
  function quietBirds() {
    const a = app.audio?.ambience;
    if (!a?.next || !a.ctx || !(goal.night > 0.6 || sense.wet > 0.3)) return;
    const t = a.ctx.currentTime + 6;
    if (a.next[0] < t) a.next[0] = t;
    if (a.next[1] < t && goal.night > 0.6) a.next[1] = t; // (and the gulls, at night)
  }

  // ---------------------------------------------------------------- taking the valley, and giving it back
  function take() {
    if (st.live) { st.leaving = false; return; }
    const wind = G.uWind.value.clone();
    if (app.blast?.active) wind.z = app.blast._wind; // (bent by the blast just now: what it was before)
    fair = {
      keep: Object.fromEntries(['uSunDir', 'uSunColor', 'uSkyColor', 'uGroundColor', 'uFogColor', 'uFogSunColor', 'uFogParams', 'uSkyZenith', 'uSkyHorizon', 'uCloudParams', 'uCloudColor', 'uCloudShade'].map((k) => [k, G[k].value.clone()])),
      vec: fairLook(G), dir: G.uSunDir.value.clone(), wind,
      layers: terrainColors().map((c) => c.clone()), ripples: waters().map((m) => m.uniforms.uRippleParams.value.z),
    };
    if (under() && app.dive.place._fog) { const f = app.dive.place._fog; fair.keep.uFogColor.copy(f.color); fair.keep.uFogSunColor.copy(f.sun); fair.keep.uFogParams.copy(f.params); fairLook({ ...G, uFogColor: { value: f.color }, uFogSunColor: { value: f.sun }, uFogParams: { value: f.params } }, fair.vec); }
    cur.set(fair.vec); goal.v.set(fair.vec);
    dirNow.copy(fair.dir); dirTo.copy(fair.dir);
    fade = fadeTo = 1; blow = blowTo = wind.z; windTo.set(wind.x, wind.y); snowNow = snowTo = 0;
    scene.add(fall.group, night.group);
    world.zones.push(zone);
    st.live = true; st.leaving = false; clock = 0; moving = true;
  }
  function leave() {
    st.going = false;
    if (!st.live || !st.leaving) return; // (switched on again meanwhile)
    const at = world.zones.indexOf(zone);
    if (at >= 0) world.zones.splice(at, 1);
    fall.group.removeFromParent(); night.group.removeFromParent();
    night.show(0, 1); night.light(0);
    sound.stop();
    // exactly as it was — the shadows too, if the light is not yet where the fair's own sun stands
    const turned = stale || !G.uSunDir.value.equals(fair.keep.uSunDir);
    for (const k in fair.keep) { if (under() && /Fog/.test(k)) continue; G[k].value.copy(fair.keep[k]); }
    if (turned) world.bakeShadows();
    stale = false;
    if (under() && app.dive.place._fog) { const f = app.dive.place._fog; f.color.copy(fair.keep.uFogColor); f.sun.copy(fair.keep.uFogSunColor); f.params.copy(fair.keep.uFogParams); } // (given back when the diver comes up)
    const w = G.uWind.value;
    w.x = fair.wind.x; w.y = fair.wind.y; w.w = fair.wind.w;
    if (app.blast?.active) app.blast._wind = fair.wind.z; else w.z = fair.wind.z;
    terrainColors().forEach((c, i) => { if (fair.layers[i]) c.copy(fair.layers[i]); });
    waters().forEach((m, i) => { if (fair.ripples[i] !== undefined) m.uniforms.uRippleParams.value.z = fair.ripples[i]; });
    st.bakes = 0;
    st.live = false; st.leaving = false; st.said = ''; st.phase = '';
  }

  // ---------------------------------------------------------------- asking the server
  const later = (ms) => { clearTimeout(st.timer); st.timer = setTimeout(ask, ms); };
  async function ask() {
    clearTimeout(st.timer);
    if (!st.on || (st.forced && Number.isFinite(st.forced.lat))) return; // (a tool says where and what: nobody is asked)
    if (document.hidden) { st.due = true; return; } // (asked when the tab is looked at again)
    st.due = false;
    let body = null, status = 0;
    try {
      // (which browser asks: the server answers who holds the Game Pass — or an administrator, by their key)
      const res = await fetch(`${BASE}api/weather${st.device ? `?device=${encodeURIComponent(st.device)}` : ''}`, st.key ? { headers: { Authorization: `Bearer ${encodeURIComponent(st.key)}` } } : undefined);
      status = res.status;
      body = /json/.test(res.headers.get('content-type') || '') ? await res.json() : null;
    } catch { /* out of reach */ }
    if (!st.on) return;
    if (status === 200 && body && Array.isArray(body.hours) && body.hours.length && Number.isFinite(body.lat) && Number.isFinite(body.lon)) {
      st.place = { lat: body.lat, lon: body.lon }; st.hours = body.hours; st.failed = 0;
      st.until = Number.isFinite(body.until) ? body.until : 0;
      const now = app.updates?.now ? app.updates.now() : Date.now(); // (the server's clock, as near as the page knows it)
      later(Math.min(ASK_MOST, Math.max(ASK_LEAST, st.until - now)) + Math.random() * 30_000);
      clock = 0;
      return;
    }
    // no weather to be had: said once, in plain words; what was had before is kept while it lasts; asked again later
    const why = body?.nowhere ? 'this server cannot tell where you are' : status === 403 && body?.pass ? 'it comes with the Game Pass' : status === 429 ? 'it was asked too often' : status === 503 ? 'MET Norway cannot be asked just now' : 'the server could not be asked';
    // (an administrator is also told what the server says went wrong: "MET answered 403")
    const more = st.key && typeof body?.detail === 'string' ? ` — ${body.detail.slice(0, 120)}` : '';
    const text = st.hours ? '' : `The weather where you are is not to be had just now (${why}${more}): the fair keeps its own afternoon.`;
    if (text && !st.failed) { hud.note(text, 8000); hud.weatherSay?.(`${text} It will be asked again.`); }
    later(AGAIN[Math.min(st.failed++, AGAIN.length - 1)]);
  }
  const seen = () => { if (!document.hidden && st.on && st.due) ask(); };

  const api = {
    /**
     * Switch it on or off. `device`: which browser this is (the server answers who holds the Game Pass); `key`: an
     * administrator's key (the server answers it whatever is released, pass or no pass).
     */
    set(on, { key = '', device = '' } = {}) {
      on = !!on; st.key = key; st.device = device;
      if (on === st.on) return api;
      st.on = on;
      if (on) {
        take();
        document.addEventListener('visibilitychange', seen);
        if (!st.forced) hud.weatherSay?.('Asking what the weather is where you are…');
        if (!(st.hours && st.until > Date.now())) ask(); else clock = 0;
      } else {
        clearTimeout(st.timer);
        document.removeEventListener('visibilitychange', seen);
        hud.weatherSay?.('');
        if (st.live) { st.leaving = true; clock = 0; }
      }
      return api;
    },
    /**
     * For the tools, and for whoever tunes the look: the hour and the weather one says, instead of the real ones.
     *   force({ hour: 21.5, symbol: 'heavyrainandthunder', wind: 14, from: 270, temp: 9, cloud: 100, fog: 0, lat: 10, lon: 20 })
     * hour: of the day, by the sun of the place (12 = noon) — or `at`: a moment (ms) —, or `sun: { alt, az }` and
     * `moon: { alt, az, lit }` themselves; what is left out stays what it really is. `now: true`: at once, without
     * the few seconds the light takes to change. force(null): the real ones again.
     */
    force(what) {
      st.forced = what && typeof what === 'object' ? { ...what } : null;
      if (st.forced && Number.isFinite(st.forced.lat) && !st.hours) st.hours = [{ t: 0, symbol: 'clearsky_day', temp: 18, wind: 3, from: 250, cloud: 5 }];
      if (!st.live) return api;
      plan(); ruffle();
      clock = EVERY; moving = true;
      if (what?.now) settle();
      return api;
    },
    /** What it is doing (the tools read it). */
    state: () => ({
      on: st.on, live: st.live, place: placeNow(), phase: st.phase || '', key: goal.key, word: st.word, note: st.note || '', hour: st.hour || null, sun: st.sun || null, moon: st.moon || null,
      sense: { ...sense }, falling: { amount: fall.amount, snow: fall.snow, drops: fall.count, drawn: fall.mesh.visible }, stars: night.stars.visible, bakes: st.bakes || 0, strikes: st.strikes || 0,
      settled: !moving && dirNow.angleTo(dirTo) <= TURN && fade > 0.99, forced: !!st.forced,
    }),
    /** A bolt, now (the tools: a storm's lightning comes when it likes) — `hold`: kept at its brightest for that many seconds, for a picture. */
    strike(hold = 0) { flash.next = 0; flash.held = Math.min(1.1, hold); return api; },
    fall, night, sound,
  };
  /** Everything where it is going, at once (the tools: no waiting for the light to change). */
  function settle() {
    if (!st.live) return;
    if (st.leaving) plan();
    cur.set(goal.v); fade = fadeTo = 1; blow = blowTo; snowNow = snowTo; lay();
    G.uWind.value.x = windTo.x; G.uWind.value.y = windTo.y;
    fall.amount = fall.want.amount; fall.snow = fall.want.snow;
    if (dirNow.angleTo(dirTo) > 1e-5 || stale) { dirNow.copy(dirTo); bake(engine.time); }
    waters().forEach((m, i) => { const z = fair.ripples[i]; if (z !== undefined) m.uniforms.uRippleParams.value.z = z * (0.72 + 0.28 * Math.min(2.6, blowTo) + 0.25 * sense.wet); });
    wear(engine.time);
    moving = false;
    if (st.leaving) leave();
  }
  api.settle = settle;
  return (app.weather = api);
}
