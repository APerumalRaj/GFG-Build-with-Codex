import { defaults, run, assess, type Simulation, type Setup, cells } from './core'
import { WARNING } from '../engine'
import stage from './canal63.json'

export const hours = [3, 6, 12, 24, 48]
export const storms: { label: string; pattern: number[] | null }[] = [
  { label: 'Reference storm', pattern: null },
  { label: 'Early burst', pattern: [37, 23, 11, 5] },
  { label: 'Two bursts', pattern: [6, 16, 1, 0, 0, 2, 33, 27, 9] },
  { label: 'Steady rain', pattern: Array(18).fill(8.5) },
  { label: 'Dry control', pattern: [] },
]
const factors = [
  [
    'As drawn',
    'Survey network · 20 mm/h inlet limit, 45% blockage in Vijaynagar and 70% outlet availability.',
    {},
  ],
  ['Inlets shut', 'No mapped capture. Assumed background drainage remains.', { inlet: 0 }],
  [
    'Inferred links',
    'Include hypothetical drain connections. Their existence is unverified.',
    { drainMode: 'extended' },
  ],
  ['Blockage cleared', 'Reduce the assumed 45% blockage in Vijaynagar to zero.', { block: 0 }],
  ['Downhill flow off', 'Stop overland transfer between cells. Keep pipe flow enabled.', { mobility: 0 }],
  ['Pond storage off', 'Remove the assumed 120 mm storage allowance on mapped water cells.', { pond: 0 }],
  [
    'Outlets shut',
    'Reduce availability from 70% to zero for outlets and background drainage.',
    { outfall: 0 },
  ],
  ['No earlier rain', 'Remove 24 mm of prior rain from the soil saturation calculation.', { prior: 0 }],
] as const

export function versions(index: number): Setup[] {
  if (!Number.isInteger(index) || !storms[index]) throw Error('Unknown storm')
  const { label, pattern } = storms[index]
  const base = defaults('survey')
  if (pattern !== null) {
    base.replay = { label, start: 'H+0', rain: pattern.concat(Array(48 - pattern.length).fill(0)) }
    base.duration = pattern.length || 1
    base.mm = pattern.reduce((x, y) => x + y, 0)
  }
  return factors.map(([, , change]) => ({ ...base, ...change }))
}

type Tick = Simulation['timing'][number]
function ledger(t: Tick) {
  const { raw, loss, discharge, pumping, boundary, stored } = t
  const accounted = stored + boundary + discharge + loss + pumping
  return { raw, loss, discharge, pumping, boundary, stored, residual: raw - accounted }
}
export function inspect(sim: Simulation) {
  if (sim.timing.length !== 49) throw Error('Incomplete 48-hour simulation')
  let worst = 0
  sim.timing.forEach((t, h) => {
    const d = t.drain
    if (!d || t.t !== h || t.pressure.length !== cells) throw Error('Missing clock, drain or map cells')
    const volumes = [
      t.raw,
      t.loss,
      t.discharge,
      t.pumping,
      t.boundary,
      t.stored,
      t.through,
      t.net,
      d.held,
      d.captured,
      d.released,
      d.returned,
      d.overflow,
      ...d.contents,
      ...t.entered,
      ...t.left,
    ]
    const bad = (n: number) => !Number.isFinite(n) || n < 0
    if (volumes.some(bad) || t.pressure.some(bad)) throw Error('Invalid water state at H+' + h)
    const residual = Math.abs(ledger(t).residual)
    if (!Number.isFinite(residual) || residual > 0.01) throw Error('Water balance failed at H+' + h)
    worst = Math.max(worst, residual)
  })
  return worst
}
export function rank(changes: number[]) {
  const max = Math.max(0, ...changes.map(Math.abs))
  return changes.flatMap((v, i) => (max && Math.abs(v) === max ? [i] : []))
}
export function evaluateCase(setup: Setup, i: number) {
  const sim = run(setup),
    residual = inspect(sim)
  const frames = hours.map((hour) => {
    const a = assess(setup, sim, hour)
    return {
      hour,
      gap: a.gap,
      blocked: a.blocked,
      exposed: Math.round(a.exposed),
      local: a.groups.map((g) => ({ name: g.name, gap: g.gap, exposed: Math.round(g.exposed) })),
      ledger: ledger(a.t),
    }
  })
  const [label, detail, change] = factors[i]
  return { label, detail, change, rain: sim.rain, residual, frames }
}
type Case = ReturnType<typeof evaluateCase>
export function summarize(cases: Case[], frame: number) {
  const baseline = cases[0].frames[frame]
  const rows = cases.slice(1).map((c, i) => {
    const result = c.frames[frame]
    const path = c.frames.map((f, k) => f.gap - cases[0].frames[k].gap)
    return {
      id: i + 1,
      label: c.label,
      detail: c.detail,
      result,
      delta: result.gap - baseline.gap,
      blocked: result.blocked - baseline.blocked,
      exposed: result.exposed - baseline.exposed,
      path,
      reversal: path.some((v) => v > 0) && path.some((v) => v < 0),
      local: result.local.map((g, j) => ({ ...g, change: g.gap - baseline.local[j].gap })),
    }
  })
  const leaders = rank(rows.map((r) => r.delta)).map((i) => rows[i].label)
  return { baseline, rows, leaders }
}
export function collect(index: number, cases: Case[]) {
  if (cases.length !== factors.length || cases.some((c, i) => c.label !== factors[i][0]))
    throw Error('Incomplete contrast')
  return { index, storm: storms[index].label, cases, views: hours.map((_, k) => summarize(cases, k)) }
}
export function contrast(index: number) {
  return collect(index, versions(index).map(evaluateCase))
}
export function report(result: ReturnType<typeof contrast>, frame: number, id: number) {
  const view = result.views[frame]
  if (!view.rows.some((row) => row.id === id)) throw Error('Unknown factor')
  return JSON.stringify(
    {
      version: 'CR-23',
      warning: WARNING,
      storm: result.storm,
      selectedHour: hours[frame],
      selected: result.cases[id].label,
      settings: versions(result.index)[0],
      units: {
        rain: 'hourly mm',
        gap: 'unmatched simulated shelter requests',
        blocked: 'excluded road segments',
        exposed: 'modeled people at or above 30 mm excess storage',
        ledger: 'cumulative m³ and remaining storage',
        stage: 'native instrument units, datum and publication time unknown',
      },
      limits:
        'Independent simulations, no street labels. Rank by absolute change in requests. Zero sensor meaning unverified. Research hold.',
      views: result.views,
      checks: result.cases.map((c) => ({
        label: c.label,
        change: c.change,
        rain: c.rain,
        worstAbsoluteResidual: c.residual,
        snapshots: 49,
      })),
      stage,
    },
    null,
    2,
  )
}
