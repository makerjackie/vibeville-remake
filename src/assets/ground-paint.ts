import * as T from 'three'
import { random } from '../geometry'

const side = 512
type Brush = (ctx:CanvasRenderingContext2D) => void
let paintMap:T.DataTexture|undefined

function paper(fill:string){
  const c=document.createElement('canvas')
  c.width=c.height=side
  const ctx=c.getContext('2d',{willReadFrequently:true})!
  ctx.fillStyle=fill;ctx.fillRect(0,0,side,side)
  return ctx
}

// Repeat the original mark on the opposite side when it crosses a tile edge.
function dab(ctx:CanvasRenderingContext2D,x:number,y:number,pad:number,brush:Brush){
  const x2=x<pad?x+side:x>side-pad?x-side:x
  const y2=y<pad?y+side:y>side-pad?y-side:y
  const once=(px:number,py:number)=>{
    ctx.save();ctx.translate(px,py);brush(ctx);ctx.restore()
  }
  once(x,y)
  if(x2!==x)once(x2,y)
  if(y2!==y)once(x,y2)
  if(x2!==x&&y2!==y)once(x2,y2)
}

function stroke(ctx:CanvasRenderingContext2D,dx:number,dy:number,width:number,pigment:string,lean=0) {
  const length=Math.hypot(dx,dy)||1
  const nx=-dy/length*width,nz=dx/length*width
  ctx.fillStyle=pigment;ctx.beginPath()
  ctx.moveTo(-.13*nx,-.13*nz)
  ctx.quadraticCurveTo(dx*.43+nx*(1+lean),dy*.43+nz*(1+lean),dx,dy)
  ctx.quadraticCurveTo(dx*.58+nx*(lean-.61),dy*.58+nz*(lean-.61),-.13*nx,-.13*nz)
  ctx.fill()
}

function swatches(){
  if(paintMap)return paintMap
  const r=random(16082)
  // Red is value, green selects olive versus blue-green pigment.
  const grass=paper('rgb(126,135,0)')
  const meadowPalette=['rgb(87,102,0)','rgb(122,157,0)','rgb(162,166,0)','rgb(155,92,0)','rgb(104,182,0)']
  for(let i=0;i<510;i++){
    const x=side*r(),y=side*r(),w=6+r()*34,h=4+r()*14,angle=r()*2.2
    grass.fillStyle=meadowPalette[i%meadowPalette.length]
    grass.globalAlpha=.2+r()*.24
    dab(grass,x,y,44,c=>{
      c.rotate(angle)
      c.beginPath();c.moveTo(-w*.65,-h*.27);c.lineTo(-w*.25,-h)
      c.lineTo(w*.51,-h*.5);c.lineTo(w*.77,.05*h);c.lineTo(w*.4,h*.69)
      c.lineTo(-w*.31,h*.71);c.closePath();c.fill()
    })
  }
  grass.globalAlpha=1
  for(let i=0;i<1810;i++){
    const x=r()*side,y=r()*side
    const shade=r(),a=-.55+.4*Math.sin(y*.025+x*.018)+(r()-.5)*1.15
    const size=3.6+Math.pow(r(),1.17)*13.8
    const count=2+Math.floor(r()*4)
    const under=shade<.42?'rgb(58,177,0)':'rgb(80,129,0)'
    const middle=shade<.33?'rgb(130,174,0)':shade<.71?'rgb(152,120,0)':'rgb(157,93,0)'
    const light=shade<.33?'rgb(173,181,0)':shade<.71?'rgb(186,131,0)':'rgb(210,83,0)'
    // One tuple per leaf keeps repeated edge copies exactly alike.
    const leaves=Array.from({length:count},(_,j)=>({
      angle:a+(j/(count-1)-.5)*1.6,len:size*(.6+r()*.85),w:1.45+r()*2.7,base:(r()-.5)*3.1
    }))
    dab(grass,x,y,24,c=>{
      for(const b of leaves){
        const dx=Math.sin(b.angle)*b.len,dy=-Math.cos(b.angle)*b.len
        c.save();c.translate(b.base,0)
        stroke(c,dx*1.13,dy*.82,b.w*1.27,under,.2)
        stroke(c,dx,dy,b.w,middle,.12)
        c.translate(dx*.38-.4,dy*.39)
        stroke(c,dx*.61,dy*.59,b.w*.53,light,.12)
        c.restore()
      }
    })
  }
  for(let i=0;i<6700;i++){
    const x=side*r(),y=side*r(),w=1.1+r()*5.5,h=.85+r()*2.4,dir=.45*Math.sin(x*.037+y*.021)
    grass.fillStyle=r()<.49?'rgba(47,133,0,.42)':'rgba(222,158,0,.54)'
    grass.beginPath();grass.moveTo(x-w,y+h);grass.lineTo(x-w*.6,y+.1)
    grass.lineTo(x+w*.83,y-w*dir);grass.lineTo(x+w,y+h*.76-w*dir)
    grass.lineTo(x,y+h*1.3);grass.fill()
  }
  // Sand has short hooked ripple marks with a fine, broken lip catching sunlight.
  const beach=paper('#838383')
  for(let i=0;i<450;i++){
    const x=side*r(),y=side*r(),w=4+r()*28,arc=(r()-.34)*3
    dab(beach,x,y,36,c=>{
      c.lineCap='round';c.strokeStyle='rgba(56,56,56,.47)';c.lineWidth=1.2
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.5*w,arc,w,arc*.55);c.stroke()
      c.strokeStyle='rgba(230,230,230,.78)';c.lineWidth=.93
      c.beginPath();c.moveTo(.08*w,.9);c.quadraticCurveTo(.54*w,arc+1,.78*w,arc*.66+1);c.stroke()
    })
  }
  for(let i=0;i<1480;i++) {
    const x=side*r(),y=side*r(),len=.5+r()*2.8
    beach.fillStyle=i%3===0?'#6c6c6c':'#a6a6a6'
    beach.fillRect(x,y,len,.8+r()*1.3)
  }
  // Small clay flakes, scuffs and broken pebbles; retain bare spaces between clusters.
  const path=paper('#838383')
  for(let i=0;i<550;i++){
    const x=side*r(),y=side*r(),angle=r()*4,w=2+r()*10,h=1.1+r()*3.8
    const dark=65+Math.floor(r()*42),light=146+Math.floor(r()*37)
    dab(path,x,y,18,c=>{
      c.rotate(angle)
      stroke(c,w*1.31,h*.28,h,'rgb('+dark+','+dark+','+dark+')',.13)
      c.translate(0,-h*.38)
      stroke(c,w,h*.4,h*.62,'rgb('+light+','+light+','+light+')',.08)
    })
  }
  const g=grass.getImageData(0,0,side,side).data
  const b=beach.getImageData(0,0,side,side).data
  const p=path.getImageData(0,0,side,side).data
  const pixels=new Uint8Array(side*side*4)
  for(let i=0;i<pixels.length;i+=4){
    pixels[i]=g[i];pixels[i+1]=g[i+1];pixels[i+2]=b[i];pixels[i+3]=p[i]
  }
  paintMap=new T.DataTexture(pixels,side,side,T.RGBAFormat)
  paintMap.name='Cut meadow blades, shore ripples, and path scuffs'
  paintMap.wrapS=paintMap.wrapT=T.RepeatWrapping
  paintMap.magFilter=T.LinearFilter;paintMap.minFilter=T.LinearMipmapLinearFilter
  paintMap.anisotropy=4;paintMap.generateMipmaps=true;paintMap.needsUpdate=true
  return paintMap
}

export function groundMaterial(){
  const map=swatches()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
  material.name='Painted coastal grass, sand and clay'
  material.onBeforeCompile=shader=>{
    shader.uniforms.groundPaint={value:map}
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`
      #include <common>
      attribute vec2 surface;
      varying vec2 vPaintUV;
      varying vec2 vSurfaceMix;
    `).replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPaintUV = uv;
      vSurfaceMix = surface;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`
      #include <common>
      uniform sampler2D groundPaint;
      varying vec2 vPaintUV;
      varying vec2 vSurfaceMix;
    `).replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 q = vPaintUV * 0.61;
      // A much larger second printing breaks up the repeat and keeps patches
      // of cool moss visible when the blades shrink below a pixel.
      vec4 coarse = texture2D(groundPaint, vec2(q.y,-q.x)*0.123 + vec2(.37,.16));
      vec4 pigment = texture2D(groundPaint,q + 0.023*(coarse.rg-0.5));
      float blades = pigment.r-.5;
      float green = pigment.g-.48;
      float mossTone = coarse.r-.5;
      vec3 leaf = vec3(.98 + 1.68*blades - .49*green,
                       1.06 + 1.55*blades + .18*green,
                       1.08 + 1.33*blades + .75*green);
      leaf *= 1. + .82*mossTone;
      float ridge = pigment.b-.50;
      vec3 sandWash = vec3(1.06+1.04*ridge,1.045+1.18*ridge,1.015+1.34*ridge);
      vec3 clay = vec3(1.035 + 1.2*(pigment.a-.5),1.02+1.32*(pigment.a-.5),1.+1.48*(pigment.a-.5));
      vec3 pigmentGain = mix(sandWash,leaf,smoothstep(.12,.88,vSurfaceMix.x));
      diffuseColor.rgb *= mix(pigmentGain,clay,smoothstep(.1,.9,vSurfaceMix.y));
    `)
  }
  return material
}
