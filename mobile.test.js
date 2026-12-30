import test from 'node:test'
import assert from 'node:assert/strict'
import {bindPad,controls} from './pad.js'
import {governor,pixelRatio} from './quality.js'
import {create,step,dispose} from './game.js'

function rig(){
 const keys={},buttons={}
 for(const [key,left,right,bottom] of [
  ['left',0,60,120],['right',68,128,120],['drift',0,128,52],
  ['down',190,250,120],['up',258,318,120],['boost',190,318,52]
 ]){
  buttons[key]={dataset:{key},classList:{add(){},remove(){}},
   getBoundingClientRect:()=>({left,right,bottom}),setPointerCapture(){throw Error('no capture')}}
 }
 const reset=bindPad(Object.values(buttons),(k,on)=>keys[k]=on)
 const send=(key,type,id,x,y)=>buttons[key]['on'+type]({pointerId:id,pointerType:'touch',clientX:x,clientY:y,preventDefault(){}})
 const held=(...names)=>assert.deepEqual(Object.keys(keys).filter(k=>keys[k]).sort(),names.sort())
 return {send,held,reset}
}

test('two fingers steer, drift, boost and brake without a lift',()=>{
 const {send,held}=rig()
 send('up','pointerdown',31)
 send('left','pointerdown',12)
 held('left','up')
 send('left','pointermove',12,90,80)
 held('right','up')
 send('left','pointermove',12,64,30)
 send('up','pointermove',31,280,25)
 held('right','drift','boost')
 send('up','pointermove',31,254,90)
 held('right','drift','up')
 send('up','pointermove',31,210,85)
 held('right','drift','down')
 send('left','pointercancel',12)
 held('down')
 send('up','lostpointercapture',31)
 held()
})
test('duplicate button ownership, stale releases and reset',()=>{
 const {send,held,reset}=rig()
 send('up','pointerdown',1);send('up','pointerdown',2)
 send('up','pointerup',1);send('up','lostpointercapture',1)
 held('up')
 send('right','pointerdown',3);reset()
 send('right','pointermove',3,30,25)
 held()
})
test('brake overrides keyboard, boost and auto-acceleration',()=>{
 const k=controls({boost:true,left:true,up:true},{down:true},true)
 assert(k.left&&k.down&&!k.up&&!k.boost)
 assert(controls({},{},true).up)
})
test('boost supplies power, runs out, locks and recharges after release',()=>{
 const g=create()
 g.traffic=[];g.riders=[]
 try{
  step(g,{boost:true},2)
  assert(g.v>26&&g.v<=28&&g.boosting)
  step(g,{boost:true},.6)
  assert.equal(g.boost,0)
  assert(g.exhausted&&!g.boosting)
  const speed=g.v
  step(g,{down:true,boost:true},.4)
  assert(g.v<speed-6&&g.exhausted)
  step(g,{},1.2)
  assert(!g.exhausted&&g.boost>=.25)
  step(g,{boost:true},.1)
  assert(g.boosting)
 }finally{dispose(g)}
})
test('distant vehicles resume Rapier contacts when approaching',()=>{
 const g=create()
 g.x=0;g.z=50;g.traffic=[{x:0,z:18,dir:1,speed:9,across:false}]
 const events=[]
 try{
  step(g,{},1)
  assert(g.traffic[0].z>26)
  step(g,{},3,event=>events.push(event))
  assert(events.includes('crash'))
 }finally{dispose(g)}
})
test('frame time windows ignore single spikes, step down and recover slowly',()=>{
 const q=governor(true)
 const feed=(n,ms)=>{for(let i=0;i<n;i++)q.sample(ms)}
 q.sample(145);feed(150,16.7);assert.equal(q.profile.level,2)
 feed(120,33.3);assert(q.profile.level<2)
 feed(100,43);assert.equal(q.profile.level,0)
 feed(180,16.7);assert.equal(q.profile.level,0)
 feed(1200,16.7);assert.equal(q.profile.level,3)
 q.sample(900);assert.equal(q.profile.level,3)
 assert.equal(governor(false).profile.level,4)
})
test('bounded rendering at high device ratios and after rotation',()=>{
 const p=governor(true).profile
 const ratio=pixelRatio(p,1024,1366,3)
 assert(ratio<=p.dpr&&1024*1366*ratio**2<=p.mp*1e6+1)
 assert.equal(ratio,pixelRatio(p,1366,1024,3))
})
