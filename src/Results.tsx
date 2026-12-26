import {useState} from 'react'
import {ArrowRight, ArrowRightLeft, ChartNoAxesColumn, Check, CircleHelp, Clock3, Lightbulb, Network, Route, UsersRound} from 'lucide-react'
import {type Scenario,type Result,type Allocation,explain,describeUnmet,interventions,changed} from './engine'

export function Score({plan,total,coordinated=false}:{plan:Allocation,total:number,coordinated?:boolean}){
  const gap=total-plan.served
  return <section className={'score card '+(coordinated?'green':'indigo')} aria-label={coordinated?'Coordinated':'Nearest-first'}>
    <h2>{coordinated?<Network/>:<Route/>}{coordinated?'Coordinated':'Nearest-first'}</h2>
    <div className="scoreline">
      <span><strong data-testid={coordinated?'coordinated':'nearest'}>{plan.served}</strong><span className="outof"> / {total}</span></span>
      <span className={'gap '+(gap?'issue':'')}>{gap?gap+' unassigned':total?<><Check/>All assigned</>:'No demand'}</span>
    </div>
    <div className="bar" aria-hidden="true"><i style={{width:(total?100*plan.served/total:0)+'%'}}/></div>
  </section>
}
function Breakdown({s,a,plan,label}:{s:Scenario,a:Result,plan:Allocation,label:string}){
  return <section className="breakdown">
    <h3>{label}</h3>
    <div className="tableScroll" tabIndex={0}>
      <table aria-label={label+' assignments'}>
        <thead><tr><th>Village</th>{s.shelters.map(h=><th key={h.id}>{h.id}</th>)}<th>Unassigned</th></tr></thead>
        <tbody>
          {s.villages.map((v,i)=><tr key={v.id}>
            <th scope="row">{v.id} <small>({v.people})</small></th>
            {plan.matrix[i].map((n,j)=><td key={j}>{n}</td>)}
            <td className={plan.unmet[i]?'red':''}>{plan.unmet[i]}</td>
          </tr>)}
        </tbody>
        <tfoot><tr><th>Used / places</th>{s.shelters.map((h,j)=><td key={h.id}>{h.places-plan.unused[j]} / {h.places}</td>)}
          <td>{a.total-plan.served}</td></tr></tfoot>
      </table>
    </div>
    {s.villages.map((v,i)=>plan.unmet[i]?
      <p className="cause" key={i}>Village {v.id} · {describeUnmet(i,plan,a.trips)}</p>:null)}
    <p className="muted">Unused places · {s.shelters.map((h,j)=>h.id+' '+plan.unused[j]).join(' · ')}</p>
  </section>
}
function Trips({s,a}:{s:Scenario,a:Result}){
  return <><p className="muted">Shortest open paths with a {s.limit}-minute limit. Trips exactly at the limit qualify.</p>
    <div className="tableScroll" tabIndex={0}><table aria-label="Eligible trips" className="trips">
      <thead><tr><th>Village</th><th>Shelter</th><th>Open path</th><th>Time</th><th>Eligibility</th></tr></thead>
      <tbody>{a.trips.flatMap((row,i)=>row.map((t,j)=><tr key={i+'-'+j}>
        <th scope="row">{s.villages[i].id}</th><td>{s.shelters[j].id}</td>
        <td>{t.path.join(' → ')||'—'}</td><td>{t.path.length?t.time+' min':'—'}</td>
        <td className={t.eligible?'teal':'red'}>{t.eligible?'Eligible':t.path.length?'Over time limit':'No open path'}</td>
      </tr>))}</tbody>
    </table></div>
  </>
}
type Props={s:Scenario,a:Result,apply:(s:Scenario)=>void}
function WhatIf({s,a,apply}:Props){
  const changes=interventions(s)
  return <>
    <p className="muted">Each row starts from the current coordinated plan with {a.optimal.served} assigned. Benefits are separate. Cost and safety are outside this exercise.</p>
    {!changes[0]?.gain && <p className="cause">{changes.length?'No single change below increases coverage.':'No changes available at these settings.'}</p>}
    {s.shelters.some(h=>h.places>9989)&&<p className="cause">Changes above 9,999 places are excluded.</p>}
    <div className="options">{changes.map((c,i)=>
      <div className="option" key={c.kind+c.index}>
        <div><strong>{c.label}</strong>{changes.filter(x=>x.gain===c.gain).length>1&&<span className="tied">Tie</span>}
          <span className="note">{c.worse.length?'Fewer people assigned in '+c.worse.join(', '):'No village loses places'}</span>
        </div>
        <b>{c.served} assigned <span className="teal">(+{c.gain})</span></b>
        <button className="btn" aria-label={'Apply change '+(i+1)+', '+c.label} onClick={()=>apply(changed(s,c))}>Apply <ArrowRight/></button>
      </div>
    )}</div>
  </>
}
export function Results({s,a,apply}:Props){
  const [view,setView]=useState(0), insight=explain(s,a)
  const labels=['Assignments','Travel times','What if?']
  return <section className="details card" aria-label="Plan details">
    <div className="insight" aria-live="polite"><span className="bulb"><Lightbulb/></span><div><h2>{insight.title}</h2><p>{insight.body}</p></div></div>
    <div className="views" role="group" aria-label="Compare results">
      {[ChartNoAxesColumn,Clock3,ArrowRightLeft].map((Icon,i)=>
        <button key={i} aria-pressed={view===i} onClick={()=>setView(i)}><Icon/>{labels[i]}</button>)}
    </div>
    <div className="view">
      {view===0?<><div className="tables">
        <Breakdown s={s} a={a} plan={a.simple} label="Nearest-first"/>
        <Breakdown s={s} a={a} plan={a.optimal} label="Coordinated"/>
      </div>
        <div className="caveat"><CircleHelp/>The coordinated plan maximizes the number assigned. Other allocations can tie, with different times or village outcomes.</div>
      </>:view===1?<Trips s={s} a={a}/>:<WhatIf s={s} a={a} apply={apply}/>}
    </div>
    <div className="sr" role="status"><UsersRound/>Nearest-first assigns {a.simple.served}. Coordinated assigns {a.optimal.served} of {a.total} people.</div>
  </section>
}
