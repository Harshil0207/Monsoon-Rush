import test from 'node:test'
import assert from 'node:assert/strict'
import {create,dispose,step,street} from './game.js'
import {surface,spans} from './road.js'
import {tick} from './dynamics.js'
import {bindPad} from './pad.js'

function rig(t,overrides={}){
 const g=Object.assign(create(),{traffic:[],shelters:[],riders:[],x:0,z:90},overrides)
 t.after(()=>dispose(g))
 return g
}
const gas={up:true}
test('low speed, steering lock at rest, acceleration, braking and reverse',t=>{
 const g=rig(t)
 step(g,{right:true},1)
 assert.equal(g.yaw,0)
 step(g,gas,.1)
 assert(g.v>0&&g.v<1.3)
 step(g,gas,.8)
 assert(g.v>9&&g.pitch<0)
 step(g,{down:true},.35)
 assert(g.v>0&&g.v<5&&g.pitch>0)
 step(g,{down:true,right:true},1)
 assert(g.v<0&&g.v>=-8.6&&g.yaw<0)
})
test('top speed, flood drag, grip, and load sag',t=>{
 const dry=rig(t),wet=rig(t,{time:11}),heavy=rig(t,{count:3})
 for(const g of [dry,wet,heavy])step(g,gas,3.5)
 assert(dry.v>21.6&&dry.v<=22)
 assert(wet.v<18.5&&wet.grip<dry.grip)
 assert(heavy.v<dry.v&&heavy.heave<-.02&&heavy.springs[1].travel>.03)
 step(dry,{},.7);step(wet,{},.7)
 assert(18-wet.v>21.7-dry.v)
})
test('loaded and empty right-angle turns, normal and drift, wet and dry',t=>{
 for(const count of [0,3])for(const drift of [false,true])for(const time of [90,12]){
  const g=rig(t,{count,time,z:12,v:21})
  let slip=0,roll=0
  for(let i=0;i<2/tick&&g.yaw<1.48;i++){
   step(g,{up:true,right:true,drift},tick)
   slip=Math.max(slip,Math.abs(g.slip));roll=Math.max(roll,Math.abs(g.roll))
  }
  assert(drift?slip>.39&&slip<=.61:slip<.2)
  assert(roll>.02&&roll<.12)
  step(g,gas,1.45)
  assert(g.x>23&&Math.abs(g.z)<6.69&&g.hit===0)
  assert(Math.abs(g.slip)<.01&&Math.abs(g.roll)<.01&&Math.abs(g.yaw-Math.PI/2)<.01)
 }
})
test('flyover compression, rebound and settling in both directions',t=>{
 for(const span of spans)for(const dir of [-1,1])for(const count of [0,3]){
  const g=rig(t,{x:span.x,z:span.z+dir*26,yaw:dir>0?0:Math.PI,count,v:22})
  let top=0,pitchMin=0,pitchMax=0,compression=0
  for(let i=0;i<3/tick;i++){
   step(g,gas,tick)
   top=Math.max(top,g.ground)
   pitchMin=Math.min(pitchMin,g.pitch);pitchMax=Math.max(pitchMax,g.pitch)
   compression=Math.max(compression,...g.springs.map(s=>s.travel))
   assert(Math.abs(g.heave-surface(g.x,g.z))<.14)
   assert(Math.abs(g.roll)<.001)
  }
  assert(top>2.14&&pitchMin<-.14&&pitchMax>.14)
  assert(compression>.02&&compression<.114)
  assert(Math.abs(g.pitch)<.02&&Math.abs(g.springs[0].rate)<.02)
 }
})
test('water resistance clears over elevated deck and returns at the exit',t=>{
 const g=rig(t,{x:52,z:52,time:15,v:17})
 step(g,gas,.1);assert(g.water>.8)
 step(g,gas,1.25);assert(g.water===0&&g.ground>2)
 step(g,gas,1.6);assert(g.water>.8&&g.ground===0)
})
test('full-speed barrier impact recovers once, without losing score or riders',t=>{
 const g=rig(t,{z:-100,v:22,count:2,score:350})
 const events=[]
 for(let i=0;i<4/tick;i++){
  step(g,gas,tick,e=>events.push(e))
  assert(street(g.x,g.z)&&Math.abs(g.v)<=22)
 }
 assert.deepEqual(events,['crash','recover'])
 assert(g.z>-103&&g.count===2&&g.score===350&&g.v>4)
})
test('sustained throttle after a head-on impact rejoins a clear lane',t=>{
 const traffic=[{x:0,z:47,speed:10,dir:1}]
 const g=rig(t,{x:0,z:70,v:22,traffic})
 const events=[]
 step(g,gas,6,e=>events.push(e))
 assert.deepEqual(events,['crash','recover'])
 assert(g.v>18&&g.z<30&&Math.abs(g.x)>2)
})
test('fixed ticks give identical 30, 60 and 120 Hz input paths',t=>{
 const paths=[30,60,120].map(rate=>{
  const g=rig(t)
  for(let i=0;i<rate*2;i++)step(g,{up:true,left:i>=rate&&i<rate*1.1},1/rate)
  return [g.x,g.z,g.v,g.pitch,g.roll]
 })
 assert.deepEqual(paths[0],paths[1]);assert.deepEqual(paths[0],paths[2])
})
test('sliding between steering buttons keeps the gas engaged',()=>{
 const keys={}
 const buttons=['left','right','up'].map((key,i)=>({dataset:{key},setPointerCapture(){},classList:{add(){},remove(){}},
  getBoundingClientRect:()=>({left:i*60,right:i*60+55,top:0,bottom:55})}))
 const reset=bindPad(buttons,(k,v)=>keys[k]=v)
 buttons[0].onpointerdown({pointerId:1,preventDefault(){}})
 buttons[2].onpointerdown({pointerId:2,preventDefault(){}})
 buttons[0].onpointermove({pointerId:1,clientX:77,clientY:28})
 assert(keys.right&&!keys.left&&keys.up)
 reset();assert(!keys.right&&!keys.up)
})
