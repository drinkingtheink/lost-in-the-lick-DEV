<script setup>
defineProps({ on: { type: Boolean, default: false } })
</script>

<template>
  <div class="stamp" :class="{ on }" aria-hidden="true">
    Votes logged<small>SEE YOU AT THE REVEAL</small>
  </div>
</template>

<style scoped>
.stamp { position: fixed; left: 50%; top: 13%; z-index: 9; pointer-events: none; opacity: 0;
  transform: translate(-50%, 0) rotate(-12deg) scale(2.2); border: 6px solid var(--hot); color: var(--hot); border-radius: 12px;
  padding: 10px 22px; white-space: nowrap; font: 400 clamp(28px, 7vw, 54px)/1 "Alfa Slab One", Rockwell, Georgia, serif;
  background: rgba(244, 234, 211, .85); text-align: center;
  /* Leaving the page: lifts away over .35s, matched to the encore overlay's own
     fade so the stamp and the scene go together. */
  transition: opacity .35s ease-in, transform .35s ease-in; }
.stamp small { display: block; font: 700 13px/1.3 "Work Sans", sans-serif; letter-spacing: .14em; margin-top: 6px; }
/* The lit state is declared, not just animated. A `forwards` animation leaves the
   base style untouched, so on removal the transition has nothing to run from and
   the stamp snaps out. With the end state spelled out here the exit interpolates;
   the keyframes only supply the slam, and transitions are off while it plays. */
.stamp.on { opacity: 1; transform: translate(-50%, 0) rotate(-12deg) scale(1);
  transition: none; animation: stamp .38s cubic-bezier(.3, 1.6, .5, 1); }
@keyframes stamp {
  from { opacity: 0; transform: translate(-50%, 0) rotate(-12deg) scale(2.2); }
  to { opacity: 1; transform: translate(-50%, 0) rotate(-12deg) scale(1); }
}
</style>
