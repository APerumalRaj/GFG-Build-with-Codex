import { test, expect } from 'vitest'
import {
  initial,
  selectSource,
  readWeather,
  parse,
  snapshot,
  geo,
  areas,
  origins,
  roads,
  points,
  buildings,
  rainfall,
  sumMM,
  sum,
  coords,
  inBounds,
  toXY,
  grid,
} from '../src/pilot/model'
import { run, screen, edges, allocate } from '../src/pilot/analysis'
import { alternatives, brief } from '../src/pilot/brief'
import { WARNING } from '../src/engine'

test('extract counts, valid geometry and coordinate roundtrip', () => {
  expect([buildings.length, edges.length, roads.length, points.length]).toEqual([8214, 4170, 1247, 3770])
  expect(sum(buildings.map((v) => v[0]))).toBe(56)
  expect(points.every(inBounds)).toBe(true)
  expect(
    edges.every((e) => e.cells.length && e.u !== e.v && e.cells.every((i) => i >= 0 && i < geo.nx * geo.ny)),
  ).toBe(true)
  expect(new Set(origins).size).toBe(8)
  expect(coords(toXY(12.978, 80.221))).toBe('12.97800, 80.22100')
  expect(inBounds(toXY(13.08, 80.2))).toBe(false)
})
test('replays and dry counterfactual remain reproducible', () => {
  const s = initial()
  expect(sumMM(rainfall(s))).toBe(208.4)
  expect(sumMM(rainfall(selectSource(s, 'dec15')))).toBe(57.9)
  const a = run(s)
  expect([
    a.flood.exposed,
    a.flood.homes,
    a.blocked,
    a.plan.served,
    a.base.served,
    a.shortfall,
    a.tripsNeeded,
  ]).toEqual([2435, 18, 487, 660, 990, 340, 31])
  expect(a.priority.slice(0, 2).map((g) => g.name)).toEqual(['Vijaynagar', 'VGP Selva Nagar'])
  const dry = run({ ...s, hour: 0 })
  expect([dry.flood.exposed, dry.blocked, dry.plan.served]).toEqual([0, 0, 990])
  expect(run({ ...s, hour: 12 }).plan.served).toBe(790)
  expect(alternatives(s, a).every((c) => c.gain === 0)).toBe(true)
  expect(sum(a.flood.byArea.map((v) => v.atRisk))).toBe(a.flood.exposed)
})
test('hourly water balance, intensity, historic factor and drainage sensitivity', () => {
  const s = selectSource(initial(), 'manual')
  const a = screen(s)
  expect(sum(a.store) + a.removed).toBeCloseTo(a.input, 5)
  expect(a.input).toBeCloseTo(120 * 0.82 * 1980)
  const short = screen({ ...s, hour: 3, duration: 3 }),
    long = screen({ ...s, hour: 24, duration: 24 })
  expect(short.exposed).toBeGreaterThan(long.exposed)
  expect(screen({ ...s, amount: 0 }).exposed).toBe(0)
  const damp = screen({ ...s, drain: 9 }),
    dry = screen({ ...s, drain: 0 }),
    without = screen({ ...s, history: false })
  expect(a.levels.every((v, i) => damp.levels[i] <= v && dry.levels[i] >= v && without.levels[i] <= v)).toBe(
    true,
  )
  expect(without.exposed).toBeLessThan(a.exposed)
})
// Independent shortest paths using repeated edge relaxation. Recompute the permitted
// transitions from the raw way directions and compare every origin and destination.
test('32 pairs per scenario agree with an independent shortest-path check', () => {
  for (const s of [
    initial(),
    { ...initial(), hour: 0 },
    { ...initial(), traffic: 2, closed: [0, 1, 5], slow: [15], exclusions: [455, 800] },
  ]) {
    const a = run(s)
    for (const [i, start] of origins.entries()) {
      const d = points.map(() => Infinity)
      d[start] = 0
      for (let n = 0; n < points.length; n++) {
        let update = false
        for (const [id, e] of edges.entries()) {
          const w = a.status[id].cost
          if (d[e.u] + w < d[e.v]) {
            d[e.v] = d[e.u] + w
            update = true
          }
          if (!roads[e.road][2] && d[e.v] + w < d[e.u]) {
            d[e.u] = d[e.v] + w
            update = true
          }
        }
        if (!update) break
      }
      for (const [j, target] of s.sites.entries()) {
        const t = a.trips[i][j]
        expect(t.sec).toBe(d[target])
        if (!Number.isFinite(t.sec)) {
          expect(t.path).toEqual([])
          continue
        }
        expect(t.path[0]).toBe(start)
        expect(t.path.at(-1)).toBe(target)
        expect(sum(t.ids.map((k) => a.status[k].cost))).toBe(t.sec)
        expect(
          t.ids.every((id, k) => {
            const e = edges[id],
              u = t.path[k],
              v = t.path[k + 1]
            return (
              !a.status[id].blocked &&
              ((e.u === u && e.v === v) || (!roads[e.road][2] && e.u === v && e.v === u))
            )
          }),
        ).toBe(true)
      }
    }
  }
})
test('minimum person-time after maximum coverage agrees with exhaustive small cases', () => {
  for (let seed = 1; seed <= 300; seed++) {
    let z = seed
    const rand = (n: number) => {
      z = (Math.imul(1664525, z) + 1013904223) >>> 0
      return Math.floor((z / 4294967296) * n)
    }
    const demand = [rand(3), rand(3), rand(3)],
      seats = [rand(4), rand(4), rand(4)]
    const costs = demand.map(() => seats.map(() => (rand(4) === 0 ? Infinity : rand(10))))
    const people = demand.flatMap((v, i) => Array<number>(v).fill(i))
    let top = -1,
      min = Infinity
    function check(k: number, n: number, c: number) {
      if (k === people.length) {
        if (n > top || (n === top && c < min)) {
          top = n
          min = c
        }
        return
      }
      check(k + 1, n, c)
      for (let j = 0; j < 3; j++)
        if (seats[j] && isFinite(costs[people[k]][j])) {
          seats[j]--
          check(k + 1, n + 1, c + costs[people[k]][j])
          seats[j]++
        }
    }
    check(0, 0, 0)
    const plan = allocate(demand, seats, costs)
    expect([plan.served, plan.personSeconds], 'seed ' + seed).toEqual([top, min])
  }
})
test('road, site and cell exclusions and additional delays take effect', () => {
  const s = { ...initial(), hour: 0 },
    a = run(s)
  const trip = a.trips[0][0],
    id = trip.ids[Math.floor(trip.ids.length / 2)],
    road = edges[id].road
  const b = run({ ...s, closed: [road] })
  expect(b.trips[0][0].ids.includes(id)).toBe(false)
  expect(b.status[id].blocked).toBe(true)
  expect(run({ ...s, slow: [road] }).trips[0][0].sec).toBeGreaterThanOrEqual(trip.sec)
  expect(run({ ...s, exclusions: [grid(points[s.sites[0]])] }).available[0]).toBe(0)
  expect(run({ ...s, active: s.active.map(() => false) }).plan.served).toBe(0)
  expect(run({ ...s, demand: areas.map(() => 0) }).shortfall).toBe(0)
})
test('30 varied rain and road plans conserve all people and seats', () => {
  for (let i = 0; i < 30; i++) {
    const s = {
      ...initial(),
      hour: i % 25,
      drain: i % 10,
      traffic: [1, 1.5, 2, 3][i % 4],
      limit: i + 1,
      closed: [i],
      capacity: [10 * i, 40, 200, 0],
    }
    const a = run(s)
    expect(a.plan.served).toBeLessThanOrEqual(a.base.served)
    expect(a.groups.every((g, k) => g.unmet >= 0 && sum(a.plan.assigned[k]) + g.unmet === s.demand[k])).toBe(
      true,
    )
    expect(a.plan.used.every((n, j) => n <= a.available[j])).toBe(true)
    expect(
      a.plan.assigned.every((row, k) => row.every((n, j) => n === 0 || a.trips[k][j].sec <= 60 * s.limit)),
    ).toBe(true)
    expect(a.onEdge.every((n, id) => !n || !a.status[id].blocked)).toBe(true)
  }
})
test('weather accepts 24 complete local hours, rejects future, stale, gaps and nulls', () => {
  const time = Array.from({ length: 25 }, (_, i) =>
    new Date(Date.UTC(2026, 11, 24, i)).toISOString().slice(0, 16),
  )
  const d = {
    latitude: 12.98,
    longitude: 80.22,
    hourly: { time, precipitation: time.map((_, i) => i) },
    utc_offset_seconds: 19800,
    hourly_units: { precipitation: 'mm' },
  }
  const now = Date.parse('2026-12-24T23:40:00+05:30')
  expect(readWeather(d, now).mm).toEqual(d.hourly.precipitation.slice(0, 24))
  for (const t of [now - 3600000, now + 86400000]) expect(() => readWeather(d, t)).toThrow()
  for (const bad of [
    { ...d, latitude: 18 },
    { ...d, hourly_units: { precipitation: 'cm' } },
    { ...d, hourly: { time, precipitation: time.map(() => null) } },
    { ...d, hourly: { ...d.hourly, time: time.map(() => time[23]) } },
  ])
    expect(() => readWeather(bad, now)).toThrow()
})
test('imports validate all settings, ignore claimed totals, and downgrade imported online provenance', () => {
  const s = initial(),
    raw = snapshot(s)
  const ob = JSON.parse(raw)
  expect(parse(raw)).toEqual(s)
  expect(parse(JSON.stringify({ ...ob, totals: 100000 }))).toEqual(s)
  for (const edit of [
    { mm: s.mm.map(() => 1) },
    { source: 'unknown' },
    { capacity: [0] },
    { sites: [0, 0, 0, 0] },
    { closed: [-1] },
    { hour: 25 },
    { active: [true] },
    { amount: -1 },
    { traffic: 0 },
  ]) {
    expect(() => parse(JSON.stringify({ ...ob, scenario: { ...s, ...edit } }))).toThrow()
  }
  expect(parse(snapshot({ ...s, source: 'weather' })).source).toBe('replay')
  for (const f of [raw, brief(s, run(s), 'test')]) {
    expect(f).toContain(WARNING)
    expect(f).not.toMatch(/NaN|undefined|Infinity/)
  }
})

test('2015 default misses the event, optional historical exclusion blocks all four practice sites', () => {
  const s = selectSource(initial(), 'dec15')
  const a = run(s),
    b = run({ ...s, avoidHistory: true })
  expect([a.flood.exposed, a.blocked, a.plan.served]).toEqual([0, 0, 990])
  expect([b.flood.exposed, b.blocked, b.plan.served]).toEqual([0, 3016, 0])
  expect(b.siteState).toEqual(Array(4).fill('Report buffer'))
  expect(parse(snapshot({ ...s, avoidHistory: true })).avoidHistory).toBe(true)
})
test('access in the 2023 replay changes the effect of increasing capacity', () => {
  const s = initial()
  for (const [hour, seats, extra] of [
    [7, 990, 10],
    [8, 790, 0],
    [14, 670, 50],
    [21, 670, 50],
    [22, 660, 0],
  ]) {
    const q = { ...s, hour }
    const x = run(q)
    expect(x.plan.served).toBe(seats)
    for (const j of [1, 3]) {
      const y = run({ ...q, capacity: s.capacity.map((v, i) => v + (i === j ? 50 : 0)) })
      expect(y.plan.served - x.plan.served).toBe(extra)
    }
  }
})
