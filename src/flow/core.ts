import { networks, router, modeLabels, priority, type DrainMode, type DrainStats } from './drainage'
import survey from '../../data/flow/survey.json'
import {
  areas,
  centre,
  grid,
  cellZones,
  points,
  origins,
  height,
  nx,
  ny,
  dx,
  dy,
  buildings,
  footprintZones,
  initial,
  sum,
} from '../pilot/model'
import { tripTable, allocate, roadState, edges, roadName } from '../pilot/analysis'
import type { Forecast } from '../district/weather'
import { WARNING } from '../engine'
export { survey, areas, centre, cellZones }
export type Region = number
export const version = 'velachery-flow-1'
export const defaults = (drainMode: DrainMode = 'survey') => ({
  drainMode,
  inlet: 20,
  mm: 120,
  duration: 6,
  prior: 24,
  delayPeak: 2,
  scale: 100,
  impervious: 60,
  absorb: 6,
  wetness: 35,
  storage: 12,
  mobility: 24,
  block: 45,
  rough: 16,
  outfall: 70,
  pump: 0,
  bypass: 3,
  pond: 120,
  focus: 5,
  skew: 0,
  school: 450,
  office: 1600,
  through: 100,
  schoolCut: 0,
  officeCut: 0,
  daytime: 0,
  assist: 25,
  move: 15,
  uptake: 60,
  days: 2,
  litres: 3,
  meals: 3,
  fleet: 12,
  seats: 24,
  cycle: 90,
  limit: 25,
  capacity: [240, 260, 270, 220],
  reports: [] as number[],
  closed: [] as number[],
  override: Array(8).fill(-1) as number[],
  feed: null as Forecast | null,
  replay: null as null | { label: string; start: string; rain: number[]; notice?: string },
  method: 'mean' as 'mean' | 'gfs' | 'ecmwf',
})
export type Setup = ReturnType<typeof defaults>
export const fmt = (v: number) => Math.round(v).toLocaleString('en-IN')
export const clamp = (v: number, l: number, u: number) => Math.max(l, Math.min(u, v))
export const cells = height.length,
  area = dx * dy,
  step = 900
const { wet, paved, pop, links, out } = survey
const outgoing = height.map((h, i) => {
  const a: number[][] = []
  for (let y = -1; y <= 1; y++)
    for (let x = -1; x <= 1; x++) {
      if (
        (!x && !y) ||
        (i % nx) + x < 0 ||
        (i % nx) + x >= nx ||
        Math.floor(i / nx) + y < 0 ||
        Math.floor(i / nx) + y >= ny
      )
        continue
      const j = i + x + y * nx
      const drop = h - height[j]
      if (drop > 0) a.push([j, drop / Math.hypot(x, y)])
    }
  const w = sum(a.map((t) => t[1]))
  return a.map(([j, v]) => [j, v / w])
})
const usable = links.filter((l) => l.ok && l.a !== l.b)
export const moving = usable.length
const outCells = [...new Set(out.map((o) => o.cell))]
const pavedShare = paved.map((x) => clamp(x, 0, 1))
const land = height.map((_, i) => i).filter((i) => !wet[i])
const residents = areas.map((_, i) => sum(pop.filter((_, k) => cellZones[k] === i)))
export function inputs(s: Setup) {
  let prior = s.prior
  let rain = Array.from({ length: 48 }, (_, i) => (i < s.duration ? s.mm / s.duration : 0))
  if (s.replay) {
    if (s.feed || s.replay.rain.length !== 48 || s.replay.rain.some((v) => !Number.isFinite(v) || v < 0))
      throw Error('Invalid archived scenario')
    rain = s.replay.rain
  } else if (s.feed) {
    const f = s.feed
    const series = s.method === 'mean' ? f.gfs.map((v, k) => (v + f.ecmwf[k]) / 2) : f[s.method]
    prior = sum(series.slice(0, 48))
    rain = series.slice(48)
  } else if (s.delayPeak && s.duration > 1) {
    const pattern = rain.map(
      (v, i) => v * (1 + s.delayPeak * Math.exp(-(((i + 0.5) / s.duration - 0.6) ** 2) / 0.04)),
    )
    const total = sum(pattern)
    if (total) rain = pattern.map((v) => (v * s.mm) / total)
  }
  return { prior, rain: rain.map((v) => (v * s.scale) / 100) }
}
export const forecastSetup = (feed: Forecast): Setup => ({ ...defaults('legacy'), feed, block: 0 })
export function run(s: Setup, drainSeconds = 60) {
  const { prior, rain } = inputs(s)
  const store = new Float64Array(cells),
    next = new Float64Array(cells),
    vol = new Float64Array(cells)
  const peak = new Float64Array(cells),
    first = new Int16Array(cells).fill(-1)
  const timing = [] as {
    t: number
    raw: number
    loss: number
    discharge: number
    pumping: number
    boundary: number
    stored: number
    drain: DrainStats | null
    through: number
    delta: number
    pressure: number[]
    high: number
    people: number
    entered: number[]
    left: number[]
    net: number
  }[]
  const areaPop = pop.map((v) => v * (1 + s.daytime / 100))
  const hard = pavedShare.map((v) => clamp(s.impervious * 0.01 + (v - 0.35) * 0.55, 0.05, 0.98))
  const free = wet.map((w) => ((w ? s.pond : s.storage) * area) / 1000)
  const factor = cellZones.map((g) => (g === s.focus ? 1 + s.skew / 100 : 1))
  const sink = cellZones.map((g) => (g === s.focus ? 1 - s.block / 100 : 1))
  const drains =
    s.drainMode === 'legacy'
      ? null
      : router(networks[s.drainMode], s.rough / 1000, sink, s.outfall / 100, drainSeconds)
  if (drains && !(s.inlet >= 0 && s.inlet <= 150)) throw Error('Invalid inlet limit')
  const local = land.filter((i) => cellZones[i] === s.focus)
  let raw = 0,
    loss = 0,
    discharge = 0,
    pumping = 0,
    boundary = 0,
    through = 0,
    net = 0
  const entered = areas.map(() => 0),
    left = areas.map(() => 0)
  // Prior rain sets antecedent soil saturation. Assumed dry surface at H+0.
  const soil = hard.map((v) => (s.absorb * (1 - v) * (1 - s.wetness / 100) * Math.exp(-prior / 65)) / 4)
  const snap = (t: number) => {
    const pressure = Array.from(store, (v, i) => (Math.max(0, v - free[i]) / area) * 1000)
    let high = 0,
      people = 0
    pressure.forEach((v, i) => {
      if (!wet[i] && v >= 30) {
        high++
        people += areaPop[i]
        if (first[i] < 0) first[i] = t
      }
    })
    const drain = drains?.stats() ?? null
    if (drain) {
      through = drain.through
      discharge = drain.released
    }
    const stored = store.reduce((a, b) => a + b, 0) + (drain?.held ?? 0)
    timing.push({
      t,
      raw,
      loss,
      discharge,
      pumping,
      boundary,
      stored,
      drain,
      through,
      delta: raw - loss - discharge - pumping - boundary - stored,
      pressure,
      high,
      people,
      entered: [...entered],
      left: [...left],
      net,
    })
  }
  function send(i: number, j: number, q: number) {
    if (q <= 0) return
    store[i] -= q
    next[j] += q
    record(i, j, q)
  }
  function record(i: number, j: number, q: number) {
    if (cellZones[i] !== cellZones[j]) {
      left[cellZones[i]] += q
      entered[cellZones[j]] += q
    }
  }
  snap(0)
  for (let u = 0; u < 192; u++) {
    next.fill(0)
    const mm = rain[Math.floor(u / 4)] / 4
    for (let i = 0; i < cells; i++) {
      const r = (mm * factor[i] * area) / 1000
      raw += r
      store[i] += r
      if (!wet[i]) {
        const l = Math.min(store[i], (soil[i] * area) / 1000)
        store[i] -= l
        loss += l
        // Background drainage unrepresented by mapped conduits, explicitly assumed.
        const k = Math.min(
          Math.max(0, store[i] - free[i] * 0.25),
          (((s.bypass * area) / 4000) * sink[i] * s.outfall) / 100,
        )
        store[i] -= k
        boundary += k
      }
    }
    let bucket = (s.pump * step) / 1000
    if (bucket > 0)
      for (const i of local.slice().sort((a, b) => store[b] - store[a])) {
        const v = Math.min(bucket, store[i])
        store[i] -= v
        bucket -= v
        pumping += v
        if (bucket <= 0) break
      }
    if (drains) {
      // One cap per land cell irrespective of how many inlet nodes lie in it.
      // A return cannot enter another inlet until the following surface step.
      vol.fill(0)
      for (const i of drains.sources) {
        if (wet[i]) continue
        const q = Math.min(Math.max(0, store[i] - free[i]), ((s.inlet * area) / 4000) * sink[i])
        store[i] -= q
        vol[i] = q
      }
      drains.advance(vol, next, record)
    } else {
      for (const i of outCells) {
        const q = Math.min(store[i], ((step * 0.25 * s.outfall) / 100) * sink[i])
        store[i] -= q
        discharge += q
      }
      // One simultaneous transfer per quarter hour. All downstream receipts become available next step.
      vol.fill(0)
      for (const l of usable) vol[l.a] += (l.q * step * sink[l.a] * 16) / s.rough
      const available = store.slice()
      for (const l of usable) {
        const i = l.a,
          cap = (l.q * step * sink[i] * 16) / s.rough
        if (!vol[i]) continue
        const q = Math.min(store[i], cap, (available[i] * cap) / vol[i])
        send(i, l.b, q)
        through += q
      }
    }
    for (let i = 0; i < cells; i++) {
      const movable = (Math.max(0, store[i] - free[i]) * s.mobility) / 100
      if (!movable) continue
      for (const [j, w] of outgoing[i]) {
        const q = Math.min(store[i], movable * w)
        send(i, j, q)
        net += q
      }
    }
    for (let i = 0; i < cells; i++) {
      store[i] += next[i]
      peak[i] = Math.max(peak[i], ((store[i] - free[i]) * 1000) / area)
    }
    if (u % 4 === 3) snap((u + 1) / 4)
  }
  return { timing, peak: Array.from(peak), first: Array.from(first), rain, prior, areaPop }
}
export type Simulation = ReturnType<typeof run>
export const tier = (v: number) => (v >= 75 ? 3 : v >= 30 ? 2 : v >= 10 ? 1 : 0)
export const hubs = initial().sites
export function assess(s: Setup, sim: Simulation, hour: number) {
  const t = sim.timing[hour],
    reported = new Set(s.reports)
  const level = t.pressure.map((v, i) => (reported.has(i) ? 3 : wet[i] ? 0 : tier(v)))
  const by = areas.map((a, i) => ({
    i,
    name: a.name,
    exposed: 0,
    build: 0,
    houses: 0,
    residents: residents[i] * (1 + s.daytime / 100),
    high: 0,
  }))
  level.forEach((v, i) => {
    if (v >= 2) {
      by[cellZones[i]].high++
      by[cellZones[i]].exposed += sim.areaPop[i]
    }
  })
  buildings.forEach(([home, ids], i) => {
    if (ids.some((k) => level[k] >= 2)) {
      const g = by[footprintZones[i]]
      g.build++
      g.houses += home
    }
  })
  const moved = by.map((a, i) => (s.override[i] >= 0 ? s.override[i] : Math.round((a.exposed * s.move) / 100)))
  const demand = moved.map((m) => Math.round((m * s.uptake) / 100))
  const people = sum(moved),
    assisted = sum(moved.map((m) => Math.round((m * s.assist) / 100)))
  const sites = s.capacity.map((v, j) =>
    level[grid(points[hubs[j]])] === 3 || wet[grid(points[hubs[j]])] ? 0 : v,
  )
  const state = roadState(
    { ...initial(), closed: s.closed, exclusions: s.reports, history: false, avoidHistory: false, traffic: 1 },
    level,
  )
  const school = Math.round(s.school * (1 - s.schoolCut / 100)),
    office = Math.round(s.office * (1 - s.officeCut / 100))
  const commute = tripTable(
    state.map((e) => e.cost),
    [hubs[0], hubs[3]],
  )
  const loads = edges.map(() => 0)
  let stranded = 0
  const total = sum(residents)
  commute.forEach((row, i) =>
    row.forEach((trip, j) => {
      const v = Math.round(((j ? office : school) * residents[i]) / total)
      if (!isFinite(trip.sec)) stranded += v
      else trip.ids.forEach((k) => (loads[k] += v))
    }),
  )
  const ratios = loads.map(
    (v, k) =>
      ((v / ([1200, 850, 420, 230][roadsForLoad[edges[k].road]] * (state[k].level === 2 ? 0.55 : 1))) *
        s.through) /
      100,
  )
  const routes = tripTable(
    state.map((e, k) => Math.ceil(e.cost * (1 + Math.min(3, 0.15 * ratios[k] ** 4)))),
    hubs,
  )
  const times = routes.map((row) => row.map((x) => (x.sec <= s.limit * 60 ? x.sec : Infinity)))
  const allocated = allocate(demand, sites, times)
  const groups = by.map((a, i) => ({
    ...a,
    moved: moved[i],
    need: demand[i],
    gap: allocated.unmet[i],
    assigned: allocated.assigned[i],
    assist: Math.round((moved[i] * s.assist) / 100),
    inflow: t.entered[i],
    outflow: t.left[i],
  }))
  const ranked = groups.slice().sort((a, b) => b.gap - a.gap || b.exposed - a.exposed)
  const trips = sum(allocated.assigned.flatMap((v) => v.map((m) => Math.ceil(m / s.seats))))
  const roadCounts = new Map<number, number>()
  state.forEach((e, k) => {
    if (e.blocked) roadCounts.set(edges[k].road, (roadCounts.get(edges[k].road) || 0) + 1)
  })
  return {
    t,
    groups,
    ranked,
    sites,
    allocated,
    level,
    people,
    assisted,
    exposed: sum(by.map((a) => a.exposed)),
    build: sum(by.map((a) => a.build)),
    homes: sum(by.map((a) => a.houses)),
    trips,
    request: sum(demand),
    gap: sum(allocated.unmet),
    school,
    office,
    stranded,
    over: ratios.filter((v) => v > 1).length,
    ratios,
    state,
    routes,
    blocked: state.filter((e) => e.blocked).length,
    roads: Array.from(roadCounts, ([i, num]) => ({ i, num, name: roadName(i) })).sort((a, b) => b.num - a.num),
    meals: people * s.days * s.meals,
    water: people * s.days * s.litres,
    minutes: s.fleet ? Math.ceil(trips / s.fleet) * s.cycle : trips ? Infinity : 0,
  }
}
import { roads } from '../pilot/model'
const roadsForLoad = roads.map((r) => r[1])
export type Assessment = ReturnType<typeof assess>
// These are differences between two exclusions on the same road graph. A common
// exclusion is still a scenario result and no agreement establishes passability.
export function accessDifference(a: Assessment, b: Assessment) {
  if (a.t.t !== b.t.t || a.state.length !== b.state.length) throw Error('Incompatible snapshots')
  let both = 0,
    onlyDrawn = 0,
    onlyInferred = 0
  const changed = new Map<string, number>()
  a.state.forEach((state, i) => {
    const x = !!state.blocked,
      y = !!b.state[i].blocked
    if (x && y) both++
    if (x === y) return
    if (x) onlyDrawn++
    else onlyInferred++
    const name = roadName(edges[i].road)
    changed.set(name, (changed.get(name) ?? 0) + 1)
  })
  const roads = [...changed].sort((a, b) => b[1] - a[1]).map(([name, total]) => ({ name, total }))
  return { both, onlyDrawn, onlyInferred, roads }
}
export function bulletin(s: Setup, r: Assessment) {
  const f = r.ranked[0]
  const d = r.t.drain,
    top = d && priority(d)
  return [
    WARNING,
    'Velachery · H+' +
      r.t.t +
      ' · ' +
      (s.replay
        ? s.replay.label + ' · start ' + s.replay.start + ' IST · scenario only'
        : s.feed
          ? 'Weather input ' + s.feed.day + ' IST'
          : 'Manual exercise') +
      ' · ' +
      modeLabels[s.drainMode],
    ...(s.replay?.notice ? [s.replay.notice] : []),
    ...(d && s.drainMode !== 'legacy'
      ? [
          'Drainage through H+' +
            r.t.t +
            ' · ' +
            networks[s.drainMode].connected +
            ' of ' +
            networks[s.drainMode].links.length +
            ' reaches have an outlet path. ' +
            (s.drainMode === 'extended' ? 'Inferred connections are hypothetical. ' : '') +
            'Unresolved ends return water to the surface.',
          'Assumed inlet ' +
            s.inlet +
            ' mm/h · background ' +
            s.bypass +
            ' mm/h · local blockage ' +
            s.block +
            '% in ' +
            areas[s.focus].name +
            ' · outlet availability ' +
            s.outfall +
            '% · pump ' +
            s.pump +
            ' L/s.',
          'Drain balance in m³ · ' +
            fmt(d.captured) +
            ' entered, ' +
            fmt(d.held) +
            ' held, ' +
            fmt(d.released) +
            ' released, ' +
            fmt(d.returned) +
            ' returned at unresolved ends, ' +
            fmt(d.overflow) +
            ' overflow. Water may recirculate.',
          top
            ? 'Inspect downstream continuity at ' +
              top[0] +
              ' · ' +
              fmt(top[1]) +
              ' m³ of simulated returns. This is a data gap, not a confirmed blockage.'
            : 'No simulated returns at unresolved ends.',
        ]
      : ['Original grid transfers · ' + version + ' · no separate conduit storage.']),
    'Check local levels, pump operation, underpasses, occupied places and accessibility before any action.',
    'Screening only. Depth, traffic, population and accessibility remain unverified.',
    'First field check · ' + f.name + ' · ' + fmt(f.gap) + ' requests unmatched here.',
    fmt(r.exposed) +
      ' projected people in flagged cells · ' +
      fmt(r.build) +
      ' mapped footprints touched · ' +
      fmt(r.homes) +
      ' residential tags.',
    fmt(r.people) +
      ' potential transfers · ' +
      fmt(r.assisted) +
      ' may require assistance · ' +
      fmt(r.request) +
      ' requests · ' +
      fmt(r.allocated.served) +
      ' assigned · ' +
      fmt(r.gap) +
      ' gap.',
    fmt(r.meals) +
      ' portions and ' +
      fmt(r.water) +
      ' L drinking water for all transfers over ' +
      s.days +
      ' days. Other households require separate assessment.',
    r.trips +
      ' assigned vehicle loads · ' +
      (isFinite(r.minutes) ? r.minutes + ' min fleet estimate' : 'No vehicles') +
      ' · ' +
      r.blocked +
      ' excluded segments · ' +
      r.over +
      ' over assumed commute capacity.',
    ...r.ranked.map(
      (g) =>
        g.name +
        ' · ' +
        fmt(g.exposed) +
        ' exposed · ' +
        g.need +
        ' requests · gap ' +
        g.gap +
        ' · assignments A/B/C/D ' +
        g.assigned.join('/'),
    ),
    'Travel policy requires authority review. Verify local access, school transport, staffing and official warnings.',
    'Public message for review only — Follow official guidance. Avoid floodwater. Confirm a destination with authorities before travel.',
    'Map © OpenStreetMap contributors, ODbL. Drain sheets GCC, extracted by @reclaimchennai. GHS-POP © European Union. Weather via Open-Meteo.',
    WARNING,
  ].join('\n')
}
