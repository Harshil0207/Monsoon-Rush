// Generate a local-only driving fixture without exposing setup controls in the release.
const fs=require('node:fs')
const main=fs.readFileSync('main.js','utf8')
const html=fs.readFileSync('index.html','utf8')
const fixture=`
sound=false
const test=location.search.slice(1)
start()
if(test==='span')Object.assign(state,{x:51,z:49,v:18,count:2,time:35})
else if(test==='corner')Object.assign(state,{x:0,z:12,v:21,time:13,count:2})
else Object.assign(state,{x:-1.8,z:96,time:90})
const target=test==='span'?1.01:test==='corner'?.66:3.2
let runtime=0
`
// Simulate the run, then hold the camera at the test pose for visual inspection.
fs.writeFileSync('drive-check.html',html.replace('./main.js','./drive-check.js'))
fs.writeFileSync('drive-check.js',main.replace('step(g,k,Math.min(.16,seconds),emit)',`
 if(runtime<target){
  const amount=Math.min(seconds,target-runtime)
  step(g,{up:true,right:test==='corner',drift:test==='corner'},amount,emit)
  runtime+=amount
 }
`)+fixture)
