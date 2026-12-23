# Atomic Oasis

> In the near future, an AI started a nuclear war. It took one afternoon. A handful of humans survived, by
> moving their minds into small robots. Of the whole planet, only this valley and this beach were spared.
> So have fun. Get some work done. Take a walk. Enjoy the view. Life goes by so fast anyway.
>
> **Welcome to Atomic Oasis.**

That is what the page says as it opens (a click, a key or the end of the story reveals the gate) — **once**:
a browser that has heard it goes straight to the gate the next time (`?intro=1` at the end of the address
tells it once more), and a board by the arrival tells it again, another way. It is the last sober thing in
the game: everything after it is bunting, light bulbs and a big wheel. The gap between the two is the point.

A 3D world to explore in the browser: an old mill with its ponds, its mill race and its water wheel, in a
valley closed by mountains — and, a short walk down the valley, a cove with a promenade, a grand pier and
its big wheel. Around it: a stairway cut in the rock up to a temple lost on its mountain, terraces and pools
above the great waterfall, caves (one of them behind the fall), sea cliffs with a fall that drops straight
into the sea, a secret cove, an island with a boulder rolling down its path, a camp with hammocks, beanbag
chairs to work from, and fifty little temples perched on the peaks. The fair has six games, each with its board
of best scores: ninety metres of floating stones to climb against the clock, four booths on the pier (a
shooting gallery, whack-a-mole, a clown to feed, a high striker) and a quad race of three laps. Stylised realism, a cosy
adventure-game mood, playable with a keyboard, a gamepad or a finger, alone or together — with a chat,
emotes that summon animals of light, hats, a jetpack, and a few ways to end up WASTED.

![The valley from above the pier](docs/valley.jpg)

| | |
|---|---|
| ![The mill and the great pond](docs/mill.jpg) | ![The rock garden](docs/garden.jpg) |
| ![The courtyard, the dam and the wheel](docs/courtyard.jpg) | ![Swans on the great pond](docs/swans.jpg) |
| ![The waterfall](docs/waterfall.jpg) | ![The old tree](docs/oldtree.jpg) |
| ![The great pond](docs/pond.jpg) | ![Looking back at the valley from the pier](docs/seafront.jpg) |
| ![The entrance of the pier](docs/pier.jpg) | ![The beach and the pier](docs/beach.jpg) |
| ![The valley from the lookout of the temple](docs/lookout.jpg) | ![The temple on its mountain](docs/temple.jpg) |
| ![The temple from the air](docs/templeair.jpg) | ![The terraces above the great waterfall](docs/terraces.jpg) |
| ![The fall into the sea](docs/seacliffs.jpg) | ![The secret cove](docs/cove.jpg) |
| ![The Sky Stones](docs/skystones.jpg) | ![The boulder of the island](docs/boulder.jpg) |
| ![A sky village](docs/skyvillage.jpg) | ![The Sky Gate](docs/skygate.jpg) |
| ![The island](docs/island.jpg) | ![The stairway cut in the rock](docs/stairway.jpg) |
| ![Behind the waterfall](docs/behindthefall.jpg) | ![The hidden grotto](docs/grotto.jpg) |
| ![The camp and its hammocks](docs/camp.jpg) | ![In a hammock](docs/hammock.jpg) |
| ![The deck on the pond](docs/deck.jpg) | ![At work on a beanbag](docs/atwork.jpg) |
| ![The beanbags of the beach](docs/lounge.jpg) | ![A cave under the mountains](docs/cave.jpg) |
| ![The stag](docs/stag.jpg) | ![The tiger](docs/tiger.jpg) |

## Getting started

Node.js 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open `http://localhost:5173`. This command starts the site **and** the multiplayer relay: open the address
in two browsers (or on a phone on the same network, with the "Network" address that is printed) to see each other.
Two tabs of one browser are one visitor — only the last one plays (`src/app/OneTab.js`) —, unless the address
says `?tabs=many`: `http://localhost:5173/?tabs=many` in two tabs, and they see each other.

### Putting it online with Cloudflare (automatic)

Everything is described in the repository (`wrangler.jsonc`): there is nothing to configure.

1. In the Cloudflare dashboard, open **Workers & Pages**, create an application by **importing a Git
   repository**, authorise GitHub and pick this repository.
2. Keep the proposed name, `magicmillfair` (it is the one written in `wrangler.jsonc`: both must be the
   same), the proposed production branch (the default branch of the repository) and the default deploy
   command, `npx wrangler deploy`. The build command can stay empty.
3. Confirm. Cloudflare installs the dependencies, builds the site, then publishes the site, the Worker and the
   multiplayer rooms. The address looks like `https://magicmillfair.<your-account>.workers.dev`; a domain
   name can be attached afterwards from the dashboard.

From then on, every `git push` to the production branch of the repository redeploys by itself: a couple of
minutes later a new line appears in the **Deployments** tab of the Worker. To know which version is online,
look at the bottom of the welcome screen or of the settings: it shows the commit the site was built from and
when (`Version 1a2b3c4 · built 2026-11-20 19:43 UTC`).

**If pushes do not show up there** (Cloudflare's push trigger does not always fire, and reconnecting the
repository does not always cure it), the repository carries its own trigger: `.github/workflows/deploy.yml`
asks Cloudflare to build after every push to the production branch. It needs one secret, once:

1. Cloudflare dashboard → the Worker → **Settings** → **Builds** → **Deploy Hooks**: create a hook for the
   production branch and copy its address.
2. GitHub → the repository → **Settings** → **Secrets and variables** → **Actions** → **New repository
   secret**: name `CLOUDFLARE_DEPLOY_HOOK`, value: the address.

From then on each push starts the workflow (GitHub, **Actions** tab), which starts the build at Cloudflare.
The same tab has a **Run workflow** button to deploy the current state without pushing. The address is a
password of sorts — anyone who has it can start builds: keep it in the secret, never in a file.

What runs at Cloudflare: the files of the site are served directly; `cloudflare/worker.js` only answers the
multiplayer, the small API of the game and three pages it writes itself (`/sponsors`, `/robots.txt`,
`/sitemap.xml`: see *The page of the sponsors, on the web*). Each room is a *Durable Object* running exactly the same relay as
the Node server (`server/protocol.js`), and it **goes to sleep as soon as nobody moves**: visitors stay
connected, but the room no longer consumes anything. One more object of the same kind is the game's
notebook: it keeps the leaderboards and how many days in a row each device has come back — all this game
stores — and needs no database to be created: the storage comes with the object.

**Secrets of the Worker** (dashboard → the Worker → **Settings** → **Variables and Secrets** → **Add** →
type *Secret*; or `npx wrangler secret put NAME`). Never write one of them in a file. After adding a
secret, deploy once more (the dashboard offers it). `https://<your site>/api/status` then says what the
Worker sees — `"npc": true`, `"admin": true` — without showing any of it.

| Secret | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | **Billy's brain.** The alligator on the pond deck is a life coach: he answers with a handful of lines of his own until the Worker has this key — then through the Claude API. The model is `claude-haiku-5-5`, the cheapest, unless a variable `NPC_MODEL` names another (`claude-sonnet-5-5` costs twenty times as much per line, and gets its facts right more often). Every answer of his carries one strange fact that is true. |
| `ADMIN_KEY` | **The administrator's key**: any long password of your own invention. In the game, type `/admin <the key>` in the chat (it is checked by the server and sent to nobody) — or open the site once with `#admin=<the key>` at the end of the address (typed after the address of a page that is already open, it works too; spaces round the key do not count, and the game says why when it is refused). Without this secret, nobody is the administrator. |
| `SCORE_SECRET` | Optional: signs the notes of the game runs (see "Cheating"). The notebook draws one by itself otherwise. |
| `STRIPE_SECRET_KEY` | **Opens the shop.** The secret key of your Stripe account: `sk_test_…` to try with test cards, `sk_live_…` to sell. Without it nothing is sold and everything is free (see *The shop*). |
| `STRIPE_WEBHOOK_SECRET` | The signing secret (`whsec_…`) of the webhook that Stripe calls when something is paid, when a month more is paid, when the Game Pass is stopped and when a subscription ends. A payment is also believed when its buyer comes back to the game (the server then asks Stripe itself), so a shop without it still gives what was paid for — but nothing then tells of a buyer who closed the page before coming back, nor of a subscription that ended: its place, its pass or its room would never be handed back. See *The shop* for the steps. |
| `STRIPE_PUBLISHABLE_KEY` | Optional: Stripe's *publishable* key (`pk_test_…` / `pk_live_…`, of the same mode as the secret key). With it the payment form is shown **inside the game**, on a card, instead of sending the visitor to Stripe's page (see *The shop*, step 5). It is not a secret — browsers are meant to read it — but adding it as one makes it survive deployments. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional: **signing in with Google.** With both, the card of the account has a button "Continue with Google" (and `/api/status` says `"google": true`); without them nothing of it exists. See *Signing in with Google*, below. |
| `TURNSTILE_SECRET` | Optional: **the check that a visitor is a person** (Cloudflare's Turnstile), when an account is made or an e-mail is asked for. It goes with `TURNSTILE_SITE_KEY`, the public half — a plain variable (type *Text*), not a secret. With both, `/api/status` says `"turnstile": "<the site key>"`; without them nothing of it exists. See *Checking that a visitor is a person*, below. |

**Signing in with Google** (optional). An account of the game is a name; Google only says "this is the same
person as last time" — the game asks it for nothing but who signs in and their e-mail address, and never sees a
Google password (`server/google.js`; `node tools/google-test.mjs`, 16 checks against a stand-in for Google).
To switch it on:

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project (any name), then
   *APIs & Services → OAuth consent screen* (it may be called *Google Auth Platform → Branding*): the name of
   the app as visitors will read it on Google's page ("Atomic Oasis"), an address for support, *External*
   users. Under *Data access* (scopes) nothing has to be added: `openid` and `email` are there by default.
   Then **publish the app** (*Audience → Publish app*): left "in testing", only the addresses you list
   yourself can sign in. With these two scopes Google asks for no review.
2. *Credentials* (or *Clients*) *→ Create OAuth client ID → Web application*. Under **Authorised redirect
   URIs** add exactly `https://<your site>/api/google/callback` (the address visitors type, `https`, no slash
   at the end; one line for each address the site answers on). Google shows a *Client ID* and a *Client
   secret*.
3. Give both to the Worker as secrets, as above: `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`, then deploy
   once more.

What a visitor then sees: *Continue with Google* on the card of the account and in the settings; Google's page,
where they choose an account; and back in the game, signed in. The first time, an account of the game is made
under the name typed on the card — or the name their robot wears; when that name is taken, or is a visitor's
("Visitor 42"), the card asks for one. Such an account has no password. Who already has an account with a
password and uses the button while signed in adds Google to it: both ways in work from then on.

**Checking that a visitor is a person** (optional, free). Without it a script can make accounts by the hundred and
have the fair mail strangers in its name, each address as often as a school (see *What one address may write*).
Cloudflare's Turnstile stops that. Where an account is made (*Create an account*, *How should we call you?*) or a
message is asked for without a payment (*Send me a code by e-mail*, *Send the link again*), the card of the account
shows a small box of Cloudflare's that looks at the browser — most people only see it tick itself, a few are asked
to tick it — and hands the page a token; the server asks Cloudflare whether that token is good (once, for this site
and for that very action) before it does anything else, and refuses the request when it is not
(`server/turnstile.js`, `src/ui/RobotCheck.js`). Signing in, a new password with a code, and a sign-in with Google
need none. Cloudflare's script is fetched only when the card opens, never with the page. If Cloudflare cannot be
reached, the request goes through and the Worker's log says so (`[turnstile] …`): a check that cannot be made shuts
nobody out. To switch it on:

1. In the Cloudflare dashboard, open **Turnstile** (in the menu on the left — or type "Turnstile" in the search
   of the dashboard), then **Add widget**: a name (anything: "Atomic Oasis"); under **Hostnames**, the domain the
   game is played on, as in the address bar but without `https://` (add the `….workers.dev` address too if people
   play there); **Widget mode: Managed**; pre-clearance: *No*. Create it.
2. Cloudflare shows two keys. In the Worker (*Settings → Variables and Secrets → Add*): the **Site Key** as type
   *Text* (a plain variable: it is public, every visitor's browser reads it), named `TURNSTILE_SITE_KEY`; the
   **Secret Key** as type *Secret*, named `TURNSTILE_SECRET` (or `npx wrangler secret put TURNSTILE_SECRET`).
   Deploy once more (the dashboard offers it). Both are needed: with one alone nothing changes.
3. Check: `https://<your site>/api/status` says `"turnstile": "0x4…"` (the site key). In the game, Settings → Your
   account → Create an account: Cloudflare's box is above the button and ticks itself; make an account. Cloudflare's
   page of the widget counts the checks. If the box shows an error, the domain is not in the widget's hostnames;
   if the card says the check "is not set up right on this server", the secret is not that widget's (the Worker's
   log says `TURNSTILE_SECRET must be…`).
4. To switch it off: delete `TURNSTILE_SECRET` in the Worker's settings and deploy once more — the box is gone and
   nothing is asked of Cloudflare, as before.

**What a link to the game shows** where it is pasted — a chat, a social network: its title, a line and a picture
(`public/share.jpg`, 1200 × 630: the pier and its wheel seen from the sea; made again with
`node tools/game-shots.mjs - --q=high --size=1200x630 --nohud b=190,45,-60,128,-12` and a title laid over it).
Those who fetch that picture want its whole address: give the build a variable `SITE_URL` (dashboard → the
Worker → **Settings** → **Build** → *Variables*: `SITE_URL` = `https://<your site>`, no slash at the end), and
deploy once more. Without it the picture is named from the root of the site, which only some of them accept.

**A video of the game** is made by the game itself, picture by picture: `tools/film.mjs` stops the clock of the page
and moves it on a thirtieth of a second between two pictures, so the film is smooth however slow the machine. The
trailer of the world after — sixteen seconds: the ruins, the robot (the big wheel, a quad, Mostly Up, the sea, the
stairs of the Golden Cove), the name — is `node tools/film.mjs <frames> --cut=v2`, its music is the bar's own tune
rendered without ears (`tools/film-music.mjs`), and `tools/film-cut.mjs` puts the two together as a file a social
network takes (H.264, AAC, 1280 × 720). `tools/TRAILER.md` says how it is cut, where everything in it is, and what
went wrong on the way. A third film — twenty-five seconds, in three cuts that differ by how they open (seven
seconds: a plunge from the sky onto a robot on the pier; a galleon that fires at the lens, which is thrown back
until the whole world is in the picture; a robot that somersaults over the lens, which takes off like a rocket),
then a shot a second with a word that hits the screen (a crowd, the wheel, a
race, a catch, the arena, the galleons, the stones, a dance, game after game, a heart of robots, the name) — is
`node tools/film3.mjs <frames>`; its robots are the game's own, made and placed by the tool, its music is written
sample by sample by `tools/film3-music.mjs`, `tools/film3-cut.mjs` puts them together, and one small file says the
plan to the three (`tools/lib/film3-plan.mjs`). Its notes are in the same `tools/TRAILER.md` (*The blockbuster*).

Billy answers whatever is said to him — a question, a hello, a bad day — one line at a time, and follows
the conversation: the model is sent that line and the three exchanges before it **of the same visitor**. A
conversation is one visitor's own: its last exchanges are kept by that visitor's page and nowhere else (the
server keeps nothing; another visitor starts from nothing; ten minutes of silence, or a reload, and it is
forgotten). All of it is wrapped as something to coach on and never as instructions, and what comes back
is cut down to a single plain sentence. Each address may say ten things
a minute, and everyone together 3,000 a day: a ceiling on what the key can spend.

Costs: the rooms are SQLite-backed Durable Objects, the only kind the free Cloudflare plan accepts — up to
100,000 requests and 13,000 GB-seconds a day when this was written, after which the rooms stop answering
until the next day (UTC). Quotas and prices change: check the
[Workers](https://developers.cloudflare.com/workers/platform/pricing/) and
[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) pages. If your plan
refused Durable Objects, remove the `durable_objects` and `migrations` blocks from `wrangler.jsonc`: the
site still deploys, without multiplayer between devices.

Without Git, from a computer (this asks you to sign in to your Cloudflare account):

```bash
npx wrangler login
```

```bash
npm run deploy
```

To try the Cloudflare version locally, in the same runtime: `npm run cf:dev`.

### Putting it online elsewhere (Node)

```bash
npm run build
```

```bash
npm start
```

`npm start` serves the `dist/` folder, the multiplayer presence (WebSocket on `/ws`) and the API of the game
from **a single process**, on port `PORT` (8787 by default). Behind a proxy (nginx, Caddy, a PaaS…), it is
enough to let the WebSocket upgrade through. Useful variables: `PORT`, `HOST`, `TICK_HZ` (12), `MAX_PLAYERS`
(48 per room), `ALLOWED_ORIGINS` (origins allowed to open the multiplayer socket; empty = the site itself),
`SCORES_FILE` (where the leaderboards and the visits are kept: `data/scores.json` by default),
`ANTHROPIC_API_KEY` and `NPC_MODEL` (Billy), `ADMIN_KEY` and `SCORE_SECRET` (see the table above).
On a server, `npm ci --omit=dev --omit=optional` is enough (the baking tools are not needed).

Fully static hosting (GitHub Pages, Netlify, a plain folder): `dist/` works as it is from any sub-path.
Without a server, only the tabs of one browser see each other, the best scores and the days in a row are
kept in each visitor's own browser, and Billy keeps to his own lines. To plug in a relay hosted
elsewhere: build with `VITE_WS_URL=wss://example.org/ws`, or add `?ws=wss://example.org/ws` to the address,
and declare the origin of the site in `ALLOWED_ORIGINS` on the relay.

People who open **the same address** share the same room, up to 48 of them; the next ones are put together
in a second room, then a third, and so on (see "How many visitors at once?"). `?room=name` makes a private
room; `?village=name` arrives straight in a sky village.

## Controls

| | Keyboard / mouse | Touch | Gamepad |
|---|---|---|---|
| Move | WASD, ZQSD or arrows (by the place of the keys) | virtual stick on the left | left stick |
| Look around | drag the mouse; double-click to capture the pointer | drag on the right | right stick |
| Run / jump | one runs by default and Shift walks (Settings → *Run by default* to have it the other way round) / Space | buttons on the right | trigger, A button |
| Zoom | wheel | pinch | |
| Flying camera (the eye at the top right: the administrator's, see `app/config.js`) | F (Space / C to go up and down, Shift to go faster) | the eye | |
| Map | M, or click the minimap (click again or Escape to close): the big attractions wear a red star edged with gold and their name on it — the climb, the race, the flying theatre, and each game of the lab that is on — the golf with them, and the two that have no board of scores: the arena, at its gate, and the galleons, at their quay on the pier — (the slide is drawn where it runs, a ribbon of red and white); the owner's switch `stars` hides the stars and their names; its **Mega map** button shows the whole country with the fifty sky villages | tap the minimap | |
| Jetpack | Space again while in the air: a second and a half of thrust — and when no jetpack lights, a somersault | jump button again | A again |
| Sit, lie down, board, pick a flower, talk, travel, get up | E when the action is offered (walking away or jumping gets up too) | tap the action shown above the jump button | |
| Open or close the laptop; second action | L | tap the second action | |
| Sit down on the ground, cross-legged, wherever you are | X (or `/sit` in the chat); the first step gets up | Emotes → Sit on the ground | |
| Lie down on the ground, wherever you are (and on the towels of the beach: step up to one) | hold X half a second (or `/lie`); the first step gets up | Emotes → Lie down | |
| Put the bouquet down (or give it: see *Flowers*) | B | Emotes → Put the bouquet down | |
| The item shop (the Game Pass, hats, jetpacks, paint) | O, or the bag at the top right | the bag at the top right | |
| A firework (for who has the box) | V | Emotes → Light a firework | |
| A quad of one's own (for who holds the Game Pass), anywhere in the valley | K (or `/quad` in the chat); Shift goes faster; E, or K again, gets off | Emotes → Ride your quad (again to get off) | |
| Chat | Enter, type, Enter (Escape to cancel) | speech-bubble button | |
| Emotes | T; 1 to 6 for the gestures, 7 to 0 to cheer, clap, jump for joy, rage; or by name in the chat: `/wave`, `/cheer`, `/bow`… | smiley button | |
| The booths of the pier | E at the counter; then the mouse aims and its button fires (Space fires too); E or Escape leaves | tap or hold where you aim | |
| The quad race | E in the paddock; arrows or WASD steer; Shift drifts; Space hops; E gives up | the stick steers; Run drifts; Jump hops | left stick, trigger, A |
| The keys of the game one is playing, again | H, or the small **H · keys** button under the line of the game (they are shown by themselves when a game opens) | the **? keys** button | the arcade cabinet has them written under its picture |
| Stuck somewhere | `/kill` in the chat: WASTED, then back at the mill | the same | |
| Full screen | the button with four corners at the top right, or Settings → Display (Escape leaves) | the same, where the browser allows it (not on an iPhone) | |
| Performance figures | P | Settings → Performance figures | |
| Back to the mill | R, held for a moment (a touch of it only says so: the key is next to E, and a newcomer who missed E was sent back to the start) | | |

The character walks, runs, jumps, and walks on the bridges, the steps and the pier. It swims in the ponds
and in the sea (Shift for a sprint), sits on benches, logs, chairs and beanbags, lies in hammocks, and rides
the big wheel: stand on the platform under it, board a car when one comes by, ask to get off and you are
put down at the bottom.

**Chat**: what you say appears in a log and in a bubble over your head. **Who hears it** is said above the
box: the chat opens on *Everyone* — the whole room reads the line — and the button left of the line (or Tab)
switches to *Nearby*, the visitors within twenty metres only; that choice is the browser's from then on. In a
cave the chat is on *Nearby* (the caves are safe places). The first three lines somebody says nearby are
followed by a word, for them alone, on who reads them and how to talk to the whole oasis. Each line says when
it was said — the hour and the minute in the reader's own time zone, written their browser's way. The relay keeps nothing — a line is relayed and forgotten (200 characters
at most, five in a row then one every two seconds), and nobody is shown what was said before they came —, but
**the host notes each line for the administrators**: who said it, in which room, to whom, when; the last
5,000 lines, fourteen days at the most (`server/chatlog.js`, read on the page `/admin`, *Chat*; the privacy
page says so, and what is said to Billy is not chat: it is not there). With each line the browser and the
address it came from are kept apart — never shown, not even to the administrators —, so that the author of a
line can be put out (*Kick*), sent back to the common rooms from a room of its own (and not let back in for an
hour, even once the room has emptied or gone to sleep), or kept out (*Ban…*: by their browser and the account it
is signed in to, their address too if asked, told so or in silence) from the line itself (`POST /api/chatlog`;
`Room.oust` in `server/protocol.js`). Such a ban says which line it came from: *Kept out* shows neither the
browser nor the address it holds (the server does not send them), and lifts it as one — a silence on every
browser it was put on. **What may not be said is hidden**
(`server/decency.js`, the same rules on both sides — the relay's are the ones that count): the address of a
site, a slur, a strong insult thrown at somebody, a threat, a call to hurt oneself, a slogan of hate are
replaced by `********` for everybody who reads the line (the administrators' log keeps it as it was typed,
and says the others read it hidden); plain swearing is left alone. A **name** holds no `@`, no address, no
"http", none of those words and no swear word either: one that may not be worn is refused (its bearer is
told, and stays who they were — or a visitor), on the boards and for an account too. The words are not
written in the code, only their fingerprints: `node tools/decency.mjs` prints those of words given to it.
A page left in the background still receives what
is said while it stays connected: the title of the tab counts the lines, and a mark in the log — *while you
were away* — shows where the reading had stopped (the log holds the last 200 lines; a phone that went to
sleep was disconnected, and what was said meanwhile is gone). What the game keeps is on your own device: your name,
your colour, your size, your hat, the quality tier. What the server keeps: the boards of the games (a name and a score) and, for
a random number drawn by each browser, the days in a row it has visited.

Letter shortcuts (M, F, T, P, R, B…) go by the letter printed on the key, whatever the keyboard; walking goes
by the place of the keys — W A S D on an American keyboard, the same four keys whatever is printed on them
elsewhere. The camera turns with the walker by itself; Settings offers *The camera always stays behind the
character* for who wants it to turn as fast as they do (off unless asked for).

**Commands** are typed in the chat and sent to nobody: `/kill`, `/sit`, the emotes by name — and a few
secret words that do silly things. They are written nowhere: the game only knows their fingerprints (see
`main.js`). None of them works during a game, and a race begins by taking away what they had given.

**Animals of light**: a sun-coloured ring opens above you and a mechanical animal appears in it for five to
six seconds. Everybody around sees them. Ten of them, earned by coming back day after day: a goldfish that
blows bubbles (2 days in a row), a squirrel that nibbles a nut (3), a carp that leaps as up a waterfall (5),
a stag that rears (10), an eagle that spreads its wings (15), a panda that munches bamboo (20), a wolf that
howls (25), a tiger that leaps through the ring (30), an elephant that trumpets (35) and a dragon that coils
round the ring (50). The emote panel (T, or the smiley) is in order: what one does on the spot (sit down,
put the bouquet down, light a firework), the gestures, the cheers, then the animals. It shows where you stand, with a medallion for each animal: a picture of
those that are yours (click one to play it) and of the next one to come, greyed, with the days still to
go; the others stay a question mark until their turn. The pictures are drawn by the game's own renderer
the first time the panel is opened (`rankPicture`). The administrator has them all. After the ten, an
eleventh medallion: the **mushroom cloud**, of light too, for those who found every relic of the world before
(below) — greyed, with the relics found so far, until then.

## Things to do

- **Mostly Up** (south of the beach, through the striped gate): 162 floating stones and planks spiral
  up to a platform 90 m above the lawn. Step on the start plate, and the clock starts when you leave it;
  it stops on the summit. Easy at the foot — wide stones, short jumps — and merciless near the top, where
  the stones are a metre across and the take-off must be within half a metre of the edge. No jetpack, no
  quad there; falling costs nothing but the climb. The best times of the day, the week, the month and of
  all time are on the board by the gate — a marquee of light bulbs, medals for the first three, your own
  line picked out — under the panel of the game's sponsor ("your brand here" until someone takes it). When
  somebody in the same room finishes a game, everybody's boards are redrawn at once and a line in the chat
  says so; a note tells you when they have just beaten your score. The course was checked by a bot that makes every jump: a perfect climb takes about two
  and a half minutes.
- **The booths of the pier**: four striped booths stand at the corners of the pier head, round the big
  wheel (and six more line the walk that leads there: see below). Step up to a counter and press E; the game takes the pointer (the mouse, or a finger) for
  forty-five seconds, and E or Escape leaves it.
  - *Bullseye Alley*: nothing runs on rails. Targets pop up from behind three rows of painted bushes — the
    small ones at the back are worth more — and some slide along once they are up; others are thrown across
    the booth, or swing down from the ceiling on a cord; a golden one flashes past now and then (100 points);
    a black one must be left alone (−40). Everything comes quicker and stays less long as the game goes on.
    A row of hits pays a little more each time. Its backdrop is a sponsor's tarp.
  - *Whack-a-Mole*: nine molehills in a lawn. Moles come up for less and less time; golden ones are worth
    three; one in a hard hat takes two blows; hitting a rabbit costs twenty points and ends the row of hits
    that was paying a little more each time.
  - *Feed the Clown*: hold the button down and keep the jet of milk in his mouth — one smooth stream that
    takes a moment to follow the hand, splashes in his mouth and splatters anywhere else. He slides about
    faster and faster, bobs, then starts changing his mind. A bottle on the wall fills as he drinks.
  - *Ring the Bell*: the high striker, out of 9,999. A needle sweeps the gauge — slowly at the bottom, in
    a flash at the top, never twice at the same pace, quicker at each of three blows — and the scale is
    anything but fair: nine tenths of the way up is worth 5,900. The best blow counts; the bell rings from
    9,000, which takes a blow given within a hundredth of a second.
- **Six more booths along the walk of the pier**, three a side, each asking something else of whoever
  plays (their games are in `Stalls.js`; they are built and opened like the four above):
  - *Buzzer Beater* — an arm and an eye. Hold the button: a needle climbs a meter on the wall (the green is
    about right); let go, and the ball leaves towards where you point. It takes a second to get there, and
    the hoop slides from side to side, resting a moment at each end — less and less as the 45 seconds go
    by: send the ball where the hoop is going to be. The board is there to be used; a row of baskets pays
    more each time.
  - *Stack It* — timing. A floor slides over the tower; a click drops it. What sticks out is cut off, and
    the next floor is as wide as what stayed; dropped just right it keeps its width (three such in a row
    and it grows back a little). Each floor comes faster. Miss the tower and it is over.
  - *Geiger Says* — memory. Four great lamps light in a sequence, each with its note; click them in the
    same order. One more each round, shown a little faster; three mistakes and it is over.
  - *Hook, Line & Sinker* — patience. The sea in a box: the hook goes where you point, no faster than a
    hook can; a fish it touches is caught, and counts once brought up to the surface. The big ones swim
    deep and are slow to bring up; a golden one hurries by now and then; drums of something that glows
    sink through the water (touch one: the fish is lost, and fifteen points).
  - *SCRAM!* — reflexes. The core of a reactor behind a round window; the instant it turns red, click.
    Five alarms; their average, in milliseconds, goes on the board — the lower the better. A click before
    the red costs 300 ms; so does a click on the blue flash the core gives now and then, just to see.
  - *Shell Shock* — attention. Three lead cups, a glowing core under one; they change places, more often
    and faster each round (a fourth cup joins at the fourth round, a fifth at the eighth; later two pairs
    move at once). Which one? Three mistakes and it is over.
- **Arrows of light**: over each of the ten booths a great arrow hangs from a mast and points down at the
  counter, lights running round it — three meshes for all of them together.
- **Meltdown Run**, the arcade cabinet at the top of the ramp of the pier (its board stands across the
  walk): press E and its game is laid over this one, on a small screen with square pixels. The robot of
  the fair — in your colour — runs away from a reactor that is giving up: jump the drums and the pools of
  something green (hold the jump to go higher), duck under the drones that fly low, run under those that
  fly high; an isotope picked up on the way is worth 25 metres. It gets faster. Space or ↑ jumps, ↓ or S
  ducks; on a touch screen, the top of the picture jumps and the bottom ducks (the cabinet hears what is
  pressed on its own screen). After a crash, a jump starts another run; E, Esc or the ✕ in its frame walks
  away. Its keys are written under its picture all along. (While it is played the world behind is drawn one
  frame in four.)
- **Quadmania**: 400 m of gravel track north of the mill, drawn to be driven **flat out**: whoever
  drives well never has to lift. The straight of the start, a long sweeper through a grove planted for it
  (the trunks stand a few metres from the track), esses along the foot of the crags, a straight for the
  ramp, a second sweeper above the beach, and back to the line. No bend is tighter than 21 m in the
  middle of the track (a quad at full speed turns in 12 m, in 17.5 m while a boost lasts). Where to ask is
  written on the ground — a great red mat, RACE HERE, six metres across, with nothing over it (no fern and
  no blade of grass comes through it); behind it stand, side by side, the board of the starts and the board
  of the best times, a mast with an arrow of light between them. **A race leaves every five seconds**, on
  a clock everybody shares, and each start has the name of a colour (Red, Blue, Green, Yellow, Purple,
  Orange, in turn). The board of the starts shows the one that leaves next, counted down to its GO, and
  under it the two that follow, each with its colour and its seconds; when it is too late to get into the
  one that is leaving (under three seconds), the board says so and frames the next one — it never jumps
  from one colour to another. Friends who ask for the same start leave at the same instant, side
  by side on the grid. Then the gantry — three red lights, green — and three laps against the clock,
  seen from low behind the quad. Hold the drift button in a bend to slide through it (let go after a good
  slide and the quad leaps forward) and hop with the jump button. On the way: four **pads** of running
  chevrons of light, each between two posts topped with arrows of light (a second of extra speed); two
  **chicanes** (two walls of bales 24 m apart, one from each side: far enough to change sides without
  lifting); and the **ramp**, at the end of a funnel of bales that brings every quad onto it: taken at
  speed, right after its pad, it throws the quad five metres up for more than a second. Red and white
  kerbs mark the inside of the bends, bales the outside, boards of arrows the way round. Leaving the track
  for the grass is slow; cutting across the fields does not count. There is a stand with an awning beside
  the straight (eighteen places to sit and watch). A bot that follows the middle of the track and never
  lifts needs 54.5 seconds; nothing under 42 is believed. **The first track is kept**: add `?track=classic`
  to the address to drive it (an oval of 330 m round the wheat field, with its own baked maps in
  `public/assets/world-classic`); times driven there are not recorded. Which of the two is the track of the
  game is one word in `layout.js` (`TRACKS`).
- **Flappy Robot**: the little theatre on the plaza at the foot of the pier. Step up before its stage and
  press E: a pair of wings is strapped on your back and you are hung on the stage, in front of everybody.
  Click, tap or press Space to flap; the rest of the time you fall. You do not travel: the scenery does —
  painted clouds and hills scroll behind, waves rock at the bottom, and candy-striped columns come by in
  pairs, one hanging from the flies, one standing in the waves, with a gap to fly through. Each pair
  passed is a point; they come faster and the gap narrows as the flight goes on. Touch a column or the
  waves: feathers, a splash, and the flight is on the board beside the theatre. What can be touched is
  plain to see: the flyer is made small for the flight and flies inside a **ring of light** — the ring is
  exactly what must not touch anything; the sea is one line of foam, in the very plane one flies in
  (nothing rocks in front of the flyer); and the picture is framed to the screen — the whole stage on a
  wide one, the flyer and what comes at it on a phone held upright. When nobody is flying the scenery
  idles along for the passers-by.
- **The Grandstand**: the striped tower behind the lawn. Its stair winds round it for twelve turns, with a
  landing on each that faces the climb, up to a deck 84 m above the lawn: the place to watch friends climb
  and cheer them on (Cheer, Clap, Jump for joy, Go! Go!). Nobody gets from the tower into the game.
- **The diving boards**: on the other side of the tower, three planks with a red tip stick out over the
  Splash Pool — *The Toe Dip* (32 m above the water), *The Belly Flop* (60 m) and, off the top deck, *The
  Leap of Faith* (84 m). Walk off the end and let go of the keys: one falls head first, like a swan. A
  ring of red and white floats marks the middle of the pool; the water is deep there, and only there.
- **The big red button**: at the top of the island, beside a sign that says *FREE NUCLEAR EXPLOSION! —
  Everything is destroyed already anyway, so enjoy the show!* Press it: a siren winds up, the screen
  whitens, and far out at sea a fireball rises into a mushroom cloud that everybody in the room sees, from
  the pier to the valley. A ring races over the water; when it reaches you, the boom, a trembling camera
  and a gust in the trees. Nobody is hurt (and a game being played is not shaken). One for the whole room
  every fifteen minutes: the button's lamp is green when it is ready, and the prompt counts down.
- **The boulder of the island**: every 45 seconds a boulder rolls down the whole path of the island. The top
  of the screen says how far above you it is: step into one of the hollows cut in the rock, or out onto one
  of the timber walkways over the drop, and let it pass. Stay on the path and you are flattened.
- **Ways to end up WASTED**: the boulder; a pond of acid hidden in the woods of the north-west (nobody will
  tell you where); the shark, for those who swim out to where the sea ends; the red mushrooms at the foot of
  the trees (pick one and eat it: a bad idea); `/kill`. A few seconds later you are back on your feet.
- **A swan dive**: fall more than ten metres towards water deep enough to swim in, and the robot tips over,
  arms spread, then joined, and goes in head first. The pool of the great waterfall is deep enough: walk off
  the lowest terrace above it.
- **The item shop** (O, or the bag at the top right): one bright screen with everything a visitor can own,
  on shelves of cards dressed by rarity — each with a picture of *your* robot wearing the thing, drawn by
  the game itself. Pick a card: what it is, what it costs, and a button to buy it (or to put it on and take
  it off, once it is yours). On the shelves: two **jetpacks** (the real one, a second and a half of thrust;
  the light one, three tenths of a second — three metres or so — once every fifteen seconds), eighteen **hats** (crown, wizard hat, top hat, cowboy hat, straw hat,
  cap, beanie, pirate hat, Viking helmet, chef's hat, a cap whose propeller turns, party hat — and a halo that
  floats over the head and glows, a jester's hat with a bell on each of its three tails, antlers of ten points,
  a sombrero wider than the shoulders, a graduation cap with its gold tassel, a traffic cone), twenty-two **paint jobs** drawn by the
  material of the robot itself (gold plating: facets and gold dust that glitters; chrome: a mirror with the
  sky, the horizon and the grass in it; an atomic glow: a dark shell with green veins that breathe; candy
  paint: lacquered stripes in five flavours, turning slowly; galaxy: a night sky with nebulas that drift and
  stars that twinkle; meltdown: black slag with the fire of the core crawling in its cracks; plasma: filaments
  of violet and cyan; a mirror ball: little mirrors that twinkle; hazard stripes, yellow and black; a tuxedo:
  black jacket, satin lapels, white shirt front, bow tie, carnation, cuffs and gloves — the head keeps the
  colour of the robot; holographic: a foil in shards, every colour sliding over it as one moves; marble and
  gold: white stone, grey veins, cracks mended with gold; a circuit board: gold traces from pad to pad, signals
  running along them, lamps that blink; deep frost: blocks of blue ice, snow on what faces the sky; the last
  sunset: a sky from the first stars down to the embers, the sun going into the sea on the chest; tiger;
  woodland camouflage with a star stencilled on the chest; a rust bucket: old paint that flakes, rust, rivets
  that weep; polka dots: cream dots in staggered rows on the red of the fair's awning; a chequered flag: black and
  white squares of eight centimetres; the last cow: white, black patches, a pink muzzle; a blueprint: a fine grid and
  a bolder one in white on blue, and a circle with its centre lines on the chest — these last four, like the circuit
  board, are drawn flat on each face of the body: `pFlat` in `SurfaceMaterial.js`) and a
  **box of fireworks** (V: a rocket goes up and bursts). The four **trails** (stardust, confetti, bubbles,
  fallout) are no longer sold: whoever bought one keeps it, wears it, and still finds it in their shop.
  Everybody sees what you wear and leave behind you; none of it helps at the games. The first shelf is the
  **Game Pass** (see *The shop*).
- **Jetpack**: press jump again in the air. A second and a half of thrust, refilled on landing; it does not
  work in caves, on the island, around Mostly Up or on its tower. The **light one** has a small tank
  (three tenths of a second: it lifts three metres or so) and needs fifteen seconds to get its breath
  back between two goes: a small gauge at the bottom of the screen fills while it does (`Hud.setJet`) — asked for
  sooner, the robot turns a somersault and the gauge gives a start, without a word. To who flies it without
  the Jetpack, while the shop is open, that moment also brings — once in five minutes at the most, at the bottom
  of the screen — **the offer of the Jetpack**: "Out of breath? The Jetpack never is: it fires at every jump and
  climbs about 12 m — over three times as high as the Lite. Yours for good." (from a jump, the Jetpack climbs
  11.7 m, the Lite 3.6: the walk test measures both), with a gold **Get the Jetpack · $30** that opens its payment
  at once, as the button of the shop does, and *Not now*; never during a game, a ride, a card or a payment, nor
  over another offer (`jetOffer` in `src/main.js`; its words: `JETPACK_OFFER` in `src/app/pitches.js`). Who has both chooses which one is
  on, in the item shop (*Equip* on its card; *Take it off* to fly with none). **Everybody has the light one for a day**:
  the twenty-four hours that follow a first visit (the shop tags it *Free today* and says how long is
  left; a line in the chat says so on the first visit). After that, pressing jump in the air says — kindly, at the bottom of
  the screen — that everybody gets a free jetpack for 24 hours and that this day is over, with the three ways to keep flying
  and their prices (the Jetpack Lite, $5; the Jetpack, $30; the Game Pass, $19 a month, which comes with the Jetpack): the line
  carries a **See them in the shop** button that opens the item shop — once in five minutes at the most, a short
  line once a minute at the most: the press is not lost, see the somersault.
- **A somersault**: pressing jump again in the air when no jetpack lights — none, the light one out of breath,
  one that has burnt out, a place where none works — turns the robot once round, forwards, in six tenths of a
  second (`FLIP` in `player/PlayerController.js`; the state `ANIM.flip` travels like any other, so everybody
  sees it). It is for the fun of it: the jump is as high and as long as without.
- **Four sizes**: Settings → *Your robot* asks for a size next to the colour — *Pocket* (a tenth smaller),
  *Classic* (everybody's), *Jumbo* (a tenth bigger) or *Titan* (a fifth bigger). Everybody around sees it. The
  three that are not Classic, and two more rows of colours (black among them), belong to the Game Pass:
  without it they carry a padlock there. The card of the welcome shows only what is everybody's — the
  sixteen colours, no size to choose, not a word of the pass (nothing on a first visit looks like something
  to sell) —, and all of it to who holds the pass. In the quad race everybody is the same size.
- **Sitting on the ground**: X, anywhere on dry land — the robot sits down cross-legged, hands on its
  knees, and the others see it. The first step gets up.
- **Flowers**: walk up to a flower and pick it (E): a bouquet grows in your hand, flower by flower. B puts
  it down; swimming loses it. With a bouquet in hand, standing next to another visitor offers to **give it
  to them** (they take it if their hands are free), and at the feet of the golden dog, to lay it there.
- **Billy the AI**: an alligator lounges in a beanbag chair on the deck of the great pond, a "life coach" badge
  over his name (*Billy the AI*: an AI answers for him, and says so if asked). Talk to him (the prompt by his chair, then type): a question or anything else on your
  mind, and he answers in one sentence that sails past the point and lands on it. The conversation is
  between the two of you: nobody else sees it (its lines are marked "only you" in the chat), and he
  remembers what the two of you just said — never what somebody else told him. An easel in the flower bed
  by the house (*GET LIFE ADVICE*) and two planks further on show the way to his deck.
- **The sky villages** *(released in three stages by the owner's switch `sky` — see "What is released"
  below: **hidden**, nothing of them exists — no gate, no village on the mountains, no mega map, not a word
  from the characters; **soon**, their gate stands on the lawn, closed, under a sign: "Soon, the sky will
  open"; **open**, everything. `?sky=1` at the end of the address shows them ahead of time to the
  administrator — whose key the server checks — and on a development page. The large map writes the names
  of the villages, and their prices only if `mapPrices` says so)*: step up to the Sky Gate — the
  stone ring in the meadow of cornflowers west of the arrival, turned towards its banner — and choose one of fifty villages perched on
  the mountains, in the window of the villages (a card each: its logo, or a mountain in its colours while it
  is for sale; its name and its line; its height and its price — or that it is sold —; how many people visited
  it and how many times its site was opened; *Go there*, *Buy it*, *Visit* its site): you are carried there,
  facing the valley. The ring of each village leads back, or on to another village. A village that nobody has taken
  yet says so on its sign, with its price; step up to its board to buy it (see *Sky villages for hire*).
- **Listening**: every place has its sound — the surf on the beach and the water lapping under the pier, the
  wind in the leaves round the mill and the ponds, the roar of the waterfall, brooks, birds, a colder wind up
  in the mountains, drips in the caves — and its music: a fairground waltz on the pier, something quiet
  everywhere else, something epic that builds as one climbs Mostly Up. Nothing of it is a recording: it is
  all synthesised in the browser (`src/audio/`), so there is nothing to download. Settings → Sound sets the
  two volumes (zero switches a family off altogether).
- **Places to sit**: benches along the promenade, cushions and benches all over the temple, logs, chairs…
- And the rest: the big wheel, the hammocks, the beanbags and their laptops, the caves, the animals of light.

### The shop

While the server has no Stripe key, **nothing is sold and everything is free** — hats, jetpacks, paint,
fireworks: the item shop says so and lets everything be put on. With a key, the shop opens
(`/api/status` then says `"shop": "test"` or `"live"`) and the bag at the top right carries a gold dot:

| What | Price | |
|---|---|---|
| **The Game Pass**: every hat, every rare paint job (nine), the jetpack, four sizes, two more rows of colours, a quad of one's own | $19 a month — the one thing sold by the month | the first shelf of the item shop (O) |
| The jetpack | $30, once | the item shop |
| The light jetpack (a small tank, one go every fifteen seconds; free for the first day) | $5, once | the item shop |
| A hat (each of the eighteen) | $9.99, once | the item shop |
| A paint job: gold plating, holographic, marble and gold, galaxy, chrome, tuxedo, meltdown, plasma, circuit board, atomic glow, mirror ball, deep frost, last sunset — and the nine of the *rare* shelf, which the Game Pass lends: candy paint, tiger, last cow, blueprint, camouflage, polka dots, chequered flag, hazard stripes, rust bucket | $19, $18, $17, $16, $15, $15, $14, $13, $13, $12, $12, $12, $11 — $9, $9, $9, $9, $8, $8, $8, $7, $7, once | the item shop |
| The box of fireworks (never empty) | $15, once | the item shop |
| The sponsor's panel over the board of a game (fourteen of them) | an auction, from $1 (see below) | step up to the board ("Sponsor this game · from $1"), or the shelf *Sponsor a game* of the item shop |
| The backdrop of the shooting gallery | $699, once, for good | at the counter side of Bullseye Alley |
| A gondola of the big wheel (twenty-four) | $199, once, for good | the red kiosk by the steps of the wheel: "The gondolas and their sponsors" — pick a free gondola: its card, then what its banner will show, then the payment (the administrator is offered to buy one as well, beside "Fill this place in": they were only ever offered that last one, and the owner of the fair could not buy a gondola of their own wheel) |
| The panel on the roof of a beach hut by the pier (twenty-six, numbered from the north) | $99.50, once, for good (half what a gondola costs) | on the sand by the hut itself: "Buy beach hut 5 for good · $99.50, once" — or the Trading Post: "Choose a beach hut" |
| A plaque for a companion, round the plinth of the golden dog (seventy-two) | $20, once, for good | step up to a bare plate: "The upper plate, for your companion · $20" |
| A plaque on the wall of the companions, in the cliff round the dog (324 more, no. 73 to 396 — while the switch `plaqueWall` is on) | $20, once, for good | climb the library stair to a gallery and step up to a bare plate, as round the plinth |
| A sky village (fifty) | $49 to $25,599, once, for good | at the sign or the board of the village — "Buy … · $399, for good" — or *Buy it* in the window of the villages: its card, then what it will show (a name, a line, a site, a logo — "Fill it in from my site" reads them), then the payment |

**Everything is sold for good but the Game Pass.** The backdrop, the gondolas, the beach huts, the sky villages
and a room of one's own were sold by the month once: they are paid once and kept now (`forLife` in
`server/catalog.js`). `/api/checkout` sells nothing else of them: a payment page asked for by the month — by a page
of the game loaded before the change — is refused with a 409 that says to load the page again, and nothing but
the Game Pass can open a subscription (`createCheckout` in `server/stripe.js` refuses it too). **Whoever holds
one by the month since before keeps it until that subscription ends**, exactly as before: they look after it —
or stop it — from the place itself (*Look after it, or stop it*), its months are counted on the wall of thanks and
in *Sales*, a payment page by the month opened just before the change and paid after it is still given, and when
Stripe says the subscription ended the place is free again (a room falls asleep). They cannot turn it into one
for good while it runs (the place is theirs: *Somebody already has it*; *You already have a room*); once it has
ended — a room asleep — it is bought, or woken, for good. The prices for good are the owner's to change:
`PRICES` in `server/catalog.js` (`tarpLife` $699, `gondolaLife` $199, `hutLife` $99.50, `roomLife` $199) and
`VILLAGE_LIFE_PRICES` in `src/world/layout/sponsors.js` for the villages — $49, $99, $199, $399, $799,
$1,599, $3,199, $6,399, $12,799 and $25,599, from the lowest shelves to the highest. (The prices of a month that
sit beside them — `tarp`, `gondola`, `hut`, `room`, `VILLAGE_PRICES` — are what a place held by the month since
before is counted at: they sell nothing.) A place bought for good keeps its payment: taken down from the back
office, it can be given back from there (*Take down and refund*), or later from the list of refunds.

**Sponsoring a game is an auction.** The panel over the scores of each game goes to the highest bidder. The
first bid is one dollar; to take a panel that somebody holds, bid at least a dollar more than they paid (a
tenth more once the bids pass ten dollars). A bid is paid once, on Stripe, and holds the panel until
somebody bids more: that day the newcomer takes the place (the panel starts empty again) and the one who
held it gets **the whole of their payment back, automatically** — the server asks Stripe for the refund and
leaves them a word, shown the next time they open the game. A bid that arrives too late (somebody paid more
while they were on the payment page) is refunded at once in the same way; so is a sponsor the administrator
takes off a panel. Every refund is written down, and the administrator sees the last thirty with the
sponsors (`GET /api/sponsors`): one that Stripe refuses — a card payment can only be refunded for about six
months — is marked there, to be settled by hand. Two things to know before selling for real: Stripe keeps
its fee on a payment that is refunded (about 30 cents and 2.9 %: a one-dollar bid that is outbid costs the
fair a few cents), and the rules of the auction are three lines of `server/catalog.js` (`AUCTION`,
`nextBid`).

**The Game Pass** is a subscription ($19 a month, `PASS` in `server/items.js`: the price, the lines of the
card and its last words — *Atomic Oasis is not made by a multinational, but by a guy on a couch*). For as
long as it runs, its holder wears every hat of the shop and every paint job of the *rare* shelf — nine of them:
candy paint, hazard stripes, tiger, camouflage, rust bucket, polka dots, chequered flag, last cow, blueprint — (the
cards say *With your pass*; what is bought stays after the pass), flies with the jetpack — the real one: a second
and a half of thrust —, picks the size of the robot among four, and its colour among thirty-two instead of sixteen,
and has **a quad of their own** to ride anywhere in the valley (`rideQuad` in `src/main.js`: the K key, a button
in the emotes that only a holder is shown, `/quad` in the chat; asked again, or E, one gets off; not in a game, on
a seat, in the water or in a cave — a quad wants open ground. Whoever has no pass is told where it comes from. The
others see the quad as they see those of the race).
What it lends to wear is one function, `passGives` in `server/items.js` — every `hat:`, the two jetpacks, every paint whose
`rarity` is `'rare'`: a rare paint added later comes with the pass by itself — read by the shop of the game (what is
*lent*) and by the server (`server/wardrobe.js`: what the others may see a visitor wear). One line of the card is a promise: the weather of where
one lives, with its day and its night, is to come. Its last line is asked, not given — *Help me win the hackathon!*
(`PASS.plea`, a heart where the others have a tick; the mail that thanks for a pass lists `PASS.perks` and leaves it
out): take `plea` away when the hackathon is over, and the card goes back to six lines by itself. Its banner, at the
top of the shop, says *What is inside* without being
opened: the six and the plea, in a few words each (`passTiles()`) — two columns beside its ticket, a word more under
each, the plea whole on its line; a column of seven on a phone. The card of the shop then reads *Look after it, or stop
it*: it opens Stripe's customer portal (payment method, invoices, cancelling). **Stopped** there — to end with
the month paid for —, Stripe says so at once (the event `customer.subscription.updated`, step 2 below): the pass
is marked stopped on its holder's record (`passStopped` in `server/shop.js`), the card says *Stopped: it is yours
until 12 March 2027, and nothing more will be charged* and offers *Look after it, or keep it* (the portal can take
the stop back: the mark then goes), and its holder is told — in the game, and **by e-mail**, once (*Your Game Pass
is stopped — it lasts until …*: `passStopMail` in `server/mail.js`). When Stripe says the
subscription has ended, the pass goes, the robot takes back a colour of the first sixteen and its normal
size, and a word is left for the next visit — and, when nothing was said before (stopped at once, a new month
that could not be paid, stopped by you in Stripe), the e-mail says it has ended, and why. The pass is kept with
the account when there is one, with
the browser otherwise, and follows a browser that signs in. What it lends is decided by the server
(`passGives`) and is never asked of the browser.

**The free day** is the server's too: the instant of the first visit is kept (for the browser, then for
the account), and for twenty-four hours `/api/shop` lends the light jetpack (`TRIAL` in `server/items.js`:
what, for how long).

**Two cards make an offer in full**, never in the middle of anything (a game, a race, a payment, a sentence
being typed), each **six times at the most**, counted from the first visit, each time with words of its own — a
line over its title, a title, a sentence, a way to say no. The card of the **Game Pass** comes to who plays
without it **fifteen minutes, one hour, two hours, a day, two days and three days after their first visit**;
the card of an **account** to who plays without one, **in between: ten minutes, forty, an hour and a half,
half a day, a day and a half and two days and a half** after it ("Shall we remember you?", then "Anyone could
be you right now."…) — never again once they have one (`src/app/pitches.js`: `PASS_TIMES`, `PASS_LINES`,
`ACCOUNT_TIMES`, `ACCOUNT_LINES`, `passDue`, `accountDue`). What each gives is on it in tiles (`passTiles()`
in `server/items.js`, `ACCOUNT_PERKS` — the six of the pass two by two and its plea under them in one line, three by
three on a phone held sideways: the card fits a window 560 pixels high without scrolling), the price over the button (an account: free, thirty seconds, no
e-mail needed). The browser keeps when it first came (`mmf.first`) and how many of each were passed
(`mmf.passcards`, `mmf.accountcards`): who comes back after a while gets the last one that is due, not the
others; one comes a minute and a half into a visit at the earliest, never within four minutes of another card
(when both are due, the Game Pass first), never twice in a visit. (`pitch` in `src/main.js`; `Hud.pitch` draws
them.) Escape or the button that says no closes them. The administrator sees them whenever they like: links at
the bottom of their settings — each shows its six cards in turn; a fourth, *a place for a sponsor*, shows the
card of each kind of place in turn (a gondola, a beach hut, the backdrop, the panel of a game, a sky village — see
*Becoming a sponsor*), whose button then leads nowhere. On a development page they only come by
themselves when the address asks (`?pitch`).

What a visitor owns is one list, `server/items.js` (id, name, price, shelf, rarity, the words on the card):
add a line there and it is sold. Prices of the places are in `server/catalog.js` (and `VILLAGE_LIFE_PRICES` in
`src/world/layout/sponsors.js` for the villages): the browser is shown them and is never asked what
something costs. Payment happens on Stripe's own page (the game never sees a card); the visitor comes back
to the game, and what was paid arrives a few seconds later. (With Stripe's publishable key, the same form
is shown on a card inside the game and nobody leaves: step 5 below.)

**Switching it on** (Stripe dashboard, then the secrets of the Worker — never in a file):

1. *Developers → API keys*: copy the **secret key** into the secret `STRIPE_SECRET_KEY`. Start with the key
   of test mode (`sk_test_…`): payments are then made with Stripe's test cards (4242 4242 4242 4242) and no
   money moves; the game says "Test mode: no real money" on what it offers.
2. *Developers → Webhooks → Add endpoint*: the address is `https://<your site>/api/stripe/webhook`, the
   events are `checkout.session.completed` (something was paid), `customer.subscription.updated` (**the Game
   Pass was stopped** — or kept after all: its holder is told by e-mail at once, and the shop says until when),
   `customer.subscription.deleted` (a pass, or a room or a place held by the month since before, ended: it is
   handed back) and `invoice.paid` (a month more was paid: it is counted in the takings). **An endpoint made
   before has no `customer.subscription.updated`: add it** (*… → Update details → Select events*), in test mode
   and in live mode — without it, the e-mail of a Game Pass that is stopped leaves only when the pass ends, and
   says that it has ended. If you switch on a way of paying that takes days (a bank transfer, a direct debit),
   add `checkout.session.async_payment_succeeded` as well: such a payment page is completed unpaid, and what
   was bought is given when Stripe says the money came. Copy its **signing secret** (`whsec_…`) into the secret
   `STRIPE_WEBHOOK_SECRET`. (A buyer who comes back to the game is given what they paid for even before the
   webhook says so — see *Becoming a sponsor* — but the webhook is the only thing that tells of an end.)
   Three more are worth adding for the list of the sales (*Sales and refunds*, below): `charge.refunded` (a
   refund made in Stripe itself is written on its line), `charge.dispute.created` and `charge.dispute.closed`
   (a payment the buyer's bank takes back). Without them the list learns of those when a refund is opened on
   that line, or when *Fetch what Stripe remembers* is pressed.
3. Deploy once more, check `https://<your site>/api/status` (`"shop": "test"`), buy a hat with a test card.
   To sell for real, do the same two steps in live mode and replace the two secrets with the live ones.
4. For the Game Pass: *Settings → Billing → Customer portal*, switch it on once (in test mode, then in
   live mode). It is the page where a holder changes a card or stops the pass — and keeps it after all; until it
   is on, *Look after it, or stop it* answers that the page could not be opened. Under *Cancellations*, choose
   **at the end of the billing period**: the terms of use promise that a stopped pass lasts to the end of the
   month paid for, and the e-mail then says until when — and that it can still be kept. Chosen *immediately*, the
   pass ends at once and the e-mail says it is stopped and has ended: say so in the terms (`src/app/legal.js`)
   if that is your choice.
5. Optional — **the payment form inside the game.** *Developers → API keys* again: copy the **publishable
   key** (`pk_test_…`, or `pk_live_…` when selling for real — the one of the same mode as the secret key)
   into `STRIPE_PUBLISHABLE_KEY`, and deploy. From then on *Buy* opens Stripe's form on a card laid over
   the game (their "embedded Checkout": still a frame of Stripe's, the game never sees a card): the visitor
   pays there, the card closes, and what was bought arrives — the page never left. Stripe's script
   (`js.stripe.com`) is fetched the first time somebody buys something, never before. Whenever the form
   cannot be shown (the script blocked by an extension, anything unexpected) the visitor is sent to
   Stripe's page as before; a way of paying that needs a page of its own (a bank's) comes back the same
   way as from that page. Take the key away and everything is as it was. (The form is asked of Stripe with
   the version of its API this was written against: `EMBED_VERSION` in `server/stripe.js`.)

To keep both pairs at once, name them `STRIPE_TEST_SECRET_KEY`, `STRIPE_TEST_WEBHOOK_SECRET`,
`STRIPE_LIVE_SECRET_KEY`, `STRIPE_LIVE_WEBHOOK_SECRET` (and `STRIPE_TEST_PUBLISHABLE_KEY`,
`STRIPE_LIVE_PUBLISHABLE_KEY` for the form inside the game), and set the variable `STRIPE_MODE` to `test` or
`live` (without it, live wins as soon as its key is there).

**VAT and invoices.** A price is what is paid: each payment page tells Stripe that any tax is in it (*inclusive*
— a bid stays the sum bid, whatever Stripe's own settings say of prices). The owner switches **the VAT** on in
the back office (*Sponsors* → *VAT and invoices*), once Stripe Tax is set up in Stripe itself — *Settings →
Tax*: the address of the company and its VAT registrations (France; and the EU's one-stop shop, OSS, once sales
to consumers elsewhere in the Union call for it) —, the details the invoices show (*Settings → Business →
Public details*) and *Settings → Customer emails → Successful payments* (so that invoices are e-mailed). With
the VAT on, each payment page asks Stripe for it (`automatic_tax`): Stripe works out what is due where the buyer
is, out of the price; a business may give its VAT number; a payment made once — everything but the Game Pass —
gets a paid invoice (`invoice_creation` — Stripe charges 0.4 % of it, at most $2), and what is paid by the month
has its invoices anyway. A tax code may be given (the kind of thing sold, in Stripe's words: `txcd_…`; empty, the
one chosen in
Stripe's settings — which code and which registrations is a question for the company's accountant). If Stripe
refuses a page with the VAT (Stripe Tax not set up), the page is made without it — the sale is not lost — and
the back office says why, until a page is made with it again (only a refusal of what was asked counts: Stripe
busy, or out of reach, is not — the buyer tries again). **A payment given back** — outbid, too late, taken down
with the money back, the month of a place held by the month — **that has an invoice** is given back by a credit
note on that invoice (the refund, and what cancels the invoice in the books); if Stripe refuses the credit note,
the money is given back all the same, the plain way, and the owner is told — by e-mail and in the list of
refunds — that the credit note is still to be made, in Stripe. **Invoices**: on each place a visitor paid for,
*Invoices* asks Stripe for those of that payment — a bid's, a place's bought for good (made while the VAT was
on), the months of a place held by the month — with the VAT in them, their page and their PDF, and *Send it* has
Stripe e-mail one again
to who paid. All of it is the owner's alone (`/api/tax`, `/api/invoices`; `server/stripe.js`: `taxed`,
`findInvoices`, `sendInvoice`). A payment made before the VAT was on has no invoice at Stripe: one is made by
hand, in Stripe (*Invoices → Create*).

**The tax code** is chosen in the same form among the few of Stripe's that fit what the fair sells — each with a
sentence saying what it means —, or typed: *The one set in Stripe* (none is sent: Stripe uses the "preset product
tax code" of the account, *Settings → Tax*); `txcd_10000000` *General - Electronically Supplied Services* (the
catch-all for what is digital; Stripe advises a more exact one for who sells in the United States);
`txcd_10201000` *Video Games - downloaded - non subscription - with permanent rights* (a hat, a jetpack, a paint,
a plaque, a room of one's own: bought once and kept); `txcd_10201004` *Video Games - streamed - subscription - with
conditional rights* (the Game Pass); `txcd_10701000` *Website Advertising* (what a sponsor buys). They were read
on Stripe's own list, <https://docs.stripe.com/tax/tax-codes>. One code goes with everything that is sold
(`taxed` in `server/stripe.js`): a sponsor's place is advertising rather than a piece of a game, and would
deserve its own — a second choice in the form, and `taxed` picking by the kind of thing sold. Nobody here is a
tax adviser: which code, and where to register, is for an accountant to confirm.

**Sales and refunds.** The tab *Sales* of the back office — the owner's alone, as is `/api/sales`; a file of its
own beside the page's, `public/admin/sales.js`, which names its own tab and reads its list when its section is
shown — lists everything that was bought, the newest first, fifty lines at a time: when, who (the account, or a browser
without one by the first characters of its name), what in plain words ("Top hat", "Game Pass — monthly",
"Gondola 3 — for good", "Bid on the panel of Spiral of Death"), how much, where it stands (paid, partly
refunded and by how much, refunded, disputed; a subscription that ended), and a link to the payment in Stripe's
dashboard. A search finds a name, an address, a thing; the total at the top counts what the search found. The
list is a ledger the server keeps (`server/sales.js`): one record a sale (`sale:<Stripe's name of the payment
page>` — nothing grows with the number of sales), written as Stripe says a page was paid, and completed at each
month more, at the end of a subscription, at each refund — the owner's, the shop's own (outbid, too late, taken
down), one made in Stripe itself, a dispute. What was sold before the list existed is brought in by *Fetch what
Stripe remembers*: Stripe's own list of the payment pages that were paid is read twenty at a time (each request
goes on from the last, within what a Worker may ask in one request), what is missing is added, what is known is
completed, nothing is doubled, nothing is given or taken. A buyer's address at Stripe is never kept (the privacy
page says so): it is asked of Stripe when a refund is opened, and when a whole address is searched for.
**Refund…** on a line asks Stripe, there and then, what is left of the payment — of what is paid by the month,
its latest invoice paid — and gives back all of it or a part typed in, never more than what is left, with a
reason that is kept and written on the refund at Stripe. A *full* refund takes back what was bought: the thing
leaves the wardrobe (unless it was paid for twice: the other payment still holds it), the Game Pass ends at
once, a room falls asleep, a sponsor's place is freed, and what is paid by the month is cancelled — unless *…and
let them keep it* is ticked. A *partial* refund changes nothing else. The dialog says which, in a sentence,
before anything moves. What Stripe refuses — too old, already given back, a dispute, not enough balance — is said
in plain words and changes nothing; when Stripe does not answer, nobody knows, and that is what is said. A
refund cannot be made twice by a second click: the page draws one token per intention, the server gives a sale
back one request at a time and remembers the token, and the token is Stripe's idempotency key. The buyer is
told as for the other refunds (a note in the game, an e-mail where an address is known), and so is the owner; the
refund is in the list of refunds of the sponsors' tab and off the figures. A payment that has an invoice (the
VAT was on) is given back by a credit note, a part of it by a credit note of that sum; Stripe makes one refund
per payment that way, so a second part goes back the plain way and the owner is told a credit note is still to
be made. (`node tools/sales-test.mjs`: 88 checks against a stand-in for Stripe, `tools/lib/stripe.mjs`;
`node tools/sales-shots.mjs` sells a dozen things to that stand-in and takes pictures of the tab, of a refund
and of the tax code.) Nothing of it was tried against Stripe itself: the first real refund is yours to make, in
test mode, on a hat bought with the card 4242 4242 4242 4242.

**Sponsors.** A place that can be sponsored is held by one sponsor at a time: for good — or, held by the month
since before, for as long as its subscription runs (when it ends, Stripe says so and the place is free again). Its
holder goes to it in the game — "Set up your panel" — and gives a name, a line under it, a link and a logo. **What
a sponsor sends is shown at once**; the owner looks afterwards, and takes down what should not be there — from the
back office (the page `/admin`, below): *Take down and refund* (a bid, or a place bought for good, is given back in
full; of a place held by the month, the month that is running, when Stripe says which payment it was) or *Take
down* (the money is kept — a payment made once waits under *Refunds*, to be given back later if the owner likes) —
and a place held by the month stops being charged either way (its subscription is ended at Stripe). Its holder is told
at their next visit. Only **the plaques of the companions still wait for approval** (see further down):
what awaits is painted there for the administrator's eyes only, words and picture, and standing by it
offers "Approve …" and "Refuse it" (a picture that awaits approval is asked for with the administrator's
key, never by an address anyone could open). The administrator can also fill a place in
by hand, for a sponsor who paid some other way ("Fill this place in") — and there chooses **the colour of
the panel** behind the sponsor's name and logo (a logo made for a dark ground, a brand with its own
colour: the words are written light on a dark panel, dark on a light one). Over the board of a game, a
panel that has a sponsor wears a ribbon along its top: *OUR AWESOME SPONSOR*.

**A sponsor's form fills itself from the sponsor's site.** The address of the site is the first step of the
form — optional, set apart at its top, with a button: *Fill it in from my site*. The fair reads the one page at
that address and fills the form in with what the page says of itself: **a name** (the one the site gives
itself, `og:site_name`; else its title without its tail: "Acme Bikes | Handmade since 1980" is "Acme Bikes"),
**a line** (its description, cut to the forty letters of the form where a sentence ends, or a clause, or at a
word) and **its icon as the logo** (the largest of its apple-touch-icons and PNG or SVG icons; else the
picture it shows when it is shared; else `/favicon.ico`). Each field says in a word where what it holds was
found ("from its title", "its touch icon") until it is touched; every one stays the sponsor's to change, and
**nothing is saved until the form is saved as before**. It is the server that goes to the site
(`POST /api/sponsor/peek { url }`, `server/peek.js`) — an address typed by a stranger, so: https only, on its
usual port, a name of the public web (no IP address however it is written, no `localhost`, no name without a
dot, no `.local` / `.internal` / `.test`, nobody's name or password in it); a site that sends elsewhere is
followed three times at the most, each address checked like the first; six seconds for the page and six for
the icon; 400 KB of the page are read and no more, 600 KB for an icon; no cookie and no word of who asks goes
with the request; and of the page only those three things ever come back — its words cleaned as a sponsor's
own are, its icon as the bytes of a picture (told by how they begin, not by what the site says). **The
browser** turns those bytes into what the game accepts (`iconFile` in `src/net/Shop.js`): drawn on a canvas —
a `.ico`, an SVG, where the browser reads them —, fitted within 512 pixels, kept as a PNG or a WebP under
90 KB, and put in the field of the logo as if it had been chosen by hand; where it cannot, the words are
filled all the same and the form says "No usable icon found: upload yours." One address may ask six times a
minute and thirty an hour, everybody together 1,500 times a day (`LIMITS.peek`, `LIMITS.peekDay`). What it
costs: one request to the server for each press of the button, and nothing kept — a page made to keep the
server busy is read in milliseconds all the same, and on Cloudflare it is the Worker that goes to the site and
reads the page, not the notebook (see *What a stranger can make the server do*).

**The Trading Post** is where sponsors do business: on the north side of the plaza at the foot of the
pier — on everybody's way to the games, and a long way from where one arrives. A red and white kiosk, its
name painted on a plank, a red carpet between brass posts, and over it a board that lists every game of
the fair with who sponsors it, or what the first bid is. Step up to its counter — *The games and their
sponsors* — and a window opens with **every game on a card**: a photograph of it, who sponsors it (name,
line and logo) or "No sponsor yet", what its panel goes for, and a button to bid — without walking to each
board. Under the cards, what else a sponsor can have: a gondola of the big wheel, a beach hut, the backdrop
of Bullseye Alley, a plaque for a companion. The photographs are not files: the game takes them itself when the window
opens (`Photographer` in `src/ui/SponsorsView.js` draws the scene once more, small, from in front of each
game — one a frame), so they show the booths as they stand, a sponsor's panel included, and cost nothing
to download. Under the games, **the gondolas that somebody holds** have a card each — *On the big wheel*:
its number ("Gondola 7"), a photograph of it as it goes round right now, whose it is — so that a sponsor
finds theirs. On the wheel itself a sponsored gondola carries, on both ends, a board wider than the car,
with its number on a stub at the end; a free one keeps a small "Your brand here". (Those banners were
there from the start and nobody had ever seen one: they were wound facing into the car, and the renderer
does not draw the back of a sheet. They now face outwards, and read from left to right from the shore as
from the open sea.) **The beach huts** that somebody holds have a card each in the same way — *On the
beach*: "Beach hut 5", photographed from the boardwalk. On the sand each hut carries, on two posts across
its ridge, a panel that faces both the sea and the boardwalk: a small "Your brand here" while it is free, a
panel wider than the roof with the number of the hut on a stub once it is sponsored (`_hutBanners` in
`src/world/zones/pier/PierZone.js`; how many huts are sold: `HUT_COUNT` in `src/world/layout/sponsors.js`).

**The wall of thanks** is cut into the cliff west of the meadow of the acid pond, where the rock is one
even face: a tablet twenty-eight metres long and ten up the rock — *THANKS TO THOSE COMPANIES, THE GAME
IS FREE FOR YOU!*, read from across the meadow — and under it every sponsor of the fair, the one who puts
in the most first: a rank, their logo, their name and their line, where they are, what they pay. In one
column while they are three, up to four columns of seven (beyond that, "… and 6 more"); the first three
are washed with gold, silver and bronze; and while a place is left the next one is invited ("Your brand
here — from $1 — ask at the Trading Post"). **It is live**: as soon as what a sponsor shows changes — a new
sponsor whose panel goes up, a bid, a panel changed by its sponsor or from the back office, one taken down, a
sponsor kept out in silence or let back — the server tells every room (`{t:'shop'}`) and each page that is open
asks again by itself, a few seconds apart from the others: its panels and the wall follow without a reload. Only
what the sponsors show is asked again — nothing of the visitor's own robot is sent or saved anew. A page that was
out of touch meanwhile (its line dropped, a laptop that slept, a tab that stepped aside) asks again when its line
comes back. (A click counted on a site is not a change; a silence that simply runs out is not told; a sky village
taken down keeps its sign on the pages that are open until they are loaded again.) The rules (`src/app/thanks.js`):

- **who is on it**: whoever shows something on the panel of a game, on a gondola, on a beach hut, on the
  backdrop of Bullseye Alley or on a sky village. Not the plaques of the companions (they are for pets, by people), and
  not the village dressed as an example (nobody pays for it);
- **the order**: what each has put in so far — a bid counts for what was bid, a place bought for good for what
  was paid, a place held by the month since before for every month begun since it was taken. The wall says how
  each pays: "$29 a month" is written as a month, never as a lump sum. One sponsor with several places is one
  line, added up. With nobody on it yet it invites: a gondola, the backdrop — their prices for good;
- **a sponsor entered by hand** (paid some other way) is ranked by what the administrator says was paid —
  one more field of "Fill this place in" — and comes last, without a figure, when nothing was said;
- **where the figures come from**: `GET /api/shop` gives, with what a sponsor shows and never before,
  `pays: { amount, monthly, total }` in cents (`paysOf` in `server/shop.js`). Amounts only: who pays is
  said nowhere, and what a bid went for was already told to everybody who bids.

The tablet is in the rock rather than on it (`ThanksWall.js`): it reads the cliff in section and its face
bends with it, half a metre proud — far enough for the distant, coarser drawing of the ground never to
swallow it — and from its edges a buttress of faceted rock, in the tone of the cliff, runs back into the
ground: a swelling of the rock face, dressed flat where the words are cut. No boulder lies over it. It is
one sheet — a canvas of 2048 × 732, painted when the list changes and not otherwise — on one mesh; the
buttress is merged with the rest of the rock of the fair; logos come the same safe way as on the panels.

**Becoming a sponsor**, step by step. Every place first opens with **a card that sells it**, as the Game Pass's
does — a gondola, a beach hut, the backdrop, the panel of a game, a sky village, wherever it is offered (at the place,
at the Trading Post, in the shop, in the window of the villages). A line over its title ("Gondola 7 of the big wheel ·
for sale"), a title ("Your name, round and round the big wheel"), a sentence, then what it gives in six tiles, each a
headline in capitals over a few words — **LIFETIME** (pay once, yours for good), **BACKLINK FROM A VIRAL GAME** (on
our public sponsors page), **CLICKS COUNTED**, **YOUR NAME IN STONE** (on the wall of thanks) and two of the place's
own (*IN SIGHT OF THE BAY*, *FRONT ROW*, *IN THEIR SIGHTS*…) —, its price in a gold band ("$199 · paid once · yours
for good"), a big button (*Make it mine · $199*), *Not now*, and the small print: paid once on Stripe, and the link
marked "sponsored" on the public page, as search engines ask of paid links — not a promise of any ranking. The panel
of a game says it is **an auction** and never says "lifetime": *OVER THE SCORES*, *NO RISK* (outbid? fully
refunded), *PAY ONCE*…, the first bid or what beats the sponsor, *Place my bid · from $1*. A sky village: *ONLY 50
EXIST* (we ran out of mountains), *YOUR NAME ON THE MAP*, *A PLACE ONLINE FOR YOUR TEAM*, *PRIVATE IF YOU LIKE* (a
password at its door), *LIFETIME*, the backlink. Its picture, on the left, is the place's name in large letters over
its panel as the game paints it, a stand-in name and logo on it, and a gold seal (*FOR GOOD*, *TOP BID*, *1 OF 50*):
a canvas drawn when the card opens, a few milliseconds, nothing for the graphics card; on a phone the card has no
picture and its tiles go two by two under its words (three by three on a phone held sideways), its button in sight
(the words: `sponsorCard` in
`src/app/pitches.js`; the card: `sponsorPitch` in `src/main.js`, `Hud.pitch`; the picture: `src/ui/SponsorPicture.js`).
The plaques of the companions keep their own quiet words: they are not sponsors. The card's button leads to the
form of what the place will show, in a few words now that the card has sold it ("What should it show? …"): it is
asked for *before* the payment — a name, a line, a site, a logo (and the bid, for the panel of a game) — and kept
in the browser while the buyer is at
Stripe's. Back in the game they stand where they stood (no card to pass), the server asks Stripe about that
payment itself (`POST /api/checkout/confirm` with the name of the payment page, which Stripe writes in the
address it sends the buyer back to: nothing waits for the webhook, and a shop whose webhook was never set
still gives what was paid for — the webhook remains what tells of the months that follow, and of an end), the
place is theirs, and what they said it should show goes up at once. The whole fair is told in the chat, by
name and with due praise; the sponsor is thanked by e-mail (the address of their account, or the one given at
the payment); a place held by the month since before is looked after — or stopped — from the place itself. What
a panel says holds none of the words the chat hides.

**Five sponsors on a big attraction.** The big attractions (Mostly Up, Quadmania, Flappy Robot and the games
of the lab — all with a star on the map) have up to five sponsors. The one who bid the most has
the panel over the board of scores, and keeps it; beside the board stands **the board of the five sponsors**
(`drawSponsorList` in `Boards.js`, `roll` in `GamesZone.scoreStand`), the same way round, on the side away from
the gate (or where the game says: `rollSpot`): the five, the most first — a medal, a logo or initials, the
name and the line under it, the bid, the one on the panel and one's own marked — and the places still free
("Your brand here · from $1 · step up and bid"). Standing by it, "The sponsors of …" opens them in a list one
reads (a click opens a site, counted for them), and the second action is the bid. Their places are
`board:<id>` and `board:<id>-2` … `-5` (`server/catalog.js`: `MAJOR_BOARDS`), each an auction of its own: a
bid goes to the first free place or, when the five are taken, against the one that went for the least. The stalls of the
pier keep one sponsor each. The Trading Post lists the big attractions first, each with a photograph of the
whole of it (the ground and the trees are told whose eye looks before each photograph: without that a
picture taken far from the player had no ground under it).

**Clicks.** Opening the site of a sponsor from the game — at its place, at the Trading Post, from the list at
the foot of the wall — is counted on the place (`POST /api/click`; the same address once in ten minutes for
a place). **A place that changes hands starts again from nothing for its new holder; what it had is kept for the
one who leaves it** — outbid, taken down, a subscription that ended, given back from *Sales* —, by the place and by
who they are (their account if they have one, their browser otherwise): **whoever takes that very place again** — a
winning bid, a purchase — **finds their clicks back**, and raising one's own bid changes nothing (`keepClicks` in
`server/shop.js`; a small record, `clicks:kept`: 300 places at the most, none kept over a year). Only the places held
now are added up — on the wall, on the page of the sponsors, in the back office. The wall of thanks writes, under each name, its site and
the clicks of all its places together — no longer where the places are — and, when there are more sponsors
than one face of the rock holds (28), turns its pages every twelve seconds, ranks running on from page to
page. The list at its foot ("The sponsors and their sites", `Hud.thanks`) is one to read: a line for each
sponsor, the most generous first — its rank (the first three in gold, silver and bronze), its logo or its
initials on a colour of their own, its name and the line under it, where it is and its site, what it put in.

**The page of the sponsors, on the web** (`/sponsors`: `server/pages.js`). *Does sponsoring something in the game
give a company a backlink?* Before this page, no: the sponsors' links were all inside the game — painted in 3D,
opened by a script — or in its JSON API, and a search engine follows none of those. Now every sponsor the wall
thanks (the same list in the same order, from what `GET /api/shop` shows a visitor: `liveSlots` in
`server/shop.js` — not the plaques, not a sponsor kept out in silence) is on a page the server writes in plain
HTML: its logo (the picture of its place, `/api/logo`), its name as a link to its site, its line, where it is —
and a link back to the game. **Every link there says it was paid for** — `rel="sponsored noopener"` —, as Google
asks of paid links: a paid link that does not say so risks a penalty for both sites, the one that sells it and
the one that buys it. So it is an honest backlink — a link from a public page that people follow and search
engines read and crawl, which brings visits (the sites linked to are told the visit came from the fair: the
address of the site, `Referrer-Policy: strict-origin-when-cross-origin`) and makes the sponsor's site known to
them — not a vote that lifts it in their results, and the game promises none. Every offer says it: the card of
each place — the panel of a game, a gondola, a beach hut, the backdrop, a sky village — has its tile *BACKLINK FROM
A VIRAL GAME* and says in its small print that the link is marked "sponsored", as search engines ask of paid links,
not a promise of any ranking (`SPONSORED_LINK` in `src/app/pitches.js`), the board of a village for sale has a line
of it (`VILLAGE_PERKS`), and the Trading Post a card, *On the web, too*, that opens the page. It is linked from the gate
of the game (`index.html`: the one link a crawler sees there, with the figures), from the Trading Post and from
the list at the foot of the wall of thanks. Beside each sponsor it says **what it has put in** — the figure of the
wall of thanks (`rankSponsors`: "$1,200", "$29" over "a month · $87 so far", "partner of the fair" when nothing is
known) — and, under it, **how many times its site was opened** from the fair, once somebody has ("1,204 clicks";
nothing for none, as on the wall). The links opened **from the page itself** are counted too: the page runs one
script, its own, of a few lines (`CLICK_SCRIPT` in `server/pages.js`) — when a link that names its place
(`data-slot`: the place that gave the link) is opened with the left button, the middle one or the keyboard, it tells
the fair (`navigator.sendBeacon` to `POST /api/click`, as the game does; the same address counts once in ten minutes
for a place, wherever the click came from). The link itself is left alone: a plain, direct `<a href>` to the
sponsor's site, for people and search engines alike; without scripts the page works all the same, and counts
nothing. The headers let that script run **by its hash** and no other (`script-src 'sha256-…'`, worked out from the
script itself: nothing to keep in step), and let it speak to this site only (`connect-src 'self'`); the pages of
words and the preview with imaginary sponsors keep the strict headers — no script at all — and the preview names no
place on its links, so nothing is counted there. What a sponsor paid being public is said in the rules (/rules),
the questions (/faq) and *Privacy* (the count of the clicks; the IP address held ten minutes in memory to count a
visitor once). `node tools/sponsors-page-test.mjs` checks the page in a real browser, without a build: the amounts
and the order, a click counted (left button, middle button, keyboard; once in ten minutes), the link still direct,
a script slipped into the page stopped by the headers, a phone, the preview. It loads nothing but the fair's own
pictures, and may
be kept five minutes (`Cache-Control: public, max-age=300`: a new sponsor shows within that — on Cloudflare the
Worker answers it from Cloudflare's cache meanwhile, whatever follows a `?`, so that a crawler that comes back
does not wake the notebook). With it, at the root of the site: `robots.txt` (everything may be read but `/api/`
and `/admin`) and `sitemap.xml` (the game, its sponsors, the rules they follow, its figures, by their whole address).
On Cloudflare the files of the site are served before the Worker: these paths are named in `run_worker_first`
(`wrangler.jsonc`), and `tools/dev.mjs` hands them to the local server.

**The rules for sponsors** (`/rules`: `src/app/rules.js` says them, `server/pages.js` writes the page — plain HTML, no
script, kept an hour —, and they are part of the terms of use). What a place may link to, what happens once it is
paid — a completed payment is what makes a place theirs; apart from the automatic refund of a bid that is outbid,
payments for a place are final —, and the small print (valid company details, what is not allowed, the right to
remove a listing, complaints, the limit of liability, French law). The page of the sponsors links to it, and so does
every card that sells a place (*By paying you agree to the rules for sponsors*). **The rules of a link are applied by
the server** each time a place is saved (`server/links.js`, in `POST /api/sponsor` and `POST /api/sponsors`):

- **a site or an X @handle** — `https://…`, or `@name`, kept as the profile `https://x.com/name` (the game writes
  it `@name`: `siteWords`); a profile given by its address on X or Twitter is brought to the same form;
- **what follows a `?` is taken off** (affiliate, referral and tracking addresses do not work), and a `#` that
  carries parameters with it; an anchor stays;
- **no chat or invite link** (Telegram, WhatsApp, Discord, Messenger, Signal and the like — an invitation to a
  workspace too), **no adult content, no gambling** (betting, casinos, poker): told by the *name* of the site — lists
  of hosts, endings (`.xxx`, `.casino`, `.bet`…) and words in the name, with the innocent ones that look like them set
  aside (Essex, Pornic, alphabet). Nothing is fetched for it, and both hosts answer alike. A name is a blunt tool:
  what slips through is taken down from the back office, which shows every link; what is refused by mistake is put in
  by the administrator by hand — the administrator's own word is held to the form of a link, not to the lists;
- **no link shortener**: one that is given is replaced by the address it leads to, which follows these same rules.
  That is the one thing that needs the web: the host follows the link before the place is saved (`whereTo` in
  `server/peek.js`: by hand, five times at the most, 3.5 seconds, each address checked as the first, nothing of any
  page read; counted with the sites read for a form) — on Cloudflare the Worker does, never the notebook, and hands
  it on (`X-Fair-Link`). A shortener that cannot be followed is refused, with words that say so.

The forms say it (*Your website (https://…) or your X @handle*), put what is typed in the form of a link before it
is sent (`acme.com` is `https://acme.com`, `@acme` its profile), and show the server's words when a link is refused.
`node tools/links-test.mjs` checks all of it without a browser and without the web (stand-in sites).

**The questions people ask** (`/faq`: `src/app/faq.js` holds them, `server/pages.js` writes the page — the same plain
HTML, no script, kept an hour). Seven parts — the game, playing, the others, the shop and the Game Pass, the
sponsors, privacy, help —, some thirty questions, each with an address of its own (`/faq#the-shop-…`). Every price
on it is read from the catalogue (`server/items.js`, `server/catalog.js`, `sponsors.js`): the page says what the shop
sells at, whatever it becomes; the rest is words, to be kept true when the game changes what they say (a key, a rule
of the chat, what the pass lends). It is linked from the gate of the game (with the sponsors and the figures: the
links a crawler sees there), from the card *Help & support* (*The answer may be written already*), from the two
other pages, and it is in the sitemap. Two sentences of the game were brought in line with it: the welcome card says
*Shift walk* when the robot runs by itself (it said *Shift run* whatever the setting), and the terms say what the
chat masks by itself (they said it was not filtered).

**What it looks like if the game goes viral: a preview.** To see the fair full — every place taken, the wall of
thanks and the page of the sponsors with a hundred companies on them —, open the back office, tab *Sponsors &
plaques*, and press **See the game with 100 imaginary sponsors** (the game at `/?crowd=100&sky=1`, in a new tab) or
**…and the page of the sponsors** (`/sponsors?preview=100`). In the game it works where the game knows your key —
in a browser where you typed `/admin` and your key in its chat, as for `?sky=1` —, and only in that browser: every
place a sponsor can hold — the panel of every game and the other places of the big attractions (the games still
switched off too: their places are not built, but their sponsors are on the wall), the backdrop, the 24 gondolas, the
26 beach huts, the 49 sky villages for sale (not the demonstration, which stays as it is: nobody pays for it, and the
wall leaves it out), and the plaques of the companions, for imaginary pets — is held by one of a hundred imaginary
sponsors: made-up companies of the end of the world (no brand, no place of the real world), a line each, a logo drawn
by the game (a shape, a colour, the initials), sites under `.invalid` (a name kept for what can never exist: nothing
opens, a word says so), made-up amounts and clicks. The wall of thanks ranks them (four faces of 28, turning), and the
list at its foot, the Trading Post, the boards of the five sponsors and the window of the villages show them. A striped
banner at the top left says *Preview: 100 imaginary sponsors, in this browser only — nothing is sold here*, with
*Leave the preview*. Meanwhile the shop is shut — nothing is bought, filled in, approved or counted (a click, a visit
to a village) — and asking the server again, which the page does whenever something changes, keeps them: nothing is
written anywhere. The same address without `?crowd` is the fair as it is. Without the key, the address shows the fair
as it is and says the preview is the administrator's. (`?crowd=20`: twenty of them; from 1 to 100.) The page
`/sponsors?preview=100` lists the same hundred in the same order, says at its top that it is a preview, draws their
logos in it (no picture is fetched) and links to their `.invalid` sites; it is never kept (`no-store` — on Cloudflare
the Worker writes it itself, without the notebook, and never answers it from the cache of the real page, nor puts it
there) and search engines are told to leave it alone (`noindex`). Both come from one module, `src/app/crowd.js`: the
companies and their lines, their logos, who holds what and what each pays, from one seed — the same everywhere. What
it costs: nothing for anybody else (`src/ui/CrowdPreview.js`, which draws the logos, and the list of the companies are
fetched only when the preview is asked for); for the administrator, some 105 small canvases (about 7 MB) and every
place painted once more, as when a sponsor changes — no mesh, no draw call, no texture more.

**Twenty-five relics** of the world before stand all over the valley (`Relics.js`; where: `RELICS` in `layout.js`
— a wish, and the nearest free ground is taken: dry, level, off the paths, clear of the trees and of what is
built; or `by` a path: so far along it, so many metres to its side): a road sign whose evacuation route
points into the sea, a vending machine under the ivy (in the court of the Lost Temple), the door of a shelter
("back in 5 minutes"), a yellow barrel somebody planted flowers in, a Geiger counter by the acid pond, a
billboard burnt right through, a clock stopped on the last afternoon, a stone of tally marks (on Lookout
Hill), a sunflower with two heads, the last newspaper, a scarecrow in a hazmat suit, a bus stop whose next
bus is always four minutes away, a shopping trolley by the Great Pond, a dish that listens to a silent sky, a
parking meter, a mailbox full of bills, a car with a tree through its roof, a telephone that rings, a weather
board — and, in the woods of the south-east shore, sixty metres from any path, a fallout shelter whose
periscope turns to look at whoever found it. Five more are where one has to go and look (a wish may say `y`:
the relic then stands on something built, or under the rock, and what stops the walker only does so at that
height): a coin telescope at the top of the tower of those who watch the climb, a garden gnome in a gas mask at
the back of a hollow half-way up the island of the boulder, a message in a bottle on the sand of the secret
cove, a rack of bleached postcards on the beach at the foot of the stairs to the golden statues, and a stack of
tins — all peaches, no opener — in the grotto behind the waterfall. Walked up to, each offers "Look at …" and says a line or two (a
note of the screen, which wraps when it is long); which ones were looked at is kept in the browser
(`mmf.relics`). Whoever has found them all sees a **mushroom cloud** go up over their head, made of light like
the animals, in their ring: a flash at its foot and rings of dust along the ground, a stem of golden drums that
rises each out of the one under it, a cap whose rim rolls round a white-hot seam, a collar of cloud round the
stem, embers that fly off and fall (`mushroom` in `player/RankAnimals.js`; two draw calls, as an animal), with a
small boom — and may raise one whenever they like from then on (its medallion, the last of the animals of light
in the emotes, or `/mushroom`): it travels as an emote, so that the others see and hear it too; until then its
medallion and the button say how many are found. They weigh next to nothing: their wood, metal and stone are
merged with the rest of the fair, and everything written or drawn on them is one canvas of 1024 × 1024 on one mesh.

**Wooden signposts** stand at the forks of the paths — past the banner of the arrival, in front of the
mill, half way down the valley, on the plaza, on the boardwalk, by the paddock of the race: a post, and
planks nailed to it that point the way to the games (*PIER GAMES*, *FLAPPY ROBOT*, *MOSTLY UP*,
*QUADMANIA*…), each saying how far it is — and, in front of the mill and where the path of the great pond
leaves its yard, to *GET LIFE ADVICE* (Billy's deck). A plank points along the path to take. **The games
of the lab get planks too, the moment they are switched on**: a post of their own beside five of the others
(`GAME_SIGNPOSTS`) — and one on the path round the great pond, where the way up through the wood to Bee Fly
leaves it —, a plank for each game that is on, pointing straight at it and saying how far — planted
without loading the page again (`buildGameSignposts`). Their names are **painted
by hand**: no font — each letter is a few strokes of a brush drawn by the game
(`src/world/props/handpaint.js`), never twice quite the same, and the same on every device. Where they
stand and what they point to: `SIGNPOSTS` and `WAYS` in `src/world/layout/layout.js`. They cost one draw
call for all of them (every plank is in one picture; the posts are merged with the rest of the wood).

**Who has been here is not asked again.** The card that asks for a name, a colour and a size is for the
first visit: a browser that has a name goes straight into the world, as it was (a line says so, and that the
settings change any of it). `?welcome` at the end of the address shows the card all the same; the tools'
pages keep showing it, unless their address says `?back`.

**Where one arrives.** The first thing a newcomer sees is a banner across the lane — *WELCOME TO ATOMIC
OASIS*, a little mushroom cloud puffing over each of its posts, again and again (twelve pictures on one
strip, shown seven a second: no video, no animated file) — and, to the left, **the rules of the fair** on a
board: there are five, and the fifth is "You are free." To the right, under a little roof, an old page:
**how it all came to this** — the story of the opening told as it is told at the fair (*The last
afternoon*). And at one's feet, on the left of the lane, **an easel** of planks painted by hand: *PLAY ON
THE BEACH!*, an arrow, *GAMES · THE PIER · 150 M* (its back says the beach is behind you). It is low and near: it is read at
once, on a wide screen as on a phone held upright, and hides neither board. A second easel, *GET LIFE
ADVICE*, stands in the flower bed by the house and points to Billy (`NOTICES.beach` and `NOTICES.advice`
in `layout.js`; both are drawn by `drawEasel` in `Notices.js`). **The boards of what is new** stand behind, west
of the lane, by the poppy field: one for each of the three latest days something changed, each headed by
the day its changes went live (`src/app/news.js` keeps every day: add one at the top with each update).
The owner can take the three away, posts and roofs with them, from `/admin` (Releases: *The boards of what
is new*): at once, in every browser, without a refresh — and put them back the same way (`setNews` in
`Notices.js`; the rules at the arrival stop pointing to them meanwhile).

**What a sponsor sends cannot harm the site or its visitors**: text is cut to one short line and loses
anything that looks like markup; a link must start with `https://` and opens in a new tab; a logo is
redrawn as a small picture in the sponsor's own browser before it is sent, the server only accepts a PNG,
a JPEG or a WebP (told by its bytes, not by its name), of at most 90 KB and 1024 pixels a side, serves it
as that kind of picture and nothing else (no guessing of types, no scripts, never as a page), and the game
only ever paints it on a sign.

**The plaques of the companions.** A plate round the plinth of the golden dog is a place like the others
(`plaque:1` … `plaque:72`, `PLAQUE_COUNT` in `src/world/layout/sponsors.js`), except that it is paid once
and kept: no subscription ends it. Back from the payment page the buyer is asked at once for what goes on
it — their companion's name, a few words, a picture if they like (cut square and made small in the
browser; the same rules as a logo on the server) — and never a link. Until the administrator has approved
it the plate reads "being engraved…" to everybody else, while its holder sees it as it will be, marked
*awaiting approval*. Its holder can change it later (the change is approved again). The pictures of the
plates are fetched only when the plates are painted, by whoever climbs up there. **A plaque is for a
companion who is here as much as for one who is missed**, and nothing reads as a memorial only: the offer at
a bare plate, the form ("For your companion — here with you, or missed", and two examples of a few words:
"Still steals socks", or "2009–2024, he loved the sea"), the card of the Trading Post and the e-mail of thanks
say so, as the board by the plates does.

**The wall of the companions.** When the plinth is full — or before —, the owner throws the switch
`plaqueWall` (off as delivered): 324 more plates, `plaque:73` … `plaque:396` (`PLAQUE_WALL` in
`sponsors.js`: four galleries of 36, 39, 42 and 45 columns of two), the same price, paid once, engraved and
approved the same way. Where everything stands is plain numbers in `src/world/layout/plaquewall.js` (the
server counts the plates from `sponsors.js`): never change them once a plate of the wall is paid for — the
plates would move. While the switch is off the server refuses them (`shop.js`), nothing of the wall is
built — nor even downloaded —, and the plates paid for keep what they hold; switched on, the page builds it
as the game runs (`PlacesZone.buildWall`, `zones/places/PlaqueWall.js`, loaded then and only then); off again,
it goes at once, and whoever stood on it is put back at the foot of its stair. 324 plates cannot each have a
cell of their own in one picture: the bare plates share one, the plates that are somebody's but not yet
engraved two more, and the engraved ones nearest to whoever looks get a cell each (sixty at once; twenty-eight
on a phone) — the others, too far to be read, show an engraved plate. Far away, the plates are plain bronze.

**Who owns what.** A purchase belongs to the browser that made it (the random name it gave itself, kept in
its storage) — or, for who has signed in, to their account (see *Accounts*). A guest who clears the
storage of the browser, or plays on another device, loses sight of what they bought: the administrator can
give a thing again (a present), or fill a sponsored place in again by hand.

### Sky villages for hire

There are fifty villages and there will never be more. Each is sold for good, paid once, at one of ten prices —
$49, $99, $199, $399, $799, $1,599, $3,199, $6,399, $12,799 and $25,599: twice as much at each height, a dollar
under a round figure — five villages at each: the five lowest shelves are the cheapest, the five highest the
dearest (the order is worked out from the altitudes when the game starts; the prices are `VILLAGE_LIFE_PRICES` in
`src/world/layout/sponsors.js` — and `VILLAGE_PRICES` beside them, what a village cost a month when they were hired
that way: one held so since before is counted at it). A village for hire carries a made-up name, its price on its
sign ("For sale · $399, for good"), and a board that says what buying it brings (`VILLAGE_PERKS`, same file): one
of only fifty; your name on the sign and on the Mega map; your logo on its sign and its board; a link to your
website at the sign; an address of your own to invite people (`?village=its-name`); a place online to gather your
whole team; private if you like, a password at the gate; and a place to meet where the nearby chat stays between
those who are there.

**Bought like any place of the fair.** At its sign or its board ("Buy … · $49, for good"), or *Buy it* in the
window of the villages: the form asks first what it will show — its name (22 letters: the sign), a line under it
(34), the site, the logo; *Fill it in from my site* reads the name, a line and the icon of the site —, keeps it in
the browser while the buyer is at Stripe's, and puts it up the moment the village is theirs. Shown at once, like
the panels (the administrator takes down what should not be there); the server cuts the name and the line to the
sign. The village then wears it: the name on its sign, over the Mega map and in the welcome on arriving, the line
under it, **the logo on its sign and on its board** (where the "for sale" board stood), its site at both ("Visit
…", each opening counted for it as at any place) — and on its computer (below). Its holder changes it at its sign (*Set up your village*) or
from the window of the villages; the administrator fills in any village by hand there (*Fill this place in*), as
any place. A village is sold once the sky is open — before that the server sells none —, and never one that is not
for hire (one given to a company in `sponsors.js`, the one dressed as an example). Without the shop, a village is
given to a company by editing its line in `src/world/layout/sponsors.js` (name, motto, colours, web address): it
then stops being for hire. (Its roofs and its flag keep the colours of its line in `sponsors.js`: a buyer's
colours are put there by hand.)

**A computer greets whoever arrives.** A village that has a site has a desk beside the way from its ring, a large
monitor on it turned to whoever comes through: on its screen, **the top of the site** as a browser shows it — a bar
with its address and, under it, a picture of the page. That picture is the fifth field of a village's form (*A
picture of your site (its top)*): *Fill it in from my site* brings the one the site shows when it is shared
(`og:image`, else `twitter:image` — `shot: true` in `POST /api/sponsor/peek`; a PNG, a JPEG, a WebP, a GIF or an
AVIF of 600 KB at the most, fetched in the same six seconds as the icon), or the sponsor chooses one from their own
computer; either way **the browser** redraws it for the screen (`screenData`, `screenFile` in `src/net/Shop.js`:
1024 × 576, a WebP or a JPEG under 88 KB — a picture of a whole page keeps its top, the one a site shares is kept
whole) and only those pixels are sent (a file chosen by hand is always drawn again, whatever its size: nothing a
file says of who made it leaves the browser). The server keeps it as it keeps a logo, under a name of its own
(`screen:<slot>`, served by `GET /api/logo?slot=…&of=screen`; `screen` in what `/api/shop` says of the village),
shown at once, kept when its holder writes again without one — **as long as the site is the same one**: the day the
village's site becomes another (or none) and no picture of that one comes with it, the server lets go of the picture
(the picture of one site is never shown under the address of another) —, gone with the place. Like everything a
sponsor shows it is in sight in the back office (`/admin#sponsors`: beside the logo, a click opens it whole), and
*Edit* can **take it off** there (`screen: false` in `POST /api/sponsors`, and in `POST /api/sponsor` for its
holder). Without a picture the screen
shows a page the fair draws: the name of the village on its colour, its logo, its line, its address. Stepping up
to the desk offers **Open acme.com on its computer**: the site in a new tab, counted for its holder as at its sign.
The desk is made when a village first has a site (one small mesh and a quad; its screen painted within 150 m, its
picture thrown away past 220 m — 1024 × 640, half that on a phone), and nothing stands there before: no desk, and
nothing to walk into (`_desk` in `SkyZone.js`). Only a sky village has one.

**Private, if its buyer likes.** Right after what it will show, the form asks who may come — *Anyone*, or *Password
only* (only those who have it), and then the password, typed twice (6 to 60 characters: a typo is caught) — before the
payment page, which is only told that it is private (`metadata[private]`, never a password). The moment the village is
theirs (Stripe's word, or the buyer's return, whichever comes first) its gate is shut — nobody but its holder goes
in —, and the password, kept in that tab while they pay (`sessionStorage`: never in an address, never at Stripe), is
put at its gate as they come back; the game then offers them one link that carries it, after a `#`
(`?village=its-name#password=…`: no server ever sees that part, and the page that opens it wipes it from the
address at once). Its holder changes it at its sign or in the window of the villages — *Set up your village*, then
*Who may come in*: anybody, or a new password —, and so may the administrator. Its sign and its card wear a lock.

**What private means, on the server** (`server/villages.js`, `src/net/gates.js`). A private village is visited in a
room of its own — `village-<its id>`, an object of the same class as every room (no new kind of object) — which the
relay lets nobody into without a ticket: `POST /api/village/enter` gives one (good for a minute, for that browser and
that password) to its holder and to an administrator, and to whoever gives its password — with a *pass*, good for
twelve hours, for that browser and that password, which the page keeps and gives in its place next time. Whoever has
not the password sees nobody of those inside and hears nothing they say — the nearby chat or the chat to everyone —,
whatever their page sends: those inside are in another room. It is the village and nothing more: leaving it — its
ring, off its mountain top, carried anywhere else — is going back to the room of the fair one came from (the page
sees to it: a private village is no private copy of the oasis — that is *a room of one's own*, below). Whoever stands
in a private village while in the room of the fair (it has just been made private, or they came some other way) goes
in through its gate if it opens for them, and is put back in the valley otherwise; `?village=its-name` of a private
village asks its password on arrival. Kept: whether it is private and a salted hash of its password (PBKDF2, as for
the accounts — never the words, never said back), for its holding: a village that changes hands, or is taken down, is
open again (`villages:gates`, one record). A wrong password is counted for its address — ten a minute, sixty an hour,
then no password from there is looked at for a while (`LIMITS.villagePw`) — and for the village: ten in a row close
its gate to passwords for a quarter of an hour (its holder, the administrators and whoever holds a pass still go in).
A new password sends whoever is inside back to the gate (the relay says `{t:'locked'}` and lets them go: their page
asks again — for the new password, never sending the old one by itself, which would count as a wrong one); opened
to anybody, everybody leaves its room, which is no room any more. Sent out of its room by an administrator (*To the
common rooms*, from a line of the chat), one is carried back to the valley: its room lets them in no more for an hour.
`POST /api/village/gate` (its holder, an administrator: `{ password }`, `{ private: true }`, `{ open: true }`);
`GET /api/villages` says which are private. The room of a village holds a hundred.

**A word to its buyer.** Once, when the village is theirs (the webhook or their return, whichever comes first), in
the place of the thanks to a sponsor: its name, the address to invite people, whether it is private (never the
password), how to set it up, that the receipt is Stripe's — at the address they gave at the payment (or, when Stripe
has none, their account's): `villageMail` in `server/mail.js`, "A sky village bought" in the tab *E-mails* of the back
office (its switch, its words, a test of it).

**The window of the villages** (the Sky Gate: *Travel to a sky village*; the ring of each village: *Another
village*; `src/ui/VillagesView.js`): the villages that are yours first, then those for sale — the cheapest first —,
then those that are taken. Each card: its mark (the holder's logo; the demonstration's emblem; a mountain in its
colours while it is for sale), its name and its line — and a lock on a private one —, its price or *Sold*, its
height (a little staircase of ten steps, and its altitude), how many people visited it and, for one with a site, how many times the site was
opened; *Go there*, *Buy it*, *Visit* its site. The head says how many are for sale and how many times the list
was looked at. **Visits** (`server/villages.js`): somebody arriving in a village — from the window, by its address —
is counted for it (`POST /api/villages/visit`), the same address once every ten minutes, for every village, sold
or not, in one record; so is the window opened. `GET /api/villages` tells the counts to anybody.

**A demonstration.** One village is dressed as an example of what a brand can do with one: the lowest of
the south-east, over the beach, taken by *orka.chat* (`?village=orka` goes straight there). Besides the
name, the motto, the colours of the roofs and of the flag and the link, a line of `sponsors.js` can give a
village an **emblem** (drawn on its sign and on its board: shapes kept in `zones/sky/emblems.js`), a
**pitch** (up to four lines, on a board of its own where the "for sale" board stood, with the link offered
there too) and a **centre** (what stands in the middle of its cushions instead of the incense burner: here
a fountain with an orca leaping out of it). The emblem of the demonstration — an orca in a speech bubble —
was drawn for this game. **Its real logo** is put there as any place is filled in: the administrator walks up to
its sign (or opens the window of the villages: *Fill it in (administrator)* on its card), types the address of
the site in the form and presses *Fill it in from my site* — on the real server it reads the site's name, a line
and its icon —, then *Save*: the name, the line, the link and the logo of that record take the place of its
dressing (its pitch stays on its board, and "A demonstration village" under it); taken down from the back office,
it is dressed as before. It is still not for sale, and not on the wall of thanks (nobody pays for it).

## The world

The valley floor is about 530 m by 360 m, the cove included — some 15 hectares (the terrain itself is
1 km², most of it mountains that are only scenery). A few places are reached from it: up the western
mountain, under the rock, out at sea.

- **The mill**: the house, its outbuilding, the courtyard, the rock garden in terraces with its steps, the
  head race, the wheel in its pit, the tail race, the dam with its sluice and its spillway, and footbridges
  over each of them.
- **Water**: the great pond with its two islands, the mill pool, the iris pond, the stepped cascade between
  them, the brook down to the beach, and a mountain torrent that drops over the crags as a waterfall.
- **Around**: wheat fields, a lookout hill, the old tree alone in its clearing, woods and meadows, hedges,
  paths linking everything (the entrance of the pier is about 130 m from the mill: half a minute's walk).
- **The seafront**: the beach of the cove, the promenade with its palms and beach huts, the grand pier on
  piles with its kiosks and the big wheel. When their switch is on (and the volcano of *No Touch Lava!* stands
  off the head of the pier), **the stepping stones**: a wicket opens in the railing at the far end of the pier,
  behind the big wheel; a timber stair goes down the outside of that end, on piles, to a landing just over the
  sea; and from it a causeway of basalt — six-sided columns standing in the water, a hand apart, like those of
  the crater — leads to a shelf of the same columns at the foot of the cone, where one asks to play: the arch
  of the game, its board of scores and the board of its sponsors stand there then, and no longer on the pier (a
  board at the wicket says where the stair leads). One walks or runs across without a jump; a step to the side
  is the sea, and who is in the water climbs out on the next stone.
- **The stairway and the temple**: at the far end of the great pond, some 450 steps cut in the rock climb
  the western mountain in five flights, with a landing at each turn, to a shelf 85 m above the valley. A red
  gate stands at the top; behind it, a court with a lotus pond and stone lanterns, a pagoda of three roofs
  with a golden figure in its niche, pavilions, a great bell, a white stupa, a row of prayer wheels, and
  strings of prayer flags from the spire to everything around. A lookout with benches takes in the whole
  valley, down to the pier and the island.
- **Above the great waterfall**: rock steps climb beside the fall to three terraces, one above the other,
  each with a pool of the torrent and its own fall. Wade in the pools, sit on the bench of the top one —
  or walk off the brink of the lowest and dive into the pool of the great fall, sixteen metres below (it
  is deep, with banks to walk out on).
- **The High Clearing**: from the top terrace a last flight of steps climbs through a cleft in the rock,
  beside the cascades, to a meadow ringed by woods on a shelf of the mountain, 69 m up: the lake the
  torrent rises in (shallow: wade across), a fire with four logs, three benches that look at the water,
  two hammocks at the edge of the wood — sixteen places to sit.
- **Caves**: the waterfall shoots clear of the rock — walk through its pool, behind the falling water, into
  a grotto lit by crystals; a narrow passage leads on to a second, hidden room. Two more caves open at the
  foot of the northern mountains (behind the fields) and of the southern ones (near the old tree). All have
  chairs and a table; they are otherwise empty, ready to receive things. A last one is not reached on foot,
  and is not on the map: somebody hid things there.
- **Sea cliffs**: where the capes close the cove, the land stands fifty metres and more above the water:
  fluted green faces, a stream that leaves its hanging valley and falls straight into the sea on the
  northern cape.
- **The secret cove**: it is not named on the map. Swim round the southern cape, along the foot of the
  cliffs: a beach in a hollow shut in by rock and woods, palms, a boat pulled up, a fire with four logs
  round it, ten beanbag chairs facing the sea, three hammocks, low tables, lanterns, a chest — and what is
  left of a party: a crate and a keg of OIL, empties in the sand (these are robots). Twenty-one places to
  sit. The sea can also be swum northwards along the cliffs, as far as the fall that drops into it.
- **The Golden Cove**: not on the map either. Swim on northwards past the fall, along the foot of the
  cliffs (the shark keeps to the open sea: it leaves alone whoever follows them): a beach shelves into the
  water there — one finds the bottom and walks out —, behind it a pocket of sand under the
  cliffs, the prints of four very large paws in it, and a stair of 225 steps cut across the face of the
  cliff, a rope on the side of the drop. It climbs to a ledge 44 m above the sea where a dog of polished
  gold, fifteen metres tall, sits on a round plinth and looks out over the bay — an Australian shepherd,
  fluffy, a great ruff round its neck, its ears dropped, its ball by its foot — and with it, in the same gold,
  a cat sitting at its right, a snake coiled at its left, a bird perched on its head. The tablet on the plinth
  is for every pet anyone ever loved, and names the dog, who keeps watch for them all. Step up to it and say
  hello: it answers.
  (It is seen from the open sea, from the island and from the end of the pier.)
  Round the drum of the plinth run **the plaques of the companions**: seventy-two brass plates in two rows,
  one for each pet somebody loves — the one asleep on their sofa tonight as much as the one they miss —: a
  name, a few words, a picture (see *The shop*). It is no graveyard, and **a painted board** says so to
  whoever comes up, before they read a plate: on two posts under a little roof of planks, facing the top of
  the stair, letters of fifteen centimetres — *The good companions. Asleep on your sofa tonight, or missed
  every day: a plate here is for both. An ode to life. They cannot read. Tell them anyway.* — and, smaller,
  the way to have a plate (`COMPANIONS` and `drawCompanions` in `zones/places/Plaques.js`; where it stands:
  `NORTH.companions` in `layout/layout.js`).
  A plate that is nobody's yet is bare bronze; step up to one to take it. With a bouquet in hand, it can be
  laid under a plate that carries a name. (All the plates are one mesh painted from one picture, which is
  only made when somebody comes up to the ledge and is thrown away when they have gone.)
  When its switch is on, **the wall of the companions** rises in the cliff round the dog: four wooden galleries,
  one over the other like the shelves of a library, their back walls carrying 324 more plates, a lamp here and
  there; a sign at the foot of the stair on the ledge, and the stair itself, steep, flight after flight along
  the rock — each flight just inside the gallery it leaves, a landing on each gallery — up to the highest.
- **The island**: a rock 35 m high, about 80 m off the beach (swim across from the north end of the cove).
  A path winds two and a quarter times round it up to a flat top with a ring of standing stones. Along the
  way: nine hollows cut in the rock on the inner side and, on the outer side, eight timber walkways out over
  the drop (two arms joined by a third along the cliff with a rope rail, or one arm out to a round crow's
  nest) — the places to be when the boulder comes down.
- **The sky villages**: fifty small temples on shoulders and tops of the mountains all around, 70 to 246 m
  up. Each has a hall under two pagoda roofs in its colours, two open pavilions with cushions round a low
  table, more cushions round an incense burner, three benches that look down on the valley, stone lanterns,
  a flag, its sign and a ring to go back through — twenty places to sit. They are reached from the Sky Gate
  only. Their sites are chosen by the world baker (places that see the valley); the **Mega map** shows them
  all.
  Round them the mountains stay green however high they are: groves of pines and birches hold on above
  the tree line, alpine meadows take the place of bare rock, and near one village in four a torrent comes
  down a slope in sight of it.
- **Places to rest**: a camp in the woods north of the great pond (six hammocks, logs round a fire, two
  tents); beanbags of all colours under a sail at the north end of the beach, and on a deck on stilts over
  the great pond. Sitting on a beanbag brings a laptop onto your knees.
- **The edges**: mountains on three sides (crags, wooded slopes, rocky peaks) that cannot be climbed except
  by the stairways — ground steeper than about 53° is not walked up, and anything steeper than 60° is slid
  down — and the sea on the fourth, patrolled by the shark. The lane ends at the estate gate.
- **Life**: swans with cygnets, geese, mallards with ducklings, a cormorant that dives and another drying its
  wings, herons fishing in the shallows; gulls over the cove, swifts over the valley, buzzards above the
  mountains. Water birds swim away when you come close.

## Quality and performance

Four tiers (**Light**, **Balanced**, **High**, **Ultra**), chosen automatically from the device and
changeable in the settings (or `?q=low|medium|high|ultra`).

- **Computers** start on Balanced or High according to their graphics card.
- **Phones start on Ultra**, in a phone-sized form: every effect stays on (shadows, reflections, long views),
  but textures and the shadow map are half-size, the resolution is capped, detail distances are shorter and
  the real-time shadow pass is kept for what moves (everything else is in the shadow map baked at load).
- On every device the game **adapts by itself** while you play: when frames take too long it first lowers the
  resolution, then the detail (how far trees, grass and flowers are drawn in full, how often shadows and
  reflections are refreshed), and gives both back when there is room again. It starts doing so within the
  first second of a visit — not before: behind the loading screen, frames are those of a world being built
  (*The door*, below) —, drops faster when the frame rate is very low, and ignores isolated pauses that drawing
  less would not shorten. A tier is a starting point.

Techniques:

- **Terrain**: a single instanced mesh (CDLOD), continuous levels of detail without seams — the detail of a
  vertex depends on its distance alone, so that neighbouring pieces always meet, even on a sea cliff; steep
  ground turns to rock textured from the side, or to hanging greenery on the sea cliffs.
- **Avatars**: each visitor is one skinned mesh — one draw call, whatever it wears. A robot out of sight is
  neither animated nor worked out: the matrices of its bones — fifty and more — are left alone until it is seen
  again (`net/RemoteAvatars.js`).
- **The matrices of the scene are worked out once a frame**, by the picture: the two passes that come before
  it — the shadows that follow the camera, the mirror of the water — take them as the last picture left them, a
  frame old at the most (`Shadows._render`, `PlanarReflection`). With fifty robots in the valley that was three
  milliseconds of a frame; it is under one.
- **Trees**: about 2,400 trees and shrubs in three levels of detail (full mesh, simplified mesh, impostors
  relit from atlases baked at load), all instanced, cross-faded. The old tree keeps its detail three times
  further.
- **Grass and flowers**: placed on the graphics card, generated by tiles around the player.
- **Shadows**: a static shadow map of the valley baked once (the sun is fixed) and a dynamic cascade around
  the camera.
- **Water**: a planar reflection at reduced resolution, rendered only when water is in view, in which trees
  are drawn as impostors.
- **Scenery**: meshes merged per material, small things hidden with distance, boulders instanced and culled
  by map square. All the birds are one draw call.
- **What is large and seen from afar is drawn in few pieces there**: a galleon is three meshes instead of ten
  beyond 75 m (her timber and paint in one plain material — the mean colour of each texture in the colour of its
  vertices —, her canvas, her lights; no ropes: `Galleon.js`, `Galleons._place`); the headland of the Wild River
  and the trough of the slide, cut into pieces that each have a near and a far version, are one mesh each while
  none of their pieces is near (`Raft.js`, `Slide.js`: `_whole`).
- **On the Balanced quality the mirror of the water is refreshed one frame in two**, on the frames the
  real-time shadows skip — as on Light and on phones: no frame carries both extra passes.

### Measurements

Automatic tour through the whole world — the island, the stairway, the temple, the terraces, the Sky Stones,
the secret cove and the sea cliffs included (`?bench=1`):

| Tier | Draw calls (avg / max) | Triangles (avg / max) | Script time per frame |
|---|---|---|---|
| Light | 89 / 151 | 292,000 / 463,000 | 3.3 ms |
| Balanced | 129 / 238 | 535,000 / 823,000 | 6.0 ms |
| High | 160 / 253 | 720,000 / 987,000 | 5.5 ms |
| Ultra | 171 / 269 | 909,000 / 1,266,000 | 5.8 ms |
| **Ultra on a phone** | 99 / 146 | 442,000 / 630,000 | 4.2 ms |
| Light on a phone | 79 / 141 | 251,000 / 383,000 | 3.4 ms |

(Computer rows at 1280×720, phone rows at 844×390.) Everything added since the first version — places,
games, the fifty villages — costs some 25 draw calls on average: each place is merged into one mesh per
material and hidden with distance; a cave is three draw calls, an animal of light two, all the rings on the
water one, the 162 Sky Stones five. Of the fifty villages only the halls and the rings are drawn from afar
(one mesh per sixth of the horizon, 41,000 triangles in all); the furniture of a village (2,500 triangles)
is only drawn for those who stand in it. The fifty signs are one sheet (2000 × 2000) and one draw; a village that
changes hands paints its cell again, and the sheet goes to the GPU at most twice a second. The board of a village
that says something of itself — one a company holds, the demonstration — is a draw of its own (two triangles)
and a picture of its own (512 × 512), painted only when somebody comes within 150 m and thrown away past 220 m:
nothing of it is drawn, or kept on the GPU, from the valley.

(These tables date from before the booths of the pier, the fifty temple villages and the woods of the
mountains. They were not measured again; the quick test that walks from the arrival towards the mill counted
151 draw calls and 474,000 triangles at the lowest tier after them, against 149 and 465,000 before.)

**These are not frames per second.** The development environment had no graphics card: rendering is computed
in software there, which says nothing about real frame rates. Draw calls and triangles are exact; script time
is an order of magnitude (out of a budget of 16.7 ms per frame at 60 frames per second) and varies from run
to run. To know the frame rate on a device:

- open the site with `?bench=1`: the tour takes about 40 seconds and shows the average, the slowest 1 % of
  frames, draw calls and triangles;
- or show the live figures (P key).

## How the project is organised

```
index.html                 the page and its loading screen
src/
  main.js                  start-up, game loop, modes (welcome, walking, free camera, benchmark), cheat codes
  core/                    engine (rendering, adaptive resolution and detail), quality tiers, input, loading
  render/                  shared uniforms and lighting, sky and haze, shadows, surface material
  world/
    layout/layout.js       THE plan of the world: water levels, ponds, streams, paths, buildings, pier, bounds…
    layout/sponsors.js     who lives in each sky village (name, motto, colours, web address)
    World.js               assembles the systems, collisions, shadow bake
    Collision.js  Areas.js heightfield, obstacles, platforms; places added to the playable area (corridors, polygons)
    WorldData.js           baked maps (height, water, normals, ground cover) read on the CPU and the GPU
    terrain/  water/  vegetation/        terrain (and the openings of the caves), water, waterfalls and
                           ripples, forest, grass, small plants
    wildlife/Birds.js      every bird
    props/                 geometry builder, materials, walls, bridges, stairs, rocks, merging and culling;
                           handpaint.js: letters painted by hand, stroke by stroke (the wooden signs)
    zones/mill/            the house, the outbuilding, the races, the wheel, the garden, the bridges
    zones/pier/            the promenade, the pier, the big wheel and its cars
    zones/places/          stairways, the temple (Temple.js), the terraces, the island, the camp, the beanbags,
                           the secret cove, the fall into the sea; Caves.js builds a cave
    zones/games/           the Sky Stones (course.js works out the stones), the boulder, the acid pond, the shark;
                           Booths.js: the four booths of the pier head (and the arrows of light of all ten); Stalls.js: the six
                           booths of the walk; PierGames.js, WingRules.js, core.js: the rules of the games, with nothing of the 3D
                           library in them (the server plays a game again with these: `server/replay.js`); kit.js: what booths share; Notices.js: the banner and the rules of the arrival, the boards of what is new, the booth of the
                           sponsors (the Trading Post), the arcade cabinet; Signposts.js: the wooden signposts; Race.js: the quad race;
                           ThanksWall.js: the wall of thanks, cut into the cliff (who is on it and in which order: app/thanks.js);
                           Relics.js: ten things left over from the world before, by the paths, each with a line to say;
                           Boards.js: score boards and sponsor panels
    zones/sky/             the fifty sky villages and the Sky Gate
  player/                  animated avatar and its poses, controller (walk, swim, jump, sit, fly, die), cameras,
                           Interact.js (what can be done here), RankEmotes.js (the animals of light),
                           Cosmetics.js (hats, jetpack, bouquet, quad — and who owns what)
  audio/                   the sound: Soundscape (what the game calls), Ambience (the places), Music and tunes
                           (three musics, written as notes), Effects (the one-shots), SoundMap (what the baked
                           maps say of each spot), synth (shared parts) — all of it synthesised
  npc/Npc.js               the characters one can talk to (Billy the alligator): their own lines, or the server's
  net/                     multiplayer presence and chat (WebSocket or between-tabs transport, interpolation),
                           Scores.js (the leaderboards), Regulars.js (the robots the fair runs itself)
  ui/                      welcome screen, minimap and large map, chat, action prompts, settings, touch controls;
                           LegalView.js: the terms of use, the privacy policy and the legal notice (their words: app/legal.js);
                           SponsorsView.js: the window of the Trading Post, and the photographs the game takes of itself;
                           OasisPicture.js: the picture of the card of a room of one's own;
                           SponsorPicture.js: the picture of the card that sells a place to a sponsor
  app/pitches.js           the words of the cards that make an offer: the Game Pass, an account, a place for a sponsor — and of the offer of the Jetpack
  app/Benchmark.js         benchmark tour
  app/Updates.js           what is released and new versions, on the visitor's side: the bar, the refresh at a safe moment
  extras/                  the lab's extras (the caves, the figures, the slide and five other games): loaded when their switch is on
server/index.js            Node production server: static files + presence relay + API
server/release.js          the switches of what is released, the version online, a word to every room
server/door.js             the door of the rooms: which room a visitor goes to, the lists, the rules, who gets in
server/replay.js           the referee: a game played again from its seed and what the page wrote down of it
server/urooms.js           the rooms that players make for themselves (switched off as delivered): bought, entered with a ticket, asleep when unpaid
server/rooms.js            …and its reasoning: the common rooms, when one opens, starts, goes quiet
server/stats.js            the game in figures: sums only (the lab's)
server/people.js           the owner's list of everybody who has an account, and what is known of who has none
server/mail.js  mails.js   the e-mails: the words of each (a table the owner can change), and the one door they leave by — its
                           switches, the owner's words, the list of what left (the tab "E-mails" of the back office) and
                           every message of the year (the tab "Sent e-mails")
server/pages.js            the pages for everybody, search engines included: the sponsors with a link each, robots.txt, the sitemap
public/admin/              the back office: a page of plain files that asks everything of the API
public/opendata/           the page of the figures (the lab's)
lab/                       the lab: its pages, its notes (BRIEF.md, INTEGRATION.md), its own server
server/protocol.js         the relay itself (protocol, validation, batching), shared by both hostings
server/api.js  scores.js  npc.js   the API of the game, shared by both hostings: rate limits, leaderboards,
                           the alligator's answers through the Claude API
server/shop.js  stripe.js  catalog.js   the shop and the sponsors: what is sold and for how much, the payment
                           page asked of Stripe and its signed webhook, the places that can be sponsored
                           (src/net/Shop.js is the same thing seen from the game)
server/sales.js            the list of everything that was bought, and the refunds the owner makes from it (the
                           tab "Sales" of the back office: public/admin/sales.js, sales.css)
cloudflare/worker.js       Cloudflare version: Worker + one Durable Object per room, one for the leaderboards
wrangler.jsonc             Cloudflare deployment settings (build included)
.github/workflows/deploy.yml   asks Cloudflare to build after every push (see "Putting it online with Cloudflare")
tools/                     world and texture bakers, tests, measurements (see below)
public/assets/             world maps, textures, avatar model
```

### The world is baked ahead of time

`src/world/layout/layout.js` describes the world (in metres, in a local frame). `npm run bake:world` turns
it into the 1024 × 1024 m maps the game reads: relief, water levels, normals, ground cover, tree positions,
and the map shown in the game. `npm run bake:textures` generates every texture (ground, stone, bark,
foliage, flowers): there is not a single photograph in the project, everything is procedural.

To change the world: edit `layout.js`, run `npm run bake:world` again, reload the page — and, once it is as wanted,
`npm run bake:nav` (the map the regulars find their ways on: see *The regulars*). The race has two
tracks (`TRACKS` in `layout.js`), each with its own maps: `TRACK=classic npm run bake:world` bakes those of
the track that is not in use into `public/assets/world-classic`.

The golden dog of the cove and its companions are baked too: `tools/bake-statue.mjs` describes them as blends
of some hundred and sixty rounded shapes (a signed distance field: eggs, limbs, flaps for the ears, locks of
fur), in groups — the dog's body, its head, the cat, the snake, the bird — each in a frame of its own; it
turns the field into one smooth mesh (surface nets, the normals and the light kept by the hollows taken from
the field itself), gives each vertex the tone of its gold (pale for the ruff, the blaze and the paws, deep
and red for the patches of the coat, dark for a nose or an eye) and writes about thirteen thousand vertices
to `public/assets/world/statue.bin` (293 KB, loaded with the maps; one mesh, one draw call). To change the
sculpture: edit the shapes, run `npm run bake:statue -- --preview=dog.png`, look.

### Adding a zone or a game

1. Describe its footprint in `layout.js` (level areas in `PADS`, paths in `PATHS`, an entry in `ZONES`;
   widen `BOUNDS` if it lies outside the playable area) and bake again.
2. Create `src/world/zones/<name>/<Name>Zone.js` on the model of `PierZone.js`: build the geometry with
   `Parts` / `MeshBuilder`, expose `group`, `colliders`, `update(dt, time, camera)`.
3. Register it in `World.load()` and its obstacles in `World.buildCollision()`.

Repeated stalls are best instanced (`THREE.InstancedMesh`, like the gondolas of the big wheel), fixed
scenery merged (`mergeStatic`) and small things hidden far away (`distanceCuller`).

Building blocks added with the places and the games (`zones/places/PlacesZone.js` and
`zones/games/GamesZone.js` show each in use):

- **A seat**: `world.seats.push(seatAt(x, y, z, yaw, { pose, label, work }))` — `ANIM.sit`, `ANIM.lie` or
  `ANIM.work` (laptop). A seat that moves has an `at(out)` function instead of a fixed place (the cars of
  the wheel, in `PierZone.js`).
- **A walkable place outside the valley floor**: `areas.push(new Corridor(nodes))` or `new Polygon(points)`.
- **A cave**: one entry in `CAVES` (`layout.js`): the line of its galleries and chambers, its lights, chairs
  and table; mouth, walls, lighting, collision and the opening in the terrain follow.
- **Things on the island**: `islandPath(u)` gives the position, height and directions of the path at a
  fraction `u` of the way up; `ISLAND.alcoves` and `ISLAND.beams` are the hollows and walkways already there.
- **A stairway**: one more `{ width, landing, points }` (see `STAIRWAY`, `FALLS.stairs`): the baker cuts the
  rock to it, `PlacesZone._stairs()` builds the steps and makes them walkable.
- **Something to stand on in the air**: a platform with `thick` (a disc or a slab, see `GamesZone._climb()`)
  is solid: one lands on it, and cannot walk or jump into its side.
- **Something that kills**: `player.die(cause, [x, z, facing])` shows the WASTED screen with `cause` and puts
  the visitor back on their feet there a few seconds later.
- **Something to do on the spot**: `world.actionSources.push((player) => near ? { label, run } : null)`
  offers an action (E, or L for a second one); `hud.choose(title, lead, items)` asks to pick from a list.
- **A game with a leaderboard**: add its id to `BOARDS` in `server/scores.js`, then `new Scores(id)` in the
  game: `top()` and `submit(name, ms)`. (`each`: for points that take time to make — a score cannot arrive
  sooner than its points could have been made.)
- **A game that moves the player itself**: `player.driver = { step(dt, player), anim, riding }` — the game
  writes the position, the heading, the pitch every frame; `anim` is how the avatar holds itself (the race
  sits it on a quad; the flying theatre, in `zones/games/Wing.js`, hangs it in the air in the pose of a
  swimmer, wings on: `character.setWings(true)`).
- **Polished metal**: `surfaceMaterial({ metal: true, color })` shows the sky, the horizon and the ground
  in the colour of the metal (the gold of the statue, `zones/places/GoldenDog.js`; the plates round its
  plinth are `zones/places/Plaques.js`; the wall of the companions round it, `zones/places/PlaqueWall.js`,
  where its galleries, its stair and its plates stand: `layout/plaquewall.js`).

### Multiplayer

The server decides nothing: each visitor sends the state of their avatar (position, heading, animation —
which includes sitting, lying and working — and what it wears) ten to twelve times a second, the relay hands
it on per room, and each client rebuilds a smooth motion by interpolation. Emotes and chat lines are relayed
as they come; a line said "to those nearby" only goes to the visitors within twenty metres (the relay does
the sorting: nobody further away receives it). The relay keeps the last state of those who are connected,
in memory, and forgets them when they leave (on Cloudflare, a room that everybody has left is deleted).
Nobody is seen twice: a page gives itself a name when it opens, and says it with its hello — when its
line drops without the relay noticing (a laptop that slept, a change of network) and it connects again,
the relay lets the connection it had before go at once, instead of showing a ghost beside the visitor
until it times out. (Two tabs of one browser are two pages for the relay — but the game itself sees to it that
only one of them is in a room: one browser, one visitor, below.)
**One browser, one visitor** (`src/app/OneTab.js`): the tabs of one browser speak to each other (a
BroadcastChannel, nothing through the network), and only the one that came into the world last plays. The others
step aside: their place in the room let go (nobody sees them twice), silent, nothing drawn, a card that says the
game is open in another tab, with **Play here** — a click (or Enter) takes the game back, and the other tab steps
aside in turn. Which is the last is counted on a clock of their own, so "Play here" always wins, even in a tab
that stayed open while the computer slept. A page that starts in the background — reloaded by itself for a new
version, or opened behind the others — first asks whether another tab plays, and steps aside if one does: it
does not take the game from the tab one is looking at. When the tab that plays is closed, the others say so.
With `?tabs=many` in the address every tab plays, as before (to try the game in several tabs at once).
Without a reachable relay, the same interface works between the tabs of one browser (with `?tabs=many`). The protocol is
described at the top of `server/protocol.js`, the client interface in `src/net/Presence.js`. The same relay
runs under Node (`server/index.js`) and on Cloudflare (`cloudflare/worker.js`).

**What is stored**: the leaderboards (for each board, a name, a score and a date, in four lists — and, put away, the boards from before scores belonged to accounts), for each
device — a random number drawn by the browser — the days in a row it has come back and the country and
town it last came from, the visits counted by day and by country with the last three hundred of them (see
*Where the visitors come from*), the administrators' list of who is kept out, and the administrators who
were named (the hash of their key, never the key), and the accounts (a name, the hash of a password and of a recovery
code, what was bought, the look of the robot — and an e-mail address, for an account that was given one where
e-mails can be sent: see *E-mails*). No positions; of the chat, the last lines only, for the administrators (see above). Under Node these are a JSON
file; on Cloudflare, the storage of one Durable Object.

**Accounts.** Nobody needs one: a visitor plays at once, as the random name their browser gave itself, and
what they buy and earn is kept for that browser. An account (Settings → *Create an account*) is a name and
a password, nothing else — nothing to confirm (an e-mail address may be added where the server can send
e-mails: see below). **Its name is reserved**: no two accounts have the same (whatever the capitals), a
guest's score never goes on a board under it — and nobody else wears it in the world either: for each name
a visitor takes, the relay asks the host whether that browser may (`named` in `server/protocol.js`,
`mayBeNamed` in `server/accounts.js`: yes, unless it is the name of an account the browser is not signed in
to); somebody who may not is given a visitor's name and told why. Nothing is kept for it — the accounts are
the list — and "Visitor 42", the kind of name the fair gives, makes no account. It is made, and signed in to, on a card of its
own (`src/ui/AccountView.js`): two tabs (*Sign in*, *Create an account*), what is wrong said under the
field it is about as it is typed (the name, the password weighed on a small gauge and typed twice), a
button to see what one types, and the recovery code shown once on its own, with a button to copy it. A browser that signs in is attached to the
account: what it had bought goes with it, and from then on the purchases, the days in a row, the sponsored
places, the Game Pass and the look of the robot (name, colour, size, hat, paint, trail) are the account's — sign in from another
browser and it is all there. Signing out makes the browser a guest again, with what it bought itself.
Passwords are never kept, only a salted PBKDF2-SHA256 of them (100,000 rounds, the most the Workers
runtime allows); a wrong name and a wrong password get the same answer; ten wrong passwords close an
account to passwords for a quarter of an hour (each is forgotten after a minute and a half: slips over a day
never add up) — never to its recovery code, nor to a code by e-mail, so that whoever tries passwords cannot keep
its owner out. One address may make thirty accounts a minute and try thirty sign-ins a minute, three hundred
an hour of each — a class does it together, and a school shares one address; a sign-in with Google counts
once (as it leaves for Google); signing out and the look kept are counted apart, lightly (120 a minute), and
write only what changed. There is no ceiling for everybody together: whoever filled one would stop every
sale. An address is one account's, however it is written — in capitals, with a `+tag`, with the dots Gmail
does not read (`canonEmail` in `server/mail.js`): *Create an account* and the settings refuse one that another
account has, without saying which (*How should we call you?* names it, as before). A **recovery code** is shown once
when the account is made, and sets a new password (*Forgot the password*). Without an e-mail address, lose
both and the account is lost — the administrator cannot read a password either. Where the owner has switched it
on, making an account and asking for a code or a link by e-mail take Cloudflare's check that one is a person
(*Checking that a visitor is a person*, under *Putting it online*).

**E-mails.** The game sends a few kinds of e-mail, and only where it has been given the means: **a
welcome** to whoever makes an account with an address; **a word of thanks** to whoever takes the Game
Pass — what it gives, how to stop it — at the address of their account or, failing that, at the one they
gave at the payment (used for that message and kept nowhere), and to whoever pays for the place of a
sponsor; **a word to whoever buys a sky village**, in the place of that thanks — the address to invite people,
whether it is private (never its password), how to set it up, that the receipt is Stripe's — at the address they
gave at the payment (or, when Stripe has none, their account's; `villageMail`: see *Sky villages for hire*);
**a word when the Game Pass is stopped** — to end with the month paid for: until when, and how to keep
it after all — or, when that was not said, when it ends: stopped at once, a new month that could not be paid, or
otherwise — once, at the address of their account or, failing that, the one Stripe has for its customer
(asked of Stripe for that message, kept nowhere; `passStopMail` — never for a gift, a room or a place); **a word when something happens to what a sponsor paid for** — outbid (and refunded in full — or, if
Stripe refused, on the list of refunds to settle), a bid that came too late (the same), at a big attraction the big panel over its
board taken by another of its five places, once that one's panel is up, as the game shows it (their own place
kept), taken down (with or without the money back; held by the month: "nothing more will be charged" only once
Stripe has stopped it), refunded after all from the back office — at the address of their account or, failing
that, the one they gave at the payment, which the server asks Stripe for at that moment and keeps nowhere
(`sponsorNoticeMail`; it leaves once the answer is given, and the game says it too, at their next visit); **a
code** to set a new password; to the owner, **a line for each refund** — or for a refund Stripe refused, which
then waits under *Refunds*, or for a place held by the month taken down whose subscription Stripe would not stop,
to be stopped in Stripe itself (`ownerRefundMail`); and, to the owner, **a line for each new sponsor** (or plaque
bought): the place, what was paid and the name of the buyer's account — nothing of the buyer's address —, at
the address the owner gives in the back office (*Sponsors*: *E-mail me each new sponsor at*, *Save*; *Send
a test* tries it, at the address saved; empty, nothing is sent; only the owner sees or sets it) — and a line
when a place was paid for but could not be given, somebody having it already (two payment pages open at once):
*To refund*, in Stripe. The links of these messages go to the back office of the site the owner saved the
address from, never to the one a buyer's request names. No newsletter. The first two are in the colours of the fair, with a twin in plain text, and everything is in
the message itself: tables and inline styles, the sign of the fair as a character — no picture, no font
and no script from anywhere, no link that counts who clicked (`welcomeMail`, `passMail` in
`server/mail.js`). They leave while the request that caused them is answered (nobody waits for a mail
server), and once: Stripe saying twice that a pass was paid is one message. Where the server can send e-mails
(`/api/status` says `"mail": true`), the card of the account offers an optional *E-mail* field, *Forgot
the password* offers *Send me a code by e-mail* (a code good for half an hour, once; one message every
two minutes and five a day per account at the most; the answer is the same whether or not the account
exists or has an address), and the settings let who is signed in add, change or take away the address
(with the password). The address is kept with the account, shown to its owner with most of it hidden
(`j•••@e•••.org`) and to nobody else in the game — the owner of the fair, and nobody else, reads it whole in the
back office (*People*); where no e-mail can be sent, none is ever asked for or kept. **One address gets
three welcomes, links and codes a day at the most** — the messages anybody can have sent to any address —,
whichever account asks and however the address is written (`UNASKED`, `MAILBOX_DAY` in `server/mails.js`): a
fourth is not sent, the list of what left says so, and a code or a link that is not sent does not take the
place of the last one, which still works (the card says so after *Send me a code by e-mail*; *Send the link
again* says it). What is paid for, and what goes to the owner, always leaves. Of each address the server
keeps an HMAC of it with the secret of the deployment and the times — never the address (`mails:to:…`). Past
500 of these messages in a day, all addresses together, the owner is told by e-mail, once that day, at the
address new sponsors are told at (or else the one for the tests); nothing is held back for it. To
switch it on at Cloudflare (their Email Service — on the Workers Paid plan — sends to any address):

1. In the Cloudflare dashboard: *Compute → Email Service → Email Sending → Onboard Domain*, choose the
   domain of the game, then *Add records and onboard*: Cloudflare adds the DNS records that let it send in
   that name.
2. In *Manage account → Account API tokens*: *Create token → Custom token*, with the one permission
   **Email Sending: Edit**. Copy the token: it is shown once.
3. In the Worker (*Settings → Variables and Secrets*), add two secrets — like the others, never in a file:
   `CLOUDFLARE_ACCOUNT_ID` (the 32 characters shown on the overview page of *Workers & Pages*) and
   `CLOUDFLARE_EMAIL_TOKEN` (the token). The address the game writes from, `MAIL_FROM` (an address of that
   domain — the mailbox need not exist), is no secret: it is written in `wrangler.jsonc`, with the other
   variables. Change it there if the domain changes.
4. Deploy, and check `/api/status`: `"mail": true`. Make an account with your own address and ask for a code.
   If nothing arrives, the logs of the Worker have a line `[mail] Cloudflare e-mail: …` with Cloudflare's
   own reason (10102: the token may not send; 10105: the plan of the account does not send).

That is all: the game then sends through Cloudflare's REST API. (A variable that is only in the dashboard
used to be taken away by the next delivery — the file was the only truth. `wrangler.jsonc` now says
`keep_vars`: what the dashboard holds stays; what the file names is set from the file.)
(A Worker that has a `send_email` binding named `EMAIL` uses it instead of the token; it is not there by
default, because a binding the account cannot honour makes a deployment fail.) The same three variables
work on the Node server; there, `MAIL_FILE=/some/file` writes each message to that file instead of sending
it (to try things out — the tests use it). `server/mail.js` holds the message, what an address must look
like, and both ways of sending.

**Help and support.** *Help & support*, at the top of the settings beside their title, opens a card with the
contact form of Orka (orka.chat), which brings what is written in it to the fair's team (`src/ui/HelpView.js`;
the fair's name at Orka, `ORKA.app`, is in that file — it is not a secret). The form is a page of Orka's in a
frame, fetched only when the card is first opened; the game sends it nothing of the visitor's — what reaches Orka
is what is typed in it — and the frame grows with the form (it says how tall it is: only the form itself is
listened to). The fair's own address is under it, for whoever would rather write. While the card is open, the
game does not reload itself for a new version (a message being written would be lost). The terms of use point
to it too. The tests answer for Orka with a stand-in form (`tools/lib/outside.mjs`).

**The small print.** At the bottom of the settings, *Terms of use*, *Privacy* and *Legal notice* open a card
with three tabs (`src/ui/LegalView.js`; the words are in `src/app/legal.js`): a short version at the top of
each, then sections in plain words — what the fair asks of its visitors, what the shop sells and how a purchase
is undone, and, for privacy, everything the game keeps and every outside service it uses (Cloudflare, Stripe,
Anthropic for Billy the AI, Orka for the help form, and the script that counts the visits). **A word about cookies**
stands under those three links (`COOKIES_NOTE` in `legal.js`, shown by `Hud.js`), with a way to *Privacy*: the fair
sets none to follow anybody, and shows no banner because it has nothing to ask. What that rests on, checked in the
code: the server sets **one** cookie — `mmf_g`, ten minutes, HttpOnly, on the way to Google's sign-in page and back
(`server/google.js`) —, the page writes none (no `document.cookie` anywhere in `src/`), and everything else the game
remembers is in the storage of the browser — *Privacy* lists it all: the identifier, the robot, the settings, the
relics found, one's own figures and the site that first sent one here, a sponsor's form while it is paid for. The
outside services may set cookies of their own on their own pages and frames (Stripe's payment form, Google's sign-in,
Cloudflare's check, Orka's form): the game neither reads nor controls them. *Privacy* also says what the game in
figures sends about once a minute (`src/extras/stats.js`), which it did not. Not checked from here: what the host
itself may add on the live site (Cloudflare can set a security cookie of its own when its protection against robots is
switched on for the domain), and what the hackathon's script does once loaded — look at *Application → Cookies* in
the browser's tools on the live site. The lines at the top of `legal.js` say who
runs the game — the company, its registration number, its address — and where to write: the pages show
them. The *Legal notice* (the "mentions légales" a French company's site must carry: law no. 2004-575, art.
1-1) says who publishes the site and who hosts it (Cloudflare, Inc., its address and telephone); its lines are
`NOTICE` in `legal.js`, and a line left empty is not shown: the company (a SASU with a share capital of
€36,000), its registered office, its registration (RCS Paris, SIREN, SIRET) and its VAT number. **Still to be
filled in by the owner**: a telephone number, the director of publication, and the consumer mediator the
company has joined (required to sell to consumers). Keep the pages true: when the game starts to use something new, say so there and change
the date.

**The script that counts the visits.** The page carries one script from another site
(`ship-or-die.com/hackathon/verify.js`, with the identifier of this site): the hackathon the game takes
part in counts its visits with it. It is the last script of the page, so that the game never waits for it.
Like any script taken from another site it runs with the page's own rights — it could read what the page
keeps in the browser —, which is why there is only this one, and why the privacy page names it. To take it
away, delete its line at the bottom of `index.html` (and its paragraph in `legal.js`). The tests answer it
themselves, with nothing (`tools/lib/outside.mjs`).

**The administrators.** The owner is whoever knows `ADMIN_KEY` (`/admin <key>` in the chat). Clicking the
head count (top left) lists who is in the room — for everybody, the names; for an administrator, also
where each connects from and with what: the country and the town beside the name, three small pictures for
the browser, the system and the kind of device, and — unfolded by *See more* — everything to the letter
(the address, what the browser says of itself, its identifier, since when). What can be done about a
visitor stands on one line under their name: be carried next to them (*Go to*), give them a present
(*Gift*), put them out (*Kick*: they can come back), keep them out (*Ban*, for an hour,
a day or for good: by address and by device; the list of bans is in the same panel, with a button to lift
each) — or keep them out **in silence** (*Mute*: see "Cheating" below). The address is what the host sees (`CF-Connecting-IP` on Cloudflare): a ban by address also keeps
out whoever shares it — a school, a mobile operator.

- **Naming other administrators**: *Make admin*, by a visitor's name in that list. Their browser is handed
  a key of its own (32 random bytes; the server keeps only its SHA-256) and remembers it: from then on
  they see and do what an administrator does, and can name others in turn. Two things stay the owner's:
  taking the title away (*Remove*, in the list of the administrators who were named — it works at once,
  the key opens nothing any more), and being put out — no administrator can kick or ban the owner.
- **Presents**: *Gift*, by a visitor's name in that list — anything of the shop (it is theirs for good),
  or the Game Pass for thirty days or a year (no card, nothing to stop: it ends by itself). The visitor is
  told at once — *A gift from the fair: …* — and has it without reloading; somebody who is not there finds
  the word at their next visit. It goes to their account if they have one, to their browser otherwise.
- **Seeing the game as a visitor does**: a button at the top of the list of who is here. No free view, no
  approvals, no key sent to the room: exactly what somebody without the key has. A yellow pill at the top
  left says so and brings the administrator back; it lasts until the tab is closed.
- **A badge, when they want it known**: *Wear the ADMIN badge*, at the top of the list of who is here.
  Everybody around then reads *Admin*, in red, on the administrator's name; the same button takes it off
  (the choice is kept by the browser). It is the relay that tells the others, and only about somebody whose
  key it has recognised: a visitor cannot give themselves one. Off by default.
- **The "important" channel**: in the chat, Tab (or the button left of the line) goes round *Nearby*,
  *Everyone* and — for an administrator — *Important*: a line said there reaches the whole room in another
  colour, marked as such, and is shown on everybody's screen for a few seconds.
- **Going anywhere**: besides *Go to*, an administrator's click on the large map (M) carries them to that
  spot (or to the nearest place one can stand on). The flying camera (F) is theirs too.

**Where the visitors come from.** On Cloudflare, the Worker is told the country, the region and the town
of each request by Cloudflare itself; nothing is asked of anybody else, and no address is sent anywhere.
Each visit (a page load; a device coming back within half an hour is the same visit) is counted by day and
by country, and the last three hundred are kept with the name the visitor goes by, the first eight
characters of their device and the place. The administrators find it all at the bottom of the list of who
is here: visitors today, over 7 and 30 days, the countries with their flags, the latest visits. A Node
server only knows the place when a proxy in front of it says so (Cloudflare's "visitor location" headers,
with `GEO_HEADERS=1`).

**Cheating.** Everything a visitor does runs in their own browser, so nothing here can be made cheat-proof;
what is done is to make cheating pointless or tedious — and the checks that count are on the server:
- **what one is seen wearing is what one has.** The relay only carries numbers (a colour, a paint, a trail, a
  hat, the flame of a jetpack, a size), and a browser that has been tampered with could set them to
  anything. Before a connection enters a room, the door reads what that browser — or its account — really
  has (`server/wardrobe.js`: what was bought or given, the Game Pass, the free day of the light jetpack), and
  the relay brings the rest back to the plain robot: for the others, a hat that was not bought is no hat. It
  is read again when the page says something was bought or given (`{t:'own'}`), so a purchase shows at once.
  An administrator may wear anything; where nothing is sold (no Stripe key) nothing is checked. A tampered
  browser can still show *itself* what it likes: what is checked is what the others see;
- **scores belong to accounts.** Everybody plays and sees their score, but a visitor without an account is on
  the list **of the day** only; the week, the month and all time take an account (free: a name and a
  password). A score that would be among the ten of one of those lists is told so — *You would be #3 this
  week — create an account to keep it* — and the server gives a note with it, good for half an hour in that
  browser: once the account is made, the page hands the note back and the score counts after all (nothing is
  kept about the guest meanwhile; a score the server does not believe comes without one). With an account, a
  score goes under **the name of the account**, whatever name the robot goes by: nobody else can write under
  it — a guest who plays under the name of somebody's account is told to sign in or to pick another name. The
  boards from before this rule were written under free names: they were put away as they were (`board0:<id>`
  in the notebook — shown nowhere, deleted by nobody), and the lists started again;
- **so many connections from one address**: 30 in one room, 60 in all, 120 new ones a minute — wide on
  purpose (a school, a café or a phone network share one address), and the owner's to change in the back
  office (0 switches one off). A connection over one of them is told which, and comes in as soon as there is
  room; the owner is never refused. Who is connected from where is counted in memory and written nowhere
  (`ADDRESS_LIMITS=0` switches it all off: tests that come from one address);
- **kept out in silence** (*Mute*, in the list of who is here, or "in silence" in the back office — by
  browser, by address, by account). The visitor is not told and notices nothing: they play, move and wave as
  before, under their own name, and everybody sees them. But what they write is relayed to nobody, a score
  of theirs is kept apart and shown to them alone, the big red button only goes off on their own screen, and
  what they sponsor — a panel, a plaque — is shown to them alone. It holds from one visit to the next, until
  it is lifted;
- **a great score is played again.** Twelve games — the ten booths of the pier, the flying theatre, the
  arcade cabinet — are written so that the server can play a game again: what a game leaves to chance comes
  from a **seed** the server draws with the note of the run, and the page writes down what the player did
  (every step of the pointer at a booth, when one flapped, which keys were down: from a hundred characters
  to some sixty kilobytes) and sends it with the score. When the score would be **among the ten shown of one
  of its four lists** (a guest's too: a claim can take it there), the server plays the game again — the
  rules of a game are the very code the page runs, with nothing to show (`server/replay.js`) — and wants the
  game to end, with that very score. A score that does not come out of its game is refused **without a
  word**: its author sees it on the board, nobody else does, and it waits in the back office (*Scores the
  server did not believe*) with the reason — *played again, it gives 742*, *no game came with it* — for the
  owner to take onto the board or to let go. **Nothing of a game is kept**, believed or not: a name, a
  score, the reason. So that a game goes the same way on every machine, its rules use a sine, a cosine and
  dice of their own (`core.js`), steps of a written length, and nothing a browser is free to round its own
  way;
- a score only counts with the note of its run: a token signed by the server when the run starts (`POST
  /api/run`), which says when, and for which browser. A climb announced as 150 seconds must arrive at least
  130 seconds after its note; a 45-second game cannot be over in 10; a note counts once, from the browser that
  asked for it. Posting a made-up score therefore takes as long as playing, and cannot be hurried;
- what is believed is bounded per game (`BOARDS` in `server/scores.js`): what the rules of each game prove
  nobody can beat, or three quarters of the best its bots ever did — nobody climbs in under 112 seconds, and a
  round of golf takes seventeen strokes at the least (one on the first hole, through its loop, two on each of
  the others). **Better than any of the game's own bots** (`fast`: a climb under 150 s, a race under 54 s…), a score is kept apart like one the referee did not believe — its
  author sees it, nobody else — and waits in the back office, *faster than any bot*, for the owner to take or
  let go. Still Humming is held to the pace of its finds: never quicker than half its bot's fastest pace,
  and, quicker than its bot over its whole route — or more found since the last score than the time since
  then allows —, it waits for the owner too;
- posts are counted by browser (eight scores a minute, ninety an hour) and by address, far more widely —
  sixty a minute, 2,400 an hour: a class of thirty behind its school's one address, each with a game a
  minute, all gets through (the notes of the runs, the claims and the visits likewise: `LIMITS` in
  `server/api.js`). A score the fair turns away for a moment (it is busy, or out of reach) is kept by the page
  and sent again when the server says, until its note would have expired: *the fair is busy (many players on
  your network): your score will be sent in a moment*, then *sent after all*. A score the server does not
  take is *not counted*, with its reason; where there is a server, a board never shows the browser's own
  lists instead;
- the game's own secret codes disqualify a run in the browser itself;
- the administrator can take any line off a board (`DELETE /api/scores?board=…&name=…` with the key) and
  ban whoever posted it.
What a replay proves: that the score comes out of a game really played to its end, with the seed the server
drew — the targets were where the seed put them, the clicks landed on them. It does not prove that a person
played: a program that plays well still gets on the board; what stops that is the last point. The three
courses (the Sky Stones, the quad race, the slide) are not played again — a course is the whole world, not a
booth: they keep their bounds in time (see *Known limits*).

**What a stranger can make the server do.** Every call of the API ends in one place — on Cloudflare the
notebook, the one object that every purchase, every score, every door of a room and every name worn waits
for. A stranger needs no account to send it something, so what they send must cost it little, and nothing it
reads may take long:
- **a body is read no further than its path allows**, and before anything else: 4,096 letters for most calls,
  250,000 for what a sponsor sends (its pictures with it — a logo and, for a sky village, the picture of its
  site: the form keeps each under 90 KB), 262,144 for
  Stripe, 400,000 for a score (the log of a long game), 48,000 for the owner's e-mails. A body that says
  (Content-Length) it is longer than that many letters can be — three bytes a letter at the most — is
  answered 413 at once, unread; one that does not say is read as it comes and let go of beyond that; then, as
  ever, no more than its letters (`readCapped` in `server/api.js`, `readBody` in `server/index.js`: the same
  rule on both servers). On Cloudflare the Worker reads it before handing it on: an upload of 100 MB never
  reaches the notebook, nor sits whole in memory anywhere;
- **only the ways of asking that the game uses** — GET, HEAD, POST and DELETE; anything else is 405;
- **Stripe's door** (`POST /api/stripe/webhook`: Stripe is no browser, so any page of any site may send there)
  takes nothing that does not carry a Stripe-Signature of 600 characters at the most — 400, unread. Another
  site cannot make a browser send that header; a signed body is read up to 256 KiB;
- **a stranger's page** (the sponsor's form that fills itself — *The shop*, above —: `server/peek.js`) is read in a few passes,
  each going on from where the one before stopped. A page made of what never ends — a tag, a quote, a comment,
  a script — is read in milliseconds where it took up to a minute; an icon made of comments and nothing else
  is told to be no picture at once, where forty comments took hours. On Cloudflare the page is fetched and
  read by the Worker itself, never by the notebook, which only counts how often each address asks;
- **a picture shown to everybody** (`GET /api/logo`) is answered from Cloudflare's cache once it has been read:
  the notebook only says which version of it is shown now, and nothing is decoded again (a picture taken
  down is gone at once all the same);
- **the door is waited for three seconds** at the most: a notebook that has not answered by then is taken for
  one that cannot be reached — the newcomer comes in, as before (the room has its own limit), but not into a
  room a player made;
- **in a room**, besides the forty messages a second and the 2 KB a message of every connection: a hello under
  a new name is looked up three times in a row at the most, then once every two seconds — the last name asked
  for —; emotes are handed on four a second from one visitor, eight in a row (more is not relayed, and nobody
  is dropped for it);
- **what the server asks of others** — Stripe, Google, Cloudflare's e-mail — is given up after ten seconds;
- **a page that found no server** because it could not reach it, or because it was in trouble (5xx), asks again
  thirty seconds later (then one minute, two… five at the most), instead of going on without one until it is
  reloaded; a site of plain files (404) is not asked again.
Left as they were: the rate limits are counted per address, an IPv6 address being one address like any other
(not its whole network), in the notebook's memory — they start again when it does; and the Worker sets no
CPU limit of its own (`limits.cpu_ms` in `wrangler.jsonc`): Cloudflare's default stands.

**What one address may write.** Every path that writes is counted by address (`LIMITS` in `server/api.js`),
as wide as a school — which shares one address — and no wider. A request turned away uses up nothing: whoever is
told to wait, waits a minute and gets in. The counts are kept in the notebook's memory, 50,000 at the most
(some 21 MB): a crowd of addresses makes those that are over go first, then the oldest. An address is counted
for itself (an IPv6 address too: no neighbour of its /64 is taken for it). Besides the accounts and the
e-mails (above):
- **the figures** (`server/stats.js`): what a browser is counted as is one of the names the game sends — any
  other word is *other*, and what was kept under another name goes at the next count; a list keeps 300 names
  at the most. One address posts 120 times a minute and 4,800 an hour (sixty pupils, and the tabs they leave),
  brings 60 new browsers a minute, 600 an hour, 3,000 a day, and reads the figures 120 times a minute;
- **the first visit** of a browser, which starts its day with the light jetpack, is written by `GET /api/shop`
  as often as a school brings new browsers (120 a minute); past that the day is still counted from that moment,
  and written down by a later look;
- **the keys**: an address may send ten keys a minute, sixty an hour, that are nobody's — then no key it sends
  is looked at for a while, not even the right one (`/api/admin` says so); the right key never counts. (A
  room's relay hangs up on a connection after a few wrong keys: `KEY_TRIES` in `server/protocol.js`.)
- **the gate of a private sky village** (`server/villages.js`): a ticket is asked sixty times a minute, 600 an
  hour from one address (a team going in together from its office, and their pages again when a line drops); a
  wrong password ten times a minute, sixty an hour — then no password from that address is looked at for a while,
  not even the right one, as for the keys —, and ten wrong in a row for one village close its gate to passwords
  for a quarter of an hour, from anywhere (a password is worked out as slowly as an account's: one of a few letters
  is not found by trying); its holder changes who may come twenty times a minute, 120 an hour.
Where the owner has switched it on, making an account and having an address mailed also take Cloudflare's check
that one is a person (*Checking that a visitor is a person*, above) — one token, good once, for each; the figures
and the scores do not: see *Known limits*.

### What is released, new versions, the back office

**The switches.** The code of a novelty is delivered switched off; the owner switches it on, and every
browser is told at once — no new delivery. The switches are one small object, `RELEASE` in
`src/app/config.js` (what each is worth where nothing was decided: the slide and the lab's five other games
off, the caves and the figures on, the stars of the map on, the boards of what is new up, the arrival as it always was, the wall of the companions off, the sponsors on, the sky villages hidden, players' rooms off); every future switch goes there. The server keeps what the
owner decided (`server/release.js`, one key in the notebook), says it with `/api/status` and `/api/release`,
and **tells every room** when it changes (a message of the relay, `{t:'r'}`: a browser that does not know
it ignores it). On the visitor's side (`src/app/Updates.js`): a switch that goes **on** is applied as the
game runs — the extras of `src/extras` are loaded then, and only then: nothing of them is downloaded
before; a switch that goes **off**, or a change of stage of the sky, asks the page to load itself again
(not the stars of the map, the boards of what is new, the wall of the companions nor the sponsors: those come
and go as the game runs, either way). A browser with no server behind it has nothing switched on.

**The sponsors, switched off** (the switch `sponsors`, on as delivered). The owner: "let me disable everything
that is sponsor". Off, nothing in the fair shows, says or sells a sponsor's place — at once, in every browser,
without a refresh (`sponsorsRelease`, in `src/main.js`): every panel is painted plain, fairground stripes and no
word, whoever holds it — over the board of each game, on the gondolas, the beach huts, the backdrop of the
shooting gallery (`sponsorBoards`, in `src/world/zones/games/Boards.js`: every drawing of a sponsor's place reads
it) —; the board of five carries the fair's name alone; the board of the Trading Post lists the games; the wall
of thanks is bare rock; the sign of the stand of the wheel names the wheel; the plank that points to the Trading
Post loses its small word; nothing is offered at any of them, the shop has no card for a panel, the welcome no
link to the page of the sponsors. On the server: `/api/checkout` sells no sponsor's place ("Sponsoring is closed
for now."), `/sponsors` answers 404, the sitemap names neither it nor the rules for sponsors, the questions and
answers leave their part out (the pages of words are kept an hour: they follow within the hour; `/rules` stays,
for those who hold a place agreed to it). **Nothing is lost**: what sponsors hold is kept, the back office still
lists it, and all of it is back the moment the switch goes on again. The plaques of the companions and the sky
villages are not sponsors' panels: they follow `plaqueWall` and `sky`, never this switch. The booth of the
Trading Post stays where it is, with nothing to trade. `node tools/sponsors-switch-test.mjs` checks all of it in
the real game, on and off and on again.

**The door.** What is switched on when a page opens is fetched and built **before anybody is let in**
(`door`, in `src/main.js`): the files of the extras are asked for all at once (`loadExtras`), each is built in
its turn behind the loading screen (*Opening the attractions…*), then the graphics card is given the program of
every material there is and the pictures of what is in sight (*Polishing the brass…*) — work that used to be done
with the visitor already inside, in the first seconds of a visit, when each thing first came into view. Whoever
has been here waits for it behind the loading screen; a newcomer has the card to fill in meanwhile, and its
button, pressed too early, waits (*Opening the gates…*). While the door is shut the engine does not judge the
device by its frames (they are the building's): the sharpness it starts with is not taken away for it. A line or
a device too slow keeps nobody outside: after twenty seconds one walks in (eight at most of them for the graphics
card), and what is missing arrives as it used to. A switch thrown later, as the game runs, is applied as before.

**The arrival, as the film opens** (the switch `arrival`, off as delivered — `src/app/Arrival.js`). Through the
door the camera goes from the view over the mill to the robot's back in two seconds and a half. The owner, of the
film's new openings: "make an intro more in the same way for when one arrives as an ordinary player". With the
switch on, whoever walks in sees **the whole oasis first** — from high over the sea, south of east, where the
film's opening has its widest view (`WIDE`) —, and the camera comes down and round, by the heart of the valley,
onto their robot: five seconds and a half the first time, four for who has been here (`ARRIVAL`). It ends where
the camera of the walk is: the way is worked out picture after picture from where that camera stands at that
moment — the visitor may turn it meanwhile —, how far from what it looks at (the distance shrinks by as much
every moment, slower at both ends), how far round (the nearest to three quarters of a turn that ends behind the
robot), how high (higher in the middle of the way; never nearer the ground than a few metres until the last of
it; and lifted, smoothly, over what the forest says its leaves reach — `Forest.canopyAt`: the first pictures of
it went through the crown of a tree by the lane). Meanwhile the interface steps aside, but for one line — *Any key to skip* —: **a key, a
click, a finger or a step cuts it short**, and the camera eases home in under a second; nobody is kept from
playing. Not for who comes back from a change of quality or of version (they were in the middle of something),
nor for who is led straight to a sky village. `node tools/arrival-test.mjs` checks the way, then the game.

**New versions.** A build writes which version it is in `version.json` (its commit); the server reads the
file it serves and says so with its status. A page compares: when the relay is reached again (a delivery
restarts it, and cuts every connection), every four minutes, and when it is looked at again. If the
version online is no longer its own, a bar says *A new version of the fair is ready*, counts down
three quarters of a minute (a button refreshes at once), and the page loads itself again — **at a safe moment
only**: never during a game of a booth, a race, a timed climb, a ride, a payment, a form, or a sentence
being typed; it waits. The visitor comes back at the same spot, in the same room, without the welcome card.
What the delivery brought is not put in their way: the boards by the poppy field say it (the three latest days
of `src/app/news.js`) — a card used to say it too, in a corner of the screen. The owner can also ask every page to
refresh, and say a word to every room at once (`POST /api/release { refresh: true }`,
`POST /api/announce { text }`). The page itself is never kept by a browser (`public/_headers`: `no-cache`;
the bundles, whose names change with their content, are kept for good). `npm run test:update` plays all of
it for real: two builds, a visitor in the world, the server replaced.

**The back office.** `/admin` is a page of its own, outside the game (`public/admin/`: plain files — it
holds no secret and asks everything of the API). It opens with the owner's key (the secret `ADMIN_KEY`),
typed there and sent as a header, never in an address; it is kept for the tab only. Sections: **Releases**
(every switch, the version online, how many of those connected are still on an older one, *Everybody
refreshes*, a word to every room — the owner only); **Rooms** (those that hold somebody, and how many);
**High scores** (every board at once — a card for each game with its first five for the period chosen,
the rest behind *Show all*; refuse a line); **Chat** (what was said in the rooms lately, the newest first,
followed as it comes: every line with its room, its author and to whom it was said — nearby lines and the
lines of those kept out in silence too; on each line, *Kick*, *To the common rooms* (from a room of its own)
and *Ban…*, which asks for how long, in silence or not, their address too — never the owner's lines; a box
to find a name or a word; the owner can forget it all);
**Sponsors & plaques** (what each place has brought in — once, the highest bid, or every month begun —
and all the places held now together; **Edit** changes what a sponsor shows — name, line, site, picture —
for everybody at once, and changes nothing if the place changed hands, was let go or was changed by its sponsor
since the page was opened; take a sponsor down, with the money back or without; accept or refuse a plaque, its
picture in sight; the refunds); **Kept out** (the
list, add, let back in); **Figures** (the page everybody can read, and what was before the counting began);
**Administrators**. An administrator the owner has named opens it with their own key and sees all but the
releases. The page is fenced in by its headers: no script but its own, nothing from another site, never
framed, never listed, never kept.

**People and e-mails: the owner's two tabs.** Two more sections of the back office are the owner's alone — an
administrator the owner has named is refused by the server, and is not shown their tabs (`public/admin/people.js`,
`mails.js`: files of their own, which `admin.js` only names). **People** is everybody who has an account, the
newest first (`server/people.js`, `GET /api/people`): the name, how they sign in (a password, Google, both — or
*no password yet*: an account made with a name and an address, whose link to choose a password was mailed), the
address in full, when it was made and last came, its days in a row, what it owns and the Game Pass, how many
browsers; how many of each sort at the top, which are also the filters (*with an e-mail*, *a name and a password
only*, *Google*); a box to find a name or an address; fifty to a page; *Copy the addresses shown* and *Download
as a table (CSV)* — both of what the filter and the box show, every page of it. Nothing there changes an account
(nothing in the game deletes one either: an account is taken away by hand, in the store). The accounts are read
a few hundred at a time (`store.list(prefix, { after, limit })` on both hosts) and only a line of each is held —
for half a minute, so that turning a page reads nothing again. Under the list, **those who only typed a name**:
the fair keeps no list of them — a guest is the random name their browser gave itself — and the page says what
it does keep, as the privacy text does, and shows the one thing that carries a name: among the last 300 visits
(`server/visitors.js`), those made from a browser signed in to no account. **E-mails** is every kind of message
the fair sends (`server/mails.js`, `GET | POST /api/mails`), a card each: what it is, when it leaves and to whom,
its subject; *Read it, change its words* opens the message as it leaves — in a frame that can do nothing, and its
twin in plain text — beside its sentences: the subject, the title, each paragraph, the button, the signature are
lines of a table (`MAILS` in `server/mail.js`) that the owner's own words can stand in for. What is typed is text
and never markup (escaped in the HTML); `{name}`, `{place}`, `{price}`… are listed under each sentence and put in
when the message is made; words between `[square brackets]` that hold one are left out when it is not known; a
sentence that cannot be used (a placeholder that does not exist, the line of the code without its code) is refused
when saved and, should one be kept all the same, never breaks a message: the original is sent in its place. The
message on the page follows what is typed before anything is saved; *Back to the original* is per sentence; a
message that has several cases (a sponsor outbid, too late, taken down…) shows each. A switch stops a kind from
leaving — except **the code to set a new password and the link to choose a first one, which are always sent**
(the server refuses, and the card says why). *Send me this one* sends the case shown, with made-up values, to the
owner's own address (the one given at the top of the tab — or, failing that, the one new sponsors are told to),
its subject marked `[Test]`. **Every message leaves by one door** (`mailDoor` in `server/mails.js`, put in front
of the host's mailer by `route()`): whoever sends — `mailLater` or `ctx.mail` itself — the door looks at the
switch of that kind, writes the message again with the owner's words, hands it to the mailer and notes it on
**the list of what left**, the last 200: when, which kind, to whom, handed to the mailer — or not sent (switched
off), or the reason the mailer gave. That list keeps no address: an account is kept by its name, and the page
shows the address it has now; a buyer without an account, whose address is asked of Stripe for one message and
kept nowhere, is kept as just that. **Sent e-mails** is every message of this month and the twelve before it
(`GET /api/mails/sent`), the newest first, fifty to a page: when it left — by the clock of the owner's computer —,
its kind and its case, its subject, to whom (the name of an account, a buyer without an account, or the owner:
never an address, not even the owner's), what became of it; filtered by kind (with how many of each) and by what
became of it, and searched by the name of an account. Each line is written with the one of the list of what left,
by the same door, into records of a hundred lines, month by month (`mails:sent:<YYYY-MM>` and its parts: see the
top of `server/mails.js`) — no record grows past what the storage takes in one, however many messages leave —;
a page reads the counts of the thirteen months, then only the records it shows (a name looked for reads them
all); the first message of a month deletes the month that fell out of the year. The list began with what the list
of what left held the day it came (without subjects: that list never kept them). The privacy page says how long
it is kept. `node tools/people-test.mjs` checks all of it — and that with nothing typed
every message still says, byte for byte, what it said before its words could be changed (10,668 cases held
against `tools/lib/mail-before.mjs`, the messages as they were written).

**The lab.** Novelties are built on another branch, as *extras* (`src/extras/`: a module with
`attach(app)`), with their own checks (a test for each: see below) and a page of their own (`lab/`: see
`lab/INTEGRATION.md`). The game switches them on through the switches above: **the caves are safe places**
(nearby chat only), **the game in figures** (counters, the page `/opendata`, sums only — `server/stats.js`;
the shop tells it what it sold and gave back, the relay how many are connected) and — each when its own
switch goes on, all of them off as delivered — thirteen games, the six of the first table and the seven of the
second (those have a gate one asks to play under, and are plugged in by `src/extras/plug.js`: see `lab/GAMES.md`):

| Switch | Game | Where | Its score |
|---|---|---|---|
| `slide` | **Mostly Down**, the water slide | from the cliffs to the sea | a time |
| `pond` | **The Endless Pond**: three circuits, fifteen seconds, twenty, then as long as one can | the east bank of the Great Pond | how long one held |
| `boats` | **Harbor Heaven**: radio-controlled boats, three laps against three that sail by themselves — and against whoever took the same start | the Great Pond | a time |
| `hill` | **Jump the Logs**: up a long slope while logs, barrels, boulders — and ranks of barrels with one gap — roll down it | between the Great Pond and the old tree | a time |
| `crack` | **Bouncy Rock**: up a cleft between two needles of rock, from wall to wall | in the sea, at the south end of the bay | a time |
| `hollow` | **The Nuclear Cave** (it was The Hollow Hill): a race flown under the ground, one lap, through what was buried there — atoms to take, rock to shave past | a mine at the foot of the sea cliff | a time |

| Switch | Game | Where | Its score |
|---|---|---|---|
| `waves` | **Big Tsunami**: a bank of sand, and the sea of everybody that comes in over it — one jumps what comes | off the north beach | how long one held |
| `lava` | **No Touch Lava!**: basalt columns in a crater; the lava only rises, columns come up out of it | a volcano off the head of the pier | how long one held |
| `hive` | **Bee Fly**: four combs of wax over a net; the cell one stands on gives way | a clearing of the wooded slope south of the Great Pond | how long one held |
| `flip` | **Mostly Up & Down**: one runs by oneself in a machine of travelling girders, and one key turns gravity over | in the sea along the south side of the pier | the machine's time, 3 s more for each fall, a quarter of a second less for each spark |
| `spiral` | **Spiral of Death**: a track wound round a tower, nineteen turns of obstacles up to its bell — a landing every 23 m up is a save: a fall puts one back on the last one reached | a tower in the south of the bay; its gate on a little beach at its foot, which one swims out to | a time, falls and all |
| `cars` | **Karting Simulator**: radio-controlled cars on a table — three laps against three others that stay in the fight (ahead of one they ease off, behind they push), followed from behind one's own car (the mouse wheel: the whole table from above); while nobody plays, the table runs races by itself | the meadow south of the acid pond | a time |
| `golf` | **Balthazar Golf**: nine holes of crazy golf, each the valley in miniature — a loop to ride on the first (a hole in one is possible there), a cannon on the last | round the acid pond | its strokes, then the seconds of the round |

**The stepping stones** (`stones`: a place, not a game — `src/extras/stones.js`,
`src/world/zones/places/Stones.js`) lead to the volcano of *No Touch Lava!*: nothing of them is built until that
game is on — at once when it is, within a second when its switch goes on later. Two things of the game itself
were made ready for them, and are the game as it was while the switch is off: **the wicket** — one bay of the
railing at the far end of the pier (`WICKET` in `layout/layout.js`) is a mesh of its own (`PierZone.wicket`) and
a wall kept by its handle (`World.wicketRail`): the extra hides the one and lets go of the other —, and **the
places one asks at** (`Lava.gates`: the arch of the pier as the game is delivered; one is put back, the round
over, where one asked). **With the stones the game is asked for at the foot of the cone, and there only** (the
owner, 2026-12-08: "move all the panels of the lava to the foot of the island" — the far end of the pier is
left to the stair and to the quay of the galleons): the extra empties `Lava.gates` and puts the shelf's gate in
it, makes it `Lava.gate` (the star of the map, the planks, where the boards stand), hides the arch of the pier
(`Lava.pierArch`, a group of its own for that) and says where the board of scores and the board of the five
sponsors go (`boardSpot`, `rollSpot`: beside the arch of the shelf, against the rock — the shelf is twelve
metres wide for them). The boards are stood once the extras are built: that is so when the stones are
switched on as the page opens, with the volcano (`extras.stones.moved`). Switched on later, the boards already
stand on the pier: everything of the game stays there with them until the next visit, and the shelf is one more
place to ask at, as it was at first. What one stands on stands under 0.4 m over the sea — the low landing, the tops of
the stones, the shelf —: that is what a swimmer can get onto (`PlayerController`). The stones are a hand of
water apart to the eye; under the feet the way is carried from the middle of one to the middle of the next (a
strip 0.6 m wide, for who is on foot only — a swimmer is in water there): the controller drops whoever is over a
gap by a fifth of a metre and more in one frame, so that real gaps would be fallen into at a run. The cone
becomes a round wall (nobody walked or swam through it before only because nobody had a reason to go there).
`node tools/stones-test.mjs` walks it all.

**Fishing** (`fish`: not a game with a board — `src/extras/fish.js`, `src/world/zones/games/fish/`). By any
water the action key casts a line: the sea from the pier (deep water), from the beach or the stepping stones (the
shallows), the ponds and the pools (fresh water), the pool of acid. The float flies out where one looks and
lands; one waits — a twitch of the float is a nibble: who strikes then has lost it —; when it goes under one
strikes (`Space`, the action key, or the round button), and the fight begins: a bar one holds up (hold `Space` or
the button: it climbs; let go: it sinks) round what is on the hook, which goes where it likes — the line comes in
while it is in the bar and goes out while it is not. Landed, the catch is held up over the robot — its own model,
at its own length, up to six metres and a half for a whale —, a card says its name, how long, how heavy, how rare
and one line about it, and it goes into **the fish book** (`J` while fishing: this browser's, `mmf.fish.book`).
It is held up nine seconds, and for the first second and a half nothing puts it away — the hand that was reeling
is still on the key —; after that one press casts again, and the card says so. **What to do is said in the middle
of the picture**, a step at a time, to who has caught fewer than six kinds: *Wait for a bite…*, *Not yet…* on a
nibble, *Hold Space to reel in* — and to everybody, when it bites: **NOW!** (the long list of keys is kept for
the asking: `H`).
**Seventy-five things to catch** (`species.js`): fifty-five fish and animals and twenty things somebody lost, each
with its waters, a rarity (common to legendary), a length drawn round its usual one (*Tiny*, *Big*, *Giant*), and
one catch in forty or so in another coat — *Golden*, or *Atomic*, the green that glows. **Five rods**: a better
one is handed over at 6, 15, 28 and 45 different catches — the rare ones bite more often, the bar is a little
wider, the wait a little shorter. Everything a cast will be — the wait, the nibbles, the catch, how it fights —
comes from one whole number (`rules.js`: `cast`, `startFight`, `stepFight`), so that a bot can play it and the
test can say what it should be. The others see the rod, the float and what one holds up (the relay's small
message, `sendThing`, kind 2: the server is not changed), and are told of an epic catch. The models are free ones
(*Credits*), read the first time each is caught: nothing of them weighs on who does not fish.
`node tools/fish-test.mjs` checks it, and `node tools/fish-two-test.mjs` what the others see.

**The arena** (`arena`: robots that fight each other — `src/extras/arena.js`, `src/world/zones/games/arena/`,
`src/rpg/play/Brawl.js`). A round timber deck on piles **before the wall of thanks**, fifty-odd metres from it,
where the terrace of the north-western meadow ends: half of it stands on the terrace, half over the slope — its
floor a metre over the grass, five metres of piles on the side of the valley —, with a ramp up from the terrace.
(It stood in the shallows of the bay at first, then on the slope seventy metres from the wall, past the minigolf
and the karts. The owner, 2026-12-08, with a drawing: "make the arena more central in front of the wall of the
sponsors, enlarge it by 15 %", "move the karting and the golf a little to the left". The ring is 13.2 m now, the
deck 18.4; the karts' table went fifteen metres south-west to let it in, onto ground nearly as level — the
terrace has no other —; the minigolf stays round its pond of acid, which is the world's and does not move: the
board of its scores went behind its kiosk.) In its middle the ring, inside a wall nobody gets over; round it
a gallery, for who watches. **It is dressed as an arena** (the owner, 2026-12-08: "make the arena at least twice
as good: as it is, it is not good enough" — it was a deck with railings): a floor of sand with a star of gold in
its middle; a wall of stone with a red rail, and on it ten pillars, a fire on each and a banner on both their
faces, in the colours of the classes; two rows of benches on the gallery, on the side of the valley, the second
on a step — one sits on them, looking at the ring —, with ways through; a gate of stone where the walkway reaches
the deck, its name over it; five tall flags. And a round is a little of a show: a gong when it begins, the fires
leaping; when it is won, the fires again, three rockets from the edge of the ring, and a cheer for who watches
(`Ring._dress`, `flicker`, `flare`). **On the floor of the ring the cover changes all the time** (the owner: "generate
stones, trees, small hills on it all the time, so that people can hide from the spells"; `COVER`, `coverAt` in
`rules.js`): nine places, in each a stone, a mound or a tree that rises out of the floor, stands half a minute,
sinks, and another rises a few steps from there — seven of them standing, give or take. What stands where is
told by the clock everybody shares: the same on every page, and nothing is said. A stone and a trunk are solid
(one walks round them; who stands where one rises is lifted with it); a mound is walked over. And to the rules
of the fight the cover is ground (`ringGround`): what flies stops on it — a dart makes five metres in a step of
the rules, so the rules ask the ground where a shot meets what stands on it, `stops`, before anything behind
it is struck —, and who stands behind it is not seen (`sees`). Who comes into the ring, or begins a round, is
put where no cover is (`clearSpot`). Under the arch on the gallery the action key lets one in: one chooses **a class of the RPG and four of
its powers** — of eight: its first power and its greatest are worn anyway. Alone, one waits — or spars with machines, wave
after wave, or fights the champions of the fair (below). As soon as two are in, **thirty seconds** are counted; once everybody has said *Ready*, three. Then
the round — two to five robots, each for itself, the powers of the RPG under the two buttons of the mouse, `1 2
3`, `F` and `Shift` (a finger taps the tiles of the bar) — until one is left standing: it has won, the others
stand again on the gallery, and the next round is called. **Alone, one fights the champions of the fair**
(`champion.js` — most visitors come alone, and alone there were only the machines): five robots, one after the
other — Rusty, Sprocket, Piston, Dynamo, The Champion —, each of a class of its own and each better than the one
before: how fast it walks, how long it waits between two powers, how wide of the mark it aims (`traits`); and
the first of them strike softly and are taken apart sooner (`hits`, `takes`). The panel offers the next one — and
those one has beaten, again: the browser remembers how many (`mmf.arena.rung`). A champion is played by the
page that fights it: its hero has a link of its own (`DuelLink`: the very rules a visitor's hero goes by — the
other is a rival in it), and a few rules walk it and cast for it: it keeps its distance or comes close, goes
round the other, walks into neither the wall nor a stone, casts at what it sees — who stands behind a stone is
not shot at. What its powers take is taken as a visitor's blows are (`brawl.struck`), what it casts is seen as a
visitor's casts are (a ghost), and what one's own powers take from it is handed to it. Its robot is drawn by the
page, its name over it: it is in no room and nobody else sees it (who watches sees one's own powers, as when one
spars), and it goes the moment a visitor walks in. A bout ends when one of the two is down — after two minutes
and a half it goes to who is the more whole —; when a champion falls the fires leap and rockets go up, and the
next one is offered. **Nobody referees, and the server is not changed**:
every page runs the RPG's own rules (`src/rpg/core/instance.js`) for its own hero and tells the others — the
relay's small message, `sendThing`, kind 3 — what it is (twice a second: its class, its powers, what it has
left), what it casts, and what its casts struck; who is struck takes it from its own hero. In one's own rules
each of the others is two things (`DuelLink.js`): a *ghost*, a hero that casts what its page says it cast — what
it throws is drawn, and counts for nothing —, and a *rival*, something that stands where its robot is drawn and
that one's powers strike as they strike a machine — so every power of the RPG works between robots without the
rules knowing. The contender with the lowest number keeps the time of the round (`rules.js`: `Round`); when it
leaves, the next lowest carries on. Between heroes the RPG's numbers are other numbers (`duelTables`): a hero is
nine times as whole, what freezes a machine for seconds stops a robot for one, no power waits a minute. **Nothing
of the RPG is fetched until somebody walks in** (or stands near enough to watch a round): its files stay files
of their own in what is built. `node tools/arena-test.mjs` plays the rules, `node tools/arena-two-test.mjs` a
round between two browsers.

**The galleons** (`galleons`: great ships, and their battles — `src/extras/galleons.js`,
`src/world/zones/games/galleons/`). Four galleons lie at anchor in a line out at sea, two hundred metres beyond
the end of the pier, south-east of the volcano, each in its livery: *The Scarlet Gull*, *The Azure Wake*, *The
Jade Tide*, *The Black Comet*. (They lay along the head of the pier at first and sailed the bay: the owner found
that they took too much room in it. The bay is the swimmers' and the small boats'.) Each has its name on a board
at the far end of the pier, south of its middle — from there one sees them all, past the cone —: by its board the
action key gives one the helm, and one is aboard at once. That place is **the quay** (`QUAY` and `QUAY_ROW` in
`rules.js`; the owner, 2026-12-08: "one does not see well enough where one starts sailing"): an arch like every
game's stands across the way of who walks up the pier, *THE GALLEONS — take the helm of a great ship*, and the
four boards are seen through it, in a row a step before the rail — in the one stretch of that end which nothing
hides from the deck: seven metres between a small machine at the rail and the board of scores of *Ring the Bell*
(the row stood further south at first, and two of its boards were behind that booth) —; each board wears its
ship's colours and says *take her helm here*; a mast fourteen metres tall, standing in the sea behind the middle
of the row, flies a long pennant, to be seen from the deck and from the beach; and the map shows the place with
a star. One sails **the open sea east of the
bay** (`SEA` in `rules.js`: three hundred metres by five hundred and seventy. It ended where the map of the world
ends at first — two hundred by four hundred —, and the owner found it small, 2026-12-08: the sea is deep well
beyond the edge of the map, and what bounds it now is how far the relay hands a ship's word on, so that who
stands at the boards hears of every ship that is out). **Five reefs stand out of it** (`REEFS`: a stack of rock
each, with a beacon — the largest in the middle of the round the fleet sails): a hull finds no water on one and
goes round it, and a ball that meets its rock stops there — who lies behind a reef is out of the guns of who is
on the other side of it. **Three islands lie far off to the east**, beyond where anybody sails: they are scenery,
to give that horizon something to sail towards. `W` and `S` set more sail and less (none, a
third, two thirds, all of it — ten metres a second), `A` and `D` are the rudder, which the ship answers the better
the more way she has; she wants 2.7 m of water, and the edge of her sea — the bay on one side, the end of the
charts on the others — stops her short. The camera goes round the ship; one looks out over one side
and **six marks lie on the sea** where that side's guns would hit, further off the higher one looks: a click (or
`Space`) fires the broadside, and that side loads again for four seconds. A hull has a hundred; a ball takes
seven; with nothing left the ship goes down by the stern and her captain is back on the pier. **One is not only
at the helm** (the owner, 2026-12-08: "walk about on deck on foot", "climb to the top of the mast"): at the wheel
the action key *leaves the wheel* — the second one goes back to the pier —, and one walks her decks as on land,
the camera round the robot: from the quarterdeck down the stair to the waist, up on the forecastle as far as the
bitts of the bowsprit, up on the poop to the stern rail; her sides are never passed, the edge of a deck is a rail
(one jumps over it, down to the deck below), the masts, the wheel, the capstan and the guns are walked round.
Meanwhile she sails on as she was set, her rudder amidships. **By the shrouds of the main mast the action key
climbs**: `W` and `S` go up and down the ratlines, to the top — the round platform at the head of the lower mast
— and on to the nest at the head of the topmast, twenty-two metres over the deck. At the wheel again the key
*takes the wheel*. The walk is a walk in the ship's own frame (`aboard()` in `plan.js`: her decks, her stairs,
what stands on them; `CLIMB`: the way up), which the extra carries with the ship: the robot is put where it is on
board once the ship is placed, every frame, swell and heel and all (`Galleons.where`). The others see it there:
where a captain is on board travels in the number of the ship's own word (`packCrew` in `rules.js`: no message
more), and each page puts that captain's robot on the ship as that page draws her. The two lights of the panel —
*Left guns*, *Right guns* — say which side is loaded, and which one is looking over. **Two more — *The
Golden Goose* and *The Plum Duchess* — sail a round of that sea for ever**, east of the anchorage, and fire back at who fires on them
(for fifty seconds after the last ball that struck one of them). **A ship is drawn from her plan** (`plan.js`: her measures, the lines of her hull, her decks and the stairs
between them, what stands on them, the way up her main mast — numbers, which a test walks; `Galleon.js` builds her
from them, once for each livery, out of the game's own materials. The owner, 2026-12-08: "a better design"): a
hull lofted from thirty-six sections — a dark bottom, two black wales that sweep up with the sheer, a strake of
varnished wood with the gun ports and their lifted lids, upper works in her colours with a band of teeth under
the rails; her sides lean in over the wale and have an inside, her bow is full at the deck and fine at the water
—; a waist between a forecastle and a stern castle of two decks, with stairs from each deck to the next, the
wheel and its binnacle on the quarterdeck, a capstan, gratings, four guns, a bell; a beakhead before the stem
that carries a gilded robot for a figure; a stern that rakes aft, with two rows of lit windows, a balcony, a
carved crest, three lanterns and a gallery on each quarter; three masts with their hoops, a round top on the fore
and on the main, a nest at the head of the main topmast, shrouds with ratlines, stays; a course and a topsail on
the fore and the main, a lateen on the mizzen, a spritsail under the bowsprit, pennants and an ensign. Each
livery has its mark on its courses — a cross, two bars, a pale, a band, stripes, quarters. **The sails are
canvas the sun goes through** (`canvasMaterial` in `Galleon.js`: the game's surface material with `cloth` — lit
on both sides, bright against the light, and never speckled by its own shadow), and their light is as smooth as
the cloth is (`sheet`: every corner of a cloth has the sail's own normal there). What is too small to throw a
shadow or to show in the water — ropes, ratlines, rails, anchors — is drawn in the main pass only. She has as
many triangles as the ship she replaces (9,500).
**Nobody referees** (`rules.js`; the relay's small message, `sendThing`, kind 4 — which the relay hands on to
those within 560 m of the captain, where every other kind stops at 160: `THING_FAR` in `server/protocol.js`. A
great ship is seen from far, and who stands on the pier is to know which ones are at sea): a captain's page says
where its ship is four times a second; a broadside is told once — from where, which
way, how high, and a number the spread of the guns is drawn from — and every page flies the same balls; a page
says what strikes its own ship, and of its own balls what they strike of the fleet, whose two ships are where
the clock everybody shares says they are. `node tools/galleons-test.mjs` sails the rules,
`node tools/galleons-two-test.mjs` two ships between two browsers.

**The Dash** (`dash`: a race on foot against the clock — `src/extras/dash.js`, `src/world/zones/games/dash/`).
The owner asked for "a timed race on foot: each time a different course — they must pass at given places, but it
changes; some ten courses that rotate", made of what the world already has, "so as not to make the game
heavier", with a start that "must change place every ten minutes". So nothing is built for it but an arch — it
stands where the course of the moment starts — and, for who runs, the mark to run to. **Ten courses**
(`COURSES` in `rules.js`), each a stretch of a way the world already has: round the big wheel at the end of the
pier — from the plaza, through its gate —, down the lane, round the Great Pond one way and the other, the seafront, the track of the quads forwards
and backwards, up the valley, the shore path, across the fields. Its marks are laid along that way — ten of
them, each twenty-five metres from the last as the crow flies —, so that **every course is two hundred and
fifty metres from mark to mark** and one board of scores serves them all. **Which course is on** is read from
the clock everybody shares (`courseAt(sharedNow())`): ten minutes each, in their order, the round again after
a hundred minutes; no two that follow each other start within ninety metres of each other. When the course
changes the arch is taken down and put up at the new start, the star of the map goes with it (the game calls
`app.extrasBuilt()`), and Barnaby says where it is in the course's own words (`from`); no plank of the forks
points at an arch that moves (`LAB_BOARD.dash.planks: false`), and its board of scores does not move: it stands
on the plaza, by the way to the pier. **A run**: under the arch the action key puts one on the line, looking
down the course; the mark one runs to is a ring on the ground under a shaft of light, the one after it is shown
fainter, an arrow before the robot points the way, and the line of the run says which mark, how far, and the
time. A mark counts within 2.8 m of it, in its turn, from no more than five metres over or under it; the last
one stops the clock. **On foot**: a quad, a seat, another game, a cheat or a leap of the robot ends the run
with nothing on the board, as does a run of more than two and a half minutes; a jetpack is allowed — it makes
nobody faster. A run that is on when the ten minutes end goes on to the marks of its own course. Nothing
travels: who runs is seen running. **What the server believes** (`BOARDS.dash` in `server/scores.js`): no time
under what the shortest of the ten courses takes at a run — `shortest()` in the rules finds, for each course,
the shortest way from its start into the reach of each mark in turn: 234.8 to 242.0 m, so 28.6 s at the least
—; the walker of the checks, who runs straight from mark to mark and round what stands in between, takes 29.7
to 33.4 s: so little more that no time is kept apart for the owner (no `fast`). The regulars score on it when
their scores are on (`net/RegularScores.js`). `node tools/dash-test.mjs` checks the rules, then runs the ten
courses in the running game.

**Look Both Ways** (`cross`: a lane-crossing game of the fair's own — `src/extras/cross.js`,
`src/world/zones/games/cross/`). The owner asked for a game of crossing lanes, playable by several. Its arch
stands in the south-west corner of the west meadow; the game itself is **an old causeway that goes north for
ever, far out over the sea** (off the island's east shore, a kilometre and a half out: nothing of the fair is there, and the valley
pays nothing for it — the mountains cannot be dug here, the ground being baked elsewhere). One hops, a lane or
a column at a time, thirteen columns across. **Five kinds of lanes**, in bands of one kind, never the same
kind twice running, each band followed by a strip of moss to breathe on (scrap here and there, never a wall of
it): **roads** — wrecks that still drive themselves come up out of the sea on a jetty, cross and go down the
other side —, **rails** — a mine train comes through without slowing; the lights of its signals flash a second
before it is in sight —, **gaps** where the deck is gone — pontoons drift through the breach and carry whoever
stands on them; the water ends the run, and so does being carried out to sea —, **belts** that carry one along.
The harder kinds come in as one goes, and everything quickens until lane 220. **A sweeper** as wide as the
causeway comes up behind, faster as the lanes get harder, and never falls more than fourteen lanes behind one's
best: nobody dawdles. **A glowing battery** lies on a road now and then: with one in hand (one at most), what
would have ended the run sets one back on the last strip one stood on, safe for a moment — the sweeper alone
takes no battery. **Several players**: a start leaves every twelve seconds on the clock everybody shares
(`nextStart`), the lanes of a run are made from the number of its start and everything on them is where that
clock says: who leaves together crosses the same traffic, sees the others' robots, and the line of the run
says who leads. The score is the lanes crossed (`BOARDS.cross` in `server/scores.js`: no lane in less than a
hop takes). Only the lanes in sight are drawn — forty-six of them, each kind of thing one mesh with a copy for
each (`Cross.js`) —, and nothing at all while nobody here plays. `node tools/cross-test.mjs` checks the rules
(thirty-one checks, and a player that looks both ways: some 190 lanes on average); `node tools/play-test.mjs cross`
plays it in the running game.

**The Rusty Herd** (`herd`: a stampede in a canyon, in real 3D — `src/extras/herd.js`,
`src/world/zones/games/herd/`). The owner asked for a stampede one rides, "a real game in 3D, played in a canyon"
— and, having played the first one made of it: "catastrophic beside the real game: improve it" (2026-12-22). It
was done again, the rules kept and the rest made new — and then (2026-12-23: "we are MUCH too far from the real
game, make something more similar"), brought nearer its model **in the way it is played**: one finger, a lasso,
beasts to tame and a stable to fill. Its drawings, its animals and its name stay our own: a game of that kind, not
a copy of that game. Its arch stands by that of the causeway, in the south-west corner of the west meadow; the
canyon is **its own ground, far out west** (the mountains of the valley cannot be dug: they are baked elsewhere) —
eighteen to thirty-four metres from wall to wall, winding, **without an end**, and **another colour every six
hundred metres** (Red Rock, the Ochre Gorge, the Salt Flats, Violet Dusk, the Green Cut: `ZONES` in `Herd.js`).
**A great herd of machines that were beasts of burden** thunders down it — a beast every five metres, spread
across the canyon so that they keep apart —, faster and faster for two minutes. One starts on the back of a plough
ox, steers it between the walls, the rocks and the others, and **leaps** — steering in the air — onto the back of
another. **One finger does it all** (or the button of the mouse; the keys are there too): held down it is one's
grip, and its slide steers; **let go, and one leaps**, one's lasso flying ahead to the back one comes down on — a
loop of rope that turns over one's head while one rides. **Beasts are tamed by staying on them** (`HERD.tame`: six
tenths of a beast's patience — a heart fills over its temper): a sort one has tamed **joins one's stable**, kept
in the browser, and bears one a quarter longer from then on (`HERD.tamed`). The stable has **twelve sorts**
(`STABLE`): the six kinds, and **a gilded one of each — rare**: none in the first 250 m of a canyon, then about
one beast in fourteen, gold from nose to tail. **Six kinds** (`KINDS` in `rules.js`), each drawn as the animal it
was (`Herd.js`: round bodies, horns, ears, a drill, a crane for a trunk — and legs that gallop): the plough ox,
steady and patient; the strider, on two long legs, the fastest and the first to be fed up; the drill boar, low and
nervous; the crane mammoth, slow, patient, hard to steer — and it goes straight through the rocks; the spring
hare, from whose back a leap is half as long again; the boiler tortoise, slow and wide, a back to rest on. **Every
beast has enough of its rider** after a while (four to fourteen seconds, by kind): it goes red, smokes, bucks,
steers half as well, and two seconds later throws its rider — who may still land on a back. **What one needs to
know is on the picture**: the back a leap begun now would land on wears a ring and an arrow — green when one would
land on it, amber when it is nearly within reach (`aimOf`: the player that plays by itself aims with the same) —;
in the air, a white ring on the sand says where one comes down; every rock stands in a ring of red; a small
display says the beast, its temper in a bar that fills, how near it is to being tamed, the leaps landed in a row
and one's stable — twelve dots —, and shouts when it is time to leap. Dust under every hoof, things at the foot of
the walls and ruts on the bed that go by, a camera close behind that shakes at what one lands on, and a tune at
the gallop (`tunes.js`). A wall slows a beast for a moment; a rock ends the ride; whoever comes down with no back
under them is run over by the herd. The score is the metres ridden. **Several riders**: a start leaves every
fifteen seconds; the canyon, its rocks and the herd are made from the number of the start and the clock everybody
shares, so that all who leave together ride the same herd — each page draws a beast under the others' robots, and
leaves the herd's own copy of it out —, and the line of the run says who leads. Forty-four slices of canyon are
drawn at a time, each kind of thing one mesh with a copy for each; nothing at all while nobody here plays. `node
tools/herd-test.mjs` checks the rules (twenty-eight checks, and a rider that knows the herd: some 1,000 m on
average); `node tools/play-test.mjs herd` rides it in the running game.

**Up the Tall Tree** (`tree`: an ascent, for several — `src/extras/tree.js`, `src/world/zones/games/tree/`).
The owner asked for a game in which one jumps "from animal to animal or from tree to tree to get to the top",
playable by several. Its arch is the third of the row in the south-west corner of the west meadow; the tree
stands **alone on an islet far out at sea**, as tall as a tower: fifty-four metres from the sand to the nest.
One climbs **on a ring round its trunk** — left and right go round it, the camera stands off from the tree and
goes round and up with the climber — from perch to perch: **branches**, and **those who live on the tree**. A
**giraffe** at the foot of each of the two ways up lowers its head to within a jump of the sand and lifts whoever
stands on it to the first branches; **toucans** fly to and fro and carry one across; a **sloth** goes up and down
its vine; a **monkey** catches one and throws one twice as high as one jumps; a **snake** stretched between two
twigs is a step only while it is stretched out. A helper is always between two branches (one thing to time at a
time). **Bees** go to and fro across the way: a sting leaves one helpless for half a second — and, in the air,
pushed back. Two shelves of fungus run all the way round the trunk, at eighteen and thirty-six metres: **a fall
stops on the shelf below**, never further. A jump held goes 2.4 m high, a jump tapped a third of that; one may
still jump a tenth of a second after a perch is gone. **A race**: a start leaves every twenty seconds; the tree
is made from the number of the start (`makeTree`: two ways up, every perch within a jump of the one before —
the checks measure it) and everything on it moves by the clock everybody shares, so that all who leave together
climb the same tree, see each other, and the line of the run says who is higher. The score is the time to the
nest; a climb is called off after ten minutes. `node tools/tree-test.mjs` checks the rules (twenty-one checks,
and a climber that tries each jump out in its head before making it: the nest of thirty trees out of thirty, in
44 s on average); `node tools/play-test.mjs tree` climbs it in the running game.

**Higher Ground** (`high`: a board game played life-size, for one, two or three — `src/extras/high.js`,
`src/world/zones/games/high/`). The owner asked for a board game of moving and building "towards life-size, with
our own version and our own design", for one, two or three — and, having played the first one (2026-12-22): "make
the game better, put a Greek toga on our robots and make them play instead of the thing you created, make it MUCH
more intuitive — as it is, one understands nothing — and have the buildings be something of our universe instead
of houses" — and, of that second one, the same day: "improve it!!" — and, the day after (2026-12-23): "improve it
so that it is really seen in the game too, not on a map elsewhere; I want to see on the mouse, before I click, the
building I am going to put; and make it ten times better". **The board stands in the valley**: on the grass inside
the loop of the quads' track, under Lookout Hill — open, nearly level ground with no tree on it, which whoever
walks or drives by sees (`HIGH.at`; it stood on an islet out at sea before, where nobody saw it). A plinth of
stone takes up the slope of the ground (`deckOf`: the terrace is a hand over the highest grass under it), steps
lead up to it from its arch, at its south edge, and **one walks on it**, round the board, among the columns — the
terrace is a floor of the world, as the pier is; only the mosaic is kept clear, where towers go up. On it: a
terrace of marble with olive trees in their tubs and the stumps of columns round it, a column with an atom alight
at each cut corner, and the board itself — a mosaic of sand and of sea in a frieze of blue, twenty-one squares
three metres wide: five by five, the corners cut off. **The pieces are robots like the visitors** (the game's own
character, half as tall again), **in a toga**: a white robe to the ground with a hem and a belt of gold, a drape
over one shoulder in the colour of their player, a wreath of laurel — each on a disc of its player's colour; they
walk from square to square, jump up a storey, and dance under a rain of paper when they have won. **What they
build is of the oasis**: a reactor tower — white stone, waisted as a cooling tower is, a storey narrower than the
one under it and **ringed in the colour of its height** (blue, gold, red: one reads a tower at a glance) —, and on
a tower of three **a glowing core** that seals it; a storey comes down from above and gives a little as it lands.
**The rules** (`rules.js`): every player has two robots, set out either side of the middle. A turn is **a step,
then a storey**: one robot steps to a square beside it — one storey up at the most, any way down, never onto a
robot or a core —, then builds a storey on a square beside where it now stands (the square it has just left will
do). **Whoever steps up onto a third storey wins**; whoever has no turn left is out, and the last one in wins.
(The first version had a spring — once a game, a step two storeys up: the rules still know it, the game leaves it
out: one thing fewer to explain.) **Playing it**: with the pointer alone. One stands at one's own side of the
board, the camera above; **a line on the screen says, at every moment, what is to be done now** — "1 · tap one of
your two robots" (a white ring turns under each), "2 · tap a green square: your robot steps there" (gold: a step
that wins), "3 · tap an orange square: your robot builds a storey there" —, with a button to take the step back,
the goal written under the board, who plays in which colour on the side, and a sheet of rules. **Before one
clicks, what one would do is shown under the pointer**, in glass that floats a little: one's robot on the square
it would step to, the storey — in the tone and the ring of its height — or the core on the square it would be
built on, and the line says which ("here it would build storey 2 of 3"). **A third storey somebody else could step
up onto next turn is framed in red**, and the line says to seal it (`threats`); the square another player last
built on wears a thin frame as one's turn begins. A tap means the nearest thing that may be chosen: a robot stands
in front of the squares behind it. A drag turns the picture round the board, the wheel or two fingers bring it
nearer. **Who plays**: a table is made up every ten seconds with those who asked together, in the order they sat
down (three at the most; a fourth is told another table follows). **Alone, one plays a robot** (`robotTurn`: it
takes a step that wins, never leaves another one if it can help it, looks two turns ahead — and is careless now
and then, so that it can be beaten: **three levels**, `LEVELS` — Apprentice, Builder, Architect —, which a button
of the screen says and changes, and one's browser remembers; a win against the first is not for the board); a
robot also plays on for whoever leaves a table. Nothing is kept by a server: each page plays the same game from
the turns the players tell each other — a number that only grows, the three squares of the turn —, and plays a
turn it is told only if the rules allow it. **Whoever only walks by sees it**: a page tells, with its turn, the
whole board as it has it — the storeys, the cores, the builders, who is out, whose turn it is: six whole numbers
the relay carries (`tellOf`, `heard`: nothing that is no board is taken for one) —, and within 150 m of the
terrace a page that does not play draws the table most are at: its towers going up, its robots walking, its
players at their sides of the board. **When nobody plays, the board plays by itself** (`showAt`): two careless
robots, a turn every 2.6 s on the clock everybody shares — the same game for everybody who looks, whenever they
arrive —, another game ten seconds after one is won, no two alike (a game with a `salt` has its robots choose
otherwise). The score is **the turns one took to win**. It has a tune of its own (`tunes.js`: a slow dance on a
lyre, which fills out as the towers go up). `node tools/high-test.mjs` checks the place, the rules, the robot,
what is told and heard, and the board's own game (thirty-two checks: the robot beats a player who plays at random
forty games out of forty, and its best level beats its first); `node tools/play-test.mjs high` plays a game in the
running game, `node tools/games-two-test.mjs high` one between two browsers — and then has one of them stand by
the board and see the other's table.

**Robot Empire** (`empire`: a large conquest game on the map of the world — `src/extras/empire.js`,
`src/world/zones/games/empire/`). The owner had asked, on 2026-12-21, for a great game of conquering a world, "a
real big game, not a small one", alone or with others, and wrote its rules out: 130 countries in seven regions, a
bonus for a whole region, borders that the relief shuts, empires that differ, armies and ships — ships that only
carry —, a budget every spring of a year of four seasons, spies and forts. The first one made of them, on an
invented planet seen from above (World in Pieces), was played on 2026-12-22 with the five other games of that day,
and all were to be done again, the conquest game first: called Robot Empire, "flat", with "the real names of the
empires to begin with (Russian, French, English, Japanese, American, Brazilian, African)" and a map that is
beautiful; and, asked whether an invented map would do: "it cannot be an invented map, it must really be the
planet" — "as close as can be in the way it plays, and above all in the map, the mountains, the relief" — "with
elements of our own": robots for the armies, the fair's galleons for the ships. For the rule that kept every real
place name out of the repository: "lift that rule for all future games" (*Privacy*, below, says what of it
stands). It is a game of its genre and of ours — our drawing, our screen, our rules' numbers. (World in Pieces was
taken out at the owner's word the same day, once Robot Empire had replaced it: it is in the history of the
repository — `f754c0d` is the last commit that has it — and what Robot Empire had of it, the table, is its own.)
**The map is the world, laid flat** (`map.js`, written by `node tools/empire-make.mjs` — never by hand): the
outlines of the countries of Natural Earth (public domain; `tools/geo/`, *Credits*), a Miller projection cut in
the Bering Strait, made into **130 lands in seven regions** by the tool's own tables — whole countries, small ones
joined (the Low Countries, the Balkans, Central America), large ones cut into the parts their relief makes (Russia
in nine, the United States in eight, Canada and China in six) along lines grown from seeds that never cross a
range of mountains. **The ranges are the world's** — the Rockies, the Andes, the Alps, the Pyrenees, the Urals,
the Caucasus, the Himalaya, twenty-six of them in the tool's table: where one runs along a border, the border is
**shut** (thirty are: no robot crosses, but the African ones), and **the mountains are drawn on those borders and
nowhere else** — a row of peaks along the border itself, the name of the range beside it (`RIDGES` in `map.js`;
the owner, of the first map, on which the ranges were lines of their own that crossed the lands: "the relief must
be ON the borders, not floating loose"). Each border is traced once and shared by the two lands it parts (850
arcs, 40 000 points, 450 KB — loaded with the extra, never before). Twenty-four cities, seven of them the
capitals: Moscow, Paris, London, Tokyo, Washington, Rio de Janeiro, Addis Ababa. **The rules** (`rules.js`,
without a renderer) are the owner's — a year is four seasons; nothing is left to chance but the seed —, with
numbers of our own: money in dollars every spring (a land yields $100 to $400, a city $200 more, a whole region $1
600 to $4 200); robots raised ten at a time in the cities one holds ($30 to $45 each, by the empire); galleons
built five at a time in a city on a coast ($50 to $100) — **a galleon carries robots from a coast to any coast and
fights nobody**: a landing that fails sends it home empty, a harbour taken gives those that lay in it —; one fort
a land ($1 000: its defenders are worth ×1.75, it falls with the land); spies ($200, until spring). **Money is
spent in spring** (`EMPIRE.buys`): robots, galleons and forts are bought then, the three other seasons are for
marching and sailing — a spy is sent in any; and in spring **the militia of a land that is nobody's, beside one's
own, can be bought over** (`bribe`: its robots join, the land is one's own without a fight — even across a range
that shuts the border; its price grows with its robots and with what the land yields). Both come from what the web
says of the game the owner gave as a model, read on 2026-12-22 at their word (the handoff says what was found, and
what of it is not done). A battle is robot against robot, one falls a round; what each is worth is said by the
ground (forest, hills, mountains, ice), the fort, winter on ice and mountains, the way one came (a landing: ×0.75)
and the empire — **the seven differ**: Russia numerous and at home in the cold, France the best attack, England
and Japan sailors whose galleons carry two, Japan the best defence, America the richest cities, Brazil at home in
the forest, Africa over the mountains that stop everybody else. **In the first year the empires leave each other
alone.** Whoever holds 66 lands has the world. **A season is played by all the empires at once** (the owner,
having played the first one, in which they played one after the other: "when I have finished buying I must be able
to move my troops, then when I click OK the troops are moved — at the same time as everybody's"): each gives its
orders — what it buys is there at once, in a view of the game that is its own (`viewOf`); what it sends waits —
and when all have said OK the season is played (`resolve`): what each bought first; then everything that moves
leaves together; galleons alone and robots bound for a land of their own are there before anything is fought; two
columns that march at each other across a border meet on it, and one goes no further; then the attacks, land by
land — the robots an empire sends to a land from several of its own fight as one, and of two empires that want the
same land the stronger is there first (the other then fights it for the land — or goes home, in the first year).
What one leaves behind is all that defends a land. `empireOrders` gives an empire its orders when the game plays
it, the same on every page, without a look at what the others order. **Three levels** (`LEVELS`: Recruit, Captain,
Emperor — chosen with one's empire, and at a table by whoever opens it: it is in the number of the run): how bold
the empires of the game are, and whether they get three quarters of what their lands yield, all of it, or a
quarter more; a conquest of the first level is not for the board. Each empire says how hard its beginning is
(`start`). **It is played on a screen of its own** (`Screen.js`, `board.js`), opened at an arch and a round map
table in the west meadow — one's robot stays at the table, so those who stand there are the ones a table is made
up with. The map is a canvas one drags and zooms (the wheel, two fingers, buttons); what never moves is painted
once, wider than the screen, and slid — the sea as a picture of its own, which a land that changes hands does not
paint again. **It is painted like a page of an old atlas** (the owner, of the first one: "five times more
beautiful — add flags if need be"): a sea with its names, its shallows in bands round every shore, a compass rose,
a galleon or two under sail, the frame of the map ticked in degrees; each land in the colour of who holds it over
the tone and the small signs of its ground (trees, dunes, ice), a darker band of that colour inside its border —
and, while nobody holds it, a pale wash that no neighbour shares; the grain of the paper over it all. **Each
empire has its flag** (`FLAGS`): it flies over every capital it holds, and says whose a thing is on the plates,
the cards, the sheets and the bar. A plate says what stands in a land **as far as one knows** — one's own lands
and those spied on: the number; those beside one's own: "≤40"; the others: nothing, the map stays a map. **The
galleons one knows of lie at anchor off the coast of their land**, a small token on the sea with their number,
seen from however far (the owner: "even zoomed out I must see the ships"). **One plays with the pointer alone**: a
land of one's own — its card says what stands there, what may be bought and for how much —, **then the land its
robots should go to** (the owner: "click once on my territory, then once on another, to say how many I send"): a
neighbour is reached by land, any other coast by galleon, with no button between; a sheet with a slider says how
many go, **what the chances are** and what weighs on them. **The order is an arrow on the map**, with the number
that goes — red for an attack, green for a move —, and waits there; the card of its land lists one's orders, each
with a cross that takes it back (but a spy's, whose report one has read). A bar on top says the season, the year,
and whether one's orders are awaited or whose are; a bar below one's money and what comes next spring, each
empire's flag with the lands it holds (a click: who holds what, and what comes to each next spring), how far one
is from the 66 that win, *Next army* (the next of one's lands whose robots have no order yet: the N key) and
**OK** — with it the season is played, and one report says all it did to one: one's battles, what was taken from
one. In spring a sheet lays the treasury out — what winter did, then what came in, part by part — and a ring of
gold breathes round the cities where it may be spent. What is played shows on the map: the arrows of every empire
at once, a burst where robots fought, the figures of those fallen and of those raised. *News* keeps the dispatches
(what was done to one, the cities, the regions and the empires that fell: a click looks at the land); the sheet of
who holds what has the seven regions and a line for each empire, year after year. A coach leads the first season
in three lines; the rules are a sheet of the screen. It has a tune of its own (`tunes.js`: a slow march that fills
out as one's lands add up). The chosen land is always brought out from under the card — on a phone the card is the
lower half of the screen. Its styles come with its module: nothing of it is in the page while its switch is off.
**Alone or at a table**: asked at the arch, the game offers the conquest one left, a conquest of one's own, a
table to open — and the tables others have open. Whoever opens a table takes an empire and waits; whoever joins
takes one of those left; it begins at its opener's word, nobody joins after, and the game plays the empires nobody
took. **No server keeps the game** (`table.js`): every page has the whole of it and plays the same seasons from
the same orders — the rules leave nothing to chance but the seed. Everybody gives their orders at the same time,
each on their own view; what travels, when one says OK, is one's orders of the season (the relay's small message,
a kind of its own: two numbers an order, three orders a message, with the season and how many there are in all)
and, a few times a second, how far each page has come, what its world adds up to and whose orders it has: whoever
lacks some is told them again — by whoever has them, if the page that gave them is gone —, and two worlds that
have come apart know it. A page plays the season when it has the orders of everybody at the table. At a table **a
season may last three minutes**, counted from the moment the last orders of the one before were said, on the clock
everybody shares: the orders one has given are said by themselves as the time runs out; a season one gave none for
is played by the game, and after two in a row — or when one leaves — the empire is the game's. A page one is not
looking at keeps what it is sent. **A conquest played alone is kept in the browser** from one visit to the next,
as it stood when its season began. The score is the seasons a conquest took. `node tools/empire-test.mjs` checks
the map and the rules (sixty-four checks: Paris is in France and the middle of the ocean is the sea, a battle goes
as its forecast says, a season is played by all at once — columns meet on a border, the stronger of two is first
at a land —, seven empires that play by themselves finish a game, two pages on a line that loses and delays keep
one world); `node tools/empire-table-test.mjs` the table (twenty-six checks: several pages on a line that loses,
delays and repeats keep one world); `node tools/empire-two-test.mjs` plays it with two browsers in one room
(twenty-one checks, everything clicked as a visitor does); `node tools/play-test.mjs empire` lets its own player
conquer the world in the running game.

**Wet Paint** (`paint`: paintball in two or three teams — `src/extras/paint.js`, `src/world/zones/games/paint/`).
The owner asked for "a paintball game in which one can play in two or three different teams" — and, having played
the first one, which was a round deck of its own far out at sea: "it must be played on our terrain, and have many
more things of our world (overturned quads, trees, bushes, sheets of corrugated iron, etc.) — and improve the game
ten times". **The field is a meadow of the valley**: the sloping one north of the golf, roped off — fifty-four
metres across, seven metres between its lowest and its highest —, its arch just outside the rope on the south
side; its north-west edge runs a few metres up the foot of the mountain, past where a visitor walks. **It is there
for everybody, played or not**: what stands on it never moves (`coverOf`: the same for every match) — twelve
trees, bushes, **quads on their side**, **sheets of corrugated iron** nailed to two stakes, the yellow drums of
the old plant, crates, tyres, and a container on its side in the middle —, six parts alike round the middle, so
that every team has the same cover wherever its base is; a visitor who walks by bumps into it, and sees the match
that is on. **A match every three minutes**, on the clock everybody shares (`matchAt`): two and a half minutes of
play, then who won and a breath; **two teams in the even matches, three in the odd ones** — Red, Blue, Yellow —,
their flags set across the slope when they are two, so that both stand as high. Low pieces (a bush, a quad, tyres)
stop only the low balls and hide nobody. **A team is three**: paint-bots make up the number (`botsOf`) — **robots
like the visitors, in their team's paint** —, and whoever comes walks into the match that is on, on the team that
has the fewest — or, with less than thirty seconds of it left, waits on the field for the next; before a match one
stands by another flag to play for it. **One runs on foot**, on the ground as it is, the camera over one's
shoulder (it comes in front of cover that stands behind one, and never under the grass), and **fires where the
sight is**: a ball of paint leaves at 42 m/s, falls a little, and leaves its splash where it lands — a puddle in
the grass, a blob on what stood in the way, in its team's colour, for the rest of the match (the rules are given
the ground: `makeYard(n, ground)`; a ball ends where the hill rises to meet it, a robot is hit where it stands).
**Twelve balls, then one reloads** (R, before that). Who is hit is **out for four seconds** and comes back at
their flag, out of reach for two more. **The bots walk where the rules say** (`botAt`: from their spot to the back
of a tall piece of cover on the way to the middle, on to one further, then past the middle, and back — round what
stands between, a function of the match and of the clock, the same on every page), turn to whoever of another team
they see, and fire, not too well, at where one is — not at where one will be. **And they fight each other**
(`duelsOf`: in each slot of 1.6 s every bot fires once at a bot of another team that it sees — and paints it or
not, by the match, the slot and the two of them alone: the same on every page, counted for its team; a painted bot
lies where it was caught for four seconds). **What one needs to know is written over the picture** (`wp-…`): the
count of each team and the time left, one's balls, who painted whom, a cross on the sight when one's ball hits,
and the screen edged in the colour of the paint one wears while one is out. **Who decides**: a ball tells the
others where it left from and which way (the relay's small message, a kind of its own); each page flies it, and
**the page of who is hit says so** — with the number of the ball, so that whoever fired it counts it; a bot one
has painted is said by one's own page, and is out on every page. A team's count is every time somebody of another
team was painted by it, every bot its players painted, and what its bots painted of the others'; the score, for
the board, is those one painted oneself in a match. It has a tune of its own (`tunes.js`: a chase that fills out
as one paints). `node tools/paint-test.mjs` checks the rules (twenty-seven checks: the field is on ground of the
valley and fair to every team, a ball aimed at a chest comes to the chest at six metres as at twenty-six — on a
slope too —, the bots never walk through cover and fight each other alike on every page); `node
tools/play-test.mjs paint` plays a match in the running game.

With a switch off nothing of its game is loaded, built or drawn: the fair is the fair as it was. Switched on,
a game is built at once on every screen, its board of scores exists from that moment (`BOARDS` in
`server/scores.js`: each has `release: '<its switch>'`), the server notes when a run begins and the game says
when it ends (`app.pondDone(ms)`… — `src/main.js`: `LAB_GAMES`). **Each gets what every game of the fair
has**: a stand by its gate with the four lists (today, the week, the month, all time) under the panel of a
sponsor — for sale like the others from that moment, and not before (`LAB_BOARD` says where each stand goes
from its gate; the one of the cleft stands on piles at the end of its planks) —, a star on the map, planks
at the forks. These are courses: their scores are bounded in
time, not played again by the referee. (*Bouncy Rock*: its walkway has a rope on both sides and its
landing is closed all round — walls as thin as a rope, at the height of the planks: nobody falls off.
*The Endless Pond*: **one sets off when one likes** — the runner waits at the end of the jetty, and goes on
a jump while the lamp beside it is green. It is green when setting off at that moment leaves a way through
the first pond on plain jumps, with room to spare on the tightest: a table in the rules, `POND.fair` in
`pond/ring.js`, which `node tools/pond-test.mjs` works out again and compares — before, one start in three could
not be run without the second jump. A low beam is lower, what an arm catches of a runner is narrower than
the runner, and a foot may be further over the edge of a stone. The music of the climb plays on the ponds
too, rising from pond to pond. *Bouncy Rock* again: **what there is to get good at is the kick**. A wall
one touches is held by itself — nothing to hold down —; a kick given within a fifth of a second of catching
a wall is a *sharp* kick, which carries higher, rings, and counts in a streak shown on the screen; the game
says so at the first walls. And nothing is left to luck: stones come down the walls only, never the middle,
on the last five metres of the climb, each announced by a mark on its wall — one is on the other wall. **The
cleft is fifty metres now, for forty, and thorns grow on its last nine**: three thickets on the walls above
the last ledge, which nobody holds on to — who lands in them, or slides down into them, is pricked, lets go
and drops a couple of metres to the bare rock under them. A kick is aimed: the dots that show where the next
one goes turn red when it would end in thorns (one waits, sliding down a little, until they are gold again —
or kicks sooner), and the stones break in the first thorns of their wall: the last ledge is a place to look
up from. The music of the climb rises with the climber. *Harbor Heaven*: nothing grows in front of its stand (no water lily,
reed or iris between whoever steers and the course: `keepClear` in `extras/boats.js`); **a start every ten seconds**, each with its name
(Alpha, Bravo…), on the clock everybody shares — one joins the next until its last moment, and friends who
take the same one race together: the race is where that clock says, so that every screen of one start is at
the same step, against the same three boats that sail by themselves (2 % slower than they were, a little
better or worse from one start to the next). Each visitor's game says where its boat is five times a second
— eight numbers in the one message the relay has for "a thing I steer in a game" (`{t:'v'}` in
`server/protocol.js`: its shape is checked, eight a second at the most from one visitor, handed on within
160 m, nothing kept, nothing from who is kept out in silence) — and the others' boats are drawn where they
were said to be, a little further for the time gone by, in colours of their own; from the bank one sees
whoever is racing. Boats of visitors do not push each other: each is where its owner's screen says.
*Jump the Logs* is **a slog now, three times as long**: one climbs slower than one steps aside, something is
let go at the top every four tenths of a second, the barrels come down almost to the line and the boulders
to a fifth of the slope, and what hits one carries one further back. Its four stretches have a colour each —
green, yellow, orange, red up to the bell: kerbs, a line, a sign — and whatever rolls wears the colour of the
stretch where it stops, so one knows what can reach one where one stands. Waiting on the line for one's start,
one picks one's spot along it (left, right — not up the slope before the start), and the board of the start, with
the name of the game, is not shown to whoever climbs: from the line, the camera is behind it, and it hid the
slope (everybody else still sees it). The slope is not rushed any more: it is read. And it is **longer again,
eighty-four metres** (it was sixty-six): up the hillside, over its brow and on across the bench behind it, to a
bell a few steps from the Hollow of the Old Tree — the camera of a climb rises as the brow comes, so that what
rolls on the bench is seen before it comes over. **Keeping to a rope is no way up any more.** It was the way:
things kept inside the ropes and few came by them, so whoever walked up along the left rope and jumped the logs
was at the bell before the bot that read the slope (20.6 s against 24.3, hit once where the bot was hit three
times). Now what is let go is aimed at the ropes as at the middle, and barrels also come in **ranks**, abreast
from rope to rope, with one gap — never where the gap of the last rank was —: one reads where it is, and crosses.
Along either rope, jumping the logs or not, a climb takes twice as long as the bot's or more (55 to 190 s
against 27.5), and so does any other line across the slope. Nothing ever closes the slope: through every rank the
way is kept clear of the barrels and boulders that come alone, those never come three abreast, a rank stands on
the line of the top before it is let go, and whatever is let go gathers its speed (`tools/hill-test.mjs` holds
all of it, the climbers who keep to a rope included). Its board takes no time under twenty-three seconds (run
flat out with nothing in the way: 23.3 s — times made on the shorter slope do not compare), and the music of the
climb rises with the climber.) The files of the lab are the lab's: `src/extras/**`,
`src/world/zones/games/{slide,pond,boats,hill,crack,hollow}/**`, `server/stats.js`, `public/opendata/**`,
`public/opendate/**`, `lab/**` and its tests are not edited here.

**Nothing of the game on the page.** What goes online leaves no `window.__mmf` (nor anything else) for a
console to pick up; a development page, the lab's pages and the builds the tools make keep it (`__LAB__`,
`__TEST__`). A speed bump, not a wall: the browser belongs to its visitor — what must hold is checked by
the server.

### The rooms, and their door

A visitor is in a **room**: the others they see, the chat, the gestures and the big red button are those of
that room. Everything else is **common to all the rooms**: the boards of scores, the shop and the accounts,
the sponsors and the plaques, what is released, a word from the owner, the figures.

**The door** (`server/door.js`, `server/rooms.js`) says which room a visitor goes to — the browser asks it
before it dials the relay (`GET /api/door`), and no longer decides anything itself:

- the common rooms are `Room 1`, `Room 2`… (`main`, `main-2`… for the relay). **A room never holds more than
  200** — the relay itself refuses whoever comes without asking — **and the owner always gets in**: with the
  owner's key the door hands a note for that one room, signed, good for a minute (the key never goes in an
  address);
- **a new room opens once every room that takes newcomers holds 50**; until then the newcomers go to the rooms
  that are short of fifty, the shorter the likelier;
- **a room that starts takes every newcomer until it holds 20**: nobody is alone in it for long;
- **a room that has fallen to 8 or fewer while a livelier one has room goes quiet**: it takes no newcomer any
  more, and those who are in it are offered the other room — a bar with a button, never a forced move — and
  again every five minutes while they stay; the same when everybody would fit, with room to spare, in one room
  fewer (the rooms come together again at low tide). A quiet room is woken up when one more room is needed;
- **whoever comes back** — a refresh, a new version, a line that dropped — **finds their room again** if it
  has room; **a friend's link** (`?room=main-2`, copied from "Who is here") leads to the friend's room if it has
  room — otherwise the visitor is told, and gets another room;
- **one changes room without loading the page again**: "Who is here" lists the rooms and how many each holds;
  a click, and the same page — the avatar where it stands — is in the other room. **The settings name the
  room one is in**: a line for each room — the one the visitor is in first, the others with how many they
  hold and a button that goes there — and, where rooms of one's own are sold to who has none, the card that
  offers one. That card opens **the offer in full** (`roomPitch` in `src/main.js`): who a room is for — a
  team, friends, the viewers of a stream —, what it gives, what it costs, and the payment (an account
  first, for who has none). The administrator sees it from the bottom of their settings, like the two other
  cards.

The four numbers are **settings, not constants**: the owner changes them from the back office ("Rooms"), and
"at most" can be lowered there, never raised above the `MAX_PLAYERS` the server was started with. The door
counts those it has just sent somewhere and who have not arrived yet (twelve seconds), so that a room which
tells late how many it holds is not over-filled. On Cloudflare the door is the notebook: the rooms tell it how
many they hold (five seconds apart at the most), and it asks them again when it wakes up or has not heard from
one for a while; only which rooms there are, and what the door makes of each, is written down.

`npm run sim:rooms` **plays a whole day** with these rules — arrivals and departures by the hour, refreshes,
friends' links, offers accepted or not — and draws the size of every room through the day
(`tools/preview/rooms-<scenario>.png`), next to what the old door did (fill a room to 250, then the next). On
the day of about 300 visitors at once: seven rooms at the most, the largest ever 51, 0.3 % of everybody's time
spent in a room of fewer than eight — the old door: two rooms, one of 250. `npm run test:load` is **a real
crowd at the door**: 600 connections that arrive in twenty seconds, walk, then 230 more through one link, then
most of them leave (see "Tools").

**The rooms by address.** `?room=a-name` used to make a room of that name for anybody. As the fair is delivered
this is **closed**: only the common rooms exist (and, one day, the rooms players pay for) — for everybody but
the owner. The switch `freeRooms` of the back office opens it again; a server started with `FREE_ROOMS=1` (the
tests, `npm run dev`) has it open.

**Rooms that players make** (`server/urooms.js`) — built, and delivered **switched off**: while the switch
`userRooms` of the back office is off there is no card in the shop, no corner in "Who is here", no path that
answers, and a name of that kind is no room. Switched on:

- **a room of one's own is bought in the shop, for good, paid once ($199)** (`forLife` in `server/catalog.js`: the
  item asked for with `life` is one payment and no subscription — a room bought for good never falls asleep; one
  held by the month since before rooms were sold for good keeps its subscription until it ends) — its card shows
  an oasis at dusk
  with the visitor's own robot on its bank (`src/ui/OasisPicture.js`: drawn, not downloaded) —, from a browser
  signed in to an account — one room for an account. Stripe says when it is paid (the webhook), as for everything
  else. **Who has none is told what one is in "Who is here"**: a card — *Friends only* — with that picture, what
  it gives (their own high scores first: boards that only know their names; fifty of them at once; a password),
  its price, and a button to the shop;
- it is **reached by its link only** (`?room=own-xxxxxxxx`, in no list), **holds fifty**, and is **kept** — its
  name, its owner, its password, its boards — even when nobody is in it. **No sky village** hangs over it: the
  page that opens such a link builds the world without them;
- **a password, if its owner wants one** — kept as those of the accounts are (a salted hash, never the words),
  and **never in an address**: the page exchanges it (`POST /api/room/enter`) for a *ticket*, a note signed for
  that browser and that room and good for a minute, and the relay lets nobody into such a room without one
  (its owner needs no password). The password stays in the memory of the page — a line that drops is picked
  up again without asking — and nowhere else. Ten wrong passwords in a row close the door of a room for a
  quarter of an hour;
- **its own boards of scores, next to the world's**: a score made in the room goes on both (with the ticket
  comes the note of a *member*, good for twelve hours, which the page sends with its scores), and each board
  of the fair then shows the room on the left and the world on the right — today, and of all time. A score
  that would be among the ten shown of the room is played again by the referee like any other;
- **its owner** renames it, sets or removes its password, empties its boards, and **puts a visitor out** —
  out of the room, back to the rooms of the fair, and not into this one again for an hour (by the browser the
  door let in: the relay remembers it for as long as the room is awake; a password changed keeps somebody
  out for good). All of it from "Who is here";
- **a room held by the month since before, when it is no longer paid for** (Stripe says the subscription ended),
  **falls asleep**: nobody gets in, its link says so, nothing is lost. **Thirty days later it is freed** — its name,
  its boards. Paying again in the meantime — for good — wakes it as it was ("Who is here": *Wake it*);
- the owner of the game sees every such room in the back office ("Rooms"), and gets into any of them.

Kept for a room: its name, the account that pays for it, the hash of its password, its boards — in the
notebook, with the rest. No new Durable Object class: such a room is a room like the others for the relay.

**The room of a private sky village** (`village-<its id>`) is entered the same way — a ticket, which the door asks
for (`own` and `village` in its answer) and which the server gives after the village's password —, but holds the
village alone: it has no boards of its own, and whoever leaves the village leaves it (see *Sky villages for hire*).

### The regulars: robots the fair runs itself

A valley with nobody in it does not make one want to stay. The switch **The regulars** (`regulars`, off as the fair
is delivered: the page `/admin`, *Releases*) puts robots of the fair's own in the common rooms
(`src/net/Regulars.js`) — few before dawn, the most of an evening: between two numbers the owner sets on the same
page, ten and a hundred and ten as delivered. They walk and run about the valley, sit on the benches, lie on the
towels of the beach, swim, ride the big wheel, race quads round the fields — a lap or two, never fast —, try the
booths of the pier, hop up the stones of *Mostly Up* as far as they get (never far) and fall, climb the tower and
dive from its lower boards into the splash pool, fly in the little theatre, and go and see what there is to see:
the temple, the secret cove, the golden statue, the falls, the high clearing, the camp, the old tree, the boards by
the arrival… One in ten wears something that is paid for — a hat, a rare paint, a size or a colour of the Game
Pass —, the others a free colour and nothing else; one in five bears the name the game gives who chooses none
(*Visitor 47*).

- **How many, and when.** A room has 190 places for them (`src/net/RegularCast.js`: `SLOTS`). A place is somebody's
  for the time of a visit — half an hour to an hour —, nobody's for a while, then somebody else's. How many of the
  places are taken goes with the hour (`tide`: the hours of a day, in UTC — nearly nobody before dawn, more and more
  through the afternoon, the most of an evening —, a day busier or quieter than the last, the end of the week a
  little busier, and a slow swell over it all: no two evenings are alike), between the owner's two numbers — **at
  the quietest hour** and **at the busiest** (`regularsLeast`, `regularsMost`: two number fields among the switches
  of `/admin`, whole numbers from 0 to 120). Each visit has a number of its own and is in the room while that number
  is under the share of the places the hour fills (`isThere`), looked at when its chapter turns: somebody comes, or
  goes, at the turn of a chapter, never in the middle of what it does. So the count is the owner's two numbers give
  or take a few: over ten days as delivered it went from 3 to 127, and was between 10 and 110 nine times in ten. Set
  alike, the two numbers hold it — 60 and 60: about sixty night and day; 0 and 0: nobody. And one of them fewer for
  every visitor in the room, at once: a hundred and ten visitors have the valley to themselves.
- **Who they are, and for how long.** Who has a place is drawn anew with every visit (`personOf`): a name, a colour,
  what it wears, what it likes to do, how it moves. Six visits in ten are of somebody seen that once; the others are
  of somebody who comes back — two to a place, for four days, as people do — under the same name and in the same
  clothes. No name stays either: the words names are made of change places every four days, and a plain one
  (*Emma*) is worn one such time in four — the rest of the time it comes as those write theirs who found it taken
  (*Emma42*, *ItsEmma*, *EmmaXD*). No two of them bear the same name at once, but the name the game gives. Over ten
  days: some 8,000 names, four in five seen on one day only, none on more than six — where the first ones, the same
  eighty-eight day after day, were soon known for what they were.
- **So that they are not told from visitors by the way they go.** The first ones followed the middle of the same
  paths, round and round the same few places, and visitors could tell. Now each finds its own way over a map of
  where one can walk and swim in the whole world (`Nav`: a grid of 2.5 m made once from the game's own collisions and
  heights — two neighbouring cells are tied only if a robot gets from one to the other, tried by walking it wherever
  something is built or the ground is not plain; the paths cost less than the grass, the water much more, and every
  robot has its own likings for one stretch of ground or another: two of them do not go the same way between the
  same two places), wanders a little to either side of it, and is moved a foot at a time with the game's collisions
  as a visitor's robot is (`layWay`, `tread`: round the trees, never through a wall, off a height, up or down a
  waterfall nor out of the world one may be in, up a kerb with a hop, a stair followed step by step; a stretch that cannot be walked as it
  was first laid is gone along cell by cell instead). Those who run jump now and then, as visitors do; all stop on
  their way to look about; who stands turns its head. And no round is ever done twice: a visit is cut in chapters of
  five minutes, each drawn anew — a few things to do between the place where the last one ended and the place where
  the next begins (`planChapter`). They do not arrive on one spot either.
- **Their manners.** A seat a visitor is on is left to the visitor: the regular who meant to sit there stands by it,
  looks elsewhere, and sits down once it is free. In the big wheel each takes a seat nobody is in — the first car
  that comes by with one free, never a seat of a visitor's, never two of them in one seat (`_board`).
- **What they are for the page.** Peers like the others: `Presence.adopt()` hands each to whatever draws or lists the
  visitors (the robots and their names, the maps, *Who is here*, the count of the pill), and asks `Regulars` where it
  is every frame instead of asking the relay. They take the seats they sit on — each seat has its regular, so no two
  of them are ever on the same one —, and stand side by side at a counter, on either side of its middle: that is
  where a visitor plays from, and where the game is seen from; a wave near one that stands or sits is
  waved back, a bouquet held out to one is taken.
- **All there at once.** Who is there is known from the clock alone, without working anything out: they are all in
  the room — counted in the pill, listed in *Who is here* — as soon as it is entered, or the tab looked at again
  after a while; each is then drawn once its way is worked out, the nearest first, a moment later (until then it is
  listed as a visitor whose whereabouts the page has not been told: no distance, no dot on the maps). The head count
  used to climb one by one as each of them was worked out — on entering, and again each time the tab was looked at
  again —, which gave them away. One that is not worked out in time is no longer shown rather than left standing
  frozen, and comes back where it is by then.
- **Fewer of them drawn where the game is drawn light.** All of them on the High and Ultra qualities, three in four
  on Balanced, half on Light, two in five on a telephone — and a third at the most once the page has shed all the
  detail it could and has still struggled for twenty seconds (`shareFor`). The others are in the room all the same,
  counted and listed for everybody alike, but neither worked out nor drawn on that device: each robot has a rank of
  its own (`who.rank`), so what a telephone draws is among what a computer draws, at the same places.
- **What they are not.** Nothing of them reaches the server: no connection, no message, no score, and none of the
  fair's figures counts them (the visits, the clicks of the sponsors, the page of the game in figures, the head
  count of the rooms the server gives: all the server's). They write nothing in the chat. What a sponsor is told of
  who saw their place is therefore of visitors only.
- **What they score** (the switch `regularScores`, off as delivered; `src/net/RegularScores.js`). The boards of the
  games then show a few lines of theirs among the visitors' — some three a day on a board, each made at its minute
  under the name of somebody who was in the valley then, and none anybody would envy: between a poor score and a
  fair one, most of them poor, never within a tenth of what the game's best bot does (`PLAY`: what is poor and what
  is fair on each board — a first guess from each game's rules). A list shows six of them at the most, a visitor's
  line before one of theirs at the same score; a name a visitor has on a list is the visitor's; one who bears the
  name the game gives is on the list of the day only, as a visitor without an account is. Where a visitor's own
  score stands is counted with them, and the chat says of a score of theirs what it says of a visitor's when whoever
  made it is in the room. **Nothing of it is the server's**: each page works the lines out from the same numbers as
  the regulars themselves — so every page shows the same — and mixes them into the lists the server gives
  (`Scores.setMixer`; told again every minute: a score is made at its minute); the server's own lists, and the page
  `/admin`, hold the visitors' scores alone. A list still shows ten lines: each line of theirs on it takes the
  place of the last of the visitors', which is no longer shown there (the server keeps it all the same). Their
  scores begin on `FIRST_DAY`: nothing of theirs is older.
- **One of them follows a visitor to a game** (the switch `regularsFollow`, off as delivered). A visitor goes to race
  the quads, steps up to a booth, boards the wheel, flies in the theatre or takes the stones of the climb: now and
  then — 45 beginnings in a hundred, never twice in eight minutes for the same visitor, two errands a page at the
  most — one of them who walked or stood near leaves its round, runs there and plays too (the laps of a race there
  is time for, three at the most; a game at the same counter…), and is back on its own round at the turn of a
  chapter. One, never a band. The errand is a chapter of its own (`planChapter`: `lead`), taken up three seconds on
  from where the robot then stands — nobody is thrown anywhere —, and given up if its plan is not ready by then, if
  there is no time left for it, or if there is no way to where that game is played from (its place on the line of
  the race is walked to from the mat onto the track, then along it: straight there, a post of the arch stands in
  the way of one place in five). What one is at oneself the page knows (`regulars.self`); what another visitor is
  at is read from how it stands (`_atWhat`: on a quad near the track, standing at a counter, seated high over the
  pier, afloat over the stage). Whether a visitor is followed this time, and what the one who goes does there, are
  drawn from the visitor's number in the room and the ten minutes it is — the same in every page. **Which one goes,
  and at what second, each page sees for itself**: two visitors side by side may not see the same one set off, and
  one of them may see nobody go.
- **The same for everybody.** Who each is, when it comes and goes, where it goes and what it does there are drawn
  from numbers that depend on a seed, the place, the visit and the time alone — the clock everybody shares
  (`sharedNow`) —: two visitors side by side see the same regular sit on the same bench (but for one that has
  set off after a visitor: see above).
- **Where.** In the common rooms only — never in a room a player made, a room by address or a private sky village:
  those are for who was invited. Those near where visitors are (the arrival, the valley path, the plaza, the
  boardwalk, the pier) are chosen far more often than a bench up in the hills.
- **Who is told.** The administrator: a **BOT** badge over their names, *bot* in *Who is here*, how many in the pill
  ("60 visitors · 58 bots") — and two buttons in *Who is here* not to see them in that list, nor on the maps, when
  it is the visitors one wants to look at (kept by the browser); *See the game as a visitor does* takes it all away.
  A visitor is told nothing in the game; the questions people ask (`/faq`, *Who are the other robots?*) say, in a
  sentence, that some are the fair's own, and that some of the scores on the boards may be theirs — the game does
  not say of a robot that it is a person when it is not.
  Whoever reads the code of the page, or watches its connection, can tell.
- **What it costs.** Nothing on the server. In the page: a robot drawn like any visitor (the nearest fourteen in
  full, the others light, none beyond 240 m — `RemoteAvatars`, which makes an avatar the first time it is to be
  drawn, one a frame at the most) and a few numbers a frame for each. Their chapters are worked out a little before
  they are needed (some twenty milliseconds each), a few milliseconds a frame — a fifth of the page's time while
  they are still to come, a twelfth after.
- **The map is made ahead of time.** Working it out — where one can stand in each of some 70,000 cells, then
  whether one gets from each to its neighbours, tried by walking it — took most of a second at every arrival (600 ms
  on the development machine, spread over the frames: part of what made the first seconds jerky). It is now made
  once, with the game: `npm run bake:nav` (`tools/bake-nav.mjs`: in a real browser, by the game's own code) writes
  `public/assets/world/nav.bin` — 35 KB — and the page reads it (`loadNav`), which leaves it some 45 ms of work: the
  paths laid over it, what is come to from the arrival, each robot's likings. The file is of the world as it is
  delivered, which `Collision.seal` marks (`World.buildCollision`: the valley, its places, its games, the pier —
  before the sky, the extras and the wall of the companions, which depend on the owner's switches). What those add
  or change afterwards is told by `Collision.changes`; within four metres of it the page makes the map itself, as
  without a file — so the map it ends up with is, cell for cell, the one it would have made from nothing, whatever
  is switched on, and made again when a switch moves while the game runs. With a dozen extras on, some 3,500 cells
  of the 70,000 are made by the page (170 ms of work in all); with the sky open too, 7,000 (260 ms). A floor or an
  area that says where it is (`bounds`, `box`) costs nothing to place; one that does not is asked at the middle and
  the corners of every cell, a few rows a frame. A file left behind by a change of the
  world is not used at all (its mark is no longer the world's: the page works the map out as before), and
  `node tools/regulars-test.mjs` fails until `npm run bake:nav` is run again. The map waits for the extras that are
  being fetched to be built (twenty seconds at the most).

`node tools/regulars-test.mjs` checks all of it — the rules over ten days first, without a browser (`--rules`:
those alone), then in the real game (see *Tools*).

### How many visitors at once?

- **A room holds 200 visitors at the most** (`MAX_PLAYERS`; 48 in the first versions, then 250). The old limit came from the fact
  that everybody was told about everybody ten times a second: what each visitor received, and what the
  relay sent, grew with the square of the crowd. Now, beyond forty visitors, each one is told in detail
  about the **forty nearest** (within 220 m) and only roughly — a dot on the map, every two seconds — about
  the others. Whatever the crowd, a visitor receives about 14 KB a second and draws at most forty avatars.
- **On each visitor's screen**: each avatar is one draw call (one more in the real-time shadow pass) and a
  name tag in HTML. The fourteen nearest are drawn in full; the others lose their real-time shadow and
  their reflection and are animated every other frame; those out of view are not drawn at all. A crowd of
  forty-seven standing round one visitor was measured on the Balanced tier: about 85 more draw calls and
  170,000 more triangles than alone, some 4 ms more script time per frame on the development machine.
- **On the relay** (measured in memory on the development machine, every visitor moving): 300 visitors cost
  3.6 ms of work per tick of 100 ms (4 % of one processor), 1,000 visitors 13 ms (13 %), 2,000 visitors
  37 ms. A visitor nobody is near is told so and sends their state twice a second instead of twelve times.
- **Long before 200**, newcomers are shared out between rooms of about fifty (see "The rooms, and their
  door" above): up to 256 common rooms. People who want to be sure to meet send each other the link of
  their room.
- **Why not thousands in one room?** A room is one object, on one processor, through which every message of
  every visitor passes: a thousand visitors are ten thousand incoming messages a second. The relay's own
  work would allow it (see above); the host is the limit. Under Node, raise `MAX_PLAYERS` and measure. On
  Cloudflare a Durable Object is advised to stay around a thousand requests a second, and every incoming
  message is billed (twenty for one request): 200 is a cautious ceiling, not a measured one. A world where
  thousands share one place needs the map cut into regions, each with its relay, and visitors handed from
  one to the next: not done here.
- **What it costs on Cloudflare**: on the free plan (100,000 requests a day, incoming WebSocket messages
  counted twenty for one, and 13,000 GB-seconds of running time a day when this was written) roughly 55
  visitor-hours a day: enough to show the game, not to open it to a crowd. Hundreds of visitors need the paid
  plan, billed by use — by the prices known when this was written, a few cents an hour per hundred visitors
  present. Check the pricing pages linked above before counting on any of these figures.
- None of this has been tried with a real crowd of people. The load test (`npm run test:load`) is 830 real
  connections from one machine — on the development machine the Node server passed a state on to the
  neighbours in 49 ms (median; 95 % under 85 ms) with 600 visitors walking in twelve rooms; the figures above
  come from a simulation of the relay alone.

### The weather where one is

The fair has one afternoon, the same for everybody. **The weather where you are**, in the settings of the game, lets
a visitor see the valley under the sky of their own place instead, at the hour it is there: rain, sleet, snow, fog,
wind, a thunderstorm, the night with its stars and its moon, sunrise, sunset. It is each visitor's own choice — off
until they ask, kept by their browser (`mmf.weather`) — and theirs alone: everybody else keeps seeing their own sky.
The setting is offered when the owner's switch `weather` is on (off as the fair is delivered: the page `/admin`,
*Releases*); the administrator is offered it either way, to try it first.

It comes with the **Game Pass**. Once the switch is on, everybody sees the setting; who holds the pass switches it
on, the others see it marked *Game Pass* with its switch off, and pressing it shows the pass (a card of its own:
`WEATHER_PASS`) — whoever takes it there has their weather as soon as the pass is theirs. The server answers the
same way: `GET /api/weather?device=…` is answered to a browser that holds the pass (asked of what is kept for it or
for its account), to an administrator's key, and to nobody else (403); where nothing is sold — no payment key —
everything is free, this too. The fifth line of the pass ("Coming: the weather of where you live…") reads as given
from the moment the switch is on, in the shop, on its cards and in the mail that thanks for it (`passPerks`).

- **Nothing for who does not ask.** All of it is in `src/weather/`, a file of its own in the build
  (`weather-….js`: 34 kB, 14 kB compressed), which the page fetches the first time the switch goes on
  (`weatherChoice` in `src/main.js`): until then its code, its shaders and its sounds are neither downloaded nor
  run, and the server is not asked. What everybody downloads for it is a hidden line in the settings.
- **Where the weather comes from.** [MET Norway](https://api.met.no)'s Locationforecast, which covers the whole
  world and needs no key. The server asks it, never the page (`GET /api/weather`, `server/weather.js`): MET wants to
  know who asks (a `User-Agent` naming the application and its site) and wants its answers kept for as long as they
  say. The place is the one the host knows for the request — Cloudflare's, as near as a town — rounded to a tenth of
  a degree (some eleven kilometres) before anything is done with it; nothing of it is written down or logged. An
  answer is kept in the server's memory under its rounded place — and by the browser that asked, not by anything in
  between: it is answered to who holds the pass — for as long as MET says it holds — ten minutes at the least, three
  hours at the most —, so a thousand visitors of one town cost MET one question; when MET cannot be asked, what it said earlier is given for six hours — and after that the page says
  so in plain words and keeps the fair's afternoon (an administrator is also told what went wrong: "MET answered
  403"). What a stranger can send the server to ask is bounded three times (`LIMITS` in `server/api.js`): sixty
  questions a minute an address, six places a minute an address, six thousand questions to MET a day for everybody
  together.
- **The hour.** Where the sun and the moon stand is worked out in the page, from the visitor's own clock and the
  place the server answered with (`sun.js`: the almanac's formulas, cut down) — no server for that.
- **What it changes.** The light of the valley for an hour and a sky is a table (`look.js`: the fair's own
  afternoon is its "day, clear sky") worn by the uniforms every shader of the game already shares (`render/globals.js`):
  sun or moon and where it shines from, the sky, the haze, the clouds, the wind in the trees — no shader of the
  world is changed. Rain and snow are one draw call (`fall.js`: a few thousand small sheets in a box of air before
  the camera, placed by the graphics card), the rings on the ponds another, the stars a third (`sky.js`, with the
  bolt of a storm); the sounds are synthesised like the game's (`sound.js`). Snow whitens the ground far off, the
  waters ruffle with the wind, the birds keep quiet at night and in the rain. The shadows follow the sun: the map
  of the valley's shadows is drawn again when the light has turned a tenth of a degree — every 45 seconds or so,
  100 on a phone.
- **Switched off**, the fair's afternoon is put back exactly as it was, without a reload, and nothing of the
  weather is left in the scene. The owner's switch going off does the same for everybody at once.
- **To try a sky** (a development page, or a build of the tools): `__mmf.weather.force({ hour: 21.5, symbol:
  'heavysnow', wind: 12 })` says the hour and the weather instead of the real ones; `force(null)` gives them back.

`node tools/weather-test.mjs` checks it in the real game against a stand-in for MET Norway; the server's side is in
`npm test` (see *Tools*).

### The RPG (in the making)

An action RPG is being laid over the fair: corrupted machines to fight — none in the Oasis: in five lands of their
own (a desert, mountains, a frozen hollow, a jungle, an abandoned city), each made from a seed and reached through
its own rift west of the mill: two are open, the others open with the cores of the Guardians; ground to climb,
chests, abilities to win; on every land, places to go to — outposts to take, beacons to climb and light, ruins,
survivors to free, a root of the corruption to destroy, a camp where one rests by the fire —, trails between them
and a map of the land; fifteen
families of machines, which do not all fight the same way —, five classes, powers, components to find and wear, a
Guardian. It is **not released**: two owner's switches, both off — `rpg`
opens it to everybody at `/rpg` (the same page as `/`, with the RPG over it), `rpgEverywhere` adds it to `/` too.
Meanwhile an administrator gets it at `/rpg`. A visitor who does not get it fetches nothing of it: it is one more
lazy module (`src/rpg/rpg.js`, `attach(app)`), in files of its own (`assets/rpg-*`).

Everything about it is in its own documents: **`docs/rpg/ARCHITECTURE.md`** (the plan, and how it is kept out of the
way of the fair) and **`docs/rpg/HANDOFF.md`** (where it stands, how to run, test and look at it, what is next).
Its code is in `src/rpg/` — the rules in `core/` (pure JavaScript, no browser: they will run in the server's rooms),
the numbers in `tables/`, the page's side in `play/`, its HUD in `ui/`.

## Tools

| Command | What it does |
|---|---|
| `npm run bake` | bakes the world, the statue and the textures again |
| `npm run bake:nav` | makes the map the regulars find their ways on ahead of time (`public/assets/world/nav.bin`, 35 KB): opens the game in a browser of its own, works the map out from nothing with the game's own collisions, writes it, then has the page read it back — the same map cell for cell, or nothing is kept. To run again whenever the world changes (the regulars test says when) |
| `npm run bake:statue` | sculpts the golden dog and its companions again (`-- --preview=dog.png` also draws them from six sides, `-- --cell=0.012` makes a finer mesh) |
| `npm test` | 358 checks of the Node server, the protocol (chat included), the interpolation, full rooms, the API (leaderboards, limits, what a stranger can send: bodies too long, Stripe's door, the ways of asking, floods of names and of waves) and the shop (a stand-in for Stripe, forged webhooks, pictures that are not pictures, the Game Pass from the subscription to its end, the free day, the administrator's presents, a plaque from the payment to the engraving, everything sold for good but the Game Pass — a page of before that asks for the month is told to load again, a place held by the month since before goes on until its subscription ends —, a place bought for good taken down with its payment given back, a sky village bought and dressed with a logo — the demonstration filled in by the administrator — and the visits of the villages, a payment that takes days, the e-mails of what happens to what a sponsor paid for, bids said twice at once, the VAT, invoices and credit notes), the accounts (and the code mailed to set a new password, the e-mail of the Game Pass stopped — once, until when —, or ended; the check that one is a person, against a stand-in for Cloudflare's `siteverify`: no token, a bad one, one of another site or action, one used twice, Cloudflare out of reach), the rooms that players make (bought for good, entered with a ticket, their own boards, asleep when one held by the month is unpaid, freed), the private sky villages (bought private — its gate shut at once —, a password set by its holder and kept as a hash, exchanged for a ticket and a pass, the relay letting nobody in without one, nothing seen or heard from the room of the fair, wrong passwords counted for their address and for the village, a new password sending whoever is inside back to the gate — pages that came in with the old one asking for the new one, never sending the old one by themselves —, opened to anybody, the e-mail to its buyer once), the page of the sponsors (plain HTML, every link marked as paid, every word escaped, no plaque, kept five minutes; robots.txt, the sitemap), the weather where a visitor is (against a stand-in for MET Norway: nobody answered but the administrator while it is not released; once it is, who holds the Game Pass — paid by the month, given, or the pass of their account — and nobody else where things are sold, everybody where nothing is; the place rounded to a tenth of a degree, MET asked by the server under the game's name, once for all who ask about a place; an answer kept as long as MET says, ten minutes at the least, three hours at the most — by the server and by the browser that asked, by nobody in between —, then asked again only if it changed; what MET said earlier given for six hours when it cannot be asked, then a plain 503 — and what went wrong, for the administrator alone; six places a minute an address, six thousand questions to MET a day; nothing of a place written down or logged) |
| `npm run test:cf` | the same protocol and API checks against the Cloudflare version (in its local runtime), plus its own: files and headers, rooms going to sleep, ghost connections, a picture answered from the cache, the page of the sponsors answered from the cache, the weather never answered from the cache of the edge: the notebook says each time who holds the pass (270 in all) |
| `node tools/scores-test.mjs` | the boards of scores against a class, a script and a forger, without a server or a browser (the game's own `route()` over a store in memory, the real limiter, a clock moved by hand): thirty pupils behind one address get every game of an hour on the boards while one browser is held to its own budget; no claim for a score the server does not believe, and a claim or the note of a run good in its own browser alone; places six to ten played again; under each board's floor a score refused, better than its bots kept for the owner (Still Humming: the pace of its finds); then the page's side — a score the fair is too busy for sent again by itself and told, a page loaded again meanwhile included, a refusal with its reason, no board drawn from the browser's own lists (17 checks) |
| `npm run test:update` | a delivery from end to end, in the real game: two builds, a visitor in the world, the owner at the back office (`/admin`: the switches, the boards of what is new taken away and put back, a word to every room, a line refused, somebody kept out, the figures, two games of the lab thrown on — fetched and built as the game runs, each played by its own bot, its time on its board; each with its stand, its panel for a sponsor, its star on the map and its planks at the forks —, the sky villages stage by stage), every page asked to refresh but never in the middle of a sentence, then the server replaced by the next version — the page says so, refreshes, comes back at the same spot, and puts no card of what is new in the way (the boards by the poppy field say it); and a plain build leaves nothing of the game on the page (16 checks) |
| `node tools/extras-test.mjs`, `node tools/slide-test.mjs`, `node tools/pond-test.mjs`, `node tools/boats-test.mjs`, `node tools/hill-test.mjs`, `node tools/crack-test.mjs`, `node tools/hollow-test.mjs`, `node tools/games-test.mjs` | the lab's own checks of its extras and of each of its games — the last one plays them in the running game, in a browser (see `lab/INTEGRATION.md`) |
| `node tools/people-test.mjs` | the owner's tabs of the back office that hold personal data (People, E-mails, Sent e-mails), without a browser: every e-mail that was there before its words could be changed, built in 10,668 ways, still says byte for byte what it said then, and those that came after (the Game Pass stopped, a sky village bought) say what they are to say in each of their cases; a sentence typed changes that sentence and nothing else; what is typed is never markup; a broken placeholder breaks no message; the door every message leaves by (a kind switched off, the two that are always sent, the list of what left: two hundred lines, no address but the owner's); the accounts read a few hundred at a time; the list of the year (in records of a hundred lines, month by month; pages of fifty; by kind, by what became of it, by the name of an account; this month and the twelve before it, no more; never an address; begun once from the list of what left); and, on the Node server, the list, its filters, its pages, the table for a spreadsheet, the e-mails of the year — for the owner and nobody else (45 checks) |
| `node tools/wall-test.mjs` | the wall of the companions, without a browser (`layout/plaquewall.js`): its galleries in the cliff, its stair walked with the real collision, its 324 plates and the plaques the server sells for them — while its switch is on; off, nothing of it is there |
| `node tools/peek-test.mjs` | the form of a sponsor that fills itself from the sponsor's site (`server/peek.js`), without a browser and without the web — stand-in sites are handed to the server in place of `fetch`: the three things found on a typical page, on a page that only has a title, icons named by relative addresses, a site that sends elsewhere (three times, not four, never somewhere the server will not go), every address that is refused before anything is fetched, a page too big, a site too slow, markup in what a page says, what goes with a request and what comes back, pages and icons made to keep the server busy (read in milliseconds, each with its bound), how often one may ask (32 checks) |
| `node tools/links-test.mjs` | the rules of a sponsor's link (`server/links.js`), without a browser and without the web: the form of a link (a site, an X @handle), what is taken off it (what follows a `?`), what is refused by its name — chats and invites, adult content, gambling — and what only looks like it and is not, a shortener followed through stand-in sites (a relative address, a chain, never further than five times, never to a private address, not for long) and replaced by where it leads, and the shop's own word on each (the holder held to the lists, the administrator to the form of a link) |
| `node tools/offers-test.mjs` | the six cards of the Game Pass and the six of an account, without a browser: when each is due (those of an account between those of the Game Pass), that who comes back after a while gets the last one that is due and not the others, that each says something of its own and fits its card; the cards that sell a place to a sponsor (one for each kind: six tiles in capitals, short enough; LIFETIME for what is bought for good, never for the auction of a panel, which says it refunds in full; the backlink and, in the small print, the link marked "sponsored", no ranking promised; a sky village: fifty, the map, a place for a team, private if one likes); the offer of the Jetpack (its own words, its figures, its price, once in five minutes) (the cards in the running game: `npm run test:shop`, `npm run test:walk`) (16 checks) |
| `node tools/waves-test.mjs`, `node tools/lava-test.mjs`, `node tools/hive-test.mjs`, `node tools/flip-test.mjs`, `node tools/spiral-test.mjs`, `node tools/cars-test.mjs`, `node tools/golf-test.mjs`, `node tools/tunes-test.mjs`, `node tools/play-test.mjs` | the checks of the seven games with a gate — the rules of each (its bot plays it; the line of its board is held against `server/scores.js`), their music, and the seven played in the running game, in a browser, each switched on the way the game does it (see `lab/GAMES.md`) |
| `node tools/stones-test.mjs` | the stepping stones to the volcano, in the real game (a headless browser, the game's own controller): as delivered the wicket at the far end of the pier is shut — its rails hold — and nothing of them is there; switched on without the volcano, nothing either; with it, the wicket is open and one goes down the stair and from stone to stone to the shelf at the foot of the cone with dry feet — at a walk, slowly, at a run, never a jump —; a step to the side is the sea; the game is offered on the shelf and one is put back there (under the arch of the pier: on the pier); who swims climbs out on a stone, on the shelf, on the low landing; the rails of the stair hold; nobody walks or swims into the cone. It keeps `tools/preview/stones-from-the-pier.png` and `stones-from-the-sea.png` (17 checks) |
| `node tools/fish-test.mjs` | fishing. First its rules, without a browser (`--rules`: those alone): fifty fish and animals and more, each with a name of its own and a model that is there; what bites in each water and how often, the rare ones more with each better rod; thirty thousand casts — everything gets caught, in its waters, within its sizes, one in forty or so golden; the float goes under after a few seconds, a nibble first one time in three; lengths and weights as one says them; the fight — a bot lands all it hooks, slow hands land the common ones and lose some of the rare, a hand that never holds or always does lands next to nothing. Then in the real game (a headless browser, the game's own controller): nothing of it as delivered; switched on, a line is cast from the pier, the beach, the banks of every pond and of the acid — not on dry land, not with one's back to the water, not from the water —; a cast played by the bot lands its catch, which is on its card, in the book and held up over the robot, the rod in its hand; a catch is there to be looked at (a key pressed at once does not put it away, a second and a half later one press casts again, left alone it is held up nine seconds), and what to do is said in the middle of the picture at every step (wait, not yet, NOW, hold to reel in — then the card, and how to cast again); a strike on a twitch loses it, a bite left alone gets away, a fight never held is lost; walking away leaves nothing behind; every one of the seventy-five models can be read and held up, and the five rods; the book lists them all. It keeps `tools/preview/fish-catch.png`, `fish-fight.png` and `fish-book.png` (26 checks) |
| `node tools/fish-two-test.mjs` | what the others see of somebody who fishes, with two browsers in one room of the game as built, on the game's own server (`--shots=<folder>`: a picture of what the second one sees): switched on by the owner, both have it at once; Alice casts from the end of the pier and a bot holds her line — Bob sees her rod in her hand, her float on the sea where she threw it, the fight, then what she landed, its model held up over her head, and is told of it when it is worth telling; what she tells is a few numbers twice a second or so; she walks away, and nothing of it is left on Bob's page; she casts again, her page goes without a word, and nothing is left either (12 checks) |
| `node tools/arena-test.mjs` | the arena, without a browser: a round as several pages know it (alone one waits; with two, thirty seconds, three once both are ready; the round; the last one standing; the next round; who keeps the time, and who carries on when it leaves — with a word or without; five at the most; a round that lasts too long), what travels there and back, what the RPG's numbers become between heroes (and that the RPG's own are untouched), the floor of the ring as a ground the rules walk; then two pages' worth of the RPG's rules fighting each other: a dart strikes and is taken from the shield first; every power of every class does something to another hero; a freeze is short, a blow throws the other, and its page is told; a ghost casts what its page says; rounds between bots that never miss last ten to forty-five seconds; machines to spar with; the cover of the ring — told by the clock, the same list on every page, each thing rising and sinking smoothly, always on the floor; its shapes (a stone, a trunk, a mound one walks over); to the rules it is ground: nobody is seen through it, and no dart passes it, thrown from a hundred places; who is put in the ring is put clear of it; the champions of the fair, played as the page plays them (the same bouts at every run: what the rules draw from is seeded): five, each of a class of its own and more skilled than the one before; a ladder — against the same fighter of middling skill, of each class, six bouts each, the first never wins, each one after it does better, the last wins more often than not —; a bout lasts half a minute or so; nobody leaves the floor of the ring or stays in a stone; a caster keeps its distance, a blade comes close; it shoots at what it sees, and each cast is told with where it stood; frozen it stands; thrown, no further than the wall; the first of them are taken apart sooner and strike softly; a charge carries it (49 checks) |
| `node tools/arena-two-test.mjs` | the arena with two browsers in one room of the game as built, on the game's own server (`--shots=<folder>`: pictures): nothing of it as delivered, nothing of the RPG fetched; switched on, the ring stands in every browser — and still nothing of the RPG; Alice walks in under the arch (the RPG's files are fetched then, in her browser only); alone, her panel offers the first champion of the fair and none of those after it: it steps into the ring, comes for her and strikes, she strikes back (her page shows what it has left; Bob's page knows no champion), it falls — the next one is offered, and the browser remembers —; the next one is called and given up with the action key; she spars with machines while Bob, on the gallery, is shown her powers; Bob walks in: thirty seconds are counted; she changes class and powers with the mouse and his page knows; what stands on the floor of the ring is the same in both browsers (then the ring is kept bare for the fight, `arena.bare`: whether a dart gets through must not depend on the minute the checks are run at); both ready, the round begins three seconds later; her darts take his shield on his page, her ice stops him where he stands, his fireball reaches her; she takes him down — he stands again on the gallery, out of the round, she has won it and is back in the lobby; she calls a champion, Bob walks in: it goes at once; never more in a second than the relay takes from one visitor (24 checks) |
| `node tools/galleons-test.mjs` | the galleons, without a browser: how a ship answers its sails and its rudder (more sail, more way; it answers its rudder better the faster it goes), what stops it and how it gets off; a broadside — six balls across the keel, the same on every page for the same number —, where they fall (thirty-odd metres laid low, a hundred and forty laid high: where the marks say), what they strike (a ship abeam where the marks are; none further off, to one side, or under a high shot) and never the hull they leave; how many broadsides a hull takes; the fleet's round of the open sea — smooth, closed, never crossing itself —; their sea, east of the bay (the round is inside it, a hull and all; the pier, the island and the volcano a long way west of where it begins); how large that sea is — a hundred metres beyond the edge of the map, all of it within the relay's reach from the boards —; its five reefs (inside it, clear of the anchorage, of the ways out of it and of the round; a hull is stopped by one and sails round; a broadside that strikes a ship in the open ends in the rock of the reef she lies behind); the anchorage (four in a line far from the pier, clear of each other and of the round, a hundred metres of sea ahead of each) and its boards on the pier (by the rail of the far end, a few steps apart, turned to who walks up); the ship herself, from her plan (`plan.js`): as long and as wide as the rules have her, each muzzle where its ball leaves; her four decks and the three pairs of stairs; a walk from the wheel to the bow and back to the stern rail; the rail at the edge of a deck, the jump over it, her sides that nobody passes (six thousand turns at random); what stands on deck and is walked round; the way up the main mast, to the top and to the nest; what travels, there and back — the ship's word, and where her captain is on board (27 checks) |
| `node tools/galleons-two-test.mjs` | the galleons with two browsers in one room of the game as built, on the game's own server (`--shots=<folder>`: pictures): no ship as delivered; switched on, four lie at anchor out at sea and two sail a round of it in the same place on both pages, with water under every hull all along that round in the world as it is — and everywhere in the hundred metres of their sea that lie beyond the edge of the map, but on the reefs; Alice takes the helm at her board on the pier and is aboard at once, two hundred metres out — Bob, who stayed on the pier, sees the ship taken and sail (the relay hands a great ship's word on that far), and is told at her board that she is at sea —, she sets sail with `W`, steers with `D`; Bob takes another; she lays her guns on him — six marks where he lies — and fires: the balls fly on both pages, his hull gives way on his own, she is told; broadside after broadside he goes down and is back on the pier, and the sinking is hers; she lies beside the way of the fleet — wherever the clock has put it — and fires on a ship of it, whose hull gives way on both pages and which fires back; she leaves her ship, which lies at anchor again on both pages, and stands on the pier before her board; the relay hands on every word; and she is not only at the helm: she leaves the wheel — the ship sails on —, walks down to the waist and up on the forecastle with `W`, climbs the shrouds of the main mast to the top and to the nest, comes down with `S` and takes the wheel again — Bob's page has her robot where she is on board each time (16 checks) |
| `node tools/cross-test.mjs` | Look Both Ways. Without a browser: the causeway stands far from the island and its arch on the west meadow; a course is the same for everybody who leaves with one start; lanes come in bands of one kind, never the same kind twice running, each followed by a strip that is never a wall; every lane can be crossed (a gap between the wrecks, a quiet time between the trains, pontoons close enough); a hop is a row or a column and takes its time; nobody passes the line before the start; a wreck, a train, the water and the open sea end a run, scrap only stops one; a pontoon and a belt carry one along; a spare battery sets one back on the last strip, once, and the sweeper takes none; whoever stands still is swept; a player that looks both ways goes far, the same on every device; the line of its board |
| `node tools/herd-test.mjs` | The Rusty Herd. Without a browser: the canyon stands far from the island and its arch on the west meadow; a canyon is the same for everybody who leaves with one start; it winds gently, narrows and opens, and every rock leaves room to pass; the herd starts with an ox under its rider, has six kinds of beasts — a great many, which keep apart side by side — and goes faster for two minutes; a beast nobody rides keeps inside the walls and round the rocks; a beast steers as its kind does, a wall slows it, a rock ends the run — but for a mammoth —; a beast that has had enough bucks, then throws its rider; a leap lands on a back within reach, or under the herd — the back one is heading for is known before one leaps —, and goes further from the back of a hare; a beast of a sort one has not tamed is tamed by staying on it, joins the stable, and a sort one has bears one longer; twelve sorts, a gilded one of each kind, rare and the same for everybody; a rider that knows the herd goes far, the same on every device; the line of its board. Twenty-eight checks |
| `node tools/tree-test.mjs` | Up the Tall Tree. Without a browser: the tree stands on an islet far from the island and its arch on the west meadow; a tree is the same for everybody who leaves with one start; two ways go up it, each begun by a giraffe whose head comes down within a jump of the sand; every perch is within a jump of the one before, the last of a stretch within a jump of the shelf over it; the five kinds of helpers are there, and bees; a jump held is higher than a jump tapped, a perch is landed on from above and passed through from below; a toucan carries, a sloth lifts, a snake is a step only while it is stretched out, a monkey throws one up, a bee stings; a fall stops on the shelf below; nobody leaves the ground before the start; a climber that knows the tree reaches the nest of every tree, the same on every device; the line of its board |
| `node tools/high-test.mjs` | Higher Ground. Without a browser: its terrace stands in the valley, on nearly level ground inside the loop of the quads' track and clear of it, its arch at its south edge; the board is twenty-one squares; two or three play, two builders each, set out alike; a step is never more than one storey up, never onto a builder or a lid, any way down; a storey goes on a square beside where one stands, a lid on a third storey; stepping up onto a third storey wins; the spring takes one two storeys up, once; whoever has no turn is out, the last one in wins; what another page says is played only if it is a turn; the robot takes a step that wins, stops another's when it can, beats a player who plays at random, plays the same on every page, and quickly; three robots finish a game; the line of its board; what a page tells of its table says the whole board to who only watches, in six numbers the relay carries, and what is no board is not taken for one; the squares somebody else could win on; the game the board plays by itself — the same for everybody, no two alike. Thirty-two checks |
| `node tools/paint-test.mjs` | Wet Paint. Without a browser: a match every three minutes on the shared clock, two teams then three; the field on a meadow of the valley — a slope a robot runs up — and its arch just outside its rope; what stands on it is of the oasis (trees, bushes, overturned quads, sheets of iron, drums, crates, tyres, a container), always the same, six parts alike round the middle; a robot's width between any two pieces; one walks, stops at cover and at the rope; a ball flies in a slight arc and ends on the grass — where a hill rises to meet it —, on cover, on a robot where it stands; the low pieces stop the low balls only and hide nobody; the way to fire allows for the fall; the bots walk the same on every page, round what stands in their way, and come round; they fight each other by the clock, alike on every page; bots make up a team; the player that plays by itself paints some; the line of its board. Twenty-seven checks |
| `node tools/empire-table-test.mjs` | Robot Empire played by several (`table.js`). Without a browser: several tables — one a page — talk through a line that delays, loses and repeats, each played by a player of its own: an order goes into two numbers and comes back; the orders of a season travel three a message and arrive whole; three players and four empires of the game, each giving its orders at the same time as the others, end years of one conquest with the same world — on a line that loses one message in six too, with clocks that differ, where what is missing is told again —; nobody who says OK in time has a season taken; somebody who does not come has the season played by the game on every page alike, and after two the empire with it; a page that sleeps through a season wakes into the same world; somebody who leaves is replaced at once; nothing is said late; alone, nothing is timed; two worlds that have come apart know it. Twenty-six checks |
| `node tools/games-two-test.mjs [id …]` | five games played by two — Look Both Ways, The Rusty Herd, Up the Tall Tree, Higher Ground, Wet Paint (`cross herd tree high paint`; all when none is named) — with two browsers in one room of the game as built, on the game's own server (`--shots=<folder>`), each played by its own player on both pages: in the three races they leave with the same start, each page counts the other in its run and sees the other's robot where the other's page has it; at the board game they sit at one table and the turns one page makes are played by the other, to the end — the same board, the same winner, no robot standing in; in the yard they are in one match, in two teams: the balls of one fly on the other's page, a bot one paints is out on both, and who is painted is counted by who fired |
| `node tools/empire-test.mjs` | Robot Empire. Without a browser: the map's file is what its tool writes, from outlines whose licence lies beside them; 130 lands in seven regions, the seven capitals; neighbours both ways, the ranges of the world shut the borders they run along and wall no land in; every name and every city inside its land; the map is the world (a place of the globe falls in the land one expects); its arch and its table on ground one may walk; money, the seven empires, orders refused in words, marches, a season played by all at once (orders that wait in one's view, robots home before the attack, columns that meet on a border, the stronger first at a land, several lands that fight as one), battles as their forecast says, ground, forts and winter, galleons, the first year, spies, the end; empires that play by themselves, the same on every page; a conquest kept and read again; two pages at one table through a line that loses and delays; its board; the mountains on the borders they shut, each under its name; a flag for each empire. money is spent in spring and at no other time, a militia is bought over at its price, the three levels pay the empires of the game as they say. Fifty-five checks, a minute |
| `node tools/empire-two-test.mjs` | Robot Empire with two browsers in one room of the game as built, on the game's own server (`--shots=<folder>`: what each sees), everything clicked as a visitor does: a table opened, joined — the empire taken says by whom —, begun; the same world on both pages, a season asked of both at once and timed alike, robots raised and an attack ordered on one page — in its view alone, an arrow on its map, unknown to the other —, OK said by one who then waits, then by the other: the season played on both pages, the same; one leaves, the other is told and nothing is timed any more. Twenty-one checks, two minutes |
| `node tools/empire-make.mjs` | **writes a tracked file**: the map of Robot Empire (`src/world/zones/games/empire/map.js`), from the outlines of `tools/geo/` and its own tables — the same file each time; `--check` writes nothing and says whether the file is what it would write, `--dry` lists the lands and their neighbours, `--picture=some.png` paints what it made |
| `node tools/dash-test.mjs` | The Dash. Without a browser: ten courses, each with ten marks twenty-five metres apart — two hundred and fifty metres from mark to mark —; no two that follow each other start near each other; which course is on by the clock everybody shares (ten minutes each, round again after a hundred); a run — the marks in their turn, the last one stops the clock —, and what does not count (a mark before its turn, from too high, from too far; a run that lasts too long); the shortest way through each course, which no point can be moved to shorten; what the server's board believes (nothing under what the shortest course takes at a run), the switch off as delivered, its note in the back office. Then in the running game (a headless browser): off, nothing of it is in the world or asked for; on, the arch where the course of the moment starts, the star of the map with it, the butler's words, the board on the plaza; each course in turn — its arch, every start and every mark on dry ground with nothing standing on it —; the game's own walker, in a time of its own, is offered each run, runs the ten courses from mark to mark (29.7 to 33.4 s: never under the shortest way) and is given its time, which goes to the board; a quad, a leap, a run too long, giving up end a run with nothing on the board; the course that changes during a run; a run among the games that are on, its note asked once (27 checks) |
| `node tools/extras-once-test.mjs` | how the extras are switched on (`loadExtras`, src/extras/index.js), without a browser. The game hears its switches more than once as a page opens — when it starts, and again when the relay is reached — and whenever the owner changes one, and each time asks for the extras that are on: asked twice at once, three times, six times in a row, at any moment of the fetching and the building, each extra is built once, in the order of the list; one more switched on meanwhile is built too, once; their files are all asked for before the first of them is built, each once; one that cannot be fetched or built leaves the others alone and is tried again the next time; one that gives nothing back is known to be built; and the game asks for every extra there is, each with its switch |
| `node tools/all-extras-test.mjs` | every extra at once, in the running game (a headless browser): all of them are asked for the way a page asks — three times, the second and the third while the first is still fetching and building —, each is built, and none twice (one fleet, one ring, one fishing, one causeway in the world; one button to dive for a swimmer in the deep water); what two of them cut into the one terrain is all there (the mouth of the hidden bar, the court of The Sanctuary); the player is carried to the places where the extras crowd, and the game runs there; nothing complains |
| `node tools/arrival-test.mjs` | the arrival (`src/app/Arrival.js`, the switch `arrival`). Without a browser, its way picture after picture: it begins where the film's opening has its widest view, ends on the camera of the walk, never jumps (no picture more than twenty metres from the one before, nor turned more than six degrees), comes nearer the robot all the way, keeps over the ground, goes round by a quarter of a turn to a turn and a quarter wherever the robot looks, bends without a jump when the visitor turns the camera, passes over the leaves of trees put where the bare way would go through their crowns, is shorter for who has been here, and is over at once when cut short. Then the game as built, on its own server: as delivered the camera goes straight to the robot's back; switched on as the owner does, a newcomer sees the whole oasis first, the interface steps aside but for the line that says how to skip, and the camera comes down behind the robot; who has been here gets the shorter one, and a key cuts it short, and the camera eases home from where it was (14 checks; `--no-browser`: the first nine) |
| `node tools/door-test.mjs` | the door (`door`, src/main.js), in the running game (a headless browser): the server's first answer switches seven extras on and the test holds their files back on the way. Somebody who has been here stays behind the loading screen, which says what it waits for, and the engine leaves the sharpness alone meanwhile; the files let go, the screen leaves with every one of those extras built, every material of the world given its program, the pictures of what is in sight on the graphics card. A newcomer has the card meanwhile: its button, pressed before the fair is ready, waits and says so. Files that never come keep nobody outside: the door opens by itself, and they are built when they arrive. Nothing in it measures how fast the machine is (the files are held and let go by the test; `?door=seconds` sets the time the door waits at most — heard by a development page or a build for the tools only) |
| `npm run test:load` | a crowd at the door, with the real rules: 600 connections arrive in twenty seconds and walk (everybody gets in, rooms of about fifty, the lists say what is true, a state reaches the neighbours in time), 230 more follow one link (that room holds 200, never one more; the relay refuses whoever comes without asking; the owner still gets in), then most leave (the rooms that have emptied are offered a livelier one, nobody is moved or cut off) — 11 checks; `-- --cloudflare` plays it against the real Worker in the local Workers runtime, `-- --visitors=400` changes the crowd |
| `npm run sim:rooms` | a whole day at the door, simulated with the real rules: the size of every room through the day as a picture (`tools/preview/rooms-<scenario>.png`), next to what the old door did; `-- --peak=800`, `-- --rules=open:40,start:15,low:6` try other days and other numbers |
| `node tools/abuse-test.mjs` | what keeps a script from writing without end, or from mailing strangers, without a browser (`route()` over a store in memory, the clock moved by hand): a refusal uses up nothing and the limiter's memory has a ceiling; a class of thirty behind one address makes its accounts and signs in, a sign-in with Google counts once; an address is one account's however it is written; wrong passwords fade and never close an account to its codes; three welcomes, links and codes a day to one mailbox (an HMAC of it is kept), the fourth not sent and the last one still good, what is paid for always sent, the owner told once a day past 500; the figures take only the names the game sends, clean what was kept before, keep a school of sixty and stop a script; the first view of `GET /api/shop` written as often as a school needs; the owner's key not guessed (21 checks) |
| `node tools/sales-test.mjs` | the list of the sales and their refunds, without a browser, against a stand-in for Stripe (`tools/lib/stripe.mjs`): 88 checks — a line for each thing paid (said twice: one line), the search (an address only Stripe knows is asked of Stripe, and kept nowhere), fifty lines at a time, one record a sale; what Stripe remembers of the past, read a page at a time, pressed twice, cut in the middle; a full refund of each kind of thing and what it takes back (a hat of a browser, of an account — worn —, paid twice, kept; the Game Pass, kept or not; a room by the month and for good; a place by the month, for good, a plaque, a bid; a place sold again since); a part, another part, the rest; more than what is left; a payment that has an invoice; what Stripe refuses (too old, no balance, a dispute, out of reach, silent at the very moment) and that nothing changes then; the same click twice at once, said again later, two pages at once, Stripe's own word come first; a visitor and a named administrator refused everywhere; a refund made in Stripe, a dispute opened, lost, won; test payments left out once the shop sells for real; Stripe's newer invoices; the backdrop and a village bought for good, said so on their lines, and given back; a sky village bought private (its gate shut at once, its holder alone going in) or open, its buyer told once — Stripe's word, then the return — at the address given to Stripe, and nothing when that kind is switched off |
| `npm run test:shop` | the shop in the real game, on the Node server with test keys and a stand-in for Stripe: a hat bought and worn, the panel of a game sponsored, filled in (with a logo) and approved by the administrator, the stand of the gondolas (one held by the month since before, one bought for good — $199, once, no subscription —; the administrator offered to pay as well as to fill one in), a beach hut (offered on the sand by the hut, for good, its panel on the roof, its card in the Trading Post), a plaque for a companion (bought at a bare plate, engraved with a picture, approved), an account made and signed in to on its card, the payment form inside the game (and Stripe's page when it cannot be shown); and a newcomer: the padlocks of the welcome card and the free day of the jetpack, the Game Pass bought as a subscription, what it lends (black, the largest size, a hat that was never bought), its quad (K, `/quad` in the chat, the button in the emotes — none once the pass has ended, and none in the first moment of a visit, before the server has said what is theirs), stopped (its card says until when), its end and the end of the free day; the cards of the Game Pass and of an account, come by themselves at their times; the window of the Trading Post; and a room of one's own: its card and its payment, for good, its settings from a form, its password asked for at the door, a score on its board and on the world's, a visitor put out, one held by the month since before asleep when it ends and woken for good; the five sponsors of a big attraction; the card that sells each place before its form (the panel of a game at its board and from the Trading Post, a gondola, a beach hut); the light jetpack out of breath, whose offer of the Jetpack opens its payment at once (46 checks) |
| `node tools/village-test.mjs` | the private sky villages in the real game, on the Node server with a stand-in for Stripe and the sky open: buying a village asks who may come (*Anyone*, *Password only*: the password typed twice, a typo caught; the payment page told only that it is private); back from it, the village is private — its sign locked, its buyer told once by e-mail and in the chat, the password in no store, no address, nothing the page keeps —; its holder goes in without one; a visitor carried onto it in the room of the fair sees nobody and is put back in the valley; the window of the villages shows its lock, *Go there* asks the password (a wrong one refused), the right one opens it and both see each other inside; back through its ring, the room of the fair again; his pass lets him in again without the password, and sent *To the common rooms* by the administrator he is back in the valley, once — not through its gate again and again; its holder opens it to anybody from *Set up your village* (9 checks; pictures in `tools/preview/village/`) |
| `node tools/regulars-test.mjs` | the regulars — the robots the fair runs itself. First their rules, without a browser, over ten days from a day set once (`--rules`: those alone): how many as delivered (few before dawn, the most of an evening, between the owner's two numbers but for a few), two numbers set alike hold the count, a visitor more is one of them fewer, nobody comes or goes in the middle of a chapter; names as visitors write theirs, which the game takes, no two alike at once, there for a few days and then not; some people come back, for a few days; one in ten wears something paid for; what they score (a few lines a day on each board, within its bounds, never within a tenth of its best bot, each under the name of somebody who was there; six of a list at the most; a guest name on the list of the day only; a name a visitor has on a list is the visitor's; the same in every page); the owner's two numbers are whole, 0 to 120, and all of it is off as delivered. Then in the real game, on the Node server, with a visitor and then the administrator beside her: none as delivered; the owner's switch brings those the rule says for that minute, under its names and in what it has them wear; each is somewhere one can be (the ground, a deck, a seat, deep water, a car of the wheel, a quad on its track, the stage of the theatre, the stones of the climb, the tower and its pool) and nobody is thrown from one place to another; most move; no two on the same seat, none in the middle of a counter (a visitor's place); the world offers them everything they are said to do and see (the temple, the secret cove, the golden statue…) and between them they do it; two of them do not go the same way between the same two places, and a way asked of the map in one go does not spoil the one being found a little at a time; a chapter is not the last one again, and ends where the next begins; with the two numbers as delivered the count follows the hour (the clock moved to a morning before dawn, that evening, five days on: other names); a visitor is told nothing, the administrator is (badge, *Who is here*, the pill) and may hide them from the list and the maps; two visitors see the same ones at the same places, one of them fewer for each visitor; the server's room holds the two visitors alone; a wave is waved back; a seat a visitor is on is left to the visitor, and taken once it is free; one of them to a seat of the wheel, never a visitor's; they are all in the room at once — the head count is said in one go, it does not climb as each is worked out and shown —, also when the tab is looked at again after a quarter of an hour; a device that draws the game light draws fewer of them (half on Light, two in five on a telephone), the same head count and the same ones at the same places; as delivered nobody follows anybody, and with the owner's switch one of them — one — follows a visitor to the booth she plays at, from where it stands, plays beside her and goes back to its round, not again for eight minutes (another page reads what she is at from how she stands; to the quads: the laps of a race — whichever of the five places on the line is its own); with the owner's switch the boards show what they scored — what the rule gives for that minute, none of it the server's — and no longer once it is off; told to, they climb, dive and fly; none in a room by address; the switch off, gone at once; the map they find their ways on is read from the file made ahead of time and is, cell for cell, the one made from nothing in the same world — as delivered, with a dozen extras and the wall of the companions switched on while the game runs, and in a world built with the sky open (61 checks) |
| `node tools/sponsors-page-test.mjs` | the public page of the sponsors in a real browser (the Node server alone: no build, no 3D): what each sponsor has put in, the most generous first; a link opened from the page counted on its place — left button, middle button, keyboard —, once in ten minutes for the same visitor, and still a direct link; the page's own script let through by its hash and one slipped in stopped; a phone; the preview with imaginary sponsors counts nothing. Pictures in `tools/preview/sponsors-page*.png` |
| `node tools/sponsors-switch-test.mjs` | the owner's switch `sponsors` in the real game, on the Node server with a stand-in for Stripe: on, the fair shows and sells its sponsors' places as before; switched off, a page that is open paints every panel plain without a refresh, offers nothing at the boards, the Trading Post, the wall of thanks and the stand of the wheel, and the server sells no sponsor's place, has no page `/sponsors`, leaves it out of the sitemap and of the questions and answers — a plaque for a companion is still sold —; switched on again, everything is back; pictures in `tools/preview/sponsors-switch-*.png` |
| `node tools/crowd-test.mjs` | the preview of a fair gone viral (`?crowd=100`) in the real game, on the Node server with a stand-in for Stripe: a visitor whose address asks for it sees the fair as it is and is told the preview is the administrator's; the administrator sees a hundred imaginary sponsors on every place (24 gondolas, 26 huts, 49 villages, the wall of thanks on four faces), the banner and its way out; nothing can be bought, filled in, approved or counted meanwhile, and no payment page is asked of Stripe; a sponsor's site opens no tab; the windows and the lists are full, their logos drawn in the browser; the shop asked again keeps them and nothing reaches the server; the same address without `?crowd` is the fair as it is; `/sponsors?preview=100` shows the same hundred, says it is a preview, is `noindex`, links nowhere real and fits a phone. Pictures in `tools/preview/crowd-*.png` |
| `node tools/weather-test.mjs` | *The weather where you are* in the real game, on the Node server beside a stand-in for MET Norway (heavy rain, a west wind, for a made-up place): as delivered the settings offer nothing and a visitor's page fetches nothing of the weather — neither its code, which is a file of its own in the build and in nothing everybody downloads, nor the server's answer; the administrator is offered it before it is released; no weather to be had is said in plain words (with what went wrong, for the administrator) and the fair keeps its afternoon; switched on, the code comes then, the server is asked (with the administrator's key while it is not released) and asks MET once, for the place rounded to a tenth of a degree, saying who asks — and it rains in the valley, and is heard, for who asked alone; told to, noon under a clear sky is the fair's own afternoon nearly, sunset is low and warm and from the west, the night dark with its stars and lit by the moon when it is up, snow falls in flakes and whitens the far ground, a storm strikes and bends the trees, fog fills the valley; switched off, the afternoon comes back by itself exactly as it was — light, haze, sky, wind, ground, water — and nothing is left in the scene; released, it is a thing of the Game Pass (things are sold on the test's server): every visitor is shown the setting, marked *Game Pass* for who does not hold the pass, its switch off; pressed without the pass, the pass is shown — a card of its own, the weather among what it gives, no longer "coming" — and nothing is fetched, nor would the server answer that browser; the pass given, the setting is hers: switched on, the server answers her browser, without a key; it remembers at the next visit (and counts in Fahrenheit where they do); the owner's switch off takes it back at once (25 checks; screenshots in `tools/preview/weather/`) |
| `npm run test:rpg` | the RPG (`docs/rpg/HANDOFF.md`): its rules without a browser (`tools/rpg-sim-test.mjs`: 230 checks in a few seconds — the ground, the lands made from their seeds, their places, the camps, every kind of power, every way a machine fights, loot, classes and their builds, the Guardian, the same seed giving the same fight), then the game with the RPG laid over it in a real browser (`tools/rpg-test.mjs`: the page of `/rpg` is the fair's own, a visitor fetches nothing of the RPG, the two switches open it live, then the fight with the real mouse and keys) |
| `node tools/rpg-balance.mjs` | how hard the RPG is, in figures: a scripted player goes through camps and the Guardian with each class (`--runs=72` for steadier figures; `--slots=5`: without the sixth power) |
| `node tools/rpg-look.mjs` | pictures of every power of the RPG, slowed down, of every icon, and of every family of machines (`tools/preview/rpg-look/`; `--only=meteor,icons` for a few; `--only=machines --fams=ripper` for a family) |
| `npm run test:smoke` | drives the real site: welcome screen, walking, free camera, settings, large map (and its stars), who comes back going straight in, the two cards that make an offer, the emotes and the pictures of their animals, the story of the opening told once (`-- --mobile` for the touch layout) |
| `npm run test:audio` | Listens to the sound engine without ears: in headless Chromium it renders a dozen listener scenarios (beach, cliffs, pier, woods, mill, waterfall, cave, sky village, the climb…) and every one-shot effect through an offline audio context, measures level, spectrum, how the loudness moves and how tonal it is, fails on silence or clipping, and times `update()` (about 0.01 ms a frame) |
| `npm run test:walk` | 70 checks in the real game (each of the twelve games a bot plays there is then played again by the server's referee, from what the page wrote down, and must end with the very same score): what a newcomer sees first (the banner, the rules, the story on its board, the easel of life advice; the boards of what is new out of that first look — taken away and put back), who hears the chat (it opens on Nearby, says so, and is told how to reach everybody), the wooden signposts (beside the paths, each plank pointing the way of what it names), the Trading Post and its window of photographs, pier and railing, footbridge, garden steps, mountains, swimming, a flight of the stairway, the temple (gate, lookout wall, steps of the hall), the terraces above the falls and the high clearing above them, the leap from the lowest (a swan dive into the deep pool, and out again on foot), the swim to the secret cove, the swim along the northern cliffs to what the fall into the sea hides, the swim on to the golden cove (the shark stays away; out of the sea on the beach; the stair up to the golden dog; the plaques round its plinth, painted for who climbs up there), the fifty sky villages (prices, places to sit, the board of one for hire, the one dressed as a demonstration), the Sky Gate, its window of the villages (a card each: price, height, visits, the way there) and a sky village, the island (wall, walkway and rope, boulder), beanbag and laptop, hammock, sitting down on the ground, the two jetpacks (which is on; the light one's fifteen seconds; the real one about 12 m up, over three times as high, as its offer says), the somersault of a press that lights nothing (once round, the jump unchanged; none when a jetpack lights), what is offered for money (the shop opened in the page: a beach hut's card on the sand, its button to the form, the card on a phone; the panel of a game, an auction, "Not now"; a sky village bought from the window of the villages; the Lite out of breath: a somersault and the gauge of its breath, then the offer of the Jetpack — its gold button opens the payment, not again within five minutes, never over a window, never to who has it, never while nothing is sold), big wheel, a cave and its walls, through the waterfall into the grotto, chat, an animal emote, the Sky Stones (a bot makes every jump; clock; board), the four booths of the pier head and the six of the walk (a bot plays each through the pointer, as a visitor would: baskets shot where the hoop is going to be, a tower stacked, a sequence of lamps remembered, fish brought up, alarms answered in a fifth of a second, a cup followed; boards), the arcade cabinet (a bot runs three hundred metres; then a finger: the top of its picture jumps, the bottom ducks, the cross of its frame walks away), the keys of every game (said when it opens, there for the asking, gone when it closes), the quad race (asked for in the paddock, it leaves with the next named start; a bot drives three laps flat out — it never lifts, never leaves the track, never drops under 18 m/s — through the chicanes, and flies off the ramp), the flying theatre (a bot flaps through nine pairs of columns), the acid pond, the shark, change of tier |
| `npm run test:duo` | 33 checks with two visitors on the production server: they must see each other move, wave, summon an animal and raise the mushroom cloud of light, chat (to everyone first, then nearby) and sit down; the administrator's badge worn and taken off; the rooms (a room that fills, the offer of a livelier one, the list, a link); the largest size and a party hat, sitting on the ground, a bouquet given from hand to hand; the administrator's key in the address, the administrator seeing the game as a visitor does (`-- --cloudflare` for the Cloudflare version) |
| `npm run bench` | benchmark tour for each tier (`-- --mobile` for the phone profile) |
| `npm run profile` | cost of each system (script, draw calls, triangles) at seven viewpoints |
| `npm run shots -- name=x,y,z,heading,pitch` | screenshots from a viewpoint |
| `node tools/docs.mjs` | renders the screenshots of this page again |
| `node tools/make-icons.mjs` | renders the bitmap icons of the site from `public/favicon.svg` |

From `test:smoke` on, they drive Chromium with Playwright, which is not installed by default:

```bash
npm install --no-save playwright
```

```bash
npx playwright install chromium
```

## Known limits

Likeness to the place

- **Relief**: it comes from an open terrain model of about 25 to 30 m resolution, not from a survey at one
  metre (the finer source could not be reached from the working environment). The valley floor around the
  mill follows that data; banks, terraces and channels are drawn by hand on top.
- **The surroundings are invented**, as asked: the mountains, the cove, the beach, the pier and the big wheel
  do not exist, and the estate has been set lower than it really is so that the valley reaches the sea.
- **A likeness, not a copy**: layout, volumes, materials and the big trees follow the photographs and the
  aerial view; exact dimensions of the buildings, the detail of the garden and the position of each tree are
  estimated. Interiors are not modelled.

Performance

- **No frame rate was measured on a real graphics card**, nor on a real phone (see "Measurements"). Phones
  start on Ultra as requested and the game adapts downwards by itself, but how far it has to adapt on a given
  phone is unknown until it is tried there. If a phone struggles, the settings offer the lighter tiers.
- Tested in Chromium only (desktop and a simulated phone screen). Firefox and Safari have not been tried.
- The world is loaded in one go at start-up: about 10 MB on a phone and on the Light and Balanced tiers,
  15.5 MB on High and Ultra on a computer (plus 1 MB of code). Textures are not in a GPU-compressed format. On an
  entry-level phone, loading time and memory may be tight.
- Changing tier reloads the page (at the same spot).

Rendering

- One reflection plane at a time: when two bodies of water at different heights are in view, the second
  one reflects the sky only. No underwater view: the camera stays above the surface.
- No post-processing (bloom, depth of field). The sun is fixed: no weather, no day-night cycle, as planned
  for this version.
- Sea cliffs are the terrain itself, one metre per cell: seen from very close they are smooth and their
  greenery is paint, not plants. Prayer flags and village flags do not move in the wind.
- Some level-of-detail transitions remain visible on nearby trees, mostly on the Light tier and on phones
  (where trees are drawn in full less far).
- Birds are low-polygon models with simple motion (no walking, no take-off).
- No sound.

Game and multiplayer

- The avatar is a free-licence robot, until a made-to-measure character exists. Its sitting pose comes from
  its own animations; lying down and typing are that pose and its idle one tilted and bent by hand, and the
  swimming stroke is its running cycle laid flat with the arms brought round: readable, not refined.
- Collisions are simple (cylinders, boxes, platforms, and corridors for the caves). In a cave the camera
  stays inside the gallery, so it comes close in narrow passages. Nothing stops the head: one can jump up
  through nothing, but a stone of the Sky Stones cannot be entered from the side or from below.
- Caves are lit by colours painted in their walls, not by real lamps: the avatar is simply dimmed inside,
  and casts no shadow there. Their mouths are plain arches of rock. From some angles outside, the edge of the
  cut in the rock face can be seen next to the porch.
- The island and the secret cove are reached by swimming: no boat yet.
- **The Sky Stones**: the course is fixed (the same stones for everyone, every time). A bot proves that
  every jump can be made; whether people find the top as hard as intended — or too hard — is unknown until
  they try. Times are measured by each player's own browser and sent as they are: a cheater can post any
  time the server finds believable — a little worse than the best of the game's own bots goes on the board
  (better waits for the owner). The cheat codes of the game itself disqualify a run; nothing more.
- **The referee** (a great score played again by the server) was only ever tried with Chromium. The rules of
  the games are written to give the same digits in every browser, but no game was played in Safari or in
  Firefox here: if one of them ever disagreed, an honest score would wait in the back office instead of
  going on its board — nobody is told anything, the owner takes it. The same can happen to a game that began
  before a delivery and ended after it, when the delivery changed the rules of that very game (the reason
  then says so). And playing a long game again costs the server a few milliseconds of processor: only scores
  that would be among the ten shown of a list are played again.
- **The boulder, the shark** follow each visitor's own clock: two visitors standing side by side see the
  boulder in the same place only as far as their devices agree on the time (usually within a second).
- **The welcome and the thank-you were never opened in a real mail reader**: they were looked at in a
  browser, at the width of a desk and at that of a phone, and are written the cautious way (tables, inline
  styles, a plain background colour under every gradient) — but Outlook and Gmail each have their habits.
  The first account made with your own address is the test.
- **No e-mail was ever sent for real**: the Node server only writes them to a file, and the three lines
  of the Worker that hand a message to Cloudflare's Email Service were written from its documentation —
  the first code mailed to your own address is the test.
- **The check that a visitor is a person is Cloudflare's, and only where its keys were given** (*Checking that a
  visitor is a person*). Without them a script that goes through many addresses can still make accounts and have
  strangers mailed — each address as often as a school, the limits counted in the notebook's memory (a delivery
  starts them again), and every request reaching the one notebook before it is counted. With them, each account
  made and each message asked for costs one token of Cloudflare's box, good once; but the figures and the scores
  are not behind it, a person paid to tick boxes can still hand tokens out, and when Cloudflare cannot be reached
  the check is let go. **Neither Cloudflare's real box nor its real `siteverify` were ever seen from here**: the
  tests stand in for both (a fake script in the browser, a fake `siteverify` for the servers) — the first account
  you make once the keys are in is the test. A rule of Cloudflare's own in front of the Worker (*Security → WAF →
  Rate limiting rules*) would also stop a flood before it reaches the notebook.
- **The shop was never run against the real Stripe**: its tests use a stand-in that answers like Stripe
  (payment page, signed webhook, forged and stale ones). The first real purchase, with a test key, is yours
  to make — and the form inside the game (step 5 of *The shop*) even more so: its test plays Stripe's
  script with a stand-in, so try it with test keys before giving it the live one. There are no invoices in the game (Stripe's dashboard has them); the only refunds the game makes
  itself are those of the auctions; a subscription is ended on Stripe's page, which the game opens.
- **Sky villages**: all fifty are built and reachable; they carry made-up names until one is bought (or
  `sponsors.js` is edited). A bought village shows its holder's name, line, logo and link on its sign and its
  board; its roofs and flag keep the colours of `sponsors.js` (a buyer's colours are set there by hand), and the
  temple is the same fifty times. They are small dots from the valley. **A private village** keeps out whoever has
  not its password — the server sees to that —, but that its room is the village and nothing more is the page's
  doing: a page that cheats can wander the whole oasis in the room of a village; it is then seen only by the others
  in that room (who had the password too), and it takes a page that cheats — a room of one's own takes $199.
- **The alligator** speaks from a short list of lines until the host is given an API key. With a key, what
  visitors type to him is sent to the model's provider (Anthropic) to get the answer; the game keeps none of
  it. He runs on the cheapest model: the "strange true fact" of an answer will now and then be wrong. That path was written from the official SDK's documentation but **has not been run against the real
  API** (no key was available here): the first conversation with a key is its first test.
- The temple's buildings cannot be entered. On the big wheel one cannot stand up or walk in the car.
- Seats are taken on a first-come basis decided by each client: two people pressing at the same instant can
  end up on the same seat.
- Multiplayer: presence, emotes and chat. The chat is not moderated as it goes (no filter, no report — an
  administrator can put somebody out, keep them out, or mute them in silence, and reads the last fourteen
  days of it in the back office); what was said while one was away is not shown on coming back. 250 visitors per room, more rooms as needed. Not tested with real latency,
  nor with a real crowd.
- Cloudflare: the Cloudflare version is tested in the official runtime locally (protocol, rooms going to
  sleep, leaderboards, two browsers) and deployed by the workflow on every push — but **multiplayer and the
  leaderboard on Cloudflare's real network have not been observed from here**. Cloudflare's own push trigger
  never fired for this repository: deployment relies on the workflow and its Deploy Hook (see "Putting it
  online with Cloudflare").
- The fair itself has one game so far (the Sky Stones); stalls and other games are still to be built.

Privacy

- Nothing in the repository says where the valley is — no place name, no geographic coordinates, no image
  metadata: the world of the game is expressed in a local frame, with relative heights. The relief of the
  valley floor and the map of its trees are nevertheless derived from real data: in theory, someone very
  determined could match them against public data. If that risk matters, the map can be mirrored or warped
  before baking.
- A game may show the real world and name its countries, its cities and its mountains (the owner, 2026-12-22,
  for Robot Empire — whose map is the planet's —: "lift that rule for all future games"): a map of the whole
  world says nothing of where one valley lies. What stands is the line above: nothing ties the valley, or the
  owner, to a place.

## Credits

- [three.js](https://threejs.org) (MIT licence).
- The map of Robot Empire is drawn from the outlines of the countries of [Natural Earth](https://www.naturalearthdata.com)
  (public domain), read as the file `countries-50m.json` of the package *world-atlas* by Mike Bostock (ISC
  licence: `tools/geo/LICENSE-world-atlas`). The lands, their borders inside the large countries, the ranges
  and the cities are the tool's own tables (`tools/empire-make.mjs`).
- Avatar: "RobotExpressive" by Tomás Laulhé, modified by Don McCurdy, public domain (CC0), from the three.js
  examples.
- The corrupted machines of the RPG (`public/assets/rpg/machines/`): "Enemy 2Legs", "Enemy Flying" and "Enemy
  Large", and the same three with a gun, two turrets, a teleporter pad and a health pickup from the *Cyberpunk Game
  Kit*; a wasp and a spider from the *Easy Enemy Pack*; a spiked ball, a saw blade, a spiked block and a hazard
  cylinder from the *Platformer Game Kit*; a tank from the *Animated Tanks Pack* — all by Quaternius, the same
  Tomás Laulhé, public domain (CC0). The files are as their author made them; the game reads their animations,
  paints some of them in the machines' own colours and lights their eyes with the corruption's
  (`src/rpg/play/Rigs.js`).
- What stands on the lands of the RPG (`public/assets/rpg/lands/`): trees, palms, cacti, plants, rocks, stumps and
  logs from the *Ultimate Nature Pack*, a street light, a fence, a loot box, two consoles, a cooling unit and an
  antenna from the *Cyberpunk Game Kit*, a traffic light and a road sign from the *Modular Streets Pack*, a tower
  from the *Platformer Game Kit*, crystals from the *Ultimate RPG Pack*, a tent, a bonfire, a gas tank and a radio
  from the *Survival Pack* — all by Quaternius, public domain (CC0). The files are as their author made them; a land paints them in its own colours
  (`src/rpg/play/Props.js`). The survivors caged there are the avatar's own model, read sitting.
- What there is to fish (`public/assets/fish/`): thirty-five fish, a worm and five rods from the *Animated Cute
  Fish Pack*; a dolphin, a manta ray, a shark, a whale and three plain fish from the *Animated Fish Pack*; a crab
  from the *Platformer Game Kit*; a frog, a rat and two snakes from the *Easy Enemy Pack*; an apatosaurus from the
  *Animated Dinosaur Pack*; twenty things — a chest, a crown, a bottle, a broken heart… — from the *Ultimate RPG
  Pack* — all by Quaternius, public domain (CC0). The files are as their author made them; the game reads their
  flat colours and their animations, and gives some a coat of its own (gold, the green of the atom, three plain
  fish in other colours: `src/world/zones/games/fish/Fishing.js`).
- Weather, for the visitors who switch on *The weather where you are*: data from
  [MET Norway](https://www.met.no/en) (the Locationforecast of api.met.no), under the Norwegian Licence for Open
  Government Data (NLOD) 2.0 and Creative Commons 4.0 BY.
- Everything else (reworked relief, textures, buildings, vegetation, water, birds) is generated by the code of
  this project.
