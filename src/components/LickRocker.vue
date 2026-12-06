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
 * Duplicate ids are fine here, and worth saying why since a second copy of a
 * 33-id SVG looks alarming. The engine resolves everything through
 * root.querySelector() scoped to the SPLASH root, so it can never pick up this
 * copy. The four url(#...) references -- dots, buds, ember, lensClip -- resolve
 * document-wide to the splash's defs, which are the identical definitions in
 * the identical coordinate space. Nothing crosses over.
 */
import { onMounted, ref } from 'vue'
import RockerScene from './splash/RockerScene.vue'

const scene = ref(null)

/*
 * leg(path, hip, ank, side) with the rig untransformed:
 *   hip-to-ankle is 46, which is exactly REST_LEN, so the knee bow is the
 *   constant 2 and nothing else; side pushes it out, -1 left and +1 right.
 * Kept here rather than imported because the engine does not export it, and
 * copying four constants is better than widening its surface to reach them.
 */
const REST_LEGS = {
  legL: 'M246 606 Q243.5 629 245 652',
  legR: 'M371 606 Q373.5 629 372 652',
}

onMounted(() => {
  const svg = scene.value?.root
  if (!svg) return
  for (const [id, d] of Object.entries(REST_LEGS)) {
    svg.querySelector('#' + id)?.setAttribute('d', d)
  }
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
  const PAD = 15
  const x = Math.min(...boxes.map(b => b.x)) - PAD
  const y = Math.min(...boxes.map(b => b.y)) - PAD
  const r = Math.max(...boxes.map(b => b.x + b.width)) + PAD
  const b = Math.max(...boxes.map(b => b.y + b.height)) + PAD
  svg.setAttribute('viewBox', `${x} ${y} ${r - x} ${b - y}`)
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

/* The upper body swings about 310,622 -- the waist point the engine calls
   PIVOT. It is the right pivot for the same reason there: the tongue's bottom
   edge sits on it, so the join cannot open however hard he bangs.

   Nothing needs declaring for reduced motion. Drop both animations and he is
   standing still in the pose the artwork was drawn in, which is the correct
   still frame. */
:deep(#top) {
  transform-box: view-box; transform-origin: 310px 622px;
  animation: rigBang 620ms ease-in-out infinite;
}
@keyframes rigBang {
  0%   { transform: rotate(-6deg); }
  50%  { transform: rotate(7deg); }
  100% { transform: rotate(-6deg); }
}

/* Half a beat out of phase with the swing: in time, he would read as one rigid
   object on a pivot rather than someone playing. */
:deep(.scene) { animation: rigHop 620ms ease-in-out infinite; }
@keyframes rigHop {
  0%, 50%, 100% { transform: translateY(0); }
  25%, 75%      { transform: translateY(-2.5%); }
}
</style>
