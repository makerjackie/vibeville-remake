import * as T from 'three'
import {random,texture} from './geometry'
import type {Lighting} from './presets'
export function smoke(chimneys:T.Vector3[]){
  const pos:number[]=[],seeds:number[]=[],r=random(572)
  chimneys.forEach(p=>{for(let i=0;i<12;i++){pos.push(p.x,p.y,p.z);seeds.push((i+r()*.55)/12,r()*6.28)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('seed',new T.Float32BufferAttribute(seeds,2))
  const mat=new T.ShaderMaterial({uniforms:{t:{value:0},night:{value:0}},transparent:true,depthWrite:false,vertexShader:`
   attribute vec2 seed;uniform float t;varying float life;
   void main(){life=fract(seed.x+t*.19);vec3 p=position+vec3(life*life*.69+sin(seed.y+life*8.)*.14*life,life*2.85,cos(life*6.+seed.y)*.18*life);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(110.,(147.+545.*life)/max(1.,-mv.z));}`,
   fragmentShader:`uniform float night;varying float life;void main(){float d=length(gl_PointCoord-.5)*2.;float alpha=(1.-smoothstep(.12,1.,d))*(.40*(1.-life))*smoothstep(0.,.13,life);gl_FragColor=vec4(mix(vec3(.89,.88,.79),vec3(.53,.56,.60),night),alpha);
   #include <colorspace_fragment>
   }`})
  const obj=new T.Points(g,mat);obj.frustumCulled=false
  return {obj,update(t:number){mat.uniforms.t.value=t},setTime(t:Lighting){mat.uniforms.night.value=t==='night'?1:0}}
}

let halo:T.Texture|undefined
export function lamps(positions:T.Vector3[],ground:(x:number,z:number)=>number){
  const group=new T.Group()
  halo??=texture(64,c=>{const g=c.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,249,217,1)');g.addColorStop(.13,'rgba(255,225,153,.68)');g.addColorStop(.39,'rgba(255,181,77,.17)');g.addColorStop(1,'rgba(255,145,60,0)');c.fillStyle=g;c.fillRect(0,0,64,64)})
  const mat=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.8})
  const lights:T.PointLight[]=[]
  positions.forEach((p,i)=>{
    const s=new T.Sprite(mat);s.position.copy(p);s.scale.setScalar(.84);group.add(s)
    if(i<9){const light=new T.PointLight(0xffad44,23,7.8,1.60);light.position.copy(p);group.add(light);lights.push(light)}
    const radius=2.25, verts:number[]=[],uv:number[]=[],indices:number[]=[]
    for(let j=0;j<=10;j++)for(let k=0;k<=10;k++){
      const x=p.x+(k/10-.5)*2*radius,z=p.z+(j/10-.5)*2*radius,y=ground(x,z)
      verts.push(x,Math.max(-.28,y+.045),z);uv.push(k/10,j/10)
      if(j&&k){const i=j*11+k;indices.push(i-1,i,i-12,i,i-11,i-12)}
    }
    const floor=new T.BufferGeometry();floor.setAttribute('position',new T.Float32BufferAttribute(verts,3));floor.setAttribute('uv',new T.Float32BufferAttribute(uv,2));floor.setIndex(indices)
    group.add(new T.Mesh(floor,new T.MeshBasicMaterial({color:0xffaa3d,map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.43,polygonOffset:true,polygonOffsetFactor:-1})))
  })
  return {group,setTime(t:Lighting){group.visible=t!=='day';for(const p of lights)p.intensity=t==='night'?23:12}}
}
