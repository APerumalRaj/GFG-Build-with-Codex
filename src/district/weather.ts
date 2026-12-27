import storms from '../../data/south/storms.json'
import { WARNING } from '../engine'
export type Day = keyof typeof storms
export const days = Object.keys(storms).reverse() as Day[]
export const names: Record<Day, string> = {
  '2005-10-27': '27 Oct 2005',
  '2015-12-02': '2 Dec 2015',
  '2017-11-03': '3 Nov 2017',
  '2021-11-11': '11 Nov 2021',
  '2023-12-04': '4 Dec 2023',
  '2024-11-30': '30 Nov 2024',
  '2025-11-30': '30 Nov 2025',
}
export const url =
  'https://api.open-meteo.com/v1/forecast?latitude=12.9&longitude=80.226&hourly=precipitation&past_days=2&forecast_days=3&timezone=Asia%2FKolkata&models=gfs_global%2Cecmwf_ifs025'
export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)
export const round = (x: number) => Math.round(x * 10) / 10
export const fmt = (x: number) => Math.round(x).toLocaleString('en-IN')
export const localDay = (now: number) => new Date(now + 19800000).toISOString().slice(0, 10)
export type Forecast = { day: string; stamp: number; gfs: number[]; ecmwf: number[]; imported: boolean }
export type Inputs = {
  source: Day | 'forecast' | 'manual'
  hour: number
  drain: number
  mm: number
  duration: number
  previous: number
  scale: number
  method: 'mean' | 'gfs' | 'ecmwf'
  feed: Forecast | null
  relocate: number
  shelter: number
  assist: number
  water: number
  meals: number
  days: number
  seats: number
  staff: number
  vehicles: number
  cycle: number
  work: number
  school: number
  schoolSeats: number
  workSeats: number
  limit: number
  policy: number
  capacity: number[]
  manual: number[]
  closed: number[]
  slowed: number[]
  reports: number[]
  sites: number[]
  strict: boolean
}
export function initial(): Inputs {
  return {
    source: 'manual',
    hour: 12,
    drain: 4,
    mm: 180,
    duration: 12,
    previous: 35,
    scale: 100,
    method: 'mean',
    feed: null,
    relocate: 20,
    shelter: 65,
    assist: 30,
    water: 3,
    meals: 3,
    days: 2,
    seats: 24,
    staff: 8,
    vehicles: 12,
    cycle: 90,
    work: 1600,
    school: 450,
    schoolSeats: 2,
    workSeats: 1,
    limit: 25,
    policy: 0,
    capacity: [300, 500, 450, 350],
    manual: Array(8).fill(-1),
    closed: [],
    slowed: [],
    reports: [],
    sites: [],
    strict: false,
  }
}
const validSeries = (v: unknown): v is number[] =>
  Array.isArray(v) && v.length === 96 && v.every((x) => Number.isFinite(x) && x >= 0 && x <= 500)
export function weather(data: any, now: number): Forecast {
  const fail = () => {
    throw Error('No complete, dated forecast for both models. Previous inputs kept. Try manual rain.')
  }
  const tomorrow = localDay(now + 86400000)
  if (
    !data ||
    !Number.isFinite(data.latitude) ||
    Math.abs(data.latitude - 12.9) > 0.25 ||
    !Number.isFinite(data.longitude) ||
    Math.abs(data.longitude - 80.226) > 0.25 ||
    data.utc_offset_seconds !== 19800 ||
    !Array.isArray(data.hourly?.time)
  )
    return fail()
  const start = data.hourly.time.indexOf(tomorrow + 'T00:00') - 48
  if (start < 0) return fail()
  for (let i = 0; i < 96; i++)
    if (
      data.hourly.time[start + i] !==
      new Date(Date.parse(tomorrow + 'T00:00Z') + (i - 48) * 3600000).toISOString().slice(0, 16)
    )
      return fail()
  function take(name: string) {
    const key = 'precipitation_' + name
    if (data.hourly_units?.[key] !== 'mm' || !Array.isArray(data.hourly[key])) return fail()
    const v = data.hourly[key].slice(start, start + 96)
    if (!validSeries(v)) return fail()
    return v
  }
  return { day: tomorrow, gfs: take('gfs_global'), ecmwf: take('ecmwf_ifs025'), stamp: now, imported: false }
}
export function label(s: Inputs) {
  if (s.source === 'manual') return 'Manual storm · ' + s.duration + ' h'
  if (s.source === 'forecast')
    return (s.feed?.imported ? 'Imported scenario · ' : 'Model run · ') + s.feed?.day + ' IST'
  return 'ERA5 · ' + names[s.source] + ' IST'
}
export function rainfall(s: Inputs) {
  let a: number[]
  if (s.source === 'manual')
    a = Array.from({ length: 96 }, (_, i) =>
      i < 48 ? s.previous / 48 : i < 48 + s.duration ? s.mm / s.duration : 0,
    )
  else if (s.source === 'forecast' && s.feed) {
    const f = s.feed
    a = s.method === 'mean' ? f.gfs.map((v, i) => (v + f.ecmwf[i]) / 2) : f[s.method]
  } else if (s.source !== 'forecast') {
    const d = storms[s.source]
    const off = (Date.parse(s.source) - Date.parse(d.first)) / 3600000
    a = d.values.slice(off - 48, off + 48)
  } else throw Error('Missing forecast')
  return a.map((v, i) => (i < 48 ? v : (v * s.scale) / 100))
}
export const version = 'sholinganallur-64x62-dec27-v3'
export const pack = (s: Inputs) => JSON.stringify({ warning: WARNING, version, inputs: s }, null, 2)
export const ranges = {
  hour: [0, 48],
  drain: [0, 20],
  mm: [0, 750],
  duration: [1, 24],
  previous: [0, 750],
  scale: [50, 200],
  relocate: [0, 100],
  shelter: [0, 100],
  assist: [0, 100],
  water: [1, 25],
  meals: [1, 6],
  days: [1, 14],
  seats: [1, 100],
  staff: [0, 100],
  vehicles: [0, 500],
  cycle: [15, 360],
  work: [0, 20000],
  school: [0, 20000],
  schoolSeats: [1, 80],
  workSeats: [1, 80],
  limit: [1, 180],
  policy: [0, 3],
} as const
export function unpack(str: string, nodes: number, roads: number): Inputs {
  const fail = () => {
    throw Error('Invalid Sholinganallur exercise. The current plan is unchanged.')
  }
  if (str.length > 120000) return fail()
  let data
  try {
    data = JSON.parse(str)
  } catch {
    return fail()
  }
  if (data?.version !== version || !data.inputs) return fail()
  const q = data.inputs,
    s = initial()
  const int = (x: number, l: number, h: number) => Number.isInteger(x) && x >= l && x <= h
  for (const [key, [lo, hi]] of Object.entries(ranges)) if (!int(q[key], lo, hi)) return fail()
  if (
    ![...days, 'manual', 'forecast'].includes(q.source) ||
    !['mean', 'gfs', 'ecmwf'].includes(q.method) ||
    typeof q.strict !== 'boolean'
  )
    return fail()
  function list(arr: number[], l: number, h: number, size?: number) {
    return (
      Array.isArray(arr) &&
      arr.every((x) => int(x, l, h)) &&
      (size !== undefined ? arr.length === size : new Set(arr).size === arr.length)
    )
  }
  if (
    !list(q.closed, 0, roads - 1) ||
    !list(q.slowed, 0, roads - 1) ||
    !list(q.reports, 0, 3967) ||
    !list(q.manual, -1, 99999, 8) ||
    !list(q.capacity, 0, 10000, 4) ||
    !list(q.sites, 0, nodes - 1) ||
    ![0, 4].includes(q.sites.length)
  )
    return fail()
  if (q.feed !== null) {
    const f = q.feed
    if (
      !f ||
      !validSeries(f.gfs) ||
      !validSeries(f.ecmwf) ||
      !int(f.stamp, 1, 4102444800000) ||
      f.day !== localDay(f.stamp + 86400000)
    )
      return fail()
    q.feed = { day: f.day, stamp: f.stamp, gfs: f.gfs, ecmwf: f.ecmwf, imported: true }
  } else if (q.source === 'forecast') return fail()
  for (const k of Object.keys(s)) Object.assign(s, { [k]: q[k] })
  return s
}
