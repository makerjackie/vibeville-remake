import * as T from 'three'
import {groundMaterial} from './assets/ground-paint'
import {clamp,hash,noise,random,smooth,triangles} from './geometry'
import type {Village, Lighting} from './presets'

export const shore=(id:Village,x:number)=>id==='tern'?10.3+.8*Math.sin(x*.38)+.85*Math.sin(x*.18+.1):11.1+.94*Math.sin(x*.38+1)+.95*Math.sin(x*.15)+Math.max(0,x)*.29
const inlandShape=(x:number,z:number)=>27-Math.hypot(x*.85,(z+5)*1.20)
export function creek(z:number){return -5.7+1.05*Math.sin((z-3)*.37)}
function rawHeight(id:Village,x:number,z:number):number {
  const n=noise(x*.56,z*.56)*.16+noise(x*.18+9,z*.18)*.33
  const edge=Math.min(shore(id,x)-z,inlandShape(x,z)*1.1)
  const slope=id==='tern'?1.02+.30*Math.sin(x*.29-z*.2)+1.24*smooth(2,14,-z)+1.1*noise(x*.11,z*.14):
    1.16+.25*Math.sin(x*.26-z*.26)+3.85*Math.exp(-((x+1.9)**2/64+(z+6.8)**2/48))+1.9*smooth(3,16,-z)+1.1*Math.exp(-((x+9)**2/39+(z+3)**2/35))
  let y=Math.min( edge*(.37+.06*Math.sin(x*.42))-.24+n*.48, slope+n)
  if(id==='tern'){
    const front=16.6+3.55*Math.exp(-((x-2)**2)/72)+.57*Math.sin(x*.45)+.095*x
    const other=Math.min((z-front)*.45+n*.3,2.5+n*.7, (31-Math.hypot((x+2)*.82,(z-30)*1.35))*.55)
    y=Math.max(y,other)
  }else if(z<13&&z>-8){
    const dist=Math.abs(x-creek(z))-.76-smooth(-4,10,z)*.65
    const stream=dist*.95-.48+n*.36+Math.max(0,-z-2)*.74
    y=T.MathUtils.lerp(y,Math.min(y,stream),smooth(-8,-5,z))
  }
  if(id==='saffron' && z<5.15 && z> -5.7) {
    const k=clamp((4.39-z)/5.23),k2=clamp((-.84-z)/3.88)
    const center=T.MathUtils.lerp(-3.74,-4.77,k)+2.25*k2
    const grade=1.52+1.91*k+1.97*k2
    y=Math.max(y,grade-.08-Math.max(0,Math.abs(x-center)-.76)*1.86)
  }
  return Math.max(-4,y)
}
// Compact the soil into terraces before laying foundations and sowing the flat farm rows.
const pads:Record<Village,number[][]>={
  tern:[[2.9,1.8,1.28,1.09],[-2.87,3.2,1.59,1.28],[-7.73,-.32,2.05,1.02],[7.3,1.15,1.94,1.34]],
  saffron:[[-12.25,4.7,2.79,1.76],[-13.95,8.5,2.59,.91],[-1.63,.98,2.46,1.21],[-8.8,-.85,1.32,1.18],[7.55,7.20,2.28,1.52],[2.08,5.04,1.71,1.51],[11.45,1.2,1.15,1.15]]
}
for(const id of ['tern','saffron'] as const)for(const p of pads[id])p.push(rawHeight(id,p[0],p[1]))
export function height(id:Village,x:number,z:number){
  const y=rawHeight(id,x,z)
  for(const [cx,cz,rx,rz,level] of pads[id]){
    const edge=Math.max(Math.abs(x-cx)-rx,Math.abs(z-cz)-rz)
    if(edge<.65)return T.MathUtils.lerp(level,y,smooth(-.07,.65,edge))
  }
  return y
}
export type Route=[number,number,number,number,number]
export const routes:Record<Village,Route[]>={
  tern:[[1.75,10,1.8,4.7,.86],[2.9,4.5,1.8,5.3,.98],[1.8,5.3,-3,5,.74],[-3,5,-8,.5,.69],[1.8,7.4,7.5,8.1,.5]],
  saffron:[[0,11,0,6.6,.92],[0,6.6,-5.7,5.4,.8],[0,6.7,7,6.8,1],[7,6.8,12,2,.8],[-5.7,5.5,-10,3.7,.7],[-4.1,4,-3,-4,.74],[1.1,5.3,2.8,-1.2,.72],[8.8,6,8.9,-1.5,.6]]
}
export function pathFactor(id:Village,x:number,z:number){
  let result=0
  for(const [ax,az,bx,bz,w] of routes[id]){
    const dx=bx-ax,dz=bz-az,k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))
    result=Math.max(result,1-smooth(w*.67,w*1.5,Math.hypot(x-ax-k*dx,z-az-k*dz)))
  }return result
}
const grassColors=['#477638','#5e853b','#72963e','#81a048'].map(c=>new T.Color(c))
const sand=new T.Color('#e6cd9f'),wet=new T.Color('#abb5a7'),soil=new T.Color('#ad9172'),stone=new T.Color('#acae9e')
export function ground(id:Village,contact:(x:number,z:number)=>number){
  const pos:number[]=[],cols:number[]=[],uv:number[]=[],idx:number[]=[],surfaces:number[]=[]
  const r=random(id==='tern'?512:226),step=.37,nx=198,nz=183
  for(let i=0;i<=nz;i++)for(let j=0;j<=nx;j++){
    const x=(j-nx*.5+(r()-.5)*.48)*step,z=(i-nz*.47+(r()-.5)*.48)*step
    const y=height(id,x,z),n=noise(x*.35,z*.35),near=shore(id,x)-z
    const grass=smooth(.47,.77,y+n*.53-.17),path=pathFactor(id,x,z)
    const c=wet.clone().lerp(sand,smooth(-.45,.35,y)).lerp(grassColors[Math.min(3,Math.floor(n*4))],grass)
    if(id==='saffron'){
      const cliff=Math.abs(height(id,x-.27,z)-height(id,x+.27,z))+Math.abs(height(id,x,z+.27)-height(id,x,z-.27))
      const bluff=1-smooth(.66,1.10,Math.hypot((x+3.2)/4.75,(z+2.64)/6.4))
      const exposed=Math.max(bluff*smooth(.19,.69,n+.18),smooth(.32,.79,cliff)*smooth(.6,2.5,y)*smooth(3,7,near))
      const band=Math.sin(y*12.5+x*.28+n*.79)
      c.lerp(stone.clone().multiplyScalar(.91+.11*band-.16*smooth(.74,.95,band)),exposed)
    }
    c.lerp(soil,path*.95);c.multiplyScalar((.86+n*.18+r()*.05)*contact(x,z))
    surfaces.push(grass,path);pos.push(x,y,z);cols.push(c.r,c.g,c.b);uv.push(x*.44,z*.44)
    if(i&&j){const a=i*(nx+1)+j,b=a-nx-1;idx.push(a-1,a,b-1,a,b,b-1)}
  }
  const g=triangles(pos,cols,uv);g.setIndex(idx);g.computeVertexNormals()
  g.setAttribute('surface',new T.Float32BufferAttribute(surfaces,2))
  const m=new T.Mesh(g,groundMaterial());m.receiveShadow=true
  return m
}
export function elevationTexture(id:Village) {
  const size=384,extent=88,data=new Uint8Array(size*size*4)
  for(let i=0;i<size;i++)for(let j=0;j<size;j++){
    const y=height(id,((j+.5)/size-.5)*extent,((i+.5)/size-.5)*extent)
    const k=(i*size+j)*4;data[k]=Math.round(clamp((y+3)/10)*255);data[k+3]=255
  }
  const map=new T.DataTexture(data,size,size);map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;return map
}
// Break up grass and beach edges with individual faceted stones and partially buried strata.
export function stones(id:Village){
  const r=random(id==='tern'?3759:7291),geometry=new T.IcosahedronGeometry(1,0)
  const pos=geometry.getAttribute('position'),colors:number[]=[]
  for(let i=0;i<pos.count;i+=3){const c=new T.Color('#e0dfcf').multiplyScalar(.83+r()*.22);for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)}
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const material=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1})
  const items:{x:number,y:number,z:number,s:number[],a:number,c:T.Color}[]=[]
  function cluster(x:number,z:number,n:number,size:number){
    for(let j=0;j<n;j++){
      const xx=x+(r()-.5)*size*3.2,zz=z+(r()-.5)*size*2.3
      const h=height(id,xx,zz),k=size*(.17+Math.pow(r(),1.3)*1.05)
      if(h<-1.4)continue
      items.push({x:xx,y:h+k*.12,z:zz,s:[k*(.8+r()),k*(.35+r()*.55),k*(.5+r()*.5)],a:r()*6.28,c:new T.Color().setHSL(.10+r()*.04,.035+r()*.13,.61+r()*.22)})
    }
  }
  for(let i=0;i<31;i++){const x=-29+58*r();cluster(x,shore(id,x)+r()*.8,2+Math.floor(r()*6),.32+r()*.68)}
  if(id==='saffron'){
    for(let z=-4;z<11;z+=1.8)cluster(creek(z)+(r()<.5?-1.6:1.6),z,4,.65)
    for(let i=0;i<14;i++)cluster(-3+r()*5,-4+r()*4.5,2,.44)
  }
  for(let i=0;i<210;i++)cluster((r()-.5)*46,-8+r()*19,1,.08+r()*.18)
  const m=new T.InstancedMesh(geometry,material,items.length),ob=new T.Object3D()
  items.forEach(({x,y,z,s,a,c},i)=>{ob.position.set(x,y,z);ob.rotation.set(Math.sin(a)*.16,a,Math.cos(a)*.18);ob.scale.fromArray(s);ob.updateMatrix();m.setMatrixAt(i,ob.matrix);m.setColorAt(i,c)})
  m.castShadow=m.receiveShadow=true;return m
}
// Build each cloud from a single scalloped envelope, so intersecting puff seams never show.
function cumulus() {
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[]
  const patches=[[-95,18,-37,13,4,4.7],[-93,15,-69,10,3.4,4.1],[-113,22,-3,14.5,5.2,5],[-57,20,-105,13,3.8,4.6],[61,23,-112,15,4.4,4.9],[82,19,53,12,3.9,4]]
  const r=random(20734)
  for(const [cx,cy,cz,wx,hy,dz] of patches){
    const start=vertices.length/3,turn=Math.atan2(-cx,-cz)
    const lumps=Array.from({length:11},(_,i)=>({x:(i/10-.5)*1.87,z:(r()-.5)*.62,r:.22+r()*.30,h:.31+r()*.63}))
    const nx=52,nz=25
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const x=i/nx*2.46-1.23,z=j/nz*2.08-1.04
      let depth=0
      for(const k of lumps){const v=1-((x-k.x)/k.r)**2-((z-k.z)/(k.r*1.7))**2;if(v>0)depth=Math.max(depth,k.h*Math.sqrt(v))}
      const ripple=.14*noise(x*10+cx,z*10+cz)+.06*Math.sin(x*15-z*11)
      const h=depth*(.9+ripple)
      const px=x*wx,pz=z*dz
      vertices.push(cx+px*Math.cos(turn)+pz*Math.sin(turn),cy+h*hy,cz-px*Math.sin(turn)+pz*Math.cos(turn))
      const c=new T.Color('#adc3c1').lerp(new T.Color('#fff8da'),smooth(.02,.59,h+.16*z))
      colors.push(c.r,c.g,c.b)
      if(i&&j&&h>.015){const v=start+j*(nx+1)+i;indices.push(v-1,v,v-nx-2,v,v-nx-1,v-nx-2)}
    }
  }
  const g=triangles(vertices,colors);g.setIndex(indices);g.computeVertexNormals()
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
  const mesh=new T.Mesh(g,mat)
  mesh.renderOrder=-5
  return mesh
}
export function atmosphere(){
 const dome=new T.Mesh(new T.SphereGeometry(220,36,18),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,fog:false,uniforms:{top:{value:new T.Color()},horizon:{value:new T.Color()},cloud:{value:new T.Color()},moon:{value:0},uTime:{value:0}},
 vertexShader:'varying vec3 dir; void main(){ dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
 fragmentShader:`varying vec3 dir;uniform vec3 top,horizon,cloud;uniform float moon,uTime;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(dir);float h=d.y;
 vec3 c=mix(horizon,top,smoothstep(-.04,.66,h));
 vec2 p=d.xz/max(.032,h+.047)*1.75+vec2(4.,uTime*.003);
 float v=.55*n(p)+.28*n(p*2.1)+.12*n(p*4.3)+.05*n(p*8.3);
 float shape=smoothstep(.56,.625,v)*smoothstep(.055,.18,h);
 c=mix(c,cloud*(.88+.14*smoothstep(.56,.72,v)),shape*(.45-moon*.21));
 float dist=distance(d,normalize(vec3(-.27058,.15048,-.95086)));
 c=mix(c,vec3(.98,.89,.64),moon*(1.-smoothstep(.032,.034,dist)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 }))
 dome.renderOrder=-10
 const sky=new T.Group(),banks=cumulus();sky.add(dome,banks)
 return {mesh:sky,setTime(t:Lighting){
   banks.visible=t!=='night'
   banks.material.color.set(t==='day'?'#fff9e9':t==='dusk'?'#d89e8e':'#46556b')
   const u=dome.material.uniforms
   u.top.value.set(t==='day'?'#83c3d2':t==='night'?'#2c3a59':'#e78e75')
   u.horizon.value.set(t==='day'?'#c4e3d2':t==='night'?'#576a82':'#f3c89c')
   u.cloud.value.set(t==='day'?'#fff3ce':t==='night'?'#708098':'#f9cea4')
   u.moon.value=t==='night'?1:0
 },update(t:number){dome.material.uniforms.uTime.value=t}}
}
