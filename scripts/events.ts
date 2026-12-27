// Offline comparator. Supply a new event and write the prediction before opening the reference file.
import storms from '../data/south/storms.json'
import {series,scores,z,nx,ny,W,H,water} from '../src/district/hazard'
import {writeFileSync} from 'node:fs'
const events:Record<string,[keyof typeof storms,string,number,boolean]>={
 irs:['2005-10-27','2005-10-01',61*24,true],
 street:['2017-11-03','2017-11-04',8,false],
 nrsc:['2015-12-02','2015-12-01',7*24,true],
 sar:['2024-11-30','2024-12-01',15*24,true],
 crowd:['2025-11-30','2025-11-14',10,false]
}
const id=process.argv[2], [key,start,hours,peak]=events[id]
const d=storms[key],index=(Date.parse(start)-Date.parse(d.first))/3600000
const rain=d.values.slice(index-48,index+hours)
if(rain.length!==48+hours)throw Error('Missing inputs')
const recent=series(rain).slice(48)
const plan=scores(peak?Math.max(...recent):recent.at(-1)!)
const downhill=z.map((v,i)=>{
 const links:number[][]=[]
 const x=i%nx,y=Math.floor(i/nx)
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const j=i+b*nx+a
  if(x+a>=0&&x+a<nx&&y+b>=0&&y+b<ny&&v>z[j])links.push([j,(v-z[j])/Math.hypot(W/nx*a,H/ny*b)])
 }
 const total=links.reduce((a,v)=>a+v[1],0)
 return links.map(([j,w])=>[j,w/total])
})
let store=z.map(()=>0),baseline=z.map(()=>0)
rain.slice(48).forEach((mm,h)=>{
 if(h%24===0)store.fill(0)
 const next=z.map(()=>0)
 for(let i=0;i<z.length;i++){
  const left=.94*Math.max(0,store[i]+.82*mm-4)
  const flowing=downhill[i].length ? .32*left:0
  next[i]+=left-flowing
  for(const [j,w] of downhill[i])next[j]+=flowing*w
 }
 store=next
 for(let i=0;i<z.length;i++){
  const v=store[i]*Math.min(1.3,Math.max(.8,1+(6-z[i])/22))
  baseline[i]=peak?Math.max(baseline[i],v):v
 }
})
writeFileSync(process.argv[3],JSON.stringify({id,start,hours,peak,baseline,plan,water,load:Math.max(...recent)}),{flag:'wx'})
