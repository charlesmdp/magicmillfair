# Working on Atomic Oasis — for an assistant that takes over

Atomic Oasis is an explorable 3D world in the browser (three.js), with attractions, a shop and multiplayer, online
at atomicoasis.io. Everything about it is in `README.md` (long; its outline is its table of headings). An action RPG
is being laid over it: `docs/rpg/ARCHITECTURE.md` is its plan, **`docs/rpg/HANDOFF.md` says where it stands and
starts with what to do first**. Read those before touching the RPG.

**Last asked on the main game — by the owner on 2026-12-21**: a switch that disables everything of the sponsors
and six games — a lane-crossing game, a stampede in a canyon, an ascent from animal to animal, a life-size board
game, paintball in teams, a large conquest game on a planet (alone or at a table with others) —, each shipped
when it was done, behind its switch (the owner's word again: "ship things as you go"). **All seven are done and
online, the six games off as delivered**: **`docs/HANDOFF-six.md`** — its table says where each stands, its last
section what was tested and what was not, and it keeps the rules the owner wrote out for the conquest game.

Before it, all done and online — five things the owner asked on 2026-12-07: stepping stones to the volcano, fishing,
an arena, galleons, a film —, what the owner asked next on 2026-12-08 (eight things, all done), and what the owner
asked after that, on the evening of that day (four things — the film again, the arena, smoothness, the light
jetpack: all four done on 2026-12-09; its table says where each stands, and *where the last session stopped* what
waits for the owner's word): **`docs/HANDOFF-five.md`**. Each is shipped when it is done, behind its switch (the
owner's word: "ship as you go" — for those five). Before it: the regulars made to ring true and a quad in the Game
Pass (`docs/HANDOFF-regulars.md`), online since 2026-12-07; what is left of it is the owner's.

## The owner

- Writes in French: **answer in French**. Is not a developer: explain choices simply, and say plainly what was
  verified and what was not (the live site cannot be reached from a sandbox: only the deploy's outcome can).
- Has limited usage: be economical — few or no sub-agents, no exploration for its own sake — and **deliver as you
  go**: small steps, each tested, pushed and written down in the handoff, so that the work can change hands at any
  moment.
- Decides what is theirs to decide (what is released, what is sold, what changes the main game): propose, do not
  assume.

## Rules that are not to be bent

- **Everything in the repository is in English** — the game, the interface, comments, documents, commits — in the
  plain style of the code that is there (read a file before writing in it).
- **No real-world place name and no real coordinates anywhere**: code, comments, documents, commit messages, tool
  output that is committed. (Positions in the game's own world are fine.)
- **No secrets, ever**, in a file or in the chat. The Worker's secrets live in Cloudflare only (`STRIPE_*`,
  `ADMIN_KEY`, `STRIPE_WEBHOOK_SECRET`, `TURNSTILE_SECRET`; `TURNSTILE_SITE_KEY` is a public variable). Never ask
  for the owner's key or for a provider's credentials in the conversation.
- The owner's name, e-mail and project are not sent to outside services (a generic client name in a `User-Agent`).
  The legal identity appears in the legal pages only.
- Some chat commands of the game are deliberately not documented: keep them out of the README, the interface and
  every document. Never commit `.claude/worktrees`.
- The words the chat refuses are never written in the repository: only their fingerprints (`node tools/decency.mjs`).
- `lab/` is changed only when the owner asks. Nothing that exists may be lost. **No new Durable Object class.** No
  remake of an existing game. New features sit behind an owner's switch, off as delivered.

## Putting things online

- **Production is the repository's default branch, `claude/busy-ptolemy-7mspwe`**: every push to it is built and
  published within minutes (`.github/workflows/`: it asks Cloudflare; a push to any other branch publishes
  nothing). A session works on the branch its own instructions name — if that is another one, its commits reach
  the site only once they are merged into the production branch, **which needs the owner's explicit word**.
- No pull request unless asked. No force-push.
- **Test the commit, not the folder, before pushing**: `.gitignore` ignores every folder called `data/`, `dist/`,
  `tools/preview/`… — a file git does not see passes every test on the machine that has it and breaks the build
  online. Clone the commit somewhere new, link `node_modules`, run the tests there (the handoff has the commands).
- After a push to production, look at the outcome of the workflow run (`gh api
  "repos/<owner>/<repo>/actions/runs?per_page=1"`), and say so.
  That run only asks Cloudflare to build: whether the site was built is the check *Workers Builds* on the commit
  (`gh api "repos/<owner>/<repo>/commits/<sha>/check-runs?filter=all"`). A commit pushed to a work branch first
  carries an earlier one that fails within seconds (seen on 2026-12-07): it is not the site's — the one that
  follows the push to production is.

## Testing

`README.md`, *Tools*, lists every test. The ones that drive a browser take minutes on a machine without a graphics
card (the game makes about ten pictures a second there): run one at a time, in the background, and never write a
check that depends on how fast the machine is. What the RPG adds is in the handoff.

Not everything in `tools/` is a test: some tools **write tracked files** — `node tools/docs.mjs` renders the
README's screenshots again into `docs/`, the `bake` scripts rebuild the world's assets. Read the first lines of a
tool before running it, and look at `git status` afterwards.
