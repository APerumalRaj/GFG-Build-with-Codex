export const WARNING = 'Fictional exercise only. Do not use for emergency navigation.'
export const MAX_FILE = 100_000
export const MAX_COUNT = 9999
export const MAX_TIME = 1440
export type Scenario = {
  name: string
  limit: number
  order: string[]
  villages: {id: string, people: number}[]
  shelters: {id: string, places: number}[]
  roads: {from: string, to: string, minutes: number, closed: boolean}[]
}
export type Trip = {time: number, path: string[], eligible: boolean}
export type Allocation = {served: number, unmet: number[], unused: number[], matrix: number[][]}
const sum = (xs: number[]) => xs.reduce((n,x)=>n+x,0)
const compare = (a:string,b:string) => a < b ? -1 : a > b ? 1 : 0
const road = (from:string,to:string,minutes:number,closed=false) => ({from,to,minutes,closed})
export function firstTown(): Scenario {
  return {
    name:'Riverbend',limit:15,order:['A','B'],
    villages:[{id:'A',people:60},{id:'B',people:40}],
    shelters:[{id:'East',places:60},{id:'West',places:40}],
    roads:[road('A','East',6),road('A','West',12),road('B','East',8),road('B','West',5)]
  }
}
export function secondTown(): Scenario {
  return {
    name:'Pine Valley',limit:10,order:['X','Y','Z'],
    villages:[{id:'X',people:2},{id:'Y',people:3},{id:'Z',people:2}],
    shelters:[{id:'North',places:4},{id:'South',places:3}],
    roads:[road('X','North',5),road('X','South',9),road('Y','North',7),road('Z','South',6),
      road('Y','South',4,true),road('Z','North',5,true)]
  }
}

function requireValue(ok:unknown, reason:string): asserts ok {
  if(!ok) throw new Error(reason)
}
function integer(n:unknown, min:number, max:number, label:string) {
  requireValue(typeof n==='number' && Number.isInteger(n) && n>=min && n<=max,
    label+' must be a whole number from '+min+' to '+max+'.')
  return n
}
function record(x:unknown): Record<string,unknown> {
  requireValue(x && typeof x==='object' && !Array.isArray(x),'Expected a scenario object.')
  return x as Record<string,unknown>
}
function list(x:unknown,min:number,max:number,label:string):unknown[] {
  requireValue(Array.isArray(x) && x.length>=min && x.length<=max,'Expected '+min+' to '+max+' '+label+'.')
  return x
}

// Rebuild only supported inputs. Never load saved results or arbitrary object keys.
function validate(input:unknown):Scenario {
  const s=record(input), ids=new Set<string>(), edges=new Set<string>()
  requireValue(typeof s.name==='string' && /^[a-zA-Z0-9][a-zA-Z0-9 .'-]{0,31}$/.test(s.name),'Use a short town name without special characters.')
  const name=s.name.trim()
  function id(raw:unknown) {
    requireValue(typeof raw==='string' && /^[A-Za-z][A-Za-z0-9_-]{0,11}$/.test(raw),'Use short, distinct IDs starting with a letter.')
    requireValue(!ids.has(raw),'Every location needs a unique ID.')
    ids.add(raw)
    return raw
  }
  const limit=integer(s.limit,0,MAX_TIME,'Trip limit')
  const villages=list(s.villages,1,12,'villages').map(raw=>{
    const v=record(raw)
    return {id:id(v.id),people:integer(v.people,0,MAX_COUNT,'Population')}
  })
  const shelters=list(s.shelters,1,6,'shelters').map(raw=>{
    const h=record(raw)
    return {id:id(h.id),places:integer(h.places,0,MAX_COUNT,'Places')}
  })
  const roads=list(s.roads,0,60,'roads').map(raw=>{
    const {from,to,closed,minutes}=record(raw)
    requireValue(typeof from==='string' && typeof to==='string' && ids.has(from) && ids.has(to) && from!==to,'Connect two different known locations.')
    const key=[from,to].sort().join('|')
    requireValue(!edges.has(key),'A road occurs more than once.')
    edges.add(key)
    requireValue(typeof closed==='boolean','Road closure must be true or false.')
    return {from,to,minutes:integer(minutes,1,MAX_TIME,'Road time'),closed}
  })
  const order=list(s.order,villages.length,villages.length,'arrival positions')
  requireValue(villages.every(v=>order.includes(v.id)),'List every village once in the arrival order.')
  return {name,limit,order:order as string[],villages,shelters,roads}
}
export function saveScenario(s:Scenario) {
  return JSON.stringify({format:'CrisisRoute',version:1,warning:WARNING,
    assumptions:'Fixed minutes on two-way roads. Individual places. Limit inclusive. No queues or traffic. Counts are people.',
    scenario:validate(s)},null,2)
}
export function parseScenario(raw:string) {
  requireValue(raw.length<=MAX_FILE,'Choose a file of at most 100 KB.')
  let obj:unknown
  try { obj=JSON.parse(raw) } catch {throw new Error('This file is not valid JSON.')}
  const f=record(obj)
  requireValue(f.format==='CrisisRoute' && f.version===1,'Choose a CrisisRoute version 1 exercise.')
  return validate(f.scenario)
}

// Dijkstra with explicit predecessors. Index order is by ID, even for reordered imports.
function shortestTrips(s:Scenario):Trip[][] {
  const ids=[...s.villages,...s.shelters].map(x=>x.id).sort()
  const adjacency=ids.map(()=>[] as {v:number,minutes:number}[])
  for(const {from,to,closed,minutes} of s.roads) if(!closed){
    const a=ids.indexOf(from),b=ids.indexOf(to)
    adjacency[a].push({v:b,minutes});adjacency[b].push({v:a,minutes})
  }
  return s.villages.map(({id})=>{
    const distance=ids.map(()=>Infinity),previous=ids.map(()=>-1),done=ids.map(()=>false)
    distance[ids.indexOf(id)]=0
    for(;;) {
      let u=-1
      for(let i=0;i<ids.length;i++)
        if(!done[i] && distance[i]<(u===-1?Infinity:distance[u])) u=i
      if(u===-1) break
      done[u]=true
      for(const {v,minutes} of adjacency[u]) if(distance[u]+minutes<distance[v]){
        distance[v]=distance[u]+minutes
        previous[v]=u
      }
    }
    return s.shelters.map(h=>{
      const dest=ids.indexOf(h.id),time=distance[dest],path:string[]=[]
      if(Number.isFinite(time)) for(let x=dest;x!==-1;x=previous[x])path.unshift(ids[x])
      return {time,path,eligible:time<=s.limit}
    })
  })
}
function totals(s:Scenario,matrix:number[][]):Allocation {
  const unmet=s.villages.map((v,i)=>v.people-sum(matrix[i]))
  const unused=s.shelters.map((h,j)=>h.places-sum(matrix.map(r=>r[j])))
  return {matrix,unmet,unused,served:sum(matrix.map(sum))}
}
function nearest(s:Scenario,trips:Trip[][]) {
  const space=s.shelters.map(h=>h.places)
  const matrix=s.villages.map(()=>s.shelters.map(()=>0))
  for(const id of s.order) {
    const i=s.villages.findIndex(v=>v.id===id)
    let left=s.villages[i].people
    const priority=s.shelters.map((_,j)=>j).filter(j=>trips[i][j].eligible).sort((a,b)=>
      trips[i][a].time-trips[i][b].time || compare(s.shelters[a].id,s.shelters[b].id))
    for(const j of priority){
      const n=Math.min(left,space[j])
      matrix[i][j]=n
      space[j]-=n
      left-=n
    }
  }
  return totals(s,matrix)
}

// Integer max flow. Each reverse arc makes an earlier assignment revisable.
function coordinated(s:Scenario,trips:Trip[][]) {
  const sorted=(xs:{id:string}[])=>xs.map(x=>x.id).sort()
  const vs=sorted(s.villages),hs=sorted(s.shelters)
  const source=0,sink=1+vs.length+hs.length
  const vin=s.villages.map(v=>1+vs.indexOf(v.id))
  const hout=s.shelters.map(h=>1+vs.length+hs.indexOf(h.id))
  const residual=Array.from({length:sink+1},()=>Array<number>(sink+1).fill(0))
  for(const [i,v] of s.villages.entries()){
    residual[source][vin[i]]=v.people
    for(const [j,t] of trips[i].entries()) if(t.eligible) residual[vin[i]][hout[j]]=v.people
  }
  for(const [j,h] of s.shelters.entries()) residual[hout[j]][sink]=h.places
  while(true){
    const prev=Array<number>(sink+1).fill(-1),queue=[source]
    prev[source]=source
    for(const u of queue){
      if(prev[sink]!==-1)break
      for(let v=1;v<=sink;v++) if(residual[u][v]>0 && prev[v]===-1){
        prev[v]=u;queue.push(v)
      }
    }
    if(prev[sink]===-1)break
    let add=Infinity
    for(let v=sink;v!==source;v=prev[v]) add=Math.min(add,residual[prev[v]][v])
    for(let v=sink;v!==source;v=prev[v]){
      residual[prev[v]][v]-=add
      residual[v][prev[v]]+=add
    }
  }
  return totals(s,vin.map(i=>hout.map(j=>residual[j][i])))
}
export function solve(input:Scenario) {
  const s=validate(input),trips=shortestTrips(s)
  const simple=nearest(s,trips),optimal=coordinated(s,trips)
  const total=sum(s.villages.map(v=>v.people)),capacity=sum(s.shelters.map(h=>h.places))
  return {trips,simple,optimal,total,capacity}
}
export type Result = ReturnType<typeof solve>
export type Change = {kind:'road'|'places',index:number,label:string}
export function changed(s:Scenario,c:Change) {
  const copy=structuredClone(s)
  if(c.kind==='road') copy.roads[c.index].closed=false
  else copy.shelters[c.index].places+=10
  return copy
}
export function interventions(s:Scenario) {
  const base=solve(s).optimal,changes:Change[]=[]
  s.roads.forEach((r,index)=>{if(r.closed)changes.push({kind:'road',index,label:'Reopen '+r.from+'–'+r.to})})
  s.shelters.forEach((h,index)=>{if(h.places<=MAX_COUNT-10)changes.push({kind:'places',index,label:'Add 10 places at '+h.id})})
  return changes.map(c=>{
    const a=solve(changed(s,c)).optimal
    const worse=s.villages.flatMap((v,i)=>a.unmet[i]>base.unmet[i]?[v.id+' (−'+(a.unmet[i]-base.unmet[i])+')']:[])
    return {...c,served:a.served,gain:a.served-base.served,worse}
  }).sort((a,b)=>b.gain-a.gain)
}

export const count = (n:number,one:string,many=one+'s') => n+' '+(n===1?one:many)
export function explain(s:Scenario,a:Result) {
  const {total,capacity,simple,optimal,trips}=a
  const gap=optimal.served-simple.served, shortage=Math.max(0,total-capacity)
  const access=Math.min(total,capacity)-optimal.served
  const isolated=sum(s.villages.map((v,i)=>trips[i].some(t=>t.eligible)?0:v.people))
  const lost=s.villages.flatMap((v,i)=>simple.unmet[i]>optimal.unmet[i]?[v.id]:[])
  const unused=s.shelters.flatMap((h,j)=>simple.unused[j]?[simple.unused[j]+' at '+h.id]:[])
  const parts:string[]=[]
  if(!total)return {title:'No demand',body:'Both plans assign zero people. Increase a village population to run the exercise.'}
  if(gap) {
    const i=s.villages.findIndex((_,v)=>simple.unmet[v]>optimal.unmet[v])
    const j=simple.unused.findIndex((space,h)=>space>0&&optimal.unused[h]<space)
    const k=s.shelters.findIndex((_,h)=>optimal.matrix[i][h]>simple.matrix[i][h])
    const freed=k<0?-1:s.villages.findIndex((_,v)=>simple.matrix[v][k]>optimal.matrix[v][k] &&
      j>=0 && simple.matrix[v][j]<optimal.matrix[v][j])
    const detail=['Nearest-first leaves '+unused.join(' and ')+' unused.']
    if(j>=0) {
      const t=trips[i][j]
      if(!t.eligible)detail.push(t.path.length?'The shortest trip from '+s.villages[i].id+' to '+s.shelters[j].id+' takes '+t.time+' minutes, over the '+s.limit+'-minute limit.':
        'There is no open path from '+s.villages[i].id+' to '+s.shelters[j].id+'.')
    }
    if(freed>=0){
      const moved=Math.min(simple.matrix[freed][k]-optimal.matrix[freed][k],
        optimal.matrix[freed][j]-simple.matrix[freed][j],optimal.matrix[i][k]-simple.matrix[i][k])
      detail.push('Moving '+moved+' from '+s.villages[freed].id+' to '+s.shelters[j].id+' frees '+count(moved,'place')+' at '+s.shelters[k].id+' for '+s.villages[i].id+'.')
    }else detail.push('Coordinating assignments covers '+count(gap,'more person','more people')+' overall, including gains for '+lost.join(', ')+'.')
    parts.push(detail.join(' '))
  }
  if(shortage)parts.push('There are '+capacity+' places for '+total+' people, a shortfall of '+shortage+'.')
  if(access)parts.push('The road network and '+s.limit+'-minute limit leave '+access+' otherwise available '+(access===1?'place':'places')+' out of reach.')
  if(isolated)parts.push(count(isolated,'person has','people have')+' no eligible trip to any shelter.')
  if(!parts.length)parts.push('Every person has a place within '+s.limit+' minutes in both plans. '+(s.roads.some(r=>r.closed)?'Change the arrival order or reduce shelter capacity to test the plan.':'Close a road on the map to see how the two plans respond.'))
  const reasons=[gap>0,shortage>0,access>0||isolated>0].filter(Boolean).length
  const reverseHelps=gap>0 && nearest({...s,order:[...s.order].reverse()},trips).served>simple.served
  const title=reasons>1?'Mixed constraints':gap?(reverseHelps?'Arrival order matters':'Allocations can improve'):shortage?'Too few places':access?'Access limits coverage':'Everyone has a place'
  return {title,body:parts.join(' ')}
}
export function describeUnmet(i:number,plan:Allocation,trips:Trip[][]) {
  if(!plan.unmet[i])return 'Fully assigned'
  if(trips[i].some(t=>t.eligible))return 'All eligible shelters full'
  return trips[i].some(t=>t.path.length)?'Over time limit':'No open path'
}
export function makeReport(s:Scenario) {
  const a=solve(s),e=explain(s,a)
  const lines=['CrisisRoute | '+s.name,WARNING,'',
    'People: '+a.total+' | Places: '+a.capacity+' | Trip limit: '+s.limit+' min inclusive',
    'Nearest-first order: '+s.order.join(' → '), 'Fixed two-way road times. Individual places, no queues or traffic.',
    'Coordinated maximizes coverage. It does not optimize total time or fairness. Equal optima can exist.',
    '',e.title,e.body,'','Roads']
  for(const r of s.roads)lines.push(r.from+'–'+r.to+' | '+r.minutes+' min | '+(r.closed?'Closed':'Open'))
  if(!s.roads.length)lines.push('No roads')
  lines.push('','Shortest open trips')
  a.trips.forEach((row,i)=>row.forEach((t,j)=>lines.push(
    s.villages[i].id+' to '+s.shelters[j].id+' | '+(t.path.length?t.path.join(' → ')+' | '+t.time+' min | '+(t.eligible?'Eligible':'Over time limit'):'No open path'))))
  for(const [label,plan] of [['Nearest-first',a.simple],['Coordinated',a.optimal]] as const){
    lines.push('',label+' | '+plan.served+' assigned | '+(a.total-plan.served)+' unassigned')
    s.villages.forEach((v,i)=>lines.push(v.id+' ('+v.people+') | '+s.shelters.map((h,j)=>h.id+' '+plan.matrix[i][j]).join(' | ')+' | '+plan.unmet[i]+' unassigned | '+describeUnmet(i,plan,a.trips)))
    s.shelters.forEach((h,j)=>lines.push(h.id+' | '+(h.places-plan.unused[j])+'/'+h.places+' used | '+plan.unused[j]+' unused'))
  }
  lines.push('','One change at a time | Compared with coordinated coverage. Gains cannot be added.')
  for(const c of interventions(s))lines.push(c.label+' | '+c.served+' assigned (+'+c.gain+') | Villages losing places: '+(c.worse.join(', ')||'None'))
  if(s.shelters.some(h=>h.places>MAX_COUNT-10))lines.push('Capacity changes above the input maximum are excluded.')
  lines.push('',WARNING)
  return lines.join('\n')
}
