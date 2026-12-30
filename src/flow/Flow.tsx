import { Sensitivity } from './Sensitivity'
import { Robust59 } from './InterventionStress'
import { useEffect, useState, useMemo } from 'react'
import {
  Route,
  ArrowUpRight,
  Download,
  SlidersHorizontal,
  CloudRain,
  RotateCcw,
  Clock3,
  Users,
  Building2,
  Signpost,
  House,
  ChevronRight,
  ShieldAlert,
  ArrowRight,
  MoveRight,
  Activity,
  Waypoints,
} from 'lucide-react'
import { WARNING } from '../engine'
import {
  forecastSetup,
  defaults,
  run,
  assess,
  areas,
  hubs,
  bulletin,
  fmt,
  cellZones,
  survey,
  type Setup,
  type Assessment,
  type Simulation,
} from './core'
import {
  sum,
  round,
  paired,
  proxy,
  compare,
  forecast,
  issue,
  empty,
  verify,
  localDay,
  dayMs,
  type Log,
  type Issue,
} from './learn'
import { readBook } from './book'
import { Validation, Records } from './Records'
import Atlas from './Atlas'
import { field, Settings, download, type Editor } from './controls'
import { DrainPanel } from './DrainPanel'
import './flow.css'
import { Review } from './Review'
import { AccuracyLab } from './AccuracyLab'
import { FieldChecks } from './FieldChecks'
const nav = ['Simulation', 'Forecast log', 'Validation', 'Decision review', 'Accuracy lab', 'Field checks']
const storage = 'velachery-forecast-book-v1'
const hosted = location.protocol === 'https:' && !import.meta.env.DEV
async function get(url: string, options?: RequestInit) {
  const a = await fetch(url, { signal: AbortSignal.timeout(28000), ...options })
  const data = await a.json()
  if (!a.ok) throw Error(data.error || 'No response')
  return data
}
const mark = (n: number) => (n > 0 ? '+' + fmt(n) : fmt(n))
function Impact({ s, edit, r, sim, hour }: Editor & { r: Assessment; sim: Simulation; hour: number }) {
  const active = areas[s.focus].name,
    t = r.t,
    local = r.groups[s.focus]
  const alt = useMemo(() => ({ ...s, block: 0, pump: Math.max(s.pump, 500) }), [s])
  const corrected = useMemo(() => run(alt), [alt])
  const after = useMemo(() => assess(alt, corrected, hour), [alt, corrected, hour])
  const change = after.groups.map((a, i) => a.exposed - r.groups[i].exposed)
  const other = change.reduce(
    (b, n, i) => (i !== s.focus && Math.abs(n) > Math.abs(change[b]) ? i : b),
    s.focus === 0 ? 1 : 0,
  )
  const arrival = sim.timing.find((t) => t.high > 0)?.t
  const localHours = sim.timing
    .filter((t) => t.pressure.some((v, k) => v >= 30 && cellZones[k] === s.focus && !survey.wet[k]))
    .map((t) => t.t)
  const peak = sim.timing.reduce((p, t) => (p.people >= t.people ? p : t))
  return (
    <div className="fRail">
      <section className="fCard">
        <div className="fLine">
          <h2>
            <Waypoints />
            Local conditions
          </h2>
          <select aria-label="Target area" value={s.focus} onChange={(e) => edit({ focus: +e.target.value })}>
            {areas.map((a, i) => (
              <option key={i} value={i}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <p>These three changes apply only to the selected area. Water can cross its boundary.</p>
        <div className="fRange">
          {(
            [
              ['block', 'Drain blockage', 0, 100, '%'],
              ['skew', 'Local rainfall change', -100, 100, '%'],
              ['pump', 'Pumping', 0, 2000, ' L/s'],
            ] as const
          ).map(([k, label, min, max, u]) => (
            <label key={k}>
              {label}
              <b>
                {s[k]}
                {u}
              </b>
              <input
                type="range"
                min={min}
                max={max}
                step={k === 'pump' ? 50 : 5}
                aria-label={label}
                value={s[k]}
                onChange={(e) => edit({ [k]: +e.target.value })}
              />
            </label>
          ))}
        </div>
        <div className="fLocal">
          <span>
            Water in<b>{fmt(local.inflow)} m³</b>
          </span>
          <MoveRight />
          <span>
            Water out<b>{fmt(local.outflow)} m³</b>
          </span>
          <span>
            Exposed<b>{fmt(local.exposed)}</b>
          </span>
        </div>
        <p className="fSub">
          Cumulative cross-area surface and conduit transfers through H+{hour}. Local rainfall and losses are
          excluded from these flows.
        </p>
      </section>
      <section className="fCard fCompare">
        <div className="fCap">Compare an intervention</div>
        <h2>Clear drains in {active}</h2>
        <p>Assume no local blockage and a pump rate of {fmt(alt.pump)} L/s from H+0. Other inputs stay fixed.</p>
        <div className="fDiff">
          {[
            ['People exposed', r.exposed, after.exposed],
            ['Excluded segments', r.blocked, after.blocked],
            ['Unmatched requests', r.gap, after.gap],
          ].map(([label, a, b]) => (
            <div key={label}>
              <span>{label}</span>
              <b>{fmt(+a)}</b>
              <ArrowRight />
              <b>{fmt(+b)}</b>
            </div>
          ))}
        </div>
        <p>
          {Math.abs(change[other]) < 0.5
            ? 'No whole-person exposure change in other areas at this hour.'
            : 'Largest change elsewhere · ' + areas[other].name + ' ' + mark(change[other]) + ' exposed.'}{' '}
          Local change · {mark(change[s.focus])}.
        </p>
        <button disabled={!s.block && s.pump === alt.pump} onClick={() => edit(alt)}>
          Apply in exercise
          <ChevronRight />
        </button>
      </section>
      <section className="fCard">
        <h3>
          <Activity />
          48-hour outlook
        </h3>
        <p>
          First high cell · {arrival ? 'H+' + arrival : 'None'}. Peak simultaneous exposure · {fmt(peak.people)} at
          H+{peak.t}. Excludes manual reports.
        </p>
        <p>
          {active} ·{' '}
          {localHours.length
            ? localHours.length +
              ' hourly snapshots with a high cell. First H+' +
              localHours[0] +
              ', last H+' +
              localHours.at(-1) +
              (localHours.at(-1) === 48 ? ' (still high at the end).' : '.')
            : 'No high cell in hourly snapshots.'}
        </p>
        <details>
          <summary>Check the water balance</summary>
          <p>
            At H+{hour}, {fmt(t.raw)} m³ of rain equals {fmt(t.loss)} absorbed + {fmt(t.boundary)} background
            drainage + {fmt(t.discharge)} released at outlets + {fmt(t.pumping)} pumped + {fmt(t.stored)} stored.
            Residual {Math.abs(t.delta).toExponential(2)} m³.
          </p>
          {t.drain && (
            <p>
              Of all storage, {fmt(t.drain.held)} m³ is in drains. Inlets captured {fmt(t.drain.captured)} m³.
              Unresolved ends returned {fmt(t.drain.returned)} m³ and full channels returned{' '}
              {fmt(t.drain.overflow)} m³ to the surface. These returns remain in the total balance.
            </p>
          )}
          <p>
            Internal transfers total {fmt(t.through)} m³ in conduits and {fmt(t.net)} m³ over terrain. The same
            water can move more than once.
          </p>
        </details>
      </section>
    </div>
  )
}
const fieldColumns = ['Area', 'Exposed', 'Buildings', 'Transfers', 'Requests', 'A', 'B', 'C', 'D', 'Unmatched']
function ResponsePlan({ r, s, edit, sim }: Editor & { r: Assessment; sim: Simulation }) {
  const reduced = useMemo(() => assess({ ...s, officeCut: 70, schoolCut: 90 }, sim, r.t.t), [s, sim, r.t.t])
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <h2>Field check order</h2>
          <span className="fPill">H+{r.t.t} · by unmet demand</span>
        </div>
        <p>
          Confirm local levels, road barriers and staffed places first. Areas are approximate catchments around
          eight map points. Housing counts use mapped tags.
        </p>
        <div className="fScroll fieldOrder">
          <table aria-label="Field check order" role="table">
            <thead>
              <tr>
                {fieldColumns.map(
                  (t) => (
                    <th key={t} scope="col">{t}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {r.ranked.map((a) => (
                <tr key={a.i}>
                  <td>
                    <button
                      aria-pressed={a.i === s.focus}
                      onClick={() => {
                        edit({ focus: a.i })
                        window.scrollTo(0, 0)
                      }}
                    >
                      {a.name}
                    </button>
                  </td>
                  {[a.exposed, a.build, a.moved, a.need, ...a.assigned, a.gap].map((v, k) => (
                    <td key={k} data-label={k >= 4 && k < 8 ? 'Centre ' + fieldColumns[k + 1] : fieldColumns[k + 1]}>
                      {fmt(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="fStats">
          {hubs.map((_, i) => (
            <div key={i}>
              Centre {'ABCD'[i]}
              <b>{r.sites[i] ? r.allocated.used[i] + ' / ' + r.sites[i] : 'Excluded'}</b>
              {r.sites[i]
                ? 'Assigned / available'
                : s.capacity[i]
                  ? 'Critical or water cell'
                  : 'No places offered'}
            </div>
          ))}
        </div>
        <p>
          Assignments maximise people placed, then minimise estimated travel time. Each area has one road origin
          and a {s.limit}-minute travel limit. Confirm site access and staffing before use.
        </p>
      </section>
      <div className="fTwo">
        <section className="fCard">
          <h2>Relief estimate</h2>
          <p>
            {fmt(r.people)} potential transfers include {fmt(r.assisted)} who may need help. {fmt(r.request)} may
            request a centre. {fmt(r.allocated.served)} have an exercise assignment.
          </p>
          <div className="fStats fPair">
            <div>
              Meals<b>{fmt(r.meals)}</b>
            </div>
            <div>
              Drinking water<b>{fmt(r.water)} L</b>
            </div>
          </div>
          <p>
            For all transfers over {s.days} days. Verify additional household needs. Moving assigned groups takes{' '}
            {r.trips} vehicle loads
            {isFinite(r.minutes)
              ? ' and roughly ' + fmt(r.minutes) + ' minutes at the assumed fleet size.'
              : '. No fleet is available.'}
          </p>
        </section>
        <section className="fCard">
          <h2>School & office travel</h2>
          <p>
            Compare current assumptions with 90% fewer school trips and 70% fewer office trips. These are
            hypothetical changes for authority review.
          </p>
          <div className="fStats fPair">
            <div>
              Overloaded segments
              <b>
                {r.over} → {reduced.over}
              </b>
            </div>
            <div>
              Unroutable trips
              <b>
                {r.stranded} → {reduced.stranded}
              </b>
            </div>
          </div>
          <button onClick={() => edit({ schoolCut: 90, officeCut: 70 })}>Test reduced travel</button>{' '}
          <button onClick={() => edit({ schoolCut: 0, officeCut: 0 })}>Restore trips</button>
        </section>
      </div>
      <section className="fCard">
        <h2>Access review</h2>
        <p>
          {r.roads.length} road records have at least one excluded segment. Traffic is an assumed peak-hour load. A
          drop in overloaded segments can mean travellers lost access.
        </p>
        <div className="fRow">
          {r.roads.slice(0, 6).map((a) => (
            <span className="fPill" key={a.i}>
              {a.name} · {a.num}
            </span>
          ))}
        </div>
        <details>
          <summary>Review all affected road records</summary>
          <p>{r.roads.map((x) => x.name + ' (' + x.num + ')').join(' · ') || 'No exclusions'}</p>
        </details>
      </section>
    </>
  )
}

export default function Flow() {
  const [s, change] = useState(() => defaults()),
    [hour, jump] = useState(3),
    [page, go] = useState(0),
    [open, settings] = useState(false)
  const [log, update] = useState<Log>(empty),
    [busy, wait] = useState(false),
    [message, say] = useState(''),
    [bookWarning, warnBook] = useState(''),
    [pendingRead, reading] = useState(hosted)
  const edit = (v: Partial<Setup>) => change((old) => ({ ...old, ...v }))
  useEffect(() => {
    if (hosted)
      get('/api/log')
        .then((x) => update(readBook(x.log)))
        .catch(() =>
          warnBook(
            'Could not retrieve the site log. Record status is unknown. The simulation is still available.',
          ),
        )
        .finally(() => reading(false))
    else
      try {
        const str = localStorage.getItem(storage)
        if (str) update(readBook(JSON.parse(str)))
      } catch {
        warnBook('Local records unavailable. Record status is unknown. The simulation remains available.')
      }
  }, [])
  const sim = useMemo(() => run(s), [s]),
    r = useMemo(() => assess(s, sim, hour), [s, sim, hour])
  const max = Math.max(1, ...sim.timing.map((t) => t.people))
  function tab(i: number) {
    go(i)
    say('')
    window.scrollTo(0, 0)
  }
  function replay(i: Issue) {
    const next = forecastSetup(i.f)
    change(next)
    jump(
      run(next)
        .timing.slice(1, 25)
        .reduce((a, b) => (b.people > a.people ? b : a)).t,
    )
    tab(0)
  }
  async function save(body?: object, show = false) {
    wait(true)
    say('')
    try {
      let a = log,
        msg = ''
      const now = Date.now(),
        day = localDay(now + dayMs)
      if (hosted) {
        const ret = await get('/api/' + (body ? 'verify' : 'tick'), {
          method: 'POST',
          headers: { 'x-flow': '1', 'Content-Type': 'application/json' },
          body: JSON.stringify(body || {}),
        })
        a = readBook(ret.log)
        msg = ret.issues.join('. ')
      } else {
        const persisted = localStorage.getItem(storage)
        a = persisted ? readBook(JSON.parse(persisted)) : empty()
        if (body) a = verify(a, body, now)
        else {
          if (a.issues.some((i) => i.f.day < localDay(now) && !a.proxies.some((p) => p.day === i.f.day)))
            try {
              a = compare(a, await get(proxy), now)
            } catch {
              msg = 'Past estimates unavailable.'
            }
          if (!a.issues.some((i) => i.f.day === day))
            try {
              const raw = await get(paired),
                t = Date.now()
              if (localDay(t + dayMs) !== day) throw Error('Day changed')
              a = { ...a, issues: [...a.issues, issue(a, forecast(raw, t))] }
            } catch {
              msg += ' A complete paired forecast could not be retrieved.'
            }
        }
        if (localDay(Date.now()) !== localDay(now)) throw Error('Local date changed. Retry.')
        readBook(a)
        // If another tab changed the book during a network request, do not overwrite it.
        if (localStorage.getItem(storage) !== persisted)
          throw Error('Another browser tab saved a record. Reload and retry.')
        localStorage.setItem(storage, JSON.stringify(a))
      }
      update(a)
      warnBook('')
      const target = a.issues.find((i) => i.f.day === day)
      if (show && target) replay(target)
      say(
        [
          body
            ? 'Verified outcome saved.'
            : target
              ? 'Saved forecast available for ' + day + ' IST.'
              : 'Scenario unchanged.',
          msg,
        ].join(' '),
      )
      return true
    } catch (e) {
      say('Could not save. ' + (e as Error).message)
      if ((e as Error).message.includes('integrity') || (e as Error).name === 'SyntaxError')
        warnBook('Forecast records unavailable. Existing stored data was preserved.')
      return false
    } finally {
      wait(false)
    }
  }
  return (
    <div className="flow">
      <header>
        <div className="fWrap">
          <div className="fBrand">
            <i>
              <Route />
            </i>
            CrisisRoute <sup>V6.1</sup>
          </div>
          <nav>
            {nav.map((v, i) => (
              <button key={v} aria-pressed={page === i} onClick={() => tab(i)}>
                {v}
              </button>
            ))}
          </nav>
          <a href="#district">
            Sholinganallur <ArrowUpRight />
          </a>
        </div>
      </header>
      <main className="fWrap">
        <div className="fWarn">
          <ShieldAlert />
          {WARNING}
        </div>
        {bookWarning && (
          <div className="fNote" role="alert">
            {bookWarning}
          </div>
        )}
        {message && (
          <div className="fNote" role="status">
            {message}
          </div>
        )}
        {page === 5 ? (
          <FieldChecks s={s} r={r} log={bookWarning || pendingRead ? null : log} />
        ) : page === 4 ? (
          <AccuracyLab log={log} unavailable={!!bookWarning || pendingRead} />
        ) : page === 3 ? (
          <Review
            load={(scenario) => {
              change(scenario)
              jump(19)
              tab(0)
            }}
          />
        ) : page === 2 ? (
          <Validation book={bookWarning || pendingRead ? null : log} />
        ) : page === 1 ? (
          <Records
            log={log}
            unavailable={!!bookWarning}
            hosted={hosted}
            write={(body) => save(body)}
            loading={busy}
            refresh={() => save()}
            load={replay}
          />
        ) : (
          <>
            <div className="fTitle">
              <div>
                <div className="fCap">Chennai · Flood planning lab</div>
                <h1>Velachery</h1>
              </div>
              <div className="fRow">
                <button
                  onClick={() => {
                    change(defaults())
                    jump(3)
                    say('')
                  }}
                  aria-label="Reset drill"
                >
                  <RotateCcw />
                </button>
                <button onClick={() => settings(true)}>
                  <SlidersHorizontal />
                  Inputs
                </button>
                <button
                  className="fPrimary"
                  onClick={() =>
                    download(
                      'Velachery-H' + hour + '.txt',
                      bulletin(s, r) + '\n\nInputs\n' + JSON.stringify(s, null, 2) + '\n' + WARNING,
                    )
                  }
                >
                  <Download />
                  Briefing
                </button>
              </div>
            </div>
            {s.replay?.notice && (
              <div className="fWarn" role="status">
                <ShieldAlert />
                {s.replay.notice}
              </div>
            )}
            <div className="fCard fScenario">
              <div className="fRain">
                <CloudRain />
                <div>
                  <b>{s.replay ? s.replay.label : s.feed ? s.feed.day + ' IST' : 'Manual storm'}</b>
                  <p>
                    {s.replay
                      ? 'Start ' + s.replay.start + ' IST · editable exercise'
                      : s.feed
                        ? '48 h input · Open-Meteo'
                        : 'Rain over the study area'}
                  </p>
                </div>
              </div>
              {s.replay ? (
                <>
                  <b>{round(sum(sim.rain.slice(0, 19)))} mm through H+19</b>
                  <button
                    onClick={() => {
                      change(defaults())
                      jump(3)
                    }}
                  >
                    Use manual
                  </button>
                </>
              ) : s.feed ? (
                <>
                  <select
                    aria-label="Weather model"
                    value={s.method}
                    onChange={(e) => edit({ method: e.target.value as Setup['method'] })}
                  >
                    <option value="mean">Model mean</option>
                    <option value="gfs">GFS</option>
                    <option value="ecmwf">ECMWF</option>
                  </select>
                  <b>{round(sum(sim.rain.slice(0, 24)))} mm · day one</b>
                  <button onClick={() => edit({ feed: null })}>Use manual</button>
                </>
              ) : (
                <>
                  {field('Rainfall mm', s.mm, 1000, (v) => edit({ mm: v }))}
                  {field('Duration h', s.duration, 48, (v) => edit({ duration: v }), 1)}
                  <button disabled={busy} onClick={() => save(undefined, true)}>
                    {busy ? 'Checking…' : 'Load tomorrow'}
                    <ArrowRight />
                  </button>
                </>
              )}
            </div>
            <DrainPanel {...{ s, edit, r }} />
            <div className="fStats fHead">
              <div>
                <span>
                  <Users />
                  People exposed
                </span>
                <b>{fmt(r.exposed)}</b>Projected in flagged cells
              </div>
              <div>
                <span>
                  <Building2 />
                  Buildings touched
                </span>
                <b>{fmt(r.build)}</b>
                {fmt(r.homes)} residential tags
              </div>
              <div>
                <span>
                  <Signpost />
                  Segments excluded
                </span>
                <b>{fmt(r.blocked)}</b>
                {fmt(r.over)} over traffic capacity
              </div>
              <div>
                <span>
                  <House />
                  Unmatched requests
                </span>
                <b>{fmt(r.gap)}</b>
                {fmt(r.allocated.served)} of {fmt(r.request)} assigned
              </div>
            </div>
            <div className="fTime fCard">
              <div>
                <h2>
                  <Clock3 />
                  H+{hour}
                </h2>
                <span>{round(sum(sim.rain.slice(0, hour)))} mm so far</span>
              </div>
              <div className="fChart">
                <div>
                  {sim.timing.map((t) => (
                    <i
                      key={t.t}
                      style={{ height: Math.max(6, (t.people / max) * 100) + '%' }}
                      className={hour === t.t ? 'selected' : hour >= t.t ? 'past' : ''}
                    />
                  ))}
                </div>
                <input
                  type="range"
                  aria-label="Hour"
                  min="0"
                  max="48"
                  value={hour}
                  onChange={(e) => jump(+e.target.value)}
                />
                <div>
                  {[0, 12, 24, 36, 48].map((t) => (
                    <button key={t} onClick={() => jump(t)}>
                      +{t}h
                    </button>
                  ))}
                </div>
              </div>
              <button onClick={() => jump(sim.timing.reduce((a, b) => (b.people > a.people ? b : a)).t)}>
                Peak exposure
              </button>
            </div>
            <div className="fGrid">
              <Atlas r={r} s={s} edit={edit} />
              <Impact {...{ s, r, sim, edit, hour }} />
            </div>
            <p className="fSub">
              Bars show exposure before manual reports. Rain totals exclude local adjustments. Cell excess is
              stored water above assumed capacity, expressed over the whole cell. Watch ≥10 mm · high ≥30 ·
              critical ≥75. High and critical cells count toward exposure. These values cannot establish street
              depth or building damage.
            </p>
            <Sensitivity s={s} r={r} />
            <Robust59 s={s} hour={hour} />
            <ResponsePlan {...{ s, edit, r, sim }} />
            {open && <Settings s={s} edit={edit} close={() => settings(false)} />}
          </>
        )}
        <div className="fFoot">
          <p>
            Research exercise · Partial infrastructure · No alerts or dispatch. Review{' '}
            <a href="https://mausam.imd.gov.in/chennai/">IMD Chennai</a> and{' '}
            <a href="https://chennaicorporation.gov.in/gcc/">GCC</a> guidance.
          </p>
          <p>
            © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · GCC SWD sheets
            extracted by <a href="https://github.com/reclaimchennai/chennai-swd">@reclaimchennai</a> · GHS-POP ©
            European Union · <a href="https://open-meteo.com/">Open-Meteo</a> · adapted under{' '}
            <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> where applicable · Mapzen / SRTM ·
            Chennai DSS archives via UngalSoththu.
          </p>
          <div className="fRow">
            <a href="#district">Sholinganallur · V3</a>
            <a href="#velachery">Velachery · V2</a>
            <a href="#classic">Original drill</a>
          </div>
        </div>
      </main>
    </div>
  )
}
