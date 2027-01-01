// Offline case generator only. A timed participant never waits for the simulator.
import { assess, run, defaults, type Setup } from './core'
import { buildCases } from './robust59'
const total = (xs: number[]) => xs.reduce((s, v) => s + v, 0)

function plan(s: Setup, name: string) {
  const sim = run(s)
  const v = assess(s, sim, 3)
  const areas = v.groups.map((g) => ({ name: g.name, request: g.need, assigned: total(g.assigned) }))
  if (
    total(areas.map((a) => a.request - a.assigned)) !== v.gap ||
    v.allocated.served + v.gap !== v.request ||
    areas.length !== 8 ||
    v.allocated.used.some((n, i) => n > v.sites[i])
  )
    throw Error('Planner totals disagree')
  const isolated = total(
    v.groups.map((g, i) => (v.routes[i].some((r, j) => v.sites[j] > 0 && r.sec <= s.limit * 60) ? 0 : g.need)),
  )
  return {
    name,
    request: v.request,
    assigned: v.allocated.served,
    capacity: total(v.sites),
    sites: v.sites,
    areas,
    isolated,
    residents: Math.round(total(v.groups.map((g) => g.residents))),
    exposed: Math.round(v.exposed),
    buildings: v.build,
    movers: v.people,
    assistance: v.assisted,
    food: v.meals,
    water: v.water,
    excluded: v.blocked,
    over: v.over,
    stranded: v.stranded,
    school: v.school,
    office: v.office,
  }
}

export function generateCases() {
  const cases = buildCases(defaults())
  return [cases[0], cases[3]].map(({ setup: s }, i) => {
    const plans = [
      plan(s, 'Current'),
      plan({ ...s, block: 0 }, 'Clear'),
      plan({ ...s, block: 0, pump: 500 }, 'Clear + pump'),
    ]
    const reduced = plan({ ...s, officeCut: 50, schoolCut: 100 }, 'Reduced trips')
    return {
      id: i ? 'B' : 'A',
      title: i ? 'Restricted outlets' : 'Reference storm',
      rain: (s.mm * s.scale) / 100,
      block: s.block,
      outfall: s.outfall,
      days: s.days,
      meals: s.meals,
      litres: s.litres,
      limit: s.limit,
      places: s.capacity,
      plans,
      reduced: {
        office: reduced.office,
        school: reduced.school,
        stranded: reduced.stranded,
        over: reduced.over,
      },
    }
  })
}
