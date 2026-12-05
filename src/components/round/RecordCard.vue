<script setup>
/*
 * One submission: a sleeve with the record sliding out, and the controls.
 * --label is this record's own ink; it stays on the sleeve and the label
 * itself, so the card is plain white stock.
 */
import { computed } from 'vue'
import { MAX_PER } from '../../data/tracks.js'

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
</script>

<template>
  <article
    class="track"
    :class="{ mine: track.mine, voted: points > 0, spinning }"
    :style="{ '--label': ink }"
  >
    <span v-if="track.mine" class="sticker">YOUR PICK</span>

    <div class="sleeve">
      <div class="disc"><span class="hole"></span></div>
      <div class="jacket ht" :data-cat="cat"></div>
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
  background: var(--white); border: 3px solid var(--ink); border-radius: 10px; padding: 14px; box-shadow: 5px 5px 0 var(--ink);
  transition: transform .15s, box-shadow .15s; }
.track.voted { box-shadow: 5px 5px 0 var(--hot); }
.sleeve { position: relative; width: 128px; height: 128px; }
.jacket { position: absolute; inset: 0; background: var(--khaki); border: 3px solid var(--ink); border-radius: 4px; z-index: 2;
  background-image: radial-gradient(circle at 50% 50%, transparent 0 21px, var(--ink) 21px 23px, transparent 23px),
    linear-gradient(var(--ink) 0 9px, var(--label) 9px 16px, var(--ink) 16px 18px, transparent 18px); overflow: hidden;
  --ht: rgba(12, 12, 12, .17); --ht-fade: linear-gradient(to bottom, transparent, #000 85%); }
.jacket::after { content: attr(data-cat); position: absolute; left: 6px; bottom: 5px; font: 700 10px/1 "Work Sans", sans-serif; letter-spacing: .08em; }
.disc { position: absolute; width: 118px; height: 118px; top: 5px; left: 22px; border-radius: 50%; z-index: 1;
  background: radial-gradient(circle, var(--label-tint) 0 20px, var(--label) 20px 22px, var(--label-tint) 22px 33px, var(--ink) 33px 34px,
    #151515 34px, #151515 100%), repeating-radial-gradient(circle, #222 0 1px, #111 1px 3px);
  background-blend-mode: normal; box-shadow: 0 0 0 2px var(--ink); transition: left .45s cubic-bezier(.3, 1.4, .5, 1); }
.disc::before { content: ""; position: absolute; inset: 0; border-radius: 50%;
  background: repeating-radial-gradient(circle, transparent 0 34px, rgba(255,255,255,.06) 34px 35px, transparent 35px 37px); }
.disc::after { content: "PROMO"; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-12deg);
  font: 700 8px/1 "Work Sans", sans-serif; letter-spacing: .12em; color: var(--ink); }
.hole { position: absolute; left: 50%; top: 50%; width: 6px; height: 6px; margin: -3px; border-radius: 50%; background: var(--ink); }
.track:hover .disc, .track.spinning .disc { left: 34px; }
.track.spinning .disc { animation: spin 1.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }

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
.mine { background: var(--khaki); }
.sticker { position: absolute; top: -12px; right: 14px; background: var(--ink); color: var(--white); font: 700 11px/1 "Work Sans", sans-serif;
  letter-spacing: .12em; padding: 6px 9px; border-radius: 4px; transform: rotate(3deg); }

@media (max-width: 600px) {
  .track { grid-template-columns: 108px minmax(0, 1fr); gap: 10px; padding: 12px; }
  .sleeve { width: 92px; height: 92px; }
  .disc { width: 84px; height: 84px; top: 4px; left: 14px;
    background: radial-gradient(circle, var(--label-tint) 0 14px, var(--label) 14px 16px, var(--label-tint) 16px 23px, var(--ink) 23px 24px, #151515 24px); }
  .track:hover .disc, .track.spinning .disc { left: 22px; }
  .disc::after { display: none; }
  .jacket { background-image: radial-gradient(circle at 50% 50%, transparent 0 15px, var(--ink) 15px 17px, transparent 17px),
    linear-gradient(var(--ink) 0 7px, var(--label) 7px 12px, var(--ink) 12px 14px, transparent 14px); }
  h3 { font-size: 18px; }
}
</style>
