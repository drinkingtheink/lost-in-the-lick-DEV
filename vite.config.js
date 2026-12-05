import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // relative asset paths, so a build can be served from a subpath (e.g. GitHub Pages)
  base: './',
})
