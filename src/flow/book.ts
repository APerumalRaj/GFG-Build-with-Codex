import type { Log, Observation } from './learn'
import { areas, version } from './core'
import { localDay, round, sum } from '../district/weather'

export type Evidence = { kind: 'field' | 'official' | 'gauge'; ref: string }
export function validEvidence(e: unknown, area: number): e is Evidence {
  if (!e || typeof e !== 'object') return false
  const v = e as Evidence
  return (
    (area === -1 ? v.kind === 'gauge' : ['field', 'official'].includes(v.kind)) &&
    typeof v.ref === 'string' &&
    /^[A-Za-z0-9][A-Za-z0-9_-]{2,47}$/.test(v.ref)
  )
}
export const amendmentReasons = ['incorrect-value', 'wrong-target', 'insufficient-evidence'] as const
export type AmendmentReason = (typeof amendmentReasons)[number]
export type Amendment = Omit<Observation, 'value' | 'evidence'> & {
  value: number | null
  evidence: Evidence
  reason: AmendmentReason
}
export function validReason(v: unknown): v is AmendmentReason {
  return amendmentReasons.some((r) => r === v)
}
export const recordKey = (r: { day: string; area: number }) => r.day + '/' + r.area
const finite = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const stamp = (v: unknown): v is number => finite(v, 1, 4102444800000) && Number.isSafeInteger(v)
const series = (v: unknown, n: number, min: number, max: number): v is number[] =>
  Array.isArray(v) && v.length === n && v.every((x) => finite(x, min, max))
const validDay = (v: unknown): v is string =>
  typeof v === 'string' &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v + 'T00:00Z')) &&
  new Date(v + 'T00:00Z').toISOString().slice(0, 10) === v
const unique = (keys: string[]) => new Set(keys).size === keys.length
// Returns the original records. No repair, coercion, backfill or silent loss of history.
export function readBook(raw: unknown): Log {
  const bad = () => {
    throw Error('Forecast book failed integrity checks. Existing records preserved.')
  }
  if (!raw || typeof raw !== 'object') return bad()
  const v = raw as Log
  if (!Array.isArray(v.issues) || !Array.isArray(v.labels) || !Array.isArray(v.proxies)) return bad()
  const dates = new Set<string>()
  for (const i of v.issues) {
    if (
      !i ||
      i.version !== version ||
      !i.f ||
      !stamp(i.f.stamp) ||
      !validDay(i.f.day) ||
      i.f.imported !== false ||
      localDay(i.f.stamp + 86400000) !== i.f.day ||
      dates.has(i.f.day) ||
      !series(i.f.gfs, 96, 0, 500) ||
      !series(i.f.ecmwf, 96, 0, 500) ||
      i.g !== round(sum(i.f.gfs.slice(48, 72))) ||
      i.e !== round(sum(i.f.ecmwf.slice(48, 72))) ||
      !finite(i.gauge, 0, 1) ||
      !series(i.weights, 6, -5, 5) ||
      !series(i.counts, 2, 0, Number.MAX_SAFE_INTEGER) ||
      !i.counts.every(Number.isSafeInteger) ||
      !finite(i.exposed, 0, 1e8) ||
      !Array.isArray(i.areas) ||
      i.areas.length !== areas.length ||
      !i.areas.every(
        (a) => a && series(a.x, 6, 0, 1.5) && finite(a.peak, 0, 1e9) && finite(a.p, 0, 1) && finite(a.base, 0, 1),
      )
    )
      return bad()
    dates.add(i.f.day)
  }
  const mature = (r: { day: string; stamp: number }) =>
    r && validDay(r.day) && dates.has(r.day) && stamp(r.stamp) && r.day < localDay(r.stamp)
  if (
    !v.labels.every(
      (l: Observation) =>
        mature(l) &&
        Number.isInteger(l.area) &&
        l.area >= -1 &&
        l.area < areas.length &&
        (l.area === -1 ? finite(l.value, 0, 1500) : l.value === 0 || l.value === 1) &&
        (l.evidence === undefined || validEvidence(l.evidence, l.area)),
    ) ||
    !unique(v.labels.map((l) => l.day + '/' + l.area))
  )
    return bad()
  if (!v.proxies.every((p) => mature(p) && finite(p.total, 0, 12000)) || !unique(v.proxies.map((p) => p.day)))
    return bad()
  if (v.amendments !== undefined) {
    if (!Array.isArray(v.amendments)) return bad()
    const latest = new Map(v.labels.map((l) => [recordKey(l), l.stamp]))
    const seen = new Set(v.labels.filter((l) => l.evidence).map((l) => recordKey(l) + '/' + l.evidence!.ref))
    for (const a of v.amendments) {
      if (
        !mature(a) ||
        !Number.isInteger(a.area) ||
        !validEvidence(a.evidence, a.area) ||
        !validReason(a.reason) ||
        (a.value !== null && (a.area === -1 ? !finite(a.value, 0, 1500) : a.value !== 0 && a.value !== 1))
      )
        return bad()
      const key = recordKey(a)
      const ref = key + '/' + a.evidence.ref
      if (!latest.has(key) || a.stamp <= latest.get(key)! || seen.has(ref)) return bad()
      latest.set(key, a.stamp)
      seen.add(ref)
    }
  }
  return v
}
