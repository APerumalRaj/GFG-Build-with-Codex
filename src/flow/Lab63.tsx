import { createRoot } from 'react-dom/client'
import { useState, useEffect } from 'react'
import { Route, Download, LockKeyhole, ArrowRight } from 'lucide-react'
import { WARNING } from '../engine'
import { fmt, inputs } from './core'
import { download } from './controls'
import { collect, evaluateCase, hours, report, storms, versions } from './calibration63'
import stage from './canal63.json'
import './field62.css'
import './lab63.css'

const sign = (n: number) => (n === 0 ? '0' : (n > 0 ? '+' : '−') + fmt(Math.abs(n)))
const tone = (n: number) => (n > 0 ? 'plus' : n < 0 ? 'minus' : 'flat')
const results = new Map<number, ReturnType<typeof collect>>()

function Study() {
  const { primary, noon } = stage
  const pairs = Object.values(noon.blocks)
  const totals = pairs.reduce(
    (t, b) => [t[0] + b.all.ridge.rises, t[1] + b.all.ridge.falseRise, t[2] + b.all.ridge.n],
    [0, 0, 0],
  )
  return (
    <article className="study">
      <div className="row">
        <strong className="eyebrow">Historical check · Mambalam Canal, CIT Nagar</strong>
        <span className="hold">Research hold</span>
      </div>
      <h2>Can the model anticipate a change in level?</h2>
      <p>
        The planned 11 am to 1 pm check had {primary.counts.train.matched} training days and no qualifying
        test days. No score. A separate noon study used {noon.counts.train.matched} training days and{' '}
        {totals[2]} test days.
      </p>
      <div className="pair">
        {pairs.map((b, i) => {
          const p = b.all.persistence,
            r = b.all.ridge
          const range = i ? '5 Jan – 24 Apr 2026' : '5 Nov – 31 Dec 2025'
          return (
            <div key={i}>
              <strong>{range}</strong>
              <p>
                {r.n} of {i ? noon.counts.B.planned : noon.counts.A.planned} days matched
              </p>
              <div className="errors">
                {p.mae.toFixed(4)} <ArrowRight size={17} /> {r.mae.toFixed(4)}
              </div>
              <small>Mean absolute error in instrument units · last reading → ridge model</small>
              <p>
                <b>{(100 * (1 - r.mae / p.mae)).toFixed(1)}% lower error</b> · {r.falseRise} false rises
              </p>
              <small>
                Follow-up check · always predicting zero gives a lower error of {b.postHocZeroMae.toFixed(4)}.
              </small>
            </div>
          )
        })}
      </div>
      <div className="warning">
        The model flagged all {totals[0]} recorded rises, plus {totals[1]} false rises. Of {totals[2]} noon
        values, {noon.counts.A.zeroTargets + noon.counts.B.zeroTargets} were zero. We do not know what zero
        denotes. The sensor’s level datum and publication times are unverified. No street-level prediction or
        operational use.
      </div>
      <details>
        <summary>Methods and missing readings</summary>
        <p>
          Chennai DSS archive via CashlessConsumer / UngalSoththu. Rain gauge CHNZ13SRG03 at Anna University
          is {stage.km} km away. Rain data ends 17 February 2026. Missing and duplicate readings are excluded.
          All times are IST.
        </p>
        <p>
          The fitted change uses the 11 am level, hourly and daily changes and rainfall from two days earlier.
          Both approaches use identical rows. Removing the hourly change reduced error in both windows. That
          result needs a fresh test before changing the model.
        </p>
        <p>
          The instrument experiment is separate from Velachery. Neither the canal nor this model supplies
          boundary conditions for the simulation. The exported JSON contains all feature comparisons.
        </p>
      </details>
    </article>
  )
}

function Panel({
  run,
  frame,
  setFrame,
}: {
  run: ReturnType<typeof collect>
  frame: number
  setFrame: (n: number) => void
}) {
  const [id, choose] = useState(4)
  const { baseline: b, rows, leaders } = run.views[frame],
    r = rows[id - 1]
  const most = Math.max(1, ...rows.map((row) => Math.abs(row.delta)))
  const residual = Math.max(...run.cases.map((c) => c.residual))
  const rain = run.cases[0].rain
  return (
    <>
      <article className="simulation">
        <div className="row">
          <h2>As-drawn baseline</h2>
          <span className="pill">
            H+{b.hour} · {fmt(rain.slice(0, b.hour).reduce((x, y) => x + y, 0))} mm so far
          </span>
        </div>
        <div className="numbers">
          <div>
            <small>Unmatched requests</small>
            <b data-testid="gap">{fmt(b.gap)}</b>
          </div>
          <div>
            <small>Excluded segments</small>
            <b>{fmt(b.blocked)}</b>
          </div>
          <div>
            <small>Modeled exposure</small>
            <b>{fmt(b.exposed)} people</b>
          </div>
          <div>
            <small>Balance checks</small>
            <b>
              {run.cases.length * 49} / {run.cases.length * 49} passed
            </b>
          </div>
        </div>
        <small>
          Exposure counts people in cells with at least 30 mm of modeled water above storage. This is an
          assumed threshold. It cannot establish actual flood depth.
        </small>
      </article>
      <div className="split">
        <article>
          <div className="eyebrow">One assumption at a time</div>
          <h2>Change in unmatched requests</h2>
          <p className="caption" role="status">
            {leaders.length
              ? 'Largest absolute change · ' + leaders.join(' / ')
              : 'No change in the district gap at this hour.'}
          </p>
          <div className="legend">
            <span>← Fewer</span>
            <span>More →</span>
          </div>
          {rows.map((row) => (
            <button
              key={row.id}
              className="factor"
              data-testid={'factor-' + row.id}
              aria-pressed={id === row.id}
              onClick={() => choose(row.id)}
            >
              <span>{row.label}</span>
              <span className="axis" aria-hidden="true">
                <i className={tone(row.delta)} style={{ width: (Math.abs(row.delta) / most) * 50 + '%' }} />
              </span>
              <b className={tone(row.delta)}>{sign(row.delta)}</b>
            </button>
          ))}
          <small>
            Select a row to inspect local changes. The bars compare magnitudes at the selected hour. Removing
            a process is a diagnostic test, never a proposed intervention.
          </small>
        </article>
        <article className="detail">
          <div className="eyebrow">Selected change · H+{b.hour}</div>
          <h2>{r.label}</h2>
          <p>{r.detail}</p>
          <div className="compare">
            <strong>Unmatched requests</strong>
            <b data-testid="result">
              {fmt(b.gap)} → {fmt(r.result.gap)}
            </b>
          </div>
          <div className="compare">
            Excluded segments
            <b>
              {fmt(r.result.blocked)} ({sign(r.blocked)})
            </b>
          </div>
          <div className="compare">
            Exposed people
            <b>
              {fmt(r.result.exposed)} ({sign(r.exposed)})
            </b>
          </div>
          <h3>Change over time</h3>
          <div className="times">
            {r.path.map((value, k) => (
              <button type="button" key={k} aria-pressed={k === frame} onClick={() => setFrame(k)}>
                <small>H+{hours[k]}</small>
                <b className={tone(value)}>{sign(value)}</b>
              </button>
            ))}
          </div>
          <p className={r.reversal ? 'warning' : 'caption'}>
            {r.reversal
              ? 'Direction reverses across hours. A smaller gap at one time can become a larger gap later.'
              : r.path.every((n) => n === 0)
                ? 'No district gap change at the five checkpoints. Local effects may differ.'
                : 'No direction reversal at the five checkpoints.'}
          </p>
          <h3>Local shelter gaps</h3>
          <div className="areas63">
            {r.local.map((g) => (
              <div key={g.name}>
                <span>{g.name}</span>
                <b>
                  {fmt(g.gap)} <span className={tone(g.change)}>({sign(g.change)})</span>
                </b>
              </div>
            ))}
          </div>
        </article>
      </div>
      <details className="water">
        <summary>Water balance and assumptions · H+{b.hour}</summary>
        <p>
          Volumes in m³, rounded for display. Stored volume includes drain contents. The check uses full
          precision at 49 snapshots for each of eight runs. Maximum absolute residual{' '}
          {residual.toExponential(3)} m³. Limit 0.01 m³.
        </p>
        <div className="compare">
          <b>Volume</b>
          <b>Baseline / Selected</b>
        </div>
        {(
          [
            ['raw', 'Rain'],
            ['loss', 'Infiltration'],
            ['discharge', 'Drain release'],
            ['boundary', 'Background drainage'],
            ['pumping', 'Pumped'],
            ['stored', 'Remaining'],
          ] as const
        ).map(([key, label]) => (
          <div className="compare" key={key}>
            {label}
            <b>
              {fmt(b.ledger[key])} / {fmt(r.result.ledger[key])}
            </b>
          </div>
        ))}
        <p>
          {run.cases[0].detail} Prior rainfall is 24 mm. Mapped water cells have 120 mm of assumed storage.
          Dry control means no new rain. Every comparison uses the same rain sequence.
        </p>
      </details>
      <div className="row export">
        <small>
          Includes all checkpoints, scenarios for this storm, unrounded volumes and canal results.
        </small>
        <button
          className="primary"
          onClick={() => download('V6.3-' + run.index + '-H' + b.hour + '.json', report(run, frame, id))}
        >
          <Download /> Export comparison
        </button>
      </div>
    </>
  )
}

function Lab() {
  const [index, select] = useState(0),
    [frame, setFrame] = useState(0),
    [progress, step] = useState(0)
  const [data, update] = useState<ReturnType<typeof collect>>(),
    [failed, fail] = useState(false)
  useEffect(() => {
    let cancel = false
    async function go() {
      const cases = []
      try {
        const settings = versions(index)
        for (const s of settings) {
          await new Promise((resolve) => setTimeout(resolve, 12))
          if (cancel) return
          cases.push(evaluateCase(s, cases.length))
          step(cases.length)
        }
        const next = collect(index, cases)
        results.set(index, next)
        update(next)
      } catch {
        if (!cancel) fail(true)
      }
    }
    const cached = results.get(index)
    if (cached) update(cached)
    else void go()
    return () => {
      cancel = true
    }
  }, [index])
  return (
    <main>
      <header>
        <div className="brand">
          <Route /> CrisisRoute <small>V6.3</small>
        </div>
        <div className="secure">
          <LockKeyhole /> Offline · Research only
        </div>
      </header>
      <div className="hero">
        <div>
          <strong>VELACHERY · 48-HOUR EXERCISE</strong>
          <h1>What changes the shelter gap?</h1>
          <p>
            Compare seven assumptions under the same storm. See which neighborhoods face more unmet requests
            as water moves.
          </p>
        </div>
        <div className="rainbox">
          <strong>SIMULATED RAIN · {Math.round(versions(index)[0].mm)} MM</strong>
          <div className="rainbars" aria-hidden="true">
            {inputs(versions(index)[0])
              .rain.slice(0, versions(index)[0].duration)
              .map((h, i) => (
                <i key={i} style={{ height: h * 2 }} />
              ))}
          </div>
          <small>
            {storms[index].label} ·{' '}
            {index === 4 ? 'no new rain' : (storms[index].pattern?.length ?? 6) + ' h profile'}
          </small>
        </div>
      </div>
      <div className="warning">{WARNING}</div>
      <div className="row selectors">
        <label>
          Storm profile
          <select
            value={index}
            onChange={(e) => {
              step(0)
              fail(false)
              update(undefined)
              select(+e.target.value)
            }}
          >
            {storms.map((s, i) => (
              <option key={s.label} value={i}>
                {s.label} · {versions(i)[0].mm} mm
              </option>
            ))}
          </select>
        </label>
        <label>
          Hours since start
          <select value={frame} onChange={(e) => setFrame(+e.target.value)}>
            {hours.map((h, i) => (
              <option value={i} key={h}>
                H+{h}
              </option>
            ))}
          </select>
        </label>
      </div>
      {failed ? (
        <p role="alert">Results withheld. The simulation or its balance check failed.</p>
      ) : data && data.index === index ? (
        <Panel key={index} run={data} frame={frame} setFrame={setFrame} />
      ) : (
        <article className="busy" role="status">
          <b>Checking water balance · {progress} of 8 runs</b>
          <progress max={8} value={progress} />
        </article>
      )}
      <Study />
      <footer>
        © OpenStreetMap contributors · Mapzen terrain · GCC stormwater data via Reclaim Chennai · Chennai DSS
        archive. Source and software notices are embedded in this file.
      </footer>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Lab />)
