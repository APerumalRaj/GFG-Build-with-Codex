import { useLayoutEffect, useRef, useState } from 'react'
import { CalendarCheck, Download } from 'lucide-react'
import { type Log, localDay } from './learn'
import { fieldTemplate } from './field53'
import { calendarTemplate, example60, readExport, review60, type Review60 } from './prospective60'
import { download } from './controls'
import './prospective60.css'

const number = (n: number | null) => (n === null ? '—' : n.toFixed(4))
const percent = (n: number | null) => (n === null ? '—' : (n * 100).toFixed(1) + '%')
const modeName = (demo: boolean) =>
  demo ? 'Synthetic example · invented reports' : 'Private review · user-supplied evidence'
function Results({ r, demo }: { r: Review60; demo: boolean }) {
  const p = r.primary,
    d = r.descriptive
  return (
    <div>
      <div className="fLine">
        <h3>{modeName(demo)}</h3>
        <span className="acTag">
          {demo || r.holds.length ? 'Research hold' : 'Independent review required'}
        </span>
      </div>
      <div className="acOverview">
        <div>
          <small>Matched checks</small>
          <strong>
            {r.matched} <span>/ {r.planned}</span>
          </strong>
          <small>{r.unknown} unknown</small>
        </div>
        <div>
          <small>Eligible episodes</small>
          <strong>
            {p.groups} <span>/ {r.episodes}</span>
          </strong>
          <small>
            {p.wet} wet · {p.dry} dry
          </small>
        </div>
        <div>
          <small>Change in loss</small>
          <strong>{number(p.gain)}</strong>
          <small>Positive favors learning</small>
        </div>
        <div>
          <small>Missed wet checks</small>
          <strong>{p.issuedCounts.n ? p.issuedCounts.miss : '—'}</strong>
          <small>Fixed model missed {p.baselineCounts.n ? p.baselineCounts.miss : '—'}</small>
        </div>
      </div>
      <p>
        <b>
          {r.days} planned {r.days === 1 ? 'day' : 'days'}.
        </b>{' '}
        {r.missingIssues} without a forecast, {r.missingSheets} without a sheet. {r.withheld}{' '}
        {r.withheld === 1 ? 'episode' : 'episodes'} withheld ({r.partial} incomplete, {r.contaminated} with
        prior learning from the same episode, possibly overlapping). The log contains {r.corrections}{' '}
        corrections and {r.withdrawals} withdrawals for this period.
      </p>
      {r.heldReports.map(([reason, n]) => (
        <div key={reason}>
          {reason} · {n}
        </div>
      ))}
      <div className="acNote">
        <b>Equal weight per eligible episode.</b> Brier loss (lower is better) was {number(p.fixed)} for the
        fixed model and {number(p.issued)} for the saved forecast. 95% interval for the difference{' '}
        {p.interval ? p.interval.map(number).join(' to ') : 'unavailable with fewer than two episodes'}. Small
        samples can give misleadingly narrow intervals.
        {r.holds.length > 0 && (
          <ul>
            {r.holds.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        {demo
          ? 'These figures only demonstrate the checks.'
          : 'The app cannot authenticate sources or verify that storms are independent.'}{' '}
        No results change routing or trigger an alert.
      </div>
      <details>
        <summary>Inspect all matches, including incomplete episodes</summary>
        <p>
          Each matched checkpoint counts once here. {r.updated} had earlier training data.{' '}
          {r.leadHours
            ? 'Hours to midnight IST · ' +
              Array.from(new Set(r.leadHours.map((n) => n.toFixed(2)))).join(' to ') +
              '.'
            : 'No matched leads.'}{' '}
          The flag threshold is 50%.
        </p>
        <div className="fScroll">
          <table aria-label="All matched checkpoints">
            <thead>
              <tr>
                <th>All matches</th>
                <th>Fixed</th>
                <th>Saved</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Hits', d.fixed.hit, d.issued.hit],
                ['Misses', d.fixed.miss, d.issued.miss],
                ['False flags', d.fixed.false, d.issued.false],
                ['Correct dry', d.fixed.tn, d.issued.tn],
                ['Wet loss', number(d.wet.fixed.brier), number(d.wet.issued.brier)],
                ['Dry loss', number(d.dry.fixed.brier), number(d.dry.issued.brier)],
              ].map(([key, a, b]) => (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{a}</td>
                  <td>{b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="prTables">
          <div className="fScroll">
            <table aria-label="Saved forecast calibration">
              <thead>
                <tr>
                  <th>Range</th>
                  <th>Checks</th>
                  <th>Mean</th>
                  <th>Wet</th>
                </tr>
              </thead>
              <tbody>
                {d.bins.map((b) => (
                  <tr key={b.from}>
                    <td>
                      {b.from * 100}–{b.to * 100}%
                    </td>
                    <td>{b.n}</td>
                    <td>{percent(b.mean)}</td>
                    <td>{percent(b.observed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <small>Each range includes its lower boundary. Only the last includes its upper boundary.</small>
          </div>
          <div className="fScroll">
            <table aria-label="Loss by checkpoint">
              <thead>
                <tr>
                  <th>Checkpoint</th>
                  <th>Checks</th>
                  <th>Fixed loss</th>
                  <th>Saved loss</th>
                </tr>
              </thead>
              <tbody>
                {d.sites.map((s) => (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td>{s.fixed.n}</td>
                    <td>{number(s.fixed.brier)}</td>
                    <td>{number(s.issued.brier)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
      <button
        onClick={() =>
          download(
            (demo ? 'synthetic-' : 'private-') + 'review.json',
            JSON.stringify({ mode: modeName(demo), ...r }, null, 2),
          )
        }
      >
        <Download />
        Save aggregate review
      </button>
    </div>
  )
}
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0))
export function ProspectiveReview({ book }: { book: Log | null }) {
  const [mode, choose] = useState<'start' | 'example' | 'private'>('start')
  const [external, load] = useState<Log | null>(null),
    [usingFile, source] = useState(false)
  const [calendar, setCalendar] = useState<File>(),
    [sheets, setSheets] = useState<File[]>([])
  const [attested, attest] = useState(false),
    [result, show] = useState<Review60>()
  const [status, progress] = useState(''),
    [error, warn] = useState(''),
    [target, pick] = useState('')
  const revision = useRef(0)
  function clear() {
    revision.current++
    progress('')
    warn('')
    show(undefined)
    attest(false)
  }
  function reset() {
    clear()
    load(null)
    source(false)
    setCalendar(undefined)
    setSheets([])
    pick('')
    choose('start')
  }
  useLayoutEffect(() => {
    reset()
    return () => {
      revision.current++
    }
  }, [book])
  const current = usingFile ? external : book
  const closed = current?.issues.filter((i) => i.f.day < localDay(Date.now())) ?? []
  const issue = closed.find((i) => i.f.day === target) ?? closed.at(-1)
  async function select(file?: File) {
    clear()
    load(null)
    setCalendar(undefined)
    setSheets([])
    pick('')
    if (!file) return
    const token = revision.current
    try {
      if (file.size > 8000000) throw Error('Forecast export exceeds 8 MB.')
      const data = readExport(await file.text())
      if (token === revision.current) load(data)
    } catch (e) {
      if (token === revision.current) warn(e instanceof Error ? e.message : 'Cannot open forecast export.')
    }
  }
  async function run(demo: boolean) {
    if (!demo && (!attested || !current || !calendar)) return
    const token = ++revision.current
    show(undefined)
    warn('')
    progress('Checking original forecasts…')
    if (demo) choose('example')
    try {
      await pause()
      if (token !== revision.current) return
      if (!demo && (calendar!.size > 10000 || sheets.length > 120 || sheets.some((f) => f.size > 64000)))
        throw Error('Choose a calendar up to 10 KB and at most 120 daily sheets up to 64 KB each.')
      const e = demo
        ? example60()
        : {
            calendar: await calendar!.text(),
            book: current!,
            sheets: await Promise.all(sheets.map((f) => f.text())),
            now: Date.now(),
          }
      if (token !== revision.current) return
      const task = review60(e.book, e.calendar, e.sheets, e.now, demo || attested)
      for (let n = 0; token === revision.current; ) {
        const next = task.next()
        if (next.done) {
          show(next.value)
          break
        }
        progress('Replayed ' + ++n + ' of ' + e.sheets.length + ' sheets…')
        await pause()
      }
    } catch (e) {
      if (token === revision.current) warn(e instanceof Error ? e.message : 'Unable to check the inputs.')
    } finally {
      if (token === revision.current) progress('')
    }
  }
  return (
    <section className="acLab pr60" aria-label="Forecast review">
      <div className="fCard">
        <div className="fLine">
          <h2>
            <CalendarCheck />
            Did learning help across storms?
          </h2>
          {mode !== 'start' && <button onClick={reset}>Clear review</button>}
        </div>
        <p>
          Compare the original forecast with a fixed model at eight Velachery checkpoints. Count each storm
          once, even when it lasts several days. Missing reports stay unknown.
        </p>
        {mode === 'start' && (
          <div className="fRow">
            <button className="fPrimary" onClick={() => run(true)}>
              Run synthetic example
            </button>
            <button onClick={() => choose('private')}>Review my forecasts</button>
          </div>
        )}
        {mode === 'private' && (
          <>
            <p className="acNote">
              Files stay in this tab. Clearing the review discards the inputs. Your original forecast log
              stays unchanged.
            </p>
            <div className="fRow">
              <button
                aria-pressed={!usingFile}
                onClick={() => {
                  source(false)
                  select()
                }}
              >
                Current log
              </button>
              <button
                aria-pressed={usingFile}
                onClick={() => {
                  source(true)
                  select()
                }}
              >
                Use exported log
              </button>
            </div>
            {usingFile && (
              <label>
                Forecast log JSON
                <input type="file" accept=".json" onChange={(e) => select(e.target.files?.[0])} />
              </label>
            )}
            {!current && !usingFile && <p>The current log is unavailable. Choose a saved export.</p>}
            {current && (
              <>
                <p>
                  <b>{closed.length} completed days</b> in {current.issues.length} saved forecasts. Each day
                  closes at midnight IST.
                </p>
                {!issue ? (
                  <p>Return after a saved forecast day closes or select a different export.</p>
                ) : (
                  <>
                    <h3>1 · Define the review period</h3>
                    <p>
                      Use one row per completed day, including gaps. The template covers up to 120 days. In
                      the episode column, give consecutive days of the same storm or dry period the same
                      anonymous ID, such as S01. Keep a separate record of the weather evidence used to group
                      days.
                    </p>
                    <button
                      onClick={() => download('episode-calendar.csv', calendarTemplate(current, Date.now()))}
                    >
                      Download calendar
                    </button>
                    <h3>2 · Match independent reports</h3>
                    <p>
                      Use a separate daily CSV for each observed date. Match the log confirmation with a
                      different source ID at the same fixed marker. Wet needs a positive measured depth. Dry
                      needs full-day coverage and a measured zero. Omit unavailable sheets.
                    </p>
                    <div className="fRow">
                      <select
                        aria-label="Report date IST"
                        value={issue.f.day}
                        onChange={(e) => pick(e.target.value)}
                      >
                        {closed.map((i) => (
                          <option key={i.f.day}>{i.f.day}</option>
                        ))}
                      </select>
                      <button
                        onClick={() =>
                          download(
                            'report-' + issue.f.day + '.csv',
                            fieldTemplate(issue.f.day, String(issue.f.stamp)),
                          )
                        }
                      >
                        Download blank report
                      </button>
                    </div>
                    <div className="prTables">
                      <label>
                        Episode calendar CSV
                        <input
                          type="file"
                          accept=".csv"
                          onChange={(e) => {
                            clear()
                            setCalendar(e.target.files?.[0])
                          }}
                        />
                      </label>
                      <label>
                        Daily report CSVs
                        <input
                          multiple
                          type="file"
                          accept=".csv"
                          onChange={(e) => {
                            clear()
                            setSheets(Array.from(e.target.files ?? []))
                          }}
                        />
                      </label>
                    </div>
                    <label className="prConsent">
                      <input
                        type="checkbox"
                        checked={attested}
                        onChange={(e) => {
                          clear()
                          attest(e.target.checked)
                        }}
                      />
                      I grouped the entire period before viewing scores and checked that the reports are
                      independent of the log confirmations.
                    </label>
                    <button
                      className="fPrimary"
                      disabled={!attested || !calendar || !!status}
                      onClick={() => run(false)}
                    >
                      Compare saved forecasts
                    </button>
                  </>
                )}
              </>
            )}
          </>
        )}
        <div role="status">{status}</div>
        {error && <p role="alert">{error}</p>}
        {result && <Results r={result} demo={mode === 'example'} />}
      </div>
    </section>
  )
}
