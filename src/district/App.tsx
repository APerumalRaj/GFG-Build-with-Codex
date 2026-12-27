import { useState, useRef, useMemo, useEffect } from 'react'
import {
  Route,
  ShieldAlert,
  Undo2,
  RotateCcw,
  FileText,
  Download,
  CloudRain,
  SlidersHorizontal,
  X,
  ArrowRight,
  Upload,
  Users,
  Building2,
  Signpost,
  BedDouble,
  CloudDownload,
} from 'lucide-react'
import { WARNING } from '../engine'
import { simulate, points, roads, policies, totalPop } from './plan'
import {
  days,
  names,
  initial,
  type Inputs,
  weather,
  url,
  localDay,
  sum,
  round,
  label,
  fmt as n,
  pack,
  unpack,
} from './weather'
import { briefing, windowText, advice } from './brief'
import { DistrictMap, type Layer, type Selection } from './Map'
import { Desk, InputsPanel, Validation, Compare, Fields, tabs, type Tab } from './Panels'
import './district.css'
const views = ['Operations', 'Compare travel', 'Validation']
const warning = (
  <div className="dWarning">
    <ShieldAlert />
    {WARNING}
  </div>
)
function download(name: string, body: string) {
  const a = document.createElement('a'),
    v = URL.createObjectURL(
      new Blob([body], { type: name.endsWith('.json') ? 'application/json' : 'text/plain;charset=utf-8' }),
    )
  a.href = v
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(v), 3000)
}
export function District() {
  const [s, set] = useState(initial),
    [old, keep] = useState<Inputs[]>([]),
    [rev, bump] = useState(0)
  const [page, view] = useState(0),
    [tab, open] = useState<Tab>('Areas'),
    [pick, select] = useState<Selection | null>(null),
    [layer, setLayer] = useState<Layer>('Exposure')
  const [modal, panel] = useState(''),
    [busy, wait] = useState(false),
    [msg, tell] = useState('')
  const box = useRef<HTMLDialogElement>(null),
    file = useRef<HTMLInputElement>(null),
    content = useRef<HTMLDivElement>(null),
    raw = useRef<HTMLInputElement>(null),
    pending = useRef<AbortController | null>(null)
  const r = useMemo(() => simulate(s), [s]),
    h = r.h
  function update(p: Partial<Inputs>) {
    if (busy) pending.current?.abort()
    keep((a) => [...a.slice(-23), s])
    set((x) => ({ ...x, ...p }))
    tell('')
  }
  function choose(p: Selection | null) {
    select(p)
    if (p) open(p.kind === 'road' ? 'Roads' : p.kind === 'site' ? 'Centres' : 'Areas')
    if (p && window.innerWidth < 840)
      requestAnimationFrame(() => content.current?.parentElement?.scrollIntoView({ block: 'nearest' }))
  }
  function desk(t: Tab) {
    open(t)
    select(null)
    setLayer(
      t === 'Roads' ? 'Traffic' : t === 'Centres' ? 'Access' : t === 'Areas' ? 'Exposure' : 'Population',
    )
  }
  useEffect(() => {
    if (content.current) content.current.scrollTop = 0
  }, [tab, pick])
  useEffect(() => {
    if (modal) {
      box.current?.showModal()
      if (box.current) box.current.scrollTop = 0
    } else box.current?.close()
  }, [modal])
  useEffect(() => () => pending.current?.abort(), [])
  function reset() {
    update(initial())
    bump((i) => i + 1)
    desk('Areas')
    view(0)
  }
  async function forecast() {
    const a = new AbortController()
    pending.current = a
    wait(true)
    tell('')
    const timer = setTimeout(() => a.abort(), 12000)
    try {
      const response = await fetch(url, { signal: a.signal, credentials: 'omit' })
      if (!response.ok) throw Error()
      const feed = weather(await response.json(), Date.now())
      if (a.signal.aborted) throw Error()
      set((prev) => {
        return { ...prev, source: 'forecast', feed, method: 'mean', hour: 24, scale: 100 }
      })
      keep((prev) => [...prev.slice(-23), s])
    } catch {
      tell(
        'Could not verify both forecasts for tomorrow. Kept the previous rain inputs. Use Inputs to load a weather file or enter rainfall manually.',
      )
    } finally {
      clearTimeout(timer)
      wait(false)
    }
  }
  async function fromWeather(f: File) {
    try {
      if (f.size > 150000) throw Error()
      const data = weather(JSON.parse(await f.text()), Date.now())
      update({ source: 'forecast', feed: { ...data, imported: true }, hour: 24, method: 'mean', scale: 100 })
      panel('')
      view(0)
    } catch {
      tell('Weather file rejected. Use both models in mm with the current IST dates. Previous inputs kept.')
    }
  }
  async function load(f: File) {
    try {
      if (f.size > 120000) throw Error()
      const data = unpack(await f.text(), points.length, roads.length)
      update(data)
      bump((v) => v + 1)
      desk('Areas')
      view(0)
      panel('')
      tell('Imported exercise. Treat all inputs and saved forecasts as unverified.')
    } catch {
      tell('Invalid exercise file. Existing settings kept.')
    }
  }
  const props = { s, r, update }
  const feed = s.source === 'forecast' ? s.feed : null,
    stale = feed && (feed.day !== localDay(Date.now() + 86400000) || Date.now() - feed.stamp > 6 * 3600000)
  const metrics = [
    [CloudRain, 'Rain through H+' + s.hour, h.observed + ' mm', h.total + ' mm in first 24 h'],
    [Users, 'Residents exposed', n(r.exposure), 'of ' + n(totalPop) + ' projected'],
    [Building2, 'Footprints flagged', n(r.buildings), n(r.homes) + ' residential tags'],
    [Signpost, 'Segments excluded', n(r.blocked), n(r.traffic.over) + ' over capacity'],
    [BedDouble, 'Shelter gap', n(r.short), n(r.plan.served) + ' of ' + n(r.demand) + ' assigned'],
  ] as const
  const status = msg && (
    <div className="dNotice" role="status">
      {msg}
    </div>
  )
  const controls = (
    <div className="dFlex">
      <button className="dBtn" onClick={() => panel('Inputs')}>
        <SlidersHorizontal />
        Inputs
      </button>
      <button className="dBtn dPrimary" onClick={() => panel('Briefing')}>
        <FileText />
        Briefing
      </button>
    </div>
  )
  return (
    <div className="district">
      <div className="dHeader">
        <div className="dWrap dNav">
          <div className="brand">
            <span className="logo">
              <Route />
            </span>
            CrisisRoute
          </div>
          <nav>
            {views.map((v, i) => (
              <button key={v} aria-pressed={page === i} onClick={() => view(i)}>
                {v}
              </button>
            ))}
          </nav>
          {controls}
        </div>
      </div>
      <div className="dWrap">
        <div className="dTop">
          <div>
            <div className="dCaps">Chennai · Flood planning exercise</div>
            <h1>Sholinganallur</h1>
            {warning}
          </div>
          {page !== 2 && (
            <div className="dFlex">
              <select
                aria-label="Rain source"
                disabled={busy}
                value={s.source}
                onChange={(e) => {
                  const source = e.target.value as Inputs['source']
                  update({ source, hour: source === 'manual' ? s.duration : 24, scale: 100 })
                }}
              >
                <option value="manual">Manual storm</option>
                {s.feed && (
                  <option value="forecast">
                    {s.feed.imported ? 'Saved' : 'Model'} · {s.feed.day}
                  </option>
                )}
                <optgroup label="Past rain · ERA5">
                  {days.map((d) => (
                    <option key={d} value={d}>
                      {names[d]}
                    </option>
                  ))}
                </optgroup>
              </select>
              <button
                className="dBtn"
                onClick={forecast}
                title="Request Open-Meteo models for Sholinganallur"
                disabled={busy}
              >
                <CloudDownload />
                {busy ? 'Loading…' : 'Tomorrow’s rain'}
              </button>
              <button
                className="dIcon"
                aria-label="Undo change"
                title="Undo"
                disabled={!old.length || busy}
                onClick={() => {
                  set(old.at(-1)!)
                  keep(old.slice(0, -1))
                  tell('')
                }}
              >
                <Undo2 />
              </button>
              <button
                className="dIcon"
                aria-label="Reset exercise"
                title="Reset exercise"
                disabled={busy}
                onClick={reset}
              >
                <RotateCcw />
              </button>
            </div>
          )}
        </div>
        {!modal && status}
        {page !== 2 && (
          <>
            <div className="dRain">
              {s.source === 'manual' ? (
                <Fields {...props} keys={['mm', 'duration', 'previous']} />
              ) : (
                <>
                  <b>{label(s)}</b>
                  {feed && (
                    <>
                      <select
                        aria-label="Forecast model"
                        value={s.method}
                        onChange={(e) => update({ method: e.target.value as Inputs['method'] })}
                      >
                        <option value="mean">Two-model mean</option>
                        <option value="gfs">GFS</option>
                        <option value="ecmwf">ECMWF</option>
                      </select>
                      <span>
                        GFS {round(sum(feed.gfs.slice(48, 72)))} · ECMWF{' '}
                        {round(sum(feed.ecmwf.slice(48, 72)))} mm before scaling
                      </span>
                    </>
                  )}
                  <Fields {...props} keys={['scale']} />
                </>
              )}
              <span className="dPolicy">
                {policies[s.policy]} · {s.strict ? 'Strict' : 'Standard'} exclusions
              </span>
            </div>
            {feed && (
              <div className="dNotice">
                {stale || feed.imported ? 'Check date and source. Saved or stale input. ' : ''}Open-Meteo ·{' '}
                {feed.imported ? 'file timestamp' : 'retrieved'}{' '}
                {new Date(feed.stamp).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST. The paired
                models missed all four 25+ mm days and both 100+ mm three-day totals in separate 2025 tests.
                Check the stress cases under Compare travel.
              </div>
            )}
            {(s.reports.length + s.closed.length + s.slowed.length + s.manual.filter((v) => v >= 0).length >
              0 ||
              (s.source === 'manual' && s.scale !== 100)) && (
              <div className="dNotice">
                {s.reports.length} reports · {s.closed.length} closures · {s.slowed.length} delays ·{' '}
                {s.manual.filter((v) => v >= 0).length} transfer overrides across all hours · rain scale{' '}
                {s.scale}%. Edit in Inputs.
              </div>
            )}
            <div className="dStats">
              {metrics.map(([Icon, title, value, hint], i) => (
                <div key={title}>
                  <div>
                    <Icon />
                    {title}
                  </div>
                  <strong className={i === 4 && r.short ? 'red' : ''}>{value}</strong>
                  <small>{hint}</small>
                </div>
              ))}
            </div>
          </>
        )}
        {page === 2 ? (
          <Validation />
        ) : page === 1 ? (
          <Compare {...props} />
        ) : (
          <>
            <div className="dBoard">
              <div className="dMapCard">
                <DistrictMap
                  key={rev}
                  s={s}
                  r={r}
                  layer={layer}
                  setLayer={setLayer}
                  pick={pick}
                  choose={choose}
                />
                <div className="dTime">
                  <div className="dLine">
                    <h3>Exposure by hour</h3>
                    <b>
                      H+{s.hour} · {n(r.exposure)} residents
                    </b>
                  </div>
                  <div className="dBars" aria-hidden>
                    {h.period.map((v, i) => (
                      <i
                        key={i}
                        className={i === s.hour ? 'active' : ''}
                        style={{ height: Math.max(4, (100 * v) / Math.max(1, ...h.period)) + '%' }}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    aria-label="Exercise hour"
                    min={0}
                    max={48}
                    value={s.hour}
                    onChange={(e) => update({ hour: +e.target.value })}
                  />
                  <div className="dLine">
                    <span>0 h</span>
                    <span>12 h</span>
                    <span>24 h</span>
                    <span>36 h</span>
                    <span>48 h</span>
                  </div>
                  <p>
                    {windowText(r)} · Peak {n(h.peak)} at H+{h.peakHour}. Gaps possible. Drain time unknown.
                  </p>
                </div>
              </div>
              <div className="dDesk">
                <div className="dSwitch">
                  {tabs.map((t) => (
                    <button key={t} aria-pressed={tab === t} onClick={() => desk(t)}>
                      {t}
                    </button>
                  ))}
                </div>
                <div className="dContent" ref={content}>
                  <Desk {...props} pick={pick} choose={choose} tab={tab} />
                </div>
              </div>
            </div>
          </>
        )}
        {page !== 2 && (
          <>
            <div className="dRisk">
              <ShieldAlert />{' '}
              <span>
                High flags missed 876 of 1,043 mapped cells in 2015. Depth, occupancy and passability are
                unknown.
              </span>
              <button className="dLink" onClick={() => view(2)}>
                See tests <ArrowRight />
              </button>
            </div>
            <div className="dSection">
              <h2>District review</h2>
              <div className="dSteps">
                {advice(r, s).map((t, i) => (
                  <p key={i}>
                    <b>{['People', 'Access', 'Travel', 'Supplies', 'Draft only'][i]}</b>
                    {t}
                  </p>
                ))}
              </div>
              <button className="dLink" onClick={() => panel('Briefing')}>
                Review draft <ArrowRight />
              </button>
            </div>
          </>
        )}
        <div className="dFoot">
          <span>CrisisRoute · 0.3</span>
          <a href="#">Flood lab</a>
          <a href="#velachery">Velachery</a>
          <a href="#classic">Original drill</a>
          <a href="https://mausam.imd.gov.in/chennai/">IMD Chennai ↗</a>
          <a href="https://chennaicorporation.gov.in/gcc/">GCC ↗</a>
        </div>
      </div>
      <dialog ref={box} aria-label={modal} onCancel={() => panel('')}>
        <div className="dDialogTop">
          <div className="dLine">
            <h2>{modal === 'Inputs' ? 'Exercise inputs' : 'District briefing'}</h2>
            <button className="dIcon" aria-label="Close" onClick={() => panel('')}>
              <X />
            </button>
          </div>
          {warning}
        </div>
        <div className="dDialogBody">
          {modal && status}
          {modal === 'Inputs' ? (
            <>
              <InputsPanel {...props} />
              <h3>Weather file</h3>
              <p>
                If a browser blocks the forecast,{' '}
                <a href={url} target="_blank" rel="noreferrer">
                  open the two-model response
                </a>{' '}
                and save the JSON. Load it here. The pilot checks both series, coordinates, units and dates.
                It cannot authenticate a file or determine the forecast issue time.
              </p>
              <button className="dBtn" disabled={busy} onClick={() => raw.current?.click()}>
                <CloudDownload />
                Load weather file
              </button>
              <input
                type="file"
                hidden
                accept=".json"
                ref={raw}
                aria-label="Weather JSON"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) fromWeather(f)
                  e.target.value = ''
                }}
              />
              <h3 style={{ margin: '20px 0 12px' }}>Save and resume</h3>
              <div className="dFlex">
                <button className="dBtn" onClick={() => download('Sholinganallur.json', pack(s))}>
                  <Download />
                  Save scenario
                </button>
                <button className="dBtn" disabled={busy} onClick={() => file.current?.click()}>
                  <Upload />
                  Load scenario
                </button>
                <input
                  hidden
                  type="file"
                  aria-label="Scenario JSON"
                  accept=".json"
                  ref={file}
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) load(f)
                    e.target.value = ''
                  }}
                />
              </div>
              <p>
                Changes apply immediately. Save before leaving this page. No data is sent when you edit or
                import a scenario.
              </p>
            </>
          ) : modal === 'Briefing' ? (
            <pre>{briefing(s, r)}</pre>
          ) : null}
        </div>
        <div className="dDialogEnd">
          <button
            className="dBtn dPrimary"
            onClick={() =>
              modal === 'Inputs' ? panel('') : download('CrisisRoute-brief.txt', briefing(s, r))
            }
          >
            {modal === 'Inputs' ? 'Done' : 'Download draft'}
          </button>
        </div>
      </dialog>
    </div>
  )
}
