// Discrete budgets avoid reallocating GPU targets in response to a single spike.
export const mobile=typeof window!=='undefined'&&(navigator.maxTouchPoints>0&&matchMedia('(any-pointer:coarse)').matches||innerWidth<=800||innerHeight<=500)
const profiles=[
 // pixel ratio, megapixels, reflection scale and cadence, rain, spray, distances
 [.82,.39,.32,3,1700,74,58,35,24],
 [1.05,.62,.37,2,2750,106,66,40,28],
 [1.35,.93,.42,2,4100,156,76,48,34],
 [1.5,1.52,.46,1,5350,200,86,57,39],
 [1.5,3.3,.48,1,6900,240,94,69,44]
].map(([dpr,mp,reflection,stride,rain,drops,range,detail,lights],level)=>
 ({dpr,mp,reflection,stride,rain,drops,range,detail,lights,level}))
export function pixelRatio(profile,w,h,device){
 return Math.min(device*([.68,.82,.95,1,1][profile.level]),profile.dpr,Math.sqrt(profile.mp*1e6/(w*h)))
}
export function governor(handheld=mobile){
 const max=handheld?3:4
 let level=handheld?2:max,fast=0,slow=0,total=0,frames=0,missed=0
 function reset(){total=frames=missed=slow=fast=0}
 return {
  get profile(){return profiles[level]},
  reset,
  sample(ms){
   if(!(ms>0)||ms>500){reset();return false}
   total+=ms;frames++;if(ms>34)missed++
   if(total<1150)return false
   const mean=total/frames,ratio=missed/frames
   slow=mean>25||ratio>.16?slow+1:0
   fast=mean<18.6&&ratio<.035?fast+1:0
   total=frames=missed=0
   const next=level>0&&(slow>=2||mean>37)?level-1:level<max&&fast>=5?level+1:level
   if(next===level)return false
   level=next;reset();return true
  }
 }
}
