import * as T from 'three'
import atlasUrl from './cumulus.png'

let atlas:T.Texture|undefined
export function cloudBanks(){
  atlas??=new T.TextureLoader().load(atlasUrl)
  atlas.colorSpace=T.SRGBColorSpace
  // Each card is a projection of a different light-scattered 3D cloud. The banks
  // live on separate bearings around the island and stay anchored while orbiting.
  const banks=[
    [-98,17.25,15.7,41,15.5,0],[-90,24.8,-23.8,29,11.9,1],[-75,25.6,-52.3,28,11,2],
    [-23,16.5,-143,39,11.5,3],[83,22,-72,26,10.5,2],[93,17,28,37,13,0],
    [29,15,109,31,12,1],[-50,25,103,34,13,3]
  ]
  const pos:number[]=[],uv:number[]=[],index:number[]=[]
  for(const [cx,cy,cz,w,h,tile] of banks){
    const length=Math.hypot(cx,cz),xaxis=-cz/length,zaxis=cx/length
    const u=(tile%2)*.5,v=tile<2?.5:0,i=pos.length/3
    for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
      pos.push(cx+(x-.5)*w*xaxis,cy+(y-.5)*h,cz+(x-.5)*w*zaxis)
      uv.push(u+.003+.494*x,v+.003+.494*y)
    }
    index.push(i,i+1,i+2,i,i+2,i+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
  const mat=new T.MeshBasicMaterial({map:atlas,side:T.DoubleSide,transparent:true,opacity:.94,depthWrite:false,fog:false})
  mat.forceSinglePass=true
  const mesh=new T.Mesh(geo,mat);mesh.name='Maritime cumulus banks';mesh.renderOrder=-5
  return mesh
}
