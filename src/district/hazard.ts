import t from '../../data/south/terrain.json'
import map from '../../data/south/map.json'
export const {nx,ny,W,H,bounds}=map
export const {z,water,local,basin}=t
export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const tier=(value:number)=>value>=95?3:value>=55?2:value>=30?1:0
// This index is for relative field-check priority. Its units are not water depth.
export const weight=z.map((h,i)=>clamp(.74+.53*Math.exp(-t.distance[i]/195)+.06*clamp(local[i]-h,-3,3)-.11*Math.max(0,local[i]-2.5)-.13*Math.max(0,1.6-basin[i]),.24,1.35))
export function series(rain:number[],drain=4){
 let retained=0,slow=0
 return rain.map(mm=>{
   retained=.88*Math.max(0,retained+.82*mm-drain*.45)
   slow=(.996-drain*.002)*slow+mm
   // Carry antecedent wetness longer. Compress extreme loads to preserve spatial contrast.
   const raw=.77*slow+.44*retained
   return raw<=40?raw:40+40*(1-Math.exp(-(raw-40)/55))
 })
}
export const scores=(value:number)=>weight.map(k=>k*value)
