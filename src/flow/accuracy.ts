import gauge from '../../data/flow/check52.json'
import gaugeFit from '../../data/flow/gauge52.json'
import airport from '../../data/flow/airportTest52.json'
import airportFit from '../../data/flow/airportFit52.json'
import ranks from '../../data/flow/ranks52.json'
import { effectiveLabels, eligibleLabels, localDay, type Log } from './learn'
import { validEvidence } from './book'
import { survey } from './core'
import { WARNING } from '../engine'

export { ranks }
export const archive = { airport, gauge, airportFit, gaugeFit }
export const periods = ['A', 'B'] as const
export type Period = (typeof periods)[number]
export type Slice = Period | 'both'
export type Study = 'airport' | 'gauge'
export type Cut = 'primary' | 'half'
export type MapRule = keyof typeof ranks.sets
export const spatial: Record<MapRule, string> = {
  default: 'Storm model',
  elevation: 'Lowest terrain',
  zero: 'No background removal',
}
export const methods = {
  airport: ['forecast', 'group', 'clock', 'month', 'constant'],
  gauge: ['multi', 'local', 'month', 'repeat', 'never'],
} as const
export const names: Record<string, string> = {
  forecast: 'Weather + season',
  group: 'Grouped forecasts',
  clock: 'Season + time',
  month: 'Monthly rate',
  constant: 'Training rate',
  multi: 'Five stations',
  local: 'Tharamani alone',
  repeat: 'Repeat two days ago',
  never: 'Always below 25 mm',
  base: 'Original rule',
  learned: 'Adaptive rule',
}
export const dates = {
  airport: { A: 'Jun–Sep 2025', B: 'Oct–30 Dec 2025' },
  gauge: { A: '2011–2014', B: '2016, 2018–19' },
}
export const percent = (p: number | null) => (p === null ? '—' : (100 * p).toFixed(1) + '%')
const ratio = (a: number, b: number) => (b ? a / b : null)

type Counts = { hit: number; miss: number; false: number; tn: number }
export type Score = Counts & {
  n: number
  precision: number | null
  recall: number | null
  brier: number | null
  cost: number
  severeMiss?: number
}
type Stats = Score & { brier: number; bins: { mean: number | null; n: number; wet: number }[] }
function withRates(v: Counts, brier: number | null): Score {
  const n = v.hit + v.miss + v.false + v.tn
  return {
    ...v,
    n,
    precision: ratio(v.hit, v.hit + v.false),
    recall: ratio(v.hit, v.hit + v.miss),
    brier,
    cost: 4 * v.miss + v.false,
  }
}
export function metrics(p: number[], y: number[]): Score {
  if (
    p.length !== y.length ||
    p.some((v) => !Number.isFinite(v) || v < 0 || v > 1) ||
    y.some((v) => v !== 0 && v !== 1)
  )
    throw Error('Invalid paired outcome')
  const c = { hit: 0, miss: 0, false: 0, tn: 0 }
  let loss = 0
  for (let i = 0; i < p.length; i++) {
    const k = p[i] >= 0.5 ? (y[i] ? 'hit' : 'false') : y[i] ? 'miss' : 'tn'
    c[k]++
    loss += (p[i] - y[i]) ** 2
  }
  return withRates(c, ratio(loss, p.length))
}

export const part = (study: Study, k: Period, c: Cut) =>
  study === 'airport' ? airport.tests[k][c] : gauge.tests[k]
export function rowsFor(study: Study, when: Slice, c: Cut): Record<string, Stats> {
  if (when !== 'both') return part(study, when, c).methods
  const a = rowsFor(study, 'A', c),
    b = rowsFor(study, 'B', c)
  return Object.fromEntries(
    methods[study].map((k) => {
      const u = a[k],
        v = b[k],
        n = u.n + v.n
      const brier = (u.brier * u.n + v.brier * v.n) / n
      const counts = withRates(
        { hit: u.hit + v.hit, miss: u.miss + v.miss, false: u.false + v.false, tn: u.tn + v.tn },
        brier,
      )
      const bins = u.bins.map((x, i) => {
        const z = v.bins[i]
        return {
          n: x.n + z.n,
          wet: x.wet + z.wet,
          mean: ratio((x.mean ?? 0) * x.n + (z.mean ?? 0) * z.n, x.n + z.n),
        }
      })
      return [
        k,
        { ...counts, brier, bins, ...(study === 'gauge' ? { severeMiss: u.severeMiss! + v.severeMiss! } : {}) },
      ]
    }),
  )
}

// The parent supplies a validated book. Use probabilities saved on issue, never refit.
export function checkpointReview(log: Log, now: number) {
  const today = localDay(now)
  const completed = new Map(log.issues.filter((i) => i.f.day < today && i.f.stamp < now).map((i) => [i.f.day, i]))
  const total = [...completed.values()].reduce((s, i) => s + i.areas.length, 0)
  const base: number[] = [],
    learned: number[] = [],
    y: number[] = []
  const unattributed = effectiveLabels(log, now + 1).filter(
    (l) => l.area >= 0 && completed.has(l.day) && !validEvidence(l.evidence, l.area),
  ).length
  for (const l of eligibleLabels(log, now + 1)) {
    const i = completed.get(l.day)
    if (l.area < 0 || !i?.areas[l.area] || l.day >= localDay(l.stamp) || l.stamp <= i.f.stamp) continue
    y.push(l.value)
    base.push(i.areas[l.area].base)
    learned.push(i.areas[l.area].p)
  }
  return {
    total,
    completed: completed.size,
    pending: log.issues.length - completed.size,
    unknown: total - y.length,
    unattributed,
    base: metrics(base, y),
    learned: metrics(learned, y),
  }
}
export type FieldReview = ReturnType<typeof checkpointReview> | null
export function coverage(cells: number[], margin: 0 | 1, width: number, height: number, wet: number[]) {
  const inside = new Set<number>()
  for (const k of cells) {
    const col = k % width,
      row = Math.floor(k / width)
    for (let y = Math.max(row - margin, 0); y <= Math.min(height - 1, row + margin); y++)
      for (let x = Math.max(0, col - margin); x <= Math.min(width - 1, col + margin); x++) {
        const j = y * width + x
        if (wet[j] === 0) inside.add(j)
      }
  }
  return inside
}
export function scoreGrid(rule: MapRule, margin: 0 | 1) {
  const { cells, ties, selectedTies } = ranks.sets[rule]
  const included = coverage(cells, margin, ranks.nx, ranks.ny, survey.wet)
  const reports = gauge.streets.cells
  const hit = reports.filter((k) => included.has(k)).length
  return { included, hit, miss: reports.length - hit, share: included.size / ranks.land, ties, selectedTies }
}
function line(k: string, v: Score) {
  return (
    names[k] +
    ' | n ' +
    v.n +
    ' | hits ' +
    v.hit +
    ' | misses ' +
    v.miss +
    ' | false alarms ' +
    v.false +
    ' | correct negatives ' +
    v.tn +
    ' | recall ' +
    percent(v.recall) +
    ' | precision ' +
    percent(v.precision) +
    ' | Brier ' +
    (v.brier?.toFixed(6) ?? '—') +
    (v.severeMiss !== undefined ? ' | missed ≥65 mm ' + v.severeMiss : '')
  )
}
export function summary(field: FieldReview) {
  const lines = [
    'CrisisRoute V5.2 • Accuracy lab • Private review',
    WARNING,
    'Retrospective research only. Different targets. No models promoted. A dash means undefined. All cuts and periods included.',
  ]
  for (const s of ['airport', 'gauge'] as const) {
    lines.push(
      '',
      s === 'airport'
        ? 'Chennai airport • six-hour current rain codes • IEM + Open-Meteo. Incomplete windows excluded.'
        : 'Tharamani • daily archive ≥25 mm • Chennai DSS. Date boundary unverified. Prior inputs stop at D−2.',
    )
    for (const c of (s === 'airport' ? ['primary', 'half'] : ['primary']) as Cut[]) {
      lines.push(
        s === 'airport'
          ? c === 'primary'
            ? '20% screening cutoff'
            : '50% comparison cutoff'
          : 'Fixed cutoffs • five stations 17%, local 22%, monthly 100%, binary 50%',
      )
      for (const slice of ['both', ...periods] as const) {
        const r = rowsFor(s, slice, c)
        lines.push(slice === 'both' ? 'Both periods' : dates[s][slice])
        if (slice !== 'both') {
          const v = part(s, slice, c)
          lines.push(
            'Brier reduction against ' +
              names[s === 'airport' ? 'group' : 'month'] +
              ' ' +
              v.gain +
              ' • 95% block interval [' +
              v.low +
              ', ' +
              v.high +
              ']',
          )
        }
        for (const k of methods[s]) lines.push(line(k, r[k]) + ' | illustrative cost ' + r[k].cost)
      }
    }
  }
  lines.push(
    '',
    'Velachery • 2021–25 GCC street inventory via @reclaimchennai. Positive reports only. Unreported cells unknown.',
  )
  for (const k of Object.keys(spatial) as MapRule[])
    for (const d of [0, 1] as const) {
      const v = scoreGrid(k, d)
      lines.push(
        spatial[k] +
          ' | margin ' +
          d +
          ' | matched ' +
          v.hit +
          '/' +
          (v.hit + v.miss) +
          ' | land ' +
          v.included.size +
          '/' +
          ranks.land +
          ' (' +
          percent(v.share) +
          ')',
      )
    }
  lines.push(
    '',
    'Owner checkpoint evidence • issued probabilities at 50%. No proxies. No independent verification.',
  )
  if (field) {
    lines.push(
      'Completed days ' +
        field.completed +
        ' | pending ' +
        field.pending +
        ' | unknown ' +
        field.unknown +
        ' of ' +
        field.total +
        ' | including unattributed ' +
        field.unattributed,
    )
    if (field.base.n) lines.push(line('base', field.base), line('learned', field.learned))
    else lines.push('No eligible checkpoint pairs.')
  } else lines.push('Book unavailable. Coverage unknown.')
  return lines.join('\n') + '\n'
}
