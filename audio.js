let ctx,out,motor,gain,on=true
export function enable(value){
 on=value
 if(!ctx&&on&&window.AudioContext){
 ctx=new AudioContext()
 out=ctx.createGain();out.connect(ctx.destination)
 const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
 const data=buffer.getChannelData(0)
 for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.11
 const rain=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 rain.buffer=buffer;rain.loop=true;filter.frequency.value=2200
 rain.connect(filter).connect(out);rain.start()
 motor=ctx.createOscillator();motor.type='triangle';gain=ctx.createGain();gain.gain.value=0
 motor.connect(gain).connect(out);motor.start()
 }
 if(ctx){
  if(on)ctx.resume().catch(()=>{})
  out.gain.setTargetAtTime(on?.52:0,ctx.currentTime,.03)
 }
}
// Stop background audio while the browser is hidden. A gesture restores
// audio after mobile OS interruptions even if the game was already paused.
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&ctx)ctx.suspend().catch(()=>{})
})
function restore(){
 if(ctx&&on&&ctx.state!=='running')ctx.resume().catch(()=>{})
}
window.addEventListener('pointerdown',restore,true)
window.addEventListener('keydown',restore,true)
export function engine(v){
 if(!ctx)return
 motor.frequency.setTargetAtTime(51+Math.abs(v)*5,ctx.currentTime,.07)
 gain.gain.setTargetAtTime(v==null?0:.11,ctx.currentTime,.1)
}
export function effect(type){
 if(!on||!ctx)return
 const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime
 const [a,b,d]={pickup:[550,1200,.21],safe:[720,1680,.42],near:[330,740,.14],crash:[130,30,.27],thunder:[64,27,1.3]}[type]
 o.type=a<200?'sawtooth':'sine';o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d)
 g.gain.setValueAtTime(.21,t);g.gain.exponentialRampToValueAtTime(.001,t+d)
 o.connect(g).connect(out);o.start();o.stop(t+d)
}
