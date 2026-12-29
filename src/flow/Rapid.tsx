import { useState } from 'react'
import { Download, ChartNoAxesCombined, Ruler } from 'lucide-react'
import { download } from './controls'
import {
  study55,
  sites55,
  volumes,
  periods55,
  methods55,
  compare55,
  change,
  pct,
  trials55,
  report55,
  blank55,
  fields55,
  survey55,
  type Survey,
} from './rapid55'
import './rapid55.css'

const hitRatio = (n: number, d: number) => (d ? `${n} / ${d}` : 'No cases')

function History() {
  const [index, choose] = useState(2)
  const [site, pick] = useState(-1)
  const [method, check] = useState(5)
  const [sample, select] = useState(0)
  const w = study55[index],
    methods = methods55(index)
  const group = site < 0 ? w.total : w.sites[site]
  const a = group.scores[method]
  const primary = group.scores.length - 1
  const events = a.hits + a.miss
  const rows = w.trace.filter((r) => site < 0 || r.site === site)
  const byMiss = [...rows].sort(
    (x, y) => Number(compare55(y, method) === 'Miss') - Number(compare55(x, method) === 'Miss') || y.diff - x.diff,
  )
  const focus = byMiss[sample] ?? byMiss[0]
  return (
    <>
      <section className="fCard rrPick">
        <div className="fCap">Historical test · {trials55[index]}</div>
        <h2>Did the model catch the first rise?</h2>
        <p>
          A rise means a gain of at least 1% of a reservoir’s reference volume in the next daily report. The first
          rise follows a day below that threshold. Consecutive rises count separately.
        </p>
        <div className="stFields">
          <label>
            Evaluation period
            <select
              value={index}
              onChange={(e) => {
                const i = Number(e.target.value)
                choose(i)
                check(study55[i].total.scores.length - 1)
                select(0)
              }}
            >
              {periods55.map((p, i) => (
                <option value={i} key={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label>
            Reservoir
            <select
              value={site}
              onChange={(e) => {
                pick(+e.target.value)
                select(0)
              }}
            >
              <option value={-1}>All four reservoirs</option>
              {sites55.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Method
            <select
              value={method}
              onChange={(e) => {
                check(+e.target.value)
                select(0)
              }}
            >
              {methods.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div aria-live="polite" className="stStats rrStats">
          <div>
            <span>Rises caught</span>
            <b>{hitRatio(a.hits, events)}</b>
          </div>
          <div>
            <span>First rises caught</span>
            <b>{hitRatio(a.onset[0], a.onset[1])}</b>
          </div>
          <div>
            <span>Missed rises</span>
            <b>{a.miss}</b>
          </div>
          <div>
            <span>False flags</span>
            <b>{a.false}</b>
          </div>
        </div>
        <div className="rrRate">
          <span>
            {a.hits + a.false ? (
              <>
                <b>{pct(a.hits, a.hits + a.false)}</b> of flags correct
              </>
            ) : (
              'No flags to assess'
            )}
          </span>
          <span>
            {events ? (
              <>
                <b>{pct(a.hits, events)}</b> of rises caught
              </>
            ) : (
              'No qualifying rises'
            )}
          </span>
          <span>
            <b>
              {a.n} of {group.possible}
            </b>{' '}
            site-days scored
          </span>
        </div>
        <div className="acNote">
          {index < 2
            ? 'Across all sites, Rain + storage had lower probability error than the seasonal rate. The advantage over a model without rainfall was inconclusive.'
            : index < 4
              ? 'The rain model caught 21 of 27 rises across the December 2022 and October 2024 windows, including just 3 of 9 first rises.'
              : index < 6
                ? 'Adding a flow check to the local rainfall rule did not beat the original model on first rises.'
                : 'The regional forecast stayed below 25 mm on all 47 usable days. The forecast rule missed all three rises across both late 2026 periods.'}{' '}
          No method qualified for operational use.
        </div>
      </section>
      <div className="rrGrid">
        <section className="fCard rrCompare">
          <h2>Compare on the same days</h2>
          <p>
            Choose a method to see its results. The bar shows how many actual rises it caught. False flags appear
            alongside.
          </p>
          <div className="rrHead">
            <span>Method</span>
            <span>Caught</span>
            <span>False</span>
          </div>
          {group.scores.map((b, j) => (
            <button
              type="button"
              key={j}
              aria-pressed={method === j}
              onClick={() => {
                check(j)
                select(0)
              }}
            >
              <span>
                {methods[j]}
                <span className="rrTrack">
                  <i style={{ width: (events ? (100 * b.hits) / events : 0) + '%' }} />
                </span>
              </span>
              <b>{events ? b.hits + '/' + events : '—'}</b>
              <b>{b.false}</b>
            </button>
          ))}
          <small>
            Repeat yesterday flags a rise only after one already occurred. Rain + storage uses four gauges, recent
            changes and season. Its fixed threshold is 21%.
          </small>
        </section>
        <section className="fCard rrTrace">
          <div className="fCap">Evidence · {methods[method]}</div>
          {focus ? (
            <>
              <h2>Inspect a decision</h2>
              <div className="stFields">
                <label>
                  Month–day, largest misses first
                  <select value={sample} onChange={(e) => select(+e.target.value)}>
                    {byMiss.map((r, i) => (
                      <option key={i} value={i}>
                        {r.t.slice(5)} · {site < 0 ? sites55[r.site] + ' · ' : ''}
                        {compare55(r, method)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="rrFocus">
                <div className="fLine">
                  <span className="acTag">{compare55(focus, method)}</span>
                  <strong>{sites55[focus.site]}</strong>
                </div>
                <h3>{change(focus.diff)} MCFT</h3>
                <span>
                  {focus.t} ·{' '}
                  {focus.onset ? 'First rise' : focus.event ? 'Continuing rise' : 'Below event threshold'}
                </span>
                <dl>
                  <dt>Gain needed</dt>
                  <dd>{(volumes[focus.site] / 100).toFixed(2)} MCFT</dd>
                  <dt>Measured height change</dt>
                  <dd>{focus.feet === null ? 'Unknown' : change(focus.feet) + ' ft'}</dd>
                  <dt>Selected {method >= 3 && method <= 5 ? 'probability' : 'decision'}</dt>
                  <dd>
                    {method >= 3 && method <= 5
                      ? pct(focus.prob[method], 1)
                      : focus.prob[method]
                        ? 'Flag'
                        : 'Quiet'}
                  </dd>
                  {'wet' in focus && (
                    <>
                      <dt>Forecast ≥25 mm</dt>
                      <dd>{focus.wet ? 'Yes' : 'No'}</dd>
                    </>
                  )}
                </dl>
                {focus.missing && (
                  <small>Flow pair incomplete. The continuation rule falls back to the previous rise.</small>
                )}
              </div>
              <small>
                MCFT means million cubic feet of water stored. Feet measure a vertical change at the reservoir.
                Neither measures depth at a street.
              </small>
            </>
          ) : (
            <>
              <h2>Largest missed gain</h2>
              {group.worst ? (
                <>
                  <div className="rrFocus">
                    <b>
                      {sites55[group.worst.site]} · {group.worst.t}
                    </b>
                    <h3>{change(group.worst.diff)} MCFT</h3>Rain + storage probability {pct(group.worst.p, 1)}
                  </div>
                  <small>
                    The retained archive example always refers to Rain + storage. A sharp reversal can reflect
                    transfers, releases or a measurement issue. Cause unknown.
                  </small>
                </>
              ) : (
                <p>No recorded miss for Rain + storage.</p>
              )}
              <p>
                MCFT means million cubic feet. Only the later storm and forecast tests have measured vertical
                changes.
              </p>
            </>
          )}
        </section>
      </div>
      <details className="fCard rrDetail">
        <summary>Severity, uncertainty and decision rules</summary>
        <h3>
          {methods[method]} · {site < 0 ? 'All four reservoirs' : sites55[site]}
        </h3>
        <p>
          {a.severe[1] ? (
            <>
              The method caught {a.severe[0]} of {a.severe[1]} gains of 3% or more.
            </>
          ) : (
            'No gains reached 3%.'
          )}{' '}
          The weighted error cost is {a.cost} (five per miss, one per false flag). This cost is illustrative.
        </p>
        <p>
          {a.high[3]
            ? `Water height rose at least 0.50 ft on ${a.high[1]} of ${a.high[3]} paired site-days. This storage rule flagged ${a.high[0]} of those and flagged ${a.high[2]} other days.`
            : 'Reported heights unavailable for this period.'}
        </p>
        {method >= 3 && method <= 5 && (
          <p>
            Mean squared probability error (Brier score) is {a.brier?.toFixed(5) ?? 'Unknown'}. Lower is better.
          </p>
        )}
        {w.ci && (
          <p>
            Across all sites the 95% interval for improvement from adding rain is{' '}
            {w.ci.dry.map((u) => u.toFixed(5)).join(' to ')} over {w.ci.blocks} paired calendar blocks. Zero lies
            inside this interval.
          </p>
        )}
        <p>
          {index < 4
            ? 'The first two periods use the historical storage archive. The next two use daily reports around selected storms.'
            : index < 6
              ? 'The second trial requires space for a 1% gain and either 25 mm of local rain or a continuing rise with inflow above outflow. The comparison removes the flow condition.'
              : 'Room means the reference volume can accommodate a 1% gain. The last trial requires room and either a model flag or at least 25 mm mean regional rainfall forecast from GFS and ECMWF at a 48-hour offset. Negative hourly inputs excluded three dates across the two windows.'}
        </p>
        <p>
          The cutoffs are for retrospective study. A next report has no verified publication lead time. Sources
          include CMWSSB, Sudalai Rajkumar’s Chennai Water Management v5 and Open-Meteo.
        </p>
        <button
          onClick={() => {
            check(primary)
            select(0)
          }}
        >
          Restore trial method
        </button>
      </details>
    </>
  )
}

function SurveyCard() {
  const [data, set] = useState<Survey>(blank55)
  const [result, show] = useState<ReturnType<typeof survey55> | null>(null)
  function patch(x: Partial<Survey>) {
    set((prev) => ({ ...prev, ...x }))
    show(null)
  }
  function input(k: keyof typeof fields55) {
    return (
      <label key={k}>
        {fields55[k]}
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={data[k]}
          onChange={(e) => patch({ [k]: e.target.value })}
        />
      </label>
    )
  }
  return (
    <form
      className="fCard rrSurvey"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault()
        show(survey55(data, Date.now()))
      }}
    >
      <div className="fCap">Local field check · Manual measurements</div>
      <h2>Does the street measurement agree?</h2>
      <p>
        Use a surveyed checkpoint and an independent road depth measurement from the same time. Use centimetres
        above one local reference. Reservoir heights and anonymous sensor readings cannot be used here.
      </p>
      <div className="stFields">
        <label>
          Survey time (IST)
          <input type="datetime-local" value={data.stamp} onChange={(e) => patch({ stamp: e.target.value })} />
        </label>
        {input('ground')}
        {input('level')}
        {input('depth')}
        {input('tolerance')}
        {input('rain')}
      </div>
      <small>
        Rain is optional context. Depth and the uncertainty bound are required. Each elevation can vary by that
        bound, so their difference can vary by twice the bound.
      </small>
      <details className="rrDetail">
        <summary>Optional linked outlet and downstream measurements</summary>
        <p>
          Only use the connected outfall surveyed to this same reference. Supply all three elevations together.
          Measured discharge and verified design capacity are an optional pair.
        </p>
        <div className="stFields">
          {input('invert')}
          {input('crown')}
          {input('tail')}
          {input('flow')}
          {input('capacity')}
        </div>
      </details>
      <label className="stCheck">
        <input type="checkbox" checked={data.confirmed} onChange={(e) => patch({ confirmed: e.target.checked })} />
        I checked the location, common height reference, simultaneous observations and any outlet connection.
      </label>
      <div className="acChoices">
        <button type="submit">Compare measurements</button>
        <button type="button" onClick={() => patch(blank55)}>
          Clear readings
        </button>
      </div>
      {result &&
        ('error' in result ? (
          <p className="acNote" role="alert">
            {result.error}
          </p>
        ) : (
          <div className="rrFocus" role="status">
            <h3>{result.agreement ? 'Measurement intervals overlap' : 'Disagreement · Recheck the survey'}</h3>
            <p>
              Depth implied by the surveyed elevations is {result.low.toFixed(1)}–{result.high.toFixed(1)} cm. The
              independent depth reading is {data.depth} cm.
            </p>
            <p>
              Downstream water at the outlet · {result.outlet ?? 'Unknown'}.{' '}
              {result.load !== null ? 'Measured flow is ' + result.load.toFixed(1) + '% of design capacity.' : ''}
            </p>
            <p>
              Prior-hour local rain · {result.rain === null ? 'Unknown' : result.rain + ' mm'}. This comparison
              cannot certify drainage, current flooding or road access.
            </p>
          </div>
        ))}
      <small>
        Temporary only. Leaving the form clears it. No measurements enter the export, routing or forecast book.
      </small>
    </form>
  )
}

export function Rapid() {
  const [survey, set] = useState(false)
  return (
    <>
      <section className="fCard rrTitle">
        <div className="fLine">
          <div>
            <div className="fCap">V5.5 · Chennai</div>
            <h2>Rapid rises</h2>
          </div>
          <button onClick={() => download('V5.5-reservoir-review.txt', report55())}>
            <Download />
            Export study results
          </button>
        </div>
        <div className="acChoices">
          <button aria-pressed={!survey} onClick={() => set(false)}>
            <ChartNoAxesCombined />
            Historical results
          </button>
          <button aria-pressed={survey} onClick={() => set(true)}>
            <Ruler />
            Street measurement
          </button>
        </div>
      </section>
      {survey ? <SurveyCard /> : <History />}
    </>
  )
}
