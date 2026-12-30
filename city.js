import {bake} from './finish.js'
import * as T from './vendor/three.module.js'
import {group,mesh,texture,box,glow,tube,ball,shadow} from './art.js'
let seed=142
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const pick=a=>a[Math.floor(rand()*a.length)]
import {mobile} from './quality.js'
import {facade,shopAtlas,printSheet} from './frontage.js'
import {planter,tank,cart,marketSigns,paving,palmGeometry,parasolGeometry} from './market.js'
const unit=new T.BoxGeometry()
const ribs=new T.CylinderGeometry(.5,.5,1,10)
const bulb=new T.SphereGeometry(.5,6,4)
// Collect repeated architectural elements by material and block before uploading.
function batch(parent){
 const items=new Map()
 return {
 add(frame,col,x,y,z,w,h,d,rot=0,shape=unit){
 const material=col.sheet||(col.isMaterial?col:typeof col==='string'?lit:wall)
 const key=material.id+'/'+shape.id
 if(!items.has(key))items.set(key,[])
 const m=new T.Matrix4().makeRotationX(rot).scale(new T.Vector3(w,h,d)).setPosition(x,y,z)
 items.get(key).push([m.premultiply(frame),col,shape,material])
 },
 finish(){
 for(const arr of items.values()){
 const obj=new T.InstancedMesh(arr[0][2],arr[0][3],arr.length)
 if(arr[0][1].sheet){
  obj.geometry=obj.geometry.clone()
  obj.geometry.setAttribute('shopTile',new T.InstancedBufferAttribute(new Float32Array(arr.flatMap(item=>item[1].tile)),2))
 }
 arr.forEach(([m,col],i)=>{obj.setMatrixAt(i,m);if(!col.isMaterial&&!col.sheet)obj.setColorAt(i,new T.Color(col))})
 obj.userData.detail=arr[0][2]===bulb||arr[0][2].type==='IcosahedronGeometry'||arr[0][2].type==='TorusGeometry'
 if(mobile){
  if(arr[0][2]!==unit&&!arr[0][1].sheet)obj.userData.detail=true
  if(obj.userData.detail||obj.material.transparent)obj.layers.set(1)
  obj.computeBoundingSphere()
  obj.matrixAutoUpdate=false
 }
 parent.add(obj)
 }
 }
 }
}
const wall=new T.MeshLambertMaterial(),lit=new T.MeshBasicMaterial()
export function city(scene){
 const haze=new T.SpriteMaterial({map:texture(128,256,c=>{
 const pixels=c.createImageData(128,256)
 for(let y=0;y<256;y++)for(let x=0;x<128;x++){
 const t=y/256,d=(x-64)/(6+60*t),i=(y*128+x)*4
 pixels.data[i]=255;pixels.data[i+1]=186;pixels.data[i+2]=104
 pixels.data[i+3]=Math.max(0,1-d*d)**2*100*(1-t)**1.1
 }
 c.putImageData(pixels,0,0)
 }),blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 const foliage=new T.MeshLambertMaterial({color:0x258262,side:T.DoubleSide})
 const palm=palmGeometry()
 const contact=new T.MeshBasicMaterial({transparent:true,depthWrite:false,color:0x010a16,opacity:.93,map:texture(64,64,c=>{
 const g=c.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#fff');g.addColorStop(.43,'#ffffffc0');g.addColorStop(1,'#fff0')
 c.fillStyle=g;c.fillRect(0,0,64,64)
 })})
 const decal=new T.PlaneGeometry()
 const print=printSheet(),signs=marketSigns(),tiles=paving()
 const fac=mobile?shopAtlas():Array.from({length:12},(_,i)=>facade(i)),all=batch(scene),I=new T.Matrix4()
 const points=[],colors=[],lamps=[],blocks=[]
 function wire(x,y,z,a,b,d,sag,col=0x0a1626){
 const c=new T.Color(col)
 for(let j=0;j<12;j++)for(let t of [j/12,(j+1)/12]){
 points.push(x+(a-x)*t,y+(b-y)*t-sag*4*t*(1-t),z+(d-z)*t);colors.push(c.r,c.g,c.b)
 }
 }
 for(let i=-3;i<=2;i++)for(let j=-3;j<=2;j++){
 const cx=i*52+26,cz=j*52+26
 const block=group(scene);blocks.push(block)
 const B=batch(block)
 B.add(I,tiles,cx,.12,cz,37,.44,37)
 B.add(I,0x182136,cx,6,cz,32,12,32)
 for(let side=0;side<4;side++){
 const m=new T.Matrix4().makeRotationY(side*Math.PI/2).setPosition(cx,0,cz)
 const put=(...a)=>B.add(m,...a)
 const world=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(m)
 const ao=(x,z,w,h)=>put(contact,x,.354,z,w,h,1,-Math.PI/2,decal)
 ao(-7,17.9,1.53,1.19)
 for(let a of [-3.25,-1.25,6.75])ao(a,17.93,1.43,1.1)
 if((i+j+side)%2===0){
 const height=7.4+Math.sin(6*i+j+side)*1.18
 ao(16.69,16.92,2.88,2.8)
 put(0x755441,16.69,height*.5,16.92,.286,height,.286,0,ribs)
 put(0x472b23,16.69,.79,16.92,1.18,.96,1.18,0,ribs)
 put(0xba6439,16.69,1.2,16.92,1.28,.16,1.28,0,ribs)
 for(let n=0;n<10;n++)put(0x4f3e34,16.69,1.36+n*(height-1.38)/10,16.92,.31,.08,.31,0,ribs)
 put(foliage,16.69,height,16.92,3.48,3.21,3.44,0,palm)
 }
 const vendorX=side===1?-9.6:9.6
 const types=new Set()
 for(let k=0;k<4;k++){
 const x=-12+8*k,z=16.05+rand()*.38,h=11+rand()*4
 let type=Math.floor(rand()*12)
 while(types.has(type))type=(type+1)%12
 types.add(type)
 put(fac[type],x,h/2+.32,z-2,7.96,h,4)
 const trim=pick([0x53647b,0x58697a,0x67545e,0x617481])
 put(trim,x,h+.45,z-.95,8.2,.36,2.65)
 const shop=h*172/768+.32
 put(0x172036,x,shop,z+.43,8,.14,1.45,.14)
 const fabric=pick([0xc23929,0x0a777b,0x2c4669,0xc8661b])
 for(let a=0;a<10;a++)put(a%2&&type%2?0xffdfb0:fabric,x-3.6+a*.8,shop+.12,z+.51,.803,.086,1.43,.26)
 for(let a of [-1,1]){
 put(0x203447,x+a*3.64,shop*.49,z+.95,.076,shop,.076,0,ribs)
 put(0x38445b,x+a*3.65,shop*.5,z+.1,.35,shop,.43)
 }
 if(type===8||type===0||type===2){
 put(0x162339,x+3.1,shop+1.89,z+.73,.09,.1,1.51)
 put(signs[type===0?2:type===8?3:4],x+3.1,shop+1.49,z+1.26,.18,.79,1.69)
 }
 if(k===1||k===2){
 put(0x2a3542,x-2.68,1.35,z+.42,1.12,2,.21)
 put(print,x-2.68,1.38,z+.551,.95,1.58,.04)
 planter(put,x+2.75,.34,17.94,1.42)
 }
 if(k===1)planter(put,x+.75,.34,17.84,1.03)
 for(let a=0;a<8;a++)put(a%2&&type%2?0xffdfb0:fabric,x-3.5+a,shop-.12,z+1.1,.99,.24,.13)
 put(type%3?'#ffcd80':'#96fff7',x,shop-.21,z+.75,7.6,.051,.09)
 put(0x25334a,x-3.92,shop/2,z+.13,.2,shop,.29)
 for(let f=0;f<3;f++){
 let y=h*(.33+f*.224)+.35
 if(rand()<.79){
 put(trim,x,y,z+.36,7.92,.21,1.08)
 put(0x1b2a3e,x,y+.89,z+.88,7.9,.081,.08)
 put(0x25344c,x,y+.38,z+.86,7.9,.32,.065)
 for(let a=-3;a<=3;a++)put(0x192333,x+a*1.2,y+.5,z+.86,.044,.83,.054)
 if((type+f)%4===1)planter(put,x+2.62,y+.1,z+.7,1.14)
 if(rand()<.43)for(let a=0;a<3;a++)put(pick([0xe86332,0xeeb416,0x007f87,0x973467]),x+a-2,y+.58,z+.94,.72,.78,.05)
 }
 }
 if(rand()<.64){
 tank(put,x,h+.55,z-1.69)
 }
 for(let a=0;a<8;a++)put(a%2?0x1e283a:0xe9aa3d,x-3.5+a,.24,18.52,1,.25,.11)
 }
 const p=world(-7,0,17.9)
 for(const x of [-12,4]){
 const pos=world(x,2.46,17.64)
 lamps.push(glow(scene,...pos.toArray(),5,0xff842e,.52))
 }
 put(0x232737,-7,4.5,17.9,.25,9,.25,0,ribs)
 put(0x1c283d,-7,1,17.9,.4,1.4,.4,0,ribs)
 put(0x26384d,-7,5.46,18.83,.082,2.14,.082,1.07,ribs)
 for(let a=0;a<3;a++)put(0xe8a137,-7,.92+a*.28,17.9,.41,.12,.41,0,ribs)
 put(print,-7,2.29,18.06,.52,.79,.053)
 for(let l=0;l<2;l++)put(0x151d30,-7,8.6-l*.79,17.9,.16,.14,2.8)
 put(0x202c41,-7,6,19,.15,.11,2.56)
 put(0x202537,-7,5.99,20.28,.68,.19,1.17)
 put('#fff2bc',-7,5.87,20.28,.62,.09,1.11)
 const light=world(-7,5.74,20.28)
 const cone=new T.Sprite(haze)
 cone.position.copy(light);cone.position.y=2.921;cone.scale.set(5.23,5.64,1);scene.add(cone);lamps.push(cone)
 lamps.push(glow(scene,...light.toArray(),8.4,0xff8726,1.24))
 for(let a=0;a<4;a++){
 const start=world(-7,8.65-a%2*.8,17+a*.58),end=world(45,8.65-a%2*.8,17+a*.58)
 wire(...start.toArray(),...end.toArray(),1.3+a*.39)
 }
 if(side%2===1){
 wire(p.x,8,p.z,p.x+(side===1?16.2:-16.2),6.8,p.z+(side===1?6:-6),1.4)
 for(let a=0;a<27;a++){
 let t=a/27;put(a%3?'#ffce63':'#fff6b3',-7-t*6,7.947-1.2*t-5.6*t*(1-t),17.9+t*16.2,.112,.151,.112,0,bulb)
 }
 for(let a=0;a<14;a++){
 let t=a/14;put(pick([0xff7531,0x05b2b9,0xffc42c,0xed244d]),-7-t*6,7.76-1.2*t-5.6*t*(1-t),17.9+t*16.2,.042,.46,.46,.13)
 }
 }
 if((i+j+side)%2||side===3){
 cart(put,vendorX,side===3,signs)
 ao(vendorX,17.81,4.07,1.37)
 for(const s of [-1,1])ao(vendorX+s*.88,18.27,.78,.35)
 const light=world(vendorX+.48,2.13,18.29)
 lamps.push(glow(scene,...light.toArray(),2.78,0xff9436,.98))
 }
 }
 B.finish()
 block.position.set(cx,0,cz)
 for(const child of block.children){child.position.set(-cx,0,-cz);child.updateMatrix()}
 }
 for(let i=0;i<125;i++){
 const x=rand()*360-180,z=rand()*360-180,h=23+rand()*56
 if(Math.min(Math.abs(x-52*Math.round(x/52)),Math.abs(z-52*Math.round(z/52)))<15)continue
 all.add(I,0x273952,x,h*.5,z,13,h,13)
 for(let a=0;a<h/3;a++)all.add(I,a%5?'#264260':'#b28d61',x,a*3,z,13.2,.5,13.2)
 }
 // Reflective barricades close the avenues where the seawall starts.
 for(let side=0;side<4;side++)for(let i=-2;i<=2;i++){
 const m=new T.Matrix4().makeRotationY(side*Math.PI/2)
 for(let j=-7;j<8;j++){
 const x=i*52+j
 all.add(m,j%2?'#ffb112':0x152233,x,.83,112,1,.72,.37)
 if(j%3===0){
 all.add(m,0x242e41,x,.76,112,.19,1.52,.48)
 all.add(m,'#ff3115',x,1.59,112,.22,.19,.22)
 }
 }
 }
 all.finish()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 scene.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true})))
 if(mobile)for(const lamp of lamps){
  lamp.layers.set(1);lamp.updateMatrix();lamp.matrixAutoUpdate=false
 }
 return {lamps,blocks}
}
const cars=[]
export function car(scene,i){
 if(cars[i%4]){const copy=cars[i%4].clone();scene.add(copy);return copy}
 let p=group(scene)
 let color=[0x13a4bf,0xe53524,0xffbc13,0xdce2de][i%4]
 box(p,color,0,.64,0,1.82,.82,3.72,.18)
 box(p,0x13273c,0,1.18,-.15,1.62,.75,2.3,.26)
 box(p,0x0e1d2d,0,.54,1.855,1.37,.23,.061,.03)
 box(p,0xa1b1b8,0,.42,1.85,1.64,.047,.07,.02)
 box(p,0xffc33c,0,.62,1.903,.51,.13,.034)
 box(p,0x131f31,0,.45,-1.854,1.62,.18,.067)
 box(p,color,0,1.52,-.15,1.56,.12,2,.06)
 for(const s of [-1,1]){
 box(p,color,s*.8,1.23,0,.06,.62,.12)
 box(p,0x111827,s*.934,1.16,.79,.212,.129,.22,.06)
 for(const d of [-1,1]){
 tube(p,0x89979c,[s*.95,.32,d*1.17],[s*.969,.32,d*1.17],.188)
 tube(p,0x111825,[s*.71,.32,d*1.17],[s*.953,.32,d*1.17],.325)
 box(p,d>0?'!#fff5b0':'!#ff1310',s*.61,.79,d*1.86,.44,.19,.051)
 glow(p,s*.61,.79,d*1.96,1.8,d>0?0xffda7a:0xff2315)
 }
 }
 const shade=shadow(p,4,7)
 if(mobile)shade.layers.set(1)
 bake(p);cars[i%4]=p;return p
}
const canopy=parasolGeometry()
const people=[]
export function person(p,i){
 if(!people[i%4])people[i%4]=pedestrian(i)
 const figure=people[i%4].clone()
 p.add(figure)
 p.userData.arm=figure.getObjectByName('wave')
}
function pedestrian(i){
 const p=new T.Group()
 const color=[0xf33555,0xff9f06,0x11b7ce,0x7b51da][i%4]
 for(let x of [-.13,.13])tube(p,0x20253c,[x,0,0],[x,.8,0],.09)
 box(p,color,0,1.06,0,.54,.73,.38,.12)
 ball(p,0xae5836,0,1.55,0,.205,.255,.209)
 ball(p,0x20172a,0,1.69,-.04,.224,.15,.217)
 const arm=group(p,-.2,1.24,0)
 arm.name='wave'
 tube(arm,color,[0,0,0],[0,.6,0],.09)
 ball(arm,0xae5836,0,.694,0,.088,.123,.085)
 tube(p,color,[.2,1.24,0],[.38,.97,.28],.088)
 tube(p,0x142238,[.38,.96,.28],[.38,2.17,.28],.024)
 const cap=mesh(p,canopy,color,.38,2.12,.28)
 cap.scale.set(1.56,.73,1.56)
 ball(p,0xc8ab55,.38,2.51,.28,.049)
 for(let a=0;a<6;a++){
 const t=a*Math.PI/3
 ball(p,0xffd9a1,.38+.77*Math.cos(t),2.055,.28+.77*Math.sin(t),.027)
 }
 bake(p)
 return p
}
