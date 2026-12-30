import { describe, expect, test } from 'vitest'
import {
  audit60,
  compareEpisodes,
  calendar60,
  example60,
  readExport,
  screen60,
  type Pair60,
} from '../src/flow/prospective60'
import { empty, verify, dayMs } from '../src/flow/learn'
import { WARNING } from '../src/engine'

const now = Date.parse('2026-07-01T10:00:00+05:30')
const calendar = 'day,episode\n2026-06-01,RAIN1\n2026-06-02,RAIN1\n2026-06-03,DRY1'
const pair = (area: number, base: number, issued: number, wet: number): Pair60 => ({
  area,
  base,
  issued,
  wet,
  lead: 6,
})
describe('V6 prospective evaluation', () => {
  test('calendar covers every date once, contiguous episodes and closed IST days only', () => {
    expect(calendar60(calendar, now)).toHaveLength(3)
    for (const invalid of [
      calendar.replace('06-02', '06-01'),
      calendar.replace('06-02', '06-04'),
      calendar.replace('06-02,RAIN1', '06-02,B').replace('DRY1', 'rain1'),
      calendar.replace('06-01', '02-31'),
      calendar.replace('RAIN1', '=A'),
      'day,episode',
      'day,episode\n2026-07-01,X',
      'day,episode\n2026-06-30,X\n2026-07-01,Y',
    ])
      expect(() => calendar60(invalid, now)).toThrow()
    expect(calendar60('day,episode\n2026-06-30,X', Date.parse('2026-07-01T00:00:00+05:30'))).toHaveLength(1)
  })
  test('events have equal weight regardless of size, with paired reproducible intervals', () => {
    const a = pair(0, 0.8, 0.2, 0),
      b = pair(1, 0.5, 0, 1)
    const r = compareEpisodes([[a, a, a], [b]])
    expect(r.gain).toBeCloseTo(-0.075, 12)
    expect(r.fixed).toBeCloseTo(0.445, 12)
    expect(r.issued).toBeCloseTo(0.52, 12)
    expect(r.interval![0]).toBeCloseTo(-0.75)
    expect(r.interval![1]).toBeCloseTo(0.6)
    expect(compareEpisodes([[a, a, a], [b]])).toEqual(r)
    expect(compareEpisodes([])).toMatchObject({ gain: null, interval: null })
    expect(compareEpisodes([[a]]).interval).toBeNull()
    expect(() => compareEpisodes([[]])).toThrow()
  })
  test('each individual failure holds the numerical screen', () => {
    const ok = { wet: 30, dry: 30, held: 0, gain: 0.02, low: 0.001, extraMisses: 0 }
    expect(screen60(ok)).toEqual([])
    for (const fail of [
      { wet: 29 },
      { dry: 29 },
      { held: 1 },
      { gain: 0.0199 },
      { low: 0 },
      { low: null },
      { gain: NaN },
      { low: Infinity },
      { wet: NaN },
      { extraMisses: 1 },
    ])
      expect(screen60({ ...ok, ...fail }).length).toBeGreaterThan(0)
  })
  test('private read-only review counts missing days, reports and updates without exporting identities', () => {
    const e = example60(),
      before = JSON.stringify(e)
    const r = audit60(e.book, e.calendar, e.sheets, e.now, true)
    expect(r.planned).toBe(32)
    expect(r.matched).toBe(17)
    expect(r.missingIssues).toBe(1)
    expect(r.updated).toBe(1)
    expect(r.missingSheets).toBe(1)
    expect(r.leadHours).toEqual([6, 6])
    expect(r.partial).toBe(1)
    expect(r.primary).toMatchObject({ wet: 1, dry: 1, groups: 2 })
    expect(r.descriptive.issued.n).toBe(17)
    expect(r.descriptive.bins.reduce((s, x) => s + x.n, 0)).toBe(17)
    expect(r.descriptive.sites).toHaveLength(8)
    expect(r.holds.length).toBeGreaterThan(0)
    const { reviewedAt, ...aggregates } = r
    expect(reviewedAt).toBe(new Date(e.now).toISOString())
    expect(JSON.stringify(aggregates)).not.toMatch(/SITE_A|REF_[0-9]|BOOK_[0-9]|EVENT_A|2026-01-/i)
    expect(JSON.stringify(e)).toBe(before)
    expect(readExport(JSON.stringify({ warning: WARNING, log: e.book }))).toEqual(e.book)
    expect(() => readExport(JSON.stringify({ log: e.book }))).toThrow()
    expect(() => audit60(e.book, e.calendar, e.sheets, e.now, false)).toThrow()
    expect(() => audit60(e.book, e.calendar, [...e.sheets, e.sheets[0]], e.now, true)).toThrow()
    expect(() =>
      audit60(e.book, e.calendar.split('\n').slice(0, 3).join('\n'), e.sheets, e.now, true),
    ).toThrow()
  }, 20000)
  test('a missing confirmation or withdrawal leaves the entire episode out of the primary comparison', () => {
    const e = example60()
    const label = e.book.labels[8]
    const amended = verify(
      e.book,
      {
        action: 'amend',
        confirmed: true,
        day: label.day,
        area: label.area,
        value: null,
        reason: 'wrong-target',
        evidence: { kind: 'field', ref: 'Withdraw1' },
      },
      e.now,
    )
    const r = audit60(amended, e.calendar, e.sheets, e.now, true)
    expect(r).toMatchObject({ withdrawals: 1, corrections: 0 })
    expect(r.matched).toBe(16)
    expect(r.primary.groups).toBe(1)
    expect(r.primary.interval).toBeNull()
    expect(audit60(amended, e.calendar, e.sheets, e.now - 1, true)).toMatchObject({
      matched: 17,
      withdrawals: 0,
    })
  }, 20000)
  test('excludes a complete episode that trained on its earlier day', () => {
    const e = example60()
    const full = e.sheets[1]
      .replaceAll('2026-01-03', '2026-01-04')
      .replaceAll(String(e.book.issues[1].f.stamp), String(e.book.issues[2].f.stamp))
      .replaceAll('REF_1_', 'REF_2_')
    for (let area = 1; area < 8; area++)
      e.book = verify(
        e.book,
        {
          day: '2026-01-04',
          area,
          value: 0,
          confirmed: true,
          evidence: { kind: 'field', ref: 'NEW_REF_' + area },
        },
        e.now,
      )
    const dates = e.calendar.split('\n').slice(0, 4).join('\n')
    const sheets = [...e.sheets.slice(0, 2), full]
    const separate = audit60(e.book, dates, sheets, e.now, true)
    expect(separate.primary.groups).toBe(3)
    const combined = audit60(
      e.book,
      dates.replace('EVENT_B', 'EVENT_A').replace('EVENT_C', 'EVENT_A'),
      sheets,
      e.now,
      true,
    )
    expect(combined).toMatchObject({
      contaminated: 1,
      partial: 0,
      matched: 24,
      primary: { groups: 0, gain: null },
    })
  }, 20000)
  test('abstains on absent sheets, altered original issues, proxies and in-episode learning', () => {
    const e = example60()
    const no = audit60(empty(), e.calendar, [], e.now, true)
    expect(no.primary.gain).toBeNull()
    expect(no.planned).toBe(32)
    expect(no.matched).toBe(0)
    const bad = structuredClone(e.book)
    bad.issues[0].areas[0].p = 0.911
    expect(audit60(bad, e.calendar, e.sheets, e.now, true).matched).toBe(9)
    const reused = e.sheets.map((s) => s.replace('REF_0_0', 'book_0_0'))
    expect(audit60(e.book, e.calendar, reused, e.now, true).matched).toBe(16)
    const combined = e.calendar.replaceAll('EVENT_B', 'EVENT_A').replaceAll('EVENT_C', 'EVENT_A')
    const r = audit60(e.book, combined, e.sheets, e.now, true)
    expect(r.primary.groups).toBe(0)
    expect(r.contaminated).toBe(1)
    const only = {
      ...e.book,
      labels: [],
      proxies: [{ day: e.book.issues[0].f.day, total: 0, stamp: e.now - dayMs }],
    }
    expect(audit60(only, e.calendar, e.sheets, e.now, true).matched).toBe(0)
  }, 20000)
})
