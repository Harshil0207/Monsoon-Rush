import * as T from './vendor/three.module.js'
import {create,step,dispose,street,distance,navigate,goal} from './game.js'
import {surface,grade} from './road.js'
import {auto,group,mesh,texture,glow} from './art.js'
import {city,person,car} from './city.js'
import {weather} from './weather.js'
import {engine,effect,enable} from './audio.js'
import {mobile,governor,pixelRatio} from './quality.js'
import {bindPad,controls} from './pad.js'
const $=s=>document.querySelector(s)
const paths={
 left:'M15 5L8 12 15 19',right:'M9 5L16 12 9 19',
 skid:'M5 20Q12 18 6 14T9 7M14 20Q21 18 15 14T18 7M4 8L6 4 10 6M13 8L15 4 19 6',
 bolt:'M14 2L4 14H11L10 22 20 10H13Z',
 brake:'M6 5H18Q21 5 21 8V16Q21 19 18 19H6Q3 19 3 16V8Q3 5 6 5ZM8 10V14M12 10V14M16 10V14',
 gas:'M5 16L12 9 19 16M5 10L12 3 19 10M6 21H18',
 pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10 M15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10',
 play:'M5 3L21 12 5 21Z',pause:'M7 4h3v16H7zM15 4h3v16h-3z',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 expand:'M4 9V4H9M15 4H20V9M4 15V20H9M15 20H20V15',
 cup:'M6 3H18V9A6 6 0 0 1 6 9ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 15V21M7 21H17',
 arrow:'M12 2L21 21 12 17 3 21Z',user:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21V19A8 6 0 0 1 20 19V21Z',
 sound:'M3 9H7L12 5V19L7 15H3ZM16 9Q19 12 16 15M19 5Q26 12 19 19',
 mute:'M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15'
}
function icon(id){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','user','arrow','pause'].includes(id)?'currentColor':'none')+'" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[id]+'"/></svg>'}
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon))
let sound=true,best=0
try{best=Number(localStorage.rushBest)||0;sound=localStorage.rushSound!=='off'}catch{}
const pad=n=>String(n).padStart(6,'0')
$('#best').textContent=pad(best)
function soundIcon(){$('#sound').innerHTML='<i>'+icon(sound?'sound':'mute')+'</i>'}
soundIcon()
$('#sound').onclick=()=>{sound=!sound;enable(sound);soundIcon();try{localStorage.rushSound=sound?'on':'off'}catch{}}
if(!document.fullscreenEnabled)$('#expand').style.display='none'
$('#expand').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
const renderer=new T.WebGLRenderer({antialias:!mobile,stencil:false,powerPreference:'high-performance'})
renderer.debug.onShaderError=(gl,program,vs,fs)=>{
 const info=[gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs),gl.getProgramInfoLog(program)].join(' ')
 console.error(info)
 if(location.hostname==='127.0.0.1'){
 const notice=document.createElement('pre');notice.textContent=info
 notice.style.cssText='position:fixed;top:20%;background:#310;z-index:100;white-space:pre-wrap'
 document.body.append(notice)
 }
}
renderer.domElement.tabIndex=-1;document.body.append(renderer.domElement)
const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.075,120)
scene.background=new T.Color(0x89bde1);scene.fog=new T.FogExp2(0x42698e,.028)
const sun=new T.DirectionalLight(0xffe7c4,2.37)
sun.position.set(6,8,5)
scene.add(sun,new T.HemisphereLight(0xafcfff,0x697396,1.47))
const rim=new T.DirectionalLight(0x64bbff,2.35);rim.position.set(-4,4,-7);scene.add(rim)
const {lamps,blocks}=city(scene),{p:driver,chassis,wheels,seats,wiper}=auto(scene)
const touch={},pressed=new Set()
let state=create(),mode='home',keys={},clock=0,notice=0,autoGas=false
const cars=state.traffic.map((_,i)=>car(scene,i))
cam.layers.enable(1)
// Specular pool on passing vehicles from the closest overhead fixture.
const lampFill=new T.PointLight(0xffa346,0,11,1.7)
scene.add(lampFill)
const draw=weather(scene,renderer,cam)
function badge(safe){
 return new T.SpriteMaterial({map:texture(128,128,c=>{
 c.fillStyle=safe?'#50ffe0':'#ffce18'
 c.beginPath();c.arc(64,53,49,0,Math.PI*2);c.fill()
 c.beginPath();c.moveTo(45,95);c.lineTo(64,121);c.lineTo(83,95);c.fill()
 c.fillStyle='#0e2337'
 if(safe){c.fillRect(54,22,20,61);c.fillRect(34,42,60,20)}
 else{c.beginPath();c.arc(64,39,14,0,Math.PI*2);c.fill();c.beginPath();c.arc(64,78,24,Math.PI,0);c.fill()}
 }),transparent:true,depthWrite:false})
}
const badges=[badge(false),badge(true)]
const ringShapes=[2.65,6.38].map(radius=>({
 ring:new T.RingGeometry(radius-.14,radius,48),
 wall:new T.CylinderGeometry(radius,radius,.47,48,1,true)
}))
const markers=[...state.riders,...state.shelters].map((r,i)=>{
 const p=group(scene,r.x,0,r.z),s=new T.Sprite(badges[+!!r.safe]);p.add(s)
 const shapes=ringShapes[+!!r.safe],color=r.safe?0x47ffdc:0xffc819
 const ring=mesh(p,shapes.ring,new T.MeshBasicMaterial({color,side:T.DoubleSide}),0,.02,0)
 ring.rotation.x=-Math.PI/2
 mesh(p,shapes.wall,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity:.18,depthWrite:false}),0,.24,0)
 if(!r.safe)person(p,i)
 else glow(p,0,.21,0,7,color,.36)
 if(mobile)p.traverse(obj=>obj.layers.set(1))
 return {p,s,i}
})
const adaptive=governor()
let needsRender=true,quality=adaptive.profile,width,height,pendingResize=0
function resize(){
 const w=innerWidth,h=innerHeight
 if(!w||!h)return
 width=w;height=h;needsRender=true
 renderer.setDrawingBufferSize(width,height,pixelRatio(quality,width,height,devicePixelRatio||1))
 cam.aspect=width/height;cam.updateProjectionMatrix()
}
function requestResize(){
 if(!pendingResize)pendingResize=requestAnimationFrame(()=>{
  pendingResize=0
  if(width!==innerWidth||height!==innerHeight){resize();adaptive.reset()}
 })
}
resize()
window.addEventListener('resize',requestResize)
window.visualViewport?.addEventListener('resize',requestResize)
window.addEventListener('orientationchange',()=>{clear();requestResize()})
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(mode==='run')pause()})
renderer.domElement.addEventListener('webglcontextrestored',()=>{resize();adaptive.reset()})
function clear(){resetPad();pressed.clear();keys={};document.querySelectorAll('.held').forEach(el=>el.classList.remove('held'))}
function change(m){if(m==="home")dispose(state);clear();if(m==="run")renderer.domElement.focus({preventScroll:true});mode=m;document.body.dataset.mode=m;engine(null);prev=performance.now();adaptive.reset();lastHud=-1}
function panel(m,title,tag,description,next,fn){
 change(m);$('h1').textContent=title;$('#kicker').textContent=tag;$('#details').innerHTML=description
 $('#continue').textContent=next;$('#continue').onclick=fn
}
function start(tutorial=false){
 dispose(state);state=create();change('run');enable(sound);follow=0
 if(tutorial)message('Drive into a yellow ring',5)
 else message('Rescue 10 people in 90 seconds',2.6)
}
$('#play').onclick=()=>start()
$('#home').onclick=()=>change('home')
function instructions(){
 panel('help','Drive the auto','TRAINING   /   01',(mobile?'Steer with your left thumb and slide up to drift. Hold gas with your right, slide up to boost or left to brake.':'Use WASD or arrows. Hold Space to drift or Shift to boost. Esc pauses and R restarts.')+' Release boost to recharge.<br><label><input type="checkbox" id="gas" '+(autoGas?'checked':'')+'> Auto-accelerate</label>','Next',()=>{
 autoGas=$('#gas').checked
 panel('help','Race the flood','TRAINING   /   02','Drive through yellow rings to pick up riders. Follow the arrow to a turquoise shelter. Carry up to 3 for a bigger multiplier and heavier steering.<br><br>Deliver ten before the 90-second flood. Keep driving for a high score.','Start rescue',()=>start(true))
 })
}
$('#how').onclick=instructions
function pause(){
 if(mode==='run')panel('paused','Paused','MONSOON RUSH','Bring '+Math.max(0,goal-state.saved)+' more to safety to reach the goal.','Resume',()=>change('run'))
 else if(mode==='paused')change('run')
}
$('#pause').onclick=pause
$('#retry').onclick=()=>start()
function end(){
 const g=state
 best=Math.max(best,g.score);$('#best').textContent=pad(best)
 try{localStorage.rushBest=best}catch{}
 panel('end',g.done==='win'?'City hero!':'Flooded out','TIME UP  /  '+g.saved+' RESCUED  /  GOAL '+goal,'Score &nbsp; <b>'+pad(g.score)+'</b><br>Personal best &nbsp; <b>'+pad(best)+'</b>','Play again',()=>start())
}
const codes={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Space:'drift',ShiftLeft:'boost',ShiftRight:'boost',Shift:'boost'}
function keyboardCode(e){
 if(e.code&&e.code!=='Unidentified')return e.code
 return e.key===' '?'Space':e.key.length===1?'Key'+e.key.toUpperCase():e.key
}
window.addEventListener('keydown',e=>{
 const code=keyboardCode(e)
 if(code==='Escape'&&!e.repeat)pause()
 if(code==='KeyR'&&!e.repeat)start()
 if(mode==='run'&&codes[code]){pressed.add(code);keys[codes[code]]=true;e.preventDefault()}
})
window.addEventListener('keyup',e=>{
 const code=keyboardCode(e)
 pressed.delete(code)
 if(codes[code])keys[codes[code]]=Array.from(pressed).some(c=>codes[c]===codes[code])
})
window.onblur=()=>{if(mode==='run')pause()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()})
const resetPad=bindPad(document.querySelectorAll('[data-key]'),(key,value)=>touch[key]=value)
function message(text,d=1.6){$('#toast').textContent=text;notice=clock+d}
function emit(type,n){
 if(type==='recover'){message('Back on the road');follow=state.yaw;return}
 effect(type)
 message({near:'Near miss  +50',crash:'Impact!',safe:'Delivered  +'+n,pickup:state.count===3?'Full! Follow the turquoise arrow':'Rider aboard • Head to a shelter'}[type])
}
let lastCount=-1,lastHud=-1
function hud(){
 if(clock-lastHud<(mobile?.05:.025))return
 lastHud=clock
 $('#hud').style.setProperty('--energy',state.boost.toFixed(3))
 $('#hud').classList.toggle('boosting',state.boosting)
 $('#hud').classList.toggle('exhausted',state.exhausted)
 const g=state,t=Math.ceil(g.time),f=1-g.time/90
 $('#score').textContent=pad(g.score);$('#rescues').textContent=g.saved+' / 10 SAFE'
 $('#time').textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')
 $('#time').style.color=t<16?'#ff6857':'white'
 $('#level').textContent='FLOOD '+Math.floor(f*100)+'%'
 $('#flood div').style.width=f*100+'%'
 $('#speed').textContent=Math.round(Math.abs(g.v)*3.6)
 if(lastCount!==g.count){
 lastCount=g.count
 $('#seats').innerHTML=[0,1,2].map(i=>'<i style="opacity:'+(i<g.count?1:.29)+'">'+icon('user')+'</i>').join('')
 $('#load').textContent=g.count+' / 3   •   ×'+(g.count||1)
 }
 if(clock>notice)$('#toast').textContent=''
 const nav=navigate(g)
 if(nav.target){
 $('#guide').style.color=g.count?'var(--aqua)':'var(--gold)'
 $('#guide i').style.transform='rotate('+nav.angle+'rad)'
 $('#guide span').textContent=(g.count?'SHELTER ':'PICKUP ')+Math.ceil(distance(g,nav.target))+' m'
 }
}
let ready=false,follow=0,prev=performance.now(),flash=0,storm=8
function frame(now){
 const interval=now-prev
 if(document.hidden||mobile&&ready&&!needsRender&&interval<(mode==='home'||mode==='help'?31:12)){
  if(document.hidden)prev=now
  requestAnimationFrame(frame);return
 }
 const seconds=Math.max(0,Math.min(1,interval/1000)),dt=Math.min(.06,seconds);prev=now
 const home=mode==='home'||mode==='help',g=state
 if(!home&&mode!=='run'&&!needsRender){requestAnimationFrame(frame);return}
 needsRender=false;clock+=dt
 if(mode==='run'){
 const k=controls(keys,touch,autoGas)
 // Bound catch-up after a long GPU stall while keeping the round on the clock.
 if(seconds>.16)g.time=Math.max(0,g.time-(seconds-.16))
 step(g,k,Math.min(.16,seconds),emit)
 engine(g.v);hud()
 if(g.done)end()
 }
 const depth=home?.017:1-g.time/90
 const portrait=width<=height
 if(home){
 driver.position.set(0,0,76);driver.rotation.set(0,-.58+.045*Math.sin(clock*.43),0)
 cam.fov=portrait?49:44
 const dist=portrait?Math.max(7.35,4.57/cam.aspect):Math.max(5.63,8/cam.aspect)
 cam.position.set(0,1.13+.07*Math.sin(clock*.68),76+dist)
 cam.lookAt(portrait?0:-.230*dist*cam.aspect*2*.404,portrait?1.05+dist*.072:1.14,76)
 }else{
 driver.position.set(g.x,0,g.z);driver.rotation.set(0,Math.PI-g.yaw,0)
 follow+=(g.yaw-follow)*Math.min(1,dt*8)
 const x=Math.sin(follow),z=-Math.cos(follow)
 let d=6.35
 while(d>1.5&&!street(g.x-x*d,g.z-z*d,7.78))d-=.2
 cam.fov=(portrait?73:59)+Math.abs(g.v)*.37
 cam.position.set(g.x-x*d,3.66+(6.35-d)*.42+g.ground,g.z-z*d)
 cam.lookAt(g.x+x*(d*.58),(portrait?.58:.92)+g.ground+.9*grade(g.x,g.z,follow),g.z+z*(d*.58))
 }
 cam.updateProjectionMatrix()
 chassis.position.y=home?0:g.heave
 chassis.rotation.set(home?0:g.pitch,0,home?0:g.roll)
 wheels.forEach((wheel,i)=>{
  wheel.position.y=.32+(home?0:g.springs[i].height)
  wheel.rotation.set(home?0:g.spin,home||i!==0?0:-g.steer,0,'YXZ')
 })
 wiper.rotation.z=1.185*Math.cos(clock*3.06)
 seats.forEach((p,i)=>p.visible=!home&&i<g.count)
 blocks.forEach(b=>{
 const range=distance(b.position,cam.position)
 b.visible=range<quality.range
 if(b.visible)for(const piece of b.children)if(piece.userData.detail)piece.visible=range<quality.detail
 })
 let nearest=116
 for(const lamp of lamps){
 lamp.visible=lamp.position.distanceToSquared(cam.position)<quality.lights**2
 if(!lamp.visible||lamp.position.y<5)continue
 const range=lamp.position.distanceToSquared(driver.position)
 if(range<nearest){nearest=range;lampFill.position.copy(lamp.position)}
 }
 lampFill.intensity=(116-nearest)*.48
 markers.forEach(({p,s,i})=>{
 let r=g.riders[i]||g.shelters[i-g.riders.length],d=distance(g,r)
 p.visible=!home&&d<Math.min(54,quality.range*.73)&&!(r.cool>0)
 if(!p.visible)return
 if(p.userData.arm)p.userData.arm.rotation.z=.43+.26*Math.sin(4.2*clock+i)
 p.position.y=Math.max(depth*.44,surface(p.position.x,p.position.z));s.position.y=3.32+.16*Math.sin(clock*3+i)
 s.scale.setScalar(Math.max(1.22,d*.087))
 })
 cars.forEach((p,i)=>{
 let c=g.traffic[i]
 p.visible=home?i<3:distance(c,g)<65
 if(home){
 p.rotation.x=0;p.position.set(i===0?-4:4,0,i===0?61:35+(clock*(i===1?5:8))%30);p.rotation.y=i===0?Math.PI:0
 }else{
 const yaw=c.across?Math.PI/2*c.dir:c.dir===1?0:Math.PI
 p.position.set(c.x,Math.max(surface(c.x,c.z),depth*.11),c.z)
 p.rotation.set(-Math.atan(grade(c.x,c.z,Math.PI-yaw)),yaw,0,'YXZ')
 }
 })
 flash=Math.max(0,flash-dt*4)
 if(clock>storm){storm=clock+9+Math.random()*12;flash=1;effect('thunder')}
 sun.intensity=1.98+flash*4
 scene.background.setRGB(.099+flash*.6,.208+flash*.44,.356+flash*.25)
 scene.fog.color.setRGB(.049+flash*.19,.133+flash*.25,.253+flash*.26)
 renderer.info.reset()
 draw(clock,dt,driver,depth,home?0:g.v,flash,quality)

 if(mode==='run'&&measures.length<150){
   measures.push([seconds*1000,renderer.info.render.calls,renderer.info.render.triangles,renderer.info.memory.textures])
   if(measures.length===150){
    const sample=measures.slice(30)
    const sorted=sample.map(row=>row[0]).sort((a,b)=>a-b)
    const mean=i=>Math.round(sample.reduce((s,row)=>s+row[i],0)/sample.length)
    const report='median '+sorted[60].toFixed(1)+'ms • p90 '+sorted[108].toFixed(1)+'ms • calls '+mean(1)+' • triangles '+mean(2)+' • textures '+mean(3)+' • '+renderer.domElement.width+'×'+renderer.domElement.height
    parent.postMessage({report},location.origin)
   }
 }
 if(!ready){
  ready=true
  $('#play span').textContent='PLAY'
  $('#play').disabled=$('#how').disabled=false
 }
 if(mode==='run'&&adaptive.sample(interval)){quality=adaptive.profile;resize()}
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

renderer.info.autoReset=false
const measures=[]
sound=false
