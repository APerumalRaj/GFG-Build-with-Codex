import geo from '../../data/south/map.json'
import { allocate, tripTable } from '../pilot/analysis'
import type { Road, XY, Building } from '../pilot/model'
import { H, W, nx, ny, water, bounds, z, series, scores, tier, clamp, weight } from './hazard'
import { pop, priority } from './priority'
import { sum, round, rainfall, type Inputs } from './weather'
export { geo }
export const points = geo.points as XY[],
  roads = geo.roads as Road[],
  buildings = geo.buildings as Building[]
const [w, south, e, north] = bounds
export const grid = ([x, y]: XY) =>
  clamp(Math.floor((y / H) * ny), 0, ny - 1) * nx + clamp(Math.floor((x / W) * nx), 0, nx - 1)
export const toPoint = (lat: number, lon: number): XY => [
  ((lon - w) / (e - w)) * W,
  ((north - lat) / (north - south)) * H,
]
export const center = (i: number): XY => [(((i % nx) + 0.5) * W) / nx, ((Math.floor(i / nx) + 0.5) * H) / ny]
export const coords = ([x, y]: XY) =>
  [north - (y / H) * (north - south), w + (x / W) * (e - w)].map((x) => x.toFixed(5)).join(', ')
export const inside = ([x, y]: XY) => x >= 0 && y >= 0 && x <= W && y <= H
export const dist = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const closest = (p: XY, items = points) => {
  let id = 0,
    d = Infinity
  items.forEach((q, i) => {
    const v = dist(q, p)
    if (v < d) {
      id = i
      d = v
    }
  })
  return id
}
export const names = [
  'ELCOT west',
  'ELCOT north',
  'OMR north',
  'Devaraj Nagar',
  'Semmozhi Road',
  'Sholinganallur',
  'TNHB east',
  'OMR south',
]
const anchors: XY[] = [
  [1242, 862],
  [1770, 310],
  [2300, 610],
  [2416, 1484],
  [760, 1530],
  [2680, 2140],
  [3108, 3002],
  [2120, 3080],
]
export const origins = anchors.map((v) => closest(v))
export const siteNames = ['A · OMR school area', 'B · West hub', 'C · North hub', 'D · South hub']
const preset: XY[] = [toPoint(12.8948995, 80.2267708), [460, 1340], [2170, 160], [2580, 3380]]
export const presets = preset.map((p) => closest(p))
export const zone = z.map((_, i) => closest(center(i), anchors))
export const areaSize = names.map((_, i) => (zone.filter((k) => k === i).length * W * H) / (nx * ny * 1e6))
const zonePop = names.map((_, k) => Math.round(sum(pop.filter((_, i) => zone[i] === k))))
export const totalPop = Math.round(sum(pop))
export const edges = roads.flatMap(([, kind, , parts], road) =>
  parts.map(([u, v, cells]) => {
    const metres = dist(points[u], points[v])
    return {
      u,
      v,
      cells,
      road,
      kind,
      metres,
      base: Math.max(1, Math.ceil((metres * 3.6) / [30, 21, 15, 10][kind])),
    }
  }),
)
const outgoing = points.map(() => [] as { v: number; id: number }[])
edges.forEach(({ u, v, road }, id) => {
  outgoing[u].push({ v, id })
  if (!roads[road][2]) outgoing[v].push({ v: u, id })
})
const network = { points, edges, origins, outgoing }
export const roadName = (j: number) => roads[j][0] || 'Local street ' + (j + 1)
export const policies = ['Regular travel', 'School holiday', 'Remote work', 'Both measures']
export const minutes = (sec: number) => (isFinite(sec) ? Math.ceil(sec / 60) + ' min' : 'No path')
export const change = (a: number[], i: number, v: number) => a.map((x, j) => (i === j ? v : x))
export const toggle = (a: number[], v: number) => (a.includes(v) ? a.filter((i) => i !== v) : [...a, v])
export function edgeAt(p: XY) {
  let best = Infinity,
    idx = 0
  edges.forEach(({ u, v, metres }, i) => {
    const [x, y] = points[u],
      a = points[v][0] - x,
      b = points[v][1] - y
    const f = clamp(((p[0] - x) * a + (p[1] - y) * b) / metres ** 2, 0, 1)
    const d = dist(p, [x + a * f, y + b * f])
    if (d < best) {
      best = d
      idx = i
    }
  })
  return { distance: best, idx, road: edges[idx].road }
}
export function hydrology(s: Inputs) {
  const rain = rainfall(s),
    loads = series(rain, s.drain).slice(47)
  const at = loads[s.hour],
    value = scores(at),
    reports = new Set(s.reports)
  const classes = value.map((x, k) => (reports.has(k) ? 3 : water[k] ? 0 : tier(x)))
  const period = loads.map((load) =>
    sum(pop.map((p, k) => (reports.has(k) || (!water[k] && weight[k] * load >= 55) ? p : 0))),
  )
  const peak = Math.max(...period)
  return {
    rain: rain.slice(48),
    before: round(sum(rain.slice(0, 48))),
    total: round(sum(rain.slice(48, 72))),
    observed: round(sum(rain.slice(48, 48 + s.hour))),
    classes,
    value,
    loads,
    period,
    peak: Math.round(peak),
    peakHour: period.indexOf(peak),
    first: period.findIndex((x) => x >= 1),
    last: period.reduce((last, x, i) => (x >= 1 ? i : last), -1),
    checks: priority(value),
  }
}
export function simulate(s: Inputs) {
  const h = hydrology(s)
  const areas = names.map((name, i) => ({
    i,
    name,
    residents: zonePop[i],
    exposure: 0,
    structures: 0,
    tagged: 0,
    density: Math.round(zonePop[i] / areaSize[i]),
    checks: 0,
  }))
  h.classes.forEach((l, k) => {
    if (l >= 2) areas[zone[k]].exposure += pop[k]
    if (h.checks.has(k)) areas[zone[k]].checks++
  })
  const buildingLevels = buildings.map(([tag, cells]) => {
    const v = Math.max(...cells.map((k) => h.classes[k]))
    if (v >= 2) {
      const a = areas[zone[cells[0]]]
      a.structures++
      a.tagged += tag
    }
    return v
  })
  const exposure = Math.round(sum(areas.map((a) => a.exposure)))
  const relocated = areas.map((a, i) =>
    s.manual[i] >= 0 ? s.manual[i] : Math.round((a.exposure * s.relocate) / 100),
  )
  const demand = relocated.map((n) => Math.round((n * s.shelter) / 100))
  const assistance = relocated.map((n) => Math.round((n * s.assist) / 100))
  const supply = relocated.map((n, i) => n + Math.round((Math.max(0, areas[i].exposure - n) * s.staff) / 100))
  const sites = s.sites.length ? s.sites : presets
  const ban = (level: number) => level === 3 || (s.strict && level >= 2)
  const siteStatus = sites.map((n, j) =>
    !s.capacity[j]
      ? 'Closed'
      : water[grid(points[n])] || ban(h.classes[grid(points[n])])
        ? 'Excluded'
        : 'Exercise',
  )
  const available = sites.map((n, j) => (siteStatus[j] === 'Exercise' ? s.capacity[j] : 0))
  const closed = new Set(s.closed),
    delay = new Set(s.slowed)
  const status = edges.map((e) => {
    const level = Math.max(...e.cells.map((c) => h.classes[c]))
    const blocked = closed.has(e.road) || ban(level)
    const cost = blocked
      ? Infinity
      : Math.ceil(e.base * (delay.has(e.road) ? 2 : 1) * [1, 1.18, 1.8, 1][level])
    const capacity = blocked
      ? 0
      : Math.round([1150, 700, 360, 170][e.kind] * [1, 0.85, 0.6, 0][level] * (delay.has(e.road) ? 0.6 : 1))
    return { level, blocked, cost, capacity }
  })
  const free = status.map((e) => e.cost)
  // Modelled peak trips, distinct from background road use. Route each origin to proxy destinations.
  const destinations = [closest([1250, 870]), closest([2155, 180]), presets[0]]
  const commute = tripTable(free, destinations, network)
  const trips = tripTable(free, sites, network)
  const costs = (t: typeof trips) =>
    t.map((row) => row.map((x) => (x.sec <= s.limit * 60 ? x.sec : Infinity)))
  const early = allocate(demand, available, costs(trips))
  const distribute = (count: number) => zonePop.map((n) => Math.round((n / totalPop) * count))
  const loads = (rule: number) => {
    const school = distribute(s.school * (rule & 1 ? 0.1 : 1)),
      work = distribute(s.work * (rule & 2 ? 0.35 : 1))
    const volume = edges.map(() => 0)
    let noPath = 0
    for (let i = 0; i < names.length; i++) {
      for (const [c, v] of [
        [2, school[i]],
        [i % 2, work[i]],
      ]) {
        const t = commute[i][c]
        if (!Number.isFinite(t.sec)) noPath += v
        else for (const id of t.ids) volume[id] += v
      }
      early.assigned[i].forEach((n, j) => {
        if (n) for (const id of trips[i][j].ids) volume[id] += Math.ceil(n / s.seats)
      })
    }
    const ratio = volume.map((v, i) => (status[i].capacity ? v / status[i].capacity : 0))
    const adjusted = free.map((x, i) => Math.ceil(x * (1 + Math.min(4, 0.15 * ratio[i] ** 4))))
    const routes = tripTable(adjusted, sites, network)
    const matrix = costs(routes)
    const plan = allocate(demand, available, matrix)
    return {
      rule,
      work: sum(work),
      school: sum(school),
      travellers: sum(school) * s.schoolSeats + sum(work) * s.workSeats,
      noPath,
      ratio,
      volume,
      over: ratio.filter((x) => x > 1).length,
      plan,
      routes,
      matrix,
      adjusted,
    }
  }
  const variants = policies.map((_, i) => loads(i))
  const traffic = variants[s.policy],
    plan = traffic.plan
  const roadGroups = roads.map((_, i) => ({
    i,
    name: roadName(i),
    peak: 0,
    ratio: 0,
    excluded: 0,
    segments: 0,
    high: 0,
  }))
  edges.forEach((e, i) => {
    const g = roadGroups[e.road]
    g.segments++
    if (status[i].blocked) g.excluded++
    if (status[i].level >= 2) g.high++
    g.ratio = Math.max(g.ratio, traffic.ratio[i])
    g.peak = Math.max(g.peak, traffic.volume[i])
  })
  const groups = areas.map((a, i) => {
    const eligible = traffic.matrix[i].filter((v, j) => isFinite(v) && available[j] > 0).length
    const reason = !plan.unmet[i]
      ? 'Covered'
      : !sum(available)
        ? 'No places open'
        : eligible
          ? 'Capacity gap'
          : traffic.routes[i].some((t, j) => isFinite(t.sec) && available[j] > 0)
            ? 'Over time limit'
            : 'No modelled path'
    return {
      ...a,
      requested: demand[i],
      moved: relocated[i],
      support: supply[i],
      assisted: assistance[i],
      unmet: plan.unmet[i],
      eligible,
      reason,
    }
  })
  const ranked = groups.slice().sort((a, b) => b.unmet - a.unmet || b.exposure - a.exposure)
  const roadOrder = roadGroups
    .slice()
    .sort((a, b) => b.ratio - a.ratio || b.excluded - a.excluded || b.high - a.high)
  const options = available
    .flatMap((v, j) => {
      if (!v || v > 9950) return []
      const plus = allocate(demand, change(available, j, v + 50), traffic.matrix)
      return [
        {
          j,
          gain: plus.served - plan.served,
          worse: areas.filter((a, i) => plus.unmet[i] > plan.unmet[i]).map((a) => a.name),
        },
      ]
    })
    .sort((a, b) => b.gain - a.gain)
  const people = sum(supply)
  const tripsNeeded = sum(plan.assigned.flatMap((row) => row.map((n) => Math.ceil(n / s.seats))))
  return {
    h,
    exposure,
    buildingLevels,
    buildings: sum(areas.map((a) => a.structures)),
    homes: sum(areas.map((a) => a.tagged)),
    relocated: sum(relocated),
    demand: sum(demand),
    assist: sum(assistance),
    people,
    meals: s.meals * people * s.days,
    water: s.water * people * s.days,
    tripsNeeded,
    cycles: s.vehicles ? Math.ceil(tripsNeeded / s.vehicles) : 0,
    sites,
    siteStatus,
    available,
    traffic,
    plan,
    variants,
    status,
    roadGroups,
    roadOrder,
    ranked,
    groups,
    options,
    blocked: status.filter((e) => e.blocked).length,
    short: sum(demand) - plan.served,
  }
}
export type Plan = ReturnType<typeof simulate>
