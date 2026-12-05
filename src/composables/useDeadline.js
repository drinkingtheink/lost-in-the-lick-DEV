import { computed, onBeforeUnmount, ref } from 'vue'

/*
 * When voting closes, as live state rather than a string.
 *
 * "Voting closes Sun 9:00 PM" was hardcoded in two places and the ON AIR lamp
 * was decoration that meant nothing. This makes the deadline real so the lamp
 * can be the clock: you feel the round closing in peripheral vision instead of
 * reading it off a line in the panel.
 *
 * Rounds close Sunday at 21:00 local. There is no backend, so that is computed
 * from the clock rather than fetched -- which also means it is always a live
 * deadline in a demo, never a date in the past.
 */
const CLOSE_DAY = 0        // Sunday
const CLOSE_HOUR = 21
/* How long the station stays off air after a round closes. Without this the
   deadline just rolls to next Sunday the moment it passes, msLeft is never
   negative, and OFF AIR is unreachable -- the lamp could never show the one
   state that is not "open". This is also when the reveal happens. */
const OFF_AIR_HOURS = 3

export function nextClose(from = new Date()) {
  const d = new Date(from)
  d.setHours(CLOSE_HOUR, 0, 0, 0)
  const daysOut = (CLOSE_DAY - d.getDay() + 7) % 7
  if (daysOut === 0 && d <= from) d.setDate(d.getDate() + 7)
  else d.setDate(d.getDate() + daysOut)
  return d
}

export function useDeadline() {
  const now = ref(new Date())
  // a minute is plenty: nothing here renders seconds
  const tick = setInterval(() => { now.value = new Date() }, 60_000)
  onBeforeUnmount(() => clearInterval(tick))

  const closesAt = computed(() => nextClose(now.value))
  const msLeft = computed(() => closesAt.value - now.value)
  const hoursLeft = computed(() => msLeft.value / 3_600_000)

  // the close we have just come through, if we are still inside its window
  const justClosed = computed(() => {
    const prev = new Date(closesAt.value)
    prev.setDate(prev.getDate() - 7)
    return (now.value - prev) / 3_600_000 < OFF_AIR_HOURS
  })

  /* The lamp's four states. Named for what they mean on air, not for the
     numbers, so the thresholds can move without the vocabulary changing. */
  const phase = computed(() => {
    if (justClosed.value) return 'off'
    if (hoursLeft.value <= 2) return 'final'
    if (hoursLeft.value <= 24) return 'today'
    return 'open'
  })

  const closesLabel = computed(() =>
    closesAt.value.toLocaleString(undefined, {
      weekday: 'short', hour: 'numeric', minute: '2-digit',
    }).replace(',', ' ·'))

  // "in 3 days" / "in 5 hours" / "in 12 minutes" / "closed"
  const countdown = computed(() => {
    if (justClosed.value) return 'closed'
    const ms = msLeft.value
    if (ms <= 0) return 'closed'
    const mins = Math.round(ms / 60_000)
    if (mins < 60) return `in ${mins} min`
    const hrs = Math.round(ms / 3_600_000)
    if (hrs < 36) return `in ${hrs} hr${hrs === 1 ? '' : 's'}`
    return `in ${Math.round(hrs / 24)} days`
  })

  return { closesAt, phase, closesLabel, countdown, msLeft }
}
