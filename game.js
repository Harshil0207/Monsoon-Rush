import {advance,handling,dispose,tick} from './dynamics.js'
import {lane,grid,limit,distance} from './road.js'
export {street,lane,grid,limit,road,distance} from './road.js'
export {dispose}
export const goal=10
export function create(){
 const riders=[],traffic=[],shelters=[]
 for(let i=-2;i<=2;i++){
  for(let j=-2;j<=2;j++){
   const x=i*grid,z=j*grid
   if((i+j)%2===0)shelters.push({x,z,safe:true})
   if(j<2)riders.push({x:x+(j%2?-2:2),z:z+25})
   if(i<2)riders.push({x:x+24,z:z+(i%2?2:-2)})
  }
  for(const dir of [-1,1]){
   const across=(i+dir)%2===0
   const start=(i*41+dir*80)%105
   traffic.push({x:across?start:i*grid+dir*3.9,z:across?i*grid-dir*3.9:start,across,dir,speed:7+(i+2)%3})
  }
 }
 riders.push({x:-1.8,z:63},{x:1.5,z:39})
 return {...handling(),boost:1,boosting:false,exhausted:false,remainder:0,x:-1.8,z:96,yaw:0,v:0,vx:0,vz:0,time:90,score:0,count:0,saved:0,traffic,riders,shelters,hit:0,turn:0}
}
// Route via the ends of the current street, allowing a direct run on a shared road.
export function navigate(g){
 let best={cost:Infinity}
 const X=lane(g.x), Z=lane(g.z)
 const ends=[]
 for(const sign of [-1,1]){
  if(Math.abs(g.x-X)<8)ends.push({x:X,z:52*(sign>0?Math.ceil(g.z/52):Math.floor(g.z/52))})
  if(Math.abs(g.z-Z)<8)ends.push({x:52*(sign>0?Math.ceil(g.x/52):Math.floor(g.x/52)),z:Z})
 }
 for(const target of g.count?g.shelters:g.riders){
  if(target.cool>0)continue
  const direct=(Math.abs(g.x-target.x)<9&&Math.abs(g.x-X)<8)||(Math.abs(g.z-target.z)<9&&Math.abs(g.z-Z)<8)
  for(const e of ends){
   if(Math.max(Math.abs(e.x),Math.abs(e.z))>104)continue
   let via=direct||distance(g,e)<6?target:e
   let dx=via.x-g.x,dz=via.z-g.z
   const cost=(direct?distance(g,target):distance(g,e)+Math.abs(target.x-e.x)+Math.abs(target.z-e.z))+((dx*Math.sin(g.yaw)-dz*Math.cos(g.yaw))<0?68:0)
   if(cost<best.cost)best={target,cost,angle:Math.atan2(dx,-dz)-g.yaw}
  }
 }
 return best
}
export function step(g,k,dt,emit=()=>{}){
 if(g.done)return
 g.remainder+=dt
 while(g.remainder>=tick-1e-10&&!g.done){
  g.remainder-=tick
  simulate(g,k,tick,emit)
 }
}
function simulate(g,k,dt,emit){
 g.time=Math.max(0,g.time-dt)
 if(g.time<1e-8)g.time=0
 advance(g,k,dt,emit)
 for(const r of g.riders){
  if(r.cool>0){r.cool-=dt;continue}
  if(g.count<3&&distance(g,r)<4.25){
   g.count++;r.cool=32;emit('pickup')
  }
 }
 if(g.count&&g.shelters.some(s=>distance(g,s)<6.5)){
  const points=100*g.count*g.count
  g.score+=points;g.saved+=g.count;g.count=0;emit('safe',points)
 }
 if(!g.time){g.done=g.saved>=goal?'win':'loss';dispose(g)}
}
