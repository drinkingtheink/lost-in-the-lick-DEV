<script setup>
/*
 * Owns the one piece of top-level state: whether the voting round is open.
 *
 * The splash stays mounted either way -- see the note in SplashScreen.vue.
 * The round itself lands in the next commit; for now entering just reveals a
 * placeholder so the hand-off can be verified end to end.
 */
import { ref } from 'vue'
import LogoDefs from './components/LogoDefs.vue'
import SplashScreen from './components/splash/SplashScreen.vue'

const inApp = ref(false)
const splash = ref(null)
</script>

<template>
  <LogoDefs />

  <SplashScreen
    ref="splash"
    :in-app="inApp"
    @enter-app="inApp = true"
    @leave-app="inApp = false"
  />

  <div v-if="inApp" class="round-placeholder">
    <h2>The voting round lands in the next commit.</h2>
    <button type="button" id="backToIntro" @click="splash.replay()">Replay the intro</button>
  </div>
</template>

<style scoped>
.round-placeholder {
  min-height: 100svh; display: grid; place-content: center; gap: 18px; justify-items: center;
  font-family: "Work Sans", Arial, sans-serif;
}
h2 { font-family: "Alfa Slab One", Georgia, serif; font-weight: 400; font-size: 22px; margin: 0; }
button {
  font: 600 14px/1 "Work Sans", sans-serif; min-height: 44px; padding: 0 22px; cursor: pointer;
  border: 3px solid var(--ink); border-radius: 999px; background: var(--paper); color: var(--ink);
}
</style>
