import {mobile} from './quality.js'
import {hubs} from './dynamics.js'
import {finishes,coachwork,bake} from './finish.js'
import * as T from './vendor/three.module.js'
import {RoundedBoxGeometry} from './vendor/round.js'
export const group=(parent,x=0,y=0,z=0)=>{
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
}
const mats=new Map(), shapes=new Map()
export function mat(c){
 if(c.isMaterial)return c
 if(!mats.has(c))mats.set(c,typeof c==='string'&&c.startsWith('!')?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshPhongMaterial({color:c,shininess:26,specular:0x243143}))
 return mats.get(c)
}
export function mesh(p,geo,c,x,y,z){
 let o=new T.Mesh(geo,mat(c));o.position.set(x,y,z);p.add(o);return o
}
const cube=new T.BoxGeometry(), sphere=new T.SphereGeometry(1,mobile?10:16,mobile?7:10),cylinder=new T.CylinderGeometry(1,1,1,mobile?12:20)
export function box(p,c,x,y,z,w,h,d,r=0){
 const key=[w,h,d,r].join()
 if(r&&!shapes.has(key))shapes.set(key,new RoundedBoxGeometry(w,h,d,mobile?1:2,r))
 let o=mesh(p,r?shapes.get(key):cube,c,x,y,z)
 if(!r)o.scale.set(w,h,d)
 return o
}
export function ball(p,c,x,y,z,w,h=w,d=w){
 let o=mesh(p,sphere,c,x,y,z);o.scale.set(w,h,d);return o
}
export function tube(p,c,a,b,r){
 const v=new T.Vector3(...b),u=new T.Vector3(...a),mid=u.clone().lerp(v,.5)
 const o=mesh(p,cylinder,c,...mid.toArray());o.scale.set(r,u.distanceTo(v),r)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.sub(u).normalize());return o
}
export function texture(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h
 draw(el.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=mobile?2:4;return tex
}
export function label(word,bg,fg='#fff',font='bold 86px Arial'){
 return new T.MeshBasicMaterial({map:texture(512,120,(c,w,h)=>{
 c.fillStyle=bg;c.fillRect(0,0,w,h);c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;c.font=font;c.fillText(word,256,65,480)
 })})
}
const halo=texture(128,128,c=>{
 const gr=c.createRadialGradient(64,64,0,64,64,64)
 for(const [x,v] of [[0,1],[.09,.68],[.25,.27],[.6,.07],[1,0]])gr.addColorStop(x,'rgba(255,255,255,'+v+')')
 c.fillStyle=gr;c.fillRect(0,0,128,128)
})
const halos=new Map()
export function glow(p,x,y,z,size,color,opacity=.7){
 const key=color+'/'+opacity
 if(!halos.has(key))halos.set(key,new T.SpriteMaterial({map:halo,color,opacity,blending:T.AdditiveBlending,depthWrite:false}))
 const s=new T.Sprite(halos.get(key))
 s.position.set(x,y,z);s.scale.setScalar(size);p.add(s);return s
}
export function shadow(p,w,d){
 const o=mesh(p,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:halo,color:0x000611,transparent:true,opacity:.96,depthWrite:false}),0,.025,0)
 o.rotation.x=-Math.PI/2;return o
}
const red='!#ff3322',white='!#fff7cd'
export function auto(parent){
 const root=group(parent),p=group(root), seats=[]
 const kit=finishes(),{paint:gold,chrome:metal,lacquer:black,vinyl,rubber}=kit
 const b=(...args)=>box(p,...args)
 b(black,0,.51,-.23,1.62,.45,2.15,.16)
 b(0x20212a,0,.77,-.97,1.68,.78,.78,.13)
 b(gold,0,1.05,-1.02,1.7,.13,.72,.045)
 b(vinyl,0,1.48,-1.24,1.68,1,.28,.13)
 b(metal,0,1.52,-1.388,1.23,.52,.04,.02)
 
 b(vinyl,0,2,-.25,1.81,.38,2.43,.18)
 b(metal,0,1.88,-.25,1.831,.047,2.45,.023)
 b(gold,0,1.87,.86,1.68,.19,.44,.09)
 b(black,0,.81,.85,1.6,.9,.74,.22)
 b(gold,0,1.17,.94,1.63,.29,.62,.135)
 b(gold,0,1.52,.99,1.59,.89,.23,.114).rotation.x=-.29
 const glass=new T.MeshPhongMaterial({color:0xffffff,specular:0x80caff,shininess:11,map:texture(512,256,c=>{
 const sky=c.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#376188');sky.addColorStop(1,'#081528')
 c.fillStyle=sky;c.fillRect(0,0,512,256)
 for(let i=0;i<16;i++){
 const x=i*34,y=32+Math.sin(i*4)*25+Math.sin(i*.41)*68
 c.fillStyle='#0e1b3066';c.fillRect(x,y,34,256)
 for(let j=0;j<4;j++){c.fillStyle=(i+j)%3?'#24405a55':'#eac89d55';c.fillRect(x+8,y+8+26*j,13,7)}
 }
 c.fillStyle='#c6efff1c';c.beginPath();c.moveTo(282,0);c.lineTo(436,0);c.lineTo(215,256);c.lineTo(65,256);c.fill()
 for(let i=0;i<420;i++){c.fillStyle='#c0e2ff5a';c.fillRect(Math.random()*512,Math.random()*256,1.3,Math.random()*6)}
 })})
 b(glass,0,1.52,-1.414,1.16,.45,.03,.015)
 for(const [col,w,h,z] of [[black,1.48,.63,1.128],[glass,1.41,.56,1.148]]){
 b(col,0,1.548,z,w,h,.09,.045).rotation.x=-.29
 }
 const pivot=group(p,0,1.272,1.304)
 pivot.rotation.x=-.29
 const wiper=group(pivot)
 tube(wiper,black,[0,0,0],[0,.335,0],.014)
 tube(wiper,rubber,[0,.155,.002],[0,.576,.002],.018)
 ball(wiper,metal,0,.035,.006,.026)
 // Marigold garland draped across the front apron.
 for(let i=-14;i<=14;i++){
 const t=i/14
 ball(p,i%4===0?0xef4014:i%3===0?0xff8300:0xffcf16,.426*t,.714+.272*t*t,1.257,.033,.04,.035)
 }
 b(gold,0,.83,1.22,.095,.5,.05,.024)
 b(metal,0,.4,1.177,1.45,.078,.12,.039)
 b(black,0,.87,-.5,1.51,.19,.64,.09)
 b(0x422734,0,.96,.33,.64,.63,.22,.09)
 for(const s of [-1,1]){
  for(const z of [-.87,.14,.69])tube(p,z===.14?metal:black,[s*.795,.54,z],[s*.808,1.93,z],.035)
  b(gold,s*.831,.449,-.13,.048,.048,1.4)
 b(gold,s*.85,1.827,-.17,.128,.029,1.82)
 for(let j=0;j<5;j++)ball(p,metal,s*.907,1.81,-.84+j*.32,.013)
 b(black,s*.82,.65,.37,.08,.49,.53,.04)
  b(gold,s*.865,.84,.37,.025,.07,.56)
  b(black,s*.846,1.8,-.1,.105,.19,1.62,.05)
  b(metal,s*.821,.345,-.03,.14,.05,1.18,.023)
  tube(p,metal,[s*.69,1.27,.99],[s*.99,1.5,1],.025)
  b(black,s,1.56,1,.17,.25,.1,.05)
  for(const [z,c,w] of [[1.216,black,.16],[1.266,metal,.129],[1.297,white,.106]])ball(p,c,s*.54,.827,z,w,w,.059)
  glow(p,s*.54,.83,1.39,1.79,0xffad4b,.78)
  b('!#ff7700',s*.609,1.125,1.236,.2,.083,.046,.022)
  b(black,s*.649,.712,-1.36,.24,.44,.09,.045)
  for(let j=0;j<3;j++)b(j===2?'!#ff9610':red,s*.649,.58+j*.132,-1.416,.172,.095,.033,.014)
  glow(p,s*.649,.66,-1.51,1.12,0xff2613)
  
 }
 const wheels=hubs.map(([x,z])=>{
  const wheel=group(root,x,.32,z)
  for(const [r,c,w] of [[.264,rubber,.101],[.197,metal,.123],[.147,black,.132],[.075,metal,.14]])tube(wheel,c,[-w,0,0],[w,0,0],r)
  return wheel
 })
 coachwork(p,kit,wheels)
 for(let i=0;i<4;i++)b(black,0,.823+i*.052,-1.369,.82,.025,.02)
 const plate=label('MH 02 • 7421','#ffbe0d','#120f12','900 79px Arial')
 for(const [z,y] of [[1.297,1.122],[-1.402,.657]])b(plate,0,y,z,.616,.143,.029).rotation.y=z<0?Math.PI:0
 b(black,0,2.292,.73,.558,.17,.182,.052)
 const taxi=label('TAXI','#ffce43','#18162a')
 for(const s of [-1,1])b(taxi,0,2.291,.73+s*.095,.482,.124,.012).rotation.y=s>0?0:Math.PI
 b(metal,0,.374,-1.368,1.58,.062,.102,.03)
 b(label('HORN   OK   PLEASE','#132035','#ffca54'),0,.493,-1.381,.95,.109,.024).rotation.y=Math.PI
 // Seat silhouettes sit fully inside the glass with a blue reflected rim.
 const pane=new T.PlaneGeometry(.359,.402)
 for(let i=0;i<3;i++){
 const rider=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:texture(160,180,c=>{
 const g=c.createLinearGradient(0,20,0,180)
 g.addColorStop(0,'#224263');g.addColorStop(.42,'#09182b');g.addColorStop(1,'#0e1c34')
 c.fillStyle=g;c.strokeStyle='#6995b7';c.lineWidth=2
 c.beginPath()
 c.moveTo(0,180);c.quadraticCurveTo(3,146,54,139);c.lineTo(57,119)
 c.bezierCurveTo(9,83,31,26+i*9,80,25+i*9)
 c.bezierCurveTo(137,24+i*8,142,88,103,120)
 c.lineTo(106,139);c.quadraticCurveTo(157,143,160,180);c.fill();c.stroke()
 c.fillStyle=['#9a5941','#165c68','#875776'][i]
 c.beginPath();c.moveTo(8,180);c.lineTo(39,153);c.quadraticCurveTo(80,177,119,153);c.lineTo(152,180);c.fill()
 })})
 const head=group(p,(i-1)*.365,1.51,-1.433)
 mesh(head,pane,rider,0,0,0).rotation.y=Math.PI
 seats.push(head);head.visible=false
 }
 bake(p)
 return {p:root,chassis:p,wheels,seats,wiper}
}
