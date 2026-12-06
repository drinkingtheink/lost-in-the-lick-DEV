<script setup>
/*
 * The season table. The reveal answers "who won this round"; this answers
 * "who is actually winning", and the two are deliberately different people.
 *
 * Round 4's column is derived from RESULTS in tracks.js rather than retyped,
 * so this page cannot contradict the reveal one click away.
 */
import { computed } from 'vue'
import StationBar from '../round/StationBar.vue'
import StyleGuide from '../StyleGuide.vue'
import CrateShot from '../round/CrateShot.vue'
import Avatar from '../Avatar.vue'
import { PLAYED, STANDINGS, ROUND, ROUNDS, YOU } from '../../data/tracks.js'


const slots = Array.from({ length: ROUNDS }, (_, i) => i + 1)
const promptFor = Object.fromEntries(PLAYED.map(r => [r.round, r.prompt]))
const leader = STANDINGS[0]

const rows = computed(() => STANDINGS.map(r => ({
  ...r,
  share: r.total / leader.total,
  // points per round, indexed by round number so empty slots stay empty
  byRound: Object.fromEntries(r.rounds.map(x => [x.round, x.points])),
})))

const you = computed(() => rows.value.find(r => r.you))
const behind = computed(() => leader.total - (you.value?.total ?? 0))
const bestRound = computed(() => {
  if (!you.value) return null
  return you.value.rounds.reduce((a, b) => (b.points > a.points ? b : a))
})
const remaining = ROUNDS - PLAYED.length
</script>

<template>
  <div class="app">
    <StationBar
      :ticker="`Season standings after ${PLAYED.length} of ${ROUNDS} rounds · ${leader.name} leads on ${leader.total} · ${remaining} rounds still to play`"
    />

    <section class="head">
      <CrateShot />
      <div class="head-in">
        <div class="league">
          <b>The Wednesday Crew</b>
          <span>{{ PLAYED.length }} of {{ ROUNDS }} rounds played</span>
          <span>{{ remaining }} to go</span>
        </div>
        <h1>The <em>Standings</em></h1>
        <p class="blurb">
          Every round pays out the same ninety points. This is where they have
          piled up so far — which is not the same thing as who won last night.
        </p>
      </div>
    </section>

    <div class="main">
      <ol class="table">
        <li v-for="r in rows" :key="r.name">
          <article class="row card" :class="{ 'is-top': r.place === 1, 'is-mine': r.you }">
            <span v-if="r.place === 1" class="card-sticker is-top">LEADING</span>

            <span class="place">{{ r.place }}</span>

            <Avatar :name="r.name" :size="r.place === 1 ? 'lg' : 'md'" raised />

            <div class="who">
              <h3>{{ r.name }}<em v-if="r.you"> · you</em></h3>

              <!-- the whole season, so the empty slots show how much is left -->
              <ol class="form" :aria-label="`${r.name}'s points by round`">
                <li
                  v-for="n in slots"
                  :key="n"
                  :class="{ played: r.byRound[n] !== undefined, now: n === ROUND }"
                  :title="promptFor[n] ? `Round ${n}: ${promptFor[n]}` : `Round ${n} not played yet`"
                >{{ r.byRound[n] ?? '' }}</li>
              </ol>

              <div class="tally" aria-hidden="true"><i :style="{ width: (r.share * 100).toFixed(1) + '%' }"></i></div>
            </div>

            <span class="total">{{ r.total }}<small>pts</small></span>
          </article>
        </li>
      </ol>

      <aside class="season">
        <h2>Your season</h2>
        <dl>
          <div><dt>Standing</dt><dd><b>{{ you.place }}</b> of {{ rows.length }}</dd></div>
          <div><dt>Points</dt><dd>{{ you.total }}</dd></div>
          <div v-if="bestRound">
            <dt>Best round</dt>
            <dd>Round {{ bestRound.round }} — {{ bestRound.points }} points</dd>
          </div>
          <div><dt>Off the lead</dt><dd>{{ behind }}, with {{ remaining }} rounds left</dd></div>
        </dl>
        <p class="note">
          {{ YOU }}, there are {{ remaining * 10 }} points still on the floor.
        </p>
      </aside>
    </div>

    <StyleGuide />

  </div>
</template>

<style scoped>
.app { min-height: 100svh; background: var(--paper-grain), var(--paper); background-blend-mode: soft-light; color: var(--ink);
  font: 16px/1.5 "Work Sans", "Helvetica Neue", Arial, sans-serif; animation: appIn .5s ease-out both; }

/* The reveal's header is a results sheet ruled in --sun, the round's is a
   shopfront. This one is the league table pinned to the wall: same dark stock,
   ruled in --teal, the ink tokens.css gives to settled and done. */
/* Same photo band as the crate's header -- the pages differ only in the rule
   along the bottom. isolation/overflow are what the shot needs to sit in. */
.head { position: relative; isolation: isolate; overflow: hidden;
  background: var(--ink); color: var(--white);
  border-bottom: 5px solid var(--teal);
  min-height: clamp(260px, 34vh, 380px); display: grid; align-content: center;
  padding: clamp(24px, 4vw, 44px) max(4vw, 16px) clamp(20px, 3vw, 32px);
  --ht: rgba(15, 138, 132, .32); --ht-fade: linear-gradient(to left, #000, transparent 72%); }
.head-in { position: relative; z-index: 1; max-width: 1180px; margin: 0 auto; display: grid; gap: 12px; }
.league { font-weight: 600; font-size: 14px; display: flex; flex-wrap: wrap; gap: 6px 16px; color: var(--khaki); }
.league b { background: var(--paper); color: var(--ink); padding: 2px 8px; border-radius: 4px; font-weight: 700; }
h1 { font-family: "Alfa Slab One", Rockwell, "Roboto Slab", Georgia, serif; font-weight: 400; margin: 0;
  font-size: clamp(34px, 5vw, 52px); line-height: 1.05; color: var(--white); }
h1 em { font-style: normal; color: var(--teal); -webkit-text-stroke: 1.5px var(--paper); paint-order: stroke fill; }
.blurb { max-width: 62ch; margin: 0; font-size: 17px; color: rgba(255, 253, 247, .9); }

.main { max-width: 1180px; margin: 0 auto; padding: clamp(20px, 3vw, 36px) max(4vw, 16px) 80px;
  display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: clamp(20px, 3vw, 40px); align-items: start; }

.table { list-style: none; margin: 0; padding: 0; display: grid; gap: 14px; }
/* place, face, name block, total */
.row { position: relative; display: grid; grid-template-columns: 52px auto minmax(0, 1fr) auto;
  gap: 16px; align-items: center; padding: 14px; }
.place { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-size: 30px; line-height: 1;
  text-align: center; color: var(--sepia); }
.is-top .place { color: var(--sun); -webkit-text-stroke: 1.2px var(--ink); paint-order: stroke fill; }
.is-mine .place { color: var(--punch); }
.who h3 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; margin: 0 0 6px;
  font-size: 20px; line-height: 1.1; }
.who h3 em { font-style: normal; font-size: 13px; font-family: "Work Sans", sans-serif; font-weight: 700;
  letter-spacing: .1em; text-transform: uppercase; color: var(--punch); }

/* the full season, not just the played part: the blanks are the point */
.form { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 3px; }
.form li { width: 26px; height: 22px; border-radius: 3px; border: 2px solid var(--khaki-d);
  background: transparent; color: transparent;
  font: 700 11px/18px "Work Sans", sans-serif; text-align: center; }
.form li.played { border-color: var(--ink); background: var(--paper-2); color: var(--ink); }
.form li.now { border-color: var(--hot); }

/* Named .tally, not .bar, on purpose. StationBar's root element carries the
   class "bar", and Vue stamps THIS component's scope id onto a child
   component's root -- so a .bar rule written here silently restyles the
   station bar. It collapsed it from 68px to 24px. */
.tally { height: 8px; border-radius: 4px; background: var(--khaki); box-shadow: inset 0 0 0 2px rgba(12, 12, 12, .18); overflow: hidden; }
.tally i { display: block; height: 100%; background: var(--ink); }
.is-top .tally i { background: var(--sun); }
.is-mine .tally i { background: var(--punch); }

.total { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-size: 28px; line-height: 1;
  text-align: right; min-width: 64px; }
.total small { display: block; font: 700 10px/1 "Work Sans", sans-serif; letter-spacing: .14em;
  color: var(--sepia); margin-top: 4px; }

.season { position: sticky; top: 16px; background: var(--ink); color: var(--white);
  border-radius: 14px; padding: 18px; display: grid; gap: 12px; }
.season h2 { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; margin: 0;
  font-size: 20px; color: var(--teal); }
.season dl { margin: 0; display: grid; gap: 10px; }
.season dl > div { display: grid; gap: 2px; border-top: 1px solid rgba(255, 253, 247, .14); padding-top: 9px; }
.season dl > div:first-child { border-top: 0; padding-top: 0; }
.season dt { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .12em; text-transform: uppercase; color: var(--khaki); }
.season dd { margin: 0; font-size: 15px; }
.season dd b { font-family: "Alfa Slab One", Rockwell, Georgia, serif; font-weight: 400; font-size: 20px; color: var(--punch); }
.season .note { margin: 0; font-size: 13px; color: var(--khaki); border-top: 1px solid rgba(255, 253, 247, .14); padding-top: 12px; }


@media (max-width: 860px) {
  .main { grid-template-columns: minmax(0, 1fr); }
  .season { position: static; }
}
@media (max-width: 600px) {
  .row { grid-template-columns: 40px auto minmax(0, 1fr) auto; gap: 10px; padding: 12px; }
  .place { font-size: 24px; }
  .total { font-size: 22px; min-width: 52px; }
  .form li { width: 22px; height: 20px; font-size: 10px; line-height: 16px; }
}
</style>
