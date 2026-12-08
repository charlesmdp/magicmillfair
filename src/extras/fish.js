// Fishing as an extra: by any water — the sea from the pier, the beach or the stones, the ponds, the pool of acid —
// one casts a line (the action key), waits for the float to go under, strikes, and fights what is on the hook: a bar
// one holds up round it until the line is in. Seventy-five things to catch (zones/games/fish/species.js), each kept
// in a book of one's own (this browser's), a better rod as the book fills; the others see the rod, the float and
// what one holds up. Its switch: RELEASE in src/app/config.js, off as it is delivered.
import { Fishing } from '../world/zones/games/fish/Fishing.js';
import { FISH, sizeWord, lengthWords, weightWords } from '../world/zones/games/fish/rules.js';
import { SPECIES, RARITY, WATERS, RODS, rodFor } from '../world/zones/games/fish/species.js';
import { keysHelp } from './help.js';

const KIND = 2; // (the relay's "kind" of what a fisher tells: the boats have 1, who plays what 15)
const SILENT = 2600; // ms without a word: that visitor fishes no more
const KEY = 'mmf.fish.book';
const NOVICE = 6; // kinds caught: under that, every step of a catch is said in the middle of the picture (after it, only the bite)
const TONE = ['', '#aab4bb', '#57c27a', '#4d9bf0', '#b06cf0', '#f6b93b'];
const COATS = ['', 'gold', 'atomic'], COAT_WORD = { gold: 'Golden', atomic: 'Atomic' };

const css = `
.fishing{position:fixed;inset:0;z-index:28;pointer-events:none;font:500 14px/1.4 system-ui,sans-serif;color:#f6efdc}
.fishing>*{pointer-events:auto}
.fishing.booked{z-index:31}
.fish-bar{position:absolute;right:max(18px,4vw);top:50%;transform:translateY(-50%);width:74px;height:min(46vh,300px);display:none}
.fish-bar.on{display:block}
.fish-track{position:absolute;left:0;top:0;bottom:0;width:44px;border-radius:14px;background:rgba(10,24,34,.78);border:2px solid rgba(246,239,220,.5);overflow:hidden}
.fish-zone{position:absolute;left:3px;right:3px;border-radius:10px;background:rgba(87,194,122,.55);border:2px solid #9cf0b8}
.fish-zone.out{background:rgba(240,90,70,.4);border-color:#ffb0a0}
.fish-it{position:absolute;left:50%;width:30px;height:16px;margin:-8px 0 0 -15px;background:#f6efdc;border-radius:60% 40% 40% 60%/60% 50% 50% 60%;box-shadow:0 0 0 2px rgba(10,24,34,.6)}
.fish-it:after{content:'';position:absolute;right:-9px;top:1px;border:7px solid transparent;border-left-color:#f6efdc;border-right-width:0}
.fish-fill{position:absolute;right:0;top:0;bottom:0;width:18px;border-radius:9px;background:rgba(10,24,34,.78);border:2px solid rgba(246,239,220,.5);overflow:hidden}
.fish-fill i{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(#ffe28a,#f6b93b)}
.fish-reel{position:absolute;right:max(18px,4vw);bottom:max(96px,14vh);width:104px;height:104px;border-radius:50%;border:3px solid #f6efdc;background:rgba(20,60,84,.82);color:#f6efdc;font:700 15px/1.15 system-ui,sans-serif;letter-spacing:.04em;display:none;touch-action:none;user-select:none;-webkit-user-select:none}
.fish-reel.on{display:block}
.fish-reel.now{background:#e2562f;animation:fish-now .28s infinite alternate}
.fish-coach{position:absolute;left:50%;top:21%;transform:translateX(-50%);display:none;text-align:center;pointer-events:none;padding:10px 20px 11px;border-radius:14px;background:rgba(10,24,34,.8);border:2px solid rgba(246,239,220,.45);color:#f6efdc;width:max-content;max-width:min(92vw,520px)}
.fish-coach.on{display:block}
.fish-coach b{display:block;font:800 25px/1.12 system-ui,sans-serif;letter-spacing:.01em}
.fish-coach span{display:block;margin-top:4px;font:500 14px/1.3 system-ui,sans-serif;color:#cfe3ee}
.fish-coach.now{background:#e2562f;border-color:#fff;animation:fish-coach .28s infinite alternate}
.fish-coach.now b{font-size:36px}
.fish-coach.now span{color:#fff;font-weight:700;font-size:16px}
@keyframes fish-coach{to{transform:translateX(-50%) scale(1.07)}}
.fish-reel:active,.fish-reel.held{background:#2d8a5a}
@keyframes fish-now{to{transform:scale(1.08)}}
.fish-open{position:absolute;left:calc(50% + 46px);top:54px;display:none;white-space:nowrap;font:600 12px/1 system-ui,sans-serif;letter-spacing:.04em;color:#f6efdc;background:rgba(20,26,30,.62);border:1px solid rgba(246,239,220,.4);border-radius:999px;padding:7px 12px}
.fish-open.on{display:block}
.fish-card{position:absolute;left:50%;bottom:max(120px,16vh);transform:translateX(-50%) translateY(14px);width:min(92vw,400px);padding:14px 18px 15px;border-radius:16px;background:rgba(14,26,36,.93);border:2px solid var(--tone,#aab4bb);box-shadow:0 10px 30px rgba(0,0,0,.45);opacity:0;transition:opacity .2s,transform .2s;pointer-events:none;text-align:center}
.fish-card.on{opacity:1;transform:translateX(-50%)}
.fish-card .fish-rare{font:700 11px/1 system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--tone)}
.fish-card h3{margin:6px 0 2px;font:700 23px/1.15 Georgia,'Times New Roman',serif;color:#fff6dd}
.fish-card .fish-size{font-weight:600;color:#cfe3ee}
.fish-card .fish-says{margin:8px 0 0;font-style:italic;color:#e9dfc6}
.fish-card .fish-tags{margin-top:9px;display:flex;gap:6px;justify-content:center;flex-wrap:wrap}
.fish-card .fish-tags b{font:700 11px/1 system-ui,sans-serif;letter-spacing:.06em;padding:5px 8px;border-radius:999px;background:#f6b93b;color:#2a1c05}
.fish-card .fish-tags b.rod{background:#57c27a;color:#06210f}
.fish-card .fish-next{margin-top:10px;font:600 12px/1.2 system-ui,sans-serif;letter-spacing:.05em;color:#b9cbd6;opacity:0;transition:opacity .3s}
.fish-card .fish-next.on{opacity:1}
.fish-book{position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,10,16,.6)}
.fish-book.on{display:flex}
.fish-book .fish-sheet{width:min(94vw,860px);max-height:min(88vh,720px);display:flex;flex-direction:column;border-radius:18px;background:#10202c;border:2px solid rgba(246,239,220,.35);box-shadow:0 16px 50px rgba(0,0,0,.6)}
.fish-book header{display:flex;align-items:baseline;gap:12px;padding:14px 18px 10px;border-bottom:1px solid rgba(246,239,220,.18)}
.fish-book header h2{margin:0;font:700 22px/1 Georgia,'Times New Roman',serif;color:#fff6dd}
.fish-book header p{margin:0;flex:1;color:#cfe3ee;font-size:13px}
.fish-book header button{font:600 13px/1 system-ui,sans-serif;color:#f6efdc;background:rgba(246,239,220,.12);border:1px solid rgba(246,239,220,.4);border-radius:999px;padding:7px 12px}
.fish-book .fish-grid{overflow:auto;padding:12px 14px 16px;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px}
.fish-book .fish-cell{padding:8px 10px 9px;border-radius:10px;background:rgba(246,239,220,.07);border-left:4px solid var(--tone)}
.fish-book .fish-cell b{display:block;font:700 14px/1.2 system-ui,sans-serif;color:#fff6dd}
.fish-book .fish-cell small{display:block;color:#b9cbd6;font-size:12px}
.fish-book .fish-cell.none{opacity:.62}
.fish-book .fish-cell.none b{color:#b9cbd6;font-weight:600}
@media (max-width:640px){.fish-bar{height:min(38vh,240px)}.fish-reel{width:92px;height:92px}.fish-coach b{font-size:20px}.fish-coach.now b{font-size:30px}}
@media (min-width:900px){.fish-bar{right:auto;left:calc(50% + 200px)}}
`;

export function attach(app) {
  const { world, player, hud } = app;
  const view = new Fishing(world).build();
  if (!document.getElementById('fishing-style')) { const st = document.createElement('style'); st.id = 'fishing-style'; st.textContent = css; document.head.append(st); }
  const ui = document.createElement('div');
  ui.className = 'fishing';
  ui.innerHTML = '<button type="button" class="fish-open">Fish book · J</button><div class="fish-bar"><div class="fish-track"><div class="fish-zone"></div><div class="fish-it"></div></div><div class="fish-fill"><i></i></div></div><button type="button" class="fish-reel">HOLD<br>TO REEL</button><div class="fish-coach" role="status"><b></b><span></span></div><div class="fish-card"><div class="fish-rare"></div><h3></h3><div class="fish-size"></div><p class="fish-says"></p><div class="fish-tags"></div><div class="fish-next"></div></div><div class="fish-book"><div class="fish-sheet"><header><h2>Fish book</h2><p></p><button type="button">Close</button></header><div class="fish-grid"></div></div></div>';
  document.body.append(ui);
  const q = (sel) => ui.querySelector(sel), bar = q('.fish-bar'), zone = q('.fish-zone'), it = q('.fish-it'), fill = q('.fish-fill i'), reel = q('.fish-reel'), card = q('.fish-card'), bookEl = q('.fish-book'), openBtn = q('.fish-open'), coach = q('.fish-coach'), next = q('.fish-next');

  // ---- the book: what was caught, kept in this browser — { n: [how many, the longest (mm), coats seen (1 gold, 2 atomic)] }
  const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
  let book = read();
  const kinds = () => Object.keys(book).filter((n) => SPECIES[n] && book[n]?.[0] > 0).length;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* no storage: the book lasts as long as the page */ } };
  const showBook = (on) => {
    bookEl.classList.toggle('on', on);
    ui.classList.toggle('booked', on); // (open, it is over everything of the stay — the button of the keys too)
    if (!on) return;
    if (keys) keysHelp(app).set(keys, { quiet: true }); // (the keys, if they are still up, are put away: H shows them again)
    const n = kinds(), rod = rodFor(n), next = RODS[rod + 1];
    q('.fish-book header p').textContent = `${n} of ${SPECIES.length} caught · your rod: ${RODS[rod][0]}${next ? ` — ${RODS[rod + 1][0]} at ${next[2]}` : ''}`;
    q('.fish-book .fish-grid').replaceChildren(...SPECIES.map((s) => {
      const e = book[s.n], cell = document.createElement('div'), b = document.createElement('b'), small = document.createElement('small');
      cell.className = `fish-cell${e ? '' : ' none'}`; cell.style.setProperty('--tone', TONE[s.rarity]);
      b.textContent = e ? s.name : '? ? ?';
      small.textContent = e ? `${RARITY[s.rarity]} · best ${lengthWords(e[1] / 10)} · ×${e[0]}${e[2] & 1 ? ' · golden' : ''}${e[2] & 2 ? ' · atomic' : ''}` : `${RARITY[s.rarity]} · ${s.waters.map((w) => WATERS[w]).join(', ')}`;
      cell.append(b, small);
      return cell;
    }));
  };
  q('.fish-book header button').onclick = () => showBook(false);
  bookEl.addEventListener('click', (e) => { if (e.target === bookEl) showBook(false); });
  openBtn.onclick = () => { showBook(!bookEl.classList.contains('on')); openBtn.blur(); };
  window.addEventListener('keydown', (e) => {
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.code === 'KeyJ' && run && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) showBook(!bookEl.classList.contains('on'));
    else if (e.code === 'Escape' && bookEl.classList.contains('on')) showBook(false);
  });

  // ---- a catch is landed: kept in the book, said on its card, told by a sound
  const landed = (hook) => {
    const c = hook.catch, s = SPECIES[c.n], before = kinds(), was = book[c.n], word = sizeWord(s, c.cm), tags = [];
    const e = (book[c.n] = was ? [...was] : [0, 0, 0]);
    e[0]++; if (c.cm * 10 > e[1]) e[1] = Math.round(c.cm * 10); e[2] |= COATS.indexOf(c.coat) > 0 ? 1 << (COATS.indexOf(c.coat) - 1) : 0;
    save();
    if (!was) tags.push(['', `NEW — ${kinds()} of ${SPECIES.length}`]);
    else if (c.cm * 10 > was[1]) tags.push(['', `Your longest yet`]);
    if (rodFor(kinds()) > rodFor(before)) tags.push(['rod', `New rod: ${RODS[rodFor(kinds())][0]}`]);
    card.style.setProperty('--tone', TONE[s.rarity]);
    q('.fish-card .fish-rare').textContent = `${RARITY[s.rarity]}${s.kind === 'thing' ? ' · lost property' : ''}`;
    q('.fish-card h3').textContent = [COAT_WORD[c.coat], word, s.name].filter(Boolean).join(' ');
    q('.fish-card .fish-size').textContent = `${lengthWords(c.cm)} · ${weightWords(c.kg)}`;
    q('.fish-card .fish-says').textContent = c.says;
    q('.fish-card .fish-tags').replaceChildren(...tags.map(([cls, text]) => { const b = document.createElement('b'); b.className = cls; b.textContent = text; return b; }));
    next.textContent = app.input?.isTouch ? 'Tap the round button: cast again · push the stick: stop' : 'Space: cast again · walk away: stop';
    card.classList.add('on'); // (it stays as long as the catch is held up: the frame takes it away — a timer would not know when)
    app.audio?.play(s.rarity >= 4 || c.coat ? 'victory' : !was ? 'rank' : 'coin', { volume: 0.7 });
    if (app.me?.emote) { app.me.emote(2); app.presence?.sendEmote?.(2); } // (thumbs up)
    app.fishCaught?.(hook); // (for whoever keeps a count)
  };

  // ---- a stay by the water
  let run = null, keys = '';
  const io = {
    play: (name, options) => app.audio?.play(name, options),
    note: (text, ms = 2200) => hud.note(text, ms),
    splash: (x, y, z, strength = 1) => world.ripples?.splash(app.engine.time, x, y, z, strength),
    seed: () => (api.seeds.length ? api.seeds.shift() : (Math.random() * 0xffffffff) >>> 0),
    rod: () => rodFor(kinds()),
    caught: landed,
    say: (state, hook, at) => app.presence?.sendThing?.(KIND, state, [at.x, at.y, at.z, hook ? hook.catch.n : 0, hook ? hook.catch.cm : 0, rodFor(kinds()), hook ? COATS.indexOf(hook.catch.coat) : 0]),
  };
  const busy = () => !!app.fair?.session || player.dead || !!player.driver || !!player.seat || player.riding || player.swimming || !player.grounded || Object.values(app.labGames || {}).some((g) => g.run?.());
  const leave = () => {
    if (!run) return;
    const s = run;
    run = null;
    s.drop(player);
    hud.setRun(null);
    keysHelp(app).clear(); keys = '';
    for (const el of [bar, reel, openBtn, coach, card, next]) el.classList.remove('on');
    reel.classList.remove('now', 'held');
    showBook(false);
    player.vel.set(0, 0, 0);
  };
  const start = (spot) => {
    if (run || busy()) return null;
    const at = spot || view.spot(player.pos.x, player.pos.y, player.pos.z, player.yaw);
    if (!at || !app.me) return null;
    run = view.open(player, io, at, app.me);
    player.driver = run;
    for (const el of [reel, openBtn]) el.classList.add('on');
    keys = app.input?.isTouch
      ? 'The float goes under: press the round button · then hold it to reel in — keep what is on the hook inside the green bar · a twitch is not a bite: wait · push the stick to walk away'
      : 'The float goes under: Space (or E) · then hold Space to reel in — keep what is on the hook inside the green bar · a twitch is not a bite: wait · J: the fish book · walk away to stop';
    keysHelp(app).set(keys, { quiet: true }); // (kept for the asking — H, the button: what to do is said step by step in the middle of the picture, and five lines over it hid it)
    return run;
  };
  // (the round button: a press strikes, a hold reels in — the mouse or a finger)
  const press = (e) => { e.preventDefault(); if (!run) return; reel.classList.add('held'); run.held = true; if (run.state !== 'fight') run.strike(); };
  const lift = () => { reel.classList.remove('held'); if (run) run.held = false; };
  reel.addEventListener('pointerdown', press);
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) reel.addEventListener(ev, lift);

  // (asked after the world's own actions and the games': fishing is what the action key means only where nothing else is)
  world.actionSources.push((p) => {
    if (run) return run.state === 'bite' ? { label: 'Strike!', run: () => run.strike() } : run.state === 'show' ? (run.ready ? { label: 'Cast again', run: () => run.strike() } : null) : run.state === 'fight' ? null : { label: 'Reel in and go', run: leave };
    if (busy()) return null;
    const at = view.spot(p.pos.x, p.pos.y, p.pos.z, p.yaw);
    return at ? { label: `Cast a line — ${WATERS[at.water]}`, run: () => start(at) } : null;
  });

  // ---- the others who fish: their rod, their float, what they hold up
  const others = new Map(); // visitor → { gear, state, at (when last heard), held }
  let wired = null;
  const wire = () => {
    const p = app.presence;
    if (!p || wired === p) return;
    wired = p;
    p.on('thing', (e) => {
      if (e.kind !== KIND || !Array.isArray(e.d) || e.d.length < 7) return;
      const [x, y, z, n, cm, rod, coat] = e.d, state = e.run | 0, root = app.avatars?.items?.get(e.id)?.character?.root;
      let o = others.get(e.id);
      if (!state || !root || !SPECIES[n]) { if (o) { view.remove(o.gear); others.delete(e.id); } return; }
      if (!o) others.set(e.id, (o = { gear: view.gear(root, Math.min(4, Math.max(0, rod | 0))), state: 0, held: '' }));
      view.setRod(o.gear, Math.min(4, Math.max(0, rod | 0)));
      o.at = performance.now();
      if (state === 3) {
        const key = `${n}:${cm}:${coat}`;
        if (o.held !== key) {
          o.held = key; view.stow(o.gear); view.hold(o.gear, n, Math.min(SPECIES[n].size[2], Math.max(SPECIES[n].size[0], cm)), COATS[coat] || '');
          // (what is worth telling: the rare ones, and a coat)
          const peer = p.peers.get(e.id);
          if (peer?.name && (SPECIES[n].rarity >= 4 || COATS[coat])) hud.note(`${peer.name} landed ${COATS[coat] ? `a ${COAT_WORD[COATS[coat]].toLowerCase()} ` : 'a '}${SPECIES[n].name}!`, 4200);
        }
      } else { if (o.held) { o.held = ''; view.drop(o.gear); } view.place(o.gear, x, y, z, state === 2 ? 0.12 : 0, state === 2 ? 0.1 : 0.5); }
      o.state = state;
    });
    p.on('leave', (peer) => { const o = others.get(peer.id); if (o) { view.remove(o.gear); others.delete(peer.id); } });
  };

  world.zones.push({
    update: (dt) => {
      wire();
      view.update(dt);
      const now = performance.now();
      for (const [id, o] of others) if (now - o.at > SILENT) { view.remove(o.gear); others.delete(id); }
      if (!run) return;
      if (player.dead || player.driver !== run || run.ended) { leave(); return; }
      const f = run.fight;
      if (run.state !== 'show') card.classList.remove('on'); // (the line is in the water again: the card of the last catch goes)
      bar.classList.toggle('on', !!f);
      reel.classList.toggle('now', run.state === 'bite');
      reel.innerHTML = run.state === 'bite' ? 'STRIKE!' : run.state === 'fight' ? 'HOLD<br>TO REEL' : run.state === 'show' ? (run.ready ? 'CAST<br>AGAIN' : 'GOT IT!') : 'WAIT…';
      // what to do now, said in the middle of the picture: always when it bites (the one moment that does not wait);
      // every step of it to who has not caught much yet
      const touch = !!app.input?.isTouch, st = run.state, novice = kinds() < NOVICE;
      const say = st === 'bite' ? ['NOW!', touch ? 'tap the round button' : 'press Space']
        : !novice ? null
        : st === 'fight' ? [touch ? 'Hold the round button to reel in' : 'Hold Space to reel in', 'keep the fish inside the green — let go when it slips out']
        : st === 'show' ? null
        : run.nibble ? ['Not yet…', 'a nibble — wait for the float to go right under'] : ['Wait for a bite…', touch ? 'the float goes under, a bell rings: tap the round button at once' : 'the float goes under, a bell rings: press Space at once'];
      coach.classList.toggle('on', !!say); coach.classList.toggle('now', st === 'bite');
      if (say && coach.dataset.said !== say.join('|')) { coach.dataset.said = say.join('|'); coach.firstChild.textContent = say[0]; coach.lastChild.textContent = say[1]; }
      next.classList.toggle('on', st === 'show' && !!run.ready);
      if (f) {
        zone.style.top = `${(1 - f.bar - f.half) * 100}%`; zone.style.height = `${f.half * 200}%`;
        zone.classList.toggle('out', !f.inside);
        it.style.top = `${(1 - f.fish) * 100}%`;
        fill.style.height = `${f.line * 100}%`;
      }
      hud.setRun(run.state === 'bite' ? 'It bites — strike!' : run.state === 'fight' ? 'On the hook — keep it in the green bar' : run.state === 'show' ? 'Landed!' : `Fishing — ${WATERS[run.spot.water]} · ${RODS[io.rod()][0]}`);
    },
  });

  const api = { view, start, leave, run: () => run, seeds: [], book: () => book, kinds, wipe: () => { book = {}; save(); }, others };
  app.fishing = api;
  return api;
}
