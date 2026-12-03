// What an hour of MET Norway's forecast means for the valley, and how it is said in a line.
//
// MET names the weather of an hour with a symbol ('clearsky_day', 'lightrainshowers_night', 'heavysnowandthunder'…):
// a sky (clear, fair, partly cloudy, cloudy, fog), maybe something that falls (rain, sleet, snow — light, plain or
// heavy, in showers or not), maybe thunder. The symbol is read by what it contains, so that one MET adds later is
// still understood.

const sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * An hour of the forecast ({ symbol, cloud, wind, from, fog… }) → what the valley makes of it:
 * { sky: 'clear' | 'fair' | 'partly' | 'cloudy' | 'fog', falls: '' | 'rain' | 'sleet' | 'snow', power: 0 | 1 | 2,
 *   showers, thunder, cover (0…1), wet (0…1), snow (0…1: the share of what falls that is snow), fog (0…1),
 *   storm (0…1), wind (m/s), from (degrees) }
 */
export function readHour(hour = {}) {
  const code = String(hour.symbol || '').replace(/_(day|night|polartwilight)$/, '');
  const thunder = code.includes('thunder'), showers = code.includes('showers');
  const falls = code.includes('snow') ? 'snow' : code.includes('sleet') ? 'sleet' : code.includes('rain') ? 'rain' : '';
  const power = code.startsWith('light') ? 0 : code.startsWith('heavy') ? 2 : 1;
  const sky = code === 'fog' ? 'fog' : falls || thunder || code === 'cloudy' ? 'cloudy' : code === 'partlycloudy' ? 'partly' : code === 'fair' ? 'fair' : code === 'clearsky' ? 'clear' : '';
  // how much of the sky is under cloud: MET's own figure, kept within what its symbol shows — or guessed from it
  const share = Number.isFinite(hour.cloud) ? hour.cloud / 100 : NaN;
  const [lo, hi] = falls || thunder ? [showers ? 0.62 : 0.9, showers ? 0.82 : 1] : sky === 'clear' ? [0, 0.12] : sky === 'fair' ? [0.14, 0.34] : sky === 'partly' ? [0.4, 0.68] : sky === 'cloudy' || sky === 'fog' ? [0.86, 1] : [0, 1];
  const cover = Number.isFinite(share) ? Math.min(hi, Math.max(lo, share)) : sky ? (lo + hi) / 2 : 0.3;
  const fog = sky === 'fog' ? 1 : Number.isFinite(hour.fog) ? sat((hour.fog - 50) / 50) * 0.8 : 0;
  const wind = Number.isFinite(hour.wind) ? Math.max(0, hour.wind) : 3;
  return {
    sky: sky || (cover > 0.85 ? 'cloudy' : cover > 0.4 ? 'partly' : cover > 0.13 ? 'fair' : 'clear'), falls, power, showers, thunder,
    cover, wet: falls ? [0.34, 0.64, 1][power] : thunder ? 0.2 : 0, snow: falls === 'snow' ? 1 : falls === 'sleet' ? 0.5 : 0, fog, storm: thunder ? 1 : 0,
    wind, from: Number.isFinite(hour.from) ? hour.from : 250,
  };
}

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Does this browser count in Fahrenheit? (its language says where it is from) */
const fahrenheit = () => { try { return /-(US|BS|BZ|KY|PW|LR)\b/i.test(navigator.language || ''); } catch { return false; } };

/** The sky of an hour in a few words: 'light rain', 'a clear night', 'thunder and heavy rain'… */
export function skyWords(w, night = false) {
  if (w.falls) {
    const what = w.showers ? (w.falls === 'rain' ? 'showers' : `${w.falls} showers`) : w.falls;
    const said = `${['light ', '', 'heavy '][w.power]}${what}`;
    return w.thunder ? `thunder and ${said}` : said;
  }
  if (w.thunder) return 'thunder';
  if (w.sky === 'fog') return 'fog';
  if (w.sky === 'cloudy') return night ? 'an overcast night' : 'a grey sky';
  if (w.sky === 'partly') return night ? 'a night of broken cloud' : 'sun and cloud';
  if (w.sky === 'fair') return night ? 'a fair night' : 'fair weather';
  return night ? 'a clear night' : 'a clear sky';
}

/** 'a west wind', 'a strong south-west wind', 'hardly a breath of wind' — named by where it blows from. */
export function windWords(w) {
  const from = POINTS[Math.round((((w.from % 360) + 360) % 360) / 45) % 8];
  return w.wind < 1.5 ? 'hardly a breath of wind' : w.wind < 5.5 ? `a light ${from} wind` : w.wind < 10.8 ? `a ${from} wind` : w.wind < 17.2 ? `a strong ${from} wind` : `a ${from} gale`;
}

/** The line that is said: "Light rain, 9 °C, a west wind". `temp`: °C, or nothing. */
export function sayWeather(w, temp, night = false) {
  const sky = skyWords(w, night), t = Number.isFinite(temp) ? (fahrenheit() ? `${Math.round(temp * 1.8 + 32)} °F` : `${Math.round(temp)} °C`) : '';
  return `${sky[0].toUpperCase()}${sky.slice(1)}${t ? `, ${t}` : ''}, ${windWords(w)}`;
}

/** The hour of the day in a word, from the height of the sun (degrees) and whether it is still climbing. */
export function phaseOf(alt, rising) {
  return alt < -12 ? 'night' : alt < -4 ? (rising ? 'dawn' : 'dusk') : alt < 6 ? (rising ? 'sunrise' : 'sunset') : alt < 14 ? (rising ? 'morning' : 'golden') : 'day';
}
