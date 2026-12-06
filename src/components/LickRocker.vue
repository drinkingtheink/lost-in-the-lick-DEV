<script setup>
/*
 * The real rocker, small, rocking out on his own.
 *
 * This is RockerScene -- the actual 814x860 artwork off the splash, not a
 * redraw of it. What it is NOT is the splash ENGINE: useSplashStage() boots
 * against the whole splash (logo, cta, iris, encore, the enter button) and
 * queries all of them, so it cannot run inside a card. So the art is the
 * splash's and the motion is a CSS approximation of its idle: the upper body
 * swings about the same waist pivot the engine uses, and the whole rig leaves
 * the floor half a beat out of phase with it.
 *
 * THE LEGS ARE THE CATCH. <path id="legL"/> and <path id="legR"/> ship with no
 * `d` at all -- the engine writes their geometry every frame so they can
 * stretch with the bounce -- which means a RockerScene mounted without the
 * engine renders legless. The values below are the engine's own leg() at the
 * idle pose, so he stands the way he stands on the splash.
 *
 * THE SMOKE IS THE SAME TRAP AS THE LEGS. <g id="smokeInk"> and
 * <g id="smokeFill"> ship EMPTY -- every puff is a <circle> the splash engine
 * creates at runtime and appends -- so a rig mounted without the engine has a
 * lit cigarette and nothing coming off it. Emitted here instead, below.
 *
 * Duplicate ids are fine here, and worth saying why since a second copy of a
 * 33-id SVG looks alarming. The engine resolves everything through
 * root.querySelector() scoped to the SPLASH root, so it can never pick up this
 * copy. The four url(#...) references -- dots, buds, ember, lensClip -- resolve
 * document-wide to the splash's defs, which are the identical definitions in
 * the identical coordinate space. Nothing crosses over.
 */
import { onMounted, onBeforeUnmount, ref } from 'vue'
import RockerScene from './splash/RockerScene.vue'
import { PIVOT, HIP_L, HIP_R, ANK_L, ANK_R, legD, rotate } from '../composables/rigGeometry.js'

const SVGNS = 'http://www.w3.org/2000/svg'

const scene = ref(null)
let raf = null
let smoke = null

/*
 * HE DUCK WALKS, back and forth, for as long as the card is on screen.
 *
 * This is why the motion is JavaScript now and not the two keyframes it used
 * to be. A duck walk IS the leg kick -- take that away and it is a character
 * sliding sideways -- and #legL/#legR are paths whose `d` has to be rewritten
 * every frame. CSS cannot do that, and animating the shoes alone would walk
 * the feet out from under the legs.
 *
 * The skeleton and legD() come from rigGeometry.js, shared with the splash
 * engine. The rest pose used to live here as two hardcoded `d` strings with a
 * comment warning they would go stale if the rig moved; now there is nothing
 * to go stale.
 */
const BEAT = 620                  // ms; the tempo the CSS idle used
const STEP = BEAT                 // one kick per beat
const LAP = 8 * BEAT              // out and back
const TRAVEL = 48                 // units each way. The crop widens to match.
const LIFT = 9                    // hop height
const KICK = 30                   // how far the leading ankle reaches

/* Him standing, with every offset at zero. Used to MEASURE the crop, and as
   the still frame under reduced motion. It has to be a separate pose rather
   than pose(parts, 0): at ms=0 the lean term is at full deflection, so the
   measurement would have been taken off a leaning figure. */
/*
 * SMOKE. Deliberately a smaller, simpler emitter than the splash's rather
 * than a copy of it: the engine's also has to serve a rocket-exhaust trail
 * and a puff-rate that moves tempo, neither of which exists on a card.
 *
 * Two numbers are tuned AWAY from the engine's, for size. This viewBox is
 * ~810 units shown in ~104px, so the splash's 18-30 unit puffs would land at
 * two or three pixels and read as dirt rather than smoke; they are 30-50
 * here. And they are emitted every 0.14s rather than 0.075, because at this
 * scale the engine's rate packs them into a solid bar.
 *
 * The rest -- rise, drift, wander, the swell-then-shrink radius -- is the
 * engine's own, so the two read as the same cigarette.
 */
const PUFF_EVERY = 0.14
const PUFF_LIFE = [2.2, 2.8]
const PUFF_SIZE = [30, 50]

/* Where a puff is born, asked of the DOM rather than taken from a constant.
   The engine multiplies out its own rig/top/cig matrices to find the tip; the
   same answer is available by asking the ember where it IS, which cannot go
   stale if the cigarette is ever re-drawn or re-hung. getCTM() is relative to
   the viewport, so composing with the smoke layer's inverse puts the point in
   the coordinate space the puffs are actually appended to. */
function tipOf(ember, layer) {
  const b = ember.getBBox()
  const m = layer.getCTM().inverse().multiply(ember.getCTM())
  return new DOMPoint(b.x + b.width / 2, b.y + b.height / 2).matrixTransform(m)
}

function spawn(smoke) {
  const t = tipOf(smoke.ember, smoke.ink)
  const ink = document.createElementNS(SVGNS, 'circle')
  const fill = document.createElementNS(SVGNS, 'circle')
  smoke.ink.appendChild(ink)
  smoke.fill.appendChild(fill)
  smoke.puffs.push({
    ink, fill, x: t.x, y: t.y, age: 0,
    life: PUFF_LIFE[0] + Math.random() * (PUFF_LIFE[1] - PUFF_LIFE[0]),
    size: PUFF_SIZE[0] + Math.random() * (PUFF_SIZE[1] - PUFF_SIZE[0]),
    seed: Math.random() * 6.28, drift: -14 - Math.random() * 16,
  })
  return smoke.puffs[smoke.puffs.length - 1]
}

function place(s) {
  const q = s.age / s.life
  const x = s.x + s.drift * s.age + Math.sin(s.seed + s.age * 2.6) * 14 * Math.min(1, s.age)
  const y = s.y - 55 * s.age - 5 * s.age * s.age
  const r = s.size * Math.sin(Math.PI * Math.pow(q, 0.6)) * (0.35 + q)
  for (const [el, rr] of [[s.ink, r + 4.5], [s.fill, r]]) {
    el.setAttribute('cx', x.toFixed(1))
    el.setAttribute('cy', y.toFixed(1))
    el.setAttribute('r', Math.max(0, rr).toFixed(1))
  }
}

function smokeStep(smoke, dt) {
  smoke.clock += dt
  while (smoke.clock > PUFF_EVERY) { smoke.clock -= PUFF_EVERY; spawn(smoke) }
  for (let i = smoke.puffs.length - 1; i >= 0; i--) {
    const s = smoke.puffs[i]
    s.age += dt
    if (s.age >= s.life) { s.ink.remove(); s.fill.remove(); smoke.puffs.splice(i, 1); continue }
    place(s)
  }
}

/* A still curl for reduced motion, for the same reason the rest of this rig
   declares its resting state: suppressing movement should leave a lit
   cigarette smoking, not a lit cigarette doing nothing. One spawn per slot
   across the life, posed once and never stepped. */
function smokeStill(smoke) {
  for (let i = 1; i <= 5; i++) {
    const s = spawn(smoke)
    s.age = (i / 6) * s.life
    place(s)
  }
}

function clearSmoke(smoke) {
  for (const s of smoke.puffs) { s.ink.remove(); s.fill.remove() }
  smoke.puffs.length = 0
}

function rest(svg) {
  svg.rig.style.transform = ''
  svg.top.style.transform = ''
  if (svg.shoeL) svg.shoeL.style.transform = ''
  if (svg.shoeR) svg.shoeR.style.transform = ''
  svg.legL.setAttribute('d', legD(HIP_L, ANK_L, -1))
  svg.legR.setAttribute('d', legD(HIP_R, ANK_R, 1))
}

function pose(svg, ms) {
  const lap = (ms % LAP) / LAP            // 0..1 across the round trip
  const step = (ms % STEP) / STEP         // 0..1 within one kick
  const hop = Math.sin(Math.PI * step)

  const shift = TRAVEL * Math.sin(2 * Math.PI * lap)
  // Lean tracks VELOCITY, not position: upright at the turns, where he has
  // stopped, and leaning hardest mid-lap where he is actually moving.
  const vel = Math.cos(2 * Math.PI * lap)
  // Sign matters and it was wrong first time: positive rotation leans him
  // right, positive velocity is travelling right, so leaning INTO the walk
  // means the two share a sign. With -7 he leaned away from where he was
  // going -- not obviously broken on its own, but the splash's duck walk
  // leans into it, and the same named move must not lean two ways.
  const lean = 7 * vel
  const rise = -LIFT * hop

  // the body swings on the beat as well as leaning into the walk
  const bang = 5 * Math.sin(2 * Math.PI * step) + lean

  svg.rig.style.transform = `translate(${shift.toFixed(2)}px, ${rise.toFixed(2)}px)`
  svg.top.style.transform =
    `translate(${PIVOT.x}px, ${PIVOT.y}px) rotate(${bang.toFixed(2)}deg) translate(${-PIVOT.x}px, ${-PIVOT.y}px)`

  // The trailing leg takes the weight; the leading one kicks out the way he
  // is going. Ankles are free points, so the kick is an offset and the bent
  // standing leg falls out of legD's slack term on its own.
  const reach = KICK * hop, lifted = -0.45 * reach
  const goingRight = vel > 0
  const ankL = goingRight ? ANK_L : { x: ANK_L.x - reach, y: ANK_L.y + lifted }
  const ankR = goingRight ? { x: ANK_R.x + reach, y: ANK_R.y + lifted } : ANK_R

  if (svg.shoeL) svg.shoeL.style.transform = `translate(${(ankL.x - ANK_L.x).toFixed(2)}px, ${(ankL.y - ANK_L.y).toFixed(2)}px)`
  if (svg.shoeR) svg.shoeR.style.transform = `translate(${(ankR.x - ANK_R.x).toFixed(2)}px, ${(ankR.y - ANK_R.y).toFixed(2)}px)`

  // hips ride the upper body, or the legs detach from the torso as it swings
  svg.legL.setAttribute('d', legD(rotate(HIP_L, bang, PIVOT), ankL, -1))
  svg.legR.setAttribute('d', legD(rotate(HIP_R, bang, PIVOT), ankR, 1))

  // the shadow is a sibling of #rig, so it has to be walked by hand
  if (svg.shadow) {
    svg.shadow.setAttribute('cx', (335 + shift).toFixed(1))
    svg.shadow.setAttribute('rx', (250 * (1 - 0.18 * hop)).toFixed(1))
  }
}

onMounted(() => {
  const svg = scene.value?.root
  if (!svg) return
  const el = id => svg.querySelector('#' + id)
  const parts = { rig: el('rig'), top: el('top'), legL: el('legL'), legR: el('legR'),
                  shoeL: el('shoeL'), shoeR: el('shoeR'), shadow: el('shadow') }
  if (!parts.rig || !parts.top || !parts.legL || !parts.legR) return

  const ember = svg.querySelector('.ember-core')
  const inkLayer = el('smokeInk'), fillLayer = el('smokeFill')
  if (ember && inkLayer && fillLayer) {
    smoke = { ink: inkLayer, fill: fillLayer, ember, puffs: [], clock: 0 }
  }

  /* Reduced motion has to be handled here rather than inherited. The CSS
     version got it free -- drop the keyframes and he stands in the pose the
     art was drawn in -- but a rAF loop ignores the kill switch entirely. So
     pose him once at a standstill and never start. */
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  /* Rest FIRST, because the crop below is measured off these parts and a
     walking figure would hand it a different box on every mount. */
  rest(parts)
  /*
   * CROP TO HIM, measured rather than guessed. The source frame is built for a
   * full-bleed splash and is mostly air; at card size that air is most of the
   * picture and he arrives a thumbnail of himself, off to one side. Measuring
   * the parts means the crop follows the art instead of drifting from it when
   * the splash is worked on.
   *
   * The list is curated, not just #rig, for two reasons. #sun is deliberately
   * out -- see the style block. And #shades CANNOT be measured: its lens sheen
   * is a skewed rect parked off at x=-248 behind a clip-path, and getBBox()
   * ignores clipping, so asking for the shades' box returns 280 units of
   * nothing. Nothing is lost by leaving them out; they sit inside the tongue.
   */
  const PARTS = ['topInk', 'cig', 'guitar', 'hand', 'shoeL', 'shoeR', 'legL', 'legR', 'shadow']
  const boxes = PARTS.map(id => svg.querySelector('#' + id)).filter(Boolean).map(el => el.getBBox())
  if (!boxes.length) return
  /* The crop has to hold the WALK, not just the pose. Measured at rest and
     then widened by TRAVEL each way, plus the hop vertically -- otherwise he
     strides straight out of his own viewBox and is clipped at both ends. */
  const PAD = 15
  const x = Math.min(...boxes.map(b => b.x)) - PAD - TRAVEL
  const y = Math.min(...boxes.map(b => b.y)) - PAD - LIFT
  const r = Math.max(...boxes.map(b => b.x + b.width)) + PAD + TRAVEL
  const b = Math.max(...boxes.map(b => b.y + b.height)) + PAD
  svg.setAttribute('viewBox', `${x} ${y} ${r - x} ${b - y}`)

  /* Smoke only AFTER the crop is measured. A puff is a <circle> inside the
     rig, so emitting first would put whatever happened to be in the air into
     getBBox() -- and #smokeInk is not even on the crop list, so the box would
     have quietly varied per mount with nothing naming the cause. */
  if (smoke) {
    if (still) smokeStill(smoke)
  }

  // crop is fixed; now he can move
  if (!still) {
    let last = null
    const tick = now => {
      pose(parts, now)
      if (smoke) {
        const dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000)
        last = now
        smokeStep(smoke, dt)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
  }
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  if (smoke) clearSmoke(smoke)
})
</script>

<template>
  <div class="rig-box" aria-hidden="true">
    <RockerScene ref="scene" />
  </div>
</template>

<style scoped>
.rig-box { position: relative; width: 100%; height: 100%; }

/* No backdrop in this one. The red disc and its rays are the splash's stage --
   they belong behind a poster, and on a cream card they read as a sticker he
   has been pasted onto rather than as a character standing in the margin.
   The sweat goes with them: the engine throws those drops off his head every
   beat, and parked at their start positions they are two blue dots hanging in
   the air next to him. The ground shadow stays, because without the disc it is
   the only thing left telling you he is standing on something. */
:deep(#sun), :deep(#drop1), :deep(#drop2) { display: none; }

/* NO KEYFRAMES HERE ANY MORE, and that is load-bearing rather than tidying.
   A running CSS animation on `transform` outranks an inline style, so the
   rigBang that used to swing #top would have silently beaten everything the
   walk loop writes -- the same way the splash's ember cannot be brightened
   through opacity while emberBreathe owns it. The old rule also set
   transform-origin: 310px 622px, which would then have applied AGAIN on top
   of the loop's own translate-rotate-translate about the same point.

   Reduced motion is handled in script instead. A rAF loop does not see the
   CSS kill switch, so the component checks the media query itself and poses
   him once, standing. */
</style>
