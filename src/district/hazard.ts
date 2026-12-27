import t from '../../data/south/terrain.json'
import map from '../../data/south/map.json'
export const {nx,ny,W,H,bounds}=map
export const {z,water,local,basin}=t
export const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x))
export const tier=(value:number)=>value>=95?3:value>=55?2:value>=30?1:0
// This index is for relative field-check priority. Its units are not water depth.
export const weight=z.map((h,i)=>clamp(1.15-.14*h+.08*(local[i]-h),.22,1.6))
export function series(rain:number[],drain=4){
 let retained=0,slow=0
 return rain.map(mm=>{
   retained=.88*Math.max(0,retained+.82*mm-drain*.45)
   slow=(.99-drain*.00375)*slow+mm
   return .45*slow+.5*retained
 })
}
export const scores=(value:number)=>weight.map(k=>k*value)
