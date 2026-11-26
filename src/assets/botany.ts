import * as THREE from 'three'
import {foliagePigment} from './sprays'
import {fineDetailLayer} from '../geometry'

export type TreeKind = 'cypress' | 'autumn' | 'pine' | 'olive' | 'shrub'
export type GrassKind = 'grass' | 'lavender' | 'poppy' | 'wildflower' | 'agave'
interface Placement {
  x: number
  y: number
  z: number
  scale?: number
  rotation?: number
}
export type TreePlacement = Placement & { kind: TreeKind }
export type GrassPlacement = Placement & { kind: GrassKind }
export interface Field {
  kind: 'wheat' | 'garden'
  x: number
  y: number
  z: number
  width: number
  depth: number
  rotation?: number
  fence?: boolean
}
export interface BotanyOptions {
  seed?: number
  trees?: TreePlacement[]
  grasses?: GrassPlacement[]
  fields?: Field[]
}

type V = THREE.Vector3
type Rng = () => number
type Kind = TreeKind | GrassKind | 'wheat' | 'seedling' | 'soil' | 'rail'
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const tau = 2 * Math.PI
const clock = {value: 0}
export function updateBotany(seconds: number) { clock.value = seconds }

function randomSequence(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

const palette = (hex: number, gain = 1) => new THREE.Color(hex).multiplyScalar(gain)
class Painter {
  positions: number[] = []
  colors: number[] = []
  normals: number[] = []
  uv: number[] = []
  wind: number[] = []
  indices: number[] = []
  leaves: number[] = []
  constructor(readonly rand: Rng) {}
  vertex(p: V, color: THREE.Color, u: number, v: number, w: number) {
    this.positions.push(p.x, p.y, p.z)
    this.colors.push(color.r, color.g, color.b)
    this.uv.push(u, v)
    this.wind.push(w)
    return this.wind.length - 1
  }
  tri(a: number, b: number, c: number) { this.indices.push(a,b,c) }
  finish() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('sway', new THREE.Float32BufferAttribute(this.wind, 1))
    g.setIndex(this.indices.concat(this.leaves))
    if(this.leaves.length)g.userData.crownIndices=this.indices.length
    g.computeVertexNormals()
    return g
  }
}

// A bent, five-sided branch has broad painted bark planes and a thinner sunlit side.
function branch(p: Painter, start: V, end: V, base: number, tip: number, bark: number, sides = 5, wind = 0) {
  const axis = end.clone().sub(start).normalize()
  const u = point(0,0,1).cross(axis)
  if (u.lengthSq() < .01) u.copy(point(1,0,0).cross(axis))
  u.normalize()
  const v = axis.clone().cross(u)
  const phase = p.rand() * tau
  const bot: number[] = [], top: number[] = []
  for (let i=0; i<=sides; i++) {
    const a = phase + tau*i/sides
    const radial = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a))
    const c = palette(bark, .85 + .2*(radial.x*.5 + .5))
    bot.push(p.vertex(start.clone().addScaledVector(radial,base), c, i/sides, 0, 0))
    top.push(p.vertex(end.clone().addScaledVector(radial,tip), c.clone().multiplyScalar(1.09), i/sides, 1, wind))
  }
  for(let i=0; i<sides; i++) {
    p.tri(bot[i], bot[i+1], top[i]); p.tri(bot[i+1],top[i+1],top[i])
  }
  for(let i=1;i<sides-1;i++) p.tri(top[0],top[i],top[i+1])
}

// Layered rings with a tight base and an uneven rim keep each crown readable at a distance.
function tuft(p: Painter, center: V, rx: number, ry: number, rz: number, lower: number, upper: number, sides = 8, serration = .13, wind = .75, leafRim = true) {
  const rows = [[-.98,.19],[-.53,.82],[.08,1],[.58,.8],[.98,.23]]
  const band: number[][] = []
  const phase = p.rand()*tau
  for(let j=0;j<rows.length;j++) {
    const [h,r] = rows[j], ring: number[] = []
    for(let i=0;i<sides;i++) {
      const a=phase+(i+((j%2)*.24))*tau/sides
      const rough = 1+(p.rand()-.5)*serration*2
      const pos = point(center.x+Math.cos(a)*rx*r*rough,center.y+ry*(h+(p.rand()-.5)*.15),center.z+Math.sin(a)*rz*r*rough)
      const mix = THREE.MathUtils.clamp(.06+(h+1)*.41+Math.cos(a+1.1)*.13+(p.rand()-.5)*.21,0,1)
      const c = palette(lower).lerp(palette(upper), mix)
      ring.push(p.vertex(pos,c,i/sides + .06*j,j*.285,wind))
    }
    band.push(ring)
  }
  for(let j=1;j<band.length;j++) {
    for(let i=0;i<sides;i++) {
      const n=(i+1)%sides
      p.tri(band[j-1][i],band[j][i],band[j-1][n]); p.tri(band[j-1][n],band[j][i],band[j][n])
    }
  }
  // Fans sit on the flank of each canopy mass; the two sides of a leaf catch
  // different light. The base geometry carries the dark interior through gaps.
  if(leafRim && rx>.26 && ry>.16) {
    const low=palette(lower),high=palette(upper)
    for(let i=0;i<sides;i++){
      const a=phase+i*tau/sides,h=(i%3)*.17-.24
      const normal=point(Math.cos(a),0,Math.sin(a)),side=point(-normal.z,0,normal.x)
      const base=center.clone().add(point(normal.x*rx*.89,h*ry,normal.z*rz*.89))
      const shine=.33+.41*(.5+.5*Math.cos(a+1.18))+.15*(i%2)
      for(let k=-1;k<=1;k++){
        const w=rx*(.115+.022*(k===0?1:0))
        const dir=side.clone().multiplyScalar(k*rx*.29-rx*.10)
          .addScaledVector(normal,rx*(.12+.035*(i%3)))
        dir.y=ry*(k===0?.73:.53)
        const at=base.clone().addScaledVector(side,k*w*.42)
        const mid=at.clone().addScaledVector(dir,.53),tip=at.clone().add(dir)
        const color=low.clone().lerp(high,shine).multiplyScalar(1.02+.18*(k===1?1:0))
        const tail=p.vertex(at,low.clone().lerp(color,.42),0,0,wind)
        const left=p.vertex(mid.clone().addScaledVector(side,-w),color.clone().multiplyScalar(.88),0,.57,wind)
        const ridge=p.vertex(mid.clone().addScaledVector(normal,w*.32),color.clone().multiplyScalar(1.16),.47,.66,wind)
        const right=p.vertex(mid.clone().addScaledVector(side,w),color,.95,.55,wind)
        const end=p.vertex(tip,color.clone().multiplyScalar(1.08),.5,1,wind)
        p.leaves.push(tail,left,ridge,tail,ridge,right,left,end,ridge,ridge,end,right)
      }
    }
  }
  const bot=band[0], top=band[band.length-1]
  for(let i=1;i<sides-1;i++) {p.tri(bot[0],bot[i],bot[i+1]);p.tri(top[0],top[i+1],top[i])}
}

// Folded blade: narrow base, wider middle, drooping or upright tip. Double sided
// petals and leaves share the same opaque, alpha-free material as the canopy.
function blade(p: Painter, root: V, angle: number, reach: number, height: number, width: number, low: number, high: number, flex=1, tipDrop=0) {
  const dx=Math.cos(angle), dz=Math.sin(angle)
  const edge=point(-dz*width,0,dx*width)
  const mid=root.clone().add(point(dx*reach*.42,height*.63,dz*reach*.42))
  const tip=root.clone().add(point(dx*reach,height-tipDrop,dz*reach))
  const start=p.vertex(root,palette(low),0,0,.08*flex)
  const l=p.vertex(mid.clone().sub(edge),palette(high,.82),0,.55,.55*flex)
  const r=p.vertex(mid.clone().add(edge),palette(high,.95),1,.55,.55*flex)
  const t=p.vertex(tip,palette(high,1.06),.55,1,flex)
  p.tri(start,l,t);p.tri(start,t,r)
}

// A single folded spray has a scalloped end and a central, light-catching ridge.
function spray(p:Painter,root:V,angle:number,w:number,h:number,reach:number,shade:THREE.Color,light:THREE.Color,lean=0){
  const dir=point(Math.cos(angle),0,Math.sin(angle)),across=point(-dir.z,0,dir.x)
  const at=(x:number,y:number,z:number,c:THREE.Color)=>p.vertex(
    root.clone().addScaledVector(across,x*w+lean*y*w).addScaledVector(dir,z*reach).add(point(0,y*h,0)),
    c,.5+x*.43,y,.78)
  const base=at(0,0,0,shade),left=at(-.94,.54,.79,shade.clone().lerp(light,.52))
  const ridge=at(-.07,.53,1.18,light),right=at(.83,.38,.74,shade.clone().lerp(light,.60))
  const edge=[left,at(-.87,.91,.77,light),at(-.42,.72,.90,shade.clone().lerp(light,.75)),
    at(-.16,1.06,.70,light),at(.13,.80,.92,shade.clone().lerp(light,.70)),
    at(.61,.91,.66,light),at(.73,.61,.79,light),right]
  p.leaves.push(base,left,ridge,base,ridge,right)
  for(let i=1;i<edge.length;i++)p.leaves.push(edge[i-1],edge[i],ridge)
}

function cypress(p: Painter) {
  branch(p,point(0,0,0),point(.04,1.42,-.06),.101,.052,0x716449)
  const levels=[[.11,.17],[.33,.39],[.82,.55],[1.35,.64],[1.93,.61],[2.52,.49],[3.04,.37],[3.54,.21],[3.96,.018]]
  const n=9,rings:number[][]=[]
  const ink=palette(0x123f39),moss=palette(0x496f52),tip=palette(0x819a69)
  for(let j=0;j<levels.length;j++){
    const [y,r]=levels[j],ring:number[]=[]
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n+j*.31+.10*Math.sin(i*1.63+j),rr=r*(.87+p.rand()*.23)
      const x=Math.cos(a)*rr+.047*Math.sin(y*2.1),z=Math.sin(a)*rr
      const c=ink.clone().lerp(moss,.12+.44*(.5+.5*Math.cos(a+1.04))+.19*y/4)
      ring.push(p.vertex(point(x,y+(p.rand()-.5)*.09,z),c,i/n+j*.08,y*.48,.76))
      if(j && j<levels.length-1 && (i+2*j)%7!==3){
        const sun=.50+.50*Math.cos(a+1.20)
        const patch=.5+.5*Math.sin(i*1.71+Math.floor(j/2)*1.45)
        const lit=patch>.57?moss.clone().lerp(tip,.35+.49*sun):ink.clone().lerp(moss,.24+.49*sun)
        spray(p,point(x*.97,y-.26+(p.rand()-.5)*.36,z*.97),a,rr*(.52+.23*p.rand()),(.32+.27*p.rand())*(j===7?.80:1),
          .12+.09*p.rand(),c.clone().multiplyScalar(.88),lit,(p.rand()-.5)*.81)
      }
    }
    if(j)for(let i=0;i<n;i++){
      const k=(i+1)%n,last=rings[j-1]
      p.tri(last[i],ring[i],last[k]);p.tri(last[k],ring[i],ring[k])
    }
    rings.push(ring)
  }
}

// The flat, split end of a copper leaf reads as a loaded brush stroke against the sky.
function copperLeaf(p:Painter,root:V,angle:number,w:number,h:number,reach:number,bright:THREE.Color,lean:number){
  const dir=point(Math.cos(angle),0,Math.sin(angle)),side=point(-dir.z,0,dir.x)
  const dark=palette(0x9c421f)
  const at=(x:number,y:number,z:number,t:number)=>p.vertex(root.clone().addScaledVector(side,w*(x+lean*y))
    .addScaledVector(dir,z*reach).add(point(0,y*h,0)),dark.clone().lerp(bright,t),.5+x*.45,y,.81)
  const ridge=at(-.10,.51,1.12,.82)
  const rim=[at(0,0,0,.05),at(-.72,.42,.65,.38),at(-.84,.88,.82,.68),at(-.49,.99,.80,.99),
    at(.05,.94,.78,.86),at(.58,1.02,.79,.97),at(.82,.84,.79,.88),at(.66,.50,.74,.58)]
  for(let i=0;i<rim.length;i++)p.leaves.push(rim[i],rim[(i+1)%rim.length],ridge)
}

function autumn(p: Painter) {
  const fork=point(.075,1.25,-.035)
  branch(p,point(0,0,0),fork,.18,.115,0x745941,7)
  branch(p,fork,point(-.1,3.81,.06),.12,.054,0x826043)
  // Spaced, upturned forks form lobes of orange leaves, with clear air between branches.
  const limbs = [[-.55,1.64,.48],[-1.02,2.43,.13],[.78,2.72,.45],[.32,3.1,-.84],[-.72,3.45,-.23],[.49,3.71,.22],[-.1,4.2,.1]]
  for(let j=0;j<limbs.length;j++) {
    const [x,y,z]=limbs[j], elbow=point(x*.85,y-.8,z*.85), end=point(x,y,z)
    branch(p,point(.05,Math.max(1.01,y-1.7),0),elbow,.076,.056,0x866145)
    branch(p,elbow,end,.058,.025,0x92744d)
    const w=j===0?.50:j===limbs.length-1?.52:.59+p.rand()*.13
    const ochre=[0xbc6123,0xd27c29,0xe48725,0xd07522,0xda8826,0xe5902b,0xedaa40][j]
    tuft(p,end,w,.32+p.rand()*.13,w*.90,0x912b29,ochre,7,.24,.77,false)
    for(let k=0;k<5;k++) {
      const a=tau*k/5+.28*j
      const root=end.clone().add(point(Math.cos(a)*w*.55,.1,Math.sin(a)*w*.5))
      const facing=.5+.5*Math.cos(a+1)
      for(let leaf=0;leaf<3;leaf++){
        const angle=a+(leaf-1)*.49
        const bright=palette(ochre).lerp(palette(0xf4ad43),.16+.51*facing*p.rand())
        copperLeaf(p,root,angle,.115+p.rand()*.062,.32+p.rand()*.34,.16+p.rand()*.21,bright,(leaf-1)*.64)
      }
    }
    tuft(p,end.clone().add(point(-.16,.17,.08)),w*.57,.21,w*.54,0xa44e23,0xd38b2c,6,.25,.74,false)
  }
}

function broadleaf(p: Painter, kind:'pine'|'olive'|'shrub') {
  const pine=kind==='pine', shrub=kind==='shrub'
  const trunkHeight=pine?1.7:shrub?.17:1.05
  const spread=pine?1.65:shrub?.55:.91, crown=pine?3.35:shrub?.54:2.16
  const bark=pine?0x665746:0x76654f
  const joint=point(.12,trunkHeight,-.08)
  branch(p,point(0,0,0),joint,pine?.21:shrub?.05:.14,pine?.12:.07,bark,7)
  const leaves = pine?[0x345537,0x82954e]:shrub?[0x486d49,0x96ad70]:[0x425e40,0x9ea97b]
  for(let i=0;i<7;i++) {
    const a=i*2.4, reach=i===6?.15:spread*(.62+p.rand()*.35)
    const end=point(Math.cos(a)*reach,crown+(i===6?.36:(p.rand()-.55)*(shrub?.45:.82)),Math.sin(a)*reach)
    const fork=point(end.x*.72,end.y-(shrub?.13:.52),end.z*.75)
    branch(p,joint,fork,pine?.102:shrub?.022:.062,pine?.071:.032,bark)
    branch(p,fork,end,pine?.073:.043,.019,bark)
    const width=(pine?.94:shrub?.34:.64)*(.78+p.rand()*.33)
    tuft(p,end,width,pine?.36:shrub?.23:.4,width*(pine?.83:.91),leaves[0],leaves[1],8,.19)
    const crownlet=end.clone().add(point(-width*.21,width*.24,width*.12))
    tuft(p,crownlet,width*.67,width*.245,width*.63,leaves[0],leaves[1],7,.23)
  }
}

function meadow(p: Painter, kind: GrassKind) {
  const r=p.rand, agave=kind==='agave', grass=kind==='grass'
  const leaves=agave?11:grass?15:10
  for(let i=0;i<leaves;i++){
    const a=tau*r(), radius=agave?.03:.23*Math.sqrt(r())
    const root=point(Math.cos(a)*radius,.009,Math.sin(a)*radius)
    const h=agave?.18+r()*.32:.11+r()*.22
    blade(p,root,a+(r()-.5),agave?.11+r()*.24:.045+r()*.13,h,agave?.041+r()*.025:.012+r()*.018,agave?0x48683c:0x53632e,agave?0x8a9e62:(i%4===0?0xb5ad51:0x86973c))
  }
  if(grass || agave) return
  const n=kind==='poppy'?6:kind==='lavender'?5:8
  for(let i=0;i<n;i++) {
    const a=r()*tau, dist=Math.sqrt(r())*(kind==='poppy'?.36:.26)
    const x=Math.cos(a)*dist,z=Math.sin(a)*dist
    const h=kind==='wildflower'?.15+r()*.1:.29+r()*.19
    const top=point(x,h,z), foot=point(x*.81,0,z*.82)
    branch(p,foot,top,.009,.006,0x617537,3,.86)
    if(kind==='lavender'){
      // A raceme shares its pinched rings between whorls, including the pale terminal bud.
      const whorls=[[-.036,.019],[-.013,.054],[.012,.029],[.035,.045],[.056,.023],[.077,.032],[.103,.007]]
      let past:number[]=[]
      for(let j=0;j<whorls.length;j++){
        const [dy,rad]=whorls[j],ring:number[]=[]
        for(let v=0;v<3;v++){
          const turn=a+v*tau/3+j*.46
          const c=palette(j>4?0xa790c8:j%2?0x8869a2:0x534474,.90+.12*Math.cos(turn))
          ring.push(p.vertex(top.clone().add(point(j*.002+Math.cos(turn)*rad,dy,Math.sin(turn)*rad)),c,v/3,j/6,1))
        }
        if(j)for(let k=0;k<3;k++){const n=(k+1)%3;p.tri(past[k],ring[k],past[n]);p.tri(past[n],ring[k],ring[n])}
        past=ring
      }
    } else {
      const red=kind==='poppy', radius=red?.094:.046
      for(let petal=0;petal<4;petal++){
        const angle=a+petal*tau/4
        const center=p.vertex(top,palette(red?0xcd3e25:0xe4dda4),.5,.1,1)
        const rim=(offset:number, radial:number,height:number) => p.vertex(top.clone().add(point(Math.cos(angle+offset)*radius*radial,height,Math.sin(angle+offset)*radius*radial)),palette(red?0xf0502c:0xffffd9),radial,.9,1)
        const left=rim(-.91,.84,.021), middle=rim(0,1,.029), right=rim(.91,.84,.021)
        p.tri(center,left,middle);p.tri(center,middle,right)
      }
      const center=top.clone().add(point(0,.009,0))
      const col=palette(red?0x573724:0xe7ad3a)
      const tri=[0,1,2].map(j=>p.vertex(center.clone().add(point(Math.cos(j*tau/3)*radius*.31,.009,Math.sin(j*tau/3)*radius*.31)),col,0,0,1))
      p.tri(tri[0],tri[2],tri[1])
    }
  }
}

function farmPlant(p: Painter, wheat: boolean) {
  if(!wheat) {
    for(let i=0;i<9;i++){
      const angle=i*2.4, r=.03*p.rand()
      blade(p,point(Math.cos(angle)*r,.015,Math.sin(angle)*r),angle,.07+p.rand()*.09,.09+p.rand()*.08,.038,0x324831,i%3===0?0x9d9259:0x748a48,1,.045)
    }
    return
  }
  for(let i=0;i<4;i++){
    const a=i*2.4, r=.16*Math.sqrt(p.rand())
    const foot=point(Math.cos(a)*r,0,Math.sin(a)*r)
    const h=.60+p.rand()*.30
    const head=foot.clone().add(point(.028,h,.014))
    branch(p,foot,head,.009,.005,0xb59a44,3,.9)
    for(let j=0;j<2;j++) blade(p,foot.clone().add(point(0,h*(.14+j*.21),0)),a+2*j,.07+p.rand()*.06,.16,.018,0x989043,0xe0bb61)
    // Lozenge-shaped kernels give the ear a broken silhouette even in profile.
    for(let j=0;j<3;j++) {
      const at=head.clone().add(point(j*.009,.036*j,0)), side=j%2?1:-1
      blade(p,at,a+Math.PI*(side+1)/2,.058,.15,.034,0xc09a37,0xf2ce60,.95)
      blade(p,at,a+Math.PI*(1-side)/2,.042,.109,.027,0xd5ad42,0xf5d67c,.95)
    }
    blade(p,head.clone().add(point(.018,.09,0)),a,.015,.086,.006,0xcea449,0xefcd72,.98)
  }
}

function tintedBox(p:Painter,color:number){
  const data=new THREE.BoxGeometry(1,1,1).toNonIndexed()
  const pos=data.getAttribute('position'), uv=data.getAttribute('uv')
  for(let i=0;i<pos.count;i++){
    const vertex=point(pos.getX(i),pos.getY(i)+.5,pos.getZ(i))
    const idx=p.vertex(vertex,palette(color,.9+.11*vertex.y),uv.getX(i),uv.getY(i),0)
    if(i%3===2)p.tri(idx-2,idx-1,idx)
  }
  data.dispose()
}

function template(kind: Kind, seed: number) {
  const p=new Painter(randomSequence(seed))
  switch(kind){
    case 'cypress': cypress(p);break
    case 'autumn': autumn(p);break
    case 'pine': case 'olive': case 'shrub': broadleaf(p,kind);break
    case 'wheat': case 'seedling': farmPlant(p,kind==='wheat');break
    case 'soil': tintedBox(p,0x896748);break
    case 'rail': tintedBox(p,0x795735);break
    default: meadow(p,kind)
  }
  return p.finish()
}

// Original opaque gouache swatches: overlapping groups of angular brush dabs
// rather than isotropic white noise, so a close canopy still shows leaf masses.
function brushTexture() {
  const canvas=document.createElement('canvas')
  canvas.width=128;canvas.height=128
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#ededdf'
  ctx.fillRect(0,0,128,128)
  const r=randomSequence(37105)
  for(let i=0;i<540;i++){
    const x=r()*128, y=r()*128, w=(i<220?3:1.3)+r()*(i<220?15:6), h=w*(.22+.5*r())
    const phase=r()-.5
    ctx.fillStyle=i%3===0?'rgba(88,103,82,.24)':i%3===1?'rgba(255,255,239,.68)':'rgba(165,168,138,.26)'
    for(let ky=-1;ky<=0;ky++)for(let kx=-1;kx<=0;kx++){
      const px=x+kx*128,py=y+ky*128
      ctx.beginPath();ctx.moveTo(px,py+h*.74);ctx.lineTo(px+w*.32,py+h*.23+w*phase*.33)
      ctx.lineTo(px+w*.82,py+w*phase*.9);ctx.lineTo(px+w,py+w*phase+h*.46)
      ctx.lineTo(px+w*.49,py+w*phase*.57+h);ctx.closePath();ctx.fill()
    }
  }
  const tex=new THREE.CanvasTexture(canvas)
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping
  tex.colorSpace=THREE.SRGBColorSpace
  tex.name='Opaque foliage brushwork'
  return tex
}

function makeMaterial(canopy:boolean) {
  const material=new THREE.MeshLambertMaterial({map:brushTexture(),vertexColors:true,side:THREE.DoubleSide})
  material.name='Leaves • bark • stalks'
  material.customProgramCacheKey=()=>canopy?'leaf-sprays':'field-brush'
  material.onBeforeCompile = shader => {
    if(canopy){
      shader.uniforms.leaves={value:foliagePigment()}
      shader.vertexShader='varying float leafy;\n'+shader.vertexShader
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n leafy=smoothstep(.26,.72,sway);')
      shader.fragmentShader='varying float leafy; uniform sampler2D leaves;\n'+shader.fragmentShader
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 leavesRG=texture2D(leaves,vMapUv*vec2(1.48,.98)).rg-.49;
        diffuseColor.rgb*=exp2(leafy*(1.93*leavesRG.r+vec3(.82,.02,-.61)*leavesRG.g));
      `)
    }
    shader.uniforms.windTime = clock
    shader.vertexShader = shader.vertexShader.replace('#include <common>',`
      #include <common>
      uniform float windTime;
      attribute float sway;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 plot = instanceMatrix[3].xz;
        float gust = sin(windTime*1.72 + dot(plot, vec2(.7,.45)));
        float flutter = sin(windTime*2.75 + dot(position.xz + plot, vec2(1.31,-.47)));
        transformed.x += sway * (.029*gust + .013*flutter);
        transformed.z += sway * (.018*gust - .008*flutter);
      #endif
    `)
  }
  return material
}

interface Batch {
  kind: Kind
  variant: number
  transforms: THREE.Matrix4[]
  colors: THREE.Color[]
}
export function buildBotany(options:BotanyOptions): THREE.Group {
  const seed=options.seed??803
  const r=randomSequence(seed)
  const group=new THREE.Group()
  group.name='Orchards, fields and meadow'
  const batches=new Map<string,Batch>()
  const dummy=new THREE.Object3D()
  function plant(kind:Kind, x:number,y:number,z:number, angle:number, sx:number,sy:number,sz:number, variant=0) {
    const key=kind+variant
    let batch=batches.get(key)
    if(!batch){batch={kind,variant,transforms:[],colors:[]};batches.set(key,batch)}
    dummy.position.set(x,y,z);dummy.rotation.set(0,angle,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix()
    batch.transforms.push(dummy.matrix.clone())
    const shade=.88+.17*r()
    batch.colors.push(new THREE.Color(shade*(.96+.08*r()),shade,shade*(.91+.10*r())))
  }
  for(const t of options.trees??[]){
    const s=t.scale??1, tall=.92+.16*r()
    plant(t.kind,t.x,t.y,t.z,t.rotation??r()*tau,s,s*tall,s,r()<.45?1:0)
  }
  for(const g of options.grasses??[]){
    const s=g.scale??1
    plant(g.kind,g.x,g.y,g.z,g.rotation??r()*tau,s,s*(.9+.18*r()),s)
  }
  for(const f of options.fields??[]){
    if(!(f.width>0&&f.depth>0)) continue
    const a=f.rotation??0, ca=Math.cos(a),sa=Math.sin(a)
    function local(kind:Kind,x:number,y:number,z:number,angle:number,sx:number,sy:number,sz:number){
      plant(kind,f.x+x*ca+z*sa,f.y+y,f.z-x*sa+z*ca,a+angle,sx,sy,sz)
    }
    const wheat=f.kind==='wheat'
    local('soil',0,-.045,0,0,f.width,.075,f.depth)
    const rows=Math.max(1, Math.round(f.width/(wheat?.29:.39)))
    const cols=Math.max(1, Math.round(f.depth/(wheat?.28:.36)))
    for(let row=0;row<rows;row++){
      const x=((row+.5)/rows-.5)*f.width
      local('soil',x,.017,0,0,f.width/rows*.47,.045,f.depth*.97)
      for(let col=0;col<cols;col++){
        const z=((col+.5)/cols-.5)*f.depth
        local(wheat?'wheat':'seedling',x+(r()-.5)*.065,.04,z+(r()-.5)*.06,r()*tau,.9+r()*.19,.83+r()*.22,.9+r()*.19)
      }
    }
    if(!f.fence) continue
    for(const side of [-1,1]){
      for(const alongX of [true,false]){
        const span=alongX?f.width:f.depth
        const offset=side*(alongX?f.depth:f.width)*.5
        const posts=Math.ceil(span/1.7)
        for(let i=0;i<=posts;i++){
          if(!alongX&&(i===0||i===posts))continue
          const run=-span*.5+i*span/posts
          local('rail',alongX?run:offset,0,alongX?offset:run,.02*r(),.09,.65+r()*.08,.09)
        }
        for(const height of [.21,.49])
          local('rail',alongX?0:offset,height,alongX?offset:0,0,alongX?span:.06,.078,alongX?.06:span)
      }
    }
  }
  if(!batches.size)return group
  const fieldBrush=makeMaterial(false),crownBrush=makeMaterial(true)
  for(const batch of batches.values()){
    const kindSeed=Array.from(batch.kind).reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0),seed)
    const geo=template(batch.kind,kindSeed+7919*batch.variant)
    const crowned=['cypress','autumn','pine','olive','shrub'].includes(batch.kind)
    const mesh=new THREE.InstancedMesh(geo,crowned?crownBrush:fieldBrush,batch.transforms.length)
    batch.transforms.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,batch.colors[i])})
    mesh.name=batch.kind+' stand '+batch.variant
    mesh.castShadow=['cypress','autumn','pine','olive','shrub','rail'].includes(batch.kind)
    if(!mesh.castShadow)mesh.layers.set(fineDetailLayer)
    // Branches and crown surfaces lead the same index buffer used by the full leafy tree.
    const crown=geo.userData.crownIndices
    if(crown){
      mesh.onBeforeShadow=()=>geo.setDrawRange(0,crown)
      mesh.onBeforeRender=(_renderer,_scene,camera)=>geo.setDrawRange(0,camera.layers.isEnabled(fineDetailLayer)?Infinity:crown)
    }
    mesh.receiveShadow=true
    mesh.computeBoundingSphere()
    group.add(mesh)
  }
  return group
}
