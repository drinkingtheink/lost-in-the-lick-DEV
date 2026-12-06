import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

/*
 * og:url and og:image have to be ABSOLUTE -- Facebook, X, Slack and LinkedIn
 * all refuse a relative path and show no image, without saying so. index.html
 * carried a literal SITE_ORIGIN placeholder from before there was a host,
 * which is the same failure wearing a different hat: the tags look present
 * and scrape to nothing.
 *
 * Filled at build time rather than typed in, because Netlify already knows
 * the answer and a hardcoded host is one domain change from being wrong
 * again, silently, in a file nobody opens. URL is Netlify's canonical site
 * origin; DEPLOY_PRIME_URL is the branch/preview one, so a deploy preview
 * previews itself. SITE_ORIGIN overrides both for anyone building elsewhere.
 *
 * A local build has no origin and does not need one -- nothing scrapes
 * localhost -- so it warns rather than fails, and says what it means.
 */
function socialOrigin() {
  return {
    name: 'litl-social-origin',
    transformIndexHtml(html) {
      const origin = (process.env.SITE_ORIGIN
        || process.env.DEPLOY_PRIME_URL
        || process.env.URL
        || '').replace(/\/$/, '')
      if (!origin) {
        console.warn(
          '\n  [og] SITE_ORIGIN unset -- social tags keep their placeholder and'
          + '\n       will not scrape. Fine locally; on Netlify, URL is set for you.\n')
        return html
      }
      return html.replaceAll('SITE_ORIGIN', origin)
    },
  }
}

export default defineConfig({
  plugins: [vue(), socialOrigin()],
  // relative asset paths, so a build can be served from a subpath (e.g. GitHub Pages)
  base: './',
})
