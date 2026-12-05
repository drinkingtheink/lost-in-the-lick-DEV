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
import { provide, ref } from 'vue'
import LogoDefs from './components/LogoDefs.vue'
import SplashScreen from './components/splash/SplashScreen.vue'
import VotingRound from './components/round/VotingRound.vue'
import RevealPage from './components/reveal/RevealPage.vue'
import StandingsPage from './components/standings/StandingsPage.vue'

const view = ref('splash')        // 'splash' | 'round' | 'reveal' | 'standings'
const splash = ref(null)
const yourVotes = ref({})         // carried from the round into the reveal

function go(next) {
  view.value = next
  window.scrollTo(0, 0)           // these are long pages; never land mid-route
}

/* The station bar is on every inner screen and is where navigation lives, so
   it injects this rather than each page passing it down. */
provide('litl-nav', { current: view, go })

function toReveal(votes) {
  yourVotes.value = { ...votes }
  go('reveal')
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
    @standings="go('standings')"
  />

  <RevealPage
    v-else-if="view === 'reveal'"
    :your-votes="yourVotes"
    @back="go('round')"
  />

  <StandingsPage
    v-else-if="view === 'standings'"
    @back="go('round')"
  />
</template>
