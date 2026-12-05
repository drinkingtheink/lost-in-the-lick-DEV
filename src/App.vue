<script setup>
// Migration in progress: the splash and the voting round land in later commits.
import LogoDefs from './components/LogoDefs.vue'
import TheLogo from './components/TheLogo.vue'
</script>

<template>
  <LogoDefs />

  <main class="scaffold">
    <section>
      <h2>splash — orange ghost on black, slams in</h2>
      <TheLogo class="splash-size" phase="in" />
    </section>

    <section class="on-ink">
      <h2>station bar — white ink, static</h2>
      <TheLogo class="bar-size" phase="still" />
    </section>

    <section class="on-hot">
      <h2>iris — white ghost</h2>
      <TheLogo class="bar-size iris-ink" phase="still" />
    </section>
  </main>
</template>

<style>
/* global base: the one bit of layout that has to sit on the document itself */
html, body { margin: 0; height: 100%; }
body { background: var(--paper); color: var(--ink); font-family: "Work Sans", Arial, sans-serif; }
</style>

<style scoped>
.scaffold { padding: 32px; display: grid; gap: 22px; }
h2 { font: 700 11px/1 "Work Sans", sans-serif; letter-spacing: .14em; text-transform: uppercase;
  color: var(--sepia); margin: 0 0 10px; }
section { padding: 18px; border-radius: 10px; }
.splash-size { width: min(70vw, 340px); }
.bar-size { height: 44px; width: auto; }

.on-ink { background: var(--ink-2); }
.on-ink h2 { color: var(--khaki); }
.on-ink .bar-size { --logo-ink: var(--white); }

.on-hot { background: var(--hot); }
.on-hot h2 { color: var(--ink); }
.iris-ink { --logo-ghost: #fff; }
</style>
