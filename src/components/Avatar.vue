<script setup>
/*
 * A person, as a stamped disc.
 *
 * There are no photographs in this app and there should not be: the whole
 * thing is flat ink on cream stock, and a photo in it reads as a bug. So an
 * avatar here is what a record shop would give you -- initials on a pressed
 * label, ink border, hard offset shadow, the same chrome as the cards.
 *
 * WHERE THESE ARE ALLOWED is a product rule, not a styling one. Submissions
 * are anonymous until the reveal, so there are no avatars in the crate; they
 * appear only where a name is already public. See the note in RecordCard.
 *
 * The colour is deterministic on the name rather than random or index-based:
 * the same person is the same ink on the standings, on the reveal and in a
 * byline, which is the only thing that makes them scannable. Index-based would
 * have re-coloured everyone the moment the table re-sorted.
 */
import { computed } from 'vue'
import { YOU } from '../data/tracks.js'

const props = defineProps({
  name: { type: String, required: true },
  // sm = bylines, md = table rows and the station bar, lg = the winner
  size: { type: String, default: 'md' },
  // draw the offset shadow the cards use; off for dense rows and stacks
  raised: { type: Boolean, default: false },
  // on the ink bar and over the photo band, where an ink border vanishes
  onDark: { type: Boolean, default: false },
  /* Does this disc CARRY the name, or merely illustrate one already written
     next to it? Default is "merely", because that is the common case here --
     standings rows, the picked-by line and every byline all print the name
     already, and a disc that announces it too makes a screen reader say
     "Marcus picked by Marcus". Only the crew stack and the station bar, where
     the disc is the sole carrier, opt in. */
  labelled: { type: Boolean, default: false },
})

/*
 * --punch is held back for you across the whole palette (see tokens.css), so
 * it is not in this list -- you are punch and nobody else can be. The rest are
 * the inks a record can be pressed on, each paired with the text colour that
 * actually reads on it rather than one computed at runtime: there are six of
 * them and guessing contrast is how you end up with ink on plum.
 */
const INKS = [
  ['var(--hot)', 'var(--white)'],
  ['var(--sun)', 'var(--ink)'],
  ['var(--teal)', 'var(--white)'],
  ['var(--olive)', 'var(--white)'],
  ['var(--sky)', 'var(--ink)'],
  ['var(--plum)', 'var(--white)'],
]

const you = computed(() => props.name === YOU)

/* Initials, not a crop of the name: one letter per word, two at most. A single
   letter is correct for "Marcus" -- padding it to "MA" reads as an airport. */
const initials = computed(() =>
  props.name.split(/\s+/).filter(Boolean).slice(0, 2)
    .map(w => w[0]).join('').toUpperCase())

const ink = computed(() => {
  if (you.value) return ['var(--punch)', 'var(--white)']
  // djb2, for no reason beyond being stable and spreading short names well
  let h = 5381
  for (const c of props.name) h = ((h << 5) + h + c.charCodeAt(0)) >>> 0
  return INKS[h % INKS.length]
})
</script>

<template>
  <span
    class="av"
    :class="[size, { raised, you, 'on-dark': onDark }]"
    :style="{ '--av-bg': ink[0], '--av-fg': ink[1] }"
    :title="name"
    :aria-hidden="labelled ? undefined : 'true'"
  ><span aria-hidden="true">{{ initials }}</span><span v-if="labelled" class="sr">{{ name }}</span></span>
</template>

<style scoped>
.av {
  flex: none; display: inline-grid; place-items: center; border-radius: 50%;
  background: var(--av-bg); color: var(--av-fg);
  border: 2px solid var(--ink);
  font-family: "Work Sans", sans-serif; font-weight: 700; letter-spacing: .02em;
  line-height: 1; user-select: none; vertical-align: middle;
}
/* Yours is ringed as well as punch-filled. Colour alone would not survive a
   grayscale print or a colourblind reader, and "which one is me" is the single
   question the standings table exists to answer.

   OUTLINE, not box-shadow, and that is the whole point of it: .raised also
   wants box-shadow for the card offset, and the two cannot share the property
   -- written as a shadow the ring won every place it was not raised and lost
   every place it was, which is exactly backwards, since the table is where it
   matters most. outline composes with box-shadow instead of fighting it. */
.av.you { outline: 2px solid var(--punch); outline-offset: 2px; }
/* an ink border is invisible on ink */
.av.on-dark { border-color: var(--paper); }
.av.raised { box-shadow: 2px 2px 0 var(--ink); }
.av.you.raised { box-shadow: 2px 2px 0 var(--punch); }

.av.sm { width: 22px; height: 22px; font-size: 9px; }
.av.md { width: 34px; height: 34px; font-size: 13px; }
.av.lg { width: 46px; height: 46px; font-size: 17px; }

.sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }

@media (max-width: 600px) {
  .av.lg { width: 38px; height: 38px; font-size: 14px; }
  .av.md { width: 30px; height: 30px; font-size: 12px; }
}
</style>
