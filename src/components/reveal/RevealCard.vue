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
defineProps({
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
</script>

<template>
  <article class="result" :class="{ mine, top: place === 1 }" :style="{ '--label': ink }">
    <span v-if="place === 1" class="crown">TOP OF THE PILE</span>
    <span v-else-if="mine" class="crown yours">YOUR PICK</span>

    <div class="place"><span>{{ String(place).padStart(2, '0') }}</span></div>

    <!-- out of the sleeve, because there is nothing left to hide -->
    <div class="disc">
      <span class="label">{{ by }}</span>
      <span class="hole"></span>
      <span class="cat">{{ cat }}</span>
    </div>

    <div class="body">
      <h3>{{ track.title }}</h3>
      <p class="artist">{{ track.artist }} · {{ track.year }}</p>

      <div class="score">
        <div class="bar"><i :style="{ width: Math.round(share * 100) + '%' }"></i></div>
        <b>{{ points }}</b><span class="unit">pts</span>
        <span v-if="yourPoints" class="yours-gave">you gave {{ yourPoints }}</span>
      </div>

      <ul v-if="notes.length" class="notes">
        <li v-for="(n, i) in notes" :key="i">
          <q>{{ n.text }}</q><cite>— {{ n.by }}</cite>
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
  gap: 16px; align-items: start;
  background: var(--white); border: 3px solid var(--ink); border-radius: 10px;
  padding: 16px; box-shadow: 5px 5px 0 var(--ink);
}
/* the crate's rule: border always ink, the offset shadow carries the state */
.result.top { box-shadow: 5px 5px 0 var(--sun); }
.result.mine { box-shadow: 5px 5px 0 var(--punch); }

.crown {
  position: absolute; top: -13px; right: 12px; z-index: 5;
  background: var(--sun); color: var(--ink); font: 700 11px/1 "Work Sans", sans-serif;
  letter-spacing: .14em; padding: 7px 10px; border: 2px solid var(--ink); border-radius: 3px;
  transform: rotate(3deg); box-shadow: 2px 2px 0 var(--ink);
}
.crown.yours { background: var(--punch); color: var(--white); }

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

.score { display: flex; align-items: baseline; gap: 8px; margin-top: 10px; }
.bar { flex: 1; height: 10px; min-width: 40px; background: var(--paper-2);
  border: 2px solid var(--ink); border-radius: 999px; overflow: hidden; align-self: center; }
.bar i { display: block; height: 100%; background: var(--label); }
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
.notes cite { display: block; font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .1em;
  text-transform: uppercase; color: var(--sepia); font-style: normal; margin-top: 4px; }

@media (max-width: 600px) {
  .result { grid-template-columns: 36px 76px minmax(0, 1fr); gap: 10px; padding: 12px; }
  .place { font-size: 24px; }
  .disc { width: 76px; height: 76px;
    background: radial-gradient(circle, var(--label-tint) 0 23px, var(--label) 23px 25px, var(--ink) 25px 26px, #151515 26px),
      repeating-radial-gradient(circle, #222 0 1px, #111 1px 3px); }
  .disc .label { width: 42px; font-size: 7.5px; top: 32%; }
  .disc .cat { display: none; }
  h3 { font-size: 18px; }
}
</style>
