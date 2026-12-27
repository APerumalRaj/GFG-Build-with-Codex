import { test, expect } from 'vitest'
import { points, roads, simulate, edges } from '../src/district/plan'
import { initial, pack, unpack, sum } from '../src/district/weather'
import { briefing } from '../src/district/brief'
import { WARNING } from '../src/engine'

// A deterministic synthetic stress set, entirely separate from historic event scoring.
for (let k = 1; k <= 24; k++) {
  test('district accounting, routes and saved state in synthetic configuration ' + k, () => {
    const seats = k * 3,
      workSeats = 1 + (k % 6),
      schoolSeats = k + 6
    const s = {
      ...initial(),
      hour: k * 2,
      scale: [75, 100, 150][k % 3],
      duration: k,
      previous: k * 6,
      mm: k * 25 + 7,
      vehicles: k % 6,
      capacity: [125 * k, 115 * k, 0, k * 11],
      assist: 27 + k,
      workSeats,
      schoolSeats,
      seats,
      limit: k,
      work: k * 221,
      school: k * 134,
      policy: k % 4,
      days: 1 + (k % 14),
      water: 1 + k,
      meals: 1 + (k % 6),
      manual: [k * 31, -1, k, -1, k * 10, -1, 1, 1004],
      reports: [k * 37, k * 106],
      closed: [k * 2, k * 15],
      slowed: [300 + k, 110 + k],
      strict: k % 2 === 0,
    }
    const saved = unpack(pack(s), points.length, roads.length)
    expect(saved).toEqual(s)
    const r = simulate(saved)
    expect(briefing(s, r)).toContain(WARNING)
    expect(r.meals).toBe(r.people * s.meals * s.days)
    expect(r.water).toBe(r.people * s.water * s.days)
    expect(r.assist).toBeLessThanOrEqual(r.relocated)
    expect(r.traffic.travellers).toBe(r.traffic.work * workSeats + r.traffic.school * schoolSeats)
    expect(r.tripsNeeded).toBeGreaterThanOrEqual(Math.ceil(r.plan.served / seats))
    expect(r.short + sum(r.plan.used)).toBe(r.demand)
    for (const v of r.variants) {
      expect(v.plan.used.every((q, j) => q >= 0 && q <= r.available[j])).toBe(true)
      expect(v.plan.unmet.every((x) => x >= 0)).toBe(true)
      v.plan.assigned.forEach((a, i) => {
        expect(v.plan.unmet[i] + sum(a)).toBe(r.groups[i].requested)
        a.forEach((num, j) => {
          if (!num) return
          const t = v.routes[i][j]
          expect(t.sec).toBeLessThanOrEqual(60 * s.limit)
          expect(
            t.ids.every((id, p) => {
              const e = edges[id]
              return (
                !r.status[id].blocked &&
                !s.closed.includes(e.road) &&
                e.cells.every((x) => !s.reports.includes(x)) &&
                ((e.u === t.path[p] && e.v === t.path[p + 1]) ||
                  (!roads[e.road][2] && e.v === t.path[p] && e.u === t.path[p + 1]))
              )
            }),
          ).toBe(true)
        })
      })
    }
  })
}
