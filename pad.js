// Each pointer owns its own chord. Changing one thumb never releases the other.
export function bindPad(buttons,set){
 const pads=new Map(Array.from(buttons,b=>[b.dataset.key,b]))
 const fingers=new Map(),held=new Set()
 const publish=()=>{
  for(const [key,b] of pads){
   let on=false
   for(const finger of fingers.values())if(finger.keys.includes(key)){on=true;break}
   if(on===held.has(key))continue
   if(on){held.add(key);b.classList.add('held')}
   else{held.delete(key);b.classList.remove('held')}
   set(key,on)
  }
 }
 function release(e){
  if(fingers.delete(e.pointerId))publish()
 }
 const steering=k=>k==='left'||k==='right'||k==='drift'
 for(const [key,b] of pads){
  b.oncontextmenu=e=>e.preventDefault()
  b.onpointerdown=e=>{
   if(e.pointerType==='mouse'&&e.button!==0)return
   e.preventDefault()
   // Take the measurements before styling the pressed button. Do no layout
   // reads on move, even when two thumbs are crossing button boundaries.
   const rects={}
   for(const [k,pad] of pads)if(steering(k)===steering(key))rects[k]=pad.getBoundingClientRect?.()
   fingers.set(e.pointerId,{rects,keys:[key],origin:b,direction:key==='drift'?null:key})
   try{b.setPointerCapture(e.pointerId)}catch{/* Window handlers also handle uncaptured releases. */}
   publish()
  }
  b.onpointermove=e=>{
   const finger=fingers.get(e.pointerId)
   if(!finger)return
   const {rects:r}=finger,x=e.clientX,y=e.clientY
   if(finger.origin!==b)return
   if(steering(key)){
    if(!r.left||!r.right)return
    if(x<=r.left.right-1)finger.direction='left'
    if(x>=r.right.left+1)finger.direction='right'
    const drift=r.drift&&y<r.drift.bottom+3
    // Keep the steering direction when sliding up into the drift strip.
    const center=(r.left.right+r.right.left)/2
    if(drift&&Math.abs(x-center)<18&&finger.keys.includes('drift')&&key==='drift')finger.direction=null
    finger.keys=drift?[finger.direction,'drift']:[finger.direction]
   }else{
    if(!r.down||!r.up)return
    if(r.boost&&y<r.boost.bottom+3)finger.keys=['boost']
    else if(x<=r.down.right)finger.keys=['down']
    else if(x>=r.up.left||finger.keys.includes('boost'))finger.keys=['up']
   }
   publish()
  }
  b.onpointercancel=b.onpointerup=b.onlostpointercapture=release
 }
 if(typeof window!=='undefined'){
  // Route moves to the original cluster even when capture was unavailable.
  window.addEventListener('pointermove',e=>{
   const owner=fingers.get(e.pointerId)?.origin
   if(owner&&owner!==e.target)owner.onpointermove(e)
  },true)
  window.addEventListener('pointerup',release,true)
  window.addEventListener('pointercancel',release,true)
 }
 return ()=>{fingers.clear();publish()}
}

// Keyboard aliases, touch input and auto-gas are independent. Brake wins.
export function controls(keys,touch,automatic){
 const down=!!(keys.down||touch.down)
 return {left:keys.left||touch.left,right:keys.right||touch.right,
  drift:keys.drift||touch.drift,boost:!down&&(keys.boost||touch.boost),
  up:!down&&(automatic||keys.up||touch.up),down}
}
