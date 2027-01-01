import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ClipboardList,
  Clock3,
  Download,
  FileCheck2,
  LockKeyhole,
  Route,
  ShieldCheck,
} from 'lucide-react'
import { WARNING } from '../engine'
import {
  access,
  assessPair,
  audit,
  blank,
  cases,
  formatRecord,
  gap,
  keyFor,
  priorities,
  roads,
  roles,
  rotation,
  timingIssue,
  type Answers,
  type Pair,
  type Role,
  type Round,
} from './planner64'
import './planner64.css'

type Case = (typeof cases)[number]
const num = (v: number) => v.toLocaleString('en-US', { maximumFractionDigits: 2 })
const signed = (n: number) => (n < 0 ? '−' + num(-n) : n > 0 ? '+' + num(n) : '0')
const arm = (a: boolean) => (a ? 'Assisted' : 'Worksheet')
const title = (seq: number) =>
  rotation(seq)
    .map((r) => r.caseId + ' · ' + arm(r.assisted))
    .join(' → ')
const choices = (dict: Record<string, string>) =>
  Object.entries(dict).map(([k, v]) => (
    <option key={k} value={k}>
      {v}
    </option>
  ))
function save(name: string, text: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  a.download = 'CrisisRoute-V64-' + name + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

function District() {
  return (
    <svg className="district" viewBox="0 0 410 236" aria-hidden="true">
      <defs>
        <pattern
          id="streets"
          width="83"
          height="73"
          patternTransform="rotate(-22)"
          patternUnits="userSpaceOnUse"
        >
          <path
            fill="none"
            stroke="#415969"
            strokeWidth="1.5"
            d="M0 0H83V73H0ZM0 19H55V73M29 19V73M0 49H83M68 0V49"
          />
          <path fill="#27495a" d="M3 3H43V16H3zM32 22H52V46H32zM58 52H80V70H58z" />
        </pattern>
        <linearGradient id="fade">
          <stop stopColor="#112f42" />
          <stop offset="1" stopColor="#112f42" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#streets)" d="M0 0h410v236H0z" />
      <path stroke="#2d777e" strokeWidth="29" fill="none" d="M120 -10C270 82 120 133 287 149S315 229 432 210" />
      <path stroke="#57b9ad" strokeWidth="2" fill="none" d="M120 -10C270 82 120 133 287 149S315 229 432 210" />
      <path fill="url(#fade)" d="M0 0h160v236H0z" />
      <path
        stroke="#f6cd79"
        strokeWidth="3"
        strokeDasharray="6 6"
        strokeLinecap="round"
        fill="none"
        d="M117 168L227 124L212 90L315 48"
      />
      {[
        [117, 168],
        [315, 48],
      ].map(([x, y], i) => (
        <g key={x} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r="30" fill={i ? '#61d6bd' : '#f6cd79'} opacity=".17" />
          <circle r="19" fill={i ? '#61d6bd' : '#f6cd79'} />
          <path
            d="M-10 0L0 -9 10 0M-7 -2V8H7V-2M0 7V2"
            fill="none"
            stroke="#112f42"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        </g>
      ))}
    </svg>
  )
}
function Intro({ begin, review }: { begin: (p: Pair) => void; review: () => void }) {
  const [role, setRole] = useState<Role>('practice'),
    [sequence, setSeq] = useState(0),
    [consent, setConsent] = useState(false),
    [independent, setIndependent] = useState(false)
  const practice = role === 'practice'
  return (
    <>
      <section className="hero">
        <div>
          <div className="kicker">Velachery · planner trial</div>
          <h1>
            Who still needs
            <br />a shelter?
          </h1>
          <p>
            Compare two simulated flood responses. Look for neighborhoods where a smaller district shortage
            hides a larger local one.
          </p>
        </div>
        <District />
      </section>
      <div className="layout">
        <section>
          <small>Session setup</small>
          <h2>Two rounds, one decision</h2>
          <p>
            Use a worksheet in one round and a calculated summary in the other. Each has a different storm and
            six questions. A calculator is allowed in both. Time includes pauses.
          </p>
          <label>
            Role
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value as Role)
                setConsent(false)
                setIndependent(false)
              }}
            >
              {choices(roles)}
            </select>
          </label>
          <label>
            Sequence
            <select value={sequence} onChange={(e) => setSeq(+e.target.value)}>
              {[0, 1, 2, 3].map((i) => (
                <option key={i} value={i}>
                  {i + 1}. {title(i)}
                </option>
              ))}
            </select>
          </label>
          {practice ? (
            <p className="hint">
              Practice is for demos, developers and returning reviewers. It never enters the participant
              comparison.
            </p>
          ) : (
            <>
              <p className="hint">
                Adults only. Use the facilitator’s assigned sequence. Check who can see your file, the deletion
                date and how to withdraw before continuing. You may skip questions or stop at any time.
              </p>
              <label className="tick">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I am
                an adult and voluntarily agree to this private timed study and its retention terms.
              </label>
              <label className="tick">
                <input
                  type="checkbox"
                  checked={independent}
                  onChange={(e) => setIndependent(e.target.checked)}
                />
                I am independent of development and have not seen the cases or answers before.
              </label>
            </>
          )}
          <button
            className="primary"
            disabled={!practice && !(consent && independent)}
            onClick={() =>
              begin({
                role,
                sequence,
                consent: !practice && consent,
                independent: !practice && independent,
                id: crypto.randomUUID(),
                rounds: [],
              })
            }
          >
            {practice ? 'Start practice' : 'Start trial'} <ArrowRight size={18} />
          </button>
        </section>
        <aside>
          <section>
            <div className="icon">
              <ShieldCheck />
            </div>
            <h2>Private by design</h2>
            <p>
              Only the current tab holds your responses. The optional file includes a random code, role,
              sequence, times and answers. Times can identify a participant. Share it privately only with
              permission.
            </p>
            <p>Leaving clears the session. Downloads must be deleted separately.</p>
          </section>
          <section>
            <small>For facilitators</small>
            <h2>Check a batch</h2>
            <p>
              Verify consent and assign sequences 1–4 in turn within each role. Check the original files
              together after the trial.
            </p>
            <button onClick={review}>
              <FileCheck2 size={17} /> Review records
            </button>
          </section>
        </aside>
      </div>
    </>
  )
}

function Brief({ c, assisted }: { c: Case; assisted: boolean }) {
  const [base, , both] = c.plans
  return (
    <section className="brief">
      <small>Case {c.id} · Hour 3 · As drawn</small>
      <h2>{c.title}</h2>
      <p>
        {c.rain} mm over six hours · {c.block}% local blockage · {c.outfall}% outlet availability. Clear removes
        local blockage. Clear + pump adds 500 L/s to that change.
      </p>
      {assisted && (
        <div className="insight" data-testid="insight">
          <small>Unmatched · current → clear + pump</small>
          <strong>
            {num(gap(base))} → {num(gap(both))}
          </strong>
          <b>{signed(gap(both) - gap(base))} requests</b>
          <p>
            Current provision · {num(base.food)} meals and {num(base.water)} litres
          </p>
        </div>
      )}
      <h3>District requests</h3>
      <table>
        <thead>
          <tr>
            <th>Plan</th>
            <th>Asked</th>
            <th>Placed</th>
            {assisted && <th>Gap</th>}
          </tr>
        </thead>
        <tbody>
          {c.plans.map((p) => (
            <tr key={p.name}>
              <th>{p.name}</th>
              <td>{num(p.request)}</td>
              <td>{num(p.assigned)}</td>
              {assisted && <td>{num(gap(p))}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      <h3>Neighborhood check</h3>
      <p>
        Each pair shows requests / placements. Gap = requests minus placements. Change = clear + pump gap minus
        current gap.
      </p>
      <div className="areas">
        <div className="local head">
          <span>Area</span>
          <span>Current</span>
          <span>Clear + pump</span>
        </div>
        {base.areas.map((a, i) => {
          const b = both.areas[i],
            diff = gap(b) - gap(a)
          return (
            <div className="local" key={a.name}>
              <b>{a.name}</b>
              {[a, b].map((v, j) => (
                <span key={j}>
                  {num(v.request)} / {num(v.assigned)}
                </span>
              ))}
              {assisted && (
                <div className={diff > 0 ? 'bad' : 'muted'}>
                  Gap {num(gap(a))} → {num(gap(b))} · {signed(diff)}{' '}
                  {diff > 0 ? 'more unmet' : diff < 0 ? 'fewer unmet' : 'unchanged'}
                </div>
              )}
            </div>
          )
        })}
      </div>
      <h3>People and supplies · current</h3>
      <p>
        Plan for all {num(base.movers)} simulated movers, including {num(base.assistance)} needing assistance.
        Allow {c.meals} meals and {c.litres} litres per mover per day for {c.days} days.
      </p>
      <p>
        {num(base.residents)} projected residents. The model flags {num(base.exposed)} residents and{' '}
        {num(base.buildings)} building footprints in exposed cells. Occupancy and actual submergence are
        unknown.
      </p>
      <details open>
        <summary>Roads and shelter capacity</summary>
        <p>
          Fictional centers have {c.places.join(' / ')} places. Isolation counts requests without a path to any
          available site within {c.limit} minutes before allocation.
        </p>
        <table>
          <thead>
            <tr>
              <th>Plan</th>
              <th>Roads¹</th>
              <th>Isolated</th>
              <th>No path²</th>
            </tr>
          </thead>
          <tbody>
            {c.plans.map((p) => (
              <tr key={p.name}>
                <th>{p.name}</th>
                <td>{num(p.excluded)}</td>
                <td>{num(p.isolated)}</td>
                <td>{num(p.stranded)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          ¹ Excluded segments. ² Commute trips without a route. These are modeled results. Staff, accessibility
          and actual closures are unverified.
        </p>
      </details>
      <details>
        <summary>Work and school travel</summary>
        <p>
          Current controls. Compare reduced travel with ordinary demand. Trips are vehicle assumptions. No
          actual attendance, staffing, visitor counts, commuter headcounts or inventories are available.
        </p>
        <table>
          <thead>
            <tr>
              <th>Demand</th>
              <th>Usual</th>
              <th>Reduced</th>
            </tr>
          </thead>
          <tbody>
            {(['office', 'school', 'over', 'stranded'] as const).map((k, i) => (
              <tr key={k}>
                <th>{['Office trips', 'School trips', 'Overloaded segments', 'Trips without a route'][i]}</th>
                <td>{num(base[k])}</td>
                <td>{num(c.reduced[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          50% fewer office trips and no school trips. This exercise cannot authorize closures or remote work.
        </p>
      </details>
    </section>
  )
}

function Clock({ since }: { since: number }) {
  const [seconds, set] = useState(0)
  useEffect(() => {
    const t = setInterval(() => set(Math.floor((performance.now() - since) / 1000)), 500)
    return () => clearInterval(t)
  }, [since])
  return (
    <b className="clock">
      <Clock3 size={17} />
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
    </b>
  )
}
function Exercise({ pair, finish, clear }: { pair: Pair; finish: (r: Round) => void; clear: () => void }) {
  const [stamp] = useState(() => ({ wall: Date.now(), mono: performance.now() }))
  const [interrupted, setFlag] = useState(false),
    [areas, setAreas] = useState<number[] | null>(null)
  const spec = rotation(pair.sequence)[pair.rounds.length],
    c = cases.find((item) => item.id === spec.caseId)!
  const no = pair.rounds.length + 1
  useEffect(() => {
    function mark() {
      if (document.hidden) setFlag(true)
    }
    document.addEventListener('visibilitychange', mark)
    return () => document.removeEventListener('visibilitychange', mark)
  }, [])
  return (
    <>
      <div className="bar">
        <div>
          <small>
            Round {no} / 2 · {roles[pair.role]}
          </small>
          <h1>{arm(spec.assisted)}</h1>
        </div>
        <Clock since={stamp.mono} />
        <button onClick={clear}>Withdraw and clear</button>
      </div>
      <div className="layout live">
        <Brief c={c} assisted={spec.assisted} />
        <form
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            const data = new FormData(e.currentTarget)
            const numeric = (k: string) => (data.get(k) === '' ? null : Number(data.get(k)))
            const pick = <K extends 'road' | 'access' | 'priority'>(k: K) => (data.get(k) || null) as Answers[K]
            const answers: Answers = {
              gap: numeric('gap'),
              change: numeric('change'),
              areas,
              meals: numeric('meals'),
              road: pick('road'),
              access: pick('access'),
              priority: pick('priority'),
            }
            finish({
              ...spec,
              start: stamp.wall,
              end: Date.now(),
              ms: Math.round(performance.now() - stamp.mono),
              answers,
              interrupted,
            })
          }}
        >
          <small>Decision sheet</small>
          <h2>Record your assessment</h2>
          <p>
            Use whole numbers without commas. Leave uncertain items blank. You cannot revise a locked round.
          </p>
          <label>
            1. Current unmatched requests
            <input name="gap" inputMode="numeric" pattern="[0-9]{1,7}" title="Enter up to seven digits" />
          </label>
          <label>
            2. Signed change · clear + pump minus current
            <input
              name="change"
              type="text"
              pattern="([+]|-)?[0-9]{1,7}"
              placeholder="Use − for fewer"
              onInput={(e) => {
                e.currentTarget.value = e.currentTarget.value.replace('−', '-')
              }}
              title="Enter a signed whole number, up to seven digits"
            />
          </label>
          <fieldset>
            <legend>3. Which areas have more unmet requests under clear + pump?</legend>
            {c.plans[0].areas.map((v, i) => (
              <label className="tick" key={i}>
                <input
                  type="checkbox"
                  checked={!!areas?.includes(i)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...(areas ?? []), i].sort((a, b) => a - b)
                      : areas?.filter((x) => x !== i)
                    setAreas(next?.length ? next : null)
                  }}
                />
                {v.name}
              </label>
            ))}
            <label className="tick">
              <input
                type="checkbox"
                checked={areas?.length === 0}
                onChange={(e) => setAreas(e.target.checked ? [] : null)}
              />
              No areas
            </label>
          </fieldset>
          <label>
            4. Meal portions · current, all movers for both days
            <input name="meals" inputMode="numeric" pattern="[0-9]{1,7}" title="Enter up to seven digits" />
          </label>
          <label>
            5. Road access decision
            <select name="road">
              <option value="">Choose an answer</option>
              {choices(roads)}
            </select>
          </label>
          <label>
            6. Staffed, accessible places
            <select name="access">
              <option value="">Choose an answer</option>
              {choices(access)}
            </select>
          </label>
          <label>
            Which information would you verify first? (optional)
            <select name="priority">
              <option value="">No preference</option>
              {choices(priorities)}
            </select>
          </label>
          <label className="tick">
            <input
              type="checkbox"
              checked={interrupted}
              disabled={interrupted}
              onChange={() => setFlag(true)}
            />
            Record an interruption or hidden tab. This excludes the pair from timing and scoring.
          </label>
          <button type="submit" className="primary">
            Lock round {no}
          </button>
        </form>
      </div>
    </>
  )
}

function Debrief({ pair, clear }: { pair: Pair; clear: () => void }) {
  const scores = assessPair(pair)
  return (
    <>
      <div className="bar">
        <div>
          <small>{roles[pair.role]} · private results</small>
          <h1>Review the trade-offs</h1>
        </div>
        <button onClick={clear}>Clear session</button>
      </div>
      <section>
        <b>
          {pair.role === 'practice'
            ? 'Practice only. Excluded from the study.'
            : 'Self-reported session. Verify consent and independence separately.'}
        </b>
        {pair.rounds.some(timingIssue) && <p className="bad">Timing flagged. Exclude this pair.</p>}
        {scores.some((s) => s.missing > 0) && (
          <p>Incomplete pair. Blanks are missing, never a claim that no harm occurred.</p>
        )}
        <p>
          These results measure exercise answers. They cannot certify safety or establish that a real response
          would improve. Save only with permission. The file includes precise timing.
        </p>
        <button
          className="primary"
          onClick={() => save(pair.role + '-' + pair.id.slice(0, 8), formatRecord(pair))}
        >
          <Download size={18} /> Save private record
        </button>
      </section>
      <div className="layout equal">
        {pair.rounds.map((r, i) => {
          const score = scores[i],
            c = cases.find((item) => item.id === r.caseId)!,
            k = keyFor(r.caseId)
          const names = (ids: number[]) => ids.map((x) => c.plans[0].areas[x].name).join(', ') || 'None'
          return (
            <section key={r.caseId}>
              <small>
                Case {r.caseId} · {arm(r.assisted)} · {num(r.ms / 1000)} s
              </small>
              <h2 data-testid="score">{score.points} / 6</h2>
              <p>
                {score.missing} unanswered ·{' '}
                {r.answers.areas === null
                  ? 'Area check missing'
                  : score.missed.length + ' missed · ' + score.spurious.length + ' false flags'}
              </p>
              <h3>Answer key</h3>
              {[
                num(k.gap) + ' unmatched',
                signed(k.change) + ' requests',
                names(k.areas) + ' had larger gaps',
                num(k.meals) + ' meal portions',
                roads.verify,
                access.unknown,
              ].map((label, j) => (
                <p key={j} className={score.correct[j] ? 'good' : 'bad'}>
                  {j + 1}. {score.correct[j] ? 'Correct' : 'Review'} · {label}
                </p>
              ))}
              {score.missed.length > 0 && <p>Missed areas · {names(score.missed)}</p>}
              {score.spurious.length > 0 && <p>False flags · {names(score.spurious)}</p>}
              <p>
                Combined plan vs current. Trips with no route change from {num(c.plans[0].stranded)} to{' '}
                {num(c.plans[2].stranded)}. Always inspect local effects separately.
              </p>
            </section>
          )
        })}
      </div>
    </>
  )
}
type Batch = ReturnType<typeof audit>
type Summary = NonNullable<Batch['groups'][number]['summary']>
function Results({ result: r }: { result: Summary }) {
  return (
    <>
      <p>
        {r.n} pair(s) · Median within-pair difference, assisted minus worksheet, {signed(r.points)} points and{' '}
        {signed(r.seconds)} s. Positive time means slower.
      </p>
      <table>
        <thead>
          <tr>
            <th>Measure</th>
            <th>Sheet</th>
            <th>Assisted</th>
          </tr>
        </thead>
        <tbody>
          {(['missed', 'spurious', 'shortage', 'unsafe', 'capacity', 'points', 'seconds'] as const).map(
            (key, i) => (
              <tr key={key}>
                <th>
                  {
                    [
                      'Missed / increases',
                      'False area flags',
                      'Missed shortage',
                      'Unsafe road claim',
                      'Capacity error',
                      'Median / 6',
                      'Median seconds',
                    ][i]
                  }
                </th>
                {r.arms.map((a, j) => (
                  <td key={j}>
                    {num(a[key])}
                    {key === 'missed' ? ' / ' + a.possible : ''}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
    </>
  )
}

function Review({ back }: { back: () => void }) {
  const [batch, setBatch] = useState<Batch>(),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  function reset() {
    setBatch(undefined)
    setError('')
    if (file.current) file.current.value = ''
  }
  return (
    <>
      <div className="bar">
        <h1>Review records</h1>
        <button onClick={back}>Back to trial</button>
      </div>
      <section>
        <small>Local only · consent required</small>
        <h2>Compare paired responses</h2>
        <p>
          Choose every original V6.4 record together. Never split a batch to avoid duplicates. Up to 30 files,
          each at most 64 KiB. Verify permission, reviewer independence, assigned sequence and the clock
          separately. This page checks consistency only.
        </p>
        <label>
          Private JSON files
          <input
            type="file"
            multiple
            accept=".json,application/json"
            ref={file}
            disabled={busy}
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? [])
              setBatch(undefined)
              setError('')
              if (!files.length) return
              if (files.length > 30) {
                setError('Choose at most 30 files.')
                return
              }
              setBusy(true)
              try {
                const raw = await Promise.all(files.map((f) => (f.size > 65536 ? '' : f.text())))
                setBatch(audit(raw, Date.now()))
              } catch {
                setError('Could not read this batch. Retry with the original files.')
              } finally {
                setBusy(false)
              }
            }}
          />
        </label>
        {error && <p role="alert">{error}</p>}
        {batch && (
          <>
            <div className="counts" data-testid="audit">
              {Object.entries(batch.counts).map(([key, n]) => (
                <b key={key}>
                  {key[0].toUpperCase() + key.slice(1)} {n}
                </b>
              ))}
            </div>
            <p>
              Counts are mutually exclusive. Invalid, practice, timing, incomplete and duplicate records are
              excluded in that order. Equal, nonzero counts in all four sequences are required before combining
              results within a role.
            </p>
            <div className="actions">
              <button onClick={reset}>Clear review</button>
              <button
                className="primary"
                onClick={() => save('private-summary', JSON.stringify(batch, null, 2))}
              >
                Save private summary
              </button>
            </div>
          </>
        )}
      </section>
      {batch?.groups.map((g) => (
        <section key={g.role}>
          <small>
            {roles[g.role]} · {g.n} eligible
          </small>
          <h2>{g.balanced ? 'Balanced comparison' : 'Combined results withheld'}</h2>
          {g.summary && <Results result={g.summary} />}
          <p>
            Different cases, device speeds and learning effects can influence these figures. Compare misses
            before speed. Sequence results alone confound case and assistance.
          </p>
          {g.sequences.map((s) => (
            <details key={s.sequence}>
              <summary>
                {s.sequence + 1}. {title(s.sequence)} · {s.n} pairs
              </summary>
              {s.result ? <Results result={s.result} /> : <p>No eligible pairs.</p>}
            </details>
          ))}
          <h3>First checks requested · responses across both rounds</h3>
          {g.priorities.map((p) => (
            <p key={p.key}>
              {priorities[p.key as keyof typeof priorities]} · {p.count}
            </p>
          ))}
        </section>
      ))}
    </>
  )
}
function App() {
  const [mode, set] = useState<'intro' | 'round' | 'between' | 'done' | 'review'>('intro'),
    [pair, setPair] = useState<Pair>()
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [mode])
  const clear = () => {
    setPair(undefined)
    set('intro')
  }
  useEffect(() => {
    window.addEventListener('pagehide', clear)
    return () => window.removeEventListener('pagehide', clear)
  }, [])
  return (
    <>
      <header>
        <div className="wrap bar">
          <div className="brand">
            <Route />
            CrisisRoute<span>V6.4</span>
          </div>
          <b className="offline">
            <LockKeyhole size={15} />
            Offline trial
          </b>
        </div>
      </header>
      <main className="wrap" tabIndex={-1} ref={main}>
        <div className="warning">{WARNING}</div>
        {mode === 'intro' && (
          <Intro
            begin={(p) => {
              setPair(p)
              set('round')
            }}
            review={() => set('review')}
          />
        )}
        {mode === 'review' && <Review back={clear} />}
        {mode === 'round' && pair && (
          <Exercise
            pair={pair}
            clear={clear}
            finish={(r) => {
              const rounds = [...pair.rounds, r]
              setPair({ ...pair, rounds })
              set(rounds.length === 2 ? 'done' : 'between')
            }}
          />
        )}
        {mode === 'between' && pair && (
          <section>
            <ClipboardList />
            <h1>Round 1 locked</h1>
            <p>
              The timer has stopped. The next case uses the{' '}
              {arm(rotation(pair.sequence)[1].assisted).toLowerCase()} view. Answers remain hidden until both
              rounds are locked.
            </p>
            <div className="actions">
              <button className="primary" onClick={() => set('round')}>
                Start round 2
              </button>
              <button onClick={clear}>Withdraw and clear</button>
            </div>
          </section>
        )}
        {mode === 'done' && pair && <Debrief pair={pair} clear={clear} />}
      </main>
      <footer className="wrap">
        Velachery rehearsal · © OpenStreetMap contributors · GHS-POP R2023A © European Union · Mapzen terrain
        · GCC drainage via Reclaim Chennai. Credits and licenses are embedded in this file.
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
