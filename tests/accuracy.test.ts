import { describe, it, expect } from 'vitest'
import {
  archive,
  metrics,
  checkpointReview,
  scoreGrid,
  coverage,
  summary,
  rowsFor,
  ranks,
  spatial,
  methods,
  periods,
} from '../src/flow/accuracy'
import { rank } from '../src/flow/ranking'
import { empty, type Log } from '../src/flow/learn'
import { areas } from '../src/flow/core'
import { WARNING } from '../src/engine'
import { version } from '../src/flow/core'
const now = Date.parse('2026-02-04T05:00:00Z')
const day = '2026-02-02'
const fixture = (): Log => ({
  ...empty(),
  issues: [
    {
      version,
      f: { day, stamp: Date.parse('2026-02-01T06:10:00Z') },
      areas: areas.map(() => ({ base: 0.2, p: 0.6 })),
    } as Log['issues'][number],
  ],
  labels: [{ day, area: 0, stamp: now - 1000, value: 1, evidence: { kind: 'field', ref: 'PrivateSite8' } }],
})
describe('audit denominators', () => {
  it('shows an undefined precision if nothing triggers', () => {
    expect(metrics([0.01, 0.2], [0, 1])).toMatchObject({
      hit: 0,
      miss: 1,
      false: 0,
      tn: 1,
      precision: null,
      recall: 0,
    })
    expect(metrics([], []).brier).toBeNull()
    expect(metrics([0.8], [0]).recall).toBeNull()
    expect(() => metrics([0.9], [1, 0])).toThrow()
    expect(() => metrics([NaN], [1])).toThrow()
  })
  it('reports both tested time periods, with the same counts at both fixed cutoffs', () => {
    for (const f of periods)
      for (const k of methods.airport) {
        const a = rowsFor('airport', f, 'primary')[k],
          b = rowsFor('airport', f, 'half')[k]
        expect(a.n).toBe(b.n)
        expect(a.hit + a.miss).toBe(b.hit + b.miss)
        expect(a.brier).toBe(b.brier)
        expect(a.hit).toBeGreaterThanOrEqual(b.hit)
      }
  })
})

describe('locked results', () => {
  it('pools windows by sample count, preserving the error tradeoff', () => {
    const a = rowsFor('airport', 'both', 'primary')
    expect(a.forecast).toMatchObject({ n: 767, hit: 65, miss: 36, false: 87, tn: 579, cost: 231 })
    expect(a.group).toMatchObject({ hit: 64, miss: 37, false: 89 })
    expect(a.forecast.brier).toBeCloseTo((0.068819709 * 443 + 0.109054174 * 324) / 767, 8)
    expect(rowsFor('airport', 'both', 'half').forecast).toMatchObject({ hit: 31, miss: 70, false: 17 })
    expect(a.forecast.bins.reduce((n, v) => n + v.wet, 0)).toBe(101)
    expect(a.forecast.bins.reduce((n, v) => n + v.n, 0)).toBe(767)
  })
  it('keeps severe errors and the misleading all-negative reference', () => {
    const r = rowsFor('gauge', 'both', 'primary')
    expect(r.multi).toMatchObject({ n: 2500, hit: 18, miss: 96, false: 84, severeMiss: 19 })
    expect(r.never).toMatchObject({ tn: 2386, hit: 0, precision: null })
    for (const k of periods)
      for (const study of [archive.airport.tests[k].primary, archive.gauge.tests[k]]) {
        expect(study.screen).toBe(false)
        expect(study.low).toBeLessThan(0)
      }
  })
  it('orders ties by ID, excludes open water and rejects unusable rankings', () => {
    expect(rank([2, 2, 3, 2], [0, 0, 1, 0], 2)).toEqual({ cells: [0, 1], ties: 3, selectedTies: 2 })
    expect(() => rank([NaN], [0], 1)).toThrow()
    expect(() => rank([0], [1], 1)).toThrow()
  })
  it('does not wrap grid edges or count masked cells at a tolerance', () => {
    expect([...coverage([2], 1, 3, 3, [0, 1, 0, 0, 0, 0, 0, 0, 0])]).toEqual([2, 4, 5])
    expect([...coverage([6], 1, 3, 3, Array(9).fill(0))]).toEqual([3, 4, 6, 7])
  })
  it('charges every extra cell against the spatial coverage denominator', () => {
    expect(ranks.count).toBe(379)
    expect(archive.gauge.streets.cells).toHaveLength(3)
    for (const k of Object.keys(spatial) as (keyof typeof spatial)[]) {
      const s = scoreGrid(k, 0)
      expect(s.included.size).toBe(379)
      expect(s.hit).toBe(0)
      expect(scoreGrid(k, 1).included.size).toBeGreaterThan(s.included.size)
    }
    expect(scoreGrid('default', 1).hit).toBe(2)
    expect(scoreGrid('default', 1).share).toBeCloseTo(1419 / 1898)
    expect(scoreGrid('elevation', 1).hit).toEqual(1)
  })
})
describe('checkpoint audit', () => {
  it('scores issued probabilities only, without changing the book', () => {
    const log = fixture()
    const original = structuredClone(log)
    const v = checkpointReview(log, now)
    expect(v.base).toMatchObject({ miss: 1, n: 1 })
    expect(v.learned).toMatchObject({ hit: 1, n: 1 })
    expect(v.unknown).toBe(areas.length - 1)
    expect(log).toEqual(original)
  })
  it('excludes proxies, gauge totals, observations without attribution and future days', () => {
    const log = fixture()
    log.proxies.push({ day, total: 30, stamp: now })
    log.labels.push({ day, area: -1, value: 95, stamp: now, evidence: { kind: 'gauge', ref: 'Rain1' } })
    log.labels[0].evidence = undefined
    log.issues.push({ ...log.issues[0], f: { ...log.issues[0].f, day: '2026-02-04' } })
    expect(checkpointReview(log, now)).toMatchObject({
      unknown: areas.length,
      pending: 1,
      unattributed: 1,
      base: { n: 0 },
    })
    expect(checkpointReview(fixture(), now - 1500).base.n).toBe(0)
  })
  it('observes amendments only when known, including withdrawal', () => {
    const log = fixture()
    log.amendments = [
      {
        day,
        area: 0,
        value: 0,
        stamp: now,
        reason: 'incorrect-value',
        evidence: { kind: 'official', ref: 'Fix1' },
      },
      {
        day,
        area: 0,
        value: null,
        stamp: now + 100,
        reason: 'wrong-target',
        evidence: { kind: 'field', ref: 'Drop1' },
      },
    ]
    expect(checkpointReview(log, now - 1).learned.hit).toBe(1)
    expect(checkpointReview(log, now).learned.false).toBe(1)
    expect(checkpointReview(log, now + 100).learned.n).toBe(0)
  })
  it('keeps aggregate export private and distinguishes empty from unavailable', () => {
    const t = summary(checkpointReview(fixture(), now))
    expect(t).toContain(WARNING)
    expect(t).toContain('hits 65 | misses 36 | false alarms 87')
    expect(t).toContain('missed ≥65 mm 19')
    expect(t).toContain('1419/1898')
    expect(t).not.toContain('PrivateSite8')
    expect(t).not.toContain(day)
    expect(summary(null)).toContain('Coverage unknown')
    expect(summary(checkpointReview(empty(), now))).toContain('No eligible checkpoint pairs')
  })
})
