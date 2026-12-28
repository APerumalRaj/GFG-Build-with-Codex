// The reporting target is a current RA code, not rain depth or a field flood label.
export type RainSample = { start: string; g: number; e: number; y: number | null }
const hour = 3600000
export const when = (s: string) => Date.parse(s + '+05:30')
export function period(start: string) {
  const d = start.slice(0, 10)
  if (d < '2026-01-02' || d > '2026-12-14') throw Error('Out of archive')
  if (d <= '2026-05-29') return 'initial'
  if (d < '2026-06-01') return 'buffer'
  if (d <= '2026-07-29') return 'feedback'
  if (d < '2026-08-01') return 'buffer'
  if (d < '2026-10-01') return 'first'
  if ((d >= '2026-10-20' && d <= '2026-10-25') || (d >= '2026-11-01' && d <= '2026-11-04')) return 'cases'
  return 'second'
}
export function group(r: RainSample) {
  if (![r.g, r.e].every((v) => Number.isFinite(v) && v >= 0)) throw Error('Invalid forecast')
  const mm = (r.g + r.e) / 2
  return (mm < 0.1 ? 0 : mm < 1 ? 2 : mm < 5 ? 4 : 6) + Number(Math.min(r.g, r.e) >= 0.1)
}
export type Prediction = RainSample & {
  y: number
  fixed: number
  p: number
  climate: number
  window: 'first' | 'second'
}
export function fitRain(data: RainSample[]) {
  const seen = new Set<string>()
  const rows = data
    .map((r) => {
      const t = when(r.start)
      if (
        !/^2026-\d\d-\d\dT(00|06|12|18):00$/.test(r.start) ||
        !Number.isFinite(t) ||
        new Date(t + 330 * 60000).toISOString().slice(0, 16) !== r.start ||
        seen.has(r.start) ||
        ![0, 1, null].includes(r.y)
      )
        throw Error('Invalid or duplicate observation')
      seen.add(r.start)
      return { ...r, t, bin: group(r), fold: period(r.start) }
    })
    .sort((a, b) => a.t - b.t)
  const totals = Array(8).fill(0) as number[],
    rain = totals.slice()
  const initial = rows.filter((r) => r.fold === 'initial' && r.y !== null)
  for (const r of initial) {
    totals[r.bin]++
    rain[r.bin] += r.y!
  }
  if (!initial.length) throw Error('No training data')
  const fixed = rain.map((v, i) => (v + 1) / (totals[i] + 2))
  const climate = (rain.reduce((v, y) => v + y, 0) + 1) / (initial.length + 2)
  // Expose how one observed error changes a future estimate. The current label never enters its own prediction.
  const updates = rows.filter((r) => r.fold === 'feedback' && r.y !== null)
  function before(bin: number, cut: number) {
    const valid = updates.filter((r) => r.bin === bin && r.t + 54 * hour <= cut && r.t >= cut - 60 * 24 * hour)
    const n = valid.length
    const p = (12 * fixed[bin] + valid.reduce((v, r) => v + r.y!, 0)) / (12 + n)
    return { p, n }
  }
  const steps = updates.map((r) => {
    const { p, n } = before(r.bin, r.t)
    return { ...r, p, n, error: r.y! - p, after: p + (r.y! - p) / (13 + n) }
  })
  const freeze = when('2026-08-01T00:00')
  const learned = fixed.map((_, i) => before(i, freeze).p)
  const predictions: Prediction[] = []
  for (const r of rows) {
    if ((r.fold === 'first' || r.fold === 'second') && r.y !== null) {
      predictions.push({
        start: r.start,
        g: r.g,
        e: r.e,
        y: r.y,
        window: r.fold,
        climate,
        fixed: fixed[r.bin],
        p: learned[r.bin],
      })
    }
  }
  const counts = Object.fromEntries(
    ['initial', 'feedback', 'buffer', 'cases', 'first', 'second'].map((f) => {
      const bucket = rows.filter((r) => r.fold === f)
      return [f, { n: bucket.length, missing: bucket.filter((r) => r.y === null).length }]
    }),
  )
  return { fixed, learned, climate, steps, predictions, counts, totals }
}
export function scoreRain(rows: Prediction[], key: 'p' | 'fixed' | 'climate', cut = 0.5) {
  if (!rows.length) return null
  let hits = 0,
    misses = 0,
    extra = 0,
    loss = 0
  for (const r of rows) {
    const v = r[key]
    if (!Number.isFinite(v) || v < 0 || v > 1 || ![0, 1].includes(r.y)) throw Error('Bad score input')
    loss += (v - r.y) ** 2
    if (r.y) {
      if (v >= cut) hits++
      else misses++
    } else if (v >= cut) extra++
  }
  return { n: rows.length, hits, misses, extra, brier: loss / rows.length }
}
export function scoreWindow(rows: Prediction[], window: 'first' | 'second', cut = 0.5) {
  const test = rows.filter((r) => r.window === window)
  const fixed = scoreRain(test, 'fixed', cut),
    learner = scoreRain(test, 'p', cut),
    climate = scoreRain(test, 'climate', cut)
  if (!fixed || !learner || !climate) return null
  const blocks = new Map<number, { sum: number; n: number }>()
  const base = when(window === 'first' ? '2026-08-01T00:00' : '2026-10-01T00:00')
  for (const r of test) {
    const k = Math.floor((when(r.start) - base) / (7 * 24 * hour))
    const block = blocks.get(k) ?? { sum: 0, n: 0 }
    block.n++
    block.sum += (r.y - r.fixed) ** 2 - (r.y - r.p) ** 2
    blocks.set(k, block)
  }
  const pairs = Array.from(blocks.values())
  let seed = 5108
  const sample = Array.from({ length: 2000 }, () => {
    let sum = 0,
      n = 0
    for (let k = 0; k < pairs.length; k++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const block = pairs[Math.floor((seed / 4294967296) * pairs.length)]
      sum += block.sum
      n += block.n
    }
    return sum / n
  }).sort((a, b) => a - b)
  const gain = fixed.brier - learner.brier
  return {
    fixed,
    learner,
    climate,
    blocks: pairs.length,
    gain,
    low: sample[49],
    high: sample[1949],
    screen: pairs.length >= 2 && gain >= 0.02 && sample[49] > 0 && learner.misses <= fixed.misses,
  }
}

function vector(r: RainSample) {
  const angle = (Number(r.start.slice(11, 13)) * Math.PI) / 12
  return [1, Math.log1p(r.g), Math.log1p(r.e), Math.sin(angle), Math.cos(angle)]
}
function logistic(x: number[], weights: number[]) {
  return 1 / (1 + Math.exp(-x.reduce((v, k, i) => v + k * weights[i], 0)))
}
function fitLogit(train: RainSample[]) {
  if (!train.length) throw Error('No valid training rows')
  const inputs = train.map((r) => ({ x: vector(r), y: r.y! }))
  let weights = [0, 0, 0, 0, 0]
  for (let step = 0; step < 400; step++) {
    const grad = [0, 0, 0, 0, 0]
    for (const { x, y } of inputs) {
      const residual = y - logistic(x, weights)
      for (let j = 0; j < 5; j++) grad[j] += x[j] * residual
    }
    weights = weights.map((v, i) => v + 0.3 * (grad[i] / inputs.length - (i ? 0.02 * v : 0)))
  }
  return weights
}
export function transfer(data: RainSample[]) {
  const original = fitRain(data)
  const rows = data
    .filter((r) => r.y !== null)
    .slice()
    .sort((a, b) => a.start.localeCompare(b.start))
  const train = rows.filter((r) => period(r.start) === 'initial')
  const feedback = rows.filter((r) => period(r.start) === 'feedback')
  const before = fitLogit(train)
  const after = fitLogit([...train, ...feedback])
  const preds = original.predictions.map((r) => ({ ...r, p: logistic(vector(r), after) }))
  const initialOnly = preds.map((r) => ({ ...r, fixed: logistic(vector(r), before) }))
  return {
    counts: original.counts,
    before,
    after,
    comparisons: (['first', 'second'] as const).map((fold) => ({
      vsTable: scoreWindow(preds, fold, 0.2),
      vsInitial: scoreWindow(initialOnly, fold, 0.2),
    })),
  }
}
