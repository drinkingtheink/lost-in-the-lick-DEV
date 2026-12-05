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
│   ├── base.css                document-level reset
│   └── animations.css          shared @keyframes
├── components/
│   ├── LogoDefs.vue            the wordmark's paths, mounted once per document
│   ├── TheLogo.vue             the stacked ghost/ink mark
│   ├── splash/                 SplashScreen, RockerScene
│   └── round/                  StationBar, CrateShot, TunerDial, RecordCard,
│                               PointsPanel, VuMeter, LockStamp, VotingRound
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
