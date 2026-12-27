import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Route,
  CloudRain,
  Building2,
  TrafficCone,
  Users,
  ShieldAlert,
  FileText,
  Upload,
  SlidersHorizontal,
  Play,
  Pause,
  RotateCcw,
  Undo2,
  Download,
  BookOpen,
  X,
  RefreshCw,
  Truck,
  ChevronRight,
} from 'lucide-react'
import { WARNING } from '../engine'
import {
  initial,
  parse,
  rainfall,
  readWeather,
  selectSource,
  snapshot,
  sources,
  sum,
  sumMM,
  weatherURL,
  type Scenario,
} from './model'
import { run, screen, roadName } from './analysis'
import { brief } from './brief'
import { MapPanel, type Layer, type Pick } from './MapPanel'
import { Desk, NumberField, fmt, type Tab, type Update } from './Desk'
import { Timeline } from './Timeline'
import './pilot.css'

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const el = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = el.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="pDialog"
      ref={el}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === el.current) close()
      }}
    >
      <div className="dContent">
        <div className="deskHead">
          <h2>{title}</h2>
          <button autoFocus className="plainIcon" aria-label="Close panel" onClick={close}>
            <X />
          </button>
        </div>
        <div className="pWarning">
          <ShieldAlert />
          {WARNING}
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Metric({
  title,
  value,
  subtitle,
  icon,
  tone,
  id,
}: {
  title: string
  value: ReactNode
  subtitle: string
  icon: ReactNode
  tone: string
  id: string
}) {
  return (
    <div className="metric">
      <span className={'tile ' + tone}>{icon}</span>
      <div>
        <span>{title}</span>
        <strong data-testid={id}>{value}</strong>
        <small>{subtitle}</small>
      </div>
    </div>
  )
}
function Settings({ s, update }: { s: Scenario; update: Update }) {
  const probe = [Math.max(0, s.drain - 2), s.drain, Math.min(20, s.drain + 2)]
  const manual = selectSource(s, 'manual')
  return (
    <>
      <h3>Rainfall</h3>
      {s.source !== 'manual' ? (
        <div className="lineItem">
          <span>{sources[s.source]}</span>
          <button className="miniButton" onClick={() => update(manual)}>
            Enter rain manually
          </button>
        </div>
      ) : (
        <>
          <div className="lineItem">
            Total rain (mm)
            <NumberField
              name="Total rain"
              value={s.amount}
              max={1000}
              set={(amount) => update({ amount, hour: s.duration })}
            />
          </div>
          <div className="lineItem">
            Duration (hours)
            <NumberField
              name="Duration"
              value={s.duration}
              min={1}
              max={24}
              set={(duration) => update({ duration, hour: duration })}
            />
          </div>
          <p>Rain is spread evenly from hour 1. Move the timeline past the storm to test drainage.</p>
        </>
      )}
      <div className="lineItem">
        Drain allowance (mm/h)
        <NumberField name="Drain allowance" value={s.drain} max={20} set={(drain) => update({ drain })} />
      </div>
      <label className="lineItem">
        Use proximity to 2015 reports
        <input type="checkbox" checked={s.history} onChange={(e) => update({ history: e.target.checked })} />
      </label>
      <label className="lineItem">
        Exclude cells near 2015 reports from routes and centres
        <input
          type="checkbox"
          checked={s.avoidHistory}
          onChange={(e) => update({ avoidHistory: e.target.checked })}
        />
      </label>
      <p className="flagNote">
        Flagged footprints at hour {s.hour} with different drainage assumptions
        <br />
        {Array.from(new Set(probe))
          .map((d) => d + ' mm/h → ' + fmt(screen({ ...s, drain: d }).exposed))
          .join('  ·  ')}
      </p>
      <h3>Travel and supplies</h3>
      <div className="lineItem">
        Travel time limit (min)
        <NumberField name="Time limit" value={s.limit} min={1} max={120} set={(limit) => update({ limit })} />
      </div>
      <label className="lineItem">
        Traffic time multiplier
        <select
          aria-label="Traffic time"
          value={s.traffic}
          onChange={(e) => update({ traffic: +e.target.value })}
        >
          {[1, 1.5, 2, 3].map((n) => (
            <option value={n} key={n}>
              {n}×
            </option>
          ))}
        </select>
      </label>
      <div className="lineItem">
        Seats per vehicle
        <NumberField name="Seats" value={s.seats} min={1} max={100} set={(seats) => update({ seats })} />
      </div>
      <div className="lineItem">
        Litres per person per period
        <NumberField name="Litres" value={s.water} min={1} max={20} set={(water) => update({ water })} />
      </div>
      <p>
        Illustrative assumptions only. Edit requests in Areas and practice places in Centres. Valid changes
        apply immediately.
      </p>
    </>
  )
}
function Limits() {
  return (
    <div className="limits">
      <h3>What the colours mean</h3>
      <p>
        High or critical cells flag buildings for inspection. Colours show relative exposure in an
        uncalibrated exercise. They cannot establish water depth, probability of flooding, road safety or
        whether anyone is home. Lower exposure can still be dangerous.
      </p>
      <h3>Velachery pilot · 2.7 × 2.7 km</h3>
      <p>
        12.966–12.990° N, 80.2085–80.2335° E. Pan, zoom or search by coordinates. Select a point for an
        approximate 60 m cell. Select a street in Routes to inspect a road group. Red dots mark areas with
        unassigned requests. Lettered squares are hypothetical centres.
      </p>
      <p>
        © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors · ODbL</a>. Snapshot
        retrieved 26 Dec 2026. The graph stops at the study boundary. Only 56 of 8,214 mapped footprints have
        an explicit residential tag in this extract. Groups use nearest place anchors, not administrative
        boundaries.
      </p>
      <h3>Rain and terrain</h3>
      <p>
        Rain is uniform across the pilot. Dates use Indian Standard Time. A replay selects 24 hourly
        precipitation values labelled 00:00–23:00 on that date. Each value describes the preceding hour.
        Recent model data ends at the last completed hour. Only a requested refresh contacts the provider with
        fixed coordinates. No GPS information is required.
      </p>
      <p>
        <a href="https://open-meteo.com/en/docs/historical-weather-api">Open-Meteo</a> model data adapted
        under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Contains modified
        Copernicus Climate Change Service information (ERA5), retrieved 2026. Neither the European Commission
        nor ECMWF is responsible for its use.
      </p>
      <p>
        Surface estimates from <a href="https://registry.opendata.aws/terrain-tiles/">Mapzen / USGS SRTM</a>{' '}
        are smoothed into 45 × 44 cells. The violet layer uses 359 positive{' '}
        <a href="https://github.com/osm-in/flood-map">OSM India street reports</a> from 2 Dec 2015. Coverage
        and accuracy are unknown. Reports may overlap.
      </p>
      <details>
        <summary>How the screening index works</summary>
        <p>
          Each hour adds 82% of rain to stored water. Subtract a fixed drainage allowance, floor at zero and
          retain 94%. Where possible, move 32% of the balance to lower neighbours in proportion to slope. The
          boundary is closed. Scale the remaining index by 1 + (6 − terrain in metres) / 22, limited to
          0.8–1.3. Optionally multiply by 1.18 within 42 m of a reported street.
        </p>
        <p>
          Watch starts at 18, high at 50 and critical at 115 index points. Each building takes its highest
          overlapping class. These are trial constants. No tides, working drains, culverts, pump operations,
          reservoir releases, floor levels or measured flood extents are modelled.
        </p>
      </details>
      <h3>Routes and allocation</h3>
      <p>
        Road class sets the assumed speed to 26, 20, 14 or 9 km/h. Watch and high segments take 1.2× and 1.8×
        as long, plus any traffic multipliers. Critical or manually excluded cells block intersecting roads
        and practice centres. Directions are respected. Turn restrictions, outside detours, individual
        accessibility and live traffic are unknown.
      </p>
      <p>
        Maximise assigned requests within the travel limit, then minimise total person travel time. Equal
        priority is assumed. A group can split. The dry comparison preserves current demand, active centres,
        capacities and trip limit, and removes disruptions. A human must review any plan, including who loses
        a place.
      </p>
      <p>
        Consult the <a href="https://chennaicorporation.gov.in/">Greater Chennai Corporation</a> and
        authorised incident teams for verified conditions.
      </p>
    </div>
  )
}
function download(name: string, data: string, type: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([data], { type }))
  a.download = 'CrisisRoute-Velachery.' + name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 15000)
}
function labelTime(s: Scenario, hour: number) {
  if (!s.start) return 'Manual · ' + s.amount + ' mm over ' + s.duration + ' h'
  if (!hour) return 'Before first hour'
  const v = new Date(Date.parse(s.start + ':00Z') + (hour - 1) * 3600000)
  return (
    v.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) +
    ' · ' +
    v.toISOString().slice(11, 16) +
    ' IST'
  )
}
export function Pilot() {
  const [s, setScenario] = useState(initial),
    [prev, savePrev] = useState<Scenario | null>(null)
  const [tab, setTab] = useState<Tab>('Areas'),
    [layer, setLayer] = useState<Layer>('Exposure')
  const [pick, select] = useState<Pick | null>(null),
    [playing, play] = useState(false)
  const [modal, show] = useState(''),
    [note, notify] = useState(''),
    [busy, wait] = useState(false)
  const [rev, refresh] = useState(0),
    [stamp, time] = useState('')
  const input = useRef<HTMLInputElement>(null),
    request = useRef<AbortController | null>(null)
  const r = useMemo(() => run(s), [s])
  const mm = rainfall(s),
    max = Math.max(...mm, 1)
  const b = modal === 'Briefing' ? brief(s, r, stamp) : ''
  const first = r.priority[0],
    road = r.roadOrder.find((x) => x.trips > 0)
  useEffect(() => {
    if (!playing) return
    if (s.hour >= 24) {
      play(false)
      return
    }
    const id = setTimeout(() => setScenario((q) => ({ ...q, hour: q.hour + 1 })), 820)
    return () => clearTimeout(id)
  }, [playing, s.hour])
  useEffect(() => () => request.current?.abort(), [])
  function cancel() {
    request.current?.abort()
    request.current = null
    wait(false)
  }
  function update(patch: Partial<Scenario>) {
    cancel()
    play(false)
    notify('')
    savePrev(s)
    setScenario({ ...s, ...patch })
  }
  function restore(q: Scenario) {
    update(q)
    select(null)
    setTab('Areas')
    setLayer('Exposure')
    refresh((v) => v + 1)
  }
  function open(title: string) {
    cancel()
    play(false)
    time(new Date().toISOString())
    show(title)
  }
  function choose(p: Pick | null) {
    play(false)
    select(p)
    if (p) setTab(p.tag === 'site' ? 'Centres' : p.tag === 'road' ? 'Roads' : 'Areas')
    if (p?.tag === 'road') setLayer('Routes')
    if (p && matchMedia('(max-width: 840px)').matches)
      requestAnimationFrame(() => document.querySelector('.desk')?.scrollIntoView({ block: 'start' }))
  }
  async function recent() {
    cancel()
    play(false)
    wait(true)
    notify('')
    const c = new AbortController()
    request.current = c
    const id = setTimeout(() => c.abort(), 10000)
    try {
      const res = await fetch(weatherURL, { signal: c.signal, credentials: 'omit' })
      if (!res.ok) throw Error('Provider unavailable')
      const q = readWeather(await res.json(), Date.now())
      if (request.current === c) {
        update(q)
        notify('Loaded 24 model hours through ' + labelTime({ ...s, ...q }, 24) + '. No gauge observation.')
      }
    } catch {
      if (request.current === c)
        notify(
          'Could not verify a complete, recent 24-hour model series. Previous exercise kept. Retry online or enter rain manually.',
        )
    } finally {
      clearTimeout(id)
      if (request.current === c) {
        wait(false)
        request.current = null
      }
    }
  }
  return (
    <div className="pilot">
      <div className="pTop">
        <div className="pWidth">
          <div className="identity">
            <i>
              <Route />
            </i>
            CrisisRoute
          </div>
          <span className="pSub">Flood planning</span>
          <div className="pNav">
            <a href="#classic">Original drill</a>
            <button onClick={() => open('Data & limits')}>
              <BookOpen />
              Data &amp; limits
            </button>
            <button onClick={() => input.current?.click()}>
              <Upload />
              Load
            </button>
            <input
              type="file"
              ref={input}
              hidden
              accept="application/json,.json"
              aria-label="Load exercise"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                e.target.value = ''
                if (!f) return
                try {
                  if (f.size > 100000) throw Error('Too large')
                  restore(parse(await f.text()))
                  notify('Exercise loaded. Review assumptions and source before use.')
                } catch {
                  notify('Invalid or incompatible Velachery exercise. Previous settings kept.')
                }
              }}
            />
            <button className="pPrimary" onClick={() => open('Briefing')}>
              <FileText />
              Briefing
            </button>
          </div>
        </div>
      </div>
      <main className="pWidth pBody">
        <div className="pTitle">
          <div>
            <h1>Velachery, Chennai</h1>
            <div className="pWarning">
              <ShieldAlert />
              {WARNING}
            </div>
          </div>
          <div className="scenarioTools">
            <select
              aria-label="Rainfall source"
              value={s.source}
              onChange={(e) => {
                const val = e.target.value
                if (val === 'load') {
                  recent()
                  return
                }
                if (val === 'manual' || val === 'dec15' || val === 'michaung') {
                  update(selectSource(s, val))
                  if (val === 'manual') open('Scenario inputs')
                }
              }}
            >
              {(['michaung', 'dec15', 'manual'] as const).map((k) => (
                <option value={k} key={k}>
                  {sources[k]}
                </option>
              ))}
              {(s.source === 'weather' || s.source === 'replay') && (
                <option value={s.source}>{sources[s.source]}</option>
              )}
              <option value="load">Fetch recent model</option>
            </select>
            <button className="miniButton" onClick={() => open('Scenario inputs')}>
              <SlidersHorizontal />
              Inputs
            </button>
            <button
              className="plainIcon"
              aria-label="Undo last change"
              title="Undo last change"
              disabled={!prev}
              onClick={() => {
                if (prev) {
                  restore(prev)
                  savePrev(null)
                }
              }}
            >
              <Undo2 />
            </button>
            <button
              className="plainIcon"
              aria-label="Reset exercise"
              title="Reset exercise"
              onClick={() => restore(initial())}
            >
              <RotateCcw />
            </button>
          </div>
        </div>
        {(note || busy) && (
          <div className="pAlert" role="status">
            {busy ? 'Checking 24 hours of recent model data…' : note}
            <button
              aria-label="Dismiss"
              onClick={() => {
                cancel()
                notify('')
              }}
            >
              <X />
            </button>
          </div>
        )}
        {(s.source === 'dec15' || s.avoidHistory) && (
          <div className="pAlert">
            <span>
              {s.source === 'dec15'
                ? 'The default 2015 replay misses a known event. The archive contains 359 positive street reports. Zero flags do not rule out flooding. '
                : ''}
              {s.avoidHistory
                ? 'Stress test active. Access is excluded near 2015 reports, including practice centres.'
                : 'Test how access would change if these areas were unavailable.'}
            </span>
            <button className="miniButton" onClick={() => update({ avoidHistory: !s.avoidHistory })}>
              {s.avoidHistory ? 'Remove stress test' : 'Test reported streets'}
            </button>
          </div>
        )}
        <div className="metrics" aria-live="polite">
          <Metric
            id="rain"
            title="Rainfall"
            icon={<CloudRain />}
            tone="sky"
            value={
              <>
                {sumMM(mm.slice(0, s.hour))} <em>mm</em>
              </>
            }
            subtitle={'Hour ' + s.hour + ' of 24 · ' + (s.source === 'manual' ? 'manual' : 'modelled')}
          />
          <Metric
            id="exposure"
            title="Flagged buildings"
            icon={<Building2 />}
            tone="sun"
            value={fmt(r.flood.exposed)}
            subtitle={fmt(r.flood.homes) + ' with residential tags'}
          />
          <Metric
            id="blocked"
            title="Excluded segments"
            icon={<TrafficCone />}
            tone="rust"
            value={fmt(r.blocked)}
            subtitle="Of 4,170 street segments"
          />
          <Metric
            id="gap"
            title="Unassigned people"
            icon={<Users />}
            tone="iris"
            value={fmt(r.shortfall)}
            subtitle={'Of ' + fmt(r.total) + ' drill requests'}
          />
        </div>
        <div className="workGrid">
          <div className="pLeft">
            <MapPanel key={rev} s={s} r={r} layer={layer} setLayer={setLayer} onPick={choose} pick={pick} />
            <div className="timeline">
              <button
                className="play"
                aria-label={playing ? 'Pause replay' : 'Play replay'}
                onClick={() => {
                  if (playing) {
                    play(false)
                    return
                  }
                  cancel()
                  savePrev(s)
                  if (s.hour === 24) setScenario({ ...s, hour: 0 })
                  play(true)
                }}
              >
                {playing ? <Pause /> : <Play />}
              </button>
              <div className="pSlider">
                <div className="pBetween">
                  <b>Rainfall replay</b>
                  <span>{labelTime(s, s.hour)}</span>
                </div>
                <div className="bars">
                  {mm.map((n, i) => (
                    <i
                      className={i < s.hour ? 'done' : ''}
                      key={i}
                      style={{ height: Math.max(5, (100 * n) / max) + '%' }}
                      title={'Hour ' + (i + 1) + ' · ' + n.toFixed(1) + ' mm'}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  min={0}
                  max={24}
                  value={s.hour}
                  aria-label="Replay hour"
                  onChange={(e) => update({ hour: +e.target.value })}
                />
                <div className="pBetween">
                  <span>Start</span>
                  <span>6 h</span>
                  <span>12 h</span>
                  <span>18 h</span>
                  <span>24 h</span>
                </div>
              </div>
              <button className="miniButton byHour" onClick={() => open('Access by hour')}>
                Access by hour <ChevronRight />
              </button>
            </div>
          </div>
          <Desk
            key={rev}
            s={s}
            r={r}
            tab={tab}
            setTab={(t) => {
              setTab(t)
              select(null)
              if (t === 'Roads') setLayer('Routes')
            }}
            pick={pick}
            onPick={choose}
            layer={layer}
            update={update}
          />
        </div>
        <div className="pActions">
          <div>
            <h2>
              <Truck />
              Planning needs
            </h2>
            <div className="lineItem">
              <span>
                People assigned <small>Dry comparison · {fmt(r.base.served)}</small>
              </span>
              <b data-testid="served">{fmt(r.plan.served)}</b>
            </div>
            <div className="lineItem">
              <span>
                Unused exercise places <small>{fmt(sum(r.available))} available in this scenario</small>
              </span>
              <b>{fmt(sum(r.available) - r.plan.served)}</b>
            </div>
            <div className="lineItem">
              <span>
                Loaded trips <small>{s.seats} seats · rounded up per group and centre</small>
              </span>
              <b>{fmt(r.tripsNeeded)}</b>
            </div>
            <div className="lineItem">
              <span>
                Water allowance · {s.water} L per person{' '}
                <small>Includes {fmt(s.water * r.shortfall)} L for unassigned people</small>
              </span>
              <b>{fmt(s.water * r.total)} L</b>
            </div>
          </div>
          <div>
            <h2>Next field checks</h2>
            <p>
              Verify the rainfall, centre access and usable capacity with the control room. Check
              accessibility needs before any movement.
            </p>
            {first.unmet > 0 && (
              <button
                className="listRow"
                onClick={() => {
                  choose({ tag: 'area', id: first.i })
                  document.querySelector('.desk')?.scrollIntoView({ block: 'center' })
                }}
              >
                <span className="stretch">
                  <b>
                    {first.name} · {fmt(first.unmet)} unassigned
                  </b>
                  <small>{first.reason} · Review alternatives</small>
                </span>
                <ChevronRight />
              </button>
            )}
            {road && (
              <button
                className="listRow"
                onClick={() => {
                  choose({ tag: 'road', id: road.i })
                  document.querySelector('.desk')?.scrollIntoView({ block: 'center' })
                }}
              >
                <span className="stretch">
                  <b>
                    {roadName(road.i)} · {road.trips} trips
                  </b>
                  <small>Check possible pressure with traffic teams</small>
                </span>
                <ChevronRight />
              </button>
            )}
            <button className="back" onClick={recent} disabled={busy}>
              <RefreshCw />
              {busy ? 'Checking…' : 'Fetch recent model rain'}
            </button>
          </div>
        </div>
        <div className="pEnd">
          <span>
            Actual street layout · Simulated demand, centres and traffic · Exposure requires field checks
          </span>
          <a href="#district">Sholinganallur · 0.3</a>
        </div>
      </main>
      {modal && (
        <Modal title={modal} close={() => show('')}>
          {modal === 'Briefing' ? (
            <>
              <div className="groupButtons">
                <button className="pPrimary" onClick={() => download('txt', b, 'text/plain')}>
                  <Download />
                  Briefing TXT
                </button>
                <button
                  className="miniButton"
                  onClick={() => download('json', snapshot(s), 'application/json')}
                >
                  <Download />
                  Exercise JSON
                </button>
              </div>
              <pre>{b}</pre>
            </>
          ) : modal === 'Access by hour' ? (
            <Timeline
              s={s}
              jump={(hour) => {
                update({ hour })
                show('')
                choose(null)
                setTab('Areas')
                setLayer('Routes')
              }}
            />
          ) : modal === 'Scenario inputs' ? (
            <Settings s={s} update={update} />
          ) : (
            <Limits />
          )}
          <button className="pPrimary" onClick={() => show('')}>
            Done
          </button>
        </Modal>
      )}
    </div>
  )
}
