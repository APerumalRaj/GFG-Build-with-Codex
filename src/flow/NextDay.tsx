import { useState } from 'react'
import { Download, Calculator, ChartColumn, ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { download } from './controls'
import { localDay } from './learn'
import {
  type Station54,
  type Period54,
  type Slice54,
  stations54,
  keys54,
  parts54,
  instrument54,
  stats54,
  locked54,
  summary54 as totals,
  methods54,
  periods54,
  rules54,
  slices54,
  manual54,
  slots54,
  summaryCase,
  relative54,
  report54,
  fixed54 as num,
  tally54,
} from './levels54'
import './nextDay.css'

function Totals() {
  const [lower, tied, higher] = tally54(0)
  const extremes = tally54(2, 'large')
  return (
    <section className="fCard nxIntro">
      <div className="fLine">
        <div>
          <div className="fCap">Chennai · 24-hour instrument study</div>
          <h2>Did next-day estimates improve?</h2>
        </div>
        <button onClick={() => download('CrisisRoute-V5.4-study.txt', report54())}>
          <Download />
          Export results
        </button>
      </div>
      <div className="nxTotals">
        <div>
          <small>Paired days across sites</small>
          <strong>
            {totals.n} <span>/ {totals.possible}</span>
          </strong>
        </div>
        <div>
          <small>Lower error than V5.3 with rain</small>
          <strong>
            {tally54(2)[0]} <span>/ {totals.available} comparisons</span>
          </strong>
        </div>
        <div>
          <small>Error vs latest reading</small>
          <b>
            {lower} lower · {tied} tied · {higher} higher
          </b>
          <div className="nxRibbon" aria-hidden="true">
            {[lower, tied, higher].map((v, i) => (
              <i key={i} style={{ flex: v }} />
            ))}
          </div>
        </div>
        <div>
          <small>Sites meeting both tests</small>
          <strong>
            {totals.sites} <span>/ {stations54.length}</span>
          </strong>
        </div>
      </div>
      <p>
        Only MGR Canal passed the research screen in both periods. One comparison lacked data. For large changes,
        V5.4 had higher error than V5.3 with rain in {extremes[2]} of {extremes.reduce((a, b) => a + b, 0)}{' '}
        comparisons with data. These readings cannot establish street flooding or safe passage.
      </p>
    </section>
  )
}
function Pick({ id, pick }: { id: Station54; pick: (id: Station54) => void }) {
  return (
    <section className="fCard nxPick">
      <h2>Choose an instrument</h2>
      <p>V5.4 error vs the latest reading, all pairs</p>
      <div className="nxColumns" aria-hidden="true">
        <span>Site</span>
        <span>May–Jun</span>
        <span>Jul–Aug</span>
      </div>
      <div className="nxSites">
        {stations54.map((k) => (
          <button key={k} onClick={() => pick(k)} aria-pressed={id === k}>
            <span>{instrument54(k)}</span>
            {keys54.map((p) => {
              const v = stats54[k][p].mae
              if (!v) return <span key={p}>No data</span>
              const text = relative54(v[0], v[6])
              const Icon = v[0] === v[6] ? Minus : v[0] > v[6] ? ArrowDownRight : ArrowUpRight
              return (
                <span key={p} className={v[0] === v[6] ? 'nxTie' : v[0] > v[6] ? 'nxGood' : 'nxBad'}>
                  <Icon />
                  {text === 'Same error' ? 'Tied' : text}
                </span>
              )
            })}
          </button>
        ))}
      </div>
      <p>
        Lower error is better. Each column compares the same dates for both methods. Values use each instrument’s
        own scale.
      </p>
    </section>
  )
}

function Results({ id }: { id: Station54 }) {
  const [p, period] = useState<Period54>('B')
  const [slice, select] = useState<Slice54>('all')
  const site = stats54[id][p],
    rule = locked54[id]
  const { n, values } = summaryCase(site, slice)
  const show = [0, 2, 3, 6]
  const max = values ? Math.max(...show.map((j) => values[j])) : 0
  const full = slice === 'all'
  const actual = site.n + site.bad.issue + site.bad.target + site.bad.forecast
  const ci = site.ci[0]
  const both = keys54.every((q) => stats54[id][q].passed)
  return (
    <>
      <div className="fLine nxHeader">
        <div>
          <div className="fCap">11:00 IST to 11:00 IST</div>
          <h2>{instrument54(id)}</h2>
        </div>
        <span className="acTag">
          {both ? 'Research only · both periods met' : 'Research only · evidence insufficient'}
        </span>
      </div>
      <div className="fLine nxFilters">
        <div role="group" aria-label="Test period" className="acChoices">
          {keys54.map((k) => (
            <button key={k} onClick={() => period(k)} aria-pressed={p === k}>
              {periods54[k]}
            </button>
          ))}
        </div>
        <select aria-label="Cases to compare" value={slice} onChange={(e) => select(e.target.value as Slice54)}>
          {parts54.map((k) => (
            <option key={k} value={k}>
              {slices54[k]}
            </option>
          ))}
        </select>
      </div>
      <div aria-live="polite">
        <div className="nxScope">
          <strong>Mean absolute error</strong>
          <span>
            {n} of {site.n} paired days · {actual} possible
          </span>
        </div>
        {values ? (
          <>
            <div className="nxBars">
              {show.map((j) => (
                <div key={j}>
                  <div>
                    <span>
                      {methods54[j]}
                      {j === 6 ? ' · ' + rules54[rule.rule] : ''}
                    </span>
                    <b>{num(values[j])}</b>
                  </div>
                  <div className="nxTrack">
                    <i style={{ width: max > 0 ? (100 * values[j]) / max + '%' : '0%' }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="nxDelta">
              {[0, 2].map((j) => (
                <div key={j}>
                  <small>V5.4 vs {methods54[j].toLowerCase()}</small>
                  <strong className={values[6] < values[j] ? 'nxGood' : values[6] > values[j] ? 'nxBad' : 'nxTie'}>
                    {relative54(values[j], values[6])}
                  </strong>
                </div>
              ))}
            </div>
            {full && site.maximum && (
              <p>
                <b>Largest miss</b> · V5.4 {num(site.maximum[6])} vs latest reading {num(site.maximum[0])}. All
                errors use this instrument’s native units.
              </p>
            )}
            {full && ci ? (
              <p>
                Across {site.blocks} weekly blocks, the 95% interval for error reduction from the latest reading
                was {num(ci[0])} to {num(ci[1])}.{' '}
                {ci[0] <= 0 && ci[1] >= 0
                  ? 'It includes zero. A benefit is uncertain.'
                  : 'This interval describes this period only.'}
              </p>
            ) : (
              <p>Small subsets can be misleading. Only all paired days count toward the research screen.</p>
            )}
          </>
        ) : (
          <div className="acNote">
            {site.n
              ? 'No matching cases for this filter. Try all paired days.'
              : 'No paired days. This instrument could not be evaluated during this period.'}
          </div>
        )}
      </div>
      {slice === 'wet' && (
        <p>
          All six sites share one regional weather signal. This filter uses an average forecast of at least 5 mm.
          Actual rainfall is unknown.
        </p>
      )}
      {slice === 'large' && (
        <p>
          Includes nonzero changes of at least {num(rule.train.p90)} in native units, the training 90th percentile.
        </p>
      )}
      {slice === 'nonzero' && (
        <p>
          Excludes a zero at 10:00 or 11:00 on the issue day or at the next reading. Zero does not mean a dry
          street.
        </p>
      )}
      <details className="stDetails">
        <summary>Missing data, largest errors and other methods</summary>
        <p>
          {site.bad.issue} unusable starting readings · {site.bad.target} missing targets · {site.bad.forecast}{' '}
          unusable forecasts. {site.changed} of {site.n} paired readings changed.
        </p>
        {site.maximum && site.p90 && (
          <p>
            Across all paired days, V5.4’s largest error was {num(site.maximum[6])} vs {num(site.maximum[0])} for
            the latest reading. Its 90th percentile error was {num(site.p90[6])} vs {num(site.p90[0])}.
          </p>
        )}
        {values &&
          [1, 4, 5].map((j) => (
            <div key={j} className="stEvent">
              <span>
                {methods54[j]} · {slices54[slice]}
              </span>
              <b>{num(values[j])}</b>
            </div>
          ))}
        <p>
          All six locations returned a single shared forecast series. A nearby rain gauge with matching observation
          times was unavailable. This is an archive replay with unknown receipt times.
        </p>
      </details>
      <details className="stDetails">
        <summary>How the rule was chosen</summary>
        <p>
          Trained on {rule.train.n} pairs from 26 February to 6 April 2026. Checked on {rule.cal.n} later pairs
          from 11 April to 8 May. The training choice was {rules54[rule.candidate].toLowerCase()}.{' '}
          {rule.reason === 'calibrated'
            ? 'It met the calibration requirements.'
            : rule.reason === 'reference'
              ? 'The latest reading won during training.'
              : 'It did not clear the calibration checks. The latest reading was retained.'}
        </p>
        <p>
          We froze the choice before the May–August tests. Each period needs 20 pairs, 10 changes and four weekly
          blocks. Error must be at least 10% lower than both the latest reading and V5.3 with rain. Both paired 95%
          intervals must be above zero, with no increase in error on changing days.
        </p>
        <p>
          These exploratory intervals use 4,000 weekly resamples without adjustment for multiple sites. They cannot
          establish reliability in new storms.
        </p>
      </details>
    </>
  )
}
const empty = () => Array<string>(11).fill('')
function Manual({ id }: { id: Station54 }) {
  const [day, date] = useState('')
  const [entries, edit] = useState(empty)
  const [result, show] = useState<ReturnType<typeof manual54> | null>(null)
  const [problem, fail] = useState('')
  const rule = locked54[id].rule
  function clear() {
    fail('')
    show(null)
  }
  function change(d: string) {
    clear()
    edit(empty())
    date(d)
  }
  const current = localDay(Date.now() - 11 * 3600000)
  const labels = slots54(/^20\d\d-\d\d-\d\d$/.test(day) ? day : '')
  function run() {
    clear()
    try {
      show(manual54(id, day, entries, Date.now()))
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Check the readings.')
    }
  }
  function input(i: number) {
    return (
      <label key={i}>
        {labels[i]}
        {i === 0 || i === 4 ? ' *' : ''}
        <input
          type="text"
          autoComplete="off"
          spellCheck="false"
          maxLength={15}
          value={entries[i]}
          onChange={(e) => {
            clear()
            edit(entries.map((v, j) => (j === i ? e.target.value : v)))
          }}
        />
      </label>
    )
  }
  return (
    <form
      className="nxManual"
      onSubmit={(e) => {
        e.preventDefault()
        run()
      }}
      noValidate
    >
      <div className="fLine">
        <h2>{instrument54(id)}</h2>
        <span className="acTag">Private · calculation only</span>
      </div>
      <p>
        Use one instrument’s native readings. Enter the two required times (*) and leave missing values blank.
        Changing the date, instrument or view clears this form. Nothing is saved or sent.
      </p>
      <div className="nxDay">
        <label>
          Issue date
          <input type="date" min="2000-01-01" max={current} value={day} onChange={(e) => change(e.target.value)} />
        </label>
        <div>
          <small>Frozen V5.4 rule</small>
          <b>{rules54[rule]}</b>
        </div>
      </div>
      <h3>Issue morning · IST</h3>
      <div className="nxInputs">{[0, 1, 2, 3, 4].map(input)}</div>
      {rule === 1 || rule === 3 ? (
        <>
          <h3>Previous six days · IST</h3>
          <div className="nxInputs nxHistory">{[5, 6, 7, 8, 9, 10].map(input)}</div>
        </>
      ) : null}
      <p>
        {rule === 0
          ? 'Uses the latest reading. Additional samples only check for zeros or a flat series.'
          : rule === 1
            ? 'The weekly median needs at least four days, including the issue date.'
            : 'The hourly median needs at least three samples, including both required times.'}{' '}
        With too few samples the estimate keeps the latest reading.
      </p>
      <div className="fLine">
        <button className="fPrimary" type="submit">
          Estimate next reading
        </button>
        <button type="button" onClick={() => change('')}>
          Reset readings
        </button>
      </div>
      {problem && (
        <div role="alert" className="acNote">
          {problem}
        </div>
      )}
      {result && (
        <div className="nxResult" role="status">
          <small>Estimate for {result.target} at 11:00 IST</small>
          <strong>{num(result.value)}</strong> native units
          <p>
            {result.fallback
              ? 'Fallback · too few samples. Using the latest reading.'
              : rules54[result.rule] + '.'}{' '}
            Latest reading {num(result.current)}.
          </p>
          {result.zero && <p>A zero was entered. Check instrument health. This cannot establish a dry road.</p>}
          {result.flat && <p>All supplied readings are identical. Confirm the sensor is working.</p>}
          <p>
            This is an offline calculation using data through 8 May 2026 to select the rule. It cannot verify a
            historical issue, warn of flooding or establish a travel route.
          </p>
        </div>
      )}
    </form>
  )
}
export function NextDay() {
  const [id, pick] = useState<Station54>('mgr')
  const [manual, mode] = useState(false)
  return (
    <>
      <Totals />
      <div className="nxSplit">
        <Pick id={id} pick={pick} />
        <section className="fCard nxPanel">
          <div className="nxMode acChoices">
            <button aria-pressed={!manual} onClick={() => mode(false)}>
              <ChartColumn />
              Study results
            </button>
            <button aria-pressed={manual} onClick={() => mode(true)}>
              <Calculator />
              Try a reading
            </button>
          </div>
          {manual ? <Manual key={id} id={id} /> : <Results id={id} />}
        </section>
      </div>
    </>
  )
}
