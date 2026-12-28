import {run,defaults,survey} from '../src/flow/core'
import {height,nx,ny,geo} from '../src/pilot/model'
import {writeFileSync} from 'node:fs'
const r=run(defaults('legacy'))
const land=height.map((_,i)=>i).filter(i=>!survey.wet[i])
const top=(score:number[])=>land.slice().sort((a,b)=>score[b]-score[a]||a-b).slice(0,Math.floor(land.length*.2))
writeFileSync(process.argv[2],JSON.stringify({nx,ny,bounds:geo.bounds,land:land.length,top:top(r.peak),low:top(height.map(x=>-x))}),{flag:'wx'})
console.log('Max balance residual',Math.max(...r.timing.map(v=>Math.abs(v.delta))))
