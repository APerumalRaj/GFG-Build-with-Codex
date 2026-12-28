import { useMemo, useState } from 'react'
import { Activity, ArrowUpRight, ArrowRight, Download, Map, Clock3, ShieldAlert } from 'lucide-react'
import data from '../../data/flow/history51.json'
import snapshots from '../../data/flow/decisions51.json'
import {
  actions,
  cases,
  review,
  choose,
  setupFor,
  exportReview,
  optionName,
  range,
  audit,
  auditSource,
  auditTiming,
  agsSource,
  secondSource,
  type Trial,
} from './decision'
import { fitRain, scoreWindow, transfer } from './feedback'
import { fmt, type Setup } from './core'
import { download } from './controls'
import './review.css'

const pct = (n: number) => (100 * n).toFixed(2) + '%'
const stress = snapshots.stress as Trial[]
const limit = snapshots.limit
const source = (url: string, name: string) => (
  <a href={url} target="_blank" rel="noopener noreferrer">
    {name} <ArrowUpRight aria-hidden="true" />
  </a>
)
type Load = { load: (s: Setup) => void }

export function Review({ load }: Load) {
  const [learning, show] = useState(false)
  return (
    <div className="rv">
      <div className="fTitle">
        <div>
          <div className="fCap">Chennai · After-action review</div>
          <h1>{learning ? 'Did the corrections help?' : 'Would we make the same call?'}</h1>
        </div>
        <div className="fRow">
          <button aria-pressed={!learning} onClick={() => show(false)}>
            Decision cases
          </button>
          <button aria-pressed={learning} onClick={() => show(true)}>
            <Activity /> Learning results
          </button>
        </div>
      </div>
      {learning ? <Learning /> : <Decisions load={load} />}
    </div>
  )
}

function Decisions({ load }: Load) {
  const [index, pick] = useState(0)
  const item = cases[index]
  const history = snapshots.runs.find((r) => r.day === item.day)!.rows as Trial[]
  const result = review(history, limit, item.proxy, item.local)
  const archive = data.runs.find((r) => r.day === item.day)!
  const [hypothetical, toggle] = useState(false)
  const [variant, change] = useState(0)
  const [policy, setPolicy] = useState<number>(0)
  const rows = hypothetical ? stress : history
  const view = hypothetical ? choose(stress, limit) : result
  const active = rows[variant]
  const action = active.plans[policy]
  const difference = rows.map((t) => t.plans[0].stranded - t.plans[2].stranded)
  function open() {
    const scenario = setupFor(archive, active.forecast, active.layer, active.background, policy)
    const notice = hypothetical
      ? 'Hypothetical storm. Even the combined reduction left trips without a route. No actual outcomes were observed.'
      : result.notice
    load({ ...scenario, replay: { ...scenario.replay!, notice } })
  }
  const when = hypothetical ? 'Hypothetical exercise' : 'Archived inputs'
  return (
    <>
      <div className="fLine">
        <div className="fRow">
          {cases.map((c, k) => (
            <button
              key={c.day}
              aria-pressed={index === k}
              onClick={() => {
                pick(k)
                change(0)
                toggle(false)
                setPolicy(0)
              }}
            >
              {c.label}
            </button>
          ))}
        </div>
        <button
          onClick={() => download('review-' + item.day + '.txt', exportReview(item, history, limit, stress))}
        >
          <Download /> Export case
        </button>
      </div>
      <section className="rvSummary" aria-live="polite">
        <div>
          <div className="fCap">01 · Reported decision</div>
          <h2>{item.action}</h2>
          <p>{item.record}</p>
          {source(item.url, 'Decision report')}
        </div>
        <div>
          <div className="fCap">02 · Independent traffic test</div>
          <h2>
            {optionName(result.preferred)}
            {result.veto ? ' · withheld' : ''}
          </h2>
          <p>
            Normal travel passed {result.options[0].pass} of 12 traffic scenarios. The test excludes official
            choices and later reports.
          </p>
          <b>{range([Math.min(...volumeFor(history)), Math.max(...volumeFor(history))])} mm modelled by 07:30</b>
        </div>
        <div className={result.veto ? 'rvCaution' : ''}>
          <div className="fCap">03 · Later evidence</div>
          <h2>{result.status}</h2>
          {result.flags !== null && <strong>{result.flags}/12 flagged AGS Colony by 10:30 IST.</strong>}
          <p>{item.outcome}</p>
          {result.flags !== null && (
            <div className="fRow">
              {source(agsSource, 'Local report')}
              {source(secondSource, 'Second report')}
            </div>
          )}
        </div>
      </section>
      <section className="rvLesson">
        <ShieldAlert aria-hidden="true" />
        <div>
          <h3>What to improve</h3>
          <p>{result.lesson}</p>
          <strong>Evidence is insufficient to declare the decision right or wrong.</strong>
        </div>
      </section>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">Velachery · 07:30 IST · H+19</div>
            <h2>Compare three travel plans</h2>
          </div>
          <div className="fRow">
            {['Archived inputs', '100 mm stress test'].map((text, i) => (
              <button
                key={text}
                aria-pressed={hypothetical === !!i}
                onClick={() => {
                  toggle(!!i)
                  change(0)
                  setPolicy(0)
                }}
              >
                {text}
              </button>
            ))}
          </div>
        </div>
        <p>
          {hypothetical
            ? 'Separate hypothetical storm. Uniform 100 mm over six hours ending at 07:30. No observed outcome.'
            : 'Two Open-Meteo runs initialized ' +
              archive.init +
              ' at 00 UTC and their hourly mean. The exact information available to officials is unknown.'}{' '}
          Two drain maps, each with 0 or 3 mm/h background removal. Start dry with an assumed 24 mm of prior rain.
        </p>
        <div className="rvChoices">
          {view.options.map((o) => (
            <article key={o.index} className={!hypothetical && o.index === result.conclusion ? 'rvBest' : ''}>
              <div className="fCap">
                {o.pass} / {rows.length} pass {o.index === view.preferred ? ' · Traffic test only' : ''}
              </div>
              <h3>{optionName(o.index)}</h3>
              <dl>
                {[
                  ['Trips removed', fmt(o.removed)],
                  ['Trips without a route', range(o.stranded)],
                  ['Overloaded segments', range(o.over)],
                  ['Unmatched requests', range(o.gap)],
                ].map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              {!hypothetical && item.proxy === o.index && (
                <span className="fPill">Approximation of reported plan</span>
              )}
            </article>
          ))}
        </div>
        <p>
          <b>
            {when} ·{' '}
            {hypothetical ? optionName(view.preferred) : result.veto ? 'Result withheld' : 'Outcome uncertain'}.
          </b>{' '}
          The traffic test seeks the smallest trip reduction that leaves no trip without a route and at most{' '}
          {limit} overloaded segments, the dry reference, in every variant. The rule tests traffic only. Counts use
          assumed demand and rounded local shares.
        </p>
        {!hypothetical && (
          <p className="rvWarning">
            <b>Matched comparison</b> · {result.tradeoff} {result.notice}
          </p>
        )}
        {hypothetical && (
          <p className="rvWarning">
            Compared with normal travel, removing 1,525 planned trips leaves{' '}
            {range([Math.min(...difference), Math.max(...difference)])} fewer without a route across matched runs.
            Suppressing journeys does not reopen roads. Check isolated areas and shelter access separately.
          </p>
        )}
        <div className="rvScenario">
          <label>
            Replay variant
            <select value={variant} onChange={(e) => change(+e.target.value)}>
              {rows.map((t, i) => (
                <option key={i} value={i}>
                  {t.forecast} · {t.layer === 'survey' ? 'As drawn' : 'Inferred links'} · {t.background} mm/h
                </option>
              ))}
            </select>
          </label>
          <label>
            Travel plan
            <select value={policy} onChange={(e) => setPolicy(+e.target.value)}>
              {actions.map((a, i) => (
                <option key={i} value={i}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <button className="fPrimary" onClick={open}>
            <Map /> Open on map <ArrowRight />
          </button>
        </div>
        <p aria-live="polite">
          {active.mm} mm by H+19 · {fmt(active.excluded)} excluded segments · {fmt(action.stranded)} trips without
          a route · {fmt(action.gap)} unmatched shelter requests. Opening replaces the current drill. The forecast
          log stays separate.
        </p>
        <details>
          <summary>How to interpret these comparisons</summary>
          <p>
            Assume 450 school and 1,600 office trips. A closure is approximated by a 90% school trip reduction. The
            combined alternative also removes 70% of office travel. No actual trip reductions were measured. A
            closed facility, an inaccessible route and a cancelled journey mean different things.
          </p>
          <p>
            Each alternative uses the same water simulation for a given input. The AGS check looks for at least one
            high land cell (30 mm modelled excess) from the start through H+22. The local report provides a
            location only. A miss in any variant blocks confidence. Missing reports leave outcomes unknown. No
            inferred savings in lives, damage or evacuation time.
          </p>
        </details>
      </section>
      <Timing />
    </>
  )
}
function volumeFor(rows: Trial[]) {
  return rows.map((t) => t.mm)
}
function Timing() {
  const [contact, change] = useState('2015-11-28')
  const valid = /^\d{4}-\d\d-\d\d$/.test(contact) && contact >= '0001-01-01'
  const check = auditTiming(valid ? contact : null, '2015-12-01', 3)
  return (
    <section className="fCard rvAudit">
      <div>
        <div className="fCap">Process audit · Tamil Nadu · 1 Dec 2015</div>
        <h2>
          <Clock3 /> Rescue notice fell short by {audit.shortfall} calendar days
        </h2>
        <p>
          India’s national audit records state contact with the NDRF director on 1 December after flooding and
          cites a three-day advance notice guideline. Against 1 December, that puts the notice benchmark at 28
          November.
        </p>
        <p>
          <b>Improvement</b> · Start a readiness check when warnings warrant it, notify rescue coordinators early
          and record acknowledgement. Available evidence cannot establish what was known on 28 November, the exact
          deployment time or harm prevented.
        </p>
        {source(auditSource, 'CAG report 4 of 2017 · Chapter 6 §6.4.1')}
      </div>
      <div>
        <h3>Try a different notice date</h3>
        <p>Hypothetical only. The record stays unchanged.</p>
        <label>
          Contact date
          <input
            type="date"
            value={contact}
            min="0001-01-01"
            max="9999-12-31"
            onChange={(e) => change(e.target.value)}
          />
        </label>
        <p role="status">
          {!valid
            ? 'Date unknown. No conclusion.'
            : check.status === 'met'
              ? 'Meets the notice benchmark.'
              : 'Falls short by ' + check.shortfall + ' calendar days.'}
        </p>
      </div>
    </section>
  )
}

function Learning() {
  const a = useMemo(() => fitRain(data.windows), [])
  const b = useMemo(() => transfer(data.kochi), [])
  const scores = useMemo(() => (['first', 'second'] as const).map((key) => scoreWindow(a.predictions, key)!), [a])
  const [kochi, toggle] = useState(false)
  const [index, pick] = useState(() =>
    Math.max(
      0,
      a.steps.findIndex((t) => t.y === 1),
    ),
  )
  const step = a.steps[index]
  const counts = kochi ? b.counts : a.counts
  const passed = (key: string) => counts[key].n - counts[key].missing
  const dropped = Object.values(counts).reduce((s, k) => s + k.missing, 0)
  const [changed, subset] = useState(false)
  const select = changed ? 'changed' : 'all'
  const results = kochi ? b.comparisons.map((c) => c.vsInitial!) : scores
  const totals = (key: 'learner' | 'fixed', metric: 'hits' | 'extra' | 'misses') =>
    results.reduce((v, row) => v + row[key][metric], 0)
  const detected = totals('learner', 'hits')
  const positives = detected + totals('learner', 'misses')
  const improved = (p: 'june' | 'later') =>
    data.water.filter((w) => w[p][select].learned < w[p][select].unchanged).length
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">01 · Six-hour rain reports · 2026</div>
            <h2>{kochi ? 'Kochi · VOCI' : 'Chennai · VOMM'}</h2>
          </div>
          <div className="fRow">
            <button aria-pressed={!kochi} onClick={() => toggle(false)}>
              Chennai airport
            </button>
            <button aria-pressed={kochi} onClick={() => toggle(true)}>
              Kochi airport
            </button>
          </div>
        </div>
        <p>
          {kochi
            ? 'A revised model learns from paired forecast amounts and time of day. Compare the initial fit and the refit at a 20% flag threshold.'
            : 'Compare a fixed probability by rain amount and model agreement with a correction based on recent errors. Both flag at 50%.'}{' '}
          The target is a current rain code in at least one of twelve airport reports. Station observations cannot
          confirm street flooding. Compare within each city only.
        </p>
        <div className="rvBand" aria-live="polite">
          <div>
            Rain windows detected
            <b>
              {totals('fixed', 'hits')} → {detected} of {positives}
            </b>
          </div>
          <div>
            Rain windows missed
            <b>
              {totals('fixed', 'misses')} → {positives - detected}
            </b>
          </div>
          <div>
            False flags
            <b>
              {totals('fixed', 'extra')} → {totals('learner', 'extra')}
            </b>
          </div>
          <div>
            Use in routing<b>Withheld</b>
          </div>
        </div>
        <p>
          {passed('initial')} training windows from 2 Jan to 29 May · {passed('feedback')} feedback windows from 1
          Jun to 29 Jul · frozen 1 Aug. Excluded {dropped} missing or ambiguous windows and{' '}
          {kochi ? data.invalidKochi.length : data.invalidForecast.length} invalid forecast windows. Four buffer
          days and ten days around the decision cases stayed out of evaluation.
        </p>
        <div className="rvPeriods">
          {results.map((r, i) => (
            <div key={i}>
              <div className="fCap">
                {i ? '1 Oct – 14 Dec' : '1 Aug – 30 Sep'} · {r.learner.n} scored
              </div>
              <h3>
                {r.fixed.brier.toFixed(5)} → {r.learner.brier.toFixed(5)}
              </h3>
              <p>
                Brier loss before and after feedback. Lower is better. Hits {r.fixed.hits} → {r.learner.hits},
                false flags {r.fixed.extra} → {r.learner.extra}.
              </p>
              <b>
                Gain interval [{r.low.toFixed(4)}, {r.high.toFixed(4)}]
              </b>
            </div>
          ))}
        </div>
        <p>
          <b>Why hold it back?</b> Both weekly resampling intervals include zero.{' '}
          {kochi
            ? 'Additional detections came with more false flags. This separate trial does not show improvement in Chennai.'
            : 'A small average loss reduction came with more misses. This triggered the separate Kochi trial.'}{' '}
          Reconsider only with new independent data. Hydraulics and the daily forecast book are unchanged.
        </p>
        <details>
          <summary>Sources and evaluation rules</summary>
          <p>
            Open-Meteo GFS and ECMWF, each hour at 24 hours lead, paired with Iowa Environmental Mesonet airport
            messages. Chennai uses the pilot forecast point near the airport. The Kochi pair uses its own location.
            A 95% interval uses 2,000 paired seven-day block resamples. Both periods must gain at least 0.02 with a
            positive lower bound and no additional misses. Qualification would still require independent flood
            validation.
          </p>
          <div className="fRow">
            {source('https://open-meteo.com/en/docs/previous-runs-api', 'Open-Meteo')}
            {source('https://mesonet.agron.iastate.edu/request/download.phtml', 'IEM airport archive')}
          </div>
        </details>
      </section>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">02 · Chennai correction history</div>
            <h2>Inspect one update</h2>
          </div>
          <label>
            Feedback window · IST
            <select value={index} onChange={(e) => pick(+e.target.value)}>
              {a.steps.map((s, i) => (
                <option key={s.start} value={i}>
                  {s.start.replace('T', ' ')} · {s.y ? 'Rain code' : 'No rain code'}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="rvBand rvLight" aria-live="polite">
          <div>
            Before report<b>{pct(step.p)}</b>
          </div>
          <div>
            Observed at airport<b>{step.y ? 'Rain code' : 'No rain code'}</b>
          </div>
          <div>
            Signed error
            <b>
              {step.error > 0 ? '+' : ''}
              {step.error.toFixed(3)}
            </b>
          </div>
          <div>
            Isolated update<b>{pct(step.after)}</b>
          </div>
        </div>
        <p>
          GFS {step.g} mm · ECMWF {step.e} mm. The correction combines 12 prior examples’ worth of weight with{' '}
          {step.n} eligible recent reports for similar forecasts. Adding only this outcome would{' '}
          {step.error > 0 ? 'raise' : 'lower'} the estimate. An actual later prediction waits 48 hours after the
          window ends, drops records older than 60 days and includes other eligible reports. Test results never
          train this fit.
        </p>
      </section>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">03 · Chennai subway instruments</div>
            <h2>Can a recent change predict the next hour?</h2>
          </div>
          <div className="fRow">
            <button aria-pressed={!changed} onClick={() => subset(false)}>
              All readings
            </button>
            <button aria-pressed={changed} onClick={() => subset(true)}>
              Changes only
            </button>
          </div>
        </div>
        <p>
          Mean absolute error for holding the last reading → learning from the previous half-hour change. Lower is
          better. Trained March–May. Improved at {improved('june')}/4 stations in June and {improved('later')}/4 in
          the later period.
        </p>
        <div className="rvSensors">
          {data.water.map((w) => (
            <article key={w.name}>
              <h3>{w.name}</h3>
              <p>{w.train} training pairs</p>
              {(['june', 'later'] as const).map((k) => {
                const m = w[k][select]
                return (
                  <div key={k}>
                    <p>
                      {k === 'june' ? 'June' : '1 Jul – 17 Aug'} · {m.n} pairs
                    </p>
                    <b>
                      {m.unchanged.toFixed(5)} → {m.learned.toFixed(5)}
                    </b>
                    <p>
                      {m.better} better · {m.worse} worse · {m.n - m.better - m.worse} tied
                    </p>
                  </div>
                )
              })}
            </article>
          ))}
        </div>
        <p>
          Every station falls short of 30 changed examples in at least one period. Instrument units and reference
          are unverified. A sensor change cannot establish that a road was passable.
        </p>
        {source(
          'https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions',
          'Chennai DSS archive via CashlessConsumer',
        )}
      </section>
    </>
  )
}
