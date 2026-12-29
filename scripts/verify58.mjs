import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const raw = (p) => readFileSync(p, 'utf8')
const get = (p) => JSON.parse(raw(p))
const hash = (v) => createHash('sha256').update(v).digest('hex')
const data = (n) => get('data/flow/' + n + '.json')
const result = data('study58'),
  spatial = data('spatial58'),
  pins = get('scripts/sources58.json')
const iso = (a, i) => new Date(Date.parse(a) + i * 86400000).toISOString().slice(0, 10)
const close = (x, y) =>
  assert(y === null ? x === null : Number.isFinite(x) && Math.abs(x - y) < 1e-9, 'Metric mismatch')
const canonical = (v) =>
  v && typeof v === 'object'
    ? Object.fromEntries(
        Object.keys(v)
          .sort()
          .map((k) => [k, canonical(v[k])]),
      )
    : v
assert.equal(hash(JSON.stringify(canonical(pins))), result.inputs)
assert.equal(hash(raw('data/flow/fit57.json')), pins.fit)
assert.equal(Object.keys(pins.inputs).length, 247)
for (let i = 0; i < 245; i++) {
  const d = iso('2025-04-29', i),
    p = pins.inputs['forecasts/' + d + '.json']
  assert.equal(
    p.url,
    'https://single-runs-api.open-meteo.com/v1/forecast?latitude=12.98583&longitude=80.24472&hourly=precipitation&run=' +
      d +
      'T12:00&models=ecmwf_ifs&timezone=GMT&forecast_days=3',
  )
  assert(/^[a-f0-9]{64}$/.test(p.hash))
}
assert.equal(pins.inputs['TNmanual.csv'].hash, '68bca85f0f079580b254edad38a79440a444edbc9af64c66785917fae1e41459')
assert.equal(pins.inputs['airport25.csv'].hash, 'b88a9dad4e7227be43cc4be8da61d2e25318c6c50f2ec9d0bcc08fd42c4bd8bd')
assert.equal(result.available, 245)
assert.deepEqual(result.grid, [13.0404215, 80.254776])
assert.deepEqual(result.methods, [
  'Direct 25 mm',
  'Repeat D−3',
  'Local frequency',
  'Frozen V5.7',
  'Local correction',
  'Seven-day delay',
])
assert.equal(result.blocks.length, 3)
assert.equal(spatial.length, 3)
for (const [j, b] of result.blocks.entries()) {
  const [a, n] = [
    ['2025-06-01', 56],
    ['2025-08-05', 56],
    ['2025-10-09', 84],
  ][j]
  assert.deepEqual([b.start, b.end, b.days], [a, iso(a, n - 1), n])
  const m = b.scores,
    s = m[4],
    y = s.hit + s.miss,
    d = b.changes
  assert.equal(m.length, 6)
  assert.equal(s.n + Object.values(b.gaps).reduce((u, v) => u + v, 0), n)
  assert.equal(b.corrected, s.n)
  assert.equal(b.delayed, s.n)
  assert(b.weeks <= Math.min(n / 7, y) && b.weeks >= 1)
  for (const [k, v] of m.entries()) {
    const { hit: h, miss: l, false: f, tn: t, severe: q, severeMiss: sm } = v
    assert([h, l, f, t, q, sm].every((x) => Number.isInteger(x) && x >= 0))
    assert.equal(v.n, s.n)
    assert.equal(h + l, y)
    assert.equal(y + f + t, s.n)
    assert.equal(q, s.severe)
    assert(sm <= l && sm <= q && q - sm <= h)
    assert.equal(v.cost, 4 * l + f)
    close(v.recall, y ? h / y : null)
    close(v.precision, h + f ? h / (h + f) : null)
    if (k < 2) {
      assert.equal(v.brier, null)
      continue
    }
    assert(Number.isFinite(v.brier) && v.brier >= 0 && v.brier <= 1)
    assert.equal(v.bands.length, 3)
    let total = 0,
      pos = 0
    for (const [i, g] of v.bands.entries()) {
      assert(
        g.n >= g.positive &&
          g.positive >= 0 &&
          g.sum >= [0, 0.1, 0.2][i] * g.n - 1e-8 &&
          g.sum <= [0.1, 0.2, 1][i] * g.n + 1e-8,
      )
      total += g.n
      pos += g.positive
    }
    assert.equal(total, s.n)
    assert.equal(pos, y)
    assert.equal(v.bands[2].positive, h)
    assert.equal(v.bands[2].n, h + f)
  }
  assert.equal(s.hit, m[3].hit + (d.addedHit ?? 0) - (d.lostHit ?? 0))
  assert.equal(s.false, m[3].false + (d.addedFalse ?? 0) - (d.removedFalse ?? 0))
  assert.equal(b.bounds.length, 2)
  for (const [l, r] of b.bounds) assert(l <= r && l >= -1 && r <= 1)
  assert.equal(
    b.passed,
    s.n >= 0.85 * n &&
      y >= 10 &&
      b.weeks >= 3 &&
      b.bounds.every((v) => v[0] > 0) &&
      [2, 3].every((k) => s.brier <= 0.9 * m[k].brier) &&
      m.slice(0, 4).every((v) => ['miss', 'cost', 'severeMiss'].every((t) => s[t] <= v[t])),
  )
  assert.equal(b.passed, false)
  for (const [i, set] of spatial[j].entries()) {
    assert.deepEqual(
      set.map((x) => x.days),
      i ? [s.severe, m[3].severeMiss, s.severeMiss] : [y, m[3].miss, s.miss],
    )
    for (const v of set) assert(v.also25 >= 0 && v.also25 <= v.paired && v.paired <= v.days)
  }
}
assert.deepEqual(
  result.alignment.map((r) => r.map((x) => x.n)),
  [232, 36, 182, 0].map((v) => [v, v, v]),
)
for (const r of result.alignment.flat())
  assert(r.agree >= 0 && r.agree <= r.n && (r.n === 0 ? r.mae === null : Number.isFinite(r.mae) && r.mae >= 0))
const graph = data('links58'),
  exits = new Set(data('survey').out.map((o) => o.name))
const extra = data('network')
  .extensions.map((x) => x.name)
  .filter((n) => !exits.has(n.split('->')[0]))
  .sort()
assert.deepEqual(
  graph.checks.map((c) => c.name),
  extra,
)
assert.deepEqual([graph.total, graph.documented, graph.hypothetical], [188, 3, 3])
assert(graph.checks.every((c) => c.alone === 0 && c.dependent === 0))
console.log(
  'V5.8 verified rainfall identity, calibration, event counts, decision gates, spatial checks and drain assumptions',
)
