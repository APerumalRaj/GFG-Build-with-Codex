import { it, expect } from 'vitest'
import { generateCases } from '../src/flow/brief64'
import { evaluateRobustness } from '../src/flow/robust59'
import { defaults } from '../src/flow/core'
import frozen from '../src/flow/brief64.json'

it('replays both planner cases from the original comparison and matches every local gap', () => {
  const generated = generateCases()
  expect(generated).toEqual(frozen.cases)
  const screen = evaluateRobustness(defaults(), 3)
  expect(generated.map((c) => c.plans.map((p) => p.request - p.assigned))).toEqual([
    [2846, 2752, 2372],
    [6961, 7152, 6802],
  ])
  generated.forEach((c, i) => {
    const ref = screen.cases[i === 0 ? 0 : 3]
    expect(c.rain).toBe(i === 0 ? 120 : 144)
    expect(c.plans[0].areas.length).toBe(8)
    c.plans.forEach((p, j) => {
      const r = ref.plans[j].metrics
      expect([p.request - p.assigned, p.stranded, p.excluded]).toEqual([r.gap, r.stranded, r.blocked])
      expect(p.areas.map((a) => [a.name, a.request - a.assigned])).toEqual(r.areas.map((a) => [a.name, a.gap]))
      expect(p.areas.reduce((s, a) => s + a.assigned, 0)).toBe(p.assigned)
      expect(p.areas.reduce((s, a) => s + a.request, 0)).toBe(p.request)
      expect(p.isolated).toBeLessThanOrEqual(r.gap)
      expect(p.assigned).toBeLessThanOrEqual(p.capacity)
      expect(p.movers * c.days * c.meals).toBe(p.food)
    })
    expect([c.reduced.school, c.reduced.office]).toEqual([0, 800])
  })
}, 40000)
