import * as T from 'three'
import type { Village, Lighting } from './presets'
export function createWorld(id: Village) {
  const root = new T.Group()
  const land = new T.Mesh(new T.IcosahedronGeometry(1, 2),new T.MeshStandardMaterial({color:id==='tern'?0x819b52:0x8b9a54,flatShading:true}))
  land.scale.set(22,3.2,14)
  root.add(land)
  const sea=new T.Mesh(new T.PlaneGeometry(560,560),new T.MeshStandardMaterial({color:0x6fbec0}))
  sea.rotation.x=-Math.PI/2
  root.add(sea)
  return {root, setTime(_time:Lighting){}, update(_dt:number,_t:number){}, resetPlayer(_x:number,_z:number){}, move(_dx:number,_dz:number){return new T.Vector3()}}
}
