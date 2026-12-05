# Lost in the Lick

A song league. Each round sets a prompt, everyone submits one track anonymously,
and you spend a fixed budget of points across the crate before voting closes.

This repo is the front end: a gig-poster splash that opens into the voting round.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static output in dist/
npm run preview    # serve the build
```

Vue 3 with the Composition API, built by Vite. No backend yet — the round is
sample data and your votes persist to `localStorage`.

## Layout

```
src/
├── App.vue                     is the round open? relays the two cross-screen moments
├── assets/
│   ├── tokens.css              the palette and the halftone utility
│   ├── cards.css               card chrome shared by the crate and the reveal
│   ├── base.css                document-level reset
│   └── animations.css          shared @keyframes
├── components/
│   ├── LogoDefs.vue            the wordmark's paths, mounted once per document
│   ├── TheLogo.vue             the stacked ghost/ink mark
│   ├── splash/                 SplashScreen, RockerScene
│   ├── round/                  StationBar, CrateShot, TunerDial, RecordCard,
│   │                           PointsPanel, VuMeter, LockStamp, VotingRound
│   └── reveal/                 RevealPage, RevealCard
├── composables/
│   ├── useSplashStage.js       the splash's 60fps timeline
│   └── useVotingRound.js       points, liner notes, lock-in, persistence
└── data/
    ├── tracks.js               the sample round and the label inks
    └── logoPaths.js            ~10KB of wordmark path data
```

Design sources (`.ai`, `.mov`) live outside this repo and are gitignored, so a
stray copy can't land in a public repo.

## Conventions worth knowing before you change things

**The palette lives in `:root`.** Nine named inks in `tokens.css`. `--hot` is the
live/now/press colour and carries every action. The rest are label inks: each
record is pressed on its own, set per card via `--label`. `--punch` is held back
for your own pick and is used nowhere else. The chrome stays orange and black —
the colour lives on the records.

**Halftone is a utility, not a texture pass.** `.ht` draws the splash sun's dot
screen: same 16px pitch and density, built as a five-dot tile on the (2,1)
lattice so it tilts ~26.6° *and* still tiles on an axis-aligned box. Because
there is no transform, `--ht-fade` reads in the host's own coordinates and the
fade lands where you aim it. The host must already be positioned. It is
deliberately only on the record sleeves and the VU face.

**Keyframes are global.** Vue localises `@keyframes` declared inside
`<style scoped>`, so a keyframe defined in one component cannot be referenced
from another. Anything shared goes in `animations.css`.

**A parent's scoped CSS reaches its children's root elements.** Vue stamps the
parent's scope id onto a child component's root as well as its own, so a class
that is generic inside your component may not be generic in the tree. A
`.bar { height: 8px }` written for a progress bar matched `StationBar`'s
`<header class="bar">` and collapsed the site header from 68px to 24px — on one
page only, which is what made it confusing. Name classes for what they are in
the whole document, not just in the file you are editing.

**A look two components share cannot live in either of them.** Every component
uses `<style scoped>`, so the crate's card styling is invisible to the reveal's
and vice versa — the same root cause as keyframes being global. Anything that
must stay identical across components goes in `cards.css`, which is unscoped and
holds exactly one rule plus the sticker: *the border is always ink; the offset
shadow carries state* — ink at rest, `--hot` voted, `--punch` yours, `--sun`
won. Sizes, grids and a card's own geometry stay with the component that owns
them. Duplicating the chrome instead looks cheaper and is not: it forks the
moment either page changes.

**Declare the resting state; let keyframes carry only the movement.** If how a
thing looks *at rest* exists only inside `@keyframes`, it breaks twice over. The
reduced-motion rule drops every animation, so the element falls back to its base
rule — usually the hidden, pre-animation state. And removing a `forwards`
animation reverts to that base instantly, so an exit transition has nothing to
interpolate from and snaps. This caught five separate things: the lock-in stamp,
the tonearm, the iris hand-off, the VU face, and the station ticker — which
parked at `padding-left: 100%` and so read as an empty box, losing real content
rather than a flourish. Pure motion is the exception: sheens, gleams and sparks
sit at `opacity: 0` and *should* vanish, because there the movement is the point.

**Reduced motion has two axes, and CSS only shows you one.** `base.css` kills
`animation` and `transition` document-wide, which covers everything declarative.
It cannot reach `useSplashStage.js`, which drives the launch as inline transforms
from a rAF loop — that had to be gated in JS, and no amount of reading
stylesheets would have surfaced it. So audit both when you add motion. Note too
that the kill-switch forbids its own remedy: a CSS cross-fade would suppress
itself, which is why the reduced-motion hand-over fades through the Web
Animations API instead. Any such fade that gates navigation must stay purely
cosmetic — drive the hand-over from a timer, never from the animation's
`onfinish`, or a cancelled animation strands you on a screen whose button has
already been disabled.

**The splash engine is imperative on purpose.** `useSplashStage.js` is one 60fps
timeline where a single clock drives the scene, the logo and the iris together.
Re-expressing hand-tuned timings as reactive state would be a rewrite dressed up
as a port. The composable owns the lifecycle — rAF cancellation, listener
teardown — and the component owns everything around it.

**The splash stays mounted when the round opens.** Locking in your votes brings
the rocker back for an encore, which re-parents `.stage` into a fixed overlay
above the round. Unmounting the splash would tear the engine down mid-timeline.

## Status

Sample round, no backend, no auth. The reveal screen and submissions don't exist
yet.
