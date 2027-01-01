import { expect, test } from 'vitest'
import { defaults, run } from '../src/flow/core'
import { contrast, inspect, rank, storms, versions, hours } from '../src/flow/calibration63'

test('the reference and each counterfactual differ in exactly one documented setting', () => {
  const [base, ...changes] = versions(0)
  expect(base).toEqual(defaults('survey'))
  expect(
    changes.map((s) => Object.keys(s).filter((k) => s[k as keyof typeof s] !== base[k as keyof typeof base])),
  ).toEqual(['inlet', 'drainMode', 'block', 'mobility', 'pond', 'outfall', 'prior'].map((k) => [k]))
  expect(() => versions(-1)).toThrow()
})
test('reject corrupted ledgers and incomplete hours', () => {
  const s = run(defaults())
  expect(inspect(s)).toBeLessThanOrEqual(0.01)
  s.timing[8].stored += 0.02
  expect(() => inspect(s)).toThrow()
  s.timing[8].stored -= 0.02
  s.timing[2].pressure[0] = NaN
  expect(() => inspect(s)).toThrow()
  s.timing[2].pressure[0] = 0
  s.timing.pop()
  expect(() => inspect(s)).toThrow()
})
test('a tie has multiple leaders, no effect has none', () => {
  expect(rank([-2, 1, 2])).toEqual([0, 2])
  expect(rank([0, 0])).toEqual([])
})
test.each(storms.map((s, i) => [i, s.label] as const))(
  '48 h sweep %i %s',
  (i) => {
    const r = contrast(i)
    expect(r.cases.length).toBe(8)
    expect(r.cases[0].rain.reduce((a, b) => a + b, 0)).toBeCloseTo([120, 76, 94, 153, 0][i])
    for (const c of r.cases) {
      expect(c.rain).toEqual(r.cases[0].rain)
      expect(c.residual).toBeLessThanOrEqual(0.01)
      expect(c.frames.map((t) => t.hour)).toEqual(hours)
      for (const f of c.frames) {
        expect(f.local.reduce((v, l) => v + l.gap, 0)).toBe(f.gap)
        if (i === 4) expect([f.gap, f.exposed, f.ledger.raw]).toEqual([0, 0, 0])
      }
    }
    if (!i)
      expect(
        r.cases
          .map((c) => c.frames[0].gap)
          .slice(0, 4)
          .filter((_, j) => j !== 1),
      ).toEqual([2846, 2792, 2752])
  },
  30000,
)
