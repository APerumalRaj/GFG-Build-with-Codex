import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { W, H, geo, coords } from '../pilot/model'
import { sources } from './drainage'
import { download } from './controls'
import { coverage, extra, networkReview, survey58, surveyTerms } from './audit58'

const roads = geo.roads
  .map(([, kind, , segments]) =>
    kind <= 2
      ? segments.map(([a, b]) => 'M' + geo.points[a].join(',') + 'L' + geo.points[b].join(',')).join('')
      : '',
  )
  .join('')
const line = (path: number[][]) => 'M' + path.map((x) => x.join(',')).join('L')
const water = geo.water.map((v) => 'M' + v.join(' ') + 'Z').join('')
const names = extra.map((l) => l.name)
type Graph = ReturnType<typeof survey58>
type Stop = Graph['endpoints'][number]
const end = (v: Stop) => v.trail.at(-1)!.path.at(-1)!
function Drawing({ g, stop, zoom }: { g: Graph; stop: Stop; zoom: boolean }) {
  const [cx, cy] = end(stop)
  const active = [...g.links.filter((l) => stop.upstream.has(l.name)), ...stop.trail]
  const locations = active.flatMap((l) => l.path)
  const xs = locations.map((p) => p[0]),
    ys = locations.map((p) => p[1])
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys),
    x1 = Math.max(...xs),
    y1 = Math.max(...ys)
  const sz = zoom ? Math.min(W, Math.max(540, (x1 - x0) * 1.45, (y1 - y0) * 1.45)) : W
  const x = zoom ? Math.max(-45, Math.min(W - sz + 45, (x0 + x1 - sz) / 2)) : 0
  const y = zoom ? Math.max(-45, Math.min(H - sz + 45, (y0 + y1 - sz) / 2)) : 0
  const r = sz / 47
  const labelX = cx > x + sz * 0.63 ? cx - r * 1.6 : cx + r * 1.6
  const alt = labelX < cx
  const labelY = cy < y + sz * 0.11 ? cy + r * 2 : cy - r * 1.4
  const title = stop.id + ' · ' + stop.upstream.size + ' unresolved upstream segments'
  return (
    <svg className="svMap" viewBox={[x, y, sz, sz].join(' ')} role="img" aria-label={title}>
      <title>{title}</title>
      <rect x={x} y={y} width={sz} height={sz} fill="#eef2ef" />
      <path d={water} fill="#bedbe6" />
      <path d={roads} stroke="#fff" strokeWidth={sz / 155} fill="none" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {g.links.map((l) => (
          <path
            key={l.name}
            d={line(l.path)}
            stroke={l.kind === 'survey' ? '#748b96' : '#7d528e'}
            strokeWidth={l.kind === 'survey' ? sz / 278 : sz / 193}
            strokeDasharray={l.kind === 'survey' ? undefined : r * 0.6 + ' ' + r * 0.45}
          />
        ))}
        {active.map((l, i) => (
          <path
            key={i}
            d={line(l.path)}
            stroke={l.kind === 'survey' ? '#006459' : '#763a8c'}
            strokeWidth={sz / 116}
            strokeDasharray={l.kind === 'survey' ? undefined : r * 0.9 + ' ' + r * 0.6}
          />
        ))}
      </g>
      {g.endpoints.map((e) => (
        <circle key={e.id} cx={end(e)[0]} cy={end(e)[1]} r={sz / 200} fill="#a65b20" />
      ))}
      <circle cx={cx} cy={cy} r={r} fill="#ba4811" stroke="#fff" strokeWidth={r * 0.25} />
      <text
        x={labelX}
        y={labelY}
        fill="#12364a"
        fontSize={r * 1.7}
        fontWeight="800"
        textAnchor={alt ? 'end' : 'start'}
        stroke="white"
        strokeWidth={r * 0.42}
        paintOrder="stroke"
      >
        {stop.id}
      </text>
    </svg>
  )
}
export function Survey58() {
  const [selected, set] = useState<string[]>([]),
    [stopId, pick] = useState(''),
    [link, choose] = useState(names[0]),
    [shortlist, keep] = useState<string[]>([]),
    [zoom, focus] = useState(false)
  const g = useMemo(() => survey58(selected), [selected])
  const stop = g.endpoints.find((e) => e.id === stopId) ?? g.endpoints[0]
  const saved = g.endpoints.filter((e) => shortlist.includes(e.id))
  const chosen = shortlist.includes(stop.id),
    on = selected.includes(link)
  const ref = surveyTerms.checks.find((c) => c.name === link)!
  const l = extra.find((v) => v.name === link)!
  function apply(s: string[]) {
    set(s)
    pick('')
    keep([])
  }
  const combined = coverage(saved).size
  return (
    <>
      <section className="fCard">
        <div className="fCap">Velachery · Survey planning</div>
        <h2>Where does the drawing stop?</h2>
        <p>
          Only {surveyTerms.documented} of {surveyTerms.total} eligible drawn segments trace to a marked outlet.
          With all {names.length} assumed links, the count stays at {surveyTerms.hypothetical}. A line ending on
          the drawing may still have a connection on the ground.
        </p>
        <div className="acChoices">
          <button aria-pressed={!selected.length} onClick={() => apply([])}>
            Drawing only
          </button>
          <button aria-pressed={selected.length === names.length} onClick={() => apply(names)}>
            All assumptions
          </button>
          <button aria-pressed={zoom} onClick={() => focus(!zoom)}>
            {zoom ? 'Show full area' : 'Zoom to endpoint'}
          </button>
        </div>
        <div className="stStats" aria-live="polite">
          {[
            ['Drawn with path', g.connected + ' / ' + g.drawn.length],
            ['Unresolved', g.holds.length],
            ['Endpoints', g.endpoints.length],
            ['Assumptions', selected.length],
          ].map(([k, v]) => (
            <div key={k}>
              <span>{k}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="svSplit">
          <div>
            <Drawing g={g} stop={stop} zoom={zoom} />
            <div className="svLegend">
              <span>Upstream</span>
              <span>Assumed</span>
              <span>Endpoint</span>
            </div>
            <p>
              North up · GCC-derived drains and OpenStreetMap context. A marker locates a drawing endpoint. Verify
              its placement on site.
            </p>
          </div>
          <div>
            <div className="stFields svSingle">
              <label>
                Unresolved endpoint
                <select value={stop.id} onChange={(e) => pick(e.target.value)}>
                  {g.endpoints.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} · {s.upstream.size} upstream
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <h3>{stop.id}</h3>
            <p>
              {coords(end(stop) as [number, number])} · {stop.upstream.size} distinct unresolved drawn segments
              lead here under these assumptions. Ranked by count, with ties in ID order.
            </p>
            <div className="svPath">
              <b>One chain ending here</b>
              {stop.trail.map((l) => (
                <div key={l.name}>
                  {l.name.replace('->', ' → ')} {l.kind !== 'survey' && <strong> · assumed</strong>}
                </div>
              ))}
            </div>
            <div className="acChoices">
              <button
                className="fPrimary"
                onClick={() => keep(chosen ? shortlist.filter((v) => v !== stop.id) : [...shortlist, stop.id])}
              >
                {chosen ? 'Remove endpoint' : 'Add endpoint'}
              </button>
              <button onClick={() => keep(g.endpoints.slice(0, 3).map((e) => e.id))}>Select first three</button>
            </div>
          </div>
        </div>
        <div className="tmHold" role="status">
          <strong>
            {saved.length} selected · {combined} distinct upstream segments
          </strong>
          {saved.length ? saved.map((e) => e.id).join(', ') + '.' : 'Select stops for a survey worksheet.'} Overlap
          counts once. The list resets when assumptions change. This ranking cannot establish flood risk or
          capacity.
        </div>
        <button disabled={!saved.length} onClick={() => download('V5.8-survey.txt', networkReview(g, saved))}>
          <Download />
          Save survey worksheet
        </button>
      </section>
      <section className="fCard">
        <h2>Inspect a proposed connection</h2>
        <div className="stFields svSingle">
          <label>
            Assumed link
            <select value={link} onChange={(e) => choose(e.target.value)}>
              {extra.map((e) => (
                <option key={e.name} value={e.name}>
                  {e.name.replace('->', ' → ')}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {sources[l.kind]} · {l.length.toFixed(1)} m. Added alone, this gives {ref.alone} more drawn segments a
          path. Removing it from the full set loses {ref.dependent} drawn paths.
        </p>
        <div className="fLine">
          <button onClick={() => apply(on ? selected.filter((v) => v !== link) : [...selected, link])}>
            {on ? 'Remove assumption' : 'Test this link'}
          </button>
          <b>
            {selected.length
              ? g.assumed + ' of ' + selected.length + ' assumed links have a path.'
              : 'No assumptions selected.'}
          </b>
        </div>
        <p>
          Before accepting a connection, verify the two ends, invert levels, obstruction and discharge at the same
          time. This overlay leaves water movement and routing unchanged.
        </p>
      </section>
    </>
  )
}
