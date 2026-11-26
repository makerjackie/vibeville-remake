// Offline orthographic volume bake. Running this script only requires Node and ffmpeg.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

const w=448,h=184,nx=150,ny=74,nz=47
const dx=6/nx,dy=2.45/ny,dz=2/nz,layer=nx*ny
const rgba=Buffer.alloc(4*w*h*4)
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
let seed=917623
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const table=Float32Array.from({length:32**3},rand)
function noise(x,y,z){
  const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z)
  const smooth=t=>t*t*(3-2*t)
  let u=smooth(x-ix),v=smooth(y-iy),t=smooth(z-iz)
  const at=(a,b,c)=>table[(((iz+c)&31)*32+((iy+b)&31))*32+((ix+a)&31)]
  return mix(mix(mix(at(0,0,0),at(1,0,0),u),mix(at(0,1,0),at(1,1,0),u),v),
             mix(mix(at(0,0,1),at(1,0,1),u),mix(at(0,1,1),at(1,1,1),u),v),t)
}
for(let variant=0;variant<4;variant++){
  // A shaded floor of smaller puffs, a high updraft and two receding shoulders.
  const puffs=[]
  const add=(x,y,z,a,b,c)=>puffs.push([x,y,z,1/a,1/b,1/c])
  const crown=[-.54,-.12,.43,-.75][variant]
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.46
    add(x,-.31+.08*rand(),(rand()-.5)*.55,.55+rand()*.43,.27+rand()*.20,.45+rand()*.32)
  }
  add(crown,.11,-.1,1.01,.91,.89)
  add(crown-.73,-.03,.08,.73,.59,.63)
  add(crown+.83,-.03,.12,.77,.66,.64)
  for(let i=0;i<19;i++){
    const x=(rand()-.5)*4.6,center=Math.exp(-((x-crown)**2)/1.3)
    const rad=.24+rand()*.40
    add(x,-.32+center*(.25+rand()*.45)+rand()*.18,(rand()-.37)*.84,rad*1.34,rad*(.61+rand()*.49),rad)
  }
  const density=new Float32Array(layer*nz),light=new Float32Array(layer*nz)
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
    const x=(i+.5)*dx-3,y=(j+.5)*dy-1.15,z=(k+.5)*dz-1
    let shape=0
    for(const [cx,cy,cz,rx,ry,rz] of puffs){
      const xx=(x-cx)*rx,yy=(y-cy)*ry,zz=(z-cz)*rz
      shape=Math.max(shape,1-xx*xx-yy*yy-zz*zz)
    }
    if(shape<=0)continue
    const detail=noise(x*3+variant*9,y*3.7,z*3.9)-.5
    density[k*layer+j*nx+i]=clamp((shape+detail*.29+(noise(x*10,y*9,z*7)-.5)*.10)*2.7)
  }
  // Integrate extinction towards the upper-left light, including adjacent lobes' shadows.
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const index=k*layer+j*nx+i
    if(!density[index])continue
    let depth=0
    for(let s=1;s<27;s++){
      const xx=i-Math.round(s*1.14),yy=j+2*s,zz=k+Math.round(s*.84)
      if(xx<0||yy>=ny||zz>=nz)break
      depth+=density[zz*layer+yy*nx+xx]*.082
    }
    light[index]=Math.exp(-1.9*depth)
  }
  for(let py=0;py<h;py++)for(let px=0;px<w;px++){
    const x=(px+.5)*nx/w-.5,y=(h-py-.5)*ny/h-.5
    const ix=Math.max(0,Math.min(nx-2,Math.floor(x))),iy=Math.max(0,Math.min(ny-2,Math.floor(y)))
    const fx=clamp(x-ix),fy=clamp(y-iy)
    let trans=1,r=0,g=0,b=0
    for(let k=nz-1;k>=0&&trans>.002;k--){
      const from=k*layer+iy*nx+ix
      const bilerp=a=>mix(mix(a[from],a[from+1],fx),mix(a[from+nx],a[from+nx+1],fx),fy)
      const d=bilerp(density)
      if(d<.002)continue
      const alpha=1-Math.exp(-d*dz*6),exposure=clamp(bilerp(light))
      const bounce=clamp(.17+(.61*(y/ny))+.08*(x/nx))
      const shade=clamp(.14+exposure*.90+bounce*.15)
      const under=[mix(138,189,bounce),mix(157,193,bounce),mix(164,185,bounce)]
      const a=alpha*trans
      r+=mix(under[0],255,shade)*a;g+=mix(under[1],248,shade)*a;b+=mix(under[2],219,shade)*a
      trans*=1-alpha
    }
    const col=4*((py+Math.floor(variant/2)*h)*2*w+px+(variant%2)*w),a=1-trans
    if(a>.001){
      rgba[col]=r/a;rgba[col+1]=g/a;rgba[col+2]=b/a;rgba[col+3]=Math.round(255*a)
    }else{rgba[col]=216;rgba[col+1]=223;rgba[col+2]=207}
  }
}
const out=fileURLToPath(new URL('../src/assets/cumulus.png',import.meta.url))
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pixel_format','rgba','-video_size',2*w+'x'+2*h,'-i','pipe:0','-frames:v','1',out],{input:rgba})
