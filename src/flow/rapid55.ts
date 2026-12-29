import { WARNING } from '../engine'
import fit from '../../data/flow/rapidFit55.json'
import archive from '../../data/flow/rapidTest55.json'
import november from '../../data/flow/novemberTest55.json'
import guidance from '../../data/flow/forecastTest55.json'
type Score = {
  n: number
  hits: number
  miss: number
  false: number
  cost: number
  brier: number | null
  onset: number[]
  severe: number[]
  high: number[]
}
type Group = {
  possible: number
  scores: Score[]
  worst: null | { site: number; t: string; diff: number; p: number }
}
type Trace = {
  site: number
  t: string
  diff: number
  feet: number | null
  prob: number[]
  onset: boolean
  event: boolean
  severe: boolean
  wet?: boolean
  missing?: boolean
}
export type Study = {
  total: Group
  sites: Group[]
  trace: Trace[]
  screen: boolean
  ci?: null | { blocks: number; dry: number[]; season: number[] }
}
export const study55: Study[] = [...archive, ...november, ...guidance]
export const sites55 = fit.names
export const volumes = fit.volumes
export const periods55 = [
  '2014 and 2016',
  '2018 to 3 Dec 2020',
  '7–14 Dec 2022 · Mandous',
  '14–21 Oct 2024',
  '6–17 Nov 2021',
  '16–27 Nov 2022',
  '1–25 Nov 2026',
  '26 Nov–20 Dec 2026',
]
export const trials55 = [
  'Initial test',
  'Initial test',
  'Storm replay',
  'Storm replay',
  'Flow comparison',
  'Flow comparison',
  'Forecast comparison',
  'Forecast comparison',
]
export const methods55 = (i: number) => [
  'Always quiet',
  'Repeat yesterday',
  'Local rain ≥25 mm',
  'Seasonal rate',
  'Model without rain',
  'Rain + storage',
  ...(i < 4
    ? []
    : i < 6
      ? ['Rule without flows', 'Rain + flow rule']
      : ['Model + room', 'Model + room + forecast']),
]
export const pct = (a: number, b: number) => (b ? ((a / b) * 100).toFixed(1) + '%' : 'Unknown')
export const outcome = (event: boolean, flag: boolean) =>
  event ? (flag ? 'Hit' : 'Miss') : flag ? 'False flag' : 'Quiet'
export const flagged = (r: Trace, m: number) => r.prob[m] >= (fit.cutoffs[m] ?? 0.5)
export const compare55 = (r: Trace, m: number) => outcome(r.event, flagged(r, m))
export const change = (n: number) => (n > 0 ? '+' : '') + n.toFixed(2)
export function report55() {
  const lines = [
    'CrisisRoute V5.5 | Historical reservoir review',
    WARNING,
    'Reservoir storage trials only. No road depths, route decisions or actual alerts.',
    'Event = net gain of at least 1% of reference volume on next report. First = prior day below that threshold.',
    'Height check = rise of at least 0.50 ft. MCFT means million cubic feet. Missing observations excluded.',
    'Cutoff 0.21 for rain + storage. Cost = 5 times missed events plus false flags. All research screens failed.',
    'No manual measurements included. CMWSSB, Sudalai Rajkumar v5 and Open-Meteo. See V55 protocols.',
  ]
  study55.forEach((w, i) => {
    lines.push('', trials55[i] + ' | ' + periods55[i])
    ;[w.total, ...w.sites].forEach((group, s) => {
      lines.push(s === 0 ? 'All reservoirs' : sites55[s - 1])
      group.scores.forEach((a, m) => {
        lines.push(
          [
            methods55(i)[m],
            `coverage ${a.n}/${group.possible}`,
            `hits ${a.hits}`,
            `missed ${a.miss}`,
            `false ${a.false}`,
            `first ${a.onset.join('/')}`,
            `severe ${a.severe.join('/')}`,
            `precision ${pct(a.hits, a.hits + a.false)}`,
            `recall ${pct(a.hits, a.hits + a.miss)}`,
            `cost ${a.cost}`,
            m >= 3 && m <= 5 ? 'Brier ' + (a.brier?.toFixed(6) ?? 'unknown') : 'binary decision',
            a.high[3] ? `height hits ${a.high[0]}/${a.high[1]}, false ${a.high[2]}` : 'height unavailable',
          ].join(' | '),
        )
      })
    })
  })
  return lines.join('\n')
}
export const fields55 = {
  ground: 'Road elevation (cm)',
  level: 'Water elevation at road (cm)',
  depth: 'Measured road depth (cm)',
  tolerance: 'Error per reading (± cm)',
  rain: 'Local rain in prior hour (mm)',
  invert: 'Outlet floor (cm)',
  crown: 'Outlet top (cm)',
  tail: 'Downstream water (cm)',
  flow: 'Measured flow (L/s)',
  capacity: 'Design capacity (L/s)',
}
export type Survey = Record<keyof typeof fields55, string> & { stamp: string; confirmed: boolean }
export const blank55: Survey = {
  ground: '',
  level: '',
  depth: '',
  tolerance: '',
  rain: '',
  invert: '',
  crown: '',
  tail: '',
  flow: '',
  capacity: '',
  stamp: '',
  confirmed: false,
}
const fail = (error: string) => ({ error }) as const
export function survey55(form: Survey, now: number) {
  const t = Date.parse(form.stamp + ':00+05:30')
  if (!Number.isFinite(t) || t > now || new Date(t + 19800000).toISOString().slice(0, 16) !== form.stamp)
    return fail('Use a valid measurement time in IST, no later than now.')
  if (!form.confirmed) return fail('Confirm survey, timing and reference before comparing readings.')
  const present = (key: keyof typeof fields55) => form[key].trim() !== ''
  const pipe = present('invert') || present('crown') || present('tail')
  const discharge = present('flow') || present('capacity')
  if (discharge && !pipe) return fail('Complete the outlet survey before checking flow.')
  for (const k of Object.keys(fields55) as (keyof typeof fields55)[]) {
    const v = form[k].trim()
    const required =
      ['ground', 'level', 'depth', 'tolerance'].includes(k) ||
      (pipe && ['invert', 'crown', 'tail'].includes(k)) ||
      (discharge && ['flow', 'capacity'].includes(k))
    if (!v && !required) continue
    const height = ['ground', 'level', 'invert', 'crown', 'tail'].includes(k)
    const limit = height ? 100000 : k === 'rain' || k === 'tolerance' ? 1000 : k === 'depth' ? 10000 : 100000000
    if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(v) || Math.abs(Number(v)) > limit || (!height && Number(v) < 0))
      return fail('Check ' + fields55[k] + '. Use a decimal measurement within the supported range.')
  }
  const n = (k: keyof typeof fields55) => Number(form[k])
  const delta = n('level') - n('ground'),
    e = n('tolerance'),
    d = n('depth')
  const low = Math.max(0, delta - 2 * e),
    high = Math.max(0, delta + 2 * e)
  if (pipe && n('crown') <= n('invert')) return fail('Outlet top must be above its floor.')
  if (discharge && n('capacity') <= 0) return fail('Design capacity must be positive.')
  const y = n('tail'),
    b = n('invert'),
    c = n('crown')
  const outlet = !pipe
    ? null
    : y - b < -2 * e
      ? 'Below invert'
      : y - c > 2 * e
        ? 'Above crown'
        : y - b > 2 * e && y - c < -2 * e
          ? 'Partly covered'
          : 'Near a boundary'
  const load = discharge ? (100 * n('flow')) / n('capacity') : null
  if (load !== null && !Number.isFinite(load)) return fail('Check flow and capacity.')
  return {
    low,
    high,
    agreement: d + e + 1e-9 >= low && d - e - 1e-9 <= high,
    outlet,
    load,
    rain: present('rain') ? n('rain') : null,
  }
}
