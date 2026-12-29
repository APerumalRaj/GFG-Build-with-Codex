import { WARNING } from '../engine'
import data from '../../data/flow/levelsTest54.json'
import fit from '../../data/flow/levelsFit54.json'
import original from '../../data/flow/levelsFit53.json'

export const stats54 = data.sites
export const locked54 = fit.sites
export type Station54 = keyof typeof stats54
export const stations54 = Object.keys(stats54) as Station54[]
export const periods54 = { A: '15 May – 25 Jun 2026', B: '3 Jul – 17 Aug 2026' }
export const keys54 = ['A', 'B'] as const
export type Period54 = keyof typeof periods54
type Result = (typeof stats54)[Station54][Period54]
export const instrument54 = (k: Station54) => original[k].name + ' ' + original[k].kind
export const methods54 = [
  'Latest reading',
  'V5.3 level history',
  'V5.3 with rain',
  '7-day median',
  '1-hour median',
  'Median midpoint',
  'V5.4',
]
export const rules54 = ['Latest reading', '7-day median', '1-hour median', 'Median midpoint']
export const slices54 = {
  all: 'All paired days',
  changed: 'Reading changed',
  wet: 'Forecast ≥5 mm',
  nonzero: 'Nonzero endpoints',
  large: 'Large changes',
}
export type Slice54 = keyof typeof slices54
export const parts54 = Object.keys(slices54) as Slice54[]
const scored = stations54.flatMap((k) => keys54.map((p) => stats54[k][p]))
const sum = (f: (v: Result) => number) => scored.reduce((x, v) => x + f(v), 0)
export const summary54 = {
  n: sum((v) => v.n),
  possible: sum((v) => v.n + v.bad.target + v.bad.issue + v.bad.forecast),
  changed: sum((v) => v.changed),
  wet: sum((v) => v.wet),
  large: sum((v) => v.large),
  nonzero: sum((v) => v.nonzero),
  sites: stations54.filter((k) => keys54.every((p) => stats54[k][p].passed)).length,
  available: sum((v) => Number(v.n > 0)),
  total: scored.length,
}
export function summaryCase(v: Result, k: Slice54) {
  switch (k) {
    case 'changed':
      return { n: v.changed, values: v.changedMae }
    case 'wet':
      return { n: v.wet, values: v.wetMae }
    case 'large':
      return { n: v.large, values: v.largeMae }
    case 'nonzero':
      return { n: v.nonzero, values: v.nonzeroMae }
    default:
      return { n: v.n, values: v.mae }
  }
}
export function tally54(index: number, subset: Slice54 = 'all') {
  const counts = [0, 0, 0]
  for (const v of scored) {
    const { values } = summaryCase(v, subset)
    if (values) {
      const gain = values[index] - values[6]
      counts[gain > 1e-12 ? 0 : gain < -1e-12 ? 2 : 1]++
    }
  }
  return counts
}
export const fixed54 = (v: number) => v.toFixed(5)
export const change54 = (old: number, next: number) => (old > 0 ? (1 - next / old) * 100 : null)
export function relative54(old: number, next: number) {
  const g = change54(old, next)
  if (Math.abs(next - old) < 1e-12) return 'Same error'
  if (g == null) return 'Zero reference'
  return Math.abs(g).toFixed(1) + '% ' + (g > 0 ? 'lower' : 'higher')
}

type Series = readonly (number | null)[]
function median54(v: number[]) {
  const z = v.slice().sort((a, b) => a - b),
    i = Math.floor(z.length / 2)
  return z.length % 2 ? z[i] : (z[i - 1] + z[i]) / 2
}
export function estimate54(k: Station54, daily: Series, hourly: Series) {
  if (!Object.hasOwn(locked54, k) || daily.length !== 7 || hourly.length !== 5 || daily[0] !== hourly[0])
    throw Error('Check the day, instrument and reading slots.')
  const current = daily[0]
  if (current == null || hourly[4] == null) throw Error('Both 10:00 and 11:00 readings are required.')
  const d = daily.filter((v): v is number => v != null)
  const h = hourly.filter((v): v is number => v != null)
  const available = [...h, ...d.slice(1)]
  if (available.some((x) => !Number.isFinite(x) || Math.abs(x) > 1e6 || [-9999, -999, -99, 9999].includes(x)))
    throw Error('Invalid or missing-value code. Check all readings.')
  const rule = locked54[k].rule
  const day = d.length >= 4 ? median54(d) : current
  const hour = h.length >= 3 ? median54(h) : current
  const fallback = ((rule === 1 || rule === 3) && d.length < 4) || ((rule === 2 || rule === 3) && h.length < 3)
  return {
    value: [current, day, hour, (day + hour) / 2][rule],
    rule,
    current,
    day,
    hour,
    fallback,
    flat: available.every((x) => x === current),
    zero: available.includes(0),
    days: d.length,
    samples: h.length,
  }
}

function shiftDay(day: string, delta: number) {
  const stamp = Date.parse(day + 'T00:00:00Z')
  if (
    !/^20\d{2}-\d{2}-\d{2}$/.test(day) ||
    !Number.isFinite(stamp) ||
    new Date(stamp).toISOString().slice(0, 10) !== day
  )
    throw Error('Choose a valid issue day.')
  return new Date(stamp + delta * 86400000).toISOString().slice(0, 10)
}
export function slots54(day: string) {
  return [
    '11:00',
    '10:45',
    '10:30',
    '10:15',
    '10:00',
    ...Array.from({ length: 6 }, (_, i) =>
      day ? shiftDay(day, -1 - i) + ' · 11:00' : 'Day −' + (1 + i) + ' · 11:00',
    ),
  ]
}
export function manual54(id: Station54, day: string, entries: string[], now: number) {
  const target = shiftDay(day, 1)
  if (!Number.isSafeInteger(now) || Date.parse(day + 'T11:00:00+05:30') > now)
    throw Error('Wait until 11:00 IST on the issue day.')
  if (entries.length !== 11) throw Error('Use the eleven dated reading slots.')
  const inputs = entries.map((s) => {
    const v = s.trim()
    if (!v) return null
    if (!/^-?\d{1,7}(\.\d{1,6})?$/.test(v))
      throw Error('Use plain decimal readings, with up to six decimal places.')
    return Number(v)
  })
  return { ...estimate54(id, [inputs[0], ...inputs.slice(5)], inputs.slice(0, 5)), target }
}

export function report54() {
  const f = summary54
  const lines = [
    'CrisisRoute V5.4 · Next-day instrument study',
    WARNING,
    'Native instrument units only. No verified road depth, safety or flood probability.',
    'Target 11:00 IST next day. Historical reconstruction. Forecast rain is regional and unverified.',
    f.n +
      ' of ' +
      f.possible +
      ' station-days. Sites passing both research screens ' +
      f.sites +
      ' of ' +
      stations54.length +
      '. No promotion.',
    'Mean absolute error. Smaller values within one comparison are better. Do not average instruments.',
    'Order • ' + methods54.join(' / '),
    'Changed excludes flat pairs. Large changes meet the training 90th percentile and exceed zero.',
    'Forecast ≥5 mm uses mean model totals. Nonzero excludes zero at either issue endpoint or target.',
    'Reference intervals use 4,000 weekly block resamples, all paired days only. Positive means lower V5.4 error.',
  ]
  for (const j of [0, 2, 3])
    lines.push('Against ' + methods54[j] + ' · lower / tied / higher ' + tally54(j).join(' / '))
  for (const k of stations54) {
    const c = locked54[k]
    lines.push(
      '',
      instrument54(k) +
        ' · ' +
        rules54[c.rule] +
        ' · training ' +
        c.train.n +
        ' · calibration ' +
        c.cal.n +
        ' · change threshold ' +
        fixed54(c.train.p90),
    )
    for (const p of keys54) {
      const v = stats54[k][p]
      lines.push(
        periods54[p] +
          ' · ' +
          v.n +
          ' pairs · missing at issue ' +
          v.bad.issue +
          ', target ' +
          v.bad.target +
          ', forecast ' +
          v.bad.forecast,
      )
      if (!v.n) {
        lines.push('Unavailable')
        continue
      }
      for (const key of parts54) {
        const { n, values } = summaryCase(v, key)
        lines.push(slices54[key] + ' (' + n + ') · ' + (values ? values.map(fixed54).join(' / ') : 'Unavailable'))
      }
      lines.push(
        '90th percentile · ' + v.p90?.map(fixed54).join(' / '),
        'Largest miss · ' + v.maximum?.map(fixed54).join(' / '),
      )
      v.ci.forEach((ci, i) =>
        lines.push('95% interval vs ' + methods54[i * 2] + ' · ' + ci?.map(fixed54).join(' to ')),
      )
      lines.push('Weekly blocks ' + v.blocks + ' · research screen ' + (v.passed ? 'met' : 'unmet'))
    }
  }
  return lines.join('\n') + '\n'
}
