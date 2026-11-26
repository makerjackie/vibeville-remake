import * as T from 'three'
import {random} from '../geometry'

/** Three broken planes meeting at a shoulder make a cleaved coastal limestone block. */
export function cutLimestone(variant:number){
  const rand=random(727+variant*1753)
  const n=variant===1?6:7,lo:T.Vector3[]=[],seam:T.Vector3[]=[],brow:T.Vector3[]=[],cap:T.Vector3[]=[]
  const pos:number[]=[],color:number[]=[]
  const vec=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)
  const colorOf=(hex:string,gain:number)=>new T.Color(hex).multiplyScalar(gain)
  const topTilt=(x:number,z:number)=>x*.12-z*.17
  for(let i=0;i<n;i++){
    const a=Math.PI*2*(i+.28*rand())/n,rad=.72+.30*rand(),x=Math.cos(a)*rad,z=Math.sin(a)*rad
    lo.push(vec(x*.80,-.81+topTilt(x,z),z*.89))
    seam.push(vec(x*1.07,-.12+topTilt(x,z),z*1.05))
    brow.push(vec(x*(.95+.11*rand()),.34+topTilt(x,z)+.14*rand(),z))
    cap.push(vec(x*(.63+.18*rand())-.11,.64+topTilt(x,z)+.13*rand(),z*.75-.08))
  }
  function tri(a:T.Vector3,b:T.Vector3,c:T.Vector3,ink:T.Color){
    for(const v of [a,b,c]){pos.push(v.x,v.y,v.z);color.push(ink.r,ink.g,ink.b)}
  }
  function quad(a:T.Vector3,b:T.Vector3,c:T.Vector3,d:T.Vector3,ink:T.Color){
    tri(a,b,c,ink);tri(a,c,d,ink)
  }
  for(let i=0;i<n;i++){
    const j=(i+1)%n,k=.82+.21*rand()
    const a=seam[i],b=seam[j],la=lo[i].clone().lerp(a,.81),lb=lo[j].clone().lerp(b,.86)
    quad(lo[j],lo[i],la,lb,colorOf('#a7b1aa',k))
    quad(lb,la,a,b,colorOf('#849695',k))
    quad(b,a,brow[i],brow[j],colorOf('#c3c5b6',k))
    quad(brow[j],brow[i],cap[i],cap[j],colorOf(i%3===0?'#b2beb8':'#d7d4c1',k))
    tri(cap[j],cap[i],vec(-.09,.80,-.11),colorOf('#e1dfcb',.94+.06*rand()))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.computeVertexNormals()
  return g
}

export function bluffLedges(height:(x:number,z:number)=>number,material:T.Material){
  const rand=random(5906),pos:number[]=[],colors:number[]=[]
  function triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3,ink:T.Color){
    for(const p of [a,b,c]){pos.push(p.x,p.y,p.z);colors.push(ink.r,ink.g,ink.b)}
  }
  for(const [cx,cz,rx,rz] of [[-1.67,-5.76,3.16,2.67],[-1.25,-4.08,2.19,1.85],[-5.95,-5.15,1.6,2.39]]){
    const n=13,base=height(cx,cz)-.13
    const contour=Array.from({length:n},(_,i)=>{
      const a=(i+rand()*.35)*Math.PI*2/n
      return [Math.cos(a)*rx*(.78+.26*rand()),Math.sin(a)*rz*(.82+.22*rand())]
    })
    let last:T.Vector3[]=[]
    const rings=[[-2.2,.83],[-.83,1.04],[-.66,1.01],[-.57,1.07],[-.25,.99],[-.20,.95],[-.14,.97],[0,.91]]
    for(let row=0;row<rings.length;row++){
      const [dy,w]=rings[row]
      const rim=contour.map(([x,z],i)=>new T.Vector3(cx+x*w,base+dy-z*.105+x*.027+.066*Math.sin(i*.77+row*.19),cz+z*w))
      if(last.length)for(let i=0;i<n;i++){
        const j=(i+1)%n,ink=new T.Color(['#929d99','#b2b8aa','#879590','#c1c4b4','#b5bcb1','#84948f','#cbd0bf','#d6d7c7'][row])
          .multiplyScalar(.87+.14*rand())
        triangle(last[j],last[i],rim[i],ink);triangle(last[j],rim[i],rim[j],ink)
      }
      last=rim
    }
    const center=new T.Vector3(cx,base+.044,cz)
    for(let i=0;i<n;i++)triangle(last[(i+1)%n],last[i],center,new T.Color('#bec4af').multiplyScalar(.96+.04*rand()))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  const mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
