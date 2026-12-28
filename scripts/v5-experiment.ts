import { accessDifference, defaults, run, assess, areas, cellZones, type Setup } from '../src/flow/core'
import { buildNetwork, router, networks, priority } from '../src/flow/drainage'
const line = {
  name: 'A->B',
  width: 1.2,
  depth: 1,
  length: 100,
  slope: 0.005,
  a: 0,
  b: 1,
  path: [],
  kind: 'synthetic',
}
const single = router(buildNetwork([line], ['B']), 0.016, [1, 1], 1)
let previous = 0
for (let k = 0; k < 8; k++) {
  previous = single.stats().released
  single.advance(new Float64Array([0.12 * 900, 0]), new Float64Array(2))
}
const uniform = {
  flow: (single.stats().released - previous) / 900,
  depth: single.stats().held / (line.width * line.length),
}
const topology = Object.entries(networks).map(([name, g]) => ({
  name,
  active: g.links.length,
  connected: g.connected,
  junctions: g.count,
  unresolved: g.ends.length,
  exits: g.exits,
  excluded: g.excluded.map((l) => l.name),
  same: g.links.filter((l) => l.a === l.b).length,
  paths: g.links.filter((l) => l.connected).map((l) => l.name),
}))
function test(label: string, patch: Partial<Setup>, dt = 60) {
  const s = { ...defaults(), ...patch },
    sim = run(s, dt)
  const maxError = Math.max(...sim.timing.map((t) => Math.abs(t.delta)))
  const checks = [3, 48].map((i) => {
    const a = assess(s, sim, i),
      t = a.t,
      d = t.drain
    const top = d && priority(d)
    const link = top && s.drainMode !== 'legacy' ? networks[s.drainMode].links.find((l) => l.to === top[0]) : null
    return {
      hour: i,
      exposure: a.exposed,
      unmatched: a.gap,
      excluded: a.blocked,
      raw: t.raw,
      stored: t.stored,
      discharge: t.discharge,
      held: d?.held,
      captured: d?.captured,
      returned: d?.returned,
      overflow: d?.overflow,
      background: t.boundary,
      pumped: t.pumping,
      soil: t.loss,
      top,
      zone: link && areas[cellZones[link.b]].name,
    }
  })
  if (!(maxError < 1e-4)) throw Error('Balance regression')
  return { label, dt, maxError, checks }
}
const examples = [
  test('original', { drainMode: 'legacy' }),
  test('original intervention', { drainMode: 'legacy', block: 0, pump: 500 }),
  test('as drawn', {}),
  test('coarse', {}, 300),
  test('fine', {}, 30),
  test('inferred', { drainMode: 'extended' }),
  test('clear', { block: 0 }),
  test('clear and pump', { block: 0, pump: 500 }),
  test('no inlets', { inlet: 0 }),
  test('no background', { bypass: 0 }),
  test('no outlets', { outfall: 0 }),
  test('dry', { mm: 0 }),
  test('lower rain', { scale: 80 }),
  test('higher rain', { scale: 120 }),
]
const a = defaults(),
  b = defaults('extended')
const access = accessDifference(assess(a, run(a), 3), assess(b, run(b), 3))
console.log(JSON.stringify({ uniform, topology, examples, access }, null, 2))
