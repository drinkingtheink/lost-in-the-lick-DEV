<script setup>
/*
 * A crate photograph dealt in behind the round header, one per visit.
 *
 * The wall is hung on a slant and tiled rather than cropped to fill. Two reasons:
 * you read whole sleeves instead of one blown-up corner, and the source files end
 * up scaled DOWN instead of up, which is the only way these previews look sharp.
 *
 * Passes, in print order:
 *   tilt > plate   the photograph, tiled and rotated, drifting one tile per cycle
 *   tilt > offset  the same tiling a few px out of register, screened back in
 *   wash           a soft-light gradient pulling the photo into the station palette
 *   haze           a masked backdrop blur: the type side goes soft, dark and saturated
 *   scrim          a last ink tint, heaviest at the floor
 *   gleam          one light sweep across the whole thing as it lands
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'

const SHOTS = [
  'img/cassette-wall.jpg',
  'img/cassette-grid.jpg',
  'img/cassette-scatter.jpg',
  'img/sleeve-collage.jpg',
  'img/crate-dig.jpg',
]

const root = ref(null)
const src = ref(null)
const lit = ref(false)
const tileW = ref(420)
const tileH = ref(265)
let aspect = 1.5

// One tile stands about as tall as the band, so a whole frame reads at once.
// The drift distance keys off the same number, which is what keeps the loop seamless.
function sizeTiles () {
  const band = root.value?.getBoundingClientRect().height || 300
  const h = Math.round(Math.min(300, Math.max(150, band * 0.92)))
  tileH.value = h
  tileW.value = Math.round(h * aspect)
}

onMounted(() => {
  src.value = SHOTS[Math.floor(Math.random() * SHOTS.length)]
  const pre = new Image()
  // fade in only once it can actually paint, so the gleam lands on an image
  pre.onload = () => {
    aspect = pre.naturalWidth / pre.naturalHeight
    sizeTiles()
    lit.value = true
  }
  pre.onerror = () => { lit.value = true }
  pre.src = src.value
  addEventListener('resize', sizeTiles)
})

onBeforeUnmount(() => removeEventListener('resize', sizeTiles))
</script>

<template>
  <div
    ref="root"
    class="shot"
    :class="{ lit }"
    aria-hidden="true"
    :style="{
      '--shot': src ? `url(&quot;${src}&quot;)` : 'none',
      '--tile-w': tileW + 'px',
      '--tile-h': tileH + 'px',
    }"
  >
    <div class="tilt">
      <div class="plate"></div>
      <div class="offset"></div>
      <div class="frame"></div>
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

/* hung on a slant, overscanned so the rotated corners never swing into frame */
.tilt { position: absolute; inset: -36% -14%; transform: rotate(-7deg); }
.plate, .offset { position: absolute; top: 0; bottom: 0; left: 0;
  right: calc(var(--tile-w) * -1);                   /* a spare column to drift into */
  background-image: var(--shot, none);
  background-size: var(--tile-w) var(--tile-h);
  background-repeat: repeat;
  animation: drift 60s linear infinite; }
.plate { filter: saturate(1.85) contrast(1.24) brightness(1.03); }
.offset { background-position: 7px -6px; mix-blend-mode: screen; opacity: .18;
  filter: saturate(2.4) hue-rotate(-14deg); }
/* the repeat has to look intentional: a gutter between prints, and a vignette so
   a cassette cut off at a tile edge reads as the edge of a photograph */
.frame { position: absolute; top: 0; bottom: 0; left: 0;
  right: calc(var(--tile-w) * -1);
  background-image:
    linear-gradient(90deg, rgba(12, 12, 12, .55) 0 2px, transparent 2px),
    linear-gradient(180deg, rgba(12, 12, 12, .45) 0 2px, transparent 2px),
    radial-gradient(ellipse 74% 74% at 50% 50%, transparent 34%, rgba(12, 12, 12, .52) 100%);
  background-size: var(--tile-w) var(--tile-h);
  background-repeat: repeat;
  animation: drift 60s linear infinite; }
/* exactly one tile per cycle, so it never jumps */
@keyframes drift { to { transform: translateX(calc(var(--tile-w) * -1)); } }

.wash { position: absolute; inset: 0; mix-blend-mode: soft-light; opacity: .45;
  background: linear-gradient(104deg, var(--hot) 0%, transparent 48%, var(--sun) 100%); }

/* the type side is blurred, darkened and pushed saturated; the open side stays sharp */
.haze { position: absolute; inset: 0;
  -webkit-backdrop-filter: blur(18px) saturate(1.5) brightness(.58);
  backdrop-filter: blur(18px) saturate(1.5) brightness(.58);
  -webkit-mask-image: linear-gradient(100deg, #000 0 40%, rgba(0, 0, 0, .55) 62%, transparent 86%);
  mask-image: linear-gradient(100deg, #000 0 40%, rgba(0, 0, 0, .55) 62%, transparent 86%); }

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
  .tilt { inset: -42% -18%; }
}
</style>
