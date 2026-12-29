// Recompute the offline evidence displayed to the reviewer. No network or private readings.
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const read = (p) => JSON.parse(readFileSync(p, 'utf8'))
const study = read('data/flow/clock57.json'),
  fit = read('data/flow/fit57.json'),
  inputs = read('scripts/sources57.json')
const hash = (d) =>
  createHash('sha256')
    .update(JSON.stringify(d, Object.keys(d).sort()))
    .digest('hex')
const day = (start, i) => new Date(Date.parse(start) + 86400000 * i).toISOString().slice(0, 10)
const close = (x, y) =>
  assert(
    y === null ? x === null : Number.isFinite(x) && Math.abs(x - y) < 1e-10,
    'Unexpected metric or probability',
  )
const expected = ['43279099999.csv']
const windows = [
  ['2024-06-01', 86],
  ['2024-09-01', 56],
  ['2024-11-06', 56],
]
for (const [a, n] of windows) for (let j = 0; j <= n; j++) expected.push(day(a, j - 3) + '.json')
assert.deepEqual(Object.keys(inputs).sort(), expected.slice().sort())
assert(Object.values(inputs).every((x) => /^[a-f\d]{64}$/.test(x)))
assert.equal(hash(inputs), study.inputHash)
assert.equal(hash(Object.fromEntries(expected.slice(0, 88).map((k) => [k, inputs[k]]))), fit.inputs)
assert.deepEqual([fit.start, fit.end, fit.n, fit.possible, fit.positive], ['2024-06-01', '2024-08-25', 67, 86, 7])
assert.equal(fit.frequency, 7 / 67)
assert.deepEqual(
  fit.models.map((m) => m.sd.length),
  [1, 3],
)
for (const m of fit.models) {
  assert(m.mean.length === m.sd.length && m.w.length === m.mean.length + 1 && m.sd.every((x) => x > 0))
  assert([...m.w, ...m.mean, ...m.sd].every(Number.isFinite))
}
assert.deepEqual(study.methods, [
  'Training frequency',
  'Two days earlier',
  'Older run',
  'Newer run',
  'Two-run mean',
  'Newer total only',
  'Three features',
])
assert.deepEqual(
  study.blocks.map((b) => b.block),
  ['A', 'B'],
)
const sources = ['zero', 'trace', 'flag3', 'reported']
for (const [index, b] of study.blocks.entries()) {
  const [a, n] = windows[index + 1],
    entries = b.trace
  assert.equal(b.start, a)
  assert.equal(b.end, day(a, n - 1))
  assert.deepEqual(
    [...entries.map((r) => r.day), ...Object.keys(b.omitted)].sort(),
    Array.from({ length: n }, (_, i) => day(a, i)),
  )
  assert(Object.values(b.omitted).every((x) => ['No earlier report', 'No eligible report'].includes(x)))
  for (const r of entries) {
    assert([0, 1, 2].includes(r.level) && [0, 1].includes(r.previous))
    assert(sources.includes(r.type) && sources.includes(r.lagType))
    if (['zero', 'trace'].includes(r.type)) assert.equal(r.level, 0)
    if (['zero', 'trace'].includes(r.lagType)) assert.equal(r.previous, 0)
    const x = [r.new, r.old, r.peak]
    assert(x.every((v) => Number.isFinite(v) && v >= 0) && x[2] <= x[0])
    assert.equal(r.probs.length, 2)
    fit.models.forEach((m, k) => {
      const logit = m.mean.reduce((z, mu, i) => z + ((Math.log1p(x[i]) - mu) * m.w[i + 1]) / m.sd[i], m.w[0])
      close(r.probs[k], 1 / (1 + Math.exp(-logit)))
    })
  }
  const subsets = [
    entries,
    entries.filter((r) => ![r.type, r.lagType].includes('flag3')),
    entries.filter((r) => r.type !== 'zero'),
  ]
  assert.equal(b.scores.length, 3)
  for (const [j, rows] of subsets.entries()) {
    assert.equal(b.scores[j].length, 7)
    for (const [k, s] of b.scores[j].entries()) {
      let hit = 0,
        miss = 0,
        fp = 0,
        sm = 0,
        severe = 0,
        loss = 0
      for (const r of rows) {
        const p = [fit.frequency, null, null, null, null, ...r.probs][k]
        const flag =
          p === null ? [null, r.previous === 1, r.old >= 25, r.new >= 25, r.old + r.new >= 50][k] : p >= 0.2
        if (r.level > 0) {
          if (flag) hit++
          else miss++
        } else if (flag) fp++
        if (r.level === 2) {
          severe++
          if (!flag) sm++
        }
        if (p !== null) loss += (Number(r.level > 0) - p) ** 2
      }
      assert.deepEqual(
        [s.n, s.hit, s.miss, s.false, s.tn, s.severe, s.severeMiss, s.cost],
        [rows.length, hit, miss, fp, rows.length - hit - miss - fp, severe, sm, miss * 4 + fp],
      )
      close(s.precision, hit + fp ? hit / (hit + fp) : null)
      close(s.recall, hit + miss ? hit / (hit + miss) : null)
      close(s.brier, [0, 5, 6].includes(k) ? loss / rows.length : null)
    }
  }
  const i = b.info,
    m = b.scores[0],
    h = m[6]
  const weeks = new Set(
    entries.filter((r) => r.level > 0).map((r) => Math.floor((Date.parse(r.day) - Date.parse(a)) / 604800000)),
  )
  assert.deepEqual([i.n, i.positive, i.weeks], [entries.length, h.hit + h.miss, weeks.size])
  for (const [v, limit] of [
    [i.loss, 1],
    [i.missDelta, 56],
  ])
    assert(v.length === 2 && v[0] <= v[1] && v.every((x) => Number.isFinite(x) && Math.abs(x) <= limit))
  assert.equal(
    b.passed,
    i.n >= 42 &&
      i.positive >= 10 &&
      i.weeks >= 2 &&
      i.loss[0] > 0 &&
      h.brier <= 0.9 * m[0].brier &&
      h.brier <= m[5].brier &&
      [1, 3, 4].every((k) => h.miss <= m[k].miss && h.cost <= m[k].cost),
  )
  assert.equal(b.passed, false)
}
console.log('V5.7 archive identities, forecast probabilities, dates, metrics and holds verified')
