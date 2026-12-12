/*
 * Builds the social preview image from the REAL artwork, so it cannot drift.
 *
 * Everything is read out of the components rather than copied: the rocker from
 * RockerScene.vue, the wordmark from logoPaths.js. Re-run it whenever either
 * changes. Output: public/og.png (1200x630) via headless Chrome.
 *
 *   node tools/make-og.mjs
 *
 * Three things the live scene gets from the engine at runtime and a static
 * render has to supply for itself:
 *   - #legL / #legR ship with NO `d`. The rest pose below is leg() evaluated
 *     untransformed: hip-to-ankle 46 is exactly REST_LEN, so the bow is the
 *     constant 2, side -1 / +1.
 *   - #rays is filled in by the engine; the same 16-ray construction is
 *     repeated here, skipping the arc that would point at the floor.
 *   - #smoke and #shadesFree are runtime-only and stay empty, which is right:
 *     a still frame of a smoke trail reads as dirt. The sweat drops are
 *     hidden for the same reason -- parked at their start positions they are
 *     blue blobs hanging beside his head rather than sweat in flight. They
 *     are matched by PREFIX, [id^="drop"], not listed: this comment used to
 *     name #drop1 and #drop2, and a third drop had already been added.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const app = resolve(here, '..')
const read = p => readFileSync(resolve(app, p), 'utf8')

const W = 1200, H = 630

// ---- the rocker, lifted whole out of the component -------------------------
const scene = read('src/components/splash/RockerScene.vue')
let rig = scene.slice(scene.indexOf('<svg'), scene.indexOf('</svg>') + 6)
rig = rig.replace(/<svg[^>]*>/, '').replace(/<\/svg>$/, '')      // keep the contents
rig = rig.replace(/\sclass="scene"|\sref="root"/g, '')

// legs: the rest pose the engine would otherwise write every frame
rig = rig.replace('<path id="legL"/>', '<path id="legL" d="M246 606 Q243.5 629 245 652"/>')
rig = rig.replace('<path id="legR"/>', '<path id="legR" d="M371 606 Q373.5 629 372 652"/>')

// rays: same construction as the engine's boot loop
let rays = ''
for (let i = 0; i < 16; i++) {
  const deg = (i / 16) * 360 + 5.7
  if (deg > 50 && deg < 130) continue
  const a = (i / 16) * Math.PI * 2 + 0.1
  const r0 = 352, r1 = r0 + (i % 2 ? 28 : 52) * 0.7
  rays += `<line x1="${(327 + Math.cos(a) * r0).toFixed(1)}" y1="${(360 + Math.sin(a) * r0).toFixed(1)}" `
        + `x2="${(327 + Math.cos(a) * r1).toFixed(1)}" y2="${(360 + Math.sin(a) * r1).toFixed(1)}"/>`
}
rig = rig.replace('<g id="rays" stroke="#0c0c0c" stroke-width="9" stroke-linecap="round"></g>',
                  `<g id="rays" stroke="#0c0c0c" stroke-width="9" stroke-linecap="round">${rays}</g>`)

// ---- which guitar he is holding -------------------------------------------
// Read from useGuitar.js so this cannot disagree with the app's default. The
// bodies are #bodySG / #bodyGLP / #bodyV / #bodyFB, keyed by the ids there.
const guitars = read('src/composables/useGuitar.js')
const ids = [...guitars.matchAll(/id:\s*'([a-z]+)'/g)].map(m => m[1])
const fallback = guitars.match(/const DEFAULT = '([a-z]+)'/)[1]
if (!ids.includes(fallback)) throw new Error(`useGuitar DEFAULT '${fallback}' is not in GUITARS`)
const bodyId = id => '#body' + (id === 'glp' ? 'GLP' : id === 'fb' ? 'FB' : id.toUpperCase())
const GUITAR_CSS = ids.map(bodyId).join(',') + '{display:none}'
  + bodyId(fallback) + '{display:inline}'

// ---- the wordmark ----------------------------------------------------------
const paths = read('src/data/logoPaths.js')
const defs = ['lg1', 'lg2', 'lg3']
  .map(id => `<path id="${id}" d="${paths.match(new RegExp(`${id}: '([^']+)'`))[1]}"/>`).join('')

/* THE FINISH, AND EVERYTHING IT NEEDS TO RESOLVE.
 *
 * Three separate things had to come across for the guitar to be painted the
 * way the app paints it, and none of them is in the markup:
 *   - the palette, because finishes.css says var(--white), not a hex;
 *   - finishes.css itself, which maps a fin-<id> class to --finish and to
 *     the gloss opacities;
 *   - the .gloss rules from RockerScene's SCOPED styles, which this script
 *     does not take, so without them the shine and shade render at full
 *     opacity -- a solid white streak and a solid black wedge.
 *
 * All three are READ, not restated. The alternative is copying values here
 * and having them quietly stop matching, which is what the drop rule above
 * did. :deep() is stripped because scoping is a Vue concern and there is no
 * component here. */
const tokens = read('src/assets/tokens.css').match(/:root\s*\{[\s\S]*?\}/)[0]
const finishes = read('src/assets/finishes.css')
const sceneSrc = read('src/components/splash/RockerScene.vue')
const glossRules = (sceneSrc.match(/^:deep\(\.gloss\).*$/gm) || []).join('\n')
if (!glossRules) throw new Error('no .gloss rules in RockerScene -- the preview would render them opaque')

/* The body groups carry the finish, and the stock path has NO fill of its own
   -- it inherits, so that the gloss masks can override it (see RockerScene).
   Which means that without this rule the preview draws the guitar in the
   initial fill, i.e. BLACK. Matched across lines because the selector list
   is four bodies long and wraps. */
/* Matched by its CONTENT, not its position: there are two rules starting
   `:deep(#bodySG)` -- this one and the display:none that hides the bodies --
   and taking the first silently took the wrong one. */
const bodyFill = (sceneSrc.match(/^:deep\(#body[^{]*\{[^}]*--finish[^}]*\}/m) || [])[0]
if (!bodyFill || !bodyFill.includes('--finish')) {
  throw new Error('no body-group finish rule in RockerScene -- the preview would draw the guitar black')
}
const gloss = [glossRules, bodyFill].join('\n').replace(/:deep\(([^)]*)\)/g, '$1')

const fin = read('src/composables/useFinish.js')
const finIds = [...fin.matchAll(/id:\s*'([a-z]+)'/g)].map(m => m[1])
const finDefault = fin.match(/const DEFAULT = '([a-z]+)'/)[1]
if (!finIds.includes(finDefault)) throw new Error(`useFinish DEFAULT '${finDefault}' is not in FINISHES`)

const line = (id, off) =>
  `<use href="#${id}" x="${off}" y="${off}" fill="#ff4f2e"/><use href="#${id}" fill="#0c0c0c"/>`

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;padding:0;width:${W}px;height:${H}px;overflow:hidden}
  body{background:#f4ead3}
  .card{position:relative;width:${W}px;height:${H}px;overflow:hidden}
  .art{position:absolute;right:-70px;top:-72px;width:720px;height:720px}
  .mark{position:absolute;left:78px;top:150px;width:470px}
  .rule{position:absolute;left:0;right:0;bottom:0;height:14px;background:#ffc53a}
  .ember-glow{opacity:.88}.ember-core{opacity:.95}
  #shadesBack{display:none}
  /* Parked sweat. The engine flicks these off on the chord strike; sitting
     still they are blue blobs floating beside his head, which reads as
     debris. Hidden for the same reason LickRocker hides them.

     Matched by PREFIX, not listed: this said #drop1,#drop2 and a third drop
     was added, so the list was silently one short. A rule that has to be
     extended by hand every time the art grows will eventually not be. */
  [id^="drop"]{display:none}
  /* ONE GUITAR. The rig now carries four bodies and shows one, but the rule
     that picks it lives in RockerScene's SCOPED STYLES and this script lifts
     only the markup -- so without this every body draws, stacked. Default
     comes from useGuitar.js rather than being named here, so the preview
     shows whatever a first-time visitor sees. */
  ${GUITAR_CSS}
  /* The palette, finishes.css and RockerScene's .gloss rules, all read from
     source so the preview cannot paint him differently from the app. */
  ${tokens}
  ${finishes}
  ${gloss}
</style></head><body><div class="card">
  <svg class="art fin-${finDefault}" viewBox="-80 -60 814 860">${rig}</svg>
  <svg class="mark" viewBox="0 0 611 309" overflow="visible">
    <defs>${defs}</defs>
    <g>${line('lg1', 6)}</g><g>${line('lg2', 4)}</g><g>${line('lg3', 6)}</g>
  </svg>
  <div class="rule"></div>
</div></body></html>`

mkdirSync(resolve(app, 'public'), { recursive: true })
const tmp = resolve(app, 'public/.og.html')
writeFileSync(tmp, html)

/* Chrome will not write into a path containing spaces, and -- this is the
   part that matters -- it still EXITS 0 when it does not. Render to a temp
   path with no spaces, then move it. And assert the file exists afterwards:
   the first version of this script printed "wrote public/og.png" over a run
   that had produced nothing at all. */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const staging = `/tmp/litl-og-${process.pid}.png`
execFileSync(CHROME, [
  '--headless', '--disable-gpu', '--hide-scrollbars',
  `--screenshot=${staging}`,
  `--window-size=${W},${H}`,
  `file://${tmp}`,
], { stdio: 'pipe' })

const out = resolve(app, 'public/og.png')
if (!existsSync(staging)) throw new Error('Chrome exited 0 but wrote no screenshot')
renameSync(staging, out)
rmSync(tmp)
const { size } = statSync(out)
if (size < 10_000) throw new Error(`og.png is only ${size} bytes -- almost certainly blank`)
console.log(`wrote public/og.png (${W}x${H}, ${size} bytes)`)
