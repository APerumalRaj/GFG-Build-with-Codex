import { describe, expect, it } from 'vitest'
import { report55, study55, outcome, pct, survey55, type Survey, blank55, compare55 } from '../src/flow/rapid55'

describe('Rapid rises', () => {
  it('keeps the three experiments and eight unseen windows distinct', () => {
    expect(study55).toHaveLength(8)
    expect(study55.map((w) => w.total.scores.at(-1)?.n)).toEqual([2758, 3925, 32, 32, 48, 48, 96, 92])
    expect(study55.every((w) => !w.screen)).toBe(true)
  })
  it('distinguishes misses, false flags and the lack of a prediction', () => {
    expect(outcome(true, false)).toBe('Miss')
    expect(outcome(false, true)).toBe('False flag')
    expect(outcome(true, true)).toBe('Hit')
    expect(outcome(false, false)).toBe('Quiet')
    expect(pct(0, 0)).toBe('Unknown')
    expect(pct(0, 1)).toBe('0.0%')
  })
  it('reconciles all paired site totals and first rises', () => {
    for (const w of study55)
      for (const [j, m] of w.total.scores.entries()) {
        expect(m.n).toBe(w.sites.reduce((n, s) => n + s.scores[j].n, 0))
        expect(m.onset[1]).toBe(w.sites.reduce((n, s) => n + s.scores[j].onset[1], 0))
        expect(m.hits + m.miss).toBe(w.total.scores[0].miss)
      }
  })
  it('exposes the October Puzhal miss and distinct vertical rise', () => {
    const selected = study55[3].trace.find((t) => t.t === '2024-10-16' && t.site === 2)!
    expect(selected.diff).toBe(281)
    expect(selected.feet).toBe(1.57)
    expect(compare55(selected, 5)).toBe('Miss')
    expect(compare55(selected, 2)).toBe('Hit')
  })
  it('reports all periods without manual values', () => {
    expect(report55()).toContain('Do not use for emergency navigation')
    expect(report55()).toContain('2026')
    expect(report55()).toContain('Chembarambakkam')
  })
})

const fixture: Survey = {
  ...blank55,
  stamp: '2026-01-02T10:30',
  confirmed: true,
  ground: '121',
  level: '135',
  depth: '16',
  tolerance: '1',
  rain: '42',
}
const check = (patch: Partial<Survey>) => survey55({ ...fixture, ...patch }, Date.parse('2026-01-02T05:00:00Z'))
describe('Local survey evidence only', () => {
  it('requires a simultaneous co-located survey and past IST time', () => {
    expect(check({ confirmed: false })).toHaveProperty('error')
    expect(check({ stamp: '2026-01-02T10:31' })).toHaveProperty('error')
    expect(check({ stamp: '2025-02-30T01:00' })).toHaveProperty('error')
  })
  it('computes a tolerance interval using independent elevation bounds', () => {
    expect(check({})).toMatchObject({ low: 12, high: 16, agreement: true, outlet: null })
    expect(check({ depth: '18' })).toMatchObject({ agreement: false })
  })
  it('distinguishes a measured zero from absence', () => {
    expect(check({ depth: '' })).toHaveProperty('error')
    expect(check({ depth: '0', level: '110' })).toMatchObject({ low: 0, high: 0, agreement: true })
  })
  it('rejects malformed heights and implausible fields', () => {
    for (const depth of ['-8', '1e1', 'Infinity', 'NaN', '1.0cm', '123456', ' '])
      expect(check({ depth })).toHaveProperty('error')
    expect(check({ rain: '-1' })).toHaveProperty('error')
  })
  it('requires a complete surveyed outlet and physical order', () => {
    expect(check({ invert: '0' })).toHaveProperty('error')
    expect(check({ invert: '80', crown: '75', tail: '90' })).toHaveProperty('error')
  })
  it('classifies uncertain water at a boundary without a clearance judgement', () => {
    expect(check({ invert: '10', crown: '70', tail: '69' })).toHaveProperty('outlet', 'Near a boundary')
    expect(check({ invert: '10', crown: '70', tail: '80' })).toHaveProperty('outlet', 'Above crown')
    expect(check({ invert: '10', crown: '70', tail: '30' })).toHaveProperty('outlet', 'Partly covered')
    expect(check({ invert: '10', crown: '70', tail: '5' })).toHaveProperty('outlet', 'Below invert')
  })
  it('separates measured discharge from verified design capacity', () => {
    expect(check({ flow: '8' })).toHaveProperty('error')
    expect(check({ flow: '8', capacity: '0' })).toHaveProperty('error')
    expect(check({ invert: '10', crown: '70', tail: '80', flow: '8', capacity: '20' })).toHaveProperty('load', 40)
  })
})
