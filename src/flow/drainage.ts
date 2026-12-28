import survey from '../../data/flow/survey.json'
import geometry from '../../data/flow/network.json'

export type DrainMode = 'survey' | 'extended' | 'legacy'
export const modeLabels = {
  survey: 'V5 · As drawn',
  extended: 'V5 · With inferred links',
  legacy: 'V4.1 · Original',
}
export type Reach = {
  name: string
  a: number
  b: number
  width: number
  depth: number
  length: number
  slope: number
  path: number[][]
  kind: string
}
export const sources: Record<string, string> = {
  survey: 'As drawn on GCC sheets',
  road: 'Inferred along a mapped road',
  junction: 'Inferred junction',
  chord: 'Inferred straight connection',
  cross: 'Cross-ward assumption',
}
// Rectangular, open, uniform-flow approximation at the current average water depth.
export function manning(l: Reach, h: number, n: number) {
  const area = l.width * h
  return (area * (area / (l.width + 2 * h)) ** (2 / 3) * Math.sqrt(l.slope)) / n
}

export function buildNetwork(input: Reach[], outlets: string[]) {
  const out = new Set(outlets)
  const nodes = new Map<string, number>()
  const positions = new Map<string, number>()
  function node(uid: string, cell: number) {
    if (!uid || !Number.isInteger(cell) || cell < 0 || (positions.has(uid) && positions.get(uid) !== cell))
      throw Error('Invalid junction ' + uid)
    if (!nodes.has(uid)) nodes.set(uid, nodes.size)
    positions.set(uid, cell)
    return nodes.get(uid)!
  }
  const excluded = input.filter((l) => out.has(l.name.split('->')[0]))
  const seen = new Set<string>()
  const links = input
    .filter((l) => !excluded.includes(l))
    .map((l) => {
      const [from, to, rest] = l.name.split('->')
      if (
        !from ||
        !to ||
        rest !== undefined ||
        seen.has(l.name) ||
        ![l.width, l.depth, l.length, l.slope].every((x) => Number.isFinite(x) && x > 0)
      )
        throw Error('Invalid reach ' + l.name)
      seen.add(l.name)
      return {
        ...l,
        from,
        to,
        u: node(from, l.a),
        v: node(to, l.b),
        exit: out.has(to),
        connected: false,
        terminal: false,
      }
    })
  const outgoing = Array.from({ length: nodes.size }, () => [] as number[])
  const degree = new Int32Array(nodes.size)
  links.forEach((l, i) => {
    outgoing[l.u].push(i)
    degree[l.v]++
  })
  const order: number[] = []
  const queue = outgoing.map((_, i) => i).filter((i) => degree[i] === 0)
  for (const u of queue) {
    for (const i of outgoing[u]) {
      order.push(i)
      if (--degree[links[i].v] === 0) queue.push(links[i].v)
    }
  }
  if (order.length !== links.length) throw Error('Directed cycle in drains')
  // A path means at least one continuation reaches a marked outlet. Branches may still end elsewhere.
  for (let j = order.length - 1; j >= 0; j--) {
    const l = links[order[j]]
    l.connected = l.exit || outgoing[l.v].some((i) => links[i].connected)
    l.terminal = !l.exit && outgoing[l.v].length === 0
  }
  return {
    links,
    order,
    count: nodes.size,
    outgoing,
    excluded,
    connected: links.filter((l) => l.connected).length,
    ends: [...new Set(links.filter((l) => l.terminal).map((l) => l.to))],
    exits: [...new Set(links.filter((l) => l.exit).map((l) => l.to))],
  }
}
export type Network = ReturnType<typeof buildNetwork>
const drawn = survey.links
  .filter((l) => l.ok)
  .map((l) => ({
    ...l,
    width: l.width!,
    depth: l.depth!,
    slope: l.slope!,
    kind: 'survey',
    length: (geometry.lengths as Record<string, number>)[l.name],
  }))
const outlets = survey.out.map((o) => o.name)
export const networks = {
  survey: buildNetwork(drawn, outlets),
  extended: buildNetwork([...drawn, ...geometry.extensions], outlets),
}

const bins = 256
// Tabulate the monotone implicit equation V_after + dt * Q(V_after) = V_before + inflow.
// Finer spacing close to empty protects low flows. Overflow is returned to the source surface.
function reservoir(l: Reach, n: number, availability: number, dt: number) {
  const max = l.width * l.depth * l.length
  const x = new Float64Array(bins + 1),
    y = new Float64Array(bins + 1)
  for (let j = 1; j <= bins; j++) {
    const fraction = (j / bins) ** 2
    y[j] = max * fraction
    x[j] = y[j] + dt * availability * manning(l, l.depth * fraction, n)
  }
  return {
    limit: x[bins],
    remaining: (total: number) => {
      if (total >= x[bins]) return max
      if (availability === 0) return total
      let lo = 0,
        hi = bins
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1
        if (x[mid] < total) lo = mid
        else hi = mid
      }
      return Math.min(total, y[lo] + ((y[hi] - y[lo]) * (total - x[lo])) / (x[hi] - x[lo]))
    },
  }
}

export type DrainStats = {
  captured: number
  released: number
  returned: number
  overflow: number
  held: number
  through: number
  ends: Record<string, number>
  transported: number[]
  contents: number[]
}

export function router(graph: Network, roughness: number, open: number[], outlet: number, dt = 60) {
  if (
    !Number.isInteger(dt) ||
    dt <= 0 ||
    900 % dt !== 0 ||
    !(roughness > 0) ||
    !Number.isFinite(roughness) ||
    ![outlet, ...open].every((x) => x >= 0 && x <= 1)
  )
    throw Error('Invalid drain parameters')
  const { links, order, count } = graph
  const held = new Float64Array(links.length),
    delivered = held.slice()
  const receipt = new Float64Array(count),
    perNode = receipt.slice(),
    perCell = new Float64Array(open.length)
  const rates = links.map((l) => {
    if (l.a >= open.length || l.b >= open.length) throw Error('Drain outside grid')
    const q = manning(l, l.depth, roughness)
    perNode[l.u] += q
    perCell[l.a] += q
    return q
  })
  const parts = 900 / dt
  const rules = links.map((l, i) => ({
    ...reservoir(l, roughness, open[l.a] * (l.exit ? outlet : 1), dt),
    branch: rates[i] / perNode[l.u],
    local: rates[i] / perCell[l.a] / parts,
  }))
  const ends: Record<string, number> = Object.fromEntries(graph.ends.map((k) => [k, 0]))
  let released = 0,
    returned = 0,
    overflow = 0,
    captured = 0,
    through = 0
  function advance(
    intake: Float64Array,
    back: Float64Array,
    transfer?: (a: number, b: number, q: number) => void,
  ) {
    if (intake.length !== open.length || back.length !== open.length || back === intake)
      throw Error('Invalid surface arrays')
    for (let i = 0; i < intake.length; i++) {
      const q = intake[i]
      if (!Number.isFinite(q) || q < 0 || (q > 0 && (!perCell[i] || !open[i]))) throw Error('Invalid inlet volume')
      captured += q
    }
    for (let tick = 0; tick < parts; tick++) {
      receipt.fill(0)
      for (const i of order) {
        const l = links[i],
          rule = rules[i]
        const available = held[i] + intake[l.a] * rule.local + receipt[l.u] * rule.branch
        if (!available) continue
        const usable = Math.min(available, rule.limit)
        if (available > usable) {
          back[l.a] += available - usable
          overflow += available - usable
        }
        held[i] = rule.remaining(usable)
        const q = usable - held[i]
        if (!q) continue
        delivered[i] += q
        through += q
        if (transfer && l.a !== l.b) transfer(l.a, l.b, q)
        if (l.exit) released += q
        else if (l.terminal) {
          back[l.b] += q
          returned += q
          ends[l.to] += q
        } else receipt[l.v] += q
      }
    }
  }
  function stats(): DrainStats {
    return {
      captured,
      released,
      returned,
      overflow,
      held: held.reduce((a, b) => a + b, 0),
      through,
      ends: { ...ends },
      transported: Array.from(delivered),
      contents: Array.from(held),
    }
  }
  return { advance, stats, sources: Array.from(perCell.keys()).filter((i) => perCell[i] > 0) }
}
export function priority(d: DrainStats) {
  return Object.entries(d.ends)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] as [string, number] | undefined
}
