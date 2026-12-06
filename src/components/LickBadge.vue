<script setup>
/*
 * The Lick, small enough to print on a record label.
 *
 * Deliberately NOT the splash rig. That one is a traced 814x860 scene whose
 * shoes carry a hundred-odd control points each and whose legs do not exist
 * until the engine draws them every frame -- none of which survives being put
 * in a 40px circle. This is the same character redrawn as a badge: the shapes
 * that actually identify him at that size are the tongue, the shades, the
 * guitar and the stance. The cigarette is still out -- it is a 2px smudge at
 * this size and it reads as a crumb.
 *
 * The guitar is the ONE thing here lifted straight off the splash rather than
 * redrawn, because it is the one thing that cannot survive being redrawn: a
 * guitar is its waist and its cutaway, and anything built out of ovals and
 * rectangles loses both and comes out a mallet. It is simplified instead --
 * same outlines, far fewer points. See the note on it below.
 *
 * The trousers take --label from whatever the host sets, so each record in the
 * crate gets him in its own sleeve ink.
 */
</script>

<template>
  <svg class="lick" viewBox="0 0 100 158" aria-hidden="true" focusable="false">
    <!-- Proportions taken off the splash rig rather than guessed: the body is
         about 1.45 times as tall as it is wide, the shades cover a quarter of
         its height and start a third of the way down, and well over a third of
         the pink sits BELOW the lenses. Getting any of those wrong turns him
         from a tongue in sunglasses into a lump in goggles.

         Back to front: legs, shoes over the ankles, the waist block, then the
         body over the waist so the join reads as a waistline instead of two
         shapes meeting. Shades last; they sit on top of everything. -->
    <g stroke="#0c0c0c" stroke-width="4" stroke-linejoin="round">
      <rect class="pants" x="28" y="116" width="13" height="24" rx="5" />
      <rect class="pants" x="59" y="116" width="13" height="24" rx="5" />

      <rect x="16" y="136" width="28" height="16" rx="7" fill="#fffdf7" />
      <rect x="56" y="136" width="28" height="16" rx="7" fill="#fffdf7" />

      <path class="pants" d="M26 88 H74 V114 C74 118 71 120 67 120 H33 C29 120 26 118 26 114 Z" />

      <!-- The sides run straight to y=62 and only then turn in, and they turn in
           hard: the control points sit at x=38/62, close to the apex, so the
           top comes to a tip instead of a dome. A tongue is widest at the base
           and narrowest at the point; a dome is a thumb. -->
      <path
        fill="#ff8da1"
        d="M17 62 C17 26 38 4 50 4 C62 4 83 26 83 62 L83 82 C83 91 76 96 67 96 L33 96 C24 96 17 91 17 82 Z"
      />
    </g>

    <!-- the gloss the big one has, down to a single stroke; it tracks the
         shoulder, so narrowing the shoulder moves it in and up -->
    <path d="M31 30 C32 21 38 13 46 11" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" />

    <!-- THE GUITAR, taken off the splash rig rather than redrawn.

         Redrawing it was the wrong instinct and it showed: a guitar built from
         primitives comes out a mallet, because the waist and the cutaway are
         the whole silhouette and they are exactly what you lose. So this IS the
         splash guitar -- its three outlines flattened, thinned with
         Ramer-Douglas-Peucker and refitted as Catmull-Rom curves, 925 points
         down to 40. Same shape, a hundredth of the weight.

         Structure is the artwork's own and needs no stroke: one ink silhouette,
         with the body and the headstock punched back out of it in white. The
         neck has no white of its own, which is why it stays solid ink -- that
         is how the big one is drawn too.

         Fitted at 0.170 with another -6deg on top of the art's own -10, placed
         to clear both the right lens and the spindle punch. It overhangs the
         viewBox by a few units at each end, which is wanted: the badge is 29px
         wide inside a 40px label, so the slack is there, and a guitar that
         stops short of the figure's own width reads as a toy. -->
    <g class="gtr">
      <path fill="#0c0c0c" d="M9.7 121.0C8.0 120.9 5.6 120.6 3.8 120.0C2.0 119.4 0.5 118.5 -0.9 117.4C-2.3 116.3 -3.6 115.0 -4.6 113.4C-5.6 111.8 -6.6 109.8 -7.0 107.8C-7.4 105.8 -7.4 103.2 -7.1 101.4C-6.9 99.6 -6.5 98.4 -5.6 96.8C-4.7 95.2 -3.2 93.1 -1.9 91.9C-0.6 90.6 0.2 89.8 2.1 89.1C4.0 88.3 6.9 87.4 9.3 87.4C11.7 87.4 15.2 89.4 16.6 88.9C18.1 88.4 17.2 85.7 18.0 84.5C18.7 83.3 19.6 82.4 20.9 81.7C22.3 81.0 24.3 80.5 26.2 80.3C28.1 80.1 31.8 79.6 32.3 80.6C32.7 81.6 29.5 84.9 28.8 86.5C28.1 88.1 28.2 89.3 28.2 90.2C28.1 91.1 20.6 93.8 28.5 91.8C36.5 89.9 67.4 81.5 75.9 78.5C84.5 75.5 77.9 74.9 79.8 73.6C81.7 72.4 85.1 71.6 87.2 71.0C89.3 70.4 90.8 70.2 92.2 70.1C93.7 70.0 94.7 70.1 95.8 70.4C96.8 70.7 97.8 71.4 98.5 72.1C99.2 72.7 99.8 73.4 100.0 74.2C100.2 75.0 99.9 76.1 99.7 76.8C99.4 77.6 99.4 77.8 98.3 78.6C97.2 79.5 94.7 80.3 92.9 81.7C91.1 83.0 89.0 85.6 87.5 86.8C86.1 88.0 85.4 88.3 84.3 88.7C83.3 89.0 82.3 89.3 81.3 89.2C80.2 89.1 86.6 85.9 78.0 88.0C69.4 90.1 37.5 98.7 29.5 101.7C21.6 104.8 29.4 104.9 30.1 106.3C30.9 107.8 33.5 109.2 34.0 110.3C34.6 111.3 34.4 112.0 33.5 112.7C32.6 113.5 30.4 114.5 28.6 114.8C26.8 115.1 24.7 113.8 22.8 114.5C20.9 115.2 18.7 118.1 17.2 119.1C15.7 120.1 15.0 120.1 13.7 120.4C12.5 120.8 11.3 121.1 9.7 121.0Z" />
      <path fill="#fffdf7" d="M11.9 118.5C13.3 118.1 15.7 117.4 17.4 116.3C19.1 115.2 20.4 112.3 22.0 111.7C23.6 111.1 25.3 112.8 26.9 112.7C28.5 112.6 31.4 112.0 31.6 111.1C31.8 110.3 28.9 109.0 28.2 107.6C27.4 106.2 28.2 103.5 27.0 102.8C25.8 102.1 22.3 103.6 21.0 103.5C19.6 103.4 19.4 102.8 18.9 102.1C18.3 101.5 17.8 100.4 17.7 99.5C17.5 98.6 17.8 97.4 18.1 96.6C18.4 95.8 18.1 95.5 19.4 94.8C20.7 94.2 24.8 93.6 25.9 92.5C27.0 91.4 25.7 89.8 26.0 88.2C26.3 86.5 28.1 83.5 27.8 82.6C27.4 81.8 25.2 82.7 24.0 83.0C22.8 83.4 21.4 84.0 20.6 84.7C19.9 85.5 19.4 86.4 19.2 87.5C19.0 88.6 19.5 90.4 19.3 91.1C19.1 91.9 19.4 92.4 18.1 92.2C16.7 92.0 13.4 90.2 11.3 89.8C9.2 89.5 7.4 89.7 5.5 90.3C3.6 90.8 1.4 92.0 -0.1 93.3C-1.7 94.7 -3.1 97.0 -3.9 98.5C-4.7 100.1 -4.8 101.3 -5.0 102.6C-5.2 103.8 -5.2 104.9 -5.0 106.1C-4.8 107.3 -4.4 108.6 -3.9 109.8C-3.4 111.0 -2.7 112.2 -2.0 113.1C-1.2 114.1 -0.5 114.9 0.5 115.6C1.5 116.4 2.9 117.2 4.2 117.7C5.6 118.2 7.2 118.5 8.5 118.7C9.8 118.8 10.4 118.9 11.9 118.5Z" />
      <path fill="#fffdf7" d="M82.9 86.7C83.8 86.5 84.6 86.2 86.0 85.1C87.5 83.9 89.8 81.2 91.6 79.8C93.4 78.4 96.0 77.5 97.0 76.7C98.0 76.0 97.7 75.7 97.7 75.2C97.6 74.7 97.3 74.1 96.9 73.7C96.5 73.3 96.0 72.8 95.1 72.6C94.3 72.4 93.7 72.1 91.8 72.4C89.9 72.7 85.6 73.8 83.8 74.4C81.9 75.0 81.4 75.2 80.5 76.1C79.6 77.0 78.4 78.3 78.1 79.8C77.8 81.3 78.3 83.9 78.7 85.0C79.1 86.1 79.8 86.4 80.5 86.6C81.2 86.9 82.0 87.0 82.9 86.7Z" />
      <!-- the pickups, the one piece of inner detail still legible this small -->
      <g fill="#0c0c0c"><path d="M5.6 110.6C5.0 110.5 4.7 110.9 4.2 109.4C3.6 107.9 2.5 103.3 2.1 101.7C1.7 100.0 1.8 100.1 2.0 99.6C2.2 99.1 2.8 98.6 3.4 98.5C4.0 98.5 4.9 98.0 5.7 99.5C6.5 101.1 7.7 106.2 8.0 107.9C8.3 109.6 8.0 109.5 7.6 110.0C7.2 110.4 6.2 110.7 5.6 110.6Z" /><path d="M12.1 108.7C11.5 108.6 11.4 109.1 10.8 107.5C10.1 105.9 8.7 100.7 8.4 99.0C8.1 97.3 8.6 97.8 8.9 97.4C9.2 97.0 9.7 96.5 10.3 96.6C10.9 96.6 11.6 96.1 12.3 97.7C13.0 99.4 14.4 104.6 14.7 106.4C15.0 108.1 14.5 107.8 14.1 108.2C13.6 108.6 12.6 108.8 12.1 108.7Z" /></g>
    </g>
      <!-- the white stock, sitting inside that outline. The neck is left out
           on purpose: it stays ink, which is what separates it from the body
           and keeps it legible where it crosses the pink. -->

    <g stroke="#0c0c0c" stroke-width="4" stroke-linejoin="round" fill="#0c0c0c">
      <rect x="18" y="39" width="28" height="18" rx="6" />
      <rect x="54" y="39" width="28" height="18" rx="6" />
      <rect x="14" y="30" width="72" height="10" rx="5" />
    </g>
    <ellipse cx="26" cy="46" rx="4.2" ry="3.2" fill="#fffdf7" />
    <ellipse cx="62" cy="46" rx="4.2" ry="3.2" fill="#fffdf7" />
  </svg>
</template>

<style scoped>
.lick { display: block; overflow: visible; }
/* the one thing the host colours */
.pants { fill: var(--label, var(--ink)); }

</style>
