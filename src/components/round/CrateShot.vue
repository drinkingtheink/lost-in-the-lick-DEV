<script setup>
/*
 * A crate photograph dealt in behind the round header, one per visit.
 *
 * Six stacked passes, in print order:
 *   plate   the photograph, graded up and drifting on a slow Ken Burns
 *   offset  the same plate a few px out of register, screened back in
 *   wash    a soft-light gradient that pulls the photo into the station palette
 *   scrim   paper laid back over it, heaviest under the type, so the words read
 *   grain   the house halftone, masked to the open side only
 *   gleam   one light sweep across the whole thing as it lands
 */
import { onMounted, ref } from 'vue'

// [file, how to crop it]
const SHOTS = [
  ['img/cassette-wall.jpg', '50% 58%'],
  ['img/cassette-grid.jpg', '50% 50%'],
  ['img/cassette-scatter.jpg', '50% 46%'],
  ['img/sleeve-collage.jpg', '50% 46%'],
  ['img/crate-dig.jpg', '50% 56%'],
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
    <div class="plate"></div>
    <div class="offset"></div>
    <div class="wash"></div>
    <div class="scrim"></div>
    <div class="grain ht"></div>
    <div class="gleam"></div>
  </div>
</template>

<style scoped>
.shot { position: absolute; inset: 0; z-index: 0;
  pointer-events: none; isolation: isolate; opacity: 0; transition: opacity .85s ease-out; }
.shot.lit { opacity: 1; }
.plate, .offset { position: absolute;
  background: var(--shot, none) var(--shot-pos, 50% 50%) / cover no-repeat;
  animation: kenburns 34s ease-in-out infinite alternate; }
.plate { inset: 0; filter: saturate(1.35) contrast(1.08) brightness(1.04); }
.offset { inset: -5px -6px 5px 6px; mix-blend-mode: screen; opacity: .2;
  filter: saturate(2.4) hue-rotate(-14deg); }
@keyframes kenburns { from { transform: scale(1.02); } to { transform: scale(1.11) translate(-2%, -1.2%); } }
.wash { position: absolute; inset: 0; mix-blend-mode: soft-light; opacity: .5;
  background: linear-gradient(104deg, var(--hot) 0%, transparent 48%, var(--sun) 100%); }
.scrim { position: absolute; inset: 0; background:
  linear-gradient(100deg, rgba(12, 12, 12, .74) 0 14%, rgba(12, 12, 12, .68) 40%, rgba(12, 12, 12, .44) 68%, rgba(12, 12, 12, .28) 100%),
  linear-gradient(to top, rgba(12, 12, 12, .58) 0, rgba(12, 12, 12, 0) 56%); }
.grain { position: absolute; inset: 0; --ht: rgba(255, 253, 247, .11); }
.gleam { position: absolute; top: -40%; bottom: -40%; left: -35%; width: 24%;
  background: linear-gradient(90deg, transparent, rgba(255, 253, 247, .6), transparent);
  transform: skewX(-18deg); opacity: 0; }
.shot.lit .gleam { animation: gleam 1.6s .35s cubic-bezier(.3, .75, .25, 1) both; }
@keyframes gleam { 0% { left: -35%; opacity: 0; } 15% { opacity: 1; } 100% { left: 122%; opacity: 0; } }

@media (max-width: 760px) {
  .scrim { background: linear-gradient(to top, rgba(12, 12, 12, .84) 0 34%, rgba(12, 12, 12, .58) 100%); }
  .grain { --ht-fade: none; }
}
</style>
