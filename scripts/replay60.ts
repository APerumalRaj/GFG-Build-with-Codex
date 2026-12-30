// Independent arithmetic on the synthetic fixture and an unequal-size stress case.
// This script never opens a saved book or any observation files.
import assert from 'node:assert/strict'
import { audit60, compareEpisodes, example60, type Pair60 } from '../src/flow/prospective60'

const e = example60()
const review = audit60(e.book, e.calendar, e.sheets, e.now, true)
const close = (actual: number | null, expected: number) =>
  assert.ok(actual !== null && Math.abs(actual - expected) < 1e-12)
const avg = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length
const expected = e.book.issues
  .slice(0, 2)
  .map(({ areas }, day) =>
    areas.map(({ p, base }, i) => ({ issued: p, base, wet: Number(day === 0 && i < 3) })),
  )
for (const method of ['base', 'issued'] as const) {
  const score = avg(expected.map((g) => avg(g.map((r) => (r[method] - r.wet) ** 2))))
  close(method === 'base' ? review.primary.fixed : review.primary.issued, score)
}
assert.deepEqual(
  [review.planned, review.matched, review.unknown, review.primary.groups, review.primary.issuedCounts.miss],
  [32, 17, 15, 2, 3],
)
assert.equal(review.primary.gain, 0)
assert.ok(review.holds.length)
console.log('Synthetic only', JSON.stringify(review.primary))

// A larger group helps the correction, but two smaller groups go the other way.
// All 27 possible paired resamples have equal probability in this tiny example.
const row = (base: number, issued: number, wet: number): Pair60 => ({ base, issued, wet, lead: 6, area: 0 })
const groups = [Array(8).fill(row(0.9, 0.1, 0)), [row(0.1, 0.9, 0)], [row(0.9, 0.4, 1)]]
const result = compareEpisodes(groups)
const deltas = [0.8, -0.8, -0.35]
const exact = deltas
  .flatMap((x) => deltas.flatMap((y) => deltas.map((z) => (x + y + z) / 3)))
  .sort((x, y) => x - y)
close(result.gain, avg(deltas))
close(result.interval![0], exact[0])
close(result.interval![1], exact[26])
const pooled = result.baselineCounts.brier! - result.issuedCounts.brier!
close(pooled, 0.525)
assert.ok(pooled > 0 && result.gain! < 0)
console.log(
  'Synthetic unequal groups',
  JSON.stringify({ pooled, equalGroups: result.gain, interval: result.interval }),
)
