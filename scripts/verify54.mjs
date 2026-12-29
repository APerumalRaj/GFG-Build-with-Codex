// Independent of rendering. Verify locked cross-file relationships even after re-pinning.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
const parse = (p) => JSON.parse(readFileSync(p, 'utf8'))
const fit = parse('data/flow/levelsFit54.json')
const test = parse('data/flow/levelsTest54.json')
const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
assert.equal(fit.pins, hash('scripts/sources54.json'))
assert.equal(fit.baseline, hash('data/flow/levelsFit53.json'))
assert.equal(test.fit, hash('data/flow/levelsFit54.json'))
assert.equal(new Set(Object.values(fit.sites).map((s) => s.weather)).size, 1)
const ids = Object.keys(parse('data/flow/levelsFit53.json')).sort()
assert.deepEqual(Object.keys(fit.sites).sort(), ids)
assert.deepEqual(Object.keys(test.sites).sort(), ids)
const count = (n, max) => Number.isInteger(n) && n >= 0 && n <= max
function shape(v, length, n, rule) {
  for (const k of ['issue', 'target', 'forecast']) assert(count(v.bad[k], length))
  assert(count(v.n, length) && count(v.changed, v.n))
  assert.equal(v.n + v.bad.issue + v.bad.target + v.bad.forecast, length)
  for (const [key, size] of Object.entries(
    n === 4
      ? { mae: v.n, changedMae: v.changed }
      : {
          mae: v.n,
          changedMae: v.changed,
          wetMae: v.wet,
          nonzeroMae: v.nonzero,
          largeMae: v.large,
          p90: v.n,
          maximum: v.n,
        },
  )) {
    const a = v[key]
    assert(count(size, v.n))
    if (size === 0) assert.equal(a, null)
    else {
      assert(Array.isArray(a) && a.length === n && a.every((t) => Number.isFinite(t) && t >= 0))
      if (n === 7) assert.equal(a[6], a[[0, 3, 4, 5][rule]], 'Selected method must match frozen ablation')
    }
  }
}
for (const id of ids) {
  const { train: t, cal: c, candidate, rule } = fit.sites[id]
  shape(t, 40, 4)
  shape(c, 28, 4)
  assert.equal(t.mae.indexOf(Math.min(...t.mae)), candidate)
  assert(Number.isFinite(t.p90) && t.p90 >= 0)
  const ok =
    t.n >= 12 &&
    t.changed >= 5 &&
    c.n >= 12 &&
    c.changed >= 5 &&
    c.mae[candidate] <= 0.95 * c.mae[0] &&
    c.changedMae[candidate] <= c.changedMae[0]
  assert.equal(rule, ok ? candidate : 0)
  for (const [name, length] of [
    ['A', 42],
    ['B', 46],
  ]) {
    const v = test.sites[id][name]
    shape(v, length, 7, rule)
    assert(v.large <= v.changed && count(v.blocks, Math.ceil(length / 7)) && v.blocks <= v.n)
    assert(
      v.ci.length === 2 &&
        v.ci.every((a) =>
          v.n === 0 ? a === null : Array.isArray(a) && a.length === 2 && a.every(Number.isFinite) && a[0] <= a[1],
        ),
    )
    if (v.n) assert(v.maximum.every((t, i) => t >= v.p90[i] && t + 1e-12 >= v.mae[i]))
    const pass =
      v.n >= 20 &&
      v.changed >= 10 &&
      v.blocks >= 4 &&
      [0, 2].every(
        (i, j) =>
          v.mae[i] > 0 && v.mae[6] <= 0.9 * v.mae[i] && v.changedMae[6] <= v.changedMae[i] && v.ci[j][0] > 0,
      )
    assert.equal(v.passed, pass)
  }
}
console.log('V5.4 checked dates, coverage, choices, paired methods, intervals and research decisions')
