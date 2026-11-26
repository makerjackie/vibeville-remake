import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export function random(seed:number) {
  let state=seed>>>0
  return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
}
export const clamp=(v:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v))
export function smooth(a:number,b:number,x:number){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function hash(x:number,y:number){const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)}
export function noise(x:number,y:number){
  const ix=Math.floor(x),iy=Math.floor(y),u=smooth(0,1,x-ix),v=smooth(0,1,y-iy)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix,iy),hash(ix+1,iy),u),T.MathUtils.lerp(hash(ix,iy+1),hash(ix+1,iy+1),u),v)
}
export function texture(size:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const c=document.createElement('canvas');c.width=c.height=size
  draw(c.getContext('2d')!)
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function triangles(vertices:number[],colors:number[],uv?:number[]){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.computeVertexNormals();return g
}
export function put(parent:T.Object3D, obj:T.Object3D,x:number,y:number,z:number,angle=0,scale=1){
  obj.position.set(x,y,z);obj.rotation.y=angle;obj.scale.multiplyScalar(scale);parent.add(obj);return obj
}
export function mesh(geo:T.BufferGeometry,mat:T.Material,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;return m
}
// Each static render batch retains the original material. Animations and light markers live outside those batches.
export function batchStatic(root:T.Group) {
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const batches=new Map<string,{mat:T.Material,cast:boolean,receive:boolean,list:T.BufferGeometry[]}>()
  const removed:T.Mesh[]=[]
  function visit(o:T.Object3D){
    if(o.userData.motion||o.userData.keep||o instanceof T.InstancedMesh||o instanceof T.SkinnedMesh)return
    if(o instanceof T.Mesh&&!Array.isArray(o.material)&&o.visible){
      const original=o.geometry as T.BufferGeometry
      const g=original.index?original.toNonIndexed():original.clone()
      const attrs=Object.keys(g.attributes).sort().join(',')
      const key=o.material.uuid+attrs+o.castShadow+o.receiveShadow
      let b=batches.get(key)
      if(!b){b={mat:o.material,cast:o.castShadow,receive:o.receiveShadow,list:[]};batches.set(key,b)}
      g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld));b.list.push(g);removed.push(o)
    }
    for(const ch of o.children)visit(ch)
  }
  for(const ch of root.children)visit(ch)
  for(const o of removed){if(o.children.length){o.visible=false;for(const child of [...o.children])root.attach(child)}o.removeFromParent()}
  for(const b of batches.values()){
    const g=mergeGeometries(b.list)!
    const m=new T.Mesh(g,b.mat);m.castShadow=b.cast;m.receiveShadow=b.receive;root.add(m)
    for(const piece of b.list)piece.dispose()
  }
}
