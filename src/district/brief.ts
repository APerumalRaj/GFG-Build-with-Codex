import { WARNING } from '../engine'
import { policies, coords, points, minutes, roadName, type Plan, presets, siteNames } from './plan'
import { fmt as n, label, type Inputs } from './weather'
export const siteLabel = (r: Plan, j: number) =>
  r.sites[j] === presets[j] ? siteNames[j] : 'ABCD'[j] + ' · Moved hub'
export const windowText = ({ h }: Plan) =>
  h.first < 0
    ? 'No residents flagged in 48 h'
    : 'First flag H+' + h.first + ' · ' + (h.last === 48 ? 'still flagged at H+48' : 'last flag H+' + h.last)
export const timing = (r: Plan, s: Inputs) =>
  !r.tripsNeeded
    ? 'No assigned trips'
    : !s.vehicles
      ? 'No vehicles available'
      : r.cycles + ' waves · ' + n(r.cycles * s.cycle) + ' min'
export function advice(r: Plan, s: Inputs) {
  const g = r.ranked[0],
    busy = r.roadOrder[0],
    other = r.variants[3]
  return [
    r.short
      ? 'Check ' +
        g.name +
        ' first. Confirm ' +
        n(g.unmet) +
        ' unmatched requests there and locate additional accessible places.'
      : 'Verify each headcount and check the 700 priority cells, including locations outside the flood screen.',
    (r.traffic.over
      ? 'Inspect ' +
        busy.name +
        ' and its approaches. The busiest segment there reaches ' +
        Math.ceil(busy.ratio * 100) +
        '% of assumed capacity.'
      : 'Check road conditions with police and field crews even where no overload appears.') +
      ' Verify all ' +
      n(r.blocked) +
      ' excluded segments.',
    'Regular travel gives ' +
      n(r.variants[0].over) +
      ' overloaded segments. Testing a school holiday and remote work together gives ' +
      n(other.over) +
      '. Review school access, staff travel and official warnings with the competent authorities. Only they can issue decisions.',
    'Check assisted transport for ' +
      n(r.assist) +
      ' people, staffing, accessibility, water, sanitation and approach roads at each site. Verify the ' +
      s.days +
      '-day supply period with field teams.',
    'Resident message for review only — Follow official local updates. Avoid floodwater and submerged roads. Do not travel to an unconfirmed shelter. Report access needs to local authorities.',
  ]
}
export function briefing(s: Inputs, r: Plan) {
  const a = [
    'CrisisRoute 0.3  /  Sholinganallur, Chennai  /  Draft for review',
    WARNING,
    'Model missed 876 of 1,043 mapped cells in 2015. No verified depths, headcounts, passable roads, live traffic or shelter vacancies.',
    label(s) +
      ' · H+' +
      s.hour +
      ' · ' +
      r.h.observed +
      ' mm through this hour · ' +
      r.h.total +
      ' mm first 24 h · ' +
      r.h.before +
      ' mm previous 48 h · ' +
      s.scale +
      '% intensity',
    ...(s.source === 'forecast' && s.feed
      ? [
          'Weather ' +
            s.method +
            (s.feed.imported ? ' · unverified input timestamp ' : ' · retrieved ') +
            new Date(s.feed.stamp).toISOString() +
            ' · check date and source again before review.',
        ]
      : []),
    windowText(r) +
      ' · peak ' +
      n(r.h.peak) +
      ' projected residents at H+' +
      r.h.peakHour +
      '. Gaps possible. Persistence beyond 48 h unknown.',
    'Reports persist for the full run. ' +
      (s.reports.length ? s.reports.join(', ') : 'None') +
      ' · relocation overrides persist too.',
    '',
    'EXPOSURE AND LOGISTICS',
    n(r.exposure) +
      ' modelled residents in flagged cells · ' +
      n(r.buildings) +
      ' mapped footprints touched · ' +
      n(r.homes) +
      ' residential tags. Occupancy unknown.',
    n(r.relocated) +
      ' potential transfers · ' +
      n(r.demand) +
      ' shelter requests · ' +
      n(r.plan.served) +
      ' assigned · ' +
      n(r.short) +
      ' unassigned',
    n(r.tripsNeeded) +
      ' vehicle loads for assigned requests only · ' +
      timing(r, s) +
      ' at ' +
      s.seats +
      ' seats, ' +
      s.vehicles +
      ' vehicles and ' +
      s.cycle +
      ' min per wave.',
    n(r.people) +
      ' people receiving supplies · ' +
      n(r.meals) +
      ' meal portions · ' +
      n(r.water) +
      ' L drinking water · ' +
      s.days +
      ' days.',
    'Assumptions · relocation ' +
      s.relocate +
      '%, shelter ' +
      s.shelter +
      '%, assisted ' +
      s.assist +
      '%, other relief ' +
      s.staff +
      '%, meals ' +
      s.meals +
      ' and litres ' +
      s.water +
      ' daily per person.',
    '',
    'AREA CHECKS AND PROVISIONAL ASSIGNMENTS · ' + s.limit + ' minute limit',
    ...r.ranked.map(
      (g) =>
        g.name +
        ' · exposed ' +
        n(g.exposure) +
        ' · transfers ' +
        n(g.moved) +
        (s.manual[g.i] >= 0 ? ' (override)' : '') +
        ' · need ' +
        n(g.requested) +
        ' · gap ' +
        n(g.unmet) +
        ' · ' +
        g.reason +
        ' · assistance ' +
        n(g.assisted) +
        ' · supplies for ' +
        n(g.support) +
        ' · ' +
        r.plan.assigned[g.i]
          .map((q, j) =>
            q ? 'ABCD'[j] + ' ' + n(q) + ' (' + minutes(r.traffic.routes[g.i][j].sec) + ')' : '',
          )
          .filter(Boolean)
          .join(', '),
    ),
    '',
    'EXERCISE SITES · no availability verified',
    ...r.sites.map(
      (id, j) =>
        siteLabel(r, j) +
        ' · ' +
        coords(points[id]) +
        ' · ' +
        r.siteStatus[j] +
        ' · assigned ' +
        n(r.plan.used[j]) +
        ' / ' +
        n(r.available[j]),
    ),
    '',
    'ACCESS · ' +
      policies[s.policy] +
      ' · ' +
      (s.strict ? 'exclude high and critical' : 'exclude critical') +
      ' · ' +
      r.blocked +
      ' excluded segments',
    'Manually closed · ' + (s.closed.map(roadName).join(', ') || 'none'),
    'Delays · ' + (s.slowed.map(roadName).join(', ') || 'none'),
    ...r.variants.map(
      (v) =>
        policies[v.rule] +
        ' · ' +
        n(v.school + v.work) +
        ' commute vehicles/h · ' +
        n(v.travellers) +
        ' person trips/h at ' +
        s.schoolSeats +
        ' per school vehicle and ' +
        s.workSeats +
        ' per work vehicle · ' +
        n(v.noPath) +
        ' without paths · ' +
        v.over +
        ' segments over capacity · ' +
        n(r.demand - v.plan.served) +
        ' shelter gap',
    ),
    '',
    'REVIEW WITH THE DISTRICT TEAM',
    ...advice(r, s),
    '',
    'Map © OpenStreetMap contributors, ODbL. GHS-POP © EU, CC BY 4.0. Rain scenarios from manual inputs or Open-Meteo, CC BY 4.0. See CrisisRoute Validation for attribution and limitations.',
    WARNING,
  ]
  return a.join('\n')
}
