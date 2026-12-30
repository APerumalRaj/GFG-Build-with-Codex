import { forecastSetup, run, areas, version, cellZones, survey, clamp } from './core'
import { weather, localDay, round, sum, url, type Forecast } from '../district/weather'
import { grid } from '../pilot/model'
import weights from '../../data/flow/final.json'
import { validEvidence, validReason, recordKey, type Evidence, type Amendment } from './book'
export { weather, localDay, round, sum }
export const dayMs = 86400000
export const paired = url
  .replace('forecast_days=3', 'forecast_days=4')
  .replace('12.9&', '12.98&')
  .replace('80.226&', '80.22&')
export const proxy =
  'https://api.open-meteo.com/v1/forecast?latitude=12.98&longitude=80.22&hourly=precipitation&past_days=7&forecast_days=1&timezone=Asia%2FKolkata&models=best_match'
export type Issue = {
  version: string
  f: Forecast
  g: number
  e: number
  gauge: number
  weights: number[]
  counts: number[]
  areas: { x: number[]; peak: number; p: number; base: number }[]
  exposed: number
}
export type Observation = {
  day: string
  area: number
  value: number
  stamp: number
  evidence?: Evidence
}
export type Log = {
  issues: Issue[]
  labels: Observation[]
  amendments?: Amendment[]
  proxies: { day: string; total: number; stamp: number }[]
}
export const empty = (): Log => ({ issues: [], labels: [], proxies: [] })
export function forecast(data: any, now: number) {
  if (Math.abs(data?.latitude - 12.98) > 0.16 || Math.abs(data?.longitude - 80.22) > 0.16) throw Error('Outside pilot')
  return weather(data, now)
}
const dot = (w: number[], x: number[]) => sum(x.map((v, i) => w[i] * v))
const probability = (w: number[], x: number[]) => 1 / (1 + Math.exp(-dot(w, x)))
const base = [-2.2, 2.3, 0.8, 0.35, 0.3, 0]
// A correction can inform later forecasts without changing earlier issues or their weights.
export function effectiveLabels(log: Log, asOf = Infinity): Observation[] {
  const records = new Map(log.labels.filter((l) => l.stamp < asOf).map((l) => [recordKey(l), l]))
  for (const a of log.amendments ?? []) {
    if (a.stamp >= asOf) continue
    const key = recordKey(a)
    if (a.value === null) records.delete(key)
    else
      records.set(key, {
        day: a.day,
        area: a.area,
        value: a.value,
        stamp: a.stamp,
        evidence: a.evidence,
      })
  }
  return [...records.values()]
}
// Exclusive cutoff. A withdrawn or superseded ID stays reserved in the audit trail.
export function evidenceCounts(log: Log, before = Infinity) {
  const ids = new Map<string, number>()
  for (const entry of [...log.labels, ...(log.amendments ?? [])]) {
    if (entry.stamp >= before || !entry.evidence) continue
    const id = entry.evidence.ref.toUpperCase()
    ids.set(id, (ids.get(id) ?? 0) + 1)
  }
  return ids
}

// Keep the original log intact, including legacy and ambiguous records.
export function eligibleLabels(log: Log, before = Infinity) {
  const ids = evidenceCounts(log, before)
  const issues = new Map(log.issues.map((i) => [i.f.day, i]))
  return effectiveLabels(log, before).filter((l) => {
    const source = issues.get(l.day)
    return source && source.f.stamp < l.stamp && l.day < localDay(l.stamp) &&
      validEvidence(l.evidence, l.area) && ids.get(l.evidence.ref.toUpperCase()) === 1
  })
}

export function learn(log: Log, now: number) {
  const w = [...base],
    counts = [0, 0]
  const order = eligibleLabels(log, now)
    .filter((l) => l.area >= 0)
    .sort((a, b) => a.stamp - b.stamp || a.area - b.area)
  for (const l of order) {
    const a = log.issues.find((i) => i.f.day === l.day)?.areas[l.area]
    if (!a) continue
    const error = l.value - probability(w, a.x)
    const step = 0.16 / Math.sqrt(1 + sum(counts) / 20)
    w.forEach((_, j) => (w[j] = clamp(w[j] + step * (error * a.x[j] - 0.01 * (w[j] - base[j])), -5, 5)))
    counts[l.value]++
  }
  return { w, counts }
}
export function gauge(f: Forecast) {
  const first = f.gfs.slice(48, 72),
    second = f.ecmwf.slice(48, 72),
    g = sum(first),
    e = sum(second)
  const z = [g, e, Math.max(...first), Math.max(...second), Math.abs(g - e)].map(Math.log1p)
  const m = weights.rain.model
  return {
    g: round(g),
    e: round(e),
    gauge: probability([m.intercept, ...m.weights], [1, ...z]),
  }
}
export function channel(a: number, b: number, c: number) {
  return Math.max(0, dot(weights.channel.model.weights, [c, c - b, c - a]))
}
export function issue(log: Log, f: Forecast): Issue {
  if (log.issues.some((i) => i.f.day === f.day) || localDay(f.stamp + dayMs) !== f.day || f.imported)
    throw Error('Duplicate or invalid forecast')
  const sim = run(forecastSetup(f)),
    slots = sim.timing.slice(1, 25)
  const { w, counts } = learn(log, f.stamp),
    rain = gauge(f)
  const peak = cellZones.map((_, j) => Math.max(...slots.map((t) => t.pressure[j])))
  return {
    version,
    f,
    ...rain,
    weights: w,
    counts,
    exposed: Math.round(Math.max(...slots.map((t) => t.people))),
    areas: areas.map((a, i) => {
      const cells = cellZones.map((v, k) => (v === i && !survey.wet[k] ? k : -1)).filter((k) => k >= 0)
      const h = peak[grid(a.pt)]
      const x = [
        1,
        Math.min(1.5, h / 50),
        cells.filter((k) => peak[k] >= 30).length / cells.length,
        Math.min(1, sum(sim.rain.slice(0, 24)) / 100),
        Math.min(1, sim.prior / 100),
        Math.min(1, Math.abs(rain.g - rain.e) / 50),
      ]
      return {
        x,
        peak: round(h),
        p: probability(w, x),
        base: probability(base, x),
      }
    }),
  }
}
// Only a confirmed full-day field outcome (0 dry, 1 wet) or station total (-1) is accepted.
export function verify(log: Log, body: any, now: number): Log {
  const { day, area, value, confirmed, evidence, action, reason } = body || {}
  const correcting = action === 'amend'
  if (
    typeof day !== 'string' ||
    day >= localDay(now) ||
    !log.issues.some((i) => i.f.day === day) ||
    !Number.isInteger(area) ||
    area < -1 ||
    area >= areas.length ||
    confirmed !== true ||
    !validEvidence(evidence, area) ||
    (action !== undefined && !correcting) ||
    (!(correcting && value === null) &&
      (!Number.isFinite(value) || (area === -1 ? value < 0 || value > 1500 : value !== 0 && value !== 1)))
  )
    throw Error('Enter a verified result for a completed day with a saved forecast.')
  if (evidenceCounts(log).has(evidence.ref.toUpperCase()))
    throw Error('Use a new evidence ID. This ID already appears in the book.')
  const original = log.labels.find((x) => x.day === day && x.area === area)
  if (correcting) {
    const history = (log.amendments ?? []).filter((a) => a.day === day && a.area === area)
    if (
      !original ||
      !validReason(reason) ||
      now <= (history.at(-1)?.stamp ?? original.stamp)
    )
      throw Error('Amend an existing result with a new evidence ID, reason and later timestamp.')
    return {
      ...log,
      amendments: [...(log.amendments ?? []), { day, area, value, stamp: now, evidence, reason }],
    }
  }
  if (original) throw Error('A result is already recorded.')
  return {
    ...log,
    labels: [...log.labels, { day, area, value, stamp: now, evidence }],
  }
}
export function compare(log: Log, data: any, now: number): Log {
  if (
    !Number.isFinite(data?.latitude) ||
    !Number.isFinite(data?.longitude) ||
    Math.abs(data.latitude - 12.98) > 0.16 ||
    Math.abs(data.longitude - 80.22) > 0.16 ||
    data.utc_offset_seconds !== 19800 ||
    data.hourly_units?.precipitation !== 'mm' ||
    !Array.isArray(data.hourly?.time) ||
    !Array.isArray(data.hourly?.precipitation)
  )
    throw Error('Incomplete comparison')
  const proxies = [...log.proxies]
  for (const { f } of log.issues) {
    if (f.day >= localDay(now) || proxies.some((p) => p.day === f.day)) continue
    const k = data.hourly.time.indexOf(f.day + 'T00:00')
    if (k < 0) continue
    const v = data.hourly.precipitation.slice(k, k + 24)
    if (
      v.length === 24 &&
      v.every(
        (mm: number, i: number) =>
          Number.isFinite(mm) &&
          mm >= 0 &&
          mm <= 500 &&
          data.hourly.time[k + i] === f.day + 'T' + String(i).padStart(2, '0') + ':00',
      )
    )
      proxies.push({ day: f.day, total: round(sum(v)), stamp: now })
  }
  return { ...log, proxies }
}
export function scores(log: Log, before = Infinity) {
  const mse = (x: number[]) => (x.length ? sum(x) / x.length : null)
  const wet: number[] = [],
    fixed: number[] = [],
    rain: number[] = []
  for (const l of eligibleLabels(log, before)) {
    const i = log.issues.find((i) => i.f.day === l.day)!
    if (l.area === -1) rain.push((i.gauge - Number(l.value >= 5)) ** 2)
    else {
      wet.push((i.areas[l.area].p - l.value) ** 2)
      fixed.push((i.areas[l.area].base - l.value) ** 2)
    }
  }
  return {
    n: wet.length,
    nRain: rain.length,
    wet: mse(wet),
    fixed: mse(fixed),
    rain: mse(rain),
  }
}
