// Public-safe integrity gate. Deliberate input revisions require a reviewed new manifest.
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const manifest='data/release-inputs.sha256.json'
const hashes=JSON.parse(readFileSync(manifest,'utf8'))
const expected=readdirSync('data',{recursive:true}).filter(n=>n.endsWith('.json')).map(n=>'data/'+n.replaceAll('\\','/')).filter(n=>n!==manifest).sort()
assert.deepEqual(Object.keys(hashes).sort(),expected,'Unreviewed or missing data file')
const read=p=>JSON.parse(readFileSync(p,'utf8'))
for(const [p,hash] of Object.entries(hashes)){
  const actual=createHash('sha256').update(readFileSync(p)).digest('hex')
  assert.equal(actual,hash,'Changed input: '+p)
}
const map=read('data/map.json'),terrain=read('data/terrain.json'),survey=read('data/flow/survey.json')
const n=map.nx*map.ny
assert.equal(n,1980)
for(const layer of [terrain,survey.wet,survey.pop,survey.paved]){
  assert.equal(layer.length,n)
  assert(layer.every(Number.isFinite))
}
assert(survey.wet.every(v=>v===0||v===1))
assert(survey.pop.every(v=>v>=0))
assert(survey.paved.every(v=>v>=0&&v<=1))
const cell=v=>Number.isInteger(v)&&v>=0&&v<n
assert(survey.links.filter(l=>l.ok).every(l=>cell(l.a)&&cell(l.b)&&Number.isFinite(l.q)&&l.q>0&&l.slope>0))
assert(survey.out.every(l=>cell(l.cell)))
const drains=read('data/flow/network.json')
const positive=v=>Number.isFinite(v)&&v>0
assert.deepEqual(Object.keys(drains.lengths).sort(),survey.links.filter(l=>l.ok).map(l=>l.name).sort())
assert(Object.values(drains.lengths).every(positive))
assert.equal(drains.extensions.length,68)
const pairs=new Set(survey.links.map(l=>l.name.split('->').sort().join('|')))
for(const l of drains.extensions){
  assert([l.width,l.depth,l.slope,l.length].every(positive)&&cell(l.a)&&cell(l.b))
  assert(l.path.length>=2&&l.path.flat().every(Number.isFinite))
  assert(['road','junction','chord','cross'].includes(l.kind))
  const pair=l.name.split('->').sort().join('|')
  assert(!pairs.has(pair))
  pairs.add(pair)
}
const f=read('data/flow/final.json')
assert.equal(f.rain.model.weights.length,5)
assert(f.rain.model.weights.every(Number.isFinite))
assert(Number.isFinite(f.rain.model.intercept))
assert.equal(f.channel.model.weights.length,3)
assert(f.channel.model.weights.every(Number.isFinite))
const hist=read('data/flow/history51.json')
for (const [rows,rejected] of [[hist.windows,hist.invalidForecast],[hist.kochi,hist.invalidKochi]]) {
  const times=[...rows.map(r=>r.start),...rejected].sort()
  assert.equal(times.length,1388)
  times.forEach((s,i)=>assert.equal(s,new Date(Date.UTC(2026,0,2,6*i)).toISOString().slice(0,16)))
  assert(rows.every(r=>[r.g,r.e].every(v=>Number.isFinite(v)&&v>=0)&&[0,1,null].includes(r.y)))
}
assert.equal(hist.water.length,4)
assert.equal(new Set(hist.water.map(w=>w.name)).size,4)
for(const water of hist.water){
  assert(Math.abs(water.slope)<=1)
  for(const slice of [water.june,water.later]){
    assert(slice.all.n>=slice.changed.n)
    for(const m of [slice.all,slice.changed]){
      assert(m.n>=m.better+m.worse)
      assert([m.unchanged,m.learned].every(v=>Number.isFinite(v)&&v>=0))
    }
  }
}
const grid=read('data/flow/decisions51.json')
assert.deepEqual(hist.runs.map(r=>r.day),['2026-10-21','2026-10-23','2026-11-02'])
assert.deepEqual(grid.runs.map(r=>r.day),hist.runs.map(r=>r.day))
assert(grid.runs.every(g=>g.rows.length===12))
assert.equal(grid.stress.length,4)
assert.equal(new Set(grid.stress.map(t=>t.layer+'/'+t.background)).size,4)
assert(grid.stress.every(t=>t.forecast==='Stress'&&t.mm===100))
const gauge=read('data/flow/check52.json'),airport=read('data/flow/airportTest52.json')
const ranks=read('data/flow/ranks52.json')
assert.equal(gauge.modelHash,hashes['data/flow/gauge52.json'])
assert.equal(airport.modelHash,hashes['data/flow/airportFit52.json'])
assert.equal(ranks.land,survey.wet.filter(i=>!i).length)
assert.equal(ranks.count,Math.floor(ranks.land/5))
for (const {cells,ties,selectedTies} of Object.values(ranks.sets)) {
  assert.equal(new Set(cells).size,ranks.count)
  assert.equal(cells.length,ranks.count)
  assert(cells.every(k=>cell(k)&&!survey.wet[k])&&ties>=selectedTies&&selectedTies>0)
}
const st=gauge.streets
assert.equal(st.cells.length+st.masked,st.unique)
assert.equal(new Set(st.cells).size,st.cells.length)
assert(st.cells.every(k=>cell(k)&&!survey.wet[k]))
function checkStudy(study,size,positives) {
  assert(study.low<=study.high&&Number.isFinite(study.gain))
  for (const v of Object.values(study.methods)) {
    assert.equal(v.n,size)
    assert.equal(v.hit+v.miss,positives)
    assert.equal(v.false+v.tn,size-positives)
    assert.equal(v.cost,4*v.miss+v.false)
    assert(v.brier>=0&&v.brier<=1)
    assert([v.hit,v.miss,v.false,v.tn].every(i=>Number.isInteger(i)&&i>=0))
    assert.equal(v.bins.reduce((sum,b)=>sum+b.n,0),size)
    assert.equal(v.bins.reduce((sum,b)=>sum+b.wet,0),positives)
    assert(v.bins.every(b=>b.wet<=b.n&&(b.n===0?b.mean===null:Number.isFinite(b.mean))))
  }
}
for(const k of ['A','B']){
  const years=gauge.audit.filter(q=>q.fold===k)
  checkStudy(gauge.tests[k],years.reduce((s,i)=>s+i.scored,0),years.reduce((s,i)=>s+i.positive,0))
  const {primary,half,counts:c}=airport.tests[k]
  assert.equal(c.total,c.n+c.invalidForecast+c.missing)
  for(const study of [primary,half])checkStudy(study,c.n,c.positive)
  for(const [name,r] of Object.entries(primary.methods)) {
    const strict=half.methods[name]
    assert(r.brier===strict.brier&&r.hit>=strict.hit&&r.false>=strict.false)
  }
}
console.log(JSON.stringify({status:'verified',files:expected.length,cells:n,surveyed:survey.links.length,transfers:survey.links.filter(l=>l.ok&&l.a!==l.b).length,outlets:survey.out.length,manifest:resolve(manifest)}))
