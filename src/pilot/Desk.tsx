import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, ChevronRight, MapPin, Check } from 'lucide-react'
import {
  areas,
  buildings,
  coords,
  grid,
  height,
  historic,
  levels,
  nearest,
  points,
  roads,
  siteNames,
  sum,
  zoneFor,
  type Scenario,
  centre,
} from './model'
import { edges, minutes, nearEdge, roadName, roadPoint, type Run } from './analysis'
import { alternatives } from './brief'
import type { Pick, Layer } from './MapPanel'
export type Tab = 'Areas' | 'Roads' | 'Centres'
export type Update = (patch: Partial<Scenario>) => void
export const fmt = (v: number) => v.toLocaleString('en-IN')
const toggle = (a: number[], i: number) => (a.includes(i) ? a.filter((x) => x !== i) : [...a, i])
export const change = (a: number[], i: number, n: number) => a.map((v, k) => (k === i ? n : v))
export function NumberField({
  name,
  value,
  set,
  min = 0,
  max = 9999,
}: {
  name: string
  value: number
  set: (v: number) => void
  min?: number
  max?: number
}) {
  const [temp, draft] = useState<string | null>(null)
  const bad = temp !== null && (!/^\d{1,5}$/.test(temp) || +temp < min || +temp > max)
  return (
    <span className="numberField">
      <input
        type="text"
        inputMode="numeric"
        value={temp ?? value}
        aria-label={name}
        aria-invalid={bad}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const t = e.target.value
          draft(t)
          if (/^\d{1,5}$/.test(t) && +t >= min && +t <= max) set(+t)
        }}
        onBlur={() => draft(null)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
      {bad && (
        <small role="alert">
          {min}–{max} only
        </small>
      )}
    </span>
  )
}
type Props = {
  s: Scenario
  r: Run
  tab: Tab
  setTab: (t: Tab) => void
  pick: Pick | null
  onPick: (p: Pick | null) => void
  update: Update
  layer: Layer
}
export function Desk({ s, r, tab, setTab, pick, onPick, update, layer }: Props) {
  const [query, filter] = useState(''),
    [list, setList] = useState('Priority'),
    [site, selectSite] = useState(0)
  const changes = useMemo(() => (tab === 'Centres' && !pick ? alternatives(s, r) : []), [tab, pick, s, r])
  const areaId = pick?.tag === 'area' ? pick.id : null
  const group = areaId != null ? r.groups[areaId] : null
  const siteId = pick?.tag === 'site' ? pick.id : null
  const cell = pick?.tag === 'cell' ? pick.id : null
  const p = cell !== null ? pick?.point || centre(cell) : null
  const closest = p ? nearEdge(p) : null
  const roadId = pick?.tag === 'road' ? pick.id : closest ? edges[closest.id].road : null
  const road = roadId != null ? r.roadOrder.find((x) => x.i === roadId) : null
  const count = cell === null ? [] : buildings.filter((b) => b[1].includes(cell))
  const visibleRoads = r.roadOrder.filter((x) => {
    const match = (roadName(x.i) + ' #' + (x.i + 1)).toLowerCase().includes(query.trim().toLowerCase())
    return (
      match &&
      (list === 'Manual'
        ? s.closed.includes(x.i) || s.slow.includes(x.i)
        : list === 'Excluded'
          ? x.blocked > 0
          : true)
    )
  })
  const name =
    group?.name ??
    (siteId !== null ? siteNames[siteId] : cell !== null ? 'Map inspection' : road ? roadName(road.i) : '')
  return (
    <aside className="desk" aria-label="Response plan">
      <div className="deskHead">
        <h2>Response plan</h2>
        <span className="softBadge">Exercise</span>
      </div>
      <div className="deskTabs">
        {(['Areas', 'Roads', 'Centres'] as Tab[]).map((t) => (
          <button aria-pressed={t === tab} key={t} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      {!pick && tab === 'Areas' && (
        <>
          <p className="deskIntro">
            Ranked by unassigned people, then buildings in high or critical cells. Select an area for details.
          </p>
          <div className="deskCols">
            <span>Area · flagged buildings</span>
            <span>Unassigned</span>
          </div>
          <div className="scrollList">
            {r.priority.map((g) => (
              <button key={g.i} className="listRow" onClick={() => onPick({ tag: 'area', id: g.i })}>
                <span className={'priorityDot ' + (g.unmet ? 'urgent' : '')}>
                  <MapPin />
                </span>
                <span className="stretch">
                  <b>{g.name}</b>
                  <small>
                    {fmt(g.atRisk)} of {fmt(g.all)} footprints
                  </small>
                </span>
                <span className={'unmet ' + (g.unmet ? 'urgent' : '')}>
                  {g.unmet ? (
                    fmt(g.unmet)
                  ) : (
                    <>
                      <Check /> 0
                    </>
                  )}
                </span>
                <ChevronRight />
              </button>
            ))}
          </div>
        </>
      )}
      {!pick && tab === 'Centres' && (
        <>
          <p className="deskIntro">
            Hypothetical sites only. Select a centre to change its capacity or status. Select a map point to
            relocate it.
          </p>
          <div className="scrollList">
            {siteNames.map((name, j) => (
              <button key={j} className="listRow" onClick={() => onPick({ tag: 'site', id: j })}>
                <span className="letter">{'ABCD'[j]}</span>
                <span className="stretch">
                  <b>{name}</b>
                  <small>
                    {r.siteState[j]} · {r.plan.used[j]} of {r.available[j]} used
                  </small>
                  <i className="track">
                    <i
                      style={{ width: (r.available[j] ? (100 * r.plan.used[j]) / r.available[j] : 0) + '%' }}
                    />
                  </i>
                </span>
                <ChevronRight />
              </button>
            ))}
            <div className="changeList">
              <h3>Try one change</h3>
              <p>People additionally assigned vs the current plan. Gains cannot be combined.</p>
              {changes.length ? (
                changes.map((op) => (
                  <div className="lineItem" key={op.name}>
                    <span>
                      {op.name}
                      {op.worse.length > 0 && <small>Fewer in {op.worse.join(', ')}</small>}
                    </span>
                    <b>+{op.gain}</b>
                  </div>
                ))
              ) : (
                <p>No eligible site changes.</p>
              )}
            </div>
          </div>
        </>
      )}
      {!pick && tab === 'Roads' && (
        <>
          <p className="deskIntro">
            Peak planned vehicle trips on a segment indicate possible pressure. Live traffic is unknown.
          </p>
          <div className="roadFilter">
            <input
              aria-label="Search streets"
              placeholder="Street or #ID"
              value={query}
              onChange={(e) => filter(e.target.value)}
            />
            <select value={list} aria-label="Street filter" onChange={(e) => setList(e.target.value)}>
              <option>Priority</option>
              <option>Excluded</option>
              <option>Manual</option>
            </select>
          </div>
          <div className="scrollList">
            {visibleRoads.slice(0, 70).map((x) => (
              <button
                key={x.i}
                className="listRow"
                onClick={() => onPick({ tag: 'road', id: x.i, point: roadPoint(x.i) })}
              >
                <span className="stretch">
                  <b>{roadName(x.i)}</b>
                  <small>
                    #{x.i + 1} · {x.blocked}/{x.total} segments excluded
                    {s.slow.includes(x.i) ? ' · 2× delay' : ''}
                  </small>
                </span>
                <span className="journeys">{x.trips} trips</span>
                <ChevronRight />
              </button>
            ))}
            <p className="deskIntro">
              {visibleRoads.length > 70
                ? 'First 70 of ' +
                  visibleRoads.length +
                  ' groups. Narrow the search or select a street on the Routes layer.'
                : visibleRoads.length + ' groups found.'}
            </p>
          </div>
        </>
      )}
      {pick && (
        <div className="scrollList inspection" key={pick.tag + pick.id}>
          <button className="back" onClick={() => onPick(null)}>
            <ArrowLeft /> All {tab.toLowerCase()}
          </button>
          <h3>{name}</h3>
          {group && (
            <>
              <p>
                {group.atRisk} of {group.all} mapped footprints intersect high or critical cells.{' '}
                {group.residential} have residential tags. Group boundaries use nearest neighbourhood anchors.
              </p>
              <div className="lineItem">
                <span>People requesting places</span>
                <NumberField
                  name={group.name + ' requests'}
                  value={s.demand[group.i]}
                  set={(n) => update({ demand: change(s.demand, group.i, n) })}
                />
              </div>
              <p className={'flagNote ' + (group.unmet ? 'hot' : '')}>
                {group.unmet} unassigned · {group.reason}
              </p>
              <h4>Centre options</h4>
              {siteNames.map((name, j) => {
                const t = r.trips[group.i][j],
                  base = r.baseline[group.i][j]
                return (
                  <button key={j} className="listRow slim" onClick={() => onPick({ tag: 'site', id: j })}>
                    <span className="stretch">
                      <b>
                        {name} · {r.plan.assigned[group.i][j]} assigned
                      </b>
                      <small>
                        Dry {minutes(base.sec)} → {minutes(t.sec)}{' '}
                        {!r.available[j]
                          ? '· unavailable'
                          : t.sec > s.limit * 60 && isFinite(t.sec)
                            ? '· over limit'
                            : ''}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                )
              })}
              <p>
                Street anchor {coords(points[group.node])}. Verify pickup access and assistance needs before
                planning any movement.
              </p>
              <button
                className="miniButton"
                onClick={() =>
                  onPick({ tag: 'cell', id: grid(points[group.node]), point: points[group.node] })
                }
              >
                Inspect pickup cell <ArrowRight />
              </button>
            </>
          )}
          {siteId !== null && (
            <>
              <p>
                Practice point · {coords(points[s.sites[siteId]])}. Verify access and usable space separately.
              </p>
              <div className="lineItem">
                <span>Nominal places</span>
                <NumberField
                  name={name + ' capacity'}
                  value={s.capacity[siteId]}
                  set={(n) => update({ capacity: change(s.capacity, siteId, n) })}
                />
              </div>
              <p className={'flagNote ' + (r.available[siteId] ? '' : 'hot')}>
                {r.siteState[siteId]} · {r.plan.used[siteId]} assigned
              </p>
              <button
                className="miniButton"
                onClick={() => update({ active: s.active.map((v, i) => (i === siteId ? !v : v)) })}
              >
                {s.active[siteId] ? 'Close centre' : 'Reopen centre'}
              </button>
              <h4>Assigned groups</h4>
              {areas.map(
                (a, i) =>
                  r.plan.assigned[i][siteId] > 0 && (
                    <div key={i} className="lineItem">
                      <span>{a.name}</span>
                      <b>{r.plan.assigned[i][siteId]}</b>
                    </div>
                  ),
              )}
              {!r.plan.used[siteId] && <p>No current assignments.</p>}
              <p>
                {r.plan.used[siteId] * s.water} L supply allowance for assigned people. Select a map point to
                move a practice centre.
              </p>
            </>
          )}
          {cell !== null && p && (
            <>
              <p>
                {areas[zoneFor(centre(cell))].name} · {coords(p)}
                <br />
                Cell {cell + 1} · about 60 × 60 m
              </p>
              <p className={'flagNote ' + (r.flood.levels[cell] >= 2 ? 'hot' : '')}>
                {levels[r.flood.levels[cell]]} exposure ·{' '}
                {s.exclusions.includes(cell) ? 'Excluded manually' : 'Screening only'}
              </p>
              <div className="lineItem">
                <span>Terrain proxy</span>
                <b>{height[cell].toFixed(1)} m</b>
              </div>
              <div className="lineItem">
                <span>2015 report near cell centre</span>
                <b>{historic.near[cell] ? 'Yes' : 'Unknown'}</b>
              </div>
              {s.avoidHistory && historic.near[cell] === 1 && (
                <p>Report buffer excludes this cell from the exercise.</p>
              )}
              <div className="lineItem">
                <span>Overlapping buildings</span>
                <b>{count.length}</b>
              </div>
              <div className="lineItem">
                <span>Residential tags</span>
                <b>{sum(count.map((b) => b[0]))}</b>
              </div>
              <p>Actual water depth and occupancy unknown. Field verification required.</p>
              <button
                className="miniButton"
                onClick={() => update({ exclusions: toggle(s.exclusions, cell) })}
              >
                {s.exclusions.includes(cell) ? 'Remove cell exclusion' : 'Exclude cell from routes'}
              </button>
              <h4>Move a practice centre</h4>
              <p>
                Snaps to street node at {coords(points[nearest(p)])}. Verify the location before using the
                exercise.
              </p>
              <div className="roadFilter">
                <select
                  aria-label="Centre to move"
                  value={site}
                  onChange={(e) => selectSite(+e.target.value)}
                >
                  {siteNames.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
                <button
                  className="miniButton"
                  disabled={s.sites.includes(nearest(p))}
                  onClick={() => {
                    update({ sites: change(s.sites, site, nearest(p)) })
                    onPick({ tag: 'site', id: site })
                  }}
                >
                  Move here
                </button>
              </div>
              {s.sites.includes(nearest(p)) && <p>A centre is already at this node.</p>}
            </>
          )}
          {road && (
            <>
              {cell !== null && <h4>Nearest road · {Math.round(closest!.metres)} m away</h4>}
              <p>
                {roadName(road.i)} · #{road.i + 1} · {roads[road.i][2] ? 'One-way' : 'Two-way'}
                <br />
                {road.blocked} of {road.total} segments excluded. Peak {road.trips} planned trips per segment.
              </p>
              <div className="groupButtons">
                <button className="miniButton" onClick={() => update({ closed: toggle(s.closed, road.i) })}>
                  {s.closed.includes(road.i) ? 'Remove road closure' : 'Close road group'}
                </button>
                <button className="miniButton" onClick={() => update({ slow: toggle(s.slow, road.i) })}>
                  {s.slow.includes(road.i) ? 'Remove delay' : 'Add 2× delay'}
                </button>
              </div>
              <p>
                Changes apply to this map way only. Critical cells and remaining exclusions still apply after
                a manual closure is removed.
              </p>
            </>
          )}
          {layer === '2015 reports' && (
            <p>Violet lines are historical evidence. Switch layers to restore route overlays.</p>
          )}
        </div>
      )}
    </aside>
  )
}
