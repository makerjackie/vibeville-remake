import * as T from 'three'
import {noise} from '../geometry'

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
  ctx.fillStyle='#d3d9d6';ctx.fillRect(0,0,c.width,c.height)
  // Discontinuous ochre outcrops intersect the greener slopes in long ribbons.
  for(let j=0;j<22;j++) {
    const height=13+r()*37, center=r()*512, skew=(r()-.5)*.08,phase=r()*6
    const wave=(x:number)=>center+skew*(x-512)+13.4*Math.sin(x/195+phase)+5.7*Math.cos(x/82+phase)
    for(let i=0;i<13;i++) {
      const x=r()*1190-110,w=14+Math.pow(r(),1.2)*192, h=(.1+.9*r())*height
      ctx.beginPath();ctx.moveTo(x,wave(x));ctx.lineTo(x+w*.26,wave(x+w*.26)-h*.27)
      ctx.lineTo(x+w*.69,wave(x+w*.69)-h*.24);ctx.lineTo(x+w,wave(x+w))
      ctx.lineTo(x+w*.56,wave(x+w*.56)+h*.58);ctx.lineTo(x+w*.17,wave(x+w*.17)+h*.66);ctx.closePath()
      ctx.fillStyle=j%5===0?'rgba(101,123,143,.36)':j%5<3?'rgba(171,167,143,.48)':'rgba(255,240,199,.64)'
      ctx.fill()
    }
  }
  // Broken edges of exposed beds: broad ochre blades over a cool underpainting,
  // with a thin unpainted channel between bristles. Group them along the fold.
  for(let i=0;i<165;i++){
    const x=r()*c.width,y=r()*c.height,tilt=(r()-.5)*.32+.13*Math.sin(y*.026)
    const sunny=r()>.43,length=22+95*r(),width=3+8*r()
    const marks=Array.from({length:2+Math.floor(r()*4)},(_,k)=>({
      start:(r()-.5)*length*.73, row:k*(width*.8+1.4), w:length*(.38+r()*.75),
      h:width*(.43+r()*.77),bend:(r()-.45)*width*1.2
    }))
    for(const ox of [0,x<c.width/2?c.width:-c.width])for(const oy of [0,y<c.height/2?c.height:-c.height]){
      if((ox && x>165 && x<c.width-165) || (oy && y>75 && y<c.height-75))continue
      ctx.save();ctx.translate(x+ox,y+oy);ctx.rotate(tilt)
      for(const m of marks){
        const {w,h,bend}=m
        ctx.save();ctx.translate(m.start,m.row)
        ctx.fillStyle=sunny?'rgba(255,233,177,.78)':'rgba(108,142,146,.67)'
        ctx.beginPath();ctx.moveTo(0,h*.4);ctx.lineTo(w*.14,-h*.5)
        ctx.quadraticCurveTo(w*.44,-h+bend,w*.81,-h*.52+bend)
        ctx.lineTo(w,-h*.35+bend);ctx.lineTo(w*.86,h*.30+bend);ctx.lineTo(w*.62,h*.56+bend)
        ctx.lineTo(w*.39,h*.54);ctx.lineTo(w*.26,h*.88);ctx.closePath();ctx.fill()
        ctx.fillStyle=sunny?'rgba(255,246,206,.77)':'rgba(174,185,166,.50)'
        ctx.beginPath();ctx.moveTo(w*.10,-h*.25);ctx.quadraticCurveTo(w*.41,-h+ bend,w*.70,-h*.60+bend)
        ctx.lineTo(w*.49,-h*.32+bend);ctx.closePath();ctx.fill();ctx.restore()
      }
      ctx.restore()
    }
  }
  grain=new T.CanvasTexture(c);grain.colorSpace=T.SRGBColorSpace
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=2
  return grain
}

export function horizon(id:'tern'|'saffron'):T.Group {
  const group=new T.Group();group.name='Headlands and distant ranges'
  const points:number[]=[],uv:number[]=[],colors:number[]=[],indices:number[]=[],pigment:number[]=[]
  const greenFoot=new T.Color('#39715b'),greenTop=new T.Color('#6d985b'),sunGrass=new T.Color('#c4bc8f')
  const violetFoot=new T.Color('#7f759d'),violetTop=new T.Color('#b09bc0'),paleRock=new T.Color('#c1b7c8')
  const conifer=new T.Color('#526b51'),palePine=new T.Color('#6b7e5b')
  const rearTurn=id==='tern'?0:-.52
  const ridges:Massif[]=[
    {profile:farSkyline,distance:111,depth:27,turn:rearTurn,green:false},
    {profile:escarpment,distance:82,depth:25,turn:id==='tern'?rearTurn:.38,green:true,treeLine:true},
    {profile:islets.map(([x,y])=>[x*.68,y*.94]),distance:86,depth:13,turn:id==='tern'?-1.15:1.43,green:true},
    {profile:islets,distance:117,depth:15,turn:2.70,green:false},
    {profile:islets.map(([x,y])=>[x*.59,y*.69]),distance:105,depth:15,turn:-2.29,green:true}
  ]
  const r=rng(13103)
  for(const ridge of ridges){
    const {profile,depth,distance,turn,green}=ridge, cos=Math.cos(turn),sin=Math.sin(turn)
    const low=profile[0][0],high=profile[profile.length-1][0], nx=Math.ceil((high-low)/(green?2.05:3.45))
    const rows=green?15:10, start=points.length/3
    const amplification=id==='tern'?1:.79
    const crestAt=(x:number)=>Math.max(-1.4,(sample(profile,x)+.20*Math.sin(x*1.1)+.15*Math.sin(x*2.46))*amplification)
    const ink=(x:number,y:number,z:number,c:T.Color,u:number,v:number)=>{
      points.push(x*cos-z*sin,y,x*sin+z*cos)
      colors.push(c.r,c.g,c.b);uv.push(u,v);pigment.push(green?1:.42)
    }
    function crestDepth(x:number) {
      return -distance-4.2*Math.sin(x*.085+.84)-2.2*Math.sin(x*.198)
    }
    for(let j=0;j<=rows;j++)for(let i=0;i<=nx;i++){
      const t=j/rows,core=Math.sin(t*Math.PI)
      const x=T.MathUtils.lerp(low,high,i/nx)+(i===0||i===nx?0:(r()-.5)*.86*core)
      const crest=crestAt(x)
      // Two oblique fold systems form drainage saddles between projecting ribs.
      const ribs=1.-2.*Math.abs(Math.sin(x*.168+t*2.4+.62*Math.sin(x*.077)))
      const ravine=.54*ribs+.26*Math.sin(x*.35-t*2.7)+.18*Math.cos(x*.73+t)
      const stratum=t*(green?5.2:3.3)+.20*Math.sin(x*.14)+.13*Math.sin(x*.25+t)
      const lip=stratum-Math.floor(stratum)
      const step=(lip<.72?.26*lip:.187-(lip-.72)*.67)-.092
      const y=-1.7+(crest+1.7)*(Math.pow(t,green?.72:.85)+step*core*.54)+ravine*core*(green?1.49:2.20)
      const xx=x+core*(.65*Math.sin(x*.42+t)+.62*Math.sin(x*.18-t*2.3))
      const z=crestDepth(x)+depth*(1-t)+ravine*(1.55+6.25*core)+step*core*2.2
      const c=(green?greenFoot:violetFoot).clone().lerp(green?greenTop:violetTop,.16+.76*t)
      const layer=y*(green?.74:.58)+x*.10+.78*Math.sin(x*.17)+.45*ravine
      const bed=.5+.5*Math.sin(layer)
      const exposed=Math.pow(bed,green?4.0:3.3)*(.42+.60*noise(x*.12,t*6.1))
      c.lerp(green?sunGrass:paleRock,exposed)
      c.multiplyScalar(.92+.14*ribs+.11*ravine+(r()-.4)*.064)
      ink(xx,y,z,c,xx/55,y/(green?18:24)+.067*Math.sin(x*.17)+ravine*.024)
      if(i&&j) {
        const d=start+j*(nx+1)+i,b=d-nx-1
        if((i+j)%2)indices.push(b-1,b,d-1,b,d,d-1)
        else indices.push(b-1,b,d,b-1,d,d-1)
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
  geometry.setAttribute('bedPigment',new T.Float32BufferAttribute(pigment,1))
  geometry.setIndex(indices);geometry.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({vertexColors:true,map:alpineBrush(),side:T.DoubleSide})
  // Height haze is lighter beyond the low maritime fog bank at the waterline.
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float bedPigment; varying float bedInk;\n'+shader.vertexShader
    shader.vertexShader=shader.vertexShader.replace('#include <fog_vertex>',`bedInk=bedPigment;
      #include <fog_vertex>
      #ifdef USE_FOG
        vFogDepth *= mix(1.15,0.97,smoothstep(0.0,16.0,position.y));
      #endif`)
    shader.fragmentShader='varying float bedInk;\n'+shader.fragmentShader
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float exposedBed=smoothstep(.09,.38,diffuseColor.r-diffuseColor.b)*bedInk;
      diffuseColor.rgb=mix(vec3(.70,.71,.76),diffuseColor.rgb,bedInk);`).replace('#include <color_fragment>',`#include <color_fragment>
      vec3 ochre=vec3(1.34,1.10,.71)*dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
      diffuseColor.rgb=mix(diffuseColor.rgb,ochre,.65*exposedBed);`)
  }
  group.add(new T.Mesh(geometry,mat));return group
}
