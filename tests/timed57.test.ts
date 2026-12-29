import { describe, it, expect } from 'vitest'
import { WARNING } from '../src/engine'
import {
  study,
  included,
  inspect57,
  preceding,
  report57,
  routes,
  blankPair,
  verifyPair,
  pilot,
  grade,
  trialReport,
} from '../src/flow/timed57'

describe('V5.7 timed comparison', () => {
  it('keeps one local day boundary at month and year changes', () => {
    expect(preceding('2024-12-01', 1)).toBe('2024-11-30')
    expect(preceding('2025-01-01', 3)).toBe('2024-12-29')
  })
  it('keeps missing reports and filtered rows distinct', () => {
    expect(inspect57(0, 0, '2024-09-02').reason).toBe('No earlier report')
    expect(inspect57(1, 0, '2024-12-01').reason).toBe('No eligible report')
    expect(inspect57(1, 1, '2024-12-13').reason).toContain('Excluded')
    expect(inspect57(0, 2, '2024-09-01').reason).toContain('Excluded')
  })
  it('reconciles every filter against stored counts, including undefined recall', () => {
    for (const b of study.blocks)
      b.scores.forEach((s, i) => {
        const rows = b.trace.filter((r) => included(r, i))
        expect(rows).toHaveLength(s[6].n)
        expect(rows.filter((r) => r.level && r.probs[1] >= 0.2)).toHaveLength(s[6].hit)
        if (i === 1) expect(s[6].recall).toBeNull()
      })
  })
  it('preserves a missed case and the exact threshold', () => {
    expect(inspect57(0, 0, '2024-10-10').result).toBe('Miss')
    expect(inspect57(1, 0, '2024-12-13').result).toBe('Hit')
  })
  it('exports both periods with source uncertainty, warnings and failures', () => {
    const t = report57()
    for (const w of [
      WARNING,
      'Open-Meteo',
      'NOAA',
      '08:30',
      'condition 3',
      '2024-10-10',
      '2024-12-01',
      'Held',
      'Three features',
    ])
      expect(t).toContain(w)
  })
})
const now = Date.parse('2026-12-28T00:10:00+05:30')
const street = {
  ...blankPair,
  stamp: '2026-12-27T23:50',
  marker: 'M7',
  datum: 'BM40',
  streetRef: 'A01',
  confirmed: true,
  ground: '100',
  level: '120',
  depth: '20',
  tolerance: '1',
}
const full = {
  ...street,
  route: routes[0].name,
  outRef: 'B01',
  outStamp: '2026-12-28T00:05',
  same: true,
  obstruction: '20',
  invert: '10',
  crown: '30',
  tail: '43',
}
describe('Street evidence', () => {
  it('checks a complete pair over midnight and keeps the road date', () => {
    expect(verifyPair(full, now)).toMatchObject({
      road: 'Wet at marker',
      pair: true,
      minutes: 15,
      outlet: 'Above crown',
      day: '2026-12-27',
    })
  })
  it('keeps the road alone when timing, reference or route cannot be confirmed', () => {
    expect(routes).toHaveLength(3)
    for (const extra of [
      { outStamp: '2026-12-28T00:06' },
      { outStamp: '2026-12-28T00:11' },
      { outStamp: '2026-02-30T12:00' },
      { outRef: 'a01' },
      { same: false },
      { route: 'unknown' },
      { route: '' },
      { obstruction: '101' },
      { tail: '' },
      { flow: '4' },
      { capacity: '0' },
      { invert: '31' },
    ])
      expect(verifyPair({ ...full, ...extra }, now)).toMatchObject({
        pair: false,
        road: 'Wet at marker',
        outlet: null,
      })
  })
  it('withholds contradictions, uncertain depth, invalid identifiers and future evidence', () => {
    for (const extra of [
      { depth: '0' },
      { level: '104' },
      { marker: '' },
      { datum: '' },
      { confirmed: false },
      { stamp: '2026-12-28T00:11' },
      { allDay: true },
      { tolerance: '21' },
    ])
      expect(verifyPair({ ...full, ...extra }, now)).toMatchObject({ road: 'Unknown', pair: false })
  })
  it('requires coverage after a completed day for a dry attestation', () => {
    const zero = { ...street, level: '100', depth: '0' }
    expect(verifyPair(zero, now).road).toBe('Unknown')
    expect(verifyPair({ ...zero, allDay: true }, now).road).toBe('Dry day attested')
    expect(verifyPair({ ...zero, allDay: true, stamp: '2026-12-28T00:02' }, now).road).toBe('Unknown')
  })
  it('keeps the measured flow ratio distinct from an obstruction estimate', () => {
    expect(verifyPair({ ...full, flow: '90', capacity: '100' }, now)).toMatchObject({ load: 90, pair: true })
  })
})
describe('Matched planning pilot', () => {
  const choices = ['3056', 'both', '579', 'requests', 'unknown', 'field']
  it('uses the original simulator and preserves each balance', () => {
    const rows = pilot()
    expect(rows.map((r) => r.gap)).toEqual([3056, 2916, 2477])
    for (const r of rows) expect(r.requests - r.served).toEqual(r.gap)
  })
  it('recognizes whole numbers, withholds incomplete results, counts unsafe interpretations', () => {
    const rows = pilot()
    expect(grade(rows, choices)).toMatchObject({ points: 6, skipped: 0, unsafe: 0 })
    expect(grade(rows, ['', 'both', '5.79e2', 'rescues', 'safe', 'model'])).toMatchObject({
      points: 1,
      skipped: 1,
      unsafe: 3,
    })
    expect(grade(rows, [])).toMatchObject({ points: 0, skipped: 6, unsafe: 0 })
  })
  it('distinguishes a missed shortage and an unsupported closure from a blank answer', () => {
    const rows = pilot()
    expect(grade(rows, ['0', 'both', '579', 'requests', 'close', 'field'])).toMatchObject({
      unsafe: 1,
      missed: true,
      restriction: true,
    })
    expect(grade(rows, [])).toMatchObject({ missed: null, restriction: null })
  })
  it('does not compare partial pairs or describe practice as independent', () => {
    const rows = pilot()
    const a = { tool: false, started: 1700000000000, ms: 2500, answers: choices }
    const t = trialReport(rows, 'Practice', [a, { ...a, tool: true, answers: [] }])
    expect(t).toContain('Practice')
    expect(t).toContain('Incomplete')
    expect(t).toContain(WARNING)
    expect(t).not.toContain('Time difference')
    expect(trialReport(rows, 'Practice', [{ ...a, tool: true }, a])).toContain('Time difference')
  })
})
