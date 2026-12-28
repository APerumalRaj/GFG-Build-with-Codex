import { useMemo, useState } from 'react'
import { GitBranch, ChevronDown, MapPin } from 'lucide-react'
import { accessDifference, areas, assess, cellZones, fmt, run, type Assessment, type Setup } from './core'
import {
  networks,
  modeLabels,
  priority,
  sources,
  manning,
  type Network,
  type DrainMode,
  type DrainStats,
} from './drainage'
import type { Editor } from './controls'
import type { XY } from '../pilot/model'

const modes: DrainMode[] = ['survey', 'extended', 'legacy']
type Props = Editor & { r: Assessment }
export function DrainPanel({ s, edit, r }: Props) {
  const [show, toggle] = useState(false)
  const g = s.drainMode === 'legacy' ? null : networks[s.drainMode]
  return (
    <section aria-label="Drainage scenarios" className="fCard fDrain">
      <div className="fDrainTop">
        <label>
          <GitBranch /> Drain model
          <select
            aria-label="Drain model"
            value={s.drainMode}
            onChange={(e) => edit({ drainMode: e.target.value as DrainMode })}
          >
            {modes.map((m) => (
              <option key={m} value={m}>
                {modeLabels[m]}
              </option>
            ))}
          </select>
        </label>
        <div className="fDrainInfo">
          {g ? (
            <>
              <strong>
                {g.connected} of {g.links.length} reaches have a path to a marked outlet
              </strong>
              <span>
                {s.drainMode === 'extended' ? 'Includes 67 hypothetical links. ' : ''}
                {g.ends.length} unresolved ends · {fmt(r.t.discharge)} m³ through outlets · {fmt(r.t.boundary)} m³
                assumed background loss
              </span>
            </>
          ) : (
            <>
              <strong>Original grid transfers · daily replay model</strong>
              <span>V5 comparisons leave saved issues and scores unchanged.</span>
            </>
          )}
        </div>
        <button aria-expanded={show} onClick={() => toggle(!show)}>
          {show ? 'Close drainage comparison' : 'Compare drainage'}
          <ChevronDown />
        </button>
      </div>
      {show && <DrainComparison {...{ s, edit, r }} />}
    </section>
  )
}

function DrainComparison({ s, edit, r }: Props) {
  const alternatives = useMemo(
    () =>
      modes.map((m) => {
        const a = { ...s, drainMode: m }
        return { m, a, sim: m === s.drainMode ? null : run(a) }
      }),
    [s],
  )
  const noBackground = useMemo(() => {
    const a = { ...s, bypass: 0 }
    return s.bypass === 0 ? null : { a, sim: run(a) }
  }, [s])
  const rows = alternatives.map(({ m, a, sim }) => ({ m, result: sim ? assess(a, sim, r.t.t) : r }))
  const alt = noBackground ? assess(noBackground.a, noBackground.sim, r.t.t) : r
  const delta = accessDifference(rows[0].result, rows[1].result)
  return (
    <div className="fDrainCompare">
      <h3>Same storm at H+{r.t.t} · simulated shelter demand</h3>
      <div className="fModeGrid">
        {rows.map(({ m, result: a }) => (
          <article key={m} data-active={s.drainMode === m}>
            <h4>{modeLabels[m]}</h4>
            <b>{fmt(a.gap)}</b> unmatched requests
            <p>
              {fmt(a.exposed)} people in flagged cells
              <br />
              {fmt(a.blocked)} road segments excluded
              <br />
              {fmt(a.t.discharge)} m³ through outlets
            </p>
            <button disabled={s.drainMode === m} onClick={() => edit({ drainMode: m })}>
              {s.drainMode === m
                ? 'On map'
                : m === 'survey'
                  ? 'Use as drawn'
                  : m === 'extended'
                    ? 'Test inferred links'
                    : 'Use V4.1'}
            </button>
          </article>
        ))}
      </div>
      <div className="fRouteDiff">
        <b>{delta.onlyDrawn + delta.onlyInferred} segments change status between the two V5 maps</b>
        <p>
          {delta.both} excluded in both · {delta.onlyDrawn} only as drawn · {delta.onlyInferred} only with inferred
          links.
          {delta.roads.length > 0 &&
            ' Largest differences by road name include ' +
              delta.roads
                .slice(0, 3)
                .map((v) => v.name + ' (' + v.total + ')')
                .join(', ') +
              '.'}{' '}
          Verify access independently.
        </p>
      </div>
      <div className="fLine">
        <div>
          <b>Without background drainage · {fmt(alt.gap)} unmatched</b>
          <p>
            Current allowance {s.bypass} mm/h before restrictions. Check this assumption against local
            measurements.
          </p>
        </div>
        {s.bypass > 0 && <button onClick={() => edit({ bypass: 0 })}>Set background to zero</button>}
      </div>
      <p>
        V5 stores water in drains and returns it to the surface where the network ends. Missing links can
        concentrate water in the wrong cell. Only the first two scenarios isolate the effect of adding links.
        Differences do not measure forecast accuracy.
      </p>
    </div>
  )
}

// Find the shortest distance to any segment, including short links in one grid cell.
export function nearestReach(g: Network, [x, y]: XY) {
  let best = Infinity,
    id = 0
  g.links.forEach((l, i) => {
    for (let k = 1; k < l.path.length; k++) {
      const [a, b] = l.path[k - 1],
        [c, d] = l.path[k],
        u = c - a,
        v = d - b
      const f = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)))
      const distance = Math.hypot(x - a - f * u, y - b - f * v)
      if (distance < best) {
        best = distance
        id = i
      }
    }
  })
  return id
}
export function DrainInspector({
  g,
  d,
  s,
  index,
  pick,
}: {
  g: Network
  d: DrainStats
  s: Setup
  index: number
  pick: (i: number) => void
}) {
  const l = g.links[index]
  const high = priority(d)
  const maxEnd = high ? g.links.findIndex((l) => l.to === high[0]) : -1
  const next = g.outgoing[l.v]
  const endVolume = l.terminal ? d.ends[l.to] : 0
  return (
    <div className="fInspect">
      <div className="fLine">
        <h3>Drain inspection</h3>
        <select aria-label="Drain reach" value={index} onChange={(e) => pick(+e.target.value)}>
          {g.links.map((e, i) => (
            <option value={i} key={e.name}>
              {e.from} → {e.to}
            </option>
          ))}
        </select>
      </div>
      <p>
        <b>{sources[l.kind]}</b> · {l.length.toFixed(1)} m long · {l.width} × {l.depth} m · slope{' '}
        {(100 * l.slope).toFixed(3)}%
      </p>
      <div className="fReadings">
        <div>
          Full flow¹<b>{manning(l, l.depth, s.rough / 1000).toFixed(3)} m³/s</b>
        </div>
        <div>
          In storage<b>{d.contents[index].toFixed(1)} m³</b>
        </div>
        <div>
          Passed onward<b>{fmt(d.transported[index])} m³</b>
        </div>
      </div>
      <p>
        ¹ Rectangular channel estimate before restrictions. Recorded dimensions and connections need field checks.
      </p>
      <strong>
        {l.exit
          ? 'Ends at a marked outlet'
          : l.terminal
            ? 'Downstream link unknown'
            : l.connected
              ? 'Path to a marked outlet'
              : 'No mapped path to an outlet'}
      </strong>
      <p>
        {l.terminal
          ? fmt(endVolume) +
            ' m³ returned to the surface at ' +
            l.to +
            ' from all incoming links. Check where this drain continues.'
          : l.exit
            ? 'Confirm outlet level and tide before relying on discharge.'
            : 'Follow a downstream branch to check its destination.'}
      </p>
      <div className="fRow">
        {next.map((i) => (
          <button key={i} onClick={() => pick(i)}>
            Follow to {g.links[i].to}
          </button>
        ))}
      </div>
      {high && maxEnd >= 0 && (
        <div className="fInspectTop">
          <b>Largest simulated return · {areas[cellZones[g.links[maxEnd].b]].name}</b>
          <p>
            {high[0]} · {fmt(high[1])} m³ cumulative. Water can pass through more than once. A missing connection
            does not prove a blockage.
          </p>
          <button onClick={() => pick(maxEnd)}>
            <MapPin />
            Locate highest return
          </button>
        </div>
      )}
    </div>
  )
}
