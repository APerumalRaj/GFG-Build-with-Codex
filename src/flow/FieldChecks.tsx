import { useEffect, useMemo, useState, useRef } from 'react'
import { Pilot58 } from './Pilot58'
import { Timed } from './Timed'
import { LocalEvidence } from './LocalEvidence'
import { Rapid } from './Rapid'
import { NextDay } from './NextDay'
import {
  Download,
  Activity,
  ClipboardCheck,
  Waves,
  ChartSpline,
  TrendingUp,
  MapPinned,
  Timer,
  ClipboardList,
} from 'lucide-react'
import { accessDifference, areas, fmt, type Assessment, type Setup } from './core'
import { coords, points, W, H, geo } from '../pilot/model'
import { edges } from '../pilot/analysis'
import { localDay, dayMs, type Log } from './learn'
import { modeLabels, sources } from './drainage'
import { download } from './controls'
import {
  sites53,
  studyTotals as totals,
  studyReport,
  weatherProof,
  periods53,
  functions53,
  inspectDrains,
  drainNote,
  reachCapacity,
  blank,
  pointCode,
  fieldTemplate,
  auditReports,
  auditFile,
  fieldSummary,
  type Station,
  type Fold,
  type Report,
  type Audit,
} from './field53'
import './field53.css'

const pretty = (n: number) => n.toFixed(5)
const periodTitle = { A: '3–23 Nov 2025', B: '28 Nov 2025 – 17 Feb 2026' }
function Study() {
  const [id, pick] = useState<Station>('gan')
  const [period, change] = useState<Fold>('B')
  const [subset, choose] = useState<'all' | 'changed' | 'rain'>('all')
  const f = periods53[period],
    site = sites53.find((s) => s.id === id)!,
    v = weatherProof(id, period)
  const values = subset === 'all' ? v.mae : subset === 'changed' ? v.changedMae : v.heavyMae
  const target = subset === 'all' ? v.n : subset === 'changed' ? v.changed : v.heavy
  const best = Math.min(...values)
  return (
    <>
      <section className="fCard stIntro">
        <div className="fLine">
          <h2>Does forecast rain improve tomorrow’s water-level estimate?</h2>
          <button onClick={() => download('sensors-V5.3.txt', studyReport())}>
            <Download />
            Export study
          </button>
        </div>
        <p>
          Across two test periods and six Chennai instruments, adding weather beat an unchanged reading in{' '}
          {totals.wins} of 12 comparisons. No site met the evidence requirements. The drill remains unchanged.
        </p>
        <div className="stStats">
          <div>
            <span>Paired site-days</span>
            <b>
              {totals.n} <small>/ {totals.possible}</small>
            </b>
          </div>
          <div>
            <span>Nearby rain ≥25 mm</span>
            <b>
              {totals.heavy} <small>pairs</small>
            </b>
          </div>
          <div>
            <span>Complete rain groups</span>
            <b>
              {totals.clusters} <small>/ 5</small>
            </b>
          </div>
          <div>
            <span>Sites qualifying</span>
            <b>
              {totals.passed} <small>/ {sites53.length}</small>
            </b>
          </div>
        </div>
      </section>
      <div className="stSplit">
        <section className="fCard">
          <div className="fCap">Chennai monitoring sites</div>
          <h2>Choose an instrument</h2>
          <p>Distance to its paired rain gauge</p>
          <div className="stSites">
            {sites53.map((s) => (
              <button key={s.id} onClick={() => pick(s.id)} aria-pressed={s.id === id}>
                <span>
                  {s.name}
                  <small>{s.kind}</small>
                </span>
                <span>{s.km.toFixed(2)} km</span>
              </button>
            ))}
          </div>
          <p>
            Nearby gauges may drain into another catchment. The six weather requests returned a single shared
            forecast series.
          </p>
        </section>
        <section className="fCard stPlot">
          <div className="fLine">
            <h2>
              {site.name} · {site.kind}
            </h2>
            <span className="acTag">Instrument readings only</span>
          </div>
          <p>
            Target 11:00 IST, one day ahead · {site.gauge} gauge, {site.km} km away
          </p>
          <div className="acChoices" role="group" aria-label="Water-level test period">
            {(['A', 'B'] as const).map((k) => (
              <button key={k} onClick={() => change(k)} aria-pressed={period === k}>
                {periodTitle[k]}
              </button>
            ))}
          </div>
          <div className="fLine stPlotHead">
            <h3>Mean absolute error</h3>
            <label>
              Compare{' '}
              <select
                aria-label="Compare sensor cases"
                value={subset}
                onChange={(e) => choose(e.target.value as typeof subset)}
              >
                <option value="all">All pairs</option>
                <option value="changed">Changed readings</option>
                <option value="rain">Gauge ≥25 mm</option>
              </select>
            </label>
          </div>
          <p role="status">
            {target} of {v.n} pairs shown · shorter bars mean smaller errors
          </p>
          {functions53.map((name, i) => (
            <div key={name} className="stBar">
              <div className="fLine">
                <b>{name}</b>
                <span>
                  {values[i] === best && <em>Lowest</em>} {pretty(values[i])}
                </span>
              </div>
              <div>
                <i
                  style={{
                    width: Math.max(...values) ? (100 * values[i]) / Math.max(...values) + '%' : '0%',
                    background: i === 2 ? '#0b8072' : i === 1 ? '#628ba2' : '#294862',
                  }}
                />
              </div>
            </div>
          ))}
          <p className="stRain">
            <strong>
              Gauge ≥25 mm · {v.heavy} {v.heavy === 1 ? 'pair' : 'pairs'}
            </strong>{' '}
            Weather model error was {pretty(v.heavyMae[2])} compared with {pretty(v.heavyMae[0])} for no change.
            {v.heavyMae[2] > v.heavyMae[0]
              ? ' Adding weather increased error on these dates.'
              : ' This sample is too small to establish an advantage.'}
          </p>
          <div className="acNote">
            <b>All {v.n} pairs · </b>
            {v.improvement === null ? (
              'No change was exact.'
            ) : (
              <>
                Weather model error was {Math.abs(v.improvement).toFixed(1)}%{' '}
                {v.improvement > 0 ? 'lower' : 'higher'} than the unchanged reading.
              </>
            )}{' '}
            The 95% interval for the reduction was {pretty(v.interval[0])} to {pretty(v.interval[1])} across{' '}
            {v.blocks} weekly blocks.
          </div>
          <p>
            These are errors in the instrument’s native units. Its datum and calibration are unverified. A reading
            at a subway cannot establish water depth on the road.
          </p>
        </section>
      </div>
      <details className="fCard stDetails">
        <summary>Rain dates, missing readings and study limits</summary>
        <p>
          Training used {site.n} pairs between 15 September and 25 October 2025. In this test period, {v.bad.issue}{' '}
          site-days lacked usable starting readings, {v.bad.target} lacked a target and {v.bad.forecast} lacked a
          complete forecast. {v.changed} paired readings changed. Flat readings may also reflect sensor problems.
        </p>
        <p>
          All {v.gaugePairs} dated gauge matches are for context. The gauge cutoff time is unknown. Matching the
          previous date instead changes the count at 25 mm from {v.heavy} to {v.earlier}. Gauge entries never enter
          the fitted model.
        </p>
        {f.groups.map((g, i) => (
          <div className="stEvent" key={g.start}>
            <div>
              <b>
                {g.start}
                {g.start !== g.end ? ' to ' + g.end : ''}
              </b>
              <small>{g.complete ? 'Full three-day margins' : 'Incomplete three-day margins'}</small>
            </div>
            <span>
              {v.events[i].pairs} local pairs · {v.events[i].changed} changed
            </span>
          </div>
        ))}
        <p>
          Groups join regional gauge dates at or above 25 mm separated by at most three days. A full group requires
          three complete, below-threshold days on each side. Groups may share a storm. Both test periods and at
          least three qualifying local groups were required.
        </p>
        <p>
          Source · Chennai DSS via UngalSoththu, station {site.location.join(', ')}. Open-Meteo GFS and ECMWF
          previous-day forecasts are aligned by valid time. The series cannot establish an actual bulletin receipt
          time. Every method uses the same paired cases at that site. Comparing raw errors between instruments is
          unreliable.
        </p>
      </details>
    </>
  )
}

function DifferenceMap({ base, other }: { base: Assessment; other: Assessment }) {
  const paths = useMemo(() => {
    const d = ['', '', '', '']
    edges.forEach((e, i) => {
      const n = Number(!!base.state[i].blocked) + 2 * Number(!!other.state[i].blocked)
      d[n] += 'M' + points[e.u].join(',') + 'L' + points[e.v].join(',')
    })
    return d
  }, [base, other])
  const delta = accessDifference(base, other)
  return (
    <div className="stMapGrid">
      <svg
        className="stMap"
        viewBox={'0 0 ' + W + ' ' + H}
        role="img"
        aria-label={
          'Velachery simulated exclusions. ' + delta.onlyInferred + ' added and ' + delta.onlyDrawn + ' removed.'
        }
      >
        <rect width={W} height={H} fill="#f2f2e9" />
        {geo.water.map((v, i) => (
          <polygon key={i} points={v.join(' ')} fill="#b2d8f0" />
        ))}
        {[0, 3, 1, 2].map((i) => (
          <path
            key={i}
            d={paths[i]}
            fill="none"
            stroke={['#c4d0d1', '#087469', '#c24527', '#687589'][i]}
            strokeWidth={[4, 16, 17, 6][i]}
            strokeDasharray={i === 1 ? '24 12' : undefined}
          />
        ))}
        {areas.map((a, k) => (
          <g key={k}>
            <circle cx={a.pt[0]} cy={a.pt[1]} r={72} fill="#fff" stroke="#1e3f53" strokeWidth={7} />
            <text x={a.pt[0]} y={a.pt[1] + 26} textAnchor="middle" fontWeight={800} fontSize={77} fill="#112f45">
              {k + 1}
            </text>
          </g>
        ))}
      </svg>
      <div>
        <div className="stLegend">
          <b>Added exclusions</b>
          <span>{delta.onlyInferred}</span>
        </div>
        <div className="stLegend">
          <b>Removed exclusions</b>
          <span>{delta.onlyDrawn}</span>
        </div>
        <div className="stLegend">
          <b>Excluded in both</b>
          <span>{delta.both}</span>
        </div>
        <p>Other roads remain unverified. A removed exclusion does not establish safe passage.</p>
        <div className="stPoints">
          {areas.map((x, i) => (
            <span key={i}>
              {i + 1} · {x.name}
            </span>
          ))}
        </div>
        <p>Velachery · North up · roads © OpenStreetMap contributors. Numbers identify field checkpoints.</p>
        <details>
          <summary>Roads with changed exclusions ({delta.roads.length})</summary>
          {delta.roads.length ? (
            delta.roads.map((v) => (
              <div className="stEvent" key={v.name}>
                {v.name} <b>{v.total}</b>
              </div>
            ))
          ) : (
            <p>No segment changed at this hour.</p>
          )}
        </details>
      </div>
    </div>
  )
}
function Stress({ s, r }: { s: Setup; r: Assessment }) {
  const [cap, adjust] = useState(20),
    [which, select] = useState(1)
  const rows = useMemo(() => inspectDrains(s, r, cap), [s, r, cap])
  const reaches = useMemo(() => reachCapacity(s), [s])
  const [key, pick] = useState('')
  const current = reaches.find((v) => v.link.name === key) ?? reaches[0]
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <h2>
            Velachery · H+{r.t.t} · {areas[s.focus].name}
          </h2>
          <button onClick={() => download('drains-V5.3.txt', drainNote(rows))}>
            <Download />
            Export comparison
          </button>
        </div>
        <p>
          Set weather, focus area and hour in Simulation. Here we keep the same storm, travel, pump and{' '}
          {fmt(r.request)} shelter requests. Only outlet availability and local blockage change. This isolates
          access and shelter availability from changes in demand.
        </p>
        <div className="stSlider">
          <label>
            Outlet availability cap <b>{cap}%</b>
            <input
              aria-label="Outlet availability cap"
              type="range"
              min="0"
              max="100"
              step="5"
              value={cap}
              onChange={(e) => adjust(+e.target.value)}
            />
          </label>
          <span className="fSub">
            {modeLabels[s.drainMode]} · {fmt(r.t.raw)} m³ of rain through H+{r.t.t} · pump {fmt(s.pump)} L/s
          </span>
        </div>
        <div className="stCases">
          {rows.map(({ r: v, title, setup }, i) => (
            <div key={title} className={i === which ? 'stSelected' : ''}>
              <b>{title}</b>
              <p>
                {setup.outfall}% outlets · {setup.block}% blockage
              </p>
              <strong>{fmt(v.gap)}</strong>
              <small>Unmatched requests</small>
              <div className="stEvent">
                Excluded segments <b>{fmt(v.blocked)}</b>
              </div>
              <div className="stEvent">
                Stored water <b>{fmt(v.t.stored)} m³</b>
              </div>
              <div className="stEvent">
                Outlet release <b>{fmt(v.t.discharge)} m³</b>
              </div>
              {i > 0 ? (
                <button onClick={() => select(i)} aria-pressed={which === i}>
                  {i === 1 ? 'Map restriction' : 'Map clearing'}
                </button>
              ) : (
                <p>Comparison baseline</p>
              )}
            </div>
          ))}
        </div>
        <p>
          Availability limits background removal and marked outlets. The cap never raises availability. Clearing
          removes the assumed blockage in the focus area from H+0. Neither change supplies an actual downstream
          water level.
        </p>
      </section>
      <section className="fCard">
        <div className="fCap">Network changes relative to the current drill</div>
        <h2>{rows[which].title}</h2>
        <DifferenceMap base={r} other={rows[which].r} />
      </section>
      <details className="fCard stDetails">
        <summary>Local drain capacity and volume checks</summary>
        {current ? (
          <>
            <p>
              One of {reaches.length} reaches starting in {areas[s.focus].name}. Select a reach to compare its
              ideal full flow with the current drill’s assumed availability.
            </p>
            <select aria-label="Local reach" value={current.link.name} onChange={(e) => pick(e.target.value)}>
              {reaches.map((x) => (
                <option key={x.link.name}>{x.link.name}</option>
              ))}
            </select>
            <p>
              <b>{fmt(current.rating)} L/s</b> at full section · <b>{fmt(current.available)} L/s</b> under the
              current factors.{' '}
              {current.link.connected
                ? 'A path to a marked outlet exists.'
                : 'No path to a marked outlet is recorded.'}
            </p>
            <p>
              {sources[current.link.kind]} · Manning estimate using the selected roughness. Source blockage applies
              locally. The outlet factor applies directly only to exit reaches. Actual throughput can be lower. No
              field capacity has been assumed verified.
            </p>
          </>
        ) : (
          <p>No mapped reaches available in this area and network. Local capacity is unknown.</p>
        )}
        {rows.map((x) => (
          <p key={x.title}>
            {x.title} · water balance residual {x.r.t.delta.toExponential(2)} m³
          </p>
        ))}
      </details>
    </>
  )
}

const inputKeys: Partial<Record<keyof Report, string>> = {
  marker: 'Marker ID',
  ref: 'Evidence ID',
  depth_cm: 'Water above road (cm)',
  rain_mm: 'Local daily rain (mm)',
  drain_lps: 'Drain capacity (L/s)',
  blocked_pct: 'Blockage (%)',
  stage_cm: 'Lake or canal stage (cm)',
  outfall_cm: 'Outlet stage (cm)',
  datum: 'Stage datum ID',
}
function Street({ book }: { book: Log | null }) {
  const today = localDay(Date.now())
  const [draft, edit] = useState(() =>
    blank(book?.issues.filter((i) => i.f.day < today).at(-1)?.f.day ?? localDay(Date.now() - dayMs), 0, ''),
  )
  const [audit, show] = useState<Audit | null>(null),
    [error, fail] = useState('')
  const serial = useRef(0)
  const preview = useRef<HTMLElement>(null)
  useEffect(() => {
    if (audit) preview.current?.scrollIntoView({ block: 'nearest' })
  }, [audit])
  const index = areas.findIndex((_, i) => pointCode(i) === draft.checkpoint)
  const issue = book?.issues.find((i) => i.f.day === draft.day)
  const stamp = issue ? String(issue.f.stamp) : ''
  const safeDate = draft.day !== '' && draft.day < today && /^20\d\d-\d\d-\d\d$/.test(draft.day)
  function clear() {
    serial.current++
    show(null)
    fail('')
  }
  function update(patch: Partial<Report>) {
    clear()
    edit({ ...draft, ...patch, verified: '' })
  }
  function reset(day: string, i: number) {
    clear()
    edit(blank(day, i, ''))
  }
  function select(key: keyof Report, label: string, opts: string[]) {
    return (
      <label>
        {label}
        <select aria-label={label} value={draft[key]} onChange={(e) => update({ [key]: e.target.value })}>
          <option value="">Choose</option>
          {opts.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </label>
    )
  }
  function input(key: keyof Report) {
    return (
      <label key={key}>
        {inputKeys[key]}
        <input
          type="text"
          maxLength={48}
          autoComplete="off"
          spellCheck="false"
          value={draft[key]}
          onChange={(e) => update({ [key]: e.target.value })}
        />
      </label>
    )
  }
  async function file(f?: File) {
    clear()
    const n = serial.current
    if (!f) return
    try {
      if (f.size > 65536) throw Error('Use a single CSV up to 64 KB.')
      const text = await f.text()
      if (n === serial.current) show(auditFile(text, book, Date.now()))
    } catch (e) {
      if (n === serial.current) fail(e instanceof Error ? e.message : 'Could not read this sheet.')
    }
  }
  return (
    <>
      <div className="fCard">
        <div className="fLine">
          <h2>Verify a Velachery field report</h2>
          <span className="acTag">Private · temporary preview</span>
        </div>
        <p>
          This screen checks measurements against a forecast already issued in this copy of the app. It cannot
          update the book or train the model. Leaving Street reports clears the draft. Only use reviewed records
          and anonymous IDs.
        </p>
        <div className="stFields">
          <label>
            Completed day (IST)
            <input
              type="date"
              min="2000-01-01"
              max={localDay(Date.now() - dayMs)}
              value={draft.day}
              onChange={(e) => reset(e.target.value, index)}
            />
          </label>
          <label>
            Field checkpoint
            <select value={index} onChange={(e) => reset(draft.day, +e.target.value)}>
              {areas.map((a, i) => (
                <option key={i} value={i}>
                  {pointCode(i)} · {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reading time (IST)
            <input type="time" value={draft.time_ist} onChange={(e) => update({ time_ist: e.target.value })} />
          </label>
        </div>
        <div className="acNote">
          <b>{coords(areas[index].pt)}</b> ·{' '}
          {book === null
            ? 'Book unavailable. Coverage unknown.'
            : issue
              ? 'An issued forecast is available for this day.'
              : 'No matching forecast in this copy. Check the evidence only.'}{' '}
          Changing the day or checkpoint clears the form.
        </div>
        <h3>Observation and source</h3>
        <p>
          Wet needs measured standing water above a fixed road marker. Dry needs a measured zero and reliable
          coverage for the entire day. Use unknown for an isolated zero. A road closure alone does not establish
          flooding.
        </p>
        <div className="stFields">
          {select('source', 'Evidence source', ['field', 'official'])}
          {input('marker')}
          {input('ref')}
          {select('status', 'Water status', ['wet', 'dry', 'unknown'])}
          {select('coverage', 'Coverage', ['spot', 'day'])}
          {input('depth_cm')}
          {select('road', 'Road status', ['open', 'restricted', 'closed', 'unknown'])}
        </div>
        <p>
          Use a unique evidence ID with 3–48 letters, numbers, hyphens or underscores, starting with a letter or
          number. Keep source documents outside the app.
        </p>
        <details className="stDetails">
          <summary>Rain, drain and water-level measurements</summary>
          <p>
            Optional context for the same location and day. Stage values must share a named reference elevation.
            Leave unavailable readings blank. These measurements do not set simulation parameters or infer flood
            depth.
          </p>
          <div className="stFields">
            {(['rain_mm', 'drain_lps', 'blocked_pct', 'stage_cm', 'outfall_cm', 'datum'] as const).map(input)}
          </div>
        </details>
        <label className="stCheck">
          <input
            type="checkbox"
            checked={draft.verified === 'yes'}
            onChange={(e) => {
              clear()
              edit({ ...draft, verified: e.target.checked ? 'yes' : '' })
            }}
          />
          I checked the source, location, time and coverage.
        </label>
        <div className="fRow">
          <button
            className="fPrimary"
            disabled={!safeDate}
            onClick={() => {
              clear()
              show(auditReports([{ ...draft, issue_ms: stamp }], book, Date.now()))
            }}
          >
            Check report
          </button>
          <button onClick={() => reset(draft.day, index)}>Clear preview</button>
        </div>
      </div>
      <section className="fCard">
        <h2>Review a checkpoint sheet</h2>
        <p>
          The empty CSV covers eight fixed checkpoints. Preserve its day, name, checkpoint code, issue number and
          safety notice. The issue number stays empty without a saved forecast. Unpaired sheets cannot be scored.
          Only the selected file is read, locally.
        </p>
        <div className="fRow">
          <button
            disabled={!safeDate}
            onClick={() => download('field-sheet.csv', fieldTemplate(draft.day, stamp))}
          >
            <Download />
            Empty field sheet
          </button>
          <label className="stUpload">
            Review CSV
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => {
                void file(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>
        <details className="stDetails">
          <summary>How to complete the sheet</summary>
          <p>
            Plain UTF-8, one record per checkpoint. Use unquoted comma-separated fields without embedded commas,
            formulas or extra columns. Keep issue_ms as text. Delete unused rows or leave them unfilled. A sheet
            replaces the previous preview.
          </p>
          <p>
            Enter time_ist as HH:MM, marker and ref as anonymous IDs, source as field or official, verified as yes,
            status as wet, dry or unknown, coverage as spot or day, and road as open, restricted, closed or
            unknown. Use decimal numbers with up to three decimal places. Depth is centimetres above the road. The
            other readings are optional. Never enter names or addresses.
          </p>
        </details>
      </section>
      {error && (
        <div role="alert" className="acNote">
          {error}
        </div>
      )}
      {audit && (
        <section ref={preview} className="fCard stAudit">
          <div className="fLine">
            <h2 role="status">
              {audit.base.n} of {audit.results.length} eligible for comparison
            </h2>
            <button onClick={() => download('field-review-V5.3.txt', fieldSummary(audit))}>
              <Download />
              Export totals
            </button>
          </div>
          {audit.results.map((q) => (
            <div key={q.index} className="stEvent">
              <b>{areas[q.index].name}</b>
              <span>{q.message}</span>
            </div>
          ))}
          <p>
            Context counts · rain {audit.context.rain} · drain {audit.context.drain} · stage {audit.context.stage}{' '}
            · road {audit.context.road}. Reference IDs and physical readings are excluded from the export.
          </p>
          {audit.base.n > 0 ? (
            <>
              {[audit.base, audit.learned].map((a, i) => (
                <div className="stEvent" key={i}>
                  <b>{i ? 'Adaptive' : 'Original'} · 50% cutoff</b>
                  <span>
                    {a.hit} hits · {a.miss} misses · {a.false} false alarms · {a.tn} correct negatives · Brier{' '}
                    {pretty(a.brier!)}
                  </span>
                </div>
              ))}
            </>
          ) : (
            <p>No eligible pairs. No score.</p>
          )}
          <div className="acNote">
            This is an owner-attested preview. A matching identifier cannot authenticate a measurement or verify
            coverage. Confirmed records are managed separately in Forecast log.
          </div>
        </section>
      )}
    </>
  )
}

const tabs = [
  ['Sensor study', Activity],
  ['Drain stress test', Waves],
  ['Street reports', ClipboardCheck],
  ['Next-day accuracy', ChartSpline],
  ['Rapid rises', TrendingUp],
  ['Local evidence', MapPinned],
  ['Timed review', Timer],
  ['Pilot review', ClipboardList],
] as const
export function FieldChecks({ s, r, log }: { s: Setup; r: Assessment; log: Log | null }) {
  const [tab, set] = useState(0)
  return (
    <div className="acLab stLab">
      <div>
        <div className="fCap">Chennai · Water and access</div>
        <h1>Field checks</h1>
      </div>
      <div className="acTabs stTabs" role="group" aria-label="Check type">
        {tabs.map(([label, Icon], i) => (
          <button key={label} aria-pressed={i === tab} onClick={() => set(i)}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <Study />
      ) : tab === 1 ? (
        <Stress s={s} r={r} />
      ) : tab === 2 ? (
        <Street book={log} />
      ) : tab === 3 ? (
        <NextDay />
      ) : tab === 4 ? (
        <Rapid />
      ) : tab === 5 ? (
        <LocalEvidence setup={s} book={log} />
      ) : tab === 6 ? (
        <Timed />
      ) : (
        <Pilot58 />
      )}
    </div>
  )
}
