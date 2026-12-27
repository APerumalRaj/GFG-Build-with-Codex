import { useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, MapPin } from 'lucide-react'
import { NumberField } from '../pilot/Desk'
import {
  type Plan,
  points,
  coords,
  policies,
  names,
  zone,
  edges,
  grid,
  minutes,
  roadName,
  toggle,
  change,
  center,
  closest,
  edgeAt,
  simulate,
} from './plan'
import { type Selection } from './Map'
import { water, z } from './hazard'
import { pop } from './priority'
import { fmt as n, type Inputs, ranges, sum } from './weather'
import { siteLabel, advice, timing } from './brief'
import results from '../../data/south/results.json'
type Props = { s: Inputs; r: Plan; update: (patch: Partial<Inputs>) => void }
export const tabs = ['Areas', 'Roads', 'Centres', 'Supplies'] as const
export type Tab = (typeof tabs)[number]
const fields = {
  mm: 'Rainfall (mm)',
  duration: 'Duration (h)',
  previous: 'Prior 48 h (mm)',
  scale: 'Rain scale (%)',
  drain: 'Drainage index',
  relocate: 'Relocation (%)',
  shelter: 'Shelter uptake (%)',
  assist: 'Assisted (%)',
  staff: 'Other relief (%)',
  days: 'Supply days',
  water: 'Drinking L/day',
  meals: 'Meals/day',
  vehicles: 'Vehicles',
  seats: 'Seats per vehicle',
  cycle: 'Wave time (min)',
  school: 'School vehicles/h',
  work: 'Work vehicles/h',
  schoolSeats: 'People / school vehicle',
  workSeats: 'People / work vehicle',
  limit: 'Trip limit (min)',
}
type Field = keyof typeof fields
export function Fields({ s, update, keys }: { s: Inputs; update: Props['update']; keys: Field[] }) {
  return (
    <div className="dFields">
      {keys.map((key) => (
        <label key={key}>
          {fields[key]}
          <NumberField
            name={fields[key]}
            value={s[key]}
            min={ranges[key][0]}
            max={ranges[key][1]}
            set={(v) => update({ [key]: v })}
          />
        </label>
      ))}
    </div>
  )
}
export function InputsPanel(p: Props) {
  const { s, update } = p
  return (
    <div className="dForm">
      <h3>Rain &amp; runoff</h3>
      <Fields
        {...p}
        keys={s.source === 'manual' ? ['mm', 'duration', 'previous', 'scale', 'drain'] : ['scale', 'drain']}
      />
      <p>
        Manual totals spread evenly from hour zero. Scaling affects the next 48 hours only. Higher drainage
        lowers the index faster. These are trial assumptions.
      </p>
      <h3>People &amp; supplies</h3>
      <Fields {...p} keys={['relocate', 'shelter', 'assist', 'staff', 'days', 'water', 'meals']} />
      <p>
        Relocation applies to exposed residents. Shelter and assisted travel are overlapping shares of
        transfers. Other relief covers the stated share of exposed people staying behind. Supplies cover them
        and all transfers. Litres cover drinking only.
      </p>
      <h3>Transport &amp; access</h3>
      <Fields
        {...p}
        keys={['school', 'work', 'schoolSeats', 'workSeats', 'limit', 'vehicles', 'seats', 'cycle']}
      />
      <label className="dCheckbox">
        <input type="checkbox" checked={s.strict} onChange={() => update({ strict: !s.strict })} />
        Exclude high and critical cells from routes and centres
      </label>
      <p>
        Critical cells and manual reports are always excluded. Travel demand and capacity are assumptions. A
        shorter trip limit can leave requests unmatched.
      </p>
      <h3>Manual changes</h3>
      <p>
        {s.reports.length} reports · {s.closed.length} closures · {s.slowed.length} delays ·{' '}
        {s.manual.filter((v) => v >= 0).length} transfer overrides. These persist across hours and rain
        scenarios.
      </p>
      <button
        className="dBtn"
        onClick={() => update({ reports: [], closed: [], slowed: [], manual: Array(8).fill(-1) })}
      >
        Clear reports and overrides
      </button>
    </div>
  )
}
function Rows({ rows }: { rows: (string | number)[][] }) {
  return (
    <div className="dRows">
      {rows.map(([label, value]) => (
        <div key={label}>
          {label}
          <b>{typeof value === 'number' ? n(value) : value}</b>
        </div>
      ))}
    </div>
  )
}
type DeskProps = Props & { pick: Selection | null; choose: (p: Selection | null) => void; tab: Tab }
export function Desk(p: DeskProps) {
  const { s, r, update, pick, choose, tab } = p
  const [filter, set] = useState('')
  const list = r.roadOrder.filter(
    (g) => g.name.toLowerCase().includes(filter.trim().toLowerCase()) || '#' + (g.i + 1) === filter,
  )
  const track = (i: number) => choose({ kind: 'road', id: i, pt: points[edges.find((e) => e.road === i)!.u] })
  const sites = r.sites.map((_, j) => j)
  if (pick) {
    const i = pick.id
    const back = (
      <button className="dLink" onClick={() => choose(null)}>
        <ArrowLeft />
        All {tab.toLowerCase()}
      </button>
    )
    if (pick.kind === 'area') {
      const g = r.groups[i]
      return (
        <>
          {back}
          <h2>{g.name}</h2>
          <Rows
            rows={[
              ['Projected population', g.residents],
              ['Residents / km²', g.density],
              ['Residents in flagged cells', g.exposure],
              ['Footprints / residential tags', n(g.structures) + ' / ' + n(g.tagged)],
              ['Welfare check cells', g.checks],
              ['Assisted transfers', g.assisted],
              ['People needing supplies', g.support],
            ]}
          />
          <label className="dLine">
            Potential transfers
            <NumberField
              key={i}
              name="Potential transfers"
              value={g.moved}
              max={99999}
              set={(v) => update({ manual: change(s.manual, i, v) })}
            />
          </label>
          {s.manual[i] >= 0 ? (
            <button className="dLink" onClick={() => update({ manual: change(s.manual, i, -1) })}>
              Clear headcount override
            </button>
          ) : (
            <p>Enter a field headcount to override {s.relocate}% at every hour.</p>
          )}
          <h3>
            {n(g.requested)} requests · {n(g.unmet)} unmatched
          </h3>
          <p>
            {g.reason} · {g.eligible} eligible sites within {s.limit} min
          </p>
          {sites.map((j) => (
            <button className="dItem" key={j} onClick={() => choose({ kind: 'site', id: j })}>
              <span>
                {siteLabel(r, j)}
                <small>{!r.available[j] ? r.siteStatus[j] : minutes(r.traffic.routes[i][j].sec)}</small>
              </span>
              <strong>{n(r.plan.assigned[i][j])}</strong>
              <ChevronRight />
            </button>
          ))}
          <p>
            Density is a residential estimate. Check actual occupancy, assistance needs and workplace crowds
            separately.
          </p>
        </>
      )
    }
    if (pick.kind === 'site') {
      const gain = r.options.find((x) => x.j === i),
        used = r.plan.used[i],
        v = r.available[i]
      return (
        <>
          {back}
          <h2>{siteLabel(r, i)}</h2>
          <p>
            {coords(points[r.sites[i]])} · {r.siteStatus[i]}
          </p>
          <label className="dLine">
            Exercise capacity
            <NumberField
              key={i}
              name="Exercise capacity"
              value={s.capacity[i]}
              max={10000}
              set={(v) => update({ capacity: change(s.capacity, i, v) })}
            />
          </label>
          <p>
            Zero closes this site. A flooded cell can exclude it automatically. Choose a land cell on the map
            to move a hub.
          </p>
          <Rows
            rows={[
              ['Usable places', v],
              ['Assigned', used],
              ['Spare', v - used],
              ['Occupancy', v ? Math.ceil((used / v) * 100) + '%' : '—'],
            ]}
          />
          {gain && (
            <div className="dNote">
              50 extra places could cover {gain.gain} more requests on current routes.
              {gain.worse.length > 0 && ' Check lost coverage in ' + gain.worse.join(', ') + '.'}{' '}
              <button className="dLink" onClick={() => update({ capacity: change(s.capacity, i, v + 50) })}>
                Try +50
              </button>
            </div>
          )}
          <h3>Assigned origins</h3>
          {r.groups.map(
            (g) =>
              r.plan.assigned[g.i][i] > 0 && (
                <button className="dItem" key={g.i} onClick={() => choose({ kind: 'area', id: g.i })}>
                  <span>
                    {g.name}
                    <small>{minutes(r.traffic.routes[g.i][i].sec)}</small>
                  </span>
                  <strong>{n(r.plan.assigned[g.i][i])}</strong>
                  <ChevronRight />
                </button>
              ),
          )}
          {!used && <p>No assignments.</p>}
          <p>
            Verify occupancy, structural condition, staff, sanitation and access. All four sites are fictional
            exercise locations.
          </p>
        </>
      )
    }
    if (pick.kind === 'road') {
      const g = r.roadGroups[i]
      return (
        <>
          {back}
          <h2>{g.name}</h2>
          <p>
            Street group #{i + 1} · {g.segments} segments
          </p>
          <Rows
            rows={[
              ['In high or critical cells', g.high],
              ['Excluded segments', g.excluded],
              ['Peak vehicle load / h', g.peak],
              ['Maximum load / capacity', Math.ceil(100 * g.ratio) + '%'],
            ]}
          />
          <div className="dFlex">
            <button className="dBtn" onClick={() => update({ closed: toggle(s.closed, i) })}>
              {s.closed.includes(i) ? 'Remove closure' : 'Close road'}
            </button>
            <button className="dBtn" onClick={() => update({ slowed: toggle(s.slowed, i) })}>
              {s.slowed.includes(i) ? 'Clear delay' : 'Add delay'}
            </button>
          </div>
          <p>
            Changes affect this group at every hour. Closures override delays. A delay doubles travel time and
            leaves 60% of estimated capacity. Automatic exclusions stay in force.
          </p>
          <h3>Areas using this group</h3>
          {r.groups
            .filter((g) =>
              r.traffic.routes[g.i].some(
                (t, j) => r.plan.assigned[g.i][j] && t.ids.some((k) => edges[k].road === i),
              ),
            )
            .map((g) => (
              <button className="dItem" key={g.i} onClick={() => choose({ kind: 'area', id: g.i })}>
                {g.name}
                <ChevronRight />
              </button>
            ))}
          <p>
            Only assigned shelter trips are listed. Traffic is a one-hour exercise without live observations.
          </p>
        </>
      )
    }
    const a = pick.pt || center(i),
      near = edgeAt(a),
      node = closest(a),
      manual = s.reports.includes(i)
    return (
      <>
        {back}
        <h2>
          {names[zone[i]]} · cell {i}
        </h2>
        <p>{coords(a)} · about 61 × 61 m</p>
        <Rows
          rows={[
            [
              'Screen',
              manual
                ? 'Reported'
                : water[i]
                  ? 'Water mask'
                  : ['Below threshold', 'Watch', 'High', 'Critical'][r.h.classes[i]],
            ],
            ['Projected residents', pop[i]],
            ['Terrain estimate', z[i].toFixed(1) + ' m'],
            ['Priority check', r.h.checks.has(i) ? 'Yes' : 'No'],
          ]}
        />
        <p>Terrain elevation is approximate. Water depth and building damage are unknown.</p>
        <button className="dBtn dPrimary" onClick={() => update({ reports: toggle(s.reports, i) })}>
          {manual ? 'Clear report' : 'Mark flood report'}
        </button>
        <p>
          A mark flags this cell and blocks affected road segments and sites at every hour. Use only anonymous
          exercise inputs.
        </p>
        <button className="dLink" onClick={() => track(near.road)}>
          Inspect {roadName(near.road)} · {n(near.distance)} m <ChevronRight />
        </button>
        <h3>Test a new hub</h3>
        <p>
          Snaps to street node {node} at {coords(points[node])}. Verify the actual premises separately.
        </p>
        {water[i] || water[grid(points[node])] || r.sites.includes(node) ? (
          <p>Choose another land cell near a different street node.</p>
        ) : (
          <div className="dFlex">
            {sites.map((j) => (
              <button
                className="dBtn"
                key={j}
                onClick={() => {
                  update({ sites: change(r.sites, j, node) })
                  choose({ kind: 'site', id: j })
                }}
              >
                Move {'ABCD'[j]}
              </button>
            ))}
          </div>
        )}
      </>
    )
  }
  if (tab === 'Supplies')
    return (
      <>
        <h2>Relief for {n(r.people)} people</h2>
        <Rows
          rows={[
            ['Potential transfers', r.relocated],
            ['Assisted subset', r.assist],
            ['Additional people staying', r.people - r.relocated],
            ['Meal portions', r.meals],
            ['Drinking water', n(r.water) + ' L'],
            ['Assigned vehicle loads', r.tripsNeeded],
            ['Fleet estimate', timing(r, s)],
          ]}
        />
        <p>
          {s.days} days · {s.meals} meals and {s.water} litres per person per day. Fleet timing covers
          assigned requests only. Check actual trip cycles and accessible vehicles.
        </p>
        <Fields {...p} keys={['days', 'meals', 'water', 'vehicles', 'seats', 'cycle']} />
        <h3>Supply distribution</h3>
        {r.ranked.map((g) => (
          <button className="dItem" key={g.i} onClick={() => choose({ kind: 'area', id: g.i })}>
            <span>
              {g.name}
              <small>
                {n(g.support * s.days * s.meals)} meals · {n(g.support * s.days * s.water)} L
              </small>
            </span>
            <strong>{n(g.support)}</strong>
            <ChevronRight />
          </button>
        ))}
      </>
    )
  if (tab === 'Centres')
    return (
      <>
        <h2>
          {n(r.plan.served)} of {n(r.demand)} assigned
        </h2>
        <p>
          {n(sum(r.available))} exercise places · {n(r.short)} still need places or access. Select a hub to
          test capacity.
        </p>
        {sites.map((j) => (
          <button className="dItem" key={j} onClick={() => choose({ kind: 'site', id: j })}>
            <span>
              {siteLabel(r, j)}
              <small>
                {r.siteStatus[j]} ·{' '}
                {r.available[j]
                  ? r.plan.used[j] === r.available[j]
                    ? 'Full'
                    : n(r.available[j] - r.plan.used[j]) + ' spare'
                  : 'Unavailable'}
              </small>
            </span>
            <strong>
              {n(r.plan.used[j])} / {n(r.available[j])}
            </strong>
            <ChevronRight />
          </button>
        ))}
        <div className="dNote">
          The OMR school area has conflicting capacity figures of 300 and 3,000. Confirm the building,
          capacity, staffing and access with GCC before considering it. The pins are drill locations.{' '}
          <a
            href="https://chennaicorporation.gov.in/gcc/pdf/Relief_Center_details.pdf#page=18"
            target="_blank"
            rel="noreferrer"
          >
            Register <ArrowUpRight />
          </a>
        </div>
        <button className="dLink" disabled={!s.sites.length} onClick={() => update({ sites: [] })}>
          Restore preset locations
        </button>
      </>
    )
  if (tab === 'Roads')
    return (
      <>
        <h2>{n(r.traffic.over)} segments over capacity</h2>
        <p>
          {n(r.blocked)} excluded · {n(r.traffic.noPath)} commute vehicles without paths. Sorted by peak load
          against capacity.
        </p>
        <input
          className="dSearch"
          aria-label="Search streets"
          placeholder="Search streets or #group"
          value={filter}
          onChange={(e) => set(e.target.value)}
        />
        {list.slice(0, 60).map((g) => (
          <button className="dItem" key={g.i} onClick={() => track(g.i)}>
            <span>
              {g.name}
              <small>
                #{g.i + 1} · {g.excluded}/{g.segments} excluded{s.closed.includes(g.i) ? ' · Closed' : ''}
                {s.slowed.includes(g.i) ? ' · Delay' : ''}
              </small>
            </span>
            <strong className={g.ratio > 1 ? 'red' : ''}>{Math.ceil(g.ratio * 100)}%</strong>
            <ChevronRight />
          </button>
        ))}
        <p>
          {Math.min(list.length, 60)} of {list.length} groups shown. Use the map or search to refine.
        </p>
      </>
    )
  return (
    <>
      <div className="dLine">
        <h2>Area priorities</h2>
        <span className="dCaps">8 sectors</span>
      </div>
      <p>Ranked by shelter gap, then exposure. Select an area for provisional assignments.</p>
      <div className="dItem dHead">
        <span>Exercise area</span>
        <b>Exposed</b>
        <strong>Gap</strong>
        <i />
      </div>
      {r.ranked.map((g) => (
        <button className="dItem" key={g.i} onClick={() => choose({ kind: 'area', id: g.i })}>
          <span>
            {g.name}
            <small>
              {n(g.residents)} residents {s.manual[g.i] >= 0 ? '· Edited' : ''}
            </small>
          </span>
          <b>{n(g.exposure)}</b>
          <strong className={g.unmet ? 'red' : 'teal'}>{n(g.unmet)}</strong>
          <ChevronRight />
        </button>
      ))}
      <div className="dNote">
        <MapPin /> Select any map cell to mark flooding or move a centre. Manual changes persist across hours.
      </div>
    </>
  )
}
export function Compare(p: Props) {
  const { r, s, update } = p
  return (
    <div className="dSection">
      <h2>School and workplace travel</h2>
      <p>
        What changes if some trips are avoided during the busiest hour? Select a row to apply the assumptions
        to the map.
      </p>
      <div className="dTable">
        <table>
          <thead>
            <tr>
              {[
                'Scenario',
                'School vehicles',
                'Work vehicles',
                'Person trips',
                'Vehicles without path',
                'Overloaded segments',
                'Shelter gap',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {r.variants.map((v) => (
              <tr
                key={v.rule}
                className={s.policy === v.rule ? 'dChosen' : ''}
                onClick={() => update({ policy: v.rule })}
              >
                <td>
                  <button aria-pressed={s.policy === v.rule}>{policies[v.rule]}</button>
                </td>
                {[v.school, v.work, v.travellers, v.noPath, v.over, r.demand - v.plan.served].map((v, k) => (
                  <td key={k}>{n(v)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="dTwin">
        <div>
          <h3>What drives congestion</h3>
          <Fields {...p} keys={['work', 'school', 'workSeats', 'schoolSeats', 'seats', 'limit']} />
          <p>
            Person trips count intended school and work journeys, including journeys without a path. Shelter
            movements are separate. The holiday scenario removes 90% of school vehicles. Remote work removes
            65% of work vehicles. Trips are split by residential population with rounding and routed to three
            assumed destinations alongside initial shelter trips. A red segment exceeds its trial hourly
            capacity. A blocked route can lower this count by leaving trips without a path.
          </p>
        </div>
        <div>
          <h3>What to verify before a decision</h3>
          <p>{advice(r, s)[1]}</p>
          <p>{advice(r, s)[2]}</p>
          <p>
            A single pass updates travel times and reassigns places. There are no measured traffic speeds,
            background through-traffic, diversion queues or attendance records. Compare unmet requests too.
          </p>
        </div>
      </div>
      <h2>What if the rain is different?</h2>
      <p>
        Three intensity scenarios at H+{s.hour} keep the prior rain, mobility choices and manual overrides
        fixed. The percentages scale the original rain input. They are illustrative stress tests with no
        probability attached. Scaling a zero forecast keeps it at zero. Use a manual storm to explore a missed
        event.
      </p>
      <div className="dTable">
        <table>
          <thead>
            <tr>
              {[
                'Rain scale',
                'First day',
                'Residents flagged',
                'Transfers',
                'Excluded segments',
                'Shelter gap',
                'Meal portions',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[75, 100, 150].map((scale) => {
              const v = scale === s.scale ? r : simulate({ ...s, scale })
              return (
                <tr key={scale} className={scale === s.scale ? 'dChosen' : ''}>
                  <td>
                    <button aria-pressed={scale === s.scale} onClick={() => update({ scale })}>
                      Try {scale}%
                    </button>
                  </td>
                  <td>{v.h.total} mm</td>
                  {[v.exposure, v.relocated, v.blocked, v.short, v.meals].map((k, i) => (
                    <td key={i}>{n(k)}</td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
export function Validation() {
  return (
    <div className="dSection">
      <h2>What the historical tests found</h2>
      <p>
        Screening missed many mapped cells. A location with no flag can still flood. Use this for exercises
        and field checks only.
      </p>
      <div className="dTable">
        <table>
          <thead>
            <tr>
              {[
                'Event',
                'Matched / mapped',
                'Missed',
                'Extra',
                'Land flagged',
                'Recall',
                'Precision¹',
                'Overlap²',
              ].map((t) => (
                <th key={t}>{t}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {results.space.map(({ candidate: c }, k) => (
              <tr key={k}>
                <td>{['2005 · development', '2015 · held out', '2024 · held out'][k]}</td>
                <td>
                  {c.matched} / {n(c.mapped)}
                </td>
                <td>{c.missed}</td>
                <td>{n(c.extra)}</td>
                <td>{c.landPercent}%</td>
                <td>{c.recall}%</td>
                <td>{c.precision}%</td>
                <td>{c.iou}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Recall is the share of the reference found. ¹ Precision is the share of flagged cells inside that map.
        ² Overlap divides shared cells by the union. Extra cells have unknown flood status. The 2024 reference
        has positive pixels and missing data only.
      </p>
      <div className="dTwin">
        <div>
          <h3>Rainfall · three-day totals</h3>
          {results.rain.map(({ year, labelDate: x }) => (
            <p key={year}>
              <b>
                {year} · {x.pair.blocks} blocks.
              </b>{' '}
              GFS mean absolute error {x.gfs.mae} mm. Two-model mean {x.pair.mae} mm. The mean found{' '}
              {x.pair.hits} of {x.pair.obs100} totals of at least 100 mm.
            </p>
          ))}
          <p>
            Sholinganallur gauge CHNZ15SRG11 against archived day-minus-one model output. We chose the mean on
            2024 before testing 2025. Observation cutoff uncertain. This does not measure tomorrow’s forecast
            accuracy.
          </p>
        </div>
        <div>
          <h3>Street checks · separate events</h3>
          <p>
            The second version of the screen missed two streets in November 2017. The frozen version missed
            three unverified reports in November 2025, including a masked water cell.
          </p>
          <p>
            The later Checks layer prioritises 700 land cells by residents, roads, terrain and rainfall. It
            found 0 of 2 municipal points in 2021 (one nearby) and 1 of 1 in 2023. Too few to establish
            performance.
          </p>
        </div>
      </div>
      <h3>One-day rainfall · separate July–September samples</h3>
      {results.daily.map(({ year, app: { mean: x, wetter: y } }) => (
        <p key={year}>
          <b>
            {year} · {x.n} days, {x.omitted} omitted.
          </b>{' '}
          Mean absolute error {x.mae} mm for the pair and {y.mae} mm for the wetter model. They missed{' '}
          {x.missed} and {y.missed} of {x.observed25} days at or above 25 mm, respectively, with {x.extra} and{' '}
          {y.extra} additional flags. This threshold tests the exercise only.
        </p>
      ))}
      <h3>Coverage and sources</h3>
      <p>
        3.9 × 3.76 km around Sholinganallur. Eight exercise areas use nearest anchors. The 64 × 62 grid is too
        coarse to estimate flood depth or count submerged homes. Population uses a fixed 2025 projection for
        every scenario. Past rain presets cover two days, while these tests compare peaks over longer periods.
        Timings, movement, resources and school decisions have no measured accuracy.
      </p>
      <p>
        Map © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · elevation
        via <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> · GHS-POP R2023A © EU,{' '}
        <a href="https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE">JRC</a>, resampled · rainfall
        via <a href="https://open-meteo.com/">Open-Meteo</a> and ERA5, Copernicus ·{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. See source bundle for full
        notices.
      </p>
      <p>
        References · <a href="https://chennaifloodmonitor.tn.gov.in/">Chennai flood monitor</a> via{' '}
        <a href="https://huggingface.co/datasets/CashlessConsumer/chennai-flood-history">archive</a> ·{' '}
        <a href="https://www.arcgis.com/home/item.html?id=7176558bd7cc4e5a947a770fba0fb6a3">
          2024 Sentinel-1 interpretation
        </a>{' '}
        · <a href="https://github.com/osm-in/flood-map">OSM India</a> ·{' '}
        <a href="https://github.com/reclaimchennai/chennai-monsoon-map">
          @reclaimchennai, from GCC and TNGIS data
        </a>
        .
      </p>
    </div>
  )
}
