import * as T from 'three'

type Knot = [number, number]
type Massif = { profile: Knot[]; distance: number; depth: number; turn: number; green: boolean; treeLine?: boolean }
const farSkyline:Knot[]=[
  [-110,-1],[-96,1.4],[-89,6],[-82,8],[-79,12.8],[-74,8.4],[-70,8.9],
  [-66,6.8],[-61,5.7],[-56,6.0],[-49,5.5],[-42,2.6],[-37,3.4],[-32,11],
  [-28,14],[-24,20],[-20,17.7],[-18,18.5],[-16,17.9],[-12,25.8],
  [-8,24.4],[-5,21],[-1,15.8],[5,13.9],[10,8.1],[21,5.2],[32,2.2],
  [37,2.9],[41,7.2],[47,10.1],[51,9.1],[54,9.5],[58,6.3],[62,7.5],
  [66,11.1],[74,13.0],[80,9],[84,10.3],[94,4.3],[103,2],[108,-1]
]
const escarpment:Knot[]=[
  [-42,-1],[-34,.4],[-27,2.4],[-24,4.4],[-20,5.5],[-17,7.4],[-15,7.8],
  [-12,10.5],[-9,11.4],[-7.5,12.6],[-5.2,12.2],[-2.4,13.2],[1,16.2],
  [3.8,15.6],[6,15.0],[7.6,14.3],[11,14.8],[15,13.5],[18.5,13.4],
  [21.8,12.6],[24.8,10.9],[26.0,8.6],[29.5,7.9],[31,5.2],[35,3],
  [37.2,1.6],[42,.5],[47,-1]
]
const islets:Knot[]=[[-34,-1],[-27,.5],[-22,.9],[-16,3],[-12,3.4],[-9,5.8],[-5,6.6],[-3,5.1],[1,5.3],[8,2.4],[14,1.9],[18,2.3],[24,.4],[29,-1]]

function sample(points:Knot[], x:number) {
  const i=points.findIndex(p=>p[0]>=x)
  if(i<=0)return points[i===0?0:points.length-1][1]
  const [a,b]=[points[i-1],points[i]]
  return T.MathUtils.lerp(a[1],b[1],(x-a[0])/(b[0]-a[0]))
}
const rng=(seed:number)=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
let grain:T.CanvasTexture|undefined

function alpineBrush() {
  if(grain)return grain
  const c=document.createElement('canvas');c.width=1024;c.height=512
  const ctx=c.getContext('2d')!,r=rng(5107)
  ctx.fillStyle='#e5e3db';ctx.fillRect(0,0,c.width,c.height)
  // Discontinuous ochre outcrops intersect the greener slopes in long ribbons.
  for(let j=0;j<40;j++) {
    const height=8+r()*13, center=r()*512, skew=(r()-.5)*.08,phase=r()*6
    const wave=(x:number)=>center+skew*(x-512)+3.4*Math.sin(x/180+phase)+2.2*Math.cos(x/79+phase)
    for(let i=0;i<13;i++) {
      const x=r()*1190-110,w=8+Math.pow(r(),1.4)*162, h=(.1+.9*r())*height
      ctx.beginPath();ctx.moveTo(x,wave(x));ctx.lineTo(x+w*.26,wave(x+w*.26)-h*.27)
      ctx.lineTo(x+w*.69,wave(x+w*.69)-h*.24);ctx.lineTo(x+w,wave(x+w))
      ctx.lineTo(x+w*.56,wave(x+w*.56)+h*.58);ctx.lineTo(x+w*.17,wave(x+w*.17)+h*.66);ctx.closePath()
      ctx.fillStyle=j%4===0?'rgba(117,118,118,.29)':j%4===1?'rgba(181,174,148,.45)':'rgba(255,242,201,.67)'
      ctx.fill()
    }
  }
  for(let i=0;i<3500;i++) {
    const x=r()*1024,y=r()*512,w=2+r()*12
    ctx.fillStyle=r()<.52?'rgba(101,122,112,.055)':'rgba(255,251,223,.13)'
    ctx.fillRect(x,y,w,.6+r()*1.3)
  }
  grain=new T.CanvasTexture(c);grain.colorSpace=T.SRGBColorSpace
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=2
  return grain
}

export function horizon(id:'tern'|'saffron'):T.Group {
  const group=new T.Group();group.name='Headlands and distant ranges'
  const points:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[]
  const greenFoot=new T.Color('#547764'),greenTop=new T.Color('#7f986a'),sunGrass=new T.Color('#adab72')
  const violetFoot=new T.Color('#66728c'),violetTop=new T.Color('#a18eb4'),paleRock=new T.Color('#aaa0b7')
  const conifer=new T.Color('#526b51'),palePine=new T.Color('#6b7e5b')
  const rearTurn=id==='tern'?0:-.14
  const ridges:Massif[]=[
    {profile:farSkyline,distance:111,depth:27,turn:rearTurn,green:false},
    {profile:escarpment,distance:82,depth:25,turn:rearTurn+(id==='tern'?0:.35),green:true,treeLine:true},
    {profile:islets,distance:90,depth:13,turn:1.43,green:true},
    {profile:islets,distance:117,depth:15,turn:2.70,green:false},
    {profile:islets.map(([x,y])=>[x*.59,y*.69]),distance:105,depth:15,turn:-2.29,green:true}
  ]
  const r=rng(13103)
  for(const ridge of ridges){
    const {profile,depth,distance,turn,green}=ridge, cos=Math.cos(turn),sin=Math.sin(turn)
    const low=profile[0][0],high=profile[profile.length-1][0], nx=Math.ceil((high-low)/1.24)
    const rows=green?15:11, start=points.length/3
    const amplification=id==='tern'?1:1.01
    const crestAt=(x:number)=>Math.max(-1.4,(sample(profile,x)+.20*Math.sin(x*1.1)+.15*Math.sin(x*2.46))*amplification)
    const ink=(x:number,y:number,z:number,c:T.Color,u:number,v:number)=>{
      points.push(x*cos-z*sin,y,x*sin+z*cos)
      colors.push(c.r,c.g,c.b);uv.push(u,v)
    }
    function crestDepth(x:number) {
      return -distance-4.2*Math.sin(x*.085+.84)-2.2*Math.sin(x*.198)
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,t=j/rows,x=T.MathUtils.lerp(low,high,u)
      const crest=crestAt(x), core=Math.sin(t*Math.PI)
      const frontRavine=.42*Math.cos(x*.29+t*1.4)+.27*Math.sin(x*.53-t*1.6)+.12*Math.cos(x*.87)
      const terrace=green?.047*Math.sin(t*33+x*.081)*core:0
      const y=-1.7+(crest+1.7)*(Math.pow(t,green?.70:.85)+terrace)+frontRavine*core*(green?.83:1.4)
      const xx=x+core*(.48*Math.sin(x*.42+t)+.47*Math.sin(x*.18-t*2.3))
      const z=crestDepth(x)+depth*(1-t)+frontRavine*(1.2+3.6*core)
      const c=(green?greenFoot:violetFoot).clone().lerp(green?greenTop:violetTop,.13+.83*t)
      const bed=.50+.5*Math.sin(y*.99+x*.089+Math.sin(x*.16))
      c.lerp(green?sunGrass:paleRock,green?Math.pow(bed,4)*.41:Math.pow(bed,3)*.25)
      c.multiplyScalar(.92+.10*Math.sin(x*.52+1.7*t)+.09*frontRavine+r()*.04)
      ink(xx,y,z,c,xx/43,y/(green?12:19)+.024*Math.sin(x*.20))
      if(i&&j) {
        const d=start+j*(nx+1)+i,b=d-nx-1
        indices.push(b-1,b,d,b-1,d,d-1)
      }
    }
    if(ridge.treeLine){
      for(let j=0;j<145;j++){
        const x=low+(high-low)*r(),y=crestAt(x)
        if(y<5||Math.sin(x*.60)<-.4||r()<.24)continue
        const h=.15+r()*.44,w=h*(.12+r()*.14),z=crestDepth(x)+.42*Math.cos(x*.29+1.4)+.27*Math.sin(x*.53-1.6)+.12*Math.cos(x*.87)
        const from=points.length/3,c=conifer.clone().lerp(palePine,r())
        ink(x-w,y-.06,z,c,.2,.2);ink(x+w,y-.06,z,c,.2,.2);ink(x,y+h,z,c,.2,.2)
        indices.push(from,from+1,from+2)
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:alpineBrush(),side:T.DoubleSide,flatShading:true})
  // Height haze is lighter beyond the low maritime fog bank at the waterline.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth *= mix(0.88,0.61,smoothstep(0.0,16.0,position.y));
      #endif`)
  }
  group.add(new T.Mesh(geometry,mat));return group
}
