import test from 'node:test'
import assert from 'node:assert/strict'
import {step,create,goal,navigate,street} from './game.js'
import {bindPad} from './pad.js'
function drive(g,k,t){
 for(let i=0;i<Math.round(t*90);i++)step(g,k,1/90)
}
test('opening lane collects three, caps capacity and awards triple on delivery',()=>{
 const g=create()
 assert.equal(navigate(g).target.z,77)
 drive(g,{up:true},4)
 assert.equal(g.count,3)
 assert(navigate(g).target.safe)
 drive(g,{up:true},1.5)
 assert.equal(g.saved,3);assert.equal(g.count,0);assert.equal(g.score,900)
 assert.equal(create().score,0);assert.equal(create().time,90)
})
test('full load reduces acceleration and turning',()=>{
 const a=create(),b=create()
 b.count=3
 for(const g of [a,b])drive(g,{up:true,right:true},.65)
 assert(a.v>b.v&&a.yaw>b.yaw)
})
test('edge collision and steering recovery',()=>{
 const g=create()
 drive(g,{up:true},13)
 assert(g.z<-110&&street(g.x,g.z)&&g.v<7)
 drive(g,{up:true,right:true},.84)
 drive(g,{up:true},1)
 assert(g.x>6&&street(g.x,g.z))
})
test('traffic collision slows player and prevents near miss bonus',()=>{
 for(const x of [0,2.7]){
 const g=create();g.x=0;g.v=19
 g.traffic=[{x,z:94.4,dir:1,speed:8}]
 drive(g,{up:true},.05)
 if(!x)assert(g.hit>0&&g.v<3)
 drive(g,{up:true},1)
 assert.equal(g.score,x?50:0)
 }
})
test('90 seconds, both outcomes, score frozen after time',()=>{
 for(const saved of [goal-1,goal]){
 const g=create();g.saved=saved;drive(g,{},89.99)
 assert(!g.done);drive(g,{},.03)
 assert.equal(g.done,saved===goal?'win':'loss')
 const result=structuredClone(g);drive(g,{up:true},1);assert.deepEqual(g,result)
 }
})
test('multi-touch steering, gas, release and cancel',()=>{
 const keys={},buttons=['left','up','down','right','drift'].map(key=>({dataset:{key},setPointerCapture(){},classList:{add(){},remove(){}}}))
 bindPad(buttons,(k,b)=>keys[k]=b)
 const e=pointerId=>({pointerId,preventDefault(){}})
 buttons[0].onpointerdown(e(1));buttons[1].onpointerdown(e(2))
 const g=create();drive(g,keys,.5);assert(g.yaw<0&&g.v>0)
 buttons[0].onpointercancel(e(1));assert(!keys.left&&keys.up)
 buttons[1].onlostpointercapture(e(2));assert(!keys.up)
 buttons[2].onpointerdown(e(3));drive(g,keys,.5);assert(g.v<0)
})
