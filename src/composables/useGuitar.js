import { ref, watch } from 'vue'

/*
 * Which guitar The Lick is holding.
 *
 * Module-level state rather than a provide/inject or a prop chain, because
 * the rig is mounted in two unrelated places -- the splash and the reveal
 * card's margin -- and they must never disagree about which instrument the
 * character owns. A prop would mean every mount site deciding separately.
 *
 * The id is the contract. RockerScene puts it on the <svg> as data-guitar and
 * its stylesheet shows the matching body, so adding a third instrument is a
 * row here, a <g> there and one CSS rule, with nothing in the engine to
 * change.
 */

export const GUITARS = [
  { id: 'glp', name: 'GLP' },
  { id: 'v', name: 'Flying V' },
]

const KEY = 'litl:guitar'
const DEFAULT = 'glp'

/* localStorage throws outright in some privacy modes rather than returning
   null, and an unreadable preference must not take the splash down with it.
   An unknown id -- a stale value from a build that offered a guitar this one
   does not -- falls back rather than leaving him empty-handed. This is not
   hypothetical: the first guitar shipped as 'sg' before it was correctly
   identified as a GLP, so anyone who chose it early has a dead id saved.
   They land on the default, which is the same instrument, so the rename
   costs them nothing. */
function load() {
  try {
    const saved = localStorage.getItem(KEY)
    if (GUITARS.some(g => g.id === saved)) return saved
  } catch { /* storage unavailable; the default is a fine answer */ }
  return DEFAULT
}

export const guitar = ref(load())

watch(guitar, id => {
  try { localStorage.setItem(KEY, id) } catch { /* nothing to do about it */ }
})

export function setGuitar(id) {
  if (GUITARS.some(g => g.id === id)) guitar.value = id
}
