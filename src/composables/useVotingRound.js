import { computed, reactive, ref, watch } from 'vue'
import { BUDGET, MAX_PER, TRACKS, DEFAULT_TICKER } from '../data/tracks.js'

const STORAGE_KEY = 'litl-round4'

/*
 * Whether this round has been locked in, without standing up the whole round.
 * App.vue needs it to light the REVEAL nav item on first paint, and the key
 * belongs to this module -- reading it anywhere else would duplicate it.
 */
export function resultsAreIn() {
  try {
    return !!JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')?.locked
  } catch { return false }
}

/*
 * The round's state: how many points sit on each record, your liner notes,
 * whether you have locked in, and which record is spinning.
 *
 * Unlike the splash, this genuinely wants to be reactive -- the prototype
 * rebuilt the whole crate as an innerHTML string on every click. Here the
 * state is the source of truth and the components follow it.
 *
 * localStorage is best-effort: private windows and blocked site data throw on
 * both read and write, and the round has to work anyway.
 */
export function useVotingRound() {
  const pts = reactive({})
  const notes = reactive({})
  const locked = ref(false)
  const spinning = ref(null)

  // hydrate
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (saved) {
      Object.assign(pts, saved.pts || {})
      Object.assign(notes, saved.notes || {})
      locked.value = !!saved.locked
    }
  } catch { /* storage unavailable: start fresh */ }

  watch([pts, notes, locked], () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        pts: { ...pts }, notes: { ...notes }, locked: locked.value,
      }))
    } catch { /* nothing we can do, and nothing that should break the round */ }
  }, { deep: true })

  const spent = computed(() => Object.values(pts).reduce((a, b) => a + b, 0))
  const left = computed(() => BUDGET - spent.value)
  const heat = computed(() => (spent.value / BUDGET).toFixed(3))
  const canLock = computed(() => locked.value || left.value === 0)

  // Down to the last couple of points, and still lit once the budget is fully
  // placed -- that is the peak, not the end of it: everything is committed and
  // the only thing left to do is lock in. It only settles once you actually do.
  const onTheLine = computed(() => !locked.value && left.value <= 2)

  const leftLabel = computed(() => {
    if (locked.value) return 'points placed · locked in'
    if (left.value === 0) return 'all points placed'
    return left.value === 1 ? 'point left to give out' : 'points left to give out'
  })

  const lockLabel = computed(() => {
    if (locked.value) return 'Change my votes'
    return left.value === 0 ? 'Lock in votes' : `Spend ${left.value} more`
  })

  const ticker = computed(() => {
    const t = TRACKS.find(x => x.id === spinning.value)
    return t ? `Now spinning: ${t.title} · ${t.artist} · ${t.year}` : DEFAULT_TICKER
  })

  /*
   * Returns false when the click could not be honoured because it would
   * overspend -- the panel uses that to flash the remaining budget.
   */
  function give(id, n) {
    if (locked.value) return true
    const cur = pts[id] || 0
    let next = cur === n ? n - 1 : n          // tap the lit top preset again to step down
    next = Math.min(next, cur + left.value)   // can't overspend
    if (next === cur && n > cur) return false
    if (next) pts[id] = next
    else delete pts[id]
    return true
  }

  const toggleSpin = id => { spinning.value = spinning.value === id ? null : id }
  const toggleLock = () => { locked.value = !locked.value }
  const setNote = (id, text) => { notes[id] = text }

  return {
    // state
    pts, notes, locked, spinning,
    // derived
    spent, left, heat, canLock, onTheLine, leftLabel, lockLabel, ticker,
    // actions
    give, toggleSpin, toggleLock, setNote,
    // constants, so components don't re-import them
    BUDGET, MAX_PER,
  }
}
