import { describe, expect, it } from 'vitest'
import { fitRain, group, period, scoreRain, type RainSample } from '../src/flow/feedback'
import { auditTiming, choose, type Plan } from '../src/flow/decision'
const sample = (start: string, y: number | null): RainSample => ({ start: start + 'T00:00', g: 4, e: 5, y })
it('keeps a later outcome out of the earlier prediction and the learned table', () => {
  const initial = [sample('2026-03-01', 0), sample('2026-06-01', 1)]
  const a = fitRain([...initial, sample('2026-09-01', 0)])
  const b = fitRain([...initial, sample('2026-09-01', 1)])
  expect(a.learned).toEqual(b.learned)
  expect(a.predictions[0].p).toEqual(b.predictions[0].p)
})
it('can challenge a late action and abstains without the information needed', () => {
  expect(auditTiming('2015-12-01', '2015-12-01', 3).shortfall).toBe(3)
  expect(auditTiming(null, '2015-12-01', 3).status).toBe('unknown')
})
import data from '../data/flow/history51.json'
import grid from '../data/flow/decisions51.json'
import { scoreWindow, transfer, type Prediction } from '../src/flow/feedback'
import { review, setupFor, actions, cases, exportReview, type Trial } from '../src/flow/decision'
import { inputs, assess, run } from '../src/flow/core'
import { WARNING } from '../src/engine'
const archive = grid.runs[0].rows as Trial[]
const seq = (n: number[]) => ({
  plans: n.map((over, i): Plan => ({ over, stranded: 0, removed: 10 * i, gap: 0 })),
})
describe('delayed feedback', () => {
  it('waits a full two days after the end and never trains on an unknown', () => {
    const input = [
      sample('2026-02-01', 0),
      sample('2026-06-01', 1),
      sample('2026-06-02', null),
      sample('2026-06-03', 0),
      { ...sample('2026-06-03', 1), start: '2026-06-03T06:00' },
    ]
    const { steps } = fitRain(input.reverse())
    expect(steps.map((s) => s.n)).toEqual([0, 0, 1])
    expect(steps[2].p).toBeCloseTo(steps[0].after)
    expect(steps[0].error).toBeGreaterThan(0)
    expect(steps[1].after).toBeLessThan(steps[1].p)
  })
  it('expires old feedback and excludes decision and gap dates', () => {
    const a = fitRain([
      sample('2026-04-01', 0),
      sample('2026-06-01', 1),
      sample('2026-07-30', 1),
      sample('2026-11-02', 1),
    ])
    expect(a.learned).toEqual(a.fixed)
    expect(a.predictions).toEqual([])
    expect(period('2026-10-21T06:00')).toBe('cases')
    expect(period('2026-05-31T12:00')).toBe('buffer')
  })
  it('rejects duplicates, impossible dates, broken labels and rain', () => {
    const r = sample('2026-02-07', 0)
    for (const rows of [
      [r, r],
      [sample('2026-02-31', 0)],
      [sample('2026-02-07', 2)],
      [{ ...r, e: -1 }],
      [{ ...r, g: NaN }],
    ])
      expect(() => fitRain(rows)).toThrow()
    expect(group({ ...r, g: 0.1, e: 0.1 })).toBe(3)
  })
  it('counts both error types, rejects invalid probabilities and handles absent periods', () => {
    const test: Prediction = {
      ...sample('2026-08-01', 1),
      y: 1,
      window: 'first',
      fixed: 0.8,
      climate: 0.1,
      p: 0.2,
    }
    expect(scoreRain([test, { ...test, y: 0, p: 0.5 }], 'p')).toMatchObject({ n: 2, hits: 0, misses: 1, extra: 1 })
    expect(() => scoreRain([{ ...test, p: 1.1 }], 'p')).toThrow()
    expect(scoreWindow([test], 'second')).toBeNull()
  })
  it('reproduces both failed Chennai checks and seeded uncertainty', () => {
    const r = fitRain(data.windows)
    expect(r.steps.length).toBe(219)
    for (const window of ['first', 'second'] as const) {
      const result = scoreWindow(r.predictions, window)!
      expect(result.learner.hits).toBe(0)
      expect(result.screen).toBe(false)
      expect(result).toEqual(scoreWindow(r.predictions, window))
    }
  })
  it('keeps the revised fit invariant to all later reports and counts the additional false alarms', () => {
    const a = transfer(data.kochi)
    const b = transfer(data.kochi.map((r) => (r.start < '2026-08' || r.y === null ? r : { ...r, y: 1 - r.y })))
    expect(a.before).toEqual(b.before)
    expect(a.after).toEqual(b.after)
    expect(
      a.comparisons.map((c) => [c.vsInitial!.learner.hits, c.vsInitial!.learner.extra, c.vsInitial!.screen]),
    ).toEqual([
      [27, 30, false],
      [14, 24, false],
    ])
  })
})
describe('independent review', () => {
  it('can disagree, agree, or withhold for an unknown action with identical scores', () => {
    const alt = review(archive, 30, 1, 'unknown'),
      same = review(archive, 30, 0, 'unknown')
    expect(alt.status).toBe('Review an alternative')
    expect(same.status).toContain('Consistent')
    expect(alt.options).toEqual(same.options)
    expect(alt.conclusion).toBeNull()
    expect(review(archive, 30, null, 'unknown').status).toBe('Action unverified')
  })
  it('requires every variant to pass, minimising reductions among the survivors', () => {
    expect(choose([seq([5, 3, 1]), seq([6, 3, 0])], 5).preferred).toBe(1)
    const row = seq([1, 1, 1])
    row.plans[0].stranded = 1
    row.plans[1].stranded = 1
    expect(choose([row], 1).preferred).toBe(2)
    expect(choose(grid.stress, 30).preferred).toBeNull()
  })
  it('rejects invalid dates, missing or duplicate comparisons and malformed plans', () => {
    expect(auditTiming('2015-11-28', '2015-12-01', 3).status).toBe('met')
    expect(() => auditTiming('2015-11-31', '2015-12-01', 3)).toThrow()
    expect(() => review(archive.slice(1), 30, 0, 'unknown')).toThrow()
    expect(() => review([archive[1], ...archive.slice(1)], 30, 0, 'unknown')).toThrow()
    expect(() => choose([seq([1, -1, 2])], 1)).toThrow()
  })
  it('a single miss vetoes confidence in the independent screen', () => {
    const r = review(
      archive.map((t, i) => ({ ...t, ags: i !== 0 })),
      30,
      0,
      'positive',
    )
    expect(r.flags).toBe(11)
    expect(r.veto).toBe(true)
    expect(r.conclusion).toBeNull()
  })
  it('preserves the full forecast vector and rejects unpaired input', () => {
    const ev = data.runs[0],
      s = setupFor(ev, 'GFS', 'survey', 3, 0)
    expect(s.feed).toBeNull()
    expect(inputs(s).rain).toEqual(ev.g)
    expect(() => setupFor({ ...ev, init: ev.day }, 'ECMWF', 'survey', 3, 0)).toThrow()
    expect(() => inputs({ ...s, replay: { ...s.replay!, rain: [1] } })).toThrow()
  })
  it('matches the interactive scenario and compares the same rain across all alternatives', () => {
    const t = grid.stress[0] as Trial
    const input = setupFor(data.runs[0], 'Stress', t.layer, t.background, 0)
    const sim = run(input)
    expect(
      inputs(input)
        .rain.slice(0, 19)
        .reduce((a, b) => a + b, 0),
    ).toBeCloseTo(100)
    actions.forEach((_, i) => {
      const s = setupFor(data.runs[0], 'Stress', t.layer, t.background, i)
      expect(inputs(s)).toEqual(inputs(input))
      const a = assess(s, sim, 19)
      expect(a).toMatchObject({ stranded: t.plans[i].stranded, gap: t.plans[i].gap, blocked: t.excluded })
    })
  })
  it('exports conflict, attribution, interventions and limits together', () => {
    const note = exportReview(cases[0], archive, 30, grid.stress as Trial[])
    for (const s of [
      WARNING,
      '0/12 flagged AGS',
      'No qualifying option',
      'No demonstrated causal benefit',
      cases[0].url,
    ])
      expect(note).toContain(s)
  })
})

describe('No local evidence', () => {
  it('exposes forecast disagreement without converting a forecast to an observation', () => {
    const nov = grid.runs[2].rows as Trial[]
    const r = review(nov, grid.limit, 1, 'unknown')
    expect(r.flags).toBeNull()
    expect(r.conclusion).toBeNull()
    expect(r.notice).toContain('2/12 flagged')
    expect(r.notice).toContain('no background removal')
    expect(r.preferred).toBe(0)
    expect(nov.filter((t) => t.ags).map((t) => t.forecast)).toEqual(['ECMWF', 'ECMWF'])
  })
  it('reports matched costs even when official actions are challenged and the model is withheld', () => {
    const r = review(archive, grid.limit, 1, 'positive')
    expect(r.tradeoff).toContain('405 fewer cancelled trips')
    expect(r.tradeoff).toContain('9 more overloaded segments')
    expect(r.tradeoff).toContain('no change in trips without a route')
    expect(r.conclusion).toBeNull()
  })
  it('preserves an missing observation if a bulletin has no matched outcome', () => {
    const text = exportReview(cases[1], grid.runs[1].rows as Trial[], grid.limit, grid.stress as Trial[])
    expect(text).toContain('Missing reports leave street conditions unknown')
    expect(text).toContain('0/12 flagged')
    expect(text).not.toContain('missed reported waterlogging')
  })
})
