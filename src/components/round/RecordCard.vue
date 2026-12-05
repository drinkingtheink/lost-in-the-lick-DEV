<script setup>
/*
 * One submission: a sleeve with the record sliding out, and the controls.
 * --label is this record's own ink; it stays on the sleeve and the label
 * itself, so the card is plain white stock.
 */
import { computed } from 'vue'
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
    :style="{ '--label': ink, '--tilt': tilt }"
  >
    <span v-if="track.mine" class="card-sticker">YOUR PICK</span>

    <div class="sleeve">
      <div class="deck">
        <div class="disc">
          <LickBadge class="press" />
          <span class="hole"></span>
        </div>
      </div>
      <div class="jacket ht" :data-cat="cat">
        <!-- priced up in biro once you have put something on it -->
        <span v-if="points > 0" class="price" :class="{ sure: points === MAX_PER }" aria-hidden="true">
          <b>{{ points }}</b><i>{{ points === 1 ? 'pt' : 'pts' }}</i>
        </span>
      </div>
      <div class="arm" aria-hidden="true"><i></i></div>
    </div>

    <div>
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
  </article>
</template>

<style scoped>
.track { --label: var(--hot); --label-tint: color-mix(in srgb, var(--label) 20%, var(--white));
  position: relative; display: grid; grid-template-columns: 154px minmax(0, 1fr); gap: 16px; align-items: start;
  padding: 14px; transition: transform .15s, box-shadow .15s; }
.sleeve { position: relative; width: 128px; height: 128px; }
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
/* THE DECK. Hitting Spin it pulls the record clear of the sleeve and plays it.
   Two layers on purpose: .deck owns where the record sits and its wobble,
   .disc owns nothing but the rotation, so the two transforms never fight. */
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
  filter: drop-shadow(0 0 1px var(--ink)) drop-shadow(0 0 1px var(--ink)); transition: opacity .3s; }
.arm i { display: block; width: 100%; height: 100%;
  background: linear-gradient(to bottom, var(--hot) 0 13%, var(--paper) 13% 80%, var(--ink) 80%);
  -webkit-mask: url("/img/tonearm.png") center / 100% 100% no-repeat;
  mask: url("/img/tonearm.png") center / 100% 100% no-repeat; }
/* The resting-on-the-groove angle is declared, not only animated: the
   reduced-motion kill-switch drops every animation, and without this the arm
   would stall at its parked angle, visible but hovering off the record. */
.track.spinning .arm { opacity: 1; transform: rotate(0deg);
  animation: armDrop .6s cubic-bezier(.3, 1.4, .5, 1) both, armTrack 70s linear .6s forwards; }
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

@media (max-width: 600px) {
  .track { grid-template-columns: 108px minmax(0, 1fr); gap: 10px; padding: 12px; }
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
