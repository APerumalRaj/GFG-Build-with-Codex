import { describe, it, expect } from 'vitest'
import { pilot, trialReport, type Round } from '../src/flow/timed57'
import {
  survey58,
  coverage,
  extra,
  networkReview,
  parsePilot,
  reviewBatch,
  deltaSummary,
} from '../src/flow/audit58'
import { networks } from '../src/flow/drainage'
import { WARNING } from '../src/engine'
import audit from '../data/flow/links58.json'
describe('V5.8 network survey', () => {
  it('reconciles drawn reach counts with a reverse traversal, separately from assumptions', () => {
    const base = survey58([]),
      all = survey58(extra.map((l) => l.name))
    expect(extra).toHaveLength(67)
    expect(base.drawn).toHaveLength(188)
    expect(base.connected).toBe(audit.documented)
    expect(all.connected).toBe(audit.hypothetical)
    expect(all.assumed).toBeGreaterThan(0)
    expect(all.connected + all.assumed).toBe(networks.extended.connected)
    expect(base.holds).toHaveLength(185)
    expect(coverage(base.endpoints).size).toBe(185)
    expect(coverage(all.endpoints).size).toBe(185)
  })
  it('tests every single-link addition and removal independently of the application model', () => {
    const all = extra.map((l) => l.name)
    for (const item of audit.checks) {
      expect(survey58([item.name]).connected - audit.documented).toBe(item.alone)
      expect(audit.hypothetical - survey58(all.filter((e) => e !== item.name)).connected).toBe(item.dependent)
    }
    expect(networks.survey.connected).toBe(3)
  })
  it('deduplicates converging survey checks and rejects unknown overlays', () => {
    const [a, b] = survey58([]).endpoints
    expect(coverage([a, b, a]).size).toBe(coverage([a, b]).size)
    expect(() => survey58(['invented'])).toThrow()
    expect(() => survey58([extra[0].name, extra[0].name])).toThrow()
  })
  it('unions the endpoints and makes a path traceable in the export', () => {
    const lines = survey58([]),
      end = lines.endpoints[0]
    expect(end.upstream.size).toBeGreaterThan(1)
    expect(end.trail.at(-1)?.to).toBe(end.id)
    const text = networkReview(lines, [end])
    for (const t of [
      WARNING,
      end.id,
      '185',
      'Approx. lat, lon',
      'Site reference ____',
      'No verified connection added',
    ])
      expect(text).toContain(t)
    for (let i = 1; i < end.trail.length; i++) expect(end.trail[i - 1].to).toBe(end.trail[i].from)
  })
})
const rows = pilot(),
  now = Date.UTC(2026, 9, 18, 7)
const answers = ['3056', 'both', '579', 'requests', 'unknown', 'field']
function file(t = now, role = 'Independent volunteer', reverse = false, partial = false) {
  const m: Round = {
    started: t,
    tool: false,
    ms: 50000,
    answers: ['0', 'clear', '35', 'requests', 'close', 'field'],
  }
  const a = {
    started: t + 52000,
    tool: true,
    ms: 32000,
    answers: partial ? answers.slice(0, 5).concat('') : answers,
  }
  return trialReport(
    rows,
    role,
    reverse
      ? [
          { ...a, started: t },
          { ...m, started: t + 35000 },
        ]
      : [m, a],
  )
}
const check = (s: string[]) => reviewBatch(rows, s, now + 1000000)
describe('anonymous pilot audit using synthetic records only', () => {
  it('reconstructs both conditions and validates canonical exports including CRLF', () => {
    const v = parsePilot(rows, file().replaceAll('\n', '\r\n'), now + 1000000)
    expect(v.rounds[0].ms).toBe(50000)
    expect(v.rounds[1].answers).toEqual(answers)
    const r = deltaSummary(check([file(), file(now + 150000, 'Independent volunteer', true)]).accepted, rows)
    expect(r).toMatchObject({
      n: 2,
      first: 1,
      seconds: -18,
      points: 4,
      shortages: [2, 0],
      closures: [2, 0],
      unsafe: [2, 0],
    })
  })
  it('partitions practice, consent-free, incomplete and inconsistent inputs', () => {
    const b = check([
      file(now, 'Practice'),
      file(now, 'Independent volunteer', false, true),
      file().replace('consent', 'other'),
      file().replace('579', '580'),
    ])
    expect(b).toMatchObject({ practice: 1, invalid: 2, incomplete: 1, accepted: [] })
    expect(deltaSummary(b.accepted, rows).seconds).toBeNull()
  })
  it('quarantines every copy with repeated timestamp even if the role changes', () => {
    const b = check([file(), file(now, 'Planning practitioner'), file(now + 150000)])
    expect(b.duplicate).toBe(2)
    expect(b.accepted).toHaveLength(1)
  })
  it('refuses unsupported roles, future times, changing the scenario or edited totals', () => {
    for (const f of [
      file(now, 'Unknown'),
      file(now + 2000000),
      file().replace('4046', '4066'),
      file().replace('6/6 correct', '5/6 correct'),
      file() + '\nnote',
      file().replace('50000 ms', '80000 ms'),
      'x'.repeat(70000),
    ])
      expect(check([f]).invalid).toBe(1)
  })
  it('does not pool orders silently or treat a missing answer as zero', () => {
    const b = check([file(), file(now + 200000, 'Planning practitioner', false, true)])
    expect(b.incomplete).toBe(1)
    const d = deltaSummary(b.accepted, rows)
    expect(d.n).toBe(1)
    expect(d.first).toBe(0)
  })
})
