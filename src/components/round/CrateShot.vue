<script setup>
/*
 * The photograph behind a page header. Shared by all three inner pages, so the
 * crate, the reveal and the standings are the same object with a different
 * rule along the bottom.
 *
 * TWO WAYS OF SHOWING A SHOT, chosen per file rather than globally:
 *
 *   fill    one photograph across the whole band. What you want, when the
 *           source can take it: wide enough not to be upscaled, and clean.
 *
 *   mosaic  the same photograph cut into panels, each showing a DIFFERENT crop
 *           of it, inner edges feathered. Not a repeat -- no two panels show
 *           the same thing, so it reads as a contact sheet rather than as
 *           wallpaper, and the whole thing sits inside the -3.5deg tilt so the
 *           seams fall on a diagonal instead of in a grid. (No mirroring; see
 *           the note above PANELS for why that came out again.)
 *
 * Mosaic exists because it fixes BOTH faults that benched four of these files,
 * and it fixes them for the same reason: every panel is narrower than the band,
 * so the source is scaled DOWN instead of up. A soft 700px photograph is sharp
 * at a third of its size, and an "Unsplash+" watermark that is legible at 1.4x
 * is not legible at 0.35x. Shrinking is the treatment.
 *
 * Passes, in print order:
 *   tilt > plate/mosaic  the photograph, on a slight slant
 *   tilt > offset        the same frame a few px out of register (fill only)
 *   wash                 a soft-light gradient pulling it into the palette
 *   haze                 a masked backdrop blur: the type side goes soft and dark
 *   scrim                a last ink tint, heaviest at the floor
 *   gleam                one light sweep across the whole thing as it lands
 */
import { onMounted, ref } from 'vue'

// [file, focal point, mode]
const SHOTS = [
  // wide and clean enough to carry the band on their own
  ['img/shop-bins.jpg',        '50% 60%', 'fill'],     // 2000w -> 1.06x
  ['img/crate-spines.jpg',     '50% 58%', 'fill'],     // 2000w -> 1.06x
  ['img/crate-dig.jpg',        '50% 56%', 'fill'],     // 1470w -> 1.44x, softest that still holds
  // too soft to fill the band; sharp once panelled down
  ['img/cassette-wall.jpg',    '50% 50%', 'mosaic'],   //  762w
  ['img/sleeve-collage.jpg',   '50% 50%', 'mosaic'],   //  687w
  // sharp, but carry tiled "Unsplash+" watermarks; panelling shrinks them out
  ['img/cassette-grid.jpg',    '50% 50%', 'mosaic'],   // 1523w
  ['img/cassette-scatter.jpg', '50% 50%', 'mosaic'],   // 1470w
]

/*
 * Panel table, deliberately fixed rather than generated: uneven widths and
 * scattered crops are what stop the eye finding a rhythm, and a random table
 * would resample on every render and flicker. Widths sum to 100.
 *
 * No mirroring. It was in here as extra insurance against the repeat reading,
 * and it backfired: these photographs are full of album and cassette lettering,
 * so a flipped panel renders real words backwards and looks like a bug. Six
 * different crops are enough on their own -- no two panels show the same thing.
 */
const PANELS = [
  { w: 21, x:  0, pos: '14% 38%', drop: -2 },
  { w: 16, x: 21, pos: '72% 24%',  drop:  2 },
  { w: 23, x: 37, pos: '41% 71%', drop: -1 },
  { w: 14, x: 60, pos: '90% 47%',  drop:  3 },
  { w: 15, x: 74, pos: '26% 16%', drop: -3 },
  { w: 11, x: 89, pos: '57% 83%',  drop:  1 },
]

/*
 * Panels overlap and their inner edges are feathered, so neighbours cross-fade
 * instead of butting. Without this the joins are hard vertical lines and the
 * band reads as panelled however varied the crops are. The outer edges of the
 * first and last panel are left solid -- feathering those would fade the
 * photograph out against the band's own ends.
 */
const FEATHER = 7          // % of each panel spent on the cross-fade
const OVERLAP = 6          // % of the band each panel borrows from its neighbour

const panelStyle = (p, i) => {
  const first = i === 0
  const last = i === PANELS.length - 1
  const edge = (a, b) => `linear-gradient(90deg, ${a}, #000 ${FEATHER}%, #000 ${100 - FEATHER}%, ${b})`
  const mask = first ? `linear-gradient(90deg, #000 ${100 - FEATHER}%, transparent)`
    : last ? `linear-gradient(90deg, transparent, #000 ${FEATHER}%)`
    : edge('transparent', 'transparent')
  return {
    left: (first ? p.x : p.x - OVERLAP / 2) + '%',
    width: (p.w + (first || last ? OVERLAP / 2 : OVERLAP)) + '%',
    top: p.drop + '%',
    bottom: -p.drop + '%',
    backgroundPosition: p.pos,
    WebkitMaskImage: mask,
    maskImage: mask,
  }
}

const src = ref(null)
const pos = ref('50% 50%')
const mode = ref('fill')
const lit = ref(false)

onMounted(() => {
  const [file, crop, how] = SHOTS[Math.floor(Math.random() * SHOTS.length)]
  src.value = file
  pos.value = crop
  mode.value = how
  // fade in only once it can actually paint, so the gleam lands on an image
  const pre = new Image()
  pre.onload = pre.onerror = () => { lit.value = true }
  pre.src = file
})
</script>

<template>
  <div
    class="shot"
    :class="{ lit }"
    aria-hidden="true"
    :style="{ '--shot': src ? `url(&quot;${src}&quot;)` : 'none', '--shot-pos': pos }"
  >
    <div class="tilt">
      <template v-if="mode === 'fill'">
        <div class="plate"></div>
        <div class="offset"></div>
      </template>
      <div v-else class="mosaic">
        <i v-for="(p, n) in PANELS" :key="n" :style="panelStyle(p, n)"></i>
      </div>
    </div>
    <div class="wash"></div>
    <div class="haze"></div>
    <div class="scrim"></div>
    <div class="gleam"></div>
  </div>
</template>

<style scoped>
.shot { position: absolute; inset: 0; z-index: 0;
  pointer-events: none; isolation: isolate; opacity: 0; transition: opacity .85s ease-out; }
.shot.lit { opacity: 1; }

/* A slight slant, overscanned so the rotated corners never swing into frame.
   Gentler than it was: a tilted grid of panels reads as a design, one tilted
   photograph reads as a crooked photograph, so there is less room here. */
.tilt { position: absolute; inset: -9% -5%; transform: rotate(-3.5deg); }
.plate, .offset { position: absolute; inset: 0;
  background: var(--shot, none) var(--shot-pos, 50% 50%) / cover no-repeat; }
.plate { filter: saturate(1.5) contrast(1.16) brightness(1.02); }
/* the same frame a hair out of register, the way a cheap sleeve is printed */
.offset { background-position: calc(var(--shot-pos, 50%) + 6px) -5px;
  mix-blend-mode: screen; opacity: .16; filter: saturate(2.4) hue-rotate(-14deg); }

/* Each panel is a different crop of the one photograph, so the band reads as
   several frames off the same roll rather than one picture repeated. The light
   blur is doing real work on the watermarked files: it smears thin pale
   lettering while leaving the photograph itself legible. */
.mosaic { position: absolute; inset: 0; }
.mosaic i { position: absolute; display: block;
  background-image: var(--shot, none); background-repeat: no-repeat; background-size: cover;
  filter: saturate(1.45) contrast(1.12) brightness(1.02) blur(.4px); }

.wash { position: absolute; inset: 0; mix-blend-mode: soft-light; opacity: .45;
  background: linear-gradient(104deg, var(--hot) 0%, transparent 48%, var(--sun) 100%); }

/* the type side is blurred, darkened and pushed saturated; the open side stays sharp */
.haze { position: absolute; inset: 0;
  -webkit-backdrop-filter: blur(18px) saturate(1.5) brightness(.58);
  backdrop-filter: blur(18px) saturate(1.5) brightness(.58);
  -webkit-mask-image: linear-gradient(100deg, #000 0 38%, rgba(0, 0, 0, .55) 60%, transparent 85%);
  mask-image: linear-gradient(100deg, #000 0 38%, rgba(0, 0, 0, .55) 60%, transparent 85%); }

.scrim { position: absolute; inset: 0; background:
  linear-gradient(100deg, rgba(12, 12, 12, .3) 0 44%, rgba(12, 12, 12, .1) 72%, rgba(12, 12, 12, .04) 100%),
  linear-gradient(to top, rgba(12, 12, 12, .5) 0, rgba(12, 12, 12, 0) 54%); }

.gleam { position: absolute; top: -40%; bottom: -40%; left: -35%; width: 24%;
  background: linear-gradient(90deg, transparent, rgba(255, 253, 247, .6), transparent);
  transform: skewX(-18deg); opacity: 0; }
.shot.lit .gleam { animation: gleam 1.6s .35s cubic-bezier(.3, .75, .25, 1) both; }
@keyframes gleam { 0% { left: -35%; opacity: 0; } 15% { opacity: 1; } 100% { left: 122%; opacity: 0; } }

@media (max-width: 760px) {
  /* the type runs full width here, so the blur comes up off the floor instead */
  .haze { -webkit-mask-image: linear-gradient(to top, #000 0 54%, rgba(0, 0, 0, .45) 80%, transparent 100%);
    mask-image: linear-gradient(to top, #000 0 54%, rgba(0, 0, 0, .45) 80%, transparent 100%); }
  .scrim { background: linear-gradient(to top, rgba(12, 12, 12, .58) 0 40%, rgba(12, 12, 12, .18) 100%); }
  .tilt { inset: -14% -8%; }
}
</style>
