<script setup>
/*
 * A crate photograph behind the round header, one per visit. ONE photograph,
 * filling the band -- not tiled.
 *
 * It was tiled for a while, to avoid upscaling small sources. That solved the
 * resolution problem and created a worse one: a repeating grid of identical
 * panels, which reads as wallpaper rather than a photograph. Big and slightly
 * soft beats small and obviously repeated.
 *
 * Which shots can appear here, and why it is currently only one, is set out
 * above SHOTS below.
 *
 * Passes, in print order:
 *   tilt > plate   the photograph, filling the band, on a slight slant
 *   tilt > offset  the same frame a few px out of register, screened back in
 *   wash           a soft-light gradient pulling the photo into the palette
 *   haze           a masked backdrop blur: the type side goes soft and dark
 *   scrim          a last ink tint, heaviest at the floor
 *   gleam          one light sweep across the whole thing as it lands
 */
import { onMounted, ref } from 'vue'

/*
 * One entry, for now. Each crate shot has to clear two bars to be a full-bleed
 * hero, and only this one clears both:
 *
 *   cassette-wall.jpg    762px wide  -> 2.5x upscale. Too soft.
 *   sleeve-collage.jpg   687px wide  -> 2.8x upscale. Too soft.
 *   cassette-grid.jpg    wide enough, but carries "Unsplash+" watermarks,
 *   cassette-scatter.jpg wide enough, but carries "Unsplash+" watermarks,
 *                        both of which are legible once the image is this big.
 *
 * All four were fine while the hero was tiled small; neither problem survives
 * being shown large. Replace any of them with a full-resolution, unwatermarked
 * download under the same filename and add it straight back to this list.
 */
const SHOTS = [
  // [file, focal point]. The band is a ~4.9:1 slice, so the second value is
  // what stays centred in it. Continuous fields survive that crop; anything
  // with one large subject in the middle does not.
  ['img/shop-bins.jpg',    '50% 60%'],   // 2000w -> 1.06x
  ['img/crate-spines.jpg', '50% 58%'],   // 2000w -> 1.06x
  ['img/crate-dig.jpg',    '50% 56%'],   // 1470w -> 1.44x, softest of the set
  // Rejected, recorded so they do not get re-added:
  //   cd-collage        2000w, sharp and unmarked, but a flat lay of big
  //                     circular subjects -- every horizontal slice through
  //                     it lands on a CD or a torso. Tried 50%/78%/22%.
  //   cassette-wall      762w -> 2.8x. Mush.
  //   sleeve-collage     687w -> 3.1x. Mush.
  //   cassette-grid     1523w -> sharp, but tiled "Unsplash+" watermarks.
  //   cassette-scatter  1470w -> sharp, but tiled "Unsplash+" watermarks.
]

const src = ref(null)
const pos = ref('50% 50%')
const lit = ref(false)

onMounted(() => {
  const [file, crop] = SHOTS[Math.floor(Math.random() * SHOTS.length)]
  src.value = file
  pos.value = crop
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
      <div class="plate"></div>
      <div class="offset"></div>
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
