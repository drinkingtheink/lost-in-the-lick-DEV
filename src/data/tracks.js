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
