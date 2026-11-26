import * as T from 'three'
import {paintMaterial} from './pigment'

interface Section {
  x: number
  crest: number
  soffit: number
  front: number
  back: number
  fold: number
}
interface FacePoint { x: number; y: number; z: number; level: number }
type V = [number,number,number]

// Folded bedding planes cross several facets and terminate at the edge of the tunnel.
const beds = [
  [-2, '#a9b2af'], [.54,'#cad0c5'], [.91,'#899894'], [1.02,'#bdc7bf'],
  [1.64,'#c6d0ca'], [2.03,'#929e9b'], [2.15,'#c0c8c1'], [2.69,'#ccd1c3'],
  [3.02,'#869792'], [3.15,'#bbc6c0'], [3.7,'#d2d5ca'], [4.11,'#c5cec8'],
] as const

function trim(poly:FacePoint[], level:number, above:boolean) {
  const out:FacePoint[]=[]
  for(let i=0;i<poly.length;i++){
    const a=poly[(i+poly.length-1)%poly.length], b=poly[i]
    const keepA=above?a.level>=level:a.level<=level, keepB=above?b.level>=level:b.level<=level
    if(keepA!==keepB) {
      const t=(level-a.level)/(b.level-a.level)
      out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,level})
    }
    if(keepB)out.push(b)
  }
  return out
}

export function cragArch():T.Group {
  const group=new T.Group();group.name='Limestone sea arch'
  const positions:number[]=[],colors:number[]=[],uv:number[]=[]
  function face(points:V[],color:string,shade=1) {
    const c=new T.Color(color).multiplyScalar(shade)
    for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]) {
      positions.push(...p);colors.push(c.r,c.g,c.b);uv.push(p[0]*.17+p[2]*.09,p[1]*.21)
    }
  }
  const raw=[
    [-5.30,1.13,-.46,1.04,-.93,-.86],
    [-4.60,1.82,-.42,1.56,-1.30,-.48],
    [-3.85,2.64,-.42,1.47,-1.51,-.17],
    [-3.13,4.55,-.38,1.62,-1.56,.27],
    [-2.46,4.76,-.30,1.45,-1.72,.28],
    [-1.97,4.88,.88,1.53,-1.60,.19],
    [-1.58,4.94,2.62,1.19,-1.47,.08],
    [-.83,4.70,2.91,1.12,-1.65,-.06],
    [.06,4.52,2.97,1.29,-1.54,-.13],
    [.75,4.37,2.81,1.26,-1.54,-.03],
    [1.38,4.33,2.17,1.35,-1.69,.12],
    [1.88,4.43,.96,1.63,-1.79,.32],
    [2.25,4.20,-.42,1.56,-1.81,.29],
    [3.05,4.07,-.41,1.43,-1.60,.01],
    [3.70,3.78,-.46,1.57,-1.53,-.21],
    [4.32,2.56,-.40,1.22,-1.50,-.47],
    [4.96,1.80,-.48,.98,-1.21,-.58],
  ]
  const sections:Section[]=raw.map(([x,crest,soffit,front,back,fold])=>({x,crest,soffit,front,back,fold}))
  function point(s:Section,t:number,back:boolean):FacePoint{
    const bottom=s.soffit-(back&&s.soffit>0?.26:0)
    const y=bottom+(s.crest-(back?.19:0)-bottom)*t
    const lean=Math.max(0.,1.-Math.abs(s.x+2.7)*.45)*.88
    const x=s.x+(back?.19:0)+lean*(t-.57)+.13*Math.sin(s.x*.91+t*3.1)
    const rib=.39*Math.sin(s.x*2.75+t*.87)+.23*Math.sin(s.x*.97-t*2.1)
    const depth= Math.sin(t*Math.PI)*(.54+rib)+rib*.54-t*.38
    const z=back?s.back-depth*.71:s.front+depth
    return {x,y,z,level:y-s.fold-.11*s.x+.24*Math.sin(s.x*.69+t*.6)+(back?.18:0)}
  }
  const position=(s:Section,high:boolean,back:boolean)=>point(s,high?1:0,back)
  function xyz(p:FacePoint):V{return [p.x,p.y,p.z]}
  const shades=[.96,.97,.89,1.04,.97,.88,1,.96,.99,.95,1.04,.93,1.02,.95,.97,.92]
  for(let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i]
    for(const back of [false,true]){
      const heights=[0,.32,.67,1]
      for(let row=1;row<heights.length;row++){
        const f=point(a,heights[row-1],back),g=point(b,heights[row-1],back)
        const h=point(b,heights[row],back),k=point(a,heights[row],back)
        const facets=(i+row)%2?[[f,g,k],[g,h,k]]:[[f,g,h],[f,h,k]]
        for(let side=0;side<facets.length;side++){
          const polygon=back?facets[side].reverse():facets[side]
          for(let j=0;j<beds.length;j++){
            const [start,pigment]=beds[j],end=beds[j+1]?.[0]??9
            const clipped=trim(trim(polygon,start,true),end,false)
            const fracture=.96+.09*Math.sin(i*1.36+row*.96)+side*.021
            const narrow=j===2||j===5||j===8
            const fade=.29+.25*Math.sin(i*.64+row*.23+j*.82)
            const stone=narrow?'#'+new T.Color(pigment).lerp(new T.Color('#c3c9c0'),fade).getHexString():pigment
            face(clipped.map(xyz),stone,shades[i-1]*fracture*(back?.87:1))
          }
        }
      }
    }
    const f0=xyz(position(a,true,false)),f1=xyz(position(b,true,false)),b0=xyz(position(a,true,true)),b1=xyz(position(b,true,true))
    // A shallow hump and an inset, broken turf lip leave limestone visible around it.
    const cap=(q:V):V=>[q[0],q[1]+.12,q[2]*.73]
    face([f0,f1,cap(f1),cap(f0)],'#b5b69a',shades[i-1])
    face([cap(f0),cap(f1),cap(b1),cap(b0)],i%4===0?'#748a44':'#6d8441',shades[i-1])
    face([cap(b0),cap(b1),b1,b0],'#969b7c')
    const left=xyz(position(a,false,false)),right=xyz(position(b,false,false))
    const inset=(p:V):V=>[p[0]-.06,p[1]+.14,p[2]-.41]
    face([right,left,inset(left),inset(right)],'#adb7b2',shades[i-1])
    face([xyz(position(a,false,true)),xyz(position(b,false,true)),inset(right),inset(left)],'#73858b',shades[i-1])
  }
  for(const i of [0,sections.length-1]){
    const s=sections[i]
    const points=[position(s,false,false),position(s,true,false),position(s,true,true),position(s,false,true)].map(xyz)
    face(i===0?points:points.reverse(),'#aaae9f')
  }
  let seed=1432
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function shard(x:number,z:number,w:number,h:number,d:number) {
    const n=5+Math.floor(rand()*2), a=rand()*Math.PI
    const bottom:V[]=[], shoulder:V[]=[],top:V[]=[]
    for(let j=0;j<n;j++){
      const angle=a+j*2*Math.PI/n,r=.76+rand()*.28, dx=Math.cos(angle)*w*r/2,dz=Math.sin(angle)*d*r/2
      bottom.push([x+dx,-.44,z+dz])
      shoulder.push([x+dx*(1.01+rand()*.12),h*(.41+rand()*.29),z+dz])
      top.push([x+dx*.62-.11,h*(.78+rand()*.23),z+dz*.73-.06])
    }
    for(let j=0;j<n;j++){
      const k=(j+1)%n, shade=.87+rand()*.16
      face([bottom[k],bottom[j],shoulder[j],shoulder[k]],'#aeb2a4',shade)
      face([shoulder[k],shoulder[j],top[j],top[k]],'#c6c5af',shade)
    }
    face(top.reverse(),'#c9c6ad')
  }
  for(const s of [-1,1])for(let j=0;j<13;j++){
    const x=s*(2.18+rand()*3.15), z=.79+rand()*1.09
    shard(x,z,.42+rand()*.93,(.22+rand()*1.13)*(1-Math.max(0,Math.abs(x)-4.8)*.51),.46+rand()*.63)
  }
  // Larger fall blocks weather out as inclined buttresses at either portal cheek.
  for(const side of [-1,1])for(let j=0;j<5;j++){
    const x=side*(2.32+j*.56),z=.85+rand()*.49
    shard(x,z,1.05+rand()*.68,(2.38+.52*rand())*(1-j*.13),1.76+rand()*.48)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:T.DoubleSide}))
  group.userData.keep=true
  paintMaterial(mesh.material,'stone')
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
  return group
}
