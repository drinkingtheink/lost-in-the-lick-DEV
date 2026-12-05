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
    <g class="pulse">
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

/* entry: each line slams down in turn */
.logo.in .line {
  transform-box: fill-box; transform-origin: center;
  animation: slam .55s cubic-bezier(.2, 1.6, .4, 1) both;
}
.logo.in .l2 { animation-delay: .22s; }
.logo.in .l3 { animation-delay: .4s; }
@keyframes slam {
  0% { opacity: 0; transform: translateY(-38%) scale(1.35); }
  60% { opacity: 1; }
  100% { opacity: 1; transform: none; }
}

/* exit: wind up, then throw the three lines off in different directions */
.logo.shiver { animation: shiver .07s linear infinite; }
@keyframes shiver {
  0% { transform: translate(0, 0); }
  25% { transform: translate(2px, -1px); }
  50% { transform: translate(-2px, 1px); }
  75% { transform: translate(1px, 2px); }
}
.logo.blast .line { transform-box: fill-box; transform-origin: center; }
.logo.blast .line.l1 { animation: blast1 .75s cubic-bezier(.25, .1, .7, .3) forwards; }
.logo.blast .line.l2 { animation: blast2 .6s cubic-bezier(.25, .1, .7, .3) forwards; }
.logo.blast .line.l3 { animation: blast3 .75s .05s cubic-bezier(.25, .1, .7, .3) forwards; }
@keyframes blast1 { from { opacity: 1; transform: none; } to { opacity: 0; transform: translate(-75%, -95%) rotate(-32deg) scale(1.25); } }
@keyframes blast2 { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateY(-170%) scale(2.4); } }
@keyframes blast3 { from { opacity: 1; transform: none; } to { opacity: 0; transform: translate(85%, -80%) rotate(28deg) scale(1.25); } }

@media (prefers-reduced-motion: reduce) {
  .logo, .logo .line { animation: none !important; }
}
</style>
