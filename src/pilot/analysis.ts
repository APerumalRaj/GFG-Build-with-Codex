import {
  areas,
  buildings,
  dx,
  dy,
  cellZones,
  centre,
  distance,
  footprintZones,
  grid,
  height,
  historic,
  nx,
  ny,
  origins,
  points,
  rainfall,
  roads,
  sum,
  type Scenario,
  type XY,
} from './model'

const downhill = height.map((z, i) => {
  const weights: { j: number; w: number }[] = []
  const x = i % nx,
    y = Math.floor(i / nx)
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++) {
      const j = i + b * nx + a
      if (x + a >= 0 && x + a < nx && y + b >= 0 && y + b < ny && z > height[j])
        weights.push({ j, w: (z - height[j]) / Math.hypot(dx * a, dy * b) })
    }
  const total = sum(weights.map((e) => e.w))
  return weights.map(({ j, w }) => ({ j, w: w / total }))
})
// Hourly toy storage balance, on an equal-area mesh. All constants are exercise
// assumptions. Concentration and historic proximity never represent water depth.
export function screen(s: Scenario) {
  let store = height.map(() => 0),
    removed = 0,
    input = 0
  for (const mm of rainfall(s).slice(0, s.hour)) {
    const next = height.map(() => 0)
    input += 0.82 * mm * height.length
    for (let i = 0; i < height.length; i++) {
      const raw = store[i] + 0.82 * mm
      const left = Math.max(0, raw - s.drain) * 0.94
      removed += raw - left
      const flowing = downhill[i].length ? 0.32 * left : 0
      next[i] += left - flowing
      for (const { j, w } of downhill[i]) next[j] += flowing * w
    }
    store = next
  }
  const score = store.map(
    (u, i) =>
      u * Math.min(1.3, Math.max(0.8, 1 + (6 - height[i]) / 22)) * (s.history && historic.near[i] ? 1.18 : 1),
  )
  const levels = score.map((v) => (v >= 115 ? 3 : v >= 50 ? 2 : v >= 18 ? 1 : 0))
  const byArea = areas.map(() => ({ all: 0, atRisk: 0, residential: 0, critical: 0, highCells: 0, peak: 0 }))
  const buildingLevels = buildings.map(([isHome, ids], i) => {
    const level = Math.max(...ids.map((c) => levels[c]))
    const a = byArea[footprintZones[i]]
    a.all++
    if (level >= 2) {
      a.atRisk++
      a.residential += isHome
    }
    if (level === 3) a.critical++
    return level
  })
  levels.forEach((v, i) => {
    const a = byArea[cellZones[i]]
    if (v >= 2) a.highCells++
    a.peak = Math.max(a.peak, v)
  })
  return {
    store,
    removed,
    input,
    score,
    levels,
    byArea,
    buildingLevels,
    exposed: sum(byArea.map((a) => a.atRisk)),
    homes: sum(byArea.map((a) => a.residential)),
    critical: sum(byArea.map((a) => a.critical)),
  }
}

export type Edge = { u: number; v: number; cells: number[]; road: number; metres: number; base: number }
export const edges: Edge[] = roads.flatMap(([, kind, , parts], road) =>
  parts.map(([u, v, cells]) => {
    const metres = distance(points[u], points[v])
    return { u, v, cells, road, metres, base: (metres * 3.6) / [26, 20, 14, 9][kind] }
  }),
)
const outgoing = points.map(() => [] as { v: number; id: number }[])
edges.forEach(({ u, v, road }, id) => {
  outgoing[u].push({ v, id })
  if (!roads[road][2]) outgoing[v].push({ v: u, id })
})
export const roadName = (i: number) => roads[i][0] || 'Local street ' + (i + 1)
export function nearEdge(pt: XY) {
  let best = Infinity,
    id = 0
  edges.forEach((e, k) => {
    const a = points[e.u],
      b = points[e.v]
    const t = Math.max(
      0,
      Math.min(1, ((pt[0] - a[0]) * (b[0] - a[0]) + (pt[1] - a[1]) * (b[1] - a[1])) / (e.metres * e.metres)),
    )
    const d = distance(pt, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
    if (d < best) {
      best = d
      id = k
    }
  })
  return { id, metres: best }
}
export function roadState(s: Scenario, levels: number[]) {
  const closed = new Set(s.closed),
    excluded = new Set(s.exclusions),
    slow = new Set(s.slow)
  return edges.map((e) => {
    const level = Math.max(...e.cells.map((i) => levels[i]))
    const manual = closed.has(e.road) || e.cells.some((c) => excluded.has(c))
    const blocked = manual || level === 3 || (s.avoidHistory && e.cells.some((c) => historic.near[c]))
    const delay = (slow.has(e.road) ? 2 : 1) * s.traffic * (level === 2 ? 1.8 : level === 1 ? 1.2 : 1)
    return {
      level,
      manual,
      blocked,
      delay,
      cost: blocked ? Infinity : Math.max(1, Math.ceil(e.base * delay)),
    }
  })
}
export type Trip = { sec: number; ids: number[]; path: number[]; metres: number }
export function tripTable(costs: number[], targets: number[], network={points,edges,origins,outgoing}): Trip[][] {
  const {points,edges,origins,outgoing}=network
  return origins.map((start) => {
    const dist = points.map(() => Infinity),
      prev = points.map(() => -1),
      via = points.map(() => -1)
    type Job = [number, number]
    const heap: Job[] = []
    function push(job: Job) {
      let i = heap.length
      while (i > 0) {
        const p = (i - 1) >> 1
        if (heap[p][0] <= job[0]) break
        heap[i] = heap[p]
        i = p
      }
      heap[i] = job
    }
    function pop() {
      const root = heap[0],
        last = heap.pop()!
      if (heap.length) {
        let i = 0
        while (i * 2 + 1 < heap.length) {
          let c = i * 2 + 1
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
          if (heap[c][0] >= last[0]) break
          heap[i] = heap[c]
          i = c
        }
        heap[i] = last
      }
      return root
    }
    dist[start] = 0
    push([0, start])
    while (heap.length) {
      const [time, u] = pop()
      if (time !== dist[u]) continue
      for (const { v, id } of outgoing[u]) {
        const t = time + costs[id]
        if (t < dist[v]) {
          dist[v] = t
          prev[v] = u
          via[v] = id
          push([t, v])
        }
      }
    }
    return targets.map((end) => {
      const path: number[] = [],
        ids: number[] = []
      if (Number.isFinite(dist[end]))
        for (let v = end; v !== -1; v = prev[v]) {
          path.push(v)
          if (via[v] !== -1) ids.push(via[v])
        }
      return {
        sec: dist[end],
        path: path.reverse(),
        ids: ids.reverse(),
        metres: sum(ids.map((i) => edges[i].metres)),
      }
    })
  })
}

// Successive shortest augmenting paths. Negative reverse arcs permit global
// reassignment. Maximize the number assigned first, then minimize person-seconds.
export function allocate(demand: number[], seats: number[], times: number[][]) {
  const n = demand.length,
    m = seats.length,
    T = n + m + 1
  const matrix = () => Array.from({ length: T + 1 }, () => Array<number>(T + 1).fill(0))
  const residual = matrix(),
    cost = matrix()
  function add(i: number, j: number, cap: number, c: number) {
    residual[i][j] = cap
    cost[i][j] = c
    cost[j][i] = -c
  }
  for (let i = 0; i < n; i++) {
    add(0, i + 1, demand[i], 0)
    for (let j = 0; j < m; j++)
      if (Number.isFinite(times[i][j])) add(i + 1, 1 + n + j, demand[i], times[i][j])
  }
  seats.forEach((q, j) => add(1 + n + j, T, q, 0))
  for (;;) {
    const d = Array<number>(T + 1).fill(Infinity),
      pred = Array<number>(T + 1).fill(-1)
    d[0] = 0
    for (let pass = 0; pass < T; pass++) {
      let updated = false
      for (let u = 0; u < T; u++)
        for (let v = 1; v <= T; v++)
          if (residual[u][v] && d[u] + cost[u][v] < d[v]) {
            pred[v] = u
            d[v] = d[u] + cost[u][v]
            updated = true
          }
      if (!updated) break
    }
    if (pred[T] < 0) break
    let flow = Infinity
    for (let v = T; v; v = pred[v]) flow = Math.min(flow, residual[pred[v]][v])
    for (let v = T; v; v = pred[v]) {
      residual[pred[v]][v] -= flow
      residual[v][pred[v]] += flow
    }
  }
  const assigned = demand.map((_, i) => seats.map((_, j) => residual[1 + n + j][i + 1]))
  const unmet = demand.map((v, i) => v - sum(assigned[i]))
  const used = seats.map((_, j) => sum(assigned.map((r) => r[j])))
  const personSeconds = sum(assigned.map((r, i) => sum(r.map((v, j) => (v ? v * times[i][j] : 0)))))
  return { assigned, unmet, used, served: sum(used), personSeconds }
}
const dryCost = edges.map((e) => Math.max(1, Math.ceil(e.base)))
export function run(s: Scenario) {
  const flood = screen(s)
  const status = roadState(s, flood.levels)
  const trips = tripTable(
    status.map((e) => e.cost),
    s.sites,
  )
  const baseline = tripTable(dryCost, s.sites)
  const banned = new Set(s.exclusions)
  const siteState = s.sites.map((node, i) =>
    !s.active[i]
      ? 'Closed'
      : banned.has(grid(points[node]))
        ? 'Excluded'
        : s.avoidHistory && historic.near[grid(points[node])]
          ? 'Report buffer'
          : flood.levels[grid(points[node])] === 3
            ? 'Critical cell'
            : !s.capacity[i]
              ? 'No places'
              : 'Exercise only',
  )
  const available = s.capacity.map((n, j) => (siteState[j] === 'Exercise only' ? n : 0))
  const eligible = (table: Trip[][]) =>
    table.map((row) => row.map((t) => (t.sec <= s.limit * 60 ? t.sec : Infinity)))
  const times = eligible(trips)
  const plan = allocate(s.demand, available, times)
  const base = allocate(
    s.demand,
    s.capacity.map((c, j) => (s.active[j] ? c : 0)),
    eligible(baseline),
  )
  const total = sum(s.demand)
  const shortfall = total - plan.served
  const tripsNeeded = sum(plan.assigned.map((row) => sum(row.map((count) => Math.ceil(count / s.seats)))))
  const onEdge = edges.map(() => 0)
  plan.assigned.forEach((row, i) =>
    row.forEach((n, j) => {
      if (n) for (const edge of trips[i][j].ids) onEdge[edge] += Math.ceil(n / s.seats)
    }),
  )
  const groups = areas.map((a, i) => {
    const options = times[i].filter((v, j) => Number.isFinite(v) && available[j] > 0).length
    const reason = !plan.unmet[i]
      ? 'Covered'
      : !sum(available)
        ? 'No open capacity'
        : options
          ? 'Eligible places filled'
          : trips[i].some((t, j) => available[j] > 0 && Number.isFinite(t.sec))
            ? 'Beyond time limit'
            : 'No modelled access'
    return { ...a, ...flood.byArea[i], i, options, reason, unmet: plan.unmet[i] }
  })
  const priority = [...groups].sort((a, b) => b.unmet - a.unmet || b.atRisk - a.atRisk || a.i - b.i)
  const byRoad = roads.map((_, i) => ({ i, blocked: 0, high: 0, trips: 0, total: 0 }))
  edges.forEach((e, i) => {
    const r = byRoad[e.road]
    r.total++
    if (status[i].blocked) r.blocked++
    if (status[i].level >= 2) r.high++
    r.trips = Math.max(r.trips, onEdge[i])
  })
  const roadOrder = byRoad.sort(
    (a, b) => b.trips - a.trips || b.blocked - a.blocked || b.high - a.high || a.i - b.i,
  )
  const blocked = status.filter((e) => e.blocked).length
  return {
    flood,
    status,
    trips,
    baseline,
    siteState,
    available,
    plan,
    base,
    total,
    shortfall,
    tripsNeeded,
    onEdge,
    groups,
    priority,
    roadOrder,
    blocked,
  }
}
export type Run = ReturnType<typeof run>
export const minutes = (s: number) => (Number.isFinite(s) ? Math.ceil(s / 60) + ' min' : 'No path')
export const roadPoint = (i: number) => centre(roads[i][3][Math.floor(roads[i][3].length / 2)][2][0])
