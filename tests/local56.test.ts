import { describe, expect, it } from 'vitest'
import { empty, issue, verify, dayMs, localDay, type Log } from '../src/flow/learn'
import { defaults, cellZones } from '../src/flow/core'
import { blank, fieldTemplate } from '../src/flow/field53'
import { WARNING } from '../src/engine'
import { batch56, trace56, links56, report56, compare56 } from '../src/flow/local56'
const stamp = Date.parse('2026-01-01T11:00:00+05:30')
const now = stamp + 10 * dayMs
function add(log: Log, k: number, wet: boolean) {
  const t = stamp + k * dayMs
  const f = {
    stamp: t,
    day: localDay(t + dayMs),
    gfs: Array(96).fill(1),
    ecmwf: Array(96).fill(2),
    imported: false,
  }
  const i = issue(log, f)
  const book = verify(
    { ...log, issues: [...log.issues, i] },
    { day: f.day, area: 0, value: +wet, confirmed: true, evidence: { kind: 'field', ref: 'OBS' + k } },
    t + 2 * dayMs,
  )
  const row = {
    ...blank(f.day, 0, String(t)),
    time_ist: '10:15',
    marker: 'Site1',
    source: 'field',
    ref: 'CHECK' + k,
    verified: 'yes',
    status: wet ? 'wet' : 'dry',
    coverage: wet ? 'spot' : 'day',
    depth_cm: wet ? '12' : '0',
    road: 'unknown',
  }
  const sheet = [fieldTemplate(f.day, String(t)).split('\r\n')[0], Object.values(row).join(',')].join('\r\n')
  return { book, sheet }
}
const first = add(empty(), 0, true),
  second = add(first.book, 4, false)
const { book } = second,
  sheets = [first.sheet, second.sheet]
describe('V5.6 • evidence genuinely preceding the decision', () => {
  it('matches locked comparisons including the clock reversal', () => {
    expect(compare56('morning', -1, -1).scores.map((x) => x.hits)).toEqual([16, 13, 21, 23, 21, 0])
    expect(compare56('alternate', -1, -1).scores.map((x) => x.hits)).toEqual([26, 16, 10, 6, 15, 0])
    expect(compare56('morning', -1, -1).scores[3].mae).toBeCloseTo(7.6813, 4)
    expect(compare56('morning', -1, -1).dates).toBe(22)
    expect(compare56('morning', 2, -1).scores[4]).toMatchObject({ n: 384, miss: 3, hits: 0 })
    expect(
      Array.from({ length: 8 }, (_, i) => compare56('morning', 2, i).scores[0]).filter((x) => x.wetMAE === null),
    ).toHaveLength(5)
  })
  it('exports only public study summaries with warning, cuts and units', () => {
    const text = report56()
    for (const term of [
      WARNING,
      'Alandur',
      '24 h',
      '48 h',
      'Adaptive blend',
      '65 mm',
      '2026-02-17',
      'No model promoted',
    ])
      expect(text).toContain(term)
    expect(text).not.toMatch(/CHECK0|OBS0|Site1/)
  })
  it('keeps untraceable drains separate from intentionally shut outlets', () => {
    expect(links56).toHaveLength(188)
    expect(links56.filter((l) => l.connected)).toHaveLength(3)
    for (const l of links56.filter((l) => !l.connected)) expect(trace56(l.name, defaults()).limit).toBeNull()
    expect(() => trace56('inferred', defaults('extended'))).toThrow()
    expect(trace56('W178_F5->W178_F2', { ...defaults(), outfall: 0 }).limit).toBe(0)
  })
  it('locates the constraining section and applies the loss only at the intended point', () => {
    const name = 'W178_F5->W178_F2',
      s = { ...defaults(), block: 0, outfall: 100 }
    const path = trace56(name, s)
    expect(path.rows.map((r) => r.link.to)).toEqual(['W178_F2', 'W178_F1'])
    expect(path.rows.at(-1)!.end.identified).toBe(false)
    expect(path.rows[0].start.road).toBeCloseTo(3.202)
    expect(path.limit).toBe(Math.min(...path.rows.map((x) => x.rating)))
    const focus = cellZones[path.rows[0].link.a]
    const restricted = trace56(name, { ...s, focus, block: 50, outfall: 20 })
    expect(restricted.rows[0].available).toBeCloseTo(path.rows[0].rating * 0.5)
    expect(restricted.rows[1].available).toBeCloseTo(
      path.rows[1].rating * 0.2 * (cellZones[path.rows[1].link.a] === focus ? 0.5 : 1),
    )
  })
  it('scores saved predictions on two dates, updates only on earlier outcomes and writes nothing', () => {
    const before = JSON.stringify(book),
      a = batch56(sheets, book, now, true)
    expect(a).toMatchObject({ days: 2, updated: 1, skipped: 0, base: { n: 2 }, issued: { n: 2 } })
    const [x, y] = book.issues.map((i) => i.areas[0])
    expect(a.issued.brier).toBeCloseTo(((x.p - 1) ** 2 + y.p ** 2) / 2, 12)
    expect(a.base.brier).toBeCloseTo(((x.base - 1) ** 2 + y.base ** 2) / 2, 12)
    expect(JSON.stringify(book)).toBe(before)
    expect(JSON.stringify(a)).not.toMatch(/Site1|OBS0|CHECK0/)
    expect(batch56([...sheets].reverse(), book, now, true)).toEqual(a)
  })
  it('will not use missing confirmation, estimates, future results or unobserved zeros', () => {
    for (const test of [
      { ...book, labels: [] },
      { ...book, labels: book.labels.map((l) => ({ ...l, evidence: undefined })) },
      empty(),
    ]) {
      expect(batch56(sheets, test, now, true).base.brier).toBeNull()
    }
    expect(batch56([first.sheet], book, stamp + dayMs, true).base.brier).toBeNull()
    expect(batch56([second.sheet.replace(',dry,day,', ',dry,spot,')], book, now, true).issued.n).toBe(0)
    expect(batch56([first.sheet.replace(',12,', ',0,')], book, now, true).issued.n).toBe(0)
    expect(batch56([first.sheet.replace(String(stamp), String(stamp - 1))], book, now, true).issued.n).toBe(0)
  })
  it('disallows duplicate days and requires a deliberate two-source confirmation', () => {
    expect(() => batch56([first.sheet, first.sheet], book, now, true)).toThrow()
    expect(() => batch56(sheets, book, now, false)).toThrow()
    expect(() => batch56([], book, now, true)).toThrow()
    expect(() => batch56(Array(32).fill(first.sheet), book, now, true)).toThrow()
    expect(() => batch56(['abc'], book, now, true)).toThrow()
  })
  it('withholds both sides of duplicate IDs and marker drift regardless of file order', () => {
    for (const changed of [second.sheet.replace('CHECK4', 'check0'), second.sheet.replace('Site1', 'OTHER')]) {
      for (const input of [
        [first.sheet, changed],
        [changed, first.sheet],
      ])
        expect(batch56(input, book, now, true).issued.n).toBe(0)
    }
    expect(batch56([first.sheet.replace('CHECK0', 'obs0')], book, now, true).issued.n).toBe(0)
    const altered = structuredClone(book)
    altered.labels[1].evidence!.ref = 'obs0'
    expect(batch56(sheets, altered, now, true).issued.n).toBe(0)
  })
  it('uses corrections only as of review and never changes earlier learning', () => {
    const retract = {
      confirmed: true,
      action: 'amend',
      area: 0,
      day: book.labels[0].day,
      value: null,
      evidence: { kind: 'field', ref: 'REV' },
      reason: 'wrong-target',
    }
    const changed = verify(book, retract, now)
    expect(batch56(sheets, changed, now - 1, true)).toEqual(batch56(sheets, book, now - 1, true))
    expect(batch56(sheets, changed, now, true)).toMatchObject({ issued: { n: 1 }, updated: 1 })
    expect(batch56(sheets, verify(book, { ...retract, value: 0 }, now), now, true).issued.n).toBe(1)
  })
  it('detects altered stored forecasts, feature vectors and learner state', () => {
    for (const mutate of [
      (b: Log) => (b.issues[1].areas[0].p = 0.1),
      (b: Log) => b.issues[1].counts[0]++,
      (b: Log) => (b.issues[1].areas[0].x[2] = 0.222),
    ]) {
      const b = structuredClone(book)
      mutate(b)
      expect(batch56([second.sheet], b, now, true).issued.n).toBe(0)
    }
  })
})
