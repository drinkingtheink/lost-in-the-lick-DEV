<script setup>
/*
 * Season progress as a radio dial. The needle's resting place has to be
 * measured rather than calculated: .scale is inset 18px and uses a 10-column
 * grid, so the centre of a round's cell is only knowable from layout.
 */
import { onMounted, onBeforeUnmount, ref, nextTick } from 'vue'
import { ROUND, ROUNDS } from '../../data/tracks.js'

defineEmits(['open'])

const rounds = Array.from({ length: ROUNDS }, (_, i) => i + 1)

const dial = ref(null)
const scale = ref(null)
const needleLeft = ref('12px')
const tuned = ref(false)

function place(animate = true) {
  const cell = scale.value?.children[ROUND - 1]
  if (!cell || !dial.value) return
  const r = cell.getBoundingClientRect()
  const pr = dial.value.getBoundingClientRect()
  const at = r.left - pr.left + r.width / 2
  needleLeft.value = `${at - 2}px`
  dial.value.style.setProperty('--played', `${at}px`)
  if (animate) tuned.value = true
}

const onResize = () => place(false)

onMounted(async () => {
  // start parked at the left, then sweep across to this round
  await nextTick()
  requestAnimationFrame(() => requestAnimationFrame(() => place()))
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => window.removeEventListener('resize', onResize))
</script>

<template>
  <button
    ref="dial"
    type="button"
    class="tuner"
    :class="{ tuned }"
    :aria-label="`Season progress: round ${ROUND} of ${ROUNDS}. Open the standings.`"
    @click="$emit('open')"
  >
    <div ref="scale" class="scale">
      <div
        v-for="n in rounds"
        :key="n"
        class="st"
        :class="{ done: n < ROUND, now: n === ROUND }"
      >{{ n }}</div>
    </div>
    <div class="needle" :style="{ left: needleLeft }"></div>
    <div class="glass"></div>
  </button>
</template>

<style scoped>
/* The dial IS the season, so it is also the way into the season table --
   no extra chrome, and the affordance is already on the page. */
.tuner { appearance: none; -webkit-appearance: none; font: inherit; color: inherit; text-align: left;
  display: block; width: 100%; padding: 0; cursor: pointer;
  transition: transform .12s, box-shadow .12s;
  position: relative; height: 58px; background: var(--paper-2); border: 3px solid var(--ink); border-radius: 10px;
  box-shadow: inset 0 3px 0 rgba(0,0,0,.08); overflow: hidden; margin-top: 4px; }
/* rounds already played are logged along the foot of the dial, in ink; what is left stays blank stock */
.tuner::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 6px; z-index: 1;
  background: linear-gradient(90deg, var(--ink) 0 var(--played, 38%), var(--khaki-d) var(--played, 38%));
  box-shadow: inset 0 2px 0 rgba(12, 12, 12, .18); }
/* curved dial glass, and a highlight that travels across it */
.tuner::before { content: ""; position: absolute; inset: 0; z-index: 3; pointer-events: none; border-radius: inherit;
  background: linear-gradient(176deg, rgba(255, 255, 255, .7) 0 26%, rgba(255, 255, 255, .12) 26% 50%, rgba(255, 255, 255, 0) 50%); }
.glass { position: absolute; top: -25%; bottom: -25%; left: -30%; width: 20%; z-index: 4; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .9), transparent); transform: skewX(-16deg); opacity: 0; }
.tuner.tuned .glass { animation: dialSheen 7s .7s linear infinite; }
@keyframes dialSheen { 0% { left: -30%; opacity: 0; } 5% { opacity: .95; } 30% { left: 118%; opacity: 0; } 100% { left: 118%; opacity: 0; } }
.scale { position: absolute; inset: 0 18px; z-index: 2; display: grid; grid-template-columns: repeat(10, 1fr); }
/* still to come: faint, unmarked stock */
.st { position: relative; text-align: center; font: 700 13px/1 "Work Sans", sans-serif; padding-top: 32px; color: var(--khaki-d); }
.st::before { content: ""; position: absolute; left: 50%; top: 0; width: 2px; height: 15px; background: var(--khaki-d); }
.st::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 12px;
  background: repeating-linear-gradient(90deg, transparent 0 9%, rgba(12, 12, 12, .17) 9% 10.5%); }
/* played: full-length ink ticks, crisp hatching, the number struck in ink */
.st.done { color: var(--ink); }
.st.done::before { height: 22px; background: var(--ink); }
.st.done::after { background: repeating-linear-gradient(90deg, transparent 0 9%, rgba(12, 12, 12, .5) 9% 10.5%); }
/* on air */
.st.now { color: var(--hot); }
.st.now::before { height: 27px; width: 3px; background: var(--hot); }
.needle { position: absolute; top: -4px; bottom: -4px; width: 4px; z-index: 2; background: var(--hot); border-radius: 2px;
  box-shadow: 0 0 0 2px var(--ink); transition: left .9s cubic-bezier(.3, 1.5, .5, 1); }

@media (max-width: 600px) { .st { font-size: 11px; } }

.tuner:hover { transform: translateY(-1px); box-shadow: 0 3px 0 rgba(12, 12, 12, .3); }
.tuner:active { transform: none; }
.tuner:focus-visible { outline: 3px solid var(--hot); outline-offset: 3px; }
</style>
