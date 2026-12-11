<script setup>
/*
 * The gig-poster splash: wordmark, the rocker on stage, and the Enter CTA.
 *
 * Everything that moves is driven by useSplashStage(), which queries ids within
 * this component's root. That is why the ids below (#logo, #enter, #iris,
 * #encore) are kept verbatim from the prototype -- the engine looks them up.
 */
import { ref, watch, onBeforeUnmount } from 'vue'
import TheLogo from '../TheLogo.vue'
import RockerScene from './RockerScene.vue'
import { useSplashStage, MOVE_CONTROLS } from '../../composables/useSplashStage.js'
import { useDeadline } from '../../composables/useDeadline.js'
import { GUITARS, guitar, setGuitar } from '../../composables/useGuitar.js'
import { FINISHES, finish, setFinish } from '../../composables/useFinish.js'

const emit = defineEmits(['enter-app', 'leave-app'])

// The splash stays mounted once the round opens: the encore re-parents .stage
// into the fixed #encore overlay, and the engine keeps owning the iris. This
// mirrors the prototype's body.in-app, which hid the rows rather than removing
// them. Unmounting here would tear down the engine mid-timeline.
defineProps({ inApp: { type: Boolean, default: false } })

const root = ref(null)

const stage = useSplashStage(root, {
  onEnterApp: () => emit('enter-app'),
  onLeaveApp: () => emit('leave-app'),
})

/* The rocker reads the same deadline the ON AIR lamp does, so the mascot is
   tied to real state rather than decorating around it: he winds up as voting
   closes and winds down once it has. immediate, because the phase is already
   correct on mount and nothing else would tell him until it next changed. */
const { phase } = useDeadline()
watch(phase, p => stage.setMood(p), { immediate: true })

/* MAKE HIM DO A THING. The engine starts a move on the next BEAT, not on the
   click, so there is up to half a second where nothing has happened yet --
   long enough to read as a dead button. `fired` fills the button for that
   gap. It is not a toggle and does not track the move: the move itself is on
   screen, and the button has no business claiming to know when it ends.
   play() returns false while the exit or encore owns the rig, in which case
   the button correctly does nothing and does not pretend otherwise. */
const fired = ref(null)
let firedTimer = null
function makeHim(id) {
  if (!stage.play(id)) return
  fired.value = id
  clearTimeout(firedTimer)
  firedTimer = setTimeout(() => { fired.value = null }, 550)
}
onBeforeUnmount(() => clearTimeout(firedTimer))

// the round calls this when votes are locked, to bring him back for an encore
defineExpose({ encore: stage.encore, replay: stage.replay })
</script>

<template>
  <div ref="root" class="splash" :class="{ 'in-app': inApp }">
    <h1 class="wordmark">
      <TheLogo id="logo" pulse-id="logoPulse" phase="in" />
    </h1>

    <main class="stage">
      <RockerScene />
    </main>

    <div class="cta">
      <button class="enter" id="enter" type="button">Enter</button>
      <p class="tip">Tap the rocker to make him shred</p>

      <!-- Below Enter, not above it: this is a thing to fiddle with once you
           have noticed him, never the first decision on the page. -->
      <fieldset class="rack">
        <legend>His axe</legend>
        <button
          v-for="g in GUITARS"
          :key="g.id"
          type="button"
          class="pick"
          :class="{ on: guitar === g.id }"
          :aria-pressed="guitar === g.id"
          @click="setGuitar(g.id)"
        >{{ g.name }}</button>
      </fieldset>

      <!-- SWATCHES, NOT NAMED PILLS. Eight finishes as eight words would be
           wider than the rack above and ask you to read a colour; the whole
           point of a finish is that you choose it by looking. Each swatch is
           a real <rect> filled from the same paint the guitar uses, so a
           sunburst swatch IS the sunburst rather than a CSS impression of it.
           The name lives in aria-label and title, so it is available to a
           screen reader and on hover without being on screen. -->
      <fieldset class="rack finishes">
        <legend>Finish</legend>
        <button
          v-for="f in FINISHES"
          :key="f.id"
          type="button"
          :class="['swatch', 'fin-' + f.id, { on: finish === f.id }]"
          :aria-pressed="finish === f.id"
          :aria-label="f.name"
          :title="f.name"
          @click="setFinish(f.id)"
        ><svg viewBox="0 0 10 10" aria-hidden="true"><rect width="10" height="10" rx="5" /></svg></button>
      </fieldset>

      <fieldset class="rack">
        <legend>Make him</legend>
        <button
          v-for="m in MOVE_CONTROLS"
          :key="m.id"
          type="button"
          class="pick"
          :class="{ on: fired === m.id }"
          @click="makeHim(m.id)"
        >{{ m.label }}</button>
      </fieldset>
    </div>

    <!-- lifted out of the page and shown over the round, so he can drop back in -->
    <div class="encore" id="encore" hidden aria-hidden="true"></div>

    <div class="iris" id="iris" hidden>
      <TheLogo class="iris-logo" phase="still" />
    </div>
  </div>
</template>

<style scoped>
/* the three-row poster layout that used to live on <body> */
.splash {
  min-height: 100svh; height: 100svh;
  display: grid; grid-template-rows: auto minmax(0, 1fr) auto;
  justify-items: center; overflow: hidden;
  padding: clamp(14px, 3.5vh, 40px) 16px clamp(16px, 4vh, 44px);
}

.wordmark { margin: 0; line-height: 0; }
.logo { width: min(86vw, 470px, 27vh * 1.98); height: auto; }

/* round is open: collapse the poster rows but keep the fixed overlays alive */
.splash.in-app { display: block; justify-items: normal; height: auto; min-height: 0; overflow: visible; padding: 0; }
.splash.in-app > .wordmark,
.splash.in-app > .stage,
.splash.in-app > .cta { display: none; }

.stage {
  /* Above the iris: the orange grows BEHIND him, so he is silhouetted against
     it on his way out rather than being swallowed by it. The engine fades the
     backdrop as the circle passes it, or the sun's outline would be left
     floating on the orange -- only #rig flies off, the sun stays put. */
  z-index: 4;
  position: relative; width: 100%; min-height: 0;
  margin: clamp(4px, 1.5vh, 16px) 0;
  animation: rise .7s .55s cubic-bezier(.2, 1.3, .4, 1) both;
}

.cta {
  display: grid; justify-items: center; gap: 10px;
  animation: rise .6s .95s cubic-bezier(.2, 1.3, .4, 1) both;
}
.cta.gone { animation: sink .3s ease-in forwards; pointer-events: none; }
.enter {
  font: inherit; font-size: clamp(18px, 2.4vh, 22px); letter-spacing: .14em; text-transform: uppercase;
  color: #fff; background: var(--ink); text-decoration: none;
  border: 3px solid var(--ink); border-radius: 999px;
  padding: 14px 46px; min-height: 44px;
  box-shadow: 5px 5px 0 var(--hot);
  cursor: pointer; transition: transform .08s, box-shadow .08s, background .15s;
}
.enter:hover { background: #262626; }
.enter:active { transform: translate(4px, 4px); box-shadow: 1px 1px 0 var(--hot); }
.enter:focus-visible { outline: 3px solid var(--hot); outline-offset: 5px; }
.tip { font-family: Helvetica, Arial, sans-serif; font-size: 13px; opacity: .6; margin: 0; }

/* THE RACKS, PLURAL, AND .pick IS SHARED BY BOTH. Ten buttons match it now:
   four guitars and six moves. That is deliberate -- one button style for one
   visual language -- but it means restyling "the guitar picker" silently
   restyles the move buttons too, and vice versa. Anything meant for only one
   of them needs a second class, not a tweak here.

   The two racks differ in kind, which is why only one uses .on: a guitar is
   a CHOICE and stays selected, a move is an ACTION and is over in a couple of
   seconds. The move buttons borrow .on for 550ms purely to cover the gap
   before the move starts on the next beat; they are never in a chosen state.

   Real buttons with aria-pressed rather than a select or radios: the choice
   takes effect the instant you press it and you are looking at the result,
   so there is nothing to confirm and no state to read back. */
.rack { display: flex; align-items: center; gap: 6px; margin: 0; padding: 0; border: 0;
  /* wide enough that the six moves sit on one line on a desktop, and
     wrapping rather than overflowing when they cannot */
  flex-wrap: wrap; justify-content: center; max-width: min(92vw, 680px); }
.rack legend { float: left; margin: 0 8px 0 0; padding: 0;
  font-family: Helvetica, Arial, sans-serif; font-size: 11px; letter-spacing: .14em;
  text-transform: uppercase; opacity: .55; line-height: 26px; }
.pick {
  font-family: Helvetica, Arial, sans-serif; font-size: 12px; font-weight: 700;
  letter-spacing: .08em; text-transform: uppercase;
  color: var(--ink); background: transparent;
  border: 2px solid var(--ink); border-radius: 999px;
  padding: 5px 13px; min-height: 28px; cursor: pointer;
  transition: background .12s, color .12s, box-shadow .08s, transform .08s;
}
.pick:hover { background: rgba(12, 12, 12, .08); }
/* The chosen one is filled, not merely tinted. A selected state carried by a
   border colour alone disappears at this size and in greyscale. */
.pick.on { background: var(--ink); color: var(--paper); box-shadow: 2px 2px 0 var(--hot); }
.pick:active { transform: translate(1px, 1px); box-shadow: none; }
.pick:focus-visible { outline: 3px solid var(--hot); outline-offset: 3px; }

/* A swatch is the finish itself, so the button is only a frame around it.
   The ink ring is on the BUTTON and the paint is on the rect inside, which
   keeps the ring a constant weight whatever the finish -- a border drawn in
   the finish colour would vanish on the pale ones. */
.swatch { appearance: none; padding: 0; background: none; cursor: pointer;
  width: 28px; height: 28px; border: 2px solid var(--ink); border-radius: 50%;
  display: grid; place-items: center; overflow: hidden;
  transition: transform .08s, box-shadow .08s; }
.swatch svg { width: 100%; height: 100%; display: block; }
.swatch rect { fill: var(--finish, var(--white)); }
.swatch:hover { transform: scale(1.12); }
.swatch:active { transform: scale(1.02); }
/* Chosen is a hard offset shadow, the same move the cards use for state, not
   a tint -- the swatch's own colour is spoken for. */
.swatch.on { box-shadow: 2px 2px 0 var(--hot); }
.swatch:focus-visible { outline: 3px solid var(--hot); outline-offset: 3px; }
.finishes { gap: 7px; }

/* encore: the stage is re-parented in here and floated over the round */
.encore {
  position: fixed; inset: 0; z-index: 7; display: grid; place-items: center; padding: 4vh 4vw;
  background: var(--paper); opacity: 0; transition: opacity .35s; pointer-events: none;
}
.encore[hidden] { display: none; }
.encore.on { opacity: 1; }

/* The encore is the one moment the whole palette gets used: while he is back on
   stage the poster re-prints in five ink pairs, hard cut, like separations
   coming off a press. Five beats at 500ms, timed to the 2.5s the engine
   keeps .on applied -- run it longer and the last ink never lands. */
.encore.on { animation: inkRunGround 2.5s linear 1 both; }
.encore.on :deep(#sunDisc) { animation: inkRunDisc 2.5s linear 1 both; }
.encore.on :deep(#rays) { animation: inkRunLines 2.5s linear 1 both; }
.encore .stage { position: relative; width: min(92vw, 540px); height: min(72vh, 600px); margin: 0; animation: none; }

/* iris: wipes open from the chord strike to cover the screen */
.iris {
  position: fixed; inset: 0; z-index: 3; background: var(--hot);
  display: grid; place-content: center; justify-items: center; gap: clamp(24px, 5vh, 48px);
  padding: 24px; clip-path: circle(0 at 50% 50%);
  --logo-ghost: #fff;
}
.iris[hidden] { display: none; }
.iris.out { transition: opacity .45s; opacity: 0; }
.iris-logo { width: min(86vw, 470px, 27vh * 1.98); height: auto; }
/* the wordmark holds off until the iris has filled, then slams in again */
.iris :deep(.line) { opacity: 0; }
.iris.on :deep(.line) { animation: slam .55s cubic-bezier(.2, 1.6, .4, 1) both; }
.iris.on :deep(.l2) { animation-delay: .16s; }
.iris.on :deep(.l3) { animation-delay: .3s; }
/* The lines are hidden until the slam reveals them, so with animations
   suppressed the iris filled the screen with nothing on it. */
@media (prefers-reduced-motion: reduce) {
  .iris.on :deep(.line) { opacity: 1; }
}
</style>
