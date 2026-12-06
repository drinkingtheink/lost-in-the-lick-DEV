<script setup>
/*
 * The station bar, and the app's navigation.
 *
 * The nav arrives by inject rather than props: it is on every inner screen, so
 * prop-drilling `current` and a handler through three unrelated pages would be
 * three copies of plumbing none of them care about. App.vue provides it.
 *
 * The default is null so the pages still render on their own -- a scratch
 * harness that mounts one page without App.vue gets a bar with no nav rather
 * than a crash.
 */
import { computed, inject } from 'vue'
import { useDeadline } from '../../composables/useDeadline.js'
import TheLogo from '../TheLogo.vue'
import Avatar from '../Avatar.vue'
import { YOU } from '../../data/tracks.js'

const nav = inject('litl-nav', null)

/* The lamp is the deadline. It used to be aria-hidden decoration pulsing at a
   fixed rate, which is a lot of visual weight carrying no information. */
const { phase, countdown, closesLabel } = useDeadline()
const current = computed(() => nav?.current.value)
const resultsIn = computed(() => !!nav?.resultsIn?.value)

const LINKS = [
  { view: 'round', label: 'The crate' },
  { view: 'reveal', label: 'Reveal' },
  { view: 'standings', label: 'Standings' },
]

defineProps({
  ticker: { type: String, required: true },
})
</script>

<template>
  <header class="bar">
    <!-- The wordmark is the way back to the splash, which is the convention
         everywhere else on the web. It is only a button when there is a nav
         to act on: mounted bare in a harness it stays inert artwork rather
         than a control that does nothing. The aria-label names the ACTION,
         because TheLogo's own role="img" would otherwise make the button
         announce as just "Lost in the Lick". -->
    <button
      v-if="nav"
      class="home"
      type="button"
      aria-label="Lost in the Lick — back to the start"
      @click="nav.home()"
    >
      <TheLogo class="mark" phase="still" />
    </button>
    <TheLogo v-else class="mark" phase="still" />
    <div
      class="onair"
      :class="phase"
      :title="phase === 'off' ? `Voting closed ${closesLabel}` : `Voting closes ${closesLabel}, ${countdown}`"
    >
      <i aria-hidden="true"></i>
      <span>{{ phase === 'off' ? 'OFF AIR' : 'ON AIR' }}</span>
      <!-- the number only appears when it starts to matter -->
      <b v-if="phase === 'final'">{{ countdown }}</b>
    </div>

    <nav v-if="nav" class="nav" aria-label="Sections">
      <button
        v-for="l in LINKS"
        :key="l.view"
        type="button"
        :class="{ on: current === l.view, fresh: l.view === 'reveal' && resultsIn && current !== 'reveal' }"
        :aria-current="current === l.view ? 'page' : undefined"
        @click="nav.go(l.view)"
      >
        {{ l.label }}<i v-if="l.view === 'reveal' && resultsIn && current !== 'reveal'" class="lamp"></i>
        <span v-if="l.view === 'reveal' && resultsIn && current !== 'reveal'" class="sr"> — results are in</span>
      </button>
    </nav>
    <div class="ticker" aria-live="polite"><span>{{ ticker }}</span></div>
    <Avatar :name="YOU" on-dark labelled />
  </header>
</template>

<style scoped>
.bar { background: var(--ink); color: var(--white); display: flex; align-items: center; gap: 18px;
  padding: 10px max(4vw, 16px); position: sticky; top: 0; z-index: 5; border-bottom: 4px solid var(--hot); }
.mark { height: 44px; width: auto; flex: none; --logo-ink: var(--white); }

/* No chrome -- it has to read as the wordmark, not as a button sitting in the
   bar. The affordance is the ghost copy warming from hot to sun on hover,
   which is the logo's own vocabulary rather than a borrowed hover plate. */
.home { appearance: none; background: none; border: 0; padding: 0; margin: 0;
  display: flex; cursor: pointer; flex: none; border-radius: 4px; }
/* The ghost SNAPS from hot to sun; it is not transitioned, and deliberately
   not. A custom property does not interpolate without @property, and
   registering --logo-ghost would be worse than the snap: TheLogo reads it as
   `var(--logo-ghost, var(--hot))`, and a registered property always has a
   value, so the fallback every other use of the logo relies on would stop
   resolving. A hard cut is the house style anyway. */
.home:hover { --logo-ghost: var(--sun); }
.home:active .mark { transform: translateY(1px); }
.home:focus-visible { outline: 2px solid var(--sun); outline-offset: 3px; }
.onair { display: flex; align-items: center; gap: 8px; font: 700 12px/1 "Work Sans", sans-serif; letter-spacing: .14em;
  padding: 7px 10px; border: 2px solid var(--hot); border-radius: 6px; color: var(--hot); flex: none; }
.onair i { width: 10px; height: 10px; border-radius: 50%; background: var(--hot); box-shadow: 0 0 10px var(--hot); animation: lamp 1.6s ease-in-out infinite; }
@keyframes lamp { 50% { opacity: .35; box-shadow: none; } }
.onair b { font-weight: 700; letter-spacing: .06em; opacity: .85; }

/* FOUR PHASES. Each declares its own lit state and only the blink rate is
   animated, so suppressing motion still leaves the phase readable -- and the
   label itself changes at close, so none of this is colour alone. */
.onair.today i { animation-duration: 1s; }
.onair.final { border-color: var(--sun); color: var(--sun); }
.onair.final i { background: var(--sun); box-shadow: 0 0 12px var(--sun);
  animation: lampSoon .5s steps(2, end) infinite; }
.onair.off { border-color: var(--ink-3); color: var(--sepia); }
.onair.off i { background: var(--ink-3); box-shadow: none; animation: none; }
/* Where you are and where else you can go. Marked with colour AND an underline,
   so it does not rely on colour alone. */
.nav { display: flex; gap: 2px; flex: none; }
.nav button { appearance: none; background: none; border: 0; cursor: pointer; position: relative;
  font: 700 12px/1 "Work Sans", sans-serif; letter-spacing: .1em; text-transform: uppercase;
  color: var(--khaki); padding: 10px 11px; border-radius: 5px; white-space: nowrap;
  transition: color .15s, background .15s; }
.nav button:hover { color: var(--white); background: rgba(255, 253, 247, .09); }
/* Results are waiting. The round's footer used to announce this, but it sat at
   the bottom of a long crate while the stamp fired at the top; here it rides
   the sticky bar on every screen. Same lamp language as ON AIR. */
.nav button.fresh { color: var(--sun); }
.lamp { width: 7px; height: 7px; margin-left: 6px; border-radius: 50%; display: inline-block;
  background: var(--sun); box-shadow: 0 0 8px var(--sun); vertical-align: middle;
  animation: lamp 1.6s ease-in-out infinite; }
.sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

.nav button.on { color: var(--hot); }
.nav button.on::after { content: ""; position: absolute; left: 11px; right: 11px; bottom: 3px;
  height: 2px; background: var(--hot); border-radius: 2px; }
.nav button:focus-visible { outline: 2px solid var(--hot); outline-offset: 2px; }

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
/* The avatar used to be a local .who: a khaki disc with hardcoded initials,
   which meant the one face that is definitely you was the only one on the
   whole app not pressed in --punch. It is the shared <Avatar> now, and the
   initials come off YOU rather than a prop default that could disagree with
   every other name on screen. */

/* The ticker is decorative and the nav is not, so the ticker goes first. */
@media (max-width: 860px) {
  .ticker { display: none; }
  .nav { flex: 1; justify-content: flex-end; }
}
@media (max-width: 600px) {
  .bar { gap: 8px; }
  .mark { height: 34px; }
  .onair span { display: none; }
  .nav { gap: 0; }
  .nav button { padding: 10px 7px; letter-spacing: .04em; font-size: 11px; }
}
</style>
