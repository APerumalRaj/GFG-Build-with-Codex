import { describe, it, expect } from 'vitest'
import {
  fieldTemplate,
  auditFile,
  auditReports,
  blank,
  fieldSummary,
  inspectDrains,
  drainNote,
  reachCapacity,
  sites53,
  studyTotals,
  studyReport,
  weatherProof,
  type Report,
} from '../src/flow/field53'
import { empty, type Log } from '../src/flow/learn'
import { areas, defaults, version, run, assess, cellZones } from '../src/flow/core'
import { WARNING } from '../src/engine'
const now = Date.parse('2026-02-05T10:00:00Z'),
  day = '2026-02-03',
  stamp = Date.parse('2026-02-02T09:00:00Z')
const log = (): Log => ({
  ...empty(),
  issues: [
    { version, f: { day, stamp }, areas: areas.map(() => ({ base: 0.15, p: 0.75 })) } as Log['issues'][number],
  ],
})
function row(patch: Partial<Report> = {}): Report {
  return {
    ...blank(day, 0, String(stamp)),
    time_ist: '11:30',
    source: 'field',
    ref: 'PrivateRef88',
    status: 'wet',
    depth_cm: '12.5',
    coverage: 'spot',
    road: 'closed',
    marker: 'B1',
    verified: 'yes',
    ...patch,
  }
}
describe('timed evidence at one fixed checkpoint', () => {
  it('matches only an issued reference and protects the original data', () => {
    const book = log(),
      before = structuredClone(book)
    const audit = auditReports([row()], book, now)
    expect(audit.base).toMatchObject({ n: 1, miss: 1 })
    expect(audit.learned).toMatchObject({ n: 1, hit: 1 })
    expect(book).toEqual(before)
    expect(fieldSummary(audit)).toContain(WARNING)
    for (const value of ['PrivateRef88', 'B1', day, '12.5', String(stamp)])
      expect(fieldSummary(audit)).not.toContain(value)
  })
  it('rejects hindsight, incompatible issue fingerprints, wrong dates and partial evidence', () => {
    for (const patch of [
      { day: '2026-02-05' },
      { day: '2026-02-30' },
      { time_ist: '24:05' },
      { time_ist: '' },
      { issue_ms: String(stamp + 1) },
      { ref: '' },
      { ref: '=1+1' },
      { source: 'estimate' },
      { source: 'gauge' },
      { verified: 'no' },
      { marker: '' },
      { status: 'wet', depth_cm: '0' },
      { road: 'unverified' },
    ]) {
      expect(auditReports([row(patch)], log(), now).base.n).toBe(0)
    }
  })
  it('never treats a spot zero, open road or missing depth as a dry day', () => {
    for (const depth_cm of ['', '0', '-1', '  ', '0x0', '1e1', 'NaN']) {
      expect(auditReports([row({ depth_cm, status: 'dry', road: 'open' })], log(), now).base.n).toBe(0)
    }
    expect(auditReports([row({ status: 'dry', coverage: 'day', depth_cm: '0' })], log(), now).base.tn).toBe(1)
    expect(auditReports([row({ status: 'unknown', coverage: 'day', depth_cm: '0' })], log(), now).base.n).toBe(0)
  })
  it('does not turn drain restrictions, weather or changes in stage into wet labels', () => {
    const a = auditReports(
      [
        row({
          status: 'unknown',
          depth_cm: '',
          rain_mm: '120',
          drain_lps: '170',
          blocked_pct: '95',
          stage_cm: '-22',
          datum: 'LevelA',
        }),
      ],
      log(),
      now,
    )
    expect(a.base.n).toBe(0)
    expect(a.context).toMatchObject({ rain: 1, drain: 1, stage: 1 })
    for (const patch of [
      { rain_mm: '-1' },
      { blocked_pct: '101' },
      { blocked_pct: '-1' },
      { drain_lps: 'Infinity' },
      { stage_cm: '30' },
      { outfall_cm: '18' },
    ])
      expect(auditReports([row(patch)], log(), now).base.n).toBe(0)
  })
  it('isolates an unmatched field sheet and missing books', () => {
    for (const book of [null, empty()]) expect(auditReports([row()], book, now).base.n).toBe(0)
    expect(auditReports([row({ issue_ms: '' })], log(), now).base.n).toBe(0)
    const b = log()
    b.labels = [{ day, area: 1, stamp: now - 100, value: 1, evidence: { kind: 'field', ref: 'PrivateRef88' } }]
    expect(auditReports([row()], b, now).base.n).toBe(0)
  })
  it('holds conflicting outcomes and withdrawals for review', () => {
    const book = log()
    book.labels = [{ day, area: 0, value: 0, stamp: now - 1000, evidence: { kind: 'official', ref: 'A11' } }]
    expect(auditReports([row()], book, now).base.n).toBe(0)
    book.amendments = [
      {
        day,
        area: 0,
        value: null,
        stamp: now - 500,
        reason: 'wrong-target',
        evidence: { kind: 'field', ref: 'A12' },
      },
    ]
    expect(auditReports([row()], book, now).base.n).toBe(0)
  })
  it('provides eight unfilled forms and fails closed on duplicates, formula input and incorrect headers', () => {
    const sheet = fieldTemplate(day, String(stamp))
    expect(sheet.trim().split('\n')).toHaveLength(9)
    expect(auditFile(sheet, log(), now).base.n).toBe(0)
    const csv = [sheet.split(/\r?\n/)[0], Object.values(row()).join(',')].join('\r\n')
    expect(auditFile(csv, log(), now).base.n).toBe(1)
    for (const text of [
      sheet.repeat(2),
      csv + '\n' + Object.values(row()).join(','),
      csv.replace('depth_cm', 'level'),
      csv.replace('B1', '=SUM(A1)'),
      csv.replace('B1', 'x,y'),
    ])
      expect(() => auditFile(text, log(), now)).toThrow()
  })
})
describe('same demand, same weather', () => {
  it('compares a restricted outlet with local clearing while conserving volume', () => {
    const s = defaults(),
      r = assess(s, run(s), 3),
      original = structuredClone(s)
    const v = inspectDrains(s, r, 20)
    expect(s).toEqual(original)
    expect(v.map((v) => [v.setup.outfall, v.setup.block])).toEqual([
      [70, 45],
      [20, 45],
      [20, 0],
    ])
    expect(v[0].r.gap).toBe(2846)
    for (const x of v) {
      expect(x.r.request).toBe(r.request)
      expect(x.r.groups.map((g) => g.need)).toEqual(r.groups.map((g) => g.need))
      expect(x.r.t.raw).toBe(r.t.raw)
      expect(Math.abs(x.r.t.delta)).toBeLessThan(1e-4)
      expect(x.r.t.t).toBe(3)
    }
    expect(drainNote(v)).toContain(WARNING)
    expect(drainNote(v)).toContain(String(v[2].r.gap))
  })
  it('keeps unknown drainage geometry unknown, without silently increasing outlet capacity', () => {
    const s = { ...defaults('legacy'), outfall: 0 }
    expect(reachCapacity(s)).toEqual([])
    const r = assess(s, run(s), 1)
    expect(inspectDrains(s, r, 20).every((x) => x.setup.outfall === 0)).toBe(true)
    expect(() => inspectDrains(s, r, -1)).toThrow()
    expect(() => inspectDrains(s, r, NaN)).toThrow()
  })
  it('evaluates only local reaches with physical limits', () => {
    const s = defaults()
    const list = reachCapacity(s)
    expect(list.length).toBeGreaterThan(0)
    for (const v of list) {
      expect(cellZones[v.link.a]).toBe(s.focus)
      expect(v.available).toBeLessThanOrEqual(v.rating)
    }
    expect(reachCapacity({ ...s, block: 100 }).every((v) => v.available === 0)).toBe(true)
  })
})
describe('locked instrument studies', () => {
  it('counts paired opportunities rather than independent weather systems', () => {
    expect(sites53.length).toBe(6)
    expect(studyTotals).toMatchObject({
      n: 491,
      possible: 618,
      heavy: 33,
      earlier: 31,
      passed: 0,
      clusters: 2,
      weather: 1,
    })
    expect(studyReport()).toContain(WARNING)
    expect(studyReport()).toContain('Ganesapuram')
    expect(weatherProof('gan', 'B').improvement).toBeCloseTo(14.86, 2)
    expect(weatherProof('gan', 'B').passed).toBe(false)
  })
})
