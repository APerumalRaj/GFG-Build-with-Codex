import { describe, expect, test } from 'vitest'
import { defaults, assess, run } from '../src/flow/core'
import { buildCases, evaluateRobustness, screen, type Metrics } from '../src/flow/robust59'

const metric = (gap = 10, exposure = 30): Metrics => ({
  gap, blocked: 3, stranded: 2, exposed: exposure,
  areas: [{ name: 'A', exposure: exposure - 5, gap: gap - 2 }, { name: 'B', exposure: 5, gap: 2 }],
})
describe('V5.9 paired stress screen', () => {
  test('predeclared variants preserve selected inputs, exclusions and existing stronger controls', () => {
    const s = { ...defaults('extended'), scale: 170, block: 96, outfall: 10, pump: 800, capacity: [31, 0, 3, 15], closed: [2], reports: [4] }
    const before = JSON.stringify(s)
    const cases = buildCases(s)
    expect(cases.map(c => [c.setup.scale, c.setup.block, c.setup.outfall, c.setup.capacity])).toEqual([
      [170, 96, 10, [31, 0, 3, 15]], [136, 96, 10, [31, 0, 3, 15]], [204, 96, 10, [31, 0, 3, 15]], [204, 96, 10, [15, 0, 1, 7]],
    ])
    expect(JSON.stringify(s)).toBe(before)
    for (const c of cases) {
      expect(c.setup.closed).toEqual([2])
      expect(c.setup.reports).toEqual([4])
      expect(c.setup.drainMode).toBe('extended')
    }
    expect(cases[0].setup).toEqual(s)
  })
  test('improving district totals cannot conceal a displaced local shortage', () => {
    const a = metric()
    const b = metric(9, 29)
    b.areas = [{ name: 'A', exposure: 20, gap: 6 }, { name: 'B', exposure: 9, gap: 3 }]
    const result = screen([{ baseline: a, alternative: b }])
    expect(result.status).toBe('trade-off')
    expect(result.cases[0].worse).toEqual(['B exposure', 'B unmatched'])
  })
  test('ties and one adverse case cannot pass a beneficial average', () => {
    const a = metric()
    expect(screen([{ baseline: a, alternative: a }]).status).toBe('no-benefit')
    expect(screen([{ baseline: a, alternative: metric(9) }, { baseline: a, alternative: metric(11) }]).status).toBe('trade-off')
    expect(screen([{ baseline: a, alternative: metric(9) }, { baseline: a, alternative: a }]).status).toBe('non-worsening')
  })
  test('incomplete and nonfinite comparisons fail closed', () => {
    expect(() => screen([])).toThrow()
    expect(() => screen([{ baseline: metric(), alternative: { ...metric(), gap: NaN } }])).toThrow()
    expect(() => screen([{ baseline: metric(), alternative: { ...metric(), areas: [] } }])).toThrow()
  })
  test('all 12 actual results agree with separately constructed matched assessments', () => {
    const s = { ...defaults('legacy'), mm: 83, duration: 7, scale: 90, block: 60, pump: 750, capacity: [120, 91, 50, 0] }
    const result = evaluateRobustness(s, 5)
    expect(result.cases).toHaveLength(4)
    for (const [i, row] of result.cases.entries()) {
      const base = { ...s, scale: s.scale * [1, .8, 1.2, 1.2][i], ...(i === 3 ? { block: 90, outfall: 15, capacity: [60,45,25,0] } : {}) }
      for (let j=0;j<3;j++) {
        const v = { ...base, ...(j ? {block:0} : {}), ...(j===2 ? {pump:750} : {}) }
        const a = assess(v, run(v), 5)
        const m = row.plans[j].metrics
        expect([m.gap,m.blocked,m.stranded,m.exposed]).toEqual([a.gap,a.blocked,a.stranded,a.exposed])
        expect(m.areas).toEqual(a.groups.map(g=>({name:g.name,exposure:g.exposed,gap:g.gap})))
      }
    }
    expect(result.cases.every(row=>JSON.stringify(row.plans[1].metrics)===JSON.stringify(row.plans[2].metrics))).toBe(true)
  }, 30000)
  test('zero rain and no manual flags produce no intervention benefit', () => {
    const r = evaluateRobustness({...defaults('legacy'),mm:0},3)
    expect(r.options.map(x=>x.status)).toEqual(['no-benefit','no-benefit'])
    expect(() => evaluateRobustness(defaults(), 49)).toThrow()
  }, 30000)
})
