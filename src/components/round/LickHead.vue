<script setup>
/*
 * The Lick, shrunk to a 44px head, presiding over your budget.
 *
 * Drawn fresh rather than reusing the splash artwork. The real rocker is a few
 * kilobytes of path per limb, built to be read at 600px; none of that detail
 * survives at 44px, and referencing it with <use> would tie this to whatever
 * the splash engine happens to be doing to #top on that frame.
 *
 * Every id here is prefixed lk- because SVG ids are document-global and
 * RockerScene is always mounted -- it already owns #shades and #lensClip.
 *
 * He has four moods, and they are states rather than animations: the
 * reduced-motion kill-switch drops the bobbing and the glint, and what is left
 * still reads correctly, because the sweat and the lean are declared.
 */
import { computed } from 'vue'

const props = defineProps({
  left: { type: Number, required: true },
  locked: { type: Boolean, default: false },
  onTheLine: { type: Boolean, default: false },
})

const mood = computed(() => {
  if (props.locked) return 'locked'      // done, and nothing left to decide
  if (props.left === 0) return 'done'    // every point placed, not yet committed
  if (props.onTheLine) return 'line'     // one or two left and the room is watching
  return 'easy'                          // plenty in hand
})
</script>

<template>
  <svg class="lick" :class="mood" viewBox="0 0 100 118" aria-hidden="true">
    <defs>
      <clipPath id="lk-lens">
        <path d="M22 50 H47 V66 Q47 72 41 72 H28 Q22 72 22 66 Z" />
        <path d="M51 50 H79 V67 Q79 73 73 73 H57 Q51 73 51 67 Z" />
      </clipPath>
    </defs>

    <g class="bob">
      <!-- the head: the top of him, not a scaled-down whole -->
      <path
        class="dome"
        d="M18 114 C11 86 12 50 26 29 C38 10 63 5 75 20 C89 37 88 78 84 114 Z"
        fill="#ff8da1" stroke="#0c0c0c" stroke-width="5" stroke-linejoin="round"
      />
      <!-- light from the upper left, same direction as the splash -->
      <path class="gloss" d="M33 25 C27 32 24 40 23 48" fill="none" stroke="#fff"
            stroke-width="5" stroke-linecap="round" opacity=".85" />

      <g class="shades">
        <rect x="14" y="43" width="74" height="9" rx="4" fill="#0c0c0c" />
        <path d="M22 50 H47 V66 Q47 72 41 72 H28 Q22 72 22 66 Z" fill="#0c0c0c" />
        <path d="M51 50 H79 V67 Q79 73 73 73 H57 Q51 73 51 67 Z" fill="#0c0c0c" />
        <ellipse cx="30" cy="57" rx="4.6" ry="3.6" fill="#fff" />
        <ellipse cx="60" cy="57" rx="4.6" ry="3.6" fill="#fff" />
        <g clip-path="url(#lk-lens)">
          <rect class="glint" x="-26" y="40" width="13" height="40" fill="#fff" opacity=".65" transform="skewX(-22)" />
        </g>
      </g>

      <!-- only when he is actually sweating it -->
      <g class="sweat">
        <path d="M86 24 C86 24 79 33 79 38 a7 7 0 0 0 14 0 C93 33 86 24 86 24 Z"
              fill="#7fd3ff" stroke="#0c0c0c" stroke-width="3.4" stroke-linejoin="round" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.lick { width: 44px; height: auto; flex: none; overflow: visible; }

/* RESTING STATES -- declared, so they survive the reduced-motion kill-switch */
.bob { transform-origin: 50px 114px; }
.sweat { opacity: 0; transform-origin: 86px 30px; }
.glint { opacity: 0; }

/* plenty in hand: upright, breathing */
.easy .bob { animation: lickBreathe 3.6s ease-in-out infinite; }

/* one or two left: leaning in, sweating, and it will not keep still */
.line .bob { transform: rotate(-5deg); animation: lickStrain .16s linear infinite; }
.line .sweat { opacity: 1; animation: lickDrip 1.5s ease-in infinite; }

/* all placed, not yet locked: straightens up and the shades catch the light */
.done .bob { animation: lickBreathe 3.6s ease-in-out infinite; }
.done .glint, .locked .glint { animation: lickGlint 2.6s ease-out infinite; }

/* committed: still, satisfied, no bob at all */
.locked .bob { transform: none; }

@keyframes lickBreathe { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.5px); } }
@keyframes lickStrain {
  0%, 100% { transform: rotate(-5deg) translate(0, 0); }
  25%      { transform: rotate(-5.6deg) translate(.5px, -.4px); }
  75%      { transform: rotate(-4.4deg) translate(-.5px, .3px); }
}
@keyframes lickDrip {
  0%      { opacity: 0; transform: translateY(-3px) scale(.6); }
  25%     { opacity: 1; transform: translateY(0) scale(1); }
  70%     { opacity: 1; transform: translateY(16px) scale(.9); }
  100%    { opacity: 0; transform: translateY(30px) scale(.6); }
}
@keyframes lickGlint {
  0%    { opacity: 0; transform: translateX(0) skewX(-22deg); }
  12%   { opacity: .65; }
  45%   { opacity: 0; transform: translateX(118px) skewX(-22deg); }
  100%  { opacity: 0; transform: translateX(118px) skewX(-22deg); }
}
</style>
