<script setup>
/*
 * Your budget. --heat (0-1) is how much of it is out on the floor: the panel
 * runs from cold to an ember glow as you commit points.
 */
import { ref } from 'vue'
import VuMeter from './VuMeter.vue'
import EmberSparks from '../EmberSparks.vue'
import { useDeadline } from '../../composables/useDeadline.js'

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


defineEmits(['lock'])

// same source as the ON AIR lamp, so the panel and the bar cannot disagree
const { closesLabel, countdown, phase } = useDeadline()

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
    <EmberSparks v-if="onTheLine" />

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
    <div class="closes">
      <span>{{ phase === 'off' ? 'Voting closed' : 'Voting closes' }}</span>
      <b>{{ closesLabel }}</b>
    </div>
    <div v-if="phase !== 'off'" class="countdown" :class="phase">{{ countdown }}</div>
  </aside>
</template>

<style scoped>
.panel { --heat: 0; position: sticky; top: 92px; background: var(--ink); color: var(--white); border-radius: 14px; padding: 18px; display: grid; gap: 14px;
  box-shadow: 0 0 calc(32px * var(--heat)) rgba(255, 79, 46, calc(.4 * var(--heat)));
  transition: box-shadow .6s ease-out; }
.panel::after { content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  opacity: var(--heat); transition: opacity .6s ease-out;
  background: radial-gradient(132% 78% at 50% 116%, rgba(255, 92, 40, .62), rgba(255, 140, 60, .15) 46%, transparent 72%); }
.panel > *:not(.sparks) { position: relative; z-index: 1; }   /* .sparks is absolutely placed by EmberSparks */

/* down to the last point or two */
.panel.on-the-line { animation: panelPulse 1.15s ease-in-out infinite; }
.panel.on-the-line::after { animation: emberSwell 1.15s ease-in-out infinite; }
.panel.on-the-line .slab { animation: numThrob 1.15s ease-in-out infinite;
  transform-origin: left center; color: var(--sun); }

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
/* the readable half of what the lamp is saying */
.countdown { margin-top: -8px; text-align: right; font: 700 12px/1 "Work Sans", sans-serif;
  letter-spacing: .1em; text-transform: uppercase; color: var(--khaki-d); }
.countdown.final { color: var(--sun); }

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
