import { createRoot } from 'react-dom/client'
import { useMemo, useRef, useState } from 'react'
import {
  Route,
  LockKeyhole,
  FolderOpen,
  CheckCircle2,
  Clock,
  CloudRain,
  ClipboardCheck,
  Download,
  ArrowRight,
} from 'lucide-react'
import { WARNING } from '../engine'
import { type Log } from './learn'
import { download } from './controls'
import { areas } from './core'
import { pointCode } from './field53'
import { example60, readExport } from './prospective60'
import {
  inventory62,
  check62,
  review62,
  receipt62,
  aggregate62,
  sheet62,
  type Receipt62,
  type Result62,
} from './cycle62'
import './field62.css'
type Session = { book: Log; now: number; demo?: ReturnType<typeof example60> }
type Day = ReturnType<typeof inventory62>[number]
const fmt = (n: number | null) => (n === null ? 'Unknown' : n.toFixed(1) + ' mm')
const date = (d: string) =>
  new Date(d + 'T00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
const ist = (n: number) => new Date(n + 19800000).toISOString().slice(0, 19).replace('T', ' ')
const labels = {
  missing: 'Missing issue',
  due: 'Awaiting issue',
  underway: 'In progress',
  upcoming: 'Tomorrow',
  complete: 'Day closed',
}
const markers = areas.map((_, i) => 'SITE_A' + i)
async function read(file: File, max: number) {
  if (!file.size || file.size > max) throw Error('Check file size.')
  return file.text()
}
function Score({ r, demo }: { r: Result62; demo: boolean }) {
  return (
    <section className="result" aria-live="polite">
      <div className="row">
        <h3>{demo ? 'Synthetic comparison' : 'Receipt matched'}</h3>
        <button onClick={() => download('field-review.txt', aggregate62(r, demo))}>
          <Download />
          Save summary
        </button>
      </div>
      <h2>{r.matched} of 8 corroborated</h2>
      <p>
        {r.wet} wet · {r.matched - r.wet} dry · {r.unknown} unknown
      </p>
      <div className="markers">
        {areas.map((a, i) => (
          <span key={i} title={a.name} className={r.matchedAreas.includes(i) ? 'ok' : ''}>
            {pointCode(i)} {r.matchedAreas.includes(i) ? '✓' : '?'}
          </span>
        ))}
      </div>
      {r.held.map(([name, n]) => (
        <p key={name}>
          {name} · {n}
        </p>
      ))}
      {r.matched ? (
        <>
          <table>
            <thead>
              <tr>
                <th>Method</th>
                <th>Brier</th>
                <th>Misses</th>
                <th>False flags</th>
              </tr>
            </thead>
            <tbody>
              {[r.fixed, r.issued].map((m, i) => (
                <tr key={i}>
                  <th>{i ? 'Issued' : 'Fixed'}</th>
                  <td>{m.brier?.toFixed(5)}</td>
                  <td>{m.miss}</td>
                  <td>{m.false}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Lower Brier loss means a closer probability estimate. Both methods use the same matched
            checkpoints and a 0.50 threshold for flags.
          </p>
        </>
      ) : (
        <p>No score. No independently matched outcomes.</p>
      )}
      <p>One day is descriptive only. Source independence requires human verification. No model promotion.</p>
    </section>
  )
}
function Capture({ s, d }: { s: Session; d: Day }) {
  const [codes, set] = useState(areas.map(() => '')),
    [r, save] = useState<Receipt62>(),
    [error, fail] = useState(''),
    [agreed, agree] = useState(false),
    [busy, wait] = useState(false)
  async function create() {
    wait(true)
    fail('')
    save(undefined)
    try {
      save(await receipt62(s.book, d.day, Date.now(), codes))
    } catch {
      fail('Check eight distinct codes and the IST day. Receipts can only be made before the target day.')
    } finally {
      wait(false)
    }
  }
  return (
    <section>
      <h3>Register before midnight IST</h3>
      <p>
        Assign each fixed marker a private code of up to 48 letters, numbers, underscores or hyphens. Start
        with a letter or number. Never include names, addresses or coordinates.
      </p>
      <div className="fields">
        {areas.map((a, i) => (
          <label key={i}>
            {pointCode(i)} · {a.name}
            <input
              type="text"
              autoComplete="off"
              maxLength={48}
              disabled={busy}
              value={codes[i]}
              onChange={(e) => {
                set(codes.map((v, j) => (i === j ? e.target.value : v)))
                save(undefined)
                agree(false)
                fail('')
              }}
            />
          </label>
        ))}
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={agreed}
          disabled={busy}
          onChange={(e) => {
            agree(e.target.checked)
            save(undefined)
          }}
        />
        I have permission to use the marker codes and have fixed their locations before reviewing outcomes.
      </label>
      <button className="primary" disabled={busy || !agreed || codes.some((v) => !v)} onClick={create}>
        Prepare receipt <ArrowRight />
      </button>
      {error && <p role="alert">{error}</p>}
      {r && (
        <div className="result">
          <h3>Save both files privately</h3>
          <p>
            Captured {ist(r.captured)} IST. Retain the original receipt separately. Give only the blank sheet
            to the authorized independent reviewer.
          </p>
          <div className="actions">
            <button onClick={() => download('receipt-' + d.day + '.json', JSON.stringify(r, null, 2))}>
              Save receipt
            </button>
            <button onClick={() => download('markers-' + d.day + '.csv', sheet62(r))}>
              Save marker sheet
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
function Review({ s, d }: { s: Session; d: Day }) {
  const [proof, setProof] = useState<File>(),
    [file, setFile] = useState<File>(),
    [consent, attest] = useState(false)
  const [result, show] = useState<Result62>(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const clear = () => {
    show(undefined)
    fail('')
  }
  const demo = s.demo
  async function run() {
    clear()
    wait(true)
    try {
      let r: unknown, t: string
      if (demo) {
        const i = s.book.issues.findIndex((v) => v.f.day === d.day)
        const issued = s.book.issues[i]
        r = await receipt62(s.book, d.day, issued.f.stamp + 1000, markers)
        t = demo.sheets[i]
      } else {
        r = JSON.parse(await read(proof!, 4096))
        t = await read(file!, 65536)
      }
      if ((r as Receipt62)?.day !== d.day) throw Error()
      show(await review62(s.book, r, t, s.now, !!demo || consent))
    } catch {
      fail(
        'Review held. Check the date, receipt, issue time, original CSV header and unique checkpoint codes. No results retained.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <section>
      <h3>Compare with independent reports</h3>
      {demo ? (
        <p>
          The example uses a simulated receipt and fabricated test observations. It never changes your book.
        </p>
      ) : (
        <>
          <p>
            Use the original pre-day receipt, a fresh log export and one independently completed marker sheet.
            Missing a receipt? Keep this day unscored.
          </p>
          <div className="fields">
            <label>
              Private receipt · JSON
              <input
                type="file"
                accept=".json"
                disabled={busy}
                onChange={(e) => {
                  clear()
                  attest(false)
                  setProof(e.target.files?.[0])
                }}
              />
            </label>
            <label>
              Independent sheet · CSV
              <input
                type="file"
                accept=".csv"
                disabled={busy}
                onChange={(e) => {
                  clear()
                  attest(false)
                  setFile(e.target.files?.[0])
                }}
              />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={consent}
              disabled={busy}
              onChange={(e) => {
                clear()
                attest(e.target.checked)
              }}
            />
            I have consent, checked the original receipt and fixed markers, and confirmed that the sheet was
            prepared independently of the book reports and predictions.
          </label>
        </>
      )}
      <button className="primary" disabled={busy || (!demo && (!file || !proof || !consent))} onClick={run}>
        <ClipboardCheck />
        {demo ? 'Compare example' : 'Check evidence'}
      </button>
      {error && <p role="alert">{error}</p>}
      {result && <Score r={result} demo={!!demo} />}
    </section>
  )
}
function Detail({ s, d }: { s: Session; d: Day }) {
  const issue = useMemo(() => {
    try {
      return d.stamp ? check62(s.book, d.day, s.now) : null
    } catch {
      return null
    }
  }, [s, d])
  return (
    <article>
      <div className="row">
        <h2>{date(d.day)}</h2>
        <span className="pill">{labels[d.phase]}</span>
      </div>
      {!d.stamp ? (
        <p>
          {d.phase === 'due'
            ? 'Tomorrow’s forecast is still due. Check for the next scheduled run at 18:00 IST.'
            : 'No saved forecast. All eight outcomes remain unscored. Never recreate a forecast after the target day begins.'}
        </p>
      ) : !issue ? (
        <p role="alert">Replay failed. Hold this day and review the original inputs.</p>
      ) : (
        <>
          <div className="verified">
            <CheckCircle2 />
            Paired issue reproduced
          </div>
          <p>
            Issued {ist(d.stamp)} IST ·{' '}
            {((Date.parse(d.day + 'T00:00+05:30') - d.stamp) / 3600000).toFixed(2)} h lead. Check scheduler
            records separately.
          </p>
          <div className="numbers">
            {[
              ['GFS', fmt(issue.g)],
              ['ECMWF', fmt(issue.e)],
              ['Later estimate', fmt(d.estimate)],
              ['Gauge', fmt(d.gauge)],
            ].map(([k, v]) => (
              <div key={k}>
                <small>{k}</small>
                <b>{v}</b>
              </div>
            ))}
          </div>
          <p>
            <b>{d.confirmed} of 8</b> eligible checkpoint records in the book. Rainfall estimates and gauge
            totals supply no street observations.
          </p>
          {d.phase === 'upcoming' && !s.demo ? (
            <Capture s={s} d={d} />
          ) : d.phase === 'complete' ? (
            <Review s={s} d={d} />
          ) : (
            <p className="note">
              Wait until the full IST day ends. An observation gap cannot be recorded as dry.
            </p>
          )}
        </>
      )}
    </article>
  )
}
function Workspace({ s }: { s: Session }) {
  const days = useMemo(() => inventory62(s.book, s.now), [s])
  const [day, select] = useState(s.demo ? days[2].day : days.filter((x) => x.stamp).at(-1)!.day)
  const active = days.find((x) => x.day === day)!
  return (
    <>
      <div className="row caption">
        <b>{s.demo ? 'Synthetic example · No live records' : 'Private snapshot · Read only'}</b>
        <small>As of {ist(s.now)} IST</small>
      </div>
      <div className="grid">
        <aside>
          <h2>Daily record</h2>
          <p>
            {s.book.issues.length} saved · {days.filter((x) => x.phase === 'missing').length} missing
          </p>
          <div className="days">
            {days
              .slice()
              .reverse()
              .map((x) => (
                <button key={x.day} aria-pressed={x.day === day} onClick={() => select(x.day)}>
                  <b>{date(x.day)}</b>
                  <small>{labels[x.phase]}</small>
                </button>
              ))}
          </div>
        </aside>
        <Detail key={day} s={s} d={active} />
      </div>
    </>
  )
}
function App() {
  const [s, load] = useState<Session>(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false)
  const revision = useRef(0)
  const picker = useRef<HTMLInputElement>(null)
  async function open(file?: File) {
    revision.current++
    load(undefined)
    fail('')
    wait(true)
    try {
      if (!file) {
        const demo = example60()
        demo.book.proxies.push({ day: '2026-01-04', stamp: demo.now, total: 1.4 })
        load({ ...demo, demo })
      } else {
        const book = readExport(await read(file, 8000000)),
          now = Date.now()
        if (!inventory62(book, now).length) throw Error()
        load({ book, now })
      }
    } catch {
      fail(
        'Unable to validate this log. Choose an original nonempty Forecast log JSON under 8 MB and check the clock.',
      )
    } finally {
      wait(false)
    }
  }
  return (
    <main>
      <header className="row">
        <div className="brand">
          <Route /> CrisisRoute <small>V6.2</small>
        </div>
        <span className="secure">
          <LockKeyhole />
          Offline · Read only
        </span>
      </header>
      <div className="hero">
        <div>
          <strong>VELACHERY &nbsp; / &nbsp; FIELD EVIDENCE</strong>
          <h1>Check a forecast</h1>
          <p>
            Trace a saved forecast from issue to independent street reports. Missing observations stay
            unknown.
          </p>
        </div>
        <div className="actions">
          <input
            hidden
            type="file"
            ref={picker}
            accept=".json"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) open(f)
            }}
          />
          <button className="primary" disabled={busy} onClick={() => picker.current?.click()}>
            <FolderOpen />
            Open forecast log
          </button>
          <button disabled={busy} onClick={() => open()}>
            Try example
          </button>
          {s && <button onClick={() => load(undefined)}>Clear</button>}
        </div>
      </div>
      <p className="warning">{WARNING}</p>
      {error && <p role="alert">{error}</p>}
      {s ? (
        <Workspace key={revision.current} s={s} />
      ) : (
        <div className="steps">
          {(
            [
              [
                Clock,
                '01',
                'Before the day',
                'Open tomorrow’s saved forecast, register the eight marker codes and save the receipt before midnight IST.',
              ],
              [
                CloudRain,
                '02',
                'After the day',
                'Reopen the updated book. See later rainfall estimates separately from field observations.',
              ],
              [
                ClipboardCheck,
                '03',
                'Compare evidence',
                'Check an independent sheet against the receipt and the book. Compare both models on matched outcomes.',
              ],
            ] as const
          ).map(([Icon, k, h, t]) => (
            <article key={k}>
              <Icon />
              <small>STEP {k}</small>
              <h3>{h}</h3>
              <p>{t}</p>
            </article>
          ))}
        </div>
      )}
      <details>
        <summary>How the check works</summary>
        <p>
          In CrisisRoute, open Forecast log and choose Export log. This page reads a snapshot in memory.
          Reload the export after a correction or date change. Nothing is sent to the service. The receipt
          binds the eight markers and the saved forecast using SHA-256. It cannot prove clock time, author
          identity or independence.
        </p>
        <p>
          Use existing authorized records only. Do not visit flooded areas. Keep the CSV header, date, issue
          time and markers. Use a distinct source reference per report. Wet needs measured positive depth. Dry
          needs measured zero and full-day coverage. Remove unused data rows. Keep private source records
          outside the shared summary.
        </p>
      </details>
      <footer>
        Research exercise · No live alerts or automatic decisions · Open-Meteo rainfall inputs, CC BY 4.0
      </footer>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
