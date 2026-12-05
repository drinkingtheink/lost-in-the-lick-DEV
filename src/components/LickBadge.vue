<script setup>
/*
 * The Lick, small enough to print on a record label.
 *
 * Deliberately NOT the splash rig. That one is a traced 814x860 scene whose
 * shoes carry a hundred-odd control points each and whose legs do not exist
 * until the engine draws them every frame -- none of which survives being put
 * in a 40px circle. This is the same character redrawn as a badge: the shapes
 * that actually identify him at that size are the tongue, the shades and the
 * stance, so that is all there is. No guitar, no cigarette; both become smudges
 * under 6px and the glasses are what people recognise.
 *
 * The trousers take --label from whatever the host sets, so each record in the
 * crate gets him in its own sleeve ink.
 */
</script>

<template>
  <svg class="lick" viewBox="0 0 100 158" aria-hidden="true" focusable="false">
    <!-- Proportions taken off the splash rig rather than guessed: the body is
         about 1.45 times as tall as it is wide, the shades cover a quarter of
         its height and start a third of the way down, and well over a third of
         the pink sits BELOW the lenses. Getting any of those wrong turns him
         from a tongue in sunglasses into a lump in goggles.

         Back to front: legs, shoes over the ankles, the waist block, then the
         body over the waist so the join reads as a waistline instead of two
         shapes meeting. Shades last; they sit on top of everything. -->
    <g stroke="#0c0c0c" stroke-width="4" stroke-linejoin="round">
      <rect class="pants" x="28" y="116" width="13" height="24" rx="5" />
      <rect class="pants" x="59" y="116" width="13" height="24" rx="5" />

      <rect x="16" y="136" width="28" height="16" rx="7" fill="#fffdf7" />
      <rect x="56" y="136" width="28" height="16" rx="7" fill="#fffdf7" />

      <path class="pants" d="M26 88 H74 V114 C74 118 71 120 67 120 H33 C29 120 26 118 26 114 Z" />

      <path
        fill="#ff8da1"
        d="M17 42 C17 15 29 4 50 4 C71 4 83 15 83 42 L83 82 C83 91 76 96 67 96 L33 96 C24 96 17 91 17 82 Z"
      />
    </g>

    <!-- the gloss the big one has, down to a single stroke -->
    <path d="M27 27 C28 18 34 12 43 10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" />

    <g stroke="#0c0c0c" stroke-width="4" stroke-linejoin="round" fill="#0c0c0c">
      <rect x="15" y="39" width="30" height="18" rx="6" />
      <rect x="55" y="39" width="30" height="18" rx="6" />
      <rect x="10" y="30" width="80" height="10" rx="5" />
    </g>
    <ellipse cx="24" cy="46" rx="4.2" ry="3.2" fill="#fffdf7" />
    <ellipse cx="64" cy="46" rx="4.2" ry="3.2" fill="#fffdf7" />
  </svg>
</template>

<style scoped>
.lick { display: block; overflow: visible; }
/* the one thing the host colours */
.pants { fill: var(--label, var(--ink)); }
</style>
