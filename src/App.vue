<script setup>
/*
 * Which screen is up, and the handful of moments where screens talk to
 * each other.
 *
 * A plain view switch rather than vue-router, on purpose: the splash has to
 * stay mounted so the encore can re-parent .stage into its fixed overlay, so a
 * router would need the splash deliberately outside the router-view. There is
 * also no backend yet, so a shareable URL would be a URL that lies -- it would
 * deep-link into sample state that resets on reload. Worth revisiting when
 * either of those stops being true.
 */
import { ref } from 'vue'
import LogoDefs from './components/LogoDefs.vue'
import SplashScreen from './components/splash/SplashScreen.vue'
import VotingRound from './components/round/VotingRound.vue'
import RevealPage from './components/reveal/RevealPage.vue'

const view = ref('splash')        // 'splash' | 'round' | 'reveal'
const splash = ref(null)
const yourVotes = ref({})         // carried from the round into the reveal

function toReveal(votes) {
  yourVotes.value = { ...votes }
  view.value = 'reveal'
  window.scrollTo(0, 0)
}
</script>

<template>
  <LogoDefs />

  <SplashScreen
    ref="splash"
    :in-app="view !== 'splash'"
    @enter-app="view = 'round'"
    @leave-app="view = 'splash'"
  />

  <VotingRound
    v-if="view === 'round'"
    @locked="splash?.encore()"
    @replay="splash?.replay()"
    @reveal="toReveal"
  />

  <RevealPage
    v-else-if="view === 'reveal'"
    :your-votes="yourVotes"
    @back="view = 'round'"
  />
</template>
