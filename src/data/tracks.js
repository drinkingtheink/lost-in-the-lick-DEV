// Sample round. Song facts are real; the league and everything else is made up.

export const BUDGET = 10
export const MAX_PER = 4
export const ROUND = 4
export const ROUNDS = 10

/*
 * album / label / length are the sleeve-back details, shown on the card while
 * a record is spinning.
 *
 * These are the commonly cited ORIGINAL RELEASE values and should be treated
 * as sample data, not as a discography. Runtimes and labels genuinely differ
 * between pressings, territories, single edits and reissues -- Layla is the
 * 7:04 album version rather than the 2:43 single edit, Day Tripper was a
 * double A-side single before it was an album track -- so if this ever points
 * at a real catalogue, take these from it rather than trusting them here.
 */
export const TRACKS = [
  { id: 'a1', title: "Sweet Child o' Mine", artist: "Guns N' Roses", year: 1987,
    album: 'Appetite for Destruction', label: 'Geffen', length: '5:56' },
  { id: 'a2', title: 'Seven Nation Army', artist: 'The White Stripes', year: 2003,
    album: 'Elephant', label: 'XL / V2', length: '3:51' },
  { id: 'a3', title: 'Layla', artist: 'Derek and the Dominos', year: 1970,
    album: 'Layla and Other Assorted Love Songs', label: 'Atco', length: '7:04' },
  { id: 'a4', title: 'Day Tripper', artist: 'The Beatles', year: 1965, mine: true,
    album: 'Single (double A-side)', label: 'Parlophone', length: '2:48' },
  { id: 'a5', title: 'Smoke on the Water', artist: 'Deep Purple', year: 1972,
    album: 'Machine Head', label: 'Purple', length: '5:40' },
  { id: 'a6', title: 'Oh, Pretty Woman', artist: 'Roy Orbison', year: 1964,
    album: 'Single', label: 'Monument', length: '2:58' },
  { id: 'a7', title: 'Last Nite', artist: 'The Strokes', year: 2001,
    album: 'Is This It', label: 'RCA / Rough Trade', length: '3:17' },
  { id: 'a8', title: 'Brianstorm', artist: 'Arctic Monkeys', year: 2007,
    album: 'Favourite Worst Nightmare', label: 'Domino', length: '2:51' },
  { id: 'a9', title: 'Little Wing', artist: 'The Jimi Hendrix Experience', year: 1967,
    album: 'Axis: Bold as Love', label: 'Track / Reprise', length: '2:24' },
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

/*
 * The league roster. Derived from RESULTS so it cannot drift from who actually
 * played, but SORTED ALPHABETICALLY, and that is not cosmetic: RESULTS is in
 * finishing order, so rendering it in its own order during the round would
 * publish the result ranking on the crate page, before anyone has seen it.
 * Names are public -- you know who is in your league -- but the order is not.
 *
 * Declared AFTER RESULTS on purpose. It was above it, which builds clean and
 * then dies at runtime on the temporal dead zone -- a blank page, not an error
 * the bundler will tell you about.
 */
export const MEMBERS = [...new Set(RESULTS.map(r => r.by))]
  .sort((a, b) => a.localeCompare(b))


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

/* ---- The season -----------------------------------------------------------
 * Standings across the rounds played so far.
 *
 * A round always pays out the same ninety points the crate had to spend -- nine
 * listeners with ten each -- so every round here sums to 90 and the season
 * total is 90 per round played. Round 4 is derived from RESULTS rather than
 * retyped, so the two pages cannot drift.
 *
 * Deliberately NOT a re-ranking of the latest round: Marcus took round 4
 * outright and still sits third, because Dee has finished top three in three of
 * the four. A standings page that only re-sorted the round you just saw would
 * not be worth opening. Soph and YOU tie on 32, which is what the best-round
 * tiebreak is for.
 */
export const PLAYED = SEASON_ROUNDS()

function SEASON_ROUNDS() {
  return [
    { round: 1, prompt: 'Songs to drive to',
      points: { Dee: 16, Hal: 14, Marcus: 12, Nina: 11, Priya: 10, [YOU]: 9, Soph: 8, Theo: 6, Rob: 4 } },
    { round: 2, prompt: 'One-hit wonders',
      points: { Hal: 15, Dee: 14, Soph: 13, Priya: 11, Theo: 10, Marcus: 8, Rob: 8, [YOU]: 6, Nina: 5 } },
    { round: 3, prompt: 'A cover better than the original',
      points: { Dee: 15, Priya: 13, Marcus: 12, Theo: 12, Hal: 10, Rob: 9, Nina: 8, [YOU]: 7, Soph: 4 } },
    { round: 4, prompt: 'Killer licks',
      points: Object.fromEntries(RESULTS.map(r => [r.by, r.points])) },
  ]
}

/* Season table: total points per listener, best finish as the tiebreak. */
export const STANDINGS = (() => {
  const names = [...new Set(PLAYED.flatMap(r => Object.keys(r.points)))]
  return names
    .map(name => {
      const rounds = PLAYED.map(r => ({ round: r.round, points: r.points[name] ?? 0 }))
      const total = rounds.reduce((a, r) => a + r.points, 0)
      return { name, rounds, total, best: Math.max(...rounds.map(r => r.points)), you: name === YOU }
    })
    .sort((a, b) => b.total - a.total || b.best - a.best)
    .map((row, i) => ({ ...row, place: i + 1 }))
})()
