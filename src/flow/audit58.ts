import { networks } from './drainage'
import { grade, questions, trialReport, type pilot, type Round } from './timed57'
import { coords } from '../pilot/model'
import { WARNING } from '../engine'
import check from '../../data/flow/links58.json'

type Link = (typeof networks.extended.links)[number]
export const extra = networks.extended.links
  .filter((l) => l.kind !== 'survey')
  .sort((a, b) => a.name.localeCompare(b.name))
export const surveyTerms = check
type End = { id: string; upstream: Set<string>; trail: Link[] }
export function coverage(ends: End[]) {
  return new Set(ends.flatMap((e) => [...e.upstream]))
}
export function survey58(selection: string[]) {
  const active = new Set(selection)
  if (active.size !== selection.length || selection.some((n) => !extra.some((l) => l.name === n)))
    throw Error('Select distinct mapped connections')
  const g = networks.extended
  const links = g.order.map((i) => g.links[i]).filter((l) => l.kind === 'survey' || active.has(l.name))
  const drawn = links.filter((l) => l.kind === 'survey')
  const reached = new Set<string>(),
    connected = new Set<string>()
  const upstream = new Map<string, Set<string>>()
  const trails = new Map<string, Link[]>()
  const origin = new Set(links.map((l) => l.from))
  for (const l of [...links].reverse()) {
    if (l.exit || reached.has(l.to)) {
      reached.add(l.from)
      connected.add(l.name)
    }
  }
  // Distinct unresolved original segments upstream of each endpoint. Never sum overlapping branches.
  for (const link of links) {
    const set = upstream.get(link.to) ?? new Set<string>()
    for (const id of upstream.get(link.from) ?? []) set.add(id)
    if (link.kind === 'survey' && !connected.has(link.name)) set.add(link.name)
    upstream.set(link.to, set)
    const before = trails.get(link.from) ?? []
    const trail = [...before, link]
    if ((trails.get(link.to)?.length ?? 0) < trail.length) trails.set(link.to, trail)
  }
  const holds = drawn.filter((l) => !connected.has(l.name))
  const endpoints: End[] = []
  for (const [id, items] of upstream) {
    if (!items.size || origin.has(id) || reached.has(id) || links.some((l) => l.to === id && l.exit)) continue
    endpoints.push({ id, upstream: items, trail: trails.get(id)! })
  }
  endpoints.sort((a, b) => b.upstream.size - a.upstream.size || a.id.localeCompare(b.id))
  if (coverage(endpoints).size !== holds.length) throw Error('Endpoint coverage mismatch')
  return {
    links,
    drawn,
    holds,
    endpoints,
    connected: drawn.length - holds.length,
    assumed: links.filter((l) => l.kind !== 'survey' && connected.has(l.name)).length,
    selected: [...active],
  }
}
export function networkReview(g: ReturnType<typeof survey58>, ends: End[]) {
  return [
    WARNING,
    'V5.8 · Velachery survey worksheet · No verified connection added',
    'GCC-derived drawing. Assumed links are scenarios. Field placement, continuity, direction and actual discharge require verification.',
    'Drawn segments with a mapped path ' +
      g.connected +
      ' / ' +
      g.drawn.length +
      '. Unresolved ' +
      g.holds.length +
      '.',
    'Assumptions considered ' +
      (g.selected.join(', ') || 'none') +
      '. Connected assumed segments ' +
      g.assumed +
      '.',
    'Distinct unresolved drawn segments upstream of the chosen stops ' +
      coverage(ends).size +
      '. Overlap counted once.',
    ...ends.map(
      (e) =>
        e.id +
        ' · Approx. lat, lon ' +
        coords(e.trail.at(-1)!.path.at(-1)! as [number, number]) +
        ' · ' +
        e.upstream.size +
        ' upstream. One chain ' +
        e.trail.map((l) => l.name + (l.kind === 'survey' ? '' : ' [assumed]')).join(' | ') +
        '\n  Site reference ____   IST ____   Direction / blockage ____   Elevation datum ____   Discharge ____',
    ),
    'Record separate references for marker, elevations, obstruction and outlet time. No change to the simulation.',
  ].join('\n')
}

type Rows = ReturnType<typeof pilot>
type Entry = { role: string; rounds: Round[] }
export function parsePilot(rows: Rows, original: string, now: number): Entry {
  const fail = (): never => {
    throw Error('Unrecognized or inconsistent pilot record')
  }
  if (original.length > 65536 || !Number.isFinite(now)) return fail()
  const raw = original.replaceAll('\r\n', '\n').replace(/\n$/, '')
  const lines = raw.split('\n')
  const role = lines[1]?.split(' · ')[2]
  if (!['Planning practitioner', 'Independent volunteer', 'Practice'].includes(role)) return fail()
  const rounds: Round[] = []
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^(Assisted|Worksheet) · (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z) · (\d{1,8}) ms$/)
    if (!m) continue
    const started = Date.parse(m[2]),
      ms = +m[3]
    if (!ms || !Number.isFinite(started) || started + ms > now + 100 || started < 0) return fail()
    const answers = questions.map(([, opts], j) => {
      const text = lines[i + 3 + j]?.split(' | ')[1]
      if (text === 'Unanswered') return ''
      if (!opts.length) return /^\d{1,7}$/.test(text) ? text : fail()
      return opts.find((o) => o[1] === text)?.[0] ?? fail()
    })
    rounds.push({ tool: m[1] === 'Assisted', started, ms, answers })
  }
  const [a, b] = rounds
  if (
    rounds.length !== 2 ||
    a.tool === b.tool ||
    b.started <= a.started ||
    b.started < a.started + a.ms - 100 ||
    trialReport(rows, role, rounds) !== raw
  )
    return fail()
  return { role, rounds }
}
export function reviewBatch(rows: Rows, texts: string[], now: number) {
  if (texts.length > 30) throw Error('Select at most 30 records')
  const entries: Entry[] = [],
    accepted: Entry[] = []
  let invalid = 0,
    practice = 0,
    incomplete = 0,
    duplicate = 0
  const stamps = new Map<number, number>()
  for (const t of texts) {
    try {
      const parsed = parsePilot(rows, t, now)
      if (parsed.role === 'Practice') {
        practice++
        continue
      }
      if (parsed.rounds.some((r) => grade(rows, r.answers).skipped)) {
        incomplete++
        continue
      }
      entries.push(parsed)
      for (const r of parsed.rounds) stamps.set(r.started, (stamps.get(r.started) ?? 0) + 1)
    } catch {
      invalid++
    }
  }
  for (const item of entries) {
    if (item.rounds.some((r) => stamps.get(r.started)! > 1)) duplicate++
    else accepted.push(item)
  }
  return { accepted, invalid, practice, incomplete, duplicate }
}
function median(v: number[]) {
  if (!v.length) return null
  v.sort((a, b) => a - b)
  return (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2
}
export function deltaSummary(entries: Entry[], rows: Rows) {
  const shortages = [0, 0],
    closures = [0, 0],
    unsafe = [0, 0],
    time: number[] = [],
    diff: number[] = []
  for (const item of entries) {
    const pair = [...item.rounds].sort((a, b) => Number(a.tool) - Number(b.tool))
    const scores = pair.map((r, j) => {
      const m = grade(rows, r.answers)
      shortages[j] += Number(m.missed)
      closures[j] += Number(m.restriction)
      unsafe[j] += m.unsafe
      return m.points
    })
    time.push((pair[1].ms - pair[0].ms) / 1000)
    diff.push(scores[1] - scores[0])
  }
  return {
    n: entries.length,
    first: entries.filter((e) => e.rounds[0].tool).length,
    seconds: median(time),
    points: median(diff),
    shortages,
    closures,
    unsafe,
  }
}
