<script setup>
/*
 * The stacked wordmark: an offset "ghost" copy behind an ink copy, three lines deep.
 * Paths come from <LogoDefs>, which must be mounted once somewhere in the document.
 *
 * Variants are driven by custom properties rather than props, so a parent can
 * restyle it from its own scoped CSS without needing :deep():
 *   --logo-ghost  the offset copy   (default: station orange)
 *   --logo-ink    the front copy    (default: black)
 *
 * `phase` only drives animation state, which the splash's exit sequence owns.
 */
defineProps({
  // the splash scales this group on every beat; other uses leave it unset so
  // the document never carries a duplicate id
  pulseId: { type: String, default: null },
  // 'in'  slam each line down on entry
  // 'still'  no entry animation (the bar and any static use)
  // 'shiver' | 'blast'  the exit sequence, driven by the splash engine
  phase: {
    type: String,
    default: 'in',
    validator: v => ['in', 'still', 'shiver', 'blast'].includes(v),
  },
})
</script>

<template>
  <svg
    class="logo"
    :class="phase"
    viewBox="0 0 611 309"
    role="img"
    aria-label="Lost in the Lick"
  >
    <g class="pulse" :id="pulseId">
      <g class="line l1"><use href="#lg1" class="ghost" x="6" y="6" /><use href="#lg1" class="ink" /></g>
      <g class="line l2"><use href="#lg2" class="ghost" x="4" y="4" /><use href="#lg2" class="ink" /></g>
      <g class="line l3"><use href="#lg3" class="ghost" x="6" y="6" /><use href="#lg3" class="ink" /></g>
    </g>
  </svg>
</template>

<style scoped>
.logo { overflow: visible; }
.logo .ghost { fill: var(--logo-ghost, var(--hot)); }
.logo .ink { fill: var(--logo-ink, #000); }

/* entry: each line slams down in turn (keyframes live in assets/animations.css) */
.logo.in .line {
  transform-box: fill-box; transform-origin: center;
  animation: slam .55s cubic-bezier(.2, 1.6, .4, 1) both;
}
.logo.in .l2 { animation-delay: .22s; }
.logo.in .l3 { animation-delay: .4s; }

/* exit: wind up, then throw the three lines off in different directions */
.logo.shiver { animation: shiver .07s linear infinite; }
.logo.blast .line { transform-box: fill-box; transform-origin: center; }
.logo.blast .line.l1 { animation: blast1 .75s cubic-bezier(.25, .1, .7, .3) forwards; }
.logo.blast .line.l2 { animation: blast2 .6s cubic-bezier(.25, .1, .7, .3) forwards; }
.logo.blast .line.l3 { animation: blast3 .75s .05s cubic-bezier(.25, .1, .7, .3) forwards; }

@media (prefers-reduced-motion: reduce) {
  .logo, .logo .line { animation: none !important; }
}
</style>
