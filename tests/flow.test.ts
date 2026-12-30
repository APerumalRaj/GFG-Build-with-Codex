import { readBook } from '../src/flow/book'
import { it, expect, describe, vi } from 'vitest'
import { defaults, run, assess, survey, areas, moving, bulletin, hubs, cellZones } from '../src/flow/core'
import {
  empty,
  dayMs,
  forecast,
  localDay,
  issue,
  verify,
  learn,
  scores,
  channel,
  compare,
  sum,
} from '../src/flow/learn'
import { handle, type Bucket } from '../src/flow/worker'
import { edges } from '../src/pilot/analysis'
import { points, grid } from '../src/pilot/model'
import { WARNING } from '../src/engine'
const now = Date.parse('2026-09-03T18:00:00+05:30')
function pair(stamp = now) {
  const k = Date.parse(localDay(stamp - dayMs) + 'T00:00Z')
  const time = Array.from({ length: 96 }, (_, i) => new Date(k + i * 3600000).toISOString().slice(0, 16))
  return {
    latitude: 12.97,
    longitude: 80.22,
    utc_offset_seconds: 19800,
    hourly_units: {
      precipitation_gfs_global: 'mm',
      precipitation_ecmwf_ifs025: 'mm',
      precipitation: 'mm',
    },
    hourly: {
      time,
      precipitation_gfs_global: time.map((_, i): number => (i === 60 ? 68 : 0)),
      precipitation_ecmwf_ifs025: time.map((_, i) => (i === 58 ? 41 : 0)),
      precipitation: time.map(() => 1),
    },
  }
}
describe('connected water', () => {
  it('uses surveyed channel restrictions', () => {
    expect(survey.links.length).toEqual(316)
    expect(moving).toBeGreaterThan(0)
    expect(survey.links.every((l) => !l.ok || (l.q > 0 && Number(l.slope) > 0))).toBe(true)
    expect(cellZones.length).toBe(1980)
  })
  it.each([0, 22, 87, 223, 419])('conserves all stores and delayed transfers at %i mm', (mm) => {
    const s = {
      ...defaults(),
      mm,
      duration: 1 + (mm % 17),
      block: mm % 101,
      pump: mm * 7,
      skew: mm % 61,
      focus: mm % 8,
    }
    const sim = run(s)
    expect(sim.rain.reduce((a, b) => a + b, 0)).toBeCloseTo(mm, 7)
    for (const t of sim.timing) {
      expect(Math.abs(t.delta)).toBeLessThan(0.0001)
      expect(sum(t.entered)).toBeCloseTo(sum(t.left), 4)
      expect(Math.min(...t.pressure)).toBeGreaterThanOrEqual(0)
    }
    expect(sim.timing[48].raw > 0).toBe(!!mm)
    expect(sim.timing[48].through > 0).toBe(!!mm)
    expect(sim.timing[48].net > 0).toBe(!!mm)
  })
  it('local clearing and pumping change the water ledger', () => {
    const s = { ...defaults(), mm: 66, duration: 4, focus: 2, block: 96 }
    const a = run(s).timing[4],
      b = run({ ...s, block: 0, pump: 570 }).timing[4]
    expect(b.pumping).toBeGreaterThan(0)
    expect(b.stored).toBeLessThan(a.stored)
    expect(a.entered.some((n) => n > 1)).toBe(true)
  })
  it('propagates between cells without creating new rain', () => {
    const a = run({
      ...defaults(),
      mm: 36,
      duration: 1,
      bypass: 0,
      block: 100,
      outfall: 0,
      absorb: 0,
    })
    expect(a.timing[24].stored).toBeCloseTo(a.timing[1].stored, 4)
    expect(a.timing[24].pressure).not.toEqual(a.timing[1].pressure)
  })
})
describe('assignments', () => {
  it('keeps unmet demand visible even on a zero-capacity network', () => {
    const s = {
      ...defaults(),
      mm: 55,
      capacity: [0, 0, 0, 0],
      override: areas.map(() => 14),
    }
    const r = assess(s, run(s), 11)
    expect(r.gap).toBe(r.request)
    expect(r.gap).toBeGreaterThan(0)
    expect(bulletin(s, r)).toContain(WARNING)
  })
  it('never traverses exclusions or assigns excluded sites', () => {
    const s = {
      ...defaults(),
      mm: 8,
      reports: [grid(points[hubs[1]])],
      closed: [edges[18].road],
      override: areas.map(() => 98),
    }
    const r = assess(s, run(s), 7)
    expect(r.sites[1]).toBe(0)
    expect(r.state[18].blocked).toBe(true)
    expect(r.allocated.served + r.gap).toBe(r.request)
    expect(r.allocated.served).toBeGreaterThan(0)
    r.groups.forEach((a, i) =>
      a.assigned.forEach((v, j) => {
        if (v) {
          expect(r.routes[i][j].ids.every((k) => !r.state[k].blocked)).toBe(true)
          expect(r.routes[i][j].sec).toBeLessThanOrEqual(60 * s.limit)
        }
      }),
    )
  })
  it('applies travel measures only to transport', () => {
    const s = { ...defaults(), mm: 15, school: 1151, office: 4241 },
      sim = run(s)
    const a = assess(s, sim, 3),
      b = assess({ ...s, schoolCut: 100, officeCut: 100 }, sim, 3)
    expect(a.over).toBeGreaterThan(b.over)
    expect(b.exposed).toBe(a.exposed)
  })
})
describe('forward-only learning', () => {
  it('respects local dates and rejects gaps or corrupt weather inputs', () => {
    const data = pair()
    expect(forecast(data, now).day).toBe('2026-09-04')
    expect(() => forecast(data, now + dayMs)).toThrow()
    expect(() => forecast({ ...data, latitude: 13.23 }, now)).toThrow()
    data.hourly.precipitation_gfs_global[69] = -1
    expect(() => forecast(data, now)).toThrow()
    data.hourly.precipitation_gfs_global[69] = 1
    data.hourly.time[51] = 'bad'
    expect(() => forecast(data, now)).toThrow()
  })
  it('uses only matured verified outcomes, preserves old scores and learns once per record', () => {
    const f = forecast(pair(), now),
      i = issue(empty(), f),
      initial = JSON.stringify(i)
    const log = { ...empty(), issues: [i] },
      after = now + 2 * dayMs
    const a = {
      day: f.day,
      area: 3,
      value: 1,
      confirmed: true,
      evidence: { kind: 'field', ref: 'SYNTH-001' },
    }
    for (const alt of [{ value: 2 }, { area: 8 }, { area: -1, value: -1 }, { confirmed: false }, { day: '2026-07-01' }])
      expect(() => verify(log, { ...a, ...alt }, after)).toThrow()
    expect(() => verify(log, a, now + dayMs)).toThrow()
    expect(() => issue(log, f)).toThrow()
    const wet = verify(log, a, after),
      more = verify(wet, { ...a, area: 2, value: 0, evidence: { kind: 'field', ref: 'SYNTH-002' } }, after + 10)
    expect(() => verify(more, a, after + 5)).toThrow()
    expect(learn(more, after).counts).toEqual([0, 0])
    expect(learn(more, after + 50).counts).toEqual([1, 1])
    const f2 = forecast(pair(after + 20), after + 20)
    expect(issue(wet, f2).areas[3].p).toBeGreaterThan(i.areas[3].p)
    expect(JSON.stringify(i)).toBe(initial)
    expect(scores(more).n).toBe(2)
    expect(scores(more).fixed).toBe(scores(more).wet)
    const station = verify(
      more,
      {
        ...a,
        area: -1,
        value: 7.2,
        evidence: { kind: 'gauge', ref: 'SYNTH-GAUGE' },
      },
      after + 200,
    )
    expect(scores(station).nRain).toBe(1)
    expect(learn(station, after + 500)).toEqual(learn(more, after + 500))
  })
  it('does not turn proxy estimates into labels', () => {
    const i = issue(empty(), forecast(pair(), now))
    const a = compare({ ...empty(), issues: [i] }, pair(), now + 2 * dayMs)
    expect(a.proxies[0].total).toBe(24)
    expect(compare(a, pair(), now + 3 * dayMs).proxies.length).toBe(1)
    expect(learn(a, now + 3 * dayMs).counts).toEqual([0, 0])
    expect(channel(1, 1, 1)).toBe(1)
  })
})
it('persists daily updates once, rejects foreign writes and handles a compare-and-swap conflict', async () => {
  let data = '',
    writes = 0,
    conflict = false
  const b: Bucket = {
    async get() {
      return data ? { etag: String(writes), json: async () => JSON.parse(data) } : null
    },
    async put(_, s, o) {
      if (conflict) return null
      expect(o.onlyIf).toEqual(data ? { etagMatches: String(writes) } : { etagDoesNotMatch: '*' })
      data = s
      writes++
      return {}
    },
  }
  const request = (path = 'tick', payload = {}, origin = 'https://local.test') =>
    new Request('https://local.test/api/' + path, {
      method: 'POST',
      headers: { 'x-flow': '1', origin },
      body: JSON.stringify(payload),
    })
  vi.stubGlobal('fetch', async () => Response.json(pair()))
  try {
    expect((await handle(request('tick', {}, 'https://foreign.test'), b, now)).status).toBe(403)
    expect((await handle(request(), b, now)).status).toBe(200)
    expect((await (await handle(request(), b, now)).json()).changed).toBe(false)
    expect(writes).toBe(1)
    const body = {
      confirmed: true,
      day: '2026-09-04',
      area: 6,
      value: 0,
      evidence: { kind: 'official', ref: 'SYNTH-002' },
    }
    conflict = true
    expect((await handle(request('verify', body), b, now + 2 * dayMs)).status).toBe(409)
    conflict = false
    expect((await handle(request('verify', body), b, now + 2 * dayMs)).status).toBe(200)
    const result = await (await handle(new Request('https://local.test/api/log'), b)).json()
    expect(result.log.labels[0].value).toBe(0)
    expect((await handle(request('verify', body), b, now + 2 * dayMs)).status).toBe(422)
    const amendment = {
      ...body,
      action: 'amend',
      value: 1,
      reason: 'incorrect-value',
      evidence: { kind: 'official', ref: 'SYNTH-API-EDIT' },
    }
    conflict = true
    expect((await handle(request('verify', amendment), b, now + 2 * dayMs + 1)).status).toBe(409)
    conflict = false
    expect((await handle(request('verify', amendment), b, now + 2 * dayMs + 1)).status).toBe(200)
    const corrected = (await (await handle(new Request('https://local.test/api/log'), b)).json()).log
    expect(corrected.labels).toEqual(result.log.labels)
    expect(corrected.issues).toEqual(result.log.issues)
    expect(corrected.amendments[0].value).toBe(1)
    expect((await handle(request('verify', amendment), b, now + 2 * dayMs + 2)).status).toBe(422)
  } finally {
    vi.unstubAllGlobals()
  }
})

describe('competition reliability gate', () => {
  const req = (path: string, body = {}) =>
    new Request(
      'https://owner.test/api/' + path,
      path === 'log'
        ? {}
        : {
            method: 'POST',
            headers: { 'x-flow': '1' },
            body: JSON.stringify(body),
          },
    )
  it('requires a bounded private evidence identifier for new field and gauge labels', () => {
    const log = { ...empty(), issues: [issue(empty(), forecast(pair(), now))] }
    const date = now + 2 * dayMs
    const base = { day: '2026-09-04', area: 4, value: 1, confirmed: true }
    expect(() => verify(log, base, date)).toThrow()
    for (const evidence of [
      { kind: 'gauge', ref: 'FIELD-01' },
      { kind: 'field', ref: 'user@example.org' },
      { kind: 'field', ref: 'a'.repeat(49) },
    ]) {
      expect(() => verify(log, { ...base, evidence }, date)).toThrow()
    }
    const evidence = { kind: 'field', ref: 'CHECKPOINT-0001' }
    const recorded = verify(log, { ...base, evidence }, date)
    expect(recorded.labels[0]).toMatchObject({ evidence, stamp: date })
    expect(() => verify(log, { ...base, area: -1, evidence }, date)).toThrow()
    expect(
      verify(
        log,
        {
          ...base,
          area: -1,
          value: 12,
          evidence: { kind: 'gauge', ref: 'GAUGE-0001' },
        },
        date,
      ).labels,
    ).toHaveLength(1)
  })
  it('rejects corrupt durable records before any API result or attempted write', async () => {
    const i = issue(empty(), forecast(pair(), now))
    const l = {
      day: i.f.day,
      area: 2,
      value: 1,
      stamp: now + 2 * dayMs,
      evidence: { kind: 'field', ref: 'CHECK-002' },
    }
    const valid = { ...empty(), issues: [i], labels: [l] }
    let writes = 0
    for (const bad of [
      { ...valid, issues: [i, i] },
      { ...valid, issues: [{ ...i, f: { ...i.f, gfs: [1, 2] } }] },
      { ...valid, labels: [l, l] },
      { ...valid, labels: [{ ...l, stamp: now }] },
      { ...valid, labels: [{ ...l, area: 80 }] },
      {
        ...valid,
        labels: [{ ...l, evidence: { kind: 'field', ref: 'https://example.org' } }],
      },
      {
        ...valid,
        proxies: [{ day: i.f.day, total: -1, stamp: now + 2 * dayMs }],
      },
    ]) {
      const b: Bucket = {
        async get() {
          return { etag: 'test', json: async () => bad as any }
        },
        async put() {
          writes++
          return {}
        },
      }
      expect((await handle(req('log'), b, now + 2 * dayMs)).status).toBe(503)
      expect((await handle(req('tick'), b, now + 2 * dayMs)).status).toBe(503)
    }
    expect(writes).toBe(0)
  })
  it('keeps the actual retrieval timestamp and rejects a request spanning midnight IST', async () => {
    const start = Date.parse('2026-10-07T23:59:59+05:30')
    let clock = start,
      writes = 0,
      data = ''
    const b: Bucket = {
      async get() {
        return data ? { etag: 'one', json: async () => JSON.parse(data) } : null
      },
      async put(_, v) {
        writes++
        data = v
        return {}
      },
    }
    vi.stubGlobal('fetch', async () => {
      clock = start + 2000
      return Response.json(pair(start))
    })
    try {
      const rollover = await handle(req('tick'), b, () => clock)
      expect(rollover.status).toBe(409)
      expect(writes).toBe(0)
      clock = start - 30000
      vi.stubGlobal('fetch', async () => {
        clock += 2000
        return Response.json(pair(clock))
      })
      const done = await handle(req('tick'), b, () => clock)
      expect(done.status).toBe(200)
      const saved = JSON.parse(data).issues[0]
      expect(saved.f.stamp).toBe(clock)
      expect(saved.f.day).toBe('2026-10-08')
      expect(writes).toBe(1)
    } finally {
      vi.unstubAllGlobals()
    }
  })
})

it('corrects or withdraws a confirmed outcome without rewriting history or leaking future information', () => {
  const i = issue(empty(), forecast(pair(), now))
  const after = now + 2 * dayMs
  const a = {
    day: i.f.day,
    area: 3,
    value: 1,
    confirmed: true,
    evidence: { kind: 'field', ref: 'SYNTH-ORIGINAL' },
  }
  const wet = verify({ ...empty(), issues: [i] }, a, after)
  const later = issue(wet, forecast(pair(after + 10), after + 10))
  const original = { ...wet, issues: [i, later] }
  const correction = {
    ...a,
    action: 'amend',
    value: 0,
    reason: 'incorrect-value',
    evidence: { kind: 'official', ref: 'SYNTH-CORRECTION' },
  }
  const fixed = verify(original, correction, after + 20)
  expect(fixed.labels).toEqual(original.labels)
  expect(fixed.issues).toEqual(original.issues)
  expect(learn(fixed, after + 10)).toEqual(learn(original, after + 10))
  expect(learn(fixed, after + 21).counts).toEqual([1, 0])
  expect(scores(fixed).wet).toBeCloseTo(i.areas[3].p ** 2)
  expect(() => verify(fixed, correction, after + 30)).toThrow()
  expect(() => verify(fixed, { ...correction, area: 7 }, after + 30)).toThrow()
  const withdrawn = verify(
    fixed,
    {
      ...correction,
      value: null,
      reason: 'insufficient-evidence',
      evidence: { kind: 'official', ref: 'SYNTH-WITHDRAWAL' },
    },
    after + 30,
  )
  expect(scores(withdrawn).n).toBe(0)
  expect(learn(withdrawn, after + 31).counts).toEqual([0, 0])
  const restored = verify(
    withdrawn,
    {
      ...correction,
      value: 1,
      evidence: { kind: 'field', ref: 'SYNTH-RESTORE' },
    },
    after + 40,
  )
  expect(scores(restored).n).toBe(1)
  expect(learn(restored, after + 41).counts).toEqual([0, 1])
  expect(restored.labels).toEqual(original.labels)
  expect(restored.amendments).toHaveLength(3)
  expect(readBook(restored)).toEqual(restored)
  expect(() =>
    readBook({
      ...restored,
      amendments: [...restored.amendments!, restored.amendments![0]],
    }),
  ).toThrow()
  expect(() =>
    readBook({
      ...restored,
      amendments: [{ ...restored.amendments![0], area: 7 }],
    }),
  ).toThrow()
  expect(() =>
    readBook({
      ...restored,
      amendments: [{ ...restored.amendments![0], stamp: after }],
    }),
  ).toThrow()
})
