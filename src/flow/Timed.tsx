import { useMemo, useState, useRef } from 'react'
import { CloudRain, Download, Waypoints, ClipboardCheck, ArrowRight } from 'lucide-react'
import { fields55 } from './rapid55'
import { download } from './controls'
import {
  study,
  inspect57,
  filters,
  preceding,
  holds,
  report57,
  pct,
  blankPair,
  verifyPair,
  routes,
  pilot,
  questions,
  grade,
  mark,
  trialReport,
  type Round,
  type Pair,
} from './timed57'
import './timed57.css'

function Summary({ items }: { items: [string, string | number][] }) {
  return (
    <div className="stStats" aria-live="polite">
      {items.map(([name, v]) => (
        <div key={name}>
          <span>{name}</span>
          <b>{v}</b>
        </div>
      ))}
    </div>
  )
}
const viewDates = ['Sep–Oct 2024', 'Nov–Dec 2024']
function Morning() {
  const [index, setIndex] = useState(0),
    [filter, setFilter] = useState(0),
    [day, choose] = useState('2024-10-10')
  const block = study.blocks[index],
    data = block.scores[filter],
    m = data[6],
    positives = m.hit + m.miss
  const { row, result, reason } = inspect57(index, filter, day)
  const max = Math.max(...data.map((s) => s.cost), 1)
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">Chennai airport · 08:30 IST</div>
            <h2>Did the forecast catch the rain report?</h2>
          </div>
          <button onClick={() => download('V5.7-morning.txt', report57())}>
            <Download />
            Export both periods
          </button>
        </div>
        <p>
          Compare two ECMWF runs against a morning station report of at least 25 mm. Both cover the same 24 hours.
          The three-feature model uses both totals and the newer run’s peak three-hour amount.
        </p>
        <div className="stFields">
          <label>
            Test period
            <select
              value={index}
              onChange={(e) => {
                const i = +e.target.value
                setIndex(i)
                choose(
                  study.blocks[i].trace.find((r) => r.level && r.probs[1] < 0.2)?.day ?? study.blocks[i].start,
                )
              }}
            >
              {viewDates.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Report filter
            <select value={filter} onChange={(e) => setFilter(+e.target.value)}>
              {filters.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Report date
            <select value={day} onChange={(e) => choose(e.target.value)}>
              {Array.from({ length: 56 }, (_, i) => {
                const d = preceding(block.start, -i),
                  v = inspect57(index, filter, d)
                return (
                  <option key={d} value={d}>
                    {d} · {v.result ?? (v.reason?.startsWith('Excluded') ? 'Filtered' : 'Gap')}
                  </option>
                )
              })}
            </select>
          </label>
        </div>
        <Summary
          items={[
            ['Dates included', m.n + ' / 56'],
            ['Three-feature hits', positives ? m.hit + ' / ' + positives : '—'],
            ['Missed', m.miss],
            ['False flags', m.false],
          ]}
        />
        <div className="tmHold" role="status">
          <strong>Research only · Held</strong>{' '}
          {filter === 1
            ? 'No positive reports remain when either station reading has condition 3. Detection cannot be measured.'
            : filter === 2
              ? 'A recorded period does not resolve condition 3. Days with a zero code but no explicit period are excluded.'
              : holds[index]}{' '}
          All 15 positive reports across both periods carry condition 3, which marks a start of accumulation. The
          true duration is uncertain.
        </div>
      </section>
      <section className="fCard" aria-live="polite">
        <div className="fLine">
          <h2>{day} · Morning report</h2>
          <b className="tmBadge">{result ?? reason}</b>
        </div>
        <p>
          From {preceding(day, 1)} at 08:30 to {day} at 08:30 IST. Run times show initialization. Delivery times
          are unknown.
        </p>
        {row ? (
          <>
            <div className="tmStrip">
              {[
                ['Older run', row.old, 3],
                ['Newer run', row.new, 2],
              ].map(([name, value, n]) => (
                <div key={name}>
                  <span>{name}</span>
                  <b>{value} mm</b>
                  <small>{preceding(day, +n)} · 17:30 IST</small>
                </div>
              ))}
              <div>
                <span>Three features</span>
                <b>{pct(row.probs[1])}</b>
                <small>Review threshold 20%</small>
              </div>
              <div>
                <span>Reported band</span>
                <b>{['Below 25', '25 to <65', '65 or more'][row.level]} mm</b>
                <small>
                  {row.type === 'flag3'
                    ? 'Condition 3'
                    : row.type === 'zero'
                      ? 'Zero code · no period'
                      : row.type === 'trace'
                        ? 'Trace'
                        : 'Explicit period'}
                </small>
              </div>
            </div>
            <p>
              Newer 3 h peak {row.peak} mm · Single-feature probability {pct(row.probs[0])} · Earlier report{' '}
              {row.previous ? 'at or above' : 'below'} 25 mm{row.lagType === 'flag3' ? ' (condition 3)' : ''}.
            </p>
          </>
        ) : (
          <p>This date contributes no score under the current filter. Missing observations stay unknown.</p>
        )}
      </section>
      <section className="fCard">
        <div className="fLine">
          <h2>What did each method miss?</h2>
          <span>Shorter bars cost less</span>
        </div>
        <p>
          Each miss costs four points in this exercise. Each false flag costs one. Lower Brier loss means better
          probabilities. Direct thresholds use 25 mm and have no Brier score.
        </p>
        {data.map((s, k) => (
          <div key={k} className="tmMethod">
            <div>
              <strong>{study.methods[k]}</strong>
              <span>
                {s.hit} {s.hit === 1 ? 'hit' : 'hits'} · {s.miss} missed · {s.false} false
              </span>
            </div>
            <div>
              <div className="tmBar">
                <i style={{ width: (100 * s.cost) / max + '%' }} />
              </div>
              <span>
                Cost {s.cost} · Brier {s.brier?.toFixed(4) ?? '—'}
              </span>
            </div>
            <div>
              <span>
                Precision {pct(s.precision)} · Recall {pct(s.recall)}
              </span>
              <span>≥65 mm missed {s.severe ? s.severeMiss + ' / ' + s.severe : '—'}</span>
            </div>
          </div>
        ))}
        {filter === 0 && (
          <p>
            95% ranges from resampling weeks. Three-feature Brier gain over training frequency{' '}
            {block.info.loss.map((v) => v.toFixed(4)).join(' to ')}. Misses relative to the newer run{' '}
            {block.info.missDelta.join(' to ')}. These ranges reflect only eight weeks.
          </p>
        )}
        <p>
          NOAA ISD 43279 · Open-Meteo ECMWF IFS, CC BY 4.0 · Derived study. No street prediction or public warning.
          A dash means unavailable.
        </p>
      </section>
    </>
  )
}

function StreetPair() {
  const [form, set] = useState(blankPair),
    [answer, show] = useState<ReturnType<typeof verifyPair> | null>(null)
  const update = (patch: Partial<Pair>) => {
    show(null)
    const streetEdit = [
      'marker',
      'datum',
      'streetRef',
      'stamp',
      'level',
      'depth',
      'ground',
      'tolerance',
      'rain',
    ].some((k) => k in patch)
    const confirmOnly = Object.keys(patch).every((k) => ['same', 'allDay', 'confirmed'].includes(k))
    set({
      ...form,
      ...patch,
      ...(streetEdit ? { confirmed: false, allDay: false } : {}),
      ...(!confirmOnly ? { same: false } : {}),
    })
  }
  const field = (key: keyof Pair, label: string, kind = 'text') => (
    <label key={key}>
      {label}
      <input
        type={kind === 'date' ? 'datetime-local' : 'text'}
        value={String(form[key])}
        maxLength={32}
        inputMode={kind === 'value' ? 'decimal' : undefined}
        onChange={(e) => update({ [key]: e.target.value })}
      />
    </label>
  )
  const measurement = (k: keyof typeof fields55) => field(k, fields55[k], 'value')
  const attest = (key: 'same' | 'confirmed' | 'allDay', name: string) => (
    <label className="tmCheck">
      <input type="checkbox" checked={form[key]} onChange={(e) => update({ [key]: e.target.checked })} />
      {name}
    </label>
  )
  const route = routes.find((r) => r.name === form.route)
  return (
    <form
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault()
        show(verifyPair(form, Date.now()))
      }}
    >
      <section className="fCard">
        <div className="fCap">01 · Street marker</div>
        <h2>Do the field readings agree?</h2>
        <p>
          Use non-personal codes only, with letters, numbers, dots, dashes or underscores. Use the same elevation
          benchmark and maximum error for each reading. Leaving this view clears the entries.
        </p>
        <div className="stFields">
          {field('marker', 'Marker code')}
          {field('streetRef', 'Street record code')}
          {field('datum', 'Benchmark code')}
          {field('stamp', 'Street time IST', 'date')}
          {measurement('ground')}
          {measurement('level')}
          {measurement('depth')}
          {measurement('tolerance')}
          {field('rain', 'Prior hour rain in mm (optional)', 'value')}
        </div>
        {attest('confirmed', 'I checked the marker, source, time and reference elevations.')}
        {attest('allDay', 'I have dry coverage for the entire completed IST day. A single zero is insufficient.')}
      </section>
      <section className="fCard">
        <div className="fCap">02 · Optional outlet check</div>
        <h2>Was the downstream reading taken within 15 minutes?</h2>
        <p>
          The time limit is a collection rule. It does not measure water travel time. Only three documented reaches
          have a traceable path in this survey.
        </p>
        <div className="stFields">
          <label>
            Surveyed reach
            <select value={form.route} onChange={(e) => update({ route: e.target.value, same: false })}>
              <option value="">No outlet selected</option>
              {routes.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          {field('outRef', 'Outlet record code')}
          {field('outStamp', 'Outlet time IST', 'date')}
          {measurement('invert')}
          {measurement('crown')}
          {measurement('tail')}
          {field('obstruction', 'Observed obstruction (%)', 'value')}
          {field('flow', 'Flow in L/s (optional pair)', 'value')}
          {field('capacity', 'Design L/s (optional pair)', 'value')}
        </div>
        {route && (
          <p>
            <strong>{route.path}</strong> ·{' '}
            {route.uncertain
              ? 'Placement unresolved in the drawing. Verify on site before pairing.'
              : 'Confirm the end points and marker connection on site.'}
          </p>
        )}
        {attest(
          'same',
          'I independently verified the marker connection, outlet placement, times and common benchmark.',
        )}
        <div className="fLine">
          <button type="submit" className="fPrimary">
            Check readings
          </button>
          <button
            type="button"
            onClick={() => {
              show(null)
              set(blankPair)
            }}
          >
            Clear readings
          </button>
        </div>
        {answer && (
          <div className="tmHold" role="status">
            <strong>
              {answer.road} · {answer.pair ? 'Paired readings' : 'No pair'}
            </strong>{' '}
            {answer.reason}
            {answer.pair && (
              <p>
                Street date {answer.day} · {answer.minutes} min apart · {answer.outlet} · {form.obstruction}%
                obstruction
                {answer.load === null ? '' : ' · ' + answer.load.toFixed(1) + '% measured flow relative to design'}
                .
              </p>
            )}
          </div>
        )}
        <p>
          Nothing is saved or applied to the map. These checks cannot establish safe passage or explain the cause
          of flooding.
        </p>
      </section>
    </form>
  )
}

function Trial() {
  const rows = useMemo(pilot, [])
  const [role, who] = useState('Practice'),
    [reverse, order] = useState(false),
    [consent, agree] = useState(false)
  const [rounds, record] = useState<Round[]>([]),
    [start, clock] = useState<number | null>(null),
    timer = useRef(0)
  const [answers, change] = useState<string[]>(questions.map(() => ''))
  const tool = rounds.length === 0 ? reverse : !reverse
  const begin = () => {
    if (!consent) return
    timer.current = performance.now()
    clock(Date.now())
  }
  const finish = () => {
    if (start === null) return
    record([...rounds, { tool, started: start, ms: Math.round(performance.now() - timer.current), answers }])
    change(questions.map(() => ''))
    clock(null)
  }
  const reset = () => {
    record([])
    clock(null)
    change(questions.map(() => ''))
    agree(false)
    who('Practice')
    order(false)
  }
  const text = trialReport(rows, role, rounds)
  const partial = answers.some((a) => !a)
  return (
    <section className="fCard">
      <div className="fLine">
        <div>
          <div className="fCap">Velachery · Matched pilot</div>
          <h2>Shelter planning trial</h2>
        </div>
        {(rounds.length > 0 || start !== null) && <button onClick={reset}>Discard trial</button>}
      </div>
      <p>
        Fictional 120 mm storm over six hours. Compare the original exercise at H+3 twice, with identical inputs.
        No live orders. Leaving this panel discards answers.
      </p>
      {rounds.length === 2 ? (
        <div role="status">
          <div className="tmHold">
            <strong>
              {role} ·{' '}
              {rounds.some((r) => grade(rows, r.answers).skipped) ? 'Incomplete pair' : 'Both rounds complete'}
            </strong>{' '}
            Self-declared role. Repeating the task can change performance. No independent impact claim.
          </div>
          {rounds.map((r, i) => {
            const g = grade(rows, r.answers)
            return (
              <div key={i}>
                <h3>
                  Round {i + 1} · {r.tool ? 'Assisted' : 'Worksheet'}
                </h3>
                <Summary
                  items={[
                    ['Time', (r.ms / 1000).toFixed(1) + ' s'],
                    ['Correct', g.points + ' / 6'],
                    ['Skipped', g.skipped],
                    ['Unsafe interpretations', g.unsafe],
                  ]}
                />
                <p>
                  Missed shortage · {mark(g.missed)}. Unsupported blanket closure · {mark(g.restriction)}.
                </p>
              </div>
            )
          })}
          <p>{text.split('\n').at(-1)}</p>
          <details>
            <summary>Review answers and timing</summary>
            <pre>{text}</pre>
          </details>
          <button className="fPrimary" onClick={() => download('V5.7-anonymous-pilot.txt', text)}>
            <Download />
            Save anonymous trial
          </button>
        </div>
      ) : start === null ? (
        <>
          {rounds.length === 0 ? (
            <>
              <p>
                Assign alternating orders to different volunteers. Use a calculator if needed. Time runs until each
                round is submitted, including pauses. Six answers per round. This pilot is separate from the full
                independent review.
              </p>
              <div className="stFields">
                <label>
                  Participant role
                  <select value={role} onChange={(e) => who(e.target.value)}>
                    {['Practice', 'Independent volunteer', 'Planning practitioner'].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Round order
                  <select
                    value={reverse ? 'assisted' : 'manual'}
                    onChange={(e) => order(e.target.value === 'assisted')}
                  >
                    <option value="manual">Worksheet first</option>
                    <option value="assisted">Assisted first</option>
                  </select>
                </label>
              </div>
              <label className="tmCheck">
                <input type="checkbox" checked={consent} onChange={(e) => agree(e.target.checked)} />I agree to
                anonymous answers, role and timing for this exercise. I can discard them at any time. Only a manual
                download saves them.
              </label>
            </>
          ) : (
            <p role="status">First round recorded. The answer key stays hidden until both rounds are finished.</p>
          )}
          <button className="fPrimary" disabled={!consent} onClick={begin}>
            Start {tool ? 'assisted' : 'worksheet'} round <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <div className="fCap">
            Round {rounds.length + 1} · {tool ? 'Assisted' : 'Worksheet'} · Timing active
          </div>
          <p>Unmatched requests equal requests minus served. Compare each intervention to the baseline.</p>
          <div className="tmStrip tmCases">
            {rows.map((r) => (
              <div key={r.name}>
                <strong>{r.name}</strong>
                <span>{r.requests} requests</span>
                <span>{r.served} served</span>
                {tool && (
                  <>
                    <b>{r.gap} unmatched</b>
                    <span>{rows[0].gap - r.gap} fewer than baseline</span>
                  </>
                )}
              </div>
            ))}
          </div>
          <div className="stFields tmQuestions">
            {questions.map(([q, opts], i) => {
              const update = (v: string) => change(answers.map((a, j) => (i === j ? v : a)))
              return (
                <label key={q}>
                  {q}
                  {opts.length ? (
                    <select value={answers[i]} onChange={(e) => update(e.target.value)}>
                      <option value="">Unanswered</option>
                      {opts.map(([v, n]) => (
                        <option key={v} value={v}>
                          {n}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      autoComplete="off"
                      inputMode="numeric"
                      value={answers[i]}
                      placeholder="Whole number"
                      onChange={(e) => {
                        if (/^\d{0,7}$/.test(e.target.value)) update(e.target.value)
                      }}
                    />
                  )}
                </label>
              )
            })}
          </div>
          <button className="fPrimary" onClick={finish}>
            {partial ? 'Finish incomplete round' : 'Submit round'}
          </button>
        </>
      )}
    </section>
  )
}
const views = [
  ['Morning rain', CloudRain],
  ['Street & outlet', Waypoints],
  ['Planning trial', ClipboardCheck],
] as const
export function Timed() {
  const [i, choose] = useState(0)
  return (
    <div className="tmWrap">
      <div className="fLine leNav">
        <div className="fCap">V5.7 · Evidence review</div>
        <div className="acChoices" role="group" aria-label="Timed review tools">
          {views.map(([name, Icon], j) => (
            <button key={name} aria-pressed={i === j} onClick={() => choose(j)}>
              <Icon />
              {name}
            </button>
          ))}
        </div>
      </div>
      {i === 0 ? <Morning /> : i === 1 ? <StreetPair /> : <Trial />}
    </div>
  )
}
