import { test, expect } from 'vitest'
import { firstTown, secondTown, solve, interventions, saveScenario, parseScenario, makeReport, type Scenario, WARNING } from '../src/engine'

function blocked() {
  const x = firstTown()
  x.roads.find(r=>r.from==='B' && r.to==='West')!.closed=true
  return x
}
const pair = (s:Scenario)=>{ const a=solve(s); return [a.simple.served,a.optimal.served] }
test('all roads open and the asymmetric closure',()=>{
  expect(pair(firstTown())).toEqual([100,100])
  const s=blocked()
  expect(pair(s)).toEqual([60,100])
  const a=solve(s)
  expect(a.simple.unused).toEqual([0,40])
  expect(a.optimal.matrix).toEqual([[20,40],[40,0]])
  expect(a.simple.unmet).toEqual([0,40])
  s.order.reverse()
  expect(pair(s)).toEqual([100,100])
  expect(solve(s).optimal).toEqual(a.optimal)
})
test('shortage vs disconnected capacity and independent interventions',()=>{
  const s=blocked()
  s.shelters[1].places=30
  expect(pair(s)).toEqual([60,90])
  expect(interventions(s).find(v=>v.kind==='road')!.served).toBe(90)
  expect(interventions(s).find(v=>v.kind==='places' && v.index===1)!.served).toBe(100)
  expect(s.shelters[1].places).toBe(30)
  s.shelters[1].places=40
  s.roads.forEach(e=>{if(e.to==='West')e.closed=true})
  expect(pair(s)).toEqual([60,60])
  const options=interventions(s)
  expect(options.filter(v=>v.kind==='road').map(v=>v.served)).toEqual([100,100])
  expect(options.find(v=>v.kind==='places'&&v.index===1)!.gain).toBe(0)
})
test('indirect trip at the inclusive limit and no path',()=>{
  const s=blocked()
  s.limit=25
  expect(solve(s).trips[1][1]).toMatchObject({time:26,eligible:false,path:['B','East','A','West']})
  s.limit=26
  expect(pair(s)).toEqual([100,100])
  expect(solve(s).trips[1][1].eligible).toBe(true)
  s.roads.forEach(r=>{if(r.from==='B')r.closed=true})
  expect(solve(s).trips[1][0].time).toBe(Infinity)
  expect(solve(s).optimal.unmet).toEqual([0,40])
})
test('second fixture has a different topology, two closures and a partial split',()=>{
  const s=secondTown()
  expect(s.roads.filter(r=>r.closed)).toHaveLength(2)
  expect(pair(s)).toEqual([6,7])
  expect(solve(s).optimal.matrix).toEqual([[1,1],[3,0],[0,2]])
})
test('zero input boundaries, immutable round trip and exported warning',()=>{
  const s=blocked()
  s.villages.forEach(v=>v.people=0)
  expect(pair(s)).toEqual([0,0])
  expect(makeReport(s)).not.toMatch(/NaN|Infinity|undefined/)
  const a=secondTown()
  a.shelters.forEach(v=>v.places=0)
  expect(pair(a)).toEqual([0,0])
  expect(solve(a).optimal.unmet).toEqual([2,3,2])
  for (const x of [s,a,blocked(),firstTown(),secondTown()]){
    const original=saveScenario(x)
    expect(original).toContain(WARNING)
    expect(makeReport(x)).toContain(WARNING)
    expect(parseScenario(original)).toEqual(x)
    expect(solve(parseScenario(original))).toEqual(solve(x))
    expect(saveScenario(x)).toBe(original)
  }
})
test('input rejects negative, invalid, enormous, duplicated and unknown data',()=>{
  const f=firstTown()
  for(const edit of [
    (s:Scenario)=>s.limit=-1,(s:Scenario)=>s.villages[0].people=1.2,
    (s:Scenario)=>s.villages[1].id='A',(s:Scenario)=>s.shelters[0].id='A',
    (s:Scenario)=>s.roads[0].to='Missing',(s:Scenario)=>s.roads[1].minutes=0,
    (s:Scenario)=>s.order=['A','A'],(s:Scenario)=>s.roads.push({...s.roads[0]}),
    (s:Scenario)=>s.shelters[0].places=1e10,(s:Scenario)=>s.name='<svg>'
  ]){const ob=JSON.parse(saveScenario(f)); edit(ob.scenario);expect(()=>parseScenario(JSON.stringify(ob))).toThrow()}
  for(const bad of ['', '{}', 'null',' '.repeat(160000), saveScenario(f).replace('"version": 1','"version": 7')])expect(()=>parseScenario(bad)).toThrow()
  const forgery=JSON.parse(saveScenario(blocked()))
  forgery.totals={served:500}
  expect(pair(parseScenario(JSON.stringify(forgery)))).toEqual([60,100])
})

// Independent oracle: Floyd–Warshall over open roads, then enumerate the choice
// of an eligible shelter or no assignment for each person. No production helpers.
function oracle(s:Scenario){
  const ids=[...s.villages,...s.shelters].map(a=>a.id), n=ids.length
  const d:number[][]=ids.map((_,i)=>ids.map((_,j)=>i===j?0:Infinity))
  for(const e of s.roads) if(!e.closed){
    const i=ids.indexOf(e.from),j=ids.indexOf(e.to)
    d[i][j]=d[j][i]=e.minutes
  }
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++) d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j])
  const avail=s.shelters.map(a=>a.places), people=s.villages.flatMap((a,i)=>Array(a.people).fill(i) as number[])
  function assign(p:number):number{
    if(p===people.length)return 0
    let best=assign(p+1)
    for(let j=0;j<avail.length;j++)if(avail[j]>0&&d[people[p]][s.villages.length+j]<=s.limit){
      avail[j]--;best=Math.max(best,1+assign(p+1));avail[j]++
    }
    return best
  }
  return {best:assign(0),d}
}
test('400 seeded networks agree with exhaustive oracle and obey invariants',()=>{
  for(let seed=1;seed<=400;seed++){
    let z=seed;const rng=(n:number)=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return Math.floor(z/4294967296*n)}
    const s=seed%2===0?secondTown():firstTown()
    s.limit=rng(22)
    s.villages.forEach(v=>v.people=rng(4));s.shelters.forEach(h=>h.places=rng(6))
    s.roads.forEach(e=>{e.closed=rng(3)===0;e.minutes=rng(9)+1})
    if(seed%3===0)s.order.reverse()
    const a=solve(s),o=oracle(s)
    expect(a.optimal.served,'seed '+seed).toBe(o.best)
    expect(a.optimal.served).toBeGreaterThanOrEqual(a.simple.served)
    for(const plan of [a.optimal,a.simple]){
      for(const [i,v] of s.villages.entries()){
        expect(plan.matrix[i].reduce((x,y)=>x+y,0)+plan.unmet[i]).toBe(v.people)
        expect(plan.unmet[i]).toBeGreaterThanOrEqual(0)
        for(const [j,m] of plan.matrix[i].entries()){
          expect(a.trips[i][j].time).toBe(o.d[i][j+s.villages.length])
          expect(Number.isInteger(m)&&m>=0).toBe(true)
          if(m)expect(o.d[i][j+s.villages.length]).toBeLessThanOrEqual(s.limit)
        }
      }
      for(const [j,h] of s.shelters.entries()){
        expect(plan.matrix.reduce((t,row)=>t+row[j],0)+plan.unused[j]).toBe(h.places)
        expect(plan.unused[j]).toBeGreaterThanOrEqual(0)
      }
    }
    const down=structuredClone(s)
    down.shelters[0].places=Math.max(0,down.shelters[0].places-1)
    expect(solve(down).optimal.served).toBeLessThanOrEqual(o.best)
    const open=s.roads.find(e=>!e.closed);if(open)open.closed=true
    expect(solve(s).optimal.served).toBeLessThanOrEqual(o.best)
  }
})

test('increasing coverage can leave a village worse off and must be flagged',()=>{
  const s=blocked()
  s.shelters[1].places=0
  s.roads[0].closed=true
  expect(pair(s)).toEqual([40,40])
  const reopening=interventions(s).find(c=>c.kind==='road'&&c.index===0)
  expect(reopening).toMatchObject({served:60,gain:20,worse:['B (−40)']})
  expect(makeReport(s)).toContain('Villages losing places: B (−40)')
  expect(s.roads[0].closed).toBe(true)
})
test('stable ID tie breaks and actual cause in the report',()=>{
  const s=firstTown()
  s.roads.forEach(r=>r.minutes=5)
  s.shelters.reverse()
  expect(solve(s).simple.matrix[0]).toEqual([0,60])
  expect(solve(s).optimal.matrix[0]).toEqual([0,60])
  const b=blocked()
  expect(makeReport(b)).toContain('Moving 40 from A to West frees 40 places at East for B.')
  b.shelters[1].places=30
  expect(makeReport(b)).toContain('Mixed constraints')
  b.roads[1].closed=true
  expect(makeReport(b)).toContain('No open path')
})
test('maximum supported network, bounded counts and replay',()=>{
  const villages=Array.from({length:12},(_,i)=>({id:'V'+i,people:9999}))
  const shelters=Array.from({length:6},(_,i)=>({id:'S'+i,places:9999}))
  const roads=villages.flatMap(v=>shelters.map(h=>({from:v.id,to:h.id,closed:false,minutes:1}))).slice(0,60)
  const s={name:'Hills',villages,shelters,roads,limit:1440,order:villages.map(v=>v.id)}
  expect(pair(parseScenario(saveScenario(s)))).toEqual([59994,59994])
  expect(interventions(s)).toEqual([])
  expect(makeReport(s)).not.toMatch(/NaN|undefined|Infinity/)
  const ob=JSON.parse(saveScenario(s))
  ob.scenario.roads.push({from:'V11',to:'S0',closed:false,minutes:1})
  expect(()=>parseScenario(JSON.stringify(ob))).toThrow(/roads/)
})
test('three shelters, alternate links and indirect routes agree with independent enumeration',()=>{
  const s=secondTown()
  s.shelters.push({id:'Hill',places:2})
  s.roads.push({from:'X',to:'Y',minutes:1,closed:false},{from:'South',to:'Hill',minutes:2,closed:false})
  s.limit=13
  for(let mask=0;mask<256;mask++){
    s.roads.forEach((r,i)=>r.closed=!!(mask&(1<<i)))
    const o=oracle(s)
    const result=solve(s)
    expect(result.optimal.served,'mask '+mask).toEqual(o.best)
    expect(result.optimal.served).toBeGreaterThanOrEqual(result.simple.served)
    expect(makeReport(s)).not.toMatch(/NaN|undefined|Infinity/)
  }
})
