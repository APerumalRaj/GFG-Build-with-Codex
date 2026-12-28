import { areas, cellZones, defaults, run, assess, survey, type Setup } from './core'
import { WARNING } from '../engine'

export const actions = [
  { label: 'Normal trips', schoolCut: 0, officeCut: 0 },
  { label: 'School trips −90%', schoolCut: 90, officeCut: 0 },
  { label: 'School −90% + office −70%', schoolCut: 90, officeCut: 70 },
] as const
export type Plan = { over: number; stranded: number; removed: number; gap: number }
export type Choice = { plans: Plan[] }
export type Archive = { init: string; day: string; g: number[]; e: number[] }
export type Weather = 'GFS' | 'ECMWF' | 'Mean' | 'Stress'
export type Trial = Choice & {
  layer: 'survey' | 'extended'
  background: number
  forecast: Weather
  mm: number
  excluded: number
  exposed: number
  ags: boolean
}

function day(value: string) {
  const x = Date.parse(value + 'T00:00:00Z')
  if (!Number.isFinite(x) || new Date(x).toISOString().slice(0, 10) !== value) throw Error('Invalid date')
  return x
}
export function auditTiming(contact: string | null, event: string | null, required: number | null) {
  if (!event || !contact || required === null) return { status: 'unknown', lead: null, shortfall: null }
  if (!Number.isInteger(required) || required < 0) throw Error('Invalid benchmark')
  const lead = (day(event) - day(contact)) / 86400000
  const shortfall = Math.max(0, required - lead)
  return { status: shortfall ? 'gap' : 'met', lead, shortfall }
}

export function setupFor(
  event: Archive,
  forecast: Weather,
  layer: Trial['layer'],
  background: number,
  action: number,
): Setup {
  if (
    !['GFS', 'ECMWF', 'Mean', 'Stress'].includes(forecast) ||
    !['survey', 'extended'].includes(layer) ||
    ![3, 0].includes(background) ||
    day(event.day) - day(event.init) !== 86400000 ||
    ![event.g, event.e].every((a) => a.length === 48 && a.every((x) => Number.isFinite(x) && x >= 0)) ||
    !actions[action]
  )
    throw Error('Invalid event')
  const stress = forecast === 'Stress'
  const rain = event.g.map((v, i) =>
    stress
      ? i >= 13 && i < 19
        ? 100 / 6
        : 0
      : forecast === 'GFS'
        ? v
        : forecast === 'ECMWF'
          ? event.e[i]
          : (v + event.e[i]) / 2,
  )
  const { schoolCut, officeCut } = actions[action]
  return {
    ...defaults(layer),
    bypass: background,
    schoolCut,
    officeCut,
    replay: {
      label: stress
        ? 'Hypothetical 100 mm stress test'
        : 'Archived ' + forecast + ' · initialized ' + event.init + ' 00 UTC',
      start: event.init + ' 12:30',
      rain,
    },
  }
}
function plan(s: Setup, sim: ReturnType<typeof run>, i: number): Plan {
  const { schoolCut, officeCut } = actions[i]
  const a = assess({ ...s, schoolCut, officeCut }, sim, 19)
  return { over: a.over, stranded: a.stranded, removed: s.school + s.office - a.school - a.office, gap: a.gap }
}
export function experiment(event: Archive, stress = false): Trial[] {
  const result: Trial[] = []
  const zone = areas.findIndex((a) => a.name === 'AGS Colony')
  if (zone < 0) throw Error('Unknown checkpoint area')
  const weather: Weather[] = stress ? ['Stress'] : ['GFS', 'ECMWF', 'Mean']
  for (const forecast of weather)
    for (const layer of ['survey', 'extended'] as const)
      for (const background of [3, 0]) {
        const s = setupFor(event, forecast, layer, background, 0)
        const sim = run(s)
        const a = assess(s, sim, 19)
        const ags = sim.timing
          .slice(1, 23)
          .some((t) => t.pressure.some((v, i) => v >= 30 && !survey.wet[i] && cellZones[i] === zone))
        result.push({
          forecast,
          layer,
          background,
          mm: Number(
            sim.rain
              .slice(0, 19)
              .reduce((x, y) => x + y, 0)
              .toFixed(3),
          ),
          ags,
          excluded: a.blocked,
          exposed: Math.round(a.exposed),
          plans: actions.map((_, i) => plan(s, sim, i)),
        })
      }
  return result
}
export function dryReference() {
  const s = { ...defaults(), mm: 0 }
  return plan(s, run(s), 0).over
}

// No official action or observed flood record is a predictor or a scoring input.
export function choose(trials: Choice[], limit: number) {
  if (
    !trials.length ||
    !Number.isInteger(limit) ||
    limit < 0 ||
    trials.some(
      (t) =>
        t.plans.length !== actions.length ||
        t.plans.some((p) => ![p.over, p.stranded, p.removed, p.gap].every((v) => Number.isInteger(v) && v >= 0)),
    )
  )
    throw Error('Incomplete comparison')
  const options = actions.map((_, i) => {
    const metrics = trials.map((t) => t.plans[i])
    const bounds = (key: keyof Plan) => [
      Math.min(...metrics.map((m) => m[key])),
      Math.max(...metrics.map((m) => m[key])),
    ]
    return {
      index: i,
      pass: metrics.filter((v) => v.stranded === 0 && v.over <= limit).length,
      over: bounds('over'),
      stranded: bounds('stranded'),
      gap: bounds('gap'),
      removed: bounds('removed')[1],
    }
  })
  const preferred =
    options.filter((x) => x.pass === trials.length).sort((a, b) => a.removed - b.removed || a.index - b.index)[0]
      ?.index ?? null
  return { options, preferred }
}
export function review(trials: Trial[], limit: number, reported: number | null, local: 'positive' | 'unknown') {
  const keys = new Set(trials.map((t) => [t.forecast, t.layer, t.background].join('/')))
  if (
    (reported !== null && !actions[reported]) ||
    !['unknown', 'positive'].includes(local) ||
    trials.some((t) => typeof t.ags !== 'boolean') ||
    trials.length !== 12 ||
    keys.size !== 12 ||
    trials.some(
      (t) =>
        !['GFS', 'ECMWF', 'Mean'].includes(t.forecast) ||
        ![0, 3].includes(t.background) ||
        !['survey', 'extended'].includes(t.layer),
    )
  )
    throw Error('Incomplete archive grid')
  const choice = choose(trials, limit)
  const positive = trials.filter((t) => t.ags)
  const flags = local === 'positive' ? positive.length : null
  const signal = positive.length + '/12 flagged AGS Colony by 10:30 IST.'
  const uncertain = positive.length > 0 && positive.length < trials.length
  const pattern =
    uncertain && positive.every((t) => t.background === 0)
      ? 'Only variants assuming no background removal raised a flag. Check local drainage and route access.'
      : uncertain
        ? 'The variants disagree. Verify local water levels and access.'
        : ''
  const modelCheck = signal + (pattern ? ' ' + pattern : '')
  const veto = flags !== null && flags !== trials.length
  const status = veto
    ? 'Local evidence conflicts'
    : reported === null
      ? 'Action unverified'
      : choice.preferred === null
        ? 'No option meets the rule'
        : choice.preferred === reported
          ? 'Consistent with the exercise rule'
          : 'Review an alternative'
  const delta = (key: keyof Plan) => {
    if (reported === null || choice.preferred === null) return null
    const preference = choice.preferred
    const diffs = trials.map((t) => t.plans[preference][key] - t.plans[reported][key])
    return [Math.min(...diffs), Math.max(...diffs)]
  }
  const describeDelta = (key: keyof Plan, metric: string) => {
    const [lo, hi] = delta(key)!
    if (lo === 0 && hi === 0) return 'no change in ' + metric
    if (hi <= 0) return range([-hi, -lo]) + ' fewer ' + metric
    if (lo >= 0) return range([lo, hi]) + ' more ' + metric
    return metric + ' changing by ' + lo + ' to +' + hi
  }
  const tradeoff =
    reported === null || choice.preferred === null
      ? 'No matched plan comparison available.'
      : reported === choice.preferred
        ? 'The traffic test selected the reported plan. The comparison cannot establish its effect.'
        : 'Relative to the reported plan, the traffic choice would mean ' +
          describeDelta('removed', 'cancelled trips') +
          ', ' +
          describeDelta('over', 'overloaded segments') +
          ' and ' +
          describeDelta('stranded', 'trips without a route') +
          ' in this exercise.'
  const baseNotice = veto
    ? 'Original replay withheld. The model missed reported waterlogging in AGS Colony. Do not infer safe access.'
    : 'Original replay lacks matching local observations or complete evidence of actual journeys. No safe access is established.'
  const notice = modelCheck + ' ' + baseNotice
  const lesson = veto
    ? 'Withhold the traffic result. Check school approaches and water levels with independent, time-stamped field reports before relying on a low forecast. Review initial water storage and missed rain.'
    : reported === null
      ? 'Obtain a dated decision record before comparing actions.'
      : choice.preferred === null
        ? 'Trip reductions alone fail. Check for isolated areas, transport assistance and extra shelter capacity.'
        : choice.preferred !== reported
          ? 'Check the reasons for the precaution, including wind, access and non-school travel. Seek independent outcome records before claiming the alternative was better.'
          : 'A match only checks consistency. Verify the original order, actual journeys and local access before drawing a conclusion.'
  return {
    ...choice,
    flags,
    modelCheck,
    tradeoff,
    notice,
    veto,
    status,
    lesson,
    conclusion: veto || reported === null || flags === null ? null : choice.preferred,
  }
}

export const cases = [
  {
    day: '2026-10-21',
    label: '21 Oct 2026',
    action: 'Schools closed',
    proxy: 1,
    local: 'positive',
    record:
      'Chennai schools reportedly closed after overnight rain. Attendance and actual trip reductions are unknown.',
    outcome:
      'The News Minute reported waterlogging at AGS Colony that morning. The New Indian Express separately described flooding and boats there. No street depth, complete extent or school travel counts are available.',
    url: 'https://www.thestatesman.com/cities/chennai/chennai-rain-alert-schools-shut-in-5-districts-residents-told-to-stay-indoors-as-more-showers-loom-1503653223.html/amp',
  },
  {
    day: '2026-10-23',
    label: '23 Oct 2026',
    action: 'Normal schedule reported',
    proxy: 0,
    local: 'unknown',
    record:
      'The Times of India reported that Chennai schools were scheduled to operate normally. This is a reported plan. Actual attendance and the underlying order remain unverified.',
    outcome:
      'There is no matched local observation for this replay. Earlier waterlogging may have persisted beyond a dry-start simulation. Missing reports leave street conditions unknown.',
    url: 'https://timesofindia.indiatimes.com/education/news/tamil-nadu-school-holiday-update-check-district-wise-school-status-for-october-23/articleshow/135132228.cms',
  },
  {
    day: '2026-11-02',
    label: '2 Nov 2026',
    action: 'Schools and colleges closed',
    proxy: 1,
    local: 'unknown',
    record:
      'The Times of India reported a district closure ahead of Cyclone Murasu. Only school travel is represented. College travel and wind hazards are outside this model.',
    outcome:
      'Local flood conditions and observed travel changes remain unknown. A flood-only model cannot judge a cyclone precaution.',
    url: 'https://timesofindia.indiatimes.com/education/news/chennai-tiruvallur-schools-closed-today-as-cyclone-murasu-brings-heavy-rain-alert/articleshow/135443847.cms',
  },
] as const
export const agsSource =
  'https://www.thenewsminute.com/tamil-nadu/chennai-rains-t-nagar-velachery-and-other-areas-face-waterlogging'
export const secondSource =
  'https://www.newindianexpress.com/amp/story/cities/chennai/2026/Oct/22/parts-of-chennai-inundated-after-overnight-rain'
export const auditSource = 'https://cag.gov.in/en/audit-report/details/45722'
export const audit = auditTiming('2015-12-01', '2015-12-01', 3)
export const range = (values: number[]) => (values[0] === values[1] ? String(values[0]) : values.join('–'))
export const optionName = (id: number | null) => (id === null ? 'No qualifying option' : actions[id].label)
export function exportReview(item: (typeof cases)[number], trials: Trial[], limit: number, stress: Trial[]) {
  const r = review(trials, limit, item.proxy, item.local)
  const alt = choose(stress, limit)
  const describe = (row: (typeof r.options)[number]) =>
    actions[row.index].label +
    ' · ' +
    row.removed +
    ' assumed trips removed · ' +
    range(row.over) +
    ' overloaded segments · ' +
    range(row.stranded) +
    ' unroutable trips · ' +
    range(row.gap) +
    ' shelter gap · ' +
    row.pass +
    ' cases passing'
  return [
    WARNING,
    'Decision review · ' + item.label + ' · Velachery simulation of the school travel component only.',
    'Archived 00 UTC runs on the previous date. Simulated to 07:30 IST. Actual decision time and available evidence unknown.',
    'Recorded action · ' + item.action + '. ' + item.record,
    item.url,
    'Rule · fewest trips removed with zero unroutable trips and at most ' +
      limit +
      ' overloaded segments in every scenario.',
    'Archive · 12 variants, two forecasts and their mean across two drain maps and two background allowances.',
    ...r.options.map(describe),
    'Model screen before later evidence · ' + optionName(r.preferred),
    r.tradeoff,
    r.notice,
    'Unverified local outcomes stay unknown. The 10:30 check is distinct from the 07:30 traffic snapshot.',
    'Evidence check · ' + r.status + '. ' + item.outcome,
    'Improvement · ' + r.lesson,
    '1 Dec 2015 · CAG, chapter 6, section 6.4.1. State contact with the NDRF director on 1 December against a three-day notice benchmark. Calendar shortfall ' +
      audit.shortfall +
      ' days relative to 1 December. Prepare earlier notice and confirm receipt. Deployment time and prevented harm unresolved.',
    auditSource,
    ...(r.flags === null
      ? []
      : ['Model confidence withheld if any variant misses the reported hazard.', agsSource, secondSource]),
    'Separate hypothetical stress · 100 mm over six hours ending at 07:30. Four variants. Never an observation.',
    ...alt.options.map(describe),
    'Stress screen · ' + optionName(alt.preferred),
    'No demonstrated causal benefit, confirmed safe journey, or official recommendation. Verify conditions and competing risks independently.',
    WARNING,
  ].join('\n')
}
