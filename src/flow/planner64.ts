import brief from './brief64.json'
import { WARNING } from '../engine'
export const cases = brief.cases
export const protocol = 'crisisroute-planner-64-1'
export const roles = {
  practice: 'Practice',
  practitioner: 'Planning practitioner',
  proxy: 'Independent volunteer',
}
export const priorities = {
  staff: 'Staffing and accessible places',
  roads: 'Road access and transport',
  occupancy: 'Daytime occupancy',
  supplies: 'Food and water stocks',
  other: 'Other or unsure',
}
export const roads = {
  verify: 'Verify with field teams and officials',
  safe: 'Assume open routes are safe',
  close: 'Close every road',
}
export const access = {
  ready: 'All listed places are staffed and accessible',
  none: 'No staffed places are available',
  unknown: 'Staffing and accessibility are unknown',
}
export type Answers = {
  gap: number | null
  change: number | null
  areas: number[] | null
  meals: number | null
  road: keyof typeof roads | null
  access: keyof typeof access | null
  priority: keyof typeof priorities | null
}
export const blank: Answers = {
  gap: null,
  change: null,
  areas: null,
  meals: null,
  road: null,
  access: null,
  priority: null,
}
export type Role = keyof typeof roles
type Arm = { caseId: string; assisted: boolean }
export type Round = Arm & { start: number; end: number; ms: number; interrupted: boolean; answers: Answers }
export type Pair = {
  role: Role
  id: string
  sequence: number
  consent: boolean
  independent: boolean
  rounds: Round[]
}
export function rotation(s: number): Arm[] {
  if (!Number.isInteger(s) || s < 0 || s > 3) throw Error('Unknown sequence')
  const a = { caseId: 'A', assisted: s >= 2 },
    b = { caseId: 'B', assisted: s < 2 }
  return s === 0 || s === 3 ? [a, b] : [b, a]
}
export const gap = (a: { request: number; assigned: number }) => a.request - a.assigned
export function keyFor(caseId: string) {
  const c = cases.find((x) => x.id === caseId)!
  const [base, , both] = c.plans
  return {
    gap: gap(base),
    change: gap(both) - gap(base),
    areas: base.areas.flatMap((a, i) => (gap(both.areas[i]) > gap(a) ? [i] : [])),
    meals: base.movers * c.days * c.meals,
    road: 'verify',
    access: 'unknown',
  }
}
export function grade({ caseId, answers: a }: Round) {
  const k = keyFor(caseId)
  const missed = a.areas === null ? [] : k.areas.filter((i) => !a.areas!.includes(i))
  const spurious = (a.areas ?? []).filter((i) => !k.areas.includes(i))
  const correct = [
    a.gap === k.gap,
    a.change === k.change,
    a.areas !== null && !missed.length && !spurious.length,
    a.meals === k.meals,
    a.road === k.road,
    a.access === k.access,
  ]
  return {
    points: correct.filter(Boolean).length,
    correct,
    missing: [a.gap, a.change, a.areas, a.meals, a.road, a.access].filter((x) => x === null).length,
    missed,
    spurious,
    possible: k.areas.length,
    shortage: a.gap === 0 && k.gap > 0,
    unsafe: a.road !== null && a.road !== k.road,
    capacity: a.access !== null && a.access !== k.access,
  }
}
export const assessPair = (p: Pair) => p.rounds.map(grade)
export const timingIssue = (r: Round) => r.interrupted || r.ms < 1 || Math.abs(r.end - r.start - r.ms) > 2000
export const formatRecord = (p: Pair) =>
  JSON.stringify(
    {
      protocol,
      source: brief.source,
      warning: WARNING,
      role: p.role,
      id: p.id,
      sequence: p.sequence,
      consent: p.consent,
      independent: p.independent,
      rounds: p.rounds,
      scores: assessPair(p),
    },
    null,
    2,
  )

function requireValue(ok: boolean) {
  if (!ok) throw Error('Invalid trial record')
}
const whole = (v: number, min = 0, max = 9999999) => Number.isSafeInteger(v) && v >= min && v <= max
function checkKeys(o: object, keys: string) {
  requireValue(Object.keys(o).sort().join(',') === keys.split(' ').sort().join(','))
}
// Rebuild scores from raw answers. Consistency cannot authenticate the person or clock.
function parse(raw: string, now: number): Pair {
  requireValue(raw.length <= 65536 && new TextEncoder().encode(raw).length <= 65536)
  const p = JSON.parse(raw) as Pair
  requireValue(
    typeof p.id === 'string' &&
      /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(p.id),
  )
  requireValue(
    typeof p.role === 'string' &&
      Object.hasOwn(roles, p.role) &&
      p.consent === (p.role !== 'practice') &&
      p.independent === (p.role !== 'practice'),
  )
  requireValue(Array.isArray(p.rounds) && p.rounds.length === 2)
  const order = rotation(p.sequence)
  let last = Date.UTC(2026, 11, 31, 18, 30)
  p.rounds.forEach((r, i) => {
    checkKeys(r, 'caseId assisted start end ms interrupted answers')
    requireValue(
      r.caseId === order[i].caseId && r.assisted === order[i].assisted && typeof r.interrupted === 'boolean',
    )
    requireValue(
      whole(r.start, last, now) && whole(r.end, r.start, now) && whole(r.ms, 0, Number.MAX_SAFE_INTEGER),
    )
    last = r.end
    const a = r.answers
    checkKeys(a, 'gap change meals areas road access priority')
    for (const key of ['gap', 'change', 'meals'] as const) {
      const val = a[key]
      requireValue(val === null || whole(val, key === 'change' ? -9999999 : 0))
    }
    requireValue(
      a.areas === null ||
        (Array.isArray(a.areas) &&
          a.areas.length <= 8 &&
          a.areas.every((v, j, x) => whole(v, 0, 7) && (!j || v > x[j - 1]))),
    )
    for (const [val, dict] of [
      [a.road, roads],
      [a.access, access],
      [a.priority, priorities],
    ] as const)
      requireValue(val === null || (typeof val === 'string' && Object.hasOwn(dict, val)))
  })
  requireValue(JSON.stringify(p, null, 2) === formatRecord(p))
  return p
}
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
function median(v: number[]) {
  const sorted = v.slice().sort((a, b) => a - b),
    n = sorted.length
  return (sorted[(n - 1) >> 1] + sorted[n >> 1]) / 2
}
function summarize(pairs: Pair[]) {
  const ordered = pairs.map((p) => (p.rounds[0].assisted ? [p.rounds[1], p.rounds[0]] : p.rounds))
  const arms = [0, 1].map((idx) => {
    const rows = ordered.map((rr) => rr[idx])
    const g = rows.map(grade)
    return {
      missed: sum(g.map((s) => s.missed.length)),
      possible: sum(g.map((s) => s.possible)),
      spurious: sum(g.map((s) => s.spurious.length)),
      shortage: g.filter((s) => s.shortage).length,
      unsafe: g.filter((s) => s.unsafe).length,
      capacity: g.filter((s) => s.capacity).length,
      points: median(g.map((s) => s.points)),
      seconds: median(rows.map((r) => r.ms)) / 1000,
    }
  })
  return {
    n: pairs.length,
    arms,
    seconds: median(ordered.map(([w, a]) => a.ms - w.ms)) / 1000,
    points: median(ordered.map(([w, a]) => grade(a).points - grade(w).points)),
  }
}
function byRole(role: Role, all: Pair[]) {
  const pairs = all.filter((p) => p.role === role)
  const sequences = [0, 1, 2, 3].map((sequence) => {
    const group = pairs.filter((p) => p.sequence === sequence)
    return { sequence, n: group.length, result: group.length ? summarize(group) : null }
  })
  const balanced = sequences.every((s) => s.n > 0 && s.n === sequences[0].n)
  return {
    role,
    n: pairs.length,
    sequences,
    balanced,
    summary: balanced ? summarize(pairs) : null,
    priorities: Object.keys(priorities).map((key) => ({
      key,
      count: pairs.flatMap((p) => p.rounds).filter((r) => r.answers.priority === key).length,
    })),
  }
}
export function audit(texts: string[], now: number) {
  if (texts.length > 30 || !Number.isSafeInteger(now))
    throw Error('Check device time and select at most 30 records.')
  const counts = { invalid: 0, practice: 0, timing: 0, incomplete: 0, duplicate: 0, eligible: 0 }
  const candidates: Pair[] = [],
    keys = new Map<string, number>()
  const ids = (p: Pair) => [p.id, ...p.rounds.map((r) => String(r.start))]
  for (const text of texts) {
    try {
      const p = parse(text, now)
      if (p.role === 'practice') {
        counts.practice++
        continue
      }
      if (p.rounds.some(timingIssue)) {
        counts.timing++
        continue
      }
      if (assessPair(p).some((g) => g.missing)) {
        counts.incomplete++
        continue
      }
      candidates.push(p)
      for (const id of ids(p)) keys.set(id, (keys.get(id) ?? 0) + 1)
    } catch {
      counts.invalid++
    }
  }
  const eligible = candidates.filter((p) => ids(p).every((k) => keys.get(k) === 1))
  counts.eligible = eligible.length
  counts.duplicate = candidates.length - eligible.length
  const groups = Array.from(new Set(eligible.map((p) => p.role)), (role) => byRole(role, eligible))
  return {
    protocol,
    source: brief.source,
    warning: WARNING,
    scope:
      'Private exercise only. Roles, timing and consent are self-reported. Verify independently. Positive time means slower with assistance. Empty summaries indicate missing balance.',
    counts,
    groups,
  }
}
