import { describe, it, expect } from 'vitest'
import { WARNING } from '../src/engine'
import {
  estimate54,
  manual54,
  tally54,
  summary54,
  stats54,
  report54,
  change54,
  locked54,
  summaryCase,
  slots54,
} from '../src/flow/levels54'

const daily = [1, 5, 2, 4, 8, 4, 3],
  hour = [1, 2, 3, 5, 4]
const when = Date.parse('2026-08-01T11:00:00+05:30')
const sample = ['1', '2', '3', '5', '4', '5', '2', '4', '8', '4', '3']
describe('V5.4 locked estimates', () => {
  it('keeps only rules accepted before testing', () => {
    expect(estimate54('mgr', daily, hour)).toMatchObject({ value: 3, rule: 2, fallback: false })
    expect(estimate54('kor', daily, hour)).toMatchObject({ value: 4, rule: 1 })
    expect(estimate54('pad', daily, hour).value).toBe(3)
    for (const name of ['amb', 'gan', 'vil'] as const) expect(estimate54(name, daily, hour).value).toBe(1)
    expect(locked54.vil.reason).toBe('error')
  })
  it('falls back to the last reading without padding missing samples', () => {
    const few = Array(6).fill(null)
    expect(estimate54('kor', [1, ...few], hour)).toMatchObject({ fallback: true, value: 1 })
    expect(estimate54('mgr', daily, [1, null, null, null, 4])).toMatchObject({ fallback: true, value: 1 })
    expect(estimate54('mgr', daily, [1, 2, null, 4, 8]).value).toBe(3)
  })
  it('preserves meaningful zeros and negative readings with explicit warnings', () => {
    const z = estimate54('mgr', Array(7).fill(0), Array(5).fill(0))
    expect(z).toMatchObject({ zero: true, flat: true, value: 0 })
    expect(estimate54('mgr', daily, [1, -2, -3, -4, -5]).value).toBe(-3)
  })
  it('rejects a mismatched endpoint, duplicate date slots or invalid data', () => {
    for (const x of [-99, -999, 9999, -9999, NaN, Infinity])
      expect(() => estimate54('gan', daily, [1, x, 1, 1, 1])).toThrow()
    expect(() => estimate54('gan', daily, [1, 1, 1, 1, null])).toThrow()
    expect(() => estimate54('mgr', daily, [7, 1, 1, 1, 3])).toThrow()
    expect(() => estimate54('kor', [...daily, 1], hour)).toThrow()
  })
  it('rolls the date in IST and forbids readings that have not yet happened', () => {
    const f = (date: string, t = when) => manual54('mgr', date, sample, t)
    expect(f('2026-08-01')).toMatchObject({ target: '2026-08-02', value: 3 })
    expect(() => f('2026-08-01', when - 1)).toThrow()
    expect(() => f('2026-02-30')).toThrow()
    expect(() => f('')).toThrow()
    expect(f('2024-02-28').target).toBe('2024-02-29')
    expect(f('2025-12-31').target).toBe('2026-01-01')
    expect(slots54('2026-01-01')[5]).toContain('2025-12-31')
  })
  it('rejects invalid pasted values and missing required observations', () => {
    for (const v of ['', '  ', '=1+1', '1.3m', '1,000', '1e309', 'NaN', '-99'])
      expect(() => manual54('mgr', '2026-06-11', [v, ...sample.slice(1)], when)).toThrow()
    expect(() => manual54('mgr', '2026-06-11', sample.slice(0, 7), when)).toThrow()
  })
  it('keeps the estimate inside the supplied range and never mutates inputs', () => {
    for (let k = 1; k <= 200; k++) {
      const h = Array.from({ length: 5 }, (_, i) => Math.cos(i * k) * k)
      const d = [h[0], ...Array.from({ length: 6 }, (_, i) => Math.sin(i * k) * k)]
      for (const id of ['mgr', 'kor', 'vil'] as const) {
        const x = estimate54(id, Object.freeze(d), Object.freeze(h)).value
        expect(x).toBeGreaterThanOrEqual(Math.min(...d, ...h))
        expect(x).toBeLessThanOrEqual(Math.max(...d, ...h))
      }
    }
  })
})
describe('V5.4 communication', () => {
  it('reports paired comparisons, not a citywide hit rate', () => {
    expect(tally54(0)).toEqual([5, 5, 1])
    expect(tally54(2)).toEqual([11, 0, 0])
    expect(tally54(3)).toEqual([6, 2, 3])
    expect(summary54).toMatchObject({
      n: 419,
      possible: 528,
      changed: 324,
      wet: 29,
      large: 86,
      nonzero: 400,
      sites: 1,
    })
  })
  it('shows unavailable date slots and missing subsets distinctly', () => {
    expect(summaryCase(stats54.amb.B, 'all').values).toBeNull()
    expect(summaryCase(stats54.vil.B, 'large')).toMatchObject({ n: 0, values: null })
    expect(summaryCase(stats54.mgr.B, 'wet').n).toBe(5)
    expect(change54(0, 0)).toBeNull()
  })
  it('freezes the direction, subgroup and units in the full evidence note', () => {
    const note = report54()
    for (const v of [
      WARNING,
      'MGR',
      '0.08143',
      '0.06848',
      '0.53064',
      '0.55748',
      'Ambattur',
      'Unavailable',
      'Ganesapuram',
      'Native',
      '419',
      '528',
      '2026',
    ])
      expect(note).toContain(v)
    expect(change54(0.25, 0.5)).toBe(-100)
    expect(change54(0.5, 0.25)).toBe(50)
  })
})
