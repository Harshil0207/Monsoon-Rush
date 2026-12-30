// Generate a test-only instrumented entry point. Run again after editing main.js.
const fs=require('node:fs')
const source=fs.readFileSync('main.js','utf8')
const page=fs.readFileSync('index.html','utf8')
fs.writeFileSync('meter.html',page.replace('./main.js','./meter.js'))
fs.writeFileSync('meter.js',source.replace(' draw(clock,',' renderer.info.reset()\n draw(clock,').replace(' if(!ready){',`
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
 if(!ready){`)+`
renderer.info.autoReset=false
const measures=[]
sound=false
`)

