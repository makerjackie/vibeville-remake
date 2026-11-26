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
  [-2, '#acae9f'], [.54,'#c0bfa8'], [.91,'#878f84'], [1.02,'#b8bba7'],
  [1.64,'#c4c2aa'], [2.03,'#8d9386'], [2.15,'#b5b9a8'], [2.69,'#c7c5ac'],
  [3.02,'#838c80'], [3.15,'#b7bcaa'], [3.7,'#c5c4ab'], [4.11,'#bfc2aa'],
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
    [-1.97,4.54,.88,1.53,-1.60,.19],
    [-1.58,4.53,2.62,1.19,-1.47,.08],
    [-.83,4.32,2.91,1.12,-1.65,-.06],
    [.06,4.30,2.97,1.29,-1.54,-.13],
    [.75,4.37,2.81,1.26,-1.54,-.03],
    [1.38,4.65,2.17,1.35,-1.69,.12],
    [1.88,4.87,.96,1.63,-1.79,.32],
    [2.25,4.73,-.42,1.56,-1.81,.29],
    [3.05,4.20,-.41,1.43,-1.60,.01],
    [3.70,3.78,-.46,1.57,-1.53,-.21],
    [4.32,2.56,-.40,1.22,-1.50,-.47],
    [4.96,1.80,-.48,.98,-1.21,-.58],
  ]
  const sections:Section[]=raw.map(([x,crest,soffit,front,back,fold])=>({x,crest,soffit,front,back,fold}))
  function position(s:Section,high:boolean,back:boolean):FacePoint{
    const y=high?s.crest+(back?-.15:0):s.soffit+(back&&s.soffit>0?-.21:0)
    const x=s.x+(back?.22:0)+(high?.09:-.06)
    const z=(back?s.back:s.front)+(high?(back?.07:-.32):0)
    return {x,y,z,level:y-s.fold+(back?.16:0)}
  }
  function xyz(p:FacePoint):V{return [p.x,p.y,p.z]}
  const shades=[.96,.97,.89,1.04,.97,.88,1,.96,.99,.95,1.04,.93,1.02,.95,.97,.92]
  for(let i=1;i<sections.length;i++) {
    const a=sections[i-1],b=sections[i]
    for(const back of [false,true]){
      let polygon=[position(a,false,back),position(b,false,back),position(b,true,back),position(a,true,back)]
      if(back)polygon=polygon.reverse()
      for(let j=0;j<beds.length;j++){
        const [start,pigment]=beds[j], end=beds[j+1]?.[0]??9
        const clipped=trim(trim(polygon,start,true),end,false)
        face(clipped.map(xyz),pigment,shades[i-1]*(back?.92:1))
      }
    }
    const f0=xyz(position(a,true,false)),f1=xyz(position(b,true,false)),b0=xyz(position(a,true,true)),b1=xyz(position(b,true,true))
    // A shallow hump and an inset, broken turf lip leave limestone visible around it.
    const cap=(q:V):V=>[q[0],q[1]+.12,q[2]*.73]
    face([f0,f1,cap(f1),cap(f0)],'#b5b69a',shades[i-1])
    face([cap(f0),cap(f1),cap(b1),cap(b0)],i%4===0?'#748a44':'#6d8441',shades[i-1])
    face([cap(b0),cap(b1),b1,b0],'#969b7c')
    face([xyz(position(a,false,true)),xyz(position(b,false,true)),xyz(position(b,false,false)),xyz(position(a,false,false))],'#7b8279',shades[i-1])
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
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true,side:T.DoubleSide}))
  group.userData.keep=true
  paintMaterial(mesh.material,'stone')
  mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh)
  return group
}
