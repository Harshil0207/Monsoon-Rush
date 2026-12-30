import * as T from './vendor/three.module.js'
import {mobile} from './quality.js'
import {buildSpans} from './spans.js'
import {surface} from './road.js'
import {mesh,texture} from './art.js'
const fragmentShader=`
uniform sampler2D mirror;
uniform float time,depth,flash,speed;
uniform vec2 viewport;
uniform vec3 driver;
varying vec3 world;
float hash(vec2 v){vec3 q=fract(v.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
#ifdef PHONE
uniform sampler2D grainMap;
float noise(vec2 p){return texture2D(grainMap,(p+.5)/128.).r;}
#else
float noise(vec2 p){
 vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
#endif
void main(){
 vec2 uv=gl_FragCoord.xy/viewport;
 vec2 p=world.xz;
 float d=distance(cameraPosition,world);
 vec2 lane=abs(mod(p+26.,52.)-26.);
 vec2 street=mod(p+26.,52.)-26.;
 float side=lane.x<lane.y?street.x:street.y;
 float along=lane.x<lane.y?street.y:-street.x;
 float edge=abs(side), runLength=abs(along);
 float fade=1.-smoothstep(8.,35.,d);
 float waterDepth=world.y>depth*.44+.0001?0.:depth;
 float flood=smoothstep(.025,.84,waterDepth);
 // Dry-grain islands, patched tarmac and polished tyre tracks are fixed in world space.
 float grit=(hash(floor(p*86.))-.5)*fade;
 float gravel=noise(p*22.)*.58+noise(p*68.)*.42;
 float roadWear=noise(p*.68)+.18*noise(p*3.1);
 float tracks=1.-smoothstep(.18,.55,abs(abs(edge-3.2)-.83));
 float wet=mix(smoothstep(.32,.81,roadWear+.21*tracks+.14*gravel),1.,flood);
 vec2 dir=vec2(sin(driver.z),cos(driver.z)),offset=p-driver.xy;
 float f=dot(dir,offset),a=abs(dot(dir,offset.yx*vec2(1,-1)));
 float trail=max(0.,-f-.85);
 float wake=(1.-smoothstep(.05,.48,abs(a-.83-trail*.32)))*smoothstep(0.,.45,trail)*(1.-smoothstep(.7,5.,trail))*min(1.,abs(speed)*.095);
 // Wind ripples, displaced circular impacts and the bow wake disturb the mirror slope.
 vec2 cell=p*2.55;
 float seed=hash(floor(cell));
 float t=fract(time*(1.2+seed*.89)+seed*7.);
 vec2 ring=fract(cell)-.5+(vec2(seed,fract(seed*74.))-.5)*.42;
 float ripple=(1.-smoothstep(.0,.042,abs(length(ring)-t*.38)))*(1.-t)*fade;
 float wave=noise(p*vec2(3.6,13.7)+vec2(time*.72,-time*1.24))-.5;
 float chop=noise(p*vec2(12.,7.)-time*.88)-.5;
 float swell=sin(p.y*8.+time*3.+4.*noise(p*.83))*.18;
 vec2 slope=vec2(chop,wave)+vec2(wave,chop)*.34+swell*flood+ring*ripple*3.;
 slope+=vec2(gravel-.5,grit)*(.47-.31*wet)+wake*wave*1.5;
 vec2 coord=vec2(uv.x,1.-uv.y)+slope*vec2(.024,.083)*(.77+.48*flood)*(.54+.5*fade);
 float rough=.002+.013*(1.-wet)+.004*flood;
 vec2 blur=rough*vec2(.31,1.);
 #ifdef PHONE
 vec3 reflection=texture2D(mirror,coord).rgb;
 #else
 vec3 reflection=texture2D(mirror,coord).rgb*.48+
 (texture2D(mirror,coord+blur).rgb+texture2D(mirror,coord-blur).rgb)*.26;
 #endif
 reflection=pow(reflection,vec3(.4545))*vec3(.99,1.,1.06);
 float grazing=1.-clamp((cameraPosition.y-world.y)/d,0.,1.);
 float fresnel=.15+.48*wet+.3*pow(grazing,3.);
 vec3 color=vec3(.045,.084,.139)+vec3(.094,.109,.126)*gravel;
 color+=vec3(.11,.15,.185)*grit*(1.-flood);
 color*=.77+.34*roadWear-.16*tracks;
 float line=step(edge,.085)*step(8.,runLength)*step(2.,mod(runLength,5.))+step(abs(edge-6.66),.079)*step(7.,runLength);
 float cross=step(7.6,runLength)*step(runLength,9.3)*step(edge,6.)*step(.52,fract(edge));
 color+=vec3(.59,.56,.43)*(line+cross)*(1.-smoothstep(.0,.47,waterDepth))*smoothstep(.22,.61,gravel+grit*.33);
 color=mix(color,reflection,clamp(fresnel,0.,.89));
 color+=vec3(.025,.12,.154)*flood;
 // Curb occlusion and light pools follow the lamp positions in each 52 m runLength.
 color*=1.-.48*smoothstep(6.67,7.54,edge);
 vec2 lamp=vec2(edge-5.72,along-19.*sign(side));
 float pool=dot(lamp,lamp);
 color+=vec3(1.,.47,.119)*(.38/(1.+pool*.25)+.23*exp(-pool*.48))*(.72+.85*wave);
 float beam=smoothstep(1.,1.65,f)*(1.-smoothstep(2.,9.,f))*(1.-smoothstep(.26,.73+max(f,0.)*.24,abs(a-.54)));
 color+=vec3(.77,.58,.29)*beam*(.59+gravel*.34);
 color+=vec3(.76,.047,.014)*exp(-abs(a-.64)*4.9-abs(f+1.9)*1.27)*(.8+wave);
 color+=vec3(.46,.75,.9)*(ripple*.46+max(.0,gravel+chop-.37)*wake);
 color*=.22+.78*smoothstep(.44,1.44,length(vec2(a,f*.66)));
 gl_FragColor=vec4(mix(color,vec3(.235,.397,.575),smoothstep(16.,86.,d)*.97)+flash*.12,1.);
}`
export function weather(scene,renderer,camera){
 const target=new T.WebGLRenderTarget(640,360,{colorSpace:T.SRGBColorSpace})
 const mirror=camera.clone()
 const u={speed:{value:0},time:{value:0},depth:{value:0},flash:{value:0},viewport:{value:new T.Vector2()},mirror:{value:target.texture},driver:{value:new T.Vector3()}}
 if(mobile){
  const noise=new T.DataTexture(Uint8Array.from({length:128*128},()=>Math.random()*256),128,128,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.minFilter=noise.magFilter=T.LinearFilter
  noise.needsUpdate=true
  u.grainMap={value:noise}
 }
 const water=mesh(scene,new T.PlaneGeometry(400,400),new T.ShaderMaterial({defines:mobile?{PHONE:1}:{},uniforms:u,vertexShader:`
 varying vec3 world;
 void main(){vec4 pos=modelMatrix*vec4(position,1.);world=pos.xyz;gl_Position=projectionMatrix*viewMatrix*pos;}`,fragmentShader}),0,0,0)
 water.rotation.x=-Math.PI/2
 const decks=buildSpans(scene,water.material)
 // A single GPU pass advects a repeating rain volume in world space.
 const rainGeo=new T.BufferGeometry(),verts=[],ends=[]
 for(let i=0;i<6900;i++){
 const x=Math.random()*36,y=Math.random()*19,z=Math.random()*36
 verts.push(x,y,z,x,y,z)
 const seed=Math.random()
 ends.push(seed,1+seed)
 }
 rainGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
 rainGeo.setAttribute('endSeed',new T.Float32BufferAttribute(ends,1))
 const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:u.time,flash:u.flash},vertexShader:`
 attribute float endSeed;
 uniform float time;
 varying float light;
 void main(){
 float t=floor(endSeed),s=fract(endSeed);
 vec3 extent=vec3(36.,19.,36.);
 vec3 velocity=vec3(2.35,-14.-4.*s,.61);
 vec3 rainPos=mod(position-cameraPosition+time*velocity+vec3(sin(.72*time)*.51,0.,0.),extent)-extent*.5;
 rainPos+=velocity*(.008+.022*s)*t;
 vec4 eye=viewMatrix*vec4(cameraPosition+rainPos,1.);
 light=(.06+.46*t)*(.36+.64*s)*smoothstep(.6,2.6,-eye.z)*(1.-smoothstep(8.,19.,-eye.z));
 gl_Position=projectionMatrix*eye;
 }`,fragmentShader:`
 varying float light;
 uniform float flash;
 void main(){gl_FragColor=vec4(.55+flash,.8+flash,1.,light);}`
 }))
 rain.frustumCulled=false
 scene.add(rain)
 const spray=new T.BufferGeometry(),drops=new Float32Array(720)
 spray.setAttribute('position',new T.BufferAttribute(drops,3))
 const mist=texture(32,32,c=>{
 c.translate(16,16);c.scale(.74,1)
 const g=c.createRadialGradient(0,0,0,0,0,15)
 g.addColorStop(0,'white');g.addColorStop(.36,'#d9f6fdd0');g.addColorStop(1,'#b9ebff00')
 c.fillStyle=g;c.fillRect(-16,-16,32,32)
 })
 const splash=new T.Points(spray,new T.PointsMaterial({map:mist,color:0xc6e9ff,size:.089,transparent:true,opacity:.84,depthWrite:false}))
 scene.add(splash);splash.frustumCulled=false
 const forward=new T.Vector3(),lastPosition=new T.Vector3(),lastRotation=new T.Quaternion()
 let skip=0
 return (time,dt,vehicle,depth,v,flash,quality)=>{
 const level=depth*.44,ground=surface(vehicle.position.x,vehicle.position.z)
 water.position.y=level
 renderer.getDrawingBufferSize(u.viewport.value)
 u.speed.value=ground>level?v*.09:v;u.time.value=time;u.depth.value=depth;u.flash.value=flash;u.driver.value.set(vehicle.position.x,vehicle.position.z,vehicle.rotation.y)
 rainGeo.setDrawRange(0,quality.rain*2)
 spray.setDrawRange(0,quality.drops)
 splash.visible=Math.abs(v)>1
 splash.material.opacity=Math.min(.86,Math.abs(v)*.058)*(ground>level?.28:1)
 if(splash.visible){
 splash.position.copy(vehicle.position);splash.position.y=Math.max(level,ground);splash.rotation.y=vehicle.rotation.y
 for(let i=0;i<quality.drops*3;i+=3){
 let t=(time*2.83+i*.618)%1
 drops[i]=(i%2?1:-1)*(.82+t*(.29+(i*.3467%1)*.72))
 drops[i+1]=t*(1-t)*Math.min(3,Math.abs(v)*.145)*(.17+i*.28651%1)
 drops[i+2]=-.7-t*v*.152+(i*.738%1)*.35
 }
 spray.attributes.position.needsUpdate=true
 }
 const w=Math.ceil(u.viewport.value.x*quality.reflection),h=Math.ceil(u.viewport.value.y*quality.reflection)
 // Reuse the reflected image on quiet frames. Turns and camera cuts
 // invalidate it immediately, even on the lowest preset.
 if(!skip||target.width!==w||target.height!==h||camera.position.distanceToSquared(lastPosition)>1.6||
    Math.abs(camera.quaternion.dot(lastRotation))<.9994||flash>.7){
  skip=quality.stride-1
  target.setSize(w,h)
  lastPosition.copy(camera.position);lastRotation.copy(camera.quaternion)
  mirror.copy(camera);mirror.layers.set(0)
  mirror.position.y=Math.max(level,ground)*2-camera.position.y
  camera.getWorldDirection(forward);forward.y*=-1;mirror.lookAt(forward.add(mirror.position))
  decks.visible=water.visible=rain.visible=splash.visible=false
  renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
  decks.visible=water.visible=rain.visible=true
  splash.visible=Math.abs(v)>1
 }else skip--
 renderer.render(scene,camera)
 }
}
