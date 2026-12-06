<script setup>
/*
 * One submission: a sleeve with the record sliding out, and the controls.
 * --label is this record's own ink; it stays on the sleeve and the label
 * itself, so the card is plain white stock.
 */
import { computed, ref, watch, onBeforeUnmount } from 'vue'
import { MAX_PER } from '../../data/tracks.js'
import LickBadge from '../LickBadge.vue'

const props = defineProps({
  track: { type: Object, required: true },
  cat: { type: String, required: true },
  ink: { type: String, required: true },
  points: { type: Number, default: 0 },
  note: { type: String, default: '' },
  spinning: { type: Boolean, default: false },
  locked: { type: Boolean, default: false },
})

defineEmits(['give', 'spin', 'note'])

/*
 * THE NEEDLE POSITION. Nothing is actually playing, so this is a clock
 * started when you hit Spin it -- but it is a real clock against the real
 * runtime, not a decorative number, so a record reaches its own end and
 * stops counting there rather than running forever.
 *
 * It is ONE source of truth on purpose: the same elapsed drives the readout,
 * the progress bar and the tonearm's creep across the side. The arm used to
 * sweep on a hardcoded 70s regardless of the track, so a 2:24 and a 7:04
 * crossed the record at the same rate and neither agreed with anything the
 * card said. Its duration now comes from --side, below.
 */
const seconds = computed(() => {
  const [m, s] = String(props.track.length || '0:00').split(':').map(Number)
  return (m || 0) * 60 + (s || 0)
})
const elapsed = ref(0)
let timer = null, startedAt = 0

function stopClock() {
  if (timer) { clearInterval(timer); timer = null }
}
watch(() => props.spinning, on => {
  stopClock()
  elapsed.value = 0
  if (!on) return
  startedAt = performance.now()
  // 250ms, not 1000: the readout only needs a second, but the bar is
  // interpolating between ticks and a one-second step is visible as a stutter
  timer = setInterval(() => {
    const t = (performance.now() - startedAt) / 1000
    if (t >= seconds.value) { elapsed.value = seconds.value; stopClock(); return }
    elapsed.value = t
  }, 250)
})
onBeforeUnmount(stopClock)

const clock = n => {
  const t = Math.floor(n)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
}
const position = computed(() => clock(elapsed.value))
const played = computed(() => seconds.value ? Math.min(1, elapsed.value / seconds.value) : 0)

const presets = Array.from({ length: MAX_PER }, (_, k) => k + 1)
const disabled = computed(() => props.track.mine || props.locked)

/* Nobody slaps a price sticker on square. The angle is picked by catalogue
   number rather than sampled, so a record keeps its own tilt across re-renders
   instead of twitching every time the points change.

   A table rather than an arithmetic spread: a spread has to pass through zero
   somewhere, and the one record that came out at 0.4deg read as deliberately
   straight, which is the opposite of the point. Every angle here is far enough
   off square to look like nobody was being careful. */
const TILTS = [-9, 5, -4, 7, -6.5, 3.5, -5.5]
const tilt = computed(() =>
  `${TILTS[props.cat.charCodeAt(props.cat.length - 1) % TILTS.length]}deg`)
</script>

<template>
  <article
    class="track card"
    :class="{ mine: track.mine, 'is-mine': track.mine, voted: points > 0, 'is-voted': points > 0, spinning }"
    :style="{ '--label': ink, '--tilt': tilt, '--side': seconds + 's' }"
  >
    <span v-if="track.mine" class="card-sticker">YOUR PICK</span>

    <!-- The sleeve, the deck bay and the record itself all play this track.
         They are POINTER AFFORDANCES ONLY, deliberately: each one duplicates
         the Spin it button that is already here, so giving them a role and a
         tab stop would put four controls in the keyboard order for one action.
         The button stays the control; these are just the obvious places a
         hand goes. -->
    <div class="sleeve" :title="`Play ${track.title}`" @click="$emit('spin', track.id)">
      <div class="jacket ht" :data-cat="cat">
        <!-- priced up in biro once you have put something on it -->
        <span v-if="points > 0" class="price" :class="{ sure: points === MAX_PER }" aria-hidden="true">
          <b>{{ points }}</b><i>{{ points === 1 ? 'pt' : 'pts' }}</i>
        </span>
      </div>
    </div>

    <div class="info">
      <div class="meta">{{ cat }} · {{ track.year }}</div>
      <h3>{{ track.title }}</h3>
      <p class="artist">{{ track.artist }}</p>

      <div class="controls">
        <button class="play" type="button" :aria-pressed="spinning" @click="$emit('spin', track.id)">
          <svg v-if="spinning" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="9" fill="#ff4f2e" />
            <rect x="7" y="6" width="2.4" height="8" fill="#fffdf7" />
            <rect x="10.6" y="6" width="2.4" height="8" fill="#fffdf7" />
          </svg>
          <svg v-else viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="9" fill="#0c0c0c" />
            <path d="M8 6 L14 10 L8 14 Z" fill="#fffdf7" />
          </svg>
          {{ spinning ? 'Spinning' : 'Spin it' }}
        </button>

        <div v-if="!track.mine" class="presets" role="group" :aria-label="`Points for ${track.title}`">
          <button
            v-for="n in presets"
            :key="n"
            type="button"
            :aria-pressed="points >= n"
            :aria-label="`Give ${n} point${n > 1 ? 's' : ''}`"
            :disabled="disabled"
            @click="$emit('give', track.id, n)"
          >{{ n }}</button>
        </div>
      </div>

      <!-- THE SLEEVE BACK, which only exists while it is playing. Collapsed to
           nothing the rest of the time, so a crate of nine records stays a
           list you can scan rather than nine paragraphs. -->
      <div class="sleeveback" :class="{ open: spinning }" :aria-hidden="spinning ? undefined : 'true'">
        <div class="sb-in">
          <dl>
            <div><dt>Album</dt><dd>{{ track.album }}</dd></div>
            <div><dt>Label</dt><dd>{{ track.label }} · {{ cat }}</dd></div>
            <div class="pos"><dt>Position</dt><dd>{{ position }}<span> / {{ track.length }}</span></dd></div>
          </dl>
          <!-- the groove: same elapsed as the readout and the tonearm -->
          <div class="groove" role="progressbar" :aria-valuenow="Math.round(played * 100)"
               aria-valuemin="0" aria-valuemax="100"
               :aria-label="`${track.title} position`">
            <i :style="{ transform: `scaleX(${played})` }"></i>
          </div>
        </div>
      </div>

      <p v-if="track.mine" class="yours"><b>Your submission.</b> The rest of the crate decides this one.</p>

      <details v-if="!track.mine" class="note" :open="!!note">
        <summary>Leave a liner note</summary>
        <textarea
          :value="note"
          maxlength="280"
          placeholder="Shown at the reveal, signed by you"
          :disabled="locked"
          @input="$emit('note', track.id, $event.target.value)"
        ></textarea>
      </details>
    </div>

    <!-- the deck the record is played on, kept clear on the card's open side -->
    <div class="bay" aria-hidden="true" :title="`Play ${track.title}`" @click="$emit('spin', track.id)"><i class="mat"></i></div>

    <!-- sleeve and deck are 128px apart in the markup and the same box in the
         layout: the rig parks over the sleeve and flies to the bay -->
    <div class="rig" aria-hidden="true">
      <div class="deck" :title="`Play ${track.title}`" @click="$emit('spin', track.id)">
        <div class="disc">
          <LickBadge class="press" />
          <span class="hole"></span>
        </div>
      </div>
      <div class="arm"><i></i></div>
    </div>
  </article>
</template>

<style scoped>
.track { --label: var(--hot); --label-tint: color-mix(in srgb, var(--label) 20%, var(--white));
  /* the three numbers the flight is computed from, so moving the deck is one edit */
  --pad: 14px; --bay: 156px; --deck-w: 118px; --deck-out: 34px;
  position: relative; display: grid; grid-template-columns: 154px minmax(0, 1fr); gap: 16px; align-items: start;
  padding: var(--pad); transition: transform .15s, box-shadow .15s;
  /* THE CARD MEASURES ITSELF. The bay only exists when the card is wide enough
     for it, and the card's width does not track the viewport: the crate is
     auto-fill/360px inside a column that the airplay panel shares, so it is one
     728px column at 1400px wide, TWO 365px columns at 1200, and one 736px
     column at 800. A viewport breakpoint cannot express that -- any value is
     wrong at some width -- so the card asks its own size instead. */
  container-type: inline-size; }
.sleeve { position: relative; width: 128px; height: 128px; cursor: pointer; }

/* THE DECK BAY. A record card with the turntable crammed inside the sleeve is a
   sleeve with a record half out of it; a record card with a bay is a turntable.
   The space was already empty -- the title, the Spin it button and the presets
   all stop well short of the right edge -- so reserving it as a column costs
   the card nothing and gives the record somewhere to be played.

   At rest the mat is a bare ring: an empty platter, which is also what tells you
   the flight is coming before it happens. Solid and faint rather than dashed --
   a dashed circle is the house style of a drop target, and this is an object on
   a card, not a slot in a form. */
/* Out of the grid and pinned to the right, rather than a third column: a grid
   track cannot be dropped from inside a container query (the template lives on
   the container itself), but an absolute box and a padding can. */
.bay { position: absolute; top: var(--pad); right: var(--pad);
  width: var(--bay); height: 128px; cursor: pointer; }
/* what actually keeps the words out of the bay */
.info { padding-right: calc(var(--bay) + 16px); }
/* the platter answers the hand before it is clicked, since unlike the sleeve
   it has no record to slide out and so nothing else to say it is live */
.bay:hover .mat { opacity: .9; border-color: var(--sepia); }
.mat { position: absolute; left: 50%; top: 50%; width: 132px; height: 132px; margin: -66px 0 0 -66px;
  border-radius: 50%; z-index: 0; border: 2px solid var(--khaki-d); background: transparent; opacity: .55;
  transition: opacity .35s, border-color .35s, background-color .35s; }
.mat::after { content: ""; position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px;
  border-radius: 50%; background: var(--khaki-d); transition: background .35s; }
/* the record covers all but a 7px rim of it, which is the slipmat showing */
.track.spinning .mat { opacity: 1; border-color: var(--ink); background-color: var(--khaki); }
.track.spinning .mat::after { background: var(--sun); }

/* THE RIG: deck and tonearm as one object, 128px square, parked exactly over
   the sleeve. It carries no z-index of its own on purpose -- position:absolute
   with z-index:auto does not open a stacking context, so .deck (1), .jacket (2)
   and .arm (4) go on comparing against each other in the card exactly as they
   did when all three were siblings in the sleeve. */
.rig { position: absolute; top: var(--pad); left: var(--pad); width: 128px; height: 128px; pointer-events: none;
  transition: left .6s cubic-bezier(.34, 1.1, .4, 1); }
/* The rig ignores the pointer so the sleeve and the bay underneath it stay
   clickable. The record is the one exception: it overhangs both of them by
   12px, and that overhang is the single most obvious thing on the card to
   click, so it takes the pointer back. The tonearm does not. */
.deck { pointer-events: auto; cursor: pointer; }
/* Lands with the RECORD centred on the mat, not the rig: the record sits
   --deck-out into the rig, so the rig stops short by that much. */
.track.spinning .rig {
  left: calc(100% - var(--pad) - var(--bay) / 2 - var(--deck-out) - var(--deck-w) / 2);
  animation: flyOver .6s cubic-bezier(.34, 1.1, .4, 1) both; }
/* it is thrown across, not slid: a small lift at the midpoint is the whole gag */
@keyframes flyOver { 0%, 100% { transform: translateY(0); } 48% { transform: translateY(-15px); } }
.jacket { position: absolute; inset: 0; background: var(--khaki); border: 3px solid var(--ink); border-radius: 4px; z-index: 2;
  background-image: radial-gradient(circle at 50% 50%, transparent 0 21px, var(--ink) 21px 23px, transparent 23px),
    linear-gradient(var(--ink) 0 9px, var(--label) 9px 16px, var(--ink) 16px 18px, transparent 18px); overflow: hidden;
  --ht: rgba(12, 12, 12, .17); --ht-fade: linear-gradient(to bottom, transparent, #000 85%); }
.jacket::after { content: attr(data-cat); position: absolute; left: 6px; bottom: 5px; font: 700 10px/1 "Work Sans", sans-serif; letter-spacing: .08em; }

/* THE PRICE STICKER. Everywhere else on this card the points are a control --
   a preset button that lights up. Here they become something you did to the
   object: second-hand shops price their stock with a gummed label slapped on
   the sleeve and the figure written on in biro, and there is one in the crate
   photograph reading 1.00. This is the only place --face-hand is allowed,
   because it is the only thing on screen that was written by a hand.

   It is a child of .jacket, not .sleeve, so when the record slides out the
   sticker tilts away with the sleeve -- which is where a sticker actually is.
   It mounts when the first point lands and stays put after that, so raising
   2 to 3 rewrites the figure rather than re-slapping the label. */
.price { position: absolute; z-index: 1; top: 23px; right: 5px;
  min-width: 30px; padding: 2px 5px 3px; text-align: center;
  font-family: var(--face-hand); font-weight: 700; line-height: .9;
  color: var(--plum); background: var(--white);
  /* gummed paper: square-ish corners, lifting very slightly off the card */
  border-radius: 1px 2px 1px 2px;
  /* hard offset, no blur: the house shadow everywhere else is 5px 5px 0, and a
     soft drop shadow here read as a different design language. 1px, because a
     gummed label lies almost flat -- it lifts, it does not float. */
  box-shadow: 1px 1px 0 rgba(12, 12, 12, .45);
  transform: rotate(var(--tilt, -5deg)); }
.price b { display: block; font: inherit; font-size: 18px; }
.price i { display: block; font: inherit; font-size: 9px; font-style: normal;
  letter-spacing: .03em; opacity: .8; }

/* Full marks get the figure underlined, the way you write a number you are
   sure about. Drawn rather than text-decoration so the stroke can run past
   the digit and sit off the level, as a biro line does. */
.price.sure::after { content: ""; position: absolute; left: 4px; right: 3px; top: 19px;
  height: 1.5px; background: var(--plum); border-radius: 1px;
  transform: rotate(-1.6deg); opacity: .85; }

/* Declared where it lands; the keyframe carries only the arrival, so with
   motion suppressed the sticker is simply already on the sleeve. */
.price { animation: stickerSlap .34s cubic-bezier(.3, 1.5, .5, 1) both; }
@keyframes stickerSlap {
  0%   { opacity: 0; transform: rotate(calc(var(--tilt, -5deg) - 11deg)) scale(1.35) translateY(-7px); }
  55%  { opacity: 1; transform: rotate(var(--tilt, -5deg)) scale(.95); }
  100% { opacity: 1; transform: rotate(var(--tilt, -5deg)) scale(1); }
}
/* THE DECK. Hitting Spin it pulls the record clear of the sleeve, flies it over
   to the bay and plays it there. Three layers on purpose, because three
   transforms are running at once and none of them may fight: .rig owns the
   flight across the card, .deck owns the wobble, .disc owns the rotation.
   .deck's own `left` is still measured inside the rig, so the peek-out on hover
   is unchanged and the flight adds nothing to it. */
.deck { position: absolute; width: 118px; height: 118px; top: 5px; left: 22px; z-index: 1;
  transition: left .45s cubic-bezier(.3, 1.4, .5, 1), filter .3s, z-index 0s; }
.track:hover .deck, .track.spinning .deck { left: 34px; }
/* once it is out it rides ON the sleeve rather than behind it -- held back a
   moment so it rises only after it has cleared the opening */
.track.spinning .deck { z-index: 3; filter: drop-shadow(2px 3px 0 rgba(12, 12, 12, .22));
  transition: left .45s cubic-bezier(.3, 1.4, .5, 1), filter .3s, z-index 0s .18s;
  animation: wobble 1.8s linear infinite; }

.disc { position: absolute; inset: 0; border-radius: 50%;
  background: radial-gradient(circle, var(--label-tint) 0 20px, var(--label) 20px 22px, var(--label-tint) 22px 33px, var(--ink) 33px 34px,
    #151515 34px, #151515 100%), repeating-radial-gradient(circle, #222 0 1px, #111 1px 3px);
  background-blend-mode: normal; box-shadow: 0 0 0 2px var(--ink); }
.disc::before { content: ""; position: absolute; inset: 0; border-radius: 50%;
  background: repeating-radial-gradient(circle, transparent 0 34px, rgba(255,255,255,.06) 34px 35px, transparent 35px 37px); }
/* THE LABEL ART. This was the word PROMO. These arrive as blank white-label
   promos and a promo label is exactly where a house mascot goes, so The Lick
   stands on it in the record's own sleeve ink.

   He is a child of .disc and comes before .hole in the markup, so the SPINDLE
   PUNCHES THROUGH HIM -- label art on a real record is punched, not arranged
   around the hole. The label is only 66px across, so there is nowhere on it
   that clears the spindle AND leaves him big enough to read; the only question
   is where a 6px dot does least harm. On his lower body it read as an open
   mouth and on his waist as anatomy. The -66% drops it onto the trousers,
   which is a plain block of colour that cannot be mistaken for a feature. */
.disc .press { position: absolute; left: 50%; top: 50%; height: 46px; width: auto;
  transform: translate(-50%, -66%); }
/* Punched, not drawn. Sitting on a plain label the ink dot was self-evidently
   the spindle hole; sitting on artwork it needed saying, and the thing that
   says it is the ring of bare label showing through where the art was cut. */
.hole { position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px; border-radius: 50%; background: var(--ink);
  box-shadow: 0 0 0 1.5px var(--label-tint);
  transition: background .3s, box-shadow .3s; }
/* brass spindle once it is on the deck */
.track.spinning .hole { background: var(--sun); box-shadow: 0 0 0 1.5px var(--ink); }
.track.spinning .disc { animation: spin 1.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
/* A plain black circle gives no sign it is turning, so the record is pressed
   fractionally off-centre: one wobble per revolution, exactly as a warped
   pressing behaves. This is what actually sells the spin. */
@keyframes wobble {
  0% { transform: translate(0, 0); }
  25% { transform: translate(1.1px, -.7px); }
  50% { transform: translate(0, 1.1px); }
  75% { transform: translate(-1.1px, -.4px); }
  100% { transform: translate(0, 0); }
}

/* the sleeve is set aside once the record is out of it */
.jacket { transition: transform .45s cubic-bezier(.3, 1.3, .5, 1); }
.track.spinning .jacket { transform: translate(-9px, 3px) rotate(-5deg); }

/* THE TONEARM. The source art is a black silhouette, which would disappear on a
   black record, so it drives a mask instead of being drawn: the fill underneath
   is ours. Cartridge in --hot (the live ink, and the end actually in the groove),
   tube in --paper so it reads over the vinyl, base in --ink where it meets the
   white card. The ink outline is a drop-shadow on the parent, which sees the
   masked child rather than the untouched box. Pivot sits at the sleeve's
   bottom-right, clear of the record's edge, the way a real one does. */
.arm { position: absolute; left: 99%; top: 22.6%; width: 17.7%; height: 91.4%;
  transform-origin: 50% 88%; transform: rotate(18deg); opacity: 0; z-index: 4; pointer-events: none;
  filter: drop-shadow(0 0 1px var(--ink)) drop-shadow(0 0 1px var(--ink)); transition: opacity .25s; }
.arm i { display: block; width: 100%; height: 100%;
  background: linear-gradient(to bottom, var(--hot) 0 13%, var(--paper) 13% 80%, var(--ink) 80%);
  -webkit-mask: url("/img/tonearm.png") center / 100% 100% no-repeat;
  mask: url("/img/tonearm.png") center / 100% 100% no-repeat; }
/* The resting-on-the-groove angle is declared, not only animated: the
   reduced-motion kill-switch drops every animation, and without this the arm
   would stall at its parked angle, visible but hovering off the record. */
/* Held back until the record has landed, so the arm drops onto a record that is
   already on the mat rather than riding across with it. The delay lives on the
   spinning state, not on .arm, so the arm still lifts away immediately when the
   record goes home -- an exit should not wait for the entrance's cue. */
.track.spinning .arm { opacity: 1; transform: rotate(0deg); transition: opacity .3s .55s;
  animation: armDrop .6s .55s cubic-bezier(.3, 1.4, .5, 1) both,
             armTrack var(--side, 70s) linear 1.15s forwards; }
.track.spinning .arm i { animation: bob 1.8s ease-in-out infinite; }
@keyframes armDrop { from { transform: rotate(18deg); } to { transform: rotate(0deg); } }
/* and then it creeps inward across the side, like a side actually playing */
@keyframes armTrack { from { transform: rotate(0deg); } to { transform: rotate(-12deg); } }
@keyframes bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(.7px); } }

.meta { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .12em; color: var(--sepia); text-transform: uppercase; }
h3 { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400;
  font-size: 21px; line-height: 1.1; margin: 6px 0 2px; overflow-wrap: anywhere; }
.artist { margin: 0 0 12px; font-weight: 600; }
.controls { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.play { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 14px 0 10px;
  border: 2px solid var(--ink); border-radius: 999px; background: var(--paper); font: 700 14px/1 "Work Sans", sans-serif; cursor: pointer; }
.play svg { width: 18px; height: 18px; }
.play:hover { background: var(--khaki); }
.presets { display: flex; gap: 4px; padding: 4px; background: var(--ink); border-radius: 8px; }
.presets button { width: 34px; height: 36px; border: 0; border-radius: 4px; cursor: pointer; font: 700 15px/1 "Work Sans", sans-serif;
  background: linear-gradient(#f3ead4, #d8c79c); color: var(--ink); box-shadow: inset 0 -4px 0 rgba(0,0,0,.25); transition: transform .06s; }
.presets button[aria-pressed="true"] { background: linear-gradient(#ff7a5c, var(--hot)); color: var(--white); box-shadow: inset 0 3px 0 rgba(0,0,0,.25); transform: translateY(1px); }
.presets button:disabled { opacity: .35; cursor: not-allowed; }
.presets button:focus-visible, .play:focus-visible, .note textarea:focus-visible { outline: 3px solid var(--hot); outline-offset: 2px; }
/* THE SLEEVE BACK. Opens on 0fr -> 1fr rather than a max-height guess: the
   album titles here run from "Elephant" to "Layla and Other Assorted Love
   Songs", so any fixed height is either clipping the long one or leaving a
   hole under the short one. The grid row measures whatever is actually in it.

   The OPEN state is the declared one -- 1fr, full opacity -- so with motion
   suppressed the strip is simply already there while a record plays, which is
   the correct still frame. Closed is the transition away from it. */
.sleeveback { display: grid; grid-template-rows: 0fr;
  transition: grid-template-rows .32s cubic-bezier(.3, .9, .3, 1), opacity .2s, margin-top .32s;
  opacity: 0; margin-top: 0; }
/* The wrapper is not decoration, it is the thing that can actually reach zero.
   min-height:0 frees the CONTENT box; padding and border are added on top of
   it regardless, so hanging the rule and the 10px off the <dl> left a 12px
   sliver of closed strip -- measured, not theorised. The spacing lives on the
   dl and the collapsing is done by a box that has neither. */
.sleeveback .sb-in { min-height: 0; overflow: hidden; }
/* Album on its own row, label and length sharing the next. A flex-wrap row
   put the break wherever the album title happened to run out of width, so
   "Elephant" and "Layla and Other Assorted Love Songs" laid out differently;
   this is the same shape for every record. */
.sleeveback dl { margin: 0; padding-top: 10px;
  border-top: 2px dotted var(--khaki-d);
  display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px 20px; }
.sleeveback dl > div:first-child { grid-column: 1 / -1; }
.track.spinning .sleeveback { grid-template-rows: 1fr; opacity: 1; margin-top: 12px; }

.sleeveback dl > div { display: grid; gap: 1px; min-width: 0; }
.sleeveback dt { font: 700 9px/1 "Work Sans", sans-serif; letter-spacing: .14em;
  text-transform: uppercase; color: var(--sepia); }
.sleeveback dd { margin: 0; font: 600 13px/1.2 "Work Sans", sans-serif; overflow-wrap: anywhere; }
/* THE GROOVE. Scale, not width: width would lay the row out again four times
   a second for every card on screen, and this only ever needs to paint. The
   250ms tick plus a 250ms linear transition means it advances continuously
   rather than in visible steps. */
.groove { height: 6px; margin-top: 10px; border: 2px solid var(--ink); border-radius: 999px;
  background: var(--paper-2); overflow: hidden; }
.groove i { display: block; height: 100%; background: var(--label); border-radius: 999px;
  transform-origin: 0 50%; transform: scaleX(0); transition: transform .25s linear; }

/* The runtime is the one number you actually look for, so it is set like one.
   Scoped `dl > div`, NOT `div:last-child`: .sb-in is also a last child, so the
   loose selector reached every dd and set the whole strip in the display face.
   Adding a wrapper to fix the collapse quietly broke a selector two rules
   away. */
.sleeveback dl > div:last-child dd { font-family: "Alfa Slab One", Rockwell, Georgia, serif;
  font-weight: 400; font-size: 15px; letter-spacing: .02em; white-space: nowrap;
  font-variant-numeric: tabular-nums; }
/* the runtime is the quiet half of it; the needle position is the live half */
.sleeveback .pos dd span { color: var(--sepia); }

.note { margin-top: 10px; font-size: 14px; }
.note summary { cursor: pointer; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; width: max-content; min-height: 28px; }
.note textarea { width: 100%; margin-top: 6px; min-height: 64px; font: 16px/1.4 "Work Sans", sans-serif; padding: 8px 10px;
  border: 2px solid var(--ink); border-radius: 6px; background: var(--paper); resize: vertical; }
/* YOUR OWN SUBMISSION. It was khaki, which read as greyed-out -- and since the
   sleeve is khaki too, the record dissolved into the card. It is not disabled:
   it is in the running, you just do not get a say on it. So it keeps the same
   white stock as every other card and is marked instead in --punch, the one ink
   tokens.css holds back for you. The record's own label is already pressed in
   punch, so pulling it out on hover pays the mark off.

   The border stays ink, as on every card: the offset shadow is what carries
   state here (ink at rest, --hot once voted), so yours reads as punch the same
   way, and the sticker does the shouting. */
/* the controls are absent on this card; say why, rather than leaving a hole */
.yours { margin: 12px 0 0; font: 600 13px/1.35 "Work Sans", sans-serif; color: var(--sepia); }
.yours b { color: var(--punch); font-weight: 700; }

/* Under this the card cannot spare 156px and still leave the title and the
   presets a line to live on, so there is no bay and the record plays half out
   of its sleeve, the way it did before the deck existed.

   631px is the card's CONTENT box, which is what a container query measures --
   not the 665px card you would measure in the inspector. Sleeve 154 + gap 16 +
   bay 156 + its gap 16 comes to 342, so 632 is the narrowest content box that
   still leaves the info column 290px: enough for Spin it and the four presets
   on one line, with the longest title fitting above them. */
@container (max-width: 631px) {
  .bay { display: none; }
  .info { padding-right: 0; }
  .track.spinning .rig { left: var(--pad); animation: none; }
}

@media (max-width: 600px) {
  .track { --pad: 12px; grid-template-columns: 108px minmax(0, 1fr); gap: 10px; padding: var(--pad); }
  .rig { width: 92px; height: 92px; }
  .sleeve { width: 92px; height: 92px; }
  .deck { width: 84px; height: 84px; top: 4px; left: 14px; }
  .track:hover .deck, .track.spinning .deck { left: 22px; }
  .disc { background: radial-gradient(circle, var(--label-tint) 0 14px, var(--label) 14px 16px, var(--label-tint) 16px 23px, var(--ink) 23px 24px, #151515 24px); }
  /* the label is radius 23 here, not 33; 34px left him 0.4px off the vinyl */
  .disc .press { height: 32px; }
  .price { top: 17px; right: 4px; min-width: 24px; padding: 1px 4px 2px; }
  .price b { font-size: 14px; }
  .price i { font-size: 7.5px; }
  .price.sure::after { top: 15px; height: 1.2px; }
  .jacket { background-image: radial-gradient(circle at 50% 50%, transparent 0 15px, var(--ink) 15px 17px, transparent 17px),
    linear-gradient(var(--ink) 0 7px, var(--label) 7px 12px, var(--ink) 12px 14px, transparent 14px); }
  h3 { font-size: 18px; }
}
</style>
