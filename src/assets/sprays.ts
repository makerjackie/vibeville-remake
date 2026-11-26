import * as T from 'three'
import {random} from '../geometry'

let cached:T.CanvasTexture|undefined
export function foliagePigment(){
  if(cached)return cached
  const canvas=document.createElement('canvas'),size=256
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')!,r=random(8241)
  ctx.fillStyle='rgb(119,125,127)';ctx.fillRect(0,0,size,size)
  for(let i=0;i<142;i++){
    const x=r()*size,y=r()*size,tilt=(r()-.5)*1.42
    const stem=6+r()*19,tone=(r()-.42)*103,heat=(r()-.45)*66
    const leaves=Array.from({length:5},(_,j)=>({
      x:(j%2?1:-1)*stem*.07,y:-stem*j*.11,
      a:(j%2?.65:-.65)+(r()-.5)*.55,height:stem*(.47+r()*.55),
      width:stem*(.12+r()*.14),tone:Math.round(130+tone+(r()-.5)*35)
    }))
    for(const ox of [0,x<size/2?size:-size])for(const oy of [0,y<size/2?size:-size]){
      if((ox&&x>35&&x<size-35)||(oy&&y>35&&y<size-35))continue
      ctx.save();ctx.translate(x+ox,y+oy);ctx.rotate(tilt)
      for(const leaf of leaves){
        ctx.save();ctx.translate(leaf.x,leaf.y);ctx.rotate(leaf.a)
        const w=leaf.width,h=leaf.height,v=leaf.tone
        ctx.fillStyle='rgb('+v+','+Math.round(124+heat)+',127)'
        ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-w,-h*.37,-w*.64,-h*.66)
        ctx.lineTo(w*.16,-h);ctx.quadraticCurveTo(w,-h*.53,w*.75,-h*.38);ctx.closePath();ctx.fill()
        ctx.fillStyle='rgb('+Math.min(255,v+24)+','+Math.round(136+heat)+',150)'
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-w*.53,-h*.52);ctx.lineTo(w*.16,-h)
        ctx.quadraticCurveTo(-w*.11,-h*.48,0,0);ctx.fill();ctx.restore()
      }
      ctx.restore()
    }
  }
  cached=new T.CanvasTexture(canvas);cached.wrapS=cached.wrapT=T.RepeatWrapping
  cached.colorSpace=T.NoColorSpace;cached.anisotropy=2;return cached
}
