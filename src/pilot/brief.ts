import { WARNING } from '../engine'
import { allocate, minutes, roadName, type Run } from './analysis'
import {
  areas,
  coords,
  points,
  siteNames,
  sourceLabel,
  grid,
  historic,
  rainfall,
  sumMM,
  sum,
  type Scenario,
} from './model'

export function alternatives(s: Scenario, r: Run) {
  const costs = r.trips.map((row) => row.map((t) => (t.sec <= s.limit * 60 ? t.sec : Infinity)))
  const options = siteNames.map((name, j) => {
    const open = s.active[j] && ['Exercise only', 'No places'].includes(r.siteState[j])
    const allowed =
      (s.capacity[j] <= 9949 && open) ||
      (!s.active[j] &&
        !(s.avoidHistory && historic.near[pointCell(s.sites[j])]) &&
        !s.exclusions.includes(pointCell(s.sites[j])) &&
        r.flood.levels[pointCell(s.sites[j])] < 3 &&
        s.capacity[j] > 0)
    const capacity = [...r.available]
    capacity[j] = open ? capacity[j] + 50 : s.capacity[j]
    const result = allocate(s.demand, capacity, costs)
    return {
      name: (open ? 'Add 50 places at ' : 'Reopen ') + name,
      allowed,
      gain: result.served - r.plan.served,
      worse: areas.flatMap((a, i) => (result.unmet[i] > r.plan.unmet[i] ? [a.name] : [])),
    }
  })
  return options.filter((x) => x.allowed).sort((a, b) => b.gain - a.gain)
}
function pointCell(n: number) {
  return grid(points[n])
}
export const assignments = (r: Run, i: number) =>
  r.plan.assigned[i]
    .flatMap((n, j) => (n ? [n + ' at ' + siteNames[j] + ' (' + minutes(r.trips[i][j].sec) + ')'] : []))
    .join(', ')
export function brief(s: Scenario, r: Run, stamp: string) {
  const opts = alternatives(s, r)
  const p = r.priority.filter((g) => g.unmet > 0)
  const rows = [
    'CrisisRoute 0.2 | VELACHERY, CHENNAI | INTERNAL DRILL',
    WARNING,
    'Prepared ' + stamp + ' | Draft for human review. No dispatch or alert sent.',
    'Real street geometry. Simulated requests, road speeds, site locations, resources and capacity.',
    '',
    '1   SITUATION',
    sourceLabel(s) +
      ' | Hour ' +
      s.hour +
      '/24 | ' +
      sumMM(rainfall(s).slice(0, s.hour)) +
      ' mm cumulative rain.',
    'Drain allowance ' +
      s.drain +
      ' mm/h | 2015 proximity factor ' +
      (s.history ? 'on' : 'off') +
      ' | Traffic time multiplier ' +
      s.traffic +
      '× | Limit ' +
      s.limit +
      ' min.',
    'Stress test excluding cells near 2015 reports ' +
      (s.avoidHistory ? 'on' : 'off') +
      '. No current closure confirmed.',
    ...(s.source === 'dec15'
      ? [
          'Historical check: 359 positive street reports on 2 Dec 2015. The default screen misses this event. Zero flags cannot rule out flooding.',
        ]
      : []),
    r.flood.exposed +
      ' of 8,214 mapped footprints intersect high or critical cells. ' +
      r.flood.homes +
      ' carry residential tags. Occupancy and actual inundation unknown.',
    r.blocked +
      ' of 4,170 street segments excluded by the exercise. No measured traffic or road safety information.',
    'Dry comparison ' +
      r.base.served +
      ' assigned | Scenario ' +
      r.plan.served +
      ' of ' +
      r.total +
      ' assigned | Unassigned ' +
      r.shortfall +
      '.',
    '',
    '2   NEXT FIELD CHECKS',
    ...(p.length
      ? p.map(
          (g) =>
            g.name +
            ' — ' +
            g.unmet +
            ' unassigned. ' +
            g.reason +
            '. ' +
            (g.options
              ? 'Verify remaining slots and transport.'
              : 'Request an access and assisted transport assessment before considering movement.'),
        )
      : ['No outstanding exercise requests. Verify all locations, access and capacity before any action.']),
    'Verify rainfall and drainage with the control room. Have field teams confirm road, centre and accessibility status. Review again when any condition changes.',
    '',
    '3   AREA ALLOCATIONS',
    ...r.groups.map(
      (g) =>
        g.name +
        ' | ' +
        s.demand[g.i] +
        ' requested | ' +
        (assignments(r, g.i) || 'No assignment') +
        ' | ' +
        g.unmet +
        ' pending | ' +
        g.atRisk +
        ' flagged footprints',
    ),
    '',
    '4   EXERCISE CENTRES AND SUPPLIES',
    ...siteNames.map(
      (n, j) =>
        n +
        ' | ' +
        coords(points[s.sites[j]]) +
        ' | ' +
        r.siteState[j] +
        ' | ' +
        r.plan.used[j] +
        '/' +
        r.available[j] +
        ' places used | ' +
        r.plan.used[j] * s.water +
        ' L',
    ),
    'Available places ' + sum(r.available) + ' | Unused ' + (sum(r.available) - r.plan.served) + '.',
    r.tripsNeeded +
      ' loaded one-way trips at ' +
      s.seats +
      ' seats per vehicle, rounded up per area–centre pair. No fleet or return-cycle estimate.',
    'Illustrative supply allowance ' +
      s.water +
      ' L per requested person for one planning period. Total ' +
      r.total * s.water +
      ' L including ' +
      r.shortfall * s.water +
      ' L for unassigned requests. No standard or ration implied.',
    '',
    '5   ACCESS AND ALTERNATIVES',
    'Closure groups: ' +
      (s.closed.map((i) => roadName(i) + ' #' + (i + 1)).join(', ') || 'None') +
      '. Added delay: ' +
      (s.slow.map((i) => roadName(i) + ' #' + (i + 1)).join(', ') || 'None') +
      '.',
    'Manual exclusion cell IDs: ' + (s.exclusions.map((v) => v + 1).join(', ') || 'None') + '.',
    ...r.roadOrder
      .filter((x) => x.trips)
      .slice(0, 5)
      .map(
        (x) =>
          roadName(x.i) +
          ' #' +
          (x.i + 1) +
          ' | peak ' +
          x.trips +
          ' planned trips on one segment. Check with traffic teams.',
      ),
    ...(opts.length
      ? opts.map(
          (op) =>
            op.name +
            ' | +' +
            op.gain +
            ' assignments | Fewer places for ' +
            (op.worse.join(', ') || 'no group'),
        )
      : ['No eligible one-centre change. Review the site list.']),
    'Each option starts from the same scenario. Do not add the gains.',
    '',
    '6   UNSENT ADVISORY DRAFT — INTERNAL EXERCISE ONLY',
    'This is a practice message. Confirm conditions with district officials. Follow official warnings and avoid floodwater. Do not use the exercise as travel guidance.',
    '',
    'Evidence: © OpenStreetMap contributors (ODbL), Mapzen / USGS SRTM, OSM India crowd reports (2 Dec 2015), Open-Meteo / Copernicus ERA5 or the rain source above.',
    'Exposure uses an uncalibrated index. No verified hazard, house-level water depth, traffic report, shelter status or emergency route. Estimated exercise times exclude dispatch delays and turn restrictions.',
    WARNING,
  ]
  return rows.join('\n')
}
