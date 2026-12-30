import { defaults } from '../src/flow/core'
import { evaluateRobustness } from '../src/flow/robust59'

// Four different, synthetic planning exercises. No outcomes or probabilities are inferred.
for (const {name,s,hour} of [
  {name:'default 120 mm', s:defaults(),hour:3},
  {name:'80 mm extended eight-hour storm',s:{...defaults('extended'),mm:80,duration:8,block:70,focus:2},hour:7},
  {name:'180 mm heavy storm with restricted sites',s:{...defaults(),mm:180,duration:6,capacity:[100,150,0,80],outfall:25},hour:6},
  {name:'dry comparator',s:{...defaults(),mm:0},hour:3},
]) {
  const r=evaluateRobustness(s,hour)
  console.log(JSON.stringify({name,hour,options:r.options.map(o=>({name:o.name,status:o.status,worse:o.cases.map(c=>c.worse)})),cases:r.cases.map(c=>({name:c.name,plans:c.plans.map(p=>({gap:p.metrics.gap,blocked:p.metrics.blocked,stranded:p.metrics.stranded,exposed:Math.round(p.metrics.exposed)}))}))}))
}
