import { useEffect, useRef, useState } from 'react'
import { CloudRain, Download, Waypoints, ClipboardCheck, ArrowRight } from 'lucide-react'
import {
  batch56,
  compare56,
  report56,
  trace56,
  links56,
  labels56,
  rain,
  timings,
  contrast56,
  type Clock56,
} from './local56'
import { areas, fmt, type Setup, cellZones } from './core'
import type { Log } from './learn'
import { download } from './controls'
import './local56.css'

function Stats({ items }: { items: [string, string | number][] }) {
  return (
    <div className="stStats leStats" aria-live="polite">
      {items.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <b>{value}</b>
        </div>
      ))}
    </div>
  )
}
function Rain() {
  const [block, period] = useState(-1),
    [site, station] = useState(-1),
    [clock, timing] = useState<Clock56>('morning')
  const group = compare56(clock, block, site)
  const ref = group.scores[0],
    local = group.scores[3],
    blend = group.scores[4]
  const p = rain.points[site]
  const maxMAE = Math.max(...group.scores.map((s) => s.mae), 0.001)
  const coordinate = (point: number[]) => point.map((x) => x.toFixed(3) + '°').join(', ')
  const hit = (n: number) => (ref.wet ? n + ' / ' + ref.wet : '—')
  return (
    <>
      <section className="fCard leRain">
        <div className="fLine">
          <h2>Which forecast caught the rain?</h2>
          <button onClick={() => download('V5.6-local.txt', report56())}>
            <Download />
            Export rain study
          </button>
        </div>
        <p>
          Each case is one gauge on one day. We count a detection when both forecast and reading reach 25 mm. This
          research threshold does not trigger a warning.
        </p>
        <div className="stFields">
          <label>
            Study dates
            <select value={block} onChange={(e) => period(+e.target.value)}>
              {labels56.map((label, i) => (
                <option key={label} value={i - 1}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Gauge
            <select value={site} onChange={(e) => station(+e.target.value)}>
              <option value={-1}>All eight gauges</option>
              {rain.points.map((r, i) => (
                <option key={r.code} value={i}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reporting window
            <select value={clock} onChange={(e) => timing(e.target.value as Clock56)}>
              <option value="morning">Morning · 24 h offset</option>
              <option value="alternate">Same date · 48 h offset</option>
            </select>
          </label>
        </div>
        <Stats
          items={[
            ['Local 9 km hits', hit(local.hits)],
            ['Regional hits', hit(ref.hits)],
            ['Adaptive hits', hit(blend.hits)],
            ['Dates ≥25 mm', group.dates],
          ]}
        />
        <p>
          {ref.n} of {group.possible} matched · {timings[clock]} · {group.updated} cases with earlier errors for
          learning.
        </p>
        <div className="leLegend">
          <b>Mean absolute error in mm</b>
          <span>Shorter bars mean less error</span>
        </div>
        {group.scores.map((v, i) => (
          <div className={'leRow leMethod' + i} key={v.name}>
            <strong>{v.name}</strong>
            <div className="leMeter">
              <span aria-hidden="true">
                <i style={{ width: (100 * v.mae) / maxMAE + '%' }} />
              </span>
              <b>{v.mae.toFixed(2)}</b>
            </div>
            <div className="leCounts">
              <span>
                Hits <b>{v.hits}</b>
              </span>
              <span>
                Misses <b>{v.miss}</b>
              </span>
              <span>
                False alarms <b>{v.false}</b>
              </span>
            </div>
          </div>
        ))}
        <div className="acNote">
          <strong>No model promoted.</strong>{' '}
          {ref.wet === 0 ? 'No readings reached 25 mm in this selection. Detection rates are unavailable. ' : ''}
          Across the two 2025 periods, local 9 km detected 23 of 64 cases in the morning comparison and 6 of 64 in
          the alternate one. The gauge time is uncertain and the alternate feed has a longer lead. Neither test
          establishes street flooding.
        </div>
      </section>
      <details className="fCard leMore">
        <summary>Missed extremes, uncertainty and grid locations</summary>
        <p>
          {p
            ? p.name +
              ' · gauge ' +
              coordinate(p.gauge) +
              ' · fine grid ' +
              coordinate(p.fine) +
              ' · coarse grid ' +
              coordinate(p.coarse)
            : 'Eight gauges share seven fine and three coarse forecast grid points. Multiple stations may observe the same storm.'}
        </p>
        <p>
          Wet error uses readings ≥25 mm. A severe miss means at least 65 mm observed and less than 25 mm forecast.
          A dash means there were no eligible cases.
        </p>
        {group.scores.map((v) => (
          <p key={v.name}>
            <b>{v.name}</b> · wet error {v.wetMAE === null ? '—' : v.wetMAE.toFixed(2) + ' mm'} · mean bias{' '}
            {v.bias.toFixed(2)} mm · severe misses {v.severe ? v.severeMiss + ' / ' + v.severe : '—'} · precision{' '}
            {v.precision} · recall {v.recall}
          </p>
        ))}
        <h3>All gauges · 95% paired intervals</h3>
        <p>
          Whole weeks were resampled together 4,000 times. A range spanning zero leaves the direction uncertain.
          These exploratory ranges always use all eight gauges.
        </p>
        {rain[clock]
          .filter((_, i) => (block === -1 ? i < 2 : i === block))
          .map((b) => (
            <div key={b.block}>
              <b>
                Period {b.block} · {b.ci.blocks} time blocks · adaptive screen {b.passed ? 'passed' : 'failed'}
              </b>
              {b.ci.bounds.map(([lo, hi], i) => (
                <p key={i}>
                  {contrast56[i]} · {lo.toFixed(2)} to {hi.toFixed(2)} mm
                </p>
              ))}
            </div>
          ))}
        <p>
          Regional is the GFS and coarse IFS mean at Velachery. The blend updates separately by gauge using errors
          two to 29 days old. The hours come from stitched forecast archives. Actual issuance and gauge reporting
          times are unknown.
        </p>
        <p>
          Open-Meteo Previous Runs · ECMWF IFS and GFS · Tamil Nadu DSS via UngalSoththu · adapted for this study.
          See source notice in the release.
        </p>
      </details>
    </>
  )
}
function Paths({ setup }: { setup: Setup }) {
  const [name, pick] = useState('W178_F5->W178_F2'),
    [limit, setLimit] = useState(setup.outfall)
  const { rows, limit: cap } = trace56(name, { ...setup, outfall: limit })
  const first = rows[0],
    last = rows.at(-1)!
  const rated = (v: number | null) => (v === null ? 'Unknown' : fmt(v) + ' L/s')
  const level = (v: number | null) => (v === null ? 'Unknown' : v.toFixed(3) + ' m')
  return (
    <section className="fCard lePath">
      <div className="fCap">Velachery · GCC drawings</div>
      <h2>Follow the water to a marked outlet</h2>
      <p>
        Of 316 intersecting reaches, 188 meet the geometry and direction rules. Only three have a documented path
        to a marked outlet. A missing path does not prove a blockage.
      </p>
      <div className="lePick stFields">
        <label>
          Starting reach
          <select value={name} onChange={(e) => pick(e.target.value)}>
            {['Path documented', 'Path unresolved'].map((label, i) => (
              <optgroup key={label} label={label}>
                {links56
                  .filter((l) => l.connected === !i)
                  .map((l) => (
                    <option key={l.name} value={l.name}>
                      {l.from} → {l.to}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="stSlider">
          <label>
            Outlet availability <b>{limit}%</b>
            <input
              aria-label="Outlet availability"
              type="range"
              value={limit}
              min="0"
              max="100"
              step="1"
              onChange={(e) => setLimit(+e.target.value)}
            />
          </label>
        </div>
      </div>
      <div className="leRoute">
        <div>
          <div className="fCap">Path limit · exercise only</div>
          <strong>{rated(cap)}</strong>
        </div>
        <div className="leChain">
          <b>{first.link.from}</b>
          {rows.map((r) => (
            <span key={r.link.name}>
              <ArrowRight />
              {r.link.to}
            </span>
          ))}
          {cap === null && <span> · Unresolved</span>}
        </div>
      </div>
      <p>
        As drawn only · roughness {(setup.rough / 1000).toFixed(3)} · {setup.block}% loss at sources in{' '}
        {areas[setup.focus].name}. The slider changes this inspection only. No changes to the drill.
      </p>
      {rows.map(({ link, start, end, branches, rating, available, local }, i) => (
        <div className="leSection" key={link.name}>
          <div className="fLine">
            <h3>
              {i + 1}. {link.from} → {link.to}
            </h3>
            <b className="acTag">
              {cap === available ? 'Limiting section' : link.exit ? 'Marked outlet' : 'Survey section'}
            </b>
          </div>
          <p>
            {areas[cellZones[link.a]].name} · {link.length.toFixed(1)} m long · {link.width} m wide × {link.depth}{' '}
            m deep · {(link.slope * 100).toFixed(3)}% grade
          </p>
          <div className="leLevels">
            <div>
              Road edge
              <b>
                {level(start.road)} → {level(end.road)}
              </b>
            </div>
            <div>
              Drain bed
              <b>
                {level(start.bed)} → {level(end.bed)}
              </b>
            </div>
            <div>
              Full section → adjusted
              <b>
                {rated(rating)} → {rated(available)}
              </b>
            </div>
          </div>
          <p>
            {branches > 1
              ? branches + ' branches at the start. This trace follows only the selected branch. '
              : ''}
            {local ? 'Local loss applied. ' : ''}
            {link.exit ? 'Outlet factor applied. ' : ''}
            {!start.identified || !end.identified
              ? 'Recheck placement. At least one endpoint lacks a confident ID match.'
              : 'Both endpoint IDs matched the drawing.'}
          </p>
        </div>
      ))}
      <div className="acNote">
        <b>
          {cap === null
            ? 'Verify the continuation after ' + last.link.to + '.'
            : 'Confirm the outlet at ' + last.link.to + '.'}
        </b>{' '}
        Check current obstruction, discharge and downstream water level on site. Road edge and bed are elevations
        above mean sea level. The limit uses the smallest adjusted full-section Manning estimate along one path.
        Actual flow, backwater and the share taken by each branch remain unknown.
      </div>
      <p>Greater Chennai Corporation drawings via Reclaim Chennai · as-drawn data processed for this exercise.</p>
    </section>
  )
}

function Streets({ book }: { book: Log | null }) {
  const [ok, confirm] = useState(false),
    [message, status] = useState(''),
    [data, show] = useState<ReturnType<typeof batch56> | null>(null)
  const rev = useRef(0)
  const reset = () => {
    rev.current++
    show(null)
    status('')
  }
  useEffect(() => {
    reset()
    confirm(false)
    return () => {
      rev.current++
    }
  }, [book])
  async function open(files: File[]) {
    reset()
    if (!ok || !book || !files.length) return
    const key = rev.current
    try {
      if (files.length > 31 || files.some((f) => f.size > 65536))
        throw Error('Use up to 31 daily CSV files of 64 KB each.')
      status('Checking the original forecasts…')
      const texts = await Promise.all(
        files.map((f) =>
          f.text().catch(() => {
            throw Error('Could not read a sheet.')
          }),
        ),
      )
      if (key !== rev.current) return
      show(batch56(texts, book, Date.now(), ok))
      status('')
    } catch (e) {
      if (key === rev.current) status(e instanceof Error ? e.message : 'Review failed. Check the sheets.')
    }
  }
  const m = rain.municipal
  return (
    <>
      <section className="fCard leStreet">
        <div className="fCap">Private · read only</div>
        <h2>Check past forecasts against street reports</h2>
        <p>
          Match the original forecasts in Forecast log to up to 31 completed IST days. Use a separate report from
          Street reports for each date, with the original issue time. Keep the same marker at every visit to a
          checkpoint.
        </p>
        <p>
          Record a measured positive depth for wet, or a full day of evidence with a measured zero for dry. An
          isolated zero, a rainfall estimate or an official decision cannot establish the outcome.
        </p>
        {!book?.issues.length ? (
          <div className="acNote" role="status">
            {book ? 'No saved forecasts in this book.' : 'Forecast book unavailable.'} Review needs a dated
            forecast and a later confirmed result with its own evidence reference. No score is available.
          </div>
        ) : (
          <>
            <label className="stCheck">
              <input
                type="checkbox"
                checked={ok}
                onChange={(e) => {
                  reset()
                  confirm(e.target.checked)
                }}
              />
              I checked that each report has a separate source from the book result and covers the same location
              and day.
            </label>
            <label className="stUpload">
              Review daily CSV files
              <input
                type="file"
                multiple
                accept=".csv,text/csv"
                disabled={!ok}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? [])
                  e.target.value = ''
                  void open(files)
                }}
              />
            </label>
            <div role="status">{message}</div>
            {data && (
              <div className="leOutcome">
                <Stats
                  items={[
                    ['Matched reports', data.base.n],
                    ['Dates', data.days],
                    ['With prior learning', data.updated],
                    ['Held', data.held.reduce((a, b) => a + b[1], 0)],
                  ]}
                />
                {data.base.n > 0 ? (
                  <>
                    {(
                      [
                        ['Fixed baseline', data.base],
                        ['As issued', data.issued],
                      ] as const
                    ).map(([name, r]) => (
                      <div className="leSection" key={name}>
                        <b>
                          {name} · Brier {r.brier!.toFixed(5)}
                        </b>
                        <p>
                          {r.hit} hits · {r.miss} misses · {r.false} false alarms · {r.tn} correct dry
                        </p>
                      </div>
                    ))}
                    <p>
                      Lower Brier means lower squared probability error. Counts use 50%.{' '}
                      {data.updated === 0
                        ? 'No matched forecast had a prior checkpoint result to learn from. '
                        : ''}
                      Only corroborated reports enter this comparison. The results may be biased toward places that
                      were checked.
                    </p>
                  </>
                ) : (
                  <p>No corroborated outcomes. Scores unavailable.</p>
                )}
                {data.held.map(([reason, count]) => (
                  <p key={reason}>
                    {reason} · {count}
                  </p>
                ))}
                <p>Blank rows skipped · {data.skipped}</p>
                <button
                  onClick={() => {
                    reset()
                    confirm(false)
                  }}
                >
                  Clear review
                </button>
              </div>
            )}
          </>
        )}
        <p>
          Only the owner can attest to the sources. Reference checks cannot prove authenticity. Reports stay in
          this tab during review. The app saves no uploads and leaves the book unchanged.
        </p>
      </section>
      <section className="fCard">
        <div className="fCap">GCC disaster management plans · 2024 and 2026</div>
        <h2>What the municipal records establish</h2>
        <p>
          Across {m.older} earlier entries, {m.withDepth} list maximum depths in wards {m.wards.join(' and ')}.
          Values range from 2 to 4 feet. These records lack the dated, co-located outcomes needed to score
          Velachery.
        </p>
        <p>
          The later inventory has {m.later} entries. The {m.zone13} rows in Zone 13 and {m.zone15} in Zone 15 on
          the two pages reviewed describe pumps and disposal points without depths. Pump power alone cannot
          establish water flow.
        </p>
        <p>Source · Greater Chennai Corporation via Reclaim Chennai, 2024 p. 239 and 2026 pp. 708 and 782.</p>
      </section>
    </>
  )
}
const views = [
  ['Rain comparison', CloudRain],
  ['Outlet paths', Waypoints],
  ['Street outcomes', ClipboardCheck],
] as const
export function LocalEvidence({ setup, book }: { setup: Setup; book: Log | null }) {
  const [current, set] = useState(0)
  return (
    <>
      <div className="fLine leNav">
        <div className="fCap">V5.6 · Research only</div>
        <div className="acChoices" role="group" aria-label="Local evidence tools">
          {views.map(([name, Icon], i) => (
            <button key={name} aria-pressed={i === current} onClick={() => set(i)}>
              <Icon />
              {name}
            </button>
          ))}
        </div>
      </div>
      {current === 0 ? <Rain /> : current === 1 ? <Paths setup={setup} /> : <Streets book={book} />}
    </>
  )
}
