import { ProspectiveReview } from './ProspectiveReview'
import { useState } from 'react'
import { ArrowRight, Database, RotateCcw, FlaskConical, Download, ArrowDownToLine } from 'lucide-react'
import { WARNING } from '../engine'
import { areas, fmt } from './core'
import { coords } from '../pilot/model'
import { channel, localDay, learn, scores, effectiveLabels, eligibleLabels, evidenceCounts, sum, round, type Log, type Issue } from './learn'
import { validEvidence, amendmentReasons, type AmendmentReason, type Evidence } from './book'
import { download } from './controls'
import dev from '../../data/flow/develop.json'
import test from '../../data/flow/final.json'
import spatial from '../../data/flow/spatial.json'
import trial from '../../data/flow/drift.json'
const pct = (n: number) => (100 * n).toFixed(1) + '%'
const metric = (n: number | null) => (n === null ? 'Awaiting data' : n.toFixed(4))
export function Records({
  log,
  refresh,
  loading,
  write,
  load,
  hosted,
  unavailable,
}: {
  log: Log
  refresh: () => void
  loading: boolean
  write: (body: object) => Promise<boolean>
  load: (i: Issue) => void
  hosted: boolean
  unavailable: boolean
}) {
  const [choice, pick] = useState(''),
    [area, focus] = useState(5),
    [val, set] = useState(''),
    [confirmed, confirm] = useState(false),
    [source, setSource] = useState<'field' | 'official'>('field'),
    [ref, setRef] = useState(''),
    [amending, setAmending] = useState(false),
    [withdraw, setWithdraw] = useState(false),
    [reason, setReason] = useState<AmendmentReason>('incorrect-value')
  const evidence: Evidence = { kind: area === -1 ? 'gauge' : source, ref }
  const now = Date.now()
  const today = localDay(now),
    i = log.issues.find((j) => j.f.day === choice) ?? log.issues.at(-1)
  const { counts } = learn(log, now + 1),
    score = scores(log, now + 1)
  const effective = effectiveLabels(log, now + 1)
  const eligible = eligibleLabels(log, now + 1)
  const held = effective.length - eligible.length
  const reused = evidenceCounts(log).has(ref.toUpperCase())
  const recorded = (area: number) => effective.find((l) => l.day === i?.f.day && l.area === area)
  const observed = (area: number) => eligible.find((l) => l.day === i?.f.day && l.area === area)
  const selected = recorded(area)
  const original = log.labels.find((l) => l.day === i?.f.day && l.area === area)
  const amendments = (log.amendments ?? []).filter((l) => l.day === i?.f.day && l.area === area)
  const proxy = log.proxies.find((l) => l.day === i?.f.day)
  function reset() {
    set('')
    setRef('')
    setSource('field')
    confirm(false)
    setAmending(false)
    setWithdraw(false)
    setReason('incorrect-value')
  }
  return (
    <>
      <div className="fTitle">
        <div>
          <div className="fCap">{hosted ? 'Private site' : 'This browser'} · India time</div>
          <h1>Forecast log</h1>
          <p>Issues and replays use V4.1. Switching to V5 in the exercise preserves every original score.</p>
        </div>
        <div className="fRow">
          <button
            disabled={!log.issues.length}
            onClick={() =>
              download(
                'forecast-log.json',
                JSON.stringify(
                  {
                    warning: WARNING,
                    source: 'Open-Meteo CC BY 4.0, modified. Field outcomes as entered.',
                    log,
                  },
                  null,
                  2,
                ),
              )
            }
          >
            <Download />
            Export log
          </button>
          <button className="fPrimary" onClick={refresh} disabled={loading}>
            <ArrowDownToLine />
            {loading ? 'Checking…' : 'Save tomorrow'}
          </button>
        </div>
      </div>
      <div className="fStats">
        <div>
          Days saved<b>{log.issues.length}</b>One forecast per date
        </div>
        <div>
          Confirmed field checks<b>{sum(counts)}</b>
          {counts[1]} wet · {counts[0]} dry
        </div>
        <div>
          Field Brier loss<b>{metric(score.wet)}</b>Fixed model · {metric(score.fixed)}
        </div>
        <div>
          Rain Brier loss<b>{metric(score.rain)}</b>
          {score.nRain} gauge checks
        </div>
      </div>
      {held > 0 && (
        <p role="status">
          {held} held outside scoring and learning. Missing or reused evidence IDs count as unknown.
          Check the original reports before adding a correction with a new ID.
        </p>
      )}
      <section className="fCard">
        <h2>
          <Database />
          What changes after a mistake?
        </h2>
        <p>
          The daily run saves both forecast sources, simulation inputs, model weights and eight checkpoint scores.
          When a day ends, the log can compare rainfall with a later weather estimate. Only a confirmed wet or dry
          field check updates the experimental classifier. Lower Brier loss means smaller probability errors.
        </p>
        <p>
          Corrections preserve original outcomes and only affect future learning. Scores use the latest eligible
          outcome. Old predictions stay frozen. Experimental models have no influence on routes or allocations.{' '}
          {hosted
            ? 'The first successful save for each date is shared across your private site.'
            : 'The offline file needs internet for weather. Open it to save and check forecasts. Local records remain separate from the hosted log.'}
        </p>
      </section>
      {i ? (
        <>
          <section className="fCard">
            <div className="fLine">
              <select
                aria-label="Saved day"
                value={i.f.day}
                onChange={(e) => {
                  pick(e.target.value)
                  reset()
                }}
              >
                {log.issues
                  .slice()
                  .reverse()
                  .map((q) => (
                    <option key={q.f.day}>{q.f.day}</option>
                  ))}
              </select>
              <button onClick={() => load(i)}>
                Replay day <ArrowRight />
              </button>
            </div>
            <p>
              Saved{' '}
              {new Date(i.f.stamp).toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
              })}{' '}
              IST · {i.version} · {sum(i.counts)} field check
              {sum(i.counts) === 1 ? '' : 's'} at issue · {fmt(i.exposed)} maximum simultaneous exposure in the
              first 24 h. Default settings with no local blockage.
            </p>
            <div className="fStats">
              <div>
                GFS · first day<b>{i.g} mm</b>
              </div>
              <div>
                ECMWF · first day<b>{i.e} mm</b>
              </div>
              <div>
                Rain ≥5 mm · experimental<b>{pct(i.gauge)}</b>Anna University gauge target
              </div>
              <div>
                Later model estimate
                <b>{proxy ? proxy.total + ' mm' : 'Pending'}</b>
                {proxy
                  ? 'Mean forecast minus estimate ' + round((i.g + i.e) / 2 - proxy.total) + ' mm'
                  : 'Excluded from training'}
              </div>
            </div>
            <p>
              Gauge result · {observed(-1) ? observed(-1)!.value + ' mm' : 'Unknown'}. The later Open-Meteo
              estimate is a model comparison only. An incomplete day may remain unknown.
            </p>
            <div className="fScroll">
              <table>
                <thead>
                  <tr>
                    <th>Checkpoint</th>
                    <th>Peak excess</th>
                    <th>Fixed score</th>
                    <th>Learning score</th>
                    <th>Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {i.areas.map((z, k) => (
                    <tr key={k}>
                      <td>{areas[k].name}</td>
                      <td>{z.peak} mm</td>
                      <td>{pct(z.base)}</td>
                      <td>{pct(z.p)}</td>
                      <td>{observed(k) ? (observed(k)!.value ? 'Wet' : 'Dry') : 'Unknown'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              Scores are uncalibrated estimates of waterlogging at the checkpoint at any time that day. They start
              from assumed coefficients. They do not describe household risk.
            </p>
          </section>
          <section className="fCard">
            <h2>Record a verified result</h2>
            {i.f.day >= today ? (
              <p>This date is still open. Enter observations only after the full local day has ended.</p>
            ) : (
              <>
                <p>
                  Use the station’s local-day total or records covering the named checkpoint. A wet result needs
                  documented waterlogging. A dry result needs reliable all-day coverage. Missing or uncertain
                  records stay unknown.
                </p>
                <div className="fRow">
                  <select
                    aria-label="Observation target"
                    value={area}
                    onChange={(e) => {
                      focus(+e.target.value)
                      reset()
                    }}
                  >
                    <option value={-1}>Anna University · rain</option>
                    {areas.map((a, k) => (
                      <option key={k} value={k}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  {area !== -1 && <span>{coords(areas[area].pt)}</span>}
                  {original && !amending ? (
                    <div>
                      <b>
                        {!selected
                          ? 'Withdrawn · unknown'
                          : !observed(area)
                            ? 'Held · unknown'
                            : amendments.length
                              ? 'Recorded · amended'
                              : 'Recorded · locked'}
                      </b>
                      <p>
                        {selected?.evidence
                          ? selected.evidence.kind + ' · ' + selected.evidence.ref
                          : selected
                            ? 'Earlier attestation · evidence reference unavailable'
                            : 'No effective outcome'}
                      </p>
                      {amendments.length > 0 && (
                        <p>
                          {amendments.length} correction
                          {amendments.length === 1 ? '' : 's'} · original preserved
                        </p>
                      )}
                      <button
                        onClick={() => {
                          reset()
                          setAmending(true)
                        }}
                      >
                        Amend outcome
                      </button>
                    </div>
                  ) : amending && withdraw ? (
                    <span>Withdraw result to unknown</span>
                  ) : area === -1 ? (
                    <input
                      aria-label="Station total mm"
                      type="number"
                      placeholder="Station mm"
                      value={val}
                      min={0}
                      max={1500}
                      onChange={(e) => {
                        set(e.target.value)
                        confirm(false)
                      }}
                    />
                  ) : (
                    <select
                      aria-label="Field outcome"
                      value={val}
                      onChange={(e) => {
                        set(e.target.value)
                        confirm(false)
                      }}
                    >
                      <option value="">Unknown</option>
                      <option value="1">Wet</option>
                      <option value="0">Dry</option>
                    </select>
                  )}
                </div>
                {(!original || amending) && (
                  <>
                    <p>
                      Use an opaque ID for the underlying private record, such as CHECK-001. Keep supporting
                      material outside the site. Avoid names, addresses or personal information. This is an owner
                      attestation.
                    </p>
                    {amending && (
                      <div className="fFields">
                        <label>
                          Reason
                          <select
                            aria-label="Correction reason"
                            value={reason}
                            onChange={(e) => {
                              setReason(e.target.value as AmendmentReason)
                              confirm(false)
                            }}
                          >
                            {amendmentReasons.map((r) => (
                              <option key={r} value={r}>
                                {r.replaceAll('-', ' ')}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="fInline">
                          <input
                            type="checkbox"
                            checked={withdraw}
                            onChange={(e) => {
                              setWithdraw(e.target.checked)
                              confirm(false)
                            }}
                          />{' '}
                          Withdraw as unknown
                        </label>
                        <button onClick={reset}>Cancel correction</button>
                      </div>
                    )}
                    <div className="fFields">
                      {area !== -1 && (
                        <label>
                          Evidence source
                          <select
                            aria-label="Evidence source"
                            value={source}
                            onChange={(e) => {
                              setSource(e.target.value as 'field' | 'official')
                              confirm(false)
                            }}
                          >
                            <option value="field">Field observation</option>
                            <option value="official">Official report</option>
                          </select>
                        </label>
                      )}
                      <label>
                        Evidence ID
                        <input
                          aria-label="Evidence ID"
                          type="text"
                          maxLength={48}
                          value={ref}
                          placeholder="CHECK-001"
                          onChange={(e) => {
                            setRef(e.target.value)
                            confirm(false)
                          }}
                        />
                      </label>
                    </div>
                    {reused && <p role="alert">Use a new evidence ID. This ID already appears in the book.</p>}
                    <label className="fInline">
                      <input type="checkbox" checked={confirmed} onChange={(e) => confirm(e.target.checked)} />I
                      checked the source, location and date. This appends a dated record and preserves original
                      history.
                    </label>
                    <button
                      className="fPrimary"
                      disabled={
                        loading ||
                        !confirmed ||
                        reused ||
                        !validEvidence(evidence, area) ||
                        (!(amending && withdraw) && (!val || +val < 0 || +val > 1500))
                      }
                      onClick={async () => {
                        if (
                          await write({
                            day: i.f.day,
                            area,
                            value: amending && withdraw ? null : +val,
                            confirmed,
                            evidence,
                            ...(amending ? { action: 'amend', reason } : {}),
                          })
                        )
                          reset()
                      }}
                    >
                      {amending ? 'Save correction' : 'Save verified outcome'}
                    </button>
                  </>
                )}
              </>
            )}
          </section>
        </>
      ) : (
        <div className="fCard">
          <h2>{unavailable ? 'Forecast availability unknown' : 'No forecast saved here yet'}</h2>
          <p>
            {unavailable
              ? 'Resolve the storage or connection issue before adding observations. Existing records are preserved.'
              : 'Save tomorrow’s paired weather input first. A manual storm never becomes a forecast record.'}
          </p>
        </div>
      )}
    </>
  )
}
export function Validation({ book }: { book: Log | null }) {
  const [index, step] = useState(0),
    [shown, reveal] = useState(false)
  const row = trial.rows[index]
  const [readings, input] = useState(['1.12', '1.14', '1.17'])
  const complete = readings.every((x) => x !== '' && +x >= 0 && +x <= 500)
  return (
    <>
      <div className="fTitle">
        <div>
          <div className="fCap">Evidence · independent checks</div>
          <h1>Validation</h1>
          <p>Compare saved forecasts with field evidence. Street flooding remains unverified.</p>
        </div>
        <span className="fPill">Experimental models only</span>
      </div>
      <ProspectiveReview book={book} />
      <section className="fCard">
        <h2>
          <FlaskConical />
          Would learning have improved the decision?
        </h2>
        <p>
          No consistent advantage appeared. The new rain model missed both qualifying days on the final split. The
          revised channel model slightly underperformed a no-change prediction. No statistical model controls the
          map, access or public advice.
        </p>
        <div className="fScroll">
          <table>
            <thead>
              <tr>
                <th>Target / held-out period</th>
                <th>Training</th>
                <th>Test</th>
                <th>Model loss</th>
                <th>Baseline loss</th>
                <th>What happened</th>
              </tr>
            </thead>
            <tbody>
              {[dev, test].map((d, k) => (
                <tr key={k}>
                  <td>Rain · {k ? 'May–Jun' : 'Mar–Apr'} 2025</td>
                  <td>{d.rain.train}</td>
                  <td>{d.rain.test}</td>
                  <td>{d.rain.ai.brier}</td>
                  <td>{d.rain.base.brier}</td>
                  <td>
                    {d.rain.ai.hit}/{d.rain.positive} detected · {d.rain.ai.extra} extra
                  </td>
                </tr>
              ))}
              {[dev, test].map((d, k) => (
                <tr key={k}>
                  <td>Channel · {k ? 'Dec' : 'Nov'} 2025</td>
                  <td>{d.channel.train}</td>
                  <td>{d.channel.test}</td>
                  <td>{d.channel.ai.mae}</td>
                  <td>{d.channel.base.mae}</td>
                  <td>{d.channel.ai.changes} changed</td>
                </tr>
              ))}
              <tr>
                <td>Channel · Jan–Feb 2026</td>
                <td>{trial.history} + updates</td>
                <td>{trial.all.n}</td>
                <td>{trial.all.mae}</td>
                <td>{trial.all.persistence}</td>
                <td>0/{trial.changed.n} changes detected</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Rain uses Brier loss vs training frequency for ≥5 mm at Anna University, 25% flag cutoff. The gauge is
          about 3.6 km away. 21 days were unusable in May–June. Rain-hour alignment is uncertain. Channel uses mean
          absolute error in native readings at Veerangal Odai vs persistence over two hours. Lower is better within
          each row.
        </p>
      </section>
      <div className="fTwo">
        <section className="fCard">
          <div className="fCap">
            Real sensor replay · {index + 1} of {trial.rows.length}
          </div>
          <h2>{row.day} · two hours ahead</h2>
          <p>
            The rolling median uses {row.n} earlier changes with the same recent trend. Each new reading becomes
            eligible after its target time. With mostly flat readings, this model kept predicting no change.
          </p>
          <div className="fStats fPair">
            <div>
              Predicted change<b>{row.guess.toFixed(3)}</b>
            </div>
            <div>
              Recorded change<b>{shown ? row.actual.toFixed(3) : 'Hidden'}</b>
            </div>
          </div>
          <div className="fRow">
            <button
              className="fPrimary"
              disabled={shown && index === trial.rows.length - 1}
              onClick={() => {
                if (shown) step(index + 1)
                reveal(!shown)
              }}
            >
              {shown ? 'Next window' : 'Reveal reading'}
              <ArrowRight />
            </button>
            <button
              onClick={() => {
                step(0)
                reveal(false)
              }}
            >
              <RotateCcw />
              Restart
            </button>
          </div>
        </section>
        <section className="fCard">
          <div className="fCap">December model · try sample readings</div>
          <h2>Channel estimate</h2>
          <p>Enter three readings in the same units. These example inputs stay separate from the log.</p>
          <div className="fFields">
            {readings.map((v, k) => (
              <label key={k}>
                {['−30 min', '−15 min', 'Now'][k]}
                <input
                  type="number"
                  step=".01"
                  value={v}
                  min="0"
                  max="500"
                  onChange={(e) => input(readings.map((x, j) => (j === k ? e.target.value : x)))}
                />
              </label>
            ))}
          </div>
          <div className="fStats fPair">
            <div>
              Learned · +2 h<b>{complete ? channel(+readings[0], +readings[1], +readings[2]).toFixed(5) : '—'}</b>
            </div>
            <div>
              No change<b>{complete ? (+readings[2]).toFixed(5) : '—'}</b>
            </div>
          </div>
        </section>
      </div>
      <section className="fCard">
        <h2>Where would we inspect first?</h2>
        <p>
          With the same budget of {spatial.budget} of {spatial.land} land cells, the 120 mm exercise and low
          elevation each found {spatial.routing.hits} of {spatial.records} GCC 2020 hotspots. Counting immediate
          neighbours found five for the simulation but covered 1,445 of 1,980 cells. Low elevation found six across
          617 cells. These are reported hotspots only. Street-level precision and flood accuracy remain unknown.
        </p>
      </section>
    </>
  )
}
