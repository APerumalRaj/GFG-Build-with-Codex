import { useState } from 'react'
import { type Setup, fmt } from './core'
import { download } from './controls'
import { evaluateRobustness, type Robustness } from './robust59'

function delta(n: number) {
  if (n === 0) return '0'
  if (Math.abs(n) < 1) return n > 0 ? '+<1' : '−<1'
  return (n > 0 ? '+' : '') + fmt(n)
}
const verdict = {
  'non-worsening': 'No worsening in these four cases, with some improvement',
  'trade-off': 'Trade-off — at least one outcome worsens',
  'no-benefit': 'No improvement demonstrated',
} as const

export function Robust59({ s, hour }: { s: Setup; hour: number }) {
  const [record, setRecord] = useState<{ key: string; result: Robustness } | null>(null)
  const [error, setError] = useState(false)
  const key = JSON.stringify([s,hour])
  const result = record?.key === key ? record.result : null
  function calculate() {
    setError(false)
    try { setRecord({ key, result: evaluateRobustness(s,hour) }) }
    catch { setError(true); setRecord(null) }
  }
  function save() {
    if (result) download('V59-stress-comparison.json', JSON.stringify(result,null,2))
  }
  return (
    <section className="fCard stress59" aria-labelledby="stress59">
      <div className="fLine">
        <h2 id="stress59">Intervention stress test</h2>
        <button onClick={calculate}>Run paired stress test</button>
      </div>
      <p>At H+{hour}, compare the current controls, local drain clearance, and clearance with at least 500 L/s pumping. Four hypothetical cases carry equal analytical status, not probabilities. Compound stress raises rain by 20%, assumes at least 90% blockage, limits outlet availability to at most 15% and halves current site capacities before interventions. Other inputs stay fixed.</p>
      <p className="fSub">This is a rehearsal, not a forecast of street conditions or a recommendation to operate a pump. Confirm equipment, discharge routes, site staffing and field conditions separately.</p>
      {error && <p role="alert">Comparison unavailable. Check the exercise inputs and retry. No option has been assessed.</p>}
      {record && !result && <p role="status">Inputs changed — run again to compare the new snapshot. Previous results and export are withheld.</p>}
      {result && <>
        <div className="fNote">
          {result.options.map(o => <p key={o.name}><b>{o.name}:</b> {verdict[o.status]}. {o.cases.filter(c=>c.worse.length).length}/4 cases with deterioration.</p>)}
          <p>Screen checks district unmatched requests, road exclusions, stranded trips and exposure, plus every area's exposure and unmatched requests. Any worsening blocks the non-worsening label. A tie is not a demonstrated benefit.</p>
        </div>
        <div className="fScroll">
          <table aria-label="Paired intervention stress results">
            <thead><tr><th>Case / option</th><th>Unmatched</th><th>Excluded</th><th>Stranded</th><th>Exposed</th><th>What worsens vs current?</th></tr></thead>
            <tbody>
              {result.cases.flatMap((c,i)=>c.plans.map((p,j)=>{
                const base=c.plans[0].metrics, m=p.metrics
                const worse=j ? result.options[j-1].cases[i].worse : []
                return <tr key={i+'/'+j} data-testid="stress59-row">
                  <td><b>{c.name}</b><br/>{p.name}<br/><small>{p.block}% blockage · {fmt(p.pump)} L/s</small></td>
                  <td>{fmt(m.gap)}{j>0 && <small> ({delta(m.gap-base.gap)})</small>}</td>
                  <td>{fmt(m.blocked)}{j>0 && <small> ({delta(m.blocked-base.blocked)})</small>}</td>
                  <td>{fmt(m.stranded)}{j>0 && <small> ({delta(m.stranded-base.stranded)})</small>}</td>
                  <td>{fmt(m.exposed)}{j>0 && <small> ({delta(m.exposed-base.exposed)})</small>}</td>
                  <td>{j ? worse.join('; ') || 'None in measured exercise outcomes' : 'Paired reference'}</td>
                </tr>
              }))}
            </tbody>
          </table>
        </div>
        <p>Parentheses show alternative minus current in the same case. Exposure is rounded for display; export contains the unrounded metrics, per-area changes and inputs. These are not statistical bounds or real-world safety evidence.</p>
        <button onClick={save}>Export stress comparison</button>
      </>}
    </section>
  )
}
