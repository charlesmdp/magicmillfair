// Where the sun and the moon stand in the sky, for a moment and a place — the visitor's own clock and the place the
// server answered with are all it takes: no server is asked. Short formulas (those of the almanacs, cut down): good
// to a fraction of a degree for the sun, about a degree for the moon — the eye asks for no more.
//
//   sunAt(ms, lat, lon)  → { alt, az }        degrees: above the horizon, and round from north through east
//   moonAt(ms, lat, lon) → { alt, az, lit }   lit: the share of its disc that is in the light (0 new … 1 full)
const RAD = Math.PI / 180, DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12); // the days are counted from noon on 1 January 2000
const TILT = 23.4397 * RAD; // the tilt of the Earth
const SUN_FAR = 149_598_000; // km

const turn = (deg) => ((deg % 360) + 360) % 360;

/** Right ascension and declination (radians) → where that is in the sky of a place: { alt, az } in degrees. */
function seenFrom(d, lat, lon, ra, dec) {
  const H = (280.16 + 360.9856235 * d + lon) * RAD - ra, phi = lat * RAD; // (the hour angle: how far past the south it has turned)
  const alt = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)); // (from the south, towards the west)
  return { alt: alt / RAD, az: turn(az / RAD + 180) };
}

function sunCoords(d) {
  const M = (357.5291 + 0.98560028 * d) * RAD;
  const L = M + (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M) + 102.9372 + 180) * RAD; // where it is along its yearly round
  return { ra: Math.atan2(Math.sin(L) * Math.cos(TILT), Math.cos(L)), dec: Math.asin(Math.sin(L) * Math.sin(TILT)) };
}

function moonCoords(d) {
  const L = (218.316 + 13.176396 * d) * RAD, M = (134.963 + 13.064993 * d) * RAD, F = (93.272 + 13.22935 * d) * RAD;
  const l = L + 6.289 * RAD * Math.sin(M), b = 5.128 * RAD * Math.sin(F);
  return {
    ra: Math.atan2(Math.sin(l) * Math.cos(TILT) - Math.tan(b) * Math.sin(TILT), Math.cos(l)),
    dec: Math.asin(Math.sin(b) * Math.cos(TILT) + Math.cos(b) * Math.sin(TILT) * Math.sin(l)),
    far: 385_001 - 20_905 * Math.cos(M), // km
  };
}

export function sunAt(ms, lat, lon) {
  const d = (ms - J2000) / DAY, s = sunCoords(d);
  return seenFrom(d, lat, lon, s.ra, s.dec);
}

export function moonAt(ms, lat, lon) {
  const d = (ms - J2000) / DAY, s = sunCoords(d), m = moonCoords(d);
  // (how much of it is lit: from the angle between the two, as the Earth sees them)
  const apart = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(SUN_FAR * Math.sin(apart), m.far - SUN_FAR * Math.cos(apart));
  return { ...seenFrom(d, lat, lon, m.ra, m.dec), lit: (1 + Math.cos(inc)) / 2 };
}

/** The local sidereal time of a place (degrees): how far the sky of the stars has turned. */
export const starTurn = (ms, lon) => turn(280.16 + 360.9856235 * ((ms - J2000) / DAY) + lon);
