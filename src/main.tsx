import Flow from './flow/Flow'
import {useEffect, useRef, useState, type ReactNode} from 'react'
import {createRoot} from 'react-dom/client'
import {Route, MapPin, RotateCcw, Clock3, House, Users, ChevronDown, Minus, Plus,
  Download, Upload, SlidersHorizontal, X, Pencil, FileText, FileJson, CircleHelp, ShieldAlert, Building2, Signpost, Undo2, Check} from 'lucide-react'
import {firstTown, secondTown, type Scenario, solve, saveScenario, parseScenario, makeReport,
  MAX_COUNT, MAX_TIME, MAX_FILE, WARNING} from './engine'
import {TownMap} from './TownMap'
import {Score, Results} from './Results'
import './style.css'
import {Pilot} from './pilot/Pilot'
import {District} from './district/App'

function Stepper({value,change,label,step=1,max=MAX_COUNT,unit=''}:{
  value:number,change:(n:number)=>void,label:string,step?:number,max?:number,unit?:string}){
  const [text,setText]=useState(String(value)),[error,setError]=useState(false)
  useEffect(()=>{setText(String(value));setError(false)},[value])
  function update(n:number){setText(String(n));setError(false);change(n)}
  return <div className="stepOuter">
    <div className={'stepper '+(error?'invalid':'')}>
      <button aria-label={'Decrease '+label} disabled={value===0} onClick={()=>update(Math.max(0,value-step))}><Minus/></button>
      <div><input aria-label={label} type="text" inputMode="numeric" aria-invalid={error} value={text}
        onChange={e=>{
          const v=e.target.value
          setText(v)
          if(/^\d{1,4}$/.test(v)&&Number(v)<=max)update(Number(v))
          else setError(true)
        }}
        onBlur={()=>{setText(String(value));setError(false)}}
        onFocus={e=>e.currentTarget.select()}
        onKeyDown={e=>{
          if(e.key==='Enter'||e.key==='Escape')e.currentTarget.blur()
          if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();update(Math.min(max,Math.max(0,value+step*(e.key==='ArrowUp'?1:-1))))}
        }} style={{width:Math.max(2,text.length>4?4:text.length)+'ch'}}/>{unit&&<span>{unit}</span>}</div>
      <button aria-label={'Increase '+label} disabled={value===max} onClick={()=>update(Math.min(max,value+step))}><Plus/></button>
    </div>
    {error&&<span className="red invalidMsg" role="alert">Enter 0–{max}. Whole numbers only.</span>}
  </div>
}
function Modal({name,close,children,wide=false}:{name:string,close:()=>void,children:ReactNode,wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const modal=ref.current!
    modal.showModal()
    return ()=>modal.close()
  },[])
  return <dialog ref={ref} aria-label={name} className={wide?'wide':''} onCancel={e=>{e.preventDefault();close()}}
    onClick={e=>{if(e.target===ref.current)close()}}>
    <div className="modalInner">
      <div className="modalHead"><h2>{name}</h2><button className="iconbtn" aria-label="Dismiss" onClick={close}><X/></button></div>
      {children}
      <div className="warning"><ShieldAlert/>{WARNING}</div>
    </div>
  </dialog>
}
const typeOptions=[firstTown,secondTown]
const orderOptions=(order:string[]):string[][]=>{
  if(order.length===1)return [order]
  return order.flatMap(id=>orderOptions(order.filter(x=>x!==id)).map(rest=>[id,...rest]))
}
function download(s:Scenario,scenario:boolean){
  const blob=new Blob([scenario?saveScenario(s):makeReport(s)],{type:scenario?'application/json':'text/plain;charset=utf-8'})
  const link=document.createElement('a')
  const url=URL.createObjectURL(blob)
  link.href=url
  link.download='CrisisRoute-'+s.name.replace(/[^a-zA-Z0-9-]/g,'-')+(scenario?'.json':'-report.txt')
  document.body.append(link);link.click();link.remove()
  window.setTimeout(()=>URL.revokeObjectURL(url),2000)
}
type Screen='guide'|'map'|'edit'|'export'|'error'|null
function App(){
  const [s,setScenario]=useState(firstTown)
  const [original,setOriginal]=useState<Scenario|null>(null)
  const [town,setTown]=useState(0),[revision,setRevision]=useState(0)
  const [screen,show]=useState<Screen>(null)
  const [error,setError]=useState(''),[toast,notice]=useState('')
  const [undo,setUndo]=useState<Scenario|null>(null)
  const file=useRef<HTMLInputElement>(null)
  const a=solve(s)
  const choices=[...typeOptions.map(t=>t()),...(original?[original]:[])]
  useEffect(()=>{if(toast){const timer=setTimeout(()=>notice(''),3600);return ()=>clearTimeout(timer)}},[toast])
  function load(n:number,t:Scenario) {
    setScenario(t);setTown(n);setRevision(x=>x+1);setUndo(null)
  }
  function edit(update:(copy:Scenario)=>void) {
    const next=structuredClone(s)
    update(next)
    setScenario(next);setUndo(null)
  }
  const toggle=(i:number)=>edit(x=>{x.roads[i].closed=!x.roads[i].closed})
  const editPlaces=(i:number,n:number)=>edit(x=>{x.shelters[i].places=n})
  const close=()=>show(null)
  const roadMap={s,toggle,edit:()=>show('edit')}
  async function openFile(f:File) {
    try{
      if(f.size>MAX_FILE)throw new Error('Choose a file of at most 100 KB.')
      const next=parseScenario(await f.text())
      setOriginal(next);load(2,next);notice('Exercise imported. Both plans recalculated.')
    }catch(e){setError(e instanceof Error?e.message:'Unable to read this exercise.');show('error')}
  }
  return <>
    <header><div className="wrap nav">
      <div className="brand"><span className="logo"><Route/></span>CrisisRoute</div>
      <div className="brandSubtitle"><a href="#velachery">Back to Velachery</a></div>
      <div className="actions">
        <button className="btn plain" onClick={()=>show('guide')} aria-label="Drill guide"><CircleHelp/><span>Guide</span></button>
        <button className="btn" onClick={()=>file.current?.click()} aria-label="Import exercise"><Upload/><span>Import</span></button>
        <input type="file" accept=".json,application/json" aria-label="Exercise file" hidden ref={file} onChange={e=>{
          const chosen=e.target.files?.[0]
          if(chosen)void openFile(chosen)
          e.target.value=''
        }}/>
        <button className="btn primary" aria-label="Export" onClick={()=>show('export')}><Download/><span>Export</span><ChevronDown className="chev"/></button>
      </div>
    </div></header>
    <main className="wrap">
      <div className="intro">
        <div><h1>Shelter allocation</h1><div className="warning"><ShieldAlert/>{WARNING}</div></div>
        <div className="tools">
          <div className="select town">
            <MapPin/><select aria-label="Town" value={town} onChange={e=>{const n=Number(e.target.value);load(n,choices[n])}}>
              {choices.map((x,i)=><option key={i} value={i}>{x.name}{i===2?' (imported)':''}</option>)}
            </select><ChevronDown/>
          </div>
          <button className="btn" onClick={()=>{load(town,choices[town]);notice('Starting settings restored.')}}><RotateCcw/>Reset</button>
        </div>
      </div>
      <div className="board" key={revision}>
        <section className="map card" aria-label="Interactive road map">
          <TownMap {...roadMap} expand={()=>show('map')}/>
        </section>
        <aside className="settings card" aria-label="Drill settings">
          <div className="settingsHead"><h2><SlidersHorizontal/>Drill settings</h2>
            <button className="textBtn" onClick={()=>show('edit')} aria-label="Edit village populations"><Pencil/>Edit people</button>
          </div>
          <div className="block">
            <div className="row"><span className="rowLabel"><Clock3/>Time limit</span>
              <Stepper label="Time limit" unit="min" max={MAX_TIME} value={s.limit} change={n=>edit(x=>{x.limit=n})}/>
            </div>
            {s.order.length<=3?<div className="row"><span className="rowLabel"><Users/>Arrival order</span>
              <div className="select order"><select aria-label="Arrival order" value={s.order.join('|')}
                onChange={e=>edit(x=>{x.order=e.target.value.split('|')})}>
                {orderOptions(s.villages.map(v=>v.id)).map(order=><option key={order.join('|')} value={order.join('|')}>{order.join(' → ')}</option>)}
              </select><ChevronDown/></div>
            </div>:<div className="longOrder"><span className="rowLabel"><Users/>Arrival order</span>
              {s.order.map((v,i)=><div className="row" key={v}><span>{i+1}. {v}</span>
                <button className="btn" disabled={!i} onClick={()=>edit(x=>{x.order.splice(i,1);x.order.splice(i-1,0,v)})}>Move up</button>
              </div>)}</div>}
          </div>
          <div className="block">
            <h3><Building2/>Shelter capacity<span>{a.capacity} places</span></h3>
            {s.shelters.map((h,i)=><div className="row" key={h.id}>
              <span className="rowLabel"><i className="locDot"/>{h.id} shelter</span>
              <Stepper label={h.id+' places'} value={h.places} step={10} change={n=>editPlaces(i,n)}/>
            </div>)}
          </div>
          <div className="block roads">
            <h3><Signpost/>Road closures<span>{s.roads.filter(r=>r.closed).length} of {s.roads.length}</span></h3>
            {s.roads.map((r,i)=><button key={i} role="switch" aria-checked={r.closed} aria-label={r.from+' to '+r.to+' closure'}
              className={'road row '+(r.closed?'closed':'')} onClick={()=>toggle(i)}>
              <span className="rowLabel">{r.from}<span className="dash">–</span>{r.to}</span>
              <span className="minutes">{r.minutes} min</span>
              <span className="switchLabel">{r.closed?'Closed':'Open'}</span><span className="switch"/>
            </button>)}
            {!s.roads.length&&<p className="muted">This exercise has no roads.</p>}
          </div>
        </aside>
        <div className="scores">
          <Score plan={a.simple} total={a.total}/>
          <Score plan={a.optimal} total={a.total} coordinated/>
        </div>
      </div>
      {undo&&<div className="undo"><span>Applied one change. Both plans recalculated.</span>
        <button className="btn" onClick={()=>{setScenario(undo);setUndo(null)}}><Undo2/>Undo</button></div>}
      <Results s={s} a={a} apply={next=>{setUndo(s);setScenario(next)}}/>
    </main>
    <footer className="wrap"><div className="warning"><ShieldAlert/>{WARNING}</div><a href="#velachery">Back to Velachery · 0.2</a></footer>
    {screen==='guide'&&<Modal name="Try the two-minute drill" close={close}>
      <ol className="guide">
        <li><strong>Start with Riverbend.</strong> All roads are open. Both plans assign all 100 people.</li>
        <li><strong>Close B–West.</strong> Tap the 5 min label or use its switch. Village A fills East first. B’s 26-minute detour to West exceeds the 15-minute limit.</li>
        <li><strong>Compare assignments.</strong> Nearest-first fills the closest available places in arrival order. Coordinated moves 40 people from A to West so that B can use East.</li>
        <li><strong>Put B first.</strong> Now both plans cover 100. Lower West to 30. Open “What if?” and check whether reopening a road solves the shortage.</li>
      </ol>
      <p className="muted">Try Pine Valley for a second exercise. Use Export to save a replayable file or a readable report. Refreshing clears unsaved changes.</p>
      <p className="muted">Only timed links count. Roads run both ways with fixed times. Groups can split. There is no model of traffic, fairness or road safety.</p>
      <button className="btn primary" onClick={()=>{load(0,firstTown());close()}}>Start Riverbend drill</button>
    </Modal>}
    {screen==='edit'&&<Modal name="Edit locations" close={close}>
      <p className="muted">Type a whole number or use the controls. Both plans update immediately.</p>
      {s.villages.map((v,i)=><div className="row" key={v.id}><span className="rowLabel"><House/>Village {v.id} people</span>
        <Stepper value={v.people} label={'Village '+v.id+' people'} step={1} change={n=>edit(x=>{x.villages[i].people=n})}/>
      </div>)}
      {s.shelters.map((h,i)=><div className="row" key={h.id}><span className="rowLabel"><Building2/>{h.id} places</span>
        <Stepper value={h.places} label={h.id+' places'} step={10} change={n=>editPlaces(i,n)}/>
      </div>)}
      <button className="btn primary done" onClick={close}><Check/>Done</button>
    </Modal>}
    {screen==='map'&&<Modal name={s.name+' · '+a.total+' people'} close={close} wide>
      <div className="map card"><TownMap {...roadMap} full expand={close}/></div>
      <p className="muted">Nearest-first assigns {a.simple.served} · Coordinated assigns {a.optimal.served}. Select a time to close a road, or a closed label to reopen it.</p>
    </Modal>}
    {screen==='export'&&<Modal name="Export exercise" close={close}>
      <p className="muted">{s.name} · {a.total} people · {a.capacity} places</p>
      <button className="fileChoice" onClick={()=>{download(s,true);close()}}><FileJson/><span><b>Save scenario · JSON</b><small>Import this file later to replay both plans.</small></span><Download/></button>
      <button className="fileChoice" onClick={()=>{download(s,false);close()}}><FileText/><span><b>Download report · TXT</b><small>Inputs, assignments, travel times and changes.</small></span><Download/></button>
    </Modal>}
    {screen==='error'&&<Modal name="Import failed" close={close}><p role="alert">{error} The current exercise is unchanged.</p>
      <button className="btn primary" onClick={close}>Return to exercise</button></Modal>}
    {toast&&<div className="toast" role="status"><Check/>{toast}</div>}
  </>
}
const root=createRoot(document.getElementById('root')!)
function route(){root.render(location.hash==='#classic'?<App/>:location.hash==='#velachery'?<Pilot/>:location.hash==='#district'?<District/>:<Flow/>);window.scrollTo(0,0)}
addEventListener('hashchange',route)
route()
