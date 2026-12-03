// The owner's tuning: numbers changed without touching the code. A tuning is a document of the same shape as the
// tables (../tables) — { TUNING: { hero: { integrity: 120 } }, POWERS: { ember: { damage: [12, 16] } }, … } — laid
// over them: only numbers that are already there are changed, each by a number; anything else in the document is
// left out (a name that does not exist, a text where a number is, a list of another length). Pure JavaScript.

/** Lays `patch` over `table` (changed in place). → how many numbers were changed. */
export function applyTuning(table, patch) {
  let n = 0;
  if (!table || !patch || typeof table !== 'object' || typeof patch !== 'object') return 0;
  for (const k of Object.keys(patch)) {
    if (!Object.hasOwn(table, k)) continue;
    const was = table[k], now = patch[k];
    if (typeof was === 'number') { if (typeof now === 'number' && Number.isFinite(now) && now !== was) { table[k] = now; n++; } }
    else if (Array.isArray(was)) {
      if (!Array.isArray(now) || now.length !== was.length) continue;
      if (was.every((v) => typeof v === 'number')) { for (let i = 0; i < was.length; i++) if (typeof now[i] === 'number' && Number.isFinite(now[i]) && now[i] !== was[i]) { was[i] = now[i]; n++; } }
      else for (let i = 0; i < was.length; i++) n += applyTuning(was[i], now[i]);
    } else if (was && typeof was === 'object') n += applyTuning(was, now);
  }
  return n;
}

/** What differs between a table and what it was (`before`: a copy made earlier): a tuning that makes the one from the other. */
export function diffTuning(before, after) {
  if (typeof after === 'number') return after !== before ? after : undefined;
  if (Array.isArray(after)) return JSON.stringify(after) !== JSON.stringify(before) ? after : undefined;
  if (!after || typeof after !== 'object') return undefined;
  const out = {};
  for (const k of Object.keys(after)) { const d = diffTuning(before?.[k], after[k]); if (d !== undefined) out[k] = d; }
  return Object.keys(out).length ? out : undefined;
}
