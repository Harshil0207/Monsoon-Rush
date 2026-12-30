import R from './vendor/rapier.js'
import {lane,street,grid,limit,road,surface,grade,distance} from './road.js'
await R.init()

// Metres, kilograms, seconds. Rapier handles horizontal impulses and CCD.
// Three independent suspension contacts constrain the sprung body to the
// street profile, avoiding solver rollovers from arcade cornering forces.
const sims=new WeakMap()
export const tick=1/120
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b))
const ease=(a,b,hz,dt)=>a+(b-a)*(-Math.expm1(-hz*dt))
const approach=(v,t,max)=>v+clamp(t-v,-max,max)
const vec=(x,z)=>({x,y:0,z})
const radius=.94, curb=road+radius-.025
const kg=365, passenger=64
export const hubs=[[0,1.12],[.8,-.87],[-.8,-.87]]
export function handling(){
 return {throttle:0,slip:0,slide:0,spin:0,steer:0,blocked:0,roll:0,pitch:0,heave:0,
  ground:0,water:0,grip:1,driveAx:0,lateral:0,contact:0,
  springs:hubs.map(()=>({offset:0,rate:0,height:0,travel:0})),settled:false}
}
function build(g){
 const world=new R.World(vec(0,0))
 world.timestep=tick
 const wall=(x,z,w,l)=>world.createCollider(R.ColliderDesc.cuboid(w,2,l)
  .setTranslation(x,0,z).setFriction(.03).setCollisionGroups(0x40001))
 for(let x=-limit;x<limit;x+=grid)for(let z=-limit;z<limit;z+=grid)
  wall(x+grid/2,z+grid/2,grid/2-curb,grid/2-curb)
 for(const sign of [-1,1]){
  wall(sign*(limit+curb+1),0,1,120)
  wall(0,sign*(limit+curb+1),120,1)
 }
 const dynamic=(x,z)=>world.createRigidBody(R.RigidBodyDesc.dynamic()
  .setTranslation(x,0,z).enabledTranslations(true,false,true).lockRotations().setCcdEnabled(true))
 const body=dynamic(g.x,g.z)
 const hull=world.createCollider(R.ColliderDesc.ball(radius).setMass(kg)
  .setFriction(.04).setRestitution(.045).setCollisionGroups(0x10006),body)
 const traffic=g.traffic.map(c=>{
  const car=dynamic(c.x,c.z)
  car.setLinvel(c.across?vec(c.dir*c.speed,0):vec(0,c.dir*c.speed),true)
  const shape=R.ColliderDesc.roundCuboid(c.across?1.39:.65,.54,c.across?.65:1.39,.22)
  world.createCollider(shape.setMass(840).setFriction(.07).setCollisionGroups(0x20001),car)
  return {car,c,axis:c.across?'x':'z',lane:c.across?c.z:c.x}
 })
 const sim={world,body,hull,traffic,load:0}
 sims.set(g,sim)
 return sim
}
export function dispose(g){
 const sim=sims.get(g)
 if(sim){sim.world.free();sims.delete(g)}
}
function moveTraffic(sim,flood,dt,g){
 for(const entry of sim.traffic){
  const {c,car,lane,axis}=entry
  if(c[axis]*c.dir>111){
   c[axis]=-110*c.dir
   c.close=c.bump=false
   car.setTranslation(vec(c.x,c.z),true)
  }
  const speed=c.dir*(c.speed+5*flood)
  // Cars only collide with the player. Integrate distant cruising cars
  // analytically, and re-enable the solver well before a possible contact.
  const far=Math.abs(c.x-g.x)>24||Math.abs(c.z-g.z)>24
  if(far&&Math.abs(c[c.across?'z':'x']-lane)<.025){
   if(!entry.asleep){car.setEnabled(false);entry.asleep=true}
   c[axis]+=speed*dt
   continue
  }
  if(entry.asleep){
   car.setTranslation(vec(c.x,c.z),true)
   car.setLinvel(c.across?vec(speed,0):vec(0,speed),true)
   car.setEnabled(true);entry.asleep=false
  }
  const v=car.linvel()
  const motor=approach(v[axis],speed,dt*5.8)
  const side=c.across?'z':'x'
  const correction=approach(v[side],clamp((lane-c[side])*3,-3,3),dt*9)
  car.setLinvel(c.across?vec(motor,correction):vec(correction,motor),true)
 }
}
function suspension(g,dt,ax,lat){
 const sn=Math.sin(g.yaw),cs=Math.cos(g.yaw)
 const s=g.springs
 g.ground=surface(g.x,g.z)
 g.water=clamp((.44*(1-g.time/90)-g.ground)/.44,0,1)
 const load=g.count
 const bar=(s[1].offset-s[2].offset)*.32+(s[1].rate-s[2].rate)*.011
 // Positive offset means extension. Subtract the static sag of the payload.
 for(let i=0;i<3;i++){
  const [x,z]=hubs[i],w=s[i]
  const h=surface(g.x+sn*z-cs*x,g.z-cs*z-sn*x)
  const dh=g.settled?(h-w.height)/dt:0
  w.height=h
  const front=i===0
  const sag=load*(front?.006:.014)
  const pitch=ax*(front?.0036:-.0028)
  const target=clamp(pitch-sag-x*lat*.0033-Math.sign(x)*bar,-.108,.086)
  const hz=(front?19:17)/Math.sqrt(1+load*(front?.09:.16))
  // Critical-ish damping, with a stiffer bump stop than rebound.
  const damper=1.52*hz
  const accel=hz*hz*(target-w.offset)-damper*(w.rate-dh)
  w.rate=clamp(w.rate+accel*dt,-5,5)
  w.offset=clamp(w.offset+(w.rate-dh)*dt,-.115,.105)
  w.travel=-w.offset
 }
 g.settled=true
 const front=s[0].height+s[0].offset
 const left=s[1].height+s[1].offset,right=s[2].height+s[2].offset
 const rear=(left+right)*.5
 g.pitch=clamp(Math.atan2(rear-front,1.99),-.27,.27)
 g.roll=clamp(Math.atan2(left-right,1.6),-.245,.245)
 g.heave=rear+(front-rear)*.87/1.99
}
function recover(g,sim,input){
 // Re-enter the nearest street facing its open end. Retain riders and clock.
 const vertical=Math.abs(g.x-lane(g.x))<Math.abs(g.z-lane(g.z))
 const align=vertical?'x':'z',along=vertical?'z':'x'
 g[align]=clamp(lane(g[align]),-limit,limit)
 g[along]=clamp(g[along],-limit,limit)
 const sign=g[along]>0?-1:1
 // Look ahead along each candidate lane, including oncoming vehicles.
 const center=g[align]
 let best=-Infinity
 for(const side of [0,-3.65,3.65]){
  let space=14
  for(const c of g.traffic){
   const lateral=Math.abs(center+side-c[align])
   const ahead=(c[along]-g[along])*sign
   if(ahead>=-4&&ahead<=14)
    space=Math.min(space,Math.hypot(lateral,Math.min(0,ahead)))
  }
  if(space>best){best=space;g[align]=center+side}
 }
 const heading=(vertical?(sign<0?0:Math.PI):sign*Math.PI*.5)+(input<0?Math.PI:0)
 g.yaw+=Math.atan2(Math.sin(heading-g.yaw),Math.cos(heading-g.yaw))
 Object.assign(g,handling(),{v:0,vx:0,vz:0,turn:0})
 sim.body.setTranslation(vec(g.x,g.z),true)
 sim.body.setLinvel(vec(0,0),true)
}
export function advance(g,k,dt,emit){
 const sim=sims.get(g)||build(g)
 const {world,body,hull}=sim
 if(sim.load!==g.count){
  sim.load=g.count
  hull.setMass(kg+passenger*g.count)
  body.recomputeMassPropertiesFromColliders()
 }
 const load=body.mass()/kg
 const flood=1-g.time/90
 const wet=clamp(flood-surface(g.x,g.z)/.44,0,1)
 // Boost also holds the accelerator, so it needs only one pedal thumb.
 const request=k.boost&&!k.down
 g.boosting=!!request&&!g.exhausted&&g.v>=0
 if(g.boosting){
  g.boost=Math.max(0,g.boost-dt/2.4)
  if(g.boost<1e-6){g.boost=0;g.exhausted=true}
 }else if(!request){
  g.boost=Math.min(1,g.boost+dt/6)
  if(g.boost>=.25)g.exhausted=false
 }
 const input=k.down?-1:+!!(k.up||request), steer=+!!k.right-+!!k.left
 const v0=g.v,speed=Math.abs(v0)
 const braking=input*v0<-.02
 const slide=!!k.drift&&v0>4
 g.throttle=ease(g.throttle,input,braking?30:13,dt)
 g.turn=ease(g.turn,steer,(steer?11:18)/Math.sqrt(load),dt)
 g.slide=ease(g.slide,slide?clamp((v0-4)/4,0,1):0,slide?10:7,dt)
 const slope=grade(g.x,g.z,g.yaw)
 // Rolling and hydrodynamic drag oppose the direction of travel.
 const resistance=(input?.72:4.45)+(.008+.017*wet)*speed*speed
 const motor=braking?input*23/Math.sqrt(load):input?g.throttle*(g.boosting?23.5:14.1)/load:0
 const turnLoss=Math.abs(g.turn)*speed*(.119+.22*g.slide)
 let speedNext=approach(v0+(motor-9.81*slope)*dt,0,(resistance+turnLoss)*dt)
 if(braking&&v0*speedNext<0){speedNext=0;g.throttle=0}
 const vmax=(g.boosting?28:22)-.32*g.count-wet*4.4
 // Taper the last 1.5 m/s and bleed off overspeed after a pickup.
 if(speedNext>v0&&v0>vmax-1.5)speedNext=v0+(speedNext-v0)*clamp((vmax-v0)/1.5,0,1)
 g.v=clamp(speedNext,-8.6+wet,Math.max(vmax,v0-8*dt))
 const steering=g.turn/(1+.075*g.count)
 // Allow a powered turn out of a contact without permitting idle pivots.
 const lock=input&&g.contact?1:clamp(Math.abs(g.v)/4.7,0,1)
 const rate=2.41-.65*clamp((speed-7)/15,0,1)+.87*g.slide
 // Ease out the last few degrees after releasing a digital turn.
 const axis=Math.round(g.yaw/(Math.PI/2))*(Math.PI/2)
 const error=axis-g.yaw
 const assist=!steer&&Math.abs(g.turn)<.12&&Math.abs(error)<.119&&speed>4&&g.slide<.17
 const yawRate=steering*lock*rate*(input&&g.contact?input:Math.sign(g.v))+(assist?error*4.8:0)
 g.yaw+=yawRate*dt
 g.steer=Math.atan(1.99*yawRate/Math.max(2,Math.abs(g.v)))*Math.sign(g.v)
 const grip=(15.4-4.6*wet)*(1-.75*g.slide)/Math.sqrt(load)
 g.grip=grip
 g.slip=clamp((g.slip-yawRate*dt)*Math.exp(-dt*grip),-.61,.61)*clamp(speed/3,0,1)
 const heading=g.yaw+g.slip
 const desired=vec(g.v*Math.sin(heading),-g.v*Math.cos(heading))
 body.setLinvel(desired,true)
 moveTraffic(sim,flood,dt,g)
 world.step()
 const pos=body.translation(),vel=body.linvel()
 g.x=pos.x;g.z=pos.z
 // Restrict the solver penetration allowance at hard boundaries.
 if(!street(g.x,g.z)&&street(g.x,g.z,road+.36)){
  g.x=clamp(g.x,-limit-road,limit+road)
  g.z=clamp(g.z,-limit-road,limit+road)
  if(!street(g.x,g.z)){
   const axis=Math.abs(g.x-lane(g.x))<Math.abs(g.z-lane(g.z))?'x':'z'
   const center=lane(g[axis])
   g[axis]=center+Math.sign(g[axis]-center)*(road-.002)
  }
  body.setTranslation(vec(g.x,g.z),true)
 }
 g.vx=vel.x;g.vz=vel.z
 const impact=Math.hypot(vel.x-desired.x,vel.z-desired.z)
 g.contact=impact>.01 ? .105 : Math.max(0,g.contact-dt)
 g.hit=Math.max(0,g.hit-dt)
 if(impact>.001){
  // Keep tangential motion after glancing contacts and bound any kickback.
  const projection=vel.x*Math.sin(heading)-vel.z*Math.cos(heading)
  g.v=clamp(projection,-5,Math.min(vmax,Math.abs(g.v)+1))
  if(impact>3.6&&!g.hit){emit('crash');g.hit=.65}
  if(impact>2){g.slip*=.54;g.v*=.68}
  if(!steer&&Math.abs(g.v)>3&&impact>.04&&impact<Math.abs(g.v)*.48){
   const tangent=Math.atan2(vel.x,-vel.z)+(g.v<0?Math.PI:0)
   const delta=tangent-g.yaw
   g.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*.28
  }
 }
 for(const {car,c,asleep} of sim.traffic){
  if(asleep)continue
  const p=car.translation()
  c.x=p.x;c.z=p.z
  const d=distance(g,c)
  if(d<1.92||(impact>.01&&d<2.82))c.bump=true
  else if(d<3.6&&g.v>10)c.close=true
  if(d>4.5){
   if(c.close&&!c.bump){g.score+=50;emit('near')}
   c.close=c.bump=false
  }
 }
 g.blocked=input&&!steer&&Math.abs(g.v)<1.25?g.blocked+dt:0
 if(g.blocked>2.6||!street(g.x,g.z,road+.07)){
  recover(g,sim,input)
  emit('recover')
 }
 g.spin=(g.spin+g.v*dt/.32)%(2*Math.PI)
 g.driveAx=ease(g.driveAx,clamp((g.v-v0)/dt,-32,18),17,dt)
 g.lateral=ease(g.lateral,clamp(g.v*yawRate,-31,31),12,dt)
 suspension(g,dt,g.driveAx,g.lateral)
}
