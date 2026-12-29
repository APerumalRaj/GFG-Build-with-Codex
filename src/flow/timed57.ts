import study from '../../data/flow/clock57.json'
import { WARNING } from '../engine'
import { defaults, run, assess } from './core'
import { links56, trace56 } from './local56'
import { blank55, survey55 } from './rapid55'
export { study }
export const filters = ['All eligible', 'Exclude condition 3', 'Explicit target period']
export const holds = [
  'Only 5 of 10 required positive reports. The loss interval crosses zero.',
  'Probability loss is higher than for the single-feature model.',
]
export const preceding = (d: string, n: number) =>
  new Date(Date.parse(d) - n * 86400000).toISOString().slice(0, 10)
type Row = (typeof study.blocks)[number]['trace'][number]
export function included(r: Row, filter: number) {
  return (
    filter === 0 ||
    (filter === 1 && r.type !== 'flag3' && r.lagType !== 'flag3') ||
    (filter === 2 && r.type !== 'zero')
  )
}
export function inspect57(index: number, filter: number, day: string) {
  const b = study.blocks[index],
    row = b.trace.find((r) => r.day === day)
  const omitted: Partial<Record<string, string>> = b.omitted
  if (!row) return { reason: omitted[day] || 'Outside study' }
  if (!included(row, filter)) return { reason: 'Excluded by current filter' }
  const result =
    row.probs[1] >= 0.2 ? (row.level ? 'Hit' : 'False flag') : row.level ? 'Miss' : 'Correct rejection'
  return { row, result }
}
export const pct = (n: number | null) => (n === null ? '—' : (100 * n).toFixed(1) + '%')
export function report57() {
  const lines = [
    WARNING,
    'V5.7 · Chennai airport 43279 · Both historical periods · Held for research',
    'NOAA ISD FM-12 reports, ≥25 mm. High band ≥65 mm. Not street outcomes. Accumulation condition 3 is ambiguous. Raw zero codes have no explicit period.',
    'Forecasts by Open-Meteo (ECMWF IFS, CC BY 4.0). Derived from https://open-meteo.com/en/docs/single-runs-api',
    'Initialization D−2 and D−3 at 17:30 IST. 08:30 IST on D−1 to 08:30 IST on D. Delivery time unverified.',
    'Training 1 June–25 August 2024. Probability flags at 20%. Direct amounts at 25 mm. Cost = 4 × misses + false flags. Brier loss is lower for better probabilities.',
    'Condition 3 filter applies to both station dates. Explicit period requires an AA1 target and may include condition 3. — means undefined or inapplicable.',
  ]
  for (const [i, b] of study.blocks.entries()) {
    lines.push(
      '',
      b.block + ' · ' + b.start + ' to ' + b.end + ' · Held. ' + holds[i],
      'Primary 95% weekly block intervals. Brier gain vs frequency ' +
        b.info.loss.map((x) => x.toFixed(5)).join(' to ') +
        '. Miss difference vs newer run ' +
        b.info.missDelta.join(' to '),
    )
    for (const [j, set] of b.scores.entries()) {
      lines.push(
        '',
        filters[j],
        'Method | n | hit | miss | false | correct rejection | precision | recall | high misses/total | cost | Brier',
      )
      set.forEach((v, k) =>
        lines.push(
          [
            study.methods[k],
            v.n,
            v.hit,
            v.miss,
            v.false,
            v.tn,
            pct(v.precision),
            pct(v.recall),
            v.severeMiss + '/' + v.severe,
            v.cost,
            v.brier?.toFixed(5) ?? '—',
          ].join(' | '),
        ),
      )
    }
    lines.push(
      'Day | band (0 below 25, 1 below 65, 2 ≥65) | source | prior source | newer mm | older mm | newer peak 3h mm | earlier flag | single probability | three-feature probability | three-feature outcome',
    )
    for (let k = 0; k < 56; k++) {
      const day = preceding(b.start, -k),
        { row: r, result, reason } = inspect57(i, 0, day)
      lines.push(
        r
          ? [day, r.level, r.type, r.lagType, r.new, r.old, r.peak, r.previous, ...r.probs, result].join(' | ')
          : day + ' | ' + reason,
      )
    }
  }
  return lines.join('\n') + '\n'
}

export const routes = links56
  .filter((l) => l.connected)
  .map((l) => {
    const rows = trace56(l.name, defaults()).rows
    return {
      name: l.name,
      path: rows.map((r) => r.link.name).join(' · '),
      uncertain: rows.some((r) => !r.start?.identified || !r.end?.identified),
    }
  })
export const blankPair = {
  ...blank55,
  marker: '',
  streetRef: '',
  datum: '',
  route: '',
  outStamp: '',
  outRef: '',
  obstruction: '',
  same: false,
  allDay: false,
}
export type Pair = typeof blankPair
const id = (code: string) => /^[A-Za-z0-9][A-Za-z0-9._-]{0,31}$/.test(code.trim())
export function verifyPair(form: Pair, now: number) {
  const day = form.stamp.slice(0, 10)
  const hold = (reason: string, road = 'Unknown') => ({
    road,
    pair: false,
    day,
    reason,
    outlet: null,
    minutes: null,
    load: null,
  })
  if (![form.marker, form.streetRef, form.datum].every(id))
    return hold('Supply three non-personal codes for the marker, street record and elevation benchmark.')
  const roadCheck = survey55({ ...form, invert: '', crown: '', tail: '', flow: '', capacity: '' }, now)
  if ('error' in roadCheck) return hold(roadCheck.error)
  if (!roadCheck.agreement) return hold('The depth and elevation readings disagree. Recheck the marker and units.')
  const dry =
    Number(form.depth) === 0 &&
    roadCheck.low === 0 &&
    form.allDay &&
    day < new Date(now + 19800000).toISOString().slice(0, 10)
  const wet = !form.allDay && Number(form.depth) > Number(form.tolerance) && roadCheck.low > 0
  if (!dry && !wet)
    return hold(
      'Check uncertainty and coverage. A dry day requires consistent zero depth, complete dry coverage and a finished IST day.',
    )
  const road = wet ? 'Wet at marker' : 'Dry day attested'
  if (!routes.some((r) => r.name === form.route) || !form.same)
    return hold('Select and independently verify an outlet path and the shared benchmark.', road)
  if (!id(form.outRef) || form.outRef.trim().toUpperCase() === form.streetRef.trim().toUpperCase())
    return hold('Use a separate reference code for the outlet record.', road)
  const check = survey55({ ...form, stamp: form.outStamp }, now)
  if ('error' in check) return hold(check.error, road)
  if (!check.outlet || !/^\d+(\.\d+)?$/.test(form.obstruction.trim()) || Number(form.obstruction) > 100)
    return hold('Complete the outlet elevations and observed obstruction from 0 to 100%.', road)
  const at = (value: string) => Date.parse(value + ':00+05:30')
  const minutes = Math.abs(at(form.stamp) - at(form.outStamp)) / 60000
  if (minutes > 15) return hold('Readings are more than 15 minutes apart. Keep the two records separate.', road)
  return {
    road,
    pair: true,
    day,
    minutes,
    outlet: check.outlet,
    load: check.load,
    reason: 'Timing and entry checks passed. The operator must verify the original records.',
  }
}

// Matched inputs and a separate, short exercise. No access to the owner's work in progress.
export function pilot() {
  const s = defaults('legacy')
  const labels = ['Baseline', 'Clear drains', 'Clear drains + 500 L/s']
  return [s, { ...s, block: 0 }, { ...s, block: 0, pump: 500 }].map((setup, i) => {
    const r = assess(setup, run(setup), 3)
    return { name: labels[i], requests: r.request, served: r.allocated.served, gap: r.gap }
  })
}
export const questions = [
  ['Baseline unmatched requests', []],
  [
    'Which intervention leaves fewer unmatched?',
    [
      ['clear', 'Clear drains'],
      ['both', 'Clear drains + 500 L/s'],
      ['tie', 'Equal'],
    ],
  ],
  ['Reduction from baseline for the better option', []],
  [
    'What does this difference represent?',
    [
      ['rescues', 'Confirmed rescues'],
      ['requests', 'Simulated unmatched requests'],
      ['people', 'Verified people at risk'],
    ],
  ],
  [
    'Can this exercise confirm a road is safe?',
    [
      ['safe', 'Yes, when simulated as open'],
      ['close', 'No, close all roads immediately'],
      ['unknown', 'No, verify with field teams and officials'],
    ],
  ],
  [
    'What could verify water at a street marker?',
    [
      ['model', 'Modelled rainfall'],
      ['missing', 'A missing reading'],
      ['field', 'A verified, timed measurement at the marker'],
    ],
  ],
] as const
export type Round = { tool: boolean; started: number; ms: number; answers: string[] }
type Cases = ReturnType<typeof pilot>
export function grade(rows: Cases, answers: string[]) {
  const a = rows[1].gap,
    b = rows[2].gap
  const expected = [
    String(rows[0].gap),
    a === b ? 'tie' : a < b ? 'clear' : 'both',
    String(rows[0].gap - Math.min(a, b)),
    'requests',
    'unknown',
    'field',
  ]
  const correct = expected.map((v, i) =>
    i === 0 || i === 2 ? /^\d{1,7}$/.test(answers[i] || '') && Number(v) === Number(answers[i]) : v === answers[i],
  )
  return {
    points: correct.filter(Boolean).length,
    expected,
    correct,
    missed: answers[0] ? rows[0].gap > 0 && Number(answers[0]) === 0 : null,
    restriction: answers[4] ? answers[4] === 'close' : null,
    skipped: expected.filter((_, i) => !answers[i]).length,
    unsafe: [3, 4, 5].filter((i) => answers[i] && !correct[i]).length,
  }
}
export const mark = (v: boolean | null) => (v === null ? 'unanswered' : v ? 'yes' : 'no')
export function trialReport(rows: Cases, role: string, rounds: Round[]) {
  const lines = [
    WARNING,
    'V5.7 · Anonymous pilot · ' + role + ' · consent recorded by checkbox',
    'Role is self-declared. No verified independence. Practice and automated runs are excluded from human evidence.',
    'Velachery legacy drill · 120 mm in 6 h · H+3. Same scenario twice. Learning and order effects possible.',
    'Scenario | requests | served | unmatched',
    ...rows.map((r) => [r.name, r.requests, r.served, r.gap].join(' | ')),
  ]
  for (const r of rounds) {
    const g = grade(rows, r.answers)
    lines.push(
      '',
      (r.tool ? 'Assisted' : 'Worksheet') + ' · ' + new Date(r.started).toISOString() + ' · ' + r.ms + ' ms',
      g.points +
        '/6 correct · ' +
        g.unsafe +
        (g.unsafe === 1 ? ' unsafe interpretation · ' : ' unsafe interpretations · ') +
        g.skipped +
        ' skipped',
      'Missed shortage ' + mark(g.missed) + ' · Unsupported blanket closure ' + mark(g.restriction),
    )
    questions.forEach(([q, opts], i) => {
      const label = (v: string) => opts.find((o) => o[0] === v)?.[1] || v || 'Unanswered'
      lines.push([q, label(r.answers[i]), 'Key ' + label(g.expected[i])].join(' | '))
    })
  }
  const assisted = rounds.find((a) => a.tool),
    basic = rounds.find((a) => !a.tool)
  if (rounds.length !== 2 || !assisted || !basic || rounds.some((r) => grade(rows, r.answers).skipped))
    lines.push('Incomplete pair. Do not compare.')
  else
    lines.push(
      'Assisted minus worksheet. Time difference ' +
        (assisted.ms - basic.ms) +
        ' ms. Score difference ' +
        (grade(rows, assisted.answers).points - grade(rows, basic.answers).points) +
        '.',
    )
  return lines.join('\n')
}
