<script setup>
/*
 * The wordmark's path data, mounted once per document.
 *
 * Both screens draw the logo, and both do it by stacking an offset "ghost" copy
 * behind an ink copy -- so the paths have to be <use>-able from anywhere.
 * SVG href="#id" resolves document-wide, so this renders a single zero-size SVG
 * holding the <defs> and everything else just references them.
 */
import { LOGO_PATHS } from '../data/logoPaths.js'
</script>

<template>
  <svg class="logo-defs" aria-hidden="true" focusable="false">
    <defs>
      <path v-for="(d, id) in LOGO_PATHS" :key="id" :id="id" :d="d" />
    </defs>
  </svg>
</template>

<style scoped>
/* out of flow and out of the a11y tree, but still in the document so <use> finds it */
.logo-defs { position: absolute; width: 0; height: 0; overflow: hidden; }
</style>
