import { useMemo, useRef, useState } from 'react'
import { Download, CloudRain, Waypoints, ClipboardCheck } from 'lucide-react'
import { download } from './controls'
import { WARNING } from '../engine'
import { pilot } from './timed57'
import { reviewBatch, deltaSummary } from './audit58'
import { Survey58 } from './Survey58'
import data from '../../data/flow/study58.json'
import region from '../../data/flow/spatial58.json'
import './pilot58.css'

type Score = (typeof data.blocks)[number]['scores'][number]
const periods = ['A · Jun–Jul', 'B · Aug–Sep', 'C · Oct–Dec stress']
const fixed = (v: number | null, n = 4) => (v === null ? '—' : v.toFixed(n))
const percentage = (n: number, d: number) => (d ? ((100 * n) / d).toFixed(1) + '%' : '—')
const bandNames = ['Below 10%', '10 to <20%', '20% or more']
function totals(i: number) {
  const scores = data.blocks.map((b) => b.scores[i])
  const sum = (key: 'n' | 'hit' | 'miss' | 'false' | 'severe' | 'severeMiss' | 'tn') =>
    scores.reduce((t, r) => t + r[key], 0)
  return {
    n: sum('n'),
    hit: sum('hit'),
    miss: sum('miss'),
    false: sum('false'),
    severe: sum('severe'),
    severeMiss: sum('severeMiss'),
    tn: sum('tn'),
    brier: i < 2 ? null : scores.reduce((v, r) => v + r.n * (r.brier ?? 0), 0) / sum('n'),
  }
}
const pooled = data.methods.map((_, i) => totals(i))
const sampleLabels = ['All matched days', 'Coded wet days', 'Exclude condition 3', 'Wet without condition 3']
const tableLine = (m: ReturnType<typeof totals>, i: number, weight: number) =>
  [
    data.methods[i],
    m.n,
    m.hit,
    m.miss,
    m.false,
    m.tn,
    m.severeMiss + '/' + m.severe,
    percentage(m.hit, m.hit + m.false),
    percentage(m.hit, m.hit + m.miss),
    fixed(m.brier, 5),
    4 * m.miss + m.false,
    weight * m.miss + m.false,
  ].join(' | ')
function export58(weight: number) {
  const out = [
    WARNING,
    'V5.8 · Tharamani · Aggregate research only · No model passed',
    'NWDP Tamil Nadu SW GW TNSWML0002. 08:30 timestamps. Daily/hourly metadata conflict. 24 h assumed, original delivery unverified.',
    'Open-Meteo ECMWF IFS, CC BY 4.0 · 12 UTC D−2 · derived 24 h amounts. NOAA ISD airport comparison is separate.',
    'Fixed 25 mm event, 65 mm high band, fitted screen at 20%. Fixed cost four per miss, one per false flag.',
    'What-if miss cost ' + weight + '. Predictions, thresholds and holds never change.',
    'Method | days | hit | missed | false | correct rejection | high missed | precision | recall | Brier | fixed cost | what-if cost',
    'Pooled · descriptive only',
    ...pooled.map((m, i) => tableLine(m, i, weight)),
  ]
  for (const [j, b] of data.blocks.entries()) {
    out.push(
      '',
      periods[j] + ' · ' + b.start + ' – ' + b.end + ' · Held · ' + b.weeks + ' weeks with events',
      ...b.scores.map((m, i) => tableLine(m, i, weight)),
      '95% weekly Brier gain vs frozen then frequency ' +
        b.bounds.map((r) => r.map((v) => v.toFixed(5)).join(' to ')).join(' / '),
    )
    for (const m of [3, 4])
      for (const [i, v] of (
        b.scores[m] as Score & { bands: { n: number; sum: number; positive: number }[] }
      ).bands.entries())
        out.push(
          [
            data.methods[m],
            bandNames[i],
            v.n + ' cases',
            'Mean probability ' + percentage(v.sum, v.n),
            'Observed ' + percentage(v.positive, v.n),
          ].join(' | '),
        )
    for (const [i, g] of region[j].entries())
      out.push(
        'Meenambakkam also ≥25 mm among ' +
          (i ? 'high' : 'positive') +
          ' reports and misses of frozen then adjusted. ' +
          g.map((t) => t.also25 + '/' + t.paired + ' paired of ' + t.days).join(' · '),
      )
  }
  out.push('', 'Airport check · agreement within 1 mm, then MAE (mm). For each row D−1, D, D+1.')
  data.alignment.forEach((r, i) =>
    out.push(sampleLabels[i] + ' · ' + r.map((t) => t.agree + '/' + t.n + ' · ' + fixed(t.mae, 3)).join(' | ')),
  )
  return out.join('\n')
}

function Rain58() {
  const [which, set] = useState(-1),
    [weight, cost] = useState(4),
    [part, sample] = useState(1)
  const b = data.blocks[which],
    all = b?.scores ?? pooled
  const base = all[3],
    local = all[4],
    events = local.hit + local.miss
  const max = Math.max(...all.map((m) => m.miss * weight + m.false))
  const difference = local.miss * weight + local.false - base.miss * weight - base.false
  const location = which < 0 ? region : [region[which]]
  const high = location.map((r) => r[1][2])
  const others = high.reduce((s, t) => s + t.also25, 0),
    paired = high.reduce((s, t) => s + t.paired, 0)
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <div>
            <div className="fCap">Tharamani · 2025 · Morning gauge</div>
            <h2>Did learning from local errors help?</h2>
          </div>
          <button onClick={() => download('V5.8-gauge.txt', export58(weight))}>
            <Download />
            Export comparisons
          </button>
        </div>
        <p>
          The local correction uses up to 60 prior days, with a three-day reporting delay. A review flag means the
          fitted probability of ≥25 mm reached 20%. It says nothing about the depth on a road.
        </p>
        <div className="acChoices" role="group" aria-label="Choose rain period">
          {['All periods', ...periods].map((s, j) => (
            <button key={s} onClick={() => set(j - 1)} aria-pressed={which === j - 1}>
              {s}
            </button>
          ))}
        </div>
        <div className="stStats" aria-live="polite">
          {(
            [
              ['Matched days', local.n],
              ['≥25 mm', events],
              ['Frozen hits', base.hit + ' / ' + events],
              ['Adjusted hits', local.hit + ' / ' + events],
            ] as const
          ).map(([s, v]) => (
            <div key={s}>
              <span>{s}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="tmHold" role="status">
          <strong>Held for research · {b ? b.start + ' to ' + b.end : 'Three periods, all failed'}</strong>
          {which === -1
            ? 'The correction removed 10 false flags but missed two additional qualifying reports. These pooled counts are descriptive.'
            : which === 0
              ? 'Only one qualifying report. The correction dropped it below the review threshold.'
              : which === 1
                ? 'Both fits missed all three qualifying reports, including two of at least 65 mm.'
                : 'The adjustment gave up one detection and raised probability error. This period shares regional weather with earlier work.'}
        </div>
        <p>
          {paired
            ? 'The second gauge at Meenambakkam also reached 25 mm on ' +
              others +
              ' of ' +
              paired +
              ' paired days when the correction missed a ≥65 mm reading.'
            : 'No missed high readings to compare in this period.'}{' '}
          This follow-up check does not change any score.
        </p>
      </section>
      <section className="fCard">
        <h2>How expensive is a missed report?</h2>
        <p>
          Adjust the cost of a miss relative to one false review. The original study used four. Only the cost bars
          change. Shorter means less cost under this assumption.
        </p>
        <div className="svRange">
          <label>
            Miss cost · {weight}×
            <input
              aria-label="Miss cost"
              type="range"
              min="1"
              max="10"
              step="1"
              value={weight}
              onChange={(e) => cost(+e.target.value)}
            />
          </label>
          <button onClick={() => cost(4)}>Reset to 4×</button>
        </div>
        <p role="status" className="svCost">
          {difference === 0
            ? 'Equal exercise cost'
            : 'Local correction costs ' +
              Math.abs(difference) +
              (difference > 0 ? ' more' : ' fewer') +
              ' points than the frozen fit'}{' '}
          at {weight}×.
        </p>
        {all.map((m, i) => (
          <div className="tmMethod" key={i}>
            <div>
              <strong>{data.methods[i]}</strong>
              <span>
                {m.hit} caught · {m.miss} missed · {m.false} false
              </span>
            </div>
            <div>
              <div className="tmBar">
                <i style={{ width: (100 * (m.miss * weight + m.false)) / max + '%' }} />
              </div>
              <span>
                Cost {m.miss * weight + m.false} · Brier {fixed(m.brier)}
              </span>
            </div>
            <div>
              <span>
                Precision {percentage(m.hit, m.hit + m.false)} · Recall {percentage(m.hit, events)}
              </span>
              <span>≥65 mm missed {m.severe ? m.severeMiss + ' / ' + m.severe : '—'}</span>
            </div>
          </div>
        ))}
        <p>
          The direct trigger uses forecast mm. Repeat uses the reading three days earlier. Brier loss measures
          probability error, with lower values preferred. A dash means unavailable or inapplicable.
        </p>
        <details>
          <summary>Check calibration and uncertainty</summary>
          {(b ? [b] : data.blocks).map((v) => (
            <div key={v.start}>
              <h3>
                {v.start} to {v.end}
              </h3>
              <p>
                {v.weeks} weeks with qualifying reports. The 95% range for Brier improvement over the frozen fit
                was {v.bounds[0].map((t) => t.toFixed(5)).join(' to ')}. Over local frequency it was{' '}
                {v.bounds[1].map((t) => t.toFixed(5)).join(' to ')}.
              </p>
              <div className="svBands">
                {[3, 4].map((i) => (
                  <div key={i}>
                    <b>{data.methods[i]}</b>
                    {(v.scores[i] as Score & { bands: { n: number; sum: number; positive: number }[] }).bands.map(
                      (t, j) => (
                        <p key={j}>
                          {bandNames[j]} · {t.n} days
                          <br />
                          {percentage(t.sum, t.n)} predicted · {percentage(t.positive, t.n)} observed
                        </p>
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </details>
      </section>
      <section className="fCard">
        <div className="fCap">Separate clock check · Meenambakkam</div>
        <h2>Does the date line up at the airport?</h2>
        <p>
          The state archive records 08:30 for both gauges. Its title says daily while its description says hourly.
          We compared airport bulletin amounts with nearby Meenambakkam readings from 2 January to 23 August 2025
          using the same dates and both adjacent dates.
        </p>
        <div className="stFields svSingle">
          <label>
            Airport sample
            <select value={part} onChange={(e) => sample(+e.target.value)}>
              {sampleLabels.map((s, i) => (
                <option key={s} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="tmStrip tmCases" aria-live="polite">
          {data.alignment[part].map((t, i) => (
            <div key={i}>
              <span>{['Previous day', 'Same day', 'Next day'][i]}</span>
              <b>{t.n ? t.agree + ' / ' + t.n : 'No cases'}</b>
              <span>{t.n ? 'within 1 mm · MAE ' + fixed(t.mae, 2) + ' mm' : 'Agreement unknown'}</span>
            </div>
          ))}
        </div>
        <p>
          Wet means a coded bulletin amount of at least 1 mm. All wet matches disappear when disputed accumulation
          condition 3 is excluded. The calendar is plausible, but the 24-hour window at Tharamani remains
          unconfirmed.
        </p>
        <p>
          Sources · NWDP Tamil Nadu SW GW, NOAA ISD 43279 and Open-Meteo ECMWF IFS (CC BY 4.0). Forecast
          initialized 15 hours before the assumed window. Delivery time unknown. Derived aggregates only.
        </p>
      </section>
    </>
  )
}

function Planners() {
  const rows = useMemo(pilot, [])
  const [batch, set] = useState<ReturnType<typeof reviewBatch> | null>(null),
    [notice, tell] = useState(''),
    [yes, permit] = useState(false)
  const serial = useRef(0)
  const clear = () => {
    serial.current++
    set(null)
    tell('')
    permit(false)
  }
  async function load(files: File[]) {
    const id = ++serial.current
    set(null)
    if (!yes || files.length < 1 || files.length > 30 || files.some((f) => f.size > 65536)) {
      tell('Select 1–30 anonymous records, up to 64 KB each.')
      return
    }
    tell('Checking records…')
    try {
      const texts = await Promise.all(files.map((f) => f.text()))
      if (id !== serial.current) return
      const results = reviewBatch(rows, texts, Date.now())
      set(results)
      tell(
        files.length +
          (files.length === 1 ? ' file' : ' files') +
          ' checked · ' +
          results.accepted.length +
          (results.accepted.length === 1 ? ' eligible complete pair' : ' eligible complete pairs'),
      )
    } catch {
      if (id === serial.current) tell('Cannot read this selection. No results retained.')
    }
  }
  return (
    <section className="fCard">
      <div className="fCap">Private · Local processing</div>
      <h2>Review anonymous planning trials</h2>
      <p>
        Use the two-round files saved in Timed review → Planning trial. Each score and timing difference is
        recalculated. Edited, partial, practice and repeated records stay separate. No names or attachments are
        sent anywhere.
      </p>
      <label className="tmCheck">
        <input type="checkbox" checked={yes} onChange={(e) => (e.target.checked ? permit(true) : clear())} />I have
        permission to review these anonymous trial files.
      </label>
      <div className="fLine">
        <input
          aria-label="Anonymous trial files"
          type="file"
          accept=".txt,text/plain"
          multiple
          disabled={!yes}
          onChange={(e) => {
            const files = Array.from(e.target.files ?? [])
            e.target.value = ''
            void load(files)
          }}
        />
        <button onClick={clear}>Clear trial review</button>
      </div>
      <p role="status">{notice || 'No trial records loaded.'}</p>
      {batch && (
        <>
          <div className="stStats">
            {[
              ['Practice', batch.practice],
              ['Incomplete', batch.incomplete],
              ['Duplicates', batch.duplicate],
              ['Invalid', batch.invalid],
            ].map(([s, v]) => (
              <div key={s}>
                <span>{s}</span>
                <b>{v}</b>
              </div>
            ))}
          </div>
          {batch.accepted.length === 0 ? (
            <p>No eligible pairs. Time and accuracy differences are unknown.</p>
          ) : (
            <>
              <div className="tmHold">
                <strong>Self-declared roles only</strong>Compare the two orders separately. Differences are
                assisted minus worksheet. A negative time means a faster assisted round. Two records cannot prove
                independent participants.
              </div>
              {['Independent volunteer', 'Planning practitioner'].flatMap((role) =>
                [false, true].map((first) => {
                  const group = batch.accepted.filter((r) => r.role === role && r.rounds[0].tool === first)
                  if (!group.length) return null
                  const d = deltaSummary(group, rows)
                  return (
                    <div key={role + first}>
                      <h3>
                        {role} · {first ? 'Assisted first' : 'Worksheet first'}
                      </h3>
                      <p>
                        {d.n} complete · Median time change {d.seconds?.toFixed(2)} s · Median score change{' '}
                        {d.points} out of 6
                      </p>
                      <p>
                        Worksheet → assisted counts · Missed shortages {d.shortages.join(' → ')} · Unsupported
                        restrictions {d.closures.join(' → ')} · Unsafe interpretations {d.unsafe.join(' → ')}
                      </p>
                    </div>
                  )
                }),
              )}
            </>
          )}
        </>
      )}
      <p>
        All copies sharing a round start time are excluded among complete non-practice records. This checks
        consistency only. Neither authenticity nor field impact is established. Leaving clears this review.
      </p>
    </section>
  )
}
const tabs = [
  ['Tharamani rain', CloudRain],
  ['Drain survey', Waypoints],
  ['Planner records', ClipboardCheck],
] as const
export function Pilot58() {
  const [page, set] = useState(0)
  return (
    <div className="tmWrap svWrap">
      <div className="fLine leNav">
        <div className="fCap">V5.8 · Pilot review</div>
        <div className="acChoices" role="group" aria-label="Pilot evidence">
          {tabs.map(([label, Icon], i) => (
            <button key={label} aria-pressed={i === page} onClick={() => set(i)}>
              <Icon />
              {label}
            </button>
          ))}
        </div>
      </div>
      {page === 0 ? <Rain58 /> : page === 1 ? <Survey58 /> : <Planners />}
    </div>
  )
}
