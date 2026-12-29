import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const read = (file) => JSON.parse(readFileSync('data/flow/' + file + '.json', 'utf8'))
const rain = read('local56'),
  geom = read('outlets56'),
  survey = read('survey')
const sources = JSON.parse(readFileSync('scripts/sources56.json', 'utf8'))
assert.equal(Object.keys(sources).length, 28)
assert.deepEqual(rain.methods, [
  'Regional mean',
  'Local 0.25°',
  'Shared 9 km',
  'Local 9 km',
  'Adaptive blend',
  'Zero rain',
])
assert.equal(new Set(rain.points.map((p) => p.code)).size, 8)
for (const p of rain.points) {
  for (const [key, model] of [
    ['coarse', 'ecmwf_ifs025'],
    ['fine', 'ecmwf_ifs'],
  ]) {
    const url = new URL(sources[p.code + '-' + model + '.json'].url)
    assert.equal(url.host, 'previous-runs-api.open-meteo.com')
    assert.equal(url.searchParams.get('models'), model)
    assert.deepEqual(
      ['latitude', 'longitude'].map((k) => Number(url.searchParams.get(k))),
      p.gauge,
    )
    assert(p[key].length === 2 && p[key].every((v, i) => Number.isFinite(v) && Math.abs(v - p.gauge[i]) < 0.3))
  }
}
assert.deepEqual(
  ['coarse', 'fine'].map((k) => new Set(rain.points.map((p) => p[k].join(','))).size),
  [3, 7],
)
const muni = rain.municipal
assert.deepEqual([muni.older, muni.later, muni.withDepth, muni.zone13, muni.zone15], [356, 329, 23, 4, 12])
assert.equal(
  Object.values(muni.depths).reduce((a, b) => a + b, 0),
  muni.withDepth,
)
assert.deepEqual(muni.wards, ['15', '16'])
for (const list of [rain.morning, rain.alternate]) {
  assert.deepEqual(
    list.map((r) => [r.block, r.start, r.end]),
    [
      ['A', '2025-10-15', '2025-11-19'],
      ['B', '2025-11-20', '2025-12-31'],
      ['C', '2026-01-01', '2026-02-17'],
    ],
  )
  for (const { sites, total, ci, start, end, passed } of list) {
    const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1
    assert.equal(sites.length, 8)
    for (const row of [...sites, total]) {
      assert.equal(row.possible, days * (row === total ? 8 : 1))
      assert.equal(row.scores.length, 6)
      const ref = row.scores[0],
        wet = ref.hits + ref.miss
      assert(
        row.updated <= ref.n &&
          row.dates <= days &&
          row.dates <= wet &&
          wet <= row.dates * (row === total ? 8 : 1),
      )
      for (const s of row.scores) {
        for (const k of ['hits', 'miss', 'false', 'severe', 'severeMiss', 'n'])
          assert(Number.isInteger(s[k]) && s[k] >= 0)
        assert(s.n === ref.n && s.n <= row.possible && s.severe === ref.severe && s.severe <= wet)
        assert(
          s.severeMiss <= s.severe && s.severeMiss <= s.miss && s.hits + s.miss === wet && wet + s.false <= s.n,
        )
        assert(Number.isFinite(s.mae) && s.mae + 1e-9 >= Math.abs(s.bias))
        assert(wet ? s.wetMAE >= 0 && Number.isFinite(s.wetMAE) : s.wetMAE === null)
      }
      assert.equal(row.scores[5].hits + row.scores[5].false, 0)
    }
    assert.equal(
      total.updated,
      sites.reduce((n, s) => n + s.updated, 0),
    )
    for (const [i, s] of total.scores.entries()) {
      const sum = (fn) => sites.reduce((n, row) => n + fn(row.scores[i]), 0)
      for (const k of ['hits', 'miss', 'false', 'severe', 'severeMiss', 'n'])
        assert.equal(
          s[k],
          sum((sub) => sub[k]),
        )
      for (const k of ['bias', 'mae', 'wetMAE']) {
        const weighted = (v) => v[k] * (k === 'wetMAE' ? v.hits + v.miss : v.n)
        assert(Math.abs(sum(weighted) - weighted(s)) < 1e-7)
      }
    }
    assert.equal(ci.blocks, Math.ceil(days / 7))
    assert.equal(ci.bounds.length, 4)
    assert(ci.bounds.every((b) => b.length === 2 && b.every(Number.isFinite) && b[0] <= b[1]))
    const a = total.scores[4]
    assert.equal(
      passed,
      a.n >= total.possible * 0.75 &&
        a.hits + a.miss >= 10 &&
        ci.blocks >= 2 &&
        [0, 3].every((index, j) => {
          const comp = total.scores[index]
          return ci.bounds[j][0] > 0 && a.mae <= 0.9 * comp.mae && a.miss <= comp.miss && a.false <= comp.false
        }),
    )
  }
}
const exits = new Set(survey.out.map((p) => p.name))
const links = survey.links
  .filter((l) => l.ok)
  .map((l) => l.name.split('->'))
  .filter(([u]) => !exits.has(u))
assert.equal(links.length, geom.count)
assert.deepEqual([...new Set(links.flat())].sort(), Object.keys(geom.refs).sort())
for (const p of Object.values(geom.refs)) {
  assert(typeof p.identified === 'boolean')
  assert(
    (p.road === null && p.bed === null) || (Number.isFinite(p.road) && Number.isFinite(p.bed) && p.road >= p.bed),
  )
}
const paths = {}
for (const [u, v] of links) {
  const seen = new Set([v])
  for (const node of seen) for (const [a, b] of links) if (node === a) seen.add(b)
  const out = [...seen].filter((k) => exits.has(k)).sort()
  if (out.length) paths[u + '->' + v] = out
}
assert.deepEqual(paths, geom.paths)
console.log('V5.6 verified six station comparisons and', geom.count, 'surveyed links')
