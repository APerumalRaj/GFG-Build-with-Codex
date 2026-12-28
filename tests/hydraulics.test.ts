import { describe, expect, it } from 'vitest'
import { defaults, run, assess } from '../src/flow/core'
import { createHash } from 'node:crypto'
import { empty, issue } from '../src/flow/learn'
import { buildNetwork, router, networks, manning, priority, type Reach } from '../src/flow/drainage'
import { accessDifference, bulletin, forecastSetup } from '../src/flow/core'

describe('V5 water accounting', () => {
  it('cannot capture rain through a closed inlet', () => {
    const s = { ...defaults(), inlet: 0 }
    const t = run(s).timing[12]
    expect(t.through).toBe(0)
    expect(t.discharge).toBe(0)
    expect(t.drain?.captured).toBe(0)
  })
})

const edge = (name: string, a: number, b: number): Reach => ({
  name,
  a,
  b,
  length: 100,
  width: 1.2,
  depth: 1,
  slope: 0.005,
  kind: 'fixture',
  path: [],
})
const move = (edges: Reach[], outlets: string[], vol: number[], open = 1, sink = vol.map(() => 1)) => {
  const q = router(buildNetwork(edges, outlets), 0.016, sink, open)
  const back = new Float64Array(vol.length)
  q.advance(new Float64Array(vol), back)
  return { back, d: q.stats() }
}
describe('Named junctions and finite drain stores', () => {
  it('checks a rectangular section with area 2 and hydraulic radius 0.5', () => {
    expect(manning({ ...edge('A->B', 0, 1), width: 2, slope: 0.01 }, 1, 0.02)).toBeCloseTo(
      10 * Math.pow(0.5, 2 / 3),
      10,
    )
  })
  it('settles at the imposed discharge and matches the independent normal-depth calculation', () => {
    const r = router(buildNetwork([edge('A->B', 0, 1)], ['B']), 0.016, [1, 1], 1)
    let last = 0
    for (let step = 0; step < 8; step++) {
      last = r.stats().released
      r.advance(new Float64Array([108, 0]), new Float64Array(2))
    }
    expect((r.stats().released - last) / 900).toBeCloseTo(0.12, 6)
    expect(r.stats().held / 120).toBeCloseTo(0.11016, 4)
  })
  it('does not infer a junction from equal cells or a nearby outlet', () => {
    const { back, d } = move([edge('A->B', 0, 1), edge('C->D', 1, 2)], ['D', 'X'], [83, 0, 0])
    expect(d.released).toBe(0)
    expect(back[1]).toBeGreaterThan(0)
    expect(d.ends.B).toBe(back[1])
    expect(d.transported[1]).toBe(0)
    expect(d.held + d.returned).toBeCloseTo(83, 8)
  })
  it('routes a chain in dependency order including same-cell links', () => {
    const { d } = move([edge('B->C', 0, 1), edge('A->B', 0, 0), edge('F->A', 2, 0)], ['C'], [0, 0, 90])
    expect(d.released).toBeGreaterThan(0)
    expect(d.held + d.released).toBeCloseTo(90, 8)
    expect(d.transported[2]).toBeGreaterThan(d.transported[1])
    expect(d.transported[1]).toBeGreaterThan(d.transported[0])
  })
  it('splits a converging flow across two branches without inventing water', () => {
    const { d } = move(
      [edge('A->C', 0, 2), edge('B->C', 1, 2), edge('C->D', 2, 3), edge('C->E', 2, 4)],
      ['D'],
      [97, 113, 0, 0, 0],
    )
    expect(d.released).toBeGreaterThan(0)
    expect(d.released).toBeCloseTo(d.returned, 9)
    expect(d.returned + d.released + d.held).toBeCloseTo(210, 8)
  })
  it('shares a single cell budget between independent inlets', () => {
    const { d } = move([edge('A->B', 0, 1), edge('C->D', 0, 2)], ['B'], [90, 0, 0])
    expect(d.released).toBeCloseTo(d.returned, 9)
    expect(d.released + d.returned + d.held).toBeCloseTo(90, 8)
  })
  it('retains a closed outfall up to the physical volume and returns overflow upstream', () => {
    const { back, d } = move([edge('A->B', 0, 1)], ['B'], [180, 0], 0)
    expect(d.released).toBe(0)
    expect(d.held).toBeCloseTo(120, 8)
    expect(back[0]).toBeCloseTo(60, 8)
    expect(d.overflow).toBe(back[0])
    expect(back[1]).toBe(0)
  })
  it('holds a blocked downstream conduit with no fictitious release', () => {
    const { d } = move([edge('A->B', 0, 1), edge('B->C', 1, 2)], ['C'], [250, 0, 0], 1, [1, 0, 1])
    expect(d.released).toBe(0)
    expect(d.overflow).toBeGreaterThan(0)
    expect(d.held + d.overflow).toBeCloseTo(250, 8)
  })
  it('excludes conflicting continuations and rejects cycles, duplicate IDs and inconsistent node cells', () => {
    const a = edge('A->B', 0, 1),
      b = edge('B->A', 1, 0)
    expect(buildNetwork([a, b], ['B']).excluded).toEqual([b])
    expect(() => buildNetwork([a, b], [])).toThrow(/cycle/)
    expect(() => buildNetwork([a, a], [])).toThrow(/Invalid reach/)
    expect(() => buildNetwork([a, edge('B->C', 0, 2)], [])).toThrow(/junction/)
    expect(() => buildNetwork([{ ...a, length: NaN }], [])).toThrow()
    expect(() => router(buildNetwork([a], []), 0.016, [1, 1], 1, 61)).toThrow()
    expect(() => run({ ...defaults(), inlet: NaN })).toThrow()
  })
  it('keeps the derived geometry opt-in and all connections auditable', () => {
    const { survey, extended } = networks
    expect([survey.links.length, survey.connected, survey.ends.length, survey.exits.length]).toEqual([
      188, 3, 120, 2,
    ])
    expect([extended.links.length, extended.connected, extended.ends.length, extended.exits.length]).toEqual([
      255, 6, 115, 3,
    ])
    expect(survey.links.every((l) => l.kind === 'survey')).toBe(true)
    expect(extended.links.filter((l) => l.kind !== 'survey')).toHaveLength(67)
    expect(survey.links.filter((l) => l.a === l.b)).toHaveLength(33)
  })
  it.each([0, 53, 164, 392])('balances all stores with inferred links at %i mm', (mm) => {
    const sim = run({
      ...defaults('extended'),
      mm,
      bypass: 0,
      prior: 2 * mm,
      duration: 1 + (mm % 9),
      inlet: 87,
      skew: 40,
      outfall: mm % 100,
    })
    for (const t of sim.timing) {
      const d = t.drain!
      expect(Math.abs(t.delta)).toBeLessThan(0.0001)
      expect(Math.abs(d.captured - d.held - d.overflow - d.returned - d.released)).toBeLessThan(0.0001)
      expect(d.held).toBeLessThanOrEqual(t.stored)
      expect(
        d.contents.every(
          (v, i) =>
            v >= 0 &&
            v <=
              networks.extended.links[i].width *
                networks.extended.links[i].depth *
                networks.extended.links[i].length +
                1e-8,
        ),
      ).toBe(true)
      if (!mm) expect(d.captured + t.stored + t.discharge).toBe(0)
    }
  })
  it('reproduces the two original decisions without changing the daily issue', () => {
    const s = defaults('legacy'),
      clear = { ...s, block: 0, pump: 500 }
    expect(assess(s, run(s), 3).gap).toBe(3056)
    expect(assess(clear, run(clear), 3).gap).toBe(2477)
    const f = {
      day: '2026-10-16',
      stamp: Date.parse('2026-10-15T15:00:00+05:30'),
      gfs: Array.from({ length: 96 }, (_, i) => (i === 52 ? 85 : 0)),
      ecmwf: Array.from({ length: 96 }, (_, i) => (i === 54 ? 98 : 0)),
      imported: false,
    }
    expect(forecastSetup(f)).toEqual({ ...s, feed: f, block: 0 })
    expect(
      createHash('sha256')
        .update(JSON.stringify(issue(empty(), f)))
        .digest('hex'),
    ).toBe('c6bd43ce736bc8b2e87d0eb1181b8a5cc14a2c5b619163a3ffb30411f9aac15a')
  })
  it('exports the chosen evidence tier and only ranks simulated returns observed by the selected hour', () => {
    const s = defaults('extended'),
      sim = run(s)
    expect(priority(sim.timing[0].drain!)).toBeUndefined()
    const message = bulletin(s, assess(s, sim, 3))
    expect(message).toContain('Inferred connections are hypothetical')
    expect(message).toContain(priority(sim.timing[3].drain!)![0])
  })
})

it('reports V5 access disagreements per segment in both directions and rejects mixed hours', () => {
  const s = defaults(),
    h = defaults('extended')
  const sim = run(s),
    a = assess(s, sim, 3),
    b = assess(h, run(h), 3)
  const changes = accessDifference(a, b)
  expect(changes.both + changes.onlyDrawn).toBe(a.blocked)
  expect(changes.both + changes.onlyInferred).toBe(b.blocked)
  const different = a.state.filter((x, i) => x.blocked !== b.state[i].blocked).length
  expect(changes.onlyDrawn + changes.onlyInferred).toBe(different)
  expect(changes.roads.reduce((n, item) => n + item.total, 0)).toBe(different)
  expect(new Set(changes.roads.map((v) => v.name)).size).toBe(changes.roads.length)
  expect(accessDifference(a, a).roads).toEqual([])
  expect(() => accessDifference(assess(s, sim, 4), b)).toThrow(/Incompatible/)
})
