// The gates of the private sky villages (server/villages.js). A village its holder made private is visited in a room
// of its own — `village-<its id>` for the relay: a room like any other (server/protocol.js), named from the village —
// which lets in only who comes with a ticket the server made for their browser: after its password, for its holder,
// for an administrator. With the first ticket the server hands a pass (good for twelve hours, for that browser and
// that password only): kept here, it is a ticket again without the password — at the next visit, when the line
// drops. A password changed makes every pass of before worthless. The server names the rooms with the same words.

/** How long the password of a village's gate may be (characters): asked of its holder, checked by the server. */
export const VILLAGE_PASSWORD = { min: 6, max: 60 };
/** The room of a village, by the village's id (sponsors.js: sponsorId) — '' for an id that would make no room. */
export const villageRoom = (id) => (/^[a-z0-9-]{1,40}$/.test(String(id || '')) ? `village-${id}` : '');
/** The village a room is the room of — its id —, or '' for any other room. */
export const villageOfRoom = (name) => /^village-([a-z0-9-]{1,40})$/.exec(String(name || ''))?.[1] || '';

const KEY = 'mmf.gates';
const kept = () => { try { const all = JSON.parse(localStorage.getItem(KEY) || '{}'); return all && typeof all === 'object' ? all : {}; } catch { return {}; } };
/** The pass this browser holds for a village ('' for none, or one that has run out). */
export function villagePass(id) {
  const p = kept()[id];
  return p && typeof p.pass === 'string' && p.until > Date.now() ? p.pass : '';
}
/** Keeps the pass the server gave for a village (`until`: when it runs out, ms) — '' forgets it. */
export function keepVillagePass(id, pass, until = Date.now() + 12 * 3600_000) {
  try {
    const all = kept(), now = Date.now();
    for (const [k, p] of Object.entries(all)) if (!(p?.until > now)) delete all[k]; // (those that ran out go)
    if (pass) all[id] = { pass: String(pass).slice(0, 600), until }; else delete all[id];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* no storage: the password is asked again next time */ }
}
