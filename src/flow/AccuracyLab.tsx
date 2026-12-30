import { useMemo, useState } from 'react'
import { Download, CloudRain, MapPin, Gauge, ClipboardCheck } from 'lucide-react'
import { areas, cellZones, centre, survey } from './core'
import { W, H, dx, dy, points, roads } from '../pilot/model'
import type { Log } from './learn'
import { download } from './controls'
import {
  archive,
  dates,
  names,
  rowsFor,
  scoreGrid,
  methods,
  percent,
  checkpointReview,
  summary,
  periods,
  part,
  ranks,
  spatial,
  type Slice,
  type Cut,
  type Study,
  type MapRule,
  type Score,
  type FieldReview,
} from './accuracy'
import './accuracy.css'

function Choices<T extends string>({
  options,
  selected,
  onSelect,
  label,
}: {
  options: Record<T, string>
  selected: T
  onSelect: (key: T) => void
  label: string
}) {
  return (
    <div className="acChoices" role="group" aria-label={label}>
      {(Object.keys(options) as T[]).map((k) => (
        <button key={k} aria-pressed={selected === k} onClick={() => onSelect(k)}>
          {options[k]}
        </button>
      ))}
    </div>
  )
}

function Overview({ v, event }: { v: Score; event: string }) {
  const positives = v.hit + v.miss
  return (
    <div className="acOverview" role="status">
      <div>
        <small>{event} detected</small>
        <strong>
          {v.hit} <span>of {positives}</span>
        </strong>
        <small>{percent(v.recall)} recall</small>
      </div>
      <div>
        <small>Missed</small>
        <strong>{v.miss}</strong>
        <small>of {positives} positives</small>
      </div>
      <div>
        <small>False alarms</small>
        <strong>{v.false}</strong>
        <small>of {v.hit + v.false} flags</small>
      </div>
      <div>
        <small>Precision</small>
        <strong>{percent(v.precision)}</strong>
        <small>of flags correct</small>
      </div>
    </div>
  )
}

function Comparison({ order, rows }: { order: readonly string[]; rows: Record<string, Score> }) {
  return (
    <div className="acRows">
      {order.map((k, i) => {
        const r = rows[k],
          total = r.hit + r.miss
        return (
          <div key={k} className="acRow">
            <div className="acMethod">
              <b>{names[k]}</b>
              {!i && <span>Experimental</span>}
            </div>
            <div className="acHits">
              <div className="fLine">
                <b>{r.hit} caught</b>
                <span>{r.miss} missed</span>
              </div>
              <div className={'acBar' + (total ? '' : ' acEmpty')} aria-hidden="true">
                <i style={{ width: percent(r.recall ?? 0) }} />
              </div>
            </div>
            <div>
              <small>False alarms</small>
              <b>{r.false}</b>
            </div>
            <div>
              <small>Precision</small>
              <b>{percent(r.precision)}</b>
            </div>
            <div>
              <small>Brier loss</small>
              <b>{r.brier?.toFixed(5) ?? '—'}</b>
            </div>
          </div>
        )
      })}
      <p>
        Each bar covers all observed positives. Teal shows detections and stripes show misses. Lower Brier loss
        means probabilities were closer to outcomes. A dash means the rate cannot be calculated.
      </p>
    </div>
  )
}

function Weather({ study }: { study: Study }) {
  const air = study === 'airport'
  const [slice, choose] = useState<Slice>('both'),
    [cut, setCut] = useState<Cut>('primary')
  const keys = methods[study],
    rows = rowsFor(study, slice, cut),
    v = rows[keys[0]],
    ref = rows[air ? 'group' : 'month']
  const selected = periods.filter((k) => slice === 'both' || slice === k)
  const audit = archive.gauge.audit.filter((v) => slice === 'both' || slice === v.fold)
  const incomplete = selected.reduce((s, k) => s + archive.airport.tests[k].counts.missing, 0)
  const severe = audit.reduce((s, v) => s + v.severe, 0)
  const stages = archive.airportFit
  return (
    <>
      <section className="fCard">
        <div className="fLine">
          <h2>{air ? 'Was rain reported at Chennai airport?' : 'Did Tharamani record at least 25 mm?'}</h2>
          <span className="acTag">Research only</span>
        </div>
        <p>
          {air
            ? 'A positive window has at least one current rain code in twelve half-hour reports. It tells us whether rain was reported at the airport, without measuring street flooding.'
            : 'A positive day reaches the daily archive threshold. The five-station model uses rain records from two to eight days earlier. Archive day boundaries and sensor quality remain uncertain.'}
        </p>
        <div className="acFilters">
          <Choices
            label="Test period"
            options={{ both: 'Both periods', ...dates[study] }}
            selected={slice}
            onSelect={choose}
          />
          {air ? (
            <Choices
              label="Screening cutoff"
              options={{ primary: '20% cutoff', half: '50% cutoff' }}
              selected={cut}
              onSelect={setCut}
            />
          ) : (
            <span className="fSub">Cutoffs locked on 2006–10 data</span>
          )}
        </div>
        <Overview v={v} event={air ? 'Rain windows' : 'Rain days'} />
        <div className="acNote">
          {air ? (
            <>
              <b>{v.n} complete six-hour windows</b> · {incomplete} incomplete windows excluded.{' '}
              {cut === 'primary'
                ? 'The 20% screen counts a miss as four extra checks.'
                : 'The 50% screen flags fewer windows and misses more rain.'}{' '}
              Neither cutoff is an alert threshold.
            </>
          ) : (
            <>
              <b>{v.n.toLocaleString('en-US')} archived days</b> · The five-station model missed {v.severeMiss} of{' '}
              {severe} days with at least 65 mm. Always predicting below 25 mm would look{' '}
              {percent(rows.never.tn / v.n)} correct while missing every qualifying day.
            </>
          )}
        </div>
      </section>
      <div className="acSplit">
        <section className="fCard">
          <div className="fCap">Same cases for each method</div>
          <h2>How the methods compare</h2>
          <Comparison order={keys} rows={rows} />
        </section>
        <section className="fCard acDecision">
          <div className="fCap">Release decision</div>
          <h2>Keep the model experimental</h2>
          <p>
            {names[keys[0]]} missed <b>{v.miss}</b> positives and raised <b>{v.false}</b> false alarms. The{' '}
            {air ? 'grouped forecast' : 'monthly'} reference missed <b>{ref.miss}</b> with <b>{ref.false}</b> false
            alarms.
          </p>
          <h3>Change in Brier loss</h3>
          <p>
            Positive values favour the experiment.{' '}
            {slice === 'both' ? 'Both 95% intervals include zero.' : 'The 95% interval includes zero.'}
          </p>
          {selected.map((k) => {
            const s = part(study, k, cut)
            return (
              <div className="acInterval" key={k}>
                <div className="fLine">
                  <b>{dates[study][k]}</b>
                  <b>+{s.gain.toFixed(5)}</b>
                </div>
                <small>
                  {s.low.toFixed(5)} to {s.high.toFixed(5)} · {s.blocks} blocks
                </small>
              </div>
            )
          })}
          <p>
            We required at least 0.02 improvement in each period, a positive lower bound and no increase in misses
            or weighted cost. No operational change.
          </p>
        </section>
      </div>
      <details className="fCard">
        <summary>Calibration, error counts and data coverage</summary>
        <div className="acSplit">
          <div>
            <h3>Predicted vs observed</h3>
            <p>
              {names[keys[0]]} grouped by predicted probability. A close match is desirable. Small samples are
              unstable.
            </p>
            <div className="acGrid">
              <b>Range</b>
              <b>Mean</b>
              <b>Observed</b>
              <b>Cases</b>
            </div>
            {v.bins.map((b, i) => (
              <div className="acGrid" key={i}>
                <span>{['<1%', '1–<5%', '5–<10%', '10–<20%', '20–<50%', '≥50%'][i]}</span>
                <span>{percent(b.mean)}</span>
                <span>{percent(b.n ? b.wet / b.n : null)}</span>
                <span>{b.n}</span>
              </div>
            ))}
          </div>
          <div>
            <h3>What did each rule cost?</h3>
            <p>
              For illustration, a miss costs four follow-up checks and a false alarm costs one. Correct negatives
              are shown separately.
            </p>
            {keys.map((k) => (
              <div className="acCost" key={k}>
                <b>{names[k]}</b>
                <span>
                  {rows[k].tn} correct negatives · {rows[k].cost} checks
                </span>
              </div>
            ))}
          </div>
        </div>
        <h3>Training and exclusions</h3>
        {air ? (
          <>
            <p>
              Training used {stages.train.n} complete windows in 2024, including {stages.train.positive} positives.{' '}
              {stages.train.invalidForecast} windows lacked a valid forecast pair and {stages.train.missing} more
              lacked complete reports. Development used {stages.development.counts.n} complete windows through 29
              May 2025. Only complete pairs entered scoring.
            </p>
            <p>
              IEM VOMM airport reports use nearby Open-Meteo GFS and ECMWF estimates requested for Velachery. The
              forecast grid cells and airport differ in location. Retrospective inputs cannot establish when a
              forecast was received. The two 2025 test periods differ from V5.1’s 2026 sample.
            </p>
          </>
        ) : (
          <>
            <p>
              Chennai DSS via CashlessConsumer. Four identical station-years at Nungambakkam and Mylapore were
              quarantined. Training used 1992–2004. Calibration fixed five stations at 17%, local at 22% and month
              at 100%. The first eight days of each year, incomplete cases and 2005, 2015 and 2017 were excluded.
            </p>
            <div className="acGrid">
              <b>Year</b>
              <b>Days</b>
              <b>≥25 mm</b>
              <b>≥65 mm</b>
            </div>
            {audit.map((r) => (
              <div className="acGrid" key={r.year}>
                <span>{r.year}</span>
                <span>{r.scored}</span>
                <span>{r.positive}</span>
                <span>{r.severe}</span>
              </div>
            ))}
          </>
        )}
        <p>
          Intervals use 2,000 paired resamples of {air ? '7' : '14'}-day calendar blocks. Nearby cases may belong
          to one storm. The archive cannot validate flood depths, routes or evacuations.
        </p>
      </details>
    </>
  )
}

const gridPath = (cells: number[]) =>
  cells
    .map(
      (i) =>
        'M' + (i % ranks.nx) * dx + ',' + Math.floor(i / ranks.nx) * dy + 'h' + dx + 'v' + dy + 'h-' + dx + 'Z',
    )
    .join('')
function Streets() {
  const [rule, select] = useState<MapRule>('default'),
    [margin, adjust] = useState<'exact' | 'near'>('exact')
  const { cells } = archive.gauge.streets
  const [focus, mark] = useState(cells[0])
  const roadPath = useMemo(
    () =>
      roads
        .flatMap(([, kind, , parts]) =>
          kind > 2 ? [] : parts.map(([a, b]) => 'M' + points[a].join(',') + 'L' + points[b].join(',')),
        )
        .join(''),
    [],
  )
  const s = scoreGrid(rule, margin === 'near' ? 1 : 0)
  const [cx, cy] = centre(focus)
  const land = s.included.size.toLocaleString('en-US') + ' of ' + ranks.land.toLocaleString('en-US')
  return (
    <section className="fCard">
      <div className="fLine">
        <h2>Did the inspection list cover reported streets?</h2>
        <span className="acTag">Three reported cells only</span>
      </div>
      <p>
        Velachery · 2021–25 municipal inventory. Each rule selects the same {ranks.count} land cells. Compare exact
        matches with a one-cell margin in all directions, including diagonals.
      </p>
      <div className="acFilters">
        <Choices label="Inspection rule" options={spatial} selected={rule} onSelect={select} />
        <Choices
          label="Location tolerance"
          options={{ exact: 'Exact cell', near: 'One-cell margin' }}
          selected={margin}
          onSelect={adjust}
        />
      </div>
      <div className="acMapSplit">
        <div>
          <svg
            viewBox={'-90 -90 ' + (W + 180) + ' ' + (H + 180)}
            className="acMap"
            role="img"
            aria-label={'Velachery inspection map, ' + s.hit + ' of ' + cells.length + ' matched. North is up.'}
          >
            <rect width={W} height={H} fill="#f4f2e9" />
            <path d={gridPath(survey.wet.flatMap((v, k) => (v ? [k] : [])))} fill="#9ac6e2" />
            <path d={gridPath([...s.included])} fill="#b0dfd2" />
            <path d={gridPath(ranks.sets[rule].cells)} fill="#148377" />
            <path d={roadPath} fill="none" stroke="#426275" strokeOpacity=".39" strokeWidth="5" />
            <g fill="#183d51" fontWeight="800" fontSize="72" textAnchor="middle">
              <rect x={W - 203} y="55" width="155" height="230" rx="30" fill="white" />
              <path d={'M' + (W - 126) + ' 80l-42 95 42-18 42 18Z'} />
              <text x={W - 126} y="254">
                N
              </text>
            </g>
            {cells.map((k, i) => {
              const [x, y] = centre(k)
              return (
                <g key={k}>
                  <circle
                    cx={x}
                    cy={y}
                    r="82"
                    fill={s.included.has(k) ? '#16456a' : '#a33727'}
                    stroke="white"
                    strokeWidth="13"
                  />
                  <text x={x} y={y + 31} fontSize="89" fontWeight="800" textAnchor="middle" fill="#fff">
                    {i + 1}
                  </text>
                </g>
              )
            })}
            <circle cx={cx} cy={cy} r="105" fill="none" stroke="#102e41" strokeWidth="10" />
          </svg>
          <div className="acLegend">
            <span>Selected</span>
            <span style={{ display: margin === 'near' ? undefined : 'none' }}>Margin</span>
            <span>Water</span>
          </div>
          <div className="fSub">
            Roads © OpenStreetMap contributors · cells about 60 m wide. Numbers mark reported cells. The ring
            marks the selected report.
          </div>
        </div>
        <div>
          <div className="acOverview acPair" role="status">
            <div>
              <small>Reports matched</small>
              <strong>
                {s.hit} <span>of {cells.length}</span>
              </strong>
              <small>{s.miss} missed</small>
            </div>
            <div>
              <small>Land covered</small>
              <strong>{percent(s.share)}</strong>
              <small>{land} cells</small>
            </div>
          </div>
          <p>
            {margin === 'exact'
              ? 'No method hit any of these three cells exactly. The sample is too small to rank methods.'
              : 'A wider search can cover more reports by covering more land. The coloured margin counts toward the total area.'}
          </p>
          <h3>Inspect a report</h3>
          {cells.map((k, i) => (
            <button className="acPoint" key={k} aria-pressed={focus === k} onClick={() => mark(k)}>
              <span>
                {i + 1} · {areas[cellZones[k]].name}
              </span>
              <b>{s.included.has(k) ? 'Matched' : 'Missed'}</b>
            </button>
          ))}
          <p role="status">
            Cell {focus} · {areas[cellZones[focus]].name} ·{' '}
            {ranks.sets[rule].cells.includes(focus)
              ? 'In the original list'
              : s.included.has(focus)
                ? 'Within the margin only'
                : 'Outside this search'}
          </p>
          <div className="acNote">
            Unreported streets remain unknown. These reports cannot establish a false-alarm rate, flood depth or
            safe route.
          </div>
          <p>
            {rule === 'elevation'
              ? 'Lowest terrain first.'
              : 'Peak simulated excess over 48 hours after a hypothetical 120 mm storm in six hours. ' +
                (rule === 'zero' ? 'Background removal disabled.' : 'As-drawn drains with default removal.')}{' '}
            The cutoff selected {s.selectedTies} of {s.ties} cells at the boundary value, ordered by cell ID.
          </p>
          <p>
            GCC / TNGIS via @reclaimchennai · CC BY 4.0. Approximate street locations deduplicated by ward, street
            and cell. This is a screening exercise across years.
          </p>
        </div>
      </div>
    </section>
  )
}

function Field({ value }: { value: FieldReview }) {
  return (
    <section className="fCard">
      <div className="fLine">
        <h2>What happened at the checkpoints?</h2>
        <span className="acTag">Private · read only</span>
      </div>
      <p>
        Only completed days in this forecast book qualify. Each forecast retains the original and adaptive
        probabilities issued before that day. Both are scored at 50%.
      </p>
      {!value ? (
        <div className="acNote">Book unavailable. Coverage unknown.</div>
      ) : (
        <>
          <div className="acOverview">
            <div>
              <small>Completed days</small>
              <strong>{value.completed}</strong>
            </div>
            <div>
              <small>Pending days</small>
              <strong>{value.pending}</strong>
            </div>
            <div>
              <small>Eligible pairs</small>
              <strong>{value.base.n}</strong>
            </div>
            <div>
              <small>Unknown pairs</small>
              <strong>{value.unknown}</strong>
            </div>
          </div>
          {value.base.n ? (
            <Comparison rows={{ base: value.base, learned: value.learned }} order={['learned', 'base']} />
          ) : (
            <div className="acNote">No eligible checkpoint pairs. No score can be calculated.</div>
          )}
          <p>
            Of {value.total} completed checkpoint opportunities, {value.unattributed} lack a reference on an
            existing label. Missing, withdrawn, reused and unattributed results stay unknown. Corrections apply only to the
            outcome.
          </p>
        </>
      )}
      <h3>What qualifies as evidence?</h3>
      <p>
        Use the Forecast log to record a referenced field or official report for a specific checkpoint after its
        full day ends in India. Keep the day unknown if dry coverage is uncertain. Rain estimates and gauge
        readings cannot establish checkpoint flooding.
      </p>
      <p>
        References are owner attestations. Independent verification is still needed. This view reads only the book
        available in the current app. It cannot change records, flag a route or promote a model.
      </p>
    </section>
  )
}

const tracks = [
  ['Airport rain', CloudRain],
  ['Tharamani gauge', Gauge],
  ['Street checks', MapPin],
  ['Field evidence', ClipboardCheck],
] as const
export function AccuracyLab({ log, unavailable }: { log: Log; unavailable: boolean }) {
  const [tab, choose] = useState(0)
  const field = unavailable ? null : checkpointReview(log, Date.now())
  return (
    <div className="acLab">
      <div className="fLine">
        <div>
          <div className="fCap">Chennai · Evidence review</div>
          <h1>Accuracy lab</h1>
        </div>
        <button onClick={() => download('accuracy-V5.2.txt', summary(field))}>
          <Download />
          Export all results
        </button>
      </div>
      <div className="acTabs" role="group" aria-label="Evidence type">
        {tracks.map(([label, Icon], i) => (
          <button key={label} onClick={() => choose(i)} aria-pressed={tab === i}>
            <Icon />
            {label}
          </button>
        ))}
      </div>
      {tab < 2 ? (
        <Weather key={tab} study={tab ? 'gauge' : 'airport'} />
      ) : tab === 2 ? (
        <Streets />
      ) : (
        <Field value={field} />
      )}
      <div className="fSub">
        The private text export includes both test periods, all fixed cutoffs, street coverage and aggregate
        checkpoint counts. It omits personal references and dates from the book.
      </div>
    </div>
  )
}
