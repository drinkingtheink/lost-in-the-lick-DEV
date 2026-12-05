<script setup>
/*
 * Points spent, read as a VU meter. Ticks and zone arcs are computed from the
 * same polar geometry the needle sweeps through: -50deg at zero, +50deg at
 * full budget, radius 120 from (150, 150).
 */
import { computed } from 'vue'
import { BUDGET } from '../../data/tracks.js'

const props = defineProps({
  spent: { type: Number, required: true },
  // down to the last point or two: the meter can't settle
  onTheLine: { type: Boolean, default: false },
})

const polar = (v, r) => {
  const a = (-50 + v * 10) * Math.PI / 180
  return [150 + Math.sin(a) * r, 150 - Math.cos(a) * r]
}

const ticks = computed(() => {
  const out = []
  for (let v = 0; v <= BUDGET; v++) {
    const [x, y] = polar(v, 120)
    const [x2, y2] = polar(v, v % 5 ? 108 : 102)
    out.push({ kind: 'line', x1: x.toFixed(1), y1: y.toFixed(1), x2: x2.toFixed(1), y2: y2.toFixed(1) })
    if (v % 2 === 0) {
      const [tx, ty] = polar(v, 88)
      out.push({
        kind: 'text', v, x: tx.toFixed(1), y: (ty + 5).toFixed(1),
        fill: v >= 8 ? '#ff4f2e' : v >= 6 ? '#9a6b10' : '#0b6b66',
      })
    }
  }
  return out
})

const arc = (from, to, r) => {
  const [x1, y1] = polar(from, r)
  const [x2, y2] = polar(to, r)
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`
}

const zones = computed(() => [
  { d: arc(0, 6, 130), stroke: '#0f8a84' },
  { d: arc(6, 8, 130), stroke: '#ffc53a' },
  { d: arc(8, BUDGET, 130), stroke: '#ff4f2e' },
])
const rail = computed(() => arc(0, BUDGET, 120))
const angle = computed(() => -50 + props.spent * 10)
</script>

<template>
  <div class="vu ht" :class="{ 'on-the-line': onTheLine }" aria-hidden="true">
    <!-- cropped to the drawing: the arc spans x 45-255, y 17-163, so a 0 0 300 172
         box left the dial floating in dead space inside its own bezel -->
    <svg viewBox="36 10 228 158">
      <!-- zones, the way a real VU is banded: teal while you've points in hand,
           gold as you close in, orange at the line -->
      <g fill="none" stroke-width="9" stroke-linecap="butt">
        <path v-for="z in zones" :key="z.stroke" :d="z.d" :stroke="z.stroke" />
      </g>
      <path :d="rail" fill="none" stroke="#3a352b" stroke-width="2" />
      <g stroke="#0c0c0c" stroke-width="3" font-family="Work Sans, Arial, sans-serif" font-size="15" font-weight="700" text-anchor="middle">
        <template v-for="(t, i) in ticks" :key="i">
          <line v-if="t.kind === 'line'" :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2" />
          <text v-else :x="t.x" :y="t.y" stroke="none" :fill="t.fill">{{ t.v }}</text>
        </template>
      </g>
      <text x="150" y="118" text-anchor="middle" font-family="Alfa Slab One, Rockwell, Georgia, serif" font-size="22" fill="#0c0c0c">VU</text>
      <g class="needle" :style="{ '--vu-angle': angle + 'deg' }">
        <path d="M150 150 L150 29" stroke="#0c0c0c" stroke-width="3" stroke-linecap="round" />
      </g>
      <circle cx="150" cy="150" r="13" fill="#0c0c0c" />
      <circle cx="150" cy="150" r="5" fill="#ff4f2e" />
    </svg>
    <div class="glass"></div>
  </div>
</template>

<style scoped>
.vu { position: relative; overflow: hidden; background: #f6e9c9; border-radius: 10px; border: 3px solid var(--ink-3);
  box-shadow: inset 0 0 calc(18px + 13px * var(--heat, 0)) rgba(150, 62, 10, calc(.25 + .28 * var(--heat, 0)));
  transition: box-shadow .6s ease-out; --ht: rgba(12, 12, 12, .13); }
.vu svg { display: block; width: 100%; height: auto; }

/* Meter glass, the same two passes as the tuner: a fixed curved highlight, then a
   travelling one. On the tuner the fixed pass rides ::before, but here .ht has
   already claimed it for the halftone, so it goes on ::after. */
.vu::after { content: ""; position: absolute; inset: 0; z-index: 2; pointer-events: none; border-radius: inherit;
  background: linear-gradient(176deg, rgba(255, 255, 255, .62) 0 24%, rgba(255, 255, 255, .1) 24% 48%, rgba(255, 255, 255, 0) 48%); }
.glass { position: absolute; top: -25%; bottom: -25%; left: -30%; width: 20%; z-index: 3; pointer-events: none;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, .9), transparent); transform: skewX(-16deg); opacity: 0;
  /* off the tuner's 7s/.7s, so the two dials in one viewport never flash together */
  animation: vuSheen 8.5s 1.6s linear infinite; }
@keyframes vuSheen { 0% { left: -30%; opacity: 0; } 5% { opacity: .95; } 30% { left: 118%; opacity: 0; } 100% { left: 118%; opacity: 0; } }
.needle { transform-origin: 150px 150px; transform: rotate(var(--vu-angle, 0deg));
  transition: transform .7s cubic-bezier(.3, 1.7, .5, 1); }

/* The last point or two. The housing stays put -- only the arm hunts, the way a
   real needle does when the signal is pinned -- and the face is lit red from
   inside, so the urgency reads even in a still frame. */
/* The lit state is declared as well as animated. faceHeat overrides it while it
   runs; with animations suppressed this is what remains, so the urgency still
   reads -- which was the whole point of lighting the face rather than only
   moving the needle. */
.vu.on-the-line { background-color: #f4ddb2;
  box-shadow: inset 0 0 46px rgba(205, 45, 10, .72), inset 0 0 14px rgba(255, 90, 40, .45);
  animation: faceHeat 1.15s ease-in-out infinite; }
.vu.on-the-line .needle { animation: needleHunt .09s linear infinite; transition: none; }
</style>
