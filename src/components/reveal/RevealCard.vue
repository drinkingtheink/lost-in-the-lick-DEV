<script setup>
/*
 * One record, with the anonymity taken off it.
 *
 * Deliberately not a mode of RecordCard: that component is built around the
 * voting controls, and nothing here votes. What it shares is the vocabulary --
 * the same per-record label ink, the same pressed-vinyl disc -- except the
 * record is out of its sleeve and the label now carries a name, which is the
 * whole point of the page.
 */
import { computed } from 'vue'
import EmberSparks from '../EmberSparks.vue'
import LickRocker from '../LickRocker.vue'
import Avatar from '../Avatar.vue'

const props = defineProps({
  place: { type: Number, required: true },
  track: { type: Object, required: true },
  by: { type: String, required: true },
  points: { type: Number, required: true },
  ink: { type: String, required: true },
  mine: { type: Boolean, default: false },
  // what you personally put on it, straight out of your locked round
  yourPoints: { type: Number, default: 0 },
  notes: { type: Array, default: () => [] },
  // share of the winner's score, for the bar
  share: { type: Number, default: 0 },
  cat: { type: String, default: '' },
})

/* The rundown prints top-down, one label after the next, so the reveal lands
   as a sequence rather than all at once. */
const printDelay = computed(() => `${0.3 + (props.place - 1) * 0.15}s`)
</script>

<template>
  <article
    class="result card"
    :class="{ mine, 'is-mine': mine && place !== 1, top: place === 1, 'is-top': place === 1 }"
    :style="{ '--label': ink, '--print-delay': printDelay }"
  >
    <EmberSparks v-if="place === 1" />
    <span v-if="place === 1" class="card-sticker is-top">TOP OF THE PILE</span>
    <span v-else-if="mine" class="card-sticker">YOUR PICK</span>

    <div class="place"><span>{{ String(place).padStart(2, '0') }}</span></div>

    <!-- out of the sleeve, because there is nothing left to hide -->
    <div class="disc">
      <span class="label">{{ by }}</span>
      <span class="hole"></span>
      <span class="cat">{{ cat }}</span>
    </div>

    <!-- The winner gets The Lick losing it in the margin. He is parked in the
         dead space the two narrow columns leave below the record, which exists
         because the card is as tall as the liner notes and those columns are
         not. -->
    <div v-if="place === 1" class="rocker" aria-hidden="true">
      <LickRocker />
    </div>

    <div class="body">
      <h3>{{ track.title }}</h3>
      <p class="artist">{{ track.artist }} · {{ track.year }}</p>

      <!-- The label already carries the name, but it is 9px and set in a ring
           of vinyl. This is the line that actually answers "who picked this". -->
      <p class="picked">
        <Avatar :name="by" :size="place === 1 ? 'md' : 'sm'" />
        <span>picked by <b>{{ by }}</b><em v-if="mine"> · you</em></span>
      </p>

      <div class="score">
        <div class="share"><i :style="{ width: Math.round(share * 100) + '%' }"></i></div>
        <b>{{ points }}</b><span class="unit">pts</span>
        <span v-if="yourPoints" class="yours-gave">you gave {{ yourPoints }}</span>
      </div>

      <ul v-if="notes.length" class="notes">
        <li v-for="(n, i) in notes" :key="i">
          <q>{{ n.text }}</q>
          <cite><Avatar :name="n.by" size="sm" />{{ n.by }}</cite>
        </li>
      </ul>
    </div>
  </article>
</template>

<style scoped>
.result {
  --label: var(--hot);
  --label-tint: color-mix(in srgb, var(--label) 20%, var(--white));
  position: relative; display: grid; grid-template-columns: 54px 104px minmax(0, 1fr);
  gap: 16px; align-items: start; padding: 16px;
}

/* THE HOTTEST TRACK. Same language as a points panel with nothing left to
   spend: a pulsing glow, sparks off the top edge, and heat coming off the
   record. The lit state is declared as well as animated, so with motion
   suppressed the winner still reads as hot rather than merely gold.
   This restates the box-shadow that cards.css sets for .is-top, because it has
   to carry the glow as well as the offset. */
.result.top {
  isolation: isolate;
  box-shadow: 5px 5px 0 var(--sun), 0 0 34px rgba(255, 140, 40, .62), 0 0 10px rgba(255, 197, 58, .45);
  animation: cardBlaze 1.5s ease-in-out infinite;
  /* white sparks vanish on white stock, so the third ink goes hot here */
  --spark-c: var(--hot);
}
/* heat off the record, behind it. .result.top is the stacking context, so a
   negative z-index lands above the card's own background and below the disc. */
.result.top .disc::after {
  content: ""; position: absolute; inset: -20px; z-index: -1; border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 150, 40, .85), rgba(255, 79, 46, .4) 52%, transparent 72%);
  opacity: .8; animation: discBlaze 1.5s ease-in-out infinite;
}

/* ABSOLUTE, NOT A GRID ROW. As a row he would set his own height and push the
   card taller whenever the notes ran short -- the figure would be deciding the
   card's size, which is backwards. Pinned between the foot of the record and
   the card's bottom padding he takes exactly the room that is going spare and
   none that is not: he shrinks on a card with one note and disappears rather
   than overflow on a card with none.

   He is centred on the RECORD's column rather than on both narrow columns: the
   place number is small and right-aligned, so the visual weight above him is
   the record alone, and centring on the pair left him reading as off to one
   side of it. No overflow:hidden -- the guitar overhangs the viewBox by design,
   and it only ever overhangs into the card's own white. */
.rocker {
  position: absolute;
  left: 86px;            /* 16 padding + 54 place + 16 gap */
  width: 104px;          /* the record's column, so he lines up under it */
  top: 136px;            /* 16 padding + 104 record + 16 gap */
  bottom: 16px;
  pointer-events: none;
}
/* The rig fills the box; the box is what decides how big he is, and the box is
   whatever the notes left over. RockerScene sizes itself to its parent, so
   there is nothing to set here beyond the room. */

.place {
  font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-size: 34px; line-height: 1;
  color: var(--khaki-d); text-align: right; padding-top: 2px;
}
.result.top .place { color: var(--sun); }
.result.mine .place { color: var(--punch); }

/* the record itself, pressed on its own ink, with the name on the label */
.disc {
  position: relative; width: 104px; height: 104px; border-radius: 50%;
  background:
    radial-gradient(circle, var(--label-tint) 0 32px, var(--label) 32px 34px, var(--ink) 34px 35px,
      #151515 35px, #151515 100%),
    repeating-radial-gradient(circle, #222 0 1px, #111 1px 3px);
  box-shadow: 0 0 0 2px var(--ink);
}
.disc .label {
  position: absolute; left: 50%; top: 34%; transform: translate(-50%, -50%);
  width: 56px; text-align: center; color: var(--ink);
  font: 700 9px/1.1 "Work Sans", sans-serif; letter-spacing: .04em; text-transform: uppercase;
  overflow-wrap: anywhere;
}
/* The name is STAMPED ON rather than pre-printed -- these arrive as blank
   white-label promos and get named in front of you. Declared visible with the
   keyframe carrying only the arrival, so reduced motion shows every name
   already printed, which is the correct still frame. */
.disc .label { animation: labelPrint .5s cubic-bezier(.2, 1.5, .4, 1) var(--print-delay, 0s) both; }

/* the fine print a real label carries under the spindle */
.disc .cat {
  position: absolute; left: 50%; top: 68%; transform: translate(-50%, -50%);
  font: 700 6px/1 "Work Sans", sans-serif; letter-spacing: .08em; color: var(--sepia);
}
.disc .hole {
  position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px;
  border-radius: 50%; background: var(--ink); box-shadow: 0 0 0 1.5px var(--label-tint);
}

h3 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400;
  font-size: 21px; line-height: 1.1; margin: 0; overflow-wrap: anywhere; }
.artist { margin: 3px 0 0; font-weight: 600; font-size: 14px; color: var(--sepia); }

.picked { display: flex; align-items: center; gap: 8px; margin: 8px 0 0;
  font-size: 13px; color: var(--sepia); }
.picked b { color: var(--ink); font-weight: 700; }
.picked em { font-style: normal; font-weight: 700; color: var(--punch); }

.score { display: flex; align-items: baseline; gap: 8px; margin-top: 10px; }
/* named .share, not .bar: StationBar's root element is <header class="bar">,
   and a parent's scoped id lands on a child component's root. This component
   does not render StationBar so it was never actually colliding, but the name
   is a landmine for whoever moves this markup. */
.share { flex: 1; height: 10px; min-width: 40px; background: var(--paper-2);
  border: 2px solid var(--ink); border-radius: 999px; overflow: hidden; align-self: center; }
.share i { display: block; height: 100%; background: var(--label); }
.score b { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; font-size: 24px; }
.unit { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .1em;
  text-transform: uppercase; color: var(--sepia); }
.yours-gave { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .08em;
  text-transform: uppercase; color: var(--white); background: var(--punch);
  padding: 4px 7px; border-radius: 3px; white-space: nowrap; }

/* the notes finally get their bylines back */
.notes { list-style: none; margin: 12px 0 0; padding: 12px 0 0; display: grid; gap: 8px;
  border-top: 2px dotted var(--khaki-d); }
.notes li { font-size: 14px; line-height: 1.4; }
.notes q { quotes: none; color: var(--ink); }
/* the dash is gone: the face is what marks it as a byline now */
.notes cite { display: flex; align-items: center; gap: 7px;
  font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .1em;
  text-transform: uppercase; color: var(--sepia); font-style: normal; margin-top: 6px; }

@media (max-width: 600px) {
  .result { grid-template-columns: 36px 76px minmax(0, 1fr); gap: 10px; padding: 12px; }
  /* 12 padding + 36 place + 10 gap across; 12 + 76 record + 10 gap down */
  .rocker { left: 58px; width: 76px; top: 98px; bottom: 12px; }
  .place { font-size: 24px; }
  .disc { width: 76px; height: 76px;
    background: radial-gradient(circle, var(--label-tint) 0 23px, var(--label) 23px 25px, var(--ink) 25px 26px, #151515 26px),
      repeating-radial-gradient(circle, #222 0 1px, #111 1px 3px); }
  .disc .label { width: 42px; font-size: 7.5px; top: 32%; }
  .disc .cat { display: none; }
  h3 { font-size: 18px; }
}
</style>
