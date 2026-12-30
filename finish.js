import * as T from './vendor/three.module.js'
import {texture,box,mesh,tube,ball,glow} from './art.js'

// An inexpensive distant reflection probe painted in equirectangular space.
// Sharp shop strips read in the chrome, softer blue gradients in the paint.
export function finishes(){
 const env=texture(512,256,c=>{
 const g=c.createLinearGradient(0,0,0,256)
 for(const [y,col] of [[0,'#8dc4fe'],[.34,'#5994c9'],[.45,'#f3fcff'],[.49,'#1a3353'],[.54,'#061025'],[.66,'#415779'],[1,'#080b1a']])g.addColorStop(y,col)
 c.fillStyle=g;c.fillRect(0,0,512,256)
 for(let a=0;a<20;a++){
 const x=a*26
 c.fillStyle='#132238';c.fillRect(x,85+23*Math.sin(a*3.9),21,47)
 c.fillStyle=a%2?'#ffc573':'#a7ebff';c.fillRect(x,119,17,7)
 }
 for(const x of [14,167,303,442]){c.fillStyle='#fff';c.fillRect(x,19,18,99)}
 })
 env.mapping=T.EquirectangularReflectionMapping
 const grain=texture(256,256,c=>{
 const pix=c.createImageData(256,256)
 for(let i=0;i<pix.data.length;i+=4){
 pix.data[i]=128+Math.random()*26-13;pix.data[i+1]=128+Math.random()*26-13
 pix.data[i+2]=pix.data[i+3]=255
 }
 c.putImageData(pix,0,0)
 })
 grain.colorSpace=T.NoColorSpace
 const surface=(color,metalness,roughness,strength=0)=>new T.MeshStandardMaterial({
 color,metalness,roughness,envMap:env,envMapIntensity:1.36,normalMap:strength?grain:null,
 normalScale:new T.Vector2(strength,strength)})
 return {chrome:surface(0xd9e5f1,.92,.154),paint:surface(0xffae02,.21,.238,.075),vinyl:surface(0x151a26,.24,.47,.69),lacquer:surface(0x101824,.53,.25,.11),rubber:surface(0x0a0c12,.04,.78,.6)}
}

function fender(p,x,z,width,mat){
 const shape=new T.Shape()
 shape.absarc(0,0,.401,.26,Math.PI-.26,false)
 shape.absarc(0,0,.357,Math.PI-.26,.26,true);shape.closePath()
 const geo=new T.ExtrudeGeometry(shape,{depth:width,curveSegments:14,bevelThickness:.012,bevelSize:.012,bevelSegments:2})
 mesh(p,geo,mat,x-width/2,.317,z).rotation.y=Math.PI/2
}
function scrollwork(){
 return new T.MeshBasicMaterial({map:texture(768,128,c=>{
 c.fillStyle='#101927';c.fillRect(0,0,768,128)
 for(const sign of [-1,1]){
 c.save();c.translate(384,64);c.scale(sign,1)
 for(let a=0;a<3;a++){
 c.strokeStyle=['#ffb024','#f34834','#25cab1'][a];c.lineWidth=6
 c.beginPath();c.moveTo(15,40);c.bezierCurveTo(130,-130+a*51,224,130-a*51,367,-37+a*24);c.stroke()
 }
 for(let j=0;j<14;j++){
 c.fillStyle='#ffdf7e';c.beginPath();c.arc(17+j*26,-51,3,0,Math.PI*2);c.fill()
 }
 c.restore()
 }
 c.translate(384,64)
 for(let j=0;j<12;j++){c.rotate(Math.PI/6);c.fillStyle='#ff8f1b';c.beginPath();c.ellipse(0,29,6,17,0,0,6.29);c.fill()}
 c.fillStyle='#ec3640';c.beginPath();c.arc(0,0,21,0,Math.PI*2);c.fill()
 })})
}
export function coachwork(p,{chrome,paint,vinyl,rubber,lacquer},wheels){
 const b=(...args)=>box(p,...args)
 const torus=(x,y,z,r,t,col,rot=0)=>{
 const ring=mesh(p,new T.TorusGeometry(r,t,8,32),col,x,y,z);ring.rotation.y=rot
 }
 fender(p,0,1.12,.328,paint)
 for(const s of [-1,1]){
 fender(p,s*.82,-.87,.299,paint)
 tube(p,chrome,[s*.147,.32,1.12],[s*.147,.69,1.035],.023)
 b(vinyl,s*.812,1.36,-1.024,.128,.956,.574,.064)
 for(let j=0;j<3;j++)b(chrome,s*.885,1.015+j*.052,-1.02,.019,.013,.52)
 b(lacquer,s*.749,.29,-1.27,.3,.336,.07,.03)
 b(paint,s*.749,.162,-1.306,.266,.022,.012)
 b(chrome,s*.88,.614,.324,.043,.045,.245,.02)
 b(lacquer,s*.64,1.119,1.226,.23,.113,.043,.018)
 for(let j=0;j<4;j++)b('!#ffb735',s*.615+(j-1.5)*.042,1.124,1.262,.009,.059,.007)
 torus(s*.54,.827,1.302,.122,.022,chrome)
 torus(s*.54,.827,1.324,.103,.006,'!#ffdf8c')
 glow(p,s*.54,.827,1.377,.577,0xffe3a2,.92)
 b(chrome,s*.713,.45,1.144,.074,.225,.113,.03)
 b(chrome,s*.727,1.527,-1.371,.019,.511,.041,.009)
 for(let k=0;k<4;k++)ball(p,chrome,s*.723,1.253+.155*k,-1.401,.013)
 for(let k=0;k<6;k++)b(chrome,s*.877,1.865,-1.142+.347*k,.016,.041,.086,.008)
 }
 for(const [i,wheel] of wheels.entries()){
 const s=i===2?-1:1
 for(const [x,r,t,c] of [[0,.231,.092,rubber],[.124*s,.17,.012,chrome]])
  mesh(wheel,new T.TorusGeometry(r,t,8,32),c,x,0,0).rotation.y=Math.PI/2
 for(let j=0;j<6;j++){
 const t=j*Math.PI/3
 ball(wheel,chrome,s*.142,Math.sin(t)*.108,.108*Math.cos(t),.017)
 }
 bake(wheel)
 }
 // Piped waterproof top with cross bows and a stitched rear valance.
 for(const z of [-1.17,-.54,.11,.726]){
 b(vinyl,0,2.179,z,1.556,.041,.042,.019)
 }
 b(lacquer,0,2.203,.73,.61,.06,.238,.028)
 b(scrollwork(),0,1.162,-1.395,1.337,.173,.009).rotation.y=Math.PI
 b(chrome,0,1.79,-1.404,1.38,.021,.043,.008)
 for(let i=0;i<12;i++)ball(p,chrome,(i-5.5)*.106,1.795,-1.434,.01)
 b(lacquer,0,.994,1.238,.181,.124,.048,.021)
 torus(0,.992,1.268,.051,.008,chrome)
 b('!#ffb822',0,.998,1.275,.062,.062,.013).rotation.z=.785
 for(const s of [-1,1]){
 for(let j=0;j<3;j++)b(chrome,s*(.162+.01*j),1.024-.032*j,1.237,.107+j*.013,.01,.012)
 }
}

// Bake static submeshes per finish into a single draw per material.
// Keep sprites and passenger groups separate so their visibility can change.
export function bake(p){
 const batches=new Map()
 for(const obj of p.children){
 if(!obj.isMesh||obj.material.transparent)continue
 if(!batches.has(obj.material))batches.set(obj.material,[])
 batches.get(obj.material).push(obj)
 }
 for(const [material,objects] of batches){
 if(objects.length<2)continue
 const positions=[],normals=[],uv=[],index=[]
 for(const obj of objects){
 obj.updateMatrix()
 const geo=obj.geometry.clone().applyMatrix4(obj.matrix)
 const base=positions.length/3
 for(let i=0;i<(geo.index?.count??geo.attributes.position.count);i++)index.push(base+(geo.index?geo.index.getX(i):i))
 positions.push(...geo.attributes.position.array)
 normals.push(...geo.attributes.normal.array)
 uv.push(...geo.attributes.uv.array)
 p.remove(obj)
 }
 const result=new T.BufferGeometry()
 result.setIndex(index)
 for(const [key,data,n] of [['position',positions,3],['normal',normals,3],['uv',uv,2]])result.setAttribute(key,new T.Float32BufferAttribute(data,n))
 mesh(p,result,material,0,0,0)
 }
}
