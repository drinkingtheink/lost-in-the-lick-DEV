// Sample round. Song facts are real; the league and everything else is made up.

export const BUDGET = 10
export const MAX_PER = 4
export const ROUND = 4
export const ROUNDS = 10

export const TRACKS = [
  { id: 'a1', title: "Sweet Child o' Mine", artist: "Guns N' Roses", year: 1987 },
  { id: 'a2', title: 'Seven Nation Army', artist: 'The White Stripes', year: 2003 },
  { id: 'a3', title: 'Layla', artist: 'Derek and the Dominos', year: 1970 },
  { id: 'a4', title: 'Day Tripper', artist: 'The Beatles', year: 1965, mine: true },
  { id: 'a5', title: 'Smoke on the Water', artist: 'Deep Purple', year: 1972 },
  { id: 'a6', title: 'Oh, Pretty Woman', artist: 'Roy Orbison', year: 1964 },
  { id: 'a7', title: 'Last Nite', artist: 'The Strokes', year: 2001 },
  { id: 'a8', title: 'Brianstorm', artist: 'Arctic Monkeys', year: 2007 },
  { id: 'a9', title: 'Little Wing', artist: 'The Jimi Hendrix Experience', year: 1967 },
]

// Each record is pressed on its own label ink; magenta is held back for your own pick.
const LABELS = ['var(--hot)', 'var(--teal)', 'var(--sun)', 'var(--plum)', 'var(--olive)', 'var(--sky)']

export const LABEL_INK = (() => {
  let turn = 0
  return Object.fromEntries(
    TRACKS.map(t => [t.id, t.mine ? 'var(--punch)' : LABELS[turn++ % LABELS.length]])
  )
})()

// catalogue number, e.g. LITL-0401
export const catalogueNo = index =>
  `LITL-${String(ROUND).padStart(2, '0')}${String(index + 1).padStart(2, '0')}`

export const DEFAULT_TICKER =
  'Voting is open · 9 records in the crate · Submitters stay anonymous until the reveal'

/* ---- The reveal -----------------------------------------------------------
 * What the crate looked like once voting closed. Submitters come off the
 * records here and the liner notes get their bylines back.
 *
 * The totals are internally consistent: nine listeners with ten points each is
 * ninety points on the floor, and they sum to ninety. Your own pick lands
 * mid-table on purpose -- winning or coming last are both less interesting
 * than finding out you were about average.
 */
export const YOU = 'Jason H.'

export const RESULTS = [
  { id: 'a2', by: 'Marcus',  points: 17 },
  { id: 'a1', by: 'Priya',   points: 14 },
  { id: 'a9', by: 'Hal',     points: 13 },
  { id: 'a5', by: 'Theo',    points: 11 },
  { id: 'a4', by: YOU,       points: 10, mine: true },
  { id: 'a3', by: 'Dee',     points: 9 },
  { id: 'a8', by: 'Soph',    points: 7 },
  { id: 'a7', by: 'Rob',     points: 5 },
  { id: 'a6', by: 'Nina',    points: 4 },
]

// Liner notes other people left, which only get a name attached now.
export const NOTES = {
  a2: [
    { by: 'Dee', text: "Seven notes. Seven. And a stadium full of people who cannot play a note will hum it back at you." },
    { by: 'Nina', text: 'Put this on in a pub and watch the room change temperature.' },
  ],
  a1: [{ by: 'Hal', text: 'He wrote it as a warm-up exercise he was embarrassed by. Everything good is an accident.' }],
  a9: [{ by: 'Priya', text: 'Not the showiest thing he did, which is exactly why it is the one I keep going back to.' }],
  a4: [
    { by: 'Marcus', text: 'Bold to bring the Beatles to a lick round. Respect. Did not vote for it.' },
    { by: 'Theo', text: 'That riff is the whole song and the song is two minutes fifty. No notes. Well, three points.' },
  ],
  a5: [{ by: 'Soph', text: 'The first thing anyone learns and the last thing anyone admits to loving.' }],
  a6: [{ by: 'Rob', text: 'Criminally short. I wanted another four minutes of it.' }],
}

export const CLOSED_AT = 'Sunday, 9:00 PM'
