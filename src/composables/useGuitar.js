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
  { id: 'sg', name: 'SG' },
  { id: 'v', name: 'Flying V' },
  { id: 'glp', name: 'GLP' },
  { id: 'fb', name: 'Firebird' },
]

const KEY = 'litl:guitar'
const DEFAULT = 'sg'

/* localStorage throws outright in some privacy modes rather than returning
   null, and an unreadable preference must not take the splash down with it.
   An unknown id -- a stale value from a build that offered a guitar this one
   does not -- falls back rather than leaving him empty-handed. */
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
