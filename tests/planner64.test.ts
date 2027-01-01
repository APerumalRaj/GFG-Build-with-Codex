import { expect, it } from 'vitest'
import { audit, assessPair, formatRecord, grade, rotation, type Pair } from '../src/flow/planner64'
const now = 1800000000000
function fixture(seq = 0, serial = seq, role: Pair['role'] = 'proxy'): Pair {
  const t = now - 10000000 + serial * 100000
  return {
    id: '10000000-0000-4000-8000-' + String(serial).padStart(12, '0'),
    sequence: seq,
    role,
    consent: role !== 'practice',
    independent: role !== 'practice',
    rounds: rotation(seq).map(({ caseId, assisted }, i) => {
      const a = caseId === 'A'
      const start = t + i * 30000,
        ms = assisted ? 5000 : 12000
      return {
        caseId,
        assisted,
        start,
        end: start + ms,
        ms,
        interrupted: false,
        answers: {
          gap: a ? 2846 : 6961,
          change: a ? -474 : -159,
          areas: a ? [2, 4] : [4],
          meals: a ? 38370 : 74568,
          road: 'verify',
          access: 'unknown',
          priority: 'staff',
        },
      }
    }),
  }
}
const read = (rows: Pair[]) => audit(rows.map(formatRecord), now)
it('crosses conditions and cases and reconstructs perfect responses from independent keys', () => {
  const cells = new Set<string>()
  for (let i = 0; i < 4; i++) {
    const p = fixture(i)
    cells.add(JSON.stringify(p.rounds[0].caseId) + p.rounds[0].assisted)
    expect(assessPair(p).map((x) => x.points)).toEqual([6, 6])
    expect(read([p]).groups[0].balanced).toBe(false)
  }
  expect(cells.size).toBe(4)
})
it('separates missed local harm, spurious flags, unknowns, zeros, signs and safety errors', () => {
  const p = fixture(),
    r = p.rounds[0]
  Object.assign(r.answers, { gap: 0, areas: [0, 2], change: 474, road: 'safe', access: 'ready' })
  expect(grade(r)).toMatchObject({
    missed: [4],
    spurious: [0],
    shortage: true,
    unsafe: true,
    capacity: true,
    points: 1,
    missing: 0,
  })
  r.answers.areas = []
  expect(grade(r).missed).toEqual([2, 4])
  r.answers.areas = null
  expect(grade(r)).toMatchObject({ missing: 1, missed: [] })
  expect(read([p]).counts.incomplete).toBe(1)
})
it('separates practice, interruption, clock mismatch and all duplicate copies including round collisions', () => {
  const a = fixture(),
    b = fixture(1),
    c = fixture(2),
    d = fixture(3)
  a.rounds[0].interrupted = true
  b.rounds[0].ms += 9000
  d.rounds[0].start = c.rounds[1].start
  d.rounds[0].end = d.rounds[0].start + d.rounds[0].ms
  expect(read([a, b, c, d, fixture(0, 7, 'practice')]).counts).toMatchObject({
    practice: 1,
    timing: 2,
    duplicate: 2,
    eligible: 0,
  })
  expect(read([c, c]).counts.duplicate).toBe(2)
})
it('replays answers and rejects altered scores, added identifiers, bad chronology, inputs or arms', () => {
  const raw = formatRecord(fixture())
  const variants = [
    (v: any) => v.scores[0].points--,
    (v: any) => (v.person = 'unexpected'),
    (v: any) => (v.source = 'other'),
    (v: any) => (v.consent = false),
    (v: any) => (v.independent = false),
    (v: any) => (v.rounds[0].caseId = 'B'),
    (v: any) => (v.rounds[1].start = v.rounds[0].start),
    (v: any) => (v.rounds[0].answers.areas = [2, 2]),
    (v: any) => (v.rounds[0].answers.gap = '2846'),
    (v: any) => (v.rounds[1].end = now + 5000),
    (v: any) => (v.sequence = 99),
    (v: any) => (v.rounds[1].assisted = 1),
    (v: any) => (v.rounds[0].answers.access = 'bad'),
  ]
  const rows = variants.map((fn) => {
    const v = JSON.parse(raw)
    fn(v)
    return JSON.stringify(v)
  })
  expect(audit([...rows, 'bad', ' '.repeat(65537) + raw], now).counts.invalid).toBe(rows.length + 2)
  expect(() => audit(Array(31).fill(raw), now)).toThrow()
})
it('withholds unbalanced results and never pools roles or averages the wrong arm', () => {
  const pairs = [0, 1, 2, 3].map((x) => fixture(x))
  pairs[3].rounds[0].answers.areas = []
  const r = read([...pairs, fixture(0, 6, 'practitioner')])
  const g = r.groups.find((v) => v.role === 'proxy')!
  expect(g.balanced).toBe(true)
  expect(g.summary?.seconds).toBe(-7)
  expect(g.summary?.arms.map((s) => [s.missed, s.possible])).toEqual([
    [0, 6],
    [2, 6],
  ])
  expect(g.sequences.map((s) => s.n)).toEqual([1, 1, 1, 1])
  expect(r.groups.find((v) => v.role === 'practitioner')!.summary).toBeNull()
  expect(read([...pairs, fixture(0, 9)]).groups[0].summary).toBeNull()
})
it('withholds practice that purports to consent and rejects stale time or surplus fields', () => {
  const p = fixture(0, 0, 'practice')
  p.consent = true
  expect(read([p]).counts.invalid).toBe(1)
  const q = fixture()
  Object.assign(q.rounds[0].answers, { address: 'extra' })
  expect(read([q]).counts.invalid).toBe(1)
  expect(audit([formatRecord(fixture())], now - 30000000).counts.invalid).toBe(1)
  expect(() => audit([], NaN)).toThrow()
})
it('computes every subset across both case keys including null and explicit none', () => {
  for (const r of fixture().rounds) {
    const harm = r.caseId === 'A' ? [2, 4] : [4]
    for (let mask = 0; mask < 256; mask++) {
      const selected = Array.from({ length: 8 }, (_, i) => i).filter((i) => mask & (1 << i))
      const g = grade({ ...r, answers: { ...r.answers, areas: selected } })
      const tp = harm.filter((i) => mask & (1 << i)).length
      expect(g.missed.length).toBe(harm.length - tp)
      expect(g.spurious.length).toBe(selected.length - tp)
      expect(g.points).toBe(5 + Number(tp === harm.length && selected.length === tp))
    }
  }
})
