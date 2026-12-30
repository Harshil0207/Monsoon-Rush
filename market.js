import * as T from './vendor/three.module.js'
import {texture} from './art.js'

// Shapes shared between roadside vendors, balconies and the rooftop skyline.
const cylinder=new T.CylinderGeometry(.5,.5,1,12)
const dome=new T.SphereGeometry(.5,10,6)
const leaf=new T.IcosahedronGeometry(.5,0)
const pot=new T.CylinderGeometry(.5,.34,1,8)
const awning=new T.CylinderGeometry(.09,.5,1,12,1,false)
const rim=new T.TorusGeometry(.45,.05,5,18)
const half=new T.SphereGeometry(.5,12,6,0,2*Math.PI,0,Math.PI/2)
export function parasolGeometry(){
 const geo=half.clone()
 const v=geo.attributes.position
 for(let i=0;i<v.count;i++){
 const a=Math.atan2(v.getZ(i),v.getX(i))
 v.setY(i,v.getY(i)-Math.pow(Math.hypot(v.getX(i),v.getZ(i))*2,6)*.052*(1+Math.cos(6*a)))
 }
 geo.computeVertexNormals()
 return geo
}
const parasol=parasolGeometry()
export function planter(put,x,y,z,s){
 put(0x97432e,x,y+.19*s,z,.47*s,.38*s,.47*s,0,pot)
 put(0xc6734b,x,y+.36*s,z,.52*s,.07*s,.52*s,0,cylinder)
 for(let k=0;k<6;k++){
 const a=k*2.4
 put([0x1e6b56,0x428351,0x598c42][k%3],x+Math.cos(a)*s*.16,y+(.55+k%3*.11)*s,z+Math.sin(a)*s*.15,.26*s,.6*s,.27*s,a,leaf)
 }
}
export function tank(put,x,y,z){
 put(0x16253a,x,y+.92,z,1.86,1.69,1.86,0,cylinder)
 for(let j=0;j<5;j++)put(0x2d3c4a,x,y+.23+j*.356,z,1.96,.105,1.96,0,cylinder)
 put(0x223647,x,y+1.76,z,1.85,.27,1.85,0,awning)
 put(0x132034,x,y+1.94,z,.82,.14,.82,0,cylinder)
 put(0xb59e88,x+1,y+.1,z,.11,2.55,.11,0,cylinder)
}
export function marketSigns(){
 return ['चाय  •  CHAI','FRESH   फल','चाय','24H','HOTEL'].map((s,i)=>new T.MeshBasicMaterial({map:texture(384,128,c=>{
 c.fillStyle=['#952212','#0c5557','#a9251b','#018474','#d5450f'][i];c.fillRect(0,0,384,128)
 c.strokeStyle='#ffcd71';c.lineWidth=7;c.strokeRect(6,6,372,116)
 c.textAlign='center';c.font='900 63px Arial';c.fillStyle='#fff3d3';c.fillText(s,192,87,340)
 })}))
}
export function cart(put,x,fruit,signs){
 const z=17.91,col=fruit?0x007977:0xb33724
 // Canopy with a brass finial, valance, glowing pendant and hanging sign.
 put(0x55392b,x,.98,z-.28,.075,3.35,.075,0,cylinder)
 put(fruit?0x139884:0xdc371a,x,2.63,z,3.15,1.28,2.13,0,parasol)
 put(0xffbf44,x,3.29,z,.135,.16,.135,0,dome)
 put(0x1e262c,x+.49,2.43,z,.035,.53,.035)
 put('#ffedab',x+.49,2.19,z,.18,.21,.18,0,dome)
 put(col,x,1.04,z,2.42,.59,.95)
 put(signs[+fruit],x,1.06,z+.49,1.53,.45,.042)
 put(0xc88040,x,1.36,z,2.58,.085,1.06)
 for(const d of [-1,1]){
 put(0x101828,x+d*.88,.72,z+.38,.78,.78,.78,0,rim)
 put(0x865039,x+d*.88,.72,z+.38,.043,.69,.045)
 put(0x865039,x+d*.88,.72,z+.38,.69,.043,.045)
 }
 if(fruit){
 for(let j=0;j<3;j++)for(let a=0;a<6;a++){
 put([0xff9913,0xd93021,0x8fad32][j],x-.91+j*.78+a%3*.198,1.51+Math.floor(a/3)*.12,z+.24-Math.floor(a/3)*.11,.21,.206,.2,0,leaf)
 }
 }else{
 for(let j=0;j<2;j++){
 const k=x-.76+j*.58
 put(0xb2bdc1,k,1.66,z,.44,.54,.44,0,cylinder)
 put(0x3b3133,k,1.97,z,.48,.086,.48,0,cylinder)
 put(0xe6b071,k,2.06,z,.103,.1,.103,0,dome)
 }
 for(let j=0;j<6;j++)put(0xc66b40,x+.32+j%3*.2,1.5+.21*Math.floor(j/3),z+.25,.167,.2,.167,0,pot)
 }
 put(0x542a24,x-.06,2.13,z-.38,.32,.37,.3,0,dome)
 put(0xf1aa35,x-.06,1.77,z-.38,.49,.58,.35,0,cylinder)
 put(0x18172b,x-.06,2.29,z-.38,.36,.19,.33,0,dome)
}
// The palm is a single reusable mesh of tapered, split leaves.
export function palmGeometry(){
 const pos=[]
 for(let j=0;j<15;j++){
 const angle=j*2.4,h=j%3*.19,l=1.08-h
 function point(t,across){
 const r=t*l,w=across*.146*Math.sin(Math.PI*t)
 return [Math.cos(angle)*r+Math.sin(angle)*w, t*(.98+h)-1.36*l*t*t-Math.abs(w)*.56,Math.sin(angle)*r-Math.cos(angle)*w]
 }
 for(let k=0;k<9;k++)for(const s of [-1,1]){
 const t=k/9,u=(k+1)/9
 const a=point(t,0),b=point(t+.036,s),d=point(u+.011,s*.73),e=point(u,0)
 pos.push(...a,...b,...d,...d,...e,...a)
 }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals()
 return geo
}
export function paving(){
 return new T.MeshStandardMaterial({roughness:.86,map:texture(512,512,c=>{
 c.fillStyle='#142136';c.fillRect(0,0,512,512)
 for(let j=0;j<46;j++)for(let i=0;i<47;i++){
 const l=21+Math.random()*7
 c.fillStyle='hsl(214,22%,'+l+'%)'
 c.fillRect((i-(j%2)*.5)*512/46,j*512/46,10.43,10.43)
 }
 for(let i=0;i<256;i++){
 c.fillStyle='rgba(4,12,31,'+(.85*Math.min(1,i/24))+')'
 c.fillRect(i,i,512-i*2,1);c.fillRect(i,511-i,512-i*2,1)
 c.fillRect(i,i,1,512-i*2);c.fillRect(511-i,i,1,512-i*2)
 }
 })})
}
