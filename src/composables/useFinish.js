import { ref, watch } from 'vue'

/*
 * What his guitar is finished in. Orthogonal to WHICH guitar he is holding
 * ([[useGuitar]]): any finish goes on any body, because every body is drawn
 * the same way -- one path of stock and one of ink over it -- so the finish
 * is just what the stock path is filled with.
 *
 * DELIBERATELY NOT IN useGuitar.js. Two reasons. The shapes and the finishes
 * are independent sets and pairing them would mean four bodies times eight
 * finishes of nothing. And tools/make-og.mjs scrapes useGuitar.js with
 * /id:\s*'([a-z]+)'/ to find the body ids -- a finish row in that file would
 * be read as a guitar and the generator would look for #bodyCHERRY.
 *
 * The id is the contract, same as the guitar's: it becomes `fin-<id>` on the
 * scene, and assets/finishes.css maps that class to a --finish value. The
 * SWATCH on the splash takes the same class, so a finish is defined in
 * exactly one place and a button cannot show something the guitar will not.
 */

export const FINISHES = [
  { id: 'stock',  name: 'Stock' },
  { id: 'cherry', name: 'Cherry' },
  { id: 'butter', name: 'Butterscotch' },
  { id: 'pelham', name: 'Pelham' },
  { id: 'sea',    name: 'Seafoam' },
  { id: 'olive',  name: 'Olive' },
  { id: 'burst',  name: 'Sunburst' },
  { id: 'flake',  name: 'Flake' },
]

const KEY = 'litl:finish'
const DEFAULT = 'stock'

/* Same shape as useGuitar's loader, and for the same reasons: localStorage
   throws outright in some privacy modes rather than returning null, and an id
   from a build that offered a finish this one does not must fall back rather
   than leave the stock path filled with nothing. */
function load() {
  try {
    const saved = localStorage.getItem(KEY)
    if (FINISHES.some(f => f.id === saved)) return saved
  } catch { /* storage unavailable; the default is a fine answer */ }
  return DEFAULT
}

export const finish = ref(load())

watch(finish, id => {
  try { localStorage.setItem(KEY, id) } catch { /* nothing to do about it */ }
})

export function setFinish(id) {
  if (FINISHES.some(f => f.id === id)) finish.value = id
}
