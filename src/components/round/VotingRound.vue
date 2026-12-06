<script setup>
/*
 * The voting round. State lives in useVotingRound(); this just lays it out.
 *
 * Locking in emits 'locked', which App.vue forwards to the splash so the
 * rocker drops back on stage, and the stamp lands with him.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import StationBar from './StationBar.vue'
import CrateShot from './CrateShot.vue'
import TunerDial from './TunerDial.vue'
import RecordCard from './RecordCard.vue'
import Avatar from '../Avatar.vue'
import PointsPanel from './PointsPanel.vue'
import LockStamp from './LockStamp.vue'
import StyleGuide from '../StyleGuide.vue'
import { useVotingRound } from '../../composables/useVotingRound.js'
import { TRACKS, LABEL_INK, catalogueNo, MEMBERS } from '../../data/tracks.js'

const emit = defineEmits(['locked', 'lock-state', 'replay', 'reveal', 'standings'])

// destructured so the template gets auto-unwrapped refs rather than r.x.value
const {
  pts, notes, locked, spinning,
  spent, left, heat, canLock, onTheLine, leftLabel, lockLabel, ticker,
  give, toggleSpin, toggleLock, setNote,
} = useVotingRound()

const panel = ref(null)
const stamped = ref(false)
const root = ref(null)

/*
 * The round normally fades in on the .app { animation: appIn } rule, but the
 * reduced-motion kill-switch suppresses it -- which would leave the splash's
 * fade-out handing over to a hard cut. An opacity fade is the sanctioned
 * substitute for motion, so drive it through the Web Animations API, which
 * the CSS kill-switch does not reach.
 */
onMounted(() => {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  root.value?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' })
})

let stampIn = null
let stampOut = null

function onGive(id, n) {
  // false means the click would have overspent -- flash the remaining budget
  if (!give(id, n)) panel.value?.flash()
}

function onLock() {
  toggleLock()
  clearTimeout(stampIn)
  clearTimeout(stampOut)
  stamped.value = false
  emit('lock-state', locked.value)   // the nav lights up, and unlights again
  if (!locked.value) return
  emit('locked')                                       // bring him back on stage
  stampIn = setTimeout(() => { stamped.value = true }, 640)   // lands with him
  stampOut = setTimeout(() => { stamped.value = false }, 2500)
}

onBeforeUnmount(() => { clearTimeout(stampIn); clearTimeout(stampOut) })
</script>

<template>
  <div ref="root" class="app">
    <StationBar :ticker="ticker" />

    <section class="round">
      <CrateShot />
      <div class="round-in">
        <div class="league">
          <b>The Wednesday Crew</b><span>Round 4 of 10</span>
          <!-- Who is playing. Names only, in alphabetical order: during the
               round nothing here may hint at who submitted what, or at how
               they are doing. See MEMBERS in tracks.js. -->
          <span class="crew">
            <Avatar v-for="m in MEMBERS" :key="m" :name="m" size="sm" on-dark labelled class="face" />
            <em>{{ MEMBERS.length }} listeners</em>
          </span>
        </div>
        <h1>Killer <em>Licks</em></h1>
        <p class="prompt">
          Submit a song built on a guitar lick you can't stop humming. Riffs, hooks,
          a solo you'd air-guitar in traffic.
        </p>
        <TunerDial @open="$emit('standings')" />
      </div>
    </section>

    <div class="main">
      <section>
        <div class="listhead">
          <h2>The crate</h2>
          <p>Sample round · titles are real, the league is made up</p>
        </div>
        <div class="crate" :class="{ locked: locked }">
          <RecordCard
            v-for="(track, i) in TRACKS"
            :key="track.id"
            :track="track"
            :cat="catalogueNo(i)"
            :ink="LABEL_INK[track.id]"
            :points="pts[track.id] || 0"
            :note="notes[track.id] || ''"
            :spinning="spinning === track.id"
            :locked="locked"
            @give="onGive"
            @spin="toggleSpin"
            @note="setNote"
          />
        </div>
      </section>

      <PointsPanel
        ref="panel"
        :spent="spent"
        :left="left"
        :heat="heat"
        :left-label="leftLabel"
        :lock-label="lockLabel"
        :can-lock="canLock"
        :locked="locked"
        :on-the-line="onTheLine"
        @lock="onLock"
      />
    </div>

    <!-- Teleported out of .app on purpose: .app carries a *filling* opacity
         animation (appIn), which makes it a permanent stacking context, so a
         stamp left inside it paints under the fixed .encore overlay no matter
         how high its z-index goes. At body level it clears the encore. -->
    <Teleport to="body">
      <LockStamp :on="stamped" />
    </Teleport>

    <StyleGuide />

    <footer class="foot">
      <button class="back" type="button" @click="$emit('replay')">Replay the intro</button>
    </footer>
  </div>
</template>

<style scoped>
/* VOICE   vintage record store meets AM radio booth: warm, scrappy, a little nerdy
   IDEA    every submission is an anonymous white-label promo record; you're the DJ picking airplay
   PICTURE sleeves with records sliding out, a tuner dial for rounds, a VU meter for your points
   COLOUR  black + station orange + khaki card stock, and each record pressed on its
           own label ink (--label) off the :root palette -- magenta is reserved for YOU.
           Everything chrome stays orange-and-black; the colour lives on the records.
   TEXTURE the splash's halftone screen, on the sleeves and the VU face only (.ht)
   TYPE    Alfa Slab One (shop-sign slab) for display, Work Sans for reading */
.app { min-height: 100svh; background: var(--paper-grain), var(--paper); background-blend-mode: soft-light; color: var(--ink);
  font: 16px/1.5 "Work Sans", "Helvetica Neue", Arial, sans-serif; animation: appIn .5s ease-out both; }

/* round header + tuner. A crate photo is dealt in behind it on every visit. */
.round { position: relative; isolation: isolate; overflow: hidden;
  background: var(--khaki); border-bottom: 3px solid var(--ink);
  min-height: clamp(260px, 34vh, 380px); display: grid; align-content: center;
  padding: clamp(20px, 3vw, 36px) max(4vw, 16px) 18px; }
.round-in { position: relative; z-index: 1; max-width: 1180px; margin: 0 auto; display: grid; gap: 14px; }
.league { font-weight: 600; font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px 16px;
  color: var(--khaki); text-shadow: 0 1px 8px rgba(12, 12, 12, .7); }
.league b { background: var(--paper); color: var(--ink); padding: 2px 8px; border-radius: 4px; font-weight: 700; text-shadow: none; }
/* overlapped into a stack, the way a row of sleeves leans in a crate */
.crew { display: flex; align-items: center; gap: 8px; }
.crew .face { margin-right: -7px; }
.crew .face:last-of-type { margin-right: 0; }
.crew em { font-style: normal; margin-left: 6px; }
.round h1 { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400; margin: 0;
  font-size: clamp(34px, 5vw, 52px); line-height: 1.05; text-wrap: balance;
  color: var(--white); text-shadow: 0 3px 18px rgba(12, 12, 12, .6); }
.round h1 em { font-style: normal; color: var(--hot); -webkit-text-stroke: 1.5px var(--ink); paint-order: stroke fill; }
.prompt { max-width: 62ch; margin: 0; font-size: 17px; color: rgba(255, 253, 247, .9);
  text-shadow: 0 2px 12px rgba(12, 12, 12, .75); }

/* layout */
.main { max-width: 1180px; margin: 0 auto; padding: clamp(20px, 3vw, 36px) max(4vw, 16px) 120px;
  display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: clamp(20px, 3vw, 40px); align-items: start; }
.listhead { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; flex-wrap: wrap; margin-bottom: 14px; }
.listhead h2 { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400; margin: 0; font-size: 26px; }
.listhead p { margin: 0; font-size: 14px; color: var(--sepia); }
.crate { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr)); gap: 18px; position: relative; }
.crate.locked :deep(.track) { filter: saturate(.6); }

.foot { text-align: center; padding: 30px 16px 40px; font-size: 13px; color: var(--sepia); }
.back { background: none; border: 0; font: 600 14px/1 "Work Sans", sans-serif; text-decoration: underline; cursor: pointer; color: var(--ink); min-height: 44px; }
.back:focus-visible { outline: 3px solid var(--hot); outline-offset: 2px; }

@media (max-width: 860px) {
  .main { grid-template-columns: minmax(0, 1fr); padding-bottom: 24px; }
  .foot { padding-bottom: 110px; }
}
@media (max-width: 760px) {
  .round { min-height: clamp(190px, 24vh, 250px); }
}
</style>
