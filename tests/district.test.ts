import { test, expect } from 'vitest'
import { weather, initial, pack, unpack, sum, rainfall, localDay } from '../src/district/weather'
import {
  simulate,
  edges,
  grid,
  points,
  roads,
  center,
  buildings,
  totalPop,
  origins,
  presets,
} from '../src/district/plan'
import { water } from '../src/district/hazard'
import { briefing, timing } from '../src/district/brief'
import { WARNING } from '../src/engine'
const testPlan = (p: Partial<ReturnType<typeof initial>>) => simulate({ ...initial(), ...p })
test('mesh and indexing agree with the extract', () => {
  expect([points.length, roads.length, edges.length, buildings.length, totalPop]).toEqual([
    3299, 815, 3594, 1397, 64238,
  ])
  expect(water.filter(Boolean)).toHaveLength(468)
  expect(water.every((_, k) => grid(center(k)) === k)).toBe(true)
  expect(edges.every((e) => e.cells.length > 0 && e.metres > 0 && points[e.u] && points[e.v])).toBe(true)
  expect(new Set([...origins, ...presets]).size).toBe(12)
})
test('empty run retains the independent welfare layer', () => {
  const r = testPlan({ previous: 0, mm: 0, hour: 48 })
  expect([r.exposure, r.short, r.blocked, r.h.last, r.meals, r.buildings]).toEqual([0, 0, 0, -1, 0, 0])
  expect(r.h.checks.size).toBe(700)
})
test('input storm scales only future hours', () => {
  const v = rainfall({ ...initial(), previous: 48, mm: 236, scale: 125, duration: 4 })
  expect(sum(v.slice(0, 48))).toBe(48)
  expect(sum(v.slice(48))).toBe(295)
  expect(v.slice(52).every((x) => x === 0)).toBe(true)
})
test('per-area coverage and constrained trips reconcile', () => {
  const s = {
    ...initial(),
    mm: 261,
    previous: 51,
    duration: 14,
    hour: 16,
    capacity: [224, 396, 333, 198],
    limit: 17,
  }
  const r = simulate(s)
  expect(r.plan.served).toBeGreaterThan(0)
  for (const v of r.variants) {
    v.plan.assigned.forEach((arr, i) => {
      expect(sum(arr) + v.plan.unmet[i]).toBe(r.groups[i].requested)
      arr.forEach((n, j) => {
        if (n) {
          const t = v.routes[i][j]
          expect(t.path[0]).toBe(origins[i])
          expect(t.path.at(-1)).toBe(r.sites[j])
          expect(t.sec).toBeLessThanOrEqual(60 * s.limit)
          expect(t.ids.every((k) => !r.status[k].blocked)).toBe(true)
          expect(sum(t.ids.map((k) => v.adjusted[k]))).toBe(t.sec)
        }
      })
    })
    expect(v.plan.used.every((q, j) => q <= r.available[j])).toBe(true)
    expect(sum(v.plan.used) + sum(v.plan.unmet)).toBe(r.demand)
  }
})
test('overrides survive a low exposure with no fleet', () => {
  const s = {
    ...initial(),
    mm: 8,
    previous: 2,
    hour: 6,
    manual: [100, 0, 0, 0, 233, 0, 0, 0],
    shelter: 100,
    vehicles: 0,
    assist: 10,
    days: 3,
    water: 5,
    meals: 2,
  }
  const r = simulate(s)
  expect([r.people, r.assist, r.demand, r.meals, r.water]).toEqual([333, 33, 333, 1998, 4995])
  expect(timing(r, s)).toBe('No vehicles available')
  expect(briefing(s, r)).toContain(WARNING)
})
test('a field report at the gate takes the hub and incident street out', () => {
  const id = grid(points[presets[0]])
  const r = testPlan({ mm: 26, duration: 5, hour: 4, reports: [id] })
  expect(r.available[0]).toBe(0)
  expect(r.plan.used[0]).toBe(0)
  const incident = r.status.filter((_, k) => edges[k].cells.includes(id))
  expect(incident.length).toBeGreaterThan(0)
  expect(incident.every((x) => x.blocked)).toBe(true)
})
test('all centres closed leaves the whole request count unmatched', () => {
  const r = testPlan({ mm: 174, previous: 60, hour: 22, capacity: [0, 0, 0, 0] })
  expect(r.short).toBeGreaterThan(0)
  expect(r.short).toBe(r.demand)
  expect(r.tripsNeeded).toBe(0)
})
test('zero path across the graph cannot be treated as free travel', () => {
  const r = testPlan({
    mm: 123,
    previous: 19,
    hour: 11,
    closed: roads.map((_, i) => i),
    manual: [2, 31, 42, 2, 0, 1, 5, 18],
  })
  expect(r.plan.served).toBe(0)
  expect(r.blocked).toBe(edges.length)
  expect(r.traffic.noPath).toBe(r.traffic.work + r.traffic.school)
})
test('high-cell exclusion applies to the full route graph', () => {
  const r = testPlan({ mm: 375, hour: 9, duration: 10, strict: true })
  expect(r.blocked).toBeGreaterThan(0)
  expect(r.status.every((x) => x.level < 2 || x.blocked)).toBe(true)
})
test('less assumed commute demand is reflected by road load', () => {
  const r = testPlan({ mm: 146, duration: 18, previous: 22, school: 1200, work: 3900, policy: 3 })
  expect(r.traffic.over).toBeLessThan(r.variants[0].over)
  expect(r.traffic.volume.every((v, k) => v <= r.variants[0].volume[k])).toBe(true)
})
test('edited site and anonymous reports round-trip, reject malformed plans', () => {
  const s = { ...initial(), mm: 117, closed: [32], sites: [2, 23, 31, 41], reports: [43, 50], slowed: [8] }
  const parse = (str: string) => unpack(str, points.length, roads.length)
  expect(parse(pack(s))).toEqual(s)
  for (const p of [
    { sites: [0, 1, 2, 2] },
    { hour: 49 },
    { work: -1 },
    { reports: [3968] },
    { closed: [815] },
    { capacity: [1, 2] },
    { policy: 5 },
    { staff: 200 },
    { source: 'forecast' },
  ])
    expect(() => parse(pack({ ...s, ...p } as any))).toThrow()
  expect(() => parse(' '.repeat(120001))).toThrow()
})
test('forecast at IST midnight accepts two series and marks a saved copy', () => {
  const now = Date.parse('2026-08-30T18:35Z')
  expect(localDay(now)).toBe('2026-08-31')
  const time = Array.from({ length: 96 }, (_, i) =>
    new Date(Date.parse('2026-08-30T00:00Z') + i * 3600000).toISOString().slice(0, 16),
  )
  const data = {
    utc_offset_seconds: 19800,
    longitude: 80.22,
    latitude: 12.9,
    hourly_units: { precipitation_gfs_global: 'mm', precipitation_ecmwf_ifs025: 'mm' },
    hourly: {
      time,
      precipitation_gfs_global: Array(96).fill(4),
      precipitation_ecmwf_ifs025: Array(96).fill(2),
    },
  }
  const q = { ...initial(), source: 'forecast' as const, feed: weather(data, now) }
  expect(sum(rainfall(q).slice(48, 72))).toBe(72)
  expect(unpack(pack(q), points.length, roads.length).feed?.imported).toBe(true)
  expect(() => weather(data, now + 86400000)).toThrow()
  expect(() => weather({ ...data, longitude: 82 }, now)).toThrow()
  expect(() => weather({ ...data, hourly_units: {} }, now)).toThrow()
  data.hourly.precipitation_gfs_global[72] = null
  expect(() => weather(data, now)).toThrow()
})
