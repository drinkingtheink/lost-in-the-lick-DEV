<script setup>
/*
 * The press sheet: a colour bar and specimen strip at the foot of every inner
 * page, the way a real press sheet carries its registration marks in the trim.
 *
 * It reads the swatch values LIVE off :root rather than listing hexes, so it
 * cannot drift from tokens.css -- a style guide that disagrees with the code is
 * worse than no style guide. The state chips use the real .card classes from
 * cards.css for the same reason: they are the actual thing, not a picture of it.
 *
 * One component used by all three pages, not three copies, per the README note
 * that a look two components share cannot live in either of them.
 */
import { onMounted, ref } from 'vue'

// token, label, and the one job it is allowed to do
const INKS = [
  ['--ink', 'ink', 'every line and border'],
  ['--paper', 'paper', 'the stock itself'],
  ['--khaki', 'khaki', 'card sleeves'],
  ['--hot', 'hot', 'live, now, and every action'],
  ['--sun', 'sun', 'progress, value, the win'],
  ['--punch', 'punch', 'you, and nothing else'],
  ['--teal', 'teal', 'settled, done'],
  ['--olive', 'olive', 'quiet asides'],
  ['--sky', 'sky', 'cool tints'],
  ['--plum', 'plum', 'grounds the dark panels'],
]

const inks = ref(INKS.map(([token, name, role]) => ({ token, name, role, value: '' })))

onMounted(() => {
  const root = getComputedStyle(document.documentElement)
  inks.value = INKS.map(([token, name, role]) => ({
    token, name, role, value: root.getPropertyValue(token).trim(),
  }))
})
</script>

<template>
  <section class="guide" aria-label="Design system in progress">
    <div class="guide-in">
      <header class="guide-head">
        <h2>Press sheet</h2>
        <p>The system this is being built toward. Swatches are read from <code>tokens.css</code> at
          runtime, so this strip cannot quietly disagree with the app.</p>
      </header>

      <div class="cols">
        <section class="col wide">
          <h3>Inks</h3>
          <ol class="bar">
            <li v-for="i in inks" :key="i.token" :title="`${i.token} — ${i.role}`">
              <i :style="{ background: `var(${i.token})` }"></i>
              <b>{{ i.name }}</b>
              <code>{{ i.value || '—' }}</code>
            </li>
          </ol>
        </section>

        <section class="col">
          <h3>Type</h3>
          <p class="spec slab">Killer Licks</p>
          <p class="meta">Alfa Slab One · display, shop-sign slab</p>
          <p class="spec body">A guitar lick you can't stop humming</p>
          <p class="meta">Work Sans · 400 / 600 / 700, everything read</p>
          <p class="spec hand">4 pts · bargain bin</p>
          <p class="meta">Caveat · biro, only where a hand wrote on the object</p>
        </section>

        <section class="col">
          <h3>State</h3>
          <!-- the real classes from cards.css, not a drawing of them -->
          <ul class="states">
            <li><span class="card"></span>at rest</li>
            <li><span class="card is-voted"></span>voted</li>
            <li><span class="card is-mine"></span>yours</li>
            <li><span class="card is-top"></span>won</li>
          </ul>
          <p class="meta">The border is always ink. The offset shadow carries the state.</p>
        </section>

        <section class="col">
          <h3>Stock</h3>
          <ul class="stock">
            <li><span class="sw ht"></span>halftone · sleeves, VU face</li>
            <li><span class="sw grain"></span>paper grain · every page</li>
          </ul>
          <p class="meta">Texture is printed on, never drawn in.</p>
        </section>
      </div>
    </div>
  </section>
</template>

<style scoped>
.guide { border-top: 3px solid var(--ink); background: var(--paper-2);
  padding: clamp(14px, 1.8vw, 20px) max(4vw, 16px) clamp(16px, 2vw, 24px); }
.guide-in { max-width: 1180px; margin: 0 auto; display: grid; gap: 12px; }

.guide-head { display: grid; gap: 4px; }
h2 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; margin: 0; font-size: 19px; }
.guide-head p { margin: 0; font-size: 13px; color: var(--sepia); max-width: 72ch; }
code { font: 600 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace; }

.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px 22px; align-items: start; }
.col.wide { grid-column: span 2; min-width: 0; }
h3 { font: 700 10px/1 "Work Sans", sans-serif; letter-spacing: .16em; text-transform: uppercase;
  color: var(--sepia); margin: 0 0 8px; }

/* the colour bar, the way it is printed in the trim of a real sheet */
.bar { list-style: none; margin: 0; padding: 0;
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 6px 3px; }
.bar li { display: grid; gap: 2px; min-width: 0; }
.bar i { display: block; width: 100%; height: 22px; border: 2px solid var(--ink); }
.bar b { font: 700 10px/1 "Work Sans", sans-serif; letter-spacing: .06em; }
.bar code { color: var(--sepia); font-size: 10px; }

.spec { margin: 0; overflow-wrap: anywhere; }
.spec.slab { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; font-size: 19px; line-height: 1.1; }
.spec.body { font-size: 13px; font-weight: 600; margin-top: 8px; }
/* Two faces do the reading. The third is a hand, and the press sheet has to
   say so, or it reads as a fourth voice someone introduced by accident. */
.spec.hand { font-family: var(--face-hand); font-weight: 700; font-size: 19px;
  line-height: 1.1; color: var(--plum); margin-top: 8px; }
.meta { margin: 3px 0 0; font-size: 11px; line-height: 1.35; color: var(--sepia); }

.states { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
.states li { display: flex; align-items: center; gap: 9px; font-size: 12px; }
.states .card { width: 30px; height: 20px; border-width: 2px; border-radius: 5px;
  box-shadow: 3px 3px 0 var(--ink); flex: none; }
.states .card.is-voted { box-shadow: 3px 3px 0 var(--hot); }
.states .card.is-mine { box-shadow: 3px 3px 0 var(--punch); }
.states .card.is-top { box-shadow: 3px 3px 0 var(--sun); }

.stock { list-style: none; margin: 0; padding: 0; display: grid; gap: 5px; }
.stock li { display: flex; align-items: center; gap: 9px; font-size: 12px; }
.sw { width: 30px; height: 20px; border: 2px solid var(--ink); flex: none; }
.sw.ht { position: relative; background: var(--khaki); --ht: rgba(12, 12, 12, .3); }
.sw.grain { background: var(--paper-grain), var(--paper); background-blend-mode: soft-light; }

@media (max-width: 760px) {
  .col.wide { grid-column: span 1; }
  .bar { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  .bar i { height: 18px; }
}
</style>
