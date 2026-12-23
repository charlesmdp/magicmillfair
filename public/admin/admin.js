// The back office of the fair (see index.html). Everything is asked of the game's API with the key as a header;
// nothing a visitor wrote is ever read as HTML (it is set as text), and no other site is spoken to.
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const KEEP = 'mmf.office.key';
  const mem = { get: (k, s) => { try { return (s ? sessionStorage : localStorage).getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* private mode */ } }, del: (k) => { try { sessionStorage.removeItem(k); } catch { /* private mode */ } } };
  let key = '', me = { owner: false, boards: [] }, blobs = [];

  /** A request to the API with the key: { ok, status, body }. Never throws. */
  async function api(path, { method = 'GET', body } = {}) {
    try {
      const res = await fetch(path, { method, cache: 'no-store', headers: { Authorization: `Bearer ${encodeURIComponent(key)}`, ...(body !== undefined && { 'Content-Type': 'application/json' }) }, ...(body !== undefined && { body: JSON.stringify(body) }) });
      const json = /json/.test(res.headers.get('content-type') || '') ? await res.json().catch(() => null) : null;
      return { ok: res.ok, status: res.status, body: json };
    } catch { return { ok: false, status: 0, body: null }; }
  }
  let toastTimer = 0;
  function toast(text, bad = false) {
    const t = $('toast');
    t.textContent = text; t.classList.toggle('bad', bad); t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), 4200);
  }
  const said = (res, done) => { if (res.ok) toast(done); else toast(res.body?.error || (res.status === 403 ? 'The server said no: this key may not do that.' : 'That did not work. Try again in a moment.'), true); return res.ok; };
  const when = (ms) => (ms ? new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—');
  const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;
  const empty = (box, text) => { box.textContent = ''; box.append(el('div', 'empty', text)); };
  const button = (label, cls, run) => { const b = el('button', cls, label); b.type = 'button'; b.onclick = async () => { b.disabled = true; try { await run(); } finally { b.disabled = false; } }; return b; };
  const item = (title, small, ...acts) => {
    const row = el('div', 'item'), text = el('div', 'grow');
    text.append(typeof title === 'string' ? el('b', '', title) : title);
    if (small) text.append(el('small', '', small));
    row.append(text);
    if (acts.length) { const box = el('div', 'acts'); box.append(...acts); row.append(box); }
    return row;
  };
  /** A picture only an administrator may see (what awaits approval): fetched with the key, shown from memory. */
  async function picture(url) {
    try {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${encodeURIComponent(key)}` } });
      if (!res.ok || !/^image\/(png|jpeg|webp)$/.test(res.headers.get('content-type') || '')) return null;
      const src = URL.createObjectURL(await res.blob());
      blobs.push(src);
      const img = el('img'); img.alt = ''; img.src = src;
      return img;
    } catch { return null; }
  }

  // ---------------------------------------------------------------------------------------------- the releases
  const SWITCH = {
    slide: ['Mostly Down — the water slide', 'The new ride, from the cliffs to the sea.'],
    pond: ['The Endless Pond', 'Three circuits on the Great Pond: fifteen seconds, twenty, then as long as one can.'],
    boats: ['Harbor Heaven', 'Radio-controlled boats racing on the Great Pond: three laps against three others.'],
    hill: ['Jump the Logs', 'Up a long slope while logs, barrels and boulders roll down it — a start every ten seconds.'],
    crack: ['Bouncy Rock', 'Up a cleft between two needles of rock in the sea, from wall to wall.'],
    hollow: ['The Nuclear Cave', 'A race flown under the ground: one lap of a great cave where waste was buried, against the clock.'],
    waves: ['Big Tsunami', 'A bank of sand off the north beach, and the sea that comes in: one jumps what comes, for as long as one can.'],
    lava: ['No Touch Lava!', 'A volcano off the head of the pier: basalt columns, and lava that only rises — a round every ten seconds.'],
    stones: ['The stepping stones to the volcano', 'On: a wicket opens in the railing at the far end of the pier, behind the big wheel; a stair goes down to the sea, and stones lead from it, one after the other, to the foot of the volcano — where one asks to play: the arch of No Touch Lava!, its board of scores and the board of its sponsors stand there then, and no longer on the pier (a board at the wicket says where the stair leads). Who misses a stone swims, and climbs out on the next. It needs No Touch Lava! (above) to be on: without the volcano nothing is built.'],
    hive: ["Bee Fly", 'Four combs over a net, in a clearing of the wood south of the Great Pond: the wax one stands on gives way, and the bees take it apart too.'],
    flip: ['Mostly Up & Down', 'A machine along the pier: one runs by oneself and turns gravity over — a thousand metres, a start every ten seconds.'],
    spiral: ['Spiral of Death', 'A track wound round a tower in the bay: nineteen turns of obstacles, up to its bell — a save at every landing.'],
    cars: ['Karting Simulator', 'Radio-controlled cars raced on a table by the acid pond, seen from above: three laps against three others.'],
    golf: ['Balthazar Golf', 'Nine holes of crazy golf round the acid pond, each the valley in miniature.'],
    ages: ["War Through the Ages", "A toy battlefield in the west meadow, south of the cars' table: two armies on one road, from the stone age to the atom — robots that fight by themselves, turrets, a great blow an age, and an age to reach before the other does. The fastest victory."],
    raft: ["Wild River", "A raft down 650 m of river in its own canyon, north of the golden dog: pools, rapids, rocks, falls — a start every ten seconds."],
    walls: ["Run the Walls", "A ruin one crosses by running along its walls, from wall to wall, and winding time back after a fall."],
    sneak: ["Robots Can See You", "Alleys patrolled by robots that see: one slips through unseen."],
    mine: ["Little Mine Train", "A mine cart through the mountains: lean, brake, jump the gaps."],
    coaster: ["Hold the Rails!", "A roller coaster one drives oneself through every mountain: stray from the rails and one falls."],
    cross: ['Look Both Ways', 'A lane-crossing game of the fair\'s own: an old causeway that goes on for ever, far out over the sea. One hops from lane to lane — wrecks that still drive themselves, mine trains, pontoons where the deck is gone, belts that carry one along — with a sweeper coming up behind; a glowing battery saves one once. A start leaves every twelve seconds: who asks together crosses the same traffic and sees the others. Its arch stands in the south-west corner of the west meadow; its board counts the lanes crossed.'],
    herd: ['The Rusty Herd', 'A stampede of the fair\'s own, in real 3D: a canyon of red rock that never ends, far out west, and a great herd of machines that were beasts of burden thundering down it, all around one. One rides one of them — a plough ox, a strider, a drill boar, a crane mammoth, a spring hare, a boiler tortoise, each with its pace, its patience and its ways —, steers it between the walls, the rocks and the others, and leaps from its back onto another before it has had enough and throws its rider: a ring marks the back one would land on, a bar says how much the beast has had of its rider. One finger does it all — held, it is one\'s grip and steers; let go, and one leaps, a lasso ahead of one. A beast one stays on long enough is tamed and joins one\'s stable (kept in the browser): twelve sorts to tame, a rare gilded one of each kind among them. The canyon changes colour every six hundred metres. A start leaves every fifteen seconds: who asks together rides the same herd and sees the others. Its arch stands in the south-west corner of the west meadow; its board counts the metres ridden.'],
    tree: ['Up the Tall Tree', 'An ascent of the fair\'s own, for several: a tree as tall as a tower stands alone on an islet far out at sea, and those who live on it help one up — a giraffe lifts one on its head to the first branches, toucans carry one across, a sloth goes up and down its vine, a monkey throws one twice as high as one jumps, a snake stretched between two twigs is a step for as long as it holds; bees go to and fro across the way. One climbs round the trunk (the camera goes round with the climber) to the nest, fifty-four metres up; a fall stops on the shelf below. A start leaves every twenty seconds: who asks together climbs the same tree, and races. Its arch is the third of the row in the south-west corner of the west meadow; its board keeps the best times.'],
    high: ['Higher Ground', 'A board game of the fair\'s own, played life-size, for one, two or three: in the valley, on the grass inside the loop of the quads\' track under Lookout Hill, a mosaic of twenty-one squares, three metres each, on a terrace of marble that whoever passes sees. Every player has two robots — robots like the visitors, in a toga and a laurel wreath, a drape in the colour of their player, each on a disc of that colour. A turn is a step to a square beside one\'s robot (one storey up at the most), then a storey built on a square beside where it now stands: a reactor tower of white stone, each storey ringed in the colour of its height (blue, gold, red) — and on a third storey a glowing core, which seals the tower. Whoever steps up onto a third storey wins; whoever has no turn left is out. One plays with the pointer alone: one of one\'s robots, a square lit green for its step, a square lit orange for what it builds; a line on the screen says at every moment what is to be done, and a drag turns the picture round the board. Before one clicks, the pointer shows what one would do — one\'s robot where it would stand, the storey where it would be built —, and a third storey somebody else could step up onto is framed in red. A table is made up every ten seconds with those who asked together (three at the most); alone, one plays a robot, at one of three levels that a button changes — and a robot plays on for whoever leaves a table. Whoever walks by sees the table that is played; when nobody plays, the board plays a game by itself. Its arch stands at the south edge of the terrace; its board counts the turns one took to win.'],
    empire: ['Robot Empire', 'A large conquest game on the map of the world, played on a screen of its own: an arch and a round map table in the west meadow, where one asks. The map is flat, like a page of an atlas: the real continents, 130 lands in seven regions, mountain ranges that shut the borders they run along, cities. Seven empires of robots that differ — the Russian, the French, the English, the Japanese, the American, the Brazilian, the African: what a robot and a galleon cost them, how they attack and defend, a way of their own. A year is four seasons, each played by all the empires at once: one gives one\'s orders, says OK, and everything moves together. Money comes every spring (lands, cities, whole regions) and is spent then: on robots — raised in cities, ten at a time —, galleons — which carry robots from a coast to any coast and fight nobody —, a fort, the militia of a free land beside one\'s own, which comes over with its land; a spy is sent in any season. Three levels of difficulty, chosen with one\'s empire. One plays with the pointer: a land of one\'s own, then the land its robots should go to — a neighbour by land, any other coast by galleon —, and a slider says how many go and what the chances are; the order is an arrow on the map, and waits for OK. Whoever holds 66 lands has the world. Alone against the six other empires, played by the game (the conquest is kept in the browser when one leaves), or at a table with other visitors: each who joins takes an empire, the game plays the rest, everybody gives their orders at the same time and a season is timed. Its board keeps the fastest conquests. Off: nothing of it is loaded.'],
    paint: ['Wet Paint', 'Paintball, of the fair\'s own, on our terrain: a field roped off on the sloping meadow north of the golf, its arch on its south side — trees and bushes, quads on their side, sheets of corrugated iron, drums, crates, tyres, a container in the middle. It is there for everybody once this is on: a visitor who walks by sees the match, and bumps into what stands there. A match every three minutes on the clock everybody shares — two teams in one, three in the next —, the same cover for every team. A team is three: paint-bots make up the number — robots like the visitors, who also fight each other —, and whoever comes walks into the match that is on, on the team that has the fewest (before a match one stands by another flag to play for it). One runs on foot, aims with the camera and fires balls of paint that fly in a slight arc and leave their splash where they land; twelve balls, then one reloads; who is hit is out for four seconds and comes back at their flag. The count of each team, the time, one\'s balls and who painted whom are written over the picture. Its board counts those one painted in a match.'],
    dash: ['The Dash', 'A race on foot against the clock: 250 metres from mark to mark, on one of ten courses along the ways of the valley — the lane, the pond, the race track, the seafront, the pier. Every ten minutes it is another course, and the arch one starts under is somewhere else: the star of the map says where. Its board of scores stands on the plaza.'],
    sanctuary: ['The Sanctuary', 'A great hall of pale stone under a dome, at the north of the west meadow: a mosque, a church and a synagogue round its middle, and a chant for who walks in.'],
    guide: ['Barnaby the butler', 'A robot in a dinner suit and a top hat by the carport of the mill: he greets whoever arrives and says which games are open, and that they are free to try.'],
    plane: ['A plane in the sky', 'Every five minutes an airliner crosses high over the oasis with its white trail; whoever looks at it reads what their robot thinks of it (“A plane?… Strange. Everything was supposed to have stopped.”).'],
    caves: ['The caves are safe places', 'In a cave, only those nearby hear what is said.'],
    stats: ['The game in figures', 'The counters, and the page /opendata.'],
    stars: ['Stars on the map', 'On: the big attractions wear a red star and their name on the map (M). Off: the map names its places only.'],
    arrival: ['The arrival, as the film opens', 'On: whoever walks in sees the whole oasis first — from high over the sea —, and the camera comes down and round onto their robot, as the trailer opens: five seconds and a half the first time, four for who has been here. A key, a click or a finger cuts it short. For those who walk in from then on. Off: the camera goes straight to the robot\'s back, in two seconds and a half, as it always did.'],
    newsBoards: ['The boards of what is new', 'On: three wooden boards by the poppy field say what changed lately (src/app/news.js). Off: they are taken away, posts and roofs with them — at once, in every browser, without a refresh.'],
    sponsors: ['The sponsors', 'On: the fair shows and sells its sponsors\' places — the panel over each board of scores, the banners of the gondolas, the roofs of the beach huts, the backdrop of the shooting gallery, the boards of five, the Trading Post, the wall of thanks, their cards in the shop, the page /sponsors. Off: none of it, at once, in every browser, without a refresh — every panel is painted plain, nothing is said about sponsors and nothing of theirs is sold; the pages of the site follow within the hour. What sponsors hold is kept and is back the moment this goes on again. The plaques of the companions and the sky villages are not touched: they have their own switches.'],
    plaqueWall: ['The wall of the companions', 'On: 324 more plaques (no. 73 to 396), $20 each, paid once, on four wooden galleries in the cliff round the golden dog, and a library stair up to them. Off: none of it — the 72 plates round the plinth stay; the plates already paid for are kept, and come back with it. Without a refresh, either way.'],
    sky: ['The sky villages', 'Hidden: nothing of them. Soon: their gate is there, closed. Open: everything.'],
    userRooms: ['Rooms made by players', 'Off: nothing of them — no card in the shop, no path that answers. On: an account can buy a room of its own ($199, once, for good): reached by its link only, fifty visitors, a password if its owner wants one, its own boards of scores.'],
    freeRooms: ['Rooms by address', 'Off: only the common rooms exist (you still get in anywhere). On: any name written in the address (?room=a-name) is a room of its own, free.'],
    dive: ['Diving, and a secret cave under the sea', 'On: where the water is deep a swimmer can go under and swim freely — the sea is seen from below, with its weed and its fish — and somewhere under the bay a cave is to be found. The rock that stands over it, in the south-east of the bay, has palms on its top: one swims to its landing and walks up. Off: nothing of it is loaded or drawn.'],
    weapons: ['Toy weapons', 'On: anybody can draw a toy — a cork gun, a spark zapper (the C key, or a button on a phone) — and fire at the other robots: one that is hit falls as after a strange mushroom, stands again where it fell, and is out of reach for a few seconds. Nothing happens in a game, in a cave, in The Sanctuary or by the mill.'],
    bar: ['The Velvet Gasket — the hidden cabaret', 'A cave of its own behind a slab of rock at the foot of the southern cliff, a small red lantern its only sign: a doorman who takes three flowers, a counter where a glass of “Alcooil” costs one, and a stage where a tin diva takes off her hat, her plates and her panels — cogs and springs, nothing else. On no map.'],
    regulars: ['The regulars — robots the fair runs itself', 'On: robots of the fair\u2019s own go about the common rooms so that nobody arrives in an empty valley — they walk, run, sit, swim, ride the big wheel, race quads, try the booths, hop up the stones of Mostly Up, dive from the tower, fly in the theatre, and visit the temple, the secret cove, the golden statue… — each its own way, never the same round twice. How many goes with the hour, between the two numbers below; who they are changes with every visit — a name is there for a few days at the most, then is not. Fewer of them as visitors come, none in a room a player made or in a private village. They send nothing to the server and count in no figure. You are shown which they are (a BOT badge over their names, "bot" in Who is here — where two buttons hide them from that list and from the maps); visitors are not. Off: they are gone at once.'],
    regularsLeast: ['The regulars — how many at the quietest hour', 'A number from 0 to 120: about how many of them a common room holds at the quietest hour of the valley (before dawn, by the clock of the server: UTC). As delivered: 10.'],
    regularsMost: ['The regulars — how many at the busiest hour', 'A number from 0 to 120: about how many of an evening (around 19:00 UTC; the end of the week a little more, some days less). The room goes between the two numbers as the hours go, give or take a few, and holds one fewer for every visitor in it. As delivered: 110. The same number twice: about that many at every hour.'],
    regularScores: ['The regulars — on the boards of the games', 'On: the boards of the games show scores of theirs among the visitors\u2019 — a few a day on each game, none anybody would envy, never more than six lines of a list. They are worked out by each page and never kept by the server: the scores on this page (Scores) are the visitors\u2019 alone, and so is every figure. Off — as delivered —: the boards show the visitors\u2019 scores only.'],
    regularsFollow: ['The regulars — following a visitor to a game', 'On: now and then one of them — one, never a band — follows a visitor who goes to race the quads, to a booth of the pier, to the big wheel, to the flying theatre or to the stones of the climb, and plays there too. Off — as delivered —: each keeps to its own round.'],
    fish: ['Fishing', 'On: by any water — the sea from the pier, the beach or the stepping stones, the ponds, the pool of acid — the action key casts a line. One waits for the float to go under, strikes, and fights what is on the hook by keeping it inside a bar. Fifty-five fish and animals and twenty lost things, each with its name and its size (some golden, some atomic); a book of one\'s own to fill, and a better rod as it fills. The others see the rod, the float and what one holds up.'],
    arena: ['The arena', 'On: a round timber ring stands on piles right before the wall of thanks, where the terrace of the north-western meadow ends — a ramp leads up to it from the terrace. On its floor stones, trees and mounds rise and sink all the time: one hides behind them from what the others throw. Under its arch one asks to come in: one chooses a class of the RPG and four of its powers, and when two to five robots are in — thirty seconds later, or as soon as all have said they are ready — they fight each other; the last one standing wins the round. Alone, one may spar with machines — or fight the five champions of the fair, robots the visitor\'s own page plays, one after the other, each better than the last. Who watches from the gallery sees the powers. The files of the RPG are fetched only when somebody walks in. Off: nothing of it is built or loaded.'],
    galleons: ['The galleons', 'On: four great sailing ships lie at anchor out at sea, beyond the volcano — the bay is left to the swimmers and the small boats. Each has its name on a board at the far end of the pier (the south corner of its rail, behind an arch that says THE GALLEONS, under a mast that flies a pennant): there the action key gives one the helm, and one is aboard at once. The map shows the place with a star. One sails the open sea (more sail, less sail, the rudder) — three hundred metres by five hundred and seventy, with five reefs to turn behind and shelter, and islands far off —, looks to one side and fires that side\'s guns where the marks lie on the water. A ship that has nothing left goes down, and its captain is back on the pier. One is not only at the helm: the action key leaves the wheel, and one walks her decks, climbs the shrouds of the main mast to the nest, takes the wheel again. Two more galleons sail a round of that sea by themselves, and fire back. The others see every ship and every broadside, from the pier too. Off: nothing of it is built or loaded.'],
    under: ['Still Humming', 'A cave under the oasis: what one finds opens new ways, and the others watch it live on a big screen.'],
    weather: ['The weather where you are — with the Game Pass', 'On: the settings of the game show every visitor a switch, "The weather where you are" — a thing of the Game Pass: whoever holds the pass may switch it on, the others see it marked "Game Pass" and are shown the pass when they press it (the fifth line of the pass then reads as given, no longer "coming"). Switched on, the valley takes the weather and the hour of their own place: rain, snow, fog, wind, storm, night, sunrise, sunset (the forecast of MET Norway, asked by the server for the town their connection comes from; nothing of it is kept). Nobody else downloads or draws anything of it. Off: the setting is not offered — you still see it in your own settings, to try it first.'],
    rpg: ['The RPG — at the address /rpg', 'Machines to fight west of the valley, components to find, a shell to build: laid over the game, at the address /rpg — the fair itself with its games, its settings and its visitors, and the fight where the wild land begins. On: everybody who opens /rpg gets it. Off — as delivered —: /rpg is simply the fair; you get the RPG there all the same (once your key is known to this browser: /admin in the chat), to try it first. Nothing of it is fetched by who does not get it. Until the server referees the fights (docs/rpg), keep it off for visitors.'],
    rpgEverywhere: ['The RPG — part of the fair', 'On: the RPG is laid over the fair for everybody, at / as at /rpg. Off — as delivered —: only at /rpg (see the switch above).'],
  };
  // (the switches that are games: one button puts them all off — as the game is delivered)
  const GAME_SWITCHES = ['slide', 'pond', 'boats', 'hill', 'crack', 'hollow', 'waves', 'lava', 'hive', 'flip', 'spiral', 'cars', 'golf', 'ages', 'raft', 'walls', 'sneak', 'mine', 'coaster', 'under', 'dash', 'cross', 'herd', 'tree', 'high', 'paint', 'empire'];
  async function showReleases() {
    const res = await api('/api/release');
    if (!res.ok) return;
    const { release, refresh, build } = res.body, box = $('switches');
    $('fact-build').textContent = build || 'unknown';
    box.textContent = '';
    {
      const lit = GAME_SWITCHES.filter((k) => release[k] === true), row = el('div', 'switch'), text = el('div');
      text.append(el('b', '', lit.length ? `${lit.length} game${lit.length === 1 ? ' is' : 's are'} switched on` : 'Every game is switched off'),
        el('small', '', lit.length ? `${lit.map((k) => (SWITCH[k] || [k])[0]).join(', ')}. As the game is delivered, every one of them is off: you switch on those you want, below.` : 'As the game is delivered: you switch on those you want, below.'));
      row.append(text);
      if (lit.length) {
        const all = el('button', 'warn', 'Switch every game off'); all.type = 'button';
        all.onclick = async () => { if (said(await api('/api/release', { method: 'POST', body: { set: Object.fromEntries(lit.map((k) => [k, false])) } }), `${lit.length} game${lit.length === 1 ? '' : 's'} switched off. Every room has been told.`)) showReleases(); };
        row.append(all);
      }
      box.append(row);
    }
    for (const [name, value] of Object.entries(release)) {
      const [title, hint] = SWITCH[name] || [name, ''];
      const row = el('div', 'switch'), text = el('div');
      text.append(el('b', '', title), el('small', '', hint));
      row.append(text);
      const set = async (v) => { if (said(await api('/api/release', { method: 'POST', body: { set: { [name]: v } } }), `${title}: ${v === true ? 'on' : v === false ? 'off' : v}. Every room has been told.`)) showReleases(); };
      if (typeof value === 'boolean') {
        const t = el('button', 'toggle'); t.type = 'button'; t.setAttribute('aria-pressed', String(value)); t.setAttribute('aria-label', title);
        t.onclick = () => set(!value);
        row.append(t);
      } else if (typeof value === 'number') {
        // (a number: typed, then set — the server refuses what it may not be)
        const form = el('form', 'number'), input = el('input'), ok = el('button', '', 'Set');
        input.type = 'number'; input.min = '0'; input.max = '120'; input.step = '1'; input.value = String(value); input.setAttribute('aria-label', title);
        ok.type = 'submit';
        form.onsubmit = (e) => { e.preventDefault(); const v = Math.round(Number(input.value)); if (input.value !== '' && Number.isFinite(v) && v !== value) set(v); };
        form.append(input, ok);
        row.append(form);
      } else {
        const stages = el('div', 'stages');
        for (const s of ['hidden', 'soon', 'open']) { const b = el('button', s === value ? 'on' : '', s[0].toUpperCase() + s.slice(1)); b.type = 'button'; b.onclick = () => { if (s !== value) set(s); }; stages.append(b); }
        row.append(stages);
      }
      box.append(row);
    }
    $('refresh-note').textContent = refresh ? `Last asked: ${when(refresh)}.` : 'Never asked yet.';
  }
  $('refresh-all').onclick = async () => {
    if (!confirm('Ask every open page to load itself again? Each does it at a safe moment, and its visitor comes back at the same spot.')) return;
    if (said(await api('/api/release', { method: 'POST', body: { refresh: true } }), 'Asked: every page refreshes at its next safe moment.')) showReleases();
  };
  $('announce-form').onsubmit = async (e) => {
    e.preventDefault();
    const text = $('announce').value.trim();
    if (!text) return;
    const res = await api('/api/announce', { method: 'POST', body: { text } });
    if (said(res, 'Said.')) { $('announce-note').textContent = `"${res.body.said}" — heard in ${res.body.rooms} room${res.body.rooms === 1 ? '' : 's'}.`; $('announce').value = ''; }
  };

  // ------------------------------------------------------------------------------------------------- the rooms
  async function showRooms() {
    const res = await api('/api/rooms');
    if (!res.ok) return;
    const { rooms, players, old, build, rules, base } = res.body, box = $('rooms');
    $('fact-here').textContent = String(players); $('fact-old').textContent = String(old); if (build) $('fact-build').textContent = build;
    // (the rules of the door: shown as they stand — not while the owner is typing in them)
    if (rules && !$('rules-form').contains(document.activeElement)) {
      for (const k of ['max', 'open', 'start', 'low']) { $(`rule-${k}`).value = rules[k]; if (k === 'max' && base) $(`rule-${k}`).max = base.max; }
      $('rules-note').textContent = base ? `The usual: at most ${base.max}, a new room at ${base.open}, starting under ${base.start}, quiet at ${base.low}. "At most" can be lowered here, never raised above ${base.max}.` : '';
    }
    if (!rooms.length) return empty(box, 'Nobody is connected right now.');
    box.textContent = '';
    const PHASE = { starting: 'starting: every newcomer goes there', live: 'takes newcomers', quiet: 'quiet: takes no newcomer' };
    for (const r of rooms) {
      const title = el('b', '', r.label && r.label !== r.name ? `${r.label} ` : r.name);
      if (r.label && r.label !== r.name) title.append(el('small', '', r.name));
      if (r.old) title.append(Object.assign(el('span', 'tag old', `${r.old} on an older version`)));
      box.append(item(title, `${r.players} visitor${r.players === 1 ? '' : 's'}${r.phase ? ` · ${PHASE[r.phase] || r.phase}` : ' · a room of its own'}`, Object.assign(el('a', '', 'Open it'), { href: `/?room=${encodeURIComponent(r.name)}`, target: '_blank', rel: 'noopener' })));
    }
  }
  // (the rooms that players made — only while they are switched on: the path does not answer otherwise)
  async function showUserRooms() {
    const res = await api('/api/urooms');
    $('urooms-box').hidden = !res.ok;
    if (!res.ok) return;
    const box = $('urooms'), rooms = res.body.rooms || [];
    // (the rooms whose boards can be read on the page of the high scores)
    const pick = $('scores-room'), chosen = pick.value;
    pick.textContent = '';
    pick.append(Object.assign(el('option', '', 'the world'), { value: '' }));
    for (const r of rooms) pick.append(Object.assign(el('option', '', `${r.name} — of ${r.owner}`), { value: r.id }));
    pick.value = rooms.some((r) => r.id === chosen) ? chosen : '';
    $('scores-room-box').hidden = !rooms.length;
    if (!rooms.length) return empty(box, 'None yet.');
    box.textContent = '';
    for (const r of rooms) {
      const title = el('b', '', `${r.name} `);
      title.append(el('small', '', r.id));
      if (r.state !== 'live') title.append(el('span', 'tag old', 'asleep'));
      const acts = el('span', 'acts');
      // (its own boards of scores: on the page of the high scores, with this room chosen)
      acts.append(button('Its boards', 'ghost small', () => { $('scores-room').value = r.id; location.hash = 'scores'; open('scores'); }));
      if (r.state === 'live') acts.append(Object.assign(el('a', '', 'Open it'), { href: `/?room=${encodeURIComponent(r.id)}`, target: '_blank', rel: 'noopener' }));
      box.append(item(title, `of ${r.owner} · since ${when(r.since)} · ${r.locked ? 'has a password' : 'no password'}${r.state !== 'live' && r.until ? ` · freed ${when(r.until)}` : ''}`, acts));
    }
  }
  $('rules-form').onsubmit = async (e) => {
    e.preventDefault();
    const body = {};
    for (const k of ['max', 'open', 'start', 'low']) if ($(`rule-${k}`).value !== '') body[k] = Number($(`rule-${k}`).value);
    const res = await api('/api/rooms/rules', { method: 'POST', body });
    if (said(res, 'The door follows these numbers from now on.')) { document.activeElement?.blur(); showRooms(); }
  };
  $('rules-reset').onclick = async () => { if (said(await api('/api/rooms/rules', { method: 'POST', body: { reset: true } }), 'Back to the usual numbers.')) showRooms(); };
  // (how many connections one address may have: in a room, in all, new ones a minute)
  async function showLimits() {
    const res = await api('/api/limits');
    if (!res.ok) return;
    const { limits, base, on } = res.body;
    if (!$('limits-form').contains(document.activeElement)) for (const k of ['room', 'total', 'minute']) $(`limit-${k}`).value = limits[k];
    $('limits-note').textContent = on ? `The usual: ${base.room} in one room, ${base.total} in all, ${base.minute} new ones a minute.` : 'Switched off on this server (ADDRESS_LIMITS=0): nothing is counted.';
  }
  $('limits-form').onsubmit = async (e) => {
    e.preventDefault();
    const body = {};
    for (const k of ['room', 'total', 'minute']) if ($(`limit-${k}`).value !== '') body[k] = Number($(`limit-${k}`).value);
    if (said(await api('/api/limits', { method: 'POST', body }), 'The door counts with these numbers from now on.')) { document.activeElement?.blur(); showLimits(); }
  };
  $('limits-reset').onclick = async () => { if (said(await api('/api/limits', { method: 'POST', body: { reset: true } }), 'Back to the usual numbers.')) showLimits(); };

  // ------------------------------------------------------------------------------------------------ the scores
  let boards = null;
  const scoreText = (unit, score) => {
    if (unit === 'time') { const s = score / 1000, m = Math.floor(s / 60); return `${m}:${(s - m * 60).toFixed(2).padStart(5, '0')}`; }
    if (unit === 'strokes') { const s = score % 1000; return `${Math.floor(score / 1000)} strokes (${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')})`; } // (the golf: strokes × 1000 + seconds)
    if (unit === 'found') { const s = 999_999 - (score % 1_000_000); return `${Math.floor(score / 1_000_000)} of 100 (${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')})`; } // (Still Humming: things found × 1,000,000, then 999,999 less the seconds to the last find)
    return unit === 'ms' ? `${score} ms` : score.toLocaleString('en-US');
  };
  // (every board at once, a card each: the first five of the period chosen — the rest behind "Show all")
  let period = 'all';
  const shownInFull = new Set(), FIRST = 5;
  async function showScores(reload = true) {
    // (the boards of the world — or those of a room a player made, chosen above: scores made in it, by its members)
    const ofRoom = $('scores-room').value;
    if (reload || !boards) { const res = await api(`/api/scores?board=all${ofRoom ? `&room=${encodeURIComponent(ofRoom)}` : ''}`); if (!res.ok) return; boards = ofRoom ? res.body.room?.boards || {} : res.body.boards; }
    for (const b of $('period').querySelectorAll('button')) b.classList.toggle('on', b.dataset.period === period);
    const box = $('scores'), all = $('scores-empty').checked;
    box.textContent = '';
    for (const id of Object.keys(boards)) {
      const info = me.boards.find((b) => b.id === id), name = info?.name || id, unit = info?.unit || 'points', list = boards[id]?.tops?.[period] || [];
      if (!list.length && !all) continue;
      const card = el('div', 'board'), head = el('div', 'board-head');
      card.dataset.board = id;
      head.append(el('b', '', name), el('span', 'count', list.length ? `${list.length} line${list.length > 1 ? 's' : ''}` : 'nobody'));
      card.append(head);
      (shownInFull.has(id) ? list : list.slice(0, FIRST)).forEach((e, i) => {
        const row = el('div', 'line'), refuse = button('Refuse', 'danger small', async () => {
          if (!confirm(`Take "${e.name}" off the board of ${name} (its four lists)?`)) return;
          if (said(await api(`/api/scores?board=${encodeURIComponent(id)}&name=${encodeURIComponent(e.name)}`, { method: 'DELETE' }), 'Taken off.')) showScores();
        });
        refuse.title = 'Refuse this line: the name comes off the four lists of this board';
        row.append(el('span', 'rank', `${i + 1}`), el('span', 'who', e.name), el('span', 'num', scoreText(unit, e.score)), ofRoom ? el('span') : refuse); // (a room's boards are its owner's to empty)
        card.append(row);
      });
      if (list.length > FIRST) card.append(button(shownInFull.has(id) ? 'Show the first five' : `Show all ${list.length}`, 'ghost small', () => { if (shownInFull.has(id)) shownInFull.delete(id); else shownInFull.add(id); showScores(false); }));
      box.append(card);
    }
    if (!box.children.length) empty(box, ofRoom ? 'Nobody has scored in this room for this period.' : 'Nobody on any board for this period.');
  }
  // (the scores the server played again and did not believe: the owner's to take, or to let go)
  async function showFlagged() {
    const res = await api('/api/flagged');
    if (!res.ok) return;
    const box = $('flagged'), list = res.body.flagged || [];
    if (!list.length) return empty(box, 'None: every great score came out of its game.');
    box.textContent = '';
    for (const f of list) {
      const info = me.boards.find((b) => b.id === f.board), decide = async (accept) => { if (said(await api('/api/flagged', { method: 'POST', body: { id: f.id, accept } }), accept ? 'On the board.' : 'Let go.')) { showFlagged(); if (accept) showScores(); } };
      const acts = el('span', 'row');
      acts.append(button('Take it', 'small', () => decide(true)), button('Let it go', 'ghost small', () => decide(false)));
      box.append(item(`${f.name} — ${info?.name || f.board}: ${scoreText(info?.unit || 'points', f.score)}`, `${f.why}${f.guest ? ' · no account' : ''} · ${when(f.at)}`, acts));
    }
  }
  for (const b of $('period').querySelectorAll('button')) b.onclick = () => { period = b.dataset.period; showScores(false); };
  $('scores-room').onchange = () => showScores(true);
  // (an administrator tries a room of one's own out: one for the account this browser is signed in to, for nothing)
  $('uroom-open').onclick = async () => {
    const device = (() => { try { return localStorage.getItem('mmf.device') || ''; } catch { return ''; } })();
    if (!device) return toast('Open the game in this browser first, and sign in to your account (Settings).');
    const res = await api('/api/urooms', { method: 'POST', body: { open: true, device } });
    if (res.ok) { toast(res.body.fresh ? `"${res.body.room.name}" is open: its link is below, and in the game under "Who is here".` : `Your account already has a room: "${res.body.room.name}".`); showUserRooms(); } else said(res, '');
  };
  $('scores-empty').onchange = () => showScores(false);

  // ---------------------------------------------------------------------------------- the sponsors, the plaques
  const placeName = (id) => {
    const [type, rest] = id.split(':');
    if (type === 'board') { const [game, n] = rest.split('-'); return `The panel of ${me.boards.find((b) => b.id === game)?.name || game}${n ? ` (place ${n})` : ''}`; }
    if (type === 'gondola') return `Gondola ${rest} of the big wheel`;
    if (type === 'hut') return `Beach hut ${rest} (by the pier)`;
    if (type === 'tarp') return 'The backdrop of Bullseye Alley';
    if (type === 'village') return `The sky village "${rest}"`;
    if (type === 'plaque') return `Plaque no. ${rest}${+rest > 72 ? ' (the wall of the companions)' : ''}`;
    return id;
  };
  let notifyKept = '', notifyMail = false; // (the address new sponsors are told to, as saved; can this server send e-mail)
  async function showSponsors() {
    // (and, for the owner, the address they are told of new sponsors at — and whether this server sends e-mail at all:
    // both asked before anything is emptied, so that two refreshes at once cannot mix their rows)
    const [res, n, t] = await Promise.all([api('/api/sponsors'), me.owner ? api('/api/notify') : null, me.owner ? api('/api/tax') : null]);
    if (!res.ok) return;
    if (t?.ok) showTax(t.body);
    for (const src of blobs.splice(0)) URL.revokeObjectURL(src);
    const { slots, refunds } = res.body, live = $('sponsors'), wait = $('plaques'), done = $('engraved'), back = $('refunds');
    live.textContent = wait.textContent = done.textContent = back.textContent = '';
    if (n?.ok) {
      $('notify-form').hidden = false;
      notifyKept = n.body.email || '';
      notifyMail = !!n.body.mail;
      if (document.activeElement !== $('notify-email')) $('notify-email').value = notifyKept;
      notifyTest();
      const told = $('notify-said');
      told.hidden = notifyMail;
      told.textContent = 'This server sends no e-mail yet: the three secrets of the e-mails are to be set where it runs (the README says how, under "E-mails").';
    }
    // (what they have put in: each place, and all of them together — a place paid by the month, every month begun)
    const paying = Object.values(slots).filter((s) => s.pays);
    // (of the places held now: a place let go — taken down, a subscription ended — is no longer counted here; the
    // money given back or kept is in the list of refunds below)
    $('sponsors-total').textContent = paying.length ? `The ${paying.length === 1 ? 'place' : `${paying.length} places`} held now ${paying.length === 1 ? 'has' : 'have'} brought in ${money(paying.reduce((n, s) => n + s.pays.total, 0))} so far${paying.some((s) => s.pays.monthly) ? ` — of which ${money(paying.filter((s) => s.pays.monthly).reduce((n, s) => n + s.pays.amount, 0))} comes in every month` : ''}.` : 'No place is paid for right now.';
    const paid = (s) => (s.pays ? (s.pays.monthly ? `${money(s.pays.amount)} a month · ${money(s.pays.total)} so far` : s.bid ? `bid ${money(s.pays.total)}` : `${money(s.pays.total)}, paid once`) : s.by === 'admin' ? 'filled in by hand' : '');
    const down = (id, s) => {
      const acts = [];
      // (nothing is given back by itself: the owner decides — at once, or later from the list of refunds)
      const take = (refund) => async () => {
        if (!confirm(refund ? 'Take this down and give the money back?' : s.sub ? 'Take this down? Its subscription stops: nothing more is charged. What was paid is kept.' : s.pay ? 'Take this down? The money is kept — you can still give it back afterwards, from the list of refunds below.' : 'Take this down?')) return;
        const out = await api(`/api/sponsors?slot=${encodeURIComponent(id)}${refund ? '&refund=1' : ''}`, { method: 'DELETE' });
        if (said(out, `Taken down${out.body?.refunded ? ', refunded' : ''}${out.body?.stopped ? ', its subscription stopped' : ''}.`)) showSponsors();
      };
      // (what it was paid with, at Stripe — a place filled in by hand was not —: its invoices, for the owner)
      if (me.owner && s.by !== 'admin') acts.push(button('Invoices', 'ghost small', () => showInvoices(id)));
      acts.push(button('Take down', 'danger small', take(false)));
      // (what can be given back: a bid, a place bought for good — its payment —, the month of a place held by the month)
      if ((s.pay || s.sub) && me.owner) acts.push(button('Take down and refund', 'ghost small', take(true)));
      return acts;
    };
    for (const [id, s] of Object.entries(slots).sort((a, b) => (b[1].at || 0) - (a[1].at || 0))) {
      const plaque = id.startsWith('plaque:');
      if (s.draft) {
        // (what awaits approval: only plaques nowadays)
        const row = item(`${placeName(id)} — "${s.draft.title}"`, [s.draft.subtitle, s.draft.url].filter(Boolean).join(' · '),
          button('Accept', 'small', async () => { if (said(await api('/api/sponsors', { method: 'POST', body: { slot: id, approve: true } }), 'Accepted: it is shown to everyone.')) showSponsors(); }),
          button('Refuse', 'ghost small', async () => { if (said(await api('/api/sponsors', { method: 'POST', body: { slot: id, approve: false } }), 'Refused: nothing is shown.')) showSponsors(); }));
        if (s.draft.logo) picture(s.draft.logo).then((img) => { if (img) row.prepend(img); });
        (plaque ? wait : live).append(row);
        continue;
      }
      const title = el('b', '', `${placeName(id)}${s.title ? ` — "${s.title}"` : ''}`);
      if (s.state !== 'live') title.append(el('span', 'tag', 'paid, nothing shown yet'));
      // (how many times its site was opened from the game: counted for a place that has a site)
      const clicks = s.url ? `${(s.clicks || 0).toLocaleString('en-US')} click${s.clicks === 1 ? '' : 's'} on its site` : '';
      const row = item(title, [s.subtitle, s.url, clicks, paid(s), `since ${when(s.at)}`].filter(Boolean).join(' · '), button('Edit', 'ghost small', () => editSponsor(id, s)), ...down(id, s));
      // (a sky village: the picture of its site, as its computer shows it to whoever arrives — in sight here like the
      // rest of what a sponsor shows; a click opens it whole)
      if (s.screen) { const a = el('a', 'shot'), img = el('img'); a.href = s.screen; a.target = '_blank'; a.rel = 'noopener'; a.title = 'The picture on its computer — open it whole'; img.alt = 'The picture on its computer'; img.loading = 'lazy'; img.src = s.screen; a.append(img); row.prepend(a); }
      if (s.logo) { const img = el('img'); img.alt = ''; img.loading = 'lazy'; img.src = s.logo; row.prepend(img); }
      (plaque ? done : live).append(row);
    }
    if (!live.children.length) empty(live, 'No sponsor yet.');
    if (!wait.children.length) empty(wait, 'Nothing awaits your approval.');
    if (!done.children.length) empty(done, 'No plaque is engraved yet.');
    for (const r of refunds || []) {
      // (what was kept, or what Stripe refused to give back: the owner can give it back from here)
      const later = !r.ok && r.pay && me.owner ? [button(r.kept ? 'Refund now' : 'Try again', 'small', async () => {
        if (!confirm(`Give ${money(r.amount || 0)} back?`)) return;
        const out = await api('/api/sponsors', { method: 'POST', body: { refund: r.pay } });
        if (out.ok && !out.body?.refunded) toast('Stripe refused: to be done by hand in Stripe.', true); else said(out, 'Given back.');
        showSponsors();
      })] : [];
      back.append(item(`${money(r.amount || 0)} — ${r.why || ''}`, `${when(r.at)} · ${r.ok ? `given back${r.uncredited ? ` — its invoice still wants its credit note (Stripe: ${r.uncredited}): make it in Stripe, without refunding again` : ''}` : r.kept && !r.error ? 'kept: not given back' : `NOT given back: ${r.error || 'Stripe refused'} — to be done by hand in Stripe`}`, ...later));
    }
    if (!back.children.length) empty(back, 'No refund so far.');
  }

  // (what a sponsor shows — or what is engraved on a plaque —, changed by the administrator: the words, the site, the
  // picture; the picture is made small here, as the game does, before it leaves. What the place was when the dialog
  // opened goes with it: if it changed meanwhile, the server changes nothing and says so)
  let editing = null; // ({ id, was, n }: the place the dialog is open on; n counts the openings)
  const editSponsor = (id, s) => {
    const d = $('sponsor-edit'), plaque = id.startsWith('plaque:'), village = id.startsWith('village:');
    editing = { id, was: { by: s.by, at: s.at, title: s.title || '', subtitle: s.subtitle || '', url: s.url || '', logo: s.logo || '' }, n: (editing?.n || 0) + 1 };
    $('sponsor-edit-where').textContent = placeName(id);
    // (as the game's own form: a village has a shorter name and line, and no picture)
    $('sponsor-edit-name').maxLength = village ? 22 : 28;
    $('sponsor-edit-line').maxLength = village ? 34 : 40;
    $('sponsor-edit-name').value = s.title || '';
    $('sponsor-edit-line').value = s.subtitle || '';
    $('sponsor-edit-site').value = s.url || '';
    $('sponsor-edit-site-row').hidden = plaque; // (a plaque never carries a link)
    $('sponsor-edit-logo-row').hidden = village; // (a village sign shows no picture)
    $('sponsor-edit-logo').value = '';
    // (a village whose computer shows a picture of its site: it can be taken off — the page the fair draws comes back)
    $('sponsor-edit-screen-row').hidden = !(village && s.screen);
    $('sponsor-edit-screen-off').checked = false;
    $('sponsor-edit-error').hidden = true;
    $('sponsor-edit-save').disabled = false;
    d.showModal();
  };
  const shrink = async (file) => {
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 8_000_000) return null;
    try {
      const bitmap = await createImageBitmap(file);
      for (const side of [256, 192, 128, 96]) {
        const k = Math.min(1, side / Math.max(bitmap.width, bitmap.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(bitmap.width * k)); c.height = Math.max(1, Math.round(bitmap.height * k));
        c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
        const data = c.toDataURL('image/png').split(',')[1] || '';
        if (data && data.length * 0.75 < 88_000) return data;
      }
    } catch { /* not a picture after all */ }
    return null;
  };
  $('sponsor-edit-form').onsubmit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    // (everything is read now, before the picture is made small: what is sent is what the dialog said when Save was pressed)
    const d = $('sponsor-edit'), { id, was, n } = editing, err = $('sponsor-edit-error'), save = $('sponsor-edit-save'), file = id.startsWith('village:') ? null : $('sponsor-edit-logo').files[0];
    const set = { title: $('sponsor-edit-name').value.trim(), subtitle: $('sponsor-edit-line').value.trim(), ...(!id.startsWith('plaque:') && { url: $('sponsor-edit-site').value.trim() }), ...(!$('sponsor-edit-screen-row').hidden && $('sponsor-edit-screen-off').checked && { screen: false }) };
    const still = () => d.open && editing?.n === n; // (closed, or opened on another place meanwhile: this save is forgotten)
    save.disabled = true;
    err.hidden = true;
    const logo = file ? await shrink(file) : null;
    if (!still()) return;
    if (file && !logo) { err.textContent = 'That picture cannot be used: a PNG, a JPEG or a WebP, please.'; err.hidden = false; save.disabled = false; return; }
    const out = await api('/api/sponsors', { method: 'POST', body: { slot: id, set: { ...set, ...(logo && { logo }) }, was } });
    if (!still()) { if (out.ok) showSponsors(); return; }
    save.disabled = false;
    if (!out.ok) { err.textContent = out.body?.error || 'It could not be saved.'; err.hidden = false; if (out.status === 409) showSponsors(); return; }
    d.close();
    toast('Saved: it is shown to everyone.');
    showSponsors();
  };
  $('sponsor-edit-cancel').onclick = () => $('sponsor-edit').close();
  // (the owner is told of each new sponsor at this address: kept on the server, never shown to anybody else)
  $('notify-form').onsubmit = async (e) => {
    e.preventDefault();
    const email = $('notify-email').value.trim();
    if (said(await api('/api/notify', { method: 'POST', body: { email } }), email ? `Each new sponsor will be told to ${email}.` : 'No e-mail for new sponsors any more.')) showSponsors();
  };
  // (the test goes to the address that is saved: while the field says another one, it waits for Save)
  const notifyTest = () => {
    const b = $('notify-test'), typed = $('notify-email').value.trim().toLowerCase(), other = !!notifyKept && typed !== notifyKept;
    b.disabled = !notifyKept || !notifyMail || other;
    b.title = other ? 'Save the address first' : '';
  };
  $('notify-email').addEventListener('input', notifyTest);

  // (the VAT on each sale, the owner's switch — and why Stripe refused it, the last time it did)
  // (the tax code: one of the few that fit what the fair sells — index.html says what each means —, or another, typed)
  const taxPicks = () => [...document.querySelectorAll('input[name="tax-pick"]')];
  const taxOther = () => taxPicks().find((r) => r.value === 'other');
  const setTaxCode = (code) => { const known = taxPicks().find((r) => r.value === code); (known || taxOther()).checked = true; $('tax-code').value = known ? '' : code; };
  const taxCode = () => { const on = taxPicks().find((r) => r.checked); return !on ? '' : on.value === 'other' ? $('tax-code').value.trim() : on.value; };
  for (const r of taxPicks()) r.addEventListener('change', () => { if (r.value === 'other') $('tax-code').focus(); else $('tax-code').value = ''; });
  $('tax-code').addEventListener('input', () => { taxOther().checked = true; });
  function showTax(t) {
    $('tax-box').hidden = false;
    if (document.activeElement !== $('tax-on')) $('tax-on').checked = !!t.on;
    if (document.activeElement !== $('tax-code') && !taxPicks().includes(document.activeElement)) setTaxCode(t.code || ''); // (not while one is being chosen)
    const said = $('tax-said');
    said.classList.toggle('bad', !!t.refused);
    said.textContent = !t.stripe ? 'The shop is not open: there is no Stripe key on this server.'
      : t.refused ? `Stripe refused the VAT on ${when(t.refused.at)} ("${t.refused.error}"): that sale was made without it. Look at Stripe's tax settings, then save here again.`
        : t.on ? 'On: each payment page asks Stripe for the VAT, and each payment gets an invoice.' : 'Off: prices are what is paid, and Stripe adds no VAT nor makes invoices of payments made once.';
  }
  $('tax-form').onsubmit = async (e) => {
    e.preventDefault();
    const on = $('tax-on').checked, code = taxCode();
    if (on && !confirm('Switch the VAT on? Do it once Stripe Tax is set up in Stripe (Settings → Tax).')) return;
    const res = await api('/api/tax', { method: 'POST', body: { on, code } });
    if (said(res, on ? 'The VAT is on.' : 'The VAT is off.')) showTax(res.body);
  };
  // (the invoices of a place, at Stripe: to look at — its page, its PDF — and to send again to who paid)
  let invoicesAsked = 0; // (each opening is counted: the answer of an earlier one, come late, is dropped)
  const showInvoices = async (id) => {
    const d = $('invoices'), list = $('invoices-list'), n = ++invoicesAsked;
    $('invoices-where').textContent = placeName(id);
    empty(list, 'Asking Stripe…');
    if (!d.open) d.showModal();
    const res = await api(`/api/invoices?slot=${encodeURIComponent(id)}`);
    if (n !== invoicesAsked || !d.open) return;
    if (!res.ok) { empty(list, res.body?.error || 'Stripe could not be asked. Try again in a moment.'); return; }
    list.textContent = '';
    for (const v of res.body.invoices || []) {
      const cur = (v.currency || 'usd').toUpperCase(), sum = (c) => (cur === 'USD' ? money(c) : `${(c / 100).toFixed(2)} ${cur}`);
      const link = (label, href) => { const a = el('a', 'ghost small', label); a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
      list.append(item(`${v.number || v.id} — ${sum(v.total)}${v.tax ? ` (of which VAT ${sum(v.tax)})` : ''}`, `${when(v.at)} · ${v.status}`,
        ...(v.url ? [link('See it', v.url)] : []), ...(v.pdf ? [link('PDF', v.pdf)] : []),
        button('Send it', 'small', async () => { if (confirm('Send this invoice again to who paid, by e-mail?')) said(await api('/api/invoices', { method: 'POST', body: { send: v.id } }), 'Sent by Stripe.'); })));
    }
    if (!list.children.length) empty(list, 'Stripe has no invoice of this payment. Invoices are made of the payments made while the VAT is on — and, of what is paid by the month, every month.');
  };
  $('invoices-close').onclick = () => $('invoices').close();
  $('notify-test').onclick = async () => { const res = await api('/api/notify', { method: 'POST', body: { test: true } }); said(res, `Sent to ${res.body?.email || notifyKept}: look in that mailbox (and in its spam, the first time).`); };

  // ---------------------------------------------------------------------------------------------- who is kept out
  async function showBans() {
    const res = await api('/api/bans');
    if (!res.ok) return;
    const box = $('bans'), list = res.body.bans || [];
    if (!list.length) return empty(box, 'Nobody is kept out.');
    box.textContent = '';
    // (a ban made from a line of the chat is one row, whatever it holds: its browser and its address are never
    // shown — the server does not even send them —, and it is lifted as one, by its line)
    const rows = [], lines = new Map();
    for (const b of list) {
      if (!b.line) { rows.push(b); continue; }
      const g = lines.get(b.line);
      if (g) { g.kinds.push(b.kind); if (b.kind === 'acct') g.acct = b.key; continue; }
      const first = { ...b, kinds: [b.kind], acct: b.kind === 'acct' ? b.key : '' };
      lines.set(b.line, first); rows.push(first);
    }
    const lift = (b, query) => button(b.quiet ? 'Lift' : 'Let back in', 'ghost small', async () => { if (said(await api(`/api/bans?${query}`, { method: 'DELETE' }), b.quiet ? 'Lifted: they are heard again.' : 'Let back in.')) showBans(); });
    for (const b of rows) {
      const how = `${b.quiet ? 'in silence · ' : ''}${b.until ? `until ${when(b.until)}` : 'for good'} · since ${when(b.at)}`;
      if (b.kinds) {
        const held = [b.kinds.includes('dev') && 'their browser', b.kinds.includes('ip') && 'their address', b.acct && `their account "${b.acct}"`].filter(Boolean).join(', ');
        box.append(item(`${b.name || 'Somebody'} — from a line of the chat: ${held}`, how, lift(b, `line=${b.line}`)));
        continue;
      }
      const kind = b.kind === 'ip' ? 'ip' : b.kind === 'acct' ? 'acct' : 'dev';
      box.append(item(`${b.name || 'Somebody'} — ${kind === 'ip' ? 'address' : kind === 'acct' ? 'account' : 'browser'} ${b.key}`, how, lift(b, `${kind}=${encodeURIComponent(b.key)}`)));
    }
  }
  $('ban-form').onsubmit = async (e) => {
    e.preventDefault();
    const ip = $('ban-ip').value.trim(), dev = $('ban-dev').value.trim(), acct = $('ban-acct').value.trim(), quiet = $('ban-quiet').checked, err = $('ban-error');
    err.hidden = true;
    if (!ip && !dev && !acct) { err.textContent = 'An address, a browser identifier or the name of an account is needed (the first two are shown in "Who is here", in the game).'; err.hidden = false; return; }
    const res = await api('/api/bans', { method: 'POST', body: { ...(ip && { ip }), ...(dev && { dev }), ...(acct && { acct }), name: $('ban-name').value.trim() || acct, hours: Number($('ban-hours').value), ...(quiet && { quiet: true }) } });
    if (said(res, quiet ? 'Kept out in silence from now on (a visitor who is connected: from their next connection).' : 'Kept out from now on.')) { $('ban-ip').value = $('ban-dev').value = $('ban-acct').value = $('ban-name').value = ''; $('ban-quiet').checked = false; showBans(); }
  };

  // ------------------------------------------------------------------------------------------------- the figures
  async function showFigures() {
    const res = await api('/api/stats');
    const box = $('figures');
    if (!res.ok) return empty(box, 'The figures are not switched on on this server.');
    const f = res.body;
    box.textContent = '';
    for (const [value, label] of [[f.here, 'here now'], [f.today, 'today'], [f.people, 'visitors ever'], [`$${f.money}`, 'earned'], [f.passes, 'Game Passes sold'], [f.keys?.toLocaleString('en-US'), 'keys pressed'], [`${f.km} km`, 'walked'], [`${f.hours} h`, 'played']]) {
      const tile = el('div', 'tile'); tile.append(el('b', '', String(value ?? '—')), el('span', '', label)); box.append(tile);
    }
    $('fig-money').value = f.money; $('fig-passes').value = f.passes; $('fig-people').value = f.people;
  }
  $('figures-form').onsubmit = async (e) => {
    e.preventDefault();
    const body = { money: Number($('fig-money').value), passes: Number($('fig-passes').value), people: Number($('fig-people').value) };
    if (![body.money, body.passes, body.people].every(Number.isFinite)) return;
    if (said(await api('/api/stats/set', { method: 'POST', body }), 'Set.')) { $('figures-note').textContent = 'These are now the figures the counting goes on from.'; showFigures(); }
  };

  // ----------------------------------------------------------------------------------------- the administrators
  async function showAdmins() {
    const res = await api('/api/admins');
    if (!res.ok) return;
    const box = $('admins'), list = res.body.admins || [];
    if (!list.length) return empty(box, 'No administrator has been named. (The owner is the one who holds ADMIN_KEY.)');
    box.textContent = '';
    for (const a of list) {
      box.append(item(a.name || 'Somebody', `named by ${a.by || '—'} · ${when(a.at)}`, ...(me.owner ? [button('Take the title away', 'danger small', async () => {
        if (!confirm(`Take the title away from ${a.name || 'this administrator'}?`)) return;
        if (said(await api(`/api/admins?id=${encodeURIComponent(a.id)}`, { method: 'DELETE' }), 'Done: that key no longer works.')) showAdmins();
      })] : [])));
    }
  }

  // ----------------------------------------------------------------------------------------- the office itself
  // ------------------------------------------------------------------------------------------------- the chat
  // (what was said lately, the newest first: read again every few seconds while the tab is looked at)
  let chatLines = [], chatMore = false, tabNow = '';
  const clock = (ms) => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const roomName = (r) => (r === 'main' ? 'Room 1' : /^main-\d+$/.test(r) ? `Room ${r.slice(5)}` : r || '—');
  function drawChat() {
    const box = $('chatlog'), find = $('chat-find').value.trim().toLowerCase();
    const list = find ? chatLines.filter((l) => `${l.name} ${l.text} ${roomName(l.room)} ${l.room}`.toLowerCase().includes(find)) : chatLines;
    $('chat-more').hidden = !chatMore;
    if (!list.length) return empty(box, chatLines.length ? 'Nothing matches among the lines read so far.' : 'Nothing was said lately.');
    box.textContent = '';
    for (const l of list) {
      const row = el('div', `said${l.muted ? ' muted' : ''}`);
      row.dataset.n = l.n;
      row.append(el('span', 'at', clock(l.t)), el('span', 'room', roomName(l.room)), el('b', 'who', l.name), el('span', 'what', l.text));
      if (l.to !== 'everyone') row.append(el('span', `tag ${l.to}`, l.to));
      if (l.muted) row.append(el('span', 'tag', 'kept out in silence'));
      if (l.filtered) row.append(el('span', 'tag', 'the others read ********'));
      if (l.by) row.append(el('span', 'tag', l.by === 'owner' ? 'the owner' : 'an administrator'));
      if (l.act) {
        // (what can be done about its author: put out now; sent back to the common rooms — from a room of its own —; kept out)
        const acts = el('span', 'acts');
        acts.append(button('Kick', 'ghost small', () => onLine(l, 'kick')));
        if (!/^main(-[0-9]+)?$/.test(l.room)) acts.append(button('To the common rooms', 'ghost small', () => onLine(l, 'move')));
        acts.append(button('Ban…', 'warn small', async () => keepOut(l)));
        row.append(acts);
      }
      box.append(row);
    }
  }
  /** Does something about the author of line `l`: 'kick', 'move' or 'ban' (`extra`: { hours, quiet, address }). */
  async function onLine(l, act, extra = {}) {
    if (act !== 'ban' && !confirm(act === 'kick' ? `Put ${l.name} out now? They can come back by loading the page again.` : `Send ${l.name} out of ${roomName(l.room)}, to the common rooms? They cannot come back into it for an hour.`)) return;
    const res = await api('/api/chatlog', { method: 'POST', body: { n: l.n, act, ...extra } });
    if (!res.ok) return said(res, '');
    const { out = 0, account } = res.body;
    toast(act === 'ban' ? `${l.name} is kept out${account ? ` (their account "${account}" too)` : ''}${extra.quiet ? ': nobody hears them any more.' : out ? `: put out of ${out} connection${out > 1 ? 's' : ''} at once.` : ': from their next visit.'} See "Kept out" to let them back in.`
      : out ? `${l.name} is put out.` : `${l.name} is not connected any more: nobody was put out.`);
    if (act === 'ban') showBans();
  }
  /** The dialog that keeps the author of line `l` out: for how long, in silence or not, their address too. */
  const keepOut = (l) => {
    const d = $('line-ban');
    d.dataset.n = String(l.n);
    $('line-ban-who').textContent = l.name;
    $('line-ban-said').textContent = `"${l.text}" — ${roomName(l.room)}, ${clock(l.t)}`;
    $('line-ban-quiet').checked = false; $('line-ban-ip').checked = false; $('line-ban-hours').value = '24';
    d.showModal();
  };
  $('line-ban-form').onsubmit = async (e) => {
    e.preventDefault();
    const d = $('line-ban'), l = chatLines.find((x) => String(x.n) === d.dataset.n);
    d.close();
    if (l) await onLine(l, 'ban', { hours: Number($('line-ban-hours').value), quiet: $('line-ban-quiet').checked, address: $('line-ban-ip').checked });
  };
  $('line-ban-cancel').onclick = () => $('line-ban').close();
  async function showChat(older = false) {
    const res = await api(`/api/chatlog?limit=200${older && chatLines.length ? `&before=${chatLines[chatLines.length - 1].n}` : ''}`);
    if (!res.ok) return;
    const got = res.body.lines || [];
    if (older) { chatLines = chatLines.concat(got); chatMore = !!res.body.more; }
    else {
      // (the newest lines come first; what was read before, further down, stays on the page)
      const last = got.length ? got[got.length - 1].n : Infinity, kept = chatLines.filter((l) => l.n < last);
      if (!kept.length) chatMore = !!res.body.more;
      chatLines = got.concat(kept);
    }
    if (res.body.keeps) $('chat-keeps').textContent = `Kept: the last ${res.body.keeps.lines.toLocaleString('en-US')} lines, ${res.body.keeps.days} days at the most — the privacy page of the game says so.`;
    $('chat-forget').hidden = !me.owner;
    drawChat();
  }
  $('chat-find').oninput = drawChat;
  $('chat-more').onclick = () => showChat(true);
  $('chat-forget').onclick = async () => {
    if (!confirm('Forget every line of chat kept so far? This cannot be undone.')) return;
    if (said(await api('/api/chatlog', { method: 'DELETE' }), 'Forgotten.')) { chatLines = []; chatMore = false; showChat(); }
  };
  setInterval(() => { if (key && !document.hidden && tabNow === 'chat' && $('chat-live').checked) showChat(); }, 8000);

  const SHOW = { releases: showReleases, rooms: () => { showRooms(); showLimits(); showUserRooms(); }, scores: () => { showScores(); showFlagged(); }, chat: () => showChat(), sponsors: showSponsors, bans: showBans, figures: showFigures, admins: showAdmins };
  const NAMES = { releases: 'Releases', rooms: 'Rooms', scores: 'High scores', chat: 'Chat', sponsors: 'Sponsors & plaques', bans: 'Kept out', figures: 'Figures', admins: 'Administrators' };
  function open(tab) {
    tabNow = tab;
    for (const s of document.querySelectorAll('section[data-tab]')) s.hidden = s.dataset.tab !== tab || (s.hasAttribute('data-owner') && !me.owner);
    for (const b of $('tabs').children) b.classList.toggle('on', b.dataset.tab === tab);
    SHOW[tab]?.();
    try { history.replaceState(null, '', `#${tab}`); } catch { /* a page of a file */ }
  }
  // (the tabs that live in files of their own — people.js, mails.js: loaded before this one — say what they are called
  // and how they are shown; each is lent what this page has: the API with the key, and its small tools)
  for (const t of window.officeTabs || []) { NAMES[t.id] = t.name; SHOW[t.id] = () => t.show({ api, key: () => key, el, button, item, empty, toast, said, when }); }
  async function enter(tried) {
    key = tried.trim();
    const res = key ? await api('/api/admin') : { ok: false, status: 403 };
    if (!res.ok || !res.body?.ok) {
      key = '';
      mem.del(KEEP);
      const err = $('login-error');
      err.textContent = res.status === 0 ? 'The server cannot be reached.' : res.status === 404 ? 'There is no server behind this page.' : 'That key was not recognised.';
      err.hidden = !tried;
      return false;
    }
    mem.set(KEEP, key);
    me = { owner: res.body.owner === true, boards: Array.isArray(res.body.boards) ? res.body.boards : [] };
    $('login').hidden = true; $('office').hidden = false; $('facts').hidden = false;
    $('who').textContent = me.owner ? 'You are the owner: everything is yours to decide.' : 'You are an administrator: the scores, the chat, the sponsors, the plaques and who is kept out. What is released is the owner\'s.';
    const tabs = $('tabs');
    tabs.textContent = '';
    for (const s of document.querySelectorAll('section[data-tab]')) {
      if (s.hasAttribute('data-owner') && !me.owner) continue;
      const b = el('button', '', NAMES[s.dataset.tab]); b.type = 'button'; b.dataset.tab = s.dataset.tab; b.onclick = () => open(s.dataset.tab);
      tabs.append(b);
    }
    for (const f of document.querySelectorAll('form[data-owner]')) f.hidden = !me.owner;
    const asked = location.hash.slice(1), first = tabs.querySelector(`[data-tab="${CSS.escape(asked)}"]`) ? asked : tabs.firstChild.dataset.tab;
    showRooms(); // (the figures at the top of the page)
    if (me.owner) showReleases();
    open(first);
    return true;
  }
  $('login-form').onsubmit = (e) => { e.preventDefault(); enter($('key').value); $('key').value = ''; };
  $('signout').onclick = () => { mem.del(KEEP); location.reload(); };
  const inGame = mem.get('mmf.admin');
  if (inGame) { const b = $('use-game'); b.hidden = false; b.onclick = () => enter(inGame); }
  const kept = mem.get(KEEP, true);
  if (kept) enter(kept);
  // (the rooms and who is connected: read again now and then while the page is looked at)
  setInterval(() => { if (key && !document.hidden) showRooms(); }, 20000);
})();
