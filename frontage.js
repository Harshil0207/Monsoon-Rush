import * as T from './vendor/three.module.js'
import {texture} from './art.js'

// Illustration is baked once, including contact shading inside each recess.
const fronts=[
 ['अमृत चाय','AMRIT  •  TEA HOUSE','#a33519','tea'],
 ['SAHIL','जनरल स्टोर   /   SINCE 1979','#115462','shelf'],
 ['सागर होटल','UDUPI     •     PURE VEG','#9f2132','tea'],
 ['RAJ CINEMA','आज का शो   •   6:30  PM','#421735','poster'],
 ['फूल बाजार','JASMINE   &   MARIGOLD','#9c3626','flowers'],
 ['KIRAN SILKS','साड़ी    •    HANDLOOM','#393386','fabric'],
 ['CAFÉ IRANI','बन मस्का     /     EST. 1954','#086159','tea'],
 ['मिठाई घर','SWEETS   •   NAMKEEN','#922419','shelf'],
 ['CITY PHARMA','दवाइयाँ     •     OPEN 24 HRS','#007e74','medical'],
 ['नवरंग','PHOTO STUDIO    /    35 MM','#1b3c73','poster'],
 ['RANI BAKERY','ताज़ा ब्रेड   •   EST. 1982','#924120','shelf'],
 ['MONSOON TYRES','पंक्चर   •   GARAGE  07','#243558','shutter']
]
// A single atlas replaces twelve large canvases and allows all shopfronts
// in a block to share a draw call. Tile coordinates are per instance.
export function shopAtlas(){
 const map=texture(1536,1728,c=>{
  for(let n=0;n<12;n++){
   c.save()
   c.translate((n%4)*384,Math.floor(n/4)*576)
   c.scale(.5,.5)
   c.beginPath();c.rect(0,0,768,1152);c.clip()
   paintFront(c,n)
   c.restore()
  }
 })
 const sheet=new T.MeshBasicMaterial({map})
 sheet.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec2 shopTile;\n'+shader.vertexShader.replace('#include <uv_vertex>',
   '#include <uv_vertex>\n vMapUv=(shopTile+mix(vec2(.006),vec2(.994),vMapUv))/vec2(4.,3.);')
 }
 return Array.from({length:12},(_,i)=>({sheet,tile:[i%4,2-Math.floor(i/4)]}))
}
export function facade(i){
 return new T.MeshBasicMaterial({map:texture(768,1152,c=>paintFront(c,i))})
}
function paintFront(c,i){
 const [name,sub,paint,kind]=fronts[i]
 let seed=170+i
 const rnd=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 const warm=kind==='medical'?'#91fff1':'#ffbb56'
 const r=(col,x,y,w,h)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 function fade(x,y,w,h,a,b){
 const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,a);g.addColorStop(1,b);r(g,x,y,w,h)
 }
 function dot(col,x,y,n){c.fillStyle=col;c.beginPath();c.arc(x,y,n,0,Math.PI*2);c.fill()}
 function text(msg,x,y,size,color,max=720){
 c.font='900 '+size+'px Arial';c.textAlign='center';c.fillStyle=color;c.fillText(msg,x,y,max)
 }
 r(['#62758b','#80636a','#6d827b','#536586','#927868','#417080'][i%6],0,0,768,1152)
 for(let a=0;a<2300;a++)r('#151b3620',rnd()*768,rnd()*778,1+rnd()*8,rnd()*104)
 for(let f=0;f<3;f++){
 const y=258*f
 fade(0,y,768,72,'#07142be0','#10203500')
 for(let k=0;k<4;k++){
 const x=26+183*k
 r('#0a1b30',x-9,y+43,160,198)
 const on=rnd()>.48
 fade(x,y+54,142,174,on?'#ffdf8d':'#385773',on?'#99412b':'#11203a')
 for(let j=0;j<9;j++){
 const width=4+rnd()*13
 r('#14142c44',x+j*16,y+55,width,171)
 }
 if(i%3===0){
 c.strokeStyle='#192239';c.lineWidth=18;c.beginPath();c.arc(x+71,y+116,70,Math.PI,2*Math.PI);c.stroke()
 }
 for(let a=0;a<4;a++)r('#152235',x+35*a,y+54,4,175)
 for(let a=0;a<3;a++)r('#12203a',x,y+104+49*a,142,5)
 r('#9ca2a0',x-12,y+232,166,5)
 fade(x-12,y+237,166,20,'#060d24bc','#0f122100')
 }
 }
 // Enamel sign, hand-painted rules, bilingual subline.
 r('#091529',0,771,768,381);r(paint,9,779,750,109)
 for(let y of [783,882])r('#ffcf86',16,y,736,3)
 c.shadowBlur=9;c.shadowColor=warm
 text(name,384,843,60,'#fff6d5',651)
 c.shadowBlur=0;text(sub,384,867,19,'#ffde91')
 for(let x of [50,718]){
 if(kind==='medical'){r('white',x-6,811,12,44);r('white',x-22,827,44,12)}
 else text('✦',x,846,34,'#ffda77')
 }
 fade(12,898,744,254,'#33182a',warm)
 for(let a=0;a<3;a++){
 let X=18+a*246
 fade(X,913,238,217,warm,'#55203b')
 if(kind==='poster'){
 r('#151e31',X+8,927,222,192)
 const col=['#ec6b32','#218fa6','#d52f62'][a]
 fade(X+19,935,199,176,col,'#251533')
 dot('#ffce72',X+131,995,49);dot('#21122b',X+109,983,25);dot('#21122b',X+112,1068,68)
 text(['तूफ़ान','RAAT','बारिश'][a],X+119,1092,44,'#ffdd89')
 }else if(kind==='shutter'||(a===2&&i%4===1)){
 fade(X,909,236,238,'#506479','#1a2844')
 for(let n=0;n<25;n++)r('#0c172a88',X,912+n*10,236,3)
 text('↑  SERVICE',X+118,1050,26,'#c2b88e')
 }else if(kind==='tea'){
 for(let k=0;k<3;k++){
 const px=X+42+79*k
 r('#482132',px,914,4,49);dot('#512338',px,966,20);r('#ffe88b',px-18,967,36,7)
 if(rnd()<.45){
 let head=1021+rnd()*23
 dot('#361c2b',px,head,17);dot('#341e2b',px,head+56,41)
 }else{
 r('#49283a',px,1053,19,17);r('#ffe298',px+1,1052,17,2)
 }
 }
 r('#40172b',X,1072,236,66);r('#ffc86b',X,1075,236,6)
 for(let m=0;m<12;m++)r('#a55027',X+6+m*19,1085,4,49)
 }else if(kind==='flowers'||kind==='fabric'){
 for(let n=0;n<18;n++){
 const col=['#ffb51e','#e55124','#ce1e4f','#faf4cc','#008975'][Math.floor(rnd()*5)]
 for(let j=0;j<12+n%4;j++)dot(col,X+8+13*n,925+j*11,kind==='fabric'?10:6)
 }
 }else{
 for(let row=0;row<4;row++){
 let y=975+45*row
 for(let k=0;k<13;k++){
 let h=12+rnd()*26
 r(['#d84926','#7d2925','#fff0b4','#117676','#e99828','#8a4755'][Math.floor(rnd()*6)],X+5+k*18,y-h,14,h)
 r('#ffdec1aa',X+5+k*18,y-h+6,14,5)
 }
 r('#4b2031',X,y,238,7);fade(X,y+7,238,12,'#2b152dc0','#33162600')
 }
 }
 for(let x of [X,X+231])r('#0b1429',x,894,7,258)
 fade(X,896,235,75,'#100f27c9','#12142400')
 r('#fff4c9',X+26,922,183,5)
 }
 fade(0,1104,768,48,'#080f2200','#080e20fa')
 for(let j=0;j<19000;j++)r(rnd()>.5?'#eee7b521':'#15082630',rnd()*768,rnd()*1152,1+rnd()*3,2)
}
export function printSheet(){
 return new T.MeshBasicMaterial({map:texture(256,384,c=>{
 c.fillStyle='#ddd5b2';c.fillRect(0,0,256,384)
 c.fillStyle='#17385c';c.fillRect(10,10,236,364)
 c.fillStyle='#ffd052';c.font='900 44px Arial';c.textAlign='center'
 c.fillText('राहत केंद्र',128,67,214)
 c.fillRect(98,109,60,133);c.fillRect(61,146,134,60)
 c.fillStyle='#fff';c.font='bold 30px Arial';c.fillText('FLOOD RELIEF',128,303,221)
 c.font='bold 21px Arial';c.fillText('NAVAPUR   •   24H',128,346,220)
 })})
}
