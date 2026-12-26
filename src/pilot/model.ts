import mapData from '../../data/map.json'
import historic from '../../data/history.json'
import height from '../../data/terrain.json'
import rain from '../../data/rain.json'
export { historic, height, rain }
export type XY = [number, number]
export type Road = [name: string, kind: number, oneway: number, segments: [number, number, number[]][]]
export type Building = [home: number, cells: number[], outline: number[]]
export const geo = mapData as unknown as {
  W: number
  H: number
  nx: number
  ny: number
  bounds: number[]
  points: XY[]
  roads: Road[]
  buildings: Building[]
  water: number[][]
  green: number[][]
  rails: number[][]
  streams: number[][]
}
export const { W, H, nx, ny, points, roads, buildings } = geo
const [west, south, east, north] = geo.bounds
export const dx = W / nx,
  dy = H / ny
export const toXY = (lat: number, lon: number): XY => [
  ((lon - west) * W) / (east - west),
  ((north - lat) * H) / (north - south),
]
export const coords = ([x, y]: XY) =>
  (north - (y / H) * (north - south)).toFixed(5) + ', ' + (west + (x / W) * (east - west)).toFixed(5)
export const inBounds = ([x, y]: XY) => x >= 0 && x <= W && y >= 0 && y <= H
export const grid = ([x, y]: XY) =>
  Math.min(ny - 1, Math.max(0, Math.floor(y / dy))) * nx + Math.min(nx - 1, Math.max(0, Math.floor(x / dx)))
export const centre = (i: number): XY => [((i % nx) + 0.5) * dx, (Math.floor(i / nx) + 0.5) * dy]
export const sum = (a: number[]) => a.reduce((n, x) => n + x, 0)
export const sumMM = (a: number[]) => Math.round(sum(a) * 10) / 10
export const distance = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1])
export function nearest(p: XY, ps: XY[] = points) {
  let index = 0,
    best = Infinity
  ps.forEach((q, i) => {
    const d = distance(q, p)
    if (d < best) {
      best = d
      index = i
    }
  })
  return index
}
export const areas = [
  { name: 'Gangai Nagar', pt: toXY(12.9835252, 80.2159236) },
  { name: 'Dhandeeswaram', pt: toXY(12.9826389, 80.224188) },
  { name: 'Baby Nagar', pt: toXY(12.9803651, 80.2291946) },
  { name: 'Tansi Nagar', pt: toXY(12.9792091, 80.2240223) },
  { name: 'AGS Colony', pt: toXY(12.9789702, 80.2097046) },
  { name: 'Vijaynagar', pt: toXY(12.9757425, 80.2209882) },
  { name: 'VGP Selva Nagar', pt: toXY(12.9712216, 80.2211034) },
  { name: 'Venus Colony', pt: toXY(12.9743952, 80.2277223) },
].map((v) => ({ ...v, node: nearest(v.pt) }))
export const origins = areas.map((x) => x.node)
export const zoneFor = (p: XY) =>
  nearest(
    p,
    areas.map((v) => v.pt),
  )
export const cellZones = height.map((_, i) => zoneFor(centre(i)))
export const footprintZones = buildings.map((b) => cellZones[b[1][0]])
export const siteNames = ['Centre A', 'Centre B', 'Centre C', 'Centre D']
export const levels = ['Lower', 'Watch', 'High', 'Critical']
export const dataset = 'velachery-6204d560-v2'
export type Source = 'michaung' | 'dec15' | 'manual' | 'weather' | 'replay'
export type Scenario = {
  source: Source
  mm: number[]
  start: string
  hour: number
  drain: number
  history: boolean
  avoidHistory: boolean
  traffic: number
  limit: number
  seats: number
  water: number
  demand: number[]
  capacity: number[]
  active: boolean[]
  sites: number[]
  closed: number[]
  slow: number[]
  exclusions: number[]
  duration: number
  amount: number
}
export function initial(): Scenario {
  return {
    source: 'michaung',
    mm: [...rain.michaung.mm],
    start: '2023-12-04T00:00',
    hour: 24,
    drain: 4,
    history: true,
    avoidHistory: false,
    traffic: 1,
    limit: 15,
    seats: 24,
    water: 3,
    demand: [110, 85, 145, 160, 80, 210, 130, 80],
    capacity: [240, 260, 270, 220],
    active: [true, true, true, true],
    sites: [
      [12.9865, 80.2118],
      [12.9861, 80.2292],
      [12.9718, 80.2129],
      [12.978, 80.2321],
    ].map(([lat, lon]) => nearest(toXY(lat, lon))),
    closed: [],
    slow: [],
    exclusions: [],
    duration: 6,
    amount: 120,
  }
}
export const rainfall = (s: Scenario) =>
  s.source === 'manual'
    ? Array.from({ length: 24 }, (_, i) => (i < s.duration ? s.amount / s.duration : 0))
    : s.mm
export function selectSource(s: Scenario, key: 'manual' | 'michaung' | 'dec15') {
  if (key === 'manual')
    return { ...s, source: key, hour: s.duration, start: '', mm: Array(24).fill(0) } as Scenario
  return { ...s, source: key, mm: [...rain[key].mm], hour: 24, start: rain[key].date + 'T00:00' } as Scenario
}
export const weatherURL =
  'https://api.open-meteo.com/v1/forecast?latitude=12.978&longitude=80.221&hourly=precipitation&past_hours=24&forecast_hours=13&timezone=Asia%2FKolkata'
export const sources = {
  michaung: '4 Dec 2023 · ERA5',
  dec15: '2 Dec 2015 · ERA5',
  manual: 'Manual exercise',
  weather: 'Recent model · Open-Meteo',
  replay: 'Imported model · unverified',
}
export function readWeather(data: unknown, now: number) {
  const d = data as {
    utc_offset_seconds: number
    latitude: number
    longitude: number
    hourly_units: { precipitation: string }
    hourly: { time: string[]; precipitation: number[] }
  }
  if (
    !d ||
    d.utc_offset_seconds !== 19800 ||
    d.hourly_units?.precipitation !== 'mm' ||
    !Array.isArray(d.hourly?.time) ||
    !Array.isArray(d.hourly.precipitation) ||
    !Number.isFinite(d.latitude) ||
    !Number.isFinite(d.longitude) ||
    Math.abs(d.latitude - 12.978) > 0.3 ||
    Math.abs(d.longitude - 80.221) > 0.3
  )
    throw Error('Unexpected units, time zone or location.')
  const { time, precipitation } = d.hourly
  // No forecast hours beyond the last local hour that has completely elapsed.
  const end = Math.floor((now + 19800000) / 3600000) * 3600000 - 19800000
  const index = time.findIndex((t) => Date.parse(t + ':00+05:30') === end)
  if (index < 23) throw Error('The weather response is stale or missing hours.')
  const mm = precipitation.slice(index - 23, index + 1)
  if (
    mm.length !== 24 ||
    mm.some(
      (n, i) =>
        !Number.isFinite(n) ||
        n < 0 ||
        n > 500 ||
        Date.parse(time[index - 23 + i] + ':00+05:30') !== end - (23 - i) * 3600000,
    )
  )
    throw Error('Incomplete hourly rainfall. Previous exercise kept.')
  return { mm, start: time[index - 23], hour: 24, source: 'weather' as const }
}
export const sourceLabel = (s: Scenario) =>
  sources[s.source] +
  (s.start ? ' · ' + s.start.replace('T', ' ') + ' IST onward' : ' · ' + s.duration + ' h')
export function snapshot(s: Scenario) {
  return JSON.stringify(
    {
      format: 'CrisisRoute',
      version: 2,
      dataset,
      warning: 'Fictional exercise only. Do not use for emergency navigation.',
      scenario: s,
    },
    null,
    2,
  )
}
export function parse(text: string): Scenario {
  const invalid = () => {
    throw Error('Invalid or incompatible Velachery exercise. Previous settings kept.')
  }
  if (text.length > 100000) return invalid()
  let f
  try {
    f = JSON.parse(text)
  } catch {
    return invalid()
  }
  if (f?.format !== 'CrisisRoute' || f.version !== 2 || f.dataset !== dataset || !f.scenario) return invalid()
  const q = f.scenario,
    s = initial()
  for (const k of Object.keys(s) as (keyof Scenario)[]) {
    if (typeof q[k] !== typeof s[k]) return invalid()
    Object.assign(s, { [k]: q[k] })
  }
  const valid = (v: number, min: number, max: number) => Number.isInteger(v) && v >= min && v <= max
  const array = (v: number[], max: number, length?: number) =>
    Array.isArray(v) &&
    v.every((x) => valid(x, 0, max)) &&
    (length != null ? v.length === length : new Set(v).size === v.length)
  if (
    !Object.hasOwn(sources, s.source) ||
    !valid(s.hour, 0, 24) ||
    !valid(s.duration, 1, 24) ||
    !valid(s.amount, 0, 1000) ||
    !valid(s.drain, 0, 20) ||
    !valid(s.limit, 1, 120) ||
    !valid(s.seats, 1, 100) ||
    !valid(s.water, 1, 20) ||
    ![1, 1.5, 2, 3].includes(s.traffic) ||
    !array(s.demand, 9999, areas.length) ||
    !array(s.capacity, 9999, 4) ||
    !array(s.sites, points.length - 1, 4) ||
    new Set(s.sites).size !== 4 ||
    !Array.isArray(s.active) ||
    s.active.length !== 4 ||
    !s.active.every((x) => typeof x === 'boolean') ||
    !array(s.closed, roads.length - 1) ||
    !array(s.slow, roads.length - 1) ||
    !array(s.exclusions, height.length - 1) ||
    !Array.isArray(s.mm) ||
    s.mm.length !== 24 ||
    s.mm.some((v) => !Number.isFinite(v) || v < 0 || v > 500)
  )
    return invalid()
  if (s.source === 'michaung' || s.source === 'dec15') {
    const known = rain[s.source]
    if (s.start !== known.date + 'T00:00' || s.mm.some((v, i) => v !== known.mm[i])) return invalid()
  } else if (s.source === 'manual') {
    s.start = ''
  } else {
    if (!/^\d{4}-\d\d-\d\dT\d\d:00$/.test(s.start) || !Number.isFinite(Date.parse(s.start + ':00+05:30')))
      return invalid()
    s.source = 'replay'
  }
  return s
}
