import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const get = (name) => JSON.parse(readFileSync('data/flow/' + name + '55.json', 'utf8'))
const fit = get('rapidFit')
assert.equal(
  createHash('sha256').update(readFileSync('data/flow/rapidFit55.json')).digest('hex'),
  'd874a620d2975148c52028ab6fbd1bb81d3db08d956f5ecc1ab6519c73daf3e8',
)
const studies = [...get('rapidTest'), ...get('novemberTest'), ...get('forecastTest')]
assert.deepEqual(
  studies.map((x) => x.tag),
  ['A', 'B', 'mandous', 'october', '2021', '2022', '2026-11-01', '2026-11-26'],
)
const cut = [...fit.cutoffs, 0.5, 0.5]
const near = (x, y) => assert.ok(Number.isFinite(x) && Math.abs(x - y) < 1e-12, `Metric mismatch ${x} vs ${y}`)
const counts = [2892, 4224, 32, 32, 48, 48, 100, 100]
for (const [i, w] of studies.entries()) {
  assert.equal(w.total.possible, counts[i])
  assert.equal(w.sites.length, 4)
  const n = w.total.scores[5].n
  assert.equal(w.trace.length, i < 2 ? 0 : n)
  assert.equal(new Set(w.trace.map((t) => t.t + '-' + t.site)).size, w.trace.length)
  const width = i < 4 ? 6 : 8
  for (const t of w.trace) {
    assert.equal(t.prob.length, width)
    assert.ok(t.prob.every((u) => Number.isFinite(u) && u >= 0 && u <= 1))
    assert.equal(t.event, Math.round(t.diff * 100) >= fit.volumes[t.site])
    assert.equal(t.severe, Math.round(t.diff * 100) >= 3 * fit.volumes[t.site])
    assert.equal(t.onset, t.event && !t.prob[1])
    if (i >= 6) {
      assert.equal(t.prob[6], Number(t.room && t.prob[5] >= cut[5]))
      assert.equal(t.prob[7], Number(t.room && (t.wet || t.prob[5] >= cut[5])))
    }
  }
  for (const [index, u] of [w.total, ...w.sites].entries()) {
    assert.equal(u.scores.length, width)
    const rows = w.trace.filter((t) => index === 0 || index === t.site + 1)
    for (const [j, v] of u.scores.entries()) {
      assert.equal(v.n, u.scores[0].n)
      assert.ok(v.n <= u.possible && v.hits + v.miss + v.false <= v.n)
      for (const x of [v.n, v.hits, v.miss, v.false, ...v.onset, ...v.severe, ...v.high])
        assert.ok(Number.isInteger(x) && x >= 0)
      assert.equal(v.cost, 5 * v.miss + v.false)
      assert.equal(v.hits + v.miss, u.scores[0].miss)
      if (!v.n) {
        assert.equal(v.brier, null)
        continue
      }
      assert.ok(v.brier >= 0 && v.brier <= 1)
      if (index === 0) {
        const site = w.sites.map((s) => s.scores[j])
        for (const key of ['n', 'hits', 'miss', 'false'])
          assert.equal(
            v[key],
            site.reduce((a, c) => a + c[key], 0),
          )
        near(v.brier, site.reduce((a, c) => a + c.n * c.brier, 0) / v.n)
        for (const key of ['severe', 'onset', 'high'])
          v[key].forEach((z, k) =>
            assert.equal(
              z,
              site.reduce((a, c) => a + c[key][k], 0),
            ),
          )
      }
      if (i < 2) continue
      assert.equal(v.n, rows.length)
      const yes = (t) => t.prob[j] >= cut[j]
      const count = (f) => rows.filter(f).length
      assert.equal(
        v.hits,
        count((t) => t.event && yes(t)),
      )
      assert.equal(
        v.false,
        count((t) => !t.event && yes(t)),
      )
      assert.equal(
        v.miss,
        count((t) => t.event && !yes(t)),
      )
      near(v.brier, rows.reduce((a, t) => a + (Number(t.event) - t.prob[j]) ** 2, 0) / rows.length)
      for (const key of ['severe', 'onset'])
        assert.deepEqual(v[key], [count((t) => t[key] && yes(t)), count((t) => t[key])])
      const h = rows.filter((t) => t.feet !== null)
      assert.deepEqual(v.high, [
        h.filter((t) => t.feet >= 0.5 && yes(t)).length,
        h.filter((t) => t.feet >= 0.5).length,
        h.filter((t) => t.feet < 0.5 && yes(t)).length,
        h.length,
      ])
    }
  }
  const a = w.total.scores,
    m = a[5],
    k = a.at(-1)
  if (i < 2) {
    assert.ok(w.ci.blocks > 0)
    for (const key of ['season', 'dry']) assert.ok(w.ci[key][0] <= w.ci[key][1])
    assert.equal(w.research, m.hits + m.miss >= 30 && w.ci.season[0] > 0 && w.ci.dry[0] > 0 && m.cost < a[1].cost)
  }
  const [hits, onsets] = k.onset
  const common = hits * 10 >= 7 * onsets && k.hits >= k.false
  assert.equal(
    w.screen,
    common &&
      (i < 4
        ? onsets > 0 && k.hits + k.miss >= 5 && k.hits > 0
        : onsets >= 5 &&
          hits > m.onset[0] &&
          k.cost < Math.min(a[1].cost, m.cost, ...(i >= 6 ? [a[6].cost] : []))),
  )
}
console.log('V5.5 locked parameters, pooled site results, storm traces and promotion checks verified')
