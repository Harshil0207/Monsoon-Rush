export const grid=52,limit=104,road=6.7
export const lane=n=>Math.round(n/grid)*grid
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function street(x,z,r=road){
 return Math.max(Math.abs(x),Math.abs(z))<=limit+r && Math.min(Math.abs(x-lane(x)),Math.abs(z-lane(z)))<=r
}

// Half-cosine approaches meet the road and crest at zero grade. Both spans
// stay inside one block, keeping every original junction open.
export const spans=[{x:52,z:26},{x:-52,z:-26}]
export const halfSpan=18, crest=2.15
export function surface(x,z){
 for(const span of spans){
  if(Math.abs(x-span.x)>7.5)continue
  const d=Math.abs(z-span.z)
  if(d<halfSpan)return crest*.5*(1+Math.cos(Math.PI*d/halfSpan))
 }
 return 0
}
export function grade(x,z,yaw){
 const dx=Math.sin(yaw),dz=-Math.cos(yaw)
 return (surface(x+dx,z+dz)-surface(x-dx,z-dz))*.5
}
