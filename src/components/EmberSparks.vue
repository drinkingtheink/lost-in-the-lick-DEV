<script setup>
/*
 * Sparks coming off the top edge of something running hot.
 *
 * Shared rather than copied: this is used by the points panel when your budget
 * is nearly spent and by the winning record on the reveal, and per the README
 * rule a look two components share cannot live in either of them.
 *
 * The host must be positioned. Colours come from custom properties so the
 * emitter works on either ground -- white sparks disappear on white stock, so
 * a light host overrides --spark-c.
 *
 * Positions are a fixed table rather than Math.random(): the burst must be
 * stable across re-renders, or it resamples every time the parent updates.
 * [x %, drift px, rise px, delay s, duration s, size px]
 */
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
</script>

<template>
  <div class="sparks" aria-hidden="true">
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
</template>

<style scoped>
/* sits above the host and lets clicks through; nothing here may clip */
.sparks { position: absolute; left: 10px; right: 10px; top: 0; height: 0;
  z-index: 6; pointer-events: none; }
.sparks span { position: absolute; bottom: 0; border-radius: 50%;
  background: var(--spark-a, var(--sun));
  box-shadow: 0 0 5px 1px var(--spark-a, var(--sun)), 0 0 14px 3px rgba(255, 79, 46, .85);
  animation-name: spark; animation-timing-function: cubic-bezier(.25, .6, .4, 1);
  animation-iteration-count: infinite; opacity: 0; }
.sparks span:nth-child(3n) { background: var(--spark-b, var(--hot));
  box-shadow: 0 0 6px 1px var(--spark-b, var(--hot)), 0 0 18px 4px rgba(255, 79, 46, .7); }
.sparks span:nth-child(4n) { background: var(--spark-c, var(--white));
  box-shadow: 0 0 7px 2px var(--sun), 0 0 20px 5px rgba(255, 140, 60, .7); }
</style>
