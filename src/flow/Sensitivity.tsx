import { useMemo, useState } from 'react'
import { ClipboardList } from 'lucide-react'
import { areas, assess, fmt, run, type Setup, type Assessment } from './core'
import { sum, round } from './learn'
export function Sensitivity({ s, r }: { s: Setup; r: Assessment }) {
  const [open, toggle] = useState(false)
  return (
    <section className="fCard">
      <div className="fLine">
        <h2>
          <ClipboardList />
          What needs checking first?
        </h2>
        <button onClick={() => toggle(!open)} aria-expanded={open}>
          {open ? 'Hide comparison' : 'Compare assumptions'}
        </button>
      </div>
      <p>
        Compare rain inputs and drainage assumptions at H+{r.t.t}. The largest change in unmatched requests points
        to a question worth verifying in the field.
      </p>
      {open && <Test s={s} r={r} />}
    </section>
  )
}
function Test({ s, r }: { s: Setup; r: Assessment }) {
  const simulations = useMemo(() => {
    const options: [string, Partial<Setup>, string][] = [
      ...(s.feed
        ? ([
            ['GFS', { method: 'gfs' }, 'Check the rainfall timing against a nearby gauge.'],
            ['ECMWF', { method: 'ecmwf' }, 'Check rainfall timing and forecast disagreement.'],
          ] as [string, Partial<Setup>, string][])
        : ([
            ['80% rain', { scale: s.scale * 0.8 }, 'Check local rainfall against the nearest functioning gauge.'],
            [
              '120% rain',
              { scale: s.scale * 1.2 },
              'Verify peak intensity and the rain gauge near the target area.',
            ],
          ] as [string, Partial<Setup>, string][])),
      ['No local blockage', { block: 0 }, 'Verify inlet clearance in ' + areas[s.focus].name + '.'],
      ['90% local blockage', { block: 90 }, 'Check for obstructed drains in ' + areas[s.focus].name + '.'],
      ['No background loss', { bypass: 0 }, 'Verify how quickly water can leave through unrecorded drains.'],
      ...(s.drainMode !== 'legacy'
        ? [
            ['No inlet capture', { inlet: 0 }, 'Check whether each inlet connects to the mapped network.'] as [
              string,
              Partial<Setup>,
              string,
            ],
          ]
        : []),
      ['Restricted outlets', { outfall: 15 }, 'Check tailwater, outlet access and current discharge.'],
      [
        'Half site capacity',
        { capacity: s.capacity.map((n) => Math.floor(n / 2)) },
        'Confirm staffing, usable space and access at the four centres.',
      ],
    ]
    return options.map(([name, patch, q]) => {
      const a = { ...s, ...patch }
      return { name, q, a, sim: run(a) }
    })
  }, [s])
  const cases = useMemo(
    () =>
      simulations.map(({ name, q, a, sim }) => {
        const b = assess(a, sim, r.t.t)
        return {
          name,
          q,
          mm: round(sum(sim.rain.slice(0, r.t.t))),
          blocked: b.blocked,
          exposure: b.exposed,
          gap: b.gap,
          delta: b.gap - r.gap,
        }
      }),
    [simulations, r],
  )
  const top = cases.reduce((a, b) => (Math.abs(b.delta) > Math.abs(a.delta) ? b : a))
  return (
    <>
      <div className="fNote">
        <b>{top.delta ? top.q : 'No change in unmatched requests across these cases at this hour.'}</b>
        {top.delta !== 0 && (
          <p>
            {top.name} changes the current gap from {fmt(r.gap)} to {fmt(top.gap)}. Check whether this assumption
            is credible before using the estimate.
          </p>
        )}
      </div>
      <div className="fScroll">
        <table>
          <thead>
            <tr>
              <th>One change</th>
              <th>Rain to hour</th>
              <th>Exposed</th>
              <th>Excluded segments</th>
              <th>Unmatched</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {cases.map((a) => (
              <tr key={a.name}>
                <td>{a.name}</td>
                <td>{a.mm} mm</td>
                <td>{fmt(a.exposure)}</td>
                <td>{fmt(a.blocked)}</td>
                <td>{fmt(a.gap)}</td>
                <td>
                  {a.delta > 0 ? '+' : ''}
                  {fmt(a.delta)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        These are separate scenarios. Each keeps every other control fixed. Their range is not a statistical
        confidence interval. Rain totals exclude the local adjustment.
      </p>
    </>
  )
}
