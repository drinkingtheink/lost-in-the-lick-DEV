<script setup>
import TheLogo from '../TheLogo.vue'

defineProps({
  ticker: { type: String, required: true },
  initials: { type: String, default: 'JH' },
})
</script>

<template>
  <header class="bar">
    <TheLogo class="mark" phase="still" />
    <div class="onair" aria-hidden="true"><i></i><span>ON AIR</span></div>
    <div class="ticker" aria-live="polite"><span>{{ ticker }}</span></div>
    <div class="who" title="You">{{ initials }}</div>
  </header>
</template>

<style scoped>
.bar { background: var(--ink); color: var(--white); display: flex; align-items: center; gap: 18px;
  padding: 10px max(4vw, 16px); position: sticky; top: 0; z-index: 5; border-bottom: 4px solid var(--hot); }
.mark { height: 44px; width: auto; flex: none; --logo-ink: var(--white); }
.onair { display: flex; align-items: center; gap: 8px; font: 700 12px/1 "Work Sans", sans-serif; letter-spacing: .14em;
  padding: 7px 10px; border: 2px solid var(--hot); border-radius: 6px; color: var(--hot); flex: none; }
.onair i { width: 10px; height: 10px; border-radius: 50%; background: var(--hot); box-shadow: 0 0 10px var(--hot); animation: lamp 1.6s ease-in-out infinite; }
@keyframes lamp { 50% { opacity: .35; box-shadow: none; } }
.ticker { flex: 1; min-width: 0; overflow: hidden; background: var(--ink-2); border: 2px solid var(--ink-3); border-radius: 6px;
  color: #ffb38f; font: 600 14px/1 "Work Sans", sans-serif; letter-spacing: .06em; padding: 9px 0; white-space: nowrap; }
.ticker span { display: inline-block; padding-left: 100%; animation: tick 16s linear infinite; }
@keyframes tick { to { transform: translateX(-100%); } }
/* The text starts parked off to the right and only the scroll walks it into
   view, so with animations suppressed the ticker read as an empty box. Park it
   at the left instead and let overflow clip whatever does not fit. */
@media (prefers-reduced-motion: reduce) {
  .ticker span { padding-left: 0; }
}
.who { flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--khaki); color: var(--ink);
  display: grid; place-items: center; font: 700 14px/1 "Work Sans", sans-serif; border: 2px solid var(--white); }

@media (max-width: 600px) {
  .bar { gap: 10px; }
  .mark { height: 34px; }
  .onair span { display: none; }
}
</style>
