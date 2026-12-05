<script setup>
/*
 * The reveal. Voting has closed, the crate is re-ordered by score, and the
 * records come out of their sleeves with names on the labels.
 *
 * This is the page the round has been promising in three places -- the liner
 * note placeholder, the ticker, and the lock-in stamp -- and the first time
 * anything you wrote during the round is read back to you.
 */
import { computed } from 'vue'
import StationBar from '../round/StationBar.vue'
import RevealCard from './RevealCard.vue'
import {
  TRACKS, LABEL_INK, RESULTS, NOTES, CLOSED_AT, ROUND, ROUNDS, BUDGET, catalogueNo,
} from '../../data/tracks.js'

const props = defineProps({
  // what you placed during the round, so the page can show it back
  yourVotes: { type: Object, default: () => ({}) },
})

defineEmits(['back'])

const byId = Object.fromEntries(TRACKS.map(t => [t.id, t]))
const top = RESULTS[0].points

const rows = computed(() => RESULTS.map((r, i) => ({
  ...r,
  place: i + 1,
  track: byId[r.id],
  ink: LABEL_INK[r.id],
  notes: NOTES[r.id] || [],
  cat: catalogueNo(TRACKS.findIndex(t => t.id === r.id)),
  share: r.points / top,
  yourPoints: props.yourVotes[r.id] || 0,
})))

const mine = computed(() => rows.value.find(r => r.mine))
const spent = computed(() =>
  Object.values(props.yourVotes).reduce((a, b) => a + b, 0))

// did the record you backed hardest actually win?
const yourTop = computed(() => {
  const ranked = rows.value.filter(r => r.yourPoints > 0)
    .sort((a, b) => b.yourPoints - a.yourPoints)
  return ranked[0] || null
})
</script>

<template>
  <div class="app">
    <StationBar :ticker="`Round ${ROUND} is in · ${RESULTS[0].by} takes it with ${top} points · voting closed ${CLOSED_AT}`" />

    <section class="head">
      <div class="head-in">
        <div class="league">
          <b>The Wednesday Crew</b><span>Round {{ ROUND }} of {{ ROUNDS }}</span><span>closed {{ CLOSED_AT }}</span>
        </div>
        <h1>The <em>Reveal</em></h1>
        <p class="blurb">
          Ninety points went out across nine records. Here is where they landed,
          and who has been hiding behind them.
        </p>
      </div>
    </section>

    <div class="main">
      <!-- your round, before the table, because it is the bit you came for -->
      <aside v-if="mine" class="yours">
        <h2>Your round</h2>
        <dl>
          <div><dt>Your pick</dt><dd>{{ mine.track.title }}</dd></div>
          <div><dt>Finished</dt><dd><b>{{ mine.place }}</b> of {{ RESULTS.length }}, on {{ mine.points }} points</dd></div>
          <div v-if="yourTop">
            <dt>You backed</dt>
            <dd>
              {{ yourTop.track.title }} hardest, with {{ yourTop.yourPoints }} —
              <template v-if="yourTop.place === 1">and it won.</template>
              <template v-else>it came {{ yourTop.place }}.</template>
            </dd>
          </div>
          <div><dt>You spent</dt><dd>{{ spent }} of {{ BUDGET }}</dd></div>
        </dl>
      </aside>

      <ol class="rundown">
        <li v-for="r in rows" :key="r.id">
          <RevealCard
            :place="r.place"
            :track="r.track"
            :by="r.by"
            :points="r.points"
            :ink="r.ink"
            :mine="!!r.mine"
            :your-points="r.yourPoints"
            :notes="r.notes"
            :share="r.share"
            :cat="r.cat"
          />
        </li>
      </ol>
    </div>

    <footer class="foot">
      <button class="back" type="button" @click="$emit('back')">Back to the round</button>
    </footer>
  </div>
</template>

<style scoped>
.app { min-height: 100svh; background: var(--paper-grain), var(--paper); background-blend-mode: soft-light; color: var(--ink);
  font: 16px/1.5 "Work Sans", "Helvetica Neue", Arial, sans-serif; animation: appIn .5s ease-out both; }

/* No crate photograph here. The round's header is a shopfront; this one is a
   results sheet, and it should read as paper rather than atmosphere. */
.head { position: relative; background: var(--ink); color: var(--white);
  border-bottom: 5px solid var(--sun);
  padding: clamp(24px, 4vw, 44px) max(4vw, 16px) clamp(20px, 3vw, 32px);
  --ht: rgba(255, 197, 58, .3); --ht-fade: linear-gradient(to left, #000, transparent 72%); }
.head-in { max-width: 1180px; margin: 0 auto; display: grid; gap: 12px; }
.league { font-weight: 600; font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px 16px; color: var(--khaki); }
.league b { background: var(--sun); color: var(--ink); padding: 2px 8px; border-radius: 4px; font-weight: 700; }
h1 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; margin: 0;
  font-size: clamp(34px, 5vw, 52px); line-height: 1.05; }
h1 em { font-style: normal; color: var(--sun); }
.blurb { max-width: 56ch; margin: 0; font-size: 17px; color: rgba(255, 253, 247, .88); }

.main { max-width: 1180px; margin: 0 auto;
  padding: clamp(20px, 3vw, 36px) max(4vw, 16px) 40px;
  display: grid; grid-template-columns: 300px minmax(0, 1fr); gap: clamp(20px, 3vw, 40px);
  align-items: start; }

.yours { position: sticky; top: 24px; background: var(--ink); color: var(--white);
  border: 3px solid var(--ink); border-radius: 14px; padding: 18px; }
.yours h2 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400;
  margin: 0 0 12px; font-size: 20px; color: var(--punch); }
.yours dl { margin: 0; display: grid; gap: 10px; }
.yours dt { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .12em;
  text-transform: uppercase; color: var(--khaki); margin-bottom: 3px; }
.yours dd { margin: 0; font-size: 15px; line-height: 1.35; }
.yours dd b { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400;
  font-size: 20px; color: var(--punch); }

.rundown { list-style: none; margin: 0; padding: 0; display: grid; gap: 18px; }

.foot { text-align: center; padding: 10px 16px 48px; }
.back { background: none; border: 0; font: 600 14px/1 "Work Sans", sans-serif;
  text-decoration: underline; cursor: pointer; color: var(--ink); min-height: 44px; }
.back:focus-visible { outline: 3px solid var(--hot); outline-offset: 2px; }

@media (max-width: 860px) {
  .main { grid-template-columns: minmax(0, 1fr); }
  .yours { position: static; }
}
</style>
