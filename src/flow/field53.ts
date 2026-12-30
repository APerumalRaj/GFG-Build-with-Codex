import { WARNING } from '../engine'
import { areas, cellZones, run, assess, type Setup, type Assessment } from './core'
import { networks, manning, modeLabels } from './drainage'
import { validEvidence } from './book'
import { effectiveLabels, evidenceCounts, localDay, type Log } from './learn'
import { metrics } from './accuracy'
import fits from '../../data/flow/levelsFit53.json'
import test from '../../data/flow/levelsTest53.json'

export type Station = keyof typeof fits
export type Fold = 'A' | 'B'
export const sites53 = (Object.keys(fits) as Station[]).map((id) => ({ id, ...fits[id] }))
export const folds: Fold[] = ['A', 'B']
export const periods53 = test.periods
export const functions53 = ['No change', 'Level history', 'History + rain']
const studies = folds.flatMap((k) => Object.values(periods53[k].sites))
export const studyTotals = {
  n: studies.reduce((n, q) => n + q.n, 0),
  possible: studies.reduce((n, q) => n + q.rawPairs + q.bad.forecast + q.bad.target + q.bad.issue, 0),
  gauge: studies.reduce((n, q) => n + q.gaugePairs, 0),
  heavy: studies.reduce((n, q) => n + q.heavy, 0),
  earlier: studies.reduce((n, q) => n + q.earlier, 0),
  passed: sites53.filter(
    ({ id }) =>
      folds.every((k) => periods53[k].sites[id].passed) &&
      folds.reduce((n, k) => n + periods53[k].sites[id].groups, 0) >= 3,
  ).length,
  clusters: folds.reduce((n, k) => n + periods53[k].groups.filter((v) => v.complete).length, 0),
  weather: new Set(sites53.map((s) => s.weather)).size,
  wins: studies.filter((v) => v.mae[2] < v.mae[0]).length,
}
export function weatherProof(id: Station, k: Fold) {
  const v = periods53[k].sites[id]
  return { ...v, improvement: v.mae[0] > 0 ? 100 * (1 - v.mae[2] / v.mae[0]) : null }
}
export function studyReport() {
  const lines = [
    'CrisisRoute V5.3 · sensor review',
    WARNING,
    '24-hour change ending at 11:00 IST. Native sensor units only. No depth or street inference.',
    'One regional forecast series shared across six sites. Individual gauge dates have unknown cutoffs.',
    'MAE order • ' + functions53.join(' / ') + '. Lower is better within the same instrument. No model promoted.',
  ]
  for (const k of folds) {
    const fold = periods53[k]
    lines.push('', fold.start + ' through ' + fold.end)
    for (const s of sites53) {
      const v = fold.sites[s.id]
      lines.push(
        s.name +
          ' ' +
          s.kind +
          ' • ' +
          s.gauge +
          ' (' +
          s.km +
          ' km) • pairs ' +
          v.n +
          ' • missing ' +
          (v.bad.forecast + v.bad.issue + v.bad.target),
        'MAE ' +
          v.mae.map((n) => n.toFixed(5)).join(' / ') +
          ' • 95% interval for reduction ' +
          v.interval.map((n) => n.toFixed(5)).join(' to '),
        'Changed ' + v.changed + ' • MAE ' + v.changedMae.map((n) => n.toFixed(5)).join(' / '),
        'Gauge pairs ' +
          v.gaugePairs +
          ' • ≥25 mm ' +
          v.heavy +
          ' • previous label ≥25 mm ' +
          v.earlier +
          ' • full rain groups ' +
          v.groups,
      )
      fold.groups.forEach((g, j) =>
        lines.push(
          g.start +
            ' to ' +
            g.end +
            ' • ' +
            (g.complete ? 'full margins' : 'incomplete margins') +
            ' • local pairs ' +
            v.events[j].pairs,
        ),
      )
    }
  }
  return lines.join('\n') + '\n'
}

// Only steady open-channel capacity at full section. This is never measured throughput.
export function reachCapacity(s: Setup) {
  if (s.drainMode === 'legacy') return []
  return networks[s.drainMode].links
    .filter((l) => cellZones[l.a] === s.focus)
    .map((link) => {
      const rating = 1000 * manning(link, link.depth, s.rough / 1000)
      const available = rating * (1 - s.block / 100) * (link.exit ? s.outfall / 100 : 1)
      return { link, rating, available }
    })
    .sort((a, b) => b.rating - a.rating || a.link.name.localeCompare(b.link.name))
}
export function inspectDrains(s: Setup, base: Assessment, limit: number) {
  if (!Number.isInteger(limit) || limit < 0 || limit > 100) throw Error('Outlet limit must be between 0 and 100')
  const override = base.groups.map((g) => g.moved)
  const outlet = Math.min(s.outfall, limit)
  return ['Current drill', 'Restricted outlets', 'Also clear local blockage'].map((title, i) => {
    const setup = { ...s, override: [...override], outfall: i ? outlet : s.outfall, block: i === 2 ? 0 : s.block }
    const r = i === 0 ? base : assess(setup, run(setup), base.t.t)
    if (r.request !== base.request || r.t.raw !== base.t.raw || Math.abs(r.t.delta) > 0.0001)
      throw Error('Unmatched inputs or unbalanced water volume')
    return { title, setup, r }
  })
}
export type DrainComparison = ReturnType<typeof inspectDrains>
export function drainNote(v: DrainComparison) {
  const { setup: s, r } = v[0]
  const label = s.replay ? s.replay.label : s.feed ? s.feed.day + ' ' + s.method : 'Manual storm'
  return (
    [
      'CrisisRoute V5.3 · Drainage sensitivity',
      WARNING,
      'Velachery • ' + areas[s.focus].name + ' • ' + modeLabels[s.drainMode] + ' • H+' + r.t.t + ' • ' + label,
      'Matched rainfall volume ' +
        r.t.raw.toFixed(1) +
        ' m³ • pump ' +
        s.pump +
        ' L/s • fixed shelter requests ' +
        r.request,
      'Fixed demand by area ' + r.groups.map((g) => g.name + ' ' + g.need).join(', '),
      'Assumed outlet availability influences background removal and outlet links. Full-section capacity is illustrative. No live observation applied.',
      ...v.map(
        (x) =>
          x.title +
          ' • outlet ' +
          x.setup.outfall +
          '% • blockage ' +
          x.setup.block +
          '% • excluded segments ' +
          x.r.blocked +
          ' • unmatched ' +
          x.r.gap +
          ' • stored ' +
          x.r.t.stored.toFixed(1) +
          ' m³ • outlet release ' +
          x.r.t.discharge.toFixed(1) +
          ' m³ • residual ' +
          x.r.t.delta.toExponential(2) +
          ' m³',
      ),
    ].join('\n') + '\n'
  )
}

export const pointCode = (i: number) => 'C' + String(i + 1).padStart(2, '0')
export function blank(day: string, i: number, stamp: string) {
  return {
    day,
    checkpoint: pointCode(i),
    name: areas[i].name,
    issue_ms: stamp,
    time_ist: '',
    marker: '',
    source: '',
    ref: '',
    verified: '',
    status: '',
    coverage: '',
    depth_cm: '',
    road: '',
    rain_mm: '',
    drain_lps: '',
    blocked_pct: '',
    stage_cm: '',
    outfall_cm: '',
    datum: '',
    notice: WARNING,
  }
}
export type Report = ReturnType<typeof blank>
const fields = Object.keys(blank('', 0, '')) as (keyof Report)[]
const header = fields.join(',')
const dateOk = (v: string) =>
  /^20\d\d-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v
const safeId = (v: string) => /^[A-Za-z0-9][A-Za-z0-9_-]{0,47}$/.test(v)
export function fieldTemplate(day: string, stamp: string) {
  if (!dateOk(day) || (stamp !== '' && !/^\d{13}$/.test(stamp))) throw Error('Invalid sheet identity')
  return [header, ...areas.map((_, i) => Object.values(blank(day, i, stamp)).join(','))].join('\r\n') + '\r\n'
}
function amount(v: string, lo: number, hi: number) {
  return /^-?(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(v) && Number(v) >= lo && Number(v) <= hi
}
function reason(v: Report, now: number) {
  if (!dateOk(v.day) || v.day >= localDay(now)) return 'Use a completed IST day.'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v.time_ist)) return 'Enter the observation time in IST.'
  if (!validEvidence({ kind: v.source, ref: v.ref }, 0) || !safeId(v.marker) || v.verified !== 'yes')
    return 'Check the marker, source, evidence ID and confirmation.'
  if (
    !['wet', 'dry', 'unknown'].includes(v.status) ||
    !['spot', 'day'].includes(v.coverage) ||
    !['closed', 'restricted', 'open', 'unknown'].includes(v.road)
  )
    return 'Specify status, coverage and road evidence.'
  for (const [key, min, max] of [
    ['depth_cm', 0, 3000],
    ['rain_mm', 0, 1500],
    ['drain_lps', 0, 1000000],
    ['blocked_pct', 0, 100],
    ['stage_cm', -100000, 100000],
    ['outfall_cm', -100000, 100000],
  ] as const) {
    if (v[key] !== '' && !amount(v[key], min, max)) return 'Check ' + key + ' units and range.'
  }
  if ((v.stage_cm || v.outfall_cm || v.datum) && !safeId(v.datum)) return 'A stage reading needs a datum ID.'
  if (v.status === 'wet' && !(Number(v.depth_cm) > 0)) return 'Wet requires a positive measured depth.'
  if (v.status === 'dry' && (v.coverage !== 'day' || v.depth_cm === '' || Number(v.depth_cm) !== 0))
    return 'Dry requires full-day evidence and a measured zero.'
  return ''
}

export function auditReports(rows: Report[], log: Log | null, now: number) {
  if (!rows.length || rows.length > areas.length || !Number.isSafeInteger(now))
    throw Error('Use one sheet for one day.')
  const ids = new Set<string>(),
    seen = new Set<string>(),
    context = { rain: 0, drain: 0, stage: 0, road: 0 }
  const base: number[] = [],
    learned: number[] = [],
    truth: number[] = []
  const issue = log?.issues.find((i) => i.f.day === rows[0].day)
  const reserved = log && evidenceCounts(log, now + 1)
  const labels = log ? effectiveLabels(log, now + 1) : []
  const results = rows.map((v) => {
    const index = areas.findIndex((_, i) => pointCode(i) === v.checkpoint)
    if (
      index < 0 ||
      v.name !== areas[index].name ||
      v.day !== rows[0].day ||
      v.issue_ms !== rows[0].issue_ms ||
      v.notice !== WARNING
    )
      throw Error('Sheet identity mismatch. Use the original checkpoint, date and notice columns.')
    if (seen.has(index + '') || (v.ref && ids.has(v.ref.toUpperCase()))) throw Error('Duplicate checkpoint or evidence ID.')
    seen.add(index + '')
    if (v.ref) ids.add(v.ref.toUpperCase())
    const held = (message: string) => ({ index, message, paired: false })
    if (
      !v.status &&
      !v.time_ist &&
      !v.ref &&
      !v.depth_cm &&
      !v.source &&
      !v.verified &&
      !v.road &&
      !v.marker &&
      !v.coverage &&
      !v.rain_mm &&
      !v.drain_lps &&
      !v.blocked_pct &&
      !v.stage_cm &&
      !v.outfall_cm &&
      !v.datum
    )
      return held('No report')
    const error = reason(v, now)
    if (error) return held(error)
    if (v.rain_mm !== '') context.rain++
    if (v.drain_lps !== '' || v.blocked_pct !== '') context.drain++
    if (v.stage_cm !== '' || v.outfall_cm !== '') context.stage++
    if (v.road !== 'unknown') context.road++
    if (v.status === 'unknown') return held('Condition unknown')
    if (!log) return held('Book unavailable')
    if (
      !issue ||
      String(issue.f.stamp) !== v.issue_ms ||
      issue.f.stamp >= now ||
      localDay(issue.f.stamp + 86400000) !== v.day
    )
      return held('No matching issued forecast')
    const existing = labels.find((l) => l.day === v.day && l.area === index)
    const original = log.labels.find((l) => l.day === v.day && l.area === index && l.stamp <= now)
    if (original && !existing) return held('Withdrawn in book')
    const y = v.status === 'wet' ? 1 : 0
    if (existing && existing.value !== y) return held('Conflict with book')
    if (existing) return held('Already recorded in book')
    if (reserved?.has(v.ref.toUpperCase()))
      return held('Evidence ID already used in book')
    const p = issue.areas[index]
    base.push(p.base)
    learned.push(p.p)
    truth.push(y)
    return { index, message: 'Matched · ' + v.status, paired: true }
  })
  return { results, context, base: metrics(base, truth), learned: metrics(learned, truth) }
}
export type Audit = ReturnType<typeof auditReports>
export function parseSheet(text: string) {
  if (text.length > 65536) throw Error('Use a single CSV up to 64 KB.')
  const [first, ...body] = text
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .trimEnd()
    .split('\n')
  if (first !== header || body.length > areas.length || !body.length)
    throw Error('Use the unmodified CSV header and at most eight checkpoints.')
  const rows = body.map((line) => {
    const values = line.split(',')
    if (
      values.length !== fields.length ||
      values.some(
        (v, j) =>
          v.length > 128 ||
          /[\x00-\x1f"]/.test(v) ||
          (/^[=+@-]/.test(v) && !(['stage_cm', 'outfall_cm'].includes(fields[j]) && amount(v, -100000, 100000))),
      )
    )
      throw Error('Only plain text, unquoted values and decimal numbers are supported.')
    return Object.fromEntries(fields.map((k, j) => [k, values[j]])) as Report
  })
  return rows
}
export function auditFile(text: string, log: Log | null, now: number) {
  return auditReports(parseSheet(text), log, now)
}
export function fieldSummary(a: Audit) {
  const show = (name: string, v: Audit['base']) =>
    name +
    ' • detections ' +
    v.hit +
    ' • misses ' +
    v.miss +
    ' • false alarms ' +
    v.false +
    ' • correct negatives ' +
    v.tn +
    ' • Brier ' +
    (v.brier?.toFixed(5) ?? 'unavailable')
  return (
    [
      'CrisisRoute V5.3 · Private evidence preview',
      WARNING,
      'Owner-attributed data. No independent authentication, forecast update, training or road clearance.',
      'Submitted ' + a.results.length + ' • eligible ' + a.base.n + ' • held ' + (a.results.length - a.base.n),
      'Context only • rain ' +
        a.context.rain +
        ' • drain ' +
        a.context.drain +
        ' • stage ' +
        a.context.stage +
        ' • road ' +
        a.context.road,
      ...(a.base.n ? [show('Original', a.base), show('Adaptive', a.learned)] : ['No eligible pairs. No score.']),
    ].join('\n') + '\n'
  )
}
