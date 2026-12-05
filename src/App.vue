<script setup>
// Migration in progress: the splash and the voting round land in later commits.
// This renders the palette so the scaffold is verifiable rather than blank.
const inks = ['hot', 'sun', 'punch', 'teal', 'olive', 'sky', 'plum']
</script>

<template>
  <main class="scaffold">
    <h1>Lost in the Lick</h1>
    <p>Vite + Vue 3 scaffold. Tokens are loaded:</p>
    <ul class="swatches">
      <li v-for="ink in inks" :key="ink" :style="{ background: `var(--${ink})` }">{{ ink }}</li>
    </ul>
    <div class="ht screen">halftone utility</div>
  </main>
</template>

<style>
/* global base: the one bit of layout that has to sit on the document itself */
html, body { margin: 0; height: 100%; }
body { background: var(--paper); color: var(--ink); font-family: "Work Sans", Arial, sans-serif; }
</style>

<style scoped>
.scaffold { padding: 40px; }
h1 { font-family: "Alfa Slab One", Georgia, serif; font-weight: 400; }
.swatches { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.swatches li {
  padding: 14px 18px; border: 3px solid var(--ink); border-radius: 8px; color: var(--white);
  font: 700 12px/1 "Work Sans", sans-serif; letter-spacing: .1em; text-transform: uppercase;
  text-shadow: 0 1px 2px rgba(0, 0, 0, .55);
}
.screen {
  position: relative; margin-top: 28px; padding: 28px; border: 3px solid var(--ink); border-radius: 10px;
  background: var(--khaki); font: 700 12px/1 "Work Sans", sans-serif; letter-spacing: .1em; text-transform: uppercase;
  --ht: rgba(255, 79, 46, .34); --ht-fade: linear-gradient(to left, #000, transparent 70%);
}
</style>
