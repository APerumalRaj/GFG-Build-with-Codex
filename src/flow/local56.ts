import rain from '../../data/flow/local56.json'
import outlets from '../../data/flow/outlets56.json'
import { WARNING } from '../engine'
import { cellZones, type Setup } from './core'
import { manning, networks } from './drainage'
import { readBook, recordKey } from './book'
import { effectiveLabels, empty, issue, type Log, type Issue } from './learn'
import { metrics, percent } from './accuracy'
import { parseSheet, auditReports } from './field53'
export { rain }
export type Clock56 = 'morning' | 'alternate'
export const timings = {
  morning: '09:00 previous day to 08:00 IST · 24 h offset',
  alternate: '00:00 to 23:00 IST · 48 h offset',
}
export const labels56 = [
  'A + B · Oct–Dec 2025',
  'A · 15 Oct–19 Nov 2025',
  'B · 20 Nov–31 Dec 2025',
  'C · Jan–17 Feb 2026',
]
export const contrast56 = [
  'Regional minus adaptive',
  'Local 9 km minus adaptive',
  'Regional minus local 9 km',
  'Local 0.25° minus local 9 km',
]
export function compare56(clock: Clock56, block: number, site: number) {
  const group = rain[clock]
    .filter((_, i) => (block < 0 ? i < 2 : i === block))
    .map((r) => (site < 0 ? r.total : r.sites[site]))
  const sum = (fn: (s: (typeof group)[number]) => number) => group.reduce((a, s) => a + fn(s), 0)
  const scores = rain.methods.map((name, k) => {
    const count = (key: 'n' | 'hits' | 'miss' | 'false' | 'severe' | 'severeMiss') => sum((r) => r.scores[k][key])
    const n = count('n'),
      hits = count('hits'),
      miss = count('miss'),
      wet = hits + miss,
      fp = count('false')
    return {
      name,
      n,
      hits,
      miss,
      false: fp,
      wet,
      severe: count('severe'),
      severeMiss: count('severeMiss'),
      precision: percent(hits + fp ? hits / (hits + fp) : null),
      recall: percent(wet ? hits / wet : null),
      mae: sum((r) => r.scores[k].n * r.scores[k].mae) / n,
      bias: sum((r) => r.scores[k].n * r.scores[k].bias) / n,
      wetMAE: wet
        ? sum((r) => {
            const v = r.scores[k]
            return (v.hits + v.miss) * (v.wetMAE ?? 0)
          }) / wet
        : null,
    }
  })
  return { scores, dates: sum((s) => s.dates), possible: sum((s) => s.possible), updated: sum((s) => s.updated) }
}
export function report56() {
  const lines = [
    WARNING,
    'CrisisRoute V5.6 · Chennai rain comparison · No model promoted',
    'Station-days at or above 25 mm. Severe miss means at least 65 mm observed with forecast below 25 mm.',
    'Archived forecasts have nominal lead times. Gauge clock unknown. Changing offsets also changes lead time.',
    'Open-Meteo Previous Runs (GFS / ECMWF IFS) · Tamil Nadu DSS via UngalSoththu · source links in data/flow/SOURCES.md',
    'https://open-meteo.com/en/docs/previous-runs-api · https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions',
    'Correlated site observations. No street labels or live predictions.',
  ]
  for (const clock of ['morning', 'alternate'] as const) {
    lines.push('', timings[clock])
    for (const [i, label] of labels56.entries()) {
      const b = rain[clock][i - 1]
      lines.push('', label)
      if (b)
        lines.push(
          b.start + ' to ' + b.end + ' · adaptive screen ' + (b.passed ? 'pass' : 'fail'),
          ...b.ci.bounds.map(
            (pair, k) =>
              contrast56[k] + ' · exploratory 95% interval in mm ' + pair.map((n) => n.toFixed(4)).join(' to '),
          ),
        )
      for (const [j, site] of ['All gauges', ...rain.points.map((r) => r.name)].entries()) {
        const group = compare56(clock, i - 1, j - 1)
        lines.push(
          site +
            ' · positive dates ' +
            group.dates +
            ' · adaptive updates ' +
            group.updated +
            ' · possible ' +
            group.possible,
          'Method | N | MAE mm | bias mm | wet MAE mm | hits | misses | false | precision | recall | severe misses / severe',
        )
        for (const s of group.scores)
          lines.push(
            [
              s.name,
              s.n,
              s.mae.toFixed(4),
              s.bias.toFixed(4),
              s.wetMAE?.toFixed(4) ?? '—',
              s.hits,
              s.miss,
              s.false,
              s.precision,
              s.recall,
              s.severeMiss + ' / ' + s.severe,
            ].join(' | '),
          )
      }
    }
  }
  return lines.join('\n') + '\n'
}
const graph = networks.survey
export const links56 = [...graph.links].sort(
  (a, b) => Number(b.connected) - Number(a.connected) || a.name.localeCompare(b.name),
)
const refs: Record<string, { road: number | null; bed: number | null; identified: boolean }> = outlets.refs
// Inspect a single documented branch. Never splice assumed geometry into the drawing.
export function trace56(name: string, s: Setup) {
  const first = links56.find((l) => l.name === name)
  if (!first) throw Error('Select an eligible surveyed reach')
  const chain = [first]
  while (chain.at(-1)!.connected && !chain.at(-1)!.exit) {
    const next = graph.outgoing[chain.at(-1)!.v].map((i) => graph.links[i]).filter((l) => l.connected)
    if (next.length !== 1) throw Error('Ambiguous downstream route')
    chain.push(next[0])
  }
  const rows = chain.map((link) => {
    const local = cellZones[link.a] === s.focus
    const rating = 1000 * manning(link, link.depth, s.rough / 1000)
    const available = rating * (local ? 1 - s.block / 100 : 1) * (link.exit ? s.outfall / 100 : 1)
    return {
      link,
      start: refs[link.from],
      end: refs[link.to],
      branches: graph.outgoing[link.u].length,
      local,
      rating,
      available,
    }
  })
  return { rows, limit: first.connected ? Math.min(...rows.map((r) => r.available)) : null }
}

// Replay the original model only for dates with eligible observations. Use saved values for scoring.
function agrees(book: Log, saved: Issue) {
  const expected = issue({ ...book, issues: book.issues.filter((i) => i !== saved) }, saved.f)
  const matches = (a: number[], b: number[]) =>
    a.length === b.length && a.every((x, j) => Math.abs(x - b[j]) <= 1e-10)
  return (
    matches(saved.weights, expected.weights) &&
    matches(saved.counts, expected.counts) &&
    saved.areas.every((a, k) => {
      const b = expected.areas[k]
      return matches([a.p, a.base, a.peak, ...a.x], [b.p, b.base, b.peak, ...b.x])
    })
  )
}
export function batch56(texts: string[], input: Log, now: number, attested: boolean) {
  if (!attested || !texts.length || texts.length > 31 || !Number.isSafeInteger(now))
    throw Error('Confirm the sources and use 1 to 31 daily CSVs.')
  const review = corroborate(texts, input, now)
  let step = review.next()
  while (!step.done) step = review.next()
  const { matchedRows: _rows, ...summary } = step.value
  return summary
}

// Yield after each daily replay so the longer V6 review can release the browser thread.
export function* corroborate(texts: string[], input: Log, now: number) {
  const book = readBook(input)
  const matchedRows: { day: string; area: number; wet: number; base: number; issued: number }[] = []
  const sheets = texts.map(parseSheet).sort((a, b) => a[0].day.localeCompare(b[0].day))
  if (new Set(sheets.map((rows) => rows[0].day)).size !== sheets.length)
    throw Error('Use only one sheet per date.')
  const ids = new Map<string, number>(),
    markers = new Map<string, Set<string>>(),
    points = new Map<string, Set<string>>()
  const id = (ref: string) => ref.toUpperCase()
  const count = (ref: string) => ids.set(id(ref), (ids.get(id(ref)) ?? 0) + 1)
  const mark = (table: Map<string, Set<string>>, k: string, v: string) => {
    if (!table.has(k)) table.set(k, new Set())
    table.get(k)!.add(v)
  }
  for (const l of [...book.labels, ...(book.amendments ?? [])])
    if (l.stamp <= now && l.evidence) count(l.evidence.ref)
  for (const row of sheets.flat()) {
    if (row.ref) count(row.ref)
    if (row.marker) {
      mark(markers, row.checkpoint, id(row.marker))
      mark(points, id(row.marker), row.checkpoint)
    }
  }
  const labels = new Map(effectiveLabels(book, now + 1).map((l) => [recordKey(l), l]))
  const base: number[] = [],
    adjusted: number[] = [],
    truth: number[] = []
  const held = new Map<string, number>()
  const hold = (note: string) => held.set(note, (held.get(note) ?? 0) + 1)
  let updated = 0,
    days = 0,
    skipped = 0
  for (const rows of sheets) {
    const day = rows[0].day
    const check = auditReports(rows, { ...empty(), issues: book.issues }, now)
    const f = book.issues.find((i) => i.f.day === day)
    let matched = false,
      reproduced: boolean | undefined
    for (const [k, { index, message, paired }] of check.results.entries()) {
      if (message === 'No report') {
        skipped++
        continue
      }
      if (!paired || !f) {
        hold(message)
        continue
      }
      const row = rows[k]
      const label = labels.get(recordKey({ day, area: index }))
      if (!label?.evidence) {
        hold('No active confirmation with a source')
        continue
      }
      if (ids.get(id(row.ref)) !== 1 || ids.get(id(label.evidence.ref)) !== 1) {
        hold('Reused evidence ID')
        continue
      }
      if (markers.get(row.checkpoint)?.size !== 1 || points.get(id(row.marker))?.size !== 1) {
        hold('Inconsistent marker')
        continue
      }
      if (label.value !== Number(row.status === 'wet')) {
        hold('Conflicting outcomes')
        continue
      }
      reproduced ??= agrees(book, f)
      if (!reproduced) {
        hold('Original forecast did not reproduce')
        continue
      }
      base.push(f.areas[index].base)
      adjusted.push(f.areas[index].p)
      truth.push(label.value)
      matchedRows.push({ day, area: index, wet: label.value, base: f.areas[index].base, issued: f.areas[index].p })
      if (f.counts.some((n) => n > 0)) updated++
      matched = true
    }
    if (matched) days++
    yield day
  }
  return {
    matchedRows,
    days,
    updated,
    skipped,
    held: [...held.entries()],
    base: metrics(base, truth),
    issued: metrics(adjusted, truth),
  }
}
