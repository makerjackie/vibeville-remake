import * as T from 'three'
import { buildBotany, type GrassPlacement, type TreePlacement, type TreeKind, type GrassKind, type Field } from './assets/botany'
import { height, pathFactor, shore } from './landscape'
import { random,noise,mesh } from './geometry'
import type { Village } from './presets'

export interface Footprint {x:number,z:number,rx:number,rz:number}
export function plantVillage(id:Village,zones:Footprint[]){
  const r=random(id==='tern'?1737:728),trees:TreePlacement[]=[],grasses:GrassPlacement[]=[]
  const hit=(x:number,z:number,margin=0)=>zones.some(o=>((x-o.x)/(o.rx+margin))**2+((z-o.z)/(o.rz+margin))**2<1)
  const fields:Field[]=id==='tern'?[{kind:'wheat',x:7.3,z:1.15,width:3.85,depth:2.65,fence:true,rotation:.11,y:0}]:
    [{kind:'wheat',x:-12.25,z:4.7,width:5.5,depth:3.45,fence:true,rotation:-.12,y:0},{kind:'garden',x:-13.95,z:8.5,width:5.1,depth:1.75,rotation:-.12,y:0}]
  fields.forEach(f=>{f.y=height(id,f.x,f.z)+.035;zones.push({x:f.x,z:f.z,rx:f.width*.69,rz:f.depth*.78})})
  function tree(kind:TreeKind,x:number,z:number,scale:number){
    trees.push({kind,x,z,y:height(id,x,z)-.035,scale,rotation:r()*6.28})
  }
  const focus:[TreeKind,number,number,number][]=id==='tern'?[
    ['autumn',5.92,4.62,1.03],['cypress',6.85,6.80,.81],['olive',-8.7,2.25,.98],
    ['olive',-12,0,1.11],['autumn',-4.9,-3,.97],['cypress',-.6,-2.5,1.05],
    ['autumn',11,-2.2,1.22],['pine',15.2,-5.3,1.04],['olive',-5.75,1,1.0],
    ['cypress',7.4,-7.05,.99],['cypress',8.95,-8.70,1.16],['cypress',10.15,-7.84,.81],
    ['cypress',-5.3,-7.1,1.15],['cypress',18.85,-3.73,1.08],['autumn',-11.3,-7.3,1.17]
  ]:[
    ['cypress',1.45,-3,1.38],['cypress',6.4,.2,1.25],['pine',8.8,-5.8,1.28],
    ['autumn',10.8,-6.4,1.6],['autumn',1.6,-12.5,1.26],['olive',-11.8,-.5,.92],
    ['autumn',18.8,1,1.1],['cypress',-1.6,-9.8,1.2]
  ]
  focus.forEach(([kind,x,z,s])=>tree(kind,x,z,s))
  for(let i=0;i<860;i++){
    const x=-29+58*r(),z=-21+r()*29
    const y=height(id,x,z)
    if(y<.85||hit(x,z,.4)||pathFactor(id,x,z)>.17)continue
    const side=id==='tern'?(x< -16&&z<.5)||(x>18&&z< -2.5):x<-14.7||x>16
    const back=id==='tern'?z<-5.5:z<-6
    if(!side&&!back)continue
    if(id==='saffron'&&((z < -7&& ((x+4)**2/38+(z+12)**2/95<1))||(x< -14&&z>-.7)))continue
    if(id==='saffron' && z>-13 && z<.4 && Math.abs(x-(-17.7+(z+13)*.43))<3.6)continue
    if(Math.abs(x)<5&&z< -12&&r()<.7)continue
    if(trees.some(p=>Math.hypot(p.x-x,p.z-z)<2.15+r()*.75))continue
    const pick=r()
    const kind:TreeKind=id==='tern'?
      (pick<.54?'cypress':pick<.78?'autumn':pick<.85?'pine':'olive'):
      (pick<.32?'cypress':pick<.55?'autumn':pick<.82?'pine':'olive')
    const exposed=id==='tern' && x<-16 && z>-.31*(x+18)-5.9
    const saltPruned=exposed && (kind==='autumn'||kind==='pine'||kind==='olive')
    tree(saltPruned?'olive':kind,x,z,(.71+r()*.73)*(id==='tern'?.88:1)*(saltPruned?.57:1))
    if(trees.length> (id==='tern'?100:99))break
  }
  if(id==='saffron')for(let i=0;i<9;i++)tree('olive',-12.3-(i%3)*1.8,1-Math.floor(i/3)*2,.64+r()*.17)
  for(let i=0;i<2300;i++){
    const x=-29+r()*58,z=-22+r()*62,y=height(id,x,z)
    if(y<.72||hit(x,z)||pathFactor(id,x,z)>.21||y>5.1)continue
    const k=noise(x*.28+4,z*.32),pick=r()
    const kind:GrassKind=pick<.44?'grass':pick<.57?'agave':pick<.75?(k>.46?'lavender':'wildflower'):k>.44?'poppy':'grass'
    const s=.55+r()*.7
    grasses.push({kind,x,z,y:y-.035,scale:s,rotation:r()*6.28})
    if(kind==='lavender'||kind==='poppy')for(let j=0;j<2;j++){
      const xx=x+(r()-.5)*.95,zz=z+(r()-.5)*1.0,yy=height(id,xx,zz)
      if(yy>.6)grasses.push({kind,x:xx,z:zz,y:yy-.025,scale:s*(.55+r()*.4),rotation:r()*6})
    }
    if(pick>.98&&y>1.1)tree('shrub',x,z,.65+r()*.36)
  }
  const patches:[number,number,GrassKind][] = id==='tern'?[
    [7.4,6.2,'lavender'],[9.8,7.8,'lavender'],[10.9,6.8,'grass'],[6.1,6.7,'wildflower'],[12.6,7.8,'poppy'],
    [14,4.9,'lavender'],[10.1,4.5,'poppy'],[-.5,6.45,'lavender'],[-9.4,5.25,'wildflower'],
    [1.0,21.18,'poppy'],[-4.9,20.1,'lavender'],[10.9,20.2,'poppy'],[14.8,19.65,'grass']
  ]:[[3.28,9.0,'lavender'],[6.37,9.54,'lavender'],[5.4,8.4,'grass'],[-.2,9.38,'wildflower'],[-8.6,7.8,'poppy'],[-1.2,-2.3,'lavender'],[10.0,5.25,'lavender']]
  for(const [x,z,kind] of patches)for(let i=0;i<10;i++){
    const xx=x+(r()-.5)*1.85,zz=z+(r()-.5)*1.25,yy=height(id,xx,zz)
    if(yy>.44&&!hit(xx,zz)&&pathFactor(id,xx,zz)<.5)
      grasses.push({kind,x:xx,y:yy-.015,z:zz,rotation:r()*6.28,scale:.92+r()*.46})
  }
  return buildBotany({trees,grasses,fields,seed:id==='tern'?2375:8179})
}
// Bake soft contact shade into terrain vertices at the scale of foundations and lower tree crowns.
export function groundContacts(zones:Footprint[],stands:T.Group){
  const side=280,extent=86,mask=new Float32Array(side*side).fill(1)
  function dab(x:number,z:number,rx:number,rz:number,opacity:number){
    const u=(x/extent+.5)*side,v=(z/extent+.5)*side,w=rx/extent*side,h=rz/extent*side
    for(let j=Math.max(0,Math.floor(v-h));j<=Math.min(side-1,v+h);j++)
      for(let i=Math.max(0,Math.floor(u-w));i<=Math.min(side-1,u+w);i++){
        const k=Math.max(0,1-((i-u)/w)**2-((j-v)/h)**2)
        mask[j*side+i]*=1-opacity*k*k
      }
  }
  for(const p of zones)dab(p.x,p.z,p.rx*1.43,p.rz*1.5,.52)
  const matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3()
  for(const tree of stands.children){
    if(!(tree instanceof T.InstancedMesh)||! /^(pine|olive|autumn|cypress|shrub) stand/.test(tree.name))continue
    const radius=tree.name.startsWith('pine')?2:tree.name.startsWith('shrub')?.7:1.38
    for(let i=0;i<tree.count;i++){tree.getMatrixAt(i,matrix);position.setFromMatrixPosition(matrix);scale.setFromMatrixScale(matrix);dab(position.x,position.z,radius*scale.x,radius*scale.z,.52)}
  }
  return (x:number,z:number)=>mask[Math.min(side-1,Math.max(0,Math.round((z/extent+.5)*side)))*side+Math.min(side-1,Math.max(0,Math.round((x/extent+.5)*side)))]
}
export function cobbles(id:Village){
  const r=random(765),obj=new T.Object3D(),mat=new T.MeshLambertMaterial({color:'#b2a995',flatShading:true})
  const transforms:T.Matrix4[]=[],colors:T.Color[]=[]
  for(let row=0;row<99;row++)for(let col=0;col<162;col++){
    const x=-16+col*.182+row%2*.084+(r()-.5)*.018,z=-4+row*.149+(r()-.5)*.018
    const f=pathFactor(id,x,z),y=height(id,x,z)
    if(f<.2||y<.43||r()>.8*f||(noise(x*.48,z*.57)<.34&&r()<.95)||z>shore(id,x)-.8)continue
    obj.position.set(x,y+.009,z)
    obj.rotation.set(Math.atan2(height(id,x,z-.05)-height(id,x,z+.05),.1),r()*.15,Math.atan2(height(id,x+.05,z)-height(id,x-.05,z),.1))
    obj.scale.set(.083+r()*.023,.015+r()*.023,.063+r()*.018);obj.updateMatrix()
    transforms.push(obj.matrix.clone());colors.push(new T.Color().setScalar(.67+r()*.46))
  }
  const inst=new T.InstancedMesh(new T.CylinderGeometry(1,.93,1,7),mat,transforms.length)
  transforms.forEach((m,i)=>{inst.setMatrixAt(i,m);inst.setColorAt(i,colors[i])});inst.receiveShadow=true;return inst
}
export function flight(){
  const birds=new T.Group(),geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute([0,0,.1,-.23,.1,.04,-.53,.15,-.14,0,0,.1,-.53,.15,-.14,-.22,.025,-.085,0,0,.1,.23,.1,.04,.53,.15,-.14,0,0,.1,.53,.15,-.14,.22,.025,-.085],3))
  const mat=new T.MeshBasicMaterial({color:'#404d47',side:T.DoubleSide})
  for(let i=0;i<11;i++){const m=mesh(geo,mat);const k=i===0?0:Math.ceil(i/2)*(i%2?1:-1);m.position.set(k*1.23,Math.sin(i*4)*.16,Math.abs(k)*.72);m.scale.setScalar(.75+Math.sin(i)*.12);m.castShadow=false;birds.add(m)}
  return {root:birds,update(t:number){birds.position.set(-11+Math.sin(t*.055)*14,13.0+Math.sin(t*.17)*.3,-25+Math.cos(t*.055)*3);birds.rotation.y=.7+Math.cos(t*.055)*.4;birds.children.forEach((b,i)=>{b.rotation.z=Math.sin(i+t*4.1)*.15;b.scale.y=.55+Math.sin(i*.8+t*4.7)*.87})}}
}
