import * as T from './vendor/three.module.js'
import {spans,surface,halfSpan} from './road.js'

// Deck vertices use the same height field as the three wheel contacts.
// The original flood plane remains below and can overtake the approaches.
export function buildSpans(scene,material){
 const decks=new T.Group(),edges=[]
 scene.add(decks)
 const transform=new T.Object3D()
 function stripe(x,y,z,w,h,l,r,color){
  transform.position.set(x,y,z);transform.scale.set(w,h,l)
  transform.rotation.x=r;transform.updateMatrix()
  edges.push([transform.matrix.clone(),color])
 }
 for(const {x,z} of spans){
  const geo=new T.PlaneGeometry(15,2*halfSpan,1,halfSpan*4)
  geo.rotateX(-Math.PI/2)
  const pos=geo.attributes.position
  for(let i=0;i<pos.count;i++)pos.setY(i,surface(x,z+pos.getZ(i)))
  geo.computeVertexNormals()
  const deck=new T.Mesh(geo,material)
  deck.position.set(x,0,z);decks.add(deck)
  for(let j=-halfSpan;j<halfSpan;j++){
   const a=surface(x,z+j),b=surface(x,z+j+1),mid=(a+b)*.5
   const tilt=-Math.atan(b-a),len=Math.hypot(1,b-a)+.012
   for(const s of [-1,1]){
    const X=x+s*7.43,Z=z+j+.5
    stripe(X,mid*.5,Z,.21,mid+.22,1.015,tilt*.5,0x29384b)
    stripe(X,mid+.21,Z,.23,.27,len,tilt,j%2?0xe5a329:0x202839)
    stripe(X,mid+.74,Z,.13,.095,len,tilt,0x8baebe)
    if(j%2===0){
     stripe(X,mid+.49,Z,.103,.57,.115,0,0x536979)
     stripe(X,mid+.83,Z,.13,.105,.145,0xffbe35)
    }
   }
  }
 }
 const rails=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),edges.length)
 edges.forEach(([m,c],i)=>{rails.setMatrixAt(i,m);rails.setColorAt(i,new T.Color(c))})
 scene.add(rails)
 return decks
}
