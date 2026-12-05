<script setup>
/*
 * Your budget. --heat (0-1) is how much of it is out on the floor: the panel
 * runs from cold to an ember glow as you commit points.
 */
import { ref } from 'vue'
import VuMeter from './VuMeter.vue'

defineProps({
  spent: { type: Number, required: true },
  left: { type: Number, required: true },
  heat: { type: [String, Number], required: true },
  leftLabel: { type: String, required: true },
  lockLabel: { type: String, required: true },
  canLock: { type: Boolean, required: true },
  locked: { type: Boolean, required: true },
  // 1 or 2 points left: the panel stops being a readout and starts straining
  onTheLine: { type: Boolean, default: false },
})

/* Sparks off the top edge. Fixed, hand-picked values rather than Math.random()
   so the burst is stable across re-renders instead of resampling on every
   point you place. [x %, drift px, rise px, delay s, duration s, size px] */
const SPARKS = [
  [ 6, -30,  96, 0.00, 1.30, 5],
  [14,  16, 128, 0.55, 1.65, 3],
  [23, -18,  82, 0.95, 1.15, 6],
  [31,  26, 112, 0.28, 1.50, 4],
  [40, -34, 140, 0.72, 1.75, 4],
  [48,  12,  88, 0.12, 1.20, 7],
  [57, -22, 118, 0.84, 1.55, 3],
  [66,  30,  94, 0.40, 1.35, 5],
  [74, -14, 134, 1.08, 1.70, 4],
  [83,  22,  86, 0.20, 1.25, 6],
  [93, -26, 110, 0.66, 1.45, 4],
]

defineEmits(['lock'])

const num = ref(null)

// the crate calls this when a click would overspend
function flash() {
  num.value?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', color: '#fff' }, { transform: 'scale(1)' }],
    { duration: 320 },
  )
}
defineExpose({ flash })
</script>

<template>
  <aside
    class="panel"
    :class="{ 'on-the-line': onTheLine }"
    :style="{ '--heat': heat }"
    aria-label="Your points"
  >
    <div v-if="onTheLine" class="sparks" aria-hidden="true">
      <span
        v-for="([x, drift, rise, delay, dur, size], i) in SPARKS"
        :key="i"
        :style="{
          left: x + '%',
          '--drift': drift + 'px',
          '--rise': rise + 'px',
          width: size + 'px',
          height: size + 'px',
          animationDelay: delay + 's',
          animationDuration: dur + 's',
        }"
      ></span>
    </div>

    <h2>Your airplay</h2>
    <VuMeter :spent="spent" :on-the-line="onTheLine" />
    <div class="left">
      <span ref="num" class="slab">{{ locked ? 10 : left }}</span>
      <span>{{ leftLabel }}</span>
    </div>
    <button class="lock" type="button" :disabled="!canLock" @click="$emit('lock')">{{ lockLabel }}</button>
    <ul class="rules">
      <li>Spend all 10 points</li>
      <li>Up to 4 on any one record</li>
      <li>You can't vote for your own pick</li>
    </ul>
    <div class="closes"><span>Voting closes</span><b>Sun · 9:00 PM</b></div>
  </aside>
</template>

<style scoped>
.panel { --heat: 0; position: sticky; top: 92px; background: var(--ink); color: var(--white); border-radius: 14px; padding: 18px; display: grid; gap: 14px;
  box-shadow: 0 0 calc(32px * var(--heat)) rgba(255, 79, 46, calc(.4 * var(--heat)));
  transition: box-shadow .6s ease-out; }
.panel::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  opacity: var(--heat); transition: opacity .6s ease-out;
  background: radial-gradient(132% 78% at 50% 116%, rgba(255, 92, 40, .62), rgba(255, 140, 60, .15) 46%, transparent 72%); }
.panel > *:not(.sparks) { position: relative; z-index: 1; }

/* down to the last point or two */
.panel.on-the-line { animation: panelPulse 1.15s ease-in-out infinite; }
.panel.on-the-line::after { animation: emberSwell 1.15s ease-in-out infinite; }
.panel.on-the-line .slab { animation: numThrob 1.15s ease-in-out infinite;
  transform-origin: left center; color: var(--sun); }

/* sparks spit off the top edge. The strip sits above the panel and lets clicks
   through; the panel itself must not clip, so nothing here uses overflow. */
.sparks { position: absolute; left: 10px; right: 10px; top: 0; height: 0;
  z-index: 2; pointer-events: none; }
.sparks span { position: absolute; bottom: 0; border-radius: 50%;
  background: var(--sun);
  box-shadow: 0 0 5px 1px var(--sun), 0 0 14px 3px rgba(255, 79, 46, .85);
  animation-name: spark; animation-timing-function: cubic-bezier(.25, .6, .4, 1);
  animation-iteration-count: infinite; opacity: 0; }
.sparks span:nth-child(3n) { background: var(--hot);
  box-shadow: 0 0 6px 1px var(--hot), 0 0 18px 4px rgba(255, 79, 46, .7); }
.sparks span:nth-child(4n) { background: var(--white);
  box-shadow: 0 0 7px 2px var(--sun), 0 0 20px 5px rgba(255, 140, 60, .7); }
h2 { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400; margin: 0; font-size: 20px; }
.left { display: grid; gap: 1px; }
.slab { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400;
  font-size: 44px; line-height: 1; color: var(--hot); justify-self: start; }
.left span:last-child { color: var(--khaki); font-size: 14px; line-height: 1.3; }
.lock { margin-top: -4px; min-height: 52px; border: 3px solid var(--white); border-radius: 999px; background: var(--hot); color: var(--white);
  font: 400 19px/1 "Alfa Slab One", Rockwell, Georgia, serif; letter-spacing: .03em; cursor: pointer; box-shadow: 4px 4px 0 var(--white); }
.lock:disabled { background: var(--ink-3); color: #a69a7c; border-color: var(--sepia); box-shadow: none; cursor: not-allowed; }
.lock:not(:disabled):active { transform: translate(3px, 3px); box-shadow: 1px 1px 0 var(--white); }
.lock:focus-visible { outline: 3px solid var(--hot); outline-offset: 2px; }
.rules { margin: 4px 0 0; padding-left: 18px; color: var(--khaki); font-size: 14px; display: grid; gap: 4px; }
.closes { font-size: 14px; color: var(--khaki); display: flex; justify-content: space-between;
  border-top: 1px solid var(--ink-3); padding-top: 12px; }
.closes b { color: var(--white); }

@media (max-width: 860px) {
  .panel { position: fixed; left: 10px; right: 10px; bottom: 10px; top: auto; z-index: 6; grid-template-columns: auto 1fr; align-items: center;
    padding: 10px 12px; gap: 10px; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
  .panel > :not(.left):not(.lock) { display: none; }
  /* docked as a thin full-width bar here: horizontal room is plentiful and
     vertical room is not, so the count goes back beside its caption */
  .left { display: flex; align-items: baseline; gap: 8px; }
  .slab { font-size: 30px; }
  .left span:last-child { font-size: 12px; }
  .lock { min-height: 46px; font-size: 16px; }
}
</style>
