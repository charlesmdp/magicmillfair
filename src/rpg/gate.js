// The door of the RPG (the page /rpg — rpg.html). A few lines, fetched before anything heavy: is the RPG open? The
// owner's switch `rpg` says (src/app/config.js; off as delivered) — an administrator gets in either way, to work on
// it first; a development page with no server behind it is always let in. Only then is the game itself fetched
// (./main.js: the engine, the world, the robot). Whoever is not let in downloads none of it.
import './ui/rpg.css';
import { hasApi, checkAdminKey } from '../net/api.js';

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const box = document.querySelector('.rpg-gate'), line = box.querySelector('.rpg-gate-line'), bar = box.querySelector('.rpg-gate-bar i');

async function allowed() {
  const served = await hasApi();
  // (plain files with no server behind them have no switch: nothing is open there. A development page always is.)
  const key = served ? read('mmf.admin') : null;
  const admin = !!key && (await checkAdminKey(key)).ok;
  return { open: import.meta.env.DEV || admin || served?.release?.rpg === true, admin };
}

allowed().then(async (who) => {
  if (!who.open) {
    box.classList.add('shut');
    line.innerHTML = 'The expeditions have not set out yet.<br /><a href="./">Back to the fair</a>';
    document.documentElement.dataset.rpg = 'shut';
    return;
  }
  const { start } = await import('./main.js');
  await start({ canvas: document.getElementById('view'), ui: document.getElementById('rpg'), admin: who.admin, progress: (p, text) => { bar.style.width = `${Math.round(p * 100)}%`; if (text) line.textContent = text; } });
  box.classList.add('gone');
  document.documentElement.dataset.rpg = 'open';
}).catch((err) => {
  console.error('[rpg]', err);
  box.classList.add('shut');
  line.textContent = 'The shell would not wake. Reload the page — or try the "Light" quality (?q=low).';
  document.documentElement.dataset.rpg = 'failed';
});
