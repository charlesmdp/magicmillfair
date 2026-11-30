# Work in progress, not shipped

Two changes were being built when the owner's usage ran out. They were kept here as patches, to be finished later
— nothing in them runs in the game until it is applied. The first, `village-computer.patch` (a computer in every
bought sky village), is finished and shipped: see the README, *Sky villages for hire*.

| Patch | What it is | Made on top of |
|---|---|---|
| `sponsor-preview.patch` | the preview "as if the game went viral": 100 imaginary sponsors on every place, in the owner's browser only (`?crowd=100`), and `/sponsors?preview=100` | the selling cards and the clicks kept on an outbid (commit `e6aaad1`, shipped) |

To take one up again: `git apply --3way wip/<patch>`, then finish it, test it (README, *Tests*), and delete it from here.
It was neither finished nor tested: read it as a start, not as done.
