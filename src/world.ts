import * as T from 'three'
import type { Village, Lighting } from './presets'
import {paintObjects,moonWash} from './assets/pigment'
import {horizon} from './assets/horizon'
import {atmosphere,ground,height,stones} from './landscape'
import {reflectingWater as water} from './assets/reflecting-water'
import {batchStatic,put,fineDetailLayer} from './geometry'
import {cobbles,flight,plantVillage,groundContacts} from './dressing'
import {lamps,smoke} from './effects'
import {boat} from './assets/harbor'
import {createActors} from './assets/actors'
import {updateBotany} from './assets/botany'
import {saffronSettlement} from './saffron'
import {ternSettlement} from './tern'

export function createWorld(id: Village) {
  const root=new T.Group(),fixed=new T.Group()
  const data=id==='tern'?ternSettlement(fixed):saffronSettlement(fixed)
  const s=atmosphere(),sea=water(id),birds=flight()
  const windows=new Set<T.MeshStandardMaterial>(),lights:T.Vector3[]=[],vents:T.Vector3[]=[],cloth:T.Object3D[]=[],mills:T.Object3D[]=[]
  fixed.updateMatrixWorld(true)
  fixed.traverse(o=>{
    if(o instanceof T.Mesh){
      const mats=Array.isArray(o.material)?o.material:[o.material]
      for(const m of mats)if(m.userData.window)windows.add(m)
    }
    if(o.userData.lamp)lights.push(o.getWorldPosition(new T.Vector3()))
    if(o.userData.smoke)vents.push(o.getWorldPosition(new T.Vector3()))
    if(o.userData.motion==='cloth')cloth.push(o)
    if(o.userData.motion==='windmill'&&o instanceof T.Group){batchStatic(o);mills.push(o)}
  })
  batchStatic(fixed)
  const groundHeight=(x:number,z:number)=>height(id,x,z)
  const puffs=smoke(vents),lit=lamps([...data.extraLights,...lights.reverse()],groundHeight)
  sea.setLights([...lights,...data.extraLights])
  const skiff=boat();batchStatic(skiff);put(root,skiff,data.boatAt[0],.025,data.boatAt[1],data.boatAt[2])
  const stand=plantVillage(id,data.zones)
  const actorFloor=(x:number,z:number)=>{
    if('bridgeX' in data && Math.abs(z-5.55)<.98 && Math.abs(x-data.bridgeX)<3.15){
      const t=(x-data.bridgeX)/3.15
      return Math.max(groundHeight(x,z),1.646-.45*t*t)
    }
    const dx=x-data.harbor.x,dz=z-data.harbor.z,c=Math.cos(data.harbor.angle),sn=Math.sin(data.harbor.angle)
    const xx=dx*c-dz*sn,zz=dx*sn+dz*c
    if(Math.abs(xx)<1.23&&zz>=-.3&&zz<5.7)return Math.max(.535,groundHeight(x,z))
    return groundHeight(x,z)
  }
  const actors=createActors(actorFloor,data.sheepSpots)
  const terrain=ground(id,groundContacts(data.zones,stand)),peaks=horizon(id),rocks=stones(id),paving=cobbles(id)
  paving.layers.set(fineDetailLayer)
  paintObjects(terrain,'meadow');paintObjects(stand,'canopy');paintObjects(peaks,'mountain')
  paintObjects(rocks,'stone');paintObjects(paving,'stone')
  paintObjects(fixed,'woodwork');paintObjects(skiff,'woodwork');paintObjects(actors.root,'figure')
  root.add(s.mesh,sea.mesh,terrain,peaks,rocks,paving,stand,fixed,puffs.obj,lit.group,birds.root,actors.root)
  return {root,reflect:sea.reflect,position:actors.position,flock:actors.flock,setTime(t:Lighting){
    moonWash.value=t==='night'?1:t==='dusk'?.15:0
    for(const w of windows){w.emissive.set(t==='day'?'#000000':'#ffc45a');w.emissiveIntensity=t==='night'?1.9:.78}
    lit.setTime(t);s.setTime(t);sea.setTime(t);puffs.setTime(t)
  }, update(dt:number,t:number){
    s.update(t);sea.update(t);birds.update(t);actors.update(dt,t);updateBotany(t);puffs.update(t)
    skiff.position.y=.026+.042*Math.sin(t*1.15)
    skiff.rotation.z=.018*Math.sin(t*.94);skiff.rotation.x=.035*Math.sin(t*.83+.8)
    mills.forEach(m=>{m.rotation.z=.32+t*.44})
    cloth.forEach((m,i)=>{m.rotation.x=.055*Math.sin(t*2+i*.8);m.rotation.z=.019*Math.sin(t*1.1+i*1.1)})
  },resetPlayer(x:number,z:number,gather?:[number,number]){actors.reset(x,z,gather)},move(dx:number,dz:number){return actors.move(dx,dz)}}
}
