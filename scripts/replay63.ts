import { contrast, storms } from '../src/flow/calibration63'
const results = storms.map((_, i) => {
  const r = contrast(i)
  return {
    storm: r.storm,
    maxResidual: Math.max(...r.cases.map((c) => c.residual)),
    moments: r.views.map((v) => ({
      hour: v.baseline.hour,
      gap: v.baseline.gap,
      excluded: v.baseline.blocked,
      exposed: v.baseline.exposed,
      deltas: v.rows.map((c) => c.delta),
      leaders: v.leaders,
    })),
    reversals: r.views[0].rows.filter((c) => c.reversal).map((c) => c.label),
  }
})
console.log(JSON.stringify(results, null, 2))
