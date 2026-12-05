<script setup>
/*
 * Owns the one piece of top-level state: whether the voting round is open,
 * and relays the two moments where the screens talk to each other.
 *
 * The splash stays mounted either way -- see the note in SplashScreen.vue.
 */
import { ref } from 'vue'
import LogoDefs from './components/LogoDefs.vue'
import SplashScreen from './components/splash/SplashScreen.vue'
import VotingRound from './components/round/VotingRound.vue'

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

  <VotingRound
    v-if="inApp"
    @locked="splash?.encore()"
    @replay="splash?.replay()"
  />
</template>
