import { assess, run, type Setup } from './core'
import { WARNING } from '../engine'

export const stressVersion = 'paired-intervention-59-1'
export const plans = ['Current controls', 'Clear local drains', 'Clear + at least 500 L/s'] as const
export type Metrics = {
  gap: number
  blocked: number
  stranded: number
  exposed: number
  areas: { name: string; exposure: number; gap: number }[]
}
type Pair = { baseline: Metrics; alternative: Metrics }
const tolerance = 1e-7
const counts = ['gap', 'blocked', 'stranded'] as const
const labels = ['District unmatched', 'Excluded segments', 'Stranded trips']
export function buildCases(s: Setup) {
  return [
    { name: 'Selected inputs', setup: { ...s } },
    { name: '80% of selected rain', setup: { ...s, scale: s.scale * .8 } },
    { name: '120% of selected rain', setup: { ...s, scale: s.scale * 1.2 } },
    {
      name: 'Compound stress',
      setup: { ...s, scale: s.scale * 1.2, block: Math.max(s.block, 90), outfall: Math.min(s.outfall, 15), capacity: s.capacity.map(n => Math.floor(n / 2)) },
    },
  ]
}

function valid(m: Metrics) {
  return counts.every(k => Number.isSafeInteger(m[k]) && m[k] >= 0) &&
    Number.isFinite(m.exposed) && m.exposed >= 0 &&
    m.areas.length > 0 && new Set(m.areas.map(a => a.name)).size === m.areas.length &&
    m.areas.every(a => a.name.length > 0 && Number.isFinite(a.exposure) && a.exposure >= 0 && Number.isSafeInteger(a.gap) && a.gap >= 0)
}

export function screen(pairs: Pair[]) {
  if (!pairs.length) throw Error('Missing paired cases')
  const cases = pairs.map(({ baseline: a, alternative: b }) => {
    if (!valid(a) || !valid(b) || a.areas.length !== b.areas.length ||
      a.areas.some((g, i) => g.name !== b.areas[i].name)) throw Error('Incompatible paired metrics')
    const delta = [
      ...counts.map((k,i) => ({ label: labels[i], value: b[k] - a[k], tolerance: 0 })),
      { label: 'District exposure', value: b.exposed - a.exposed, tolerance },
      ...a.areas.flatMap((g,i) => [
        { label: g.name + ' exposure', value: b.areas[i].exposure - g.exposure, tolerance },
        { label: g.name + ' unmatched', value: b.areas[i].gap - g.gap, tolerance: 0 },
      ]),
    ]
    return {
      worse: delta.filter(d => d.value > d.tolerance).map(d => d.label),
      better: delta.filter(d => d.value < -d.tolerance).map(d => d.label),
      delta: delta.map(({label,value}) => ({label,value})),
    }
  })
  const status: 'trade-off' | 'non-worsening' | 'no-benefit' = cases.some(c => c.worse.length) ? 'trade-off'
    : cases.some(c => c.better.length) ? 'non-worsening' : 'no-benefit'
  return { status, cases }
}
function measure(s: Setup, hour: number): Metrics {
  const a = assess(s, run(s), hour)
  return {
    gap: a.gap, blocked: a.blocked, stranded: a.stranded, exposed: a.exposed,
    areas: a.groups.map(g => ({ name: g.name, exposure: g.exposed, gap: g.gap })),
  }
}
export function evaluateRobustness(s: Setup, hour: number) {
  if (!Number.isInteger(hour) || hour < 0 || hour > 48) throw Error('Invalid exercise hour')
  const snapshot: Setup = structuredClone(s)
  const cases = buildCases(snapshot).map(({name,setup}) => {
    const settings = [setup, { ...setup, block: 0 }, { ...setup, block: 0, pump: Math.max(setup.pump, 500) }]
    const cache = new Map<string,Metrics>()
    return { name, setup, plans: settings.map((p,i) => {
      const key = p.block + '/' + p.pump
      if (!cache.has(key)) cache.set(key, measure(p,hour))
      return { name: plans[i], block: p.block, pump: p.pump, metrics: cache.get(key)! }
    }) }
  })
  const options = [1,2].map(i => ({
    name: plans[i], ...screen(cases.map(c => ({ baseline: c.plans[0].metrics, alternative: c.plans[i].metrics }))),
  }))
  return { warning: WARNING, version: stressVersion, scope: 'Hypothetical, unweighted cases; not a prediction, recommendation or confidence interval.', hour, snapshot, cases, options }
}
export type Robustness = ReturnType<typeof evaluateRobustness>
