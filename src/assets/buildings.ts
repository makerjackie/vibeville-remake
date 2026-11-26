import * as T from 'three'
import { paintedSurface } from './building-textures'

type V = [number, number, number]
type Skin = Parameters<typeof paintedSurface>[0]
type Mat = T.MeshStandardMaterial
const materials = new Map<string, Mat>()
const unit = new T.BoxGeometry()
const masonryBoxes = new Map<string,T.BoxGeometry>()
function masonryGeometry(w:number,h:number,d:number) {
  const key=[w,h,d].join(',')
  let geo=masonryBoxes.get(key)
  if(!geo){
    geo=unit.clone()
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++) {
      const side=Math.floor(i/4), a=side<2?d:w, b=side===2 || side===3?d:h
      uv.setXY(i,uv.getX(i)*a/2.65,uv.getY(i)*b/1.52)
    }
    masonryBoxes.set(key,geo)
  }
  return geo
}
const discs = new Map<number, T.CircleGeometry>()
const dark = '#27353a', timber = '#70482e', honey = '#b47c42', gold = '#d7a74e'
const slate = '#626a64', ivory = '#eadbb6', navy = '#284759', beamBlue = '#263c48'

function paint(color: string, skin?: Skin) {
  const key = color + (skin ?? '')
  let mat = materials.get(key)
  if (!mat) {
    mat = new T.MeshStandardMaterial({color: skin ? '#ffffff' : color, map: skin ? paintedSurface(skin, color) : null, roughness:.94})
    mat.userData.skin=skin
    materials.set(key,mat)
  }
  return mat
}
function object(parent: T.Group, geo: T.BufferGeometry, mat: Mat, x=0,y=0,z=0) {
  const mesh = new T.Mesh(geo,mat)
  mesh.position.set(x,y,z); mesh.castShadow=true;mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}
function box(parent: T.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:Mat) {
  const geo=mat.userData.skin==='stone'?masonryGeometry(w,h,d):unit
  const m=object(parent,geo,mat,x,y,z);m.scale.set(w,h,d)
  return m
}
function stick(p:T.Group,a:V,b:V,w:number,mat:Mat,depth=w) {
  const delta = new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const m=box(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,delta.length(),depth,mat)
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize())
  return m
}
function cylinder(p:T.Group,x:number,y:number,z:number,top:number,bottom:number,h:number,n:number,mat:Mat) {
  return object(p,new T.CylinderGeometry(top,bottom,h,n),mat,x,y,z)
}
function circle(p:T.Group,x:number,y:number,z:number,r:number,mat:Mat,verts=24) {
  let geo=discs.get(verts)
  if(!geo) {geo=new T.CircleGeometry(1,verts);discs.set(verts,geo)}
  const m=object(p,geo,mat,x,y,z);m.scale.setScalar(r);return m
}
function group(p:T.Group,x:number,y:number,z:number,rotation=0) {
  const g=new T.Group();p.add(g);g.position.set(x,y,z);g.rotation.y=rotation;return g
}
// Painted panels use real outlines, so angled views retain the stepped molding.
function panel(p:T.Group, points:number[][], mat:Mat, x=0,y=0,z=0) {
  const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)))
  return object(p,new T.ShapeGeometry(shape),mat,x,y,z)
}
function arch(p:T.Group,w:number,h:number,z:number,mat:Mat,y=0) {
  const r=w/2, shoulder=h-r
  const s=new T.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,shoulder)
  s.absarc(0,shoulder,r,0,Math.PI,false);s.lineTo(-r,0)
  return object(p,new T.ShapeGeometry(s,12),mat,0,y,z)
}
function sun(p:T.Group,x:number,y:number,z:number,r:number,ring=true) {
  if(ring) circle(p,x,y,z,r*1.17,paint(beamBlue))
  const rays:number[][]=[]
  for(let i=0;i<24;i++){
    const a=Math.PI*2*i/24, h=i%2?r*.65:r
    rays.push([Math.sin(a)*h,Math.cos(a)*h])
  }
  panel(p,rays,paint(gold),x,y,z+.003)
  circle(p,x,y,z+.006,r*.66,paint(beamBlue))
  circle(p,x,y,z+.009,r*.59,paint('#e7b65e'))
}
function windowGlass() {
  const mat=paint('#476c72')
  mat.userData.window=true
  return mat
}
function opening(p:T.Group,x:number,y:number,z:number,w:number,h:number,door=false,rotation=0) {
  const frame=group(p,x,y,z,rotation), edge=door?paint('#c4a16d'):paint('#d8bb83')
  arch(frame,w+.18,h+.11,.004,paint(dark))
  arch(frame,w+.105,h+.073,.009,edge)
  arch(frame,w,h,.015,door?paint('#684530','boards'):windowGlass())
  const shoulder=h-w/2
  box(frame,0,door?shoulder-.02:Math.min(shoulder,h*.58),.032,w,.045,.033,edge)
  if(door) {
    arch(frame,w*.84,w*.68,.023,paint('#563f32'),shoulder-.15)
    sun(frame,0,shoulder+.09,.028,w*.165,false)
    for(const f of [.25,.77]) {
      box(frame,-w*.235,f*shoulder,.032,w*.38,.035,.03,paint('#4c352a'))
      circle(frame,-w*.38,f*shoulder,.05,.026,paint(dark),8)
    }
    circle(frame,w*.31,h*.43,.055,.037,paint(gold),10)
  }else{
    box(frame,0,h*.5,.037,.042,h,.035,edge)
    box(frame,0,-.014,.04,w+.22,.085,.16,paint(honey))
    for (const sign of [-1,1]) {
      box(frame,sign*(w*.5+.14),shoulder*.5,0,.17,shoulder*.98,.065,paint('#45605a','boards'))
      box(frame,sign*(w*.5+.14),shoulder*.21,.042,.17,.031,.024,paint('#ad955e'))
    }
  }
}
function roof(p:T.Group,w:number,d:number,y:number,rise:number,color:string,gable:Mat) {
  const half=w/2, deep=d/2
  // Low flaring eaves bending into an almost straight upper pitch.
  const line:[[number,number],[number,number],[number,number],[number,number]]=[[0,rise],[.48*half,.43*rise],[.86*half,.085*rise],[half,0]]
  const gableOutline=[[-half,0],[0,0],[half,0],...line.slice(0,-1).reverse().map(([x,h])=>[x,h]),...line.slice(1).map(([x,h])=>[-x,h])]
  for(const s of [-1,1]) {
    const e=group(p,0,y,s*(deep-.22),s===1?0:Math.PI)
    panel(e,gableOutline,gable)
  }
  for(const side of [-1,1]) {
    const positions:number[]=[], uv:number[]=[], indices:number[]=[]
    for(let i=0;i<line.length;i++) {
      const [x,h]=line[i], v=1.03*(1-x/half)
      positions.push(x*side,y+h,-deep,x*side,y+h,deep)
      uv.push(0,v,d/3.0,v)
      if(i>0){
        const a=2*(i-1)
        if(side===1) indices.push(a,a+1,a+2,a+2,a+1,a+3)
        else indices.push(a,a+2,a+1,a+2,a+3,a+1)
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
    object(p,geo,paint(color,'shingles'))
    box(p,side*half,y-.049,0,.12,.15,d+.09,paint(beamBlue))
    for(const z of [-deep,deep]) {
      for(let i=1;i<line.length;i++){
        const [xa,ya]=line[i-1], [xb,yb]=line[i]
        stick(p,[side*xa,y+ya-.035,z],[side*xb,y+yb-.035,z],.116,paint(beamBlue),.13)
        stick(p,[side*xa,y+ya+.011,z+Math.sign(z)*.039],[side*xb,y+yb+.011,z+Math.sign(z)*.039],.031,paint(honey),.07)
      }
    }
  }
  box(p,0,y+rise+.025,0,.18,.13,d+.1,paint(color=== '#376968'?'#314d51':'#8f4838'))
  for(const z of [-deep,deep]){
    const end=cylinder(p,0,y+rise+.14,z,.009,.074,.205,5,paint(gold))
    end.rotation.y=Math.PI*.2
  }
}
function stairs(p:T.Group,x:number,z:number,y:number,w:number,n:number) {
  const tread=.235, step=y/n, stone=paint('#a8a593','stone')
  for(let i=0;i<n;i++){
    const h=(n-i)*step, dz=z+(i+.5)*tread
    box(p,x,h/2,dz,w,h,tread+.012,stone)
    box(p,x,h-.024,dz+.014,w+.045,.057,tread+.03,paint(i%2?'#c3bda6':'#b6b39d'))
  }
}
function framedRoom(p:T.Group,w:number,d:number,base:number,h:number,mat:Mat,frame:Mat) {
  box(p,0,base+h*.5,0,w,h,d,mat)
  for(const x of [-1,1]) for(const z of [-1,1])box(p,x*(w/2-.035),base+h*.5,z*(d/2-.035),.116,h+.02,.125,frame)
  for(const y of [base+.065,base+h-.06]){
    box(p,0,y,0,w+.05,.12,d+.06,frame)
  }
}
function chimney(p:T.Group,x:number,z:number,base:number,h:number) {
  box(p,x,base+h*.5,z,.4,h,.44,paint('#aaa595','stone'))
  box(p,x,base+h-.055,z,.49,.085,.53,paint('#6f6b60'))
  box(p,x,base+h+.05,z,.56,.13,.59,paint('#9c503c'))
  box(p,x,base+h+.12,z,.29,.021,.32,paint('#4e4039'))
  const marker=group(p,x,base+h+.15,z);marker.userData.smoke=true
}
function flowerBox(p:T.Group,x:number,y:number,z:number,w:number) {
  box(p,x,y,z,w,.15,.19,paint('#974c34','wood'))
  box(p,x,y+.085,z,w*.95,.032,.145,paint('#475536'))
  for(let i=0;i<6;i++){
    const dx=x+(i/5-.5)*w*.81,dy=y+.13+(i%3)*.016
    const leaf=object(p,new T.IcosahedronGeometry(.078,0),paint('#577340'),dx,dy,z);leaf.scale.set(1,.8,.8)
    object(p,new T.IcosahedronGeometry(.048,0),paint(i%2?'#bd4f36':'#d78d43'),dx+.025,dy+.06,z+.01)
  }
}
export function blueHouse():T.Group {
  const g=new T.Group();g.name='Sun House'
  const wood=paint(timber,'wood'), frame=paint(beamBlue)
  const lowerW=2.42, lowerD=2.12, floor=.83, upperBase=3.07, upperH=2.22, uw=3.03, ud=2.62
  for(const x of [-1,1])for(const z of [-1,1]){
    box(g,x*1.12,.1,z*.95,.26,.2,.26,paint(slate,'stone'))
    box(g,x*1.12,.51,z*.95,.15,.82,.15,wood)
    stick(g,[x*1.12,.24,z*.95],[x*.67,.82,z*.95],.081,wood)
  }
  box(g,0,floor-.07,0,lowerW+.08,.18,lowerD+.06,wood)
  framedRoom(g,lowerW,lowerD,floor,upperBase-floor,paint(ivory,'plaster'),frame)
  opening(g,0,floor+.015,lowerD/2+.012,.78,1.73,true)
  opening(g,lowerW/2+.018,floor+.61,.12,.55,1.06,false,Math.PI*.5)
  opening(g,-lowerW/2-.018,floor+.62,-.13,.52,1.06,false,-Math.PI*.5)
  stairs(g,0,lowerD*.5+.044,floor,1.17,6)
  for(const x of [-.93,0,.93]) {
    for(const z of [-1,1]) stick(g,[x,upperBase-.47,z*(lowerD*.5+.008)],[x,upperBase-.035,z*(ud*.5+.16)],.115,wood)
  }
  box(g,0,upperBase-.065,0,uw+.14,.2,ud+.13,paint('#33464a'))
  framedRoom(g,uw,ud,upperBase,upperH,paint(navy,'boards'),frame)
  opening(g,0,upperBase+.43,ud/2+.015,.86,1.34)
  for(const s of [-1,1])opening(g,s*(uw/2+.015),upperBase+.49,.1,.82,1.3,false,s*Math.PI/2)
  const deckZ=ud/2+.31
  box(g,0,upperBase+.045,deckZ,uw+.05,.12,.73,wood)
  for(const z of [deckZ+.33]) {
    box(g,0,upperBase+.69,z,uw+.13,.087,.11,paint(honey))
    for(let i=0;i<13;i++){
      const x=(i/12-.5)*(uw-.02)
      box(g,x,upperBase+.39,z,.049,.53,.061,paint(i%3===0?'#dfb879':'#ad966e'))
    }
  }
  for(const x of [-1,1]){
    box(g,x*uw*.5,upperBase+.69,deckZ,.10,.087,.67,wood)
    for(const z of [deckZ,deckZ+.33])box(g,x*uw*.5,upperBase+.39,z,.103,.67,.11,frame)
    stick(g,[x*(uw*.5-.11),upperBase+.24,ud/2+.047],[x*.77,upperBase+1.09,ud/2+.047],.082,frame)
  }
  roof(g,3.68,3.37,upperBase+upperH,2.17,'#376968',paint(navy,'boards'))
  sun(g,0,upperBase+upperH+.67,3.37/2-.209,.356)
  circle(g,0,upperBase+upperH+.18,3.37/2-.196,.07,paint(gold))
  return g
}
function awning(p:T.Group,y:number,z:number,w:number) {
  const segments=20
  const span=.98
  const cross=[[0,0],[.32,-.14],[.72,-.27],[1,-.28],[1.016,-.4]]
  const geom=new T.BufferGeometry(), vertices:number[]=[],uv:number[]=[],ix:number[]=[]
  for(let i=0;i<=segments;i++)for(let j=0;j<cross.length;j++){
    vertices.push((i/segments-.5)*w,y+cross[j][1]+.025*Math.pow((i/segments-.5)*2,2),z+span*cross[j][0])
    uv.push(i/segments,1-j/4)
    if(i>0&&j>0) {
      const k=i*5+j;ix.push(k-6,k-5,k,k-6,k,k-1)
    }
  }
  geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geom.setIndex(ix);geom.computeVertexNormals()
  const fabric=paint('#f0d29c','canvas');fabric.side=T.DoubleSide
  object(p,geom,fabric)
  for(let i=0;i<4;i++){
    const x=w*((i+.5)/4-.5)
    for(let j=1;j<cross.length;j++){
      const [a,ay]=cross[j-1], [b,by]=cross[j]
      stick(p,[x,y+ay+.014,z+span*a],[x,y+by+.014,z+span*b],.051,paint('#9f4f39'),.023)
    }
    const diamond=box(p,x+w*.107,y-.19,z+.46,.059,.014,.065,paint(gold));diamond.rotation.y=Math.PI/4
  }
  for(const s of [-1,1])stick(p,[s*(w/2-.1),y-.74,z],[s*(w/2-.1),y-.31,z+.9],.07,paint(timber))
}
export function cottage(options: {wall?: string, roof?: string, awning?: boolean} = {}):T.Group {
  const p=new T.Group();p.name='Gabled Cottage'
  const w=3.04,d=2.66,base=.30,wallH=1.91,y=base+wallH,wall=paint(options.wall??'#ecdcb9','plaster'), color=options.roof??'#bc5844'
  box(p,0,base/2,0,w+.10,base,d+.10,paint('#989d93','stone'))
  framedRoom(p,w,d,base,wallH,wall,paint('#77664d'))
  const dyeHouse=Boolean(options.wall && options.awning===false)
  if(dyeHouse) {
    for(const x of [-.74,.74])opening(p,x,base+.33,d/2+.018,.66,1.11)
    for(let i=0;i<15;i++) {
      const ornament=box(p,(i-7)*.195,y-.17,d/2+.026,.094,.094,.022,paint(gold))
      ornament.rotation.z=Math.PI/4
    }
    opening(p,0,base+.013,-d/2-.016,.78,1.55,true,Math.PI)
  } else {
    opening(p,-.12,base+.014,d/2+.015,.78,1.55,true)
    stairs(p,-.12,d/2+.045,base,1.06,2)
  }
  for(const side of [-1,1]){
    opening(p,side*(w*.5+.02),base+.46,0,.78,1.15,false,side*Math.PI/2)
    const sideWall=group(p,side*(w*.5+.03),0,0,side*Math.PI/2)
    flowerBox(sideWall,0,base+.31,.07,.98)
  }
  roof(p,3.69,3.25,y,1.52,color,wall)
  sun(p,0,y+.46,3.25/2-.209,.28)
  if(options.awning!==false)awning(p,base+1.8,d/2+.022,2.27)
  const dormer=group(p,1.00,2.49,-.19,Math.PI*.5)
  framedRoom(dormer,.87,.70,0,.51,wall,paint('#70583e'))
  roof(dormer,1.14,1.14,.51,.66,color,wall)
  opening(dormer,0,.017,.356,.44,.82)
  chimney(p,-.92,-.73,2.54,1.08)
  return p
}
export function barn(): T.Group {
  const p=new T.Group();p.name='Weaver’s Barn'
  box(p,0,.16,0,4.18,.32,1.99,paint('#898d80','stone'))
  box(p,0,.36,0,4.22,.12,2.02,paint('#806344','boards'))
  for(const x of [-2,0,2])for(const z of [-.92,.92]){
    box(p,x,1.24,z,.13,1.75,.14,paint(timber,'wood'))
    stick(p,[x,1.52,z],[x+(x===2?-.33:.33),1.94,z],.072,paint(honey))
  }
  box(p,0,1.20,-.94,4,.99,.10,paint('#97764e','boards'))
  for(const x of [-2,2])box(p,x,.70,0,.11,.57,1.94,paint('#92714a','boards'))
  for(const z of [-.96,.97])box(p,0,1.96,z,4.2,.13,.16,paint(timber,'wood'))
  const top=group(p,0,2.03,0); top.rotation.x=.14
  box(top,0,0,0,4.59,.16,2.48,paint('#9f7b4d','boards'))
  for(const x of [-2.28,-1.2,0,1.2,2.28])box(top,x,.093,0,.065,.042,2.5,paint(honey))
  for(const [i,color] of ['#9a4741','#c49643','#3d526b'].entries()){
    const x=-1.35+i*1.29
    box(p,x,1.43,-.13,.86,.97,.04,paint(color,'canvas'))
    for (const a of [-1,1])box(p,x+a*.39,1.43,-.106,.023,.94,.006,paint('#dcc891'))
    box(p,x,1.02,-.102,.83,.043,.015,paint('#d5b779'))
    sun(p,x,1.43,-.1,.105,false)
  }
  return p
}
export function windmill(): T.Group {
  const p=new T.Group();p.name='Saffron Windmill'
  const cream=paint('#e5d2a2','plaster'), stone=paint('#999988','stone'), oak=paint(timber,'wood')
  const footing=cylinder(p,0,.51,0,1.47,1.65,1.02,14,stone)
  const uv=footing.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3.7,uv.getY(i)*.68)
  cylinder(p,0,2.29,0,1.06,1.47,2.59,14,cream)
  cylinder(p,0,3.86,0,1.09,1.06,.60,14,cream)
  cylinder(p,0,4.23,0,1.24,1.1,.19,14,oak)
  cylinder(p,0,4.66,0,1.04,1.19,.72,12,paint('#974a39','boards'))
  cylinder(p,0,5.28,0,.13,1.36,.78,12,paint('#3c6865','shingles'))
  cylinder(p,0,5.75,0,.021,.094,.27,8,paint(gold))
  for(let i=0;i<14;i++){
    const a=i/14*2*Math.PI, wall=group(p,Math.sin(a)*1.102,0,Math.cos(a)*1.102,a)
    panel(wall,[[-.105,3.62],[.106,3.62],[0,3.44]],paint('#8a4a37'))
    if(i%2===1)box(wall,0,4.61,.082,.085,.70,.10,paint('#4d4240'))
  }
  for(const a of [0,.98,-.98,2.64]){
    const face=group(p,Math.sin(a)*1.342,1.96,Math.cos(a)*1.342,a)
    face.rotation.x=-.135
    opening(face,0,0,0,.46,.83)
  }
  const entry=group(p,0,.11,1.664);entry.rotation.x=-.14
  opening(entry,0,0,0,.79,1.5,true)
  stairs(p,0,1.58,.14,1.08,2)
  const rot=group(p,0,4.82,1.42);rot.name='Six canvas sails';rot.userData.motion='windmill'
  rot.rotation.z=.30
  const fabric=paint('#a24435','canvas');fabric.side=T.DoubleSide
  const pale=paint('#dec68f','canvas');pale.side=T.DoubleSide
  for(let i=0;i<6;i++){
    const blade=group(rot,0,0,0);blade.rotation.z=i*Math.PI/3;blade.scale.x=1.62
    stick(blade,[0,.13,0],[0,2.86,0],.075,paint('#493b32'))
    stick(blade,[.08,.53,0],[.48,2.78,0],.064,oak)
    panel(blade,[[.015,.67],[.13,.67],[.52,2.77],[-.042,2.88]],fabric,0,0,.021)
    panel(blade,[[-.045,2.69],[.5,2.58],[.52,2.77],[-.042,2.88]],pale,0,0,.025)
    panel(blade,[[.073,.68],[.132,.67],[.52,2.77],[.475,2.775]],paint(gold),0,0,.028)
    panel(blade,[[.14,1.8],[.21,1.69],[.265,1.84],[.20,1.99]],paint(gold),0,0,.027)
    box(blade,.226,2.85,.007,.62,.073,.072,paint('#493b32')).rotation.z=-.16
  }
  for(const [radius,depth,color] of [[.34,.12,'#493c35'],[.27,.19,'#c69a53'],[.20,.24,'#8b4234'],[.084,.28,'#d1a15f']] as const){
    const hub=cylinder(rot,0,0,depth,radius,radius,.09,16,paint(color))
    hub.rotation.x=Math.PI/2
  }
  return p
}
